import type { CSSProperties } from "react";

// Munich '72-style Pictograms on a 24px grid, solid fills (drawn in the "Interest pictograms" prototype board).
// Each is the inside of an <svg fill=…>; F stands for the fill wherever a part strokes instead.
const SHAPES: Record<string, string> = {
  cup: '<path d="M4 10h13v4a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z"/><path fill="none" stroke="F" stroke-width="2" d="M17 11.5h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M10.5 3c3.2 0 4.5 2 4.5 4.5-3.2 0-4.5-2-4.5-4.5z"/>',
  glass: '<path d="M5 4h14l-1.6 16H6.6z"/>',
  food: '<path d="M6 3h1.5v6h1V3H10v6h1V3h1.5v7a3 3 0 0 1-2.2 2.9V21H8.2v-8.1A3 3 0 0 1 6 10zM15 3c2.5 0 3.5 3 3.5 7.5H17V21h-2z"/>',
  park: '<path d="M12 2l7 11h-4.5l3.5 5H13v4h-2v-4H6l3.5-5H5z"/>',
  museum: '<path d="M12 2l10 5v2H2V7zM4 10.5h2.5v8H4zm4.5 0H11v8H8.5zm4.5 0h2.5v8H13zm4.5 0H20v8h-2.5zM2 20h20v2H2z"/>',
  music: '<path d="M9 4l11-2v13.5a3.5 3.5 0 1 1-2-3.2V6.4l-7 1.3v10.8A3.5 3.5 0 1 1 9 15.3z"/>',
  shop: '<path d="M4 8h16l-1 14H5z"/><path fill="none" stroke="F" stroke-width="2" d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10"/>',
  view: '<path fill-rule="evenodd" d="M3 7h4l2-3h6l2 3h4v13H3zm9 2.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/>',
  boat: '<path d="M2 15h20l-3 5H5zM6 13V8h7v5zm8.5 0V6H17v7z"/>',
  "must-see": '<path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z"/>',
  // The travel modes' own, never an Interest's (not in PICTOGRAMS).
  walk: '<circle cx="13.5" cy="3.8" r="2.2"/><path fill="none" stroke="F" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M12 8l-2 6.5 3.5 3v4.5M12 8l4.5 3.5M10 14.5L7.5 21.5M11.5 8.5L7 11"/>',
  bike: '<g fill="none" stroke="F" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><circle cx="5.5" cy="16" r="3.8"/><circle cx="18.5" cy="16" r="3.8"/><path d="M5.5 16L9.5 9h7L18.5 16M9.5 9l3.5 7H5.5M8 6h3"/></g>',
  tram: '<path fill-rule="evenodd" d="M7 3h10a3 3 0 0 1 3 3v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a3 3 0 0 1 3-3zm0 3v5h10V6zm0 8.5v1.5h2v-1.5zm8 0v1.5h2v-1.5z"/><path fill="none" stroke="F" stroke-width="2.2" stroke-linecap="round" d="M8 19l-2 3M16 19l2 3"/>',
  // The Stays' own, never an Interest's (not in PICTOGRAMS): a bed, and a booked one with a check above it.
  bed: '<path d="M2 18V6h2.5v7H21a1 1 0 0 1 1 1v4h-2.5v-2h-15v2z"/><rect x="6" y="8.5" width="5" height="3.2" rx="1"/><path d="M12.5 8.5H19a2 2 0 0 1 2 2v1.2h-8.5z"/>',
  "bed-check": '<path d="M2 21V11h2.5v5H21a1 1 0 0 1 1 1v4h-2.5v-2h-15v2z"/><rect x="6" y="12" width="5" height="3" rx="1"/><path fill="none" stroke="F" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M13 6l2.5 2.5L21 3"/>',
};

// A Pictogram as an image URL in one colour: for the map's <Pin glyphSrc>, which can't take markup.
export const pictogramUrl = (name: string, fill = "#000") =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${fill}">${SHAPES[name].replaceAll('"F"', `"${fill}"`)}</svg>`)}`;

// The mark inside a glyph chip or pin: the Pictogram as a mask in the text colour, or the initials as text.
export function Mark({ glyph, pictogram }: { glyph: string; pictogram?: string }) {
  if (!pictogram || !SHAPES[pictogram]) return <>{glyph}</>;
  return <span className="pictogram" data-pictogram={pictogram} style={{ "--shape": `url("${pictogramUrl(pictogram)}")` } as CSSProperties} />;
}
