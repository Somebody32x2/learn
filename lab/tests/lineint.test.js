import test from 'node:test';
import assert from 'node:assert/strict';
import { read, fn, tex } from '../src/math/sym.js';
import { curve, segment, work, scalar, arcLength, workIntegrand, speedNode, scalarIntegrand, curlNodes, curlFree, antideriv, potential, isPotential, sameValues } from '../src/math/lineint.js';

const XY = ['x', 'y'];
const XYZ = ['x', 'y', 'z'];
const node = (s, vars) => read(s, { vars, params: true }).node;
const nodes = (list, vars) => list.map((s) => node(s, vars));
const field = (list, vars) => {
  const fs = nodes(list, vars).map((n) => fn(n, vars));
  return (...p) => fs.map((f) => f(...p));
};
const path = (list) => curve(nodes(list, ['t']));
const near = (a, b, tol = 1e-8) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);
const TAU = 2 * Math.PI;

test('∮ −y dx + x dy around the unit circle is 2π (twice the area inside)', () => {
  const c = path(['cos t', 'sin t']);
  near(work(field(['-y', 'x'], XY), c, [0, TAU]), TAU);
  // clockwise: the sign flips
  near(work(field(['-y', 'x'], XY), path(['cos t', '-sin t']), [0, TAU]), -TAU);
  // the integrand reads as 1 once sin² + cos² is collected
  assert.equal(tex(workIntegrand(nodes(['-y', 'x'], XY), c.nodes, XY)), '1');
});

test('Green: the circulation of ⟨x² − y, x y⟩ around a circle of radius 2 is ∬ (y + 1) dA = 4π', () => {
  near(work(field(['x^2 - y', 'x y'], XY), path(['2cos t', '2sin t']), [0, TAU]), 4 * Math.PI);
  assert.equal(tex(curlNodes(nodes(['x^2 - y', 'x y'], XY), XY)[0]), 'y + 1');
});

test('a conservative field gives the same work on two paths, φ(B) − φ(A)', () => {
  const Fn = nodes(['2x y', 'x^2 + 3y^2'], XY);
  const F = field(['2x y', 'x^2 + 3y^2'], XY);
  const phi = potential(Fn, XY);
  assert.ok(phi);
  assert.equal(tex(phi), 'x^{2} y + y^{3}');
  const box = [[-2, 2], [-2, 2]];
  assert.ok(isPotential(phi, F, XY, box));
  // parabola y = x² from (0, 0) to (1, 1), and the straight segment
  const W1 = work(F, path(['t', 't^2']), [0, 1]);
  const W2 = work(F, segment([0, 0], [1, 1]), [0, 1]);
  near(W1, 2);
  near(W2, 2);
  assert.ok(curlFree(curlNodes(Fn, XY).map((n) => fn(n, XY)), F, box).free);
});

test('3D: F = ⟨yz, xz, xy⟩ = ∇(xyz) along the twisted cubic (t, t², t³) does work 1', () => {
  const Fn = nodes(['y z', 'x z', 'x y'], XYZ);
  const F = field(['y z', 'x z', 'x y'], XYZ);
  near(work(F, path(['t', 't^2', 't^3']), [0, 1]), 1);
  assert.equal(tex(potential(Fn, XYZ)), 'x y z');
  assert.deepEqual(curlNodes(Fn, XYZ).map(tex), ['0', '0', '0']);
});

test('potentials through substitution: the point charge and the 2D radial field', () => {
  const list = ['x/(x^2+y^2+z^2)^(3/2)', 'y/(x^2+y^2+z^2)^(3/2)', 'z/(x^2+y^2+z^2)^(3/2)'];
  const phi = potential(nodes(list, XYZ), XYZ);
  assert.ok(phi);
  assert.ok(isPotential(phi, field(list, XYZ), XYZ, [[0.5, 2], [0.5, 2], [0.5, 2]]));
  // −1/|r| at (1, 2, 2) is −1/3
  near(fn(phi, XYZ)(1, 2, 2), -1 / 3);
  const radial = potential(nodes(['x/(x^2+y^2)', 'y/(x^2+y^2)'], XY), XY);
  near(fn(radial, XY)(3, 4), Math.log(25) / 2);
  // with a parameter, which stays a letter
  assert.equal(tex(potential(nodes(['k x', 'k y', 'k z'], XYZ), XYZ)), '\\frac{k x^{2}}{2} + \\frac{k y^{2}}{2} + \\frac{k z^{2}}{2}');
});

test('the vortex field: curl 0 wherever it is defined, yet 2π around the origin (and no potential found)', () => {
  const Fn = nodes(['-y/(x^2+y^2)', 'x/(x^2+y^2)'], XY);
  const F = field(['-y/(x^2+y^2)', 'x/(x^2+y^2)'], XY);
  const cf = curlFree(curlNodes(Fn, XY).map((n) => fn(n, XY)), F, [[-1.2, 1.2], [-1.2, 1.2]]);
  assert.equal(cf.free, true);
  near(work(F, path(['cos t', 'sin t']), [0, TAU]), TAU);
  // a loop that does not go around the origin
  near(work(F, path(['3 + cos t', 'sin t']), [0, TAU]), 0);
  assert.equal(potential(Fn, XY), null);
});

test('the rotation field is not curl-free', () => {
  const Fn = nodes(['-y', 'x'], XY);
  const cf = curlFree(curlNodes(Fn, XY).map((n) => fn(n, XY)), field(['-y', 'x'], XY), [[-1, 1], [-1, 1]]);
  assert.equal(cf.free, false);
  near(cf.max, 2);
});

test('helix arc length: one turn of ⟨R cos t, R sin t, c t⟩ is 2π √(R² + c²)', () => {
  const c = path(['cos t', 'sin t', 't']);
  near(arcLength(c, [0, TAU]), TAU * Math.SQRT2);
  near(arcLength(path(['3cos t', '3sin t', '4t']), [0, TAU]), TAU * 5);
  assert.equal(tex(speedNode(nodes(['R cos t', 'R sin t', 'c t'], ['t']))), '\\sqrt{R^{2} + c^{2}}');
  assert.equal(tex(speedNode(nodes(['3cos t', '3sin t', '4t'], ['t']))), '5');
});

test('∫ f ds: x² + y² over the circle of radius 2 is 4 · 4π; mass of a wire with density y on a half circle is 2', () => {
  near(scalar(fn(node('x^2 + y^2', XY), XY), path(['2cos t', '2sin t']), [0, TAU]), 16 * Math.PI);
  near(scalar(fn(node('y', XY), XY), path(['cos t', 'sin t']), [0, Math.PI]), 2);
  assert.equal(tex(scalarIntegrand(node('x^2 + y^2', XY), nodes(['2cos t', '2sin t'], ['t']), XY)), '8');
});

test('the antiderivative table: powers, exponentials, trig of linear arguments, substitution', () => {
  const check = (s, expect) => {
    const r = antideriv(node(s, XY), 'x');
    assert.ok(r, s);
    assert.equal(tex(r), expect);
  };
  check('sin(3x)', '-\\frac{\\cos\\left(3 x\\right)}{3}');
  check('x^2 y', '\\frac{x^{3} y}{3}');
  check('y cos(x y)', '\\sin\\left(x y\\right)');
  check('e^(2x)', '\\frac{e^{2 x}}{2}');
  check('x e^(x^2)', '\\frac{e^{x^{2}}}{2}');
  check('1/x', '\\ln\\left(\\left|x\\right|\\right)');
  assert.equal(antideriv(node('x e^x', XY), 'x'), null);
  // whatever the table returns differentiates back
  for (const s of ['sqrt(2x + 1)', '1/(2x+1)^2', 'x/(x^2+1)', 'cosh(x/2) + 3']) {
    const r = antideriv(node(s, XY), 'x');
    assert.ok(r, s);
    const h = 1e-5;
    const f = fn(node(s, XY), XY);
    const g = fn(r, XY);
    near((g(0.7 + h, 0) - g(0.7 - h, 0)) / (2 * h), f(0.7, 0), 1e-6);
  }
});

test('sameValues sees through cancellations the simplifier leaves', () => {
  assert.ok(sameValues(node('(sqrt(x^2 + 1))^2', XY), node('x^2 + 1', XY)));
  assert.ok(!sameValues(node('x + y', XY), node('x - y', XY)));
});
