import { useState } from "react";
import { SignalButton } from "./online";

// A card's Delete: the first tap asks, so a mis-tap on a phone deletes nothing.
export function DeleteButton({ name, onDelete }: { name: string; onDelete: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <SignalButton className="danger" onClick={() => setAsking(true)}>
        Delete
      </SignalButton>
    );
  return (
    <span className="confirm" role="group" aria-label={`Delete ${name}?`}>
      Delete {name}?{" "}
      <SignalButton className="danger" onClick={onDelete}>
        Yes, delete
      </SignalButton>{" "}
      <button onClick={() => setAsking(false)}>Cancel</button>
    </span>
  );
}
