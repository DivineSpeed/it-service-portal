/**
 * Requests Service — frontend API call functions.
 */

import api from './api';

export async function getRequests(params = {}) {
  const { data } = await api.get('/requests', { params });
  return { data: data.data, meta: data.meta };
}

export async function getRequestById(id) {
  const { data } = await api.get(`/requests/${id}`);
  return data.data;
}

export async function createRequest(payload) {
  const { data } = await api.post('/requests', payload);
  return data.data;
}

export async function updateRequest(id, payload) {
  const { data } = await api.patch(`/requests/${id}`, payload);
  return data.data;
}

export async function submitRequest(id) {
  const { data } = await api.post(`/requests/${id}/submit`);
  return data.data;
}

export async function getPendingApprovals(params = {}) {
  const { data } = await api.get('/requests/pending-approval', { params });
  return { data: data.data, meta: data.meta };
}

export async function approveRequest(id, payload = {}) {
  const { data } = await api.post(`/requests/${id}/approve`, payload);
  return data.data;
}

export async function rejectRequest(id, payload) {
  const { data } = await api.post(`/requests/${id}/reject`, payload);
  return data.data;
}

export async function assignRequest(id, assigneeUserId) {
  const { data } = await api.patch(`/requests/${id}/assign`, { assigneeUserId });
  return data.data;
}

export async function startRequest(id) {
  const { data } = await api.post(`/requests/${id}/start`);
  return data.data;
}

export async function completeRequest(id) {
  const { data } = await api.post(`/requests/${id}/complete`);
  return data.data;
}

/** Auth is cookie-based (see api.js), so a plain URL works as a direct
 * download link — no fetch/blob step needed, same as how signature/logo
 * images are already consumed elsewhere in this app. */
export function getRequestPdfUrl(id) {
  return `${api.defaults.baseURL}requests/${id}/pdf`;
}
