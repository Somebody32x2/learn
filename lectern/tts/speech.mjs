/**
 * Narration text → what the voice is sent (pure, dependency-free ESM; used by tts/gen.mjs and the lecture tests).
 *
 * A lecture `say` writes math as `$tex${spoken words}` and code as `` `code`{spoken words} ``: captions show the
 * TeX / code, the voice reads the words. Pause tags `<short pause>`, `<pause>`, `<long pause>` mark silences.
 *
 *   spoken(say, { warn, pauses }) → string   words only: `$tex${words}` → words, stray `$…$` dropped (warned),
 *                                            LEX applied. `pauses`: 'break' (default) turns pause tags into
 *                                            sentence breaks (Gemini: it would read a tag aloud), 'fish' into Fish
 *                                            Audio's `[break]` / `[long-break]`, 'drop' removes them
 *   pieces(say, { warn, max }) → [{ text, pause }]   what Kokoro synthesizes: the spoken text between pause tags,
 *                                            in chunks of at most `max` characters split at sentence boundaries;
 *                                            `pause` = ms of silence after the chunk (PAUSES)
 *   LEX                                      [regex, replacement] spoken forms of notation and abbreviations
 *
 * Note: clip names hash the raw `say` (core/hash.js clipKey), not the output here. After changing LEX, delete the
 * affected mp3s (gen.mjs --redo <regex>) or bump VERSION in lectern/src/core/hash.js to re-record everything.
 */

const SUP = { 'ⁿ': 'n', '²': 'two', '³': 'three', '¹': 'one', '⁴': 'four', 'ᵐ': 'm', 'ᵏ': 'k' };
const WORD = { 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', n: 'n', m: 'm', k: 'k', p: 'p' };

/** Spoken forms of notation, acronyms and abbreviations. Order matters (earlier rules run first). */
export const LEX = [
  // Latin abbreviations.
  [/\be\.g\.(?=\s|,|$)/gi, 'for example'],
  [/\bi\.e\.(?=\s|,|$)/gi, 'that is'],
  [/\bvs\.(?=\s|$)/gi, 'versus'],
  [/\bcf\.(?=\s|$)/gi, 'compare'],
  [/\betc\.(?=\s*$)/gi, 'and so on.'],
  [/\betc\./gi, 'and so on'],
  // Spaces: Rⁿ, R^n, ℝ^3, R^{m} → "R n", "R three".
  [/(?:\bR|ℝ)\^\{?([0-9a-z])\}?/g, (_, e) => `R ${WORD[e] ?? e}`],
  [/(?:\bR|ℝ)([ⁿ²³¹⁴ᵐᵏ])/g, (_, e) => `R ${SUP[e]}`],
  [/ℝ/g, 'R'],
  // Transpose / inverse written with superscripts.
  [/\b([A-Z])ᵀ/g, '$1 transpose'],
  [/\b([A-Z])\^T\b/g, '$1 transpose'],
  [/\b([A-Z])⁻¹/g, '$1 inverse'],
  [/\b([A-Z])\^\{?-1\}?/g, '$1 inverse'],
  // Acronyms and short forms.
  [/\bRREF\b/g, 'R-R-E-F'],
  [/\bREF\b/g, 'R-E-F'],
  [/\biff\b/g, 'if and only if'],
  [/\bgcd\b/gi, 'G C D'],
  [/\blcm\b/gi, 'L C M'],
  [/\bdet\b/g, 'determinant'],
  [/\bNul\b/g, 'null'],
  [/\bQED\b/g, 'Q E D'],
  [/\bWLOG\b/g, 'without loss of generality'],
  [/\bWashU\b/g, 'Wash U'],
  [/\bMATH (\d)(\d)(\d)(\d)\b/g, 'math $1 $2 $3 $4'],
  [/\bLU\b/g, 'L U'],
  [/\bIH\b/g, 'I H'],
  [/\bEVT\b/g, 'E V T'],
  [/\b([jkmnp])th\b/g, (_, l) => ({ j: 'jayth', k: 'kayth', m: 'emth', n: 'enth', p: 'peeth' })[l]],
  [/\bdu\b/g, 'd u'],
  [/\barc(sin|cos|tan)\b/g, (_, f) => `arc ${{ sin: 'sine', cos: 'cosine', tan: 'tan' }[f]}`],
  [/\bsin\b/g, 'sine'],
  [/\bcos\b/g, 'cosine'],
  [/\bxi\b/gi, 'zye'], // read as the Roman numeral eleven otherwise
  [/\b([uvxyz])([uvxyz])([uvxyz])?(?![\w'’])/g, (_, a, b, c) => [a, b, c].filter(Boolean).join(' ')], // yz-plane
  // Systems vocabulary (os/): acronyms read letter by letter, kernel names read as their parts.
  [/\bAArch64\b/g, 'A arch sixty four'],
  [/\bEEVDF\b/g, 'E E V D F'],
  [/\bASIDs\b/g, 'A S I Dees'],
  [/\bASID\b/g, 'A S I D'],
  [/\blibc\b/g, 'lib C'],
  [/\bsysfs\b/g, 'sys F S'],
  [/\bsoftirq(s?)\b/g, 'soft I R Q$1'],
  [/\bkobject(s?)\b/g, 'K object$1'],
  [/\binode(s?)\b/g, 'eye node$1'],
  [/\bepoll\b/g, 'E poll'],
  [/\bvruntime\b/g, 'V runtime'],
  [/\bOSTEP\b/g, 'O step'],
  [/\bFAT\b/g, 'fat'],
  [/\bXOR\b/g, 'ex or'],
  [/(\d)\s*KB\b/g, '$1 kilobytes'],
  // Symbols that slip into plain narration.
  [/(\d)\s*×\s*(\d)/g, '$1 by $2'],
  [/\s*→\s*/g, ' to '],
  [/\s*×\s*/g, ' times '],
  [/\s*≤\s*/g, ' at most '],
  [/\s*≥\s*/g, ' at least '],
  [/\s*≠\s*/g, ' is not equal to '],
  [/\s*⇒\s*/g, ' implies '],
  [/\s*⇔\s*/g, ' if and only if '],
  [/\s*∈\s*/g, ' in '],
  [/−(?=\d)/g, 'minus '],
];

const TAG = /<\s*(short pause|long pause|pause)\s*>/gi;
const FISH_PAUSE = { 'short pause': '[break]', pause: '[break]', 'long pause': '[long-break]' };
/** Kokoro: the silence (ms) a pause tag becomes. */
export const PAUSES = { 'short pause': 300, pause: 600, 'long pause': 900 };
const MAX_CHUNK = 400; // Kokoro truncates long inputs (~510 phonemes); stay well below

/** `$tex${words}` and `\`code\`{words}` → words; leftover `$…$` and bare `\`…\`` handled. */
function mathToWords(say, warn) {
  let t = say.replace(/\$((?:[^$\\]|\\.)+)\$\{([^}]*)\}/g, (_, _tex, words) => words);
  t = t.replace(/`([^`]+)`\{([^}]*)\}/g, (_, _code, words) => words); // `code`{spoken} → spoken
  t = t.replace(/\$((?:[^$\\]|\\.)+)\$/g, (m) => {
    warn?.(`speech: dropped unspoken math ${m} in "${say.slice(0, 80)}"`);
    return '';
  });
  t = t.replace(/`([^`]+)`/g, (_, code) => code); // bare `code` → code text
  return t;
}

function applyLex(text) {
  let t = text;
  for (const [re, to] of LEX) t = t.replace(re, to);
  return t;
}

const tidy = (t) =>
  t
    .replace(/[*_`#]/g, '')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

/** Words the voice should read (see the header for `pauses`). */
export function spoken(say, { warn = console.warn, pauses = 'break' } = {}) {
  const t = mathToWords(String(say ?? ''), warn);
  // LEX runs on the text between pause tags, so no rule can touch a tag.
  const parts = t.split(TAG);
  let out = '';
  for (let i = 0; i < parts.length; i += 2) {
    out += applyLex(parts[i]);
    const tag = parts[i + 1]?.toLowerCase().replace(/\s+/g, ' ');
    if (!tag) continue;
    if (pauses === 'fish') out += ` ${FISH_PAUSE[tag]} `;
    else if (pauses === 'break' && out.trim() && !/[.!?;:,]\s*$/.test(out)) out = `${out.trimEnd()}. `;
    else out += ' ';
  }
  return tidy(out);
}

/** Splits text at sentence boundaries into chunks of at most `max` characters (a longer sentence at spaces). */
function chunk(text, max) {
  const sentences = text.match(/.+?(?:[.!?;:]+(?=\s|$)|$)\s*/gs) ?? []; // "3.5" is not a boundary
  const out = [];
  let cur = '';
  const push = (s) => {
    if (cur && (cur + s).length > max) {
      out.push(cur.trim());
      cur = '';
    }
    cur += s;
  };
  for (const s of sentences) {
    if (s.length <= max) push(s);
    else for (const w of s.split(/\s+/)) push(`${w} `);
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** What Kokoro synthesizes for a `say` (see the header). Tags never sit inside `$…${…}`, so the raw say splits on them. */
export function pieces(say, { warn = console.warn, max = MAX_CHUNK } = {}) {
  const parts = String(say ?? '').split(TAG);
  const out = [];
  for (let i = 0; i < parts.length; i += 2) {
    for (const text of chunk(spoken(parts[i], { warn, pauses: 'drop' }), max)) out.push({ text, pause: 0 });
    const tag = parts[i + 1]?.toLowerCase().replace(/\s+/g, ' ');
    if (tag && out.length) out.at(-1).pause += PAUSES[tag];
  }
  if (out.length) out.at(-1).pause = 0; // a clip ends on its last word
  return out;
}
