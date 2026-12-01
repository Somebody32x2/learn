import test from 'node:test';
import assert from 'node:assert/strict';
import { read, fn } from '../src/math/sym.js';
import { growth, classify, levels, series, bound, powTex, expTex, snap } from '../src/math/recurrence.js';

const F = (s) => fn(read(s, { vars: ['n'] }).node, ['n']);
const M = (a, b, f) => classify(a, b, F(f));

test('growth reads n^k log^p n off f', () => {
  const cases = [
    ['1', 0, 0],
    ['n', 1, 0],
    ['n^2 + 1000 n', 2, 0],
    ['sqrt n', 0.5, 0],
    ['n log n', 1, 1],
    ['n ln n + n', 1, 1],
    ['n/log n', 1, -1],
    ['n^2 sqrt(log n)', 2, 0.5],
    ['log n', 0, 1],
    ['n^50', 50, 0],
    ['1/n', -1, 0],
  ];
  for (const [s, k, p] of cases) {
    const g = growth(F(s));
    assert.equal(g.kind, 'poly', s);
    assert.ok(g.clean, `${s} should fit n^k log^p n`);
    assert.ok(Math.abs(g.k - k) < 1e-6, `${s}: k = ${g.k}`);
    assert.equal(g.p, p, s);
  }
  assert.ok(Math.abs(growth(F('n^1.58')).k - 1.58) < 1e-6);
  assert.equal(growth(F('2^n')).kind, 'super');
  assert.equal(growth(F('n^(log n)')).kind, 'super');
  assert.equal(growth(F('n log(log n)')).clean, false);
  assert.throws(() => growth(F('-n')));
});

test('presets: master theorem cases and answers', () => {
  // merge sort: 2T(n/2) + n → case 2, Θ(n log n)
  let r = M(2, 2, 'n');
  assert.equal(r.case, 2);
  assert.deepEqual(r.theta, { k: 1, p: 1 });
  assert.equal(powTex(r.theta), 'n\\,\\log n');
  // binary search: T(n/2) + 1 → case 2, Θ(log n)
  r = M(1, 2, '1');
  assert.equal(r.case, 2);
  assert.equal(powTex(r.theta), '\\log n');
  // Karatsuba: 3T(n/2) + n → case 1, Θ(n^log2 3)
  r = M(3, 2, 'n');
  assert.equal(r.case, 1);
  assert.ok(Math.abs(r.theta.k - Math.log2(3)) < 1e-12);
  assert.equal(powTex(r.theta, expTex(r.c, 3, 2)), 'n^{\\log_{2} 3}');
  // Strassen: 7T(n/2) + n^2 → case 1, Θ(n^log2 7)
  r = M(7, 2, 'n^2');
  assert.equal(r.case, 1);
  assert.ok(Math.abs(r.c - Math.log2(7)) < 1e-12);
  // 3T(n/4) + n log n → case 3 (regularity with c = 3/4), Θ(n log n)
  r = M(3, 4, 'n log n');
  assert.equal(r.case, 3);
  assert.ok(r.theta.f);
  assert.ok(r.regularity.holds && Math.abs(r.regularity.c - 0.75) < 0.01, `c = ${r.regularity.c}`);
  // 2T(n/2) + n log n → extended case 2, Θ(n log² n)
  r = M(2, 2, 'n log n');
  assert.equal(r.case, 2);
  assert.equal(powTex(r.theta), 'n\\,\\log^{2} n');
  // 2T(n/2) + n/log n → not applicable (gap); Akra–Bazzi gives Θ(n log log n)
  r = M(2, 2, 'n/log n');
  assert.equal(r.case, null);
  assert.equal(r.why, 'gap');
  assert.deepEqual(r.beyond, { k: 1, p: 0, loglog: true });
  assert.equal(powTex(r.beyond), 'n\\,\\log\\log n');
  // T(n/2) + n^2 → case 3, c = 1/4, Θ(n^2)
  r = M(1, 2, 'n^2');
  assert.equal(r.case, 3);
  assert.ok(Math.abs(r.regularity.c - 0.25) < 1e-9);
});

test('other textbook recurrences', () => {
  assert.equal(M(8, 2, 'n^2').case, 1); // naive matrix product: Θ(n^3)
  assert.equal(M(8, 2, 'n^2').theta.k, 3);
  assert.equal(M(9, 3, 'n').case, 1); // CLRS: Θ(n^2)
  assert.equal(M(1, 1.5, '1').case, 2); // CLRS T(2n/3) + 1: Θ(log n)
  const r = M(4, 2, 'n^2 sqrt(log n)');
  assert.equal(r.case, 2);
  assert.deepEqual(r.theta, { k: 2, p: 1.5 });
  assert.equal(M(2, 2, '2^n').case, 3);
  assert.equal(M(2, 2, 'n/log(n)^2').why, 'gap');
  assert.deepEqual(M(2, 2, 'n/log(n)^2').beyond, { k: 1, p: 0 });
  assert.equal(M(2, 2, 'n log(log n)').why, 'shape');
  assert.equal(M(2, 2, 'n (2 + sin n)').case, null);
  assert.equal(M(3, 2, 'n^1.58').case, 1); // just under log2 3 ≈ 1.585
  assert.equal(M(3, 2, 'n^1.59').case, 3);
  assert.throws(() => M(0.5, 2, 'n'));
  assert.throws(() => M(2, 1, 'n'));
});

test('recursion tree and the recurrence itself', () => {
  const lv = levels(2, 2, F('n'), 3);
  assert.deepEqual(lv.map((l) => l.cost), [8, 8, 8, 8]);
  assert.deepEqual(lv.map((l) => l.nodes), [1, 2, 4, 8]);
  // merge sort with T(1) = 1: T(2^k) = 2^k (k + 1)
  const T = series(2, 2, F('n'), 10);
  T.forEach((v, k) => assert.equal(v, 2 ** k * (k + 1)));
  // the level sum is T(n)
  assert.equal(levels(3, 2, F('n^2'), 6).reduce((s, l) => s + l.cost, 0), series(3, 2, F('n^2'), 6)[6]);
  // T / bound levels off for Strassen
  const S = series(7, 2, F('n^2'), 60);
  const g = bound({ k: Math.log2(7), p: 0 });
  const r1 = S[30] / g(2 ** 30);
  const r2 = S[60] / g(2 ** 60);
  assert.ok(Math.abs(r1 / r2 - 1) < 1e-6);
});

test('formatting', () => {
  assert.equal(expTex(2, 4, 2), '2');
  assert.equal(expTex(0.5, 2, 4), '1/2');
  assert.equal(expTex(Math.log2(3), 3, 2), '\\log_{2} 3');
  assert.equal(powTex({ k: 0, p: 0 }), '1');
  assert.equal(powTex({ k: 2, p: 0 }), 'n^{2}');
  assert.equal(snap(0.4999, 4, 0.01), 0.5);
  assert.equal(snap(0.19, 4, 0.03), null);
});
