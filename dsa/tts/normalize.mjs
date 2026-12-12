/**
 * Speech normalization for Kokoro (pure functions, no I/O).
 *   plain(say)  -> display text for the manifest / browser voice (no tags, no shouting)
 *   speak(say)  -> [{ text, pause }]: pieces to synthesize, pause = ms of silence after each piece
 * Scripts say math in words already (README, "Writing"); this only fixes how a few words are read.
 */

/** Topic folders with no narration: review/ is drills and problem cards, with little to read aloud. */
export const UNNARRATED = ['review/'];

const PAUSES = { 'short pause': 300, pause: 600, 'long pause': 900 };
const MAX_CHUNK = 400; // Kokoro truncates long inputs (~510 phonemes); stay well below

/** Acronyms read letter by letter. */
const SPELL = ['AVL', 'BST', 'BSTs', 'ADT', 'ADTs', 'DFS', 'BFS', 'MST', 'MSTs', 'CFG', 'CFGs', 'PQ', 'PQs', 'CPU', 'ID', 'IDs', 'API',
  'LIFO', 'FIFO', 'CSE', 'CLRS', 'SSA', 'URL', 'IP', 'JSON', 'HTML', 'LRU', 'OS', 'CS'];
/** Upper-case words kept as written (spoken as words or already fine); everything else ALL CAPS is emphasis. */
const KEEP = new Set(['RAM', 'ASCII', 'NULL', 'OK', 'I', 'A', 'DEF', 'NIL', 'DAG', 'DAGs', 'X', 'Y', 'Z', 'N', 'K', 'M', 'P', 'E', 'S', 'B', 'T', 'C', 'R', 'V', 'G', 'H', 'D', 'F', 'L', 'U', 'W']);
/** Words that never follow the article "a": after them, a is a letter. */
const AFTER_NAME = 'is|are|was|were|equals|equal|over|times|to|and|or|on|in|at|as|of|from|with|by|into|onto|under|above|below|becomes|goes|moves|has|had|stays|sits|gets|wins|calls|grows|sinks|rises|then|but|so|plus|minus|divided|touches|reaches|points|comes|itself|alone|children|changes|counts|says|means|less|leaves';

const LEX = [
  [/\bpqSort\b/g, 'P Q sort'], [/\bDAGs\b/g, 'dags'], [/\bDAG\b/g, 'dag'],
  [/\bdownheap\b/gi, 'down-heap'], [/\bupheap\b/gi, 'up-heap'],
  // The letter a as a name (the master theorem's a, restructure's a, vertex A): espeak reads it as the article
  // "uh". It is a name when a word that never follows the article comes next, when punctuation follows it, or
  // when it is a capital A inside a sentence. "eigh" is how espeak says the letter.
  [new RegExp(`\\b[aA](?= (?:${AFTER_NAME})\\b(?!-))`, 'g'), 'eigh'],
  [/\b[aA](?=\s*[,.;:!?)]|\s*$)/g, 'eigh'],
  [/(?<![.!?:]\s+|^)\bA\b/g, 'eigh'],
  // camelCase method names: removeMin -> remove min, replaceKey -> replace key
  [/\b([a-z]+)((?:[A-Z][a-z]+)+)\b/g, (_, a, b) => `${a} ${b.replace(/([A-Z])/g, ' $1').trim().toLowerCase()}`],
];

const letters = (w) => {
  const plural = /[A-Z0-9]s$/.test(w);
  const core = plural ? w.slice(0, -1) : w;
  return core.split('').join(' ') + (plural ? "'s" : '');
};

/** Display text: tags removed, shouted emphasis lowered (acronyms kept). */
export function plain(say) {
  return say.replace(/<[^>]+>/g, ' ').replace(/\b[A-Z]{3,}\b/g, (w) => (KEEP.has(w) || SPELL.includes(w) ? w : w.toLowerCase())).replace(/\s+/g, ' ').trim();
}

/** One piece of text (no tags) -> what Kokoro should read. */
export function normalize(text) {
  let t = text;
  for (const [re, to] of LEX) t = t.replace(re, to);
  const spell = new RegExp(`(?<![\\w-])(${[...SPELL].sort((a, b) => b.length - a.length).join('|')})(?![\\w-])`, 'g');
  t = t.replace(spell, (w) => letters(w));
  t = t.replace(/\b[A-Z][A-Z0-9]{1,}\b/g, (w) => (KEEP.has(w) || /\d/.test(w) ? w : w.toLowerCase())); // emphasis -> normal case
  t = t.replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();
  return t;
}

/** Split on sentence boundaries into chunks of at most `max` characters (a single long sentence splits on commas/spaces). */
export function chunk(text, max = MAX_CHUNK) {
  const sentences = text.match(/[^.!?;:]+(?:[.!?;:]+|$)\s*/g) ?? [text];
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
    else for (const w of s.split(/(?<=,)\s+|\s+/)) push(`${w} `);
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** Narration text -> pieces to synthesize with silence after each. */
export function speak(say) {
  const pieces = [];
  const re = /<([^>]+)>/g;
  let last = 0;
  let m;
  const add = (seg, pause) => {
    const parts = chunk(normalize(seg));
    parts.forEach((text, i) => pieces.push({ text, pause: i === parts.length - 1 ? pause : 0 }));
    if (!parts.length && pause && pieces.length) pieces.at(-1).pause += pause;
  };
  while ((m = re.exec(say))) {
    add(say.slice(last, m.index), PAUSES[m[1].trim().toLowerCase()] ?? 0);
    last = re.lastIndex;
  }
  add(say.slice(last), 0);
  return pieces.filter((p) => p.text || p.pause);
}
