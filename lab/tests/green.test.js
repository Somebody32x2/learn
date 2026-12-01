import test from 'node:test';
import assert from 'node:assert/strict';
import { read, fn, deriv } from '../src/math/sym.js';
import { fieldSym, loop, lineIntegrals, regionIntegrals, blowup } from '../src/math/green.js';

const node = (s, vars) => read(s, { vars, params: false }).node;
const field = ([P, Q]) => {
  const fs = [P, Q].map((s) => fn(node(s, ['x', 'y']), ['x', 'y']));
  return (x, y) => [fs[0](x, y), fs[1](x, y)];
};
const scalar = (n) => fn(n, ['x', 'y']);
const curve = ([X, Y], T = [0, 2 * Math.PI]) => {
  const ns = [X, Y].map((s) => node(s, ['t']));
  const r = ns.map((n) => fn(n, ['t']));
  const d = ns.map((n) => fn(deriv(n, 't'), ['t']));
  return loop((t) => [r[0](t), r[1](t)], (t) => [d[0](t), d[1](t)], T);
};
const near = (a, b, tol = 1e-8) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);
const PI = Math.PI;

test('div and curl of a plane field, symbolically', () => {
  const { div, curl } = fieldSym([node('x^2 y', ['x', 'y']), node('x - y^3', ['x', 'y'])]);
  const d = scalar(div);
  const c = scalar(curl);
  near(d(2, 3), 2 * 2 * 3 - 3 * 9);
  near(c(2, 3), 1 - 4);
  const rot = fieldSym([node('-y', ['x', 'y']), node('x', ['x', 'y'])]);
  near(scalar(rot.div)(0.3, 0.7), 0);
  near(scalar(rot.curl)(0.3, 0.7), 2);
});

test('rotation field: circulation around the unit circle is 2π = ∬ 2 dA, flux 0', () => {
  const C = curve(['cos t', 'sin t']);
  assert.equal(C.closed, true);
  near(C.area, PI);
  near(C.length, 2 * PI);
  const F = field(['-y', 'x']);
  const { circulation, flux } = lineIntegrals(C, F);
  near(circulation, 2 * PI);
  near(flux, 0);
  const R = regionIntegrals(C, [() => 2, () => 0]);
  assert.equal(R.method, 'star');
  assert.equal(R.simple, true);
  near(R.values[0], 2 * PI);
  near(R.area, PI);
});

test('source field r: outward flux through a circle of radius 2 is 8π = ∬ div dA', () => {
  const C = curve(['2 cos t', '2 sin t']);
  const F = field(['x', 'y']);
  const { circulation, flux } = lineIntegrals(C, F);
  near(flux, 8 * PI);
  near(circulation, 0);
  near(regionIntegrals(C, [() => 2]).values[0], 8 * PI);
});

test("Green's theorem agrees on an off-centre ellipse for a messy field (both forms)", () => {
  const P = 'x^2 y - sin(y)';
  const Q = 'x y^2 + cos(x)';
  const C = curve(['1 + 3 cos t', '-0.5 + 1.5 sin t']);
  near(C.area, PI * 3 * 1.5);
  near(C.centroid[0], 1);
  near(C.centroid[1], -0.5);
  const F = field([P, Q]);
  const sym = fieldSym([node(P, ['x', 'y']), node(Q, ['x', 'y'])]);
  const { circulation, flux } = lineIntegrals(C, F);
  const R = regionIntegrals(C, [scalar(sym.curl), scalar(sym.div)]);
  near(circulation, R.values[0], 1e-9);
  near(flux, R.values[1], 1e-9);
});

test('a clockwise circle counts the region with −1 (circulation −2π)', () => {
  const C = curve(['cos t', '-sin t']);
  near(C.area, -PI);
  near(lineIntegrals(C, field(['-y', 'x'])).circulation, -2 * PI);
  const R = regionIntegrals(C, [() => 2]);
  near(R.values[0], -2 * PI);
  near(R.area, -PI);
});

test('a square drawn with abs: area 4, circulation of the rotation field 8', () => {
  const s = '2 cos t/(abs(cos t)+abs(sin t)+abs(abs(cos t)-abs(sin t)))';
  const C = curve([s, s.replaceAll('2 cos t', '2 sin t')]);
  near(C.area, 4, 1e-6);
  near(C.length, 8, 1e-6);
  near(lineIntegrals(C, field(['-y', 'x'])).circulation, 8, 1e-6);
  near(regionIntegrals(C, [() => 2]).values[0], 8, 1e-6);
});

test('cardioid: area 3π/2, star-shaped fill found', () => {
  const C = curve(['(1 + cos t) cos t', '(1 + cos t) sin t']);
  near(C.area, (3 * PI) / 2);
  const R = regionIntegrals(C, [() => 1]);
  assert.equal(R.method, 'star');
  near(R.values[0], (3 * PI) / 2, 1e-6);
});

test('figure eight: slices with winding ±1, Green still agrees, net area 0', () => {
  const C = curve(['2 sin t', '2 sin t cos t']);
  near(C.area, 0);
  const F = field(['-y^3', 'x y + x^3 + x^2']);
  const curl = (x, y) => y + 3 * x * x + 2 * x + 3 * y * y;
  const R = regionIntegrals(C, [curl, () => 1]);
  assert.equal(R.method, 'slices');
  assert.equal(R.simple, false);
  near(R.values[1], 0, 1e-6);
  near(lineIntegrals(C, F).circulation, R.values[0], 1e-4);
});

test('a wavy, dented region still agrees', () => {
  const C = curve(['(2 + cos(2t)) cos t', '(1 + 0.9 sin(3 t)^2) sin t']);
  const F = field(['-y + x^2', 'x + y']);
  const R = regionIntegrals(C, [() => 2]);
  near(R.area, C.area, 1e-3);
  near(lineIntegrals(C, F).circulation, R.values[0], 1e-3);
});

test('point source: flux 2π around the origin, yet ∬ div dA = 0; the singularity is found', () => {
  const C = curve(['cos t', 'sin t']);
  const P = 'x/(x^2+y^2)';
  const Q = 'y/(x^2+y^2)';
  const F = field([P, Q]);
  const sym = fieldSym([node(P, ['x', 'y']), node(Q, ['x', 'y'])]);
  near(lineIntegrals(C, F).flux, 2 * PI);
  near(regionIntegrals(C, [scalar(sym.div)]).values[0], 0, 1e-6);
  assert.ok(blowup(C, F));
  const away = curve(['3 + cos t', 'sin t']);
  near(lineIntegrals(away, F).flux, 0);
  assert.equal(blowup(away, F), null);
});

test('an open curve is not closed', () => {
  const C = curve(['cos t', 'sin t'], [0, PI]);
  assert.equal(C.closed, false);
  near(C.gap, 2);
});
