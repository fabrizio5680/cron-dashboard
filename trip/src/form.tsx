import { cloneElement, useId, type ReactElement, type ReactNode, type RefObject } from "react";
import { SignalButton } from "./online";

// The Add and Edit sheets for Places and Stays, in Google Maps' own form idiom: a title naming the thing with where it
// came from beneath, outlined fields of one height with small labels above, errors under their field, Save on the right.

export type Errors = Partial<Record<string, string>>;

// Material Symbols paths, drawn at 20px in the text colour.
export const ICON = {
  search: "M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14",
  place: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7m0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5",
  touch: "M9 11.24V7.5a2.5 2.5 0 0 1 5 0v3.74c1.21-.81 2-2.18 2-3.74C16 5.01 13.99 3 11.5 3S7 5.01 7 7.5c0 1.56.79 2.93 2 3.74m9.84 4.63-4.54-2.26c-.17-.07-.35-.11-.54-.11H13v-6c0-.83-.67-1.5-1.5-1.5S10 6.67 10 7.5v10.74l-3.43-.72c-.08-.01-.15-.03-.24-.03-.31 0-.59.13-.79.33l-.79.8 4.94 4.94c.27.27.65.44 1.06.44h6.79c.75 0 1.33-.55 1.44-1.28l.75-5.27c.01-.07.02-.14.02-.2 0-.62-.38-1.16-.91-1.38",
  link: "M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1M8 13h8v-2H8zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5",
};
export const Icon = ({ d }: { d: string }) => (
  <svg className="icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden focusable="false">
    <path d={d} fill="currentColor" />
  </svg>
);

// The sheet's title, and beneath it where the item came from (a Google match and its address, a dropped pin, a link).
export const FormHead = ({ title, source }: { title: string; source?: ReactNode }) => (
  <header className="form-head">
    <h2>{title}</h2>
    {source && <p className="provenance">{source}</p>}
  </header>
);

// One field: its label above the control, an optional hint, and its error under it. The hint and error sit outside the
// <label>, so the control's accessible name is the label alone; they are tied to it by aria-describedby instead.
export function Field({ label, hint, error, prefix, children }: {
  label: string;
  hint?: ReactNode;
  error?: string;
  prefix?: string; // shown inside the field before the value, e.g. "€"; not part of the name
  children: ReactElement<Record<string, unknown>>;
}) {
  const id = useId();
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const control = cloneElement(children, { "aria-invalid": error ? true : undefined, "aria-describedby": described });
  return (
    <div className="field">
      <label>
        <span className="field-label">{label}</span>
        {prefix ? (
          <span className="affix">
            <span aria-hidden>{prefix}</span>
            {control}
          </span>
        ) : (
          control
        )}
      </label>
      {hint && <small id={`${id}-hint`} className="field-hint">{hint}</small>}
      {error && <small id={`${id}-error`} className="field-error" role="alert">{error}</small>}
    </div>
  );
}

// Cancel as text, Save filled, at the right: the one way forward is the obvious one.
// needsSignal: a create, so Save is disabled offline even if the form was opened online (only edits queue).
export const FormActions = ({ onCancel, save = "Save", needsSignal }: { onCancel: () => void; save?: string; needsSignal?: boolean }) => {
  const Save = needsSignal ? SignalButton : "button";
  return (
    <div className="form-actions">
      <button type="button" className="text" onClick={onCancel}>
        Cancel
      </button>
      <Save type="submit" className="primary">
        {save}
      </Save>
    </div>
  );
};

// After a failed Save, focus moves to the first field with an error (for a chip group, its first chip). Called from
// the submit handler, once the errors have rendered, so clearing an error while typing never moves focus.
export function focusInvalid(form: RefObject<HTMLElement | null>) {
  requestAnimationFrame(() => {
    const bad = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    (bad?.matches('[role="radiogroup"]') ? bad.querySelector<HTMLElement>("button") : bad)?.focus();
  });
}
