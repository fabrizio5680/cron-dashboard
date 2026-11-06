import type { NextConfig } from "next";

// Static export: Firebase Hosting serves out/ and rewrites /admin/** to the FireCMS page (client-side routes), the rest to the blog.
// trailingSlash: emit admin/index.html so /admin resolves on Hosting and the local test server alike.
const nextConfig: NextConfig = { output: "export", trailingSlash: true };
export default nextConfig;
