#!/usr/bin/env node
// Reads one cron result as JSON on stdin and creates /categories/{job_name}/posts/{timestamp}.
// Never overwrites: a doc already holding the same run counts as posted; another run in the
// same second goes to {timestamp}_{run_id}.
// Exit codes: 0 posted (or already posted), 1 write/upload failed after retries, 2 invalid input.
import { pathToFileURL } from 'node:url';

const MAX_INLINE = 1024 * 1024;
const PREVIEW = 10 * 1024;
const RETRIES = 3;
const ALREADY_EXISTS = 6; // gRPC status code
const STATUSES = ['success', 'fail', 'warning'];
const FORMATS = ['markdown', 'text'];
const SAFE_ID = /^[A-Za-z0-9._-]+$/;

export function validate(raw) {
  let input;
  try { input = JSON.parse(raw); } catch { throw new Error('not valid JSON'); }
  if (!input || typeof input !== 'object') throw new Error('expected a JSON object');
  if (typeof input.job_name !== 'string' || !SAFE_ID.test(input.job_name)) throw new Error('job_name must match [A-Za-z0-9._-]+');
  if (input.title !== undefined && (typeof input.title !== 'string' || !input.title)) throw new Error('title must be a non-empty string');
  if (input.run_id !== undefined && (typeof input.run_id !== 'string' || !SAFE_ID.test(input.run_id))) throw new Error('run_id must match [A-Za-z0-9._-]+');
  if (!STATUSES.includes(input.status)) throw new Error(`status must be one of ${STATUSES.join('|')}`);
  if (typeof input.output !== 'string') throw new Error('output must be a string');
  if (typeof input.timestamp !== 'string' || !/^\d{4}-\d\d-\d\dT[\d:.]+(Z|[+-]\d\d:\d\d)$/.test(input.timestamp) || isNaN(Date.parse(input.timestamp)))
    throw new Error('timestamp must be ISO-8601');
  if (typeof input.duration !== 'number' || !Number.isFinite(input.duration) || input.duration < 0) throw new Error('duration must be a non-negative number');
  if (input.format !== undefined && !FORMATS.includes(input.format)) throw new Error(`format must be one of ${FORMATS.join('|')}`);
  return input;
}

export const docPath = (input, id = input.timestamp) => `categories/${input.job_name}/posts/${id}`;

async function retry(fn, sleep, backoffMs) {
  for (let i = 0; ; i++) {
    try { return await fn(); } catch (e) {
      if (i === RETRIES) throw e;
      console.error(`attempt ${i + 1} failed: ${e.message}; retrying in ${backoffMs * 2 ** i}ms`);
      await sleep(backoffMs * 2 ** i);
    }
  }
}

// Creates the doc at id; returns false if it exists. Throws on other errors.
async function createAt(db, path, doc) {
  try { await db.doc(path).create(doc); return true; } catch (e) {
    if (e.code === ALREADY_EXISTS) return false;
    throw e;
  }
}

// Registry summary at categories/{slug}; only moves lastPostAt forward, so a late retry cannot regress it.
export async function upsertRegistry(db, slug, { name, title, status, timestamp }) {
  const ref = db.doc(`categories/${slug}`);
  const at = new Date(timestamp);
  await db.runTransaction(async (tx) => {
    const cur = (await tx.get(ref)).data();
    if (cur?.lastPostAt && cur.lastPostAt.toMillis() > at.getTime()) return;
    tx.set(ref, { name, lastPostAt: at, lastStatus: status, lastTitle: title });
  });
}

// The Post is the source of truth: a Registry failure only warns; the next Post repairs it.
async function registryAfterPost(db, input, doc) {
  try { await upsertRegistry(db, input.job_name, { name: doc.title, ...doc }); } catch (e) {
    console.error(`warning: registry update failed for ${input.job_name}: ${e.message}`);
  }
}

// Returns the path written, or the path of the existing doc for the same run.
export async function post(input, { db, bucket, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), backoffMs = 1000 }) {
  const doc = { title: input.title ?? input.job_name, category: input.job_name, timestamp: input.timestamp, status: input.status, output: input.output, duration: input.duration, format: input.format ?? 'markdown' };
  if (input.run_id) doc.runId = input.run_id;
  if (Buffer.byteLength(input.output) > MAX_INLINE) {
    const path = `logs/${input.job_name}/${input.timestamp}${input.run_id ? `_${input.run_id}` : ''}.log`;
    await retry(() => bucket.file(path).save(input.output, { contentType: 'text/plain; charset=utf-8', resumable: false }), sleep, backoffMs);
    doc.output = input.output.slice(0, PREVIEW) + '\n…[truncated; full log at logUrl]';
    doc.logUrl = `gs://${bucket.name}/${path}`;
  }
  const ids = input.run_id ? [input.timestamp, `${input.timestamp}_${input.run_id}`] : [input.timestamp];
  for (const id of ids) {
    const path = docPath(input, id);
    if (await retry(() => createAt(db, path, doc), sleep, backoffMs)) { await registryAfterPost(db, input, doc); return path; }
    const existing = (await retry(() => db.doc(path).get(), sleep, backoffMs)).data();
    if (existing?.runId === input.run_id) { await registryAfterPost(db, input, doc); return path; } // same run already posted (keeps CMS edits)
  }
  throw new Error(`${docPath(input)} is taken by another run`);
}

async function main() {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  let input;
  try { input = validate(Buffer.concat(chunks).toString('utf8')); } catch (e) {
    console.error(`post-to-firestore: invalid input: ${e.message}`);
    process.exit(2);
  }
  const { initializeApp, applicationDefault } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  const { getStorage } = await import('firebase-admin/storage');
  const emulated = process.env.FIRESTORE_EMULATOR_HOST;
  const projectId = process.env.GCLOUD_PROJECT || 'cron-dashboard-fb5680';
  if (!emulated) process.env.GOOGLE_APPLICATION_CREDENTIALS ||= `${process.env.HOME}/.hermes/secrets/cron-dashboard-sa.json`;
  const app = initializeApp({
    projectId,
    storageBucket: process.env.CRON_DASHBOARD_BUCKET || 'cron-dashboard-fb5680.firebasestorage.app',
    ...(emulated ? {} : { credential: applicationDefault() }),
  });
  let path;
  try {
    path = await post(input, { db: getFirestore(app), bucket: getStorage(app).bucket(), backoffMs: Number(process.env.POST_RETRY_BASE_MS) || 1000 });
  } catch (e) {
    console.error(`post-to-firestore failed: ${input.job_name}/${input.timestamp}: ${e.message}`);
    process.exit(1);
  }
  console.log(`posted ${path}`);
  process.exit(0);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
