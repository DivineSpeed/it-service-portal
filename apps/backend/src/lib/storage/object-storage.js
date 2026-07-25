/**
 * object-storage.js — S3-compatible object storage (MinIO in dev, via Docker).
 *
 * Single client shared across the entire backend, same shape as lib/storage/cache.js's
 * ioredis wrapper — everything else uses this interface, never the raw SDK.
 * Unlike the cache, there's no graceful-degradation-to-no-op mode: there's no
 * sane "silently skip storing the file" fallback, so storage errors surface
 * as real errors to the caller.
 *
 * Used by the `template-assets` module now, and intended to be reused by the
 * eventual request-PDF archive (Phase 6E) — one bucket, key-prefixed per
 * feature (`template-assets/…`, `requests/…`), not a bucket per feature.
 */

import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  ListObjectsV2Command,
  CreateBucketCommand,
  HeadBucketCommand,
  CopyObjectCommand,
} from '@aws-sdk/client-s3';

const BUCKET = process.env.S3_BUCKET ?? 'itportal';

let client = null;
let bucketReady = null;

function getClient() {
  if (client) return client;

  client = new S3Client({
    endpoint: process.env.S3_ENDPOINT ?? 'http://localhost:9000',
    region: process.env.S3_REGION ?? 'us-east-1',
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY ?? 'itportal',
      secretAccessKey: process.env.S3_SECRET_KEY ?? '',
    },
  });

  return client;
}

/** Idempotent — safe to call on every backend boot. */
export async function ensureBucket() {
  if (bucketReady) return bucketReady;

  bucketReady = (async () => {
    const s3 = getClient();
    try {
      await s3.send(new HeadBucketCommand({ Bucket: BUCKET }));
    } catch {
      await s3.send(new CreateBucketCommand({ Bucket: BUCKET }));
      console.log(`[object-storage] created bucket "${BUCKET}"`);
    }
  })();

  return bucketReady;
}

/**
 * @param {string} key
 * @param {Buffer} body
 * @param {string} contentType
 */
export async function putObject(key, body, contentType) {
  await ensureBucket();
  await getClient().send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: body,
    ContentType: contentType,
  }));
}

/** @returns {Promise<{ stream: import('stream').Readable, contentType: string }>} */
export async function getObjectStream(key) {
  const result = await getClient().send(new GetObjectCommand({ Bucket: BUCKET, Key: key }));
  return { stream: result.Body, contentType: result.ContentType };
}

export async function deleteObject(key) {
  await getClient().send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}

/**
 * Deletes every object under a key prefix — used by the dev `db:reset` flow
 * to sweep `requests/`/`signatures/` before a full Postgres wipe, since a
 * full DB reset means every object under those prefixes is guaranteed
 * orphaned anyway (no need to cross-reference which ones are still live).
 * Not used by any request-serving path — only the reset script.
 * @param {string} prefix
 * @returns {Promise<number>} number of objects deleted
 */
export async function deleteByPrefix(prefix) {
  // Unlike every other call here, this one's also invoked by reset-storage.js
  // as a standalone script — before the backend has ever booted (`db:reset`
  // runs ahead of `npm run dev`), so the bucket may not exist yet on a fresh
  // environment or after `docker compose down -v`. Every other function here
  // only ever runs once the server (and its own ensureBucket() boot call)
  // is already up.
  await ensureBucket();
  const s3 = getClient();
  let token;
  let deleted = 0;

  do {
    const listed = await s3.send(new ListObjectsV2Command({
      Bucket: BUCKET, Prefix: prefix, ContinuationToken: token,
    }));
    const keys = (listed.Contents ?? []).map((o) => ({ Key: o.Key }));

    if (keys.length > 0) {
      // DeleteObjectsCommand caps at 1000 keys per call — ListObjectsV2's own
      // default page size is also 1000, so this never needs a second batch
      // per page in practice, but chunk defensively anyway.
      for (let i = 0; i < keys.length; i += 1000) {
        // eslint-disable-next-line no-await-in-loop
        await s3.send(new DeleteObjectsCommand({
          Bucket: BUCKET,
          Delete: { Objects: keys.slice(i, i + 1000) },
        }));
      }
      deleted += keys.length;
    }

    token = listed.NextContinuationToken;
  } while (token);

  return deleted;
}

/**
 * Server-side copy within the same bucket — used to snapshot a user's current
 * default signature into a fresh, immutable key at the moment of signing,
 * without round-tripping the bytes through the client.
 */
export async function copyObject(sourceKey, destKey) {
  await getClient().send(new CopyObjectCommand({
    Bucket: BUCKET,
    CopySource: `${BUCKET}/${sourceKey}`,
    Key: destKey,
  }));
}
