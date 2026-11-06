import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing';
import { doc, collection, getDoc, setDoc, getDocs, collectionGroup, query, orderBy } from 'firebase/firestore';
import { ref, uploadString, getBytes } from 'firebase/storage';

const OWNER = { email: 'fabrizio5680@gmail.com', email_verified: true };
const POST = 'categories/ai-skills-top-10/posts/2026-11-06T00:00:00Z';
const LOG = 'logs/ai-skills-top-10/2026-11-06T00:00:00Z.txt';

let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-cron-dashboard',
    firestore: { rules: readFileSync('firebase/firestore.rules', 'utf8') },
    storage: { rules: readFileSync('firebase/storage.rules', 'utf8') },
  });
});
after(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  // Seed as the Admin SDK would (service account bypasses rules).
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), POST), { title: 't', status: 'success' });
    await uploadString(ref(ctx.storage(), LOG), 'log');
  });
});

test('unauthenticated read of a post is denied', async () => {
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), POST)));
});

test('owner can read and write posts', async () => {
  const db = env.authenticatedContext('owner-uid', OWNER).firestore();
  await assertSucceeds(getDoc(doc(db, POST)));
  await assertSucceeds(setDoc(doc(db, POST), { title: 'edited', status: 'success' }));
});

test('other signed-in user is denied', async () => {
  const db = env.authenticatedContext('x', { email: 'eve@example.com', email_verified: true }).firestore();
  await assertFails(getDoc(doc(db, POST)));
  await assertFails(setDoc(doc(db, POST), { title: 'x' }));
});

test('collection-group posts query (dashboard): owner allowed, others denied', async () => {
  const q = (db) => getDocs(query(collectionGroup(db, 'posts'), orderBy('timestamp', 'desc')));
  await assertSucceeds(q(env.authenticatedContext('owner-uid', OWNER).firestore()));
  await assertFails(q(env.unauthenticatedContext().firestore()));
  await assertFails(q(env.authenticatedContext('x', { email: 'eve@example.com', email_verified: true }).firestore()));
});

test('owner email unverified is denied', async () => {
  const db = env.authenticatedContext('o', { ...OWNER, email_verified: false }).firestore();
  await assertFails(getDoc(doc(db, POST)));
});

test('paths outside categories/*/posts are denied even to owner', async () => {
  const db = env.authenticatedContext('owner-uid', OWNER).firestore();
  await assertFails(setDoc(doc(db, 'other/x'), { a: 1 }));
});

test('storage: owner reads logs, anonymous and others cannot, nobody writes from client', async () => {
  await assertSucceeds(getBytes(ref(env.authenticatedContext('owner-uid', OWNER).storage(), LOG)));
  await assertFails(getBytes(ref(env.unauthenticatedContext().storage(), LOG)));
  await assertFails(getBytes(ref(env.authenticatedContext('x', { email: 'eve@example.com', email_verified: true }).storage(), LOG)));
  await assertFails(uploadString(ref(env.authenticatedContext('owner-uid', OWNER).storage(), LOG), 'x'));
});

test('registry: owner reads categories/{slug}; anonymous and others denied; no client writes', async () => {
  const REG = 'categories/ai-skills-top-10';
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), REG), { name: 'AI', lastStatus: 'success' }));
  const owner = env.authenticatedContext('owner-uid', OWNER).firestore();
  await assertSucceeds(getDoc(doc(owner, REG)));
  await assertSucceeds(getDocs(collection(owner, 'categories')));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), REG)));
  await assertFails(getDoc(doc(env.authenticatedContext('x', { email: 'eve@example.com', email_verified: true }).firestore(), REG)));
  await assertFails(setDoc(doc(owner, REG), { name: 'x' }));
});
