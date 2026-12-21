import { apiRequest } from './api';

export const adminService = {
  getStats: () => apiRequest('/admin/stats'),
  getCustomers: (search = '') =>
    apiRequest(`/admin/customers${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  toggleUserStatus: (userId, is_active) =>
    apiRequest(`/admin/users/${userId}/status`, {
      method: 'PUT',
      body: { is_active },
    }),
  getRestaurants: (search = '') =>
    apiRequest(`/admin/restaurants${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  updateRestaurant: (id, payload) =>
    apiRequest(`/admin/restaurants/${id}`, { method: 'PUT', body: payload }),
  getListings: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/admin/listings${suffix}`);
  },
  updateListingStatus: (id, payload) =>
    apiRequest(`/admin/listings/${id}/status`, { method: 'PUT', body: payload }),
  deleteListing: (id) =>
    apiRequest(`/admin/listings/${id}`, { method: 'DELETE' }),
  getOrders: (status = 'all') =>
    apiRequest(`/admin/orders${status && status !== 'all' ? `?status=${status}` : ''}`),
  getMessages: () => apiRequest('/admin/messages'),
  markMessageReviewed: (id) =>
    apiRequest(`/admin/messages/${id}`, { method: 'PUT' }),
};
