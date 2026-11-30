# Store third-party ratings on Places

The trip map's spec stored nothing from Google but place IDs and positions, because the EEA Maps terms forbid keeping Google's names, addresses or ratings. To let Members sort the Place list by review score, the owner decided on 2026-11-30 to store a Rating on each Place: a snapshot of score, review count, source and date, seeded from their own venue catalogue. Most of those scores are Google's, copied by way of Wanderlog or Verdex; the owner accepted that terms risk knowingly.

## Considered Options

- Fetch Google's rating live on each open and never store it: within the terms, but rating is a pricier Place Details field, and 22 Places per open would quickly hit the 500-a-day GetPlace cap.
- A Member-given 1–5 score: free and within the terms, but empty until Members fill it in.

## Consequences

Each Rating names its source and date, so a later move to live ratings or Member scores can find and replace them. Removing them means deleting the field from every Place.
