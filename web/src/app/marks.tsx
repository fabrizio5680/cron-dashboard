import type { Status } from "../firebase";

// Legend order, worst first.
export const MARK_KINDS = ["fail", "warning", "success", "stale", "none"] as const satisfies readonly (Status | "stale" | "none")[];
export type MarkKind = (typeof MARK_KINDS)[number];

// Status by mark size and form, readable in greyscale: fail = large ring, warning = ring, success = small dot, stale = dashed ring, none = faint point.
export function Mark({ kind, label }: { kind: MarkKind; label?: boolean }) {
  return label
    ? <i className={`mk mk-${kind}`} role="img" aria-label={kind} />
    : <i className={`mk mk-${kind}`} aria-hidden="true" />;
}
