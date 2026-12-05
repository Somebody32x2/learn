/**
 * A sorted map stored as an array of entries in increasing key order (no DOM). Every query uses one
 * binary search, findIndex; the nearest-key methods are a step left or right of its answer.
 *
 *   fromKeys(keys, values?)       sorted array of entries { id, key, value? } (keys distinct)
 *   findIndex(arr, k, opts)       { index, frames, steps }: index of k if present, else the smallest j with
 *                                 arr[j].key > k (arr.length if none). One frame per comparison.
 *   ceilingEntry / floorEntry / higherEntry / lowerEntry (arr, k)
 *                                 { entry | null, index, frames } least key >= k, greatest <= k, least > k, greatest < k
 *   firstEntry(arr), lastEntry(arr)
 *   subMap(arr, k1, k2)           entries with k1 <= key < k2, { entries, frames }
 *   put(arr, k, v?), remove(arr, k)  { arr, frames, shifted, replaced | removed }
 *   rowFrame(arr, opts)           one frame: the entries as a row of boxes, index under each
 *
 * Item ids: entry box `s<id>`, cell `c<i>`, index label `i<i>`, the end marker `end` (index n).
 */

export const PITCH = 52;

export function fromKeys(keys, values) {
  return keys
    .map((key, i) => (values ? { id: `e${i}`, key, value: values[i] } : { id: `e${i}`, key }))
    .sort((a, b) => a.key - b.key);
}

const label = (e) => (e.value === undefined || e.value === null ? String(e.key) : `${e.key}: ${e.value}`);

/**
 * opts: roles (by item id), tags (by index: cell pills, e.g. lo / mid / hi), end (show the slot at index n),
 * float { entry, at } a key hovering above index `at`, slots (fix the layout width), w (box width).
 */
export function rowFrame(arr, { roles = {}, tags = {}, end = false, float = null, slots = arr.length, w, caption, badge } = {}) {
  const W = w ?? Math.max(46, ...arr.map((e) => 12 + 8.5 * label(e).length));
  const P = Math.max(PITCH, W + 6);
  const items = [];
  const T = {};
  const n = Math.max(slots, arr.length);
  for (let i = 0; i < n; i++) {
    items.push({ id: `c${i}`, x: i * P, y: 0, shape: 'rect', w: W, h: 36, text: '', cls: 'slot', pick: false });
    items.push({ id: `i${i}`, x: i * P, y: 31, shape: 'label', text: String(i), cls: 'index', pick: false });
  }
  arr.forEach((e, i) => items.push({ id: `s${e.id}`, x: i * P, y: 0, shape: 'rect', w: W, h: 36, text: label(e) }));
  if (end) items.push({ id: 'end', x: arr.length * P, y: 0, shape: 'label', text: 'end', cls: 'index', pick: false });
  if (float) items.push({ id: `s${float.entry.id}`, x: float.at * P, y: -72, shape: 'rect', w: W, h: 36, text: label(float.entry) });
  for (const [i, list] of Object.entries(tags)) T[Number(i) === arr.length && end ? 'end' : `c${i}`] = list;
  return { items, links: [], roles, tags: T, caption, badge };
}

const b = (x) => `<b>${x}</b>`;

/** Binary search. Stops at a match; otherwise lo ends one past hi, at the first key larger than k. */
export function findIndex(arr, k, { F = rowFrame, what = `findIndex(${k})`, frames = [] } = {}) {
  let lo = 0;
  let hi = arr.length - 1;
  let steps = 0;
  const end = true;
  frames.push(F(arr, { end, tags: arr.length ? { 0: ['lo'], [hi]: [...(hi === 0 ? ['lo'] : []), 'hi'] } : {}, caption: `${what}: binary search over indices ${lo} to ${hi}.` }));
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const m = arr[mid];
    steps++;
    const tags = {};
    const add = (i, t) => (tags[i] ??= []).push(t);
    add(lo, 'lo');
    add(mid, 'mid');
    add(hi, 'hi');
    if (m.key === k) {
      frames.push(F(arr, { end, tags, roles: { [`s${m.id}`]: 'found' }, caption: `mid = \u230a(${lo} + ${hi})/2\u230b = ${mid}: key ${m.key} = ${k}. <b>Found</b> at index ${mid} after ${steps} comparison${steps === 1 ? '' : 's'}.` }));
      return { index: mid, frames, steps };
    }
    const right = m.key < k;
    const roles = { [`s${m.id}`]: 'visit' };
    arr.forEach((e, i) => {
      if (right ? i < mid : i > mid) roles[`s${e.id}`] = 'dim';
    });
    frames.push(F(arr, { end, tags, roles, caption: `mid = \u230a(${lo} + ${hi})/2\u230b = ${mid}: key ${m.key} ${right ? '<' : '>'} ${k}, so ${k} can only be to the ${right ? 'right' : 'left'}: ${right ? `lo = ${mid + 1}` : `hi = ${mid - 1}`}.` }));
    if (right) lo = mid + 1;
    else hi = mid - 1;
  }
  frames.push(F(arr, {
    end,
    tags: { [lo]: ['j'] },
    roles: lo < arr.length ? { [`s${arr[lo].id}`]: 'path' } : {},
    caption: `lo = ${lo} > hi = ${hi}: ${k} is not here. Index ${b(lo)} is where it would go: ${lo < arr.length ? `${arr[lo].key} there is the first key larger than ${k}` : 'every key is smaller than it'}${lo > 0 ? `, and ${arr[lo - 1].key} at index ${lo - 1} is the last key smaller` : ''}.`,
  }));
  return { index: lo, frames, steps };
}

const NAMES = {
  ceiling: ['ceilingEntry', 'the least key \u2265'],
  floor: ['floorEntry', 'the greatest key \u2264'],
  higher: ['higherEntry', 'the least key >'],
  lower: ['lowerEntry', 'the greatest key <'],
};

function nearest(kind, arr, k) {
  const [name, desc] = NAMES[kind];
  const r = findIndex(arr, k, { what: `${name}(${k}), ${desc} ${k}` });
  const j = r.index;
  const hit = j < arr.length && arr[j].key === k;
  let idx;
  let why;
  if (kind === 'ceiling') {
    idx = j;
    why = hit ? `${k} itself is present, and ${k} \u2265 ${k}.` : `index ${j} holds the first key larger than ${k}.`;
  } else if (kind === 'higher') {
    idx = hit ? j + 1 : j;
    why = hit ? `${k} is present but not > ${k}: step one to the right.` : `index ${j} holds the first key larger than ${k}.`;
  } else if (kind === 'floor') {
    idx = hit ? j : j - 1;
    why = hit ? `${k} itself is present, and ${k} \u2264 ${k}.` : `the key just left of index ${j} is the last one smaller than ${k}.`;
  } else {
    idx = j - 1;
    why = `the key just left of index ${j} is the last one smaller than ${k}${hit ? ` (${k} itself is not < ${k})` : ''}.`;
  }
  const entry = idx >= 0 && idx < arr.length ? arr[idx] : null;
  r.frames.push(rowFrame(arr, {
    end: true,
    roles: entry ? { [`s${entry.id}`]: 'found' } : {},
    tags: entry ? { [idx]: ['j'] } : {},
    caption: entry ? `${name}(${k}) = ${b(entry.key)}: ${why}` : `${name}(${k}) = ${b('null')}: ${idx < 0 ? `no key is ${kind === 'floor' ? '\u2264' : '<'} ${k}` : `no key is ${kind === 'ceiling' ? '\u2265' : '>'} ${k}`}.`,
  }));
  return { entry, index: entry ? idx : -1, frames: r.frames };
}

export const ceilingEntry = (arr, k) => nearest('ceiling', arr, k);
export const floorEntry = (arr, k) => nearest('floor', arr, k);
export const higherEntry = (arr, k) => nearest('higher', arr, k);
export const lowerEntry = (arr, k) => nearest('lower', arr, k);
export const firstEntry = (arr) => arr[0] ?? null;
export const lastEntry = (arr) => arr.at(-1) ?? null;

export function subMap(arr, k1, k2) {
  const r = findIndex(arr, k1, { what: `subMap(${k1}, ${k2}): find where ${k1} starts` });
  const out = [];
  for (let j = r.index; j < arr.length && arr[j].key < k2; j++) out.push(arr[j]);
  const roles = Object.fromEntries(arr.map((e) => [`s${e.id}`, out.includes(e) ? 'found' : 'dim']));
  r.frames.push(rowFrame(arr, { end: true, roles, caption: `Walk right from index ${r.index} while the key is < ${k2}: ${out.length ? out.map((e) => e.key).join(', ') : 'no keys'}. O(log n + s) for s keys reported.` }));
  return { entries: out, frames: r.frames };
}

export function put(arr0, k, v) {
  const arr = arr0.slice();
  const frames = [];
  const r = findIndex(arr, k, { what: `put(${k}${v === undefined ? '' : `, ${v}`})`, frames });
  const j = r.index;
  if (j < arr.length && arr[j].key === k) {
    const old = arr[j];
    arr[j] = { ...old, ...(v === undefined ? {} : { value: v }) };
    frames.push(rowFrame(arr, { end: true, roles: { [`s${old.id}`]: 'found' }, caption: `${k} is already a key: replace its value. Nothing moves.` }));
    return { arr, frames, shifted: 0, replaced: true };
  }
  const id = `e${arr.reduce((m, e) => Math.max(m, Number(e.id.slice(1)) + 1), 0)}`;
  const entry = v === undefined ? { id, key: k } : { id, key: k, value: v };
  const shifted = arr.length - j;
  const slots = arr.length + 1;
  frames.push(rowFrame(arr, { slots, float: { entry, at: j }, roles: { [`s${id}`]: 'visit', ...Object.fromEntries(arr.slice(j).map((e) => [`s${e.id}`, 'path'])) }, caption: `${k} belongs at index ${j}. ${shifted ? `The ${shifted} entr${shifted === 1 ? 'y' : 'ies'} from index ${j} on must each shift one slot right first.` : 'It goes at the end: nothing to shift.'}` }));
  arr.splice(j, 0, entry);
  frames.push(rowFrame(arr, { roles: { [`s${id}`]: 'new' }, caption: `Inserted at index ${j} after ${shifted} shift${shifted === 1 ? '' : 's'}. The search was O(log n); the shifting is O(n) in the worst case.` }));
  return { arr, frames, shifted, replaced: false };
}

export function remove(arr0, k) {
  const arr = arr0.slice();
  const frames = [];
  const r = findIndex(arr, k, { what: `remove(${k})`, frames });
  const j = r.index;
  if (j >= arr.length || arr[j].key !== k) return { arr: arr0, frames, shifted: 0, removed: null };
  const [e] = arr.splice(j, 1);
  frames[frames.length - 1].roles[`s${e.id}`] = 'remove';
  const shifted = arr.length - j;
  frames.push(rowFrame(arr, { slots: arr.length + 1, caption: `Removed ${k}; the ${shifted} entr${shifted === 1 ? 'y' : 'ies'} after it shift one slot left to close the gap.` }));
  return { arr, frames, shifted, removed: e };
}

export const isSorted = (arr) => arr.every((e, i) => i === 0 || arr[i - 1].key < e.key);
