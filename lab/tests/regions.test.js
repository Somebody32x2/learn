import test from 'node:test';
import assert from 'node:assert/strict';
import { read, fn } from '../src/math/sym.js';
import { integrate, slice, integrandNode, forbidden, faces, samples, fullTurn } from '../src/math/regions.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);
const ALL = ['x', 'y', 'z', 'r', 'theta', 'phi', 'rho'];
const f7 = (text) => fn(read(text, { vars: ALL, params: false }).node, ALL);
const one = () => 1;
const c = (lo, hi) => () => [lo, hi];

test('area of a disk in polar coordinates is π R²', () => {
  for (const R of [1, 2, 3]) near(integrate('polar', { outer: [0, 2 * Math.PI], mid: c(0, R) }, one).value, Math.PI * R * R);
  const disk = integrate('polar', { outer: [0, 2 * Math.PI], mid: c(0, 2) }, f7('x^2 + y^2'));
  near(disk.value, 8 * Math.PI);
  near(disk.measure, 4 * Math.PI);
  near(disk.average, 2);
});

test('∫₀¹∫₀ˣ x y dy dx = 1/8, and the triangle has area 1/2', () => {
  const r = integrate('yx', { outer: [0, 1], mid: (x) => [0, x] }, f7('x y'));
  near(r.value, 1 / 8, 1e-12);
  near(r.measure, 1 / 2, 1e-12);
  near(r.average, 1 / 4, 1e-12);
});

test('dx dy order: the region between x = y² and x = y + 2 has area 9/2', () => {
  near(integrate('xy', { outer: [-1, 2], mid: (y) => [y * y, y + 2] }, one).value, 9 / 2, 1e-12);
});

test('a rose petal r ≤ cos 3θ has area π/12', () => {
  near(integrate('polar', { outer: [-Math.PI / 6, Math.PI / 6], mid: (t) => [0, Math.cos(3 * t)] }, one).value, Math.PI / 12);
});

test('the Gaussian over a disk of radius R is π(1 − e^{−R²})', () => {
  near(integrate('polar', { outer: [0, 2 * Math.PI], mid: c(0, 3) }, f7('e^(-(x^2+y^2))')).value, Math.PI * (1 - Math.exp(-9)));
});

test('the unit ball has volume 4π/3 (spherical), its mass with density ρ² is 4π/5', () => {
  const ball = { outer: [0, 2 * Math.PI], mid: c(0, Math.PI), inner: c(0, 1) };
  near(integrate('sph', ball, one).value, (4 / 3) * Math.PI);
  near(integrate('sph', ball, f7('x^2 + y^2 + z^2')).value, (4 / 5) * Math.PI);
  near(integrate('sph', ball, f7('rho^2')).value, (4 / 5) * Math.PI);
});

test('the ball in rectangular coordinates (square-root bounds) comes close', () => {
  const v = integrate('rect3', { outer: [-1, 1], mid: (x) => [-Math.sqrt(1 - x * x), Math.sqrt(1 - x * x)], inner: (x, y) => [-Math.sqrt(Math.max(0, 1 - x * x - y * y)), Math.sqrt(Math.max(0, 1 - x * x - y * y))] }, one, { panels: 6 });
  near(v.value, (4 / 3) * Math.PI, 1e-2);
});

test('cone volumes: πa²h/3 in cylindrical and the ice-cream cone in spherical', () => {
  near(integrate('cyl', { outer: [0, 2 * Math.PI], mid: c(0, 1), inner: (t, r) => [r, 1] }, one).value, Math.PI / 3);
  near(integrate('cyl', { outer: [0, 2 * Math.PI], mid: c(0, 2), inner: (t, r) => [3 * r / 2, 3] }, one).value, (Math.PI * 4 * 3) / 3);
  const ice = integrate('sph', { outer: [0, 2 * Math.PI], mid: c(0, Math.PI / 4), inner: c(0, 2) }, one).value;
  near(ice, ((16 * Math.PI) / 3) * (1 - Math.SQRT1_2));
});

test('under z = 4 − x² − y² over the disk r ≤ 2 the volume is 8π; the tetrahedron is 1/6', () => {
  near(integrate('cyl', { outer: [0, 2 * Math.PI], mid: c(0, 2), inner: (t, r) => [0, 4 - r * r] }, one).value, 8 * Math.PI);
  near(integrate('rect3', { outer: [0, 1], mid: (x) => [0, 1 - x], inner: (x, y) => [0, 1 - x - y] }, one).value, 1 / 6, 1e-12);
});

test('the integrand is converted and multiplied by the Jacobian', () => {
  const at = (key, text, vars, args) => fn(integrandNode(read(text, { vars: ALL, params: false }).node, key), vars)(...args);
  near(at('polar', 'x^2 + y^2', ['theta', 'r'], [0.7, 1.5]), 1.5 ** 3, 1e-12);
  near(at('polar', '1', ['theta', 'r'], [0.3, 2]), 2, 1e-12);
  near(at('sph', 'z', ['theta', 'phi', 'rho'], [0.4, 0.9, 2]), 2 * Math.cos(0.9) * 4 * Math.sin(0.9), 1e-12);
  near(at('cyl', 'x + rho', ['theta', 'r', 'z'], [1.1, 2, 1]), (2 * Math.cos(1.1) + Math.hypot(2, 1)) * 2, 1e-12);
  near(at('yx', 'r', ['x', 'y'], [3, 4]), 5, 1e-12);
  assert.deepEqual(forbidden(read('x + z', { vars: ALL, params: false }).node, 'yx'), ['z']);
  assert.deepEqual(forbidden(read('x + z', { vars: ALL, params: false }).node, 'rect3'), []);
});

test('boundary faces leave out collapsed pieces and the seam of a full turn', () => {
  const ball = { outer: [0, 2 * Math.PI], mid: c(0, Math.PI), inner: c(0, 1) };
  assert.equal(fullTurn('sph', ball.outer), true);
  assert.deepEqual(faces('sph', ball).map((f) => f.key), ['inner-hi']);
  const cone = { outer: [0, 2 * Math.PI], mid: c(0, Math.PI / 4), inner: c(0, 2) };
  assert.deepEqual(faces('sph', cone).map((f) => f.key), ['inner-hi', 'mid-hi']);
  const tet = { outer: [0, 1], mid: (x) => [0, 1 - x], inner: (x, y) => [0, 1 - x - y] };
  assert.deepEqual(faces('rect3', tet).map((f) => f.key).sort(), ['inner-hi', 'inner-lo', 'mid-lo', 'outer-lo']);
  assert.equal(samples('rect3', tet, 2).length, 27);
});

test('slice: the inner integrals at a fixed outer value', () => {
  // ∫₀ˣ x y dy = x³/2
  near(slice('yx', { outer: [0, 1], mid: (x) => [0, x] }, f7('x y'), 0.5), 0.0625, 1e-12);
  // polar: ∫₀ᴿ r dr = R²/2 at any θ
  near(slice('polar', { outer: [0, 2 * Math.PI], mid: c(0, 2) }, one, 1), 2);
  // tetrahedron at x: ∫₀^{1-x} (1 - x - y) dy = (1 - x)²/2; at (x, y): 1 - x - y
  const tet = { outer: [0, 1], mid: (x) => [0, 1 - x], inner: (x, y) => [0, 1 - x - y] };
  near(slice('rect3', tet, one, 0.4), 0.18);
  near(slice('rect3', tet, one, 0.4, 0.2), 0.4);
  // spherical ball: ∫₀^π ∫₀¹ ρ² sin φ dρ dφ = 2/3 at any θ; integrating that over θ gives 4π/3
  near(slice('sph', { outer: [0, 2 * Math.PI], mid: c(0, Math.PI), inner: c(0, 1) }, one, 0.3), 2 / 3);
});
