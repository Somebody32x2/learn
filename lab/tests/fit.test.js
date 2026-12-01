import test from 'node:test';
import assert from 'node:assert/strict';
import { parseData, design, normalEquations, lstsq, fitBasis, fitPoly, fitExp, polyFns, FitError } from '../src/math/fit.js';

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);
const nearAll = (a, b, tol) => {
  assert.equal(a.length, b.length);
  a.forEach((v, i) => near(v, b[i], tol));
};

test('reads x y pairs with any separator, skipping blanks and comments', () => {
  const d = parseData('# t  h\n0 1\n1, 2.5\n\n2;4  # last\n3\t-1e1\n');
  assert.deepEqual(d.x, [0, 1, 2, 3]);
  assert.deepEqual(d.y, [1, 2.5, 4, -10]);
  assert.throws(() => parseData('1 2\n3'), /Line 2/);
  assert.throws(() => parseData('1 two'), FitError);
});

test('collinear points give the exact line with zero error', () => {
  const xs = [-2, 0, 1, 3, 7];
  const ys = xs.map((x) => 1 - 2.5 * x);
  const f = fitPoly(xs, ys, 1);
  nearAll(f.c, [1, -2.5]);
  near(f.sse, 0, 1e-12);
  near(f.r2, 1);
  f.res.forEach((r) => near(r, 0, 1e-12));
});

test("Strang's example: the best line through (0, 6), (1, 0), (2, 0) is 5 − 3x", () => {
  const xs = [0, 1, 2];
  const ys = [6, 0, 0];
  const A = design(xs, polyFns(1));
  assert.deepEqual(A, [[1, 0], [1, 1], [1, 2]]);
  const { AtA, Aty } = normalEquations(A, ys);
  assert.deepEqual(AtA, [[3, 3], [3, 5]]);
  assert.deepEqual(Aty, [6, 0]);
  const f = fitBasis(xs, ys, polyFns(1));
  nearAll(f.c, [5, -3]);
  nearAll(f.res, [1, -2, 1]);
  near(f.sse, 6);
  near(f.sst, 24);
  near(f.r2, 0.75);
});

test('a textbook regression: (1, 1), (2, 2), (3, 2) gives y = 2/3 + x/2', () => {
  const f = fitPoly([1, 2, 3], [1, 2, 2], 1);
  nearAll(f.c, [2 / 3, 1 / 2]);
  near(f.sse, 1 / 6);
});

test('a polynomial of degree n through n + 1 points interpolates them', () => {
  for (let n = 0; n <= 6; n++) {
    const xs = Array.from({ length: n + 1 }, (_, i) => i - n / 2 + (0.1 * i * i) / (n + 1));
    const coef = Array.from({ length: n + 1 }, (_, k) => ((k * 7) % 5) - 2 + 0.5 * k);
    const p = (x) => coef.reduce((s, c, k) => s + c * x ** k, 0);
    const f = fitPoly(xs, xs.map(p), n);
    nearAll(f.c, coef, 1e-7);
    f.res.forEach((r) => near(r, 0, 1e-7));
  }
  // random-looking data: still interpolated, whatever the polynomial
  const f = fitPoly([0, 1, 2, 4], [3, -1, 4, 1], 3);
  f.res.forEach((r) => near(r, 0, 1e-9));
});

test('the QR solution satisfies the normal equations for an overdetermined fit', () => {
  const xs = [0, 0.5, 1, 1.5, 2, 2.5, 3];
  const ys = [1.1, 1.9, 3.2, 3.9, 5.3, 5.8, 7.2];
  const A = design(xs, polyFns(2));
  const { c } = lstsq(A, ys);
  const { AtA, Aty } = normalEquations(A, ys);
  AtA.forEach((row, i) => near(row.reduce((s, a, j) => s + a * c[j], 0), Aty[i], 1e-10));
});

test('a basis 1, cos x, sin x recovers a pure trigonometric signal', () => {
  const xs = Array.from({ length: 12 }, (_, i) => i + 1);
  const ys = xs.map((x) => 10 - 8 * Math.cos((Math.PI * x) / 6) + 3 * Math.sin((Math.PI * x) / 6));
  const f = fitBasis(xs, ys, [() => 1, (x) => Math.cos((Math.PI * x) / 6), (x) => Math.sin((Math.PI * x) / 6)]);
  nearAll(f.c, [10, -8, 3]);
});

test('an exponential fit takes logs', () => {
  const xs = [0, 1, 2, 3, 4];
  const f = fitExp(xs, xs.map((x) => 3 * Math.exp(0.5 * x)));
  near(f.a, 3);
  near(f.b, 0.5);
  near(f.sse, 0, 1e-12);
  assert.throws(() => fitExp([0, 1], [1, -2]), FitError);
});

test('dependent columns and too few points are reported', () => {
  assert.throws(() => fitPoly([1, 1, 2, 2], [0, 1, 2, 3], 2), /dependent/);
  assert.throws(() => fitPoly([1, 2], [0, 1], 2), /at least 3/);
  assert.throws(() => fitBasis([1, 2, 3], [1, 2, 3], [() => 1, (x) => 2]), /dependent/);
});
