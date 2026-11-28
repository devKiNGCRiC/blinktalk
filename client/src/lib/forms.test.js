import { describe, test, expect } from 'vitest';
import { emailError, signupErrors } from './password';
import { getDraft, setDraft, clearDrafts } from './drafts';
import { groupLines } from '../features/stranger/groupLines';

describe('signup validation', () => {
    const valid = { username: 'neo_1', email: 'neo@example.com', password: 'Matrix1', acceptedTerms: true };

    test('a complete form has no errors', () => {
        expect(signupErrors(valid)).toEqual({});
    });

    test('every missing piece gets its own message, in screen order', () => {
        const errors = signupErrors({ username: '', email: '', password: '', acceptedTerms: false });
        expect(Object.keys(errors)).toEqual(['username', 'email', 'password', 'terms']);
        expect(errors.username).toBe('Pick a username');
        expect(errors.password).toBe('Choose a password');
    });

    test('explains a weak password and a bad username', () => {
        const errors = signupErrors({ ...valid, username: 'a b', password: 'short' });
        expect(errors.username).toMatch(/letters, numbers/);
        expect(errors.password).toMatch(/everything on the list/);
    });

    test('email check', () => {
        expect(emailError('')).toBe('Enter your email');
        expect(emailError('nope')).toMatch(/email address/);
        expect(emailError(' a@b.co ')).toBeNull();
    });
});

describe('drafts', () => {
    test('are kept per conversation and cleared on demand', () => {
        setDraft('a', 'hello');
        setDraft('b', 'bye');
        expect(getDraft('a')).toBe('hello');
        setDraft('a', '');
        expect(getDraft('a')).toBe('');
        clearDrafts();
        expect(getDraft('b')).toBe('');
        expect(getDraft(undefined)).toBe('');
    });
});

describe('groupLines', () => {
    test('marks the first and last line of each run; system lines break runs', () => {
        const lines = ['them', 'them', 'me', 'system', 'me', 'me', 'me'].map((kind, id) => ({ id, kind }));
        const flags = groupLines(lines).map(({ isFirst, isLast }) => `${isFirst ? 'F' : '-'}${isLast ? 'L' : '-'}`);
        expect(flags).toEqual(['F-', '-L', 'FL', 'FL', 'F-', '--', '-L']);
    });
});
