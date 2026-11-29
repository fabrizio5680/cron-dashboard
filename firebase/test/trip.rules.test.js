import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { PALETTE } from '../../trip/src/interests/colour.ts';
import { doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, query, where, serverTimestamp } from 'firebase/firestore';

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
  await assertFails(getDoc(doc(db, 'config/tripCreators'))); // no allowlist doc
});

// --- Ticket 16: allowlist, create, settings edit, delete, and children reachable for the delete.
const MARCO = { email: 'marco@example.com', email_verified: true };
const EVE = { email: 'eve@example.com', email_verified: true };
const as = (who) => env.authenticatedContext(who.email, who).firestore();
const seed = (path, data) => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), path), data));
const newTrip = (email) => ({
  name: 'Lisbon', startDate: '2027-05-01', endDate: '2027-05-05', timeZone: 'Europe/Lisbon',
  memberEmails: [email], createdBy: email, createdAt: serverTimestamp(),
});

test('the allowlist is readable only by those on it, and never writable by a client', async () => {
  await seed('config/tripCreators', { emails: ['ana@example.com'] });
  await assertSucceeds(getDoc(doc(as(ANA), 'config/tripCreators')));
  await assertFails(getDoc(doc(as(MARCO), 'config/tripCreators')));
  await assertFails(setDoc(doc(as(ANA), 'config/tripCreators'), { emails: ['ana@example.com', 'marco@example.com'] }));
});

test('Trip create: only the allowlisted, with exactly the known fields and the creator as the only Member', async () => {
  await seed('config/tripCreators', { emails: ['ana@example.com'] });
  const db = as(ANA);
  await assertSucceeds(setDoc(doc(db, 'trips/t1'), newTrip('ana@example.com')));
  await assertFails(setDoc(doc(as(MARCO), 'trips/t2'), newTrip('marco@example.com')));
  await assertFails(setDoc(doc(db, 'trips/t3'), { ...newTrip('ana@example.com'), memberEmails: ['ana@example.com', 'marco@example.com'] }));
  await assertFails(setDoc(doc(db, 'trips/t4'), { ...newTrip('ana@example.com'), createdBy: 'marco@example.com' }));
  await assertFails(setDoc(doc(db, 'trips/t5'), { ...newTrip('ana@example.com'), createdAt: new Date(0) }));
  await assertFails(setDoc(doc(db, 'trips/t6'), { ...newTrip('ana@example.com'), extra: 1 }));
  const { timeZone, ...noZone } = newTrip('ana@example.com');
  await assertFails(setDoc(doc(db, 'trips/t7'), noZone));
});

test('Trip create: denied when there is no allowlist at all', async () => {
  await assertFails(setDoc(doc(as(ANA), 'trips/t1'), newTrip('ana@example.com')));
});

test('a Member edits settings and saves the view; createdBy, createdAt and memberEmails stay fixed', async () => {
  await seed(TRIP, { ...newTrip('ana@example.com'), createdAt: new Date(0), memberEmails: ['ana@example.com', 'marco@example.com'] });
  const db = as(MARCO);
  await assertSucceeds(updateDoc(doc(db, TRIP), { name: 'Amsterdam!', startDate: '2027-06-01', endDate: '2027-06-04', timeZone: 'Europe/Amsterdam' }));
  await assertSucceeds(updateDoc(doc(db, TRIP), { mapCenter: { lat: 52.37, lng: 4.89 }, mapZoom: 14 }));
  await assertFails(updateDoc(doc(db, TRIP), { createdBy: 'marco@example.com' }));
  await assertFails(updateDoc(doc(db, TRIP), { createdAt: serverTimestamp() }));
  // A settings edit can't carry a membership change along with it.
  await assertFails(updateDoc(doc(db, TRIP), { name: 'x', memberEmails: ['ana@example.com', 'marco@example.com', 'eve@example.com'] }));
  await assertFails(updateDoc(doc(db, TRIP), { extra: true }));
  await assertFails(updateDoc(doc(as(EVE), TRIP), { name: 'x' }));
});

test('Trip delete is creator-only; Members reach the children, so the creator can delete them first', async () => {
  await seed(TRIP, { ...newTrip('ana@example.com'), memberEmails: ['ana@example.com', 'marco@example.com'] });
  for (const c of ['places', 'stays', 'interests']) {
    await seed(`${TRIP}/${c}/x`, { name: 'x' });
    await assertFails(getDocs(collection(as(EVE), `${TRIP}/${c}`)));
    await assertFails(deleteDoc(doc(as(EVE), `${TRIP}/${c}/x`)));
    await assertSucceeds(getDocs(collection(as(MARCO), `${TRIP}/${c}`)));
    await assertSucceeds(deleteDoc(doc(as(ANA), `${TRIP}/${c}/x`)));
  }
  await assertFails(deleteDoc(doc(as(MARCO), TRIP)));
  await assertSucceeds(deleteDoc(doc(as(ANA), TRIP)));
});

test('a missing Trip is denied just like a Trip you are not on', async () => {
  await assertFails(getDoc(doc(as(ANA), 'trips/missing')));
});

// --- Ticket 17: Interests, and the child authorship rules shared by Places and Stays.
const INTEREST = `${TRIP}/interests/i1`;
const interest = (by, extra = {}) => ({ name: 'Coffeeshop', color: PALETTE[0], addedBy: by, addedAt: serverTimestamp(), ...extra });
const edit = (by, fields) => ({ ...fields, editedBy: by, editedAt: serverTimestamp() });

test('Interest create: every palette colour is accepted and a hex outside it is rejected', async () => {
  const db = as(ANA);
  for (const [n, color] of PALETTE.entries()) await assertSucceeds(setDoc(doc(db, `${TRIP}/interests/c${n}`), interest('ana@example.com', { color })));
  for (const color of ['#ff0000', PALETTE[1].toUpperCase(), '#5f6368']) await assertFails(setDoc(doc(db, INTEREST), interest('ana@example.com', { color })));
});

test('child create: addedBy is the caller, addedAt server time, no edit fields, no unknown fields', async () => {
  const db = as({ ...ANA, email: 'Ana@Example.com' });
  await assertSucceeds(setDoc(doc(db, INTEREST), interest('ana@example.com')));
  await assertFails(setDoc(doc(db, `${TRIP}/interests/x1`), interest('marco@example.com')));
  await assertFails(setDoc(doc(db, `${TRIP}/interests/x2`), interest('ana@example.com', { addedAt: new Date(0) })));
  await assertFails(setDoc(doc(db, `${TRIP}/interests/x3`), interest('ana@example.com', { editedBy: 'ana@example.com', editedAt: serverTimestamp() })));
  await assertFails(setDoc(doc(db, `${TRIP}/interests/x4`), interest('ana@example.com', { glyph: 'C' })));
  const { name, ...noName } = interest('ana@example.com');
  await assertFails(setDoc(doc(db, `${TRIP}/interests/x5`), noName));
  await assertFails(setDoc(doc(as(EVE), `${TRIP}/interests/x6`), interest('eve@example.com')));
});

test('Member edit: editedBy is the caller and editedAt server time; addedBy and addedAt stay fixed', async () => {
  await seed(TRIP, { name: 'Amsterdam', memberEmails: ['ana@example.com', 'marco@example.com'], createdBy: 'ana@example.com' });
  await seed(INTEREST, { name: 'Coffeeshop', color: PALETTE[0], addedBy: 'ana@example.com', addedAt: new Date(0) });
  const db = as(MARCO);
  await assertSucceeds(updateDoc(doc(db, INTEREST), edit('marco@example.com', { name: 'Coffee shop', color: PALETTE[3] })));
  await assertFails(updateDoc(doc(db, INTEREST), edit('ana@example.com', { name: 'Spoofed' })));
  await assertFails(updateDoc(doc(db, INTEREST), { name: 'No edit fields' }));
  await assertFails(updateDoc(doc(db, INTEREST), { ...edit('marco@example.com', { name: 'Old' }), editedAt: new Date(0) }));
  await assertFails(updateDoc(doc(db, INTEREST), edit('marco@example.com', { addedBy: 'marco@example.com' })));
  await assertFails(updateDoc(doc(db, INTEREST), edit('marco@example.com', { color: '#ff0000' })));
  await assertFails(updateDoc(doc(db, INTEREST), edit('marco@example.com', { glyph: 'C' })));
  await assertFails(updateDoc(doc(as(EVE), INTEREST), edit('eve@example.com', { name: 'x' })));
});

// --- Ticket 18: Places.
const PLACE = `${TRIP}/places/p1`;
const AT = { lat: 52.363, lng: 4.882 };
const tapped = (by, extra = {}) => ({ name: 'Rookies', note: '', interestId: 'i1', position: AT, positionSource: 'member', addedBy: by, addedAt: serverTimestamp(), ...extra });
const searched = (by, extra = {}) => tapped(by, { googlePlaceId: 'g1', positionSource: 'google', positionFetchedAt: serverTimestamp(), ...extra });

test('Place create: by search or by tap, with name and interestId required and only the known fields', async () => {
  const db = as(ANA);
  await assertSucceeds(setDoc(doc(db, `${TRIP}/places/s`), searched('ana@example.com')));
  await assertSucceeds(setDoc(doc(db, `${TRIP}/places/t`), tapped('ana@example.com')));
  const { name, ...noName } = tapped('ana@example.com');
  const { interestId, ...noInterest } = tapped('ana@example.com');
  await assertFails(setDoc(doc(db, `${TRIP}/places/x1`), noName));
  await assertFails(setDoc(doc(db, `${TRIP}/places/x2`), noInterest));
  await assertFails(setDoc(doc(db, `${TRIP}/places/x3`), tapped('ana@example.com', { displayName: 'Rookies' })));
  await assertFails(setDoc(doc(db, `${TRIP}/places/x4`), tapped('ana@example.com', { positionSource: 'guess' })));
  await assertFails(setDoc(doc(db, `${TRIP}/places/x5`), tapped('marco@example.com')));
  await assertFails(setDoc(doc(as(EVE), `${TRIP}/places/x6`), tapped('eve@example.com')));
});

test('Place: positionFetchedAt only comes with a Google position', async () => {
  await assertFails(setDoc(doc(as(ANA), PLACE), tapped('ana@example.com', { positionFetchedAt: serverTimestamp() })));
});

test('Place Member edit: the shared edit path applies', async () => {
  await seed(TRIP, { name: 'Amsterdam', memberEmails: ['ana@example.com', 'marco@example.com'], createdBy: 'ana@example.com' });
  await seed(PLACE, { ...searched('ana@example.com'), addedAt: new Date(0), positionFetchedAt: new Date(0) });
  const db = as(MARCO);
  await assertSucceeds(updateDoc(doc(db, PLACE), edit('marco@example.com', { name: 'Rookies 2', note: 'Reconfirm smoking', interestId: 'i2' })));
  await assertFails(updateDoc(doc(db, PLACE), edit('ana@example.com', { name: 'Spoofed' })));
  await assertFails(updateDoc(doc(db, PLACE), { name: 'No edit fields' }));
  await assertFails(updateDoc(doc(db, PLACE), edit('marco@example.com', { addedBy: 'marco@example.com' })));
  await assertFails(updateDoc(doc(db, PLACE), edit('marco@example.com', { rating: 5 })));
  await assertFails(updateDoc(doc(db, PLACE), edit('marco@example.com', { positionSource: 'member' })));
  await assertFails(updateDoc(doc(as(EVE), PLACE), edit('eve@example.com', { name: 'x' })));
});

// --- Ticket 25: membership. Ana created the Trip; Marco and Bea are Members.
const members = (...emails) => ({ memberEmails: emails });
const seedCrew = () => seed(TRIP, { ...newTrip('ana@example.com'), createdAt: new Date(0), memberEmails: ['ana@example.com', 'marco@example.com', 'bea@example.com'] });

test('any Member adds emails, keeping every existing entry', async () => {
  await seedCrew();
  await assertSucceeds(updateDoc(doc(as(MARCO), TRIP), members('ana@example.com', 'marco@example.com', 'bea@example.com', 'eve@example.com')));
  await assertSucceeds(updateDoc(doc(as(ANA), TRIP), members('ana@example.com', 'marco@example.com', 'bea@example.com', 'eve@example.com', 'zoe@example.com')));
  // Dropping someone while adding is a removal, which a non-creator can't do.
  await assertFails(updateDoc(doc(as(MARCO), TRIP), members('ana@example.com', 'marco@example.com', 'eve@example.com', 'zoe@example.com', 'yan@example.com')));
  await assertFails(updateDoc(doc(as({ email: 'kim@example.com', email_verified: true }), TRIP), members('ana@example.com', 'marco@example.com', 'bea@example.com', 'eve@example.com', 'zoe@example.com', 'kim@example.com')));
});

test('only the creator removes a Member, and the creator stays in the list', async () => {
  await seedCrew();
  await assertFails(updateDoc(doc(as(MARCO), TRIP), members('ana@example.com', 'marco@example.com')));
  await assertFails(updateDoc(doc(as(ANA), TRIP), members('marco@example.com', 'bea@example.com')));
  await assertFails(updateDoc(doc(as(ANA), TRIP), members()));
  await assertSucceeds(updateDoc(doc(as(ANA), TRIP), members('ana@example.com', 'marco@example.com')));
});

test('leave: a Member removes only themselves, with nothing else changed; the creator cannot leave', async () => {
  await seedCrew();
  await assertFails(updateDoc(doc(as(MARCO), TRIP), members('ana@example.com', 'marco@example.com')));
  await assertFails(updateDoc(doc(as(MARCO), TRIP), { ...members('ana@example.com', 'bea@example.com'), name: 'Bye' }));
  await assertFails(updateDoc(doc(as(ANA), TRIP), members('marco@example.com', 'bea@example.com')));
  await assertSucceeds(updateDoc(doc(as({ ...MARCO, email: 'Marco@Example.com' }), TRIP), members('ana@example.com', 'bea@example.com')));
  // Gone: no more reads.
  await assertFails(getDoc(doc(as(MARCO), TRIP)));
});
