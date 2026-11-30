import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  A, lowbit, bin, prefixSums, segBuild, segHeight, segQuery, segAdd, segQueryFrames, segAddFrames,
  fenBuild, fenPrefix, fenAdd, fenRange, covers, fenPrefixFrames, fenRangeFrames, fenAddFrames, fenFrame, segFrame, heroFrames,
} from '../src/model/range-trees.js';

/** Deterministic PRNG so failures reproduce. */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const brute = (a, l, r) => a.slice(l - 1, r).reduce((s, v) => s + v, 0);
const randomArray = (r, n) => Array.from({ length: n }, () => Math.floor(r() * 21) - 5);

test('lesson array: the figures\u2019 numbers', () => {
  const t = segBuild(A);
  assert.equal(t.nodes[1].sum, 36);
  const q = segQuery(t, 2, 7);
  assert.equal(q.sum, 27);
  assert.deepEqual(q.cover.map((k) => [t.nodes[k].lo, t.nodes[k].hi]), [[2, 2], [3, 4], [5, 6], [7, 7]]);
  assert.equal(q.steps.length, 11);
  assert.deepEqual(fenBuild(A), [0, 5, 7, 7, 17, 6, 7, 8, 36]);
  assert.deepEqual(fenPrefix(fenBuild(A), 7).path, [7, 6, 4]);
  assert.deepEqual(fenAdd(fenBuild(A), 3, 4).path, [3, 4, 8]);
  assert.deepEqual(prefixSums(A), [0, 5, 7, 14, 17, 23, 24, 32, 36]);
  assert.equal(lowbit(12), 4);
  assert.equal(bin(5, 4), '0101');
});

test('segment tree: random arrays and ops agree with brute force; visits <= 4 log n, covers <= 2 per level', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const r = rng(seed);
    const n = 1 + Math.floor(r() * 40);
    const a = randomArray(r, n);
    let tree = segBuild(a);
    const h = segHeight(n);
    for (let op = 0; op < 40; op++) {
      if (r() < 0.4) {
        const i = 1 + Math.floor(r() * n);
        const d = Math.floor(r() * 11) - 5;
        const res = segAdd(tree, i, d);
        a[i - 1] += d;
        // The path: root to the leaf [i], one node per level, each containing i.
        assert.equal(res.path[0], 1);
        const leaf = res.tree.nodes[res.path.at(-1)];
        assert.deepEqual([leaf.lo, leaf.hi], [i, i]);
        assert.ok(res.path.length <= h + 1);
        res.path.forEach((k, j) => assert.equal(res.tree.nodes[k].depth, j));
        tree = res.tree;
      } else {
        let l = 1 + Math.floor(r() * n);
        let rr = 1 + Math.floor(r() * n);
        if (l > rr) [l, rr] = [rr, l];
        const q = segQuery(tree, l, rr);
        assert.equal(q.sum, brute(a, l, rr), `seed ${seed}`);
        assert.ok(q.steps.length <= 4 * Math.max(1, h), `seed ${seed}: ${q.steps.length} visits, height ${h}`);
        const perLevel = {};
        for (const k of q.cover) perLevel[tree.nodes[k].depth] = (perLevel[tree.nodes[k].depth] ?? 0) + 1;
        assert.ok(Object.values(perLevel).every((c) => c <= 2), `seed ${seed}: ${JSON.stringify(perLevel)}`);
        // Covering intervals are disjoint and tile [l, r] left to right.
        let next = l;
        for (const k of q.cover) {
          assert.equal(tree.nodes[k].lo, next);
          next = tree.nodes[k].hi + 1;
        }
        assert.equal(next, rr + 1);
        // Visits per level: at most 4.
        const visits = {};
        for (const s of q.steps) visits[tree.nodes[s.k].depth] = (visits[tree.nodes[s.k].depth] ?? 0) + 1;
        assert.ok(Object.values(visits).every((c) => c <= 4));
      }
      // Every node's sum is its interval's sum.
      for (const nd of tree.nodes) if (nd) assert.equal(nd.sum, brute(a, nd.lo, nd.hi));
    }
  }
});

test('Fenwick tree: random arrays and ops agree with brute force', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const r = rng(seed * 31 + 7);
    const n = 1 + Math.floor(r() * 40);
    const a = randomArray(r, n);
    let T = fenBuild(a);
    for (let op = 0; op < 40; op++) {
      if (r() < 0.4) {
        const i = 1 + Math.floor(r() * n);
        const d = Math.floor(r() * 11) - 5;
        const res = fenAdd(T, i, d);
        a[i - 1] += d;
        // The cells changed are exactly the ones whose interval contains i.
        const containing = Array.from({ length: n }, (_, k) => k + 1).filter((j) => covers(j)[0] <= i && i <= j);
        assert.deepEqual(res.path, containing);
        assert.ok(res.path.length <= Math.floor(Math.log2(n)) + 1);
        T = res.T;
      }
      for (let i = 0; i <= n; i++) {
        const p = fenPrefix(T, i);
        assert.equal(p.sum, brute(a, 1, i), `seed ${seed} prefix(${i})`);
        // One cell per 1 bit of i, and their intervals tile [1, i].
        assert.equal(p.path.length, i.toString(2).split('').filter((c) => c === '1').length);
        let hi = i;
        for (const j of p.path) {
          assert.equal(covers(j)[1], hi);
          hi = covers(j)[0] - 1;
        }
        assert.equal(hi, 0);
      }
      const l = 1 + Math.floor(r() * n);
      const rr = l + Math.floor(r() * (n - l + 1));
      assert.equal(fenRange(T, l, rr), brute(a, l, rr));
    }
    // T[i] is the sum of A over (i - lowbit(i), i].
    for (let i = 1; i <= n; i++) assert.equal(T[i], brute(a, ...covers(i)));
  }
});

function checkFrames(frames) {
  const shapes = new Map();
  for (const f of frames) {
    const ids = new Set();
    for (const it of f.items) {
      assert.ok(!ids.has(it.id), `duplicate item ${it.id}`);
      ids.add(it.id);
      assert.ok(Number.isFinite(it.x) && Number.isFinite(it.y));
      const shape = it.shape ?? 'circle';
      assert.equal(shapes.get(it.id) ?? shape, shape, `${it.id} changes shape`);
      shapes.set(it.id, shape);
    }
    const linkIds = new Set(f.links.map((l) => l.id));
    for (const l of f.links) assert.ok(ids.has(l.from) && ids.has(l.to));
    for (const id of Object.keys(f.roles)) assert.ok(ids.has(id) || linkIds.has(id), `role on missing ${id}`);
    assert.ok(f.caption && !/undefined|NaN/.test(f.caption), f.caption);
    // Bars and boxes of one frame never overlap.
    const boxes = f.items.filter((it) => it.shape === 'rect');
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const p = boxes[i];
        const q = boxes[j];
        const apart = Math.abs(p.x - q.x) * 2 >= p.w + q.w || Math.abs(p.y - q.y) * 2 >= p.h + q.h;
        assert.ok(apart, `${p.id} overlaps ${q.id}`);
      }
    }
  }
}

test('frames: consistent ids and shapes, no overlapping boxes, totals match', () => {
  for (const [l, r] of [[2, 7], [1, 5], [4, 4], [1, 8]]) {
    const fr = segQueryFrames(A, l, r);
    checkFrames(fr);
    assert.equal(fr.at(-1).badge, `total ${brute(A, l, r)}`);
  }
  checkFrames(segAddFrames(A, 5, 3));
  assert.equal(segAddFrames(A, 5, 3).length, segHeight(A.length) + 2);
  checkFrames(fenPrefixFrames(A, 7));
  checkFrames(fenRangeFrames(A, 3, 6));
  checkFrames(fenRangeFrames(A, 1, 4));
  checkFrames(fenAddFrames(A, 3, 4));
  checkFrames(heroFrames());
  const big = Array.from({ length: 16 }, (_, k) => k + 1);
  checkFrames([fenFrame(big, fenBuild(big), { values: false, pitch: 46, caption: 'x' })]);
  for (let n = 1; n <= 16; n++) {
    const a = Array.from({ length: n }, (_, k) => k);
    checkFrames([segFrame(segBuild(a), { caption: 'x' }), fenFrame(a, fenBuild(a), { caption: 'x' })]);
    for (let i = 1; i <= n; i++) {
      checkFrames(fenAddFrames(a, i, 2));
      checkFrames(segAddFrames(a, i, -1));
      checkFrames(fenRangeFrames(a, 1, i));
      checkFrames(segQueryFrames(a, 1, i));
    }
  }
});
