import { useState, type ReactNode } from "react";
import { SignalButton } from "./online";
import type { TripSettings } from "./trips";

const TIME_ZONES = Intl.supportedValuesOf("timeZone");

// Create and Trip settings share this form: name, start and end dates, IANA time zone. `children` adds fields (create: copy Interests).
export function TripForm({ initial, submitLabel, onSubmit, onCancel, children }: {
  initial: TripSettings;
  submitLabel: string;
  onSubmit: (settings: TripSettings) => Promise<unknown>;
  onCancel: () => void;
  children?: ReactNode;
}) {
  const [s, setS] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof TripSettings) => (e: { target: { value: string } }) => setS({ ...s, [k]: e.target.value });
  return (
    <form
      className="sheet"
      onSubmit={async (e) => {
        e.preventDefault();
        const name = s.name.trim();
        if (!name) return setError("the name can't be blank"); // `required` lets a name of only spaces through
        setBusy(true);
        setError(null);
        try {
          await onSubmit({ ...s, name });
        } catch (err) {
          setError((err as Error).message);
          setBusy(false);
        }
      }}
    >
      <label>
        Name <input value={s.name} onChange={set("name")} required />
      </label>
      <label>
        Start date <input type="date" value={s.startDate} onChange={set("startDate")} required />
      </label>
      <label>
        End date <input type="date" value={s.endDate} min={s.startDate} onChange={set("endDate")} required />
      </label>
      <label>
        Time zone
        <select value={s.timeZone} onChange={set("timeZone")}>
          {TIME_ZONES.map((z) => (
            <option key={z}>{z}</option>
          ))}
        </select>
      </label>
      {children}
      {error && <p role="alert">Could not save: {error}</p>}
      <div>
        <SignalButton type="submit" disabled={busy}>
          {submitLabel}
        </SignalButton>{" "}
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
