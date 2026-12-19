const symbols = {
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zm6-3v15m6-12v15"/><path d="m5 14 2-4m10 4 2-4"/>',
  photo: '<path d="M3 7h5l2-3h4l2 3h5l1 2v9l-2 2H4l-2-2V9Z"/><circle cx="12" cy="13" r="4.2"/><path d="M18 10h1"/>',
  menu: '<circle cx="12" cy="12" r="3.3"/><path d="m10 2-.7 2.4-2 .9-2.1-1.2L2.5 7l1.2 2.3-.6 1.6L1 12v1.6l2.8.8.9 2-1 1.8 2.6 2.5 2.2-1.3 1.7.6.8 2h2.6l.9-2.2 1.9-.8 2.1 1 2.3-2.7-1.2-2 .7-1.8 2.1-.6v-2.8l-2.4-.7-.9-1.9 1.2-2.1-2.7-2.3-2.1 1.4-1.9-.6L13 2Z"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6"/>',
  close: '<path d="M5 5l14 14M19 5 5 19"/>',
  full: '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5m11 5h5v-5"/>',
  back: '<path d="m9 4-7 7 7 7m-6-7h12c7 0 8 7 3 9"/>',
  plus: '<path d="M4 12h16m-8-8v16"/>',
  minus: '<path d="M4 12h16"/>',
  target: '<circle cx="12" cy="12" r="7"/><path d="M2 12h6m8 0h6M12 2v6m0 8v6m-1-6 1-1 1 1-1 1Z"/>',
  explore: '<path d="m12 2 9 19-9-5-9 5Z"/><path d="M12 5v11"/>',
  star: '<path d="m12 1 2.9 7.9 7.9 3.1-7.9 3.1-2.9 7.8-3-7.8L1 12l8-3.1Z"/>',
  wind: '<path d="M1 9h12c5 0 4-6 .7-6-2.7 0-3.1 2-3.1 2M3 12h16a3.2 3.2 0 1 0-3-4M1 15h10a3 3 0 1 1-2.5 4"/>',
  sun: '<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  download: '<path d="M3 16v5h18v-5M12 3v13m-5-5 5 5 5-5"/>',
  mouse: '<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 3v6m-6 1h12"/>',
  mountain: '<path d="M1 19 10 4l6 10 3-4 4 9M6 13l4-1 4 1"/>',
  eye: '<path d="M1 12C7 2 17 2 23 12 17 22 7 22 1 12Z"/><circle cx="12" cy="12" r="3.5"/>',
  up: '<path d="M12 21V4M5 11l7-7 7 7"/>',
  down: '<path d="M12 3v17m-7-7 7 7 7-7"/>',
}
export type Icon = keyof typeof symbols
export function icon(name: Icon) {
  return (
    '<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
    symbols[name] +
    '</svg>'
  )
}
export const seal = `<svg class="seal" aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">
  <path d="M14 48A25 25 0 1 1 51 48M18 50Q32 62 46 50" opacity=".9"/>
  <path d="M10 39 25 19l8 12 6-8 13 17M6 44h28c7 0 8-6 4-7-3-.7-4.6 1.5-4.5 3M21 40h-7l11-16L35 36M20 48h29M50 44h8"/>
  <circle cx="40" cy="16" r="4" fill="currentColor" stroke="none"/>
  <path d="M2 36h12M48 36h14M22 57l10 5 10-5M32 1l3 3-3 3-3-3Z"/>
</svg>`
