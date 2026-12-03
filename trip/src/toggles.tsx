import { useId, useState } from "react";

type Fields = Record<string, unknown>;

// A card's one-tap boxes save for every Member at once, so each save says what changed and offers the way back.
// Neither waits for the server (offline it answers only once signal returns); a later rejection goes to `failed`.
export function useFlip(save: (fields: Fields) => Promise<unknown>, failed: (e: unknown) => void) {
  const [undo, setUndo] = useState<{ text: string; back: Fields } | null>(null);
  const flip = (fields: Fields, back: Fields, text: string) => {
    save(fields).catch(failed);
    setUndo({ text, back });
  };
  const notice = undo && (
    <p role="status" className="notice">
      {undo.text}{" "}
      <button
        className="link"
        onClick={() => {
          save(undo.back).catch(failed);
          setUndo(null);
        }}
      >
        Undo
      </button>
    </p>
  );
  return { flip, notice };
}

// The "Pin locked" row of a Place or Stay card. Locked, the card hides Move pin and Change place, so it says how to get them back.
export function PinLock({ locked, onChange }: { locked: boolean; onChange: (locked: boolean) => void }) {
  const hint = useId();
  return (
    <>
      <label className="toggle">
        <input type="checkbox" checked={locked} aria-describedby={locked ? hint : undefined} onChange={(e) => onChange(e.target.checked)} /> Pin locked
      </label>
      {locked && (
        <small id={hint} className="toggle-hint">
          Untick to move the pin or change its place.
        </small>
      )}
    </>
  );
}
