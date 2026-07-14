/** connectivity-and-versioning.js — health check + unversioned-route 404. */

export async function runConnectivityAndVersioningTests(h) {
  const { test, section, req } = h;

  section('1. Connectivity');

  await test('GET /api/health → 200', async () => {
    const { status } = await req('GET', '/api/health');
    return { pass: status === 200 };
  });

  section('2. API Versioning');

  await test('POST /api/auth/login (unversioned route) → 404', async () => {
    const { status } = await req('POST', '/api/auth/login', { body: { cin: '12345678', password: 'x' } });
    return { pass: status === 404 };
  });
}
