/**
 * Template Assets Service — admin-uploaded images (logos/diagrams) embedded
 * into a RequestType's template. Backed by the `template-assets` module
 * (MinIO-backed object storage).
 */

import api from '../api';

/**
 * @param {File} file
 * @returns {Promise<{ url: string }>}
 */
export async function uploadTemplateAsset(file) {
  const formData = new FormData();
  formData.append('file', file);

  const { data } = await api.post('/template-assets', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data;
}
