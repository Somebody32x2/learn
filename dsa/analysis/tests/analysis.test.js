import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LAPS, CAP, fromKeys, keysOf, insertSorted, removeAt, insertShifts, removeShifts } from '../src/model/arrays.js';
import { SEVEN, value, fmt, largestN, overtakes, growthFrames } from '../src/model/growth.js';
import { T, evalExpr, compare, dominant, simplest, termHtml, bigOhHtml, bigOh, bigOmega, sumOfCoefs, RUN, G2, witnessFrame } from '../src/model/asymptotic.js';
import { runLargest, largestOps, largestFrames, LOOPS, ceilLog2 } from '../src/model/ops.js';
import { isPrime, firstCounterexample, holdsFrom, EULER, oddSquareFrames, positionOfSmallest, invariantFrames } from '../src/model/justify.js';
import { trace, factorial, sumFirst, power, search, binarySum, fib, arrangements, fibCalls, fibValue, traceFrames, TRACES, SORTED } from '../src/model/recursion.js';

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const sorted = (a) => a.every((v, i) => i === 0 || a[i - 1] <= v);

/* ---------- arrays ---------- */

test('insertSorted keeps the array sorted and shifts exactly the larger entries', () => {
  const r = rng(1);
  for (let t = 0; t < 300; t++) {
    const n = Math.floor(r() * CAP);
    const keys = Array.from({ length: n }, () => Math.floor(r() * 50)).sort((a, b) => a - b);
    const key = Math.floor(r() * 50);
    const res = insertSorted(fromKeys(keys), key, { cap: CAP, frames: false });
    assert.ok(sorted(keysOf(res.arr)));
    assert.deepEqual(keysOf(res.arr), [...keys, key].sort((a, b) => a - b));
    assert.equal(res.shifts, keys.filter((k) => k > key).length);
    assert.equal(res.shifts, insertShifts(n, res.index));
  }
});

test('a full array drops its last entry, or rejects a key no better than it', () => {
  const full = fromKeys([10, 20, 30, 40]);
  const ok = insertSorted(full, 25, { cap: 4 });
  assert.deepEqual(keysOf(ok.arr), [10, 20, 25, 30]);
  assert.equal(ok.dropped.key, 40);
  assert.equal(ok.shifts, 1);
  const no = insertSorted(full, 40, { cap: 4 });
  assert.equal(no.rejected, true);
  assert.deepEqual(keysOf(no.arr), [10, 20, 30, 40]);
});

test('removeAt closes the gap with n - 1 - i shifts', () => {
  const arr = fromKeys(LAPS);
  for (let i = 0; i < LAPS.length; i++) {
    const res = removeAt(arr, i);
    assert.deepEqual(keysOf(res.arr), LAPS.filter((_, k) => k !== i));
    assert.equal(res.shifts, removeShifts(LAPS.length, i));
    assert.ok(res.frames.every((f) => new Set(f.items.map((it) => it.id)).size === f.items.length), 'unique ids');
  }
});

test('insert frames never draw two items with one id', () => {
  for (const key of [30, 45, 70]) {
    for (const f of insertSorted(fromKeys(LAPS), key).frames) assert.equal(new Set(f.items.map((it) => it.id)).size, f.items.length);
  }
});

/* ---------- growth ---------- */

test('the seven functions are in increasing order of growth at large n', () => {
  for (const n of [64, 1024]) {
    for (let k = 1; k < SEVEN.length; k++) assert.ok(SEVEN[k].f(n) > SEVEN[k - 1].f(n), `${SEVEN[k].id} at ${n}`);
  }
  assert.equal(value('log', 1024), 10);
  assert.equal(value('nlog', 8), 24);
});

test('fmt groups digits and switches to powers of ten', () => {
  assert.equal(fmt(65536), '65\u2009536');
  assert.equal(fmt(2 ** 64), '\u2248 1.8 \u00d7 10\u00b9\u2079');
  assert.equal(fmt(3), '3');
});

test('largestN is the largest n inside the budget', () => {
  assert.equal(largestN('quad', 1e6), 1000);
  assert.equal(largestN('exp', 1e6), 19);
  assert.equal(largestN('cube', 1e6), 100);
  assert.equal(largestN('lin', 1e6), 1e6);
  assert.equal(largestN('log', 20), 2 ** 20);
  for (const s of SEVEN.slice(2)) {
    const n = largestN(s.id, 5000);
    assert.ok(s.f(n) <= 5000 && s.f(n + 1) > 5000, s.id);
  }
});

test('2^n passes n^3 for good at n = 10', () => {
  assert.equal(overtakes('exp', 'cube'), 10);
  assert.equal(overtakes('quad', 'nlog'), 1);
});

test('growth frames add one curve at a time', () => {
  const frames = growthFrames();
  assert.equal(frames.length, 7);
  frames.forEach((f, k) => assert.equal(f.items.filter((it) => it.id.endsWith('-label')).length, k + 1));
});

/* ---------- asymptotic ---------- */

test('dominant term: exponential beats polynomial beats log factors', () => {
  assert.equal(compare(T(1, 0, 0, 2), T(100, 50)), 1);
  assert.equal(compare(T(1, 2), T(1, 1, 5)), 1);
  assert.equal(compare(T(1, 1, 1), T(9, 1)), 1);
  assert.deepEqual(simplest([T(7), T(4, 1, 1), T(2, 1)]), T(1, 1, 1));
  assert.equal(bigOhHtml([T(5, 3), T(100, 2), T(9)]), 'O(n<sup>3</sup>)');
  assert.equal(bigOhHtml([T(3, 1), T(1, 0, 0, 2)]), 'O(2<sup>n</sup>)');
  assert.equal(termHtml(T(4, 1, 1)), '4n log n');
});

test('witnesses for the running example match the algebra', () => {
  // 3n^2 + 10n + 25 <= c n^2  <=>  (c - 3) n^2 - 10n - 25 >= 0
  for (const c of [4, 5, 8, 38]) {
    const root = (10 + Math.sqrt(100 + 100 * (c - 3))) / (2 * (c - 3));
    assert.equal(bigOh(RUN, G2, c), Math.max(1, Math.ceil(root)), `c=${c}`);
  }
  assert.equal(bigOh(RUN, G2, 3), null);
  assert.equal(bigOmega(RUN, G2, 3), 1);
  assert.equal(bigOmega(RUN, G2, 4), null);
});

test('sum of coefficients is always a valid big-Oh constant with n0 = 1', () => {
  const r = rng(7);
  for (let t = 0; t < 100; t++) {
    const d = 1 + Math.floor(r() * 4);
    const f = Array.from({ length: d + 1 }, (_, p) => T(1 + Math.floor(r() * 20), p));
    const { c, n0 } = sumOfCoefs(f);
    for (let n = n0; n < 200; n++) assert.ok(evalExpr(f, n) <= c * n ** d);
  }
});

test('witness frames show n0 only when c works', () => {
  assert.ok(witnessFrame('oh', 5).items.some((it) => it.id === 'n0-t' && it.text.endsWith('7')));
  assert.ok(!witnessFrame('oh', 3).items.some((it) => it.id === 'n0-t'));
});

/* ---------- operations ---------- */

test('largest: the trace total matches 5n + 2u, best 5n and worst 7n - 2', () => {
  const r = rng(3);
  for (let t = 0; t < 200; t++) {
    const n = 1 + Math.floor(r() * 12);
    const A = Array.from({ length: n }, () => Math.floor(r() * 100));
    const res = runLargest(A);
    assert.equal(res.best, Math.max(...A));
    assert.equal(res.ops, largestOps(n, res.updates));
  }
  assert.equal(runLargest([9, 4, 2, 1]).ops, 20);
  assert.equal(runLargest([1, 2, 3, 4]).ops, 7 * 4 - 2);
  assert.equal(largestFrames([4, 9, 2, 11, 7]).length, runLargest([4, 9, 2, 11, 7]).steps.length + 1);
});

test('every loop shape runs its body exactly formula(n) times', () => {
  for (const L of LOOPS) for (let n = 1; n <= 70; n++) assert.equal(L.run(n), L.formula(n), `${L.id} n=${n}`);
  assert.equal(ceilLog2(1), 0);
  assert.equal(ceilLog2(1000), 10);
});

/* ---------- justification ---------- */

test('n^2 + n + 41 first fails to be prime at n = 40', () => {
  assert.equal(firstCounterexample((n) => isPrime(EULER(n)), 0, 100), 40);
  assert.equal(EULER(40), 41 * 41);
});

test('2^n > n^2 holds from n = 5 on, not from n = 1', () => {
  assert.equal(holdsFrom((n) => 2 ** n > n * n, 60), 5);
});

test('odd numbers build squares', () => {
  const frames = oddSquareFrames(5);
  frames.forEach((f, k) => assert.equal(f.items.filter((it) => it.shape === 'rect').length, (k + 1) ** 2));
});

test('the loop invariant holds at every check and gives the smallest', () => {
  const r = rng(11);
  for (let t = 0; t < 200; t++) {
    const A = Array.from({ length: 1 + Math.floor(r() * 10) }, () => Math.floor(r() * 30));
    const res = positionOfSmallest(A);
    assert.ok(res.steps.every((s) => s.holds));
    assert.equal(A[res.index], Math.min(...A));
  }
  assert.equal(invariantFrames([5, 3, 8]).length, 3);
});

/* ---------- recursion ---------- */

test('factorial: right value, n + 1 calls in one chain', () => {
  const r = trace((T) => factorial(T, 5));
  assert.equal(r.value, 120);
  assert.equal(r.calls, 6);
  assert.equal(r.depth, 5);
  assert.ok(r.nodes.every((n) => n.children.length <= 1));
});

test('sumFirst, power and search compute the right answers', () => {
  const A = [4, 7, 1, 6, 3];
  assert.equal(trace((T) => sumFirst(T, A, 5)).value, 21);
  for (const n of [0, 1, 2, 7, 13, 32, 100]) {
    const r = trace((T) => power(T, 3, n));
    assert.equal(r.value, 3 ** n);
    assert.equal(r.calls, n === 0 ? 1 : Math.floor(Math.log2(n)) + 2);
  }
  SORTED.forEach((v, i) => assert.equal(trace((T) => search(T, SORTED, v, 0, SORTED.length - 1)).value, i));
  assert.equal(trace((T) => search(T, SORTED, 20, 0, SORTED.length - 1)).value, -1);
});

test('binarySum: 2n - 1 calls and ceil(log2 n) + 1 levels', () => {
  for (let n = 1; n <= 40; n++) {
    const A = Array.from({ length: n }, (_, i) => i * 3 + 1);
    const r = trace((T) => binarySum(T, A, 0, n));
    assert.equal(r.value, A.reduce((s, v) => s + v, 0));
    assert.equal(r.calls, 2 * n - 1);
    assert.equal(r.depth, ceilLog2(n));
  }
});

test('fib: the calls follow 2F(n+1) - 1', () => {
  for (let n = 0; n <= 15; n++) {
    const r = trace((T) => fib(T, n));
    assert.equal(r.value, fibValue(n));
    assert.equal(r.calls, fibCalls(n));
  }
  assert.equal(fibCalls(5), 15);
});

test('arrangements: k! leaves, one branch per unused letter', () => {
  const r = trace((T) => arrangements(T, '', 'abcd'));
  assert.equal(r.value, 24);
  assert.equal(r.nodes.filter((n) => !n.children.length).length, 24);
  assert.equal(r.calls, 1 + 4 + 12 + 24 + 24);
});

test('trace frames: one per event, the stack shows the open calls', () => {
  for (const [id, t] of Object.entries(TRACES)) {
    const res = trace(t.run);
    const frames = traceFrames(res, { stack: t.stack });
    assert.equal(frames.length, 2 * res.calls, id);
    for (const f of frames) assert.equal(new Set(f.items.map((it) => it.id)).size, f.items.length, id);
    assert.ok(!frames.at(-1).items.some((it) => it.id.startsWith('k')), `${id}: stack empty at the end`);
  }
});
