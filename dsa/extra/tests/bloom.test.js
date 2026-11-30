import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CANDIDATES, K, M, WORDS, add, bestIntK, bestK, bitsPerItem, build, create, examples, fnv1a, fpRate, hashes, heroFrames, insertFrames, query, queryFrames } from '../src/model/bloom.js';

/** Deterministic PRNG so failures reproduce. */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const word = (r) => Array.from({ length: 4 + Math.floor(r() * 8) }, () => String.fromCharCode(97 + Math.floor(r() * 26))).join('');

test('FNV-1a matches the published test vectors', () => {
  assert.equal(fnv1a(''), 0x811c9dc5);
  assert.equal(fnv1a('a'), 0xe40c292c);
  assert.equal(fnv1a('foobar'), 0xbf9cf968);
});

test('hashes: k distinct indexes in range when m is prime, deterministic', () => {
  const r = rng(3);
  for (const m of [23, 101, 1009]) {
    for (let t = 0; t < 300; t++) {
      const w = word(r);
      const idx = hashes(w, m, 7);
      assert.equal(new Set(idx).size, 7);
      assert.ok(idx.every((i) => Number.isInteger(i) && i >= 0 && i < m));
      assert.deepEqual(hashes(w, m, 7), idx);
    }
  }
});

test('no false negatives; "not in S" is always right', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const r = rng(seed);
    const m = [31, 97, 257, 1009][seed % 4];
    const k = 1 + (seed % 6);
    let f = create(m, k);
    const set = new Set();
    const n = 1 + Math.floor(r() * 60);
    for (let i = 0; i < n; i++) {
      const w = word(r);
      f = add(f, w);
      set.add(w);
      for (const s of set) assert.ok(query(f, s).maybe, `seed ${seed}: ${s} is stored`);
    }
    for (let i = 0; i < 200; i++) {
      const w = word(r);
      const q = query(f, w);
      if (!q.maybe) assert.ok(!set.has(w));
      assert.equal(q.maybe, q.idx.every((j) => f.bits[j] === 1));
      assert.equal(q.firstZero, q.bits.indexOf(0));
    }
    // Bits set = union of every stored item's indexes.
    const ones = new Set([...set].flatMap((s) => hashes(s, m, k)));
    assert.deepEqual(f.bits.map((b, i) => (ones.has(i) ? 1 : 0)), f.bits);
  }
});

test('empirical false positive rate is close to (1 - e^(-kn/m))^k', () => {
  const r = rng(42);
  const m = 1009;
  const n = 100;
  for (const k of [2, 4, 7]) {
    let fp = 0;
    let trials = 0;
    for (let t = 0; t < 25; t++) {
      const set = new Set();
      while (set.size < n) set.add(word(r));
      const f = build(m, k, [...set]);
      for (let i = 0; i < 2000; i++) {
        const w = word(r);
        if (set.has(w)) continue;
        trials++;
        if (query(f, w).maybe) fp++;
      }
    }
    const rate = fp / trials;
    const p = fpRate(m, n, k);
    assert.ok(Math.abs(rate - p) / p < 0.2, `k = ${k}: measured ${rate}, formula ${p}`);
  }
});

test('the best k: (m/n) ln 2, and the bits per item it needs', () => {
  for (const ratio of [2, 4, 6, 8, 10, 12, 16, 20]) {
    const m = ratio * 100;
    const n = 100;
    const k = bestK(m, n);
    assert.ok(fpRate(m, n, k) <= fpRate(m, n, k - 0.01) && fpRate(m, n, k) <= fpRate(m, n, k + 0.01));
    // At the best k, half the bits are expected to be 1, and p = 2^-k.
    assert.ok(Math.abs(Math.exp((-k * n) / m) - 0.5) < 1e-12);
    assert.ok(Math.abs(fpRate(m, n, k) - 2 ** -k) < 1e-12);
    // The integer optimum beats every other integer.
    const ki = bestIntK(m, n);
    for (let j = 1; j <= 30; j++) assert.ok(fpRate(m, n, ki) <= fpRate(m, n, j));
    assert.ok(ki === Math.floor(k) || ki === Math.ceil(k));
  }
  for (const p of [0.1, 0.01, 0.001]) {
    const ratio = bitsPerItem(p);
    assert.ok(Math.abs(fpRate(ratio, 1, bestK(ratio, 1)) - p) < 1e-12);
    assert.ok(Math.abs(ratio - 1.44 * Math.log2(1 / p)) / ratio < 0.01);
  }
  assert.equal(bestIntK(1000, 100), 7);
});

test('lesson examples: a stored word, a rejected word and a false positive', () => {
  const f = build(M, K, WORDS);
  const ex = examples(f);
  assert.ok(WORDS.includes(ex.present) && query(f, ex.present).maybe);
  assert.ok(!WORDS.includes(ex.absent) && !query(f, ex.absent).maybe && query(f, ex.absent).bits.includes(1));
  assert.ok(!WORDS.includes(ex.fp) && query(f, ex.fp).maybe);
  assert.ok(CANDIDATES.includes(ex.fp));
});

test('frames: one shape per id, links reach bits, final bits match the filter', () => {
  const f = build(M, K, WORDS);
  const ex = examples(f);
  const ins = insertFrames(M, K, WORDS);
  assert.equal(ins.length, 1 + 2 * WORDS.length);
  const last = ins.at(-1);
  f.bits.forEach((bit, i) => assert.equal(last.items.find((it) => it.id === `b${i}`).text, String(bit)));
  const frames = [...ins, ...queryFrames(f, ex.present), ...queryFrames(f, ex.absent), ...queryFrames(f, ex.fp), ...heroFrames()];
  const shapes = new Map();
  for (const fr of frames) {
    assert.ok(fr.caption.length > 20);
    const ids = new Set(fr.items.map((it) => it.id));
    assert.equal(ids.size, fr.items.length);
    for (const it of fr.items) {
      assert.equal(shapes.get(it.id) ?? it.shape, it.shape);
      shapes.set(it.id, it.shape);
    }
    for (const l of fr.links) assert.ok(ids.has(l.from) && ids.has(l.to));
    const xs = fr.items.map((it) => it.x);
    assert.ok(Math.max(...xs) - Math.min(...xs) < 760);
  }
  // A rejected query stops at its first 0.
  const qa = query(f, ex.absent);
  assert.equal(queryFrames(f, ex.absent).length, 2 + qa.firstZero + 1);
  assert.equal(queryFrames(f, ex.fp).length, 2 + K);
});
