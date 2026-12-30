import apiClient from './apiClient.js';

export async function fetchCandidates(pollId) {
  const { data } = await apiClient.get(`/polls/${pollId}/candidates`);
  return data.data?.candidates ?? [];
}

export async function createCandidate(pollId, payload) {
  const { data } = await apiClient.post(`/polls/${pollId}/candidates`, payload);
  return data.data?.candidate;
}

export async function updateCandidate(pollId, candidateId, payload) {
  const { data } = await apiClient.patch(`/polls/${pollId}/candidates/${candidateId}`, payload);
  return data.data?.candidate;
}

export async function deleteCandidate(pollId, candidateId) {
  return apiClient.delete(`/polls/${pollId}/candidates/${candidateId}`);
}
