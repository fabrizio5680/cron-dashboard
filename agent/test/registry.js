// Reads a Registry doc with lastPostAt as an ISO string, for deepEqual against plain objects.
export async function readRegistry(db, job) {
  const d = (await db.doc(`categories/${job}`).get()).data();
  return { ...d, lastPostAt: d.lastPostAt.toDate().toISOString() };
}
