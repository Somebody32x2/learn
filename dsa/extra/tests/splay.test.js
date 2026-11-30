import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BASE_KEYS, CASE_TREES, OPS, bst, caseFrames, depthOf, heroFrames, insert, keysOf, opFrames, potential, remove, search, size } from '../src/model/splay.js';

/** Deterministic PRNG so failures reproduce. */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const sorted = (set) => [...set].sort((a, b) => a - b);

/** The node a plain BST search for key ends at: the key's node, or the last node reached. */
function lastReached(t, key) {
  let last = null;
  for (let n = t; n; n = key < n.key ? n.left : n.right) {
    last = n.key;
    if (n.key === key) break;
  }
  return last;
}

function parentsOk(t, lo = -Infinity, hi = Infinity) {
  if (!t) return true;
  return lo < t.key && t.key < hi && parentsOk(t.left, lo, t.key) && parentsOk(t.right, t.key, hi);
}

function saneFrames(frames, label) {
  const shapes = new Map();
  for (const f of frames) {
    const ids = f.items.map((it) => it.id);
    assert.equal(new Set(ids).size, ids.length, `${label}: duplicate id`);
    for (const it of f.items) {
      const shape = it.shape ?? 'circle';
      assert.equal(shapes.get(it.id) ?? shape, shape, `${label}: ${it.id} changes shape`);
      shapes.set(it.id, shape);
      assert.ok(Number.isFinite(it.x) && Number.isFinite(it.y));
    }
    for (const l of f.links) assert.ok(ids.includes(l.from) && ids.includes(l.to), `${label}: dangling link`);
    for (const id of Object.keys(f.tags)) assert.ok(ids.includes(id), `${label}: tag on missing ${id}`);
    for (const id of Object.keys(f.roles)) assert.ok(ids.includes(id) || f.links.some((l) => l.id === id), `${label}: role on missing ${id}`);
    assert.ok(f.caption, `${label}: caption`);
  }
}

test('the three cases on the textbook picture', () => {
  const order = (t) => {
    const out = [];
    const walk = (n) => n && (walk(n.left), out.push(n.tri ?? n.label), walk(n.right));
    walk(t);
    return out.join(' ');
  };
  for (const kind of Object.keys(CASE_TREES)) {
    const frames = caseFrames(kind);
    saneFrames(frames, kind);
    // Every frame lists the items in inorder (x positions increase), and x ends at the root (y = 0).
    for (const f of frames) {
      const xs = f.items.map((it) => it.x);
      assert.deepEqual(xs, [...xs].sort((a, b) => a - b));
    }
    assert.equal(frames.at(-1).items.find((it) => it.id === 'k' + (kind === 'zigzag' ? 20 : 10)).y, 0);
  }
  assert.equal(order(CASE_TREES.zigzig), 'T1 x T2 y T3 z T4');
  assert.equal(order(CASE_TREES.zigzag), 'T1 y T2 x T3 z T4');
});

test('lesson presets do what their labels say', () => {
  assert.deepEqual(opFrames('path').steps.map((s) => s.kind), ['zigzig', 'zigzig', 'zigzig', 'zigzig']);
  assert.deepEqual(opFrames('zigzag').steps.map((s) => s.kind), ['zigzag', 'zigzag']);
  const miss = opFrames('miss');
  assert.equal(miss.found, false);
  assert.ok(!BASE_KEYS.includes(OPS.miss.key));
  assert.equal(miss.splayed, lastReached(bst(BASE_KEYS), OPS.miss.key));
  assert.equal(opFrames('insert').tree.key, OPS.insert.key);
  const rm = opFrames('remove');
  assert.ok(!keysOf(rm.tree).includes(OPS.remove.key));
  assert.equal(rm.tree.key, rm.splayed);
});

test('search: inorder unchanged, the key (or the last node reached) ends at the root, rotations = depth', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const r = rng(seed);
    const keys = Array.from({ length: 1 + Math.floor(r() * 30) }, () => Math.floor(r() * 50));
    const t = bst(keys);
    const k = Math.floor(r() * 52);
    const res = search(t, k);
    assert.deepEqual(keysOf(res.tree), keysOf(t));
    assert.ok(parentsOk(res.tree));
    assert.equal(res.tree.key, lastReached(t, k));
    assert.equal(res.found, keysOf(t).includes(k));
    assert.equal(res.depth, depthOf(t, res.tree.key));
    assert.equal(res.rotations, res.depth, 'one rotation per level climbed');
    assert.equal(res.steps.length, Math.ceil(res.depth / 2));
    assert.ok(res.steps.slice(0, -1).every((s) => s.kind !== 'zig'), 'a zig only as the last step');
  }
});

test('access lemma: rotations + change in potential \u2264 3 (log n \u2212 log size(x)) + 1', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const r = rng(seed * 13 + 1);
    let t = bst(Array.from({ length: 1 + Math.floor(r() * 40) }, () => Math.floor(r() * 100)));
    for (let i = 0; i < 10; i++) {
      const keys = keysOf(t);
      const k = keys[Math.floor(r() * keys.length)];
      let sub = t;
      while (sub.key !== k) sub = k < sub.key ? sub.left : sub.right;
      const res = search(t, k);
      const bound = 3 * (Math.log2(size(t)) - Math.log2(size(sub))) + 1;
      assert.ok(res.rotations + potential(res.tree) - potential(t) <= bound + 1e-9, `seed ${seed}`);
      t = res.tree;
    }
  }
});

test('random searches, inserts and removes match a sorted reference set', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const r = rng(seed * 31 + 7);
    const set = new Set();
    let t = null;
    for (let i = 0; i < 60; i++) {
      const k = Math.floor(r() * 30);
      const op = r();
      if (op < 0.45) {
        const res = insert(t, k);
        set.add(k);
        assert.equal(res.tree.key, k, 'the inserted key is splayed to the root');
        t = res.tree;
      } else if (op < 0.75) {
        const before = t;
        const res = remove(t, k);
        assert.equal(res.found, set.has(k));
        set.delete(k);
        t = res.tree;
        if (res.splayed != null) assert.equal(t.key, res.splayed, 'the splayed node ends at the root');
        if (!res.found && before) assert.equal(res.splayed, lastReached(before, k));
      } else {
        const res = search(t, k);
        assert.equal(res.found, set.has(k));
        if (t) assert.equal(res.tree.key, lastReached(t, k));
        t = res.tree;
      }
      assert.deepEqual(keysOf(t), sorted(set), `seed ${seed} step ${i}`);
      assert.ok(parentsOk(t));
    }
  }
});

test('remove splays the parent of the node taken out', () => {
  // Leaf: its parent. Two children: the successor's parent (or the key's own node, if the successor is its child).
  const t = bst(BASE_KEYS);
  assert.equal(remove(t, 35).splayed, 40);
  assert.equal(remove(t, 30).splayed, 40);
  assert.equal(remove(t, 80).splayed, 90);
  assert.equal(remove(bst([5]), 5).tree, null);
});

test('frames: sane ids for every preset and the hero', () => {
  for (const p of Object.keys(OPS)) saneFrames(opFrames(p).frames, p);
  saneFrames(heroFrames(), 'hero');
  saneFrames(search(null, 3).frames, 'empty');
  saneFrames(insert(null, 3).frames, 'empty insert');
});
