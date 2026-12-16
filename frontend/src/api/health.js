import apiClient, { USE_MOCK } from './client';
import { mockApi } from './mock';

export async function checkHealth() {
  if (USE_MOCK) {
    return mockApi.health();
  }
  const response = await apiClient.get('/health');
  return response.data;
}
