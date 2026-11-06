#!/usr/bin/env node
// One-off: fill the Registry (categories/{slug}) from each Job's latest Post. Idempotent.
// Run with the service account: node agent/backfill-registry.js
import { pathToFileURL } from 'node:url';
import { upsertRegistry } from './post-to-firestore.js';

export async function backfill(db) {
  // listDocuments includes slugs whose parent doc does not exist yet (only posts subcollection).
  for (const job of await db.collection('categories').listDocuments()) {
    const snap = await job.collection('posts').orderBy('timestamp', 'desc').limit(1).get();
    if (snap.empty) continue;
    const p = snap.docs[0].data();
    await upsertRegistry(db, job.id, { name: p.title, title: p.title, status: p.status, timestamp: p.timestamp });
    console.log(`registry ${job.id} <- ${p.timestamp}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { initializeApp, applicationDefault } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  const emulated = process.env.FIRESTORE_EMULATOR_HOST;
  if (!emulated) process.env.GOOGLE_APPLICATION_CREDENTIALS ||= `${process.env.HOME}/.hermes/secrets/cron-dashboard-sa.json`;
  const app = initializeApp({
    projectId: process.env.GCLOUD_PROJECT || 'cron-dashboard-fb5680',
    ...(emulated ? {} : { credential: applicationDefault() }),
  });
  await backfill(getFirestore(app));
}
