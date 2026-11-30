import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createTree, build, insert, remove, search, keysOf, levels, check, minKeys, maxKeys, minLevels, maxLevels,
  insertFrames, removeFrames, searchFrames, heroFrames,
} from '../src/model/b-trees.js';

/** Deterministic PRNG so failures reproduce. */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const sorted = (set) => [...set].sort((a, b) => a - b);

test('key bounds follow G&T: order d is an (ceil(d/2), d) tree', () => {
  assert.deepEqual([3, 4, 5, 6, 7, 128].map(minKeys), [1, 1, 2, 2, 3, 63]);
  assert.deepEqual([3, 4, 5, 6, 7, 128].map(maxKeys), [2, 3, 4, 5, 6, 127]);
  assert.throws(() => createTree(2));
});

test('the lesson\u2019s (2,4) example: splits, cascade, final shape', () => {
  const t = build(4, [4, 6, 12, 15, 3, 5, 10, 8, 11, 13, 14, 17]);
  assert.deepEqual(check(t), []);
  assert.equal(t.root.keys.join(), '12');
  assert.deepEqual(t.root.children.map((c) => c.keys.join()), ['5,10', '15']);
  assert.equal(levels(t), 3);
  const last = insert(build(4, [4, 6, 12, 15, 3, 5, 10, 8, 11, 13, 14]), 17).steps;
  assert.deepEqual(last.map((s) => s.kind), ['insert', 'split', 'split']);
  assert.deepEqual(last.slice(1).map((s) => s.up), [15, 12]);
  assert.equal(last.at(-1).newRoot, true);
});

test('random inserts and deletes keep every B-tree invariant and match a sorted set', () => {
  for (let seed = 1; seed <= 250; seed++) {
    const r = rng(seed);
    const d = 3 + Math.floor(r() * 6);
    let t = createTree(d);
    const ref = new Set();
    const ops = 20 + Math.floor(r() * 80);
    for (let k = 0; k < ops; k++) {
      const key = Math.floor(r() * 60);
      const del = ref.size && r() < 0.4;
      const res = del ? remove(t, key) : insert(t, key);
      // Every intermediate snapshot keeps keys sorted (except the key being deleted, swapped down to a leaf).
      for (const s of res.steps) {
        const ks = keysOf(s.tree).filter((x) => !del || x !== key);
        assert.deepEqual(ks, [...ks].sort((a, b) => a - b), `seed ${seed}: sorted mid-operation`);
      }
      t = res.tree;
      if (del) ref.delete(key);
      else ref.add(key);
      assert.deepEqual(check(t), [], `seed ${seed} after ${del ? 'remove' : 'insert'} ${key}`);
      assert.deepEqual(keysOf(t), sorted(ref), `seed ${seed}`);
    }
    // Height within the bounds for n keys.
    const L = levels(t);
    assert.ok(L >= minLevels(ref.size, d) && L <= maxLevels(ref.size, d), `seed ${seed}: ${L} levels for ${ref.size} keys, d = ${d}`);
    // Search agrees with the set, and reads one node per level on a hit at a leaf or a miss.
    for (let key = -1; key <= 61; key++) {
      const s = search(t, key);
      assert.equal(s.found, ref.has(key));
      assert.ok(s.steps.length <= Math.max(1, L));
      if (!s.found && ref.size) assert.equal(s.steps.length, L);
    }
  }
});

test('deletion: swap with predecessor, transfer, fusion and root removal all occur', () => {
  const kinds = new Set();
  for (let seed = 1; seed <= 60; seed++) {
    const r = rng(seed);
    const d = 3 + (seed % 4);
    const keys = Array.from({ length: 40 }, (_, i) => i).sort(() => r() - 0.5);
    let t = build(d, keys);
    for (const k of [...keys].sort(() => r() - 0.5)) {
      const res = remove(t, k);
      for (const s of res.steps) kinds.add(s.kind);
      t = res.tree;
      assert.deepEqual(check(t), []);
    }
    assert.equal(levels(t), 0);
  }
  for (const k of ['find', 'swap', 'remove', 'transfer', 'fusion', 'shrink']) assert.ok(kinds.has(k), k);
});

test('level bounds: minLevels and maxLevels are tight', () => {
  // maxLevels: the smallest tree with L levels has 2a^(L-1) - 1 keys.
  for (const d of [3, 4, 5, 8]) {
    const a = Math.ceil(d / 2);
    for (let L = 1; L <= 4; L++) {
      const n = 2 * a ** (L - 1) - 1;
      assert.equal(maxLevels(n, d), L);
      assert.equal(maxLevels(n - 1, d), Math.max(0, L - 1));
      assert.equal(minLevels(d ** L - 1, d), L);
      assert.equal(minLevels(d ** L, d), L + 1);
    }
  }
  // Inserting in increasing order builds a tree inside both bounds.
  for (const d of [3, 4, 5]) for (let n = 1; n < 80; n++) {
    const L = levels(build(d, Array.from({ length: n }, (_, i) => i)));
    assert.ok(L >= minLevels(n, d) && L <= maxLevels(n, d));
  }
});

function frameSanity(frames) {
  for (const f of frames) {
    const ids = f.items.map((it) => it.id);
    assert.equal(new Set(ids).size, ids.length, 'item ids unique within a frame');
    const has = new Set(ids);
    for (const l of f.links) assert.ok(has.has(l.from) && has.has(l.to), `link ${l.id} endpoints`);
    assert.ok(f.caption && !f.caption.includes('undefined'), f.caption);
  }
  // One shape per id across frames.
  const shape = new Map();
  for (const f of frames) for (const it of f.items) {
    const sh = it.shape ?? 'circle';
    if (shape.has(it.id)) assert.equal(shape.get(it.id), sh, it.id);
    shape.set(it.id, sh);
  }
  // Cells of one level never overlap.
  for (const f of frames) {
    const rows = new Map();
    for (const it of f.items) if (it.shape === 'rect' && it.id !== 'probe') rows.set(it.y, [...(rows.get(it.y) ?? []), it]);
    for (const row of rows.values()) {
      row.sort((a, b) => a.x - b.x);
      for (let i = 1; i < row.length; i++) assert.ok(row[i].x - row[i - 1].x >= row[i].w - 1e-9, 'cells overlap');
    }
  }
}

test('frames: ids, links, shapes and layout are sane for every figure', () => {
  frameSanity(insertFrames(4, [4, 6, 12, 15, 3, 5, 10, 8, 11, 13, 14, 17]));
  frameSanity(insertFrames(3, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
  const t = build(4, [4, 6, 12, 15, 3, 5, 10, 8, 11, 13, 14, 17]);
  frameSanity(removeFrames(t, [17, 12, 4, 14, 6]));
  for (const k of [12, 13, 9]) frameSanity(searchFrames(t, k));
  frameSanity(heroFrames());
  for (let seed = 1; seed <= 30; seed++) {
    const r = rng(seed);
    const keys = [...new Set(Array.from({ length: 15 }, () => Math.floor(r() * 50)))];
    frameSanity(insertFrames(3 + (seed % 3), keys));
    frameSanity(removeFrames(build(3 + (seed % 3), keys), keys.slice(0, 8)));
  }
});

test('insert frames: one frame per step, plus the opening and closing frames', () => {
  const keys = [4, 6, 12, 15, 3, 5, 10, 8];
  let t = createTree(4);
  let steps = 0;
  for (const k of keys) {
    const r = insert(t, k);
    steps += r.steps.length;
    t = r.tree;
  }
  assert.equal(insertFrames(4, keys).length, steps + 2);
});
