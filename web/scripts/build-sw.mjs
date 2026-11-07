// Post-build: bundle sw/sw.js and inject the precache list into out/sw.js.
// Precache = the blog pages (/, /job/) and the build files their HTML references. /admin (FireCMS, most of the bundle) is left out.
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { injectManifest } from "@serwist/build";

const out = new URL("../out/", import.meta.url).pathname;
const pages = ["index.html", "job/index.html"];
const refs = new Set(pages.flatMap((p) => readFileSync(out + p, "utf8").match(/\/_next\/static\/[^"'\\\s)]+/g) ?? []));

await build({ entryPoints: [new URL("../sw/sw.js", import.meta.url).pathname], bundle: true, format: "iife", minify: true, outfile: out + "sw.js" });

const { count, size, warnings } = await injectManifest({
  swSrc: out + "sw.js",
  swDest: out + "sw.js",
  globDirectory: out,
  globPatterns: [...pages, "404.html", "*.txt", "job/*.txt", "manifest.webmanifest", "icons/*", ...[...refs].map((r) => r.slice(1))],
  // Content-hashed names need no revision.
  dontCacheBustURLsMatching: /^_next\/static\//,
});
for (const w of warnings) console.warn(w);
console.log(`sw.js: precached ${count} files, ${(size / 1024).toFixed(0)} KiB`);
