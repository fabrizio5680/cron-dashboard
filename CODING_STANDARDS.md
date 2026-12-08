# Coding standards

Read during review. Judgement calls only; mechanical rules live in `scripts/check.sh`.

## Tests

- **Round-trip every write path in e2e.** A test of an edit or create acts, persists (save/submit), then reads the value back from the data store (Firestore emulator REST or Admin SDK), not only from the UI. Opening a form or inline editor without saving covers nothing.
  _Why:_ the FireCMS "entity does not exist" bug shipped behind an e2e that opened the editor and stopped.

- **Assert the owner's words.** When the owner decided a behaviour or gave an example, the test asserts that exact behaviour or text. A test that accepts several outcomes where the owner named one is a spec gap.
  _Why:_ the owner asked for the phone menu "upward at peek, downward at half"; it was built to open toward the side with more room, and its e2e accepted either direction, so only review caught it.

## Shell to process payloads

- **Pass content through a file or stdin.** Cron output, logs, and any user- or LLM-generated text reach a command via `jq --rawfile`, `jq -Rs`, or a pipe. Arguments are for short, bounded values (ids, names, numbers).
  _Why:_ Linux caps a single argument at 128KB; `jq --arg x "$(cat log)"` fails on large output with "Argument list too long". The heredoc-JSON pattern also breaks on quotes and newlines. `scripts/check.sh` greps for the common form; review catches the rest.

## External APIs and shared state

- **State a third-party API's documented limits where the code calls it.** Date windows, element or batch caps, and quotas get a one-line comment with the doc URL, and the code stays inside them.
  _Why:_ Routes accepts a TRANSIT departure at most 100 days ahead; the trip map shipped dating it from a Trip's start and failed for any Trip further out.
- **Pass per-flow state in; keep it out of shared module variables.** A background job and a user flow that share an adapter must not share its mutable state (session tokens, pending ids, refs).
  _Why:_ the position refresh consumed a Member's open Places autocomplete session token, and a stale `createdId` ref sent a new Trip to an earlier one.
