# 10: How Google positions are refreshed and corrected

Type: grilling
Status: resolved
Blocked by: none

## Question

For Places and Stays with `positionSource == 'google'`, how is the 30-day latitude/longitude limit honoured (refresh from `googlePlaceId` on app open when `positionFetchedAt` is older than N days, a manual "refresh" action, or dropping the position and showing the item as unplaced), and how does a Member correct a wrong text-search match (drag the pin, which sets `'member'`, or pick another search result)?

## Answer

Decided with the owner on 2026-11-29. This applies to Places and Stays alike. Field names are from Data model and Firestore rules.

1. **Refresh on Trip open.** When a Trip opens, the client finds every item with `positionSource == 'google'` whose `positionFetchedAt` is older than 25 days. For each one it requests Place Details by `googlePlaceId` with an Essentials field mask of `id,location`. It writes back the new `position` and `positionFetchedAt: serverTimestamp()`. If the response `id` differs from the stored one, the client also stores the new `googlePlaceId`. This is how the place ID is refreshed, so no separate 12-month refresh is needed. Any Member's client does this, under the existing "any Member updates" rule. If two clients refresh at once they write the same values, which is harmless. Rejected: a manual "Refresh positions" button; dropping positions at 30 days with no refresh.
2. **Backstop at 30 days.** A Google-sourced position older than 30 days is never shown. Its pin is hidden while the refresh runs. If the refresh fails (`NOT_FOUND`, the place has closed, or the quota is exhausted), the client deletes `position` and `positionFetchedAt`. It keeps `googlePlaceId` and `positionSource: 'google'`. The item is then listed as unplaced, with a "Place again" prompt. **Known limit, accepted:** a Trip nobody opens for more than 30 days keeps the expired coordinates in Firestore until its next open. Rejected: a scheduled sweep (Hermes cron or Cloud Function), because the app has no server code.
3. **Correcting a match**, from the Place or Stay card:
   - **Change place** reopens Places search with the typed `name` prefilled. Picking a result sets `googlePlaceId`, `position`, `positionSource: 'google'` and `positionFetchedAt: now`. The typed `name` and `note` are not changed.
   - **Drag the pin**, or use "Move pin" and tap the map, to nudge a position (the right building, an entrance). This sets `position` and `positionSource: 'member'` and removes `positionFetchedAt`. The refresh then skips the item, and no 30-day limit applies. The item keeps `googlePlaceId`, so Open in Google Maps still opens the Google place. On a Stay the drag keeps `precision`.
   - **Not on Google: place by hand** (inside Change place) removes `googlePlaceId`, and the pin is then placed by a tap (`'member'`). Open in Google Maps then falls back to a `query=lat,lng` search link.
