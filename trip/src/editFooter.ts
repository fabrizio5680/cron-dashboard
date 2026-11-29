// The one authorship line on the Place card, Stay card and Interest edit sheet.
// Pure: pass editedAt as a Date (Firestore Timestamp.toDate()).

export type Authorship = { addedBy: string; editedBy?: string; editedAt?: Date };

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "always" });
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 86400],
  ["month", 30 * 86400],
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
];

function relative(then: Date, now: Date) {
  const seconds = (now.getTime() - then.getTime()) / 1000;
  const [unit, size] = UNITS.find(([, size]) => seconds >= size) ?? [];
  return unit ? rtf.format(-Math.floor(seconds / size!), unit) : "just now";
}

const who = (email: string, memberEmails: string[]) => email.split("@")[0] + (memberEmails.includes(email) ? "" : " (left)");

// "Added by ana · edited by marco (left), 2 days ago", or "Added by ana" when never edited.
export function editFooter({ addedBy, editedBy, editedAt, memberEmails, now }: Authorship & { memberEmails: string[]; now: Date }) {
  const added = `Added by ${who(addedBy, memberEmails)}`;
  return editedBy && editedAt ? `${added} · edited by ${who(editedBy, memberEmails)}, ${relative(editedAt, now)}` : added;
}
