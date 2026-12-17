/**
 * Narration voices and which course uses which (read by gen.mjs; not deployed).
 *
 * A voice is named by a slug; clips are `audio/<clipKey(slug, say)>.mp3`, so a lecture recorded in a new voice
 * gets new clip names and no cache ever serves an old recording. Each lecture plays in one voice: the first of
 * its candidates whose clips are all recorded (`pickVoice`), in this order:
 *
 *   upgrade   Gemini TTS, recorded a few requests a day on the free tier (gen.mjs --gemini N); replaces the
 *             lecture's `voice` recording once the whole lecture is done. A slug, or per lecture an object
 *             { '*': slug, '<lecture id>': slug, … } (`upgradeOf`)
 *   voice     Fish Audio S3 Pro, recorded in one run, or local Kokoro (recorded only with gen.mjs --kokoro, on a
 *             machine with the Kokoro venv and model: the desktop, never the Pi's daily run)
 *   previous  the voice index.json gives the lecture today (until a newer recording replaces it)
 *
 * `ready`: true when the course's lectures are final (QA and polish done), or the ids of the lectures that are.
 * Only ready lectures are recorded, so clips are not made for lines that are still changing. `private`: never
 * published to the public repo (daily.sh). `reuse`: a folder of the hub repo whose old Gemini recordings
 * (audio/<chapter>.json, tts/.raw/) gen.mjs cuts lines out of before recording them (reuse.mjs, README.md).
 */
export const VOICES = {
  'fish-ethan': { engine: 'fish', id: '536d3a5e000945adb7038665781a4aca' }, // Fish Official "Ethan"
  'fish-adrian': { engine: 'fish', id: 'bf322df2096a46f18c579d0baa36f41d' }, // Fish Official "Adrian"
  'fish-storyteller': { engine: 'fish', id: 'e686ae649ee44f219a108aacba206c1a' }, // "calm storyteller male" (community)
  // -2: the OS clips were re-cut on 2026-12-09 (cues.mjs); a new slug gives them new names, so no cache keeps the
  // old cuts. Bump it again after any --recut that changes published clips (gen.mjs --rename-voice).
  'gemini-charon-2': { engine: 'gemini', voice: 'Charon' },
  'gemini-achird': { engine: 'gemini', voice: 'Achird' },
  // Kokoro-82M (kokoro_say.py), US male; matrix's first voice, DSA's male voice
  'kokoro-michael': { engine: 'kokoro', voice: 'am_michael' },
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
  // Physics II (WashU PHYS 1742), converted from the hub's old physics2 chapter site, which it replaced on 2026-12-17:
  // Kokoro until Gemini has a lecture's every line, each lecture in the Gemini voice that can reuse the most of the
  // old site's recordings (gen.mjs --reuse-report). Last, so os and matrix get the daily Gemini quota first.
  physics2: {
    voice: 'kokoro-michael',
    // per lecture, the voice whose physics2 recordings it reuses most (gen.mjs --reuse-report, 2026-12-13)
    upgrade: {
      '*': 'gemini-achird',
      ...Object.fromEntries(['overview', 'charge', 'potential', 'dc-circuits', 'inductance', 'em-waves', 'nuclear'].map((id) => [id, 'gemini-charon-2'])),
    },
    ready: true, // all 21 lectures: structural + key tests, layout audit, phone run and a visual pass (2026-12-13)
    reuse: 'physics2',
  },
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

/** The Gemini voice of a lecture (`upgrade`: a slug, or { '*': slug, '<lecture id>': slug }); null when none. */
export function upgradeOf(cfg, lectureId) {
  const u = cfg.upgrade;
  return u && typeof u === 'object' ? (u[lectureId] ?? u['*'] ?? null) : (u ?? null);
}

/**
 * The voices whose clips of a lecture are kept when gen.mjs prunes: the one it plays (`playing`), its upgrade in
 * progress, and the course's `voice` until the upgrade has every line (whether or not this machine can record it).
 * `count(voice)` = clips of the lecture recorded in it.
 */
export function keptVoices(cfg, lectureId, playing, count, total) {
  const upgrade = upgradeOf(cfg, lectureId);
  const done = !!upgrade && count(upgrade) === total;
  return [...new Set([playing, upgrade, done ? null : cfg.voice].filter(Boolean))];
}

/**
 * Whether the course's `voice` records a lecture's missing lines. Fish (paid) skips a lecture already playing its
 * upgrade: after an edit Gemini records the new line, and the lecture keeps Gemini with that step captioned
 * meanwhile. Kokoro (free, local) fills every lecture its upgrade has not finished, even one playing the upgrade's
 * partial clips (physics2's, cut from the `reuse` recordings).
 */
export function recordsVoice(cfg, lectureId, playing, count, total) {
  if (!cfg.voice) return false;
  const upgrade = upgradeOf(cfg, lectureId);
  if (VOICES[cfg.voice].engine === 'kokoro') return !upgrade || count(upgrade) < total;
  return !upgrade || playing !== upgrade;
}

/** Every Gemini voice slug a course's `upgrade` names. */
export const upgradesOf = (cfg) => (cfg.upgrade && typeof cfg.upgrade === 'object' ? Object.values(cfg.upgrade) : [cfg.upgrade]).filter(Boolean);
