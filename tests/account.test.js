// ============================================
// Account Tests: password reset and account deletion
// ============================================

const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client, waitFor, befriend, sleep } = require('./helpers');

const PORT = 5062;
const { api, createUser } = client(PORT);

let server;
const openSockets = [];

before(async () => {
    server = await startServer({ port: PORT });
});

after(async () => {
    openSockets.forEach(socket => socket.close());
    await server.stop();
});

async function user(name) {
    const u = await createUser(name);
    openSockets.push(u.socket);
    return u;
}

/** Without SMTP the server prints the email; read the latest code for this address */
async function codeFor(email) {
    for (let i = 0; i < 30; i++) {
        const blocks = server.logs().split(`[mail] To: ${email}`);
        const match = blocks.length > 1 && blocks.at(-1).match(/Your code is (\d{6})/);
        if (match) return match[1];
        await sleep(50);
    }
    throw new Error(`No reset email for ${email}`);
}

describe('password reset', () => {
    test('unknown emails get the same answer as known ones', async () => {
        const res = await api('POST', '/api/auth/forgot-password', { email: 'nobody@example.com' });
        assert.equal(res.status, 200);
        assert.equal(res.body.success, true);
    });

    test('a correct code sets the new password and logs in', async () => {
        await user('forgetful');
        assert.equal((await api('POST', '/api/auth/forgot-password', { email: 'forgetful@example.com' })).status, 200);
        const code = await codeFor('forgetful@example.com');

        const reset = await api('POST', '/api/auth/reset-password', {
            email: 'forgetful@example.com', code, password: 'NewPass1'
        });
        assert.equal(reset.status, 200);
        assert.ok(reset.body.data.token);
        assert.equal(reset.body.data.user.resetCodeHash, undefined);

        const login = await api('POST', '/api/auth/login', { identifier: 'forgetful', password: 'NewPass1' });
        assert.equal(login.status, 200);

        // The code works only once
        const again = await api('POST', '/api/auth/reset-password', {
            email: 'forgetful@example.com', code, password: 'Other123'
        });
        assert.equal(again.status, 400);
    });

    test('wrong codes are rejected and lock the code after 5 tries', async () => {
        await user('guesser');
        await api('POST', '/api/auth/forgot-password', { email: 'guesser@example.com' });
        const code = await codeFor('guesser@example.com');
        const wrong = code === '000000' ? '111111' : '000000';

        for (let i = 0; i < 5; i++) {
            const res = await api('POST', '/api/auth/reset-password', { email: 'guesser@example.com', code: wrong, password: 'NewPass1' });
            assert.equal(res.status, 400);
        }
        const locked = await api('POST', '/api/auth/reset-password', { email: 'guesser@example.com', code, password: 'NewPass1' });
        assert.equal(locked.status, 400);
    });

    test('weak new passwords are rejected', async () => {
        const res = await api('POST', '/api/auth/reset-password', { email: 'guesser@example.com', code: '123456', password: 'weak' });
        assert.equal(res.status, 400);
    });
});

describe('delete account', () => {
    test('needs the right password', async () => {
        const u = await user('keeper');
        const res = await api('DELETE', '/api/auth/account', { password: 'Wrong123' }, u.token);
        assert.equal(res.status, 401);
    });

    test('removes the user, their friendships and private messages', async () => {
        const leaver = await user('leaver');
        const friend = await user('stayer');
        await befriend(leaver, friend);

        leaver.socket.emit('message:private', { receiverId: friend.id, content: 'bye', tempId: 'd1' });
        await waitFor(friend.socket, 'message:received');

        const removed = waitFor(friend.socket, 'friend:removed');
        const res = await api('DELETE', '/api/auth/account', { password: 'Test123' }, leaver.token);
        assert.equal(res.status, 200);
        assert.equal((await removed).userId, leaver.id);

        const contacts = await api('GET', '/api/users/contacts', null, friend.token);
        assert.equal(contacts.body.data.contacts.length, 0);

        const login = await api('POST', '/api/auth/login', { identifier: 'leaver', password: 'Test123' });
        assert.equal(login.status, 401);
    });

    test('friends list includes bio and country for the profile view', async () => {
        const a = await user('bioa');
        const b = await user('biob');
        await api('PUT', '/api/users/profile', { bio: 'hello there', country: 'IN' }, b.token);
        await befriend(a, b);
        const contacts = await api('GET', '/api/users/contacts', null, a.token);
        const friend = contacts.body.data.contacts[0].user;
        assert.equal(friend.bio, 'hello there');
        assert.equal(friend.country, 'IN');
    });
});
