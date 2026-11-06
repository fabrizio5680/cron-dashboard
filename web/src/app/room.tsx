import type { Status } from "../firebase";

// The notch: status by form, not only hue. fail = solid, warning = outlined, success = a faint tick.
export function Notch({ status, label }: { status: Status; label?: boolean }) {
  return label
    ? <span className={`notch notch-${status}`} role="img" aria-label={status} />
    : <span className={`notch notch-${status}`} aria-hidden="true" />;
}

const fmt = new Intl.DateTimeFormat(undefined, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
export const when = (ts: string) => fmt.format(new Date(ts));
