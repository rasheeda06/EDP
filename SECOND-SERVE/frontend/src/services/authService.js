import { apiRequest } from './api';

export const authService = {
  register: (payload) =>
    apiRequest('/auth/register', { method: 'POST', body: payload }),
  login: (payload) =>
    apiRequest('/auth/login', { method: 'POST', body: payload }),
  me: () => apiRequest('/auth/me'),
  updateProfile: (payload) =>
    apiRequest('/auth/profile', { method: 'PUT', body: payload }),
  changePassword: (payload) =>
    apiRequest('/auth/change-password', { method: 'PUT', body: payload }),
};
