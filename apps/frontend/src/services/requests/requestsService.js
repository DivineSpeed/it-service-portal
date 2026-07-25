/**
 * Requests Service — frontend API call functions.
 */

import api from '../api';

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

export async function getApprovalHistory(params = {}) {
  const { data } = await api.get('/requests/approval-history', { params });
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

/**
 * @param {string} id
 * @param {{ outcome?: 'SUCCESS'|'FAILED', comment?: string }} [payload] —
 *   omit entirely for the bulk-complete shortcut (defaults to SUCCESS
 *   server-side); the single-row action always passes both explicitly.
 */
export async function completeRequest(id, payload) {
  const { data } = await api.post(`/requests/${id}/complete`, payload);
  return data.data;
}

/** Fetched as a blob (not a plain `<a href>`) specifically so the caller can
 * show a loading state while the backend's lazy PDF (re)generation runs —
 * that can take a few real seconds the first time, unlike the signature/logo
 * images this app otherwise links to directly. */
export async function getRequestPdfBlob(id) {
  const { data } = await api.get(`requests/${id}/pdf`, { responseType: 'blob' });
  return data;
}
