import type { EntityCollection } from "@firecms/core";
import { STATUSES } from "../firebase";
import type { Job } from "../blog/data";

// Posts live at /categories/{job}/posts/{timestamp}. One collection per job, not a collection group:
// FireCMS 3.5 routes a collection-group entity as /c/posts/{id}, drops its parent path, and the
// edit form then loads posts/{id}, which does not exist ("This entity does not exist in the database").
// Built from the Registry at runtime, so a new Job shows up with no redeploy.
export const postsCollections = (jobs: Job[]): EntityCollection[] => jobs.map(({ slug, name }) => ({
  id: slug,
  name,
  singularName: "Post",
  path: `categories/${slug}/posts`,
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
}));
