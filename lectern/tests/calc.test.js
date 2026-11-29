/** Numeric calculus helpers (core/calc.js) against closed forms. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/calc.js';

const near = (a, b, tol = 1e-8) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≉ ${b}`);
const nearAll = (xs, ys, tol) => xs.flat().forEach((x, i) => near(x, ys.flat()[i], tol));
const { PI, E, SQRT2, sin, cos, sqrt, exp, hypot } = Math;

test('linspace', () => {
  assert.deepEqual(C.linspace(0, 1, 5), [0, 0.25, 0.5, 0.75, 1]);
  assert.deepEqual(C.linspace(2, 2, 1), [2]);
  assert.equal(C.linspace(-1, 3, 7).at(-1), 3);
});

test('integrate (1D adaptive Simpson)', () => {
  near(C.integrate(sin, 0, PI), 2, 1e-12);
  near(C.integrate((x) => x * x, 0, 3), 9, 1e-12);
  near(C.integrate(sqrt, 0, 1), 2 / 3, 1e-9); // endpoint with an infinite slope
  near(C.integrate(exp, 1, 0), 1 - E, 1e-12); // reversed bounds
  near(C.integrate((x) => 1 / (1 + x * x), -1, 1), PI / 2, 1e-12);
  assert.equal(C.integrate(sin, 1, 1), 0);
});

test('integrate2 and integrate3 with variable bounds', () => {
  near(C.integrate2((x, y) => x * y, 0, 1, 0, (x) => x), 1 / 8);
  near(C.integrate2((x, y) => x + y, 0, 2, 0, 3), 15);
  // polar area of a disk of radius 2: ∫∫ r dr dθ
  near(C.integrate2((r) => r, 0, 2, 0, 2 * PI), 4 * PI);
  // region between y = x² and y = 2x
  near(C.integrate2(() => 1, 0, 2, (x) => x * x, (x) => 2 * x), 4 / 3);
  near(C.integrate3((x, y, z) => x * y * z, 0, 1, 0, 1, 0, 1), 1 / 8, 1e-9);
  // the unit ball
  const ball = C.integrate3(() => 1, -1, 1, (x) => -sqrt(1 - x * x), (x) => sqrt(1 - x * x), (x, y) => -sqrt(Math.max(0, 1 - x * x - y * y)), (x, y) => sqrt(Math.max(0, 1 - x * x - y * y)));
  near(ball, (4 * PI) / 3, 1e-6);
  // spherical coordinates: ∫∫∫ ρ² sin φ dρ dφ dθ over the unit ball
  near(C.integrate3((rho, phi) => rho * rho * sin(phi), 0, 1, 0, PI, 0, 2 * PI), (4 * PI) / 3, 1e-8);
});

test('diff, partial, gradient, hessian, jacobian', () => {
  near(C.diff(exp, 1), E, 1e-10);
  near(C.diff(sin, 2), cos(2), 1e-10);
  near(C.diff(sin, 1, 2), -sin(1), 1e-8);
  const f = (x, y) => x * x * y + sin(y);
  near(C.partial(f, [1, 2], 0), 4, 1e-10);
  near(C.partial(f, [1, 2], 1), 1 + cos(2), 1e-10);
  nearAll(C.gradient((x, y, z) => x * y * z, [1, 2, 3]), [6, 3, 2], 1e-10);
  nearAll(C.hessian(f, [1, 2]), [[4, 2], [2, -sin(2)]], 1e-7);
  nearAll(C.hessian((x, y) => x * x * x - 3 * x * y * y, [1, 1]), [[6, -6], [-6, -6]], 1e-7);
  // polar map: det J = r
  const J = C.jacobian((r, t) => [r * cos(t), r * sin(t)], [2, 0.5]);
  nearAll(J, [[cos(0.5), -2 * sin(0.5)], [sin(0.5), 2 * cos(0.5)]], 1e-9);
  near(J[0][0] * J[1][1] - J[0][1] * J[1][0], 2, 1e-9);
});

test('newton, bisect, newtonN', () => {
  near(C.newton((x) => x * x - 2, 1), SQRT2, 1e-14);
  near(C.newton((x) => cos(x) - x, 1, { df: (x) => -sin(x) - 1 }), 0.7390851332151607, 1e-14);
  near(C.bisect(cos, 0, 3), PI / 2, 1e-12);
  assert.throws(() => C.bisect((x) => x * x + 1, -1, 1));
  assert.throws(() => C.newton((x) => x * x + 1, 0.5));
  // Lagrange: extremes of x + y on x² + y² = 2 → ∇(x+y) = λ∇g: solve (1 - 2λx, 1 - 2λy, x² + y² - 2) = 0
  const [x, y, l] = C.newtonN((x, y, l) => [1 - 2 * l * x, 1 - 2 * l * y, x * x + y * y - 2], [0.8, 1.2, 0.4]);
  nearAll([x, y, l], [1, 1, 0.5], 1e-10);
});

test('curves: arc length and line integrals', () => {
  near(C.arcLength((t) => [cos(t), sin(t), t], 0, 2 * PI), 2 * PI * SQRT2, 1e-8);
  near(C.arcLength((t) => [t, t * t], 0, 1), sqrt(5) / 2 + Math.asinh(2) / 4, 1e-8);
  near(C.scalarLineIntegral((x, y) => x + y, (t) => [t, t], 0, 1), SQRT2, 1e-8);
  near(C.lineIntegral((x, y) => [-y, x], (t) => [cos(t), sin(t)], 0, 2 * PI), 2 * PI, 1e-8);
  // a gradient field: ∫ ∇(xyz) · dr = f(end) − f(start)
  near(C.lineIntegral((x, y, z) => [y * z, x * z, x * y], (t) => [t, t * t, t * t * t], 0, 1), 1, 1e-8);
});

test('surfaces: area, surface integral, flux', () => {
  const sphere = (u, v) => [sin(u) * cos(v), sin(u) * sin(v), cos(u)];
  near(C.surfaceArea(sphere, 0, PI, 0, 2 * PI), 4 * PI, 1e-7);
  near(C.flux((x, y, z) => [x, y, z], sphere, 0, PI, 0, 2 * PI), 4 * PI, 1e-7);
  near(C.surfaceIntegral((x, y, z) => z * z, sphere, 0, PI, 0, 2 * PI), (4 * PI) / 3, 1e-7);
  // graph z = x + y over the unit square: area √3
  near(C.surfaceArea((u, v) => [u, v, u + v], 0, 1, 0, 1), sqrt(3), 1e-8);
});

test('marchingSquares: level curves', () => {
  const circle = C.marchingSquares((x, y) => x * x + y * y, [-2, 2, -2, 2], 1, 40);
  assert.equal(circle.length, 1);
  const loop = circle[0];
  assert.deepEqual(loop[0], loop.at(-1)); // closed
  assert.ok(loop.every(([x, y]) => Math.abs(hypot(x, y) - 1) < 5e-3));
  const two = C.marchingSquares((x, y) => x * x - y * y, [-1, 1, -1, 1], 0.25, 20);
  assert.equal(two.length, 2); // a hyperbola's two branches
  assert.ok(two.flat().every(([x, y]) => Math.abs(x * x - y * y - 0.25) < 2e-2));
  assert.deepEqual(C.marchingSquares((x, y) => x + y, [0, 1, 0, 1], 5, 10), []); // level never reached
  const line = C.marchingSquares((x, y) => y - x, [-1, 1, -1, 1], 0, [8, 4]);
  assert.equal(line.length, 1);
  assert.ok(line[0].every(([x, y]) => Math.abs(x - y) < 1e-12));
});

test('vectors', () => {
  assert.equal(C.dot([1, 2, 3], [4, 5, 6]), 32);
  assert.deepEqual(C.cross([1, 0, 0], [0, 1, 0]), [0, 0, 1]);
  assert.deepEqual(C.cross([1, 2, 3], [4, 5, 6]), [-3, 6, -3]);
  assert.equal(C.norm([3, 4]), 5);
  assert.deepEqual(C.add([1, 2], [3, 4]), [4, 6]);
  assert.deepEqual(C.sub([1, 2], [3, 4]), [-2, -2]);
  assert.deepEqual(C.scale(2, [1, -1]), [2, -2]);
  nearAll(C.unit([3, 4]), [0.6, 0.8], 1e-15);
});

test('texNum, texVec', () => {
  assert.equal(C.texNum(0.75), '\\frac{3}{4}');
  assert.equal(C.texNum(-2), '-2');
  assert.equal(C.texNum(0), '0');
  assert.equal(C.texNum(-PI / 2), '-\\frac{\\pi}{2}');
  assert.equal(C.texNum((4 * PI) / 3), '\\frac{4\\pi}{3}');
  assert.equal(C.texNum(2 * sqrt(3)), '2\\sqrt{3}');
  assert.equal(C.texNum(SQRT2 / 2), '\\frac{\\sqrt{2}}{2}');
  assert.equal(C.texNum(1.234567), '1.235');
  assert.equal(C.texVec([1, -0.5, 0]), '\\left\\langle 1, -\\frac{1}{2}, 0 \\right\\rangle');
  assert.equal(C.texVec(['x', 2]), '\\left\\langle x, 2 \\right\\rangle');
});
