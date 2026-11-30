/**
 * Skip lists: model and frame builders (no DOM). Every figure and quiz answer in the skip list chapter
 * comes from here.
 *
 * Follows Goodrich & Tamassia: a skip list is a series of lists S0, S1, ..., Sh. Every list starts with
 * the sentinel -infinity and ends with +infinity; S0 holds every key in order, each list is a subsequence
 * of the one below, and the top list Sh holds only the two sentinels. A key's TOWER is its positions in
 * S0, S1, ..., S(t-1); t is its tower height. SkipSearch(k) starts at -infinity in Sh and repeats
 * "drop down one level, then scan forward while the next key is <= k" until it has scanned S0; it returns
 * the position in S0 of the largest key <= k (-infinity if there is none). Insert searches, adds k to S0
 * after that position, then flips a fair coin: heads promotes k one level up (walking left from the last
 * position to the first tower that reaches the next level, then up), tails stops. A promotion to the top
 * level Sh first adds a new sentinel-only level above it, so Sh stays empty. Remove deletes the whole
 * tower and then the levels that became empty, keeping exactly one sentinel-only top level.
 * Coin flips come from an explicit list or a seeded PRNG, so every figure is reproducible.
 *
 * A skip list is { towers: [{ key, height }] sorted by key, h }; h = the largest tower height (0 when
 * empty), so level i holds the keys whose height is > i. Keys are distinct finite numbers.
 *
 *   EXAMPLE                         the lesson's list (keys 12 to 55, h = 5)
 *   fromTowers(pairs)               list from [[key, height], ...] (any order)
 *   levels(list)                    [S0, S1, ..., Sh]: the keys of each level, ascending (no sentinels)
 *   skipSearch(list, k)             { at, found, steps }   at: largest key <= k (-Infinity: the sentinel)
 *   insert(list, k, coin)           { list, inserted, height, steps }   coin: () => boolean (true = heads)
 *   remove(list, k)                 { list, removed, height, steps }
 *   flips(seq)                      a coin that plays back seq (true = heads), then tails forever
 *   randomCoin(rng)                 a coin from a PRNG returning [0, 1)
 *   rng(seed)                       deterministic PRNG (LCG) for reproducible figures
 *   build(keys, coin)               insert the keys one by one
 *   positions(list)                 key positions over all levels (sentinels not counted)
 *   listFrame(list, opts)           one frame: every level as a row of boxes, right and down links
 *   searchFrames(list, k)           one frame per step of SkipSearch(k)
 *   insertFrames(list, k, coin)     the search in one frame, then one frame per level of the new tower
 *   removeFrames(list, k)           the search in one frame, then the tower highlighted, then gone
 *   heroFrames()                    looping home figure: a search, an insert and a remove
 *
 * Item ids: key box `k<key>_<level>`, sentinels `lo<level>` (-infinity) and `hi<level>` (+infinity), level
 * label `lv<level>`. Link ids: right link `r<level>_<a>_<b>`, down link `d<a>_<level>` (from level to
 * level - 1), where a and b are a key, `lo` or `hi`.
 */

const NEG = -Infinity;
const POS = Infinity;

/** The lesson's list, shaped like Goodrich & Tamassia's skip list figure. [key, tower height]. */
export const EXAMPLE = fromTowers([
  [12, 2], [17, 5], [20, 1], [25, 4], [31, 3], [38, 2], [39, 1], [44, 2], [50, 1], [55, 4],
]);

export function fromTowers(pairs) {
  const towers = pairs.map(([key, height]) => ({ key, height })).sort((a, b) => a.key - b.key);
  return { towers, h: towers.reduce((m, t) => Math.max(m, t.height), 0) };
}

export function levels(list) {
  return Array.from({ length: list.h + 1 }, (_, i) => list.towers.filter((t) => t.height > i).map((t) => t.key));
}

export const positions = (list) => list.towers.reduce((s, t) => s + t.height, 0);

/** The key after `at` in a level (+Infinity: the sentinel). */
const after = (level, at) => level.find((x) => x > at) ?? POS;
/** The key before `at` in a level (-Infinity: the sentinel). */
const before = (level, at) => level.findLast((x) => x < at) ?? NEG;

export function skipSearch(list, k) {
  const lv = levels(list);
  let i = list.h;
  let at = NEG;
  const steps = [{ kind: 'start', level: i, at, next: after(lv[i], at) }];
  while (i > 0) {
    i--;
    steps.push({ kind: 'drop', level: i, at, next: after(lv[i], at) });
    while (after(lv[i], at) <= k) {
      const from = at;
      at = after(lv[i], at);
      steps.push({ kind: 'scan', level: i, from, at, next: after(lv[i], at) });
    }
  }
  return { at, found: at === k, steps };
}

export function flips(seq) {
  let i = 0;
  return () => Boolean(seq[i++]);
}

export const randomCoin = (r) => () => r() < 0.5;

/** Deterministic PRNG (32-bit LCG) so figures and tests reproduce. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

export function insert(list, k, coin) {
  const search = skipSearch(list, k);
  const steps = [...search.steps];
  if (search.found) {
    steps.push({ kind: 'exists', key: k });
    return { list, inserted: false, height: list.towers.find((t) => t.key === k).height, steps };
  }
  const lv = levels(list);
  let h = list.h;
  let p = search.at; // the position the next level of the tower goes after
  let i = 0;
  for (;;) {
    const grow = i >= h; // promoting into the top level: add an empty level above it first
    if (grow) h++;
    let walked = [];
    if (i > 0) {
      // G&T: while above(p) is null, p <- prev(p); then p <- above(p).
      const up = before(lv[i] ?? [], k);
      walked = (lv[i - 1] ?? []).filter((x) => x > up && x < k && x <= p).reverse();
      p = up;
    }
    steps.push({ kind: 'place', level: i, key: k, pred: p, next: after(lv[i] ?? [], p), walked, grow, h });
    const heads = coin();
    i++;
    if (!heads) {
      steps.push({ kind: 'tails', key: k, height: i, h });
      break;
    }
    steps.push({ kind: 'heads', key: k, level: i });
  }
  const towers = [...list.towers, { key: k, height: i }].sort((a, b) => a.key - b.key);
  return { list: { towers, h }, inserted: true, height: i, steps };
}

export function remove(list, k) {
  const search = skipSearch(list, k);
  const steps = [...search.steps];
  if (!search.found) {
    steps.push({ kind: 'missing', key: k, at: search.at });
    return { list, removed: false, height: 0, steps };
  }
  const height = list.towers.find((t) => t.key === k).height;
  const towers = list.towers.filter((t) => t.key !== k);
  const h = towers.reduce((m, t) => Math.max(m, t.height), 0);
  steps.push({ kind: 'tower', key: k, height });
  steps.push({ kind: 'removed', key: k, height, oldH: list.h, h });
  return { list: { towers, h }, removed: true, height, steps };
}

export function build(keys, coin) {
  let list = { towers: [], h: 0 };
  for (const k of keys) list = insert(list, k, coin).list;
  return list;
}

/* ---------- frames ---------- */

const PITCH = 56; // between columns
const LEVEL = 60; // between levels
const BOX = { w: 42, h: 30 };

const col = (key) => (key === NEG ? 'lo' : key === POS ? 'hi' : String(key));
export const boxId = (key, level) => (key === NEG ? `lo${level}` : key === POS ? `hi${level}` : `k${key}_${level}`);
export const rightId = (level, a, b) => `r${level}_${col(a)}_${col(b)}`;
export const downId = (key, level) => `d${col(key)}_${level}`;
export const fmt = (key) => (key === NEG ? '\u2212\u221e' : key === POS ? '+\u221e' : String(key));

/**
 * One frame of the whole list. roles / tags keyed by item or link id.
 * extra: a tower { key, height } drawn in its column although it is not in `list` (an insert in progress).
 * h: draw levels S0 to Sh (defaults to list.h).
 */
export function listFrame(list, { roles = {}, tags = {}, extra, h = list.h, caption, badge } = {}) {
  const towers = extra ? [...list.towers, extra].sort((a, b) => a.key - b.key) : list.towers;
  const items = [];
  const links = [];
  const n = towers.length;
  const x = (c) => c * PITCH;
  const y = (i) => -i * LEVEL;
  for (let i = 0; i <= h; i++) {
    items.push({ id: `lv${i}`, x: -46, y: y(i), shape: 'label', text: `S${i}`, cls: 'index', pick: false });
    const row = [NEG, ...towers.filter((t) => t.height > i).map((t) => t.key), POS];
    items.push({ id: boxId(NEG, i), x: x(0), y: y(i), shape: 'rect', ...BOX, text: fmt(NEG) });
    items.push({ id: boxId(POS, i), x: x(n + 1), y: y(i), shape: 'rect', ...BOX, text: fmt(POS) });
    row.forEach((key, c) => {
      if (c > 0) links.push({ id: rightId(i, row[c - 1], key), from: boxId(row[c - 1], i), to: boxId(key, i) });
      if (i > 0) links.push({ id: downId(key, i), from: boxId(key, i), to: boxId(key, i - 1) });
    });
  }
  towers.forEach((t, c) => {
    for (let i = 0; i < t.height; i++) items.push({ id: boxId(t.key, i), x: x(c + 1), y: y(i), shape: 'rect', ...BOX, text: String(t.key) });
  });
  return { items, links, roles, tags, caption, badge };
}

const b = (s) => `<b>${s}</b>`;
const S = (i) => `S<sub>${i}</sub>`;

/** Roles for a search in progress: the path so far, the current position, the next key compared. */
function searchRoles(steps, upto, k) {
  const roles = {};
  for (let j = 0; j <= upto; j++) {
    const s = steps[j];
    if (j > 0) roles[boxId(steps[j - 1].at, steps[j - 1].level)] = 'path';
    if (s.kind === 'drop') roles[downId(s.at, s.level + 1)] = 'path';
    if (s.kind === 'scan') roles[rightId(s.level, s.from, s.at)] = 'path';
  }
  const s = steps[upto];
  roles[boxId(s.at, s.level)] = 'visit';
  roles[boxId(s.next, s.level)] = s.next <= k ? 'info' : 'warn';
  return roles;
}

function searchCaption(s, k, h) {
  if (s.kind === 'start') return `SkipSearch(${b(k)}): start at the top-left position, ${fmt(NEG)} in ${S(h)}. ${S(h)} holds only the sentinels, so drop down right away.`;
  const where = s.kind === 'drop' ? `Drop down to ${S(s.level)}, still at ${b(fmt(s.at))}.` : `Scan forward in ${S(s.level)} to ${b(fmt(s.at))}.`;
  const then = s.next <= k ? 'scan forward' : s.level === 0 ? `${S(0)} is the bottom, so stop` : 'drop down';
  return `${where} The next key is ${b(fmt(s.next))}, ${s.next <= k ? '\u2264' : '&gt;'} ${k}: ${then}.`;
}

export function searchFrames(list, k, run = skipSearch(list, k)) {
  const { steps } = run;
  const frames = steps.map((s, j) =>
    listFrame(list, { roles: searchRoles(steps, j, k), tags: { [boxId(s.at, s.level)]: ['p'] }, caption: searchCaption(s, k, list.h) }),
  );
  const end = steps.at(-1);
  const roles = searchRoles(steps, steps.length - 1, k);
  delete roles[boxId(end.next, 0)];
  roles[boxId(end.at, 0)] = run.found ? 'found' : 'visit';
  const drops = steps.filter((s) => s.kind === 'drop').length;
  const scans = steps.filter((s) => s.kind === 'scan').length;
  frames.push(
    listFrame(list, {
      roles,
      tags: { [boxId(end.at, 0)]: ['p'] },
      caption: `The search returns p = ${b(fmt(end.at))}, the largest key \u2264 ${k} in ${S(0)}. ${run.found ? `It equals ${k}: ${b('found')}.` : `It is not ${k}, so ${k} is ${b('not in the list')}${end.at === NEG ? ' (every key is larger)' : ''}; an insert of ${k} would go right after it.`} Work: ${drops} drops and ${scans} scan steps.`,
    }),
  );
  return frames;
}

/** The finished search as one frame (the whole path outlined), for insert and remove. */
function searchSummary(list, k, then) {
  const f = searchFrames(list, k).at(-1);
  const run = skipSearch(list, k);
  f.caption = `First SkipSearch(${b(k)}), path outlined: it returns p = ${b(fmt(run.at))} in ${S(0)}, the largest key \u2264 ${k}; ${then}.`;
  return f;
}

/** The search in one frame, then one frame per level of the new tower, then the final list. */
export function insertFrames(list, k, coin) {
  const run = insert(list, k, coin);
  if (!run.inserted) return searchFrames(list, k);
  const frames = [searchSummary(list, k, `${k} is not there yet, so it goes right after p`)];
  const placed = run.steps.filter((s) => s.kind === 'place');
  placed.forEach((s, j) => {
    const roles = { [boxId(k, s.level)]: 'new', [rightId(s.level, s.pred, k)]: 'found', [rightId(s.level, k, s.next)]: 'found', [boxId(s.pred, s.level)]: 'path' };
    if (s.level > 0) roles[downId(k, s.level)] = 'found';
    for (const w of s.walked) roles[boxId(w, s.level - 1)] = 'info';
    let caption;
    if (s.level === 0) caption = `Insert ${b(k)} into ${S(0)} right after p = ${fmt(s.pred)}, the position the search returned. Then flip a coin.`;
    else {
      const from = placed[j - 1].pred;
      const walk = s.walked.length
        ? `${s.walked.map(fmt).join(', ')} ${s.walked.length === 1 ? 'has' : 'have'} no box in ${S(s.level)}: walk left from ${fmt(from)} to ${b(fmt(s.pred))}, the first position that does, and go up.`
        : `${b(fmt(s.pred))} has a box in ${S(s.level)}: go up from it.`;
      caption = `${b('Heads')}: promote ${k} to ${S(s.level)}. ${s.grow ? `${S(s.level)} was the top level, so first add a new empty level ${S(s.h)} above it (h is now ${s.h}). ` : ''}${walk} Link ${k} in after it, above its own box. Flip again.`;
    }
    frames.push(listFrame(list, { extra: { key: k, height: s.level + 1 }, h: s.h, roles, caption }));
  });
  const last = run.steps.at(-1);
  const roles = {};
  for (let i = 0; i < last.height; i++) roles[boxId(k, i)] = 'found';
  frames.push(
    listFrame(run.list, {
      roles,
      caption: `${b('Tails')}: stop. ${k}\u2019s tower has height ${b(last.height)} (${last.height === 1 ? `only ${S(0)}` : `${S(0)} to ${S(last.height - 1)}`}): one level for the first box plus one for every heads. ${run.list.h > list.h ? `The list grew to h = ${run.list.h}.` : `h stays ${run.list.h}.`}`,
    }),
  );
  return frames;
}

export function removeFrames(list, k) {
  const run = remove(list, k);
  if (!run.removed) return searchFrames(list, k);
  const frames = [searchSummary(list, k, `key(p) = ${k}, so ${k} is there`)];
  const roles = {};
  for (let i = 0; i < run.height; i++) {
    roles[boxId(k, i)] = 'remove';
    if (i > 0) roles[downId(k, i)] = 'dim';
  }
  const lv = levels(list);
  for (let i = 0; i < run.height; i++) {
    roles[boxId(before(lv[i], k), i)] = 'info';
    roles[boxId(after(lv[i], k), i)] = 'info';
  }
  frames.push(
    listFrame(list, {
      roles,
      caption: `Found ${b(k)} in ${S(0)}. Its tower has height ${run.height}: remove the position in ${S(0)} and every position above it. At each of those levels the neighbors on either side (blue) get linked to each other, O(1) work per level.`,
    }),
  );
  const done = run.list;
  const nb = {};
  for (let i = 0; i < run.height; i++) nb[rightId(i, before(lv[i], k), after(lv[i], k))] = 'found';
  frames.push(
    listFrame(done, {
      roles: nb,
      caption: `${k} is gone from every level. ${done.h < list.h ? `${S(done.h + 1)}${list.h - done.h > 1 ? ` to ${S(list.h)}` : ''} held only sentinels now, and one sentinel-only level on top is enough: remove ${list.h - done.h === 1 ? 'it' : 'them'}, h = ${b(done.h)}.` : `Every level still holds keys or is the single empty top level ${S(done.h)}, so h stays ${done.h}.`}`,
    }),
  );
  return frames;
}

export function heroFrames() {
  const coin = [true, true, false];
  const search = searchFrames(EXAMPLE, 50);
  const ins = insertFrames(EXAMPLE, 42, flips(coin));
  const rem = removeFrames(insert(EXAMPLE, 42, flips(coin)).list, 42).slice(-2);
  return [...search, ...ins, ...rem];
}
