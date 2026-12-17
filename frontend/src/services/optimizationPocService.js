import apiClient from './apiClient.js';

const basePath = '/optimization/poc';

export const optimizationPocService = {
  async getScenario() {
    const response = await apiClient.get(`${basePath}/scenario`, { timeout: 30000 });
    return response.data;
  },

  async runWorstFit(payload) {
    const response = await apiClient.post(`${basePath}/worst-fit/run`, payload, { timeout: 90000 });
    return response.data;
  },
};
