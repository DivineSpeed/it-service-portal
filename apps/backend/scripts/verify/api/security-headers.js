/** security-headers.js — Helmet defaults on a public route. */

export async function runSecurityHeaderTests(h) {
  const { test, section, req } = h;

  section('8. Security Headers (Helmet)');

  await test('X-Content-Type-Options: nosniff', async () => {
    const { res } = await req('GET', '/api/health');
    return { pass: res.headers.get('x-content-type-options') === 'nosniff' };
  });

  await test('X-Frame-Options present', async () => {
    const { res } = await req('GET', '/api/health');
    const val = res.headers.get('x-frame-options');
    return { pass: !!val, detail: `X-Frame-Options: ${val ?? 'not found'}` };
  });

  await test('X-DNS-Prefetch-Control present', async () => {
    const { res } = await req('GET', '/api/health');
    const val = res.headers.get('x-dns-prefetch-control');
    return { pass: !!val, detail: `X-DNS-Prefetch-Control: ${val ?? 'not found'}` };
  });
}
