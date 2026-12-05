import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heapify, insertAll, heightAt, sumHeights, sumDepths, boundFrame } from '../src/model/bottomup.js';
import { isHeap, keysOf, parent, height } from '../src/model/heap.js';

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

test('heapify builds a heap of the same keys, calling downheap from parent(n - 1) down to 0', () => {
  for (let s = 1; s <= 300; s++) {
    const r = rng(s);
    const n = 1 + Math.floor(r() * 40);
    const keys = Array.from({ length: n }, () => Math.floor(r() * 30));
    const res = heapify(keys);
    assert.ok(isHeap(res.heap));
    assert.deepEqual(keysOf(res.heap).sort((a, b) => a - b), [...keys].sort((a, b) => a - b));
    assert.deepEqual(res.calls.map((c) => c.j), n > 1 ? Array.from({ length: parent(n - 1) + 1 }, (_, i) => parent(n - 1) - i) : []);
    assert.ok(res.swaps <= sumHeights(n));
    for (const c of res.calls) assert.ok(c.moved.length <= heightAt(c.j, n));
  }
});

test('sum of heights stays below n; sum of depths grows like n log n', () => {
  for (let n = 1; n <= 600; n++) {
    assert.ok(sumHeights(n) < n, `n=${n}`);
    assert.ok(sumDepths(n) >= (n - 1) * (height(n) - 1) / 2 || n < 4);
  }
  // A full tree of height h: the heights add to n - h - 1.
  for (let h = 0; h < 12; h++) assert.equal(sumHeights(2 ** (h + 1) - 1), 2 ** (h + 1) - 1 - h - 1);
});

test('decreasing keys reach the worst case of both methods', () => {
  const decreasing = (n) => Array.from({ length: n }, (_, i) => n - i);
  // Bottom-up: for these n, every downheap(j) sinks its key the full height(j) levels.
  for (const n of [7, 10, 15, 31]) assert.equal(heapify(decreasing(n)).swaps, sumHeights(n), `bottom-up n=${n}`);
  // Inserts: every new key is the smallest yet, so it climbs to the root.
  for (const n of [7, 10, 15, 31, 40]) assert.equal(insertAll(decreasing(n)).swaps, sumDepths(n), `inserts n=${n}`);
});

test('frames keep element ids and the bound figure labels heights and depths', () => {
  const { frames, heap } = heapify([14, 9, 25, 30, 7, 18, 4, 21, 11, 2, 16, 27, 6, 12, 19]);
  const ids = (f) => f.items.map((it) => it.id).sort().join();
  for (const f of frames) assert.equal(ids(f), ids(frames[0]), 'every frame draws the same items');
  assert.equal(heap.length, 15);
  const hf = boundFrame(15, 'heights');
  const df = boundFrame(15, 'depths');
  const text = (f, i) => f.items.find((it) => it.id === `te${i}`).text;
  assert.deepEqual([0, 1, 3, 7].map((i) => text(hf, i)), ['3', '2', '1', '0']);
  assert.deepEqual([0, 1, 3, 7].map((i) => text(df, i)), ['0', '1', '2', '3']);
});
