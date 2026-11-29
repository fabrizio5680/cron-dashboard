// What an added Member email becomes: trimmed and lowercased, or null when it isn't shaped like one.
// Basic shape only (local@domain.tld, no spaces); a typo that passes is fixed by the creator's Remove.
const SHAPE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export function normaliseEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  return SHAPE.test(email) ? email : null;
}
