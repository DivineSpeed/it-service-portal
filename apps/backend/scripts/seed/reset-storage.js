/**
 * reset-storage.js — sweeps `requests/` and `signatures/` from the MinIO
 * bucket before a full DB reset (`npm run db:reset`, which runs this first).
 *
 * A full `prisma migrate reset` wipes every Request/ApprovalStep/User row,
 * so every object under these two prefixes is guaranteed orphaned by the
 * time the reset finishes — no need to cross-reference which ones are still
 * live, unlike a cleanup that has to run against a database that's still in
 * use. `template-assets/` is deliberately left alone — it holds the standing
 * system letterhead assets (re-ensured idempotently on every backend boot,
 * not tied to any Request/User row), not per-request/per-user data.
 *
 * Signatures go through the real `POST /signatures` (see seed-signatures.js),
 * which assigns a fresh random UUID key every time — so without this sweep,
 * every reset+reseed cycle would leave the previous cycle's signature
 * objects (plus the many per-submission/per-approval snapshot copies and
 * old request PDFs) orphaned in the bucket forever.
 *
 * Run: node --env-file=.env scripts/seed/reset-storage.js
 * (wired into `npm run db:reset` — not usually run standalone)
 */

import { deleteByPrefix } from '../../src/lib/storage/object-storage.js';

const PREFIXES = ['requests/', 'signatures/'];

for (const prefix of PREFIXES) {
  // eslint-disable-next-line no-await-in-loop
  const count = await deleteByPrefix(prefix);
  console.log(`[reset-storage] deleted ${count} object(s) under "${prefix}"`);
}

console.log('[reset-storage] done.');
