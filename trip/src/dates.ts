// "1–4 May 2027", "30 Apr – 2 May 2027", "28 Dec 2026 – 2 Jan 2027"; one side missing: "from 1 May 2027", "until 4 May 2027". Without the year: "1–4 May".
const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", timeZone: "UTC" });
const DAY_MONTH = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const FULL_YEAR = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function dateRange(start?: string, end?: string, year = true) {
  const FULL = year ? FULL_YEAR : DAY_MONTH;
  const a = start ? new Date(`${start}T00:00:00Z`) : undefined;
  const b = end ? new Date(`${end}T00:00:00Z`) : undefined;
  if (!a && !b) return "";
  if (!b) return `from ${FULL.format(a)}`;
  if (!a) return `until ${FULL.format(b)}`;
  if (start!.slice(0, 4) !== end!.slice(0, 4)) return `${FULL.format(a)} – ${FULL.format(b)}`;
  if (start!.slice(0, 7) !== end!.slice(0, 7)) return `${DAY_MONTH.format(a)} – ${FULL.format(b)}`;
  return `${DAY.format(a)}–${FULL.format(b)}`;
}
