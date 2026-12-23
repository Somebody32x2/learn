/**
 * The lecture's 16-px stroke icons as SVG strings (`icon.play`, `icon.arrow`, …): the control bar, the player, the
 * course home and the shell's back link. A module of its own so the course home can use them without loading the
 * player.
 */
const S = (d, extra = '') => `<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"${extra}>${d}</svg>`;
export const icon = {
  play: S('<path class="fill" d="M4.75 2.9v10.2c0 .5.55.8.97.53l7.9-5.1a.63.63 0 0 0 0-1.06l-7.9-5.1a.63.63 0 0 0-.97.53z"/>'),
  pause: S('<rect class="fill" x="3.75" y="2.75" width="3" height="10.5" rx=".8"/><rect class="fill" x="9.25" y="2.75" width="3" height="10.5" rx=".8"/>'),
  prev: S('<path d="M12 3.5 6.5 8l5.5 4.5M4 3.5v9"/>'),
  next: S('<path d="M4 3.5 9.5 8 4 12.5M12 3.5v9"/>'),
  arrow: S('<path d="M3 8h10M9 4l4 4-4 4"/>'),
  back: S('<path d="M13 8H3M7 4 3 8l4 4"/>'),
  list: S('<path d="M6 4h7.5M6 8h7.5M6 12h7.5M2.75 4h.01M2.75 8h.01M2.75 12h.01"/>'),
  close: S('<path d="m4 4 8 8M12 4l-8 8"/>'),
  check: S('<path d="M3.5 8.5 6.5 11.5 12.5 4.5"/>'),
  cc: S('<rect x="1.75" y="3.25" width="12.5" height="9.5" rx="2"/><path d="M7 6.5a1.75 1.75 0 1 0 0 3M11.25 6.5a1.75 1.75 0 1 0 0 3"/>'),
  sound: S('<path d="M2.5 6v4h2.5l3.5 3V3L5 6z"/><path d="M11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.5a6.3 6.3 0 0 1 0 9"/>'),
  muted: S('<path d="M2.5 6v4h2.5l3.5 3V3L5 6z"/><path d="m11 6 3.5 4M14.5 6 11 10"/>'),
  try: S('<path d="M10.5 2.5 13.5 5.5 5.5 13.5H2.5v-3z"/>'),
  blanks: S('<path d="M2 5h12M2 11h3.5M10.5 11H14M7 11h2"/>'),
  workout: S('<path d="M4 1.75h5.5L12.5 4.75v9.5H4z"/><path d="M9.25 1.75v3.25h3.25M6 8.5h4.5M6 11h3"/>'),
  explain: S('<path d="M2.5 3.25h11v7.5h-6L4.5 13.25v-2.5h-2z"/>'),
  ask: S('<path d="M2.5 3.25h11v7.5h-6L4.5 13.25v-2.5h-2z"/><path d="M6.6 5.9a1.45 1.45 0 1 1 1.9 1.38c-.32.12-.5.4-.5.74v.18M8 9.6h.01"/>'),
  // a question mark in a circle: Why? (a step's prepared explanation)
  why: S('<circle cx="8" cy="8" r="6.25"/><path d="M6.35 6.2a1.7 1.7 0 1 1 2.3 1.6c-.4.15-.65.5-.65.9v.35M8 11.2h.01"/>'),
  lab: S('<path d="M6 2h4M6.75 2v4l-3.6 6.3A1.1 1.1 0 0 0 4.1 14h7.8a1.1 1.1 0 0 0 .95-1.7L9.25 6V2M5 10h6"/>'),
  scene: S('<rect x="1.75" y="3" width="12.5" height="10" rx="1.5"/>'),
  // a stack of question cards, the top one ticked: a practice deck (course home, end card)
  practice: S('<rect x="4.75" y="1.75" width="9.5" height="10.5" rx="1.5"/><path d="M1.75 4.75v8a1.5 1.5 0 0 0 1.5 1.5h7.5M7.25 7.1l1.6 1.6 3-3.2"/>'),
  dot: S('<circle class="fill" cx="8" cy="8" r="3"/>'),
};
