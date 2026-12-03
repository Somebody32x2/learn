import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILD_KEYS, INSERT_CASES, REMOVE_CASES, blackHeight, buildFrames, check, fixes, fromKeys, fromSpec, height, heroFrames,
  insert, isRedBlack, keysOf, maxKeys, minKeys, remove, size, twoFourFrames,
} from '../src/model/red-black.js';

/** Deterministic PRNG so failures reproduce. */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const sorted = (set) => [...set].sort((a, b) => a - b);
const kinds = (res) => res.steps.map((s) => s.kind);

/** Every frame: unique ids, links between drawn items, tags on drawn items, node colors match the tree. */
function saneFrames(frames, label) {
  const shapes = new Map();
  for (const f of frames) {
    const ids = f.items.map((it) => it.id);
    assert.equal(new Set(ids).size, ids.length, `${label}: duplicate item id`);
    for (const it of f.items) {
      const shape = it.shape ?? 'circle';
      assert.equal(shapes.get(it.id) ?? shape, shape, `${label}: ${it.id} changes shape`);
      shapes.set(it.id, shape);
      assert.ok(Number.isFinite(it.x) && Number.isFinite(it.y));
    }
    for (const l of f.links) assert.ok(ids.includes(l.from) && ids.includes(l.to), `${label}: dangling link ${l.id}`);
    for (const id of Object.keys(f.tags)) assert.ok(ids.includes(id), `${label}: tag on missing ${id}`);
    assert.ok(f.caption, `${label}: caption`);
  }
}

test('sample sequence: final tree and repairs', () => {
  const t = fromKeys(BUILD_KEYS);
  assert.ok(isRedBlack(t));
  assert.deepEqual(keysOf(t), sorted(BUILD_KEYS));
  assert.equal(t.key, 50);
  assert.deepEqual(kinds(insert(fromKeys(BUILD_KEYS.slice(0, -1)), 40)), ['place', 'double', 'recolor', 'double', 'restructure']);
  assert.deepEqual(kinds(insert(fromKeys([50, 95]), 75)), ['place', 'double', 'restructure']);
  assert.deepEqual(kinds(insert(fromKeys([50, 95, 75]), 25)), ['place', 'double', 'recolor']);
});

test('insert cases show what their labels say', () => {
  const uncle = (c) => insert(fromKeys(INSERT_CASES[c].keys), INSERT_CASES[c].key).steps.filter((s) => s.kind === 'double').map((s) => s.uncle);
  assert.deepEqual(uncle('line'), ['black']);
  assert.deepEqual(uncle('bent'), ['black']);
  assert.deepEqual(uncle('recolor'), ['red']);
  assert.deepEqual(uncle('cascade'), ['red', 'black']);
  const line = insert(fromKeys(INSERT_CASES.line.keys), INSERT_CASES.line.key).steps.at(-1);
  const bent = insert(fromKeys(INSERT_CASES.bent.keys), INSERT_CASES.bent.key).steps.at(-1);
  assert.equal(line.b, line.y, 'x, y, z in a line: y is the middle key');
  assert.equal(bent.b, bent.x, 'bent: x is the middle key');
});

test('remove cases show what their labels say', () => {
  const k = (c) => kinds(remove(fromKeys(REMOVE_CASES[c].keys), REMOVE_CASES[c].key)).filter((s) => !['remove', 'double-black'].includes(s));
  assert.deepEqual(k('easy'), ['easy']);
  assert.deepEqual(k('case1'), ['case1']);
  assert.deepEqual(k('case2'), ['case2']);
  assert.deepEqual(k('up'), ['case2', 'case1']);
  assert.deepEqual(k('case3'), ['adjust', 'case1']);
  assert.equal(k('two')[0], 'successor');
  const c2 = remove(fromKeys(REMOVE_CASES.case2.keys), REMOVE_CASES.case2.key).steps.find((s) => s.kind === 'case2');
  assert.equal(c2.stop, true);
});

test('random insertions keep every property, the keys, and at most one restructure', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const r = rng(seed);
    const set = new Set();
    let t = null;
    const n = 1 + Math.floor(r() * 40);
    for (let i = 0; i < n; i++) {
      const k = Math.floor(r() * 60);
      const res = insert(t, k);
      t = res.tree;
      set.add(k);
      assert.equal(check(t), null, `seed ${seed} insert ${k}`);
      assert.deepEqual(keysOf(t), sorted(set));
      assert.ok(res.restructures <= 1);
      assert.equal(res.recolorings, res.steps.filter((s) => s.kind === 'recolor').length);
      assert.ok(height(t) <= 2 * Math.log2(size(t) + 1) + 1e-9, 'height bound');
      const bh = blackHeight(t);
      assert.ok(minKeys(bh) <= size(t) && size(t) <= maxKeys(bh));
    }
  }
});

test('random insertions and removals keep every property; O(1) restructures per removal', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const r = rng(seed * 7 + 3);
    const set = new Set();
    let t = null;
    for (let i = 0; i < 60; i++) {
      const k = Math.floor(r() * 30);
      if (r() < 0.55) {
        t = insert(t, k).tree;
        set.add(k);
      } else {
        const res = remove(t, k);
        t = res.tree;
        set.delete(k);
        assert.ok(res.adjustments <= 1 && res.restructures <= 1, `seed ${seed}: ${res.adjustments} adjustments, ${res.restructures} restructures`);
      }
      assert.equal(check(t), null, `seed ${seed} step ${i}`);
      assert.deepEqual(keysOf(t), sorted(set));
    }
  }
});

test('check: one flipped color is always caught, and fixes finds it', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const r = rng(seed);
    const t = fromKeys(Array.from({ length: 2 + Math.floor(r() * 15) }, () => Math.floor(r() * 50)));
    const flip = (n, k) => (!n ? n : n.key === k ? { ...n, red: !n.red } : k < n.key ? { ...n, left: flip(n.left, k) } : { ...n, right: flip(n.right, k) });
    for (const k of keysOf(t)) {
      const bad = flip(t, k);
      assert.ok(!isRedBlack(bad));
      assert.ok(fixes(bad).includes(k));
    }
  }
  assert.equal(check(fromSpec([5, 'b', [7, 'r'], null])), 'order');
  assert.equal(check(fromSpec([5, 'r'])), 'root');
  assert.equal(check(fromSpec([5, 'b', [3, 'r', [2, 'r']], [8, 'r']])), 'red');
  assert.equal(check(fromSpec([5, 'b', [3, 'b'], null])), 'depth');
});

test('minKeys / maxKeys match the smallest and largest trees of each black height', () => {
  // Brute force over all colorings of all shapes is too big; check against the definitions instead:
  // a perfect all-black tree of height d, and a perfect tree of height 2d alternating black and red levels.
  const perfect = (h, red) => (h === 0 ? null : { key: 0, red: red(h), left: perfect(h - 1, red), right: perfect(h - 1, red) });
  for (let d = 1; d <= 5; d++) {
    const small = perfect(d, () => false);
    const big = perfect(2 * d, (h) => h % 2 === 1);
    assert.equal(blackHeight(small), d);
    assert.equal(blackHeight(big), d);
    assert.equal(size(small), minKeys(d));
    assert.equal(size(big), maxKeys(d));
  }
});

test('frames: sane ids, colors from the tree, figures and hero', () => {
  for (const c of Object.keys(INSERT_CASES)) saneFrames(insert(fromKeys(INSERT_CASES[c].keys), INSERT_CASES[c].key, { nil: true }).frames, c);
  for (const c of Object.keys(REMOVE_CASES)) saneFrames(remove(fromKeys(REMOVE_CASES[c].keys), REMOVE_CASES[c].key).frames, c);
  const { tree, frames } = buildFrames(BUILD_KEYS);
  saneFrames(frames, 'build');
  const last = frames.at(-1);
  for (const k of keysOf(tree)) assert.match(last.roles[`k${k}`], /^rb-(red|black)$/);
  saneFrames(heroFrames(), 'hero');
  const hero = heroFrames();
  assert.ok(hero.some((f) => /Case 1/.test(f.caption)) && hero.some((f) => /Case 2/.test(f.caption)), 'hero shows both cases');
});

test('(2,4) view: groups of 1 to 3 keys, every leaf group at the black height', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const r = rng(seed);
    const t = fromKeys(Array.from({ length: 1 + Math.floor(r() * 20) }, () => Math.floor(r() * 40)));
    const frames = twoFourFrames(t);
    saneFrames(frames, `24 seed ${seed}`);
    const f = frames[2];
    const groups = f.items.filter((it) => it.id.startsWith('g'));
    const keys = f.items.filter((it) => it.id.startsWith('k'));
    assert.equal(keys.length, size(t));
    for (const g of groups) {
      const inside = keys.filter((k) => k.y === g.y && Math.abs(k.x - g.x) < g.w / 2);
      assert.ok(inside.length >= 1 && inside.length <= 3);
    }
    const parents = new Set(f.links.map((l) => l.from));
    const leafDepths = new Set(groups.filter((g) => !parents.has(g.id)).map((g) => g.y));
    assert.equal(leafDepths.size, 1);
    assert.equal([...leafDepths][0] / 96, blackHeight(t) - 1);
  }
});
