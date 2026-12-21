import { apiRequest } from './api';

export const foodService = {
  getCategories: () => apiRequest('/categories'),
  getRestaurants: () => apiRequest('/restaurants'),
  getAreas: () => apiRequest('/foods/areas'),
  getImpactStats: () => apiRequest('/stats/impact'),
  browseFoods: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '' && val !== 'all') {
        qs.set(key, String(val));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/foods${suffix}`);
  },
  getFoodDetail: (id) => apiRequest(`/foods/${id}`),
  submitContact: (payload) =>
    apiRequest('/contact', { method: 'POST', body: payload }),
};
