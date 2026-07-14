/**
 * fixtures.js — shared request/form-data payloads for the requests suite.
 * Real pilot content — exact field names/owners confirmed against the live
 * templates (see docs/sprint2-request-management.md 6F7i).
 */

export const INTERNET_FORM = {
  subsidiary: 'HX-1', site: 'ST-1', requestKind: 'new',
  fullName: 'Ahmed Ben Ali', service: 'Information Technology', seniority: '3 ans',
  motifs: 'Accès aux outils cloud pour le déploiement.',
  // LINE_MANAGER-owned — an employee submitting this should be silently
  // filtered out server-side (see the owner-filtering test below).
  accessHours: 'all_day',
};

export const VPN_FORM = {
  subsidiary: 'HX-1', site: 'ST-1', fullName: 'Ahmed Ben Ali', service: 'Information Technology',
  periodType: 'temporary', accessType: 'personalized',
  needs: 'Accès VPN pour supervision distante.', applications: 'ERP, messagerie interne.',
  // INFO_RESP_DICK-owned — should also be filtered out at employee-submit time.
  tokenSerial: 'SHOULD-NOT-PERSIST',
};

// Generic TipTap-doc shape used only for throwaway create/validation-error
// tests — not tied to any real pilot content.
export const sampleFormTemplate = {
  type: 'doc',
  content: [
    { type: 'paragraph', content: [
      { type: 'variable', attrs: { name: 'note', label: 'Note', type: 'text', required: true, owner: 'REQUESTER' } },
    ] },
    { type: 'paragraph', content: [
      { type: 'variable', attrs: { name: 'ack', label: 'Acknowledge', type: 'checkbox', required: true, owner: 'REQUESTER' } },
    ] },
  ],
};

// A minimal 1x1 PNG data URL — valid input for POST /signatures.
export const FAKE_SIGNATURE_DATA_URL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

export async function ensureSignature(h, cookie) {
  const { status, json } = await h.req('POST', '/api/v1/signatures', {
    cookie,
    body: { dataUrl: FAKE_SIGNATURE_DATA_URL },
  });
  return status === 201 && json?.success === true;
}
