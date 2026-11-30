/**
 * Bloom filters: model and frame builders (no DOM). Every figure and quiz answer in the Bloom filter
 * chapter comes from here.
 *
 * A Bloom filter (Burton Bloom, 1970) stores a set S of n items in an array of m bits, all 0 at first,
 * using k hash functions h0, ..., h(k-1), each mapping an item to a bit index 0..m-1.
 * add(x) sets the k bits h0(x), ..., h(k-1)(x) to 1. query(x) answers "maybe in S" if all k bits are 1 and
 * "not in S" as soon as one is 0. Bits are only ever set, so an item that was added is never rejected
 * (no false negatives); an item that was never added can find all its bits set by others (a false positive).
 *
 * The hash functions use double hashing (Kirsch and Mitzenmacher, 2006): two base hashes of the string,
 *   a = FNV-1a(x) mod m,   b = 1 + (FNV-1a'(x) mod (m - 1)),   h_i(x) = (a + i * b) mod m,
 * where FNV-1a is the 32-bit Fowler-Noll-Vo hash over the UTF-16 code units and FNV-1a' the same hash
 * started from a different offset basis. b is never 0, so when m is prime the k indexes of one item are
 * all different (for k < m). The lesson's filters use prime m.
 *
 * The false positive rate after n items, treating the bits as independent:
 *   p = (1 - e^(-kn/m))^k,   minimized at k = (m/n) ln 2, where p = 2^-k and m/n = log2(1/p) / ln 2.
 *
 *   hashes(x, m, k)            the k bit indexes of x
 *   create(m, k)               an empty filter { m, k, bits: [0 | 1], items: [] }
 *   add(filter, x)             a new filter with x added (filters are never changed in place)
 *   query(filter, x)           { idx, bits, maybe, firstZero }   firstZero: position in idx of the first 0, or -1
 *   fpRate(m, n, k)            the formula above
 *   bestK(m, n)                (m/n) ln 2, the real-valued minimizer
 *   bestIntK(m, n)             the integer k >= 1 with the smallest fpRate
 *   bitsPerItem(p)             m/n needed for rate p with the best k: log2(1/p) / ln 2 (about 1.44 log2(1/p))
 *   M, K, WORDS                the lesson's filter: m = 23 bits, k = 3, five words
 *   examples(filter)           { present, absent, fp }: a stored word, a rejected word, a false positive
 *   filterFrame(filter, opts)  one frame: the bit array with indexes, a word above wired to its bits, the set below
 *   insertFrames(m, k, words)  two frames per word: its k indexes, then the bits set
 *   queryFrames(filter, x)     one frame per bit checked (stopping at the first 0), then the verdict
 *   heroFrames()               looping home figure: inserts, then a false positive
 *
 * Item ids: bit `b<i>`, index label `i<i>`, the word being added or queried `word`, the stored set `set`.
 * Link ids: `h<j>` from the word to the bit of its j-th hash.
 */

const FNV_BASIS = 0x811c9dc5;
const FNV_BASIS_2 = 0x9747b28c; // any other 32-bit value gives an unrelated second hash
const FNV_PRIME = 0x01000193;

export function fnv1a(str, basis = FNV_BASIS) {
  let h = basis >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, FNV_PRIME) >>> 0;
  }
  return h;
}

export function hashes(x, m, k) {
  const a = fnv1a(x) % m;
  const b = 1 + (fnv1a(x, FNV_BASIS_2) % (m - 1));
  return Array.from({ length: k }, (_, i) => (a + i * b) % m);
}

export const create = (m, k) => ({ m, k, bits: Array(m).fill(0), items: [] });

export function add(filter, x) {
  const bits = [...filter.bits];
  for (const i of hashes(x, filter.m, filter.k)) bits[i] = 1;
  return { ...filter, bits, items: [...filter.items, x] };
}

export function query(filter, x) {
  const idx = hashes(x, filter.m, filter.k);
  const bits = idx.map((i) => filter.bits[i]);
  const firstZero = bits.indexOf(0);
  return { idx, bits, maybe: firstZero === -1, firstZero };
}

export const fpRate = (m, n, k) => (1 - Math.exp((-k * n) / m)) ** k;
export const bestK = (m, n) => (m / n) * Math.LN2;
export function bestIntK(m, n) {
  const lo = Math.max(1, Math.floor(bestK(m, n)));
  return fpRate(m, n, lo) <= fpRate(m, n, lo + 1) ? lo : lo + 1;
}
export const bitsPerItem = (p) => Math.log2(1 / p) / Math.LN2;

/** The lesson's filter. */
export const M = 23;
export const K = 3;
export const WORDS = ['cat', 'dog', 'owl', 'fox', 'bee'];
/** Words tried as queries, in order, when looking for a rejected word and a false positive. */
export const CANDIDATES = ['ant', 'bat', 'cow', 'elk', 'emu', 'gnu', 'hen', 'pig', 'rat', 'yak', 'ape', 'eel', 'jay', 'ram', 'koi', 'cod', 'asp', 'boa', 'doe', 'kid'];

export function build(m, k, words) {
  return words.reduce(add, create(m, k));
}

/** A stored word, the first candidate rejected with some bits 1 and some 0, and the first false positive. */
export function examples(filter, candidates = CANDIDATES) {
  const out = candidates.filter((w) => !filter.items.includes(w));
  const absent = out.find((w) => !query(filter, w).maybe && query(filter, w).bits.some((b) => b === 1)) ?? out.find((w) => !query(filter, w).maybe);
  const fp = out.find((w) => query(filter, w).maybe);
  return { present: filter.items[filter.items.length - 1], absent, fp };
}

/** The stored words that hash to bit i. */
export const owners = (filter, i) => filter.items.filter((w) => hashes(w, filter.m, filter.k).includes(i));

/* ---------- frames ---------- */

const PITCH = 32;
const WORD_Y = -150;

/**
 * One frame. word: drawn above the array and wired to the indexes in idx (all of them, or `wired` of them).
 * roles: keyed by item or link id; bits that are 1 default to 'info'.
 */
export function filterFrame(filter, { word, idx = [], wired = idx.length, roles = {}, tags = {}, caption, badge } = {}) {
  const items = [];
  const links = [];
  const R = {};
  const x = (i) => (i - (filter.m - 1) / 2) * PITCH;
  filter.bits.forEach((bit, i) => {
    items.push({ id: `b${i}`, x: x(i), y: 0, shape: 'rect', w: 28, h: 30, text: String(bit) });
    items.push({ id: `i${i}`, x: x(i), y: 26, shape: 'label', text: String(i), cls: 'index', pick: false });
    if (bit) R[`b${i}`] = 'info';
  });
  if (word != null) {
    items.push({ id: 'word', x: 0, y: WORD_Y, shape: 'rect', w: Math.max(56, 12 * word.length + 24), h: 34, text: word, pick: false });
    idx.slice(0, wired).forEach((i, j) => links.push({ id: `h${j}`, from: 'word', to: `b${i}`, directed: true }));
  }
  items.push({ id: 'set', x: 0, y: 66, shape: 'label', text: `S = { ${filter.items.join(', ')} }`, pick: false });
  return { items, links, roles: { ...R, ...roles }, tags, caption, badge };
}

const b = (s) => `<b>${s}</b>`;
const list = (xs) => xs.join(', ');
const hlist = (idx) => idx.map((i, j) => `h<sub>${j}</sub> = ${i}`).join(', ');

export function insertFrames(m, k, words) {
  let f = create(m, k);
  const frames = [filterFrame(f, { caption: `An empty Bloom filter: ${b(`m = ${m}`)} bits, all 0, and ${b(`k = ${k}`)} hash functions. Nothing is stored yet, so every query would say \u201cnot in S\u201d.` })];
  for (const w of words) {
    const idx = hashes(w, m, k);
    const roles = Object.fromEntries(idx.map((i, j) => [`b${i}`, 'path']).concat(idx.map((_, j) => [`h${j}`, 'path'])));
    frames.push(filterFrame(f, { word: w, idx, roles, caption: `add(${b(w)}): hash it ${k} times: ${hlist(idx)}.` }));
    const before = f;
    f = add(f, w);
    const fresh = idx.filter((i) => !before.bits[i]);
    const old = idx.filter((i) => before.bits[i]);
    const set = Object.fromEntries(fresh.map((i) => [`b${i}`, 'new']).concat(idx.map((_, j) => [`h${j}`, 'found'])));
    frames.push(
      filterFrame(f, {
        word: w,
        idx,
        roles: set,
        caption: `Set bits ${b(list(idx))} to 1. ${old.length ? `${old.length === 1 ? `Bit ${old[0]} was` : `Bits ${list(old)} were`} already 1 (from ${list([...new Set(old.flatMap((i) => owners(before, i)))])}): ${old.length === 1 ? 'it stays' : 'they stay'} 1, and the filter cannot tell who set ${old.length === 1 ? 'it' : 'them'}.` : 'All of them were 0.'} ${f.bits.filter(Boolean).length} of ${m} bits are now 1.`,
      }),
    );
  }
  return frames;
}

export function queryFrames(filter, x) {
  const q = query(filter, x);
  const stored = filter.items.includes(x);
  const checked = q.maybe ? q.idx.length : q.firstZero + 1;
  const frames = [filterFrame(filter, { word: x, idx: q.idx, wired: 0, caption: `query(${b(x)}): compute the same ${filter.k} hashes as add would: ${hlist(q.idx)}. Then check those bits.` })];
  const roles = {};
  for (let j = 0; j < checked; j++) {
    const i = q.idx[j];
    const one = q.bits[j] === 1;
    roles[`b${i}`] = one ? 'found' : 'bad';
    roles[`h${j}`] = one ? 'found' : 'path';
    const who = owners(filter, i);
    frames.push(
      filterFrame(filter, {
        word: x,
        idx: q.idx,
        wired: j + 1,
        roles: { ...roles },
        caption: one
          ? `Bit h<sub>${j}</sub> = ${i} is ${b(1)}${who.length && !(stored && who.length === 1 && who[0] === x) ? ` (set by ${list(who)})` : ''}. ${j + 1 < filter.k ? 'Keep checking.' : 'That was the last one.'}`
          : `Bit h<sub>${j}</sub> = ${i} is ${b(0)}. If ${x} had been added, add would have set this bit, and bits are never cleared. So ${x} is ${b('certainly not in S')}: stop without checking the rest.`,
      }),
    );
  }
  let caption;
  if (!q.maybe) caption = `Answer: ${b('not in S')}. A single 0 is proof, so the query stopped after ${checked} of its ${filter.k} bits. While a filter is far from full, most absent items are rejected after a check or two.`;
  else if (stored) caption = `All ${filter.k} bits are 1: answer ${b('maybe in S')}, and ${x} really is in S. A stored item always gets this answer: its own add set every one of these bits.`;
  else {
    const by = q.idx.map((i) => `${i} by ${list(owners(filter, i))}`).join('; ');
    caption = `All ${filter.k} bits are 1, so the answer is ${b('maybe in S')}, but ${x} was never added: a ${b('false positive')}. Other words set those bits (${by}). The filter keeps no record of which word set which bit, so it cannot tell.`;
  }
  const verdict = !q.maybe ? 'bad' : stored ? 'found' : 'warn';
  frames.push(filterFrame(filter, { word: x, idx: q.idx, wired: checked, roles: { ...roles, word: verdict }, tags: { word: [!q.maybe ? 'no' : stored ? 'yes' : 'false +'] }, caption }));
  return frames;
}

export function heroFrames() {
  const f = build(M, K, WORDS);
  return [...insertFrames(M, K, WORDS), ...queryFrames(f, examples(f).fp)];
}
