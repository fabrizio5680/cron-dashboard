import { readFileSync } from "node:fs";
import { PROJECT } from "./seed";

// firebase.json lists two Firestore databases (the dashboard's and the trip app's), and the emulator then
// loads no rules at all (allow-all). Load firestore.rules onto (default) and prove they are enforced.
export default async function globalSetup() {
  if (!process.env.FIRESTORE_EMULATOR_HOST) return;
  const host = `http://${process.env.FIRESTORE_EMULATOR_HOST}`;
  const db = `projects/${PROJECT}/databases/(default)`;
  const content = readFileSync(new URL("../../firebase/firestore.rules", import.meta.url), "utf8");
  const put = await fetch(`${host}/emulator/v1/${db}:securityRules`, {
    method: "PUT",
    body: JSON.stringify({ rules: { files: [{ content }] } }),
  });
  if (!put.ok) throw new Error(`loading firestore.rules failed: ${put.status} ${await put.text()}`);
  const anon = await fetch(`${host}/v1/${db}/documents/categories/rules-probe`);
  if (anon.status !== 403) throw new Error(`firestore.rules not enforced on (default): anonymous read got ${anon.status}`);
}
