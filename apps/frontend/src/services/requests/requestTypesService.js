/**
 * Request Types Service — frontend API call functions.
 */

import api from '../api';

/** Active request types (all authenticated users). */
export async function getRequestTypes(params = {}) {
  const { data } = await api.get('/request-types', { params });
  return data.data;
}

/** All request types including inactive (IT admin). */
export async function getRequestTypesAdmin(params = {}) {
  const { data } = await api.get('/request-types', {
    params: { includeInactive: 'true', ...params },
  });
  return data.data;
}

/** Single request type with form template. */
export async function getRequestTypeById(id) {
  const { data } = await api.get(`/request-types/${id}`);
  return data.data;
}

export async function createRequestType(payload) {
  const { data } = await api.post('/request-types', payload);
  return data.data;
}

export async function updateRequestType(id, payload) {
  const { data } = await api.patch(`/request-types/${id}`, payload);
  return data.data;
}

export async function deleteRequestType(id) {
  const { data } = await api.delete(`/request-types/${id}`);
  return data.data;
}
