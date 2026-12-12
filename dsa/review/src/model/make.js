/**
 * Building blocks for review questions (no DOM).
 *
 * A question as written: { id, unit, prompt, choices: [{ html, why, value? }], figure?, value? }, with the CORRECT
 * choice first; arrange() shuffles the choices by a hash of the id (the same order on every load) and sets
 * `answer`, the index of the correct one. Every choice carries `why`: why it is right, or what mistake leads to it.
 * Computed questions also carry `value` (the model's answer) and each choice's `value`, so the tests can check the
 * answer against an independent computation and check that no distractor is also right.
 */

/** [a, b, c] as text. */
export const list = (xs) => `[${xs.join(', ')}]`;
/** A visiting order: A, B, C. */
export const order = (xs) => xs.join(', ');

/** A choice: [html, why] or [html, why, value]. */
const choiceOf = ([html, why, value]) => (value === undefined ? { html, why } : { html, why, value });

/** A question with its choices as written (the correct one first). */
export function mcq(id, unit, prompt, choices, extra = {}) {
  return { id, unit, prompt, choices: choices.map(choiceOf), ...extra };
}

/**
 * The correct choice plus up to `n - 1` distractors, dropping any distractor whose text repeats an earlier choice
 * (a plausible mistake can land on the right answer for some inputs). Entries are [html, why, value?]; falsy
 * entries are skipped.
 */
export function options(correct, wrongs, n = 4) {
  const out = [correct];
  for (const w of wrongs) {
    if (out.length === n) break;
    if (w && !out.some((c) => c[0] === w[0])) out.push(w);
  }
  return out;
}

/** 32-bit FNV-1a hash of a string: the seed of a question's choice order. */
function hash(s) {
  let x = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 0x01000193);
  return x >>> 0;
}

/** Seeded RNG (mulberry32). */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(xs, r = Math.random) {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The question with its choices in a fixed pseudo-random order and `answer` pointing at the correct one. */
export function arrange(q) {
  const idx = shuffle(q.choices.map((_, i) => i), rng(hash(q.id)));
  return { ...q, choices: idx.map((i) => q.choices[i]), answer: idx.indexOf(0) };
}
