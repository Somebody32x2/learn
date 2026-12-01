import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../src/math/sym.js';
import { curveOf, frenet, arcLength, oscCircle, planarity } from '../src/math/curve.js';

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);
const nearV = (a, b, tol = 1e-9) => a.forEach((x, i) => near(x, b[i], tol));
const curve = (list, params = [], values = []) =>
  curveOf(
    list.map((s) => read(s, { vars: ['t', ...params], params: false }).node),
    { params },
  ).at(values);

test('helix ⟨cos t, sin t, t⟩: κ = τ = 1/2 everywhere, speed √2', () => {
  const c = curve(['cos t', 'sin t', 't']);
  for (const t of [0, 0.7, 2, -3.1]) {
    const f = frenet(c, t);
    near(f.kappa, 0.5);
    near(f.tau, 0.5);
    near(f.speed, Math.SQRT2);
    near(f.radius, 2);
  }
  const f = frenet(c, 0);
  nearV(f.T, [0, 1 / Math.SQRT2, 1 / Math.SQRT2]);
  nearV(f.N, [-1, 0, 0]);
  nearV(f.B, [0, -1 / Math.SQRT2, 1 / Math.SQRT2]);
  nearV(f.center, [-1, 0, 0]);
  near(arcLength(c, 0, 2 * Math.PI), 2 * Math.PI * Math.SQRT2);
});

test('helix ⟨a cos t, a sin t, b t⟩ with parameters: κ = a/(a² + b²), τ = b/(a² + b²)', () => {
  const c = curve(['a cos t', 'a sin t', 'b t'], ['a', 'b'], [3, 4]);
  const f = frenet(c, 1.2);
  near(f.kappa, 3 / 25);
  near(f.tau, 4 / 25);
  near(f.aT, 0);
  near(f.aN, f.kappa * f.speed ** 2);
});

test('circle of radius R: κ = 1/R, τ = 0, the osculating circle is the circle itself', () => {
  const c = curve(['3 cos t', '3 sin t', '0']);
  const f = frenet(c, 0.9);
  near(f.kappa, 1 / 3);
  near(f.tau, 0);
  nearV(f.center, [0, 0, 0], 1e-12);
  nearV(f.B, [0, 0, 1]);
  for (const p of oscCircle(f, 12)) near(Math.hypot(...p), 3);
  nearV(oscCircle(f, 12)[0], f.p, 1e-12);
  near(arcLength(c, 0, 2 * Math.PI), 6 * Math.PI);
  assert.deepEqual(planarity(c, [0, 2 * Math.PI]), { line: false, plane: true });
});

test('a line has κ = 0 and no normal, binormal or torsion', () => {
  const c = curve(['1 + 2t', '-1 + t', '3 - 2t']);
  const f = frenet(c, 0.4);
  assert.equal(f.kappa, 0);
  assert.equal(f.straight, true);
  assert.equal(f.N, null);
  assert.equal(f.B, null);
  nearV(f.T, [2 / 3, 1 / 3, -2 / 3]);
  near(arcLength(c, -1, 2), 9);
  assert.equal(oscCircle(f).length, 0);
  assert.equal(planarity(c, [-1, 2]).line, true);
});

test('twisted cubic ⟨t, t², t³⟩ at t = 0: κ = 2, τ = 3; it does not lie in a plane', () => {
  const c = curve(['t', 't^2', 't^3']);
  const f = frenet(c, 0);
  near(f.kappa, 2);
  near(f.tau, 3);
  // at t = 1: κ = √(19/7)/7, τ = 3/19
  const g = frenet(c, 1);
  near(g.kappa, Math.sqrt(76) / 14 ** 1.5);
  near(g.tau, 3 / 19);
  assert.equal(planarity(c, [-1, 1]).plane, false);
});

test('curvature and torsion do not depend on the speed: r(2t) gives the same κ, τ at the same point', () => {
  const slow = frenet(curve(['cos t', 'sin t', 't']), 1);
  const fast = frenet(curve(['cos(2t)', 'sin(2t)', '2t']), 0.5);
  near(fast.kappa, slow.kappa);
  near(fast.tau, slow.tau);
  near(fast.speed, 2 * slow.speed);
});

test('a cusp (r′ = 0) is reported as singular', () => {
  const f = frenet(curve(['t^2', 't^3', '0']), 0);
  assert.equal(f.singular, true);
});

test('frenet returns r′ × r″: along B, with |r′ × r″| / |r′|³ = κ', () => {
  const c = curve(['t', 't^2', 't^3']);
  const f = frenet(c, 0.5);
  // r′ = ⟨1, 1, 0.75⟩, r″ = ⟨0, 2, 3⟩
  nearV(f.vxa, [1 * 3 - 0.75 * 2, 0.75 * 0 - 1 * 3, 1 * 2 - 0]);
  const n = Math.hypot(...f.vxa);
  nearV(f.B, f.vxa.map((x) => x / n));
  near(n / f.speed ** 3, f.kappa);
});
