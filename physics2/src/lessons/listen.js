/**
 * Narration length of each chapter in minutes, as its Listen button shows it (audio/<id>.json: the sum of the
 * blocks' durations). The contents pages list these without fetching every narration; tests/menu.test.js checks
 * them against audio/, so regenerating a narration (tts/gen.mjs) means updating its number here.
 */
export const listenMinutes = {
  'overview': 9,
  'charge': 4,
  'field': 8,
  'gauss': 7,
  'potential': 8,
  'capacitance': 8,
  'current': 6,
  'dc-circuits': 7,
  'rc': 5,
  'magnetic-force': 6,
  'magnetic-sources': 6,
  'induction': 7,
  'inductance': 7,
  'em-waves': 7,
  'rays': 7,
  'interference': 6,
  'diffraction': 7,
  'photons': 7,
  'atoms': 8,
  'nuclear': 9,
  'equations': 4,
};
