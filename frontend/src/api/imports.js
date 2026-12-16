import apiClient, { USE_MOCK } from './client';
import { mockApi } from './mock';

export async function importCsv(quizId, file) {
  if (USE_MOCK) {
    return mockApi.importCsv(quizId, file);
  }
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post(`/quiz/${quizId}/import/csv`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
}

export async function importOpenTdb(quizId, { amount, difficulty }) {
  if (USE_MOCK) {
    return mockApi.importOpenTdb(quizId, { amount, difficulty });
  }
  const payload = { amount: Number(amount) };
  if (difficulty) {
    payload.difficulty = difficulty;
  }
  const response = await apiClient.post(`/quiz/${quizId}/import/opentdb`, payload);
  return response.data;
}
