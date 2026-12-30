import apiClient from './apiClient.js';

export async function fetchPolls() {
  const { data } = await apiClient.get('/polls');
  return data.data?.polls ?? [];
}

export async function fetchPoll(id) {
  const { data } = await apiClient.get(`/polls/${id}`);
  return data.data?.poll;
}

export async function createPoll(payload) {
  const { data } = await apiClient.post('/polls', payload);
  return data.data?.poll;
}

export async function updatePoll(id, payload) {
  const { data } = await apiClient.put(`/polls/${id}`, payload);
  return data.data?.poll;
}

export async function deletePoll(id) {
  return apiClient.delete(`/polls/${id}`);
}
