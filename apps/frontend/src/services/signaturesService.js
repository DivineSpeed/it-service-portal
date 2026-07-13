/**
 * Signatures Service — a user's reusable default signature (object-storage
 * backed). Saving always sets the caller's new default; the actual
 * submit/approve endpoints never take a signature payload themselves — the
 * backend snapshots the current default server-side at that moment.
 */

import api from './api';

/**
 * @param {string} dataUrl — a canvas-drawn `data:image/png;base64,...` string
 * @returns {Promise<{ url: string }>}
 */
export async function saveSignature(dataUrl) {
  const { data } = await api.post('/signatures', { dataUrl });
  return data.data;
}
