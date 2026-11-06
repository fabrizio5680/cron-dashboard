"use client";
import dynamic from "next/dynamic";

// FireCMS is browser-only (react-router + Firebase Auth); render it client-side in the static shell.
const Cms = dynamic(
  () =>
    Promise.all([import("@firecms/core"), import("../../cms/App")]).then(([{ FireCMSRouter }, { CmsApp }]) => () => (
      <FireCMSRouter basePath="/admin">
        <CmsApp />
      </FireCMSRouter>
    )),
  { ssr: false },
);

export default function Page() {
  return <Cms />;
}
