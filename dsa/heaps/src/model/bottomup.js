/**
 * Bottom-up heap construction (no DOM), built on heap.js.
 *
 *   heapify(keys, { slots })   the keys in the given array order, then downheap(j) for j = parent(n - 1) down to 0:
 *                              { heap, frames, swaps, calls: [{ j, key, moved }] }
 *   insertAll(keys)            the same keys by n successive inserts: { heap, swaps }
 *   heightAt(i, n)             height of the subtree at index i of a complete tree with n nodes (most swaps downheap(i) can make)
 *   depthAt(i)                 depth of index i (most swaps an upheap from i can make)
 *   sumHeights(n), sumDepths(n)  totals over all n indices: worst-case swaps of bottom-up construction / of n inserts
 *   boundFrame(n, mode)        tree of n nodes, each labeled with its height ('heights') or depth ('depths')
 */
import { fromKeys, heapFrame, downheap, insert, parent, left, height } from './heap.js';

export const heightAt = (i, n) => {
  let h = 0;
  for (let j = left(i); j < n; j = left(j)) h++;
  return h;
};
export const depthAt = (i) => height(i + 1);
export const sumHeights = (n) => {
  let s = 0;
  for (let i = 0; i < n; i++) s += heightAt(i, n);
  return s;
};
export const sumDepths = (n) => {
  let s = 0;
  for (let i = 0; i < n; i++) s += depthAt(i);
  return s;
};

const b = (k) => `<b>${k}</b>`;
const plural = (x, w) => `${x} ${w}${x === 1 ? '' : 's'}`;

export function heapify(keys, { slots = keys.length } = {}) {
  const heap = fromKeys(keys);
  const n = heap.length;
  const frames = [];
  const calls = [];
  const first = n > 1 ? parent(n - 1) : -1;
  const dim = (h, j) => Object.fromEntries(h.slice(0, Math.max(j, 0)).map((e) => [e.id, 'dim']));
  frames.push(heapFrame(heap, {
    slots,
    roles: dim(heap, first + 1),
    caption: n > 1
      ? `${n} keys in the order given, not yet a heap. Indices ${first + 1} to ${n - 1} are leaves (2j + 1 \u2265 ${n}), and a single key is already a heap. The faded keys still wait for their turn.`
      : 'A single key is already a heap.',
  }));
  let swaps = 0;
  for (let j = first; j >= 0; j--) {
    const key = heap[j].key;
    const F = (h, o) => heapFrame(h, { slots, ...o, roles: { ...dim(h, j), ...o.roles }, badge: `downheap(${j})` });
    const kids = [left(j), left(j) + 1].filter((c) => c < n).map((c) => heap[c].key);
    frames.push(F(heap, {
      roles: { [heap[j].id]: 'visit' },
      caption: `downheap(${j}): ${kids.length === 2 ? `the subtrees under index ${j} (roots ${b(kids[0])} and ${b(kids[1])}) are heaps` : `the subtree under index ${j} (root ${b(kids[0])}) is a heap`} already, so only ${b(key)} can be out of place. Down-heap it to merge them into one heap of ${subtreeSize(j, n)} keys.`,
    }));
    const moved = downheap(heap, j, { frames, F, n });
    calls.push({ j, key, moved });
    swaps += moved.length;
  }
  if (n > 1) {
    frames.push(heapFrame(heap, {
      slots,
      roles: Object.fromEntries(heap.map((e) => [e.id, 'found'])),
      caption: `Done after ${plural(first + 1, 'downheap call')}: a heap, with ${plural(swaps, 'swap')} in all. The worst case for ${n} keys is the sum of the subtree heights, ${sumHeights(n)}. The same keys inserted one at a time take ${plural(insertAll(keys).swaps, 'swap')} here, and up to ${sumDepths(n)} in the worst case.`,
    }));
  }
  return { heap, frames, swaps, calls };
}

function subtreeSize(j, n) {
  let size = 0;
  for (let lo = j, hi = j; lo < n; lo = left(lo), hi = left(hi) + 1) size += Math.min(hi, n - 1) - lo + 1;
  return size;
}

export function insertAll(keys) {
  let heap = [];
  let swaps = 0;
  for (const k of keys) {
    const r = insert(heap, k, { array: false });
    heap = r.heap;
    swaps += r.swaps;
  }
  return { heap, swaps };
}

/** Each node of a complete tree with n nodes, labeled with its height or depth; zeros are faded. */
export function boundFrame(n, mode) {
  const vals = Array.from({ length: n }, (_, i) => (mode === 'heights' ? heightAt(i, n) : depthAt(i)));
  const heap = fromKeys(vals);
  const total = vals.reduce((s, x) => s + x, 0);
  const roles = Object.fromEntries(heap.filter((e) => e.key === 0).map((e) => [e.id, 'dim']));
  const levels = height(n) + 1;
  const sum = Array.from({ length: levels }, (_, d) => {
    const cnt = Math.min(2 ** d, n - (2 ** d - 1));
    return `${cnt}\u00b7${mode === 'heights' ? heightAt(2 ** d - 1, n) : d}`;
  }).join(' + ');
  return heapFrame(heap, {
    array: false,
    roles,
    caption: mode === 'heights'
      ? `Bottom-up: downheap(i) swaps at most <b>height(i)</b> times, the number written in each node. Level by level: ${sum} = <b>${total}</b>, less than n = ${n}. The many nodes near the bottom have the short paths.`
      : `n inserts: an upheap from index i swaps at most <b>depth(i)</b> times. Level by level: ${sum} = <b>${total}</b>, more than twice n = ${n}. The many nodes near the bottom have the long paths.`,
  });
}
