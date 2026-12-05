import { rowFrame } from './sorted.js';

/**
 * The map ADT on the simplest structure, an unsorted list of entries, plus multisets and multimaps built
 * on a map (no DOM). Entries are { id, key, value }; keys may be strings or numbers.
 *
 *   tableFromPairs(pairs)        unsorted list of entries, in that order
 *   tget(list, k)                { value, index, frames }   scan left to right
 *   tput(list, k, v)             { list, old, frames }      scan; replace the value or append at the end
 *   tremove(list, k)             { list, old, frames }      scan; move the last entry into the hole
 *   Multiset: msAdd(ms, e), msRemove(ms, e), msCount(ms, e), msSize(ms)  ms is a Map element -> count
 *   Multimap: mmPut(mm, k, v), mmGet(mm, k), mmRemove(mm, k, v), mmRemoveAll(mm, k), mmSize(mm)
 *             mm is a Map key -> array of values; mmEntries(mm) lists every (k, v) pair
 *   setUnion(a, b), setIntersection(a, b), setDifference(a, b)  merge of two sorted arrays, O(n + m)
 *   multimapFrame(mm, opts)      keys in a row, each key's values hanging below it
 */

export function tableFromPairs(pairs) {
  return pairs.map(([key, value], i) => ({ id: `e${i}`, key, value }));
}

const b = (x) => `<b>${x}</b>`;
const w = (list, extra = []) => Math.max(46, ...[...list, ...extra].map((e) => 12 + 8.5 * `${e.key}: ${e.value}`.length));

function scan(list, k, what, frames, W, slots) {
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    const roles = Object.fromEntries(list.slice(0, i).map((x) => [`s${x.id}`, 'dim']));
    if (e.key === k) {
      roles[`s${e.id}`] = 'found';
      frames.push(rowFrame(list, { w: W, slots, roles, caption: `${what}: entry ${i} has key ${b(k)}. Found after ${i + 1} comparison${i ? 's' : ''}.` }));
      return i;
    }
    roles[`s${e.id}`] = 'visit';
    frames.push(rowFrame(list, { w: W, slots, roles, caption: `${what}: entry ${i} has key ${e.key} \u2260 ${k}.${i === list.length - 1 ? ` That was the last entry: ${k} is not a key.` : ''}` }));
  }
  if (!list.length) frames.push(rowFrame(list, { w: W, slots, caption: `${what}: the map is empty.` }));
  return -1;
}

export function tget(list, k) {
  const frames = [];
  const index = scan(list, k, `get(${k})`, frames, w(list), list.length);
  if (index < 0) frames[frames.length - 1].caption += ' get returns null.';
  return { value: index >= 0 ? list[index].value : null, index, frames };
}

export function tput(list0, k, v) {
  const list = list0.slice();
  const frames = [];
  const id = `e${list.reduce((m, e) => Math.max(m, Number(e.id.slice(1)) + 1), 0)}`;
  const W = w(list, [{ key: k, value: v }]);
  const index = scan(list, k, `put(${k}, ${v})`, frames, W, list.length + 1);
  if (index >= 0) {
    const old = list[index].value;
    list[index] = { ...list[index], value: v };
    frames.push(rowFrame(list, { w: W, slots: list.length + 1, roles: { [`s${list[index].id}`]: 'new' }, caption: `Replace its value: ${old} becomes ${v}. put returns the old value, ${old}. Size stays ${list.length}.` }));
    return { list, old, frames };
  }
  list.push({ id, key: k, value: v });
  frames.push(rowFrame(list, { w: W, slots: list.length, roles: { [`s${id}`]: 'new' }, caption: `Append (${k}, ${v}) at the end. put returns null: there was no old value. Size ${list.length}.` }));
  return { list, old: null, frames };
}

export function tremove(list0, k) {
  const list = list0.slice();
  const frames = [];
  const W = w(list);
  const index = scan(list, k, `remove(${k})`, frames, W, list.length);
  if (index < 0) {
    frames[frames.length - 1].caption += ' remove returns null.';
    return { list: list0, old: null, frames };
  }
  const old = list[index].value;
  frames[frames.length - 1].roles[`s${list[index].id}`] = 'remove';
  const last = list.pop();
  if (index < list.length) {
    list[index] = last;
    frames.push(rowFrame(list, { w: W, slots: list.length + 1, roles: { [`s${last.id}`]: 'path' }, caption: `Order does not matter in an unsorted list, so fill the hole with the <b>last</b> entry, (${last.key}, ${last.value}): one move instead of shifting everything after it. remove returns ${old}.` }));
  } else frames.push(rowFrame(list, { w: W, slots: list.length + 1, caption: `It was the last entry: just drop it. remove returns ${old}.` }));
  return { list, old, frames };
}

/* ---------- multisets ---------- */

export const msAdd = (ms, e) => new Map(ms).set(e, (ms.get(e) ?? 0) + 1);
export function msRemove(ms, e) {
  const c = ms.get(e) ?? 0;
  const out = new Map(ms);
  if (c <= 1) out.delete(e);
  else out.set(e, c - 1);
  return out;
}
export const msCount = (ms, e) => ms.get(e) ?? 0;
export const msSize = (ms) => [...ms.values()].reduce((s, c) => s + c, 0);
export const msFrom = (list) => list.reduce(msAdd, new Map());

/* ---------- multimaps ---------- */

export const mmPut = (mm, k, v) => new Map(mm).set(k, [...(mm.get(k) ?? []), v]);
export const mmGet = (mm, k) => mm.get(k) ?? [];
export function mmRemove(mm, k, v) {
  const vals = mm.get(k) ?? [];
  const i = vals.indexOf(v);
  if (i < 0) return mm;
  const out = new Map(mm);
  const rest = vals.filter((_, j) => j !== i);
  if (rest.length) out.set(k, rest);
  else out.delete(k);
  return out;
}
export function mmRemoveAll(mm, k) {
  const out = new Map(mm);
  out.delete(k);
  return out;
}
export const mmSize = (mm) => [...mm.values()].reduce((s, l) => s + l.length, 0);
export const mmEntries = (mm) => [...mm].flatMap(([k, vs]) => vs.map((v) => [k, v]));
export const mmFrom = (pairs) => pairs.reduce((mm, [k, v]) => mmPut(mm, k, v), new Map());

/** Keys as boxes in a row; each key's values as circles in a column below it. roles keyed by item id. */
export function multimapFrame(mm, { roles = {}, caption } = {}) {
  const items = [];
  const links = [];
  const keys = [...mm.keys()];
  const W = Math.max(46, ...keys.map((k) => 14 + 8.5 * String(k).length));
  const P = W + 14;
  keys.forEach((k, i) => {
    const id = `m${k}`;
    items.push({ id, x: i * P, y: 0, shape: 'rect', w: W, h: 34, text: String(k) });
    let prev = id;
    mm.get(k).forEach((v, d) => {
      const vid = `v${k}-${d}`;
      items.push({ id: vid, x: i * P, y: 56 + d * 48, r: 18, text: String(v) });
      links.push({ from: prev, to: vid, id: `${prev}>${vid}`, quiet: true });
      prev = vid;
    });
  });
  return { items, links, roles, caption };
}

/* ---------- sorted-list set operations (merge) ---------- */

function merge(a, b, keepA, keepBoth, keepB) {
  const out = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] < b[j]) (keepA && out.push(a[i]), i++);
    else if (b[j] < a[i]) (keepB && out.push(b[j]), j++);
    else (keepBoth && out.push(a[i]), i++, j++);
  }
  if (keepA) out.push(...a.slice(i));
  if (keepB) out.push(...b.slice(j));
  return out;
}

export const setUnion = (a, b) => merge(a, b, true, true, true);
export const setIntersection = (a, b) => merge(a, b, false, true, false);
export const setDifference = (a, b) => merge(a, b, true, false, false);
