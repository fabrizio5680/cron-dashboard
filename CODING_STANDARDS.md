# Coding standards

Read during review. Judgement calls only; mechanical rules live in `scripts/check.sh`.

## Tests

- **Round-trip every write path in e2e.** A test of an edit or create acts, persists (save/submit), then reads the value back from the data store (Firestore emulator REST or Admin SDK), not only from the UI. Opening a form or inline editor without saving covers nothing.
  _Why:_ the FireCMS "entity does not exist" bug shipped behind an e2e that opened the editor and stopped.

## Shell to process payloads

- **Pass content through a file or stdin.** Cron output, logs, and any user- or LLM-generated text reach a command via `jq --rawfile`, `jq -Rs`, or a pipe. Arguments are for short, bounded values (ids, names, numbers).
  _Why:_ Linux caps a single argument at 128KB; `jq --arg x "$(cat log)"` fails on large output with "Argument list too long". The heredoc-JSON pattern also breaks on quotes and newlines. `scripts/check.sh` greps for the common form; review catches the rest.
