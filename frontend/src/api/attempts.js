import apiClient, { USE_MOCK } from './client';
import { mockApi } from './mock';

export async function startAttempt(quizId) {
  if (USE_MOCK) {
    return mockApi.startAttempt(quizId);
  }
  const response = await apiClient.post(`/quiz/${quizId}/tentatives`);
  return response.data;
}

export async function getAttempt(attemptId) {
  if (USE_MOCK) {
    return mockApi.getAttempt(attemptId);
  }
  const response = await apiClient.get(`/tentatives/${attemptId}`);
  return response.data;
}

export async function submitAttempt(attemptId, reponses) {
  if (USE_MOCK) {
    return mockApi.submitAttempt(attemptId, reponses);
  }
  const response = await apiClient.post(`/tentatives/${attemptId}/soumettre`, { reponses });
  return response.data;
}
