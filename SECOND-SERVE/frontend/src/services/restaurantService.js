import { apiRequest } from './api';

export const restaurantService = {
  getStats: () => apiRequest('/restaurant/stats'),
  getProfile: () => apiRequest('/restaurant/profile'),
  updateProfile: (payload) =>
    apiRequest('/restaurant/profile', { method: 'PUT', body: payload }),
  getListings: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    if (params.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/restaurant/listings${suffix}`);
  },
  getListing: (id) => apiRequest(`/restaurant/listings/${id}`),
  createListing: (payload) =>
    apiRequest('/restaurant/listings', { method: 'POST', body: payload }),
  updateListing: (id, payload) =>
    apiRequest(`/restaurant/listings/${id}`, { method: 'PUT', body: payload }),
  markSoldOut: (id) =>
    apiRequest(`/restaurant/listings/${id}/sold-out`, { method: 'POST' }),
  deleteListing: (id) =>
    apiRequest(`/restaurant/listings/${id}`, { method: 'DELETE' }),
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return apiRequest('/restaurant/upload', { method: 'POST', body: formData });
  },
  getOrders: (status = 'all') =>
    apiRequest(`/restaurant/orders${status && status !== 'all' ? `?status=${status}` : ''}`),
  updateOrderStatus: (id, status, reason = '') =>
    apiRequest(`/restaurant/orders/${id}/status`, {
      method: 'PUT',
      body: { status, reason },
    }),
};
