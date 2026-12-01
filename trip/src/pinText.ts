// From this zoom a Place pin spells out its name; below it, crowded city views keep only the glyph and minutes.
export const NAME_ZOOM = 15;

// The text beside a pin's glyph: "Grey Area · 7′" zoomed in, "7′" zoomed out.
export function pinText(pin: { caption?: string; label?: string }, zoom: number | undefined): string {
  const name = pin.caption && zoom != null && zoom >= NAME_ZOOM ? pin.caption : undefined;
  return [name, pin.label].filter(Boolean).join(" · ");
}
