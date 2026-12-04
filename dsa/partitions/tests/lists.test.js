import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOPS, runLists, listFrames } from '../src/model/lists.js';
import { run, rootOf, components } from '../src/model/union-find.js';

/** Deterministic PRNG so failures reproduce. */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

function randomOps(r, n) {
  return Array.from({ length: Math.floor(r() * 3 * n) }, () =>
    r() < 0.25 ? ['find', Math.floor(r() * n)] : ['union', Math.floor(r() * n), Math.floor(r() * n)]);
}

/** Cluster label per element -> the partition as a sorted list of sorted clusters. */
function blocks(label) {
  const by = new Map();
  label.forEach((l, x) => by.set(l, [...(by.get(l) ?? []), x]));
  return [...by.values()].map((b) => b.sort((p, q) => p - q)).sort((p, q) => p[0] - q[0]);
}

test('lesson sequence: one cluster led by 4, position 2 moves the most possible, log2 8 = 3 times', () => {
  const r = runLists(8, LOPS);
  assert.deepEqual(r.lists, [[4, 5, 6, 7, 0, 1, 3, 2]]);
  assert.ok(r.leader.every((l) => l === 4));
  assert.deepEqual(r.moves, [1, 2, 3, 2, 0, 1, 1, 1]);
  assert.equal(r.steps.find((s) => s.kind === 'find').found, 4);
  assert.ok(r.steps.at(-1).same, 'the last union is inside one cluster');
});

test('random sequences: same clusters as brute-force labeling, leaders first, references consistent', () => {
  const r = rng(7);
  for (let t = 0; t < 300; t++) {
    const n = 1 + Math.floor(r() * 14);
    const ops = randomOps(r, n);
    const res = runLists(n, ops);
    const want = components(n, ops).at(-1) ?? Array.from({ length: n }, (_, x) => x);
    assert.deepEqual(blocks(res.leader), blocks(want));
    for (const list of res.lists) for (const x of list) assert.equal(res.leader[x], list[0], 'each position refers to its list, led by its first position');
    assert.equal(res.lists.flat().length, n);
  }
});

test('a position moves only into a list at least as large: at most log2 n moves, O(n log n) in all', () => {
  const r = rng(11);
  for (let t = 0; t < 300; t++) {
    const n = 2 + Math.floor(r() * 30);
    const res = runLists(n, randomOps(r, n));
    for (const s of res.steps.filter((s) => s.kind === 'move')) assert.ok(s.sizes[0] <= s.sizes[1], 'the smaller list moves');
    assert.ok(Math.max(...res.moves) <= Math.floor(Math.log2(n)));
  }
});

test('ties: the first argument\u2019s list moves, so leaders match the tree-based union by size', () => {
  const tie = runLists(4, [['union', 0, 1], ['union', 2, 3], ['union', 1, 2]]).steps.at(-1);
  assert.deepEqual([tie.from, tie.into, tie.moved], [1, 3, [1, 0]]);
  const r = rng(3);
  for (let t = 0; t < 300; t++) {
    const n = 1 + Math.floor(r() * 14);
    const ops = randomOps(r, n);
    const lists = runLists(n, ops);
    const trees = run(n, ops, { bySize: true });
    for (let x = 0; x < n; x++) assert.equal(lists.leader[x], rootOf(trees.parent, x));
  }
});

test('frames: one per step, unique ids, links between drawn items, the leader array never moves', () => {
  const r = rng(5);
  for (let t = 0; t < 50; t++) {
    const n = 2 + Math.floor(r() * 12);
    const ops = randomOps(r, n);
    const frames = listFrames(n, ops);
    assert.equal(frames.length, runLists(n, ops).steps.length);
    const rowY = new Set();
    for (const f of frames) {
      const ids = f.items.map((it) => it.id);
      assert.equal(new Set(ids).size, ids.length);
      for (const l of f.links) assert.ok(ids.includes(l.from) && ids.includes(l.to));
      assert.ok(f.caption);
      rowY.add(f.items.find((it) => it.id === 'lhead').y);
    }
    assert.equal(rowY.size, 1);
  }
});
