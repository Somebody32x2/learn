import test from 'node:test';
import assert from 'node:assert/strict';
import { K, field, potential, force, energy, dipoleMoment, fieldLines, potentialLevels, fitView } from '../src/math/charges.js';

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);
const nC = 1e-9;

test('a single charge: E = kq/r² pointing away, V = kq/r', () => {
  const q = [{ q: 5 * nC, x: 1, y: 2 }];
  // 3-4-5 triangle: r = 5 m
  const [ex, ey] = field(q, 4, 6);
  const E = (K * 5 * nC) / 25;
  near(Math.hypot(ex, ey), E);
  near(ex, E * 0.6);
  near(ey, E * 0.8);
  near(potential(q, 4, 6), (K * 5 * nC) / 5);
  // textbook: 1 nC at 1 m → 8.99 N/C and 8.99 V
  near(Math.hypot(...field([{ q: nC, x: 0, y: 0 }], 0, 1)), 8.99);
  near(potential([{ q: nC, x: 0, y: 0 }], 0, 1), 8.99);
  // a negative charge pulls the field in
  const [nx] = field([{ q: -nC, x: 0, y: 0 }], 2, 0);
  assert.ok(nx < 0);
});

test('force on a test charge is q0 E (attraction for opposite signs)', () => {
  const q = [{ q: 2e-6, x: 0, y: 0 }];
  const [fx, fy] = force(q, -3e-6, 0.3, 0);
  near(fx, -(K * 2e-6 * 3e-6) / 0.09); // ≈ −0.599 N toward the source
  near(fy, 0);
});

test('dipole: the field on the axis is symmetric, along the axis, and V = 0 on the bisector', () => {
  const d = [{ q: 4 * nC, x: -1, y: 0 }, { q: -4 * nC, x: 1, y: 0 }];
  // on the axis outside the dipole, mirror points have equal fields (both point toward −x: the nearer charge wins)
  const [a] = field(d, 3, 0);
  const [b] = field(d, -3, 0);
  near(a, b);
  const [, ay] = field(d, 3, 0);
  near(ay, 0);
  near(a, (-3 * K * 4 * nC) / 16);
  // at the midpoint both charges push the same way: E = 2 k q / a²
  const [mx, my] = field(d, 0, 0);
  near(mx, (2 * K * 4 * nC) / 1);
  near(my, 0);
  // on the bisector x = 0 the potential vanishes and E is parallel to the axis (pointing from + to −)
  for (const y of [-3, -0.5, 0.7, 2, 10]) {
    near(potential(d, 0, y), 0, 1e-12);
    const [ex, ey] = field(d, 0, y);
    assert.ok(ex > 0);
    near(ey, 0, 1e-9);
  }
  // far field on the bisector: E ≈ k p / y³ with p = q · 2a
  const [ex] = field(d, 0, 200);
  near(ex, (K * 4 * nC * 2) / 200 ** 3, 1e-3);
  const [px, py] = dipoleMoment(d);
  near(px, -8 * nC);
  near(py, 0);
});

test('two like charges: E = 0 halfway between them', () => {
  const two = [{ q: nC, x: -2, y: 0 }, { q: nC, x: 2, y: 0 }];
  const [ex, ey] = field(two, 0, 0);
  near(ex, 0);
  near(ey, 0);
});

test('potential energy of a configuration: pairs counted once', () => {
  // equilateral triangle of side 1 m with +q, +q, −q: U = kq²(1 − 1 − 1)/1
  const q = 1e-6;
  const h = Math.sqrt(3) / 2;
  const tri = [{ q, x: 0, y: 0 }, { q, x: 1, y: 0 }, { q: -q, x: 0.5, y: h }];
  near(energy(tri), -K * q * q, 1e-9);
  near(energy([{ q: 1e-6, x: 0, y: 0 }, { q: 2e-6, x: 0, y: 0.5 }]), (K * 2e-12) / 0.5); // 0.03596 J
  assert.equal(energy([{ q, x: 0, y: 0 }]), 0);
});

test('field lines: count ∝ |q|, positive lines end on the negative charge of a dipole', () => {
  const d = [{ q: nC, x: -1, y: 0 }, { q: -nC, x: 1, y: 0 }];
  const lines = fieldLines(d, [-8, 8, -5, 5], { density: 12 });
  const fromPos = lines.filter((l) => l.from === 0);
  assert.equal(fromPos.length, 12);
  // the line leaving straight toward the negative charge (θ = 0) arrives there
  const straight = fromPos[0];
  assert.equal(straight.to, 1);
  const end = straight.pts[straight.pts.length - 1];
  near(end[0], 1);
  near(end[1], 0);
  // the one leaving straight away (θ = π) runs off the window
  assert.equal(fromPos[6].to, null);
  // twice the charge, twice the lines
  const single = fieldLines([{ q: 2 * nC, x: 0, y: 0 }, { q: nC, x: 5, y: 3 }], [-8, 8, -5, 5], { density: 12 });
  assert.equal(single.filter((l) => l.from === 0).length, 12);
  assert.equal(single.filter((l) => l.from === 1).length, 6);
  // a lone negative charge gets inward lines (pointing along E, so they end on it)
  const neg = fieldLines([{ q: -nC, x: 0, y: 0 }], [-4, 4, -3, 3], { density: 8 });
  assert.equal(neg.length, 8);
  for (const l of neg) {
    assert.equal(l.to, 0);
    const p = l.pts[l.pts.length - 1];
    near(Math.hypot(...p), 0);
  }
});

test('potential levels are evenly spaced and include 0 only with both signs', () => {
  const lv = potentialLevels([{ q: nC, x: 0, y: 0 }, { q: -nC, x: 1, y: 0 }], [-8, 8, -5, 5], 4);
  assert.ok(lv.includes(0));
  const steps = lv.slice(1).map((v, i) => v - lv[i]);
  for (const s of steps) near(s, steps[0]);
  const pos = potentialLevels([{ q: nC, x: 0, y: 0 }], [-8, 8, -5, 5], 4);
  assert.ok(pos.every((v) => v > 0));
});

test('fitView keeps every point inside a window of the requested aspect', () => {
  const pts = [[-2, 0], [2, 0], [0, 3]];
  const { range, step } = fitView(pts, 1.6);
  const [x0, x1, y0, y1] = range;
  near((x1 - x0) / (y1 - y0), 1.6);
  for (const [x, y] of pts) assert.ok(x > x0 && x < x1 && y > y0 && y < y1);
  assert.ok(step > 0);
});
