/**
 * cache.js — Redis cache utility (ioredis wrapper).
 *
 * Single Redis client shared across the entire backend.
 * All other modules use this interface — never import ioredis directly.
 *
 * Interface:
 *   cacheGet(key)               → value | null
 *   cacheSet(key, value, ttlS)  → void
 *   cacheDel(...keys)           → void
 *   cacheFlush()                → void  (clears ALL keys — dev/test use)
 *
 * TTL constants are defined here so they're a single source of truth.
 *
 * Graceful degradation:
 *   - Set REDIS_ENABLED=false in .env to skip Redis entirely (quiet dev mode).
 *   - If Redis is unreachable, one info line is logged once; all ops become
 *     no-ops and the app continues without caching.
 */

import Redis from 'ioredis';

// ─── TTL constants (seconds) ──────────────────────────────────────────────────

export const TTL = {
  STATS:       60,    // Admin dashboard aggregate stats
  DEPARTMENTS: 300,   // Distinct department names list
  SUBSIDIARIES: 300,  // Distinct subsidiary names list
  SITES:       300,   // Distinct site names list
};

// ─── Client state ─────────────────────────────────────────────────────────────

const REDIS_ENABLED = process.env.REDIS_ENABLED !== 'false';

let client    = null;
let available = REDIS_ENABLED;
let statusMsg = false;   // true once we've logged disabled/unavailable

function logStatus(message) {
  if (statusMsg) return;
  statusMsg = true;
  console.log(message);
}

function getClient() {
  if (!available) return null;
  if (client) return client;

  client = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
    maxRetriesPerRequest: 1,
    enableReadyCheck:     false,
    lazyConnect:          true,
    retryStrategy:        () => null,   // no reconnect loop when Redis is stopped
  });

  client.on('connect', () => {
    statusMsg = true;
    console.log('[Redis] connected');
  });

  return client;
}

/**
 * Ensures a live Redis connection, or marks cache as unavailable.
 * Returns false when caching should be bypassed (silent thereafter).
 */
async function ensureReady() {
  if (!REDIS_ENABLED) return false;
  if (!available) return false;

  const redis = getClient();
  if (!redis) return false;
  if (redis.status === 'ready') return true;

  try {
    await redis.connect();
    return true;
  } catch (err) {
    available = false;
    try { redis.disconnect(); } catch { /* ignore */ }
    client = null;
    logStatus(`[Redis] unavailable — cache bypassed (${err.message})`);
    return false;
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export async function cacheGet(key) {
  if (!(await ensureReady())) return null;
  try {
    const raw = await client.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(key, value, ttlS) {
  if (!(await ensureReady())) return;
  try {
    await client.set(key, JSON.stringify(value), 'EX', ttlS);
  } catch { /* graceful degradation */ }
}

export async function cacheDel(...keys) {
  if (!(await ensureReady())) return;
  try {
    if (keys.length) await client.del(...keys);
  } catch { /* graceful degradation */ }
}

/**
 * Scan-delete keys matching a pattern.
 * @dev/test only — not called from production code.
 */
export async function cacheFlush(pattern = '*') {
  if (!(await ensureReady())) return;
  try {
    let cursor = '0';
    do {
      const [next, keys] = await client.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
      if (keys.length) await client.del(...keys);
      cursor = next;
    } while (cursor !== '0');
  } catch { /* graceful degradation */ }
}
