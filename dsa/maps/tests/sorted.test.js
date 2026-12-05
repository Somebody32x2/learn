import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fromKeys, findIndex, ceilingEntry, floorEntry, higherEntry, lowerEntry, subMap, put, remove, isSorted } from '../src/model/sorted.js';
import { tableFromPairs, tget, tput, tremove, msFrom, msAdd, msRemove, msCount, msSize, mmFrom, mmGet, mmPut, mmRemove, mmRemoveAll, mmSize, mmEntries, setUnion, setIntersection, setDifference } from '../src/model/maps.js';

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const brute = {
  ceiling: (keys, k) => Math.min(...keys.filter((x) => x >= k)),
  floor: (keys, k) => Math.max(...keys.filter((x) => x <= k)),
  higher: (keys, k) => Math.min(...keys.filter((x) => x > k)),
  lower: (keys, k) => Math.max(...keys.filter((x) => x < k)),
};
const fin = (x) => (Number.isFinite(x) ? x : null);

test('nearest-key queries match brute force', () => {
  const fns = { ceiling: ceilingEntry, floor: floorEntry, higher: higherEntry, lower: lowerEntry };
  for (let seed = 1; seed <= 60; seed++) {
    const r = rng(seed);
    const keys = [...new Set(Array.from({ length: 1 + Math.floor(r() * 15) }, () => Math.floor(r() * 50)))];
    const arr = fromKeys(keys);
    assert.ok(isSorted(arr));
    for (let k = -2; k < 53; k++) {
      for (const [name, f] of Object.entries(fns)) assert.equal(f(arr, k).entry?.key ?? null, fin(brute[name](keys, k)), `${name}(${k}) on ${keys}`);
    }
  }
});

test('findIndex: index of the key, else of the first larger key; at most floor(log2 n) + 1 comparisons', () => {
  const arr = fromKeys([2, 5, 8, 12, 16, 23, 38, 56, 72, 91]);
  assert.equal(findIndex(arr, 23).index, 5);
  assert.equal(findIndex(arr, 24).index, 6);
  assert.equal(findIndex(arr, 1).index, 0);
  assert.equal(findIndex(arr, 100).index, 10);
  for (let k = 0; k < 100; k++) assert.ok(findIndex(arr, k).steps <= Math.floor(Math.log2(10)) + 1);
  assert.equal(findIndex([], 5).index, 0);
});

test('subMap is the half-open range [k1, k2)', () => {
  const arr = fromKeys([2, 5, 8, 12, 16, 23]);
  assert.deepEqual(subMap(arr, 5, 16).entries.map((e) => e.key), [5, 8, 12]);
  assert.deepEqual(subMap(arr, 6, 7).entries, []);
  assert.deepEqual(subMap(arr, 0, 100).entries.length, 6);
});

test('sorted put and remove keep order and count the shifts', () => {
  let arr = fromKeys([10, 20, 30, 40]);
  const p = put(arr, 25, 'x');
  assert.equal(p.shifted, 2);
  assert.deepEqual(p.arr.map((e) => e.key), [10, 20, 25, 30, 40]);
  assert.equal(put(p.arr, 25, 'y').replaced, true);
  const rm = remove(p.arr, 10);
  assert.equal(rm.shifted, 4);
  assert.equal(remove(arr, 11).removed, null);
  for (let seed = 1; seed < 20; seed++) {
    const r = rng(seed);
    const ref = new Set();
    arr = [];
    for (let i = 0; i < 60; i++) {
      const k = Math.floor(r() * 30);
      if (r() < 0.6) (arr = put(arr, k).arr), ref.add(k);
      else (arr = remove(arr, k).arr), ref.delete(k);
      assert.ok(isSorted(arr));
      assert.deepEqual(arr.map((e) => e.key), [...ref].sort((a, b) => a - b));
    }
  }
});

test('unsorted table map: put replaces or appends, remove fills the hole with the last entry', () => {
  let list = tableFromPairs([['fig', 4], ['kiwi', 2], ['lime', 7], ['pear', 1]]);
  assert.equal(tget(list, 'lime').value, 7);
  assert.equal(tget(list, 'plum').value, null);
  const p = tput(list, 'kiwi', 9);
  assert.equal(p.old, 2);
  assert.equal(p.list.length, 4);
  const q = tput(list, 'plum', 3);
  assert.equal(q.old, null);
  assert.equal(q.list.at(-1).key, 'plum');
  const r = tremove(list, 'kiwi');
  assert.equal(r.old, 2);
  assert.deepEqual(r.list.map((e) => e.key), ['fig', 'pear', 'lime']);
  assert.equal(tremove(list, 'nope').old, null);
  assert.equal(list.length, 4, 'input untouched');
});

test('multiset counts and multimap value lists', () => {
  let ms = msFrom(['a', 'b', 'a', 'c', 'a']);
  assert.equal(msCount(ms, 'a'), 3);
  assert.equal(msSize(ms), 5);
  ms = msRemove(msRemove(msRemove(ms, 'a'), 'a'), 'a');
  assert.equal(ms.has('a'), false);
  assert.equal(msSize(msAdd(ms, 'z')), 3);

  let mm = mmFrom([['x', 1], ['y', 2], ['x', 3], ['x', 1]]);
  assert.deepEqual(mmGet(mm, 'x'), [1, 3, 1]);
  assert.equal(mmSize(mm), 4);
  mm = mmRemove(mm, 'x', 1);
  assert.deepEqual(mmGet(mm, 'x'), [3, 1]);
  assert.equal(mmSize(mmRemoveAll(mm, 'x')), 1);
  assert.deepEqual(mmEntries(mmPut(new Map(), 'k', 5)), [['k', 5]]);
  assert.deepEqual(mmGet(mm, 'none'), []);
});

test('set operations by merging sorted lists', () => {
  const a = [1, 3, 5, 7, 9];
  const b = [3, 4, 5, 10];
  assert.deepEqual(setUnion(a, b), [1, 3, 4, 5, 7, 9, 10]);
  assert.deepEqual(setIntersection(a, b), [3, 5]);
  assert.deepEqual(setDifference(a, b), [1, 7, 9]);
  assert.deepEqual(setDifference(b, a), [4, 10]);
});
