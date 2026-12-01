import test from 'node:test';
import assert from 'node:assert/strict';
import { read, tex } from '../src/math/sym.js';
import { partials, compile, classify, criticalPoints, heightRange, tangentPlane, directional, planeText, steepest } from '../src/math/surface.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);

/** Critical points of f (typed) in the window, as [x, y, kind]. */
function crit(text, X = [-2, 2], Y = X, opts) {
  const node = read(text, { vars: ['x', 'y'], params: false }).node;
  const F = compile({ f: node, ...partials(node) });
  return criticalPoints(F, X, Y, opts);
}
const kinds = (res) => res.points.map((p) => p.kind);

test('partial derivatives of a textbook function', () => {
  const P = partials(read('x^3 - 3x + y^2', { vars: ['x', 'y'] }).node);
  assert.equal(tex(P.fx), '3 x^{2} - 3');
  assert.equal(tex(P.fy), '2 y');
  assert.equal(tex(P.fxx), '6 x');
  assert.equal(tex(P.fxy), '0');
  assert.equal(tex(P.fyy), '2');
});

test('mixed partials agree (Clairaut)', () => {
  const node = read('sin(x y) + x^2 e^y', { vars: ['x', 'y'] }).node;
  const P = partials(node);
  const F = compile({ fxy: P.fxy, fyx: partials(P.fy).fx });
  for (const [x, y] of [[0.3, 1.1], [-1.2, 0.4], [2, -0.7]]) near(F.fxy(x, y), F.fyx(x, y), 1e-12);
});

test('the second-derivative test', () => {
  assert.equal(classify(2, 0, 2).kind, 'min');
  assert.equal(classify(-2, 0, -2).kind, 'max');
  assert.equal(classify(2, 0, -2).kind, 'saddle');
  assert.equal(classify(1, 2, 1).kind, 'saddle'); // D = 1 − 4 < 0 even though f_xx, f_yy > 0
  assert.equal(classify(0, 0, 0).kind, 'inconclusive');
  assert.equal(classify(2, 2, 2).kind, 'inconclusive'); // D = 0
  assert.equal(classify(2, 1, 3).D, 5);
});

test('x² + y² has one minimum, at the origin', () => {
  const r = crit('x^2 + y^2');
  assert.equal(r.points.length, 1);
  const [p] = r.points;
  assert.deepEqual([p.x, p.y, p.z, p.kind], [0, 0, 0, 'min']);
  near(p.D, 4);
});

test('x² − y² has a saddle at the origin; 4 − x² − y² a maximum', () => {
  assert.deepEqual(kinds(crit('x^2 - y^2')), ['saddle']);
  const r = crit('4 - x^2 - y^2');
  assert.deepEqual(kinds(r), ['max']);
  near(r.points[0].z, 4);
});

test('x³ − 3x + y²: a saddle at (−1, 0) and a minimum at (1, 0)', () => {
  const r = crit('x^3 - 3x + y^2');
  assert.equal(r.points.length, 2);
  const [s, m] = r.points;
  near(s.x, -1, 1e-9);
  near(s.y, 0, 1e-9);
  assert.equal(s.kind, 'saddle');
  near(m.x, 1, 1e-9);
  near(m.y, 0, 1e-9);
  assert.equal(m.kind, 'min');
  near(m.z, -2, 1e-9);
});

test('x⁴ + y⁴ − 4xy: a saddle at the origin and minima at ±(1, 1)', () => {
  const r = crit('x^4 + y^4 - 4x y');
  assert.deepEqual(kinds(r), ['min', 'saddle', 'min']);
  near(r.points[0].x, -1, 1e-9);
  near(r.points[0].y, -1, 1e-9);
  near(r.points[2].x, 1, 1e-9);
  near(r.points[2].z, -2, 1e-9);
});

test('x y e^{−(x²+y²)}: a saddle at 0, maxima and minima at (±1/√2, ±1/√2)', () => {
  const r = crit('x y e^(-(x^2+y^2))');
  assert.equal(r.points.length, 5);
  const s = Math.SQRT1_2;
  for (const p of r.points) {
    if (p.x === 0 && p.y === 0) assert.equal(p.kind, 'saddle');
    else {
      near(Math.abs(p.x), s, 1e-9);
      near(Math.abs(p.y), s, 1e-9);
      assert.equal(p.kind, p.x * p.y > 0 ? 'max' : 'min');
      near(Math.abs(p.z), 1 / (2 * Math.E), 1e-9);
    }
  }
});

test('degenerate critical points are inconclusive: x⁴ + y⁴ and the monkey saddle', () => {
  for (const f of ['x^4 + y^4', 'x^3 - 3x y^2']) {
    const r = crit(f);
    assert.equal(r.points.length, 1, f);
    near(r.points[0].x, 0, 1e-4);
    near(r.points[0].y, 0, 1e-4);
    assert.equal(r.points[0].kind, 'inconclusive', f);
  }
});

test('sin x sin y on [−4, 4]²: four extrema and nine saddles', () => {
  const r = crit('sin x sin y', [-4, 4]);
  const count = (k) => r.points.filter((p) => p.kind === k).length;
  assert.equal(count('max'), 2);
  assert.equal(count('min'), 2);
  assert.equal(count('saddle'), 9);
  for (const p of r.points.filter((q) => q.kind === 'max')) near(p.z, 1, 1e-9);
});

test('only points inside the window count; none for a plane', () => {
  assert.deepEqual(kinds(crit('x^3 - 3x + y^2', [0, 2], [-2, 2])), ['min']);
  assert.equal(crit('2x + 3y').points.length, 0);
});

test('a curve of critical points is capped and flagged', () => {
  const r = crit('(x^2 + y^2 - 1)^2', [-2, 2], [-2, 2], { max: 8 });
  assert.equal(r.more, true);
  assert.equal(r.points.length, 8);
});

test('height range, tangent plane, directional derivative', () => {
  const [lo, hi] = heightRange((x, y) => x * x + y * y, [-2, 2], [-1, 1]);
  near(lo, 0);
  near(hi, 5);
  const [a, b] = heightRange((x, y) => 1 / Math.hypot(x, y), [-2, 2], [-2, 2]);
  assert.ok(a > 0.3 && b < 50, `${a}, ${b}`);
  // z = x² + y² at (1, 2): z = 2x + 4y − 5
  assert.deepEqual(tangentPlane(5, 2, 4, 1, 2), { a: 2, b: 4, c: -5 });
  near(directional(3, 4, Math.atan2(4, 3)), 5, 1e-12); // along ∇f: |∇f|
  near(directional(3, 4, Math.atan2(4, 3) + Math.PI / 2), 0, 1e-12);
});

test('the tangent plane as typed text, and the steepest slope', () => {
  assert.equal(planeText(tangentPlane(5, 2, 4, 1, 2)), '2*x + 4*y - 5');
  assert.equal(planeText({ a: -1, b: 0, c: 0.5 }), '-x + 0.5');
  assert.equal(planeText({ a: 0, b: 0, c: 0 }), '0');
  assert.equal(planeText({ a: 1 / 3, b: 1, c: -1.36 }), '0.333333*x + y - 1.36');
  const s = steepest(0, -2);
  near(s.slope, 2);
  near(s.angle, 270);
  assert.equal(steepest(0, 0).angle, null);
});
