#!/usr/bin/env node
// Reads one cron result as JSON on stdin and writes it to /categories/{job_name}/posts/{timestamp}.
// Exit codes: 0 posted, 1 write/upload failed after retries, 2 invalid input.
import { pathToFileURL } from 'node:url';

const MAX_INLINE = 1024 * 1024;
const PREVIEW = 10 * 1024;
const STATUSES = ['success', 'fail', 'warning'];

export function validate(raw) {
  let j;
  try { j = JSON.parse(raw); } catch { throw new Error('not valid JSON'); }
  if (!j || typeof j !== 'object') throw new Error('expected a JSON object');
  if (typeof j.job_name !== 'string' || !/^[A-Za-z0-9._-]+$/.test(j.job_name)) throw new Error('job_name must match [A-Za-z0-9._-]+');
  if (!STATUSES.includes(j.status)) throw new Error(`status must be one of ${STATUSES.join('|')}`);
  if (typeof j.output !== 'string') throw new Error('output must be a string');
  if (typeof j.timestamp !== 'string' || !/^\d{4}-\d\d-\d\dT[\d:.]+(Z|[+-]\d\d:\d\d)$/.test(j.timestamp) || isNaN(Date.parse(j.timestamp)))
    throw new Error('timestamp must be ISO-8601');
  if (typeof j.duration !== 'number' || !Number.isFinite(j.duration) || j.duration < 0) throw new Error('duration must be a non-negative number');
  return j;
}

async function retry(fn, sleep, base) {
  for (let i = 0; ; i++) {
    try { return await fn(); } catch (e) {
      if (i === 3) throw e;
      console.error(`attempt ${i + 1} failed: ${e.message}; retrying in ${base * 2 ** i}ms`);
      await sleep(base * 2 ** i);
    }
  }
}

export async function post(j, { db, bucket, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), base = 1000 }) {
  const doc = { title: j.job_name, category: j.job_name, timestamp: j.timestamp, status: j.status, output: j.output, duration: j.duration };
  if (Buffer.byteLength(j.output) > MAX_INLINE) {
    const path = `logs/${j.job_name}/${j.timestamp}.log`;
    await retry(() => bucket.file(path).save(j.output, { contentType: 'text/plain; charset=utf-8', resumable: false }), sleep, base);
    doc.output = j.output.slice(0, PREVIEW) + '\n…[truncated; full log at logUrl]';
    doc.logUrl = `gs://${bucket.name}/${path}`;
  }
  await retry(() => db.doc(`categories/${j.job_name}/posts/${j.timestamp}`).set(doc), sleep, base);
}

async function main() {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  let j;
  try { j = validate(Buffer.concat(chunks).toString('utf8')); } catch (e) {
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
  try {
    await post(j, { db: getFirestore(app), bucket: getStorage(app).bucket(), base: Number(process.env.POST_RETRY_BASE_MS) || 1000 });
  } catch (e) {
    console.error(`post-to-firestore failed: ${j.job_name}/${j.timestamp}: ${e.message}`);
    process.exit(1);
  }
  console.log(`posted categories/${j.job_name}/posts/${j.timestamp}`);
  process.exit(0);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
