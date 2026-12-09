import api from './api';

export const fetchMe = () => api.get('/auth/me').then((r) => r.data.data.user);
export const loginRequest = (email, password) => api.post('/auth/login', { email, password }).then((r) => r.data.data.user);
export const registerRequest = (payload) => api.post('/auth/register', payload).then((r) => r.data.data.user);
export const logoutRequest = () => api.post('/auth/logout');
