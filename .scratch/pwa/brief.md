# Brief: PWA

Request: "I want a full PWA for this app." Grilled 2026-11-07.

## Decisions

1. Scope: installable + offline reading. Push notifications out of scope (later, own feature).
2. Offline data: Posts already opened (Firestore offline cache), plus the latest Post of every Job, prefetched each time the Dashboard loads online. Full log (Storage) stays online-only.
3. Offline indicator: quiet banner "Offline · showing data from <last sync time>", observatory style. Status marks unchanged.
4. Updates: "Update available · Reload" toast when a new service worker is waiting.
5. `/admin` excluded from the service worker; browser-only, online-only.
6. Name "Hermes Dashboard", short name "Hermes". Icon: observatory status ring (torch on navy), designed with `/impeccable`; maskable variant; theme/splash = navy ground.
7. Service worker: Serwist (`@serwist/next`) with precache of the static export.
