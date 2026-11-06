import type { Status } from "../firebase";

export type MarkKind = Status | "stale" | "none";

// Status by mark size and form, readable in greyscale: fail = large ring, warning = ring, success = small dot, stale = dashed ring, none = faint point.
export function Mark({ kind, label }: { kind: MarkKind; label?: boolean }) {
  return label
    ? <i className={`mk mk-${kind}`} role="img" aria-label={kind} />
    : <i className={`mk mk-${kind}`} aria-hidden="true" />;
}

const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
export const when = (ts: string) => fmt.format(new Date(ts)).replace(",", "");
