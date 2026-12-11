/**
 * Narration voices and which course uses which (read by gen.mjs; not deployed).
 *
 * A voice is named by a slug; clips are `audio/<clipKey(slug, say)>.mp3`, so a lecture recorded in a new voice
 * gets new clip names and no cache ever serves an old recording. Each lecture plays in one voice: the first of
 * its candidates whose clips are all recorded (`pickVoice`), in this order:
 *
 *   upgrade   Gemini TTS, recorded a few requests a day on the free tier (gen.mjs --gemini N); replaces the
 *             lecture's `voice` recording once the whole lecture is done
 *   voice     Fish Audio S3 Pro, recorded in one run
 *   previous  the voice index.json gives the lecture today (Kokoro, until a newer recording replaces it)
 *
 * `ready`: true when the course's lectures are final (QA and polish done), or the ids of the lectures that are.
 * Only ready lectures are recorded, so clips are not made for lines that are still changing. `private`: never
 * published to the public repo (daily.sh).
 */
export const VOICES = {
  'fish-ethan': { engine: 'fish', id: '536d3a5e000945adb7038665781a4aca' }, // Fish Official "Ethan"
  'fish-adrian': { engine: 'fish', id: 'bf322df2096a46f18c579d0baa36f41d' }, // Fish Official "Adrian"
  'fish-storyteller': { engine: 'fish', id: 'e686ae649ee44f219a108aacba206c1a' }, // "calm storyteller male" (community)
  // -2: the OS clips were re-cut on 2026-12-09 (cues.mjs); a new slug gives them new names, so no cache keeps the
  // old cuts. Bump it again after any --recut that changes published clips (gen.mjs --rename-voice).
  'gemini-charon-2': { engine: 'gemini', voice: 'Charon' },
  'gemini-achird': { engine: 'gemini', voice: 'Achird' },
};

export const COURSES = {
  // Ready = QA done (polisher → critic → fix-up; OS units 1-3 on 2026-12-04, the rest in 79a1eee on 2026-12-09).
  os: { voice: 'fish-adrian', upgrade: 'gemini-charon-2', ready: true },
  // block-matrices and jordan (unit 8) never went through QA.
  matrix: {
    voice: 'fish-ethan',
    upgrade: 'gemini-achird',
    ready: [
      'systems', 'row-reduction', 'vectors-span', 'solution-sets', 'independence', 'linear-maps', 'matrix-ops', 'inverses',
      'lu', 'subspaces', 'determinants', 'cramer-volume', 'review-1', 'vector-spaces', 'bases-coordinates', 'dimension-rank',
      'change-of-basis', 'markov', 'eigen', 'diagonalization', 'complex-dynamics', 'review-2', 'orthogonality', 'projections',
      'least-squares', 'inner-product-spaces', 'symmetric', 'quadratic-forms', 'svd',
    ],
  },
  foundations: { voice: 'fish-storyteller', ready: true },
  // QA done, but calc3 is in a second pass (dev/qa/LECTURE-PASS.md, "show the steps") that rewrites lines: only the
  // lectures that pass has finished. Add the rest as it finishes them.
  calc3: {
    voice: 'fish-ethan',
    ready: [
      'change-variables', 'divergence-theorem', 'double-general', 'double-rect', 'flux', 'gradient-geometry', 'green',
      'path-independence', 'polar-cyl-integrals', 'review-2', 'review-final', 'spherical-integrals', 'stokes',
      'surface-integrals', 'tangent-planes', 'triple-general', 'vector-fields',
    ],
  },
  'systems-lectures': { voice: 'fish-adrian', ready: ['threads', 'synchronization'], private: true }, // L19-L23 and the reviews stay Kokoro
  ldm: { voice: 'fish-storyteller', ready: true }, // Logic and Discrete Mathematics
};

/** Fish model: `s3-pro-free` (fair-use free tier) or `s3-pro` (billed per UTF-8 byte). */
export const FISH_MODEL = 's3-pro-free';
export const GEMINI_MODEL = 'gemini-3.8-flash-tts';
/** Gemini delivery direction (its `style`), the same for every request. */
export const GEMINI_STYLE =
  'A warm, clear lecturer talking one-on-one with a student. Unhurried, with a slight smile in the voice. Lean on the key terms, and let each idea land.';

/** Site encoding of every clip: mono 24 kHz, 48 kbps MP3 (about 360 KB a minute). */
export const ENCODING = { rate: 24000, bitrate: '48k' };

/**
 * The voice a lecture plays in: the first candidate with every clip recorded; when none is complete, the one with
 * the most clips (its missing steps get timed captions). `count(voice)` = clips of the lecture recorded in it.
 * Returns null when no candidate has any clip.
 */
export function pickVoice(candidates, count, total) {
  const seen = [...new Set(candidates.filter(Boolean))];
  const full = seen.find((v) => count(v) === total);
  if (full) return full;
  let best = null;
  for (const v of seen) if (count(v) > 0 && (!best || count(v) > count(best))) best = v;
  return best;
}
