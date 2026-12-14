/**
 * Reusing another site's Gemini recordings (gen.mjs, for a course with `reuse` in voices.mjs): pure matching.
 * A recording ("section") is one Gemini request of the old site, with the blocks it read; a lecture line can be
 * cut out of it when the line's spoken words occur in the section's words as one contiguous run, in the same
 * Gemini voice. README.md, "Reusing physics2's recordings".
 *
 *   words(text) → [token]                  what matching compares: spoken() words, lowercased; letters, digits and
 *                                          apostrophes only (punctuation, pause tags, `$tex$` ignored)
 *   sectionsOf(manifests, timed) → [section]
 *       manifests: the old site's audio/<chapter>.json ({ blocks: [{ voice, text, src, start, end }] }); timed(src):
 *       whether the recording has Vosk words (words.json). One section per recording `src`:
 *       { src, voice, timed, words, blocks: [{ from, to, start, end }] } (`from`/`to`: the block's word range)
 *   findRun(line, words) → index | -1      first index where the tokens `line` occur in `words` as a contiguous run
 *   matchLine(sections, voice, line) → { section, at, block } | null
 *       where the tokens `line` can be cut from, in Gemini voice name `voice`: a timed section containing them
 *       (block null), else an untimed section's block that is exactly the line (cut at the block's start/end)
 *   cutTexts(section, at, n, text) → { texts, index }
 *       the texts for cues() around a line of n words at `at` ([before, line, after], empty ones left out) and
 *       which of them is the line
 *   reusableCounts(sections, lines, voices) → { <voice>: count }   lines (token arrays) each voice could reuse
 */
import { spoken } from './speech.mjs';

/** Shorter lines are never cut out of a recording: too little to place, and too likely to occur by chance. */
export const MIN_WORDS = 3;

export const words = (text) =>
  spoken(text, { warn: null, pauses: 'drop' })
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w && w !== "'");

export function sectionsOf(manifests, timed) {
  const bySrc = new Map();
  for (const m of manifests) {
    for (const b of m.blocks ?? []) {
      if (!b.src) continue;
      const owner = `${m.chapter}#${b.section}`;
      let s = bySrc.get(b.src);
      if (!s) bySrc.set(b.src, (s = { src: b.src, voice: b.voice, timed: timed(b.src), words: [], blocks: [], owner }));
      // identical requests share one recording: its blocks are listed once, from the first section that has it
      if (s.owner !== owner) continue;
      const w = words(b.text ?? '');
      s.blocks.push({ from: s.words.length, to: s.words.length + w.length, start: b.start ?? null, end: b.end ?? null });
      s.words.push(...w);
    }
  }
  return [...bySrc.values()].map(({ owner, ...s }) => s);
}

export function findRun(line, words) {
  if (!line.length) return -1;
  for (let i = 0; i + line.length <= words.length; i++) {
    let k = 0;
    while (k < line.length && words[i + k] === line[k]) k++;
    if (k === line.length) return i;
  }
  return -1;
}

export function matchLine(sections, voice, line) {
  if (line.length < MIN_WORDS) return null;
  for (const s of sections) {
    if (s.voice !== voice || !s.timed) continue;
    const at = findRun(line, s.words);
    if (at >= 0) return { section: s, at, block: null };
  }
  for (const s of sections) {
    if (s.voice !== voice || s.timed) continue;
    const block = s.blocks.find((b) => b.to - b.from === line.length && findRun(line, s.words.slice(b.from, b.to)) === 0);
    if (block) return { section: s, at: block.from, block };
  }
  return null;
}

export function cutTexts(section, at, n, text) {
  const before = section.words.slice(0, at).join(' ');
  const after = section.words.slice(at + n).join(' ');
  return { texts: [before, text, after].filter(Boolean), index: before ? 1 : 0 };
}

export function reusableCounts(sections, lines, voices) {
  return Object.fromEntries(voices.map((v) => [v, lines.filter((l) => matchLine(sections, v, l)).length]));
}
