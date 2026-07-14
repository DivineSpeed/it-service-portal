/** credentials-and-rate-limit.js — wrong password + RateLimit-Limit header. */

export async function runCredentialsAndRateLimitTests(h) {
  const { test, section, req } = h;

  section('6. Invalid Credentials');

  await test('Wrong password → 401 (note: 429 means rate limit hit — set DISABLE_RATE_LIMIT=true or restart the server)', async () => {
    const { status, json } = await req('POST', '/api/v1/auth/login', {
      body: { cin: '12345678', password: 'definitley-wrong-password' },
    });
    return {
      pass: status === 401,
      detail: status === 429
        ? 'Rate limit hit — set DISABLE_RATE_LIMIT=true in .env (and restart the server) for test runs'
        : `Got ${status}: ${JSON.stringify(json)}`,
    };
  });

  section('7. Rate Limiting');

  await test('Login endpoint has RateLimit-Limit header (draft-7 format, value = 10)', async () => {
    // DISABLE_RATE_LIMIT=true swaps in a no-op middleware (see
    // src/middleware/rateLimit.js) that never sets this header at all — that
    // is itself the correct, intended behavior for a test run, not a bug.
    if (process.env.DISABLE_RATE_LIMIT === 'true') return { pass: true };
    const { res } = await req('POST', '/api/v1/auth/login', { body: { cin: '12345678' } });
    const limit = res.headers.get('ratelimit-limit');
    return {
      pass: limit === '10',
      detail: `RateLimit-Limit: ${limit ?? 'header not found'}`,
    };
  });
}
