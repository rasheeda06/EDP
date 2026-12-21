import { apiRequest } from './api';

export const orderService = {
  createOrder: (payload) =>
    apiRequest('/orders', { method: 'POST', body: payload }),
  getMyOrders: (status = 'all') =>
    apiRequest(`/orders/my${status && status !== 'all' ? `?status=${status}` : ''}`),
  getOrderDetail: (id) => apiRequest(`/orders/${id}`),
  cancelOrder: (id, reason = '') =>
    apiRequest(`/orders/${id}/cancel`, {
      method: 'POST',
      body: { reason },
    }),
};
