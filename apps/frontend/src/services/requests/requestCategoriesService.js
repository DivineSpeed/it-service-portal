/**
 * Request Categories Service — frontend API call functions.
 */

import api from '../api';

/** Active categories (all authenticated users). */
export async function getRequestCategories(params = {}) {
  const { data } = await api.get('/request-categories', { params });
  return data.data;
}

/** Catalog view: categories with nested active request types. */
export async function getRequestCatalog() {
  const { data } = await api.get('/request-categories', {
    params: { includeTypes: 'true' },
  });
  return data.data;
}

/** All categories including inactive (IT admin). */
export async function getRequestCategoriesAdmin() {
  const { data } = await api.get('/request-categories', {
    params: { includeInactive: 'true', includeTypes: 'true' },
  });
  return data.data;
}

export async function getRequestCategoryById(id, params = {}) {
  const { data } = await api.get(`/request-categories/${id}`, { params });
  return data.data;
}

export async function createRequestCategory(payload) {
  const { data } = await api.post('/request-categories', payload);
  return data.data;
}

export async function updateRequestCategory(id, payload) {
  const { data } = await api.patch(`/request-categories/${id}`, payload);
  return data.data;
}

export async function deleteRequestCategory(id) {
  const { data } = await api.delete(`/request-categories/${id}`);
  return data.data;
}
