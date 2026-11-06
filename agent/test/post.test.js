import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { post } from '../post-to-firestore.js';

const BUCKET = 'demo-cron-dashboard.appspot.com';
const app = initializeApp({ projectId: 'demo-cron-dashboard', storageBucket: BUCKET }, 'test');
const db = getFirestore(app);
const bucket = getStorage(app).bucket();
const SCRIPT = fileURLToPath(new URL('../post-to-firestore.js', import.meta.url));
const ENV = { ...process.env, GCLOUD_PROJECT: 'demo-cron-dashboard', CRON_DASHBOARD_BUCKET: BUCKET };
const input = (o = {}) => ({ job_name: 'ai-skills-top-10', status: 'success', output: 'hello', timestamp: '2026-11-06T09:30:00Z', duration: 42, ...o });
const cli = (stdin, env = ENV) => spawnSync('node', [SCRIPT], { input: stdin, encoding: 'utf8', env });

test('CLI: valid JSON on stdin creates the post doc and exits 0', async () => {
  const r = cli(JSON.stringify(input({ timestamp: '2026-11-06T10:00:00Z' })));
  assert.equal(r.status, 0, r.stderr);
  const snap = await db.doc('categories/ai-skills-top-10/posts/2026-11-06T10:00:00Z').get();
  assert.deepEqual(snap.data(), { title: 'ai-skills-top-10', category: 'ai-skills-top-10', timestamp: '2026-11-06T10:00:00Z', status: 'success', output: 'hello', duration: 42, format: 'markdown' });
});

test('CLI: invalid input exits 2', () => {
  for (const bad of ['not json', JSON.stringify(input({ status: 'ok' })), JSON.stringify(input({ duration: '42' })),
    JSON.stringify(input({ job_name: 'a/b' })), JSON.stringify(input({ timestamp: 'yesterday' })), JSON.stringify(input({ output: undefined })), JSON.stringify(input({ format: 'html' }))]) {
    const r = cli(bad);
    assert.equal(r.status, 2, bad);
    assert.match(r.stderr, /invalid input/);
  }
});

test('Firestore failure: 3 retries with 1s,2s,4s backoff, then throws', async () => {
  const delays = [];
  let calls = 0;
  const fakeDb = { doc: () => ({ create: async () => { calls++; throw new Error('unavailable'); } }) };
  await assert.rejects(post(input(), { db: fakeDb, bucket, sleep: async (ms) => delays.push(ms) }), /unavailable/);
  assert.equal(calls, 4);
  assert.deepEqual(delays, [1000, 2000, 4000]);
});

test('Firestore transient failure: succeeds on retry', async () => {
  let calls = 0;
  const fakeDb = { doc: () => ({ create: async () => { if (++calls < 3) throw new Error('blip'); } }) };
  await post(input(), { db: fakeDb, bucket, sleep: async () => {} });
  assert.equal(calls, 3);
});

test('output >1MB: uploaded to Storage, logUrl set, doc output truncated', async () => {
  const big = 'x'.repeat(1024 * 1024 + 1);
  const r = cli(JSON.stringify(input({ timestamp: '2026-11-06T11:00:00Z', output: big })));
  assert.equal(r.status, 0, r.stderr);
  const d = (await db.doc('categories/ai-skills-top-10/posts/2026-11-06T11:00:00Z').get()).data();
  assert.equal(d.logUrl, `gs://${BUCKET}/logs/ai-skills-top-10/2026-11-06T11:00:00Z.log`);
  assert.ok(d.output.length < 1024 * 1024);
  const [buf] = await bucket.file('logs/ai-skills-top-10/2026-11-06T11:00:00Z.log').download();
  assert.equal(buf.toString(), big);
});

test('format: text is stored and read back', async () => {
  const r = cli(JSON.stringify(input({ timestamp: '2026-11-06T10:30:00Z', format: 'text' })));
  assert.equal(r.status, 0, r.stderr);
  const d = (await db.doc('categories/ai-skills-top-10/posts/2026-11-06T10:30:00Z').get()).data();
  assert.equal(d.format, 'text');
});

test('title comes from the sweeper; job_name stays the path slug', async () => {
  const r = cli(JSON.stringify(input({ timestamp: '2026-11-06T12:00:00Z', title: 'AI Skills Top 10', run_id: 'r1' })));
  assert.equal(r.status, 0, r.stderr);
  const d = (await db.doc('categories/ai-skills-top-10/posts/2026-11-06T12:00:00Z').get()).data();
  assert.equal(d.title, 'AI Skills Top 10');
  assert.equal(d.category, 'ai-skills-top-10');
  assert.equal(d.runId, 'r1');
});

test('same run posted twice: exit 0, one doc, CMS edits kept', async () => {
  const run = JSON.stringify(input({ timestamp: '2026-11-06T13:00:00Z', run_id: 'r2' }));
  assert.equal(cli(run).status, 0);
  const ref = db.doc('categories/ai-skills-top-10/posts/2026-11-06T13:00:00Z');
  await ref.update({ title: 'Edited in CMS' });
  const r = cli(run);
  assert.equal(r.status, 0, r.stderr);
  assert.equal((await ref.get()).data().title, 'Edited in CMS');
  const same = await db.collection('categories/ai-skills-top-10/posts').where('runId', '==', 'r2').get();
  assert.equal(same.size, 1);
});

test('two runs in the same second both persist', async () => {
  const ts = '2026-11-06T14:00:00Z';
  assert.equal(cli(JSON.stringify(input({ timestamp: ts, run_id: 'a', output: 'first' }))).status, 0);
  assert.equal(cli(JSON.stringify(input({ timestamp: ts, run_id: 'b', output: 'second' }))).status, 0);
  const col = db.collection('categories/ai-skills-top-10/posts');
  assert.equal((await col.doc(ts).get()).data().output, 'first');
  assert.equal((await col.doc(`${ts}_b`).get()).data().output, 'second');
});

test('Storage upload failure exits 1 (no silent drop)', () => {
  const r = cli(JSON.stringify(input({ output: 'y'.repeat(1024 * 1024 + 1) })),
    { ...ENV, FIREBASE_STORAGE_EMULATOR_HOST: '127.0.0.1:1', STORAGE_EMULATOR_HOST: 'http://127.0.0.1:1', POST_RETRY_BASE_MS: '1' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /post-to-firestore failed/);
});

const registry = async (job) => {
  const d = (await db.doc(`categories/${job}`).get()).data();
  return { ...d, lastPostAt: d.lastPostAt.toDate().toISOString() };
};

test('Registry: first Post creates the Job doc, a newer Post updates it', async () => {
  const job = 'reg-job';
  assert.equal(cli(JSON.stringify(input({ job_name: job, title: 'Reg Job', timestamp: '2026-11-01T10:00:00Z', status: 'fail' }))).status, 0);
  assert.deepEqual(await registry(job), { name: 'Reg Job', lastPostAt: '2026-11-01T10:00:00.000Z', lastStatus: 'fail', lastTitle: 'Reg Job' });
  assert.equal(cli(JSON.stringify(input({ job_name: job, title: 'Reg Job 2', timestamp: '2026-11-02T10:00:00Z' }))).status, 0);
  assert.deepEqual(await registry(job), { name: 'Reg Job 2', lastPostAt: '2026-11-02T10:00:00.000Z', lastStatus: 'success', lastTitle: 'Reg Job 2' });
});

test('Registry: an older Post (late retry) does not overwrite a newer summary', async () => {
  const job = 'reg-late';
  assert.equal(cli(JSON.stringify(input({ job_name: job, timestamp: '2026-11-03T10:00:00Z' }))).status, 0);
  assert.equal(cli(JSON.stringify(input({ job_name: job, timestamp: '2026-11-02T10:00:00Z', status: 'fail' }))).status, 0);
  assert.equal((await registry(job)).lastPostAt, '2026-11-03T10:00:00.000Z');
  assert.equal((await registry(job)).lastStatus, 'success');
  assert.ok((await db.doc(`categories/${job}/posts/2026-11-02T10:00:00Z`).get()).exists);
});

test('Registry write failure after the Post is written: post() resolves and warns', async () => {
  const warnings = [];
  const orig = console.error;
  console.error = (m) => warnings.push(m);
  try {
    const fakeDb = { doc: () => ({ create: async () => {} }), runTransaction: async () => { throw new Error('registry down'); } };
    assert.equal(await post(input(), { db: fakeDb, bucket, sleep: async () => {} }), 'categories/ai-skills-top-10/posts/2026-11-06T09:30:00Z');
  } finally { console.error = orig; }
  assert.ok(warnings.some((w) => /warning.*registry down/i.test(w)), warnings.join('\n'));
});
