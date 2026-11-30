import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLE, build, boxId, flips, fromTowers, heroFrames, insert, insertFrames, levels, listFrame, positions, randomCoin, remove, removeFrames, rng, searchFrames, skipSearch } from '../src/model/skip-lists.js';

/** Every structural invariant, checked against a reference sorted set. */
function check(list, ref, msg) {
  const keys = [...ref].sort((a, b) => a - b);
  const lv = levels(list);
  assert.deepEqual(lv[0], keys, `${msg}: S0 holds every key in order`);
  assert.equal(lv.length, list.h + 1);
  assert.deepEqual(lv[list.h], [], `${msg}: the top level holds only sentinels`);
  if (list.h > 0) assert.ok(lv[list.h - 1].length > 0, `${msg}: exactly one sentinel-only level`);
  for (let i = 1; i < lv.length; i++) {
    for (let j = 1; j < lv[i].length; j++) assert.ok(lv[i][j - 1] < lv[i][j], `${msg}: S${i} sorted`);
    assert.ok(lv[i].every((k) => lv[i - 1].includes(k)), `${msg}: S${i} is a subsequence of S${i - 1}`);
  }
  for (const t of list.towers) assert.ok(t.height >= 1);
}

/** Brute-force predecessor: the largest stored key <= k, or -Infinity. */
const pred = (ref, k) => Math.max(-Infinity, ...[...ref].filter((x) => x <= k));

test('the lesson list: levels and searches', () => {
  const lv = levels(EXAMPLE);
  assert.equal(EXAMPLE.h, 5);
  assert.deepEqual(lv[4], [17]);
  assert.deepEqual(lv[3], [17, 25, 55]);
  assert.deepEqual(lv[1], [12, 17, 25, 31, 38, 44, 55]);
  const r = skipSearch(EXAMPLE, 50);
  assert.equal(r.at, 50);
  assert.ok(r.found);
  assert.deepEqual(r.steps.filter((s) => s.kind === 'scan').map((s) => s.at), [17, 25, 31, 38, 44, 50]);
  assert.equal(skipSearch(EXAMPLE, 5).at, -Infinity);
  assert.equal(skipSearch(EXAMPLE, 99).at, 55);
});

test('random inserts and removes keep every level a sorted subsequence and match a reference set', () => {
  for (let seed = 1; seed <= 120; seed++) {
    const r = rng(seed);
    const coin = randomCoin(r);
    let list = { towers: [], h: 0 };
    const ref = new Set();
    for (let op = 0; op < 80; op++) {
      const k = Math.floor(r() * 60);
      if (r() < 0.65) {
        const res = insert(list, k, coin);
        assert.equal(res.inserted, !ref.has(k));
        ref.add(k);
        list = res.list;
      } else {
        const res = remove(list, k);
        assert.equal(res.removed, ref.has(k));
        ref.delete(k);
        list = res.list;
      }
      check(list, ref, `seed ${seed} op ${op}`);
    }
    // Search finds exactly the stored keys, and always ends at the predecessor in S0.
    for (let k = -2; k <= 62; k++) {
      const s = skipSearch(list, k);
      assert.equal(s.found, ref.has(k), `seed ${seed} key ${k}`);
      assert.equal(s.at, pred(ref, k));
      assert.equal(s.steps.at(-1).level, 0);
      assert.ok(s.steps.at(-1).next > k, 'stops because the next key is larger');
      // Every drop is from a position present in both levels; every scan moves right along its level.
      const lv = levels(list);
      for (const st of s.steps) if (st.at !== -Infinity) assert.ok(lv[st.level].includes(st.at));
      assert.equal(s.steps.filter((st) => st.kind === 'drop').length, list.h);
    }
  }
});

test('coin flips set the tower height; promoting into the top level adds a level', () => {
  const a = insert(EXAMPLE, 42, flips([true, true, true, false]));
  assert.equal(a.height, 4);
  assert.equal(a.list.h, 5);
  const b = insert(EXAMPLE, 60, flips([true, true, true, true, true, false]));
  assert.equal(b.height, 6);
  assert.equal(b.list.h, 6);
  const placed = b.steps.filter((s) => s.kind === 'place');
  assert.deepEqual(placed.map((s) => s.pred), [55, 55, 55, 55, 17, -Infinity]);
  assert.deepEqual(placed.map((s) => s.grow), [false, false, false, false, false, true]);
  // From empty, the first key adds S1.
  const c = insert({ towers: [], h: 0 }, 7, flips([false]));
  assert.deepEqual(c.list, { towers: [{ key: 7, height: 1 }], h: 1 });
  // Predecessors at each level are the largest smaller key that reaches that level.
  const lv = levels(EXAMPLE);
  for (const s of a.steps.filter((s) => s.kind === 'place')) assert.equal(s.pred, Math.max(-Infinity, ...lv[s.level].filter((x) => x < 42)));
});

test('remove drops the whole tower and empty top levels', () => {
  const r = remove(EXAMPLE, 17);
  assert.equal(r.height, 5);
  assert.equal(r.list.h, 4);
  assert.ok(!levels(r.list).flat().includes(17));
  const all = [...EXAMPLE.towers].reduce((l, t) => remove(l, t.key).list, EXAMPLE);
  assert.deepEqual(all, { towers: [], h: 0 });
});

test('expected space about 2n and height about log2 n', () => {
  const r = rng(7);
  const n = 400;
  let pos = 0;
  let h = 0;
  const T = 50;
  for (let t = 0; t < T; t++) {
    const list = build(Array.from({ length: n }, (_, i) => i), randomCoin(r));
    pos += positions(list);
    h += list.h;
  }
  assert.ok(Math.abs(pos / T / n - 2) < 0.05, `positions per key ${pos / T / n}`);
  assert.ok(h / T > Math.log2(n) - 2 && h / T < Math.log2(n) + 4, `mean height ${h / T}`);
});

test('frames: ids stable, one shape per id, search path ends at p', () => {
  const frames = [...searchFrames(EXAMPLE, 42), ...insertFrames(EXAMPLE, 42, flips([true, false])), ...removeFrames(EXAMPLE, 25), ...heroFrames()];
  const shapes = new Map();
  for (const f of frames) {
    assert.ok(f.caption && f.caption.length > 20);
    const ids = new Set();
    for (const it of f.items) {
      assert.ok(!ids.has(it.id), `duplicate id ${it.id}`);
      ids.add(it.id);
      const shape = it.shape ?? 'circle';
      assert.equal(shapes.get(it.id) ?? shape, shape);
      shapes.set(it.id, shape);
      assert.ok(Number.isFinite(it.x) && Number.isFinite(it.y));
    }
    for (const l of f.links) assert.ok(ids.has(l.from) && ids.has(l.to), `link ${l.id} has both ends`);
    for (const id of Object.keys(f.roles)) assert.ok(ids.has(id) || f.links.some((l) => l.id === id), `role on ${id}`);
  }
  const s = searchFrames(EXAMPLE, 42);
  assert.equal(s.at(-1).roles[boxId(39, 0)], 'visit');
  // The insert's final frame equals the list after the insert.
  const after = insert(EXAMPLE, 42, flips([true, false])).list;
  assert.deepEqual(insertFrames(EXAMPLE, 42, flips([true, false])).at(-1).items, listFrame(after).items);
  // Width fits a figure: 13 columns.
  const xs = frames.flatMap((f) => f.items.map((it) => it.x));
  assert.ok(Math.max(...xs) - Math.min(...xs) < 760);
  assert.deepEqual(fromTowers([[3, 1]]).towers, [{ key: 3, height: 1 }]);
});
