import type { NextConfig } from "next";

// Static export: Firebase Hosting serves out/ and rewrites all paths to index.html (FireCMS routes client-side).
const nextConfig: NextConfig = { output: "export" };
export default nextConfig;
