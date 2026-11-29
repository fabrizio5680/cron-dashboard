# 10: How Google positions are refreshed and corrected

Type: grilling
Status: open
Blocked by: none

## Question

For Places and Stays with `positionSource == 'google'`, how is the 30-day latitude/longitude limit honoured (refresh from `googlePlaceId` on app open when `positionFetchedAt` is older than N days, a manual "refresh" action, or dropping the position and showing the item as unplaced), and how does a Member correct a wrong text-search match (drag the pin, which sets `'member'`, or pick another search result)?
