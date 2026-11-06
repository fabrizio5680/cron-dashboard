// All date formatting for the blog pages, local time.
const dateTimeFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const dayFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit" });
const clockFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

// "Nov 06 09:30": a Run's time.
export const formatRunTime = (ts: string) => dateTimeFmt.format(new Date(ts)).replace(",", "");
// "Nov 06": an axis tick.
export const formatDay = (d: Date) => dayFmt.format(d);
// "Nov 06 2026 · 09:30": the Dashboard's clock.
export const formatClock = (ms: number) => clockFmt.format(ms).replace(",", "").replace(",", " ·");
