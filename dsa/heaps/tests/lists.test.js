import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runPQ, workload, compareFrames, fmtEntry } from '../src/model/lists.js';

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const randomOps = (r, n) =>
  Array.from({ length: n }, (_, i) => {
    const x = r();
    if (x < 0.5) return ['insert', Math.floor(r() * 20), `v${i}`];
    if (x < 0.75) return ['removeMin'];
    if (x < 0.85) return ['min'];
    return x < 0.93 ? ['size'] : ['isEmpty'];
  });

test('both lists give the same answers as a brute-force multiset', () => {
  for (let s = 1; s <= 200; s++) {
    const ops = randomOps(rng(s), 40);
    const u = runPQ('unsorted', ops);
    const so = runPQ('sorted', ops);
    const bag = [];
    ops.forEach(([op, k, v], i) => {
      let want = null;
      if (op === 'insert') bag.push({ key: k, value: v });
      else if (op === 'size') want = bag.length;
      else if (op === 'isEmpty') want = bag.length === 0;
      else if (bag.length) {
        const m = Math.min(...bag.map((e) => e.key));
        want = m;
        if (op === 'removeMin') bag.splice(bag.findIndex((e) => e.key === m), 1);
      }
      for (const rec of [u[i], so[i]]) {
        if (op === 'min' || op === 'removeMin') assert.equal(rec.ret?.key ?? null, want);
        else if (op !== 'insert') assert.equal(rec.ret, want);
      }
      // Ties go to the earliest inserted entry in both lists, so the same entry comes out.
      if (op === 'removeMin' || op === 'min') assert.equal(u[i].hit, so[i].hit);
      const keys = so[i].list.map((e) => e.key);
      assert.deepEqual(keys, [...keys].sort((a, b) => a - b), 'sorted list stays sorted');
      assert.equal(u[i].list.length, bag.length);
    });
  }
});

test('comparison counts: unsorted scans n - 1, sorted insert walks from the back', () => {
  const ops = [['insert', 8, 'A'], ['insert', 3, 'B'], ['insert', 10, 'C'], ['insert', 5, 'D'], ['removeMin']];
  const u = runPQ('unsorted', ops);
  const s = runPQ('sorted', ops);
  assert.deepEqual(u.map((r) => r.cmp), [0, 0, 0, 0, 3]);
  // 3 < 8 walks to the front (1); 10 stops at once (1); 5 passes 10 and 8, stops at 3 (3).
  assert.deepEqual(s.map((r) => r.cmp), [0, 1, 1, 3, 0]);
  assert.equal(fmtEntry(u[4].ret), '(3,B)');
});

test('workload: n inserts then n removeMins', () => {
  const n = 50;
  const asc = Array.from({ length: n }, (_, i) => i);
  const tri = (n * (n - 1)) / 2;
  const a = workload(asc);
  assert.deepEqual(a.unsorted, { insert: 0, remove: tri });
  assert.deepEqual(a.sorted, { insert: n - 1, remove: 0 });
  const d = workload([...asc].reverse());
  assert.deepEqual(d.sorted, { insert: tri, remove: 0 });
  assert.equal(d.unsorted.remove, tri);
});

test('compare frames: one per call, plus one before each removeMin that removes', () => {
  const ops = [['insert', 8, 'A'], ['insert', 3, 'B'], ['min'], ['removeMin'], ['removeMin'], ['removeMin'], ['isEmpty']];
  const frames = compareFrames(ops);
  assert.equal(frames.length, 1 + ops.length + 2);
  for (const f of frames) {
    const ids = new Set(f.items.map((it) => it.id));
    assert.equal(ids.size, f.items.length, 'ids unique');
    for (const l of f.links) assert.ok(ids.has(l.from) && ids.has(l.to));
  }
  // The same entry keeps its id across frames.
  const ids = (f) => f.items.filter((it) => it.shape === 'rect').map((it) => it.id);
  assert.deepEqual(ids(frames[2]), ['up0', 'up1', 'sp1', 'sp0']);
});
