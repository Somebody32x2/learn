/**
 * Sorted array with a fixed capacity (no DOM). The Arrays chapter's figures and quiz answers come from here.
 *
 * The running example is a board of the fastest lap times, kept in increasing order: index 0 is the best
 * time. The array has `cap` slots; the first n hold entries, the rest are empty.
 *
 *   fromKeys(keys)                       entries { id, key } in that order (ids e0, e1, ...)
 *   insertSorted(arr, key, { cap })      { arr, frames, shifts, index, dropped, rejected }
 *       Shift every larger entry one slot right (from the back), then write the key into the gap.
 *       When the array is full, the last (worst) entry falls off first; a key no better than it is rejected.
 *   removeAt(arr, i, { cap })            { arr, frames, shifts, removed }
 *       Take out entry i, then shift every later entry one slot left to close the gap.
 *   insertShifts(n, i) / removeShifts(n, i)   shifts for inserting at / removing from index i of n entries
 *   arrayFrame(arr, { cap, roles, tags, hover, caption, badge })   one frame: a row of slots, index under each
 *
 * Item ids: entry box `a<id>`, empty slot `s<i>`, index label `i<i>`, the key waiting to go in `a<id>` too
 * (it glides from above the array into its slot).
 */

export const LAPS = [41, 44, 47, 52, 58, 63];
export const CAP = 8;

export const fromKeys = (keys) => keys.map((key, i) => ({ id: `e${i}`, key }));
export const keysOf = (arr) => arr.map((e) => e.key);
const freshId = (arr) => `e${arr.reduce((m, e) => Math.max(m, Number(e.id.slice(1)) + 1), 0)}`;

/** Inserting at index i of an array holding n entries moves the n - i entries at i, ..., n - 1. */
export const insertShifts = (n, i) => n - i;
/** Removing index i of n entries moves the n - 1 - i entries after it. */
export const removeShifts = (n, i) => n - 1 - i;

/* ---------- frames ---------- */

const PITCH = 52;
const BOX = 44;
const ROW = 0;
const HOVER = -64;

export const slotX = (i) => i * PITCH;

/**
 * One frame. `arr` may contain `null` holes (a slot emptied mid-shift). `hover` = { el, at, role } draws an
 * entry above slot `at` (the key waiting to go in, or one falling off).
 */
export function arrayFrame(arr, { cap = arr.length, roles = {}, tags = {}, hover, caption, badge } = {}) {
  const items = [];
  const R = {};
  const T = {};
  for (let i = 0; i < cap; i++) {
    const e = arr[i];
    if (e) {
      items.push({ id: `a${e.id}`, x: slotX(i), y: ROW, shape: 'rect', w: BOX, h: 38, text: String(e.key) });
      if (roles[e.id]) R[`a${e.id}`] = roles[e.id];
      if (tags[e.id]) T[`a${e.id}`] = tags[e.id];
    } else {
      items.push({ id: `s${i}`, x: slotX(i), y: ROW, shape: 'rect', w: BOX, h: 38, text: '', role: 'dim', pick: false });
    }
    items.push({ id: `i${i}`, x: slotX(i), y: ROW + 34, shape: 'label', text: String(i), cls: 'index', pick: false });
  }
  if (hover) {
    const { el, at } = hover;
    items.push({ id: `a${el.id}`, x: slotX(at), y: HOVER, shape: 'rect', w: BOX, h: 38, text: String(el.key) });
    R[`a${el.id}`] = hover.role ?? 'info';
    if (tags[el.id]) T[`a${el.id}`] = tags[el.id];
  }
  return { items, links: [], roles: R, tags: T, caption, badge };
}

const b = (k) => `<b>${k}</b>`;
const plural = (k, one, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;

/* ---------- insert ---------- */

export function insertSorted(arr0, key, { cap = CAP, frames = true } = {}) {
  const arr = arr0.slice();
  const el = { id: freshId(arr0), key };
  const F = [];
  const push = (o) => frames && F.push(arrayFrame(arr, { cap, ...o }));
  let n = arr.length;
  let dropped = null;
  push({ hover: { el, at: Math.min(n, cap - 1) }, caption: `Insert ${b(key)}. The array holds ${n} of ${cap} entries, in increasing order.` });

  if (n === cap) {
    const last = arr[n - 1];
    if (key >= last.key) {
      push({ hover: { el, at: cap - 1, role: 'remove' }, roles: { [last.id]: 'path' }, caption: `The array is full and ${b(key)} is no better than the last entry, ${b(last.key)}: it does not make the board. No entry moves.` });
      return { arr: arr0.slice(), frames: F, shifts: 0, index: -1, dropped: null, rejected: true };
    }
    push({ hover: { el, at: cap - 1 }, roles: { [last.id]: 'remove' }, caption: `The array is full. ${b(key)} beats the last entry, ${b(last.key)}, so ${b(last.key)} falls off to make room.` });
    dropped = arr.pop();
    n--;
  }

  let j = n - 1;
  let shifts = 0;
  while (j >= 0 && arr[j].key > key) {
    const e = arr[j];
    push({ hover: { el, at: j }, roles: { [e.id]: 'path' }, caption: `${b(e.key)} &gt; ${b(key)}, so ${b(e.key)} must move one slot right, from index ${j} to ${j + 1}.` });
    arr[j + 1] = e;
    arr[j] = null;
    shifts++;
    push({ hover: { el, at: j }, roles: { [e.id]: 'visit' }, caption: `Shifted ${b(e.key)} to index ${j + 1}. ${plural(shifts, 'shift')} so far; slot ${j} is free.` });
    j--;
  }
  const index = j + 1;
  const stop = j >= 0 ? `${b(arr[j].key)} \u2264 ${b(key)}, so the key goes right after it` : 'every entry was larger, so the key goes to the front';
  if (j >= 0) push({ hover: { el, at: index }, roles: { [arr[j].id]: 'path' }, caption: `${stop}.` });
  arr[index] = el;
  n++;
  push({
    roles: { [el.id]: 'new' },
    caption: shifts
      ? `${b(key)} written at index ${index}. ${plural(shifts, 'entry', 'entries')} shifted, one for each old entry at index ${index} or later: ${n - 1} \u2212 ${index} = ${shifts}.`
      : `${b(key)} written at index ${index}, right after the last entry. Nothing had to move.`,
    badge: `${plural(shifts, 'shift')}`,
  });
  return { arr, frames: F, shifts, index, dropped, rejected: false };
}

/* ---------- remove ---------- */

export function removeAt(arr0, i, { cap = CAP, frames = true } = {}) {
  const arr = arr0.slice();
  const n = arr.length;
  const F = [];
  const push = (o) => frames && F.push(arrayFrame(arr, { cap, ...o }));
  const removed = arr[i];
  push({ roles: { [removed.id]: 'remove' }, caption: `Remove the entry at index ${i}, ${b(removed.key)}.` });
  arr[i] = null;
  push({ hover: { el: removed, at: i, role: 'remove' }, caption: `${b(removed.key)} is out. Slot ${i} is a hole, and entries must stay contiguous from index 0.` });
  let shifts = 0;
  for (let j = i + 1; j < n; j++) {
    const e = arr[j];
    arr[j - 1] = e;
    arr[j] = null;
    shifts++;
    push({ roles: { [e.id]: 'visit' }, caption: `Shift ${b(e.key)} left, from index ${j} to ${j - 1}. ${plural(shifts, 'shift')} so far.` });
  }
  arr.length = n - 1;
  push({
    caption: shifts
      ? `Done: ${plural(shifts, 'entry', 'entries')} after index ${i} moved left (${shifts} = ${n} \u2212 1 \u2212 ${i}). The array now holds ${n - 1}.`
      : `It was the last entry, so nothing moves. The array now holds ${n - 1}.`,
    badge: plural(shifts, 'shift'),
  });
  return { arr, frames: F, shifts, removed };
}
