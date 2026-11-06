import { expect } from "@playwright/test";

// Emulator seeding over REST. "Bearer owner" bypasses rules, as the agent's Admin SDK does.
export const PROJECT = "cron-dashboard-fb5680";
const HOST = `http://${process.env.FIRESTORE_EMULATOR_HOST}`;
export const FS = `${HOST}/v1/projects/${PROJECT}/databases/(default)/documents`;
const OWNER = { Authorization: "Bearer owner", "Content-Type": "application/json" };

async function create(collectionPath: string, id: string, fields: object) {
  const res = await fetch(`${FS}/${collectionPath}?documentId=${id}`, { method: "POST", headers: OWNER, body: JSON.stringify({ fields }) });
  expect(res.ok).toBe(true);
}

export async function wipe() {
  expect((await fetch(`${HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: "DELETE" })).ok).toBe(true);
}

export const seedPost = (job: string, ts: string, title: string, status = "success") =>
  create(`categories/${job}/posts`, ts, {
    title: { stringValue: title },
    category: { stringValue: job },
    timestamp: { stringValue: ts },
    status: { stringValue: status },
    output: { stringValue: `output of ${title}` },
    duration: { integerValue: "3" },
  });

export const seedJob = (slug: string, name: string, iso: string, status = "success") =>
  create("categories", slug, {
    name: { stringValue: name },
    lastPostAt: { timestampValue: iso },
    lastStatus: { stringValue: status },
    lastTitle: { stringValue: `latest of ${name}` },
  });
