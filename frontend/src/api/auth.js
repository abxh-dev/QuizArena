import apiClient, { USE_MOCK } from './client';
import { mockApi } from './mock';

export async function register({ email, password, role }) {
  if (USE_MOCK) {
    return mockApi.register({ email, password, role });
  }
  const response = await apiClient.post('/auth/register', { email, password, role });
  return response.data;
}

export async function login({ email, password }) {
  if (USE_MOCK) {
    return mockApi.login({ email, password });
  }
  const response = await apiClient.post('/auth/login', { email, password });
  return response.data;
}
