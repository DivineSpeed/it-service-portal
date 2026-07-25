/**
 * Root Template Service — the starter TipTap doc new request types are
 * created from (dispatcher-editable, singleton).
 */

import api from '../api';

export async function getRootTemplate() {
  const { data } = await api.get('/root-template');
  return data.data.content;
}

export async function updateRootTemplate(content) {
  const { data } = await api.put('/root-template', { content });
  return data.data.content;
}
