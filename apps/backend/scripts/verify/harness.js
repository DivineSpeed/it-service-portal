/**
 * harness.js — shared test/section/req/summary primitives for every
 * scripts/verify/**\/*.js suite. One instance per suite (createHarness()),
 * so each suite's pass/fail counters stay independent.
 */

export function createHarness(base) {
  let passCount = 0;
  let failCount = 0;

  function section(title) {
    console.log(`\n── ${title}`);
  }

  async function test(label, fn) {
    try {
      const result = await fn();
      const pass = result?.pass !== false;
      if (pass) {
        console.log(`  ✅ ${label}`);
        passCount++;
      } else {
        console.log(`  ❌ ${label}`);
        if (result?.detail) console.log(`     ↳ ${result.detail}`);
        failCount++;
      }
    } catch (e) {
      console.log(`  ❌ ${label}`);
      console.log(`     ↳ ${e.message}`);
      failCount++;
    }
  }

  async function req(method, path, { body, cookie, raw } = {}) {
    const headers = {};
    if (!raw) headers['Content-Type'] = 'application/json';
    if (cookie) headers['Cookie'] = cookie;
    const res = await fetch(`${base}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (raw) {
      const buffer = Buffer.from(await res.arrayBuffer());
      return { res, buffer, status: res.status };
    }
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = null; }
    return { res, json, status: res.status };
  }

  function summary(label) {
    const total = passCount + failCount;
    console.log(`\n${'─'.repeat(44)}`);
    console.log(`  ${label}: ${passCount}/${total} passed (${failCount} failed)`);
    console.log(`${'─'.repeat(44)}\n`);
    return { passCount, failCount };
  }

  return { test, section, req, summary };
}
