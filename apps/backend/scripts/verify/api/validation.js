/** validation.js — Zod validation error shape on the login body. */

export async function runValidationTests(h) {
  const { test, section, req } = h;

  section('3. Zod Validation (body)');

  await test('Empty body → 400', async () => {
    const { status } = await req('POST', '/api/v1/auth/login', { body: {} });
    return { pass: status === 400 };
  });

  await test('Non-numeric CIN → 400', async () => {
    const { status } = await req('POST', '/api/v1/auth/login', { body: { cin: 'abc', password: 'test' } });
    return { pass: status === 400 };
  });

  await test('Missing password → 400', async () => {
    const { status } = await req('POST', '/api/v1/auth/login', { body: { cin: '12345678' } });
    return { pass: status === 400 };
  });

  await test('Validation error has { success: false, error: { message, fields[] } } shape', async () => {
    const { status, json } = await req('POST', '/api/v1/auth/login', { body: {} });
    const valid = status === 400
      && json?.success  === false
      && typeof json?.error?.message === 'string'
      && Array.isArray(json?.error?.fields)
      && json.error.fields.length > 0;
    return { pass: valid, detail: valid ? '' : JSON.stringify(json) };
  });
}
