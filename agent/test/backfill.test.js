import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { backfill } from '../backfill-registry.js';

const db = getFirestore(initializeApp({ projectId: 'demo-cron-dashboard' }, 'backfill'));
const seed = (job, ts, title, status = 'success') =>
  db.doc(`categories/${job}/posts/${ts}`).set({ title, category: job, timestamp: ts, status, output: 'o', duration: 1 });
const read = async (jobs) => Object.fromEntries(await Promise.all(jobs.map(async (j) => {
  const d = (await db.doc(`categories/${j}`).get()).data();
  return [j, { ...d, lastPostAt: d.lastPostAt.toDate().toISOString() }];
})));

test('backfill fills the Registry from each Job latest Post; running twice gives the same result', async () => {
  await seed('bf-a', '2026-10-01T00:00:00Z', 'A old', 'fail');
  await seed('bf-a', '2026-10-02T00:00:00Z', 'A new');
  await seed('bf-b', '2026-10-03T00:00:00Z', 'B only', 'warning');
  await backfill(db);
  const first = await read(['bf-a', 'bf-b']);
  assert.deepEqual(first, {
    'bf-a': { name: 'A new', lastPostAt: '2026-10-02T00:00:00.000Z', lastStatus: 'success', lastTitle: 'A new' },
    'bf-b': { name: 'B only', lastPostAt: '2026-10-03T00:00:00.000Z', lastStatus: 'warning', lastTitle: 'B only' },
  });
  await backfill(db);
  assert.deepEqual(await read(['bf-a', 'bf-b']), first);
});
