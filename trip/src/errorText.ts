// A caught value as text for an alert or notice.
export const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));
