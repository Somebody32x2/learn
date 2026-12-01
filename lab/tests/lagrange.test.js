import test from 'node:test';
import assert from 'node:assert/strict';
import { read, tex } from '../src/math/sym.js';
import { solve, problem, crossings, classify } from '../src/math/lagrange.js';

const P = (s) => read(s, { vars: ['x', 'y'] }).node;
const close = (a, b, tol = 1e-8) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);
const run = (f, g, c, box = [-3, 3, -3, 3]) => solve(P(f), P(g), c, box);
const has = (cands, x, y) => cands.find((p) => Math.abs(p.x - x) < 1e-7 && Math.abs(p.y - y) < 1e-7);

test('xy on x^2 + y^2 = 2: max 1 at (1, 1), (-1, -1); min -1 at (1, -1), (-1, 1)', () => {
  const r = run('x y', 'x^2 + y^2', 2);
  assert.equal(r.candidates.length, 4);
  assert.equal(r.bounded, true);
  close(r.fmax, 1);
  close(r.fmin, -1);
  for (const [x, y, f, l] of [[1, 1, 1, 0.5], [-1, -1, 1, 0.5], [1, -1, -1, -0.5], [-1, 1, -1, -0.5]]) {
    const p = has(r.candidates, x, y);
    assert.ok(p, `missing (${x}, ${y})`);
    close(p.f, f);
    close(p.lambda, l);
    assert.equal(p.kind, f > 0 ? 'max' : 'min');
    assert.equal(p.isMax, f > 0);
    assert.equal(p.isMin, f < 0);
  }
});

test('x + y on the unit circle: ±√2 at ±(√2/2, √2/2)', () => {
  const r = run('x + y', 'x^2 + y^2', 1);
  assert.equal(r.candidates.length, 2);
  close(r.fmax, Math.SQRT2);
  close(r.fmin, -Math.SQRT2);
  const h = Math.SQRT1_2;
  assert.ok(has(r.candidates, h, h).isMax);
  assert.ok(has(r.candidates, -h, -h).isMin);
  close(has(r.candidates, h, h).lambda, h);
});

test('x^2 y on x^2 + y^2 = 3: six candidates, max 2, min -2, two with λ = 0', () => {
  const r = run('x^2 y', 'x^2 + y^2', 3);
  assert.equal(r.candidates.length, 6);
  close(r.fmax, 2);
  close(r.fmin, -2);
  const s = Math.sqrt(2);
  for (const [x, y] of [[s, 1], [-s, 1]]) assert.ok(has(r.candidates, x, y).isMax);
  for (const [x, y] of [[s, -1], [-s, -1]]) assert.ok(has(r.candidates, x, y).isMin);
  const top = has(r.candidates, 0, Math.sqrt(3));
  const bottom = has(r.candidates, 0, -Math.sqrt(3));
  close(top.lambda, 0);
  assert.equal(top.kind, 'min');
  assert.equal(bottom.kind, 'max');
});

test('x + y on the ellipse x^2/4 + y^2 = 1: ±√5', () => {
  const r = run('x + y', 'x^2/4 + y^2', 1);
  close(r.fmax, Math.sqrt(5));
  close(r.fmin, -Math.sqrt(5));
  assert.ok(has(r.candidates, 4 / Math.sqrt(5), 1 / Math.sqrt(5)).isMax);
});

test('open constraints: closest point of a line, Cobb–Douglas, hyperbola', () => {
  const line = run('x^2 + y^2', 'x + 2y', 5, [-1, 6, -1, 4]);
  assert.equal(line.bounded, false);
  assert.equal(line.candidates.length, 1);
  const p = line.candidates[0];
  close(p.x, 1);
  close(p.y, 2);
  close(p.f, 5);
  close(p.lambda, 2);
  assert.equal(p.kind, 'min');

  // x^0.6 y^0.4 with 2x + 3y = 12: x = 0.6·12/2, y = 0.4·12/3
  const cd = run('x^0.6 y^0.4', '2x + 3y', 12, [-1, 8, -1, 6]);
  assert.equal(cd.candidates.length, 1);
  close(cd.candidates[0].x, 3.6);
  close(cd.candidates[0].y, 1.6);
  assert.equal(cd.candidates[0].kind, 'max');

  const hyp = run('x^2 + y^2', 'x y', 1, [-4, 4, -4, 4]);
  assert.equal(hyp.candidates.length, 2);
  close(hyp.fmin, 2);
  assert.ok(has(hyp.candidates, 1, 1));
  assert.ok(has(hyp.candidates, -1, -1));
  assert.ok(hyp.candidates.every((q) => q.kind === 'min'));
});

test('symbolic gradients and the pieces', () => {
  const pr = problem(P('x^2 y'), P('x^2 + y^2'));
  assert.equal(tex(pr.sym.fx), '2 x y');
  assert.equal(tex(pr.sym.fy), 'x^{2}');
  assert.equal(tex(pr.sym.gx), '2 x');
  const { points, bounded } = crossings(pr, 3, [-2, 2, -2, 2], 20);
  assert.equal(bounded, true);
  assert.ok(points.length > 20);
  for (const [x, y] of points) assert.ok(Math.abs(x * x + y * y - 3) < 0.2);
  assert.equal(crossings(pr, 3, [-1, 1, -1, 1], 20).points.length, 0);
  assert.equal(classify(pr, 3, Math.SQRT2, 1, 1), 'max');
});

test('no candidates when the constraint misses the window', () => {
  const r = run('x y', 'x^2 + y^2', 100, [-2, 2, -2, 2]);
  assert.equal(r.candidates.length, 0);
  assert.equal(r.fmax, null);
});
