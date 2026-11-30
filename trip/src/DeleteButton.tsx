import { useState } from "react";

// A card's Delete: the first tap asks, so a mis-tap on a phone deletes nothing.
export function DeleteButton({ name, onDelete }: { name: string; onDelete: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <button className="danger" onClick={() => setAsking(true)}>
        Delete
      </button>
    );
  return (
    <span className="confirm" role="group" aria-label={`Delete ${name}?`}>
      Delete {name}?{" "}
      <button className="danger" onClick={onDelete}>
        Yes, delete
      </button>{" "}
      <button onClick={() => setAsking(false)}>Cancel</button>
    </span>
  );
}
