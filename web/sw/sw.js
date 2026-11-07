// Service worker source. scripts/build-sw.mjs bundles it and injects the precache list after `next build`.
import { CacheFirst, ExpirationPlugin, NavigationRoute, Serwist } from "serwist";

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  // Query strings (?j=, ?p=, ?_rsc=) pick data, not files: /job/?j=x is job/index.html.
  precacheOptions: { ignoreURLParametersMatching: [/.*/], cleanURLs: true },
  skipWaiting: false, // the page shows "Update available · Reload" and messages SKIP_WAITING
  clientsClaim: true,
  disableDevLogs: true,
  runtimeCaching: [
    // Hashed, immutable build files the precache skipped (lazy chunks). Requests from /admin pages pass through uncached.
    {
      matcher: ({ url, request, sameOrigin }) =>
        sameOrigin && url.pathname.startsWith("/_next/static/") && !new URL(request.referrer || url.origin).pathname.startsWith("/admin"),
      handler: new CacheFirst({ cacheName: "next-static", plugins: [new ExpirationPlugin({ maxEntries: 300 })] }),
    },
  ],
});

// Offline, any other blog URL falls back to the Dashboard shell (Hosting rewrites ** to index.html too). /admin stays network-only.
serwist.registerRoute(
  new NavigationRoute(serwist.createHandlerBoundToUrl("/index.html"), { denylist: [/^\/admin/] }),
);

serwist.addEventListeners();
