import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTable, fromKeys, put, get, remove, rehash, probeSequence, h2, search, check, loadFactor, entries, isOpen } from '../src/model/hashtable.js';

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const SCHEMES = ['chain', 'linear', 'quadratic', 'double'];

test('random puts, gets and removes match a reference map, with rehashing', () => {
  for (const scheme of SCHEMES) {
    for (let seed = 1; seed <= 40; seed++) {
      const r = rng(seed);
      let t = createTable({ scheme, N: 7 });
      const ref = new Map();
      for (let step = 0; step < 120; step++) {
        const k = Math.floor(r() * 60) - 10;
        const op = r();
        if (op < 0.5) {
          const res = put(t, k, step);
          assert.ok(!res.full, `${scheme}: rehashing keeps a free slot`);
          t = res.table;
          assert.equal(res.replaced, ref.has(k));
          ref.set(k, step);
        } else if (op < 0.75) {
          const res = remove(t, k);
          assert.equal(res.removed?.key ?? null, ref.has(k) ? k : null);
          t = res.table;
          ref.delete(k);
        } else {
          const res = get(t, k);
          assert.equal(res.found, ref.has(k));
          assert.equal(res.value, ref.has(k) ? ref.get(k) : null);
        }
        assert.equal(check(t), null, `${scheme} seed ${seed} step ${step}`);
        assert.equal(t.n, ref.size);
        assert.ok(loadFactor(t) <= t.maxLoad, 'load factor stays at or below its bound');
      }
    }
  }
});

test('operations do not mutate their input', () => {
  for (const scheme of SCHEMES) {
    const t = fromKeys({ scheme, N: 11 }, [3, 14, 25]);
    const snap = JSON.stringify(t);
    put(t, 36);
    remove(t, 14);
    put(t, 14, 'x');
    rehash(t);
    assert.equal(JSON.stringify(t), snap);
  }
});

test('linear probing: colliding keys fill a run; removal leaves a defunct marker that searches pass', () => {
  let t = fromKeys({ scheme: 'linear', N: 11 }, [4, 15, 26]);
  assert.deepEqual([4, 5, 6].map((j) => t.slots[j].key), [4, 15, 26]);
  t = remove(t, 15).table;
  assert.ok(t.slots[5].defunct);
  const g = get(t, 26);
  assert.ok(g.found);
  assert.deepEqual(g.probes.map((p) => p.state), ['other', 'defunct', 'match']);
  // A key that is absent keeps probing past the marker until a truly empty slot.
  assert.deepEqual(get(t, 37).probes.map((p) => p.j), [4, 5, 6, 7]);
  // put reuses the first defunct slot it passed.
  const p = put(t, 37);
  assert.equal(p.index, 5);
  assert.equal(p.table.n, 3);
});

test('emptying the slot instead of marking it would lose keys', () => {
  const t = fromKeys({ scheme: 'linear', N: 11 }, [4, 15, 26]);
  const wrong = { ...t, slots: t.slots.slice(), n: 2 };
  wrong.slots[5] = null;
  assert.equal(search(wrong, 26).index, -1);
});

test('quadratic probing can miss free cells once the table is half full', () => {
  // N = 8 is not prime: i^2 mod 8 only takes the values 0, 1, 4.
  assert.deepEqual([...new Set(probeSequence(createTable({ scheme: 'quadratic', N: 8 }), 0))].sort(), [0, 1, 4]);
  const t = fromKeys({ scheme: 'quadratic', N: 8 }, [0, 1, 4]);
  const r = put(t, 8);
  assert.ok(r.full);
  assert.equal(r.table, t);
  assert.ok(t.slots.some((s) => s === null));
  // With N prime and fewer than half the slots used, an empty slot is always found.
  for (let N of [7, 11, 13]) {
    for (let k = 0; k < 40; k++) {
      const seq = new Set(probeSequence(createTable({ scheme: 'quadratic', N }), k, Math.ceil(N / 2)));
      assert.equal(seq.size, Math.ceil(N / 2));
    }
  }
});

test('double hashing: the step q - (k mod q) is never 0 and visits every slot when N is prime', () => {
  const t = createTable({ scheme: 'double', N: 13 });
  assert.equal(t.q, 11);
  for (let k = -30; k < 60; k++) {
    assert.ok(h2(t, k) >= 1 && h2(t, k) <= t.q);
    assert.equal(new Set(probeSequence(t, k)).size, 13);
  }
  // Two keys with the same home bucket follow different sequences.
  assert.notDeepEqual(probeSequence(t, 5, 4), probeSequence(t, 18, 4));
});

test('rehashing goes to a prime about double the size and keeps every entry', () => {
  for (const scheme of SCHEMES) {
    let t = createTable({ scheme, N: 11 });
    const keys = [];
    let grew = null;
    for (let k = 0; k < 11; k++) {
      const r = put(t, 7 * k + 3);
      keys.push(7 * k + 3);
      if (r.rehashed) grew = { before: t.N, after: r.table.N, n: r.table.n };
      t = r.table;
    }
    assert.ok(grew, scheme);
    assert.equal(grew.before, 11);
    assert.equal(grew.after, 23);
    assert.ok(grew.n / grew.before > (isOpen(t) ? 0.5 : 0.9) || scheme === 'chain');
    assert.deepEqual(entries(t).map((e) => e.key).sort((a, b) => a - b), keys);
  }
  const c = rehash(fromKeys({ scheme: 'chain', N: 5 }, [1, 6, 11, 16]));
  assert.equal(c.table.N, 11);
  assert.ok(c.table.buckets.every((bk) => bk.length <= 1), 'mod 5 they shared bucket 1; mod 11 they spread out');
  assert.equal(check(c.table), null);
});

test('rehash drops defunct markers', () => {
  let t = fromKeys({ scheme: 'linear', N: 11 }, [4, 15, 26, 37]);
  t = remove(t, 15).table;
  const r = rehash(t);
  assert.equal(r.table.slots.filter((s) => s?.defunct).length, 0);
  assert.equal(r.table.n, 3);
});

test('frames: item ids are unique, and an entry keeps its id from float to slot', () => {
  for (const scheme of SCHEMES) {
    let t = fromKeys({ scheme, N: 7, maxLoad: scheme === 'chain' ? 0.9 : 0.5 }, [3, 10, 17]);
    const r = put(t, 24);
    const id = `k${r.entry.id}`;
    for (const f of r.frames) {
      const ids = f.items.map((it) => it.id);
      assert.equal(new Set(ids).size, ids.length, `${scheme}: duplicate ids`);
    }
    assert.ok(r.frames[0].items.some((it) => it.id === id), 'the new key floats in the first frame');
    assert.ok(r.frames.at(-1).items.some((it) => it.id === id), 'and is in the table at the end');
    const rem = remove(r.table, 10);
    for (const f of rem.frames) assert.equal(new Set(f.items.map((it) => it.id)).size, f.items.length);
  }
});
