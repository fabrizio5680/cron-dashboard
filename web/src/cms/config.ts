import type { EntityCollection } from "@firecms/core";

export const firebaseConfig = {
  apiKey: "AIzaSyB1vOVsEXKglQIggxMRyeU_go6T-Wq-VtE",
  authDomain: "cron-dashboard-fb5680.firebaseapp.com",
  projectId: "cron-dashboard-fb5680",
  storageBucket: "cron-dashboard-fb5680.firebasestorage.app",
  messagingSenderId: "374857071609",
  appId: "1:374857071609:web:c52a5a92f97447bd815b28",
};

// Mirrors the isOwner() check in firebase/firestore.rules (the real gate); this only drives the UI.
export const OWNER_EMAIL = "fabrizio5680@gmail.com";
export function isOwner(user: { email: string | null; emailVerified: boolean } | null): boolean {
  return !!user && user.email === OWNER_EMAIL && user.emailVerified;
}

// Posts live at /categories/{job}/posts/{timestamp}; a collection group lists them all.
export const postsCollection: EntityCollection = {
  id: "posts",
  name: "Posts",
  singularName: "Post",
  path: "posts",
  collectionGroup: true,
  initialSort: ["timestamp", "desc"],
  // Spec: auto-published, edits only (the agent creates posts).
  permissions: { read: true, edit: true, create: false, delete: false },
  properties: {
    title: { name: "Title", dataType: "string", validation: { required: true } },
    category: { name: "Category", dataType: "string" },
    timestamp: { name: "Timestamp", dataType: "string", readOnly: true },
    status: {
      name: "Status",
      dataType: "string",
      readOnly: true,
      enumValues: { success: "Success", fail: "Fail", warning: "Warning" },
    },
    duration: { name: "Duration (s)", dataType: "number", readOnly: true },
    output: { name: "Output", dataType: "string", multiline: true, readOnly: true },
    logUrl: { name: "Log URL", dataType: "string", readOnly: true },
  },
};
