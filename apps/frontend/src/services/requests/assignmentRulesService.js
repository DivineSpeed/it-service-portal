import api from '../api';

export async function getAssignmentRules() {
  const { data } = await api.get('/assignment-rules');
  return data.data;
}

export async function createAssignmentRule(payload) {
  const { data } = await api.post('/assignment-rules', payload);
  return data.data;
}

export async function updateAssignmentRule(id, payload) {
  const { data } = await api.patch(`/assignment-rules/${id}`, payload);
  return data.data;
}

export async function deleteAssignmentRule(id) {
  const { data } = await api.delete(`/assignment-rules/${id}`);
  return data.data;
}

