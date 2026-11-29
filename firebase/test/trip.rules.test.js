import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, collection, getDoc, getDocs, setDoc, query, where } from 'firebase/firestore';

// The trip app's rules live in the named database `trip-map`, but rules-unit-testing only addresses (default).
// So they run against the default database of a separate project ID; the rules never name the database.
const ANA = { email: 'ana@example.com', email_verified: true };
const TRIP = 'trips/amsterdam';

let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-trip-map',
    firestore: { rules: readFileSync('firebase/trip.rules', 'utf8') },
  });
});
after(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), TRIP), { name: 'Amsterdam', memberEmails: ['ana@example.com'], createdBy: 'ana@example.com' });
  });
});

const myTrips = (db, email) => getDocs(query(collection(db, 'trips'), where('memberEmails', 'array-contains', email)));

test('not signed in: the Trip list and a Trip are denied', async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, TRIP)));
  await assertFails(myTrips(db, 'ana@example.com'));
});

test('a Member with an unverified email is denied', async () => {
  const db = env.authenticatedContext('ana', { ...ANA, email_verified: false }).firestore();
  await assertFails(getDoc(doc(db, TRIP)));
  await assertFails(myTrips(db, 'ana@example.com'));
});

test('a verified Member lists and reads their Trips, matched on the lowercased email', async () => {
  const db = env.authenticatedContext('ana', { ...ANA, email: 'Ana@Example.com' }).firestore();
  await assertSucceeds(getDoc(doc(db, TRIP)));
  await assertSucceeds(myTrips(db, 'ana@example.com'));
});

test('a verified non-Member is denied the Trip', async () => {
  const db = env.authenticatedContext('eve', { email: 'eve@example.com', email_verified: true }).firestore();
  await assertFails(getDoc(doc(db, TRIP)));
});

test('everything else is denied by default, including client writes', async () => {
  const db = env.authenticatedContext('ana', ANA).firestore();
  await assertFails(setDoc(doc(db, TRIP), { name: 'x' }));
  await assertFails(getDoc(doc(db, 'config/tripCreators')));
});
