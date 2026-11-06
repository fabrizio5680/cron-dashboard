import type { EntityCollection } from "@firecms/core";
import { STATUSES } from "../firebase";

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
    // The job slug; it is also the path segment, so editing it would only desync the two.
    category: { name: "Category", dataType: "string", readOnly: true },
    timestamp: { name: "Timestamp", dataType: "string", readOnly: true },
    status: {
      name: "Status",
      dataType: "string",
      readOnly: true,
      enumValues: Object.fromEntries(STATUSES.map((s) => [s, s[0].toUpperCase() + s.slice(1)])),
    },
    duration: { name: "Duration (s)", dataType: "number", readOnly: true },
    output: { name: "Output", dataType: "string", multiline: true, readOnly: true },
    logUrl: { name: "Log URL", dataType: "string", readOnly: true },
  },
};
