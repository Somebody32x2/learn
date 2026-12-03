import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fromPairs, apq, isValid } from '../src/model/adaptable.js';
import { EXAMPLE, isHeap, height } from '../src/model/heap.js';

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const consistent = (heap) => heap.every((e, i) => e.index === i);

test('random adaptable operations keep heap order and every index field, and match a brute-force bag', () => {
  for (let s = 1; s <= 80; s++) {
    const r = rng(s);
    const heap = [];
    const live = []; // tokens the caller holds
    for (let t = 0; t < 60; t++) {
      const x = r();
      const pick = () => live[Math.floor(r() * live.length)];
      let res;
      if (x < 0.35 || !live.length) {
        res = apq(heap, ['insert', Math.floor(r() * 40), `v${t}`]);
        live.push(res.ret);
      } else if (x < 0.5) {
        const min = Math.min(...live.map((e) => e.key));
        res = apq(heap, ['removeMin']);
        assert.equal(res.ret.key, min);
        live.splice(live.indexOf(res.ret), 1);
      } else if (x < 0.65) {
        const e = pick();
        res = apq(heap, ['remove', e]);
        assert.equal(res.ret, e);
        assert.ok(!isValid(heap, e));
        live.splice(live.indexOf(e), 1);
      } else if (x < 0.9) {
        const e = pick();
        const k = Math.floor(r() * 40);
        const old = e.key;
        res = apq(heap, ['replaceKey', e, k]);
        assert.equal(e.key, k);
        assert.ok(res.moved.length <= height(heap.length));
        if (res.dir === 'up') assert.ok(k < old);
        if (res.dir === 'down') assert.ok(k > old);
      } else {
        const e = pick();
        const before = heap.map((y) => y.id);
        res = apq(heap, ['replaceValue', e, `w${t}`]);
        assert.equal(e.value, `w${t}`);
        assert.deepEqual(heap.map((y) => y.id), before, 'replaceValue moves nothing');
      }
      assert.ok(isHeap(heap), `seed ${s} step ${t}`);
      assert.ok(consistent(heap), 'every index field matches its slot');
      assert.equal(heap.length, live.length);
      for (const e of live) assert.ok(isValid(heap, e), 'held tokens stay valid');
      for (const f of res.frames) {
        const ids = new Set(f.items.map((it) => it.id));
        assert.equal(ids.size, f.items.length);
        for (const l of f.links) assert.ok(ids.has(l.from) && ids.has(l.to));
      }
    }
  }
});

test('a removed token is invalid: every method that takes it throws', () => {
  const heap = fromPairs(EXAMPLE.map((k, i) => [k, String.fromCharCode(65 + i)]));
  const e = heap[4];
  apq(heap, ['remove', e]);
  for (const op of [['remove', e], ['replaceKey', e, 1], ['replaceValue', e, 'Z']]) assert.throws(() => apq(heap, op), /invalid entry/);
  // A token from another heap is invalid too, even if a slot of this heap has the same index.
  const other = fromPairs([[1, 'X']]);
  assert.throws(() => apq(heap, ['remove', other[0]]), /invalid entry/);
});

test('example heap: replaceKey up and down, remove fills the hole with the last entry', () => {
  const fresh = () => fromPairs(EXAMPLE.map((k, i) => [k, String.fromCharCode(65 + i)]));
  let h = fresh();
  let r = apq(h, ['replaceKey', h[8], 4]); // 14 -> 4 climbs past 12 and 7
  assert.deepEqual([r.dir, r.moved, r.ret.index], ['up', [12, 7], 1]);
  h = fresh();
  r = apq(h, ['replaceKey', h[2], 20]); // 5 -> 20 sinks past 8 and 10
  assert.deepEqual([r.dir, r.moved, r.ret.index], ['down', [8, 10], 11]);
  h = fresh();
  const last = h.at(-1);
  r = apq(h, ['remove', h[1]]); // 21 fills index 1 and sinks past 9 and 11
  assert.deepEqual([r.dir, r.moved, last.index], ['down', [9, 11], 10]);
  // The last entry fills the hole and may need to go up instead.
  h = fromPairs([[1, 'a'], [20, 'b'], [2, 'c'], [25, 'd'], [30, 'e'], [3, 'f']]);
  r = apq(h, ['remove', h[4]]);
  assert.deepEqual([r.dir, r.moved, h[1].key], ['up', [20], 3]);
});
