import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pqSort, pqSortFrames, heapSort, sortCounts, inversions } from '../src/model/sorting.js';
import { isHeap, fromKeys } from '../src/model/heap.js';

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const randomKeys = (r, n) => Array.from({ length: n }, () => Math.floor(r() * 30));
const asc = (a) => [...a].sort((x, y) => x - y);

test('selection-sort and insertion-sort sort; the cost sits in phase 2 and phase 1 respectively', () => {
  for (let s = 1; s <= 200; s++) {
    const r = rng(s);
    const keys = randomKeys(r, 1 + Math.floor(r() * 25));
    const n = keys.length;
    const sel = pqSort('unsorted', keys);
    const ins = pqSort('sorted', keys);
    assert.deepEqual(sel.sorted, asc(keys));
    assert.deepEqual(ins.sorted, asc(keys));
    // Selection: phase 2 scans n, n - 1, ..., 1 keys: n(n - 1)/2 comparisons, whatever the order.
    assert.deepEqual(sel.cmp, { phase1: 0, phase2: (n * (n - 1)) / 2 });
    // Insertion, walking from the back: one comparison per key passed (an inversion) plus one that stops
    // the walk, unless the walk reaches the front.
    assert.equal(ins.cmp.phase2, 0);
    const I = inversions(keys);
    assert.ok(ins.cmp.phase1 >= I && ins.cmp.phase1 <= I + n - 1, `seed ${s}`);
  }
});

test('insertion-sort: n - 1 comparisons on sorted input, n(n - 1)/2 on reversed input', () => {
  for (const n of [1, 2, 7, 30]) {
    const up = Array.from({ length: n }, (_, i) => i);
    assert.equal(pqSort('sorted', up).cmp.phase1, Math.max(n - 1, 0));
    assert.equal(pqSort('sorted', [...up].reverse()).cmp.phase1, (n * (n - 1)) / 2);
  }
});

test('pqSort frames: every key shows exactly once, in S or in P, with a stable id', () => {
  const keys = [9, 4, 12, 6, 15, 2, 8];
  for (const kind of ['unsorted', 'sorted']) {
    const frames = pqSortFrames(kind, keys);
    // Start, one per insert, phase 1 done, two per removeMin.
    assert.equal(frames.length, 1 + keys.length + 1 + 2 * keys.length);
    for (const f of frames) {
      const boxes = f.items.filter((it) => it.shape === 'rect');
      assert.deepEqual(asc(boxes.map((it) => Number(it.text))), asc(keys));
      const ids = new Set(f.items.map((it) => it.id));
      assert.equal(ids.size, f.items.length);
      for (const l of f.links) assert.ok(ids.has(l.from) && ids.has(l.to));
    }
    const last = frames.at(-1).items.filter((it) => it.shape === 'rect' && it.y === 0).sort((a, b) => a.x - b.x);
    assert.deepEqual(last.map((it) => Number(it.text)), asc(keys));
  }
});

test('in-place heap-sort: phase 1 builds a max-heap, each phase-2 round fixes the next largest key', () => {
  for (let s = 1; s <= 300; s++) {
    const r = rng(s);
    const keys = randomKeys(r, 1 + Math.floor(r() * 30));
    const n = keys.length;
    const res = heapSort(keys, { frames: false });
    assert.deepEqual(res.sorted, asc(keys));
    assert.ok(isHeap(fromKeys(res.after1), { max: true }));
    assert.equal(res.rounds.length, n - 1);
    res.rounds.forEach((A, t) => {
      const size = n - 1 - t; // heap part A[0 .. size - 1]
      assert.ok(isHeap(fromKeys(A), { max: true, size }), `seed ${s} round ${t}`);
      assert.deepEqual(A.slice(size), asc(keys).slice(size), 'the tail holds the largest keys, sorted');
    });
    // Each upheap or downheap compares at most twice per level: O(n log n).
    assert.ok(res.cmp <= 4 * n * Math.max(1, Math.log2(n)));
  }
});

test('heap-sort frames: the tree shows only the heap part, the array always shows all n keys', () => {
  const keys = [9, 4, 12, 6, 15, 2, 8];
  const res = heapSort(keys);
  assert.deepEqual(res.after1, [15, 12, 9, 4, 6, 2, 8]);
  for (const f of [...res.frames1, ...res.frames2]) {
    const ids = new Set(f.items.map((it) => it.id));
    assert.equal(ids.size, f.items.length);
    for (const l of f.links) assert.ok(ids.has(l.from) && ids.has(l.to));
    assert.equal(f.items.filter((it) => it.id.startsWith('a')).length, keys.length);
  }
  const trees = (f) => f.items.filter((it) => it.id.startsWith('t')).length;
  assert.equal(trees(res.frames1[0]), 1);
  assert.equal(trees(res.frames1.at(-1)), keys.length);
  assert.equal(trees(res.frames2.at(-1)), 0);
});

test('comparison counts: heap-sort beats both quadratic sorts on large random input', () => {
  const r = rng(11);
  const keys = randomKeys(r, 200);
  const c = sortCounts(keys);
  assert.equal(c.selection, (200 * 199) / 2);
  assert.ok(c.heap < c.insertion && c.heap < c.selection);
});
