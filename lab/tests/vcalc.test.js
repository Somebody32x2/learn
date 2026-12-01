import test from 'node:test';
import assert from 'node:assert/strict';
import { read, fn, tex } from '../src/math/sym.js';
import { patch, flux, area, circulation, closedness, enclosed, div, curl, plain } from '../src/math/vcalc.js';
import { gauss, gauss2 } from '../src/math/quad.js';

const nodes = (list, vars) => list.map((s) => read(s, { vars, params: false }).node);
const field = (list) => {
  const fs = nodes(list, ['x', 'y', 'z']).map((n) => fn(n, ['x', 'y', 'z']));
  return (x, y, z) => fs.map((f) => f(x, y, z));
};
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);
const sphere = (R) => patch(nodes([`${R} sin u cos v`, `${R} sin u sin v`, `${R} cos u`], ['u', 'v']), [0, Math.PI], [0, 2 * Math.PI]);

test('quadrature is exact on polynomials and accurate on smooth functions', () => {
  near(gauss((x) => x ** 7 - 3 * x ** 2, -1, 2), 2 ** 8 / 8 - 1 / 8 - (8 + 1));
  near(gauss(Math.sin, 0, Math.PI), 2, 1e-12);
  near(gauss2((u, v) => u * v, [0, 1], [0, (u) => u]), 1 / 8, 1e-12);
});

test('flux of r through a sphere is 3 × its volume, outward', () => {
  const S = sphere(2);
  const F = field(['x', 'y', 'z']);
  near(flux(S, F), 32 * Math.PI);
  near(area(S), 16 * Math.PI);
  const c = closedness(S);
  assert.equal(c.closed, true);
  const e = enclosed(S, () => 3);
  assert.equal(e.outward, true);
  near(e.value, 32 * Math.PI, 1e-6);
  near(e.volume, (4 / 3) * Math.PI * 8, 1e-6);
});

test("Gauss's law: a point charge's field has flux 4π through any sphere around it", () => {
  const F = field(['x/(x^2+y^2+z^2)^(3/2)', 'y/(x^2+y^2+z^2)^(3/2)', 'z/(x^2+y^2+z^2)^(3/2)']);
  near(flux(sphere(0.5), F), 4 * Math.PI);
  near(flux(sphere(3), F), 4 * Math.PI);
});

test('Stokes: flux of curl F through a hemisphere equals the circulation around its rim', () => {
  const H = patch(nodes(['sin u cos v', 'sin u sin v', 'cos u'], ['u', 'v']), [0, Math.PI / 2], [0, 2 * Math.PI]);
  const Fn = nodes(['-y', 'x', 'z x'], ['x', 'y', 'z']);
  const C = curl(Fn);
  const curlF = (x, y, z) => C.map((n) => fn(n, ['x', 'y', 'z'])(x, y, z));
  const F = field(['-y', 'x', 'z x']);
  const lhs = flux(H, curlF);
  const rhs = circulation(H, F);
  near(lhs, rhs, 1e-8);
  // the rim, counter-clockwise seen from above: ∮ −y dx + x dy = 2 · area of the unit disk
  near(rhs, 2 * Math.PI, 1e-8);
  assert.equal(closedness(H).closed, false);
  assert.equal(closedness(H).edges.u1, 'free');
});

test('a torus is closed but not star-shaped; div and curl read symbolically', () => {
  const T = patch(nodes(['(2 + 0.5 cos v) cos u', '(2 + 0.5 cos v) sin u', '0.5 sin v'], ['u', 'v']), [0, 2 * Math.PI], [0, 2 * Math.PI]);
  assert.equal(closedness(T).closed, true);
  assert.equal(enclosed(T, () => 1), null);
  near(area(T), 4 * Math.PI ** 2 * 2 * 0.5);
  assert.equal(tex(div(nodes(['x^2', 'y z', 'z'], ['x', 'y', 'z']))), '2 x + z + 1');
  assert.deepEqual(curl(nodes(['-y', 'x', '0'], ['x', 'y', 'z'])).map(tex), ['0', '0', '2']);
});

test('plain() writes a node back as text that reads to the same values', () => {
  const vars = ['x', 'y', 'z'];
  for (const s of ['x y^2 + sin x', '-(x - y)^2 / (2 z)', 'x - (y - z)', 'e^(-x^2) - ln(abs(y)) / 3', '(x + 1)^(1/2) * -y', '2^-x + pi z', 'x/(y z) - x/y*z']) {
    const n = read(s, { vars, params: false }).node;
    const t = plain(n);
    const back = read(t, { vars, params: false }).node;
    const [f, g] = [fn(n, vars), fn(back, vars)];
    for (const p of [[0.3, 1.2, -0.7], [1.7, -0.4, 2.1], [-0.6, 0.9, 0.5]]) near(g(...p), f(...p), 1e-9);
  }
  assert.equal(plain(read('x y^2 + sin x', { vars, params: false }).node), 'x*y^2 + sin(x)');
});
