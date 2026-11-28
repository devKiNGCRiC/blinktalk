import { http } from './client';

export async function login(identifier, password) {
    const { data } = await http.post('/auth/login', { identifier, password });
    return data.data; // { user, token }
}

export async function register(fields) {
    const { data } = await http.post('/auth/register', fields);
    return data.data; // { user, token }
}

export async function verify() {
    const { data } = await http.get('/auth/verify');
    return data.data.user;
}

export function logout() {
    return http.post('/auth/logout');
}

export function changePassword(currentPassword, newPassword, confirmNewPassword) {
    return http.post('/auth/change-password', { currentPassword, newPassword, confirmNewPassword });
}

export function forgotPassword(email) {
    return http.post('/auth/forgot-password', { email });
}

export async function resetPassword(email, code, password) {
    const { data } = await http.post('/auth/reset-password', { email, code, password });
    return data.data; // { user, token }
}

export function deleteAccount(password) {
    return http.delete('/auth/account', { data: { password } });
}
