import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { PALETTE, PICTOGRAMS } from '../../trip/src/interests/colour.ts';
import { doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, deleteField, query, where, serverTimestamp } from 'firebase/firestore';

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
  await assertFails(setDoc(doc(db, 'trips/t8'), { ...newTrip('ana@example.com'), name: '' }));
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
  await assertFails(updateDoc(doc(db, TRIP), { name: '' }));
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

test('Interest create: every colour name is accepted; a hex value or an unknown name is rejected', async () => {
  const db = as(ANA);
  for (const [n, color] of PALETTE.entries()) await assertSucceeds(setDoc(doc(db, `${TRIP}/interests/c${n}`), interest('ana@example.com', { color })));
  for (const color of ['#188038', 'Green', 'red', '#5f6368']) await assertFails(setDoc(doc(db, INTEREST), interest('ana@example.com', { color })));
});

test('Interest Pictogram: optional, one of the set; the bed and unknown names are rejected', async () => {
  const db = as(ANA);
  for (const [n, pictogram] of PICTOGRAMS.entries()) await assertSucceeds(setDoc(doc(db, `${TRIP}/interests/p${n}`), interest('ana@example.com', { pictogram })));
  for (const pictogram of ['bed', 'Cup', '', 'rocket']) await assertFails(setDoc(doc(db, INTEREST), interest('ana@example.com', { pictogram })));
  await seed(TRIP, { name: 'Amsterdam', memberEmails: ['ana@example.com', 'marco@example.com'], createdBy: 'ana@example.com' });
  await seed(INTEREST, { name: 'Coffeeshop', color: 'green', pictogram: 'cup', addedBy: 'ana@example.com', addedAt: new Date(0) });
  await assertSucceeds(updateDoc(doc(as(MARCO), INTEREST), edit('marco@example.com', { pictogram: deleteField() })));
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
  await assertFails(updateDoc(doc(db, INTEREST), edit('marco@example.com', { color: '#188038' })));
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

// --- Ticket 20: Stays. Same position fields as a Place; the source is derived from `link`, never stored.
const STAY = `${TRIP}/stays/s1`;
const stay = (by, extra = {}) => ({
  name: 'The Savoy', note: '', link: 'https://www.booking.com/hotel/nl/the-savoy.html', checkIn: '2027-05-01', checkOut: '2027-05-04',
  guests: 2, totalPriceCents: 45000, precision: 'exact', position: AT, positionSource: 'member', addedBy: by, addedAt: serverTimestamp(), ...extra,
});

test('Stay create: only the known fields, a typed name, and a precision', async () => {
  const db = as(ANA);
  await assertSucceeds(setDoc(doc(db, `${TRIP}/stays/a`), stay('ana@example.com')));
  await assertSucceeds(setDoc(doc(db, `${TRIP}/stays/b`), stay('ana@example.com', { googlePlaceId: 'g1', positionSource: 'google', positionFetchedAt: serverTimestamp(), booked: true })));
  const { name, ...noName } = stay('ana@example.com');
  const { link, checkIn, checkOut, guests, totalPriceCents, ...bare } = stay('ana@example.com', { precision: 'approximate' });
  await assertSucceeds(setDoc(doc(db, `${TRIP}/stays/c`), bare));
  await assertFails(setDoc(doc(db, `${TRIP}/stays/x1`), noName));
  await assertFails(setDoc(doc(db, `${TRIP}/stays/x2`), stay('ana@example.com', { source: 'Booking.com' })));
  await assertFails(setDoc(doc(db, `${TRIP}/stays/x3`), stay('ana@example.com', { precision: 'roughly' })));
  await assertFails(setDoc(doc(db, `${TRIP}/stays/x4`), stay('ana@example.com', { positionFetchedAt: serverTimestamp() })));
  await assertFails(setDoc(doc(db, `${TRIP}/stays/x5`), stay('ana@example.com', { booked: 'yes' })));
  await assertFails(setDoc(doc(db, `${TRIP}/stays/x6`), stay('marco@example.com')));
  await assertFails(setDoc(doc(as(EVE), `${TRIP}/stays/x7`), stay('eve@example.com')));
});

test('Stay: check-out must be after check-in when both are set', async () => {
  const db = as(ANA);
  await assertFails(setDoc(doc(db, `${TRIP}/stays/x1`), stay('ana@example.com', { checkOut: '2027-05-01' })));
  await assertFails(setDoc(doc(db, `${TRIP}/stays/x2`), stay('ana@example.com', { checkOut: '2027-04-30' })));
  const { checkOut, ...inOnly } = stay('ana@example.com');
  await assertSucceeds(setDoc(doc(db, `${TRIP}/stays/a`), inOnly));
});

test('Stay: guests and the total price are integers', async () => {
  const db = as(ANA);
  await assertFails(setDoc(doc(db, `${TRIP}/stays/x1`), stay('ana@example.com', { guests: 2.5 })));
  await assertFails(setDoc(doc(db, `${TRIP}/stays/x2`), stay('ana@example.com', { guests: '2' })));
  await assertFails(setDoc(doc(db, `${TRIP}/stays/x3`), stay('ana@example.com', { totalPriceCents: 450.5 })));
});

test('Stay Member edit: the shared edit path applies, and the date check still holds', async () => {
  await seed(TRIP, { name: 'Amsterdam', memberEmails: ['ana@example.com', 'marco@example.com'], createdBy: 'ana@example.com' });
  await seed(STAY, { ...stay('ana@example.com'), addedAt: new Date(0) });
  const db = as(MARCO);
  await assertSucceeds(updateDoc(doc(db, STAY), edit('marco@example.com', { precision: 'approximate', guests: 3, note: 'Canal view' })));
  await assertFails(updateDoc(doc(db, STAY), edit('ana@example.com', { name: 'Spoofed' })));
  await assertFails(updateDoc(doc(db, STAY), { precision: 'exact' }));
  await assertFails(updateDoc(doc(db, STAY), edit('marco@example.com', { checkIn: '2027-05-04' })));
  await assertFails(updateDoc(doc(db, STAY), edit('marco@example.com', { guests: 1.5 })));
  await assertFails(updateDoc(doc(as(EVE), STAY), edit('eve@example.com', { name: 'x' })));
});

// --- Ticket 23: booked is a normal Member edit, stored as true or absent.
test('Stay booked: set and cleared through the Member-edit path, and only as a bool', async () => {
  await seed(TRIP, { name: 'Amsterdam', memberEmails: ['ana@example.com', 'marco@example.com'], createdBy: 'ana@example.com' });
  await seed(STAY, { ...stay('ana@example.com'), addedAt: new Date(0) });
  const db = as(MARCO);
  await assertSucceeds(updateDoc(doc(db, STAY), edit('marco@example.com', { booked: true })));
  await assertSucceeds(updateDoc(doc(db, STAY), edit('marco@example.com', { booked: deleteField() })));
  await assertFails(updateDoc(doc(db, STAY), { booked: true }));
  await assertFails(updateDoc(doc(db, STAY), edit('marco@example.com', { booked: 'yes' })));
  await assertFails(updateDoc(doc(db, STAY), edit('marco@example.com', { booked: 1 })));
  await assertFails(updateDoc(doc(as(EVE), STAY), edit('eve@example.com', { booked: true })));
});

// --- Ticket 24: the background position refresh is not a Member edit: it writes no editedBy/editedAt.
const MOVED = { lat: 52.364, lng: 4.883 };
const seedPair = async (placeSource, staySource) => {
  await seed(TRIP, { name: 'Amsterdam', memberEmails: ['ana@example.com', 'marco@example.com'], createdBy: 'ana@example.com' });
  const own = (source) => (source === 'google' ? { googlePlaceId: 'g1', positionSource: 'google', positionFetchedAt: new Date(0) } : { positionSource: 'member' });
  await seed(PLACE, { ...tapped('ana@example.com'), ...own(placeSource), addedAt: new Date(0) });
  await seed(STAY, { ...stay('ana@example.com'), ...own(staySource), addedAt: new Date(0) });
};

test('refresh: a Google-sourced Place or Stay gets a new position, fetch time and place ID, with no edit fields', async () => {
  await seedPair('google', 'google');
  const db = as(MARCO);
  for (const path of [PLACE, STAY]) {
    await assertSucceeds(updateDoc(doc(db, path), { position: MOVED, positionFetchedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(db, path), { position: AT, positionFetchedAt: serverTimestamp(), googlePlaceId: 'g2' }));
  }
});

test('refresh: removing the position and its fetch time is allowed, keeping the Google source', async () => {
  await seedPair('google', 'google');
  for (const path of [PLACE, STAY]) await assertSucceeds(updateDoc(doc(as(MARCO), path), { position: deleteField(), positionFetchedAt: deleteField() }));
});

test('refresh: denied for another field, a source flip, a Member-placed item, a made-up fetch time, or a non-Member', async () => {
  await seedPair('google', 'member');
  const db = as(MARCO);
  await assertFails(updateDoc(doc(db, PLACE), { position: MOVED, positionFetchedAt: serverTimestamp(), name: 'Renamed' }));
  await assertFails(updateDoc(doc(db, PLACE), { position: MOVED, positionSource: 'member', positionFetchedAt: deleteField() }));
  await assertFails(updateDoc(doc(db, PLACE), { position: MOVED, positionFetchedAt: new Date('2099-01-01') }));
  await assertFails(updateDoc(doc(db, STAY), { position: MOVED }));
  await assertFails(updateDoc(doc(db, STAY), { position: MOVED, positionSource: 'google', positionFetchedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(as(EVE), PLACE), { position: MOVED, positionFetchedAt: serverTimestamp() }));
});

test('Member corrections: a drag drops the fetch time with the source flip; Not on Google drops the place ID too', async () => {
  await seedPair('google', 'google');
  const db = as(MARCO);
  await assertFails(updateDoc(doc(db, PLACE), edit('marco@example.com', { position: MOVED, positionSource: 'member' })));
  await assertSucceeds(updateDoc(doc(db, PLACE), edit('marco@example.com', { position: MOVED, positionSource: 'member', positionFetchedAt: deleteField() })));
  await assertSucceeds(updateDoc(doc(db, STAY), edit('marco@example.com', {
    position: MOVED, positionSource: 'member', positionFetchedAt: deleteField(), googlePlaceId: deleteField(),
  })));
  // Change place: back to a Google match.
  await assertSucceeds(updateDoc(doc(db, STAY), edit('marco@example.com', { position: AT, positionSource: 'google', positionFetchedAt: serverTimestamp(), googlePlaceId: 'g3' })));
});

// --- Review fixes: a stored Google position can't outlive the 30-day limit, and membership writes stay narrow.
test('positionFetchedAt, when written by a create or a Member edit, is server time', async () => {
  await seedPair('google', 'google');
  const db = as(MARCO);
  const future = new Date('2099-01-01');
  await assertFails(setDoc(doc(db, `${TRIP}/places/f1`), searched('marco@example.com', { positionFetchedAt: future })));
  await assertFails(setDoc(doc(db, `${TRIP}/stays/f1`), stay('marco@example.com', { googlePlaceId: 'g1', positionSource: 'google', positionFetchedAt: future })));
  for (const path of [PLACE, STAY]) {
    await assertFails(updateDoc(doc(db, path), edit('marco@example.com', { position: AT, positionFetchedAt: future })));
    await assertSucceeds(updateDoc(doc(db, path), edit('marco@example.com', { note: 'An edit that leaves the fetch time alone' })));
    await assertSucceeds(updateDoc(doc(db, path), edit('marco@example.com', { position: AT, positionFetchedAt: serverTimestamp(), googlePlaceId: 'g4' })));
  }
});

test('the creator only removes Members: no rewriting or adding entries outside the add path', async () => {
  await seedCrew();
  const db = as(ANA);
  await assertFails(updateDoc(doc(db, TRIP), members('ana@example.com', 'eve@example.com')));
  await assertFails(updateDoc(doc(db, TRIP), members('ana@example.com', 'marco@example.com', 'eve@example.com', 'zoe@example.com')));
  await assertSucceeds(updateDoc(doc(db, TRIP), members('ana@example.com', 'bea@example.com')));
});

test('an add is one lowercased, email-shaped string', async () => {
  await seedCrew();
  const db = as(MARCO);
  const crew = ['ana@example.com', 'marco@example.com', 'bea@example.com'];
  for (const bad of ['Eve@Example.com', 'not-an-email', 'eve @example.com', 'eve@example', 42]) {
    await assertFails(updateDoc(doc(db, TRIP), members(...crew, bad)));
  }
  await assertFails(updateDoc(doc(db, TRIP), members(...crew, 'eve@example.com', 'zoe@example.com')));
  await assertFails(updateDoc(doc(db, TRIP), members(...crew, 'bea@example.com')));
  await assertSucceeds(updateDoc(doc(db, TRIP), members(...crew, 'eve@example.co.uk')));
});

test('refresh: may change the place ID but not remove it', async () => {
  await seedPair('google', 'google');
  for (const path of [PLACE, STAY]) {
    await assertFails(updateDoc(doc(as(MARCO), path), { position: MOVED, positionFetchedAt: serverTimestamp(), googlePlaceId: deleteField() }));
  }
});

// --- Ticket 27: a Place's Rating (docs/adr/0001-store-third-party-place-ratings.md).
const RATING = { score: 4.6, count: 3246, source: 'Google via Wanderlog', takenOn: '2026-11' };

test('Place Rating: created and edited with a valid shape, cleared by a Member edit', async () => {
  await seed(TRIP, { name: 'Amsterdam', memberEmails: ['ana@example.com', 'marco@example.com'], createdBy: 'ana@example.com' });
  await assertSucceeds(setDoc(doc(as(ANA), `${TRIP}/places/r`), tapped('ana@example.com', { rating: RATING })));
  await seed(PLACE, { ...tapped('ana@example.com'), addedAt: new Date(0) });
  const db = as(MARCO);
  await assertSucceeds(updateDoc(doc(db, PLACE), edit('marco@example.com', { rating: { ...RATING, score: 5, count: 0 } })));
  await assertSucceeds(updateDoc(doc(db, PLACE), edit('marco@example.com', { rating: { ...RATING, score: 0 } })));
  await assertSucceeds(updateDoc(doc(db, PLACE), edit('marco@example.com', { rating: deleteField() })));
});

test('Place Rating: a bad shape is denied', async () => {
  await seed(PLACE, { ...tapped('ana@example.com'), addedAt: new Date(0) });
  const { source, ...noSource } = RATING;
  for (const rating of [
    { ...RATING, score: 5.1 }, { ...RATING, score: -1 }, { ...RATING, score: '4.6' },
    noSource, { ...RATING, source: '' },
    { ...RATING, count: 1.5 }, { ...RATING, count: -1 },
    { ...RATING, takenOn: '2026-11-30' }, { ...RATING, takenOn: 'Nov 2026' },
    { ...RATING, url: 'https://wanderlog.com' }, 4.6,
  ]) {
    await assertFails(setDoc(doc(as(ANA), `${TRIP}/places/bad`), tapped('ana@example.com', { rating })));
    await assertFails(updateDoc(doc(as(ANA), PLACE), edit('ana@example.com', { rating })));
  }
});
