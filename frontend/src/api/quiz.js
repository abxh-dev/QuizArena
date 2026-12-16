import apiClient, { USE_MOCK } from './client';
import { mockApi } from './mock';

export async function getQuizzes() {
  if (USE_MOCK) {
    return mockApi.getQuizzes();
  }
  const response = await apiClient.get('/quiz');
  return response.data;
}

export async function getQuiz(id) {
  if (USE_MOCK) {
    return mockApi.getQuiz(id);
  }
  const response = await apiClient.get(`/quiz/${id}`);
  return response.data;
}

export async function createQuiz(payload) {
  if (USE_MOCK) {
    return mockApi.createQuiz(payload);
  }
  const response = await apiClient.post('/quiz', payload);
  return response.data;
}

export async function updateQuiz(id, payload) {
  if (USE_MOCK) {
    return mockApi.updateQuiz(id, payload);
  }
  const response = await apiClient.patch(`/quiz/${id}`, payload);
  return response.data;
}

export async function deleteQuiz(id) {
  if (USE_MOCK) {
    return mockApi.deleteQuiz(id);
  }
  const response = await apiClient.delete(`/quiz/${id}`);
  return response.data;
}

export async function getQuizQuestions(quizId) {
  if (USE_MOCK) {
    return mockApi.getQuizQuestions(quizId);
  }
  const response = await apiClient.get(`/quiz/${quizId}/questions`);
  return response.data;
}

export async function addQuestion(quizId, payload) {
  if (USE_MOCK) {
    return mockApi.addQuestion(quizId, payload);
  }
  const response = await apiClient.post(`/quiz/${quizId}/questions`, payload);
  return response.data;
}

export async function deleteQuestion(questionId) {
  if (USE_MOCK) {
    return mockApi.deleteQuestion(questionId);
  }
  const response = await apiClient.delete(`/questions/${questionId}`);
  return response.data;
}
