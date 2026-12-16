import apiClient, { USE_MOCK } from './client';
import { mockApi } from './mock';

export async function getLeaderboard(quizId) {
  if (USE_MOCK) {
    return mockApi.getLeaderboard(quizId);
  }
  const response = await apiClient.get(`/quiz/${quizId}/leaderboard`);
  return response.data;
}
