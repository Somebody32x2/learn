import test from 'node:test';
import assert from 'node:assert/strict';
import {
  thinLens,
  principalRays,
  snell,
  criticalAngle,
  slitIntensity,
  envelopeIntensity,
  fringeSpacing,
  maxima,
  envelopeZeros,
  interferenceZeros,
  missingOrders,
  samplePattern,
  wavelengthRGB,
  colourName,
} from '../src/math/optics.js';

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);
const deg = (x) => (x * Math.PI) / 180;

test('converging lens, object beyond 2f: real, inverted, reduced', () => {
  const r = thinLens(10, 30, 2);
  near(r.di, 15);
  near(r.m, -0.5);
  near(r.hi, -1);
  assert.equal(r.real, true);
  assert.equal(r.upright, false);
  near(r.power, 0.1);
});

test('converging lens at 2f gives a same-size image at 2f', () => {
  const r = thinLens(10, 20);
  near(r.di, 20);
  near(r.m, -1);
});

test('magnifier: object inside f gives a virtual, upright, enlarged image', () => {
  const r = thinLens(10, 5);
  near(r.di, -10);
  near(r.m, 2);
  assert.equal(r.real, false);
  assert.equal(r.upright, true);
});

test('diverging lens always gives a virtual, upright, reduced image', () => {
  const r = thinLens(-10, 30);
  near(r.di, -7.5);
  near(r.m, 0.25);
  assert.equal(r.real, false);
  assert.equal(r.upright, true);
});

test('object at the focal point: image at infinity', () => {
  const r = thinLens(12, 12);
  assert.equal(r.infinite, true);
  assert.equal(r.di, Infinity);
  assert.throws(() => thinLens(0, 5));
});

test('the three principal rays all leave through the image point', () => {
  for (const [f, dO, h] of [[10, 30, 2], [10, 5, 1], [-10, 30, 3], [-8, 4, 1.5]]) {
    const img = thinLens(f, dO, h);
    const rays = principalRays(f, dO, h);
    assert.equal(rays.length, 3);
    for (const r of rays) {
      // the line through hit along dir meets x = d_i at height h_i
      const t = (img.di - r.hit[0]) / r.dir[0];
      near(r.hit[1] + t * r.dir[1], img.hi, 1e-9);
      assert.ok(r.dir[0] > 0);
    }
    const par = rays.find((r) => r.id === 'parallel');
    // the parallel ray's outgoing line passes through F' = (f, 0)
    near(par.hit[1] + (f / par.dir[0]) * par.dir[1], 0, 1e-9);
  }
});

test('object at F: the focal ray is dropped and all rays leave parallel', () => {
  const rays = principalRays(10, 10, 2);
  assert.equal(rays.length, 2);
  near(rays[0].dir[1] / rays[0].dir[0], rays[1].dir[1] / rays[1].dir[0]);
});

test("Snell's law, air to glass at 30°", () => {
  const r = snell(1, 1.5, deg(30));
  near(Math.sin(r.theta2), 1 / 3);
  assert.equal(r.tir, false);
  near(r.R + r.T, 1);
  // normal incidence: R = ((n1 − n2)/(n1 + n2))² = 0.04
  near(snell(1, 1.5, 0).R, 0.04);
  // Brewster: p-polarised light is not reflected
  const b = snell(1, 1.5, Math.atan(1.5));
  near(b.Rp, 0, 1e-12);
  near(b.brewster, Math.atan(1.5));
});

test('critical angle for glass to air is about 41.8°, and beyond it the light is totally reflected', () => {
  const c = criticalAngle(1.5, 1);
  near(c, Math.asin(2 / 3));
  near((c * 180) / Math.PI, 41.81031489577862, 1e-9);
  assert.equal(criticalAngle(1, 1.5), null);
  assert.equal(snell(1.5, 1, deg(40)).tir, false);
  const t = snell(1.5, 1, deg(45));
  assert.equal(t.tir, true);
  assert.equal(t.theta2, null);
  assert.equal(t.R, 1);
  // water to air
  near((criticalAngle(1.33, 1) * 180) / Math.PI, 48.75346663, 1e-6);
});

test('double-slit fringe spacing is λL/d', () => {
  const lambda = 600e-9;
  const L = 2;
  const d = 0.3e-3;
  near(fringeSpacing(lambda, L, d), 4e-3);
  const ms = maxima({ lambda, d, N: 2, L }, 0.0125);
  assert.deepEqual(ms.map((x) => x.m), [-3, -2, -1, 0, 1, 2, 3]);
  // small angles: the maxima are λL/d apart
  near(ms[4].y - ms[3].y, 4e-3, 1e-5);
  // the first dark fringe sits half way
  const zs = interferenceZeros({ lambda, d, N: 2, L }, 0.0025);
  near(zs[1].y, yHalf(lambda, d, L));
});

const yHalf = (lambda, d, L) => {
  const s = lambda / (2 * d);
  return (L * s) / Math.sqrt(1 - s * s);
};

test('N-slit intensity: 1 at the centre and at principal maxima, 0 at the zeros, cos² for two narrow slits', () => {
  const opts = { lambda: 500e-9, d: 0.2e-3, a: 0.04e-3, N: 2, L: 1 };
  const I = slitIntensity(opts);
  near(I(0), 1);
  const narrow = slitIntensity({ ...opts, envelope: false });
  for (const y of [0.3e-3, 1.1e-3, 2.4e-3]) {
    const s = y / Math.hypot(y, 1);
    near(narrow(y), Math.cos((Math.PI * opts.d * s) / opts.lambda) ** 2, 1e-12);
  }
  for (const { y } of maxima({ ...opts, N: 5 }, 0.01)) near(slitIntensity({ ...opts, N: 5, envelope: false })(y), 1, 1e-9);
  for (const { y } of interferenceZeros({ ...opts, N: 5 }, 0.01)) near(slitIntensity({ ...opts, N: 5 })(y), 0, 1e-9);
  // single slit: first zero at sinθ = λ/a, central maximum 2λL/a wide (small angles)
  const z = envelopeZeros(opts, 0.03);
  near(z.find((p) => p.m === 1).y, (1 * 0.0125) / Math.sqrt(1 - 0.0125 ** 2));
  near(envelopeIntensity(opts)(z[0].y), 0, 1e-12);
});

test('missing orders when d/a is a whole number', () => {
  assert.deepEqual(missingOrders({ lambda: 500e-9, d: 0.2e-3, a: 0.05e-3, N: 2 }).slice(0, 3), [4, 8, 12]);
  assert.deepEqual(missingOrders({ lambda: 500e-9, d: 0.2e-3, a: 0.07e-3, N: 2 }).slice(0, 1), [20]);
});

test('samples include every principal maximum', () => {
  const opts = { lambda: 550e-9, d: 1e-3 / 600, a: 0.5e-6, N: 8, L: 1, envelope: false };
  const pts = samplePattern(opts, 1.2, 50);
  const peaks = maxima(opts, 1.2);
  assert.equal(peaks.length, 5);
  for (const { y } of peaks) assert.ok(pts.some(([py, I]) => py === y && Math.abs(I - 1) < 1e-9));
  for (let i = 1; i < pts.length; i++) assert.ok(pts[i][0] >= pts[i - 1][0]);
});

test('wavelength colours', () => {
  assert.deepEqual(wavelengthRGB(645), [255, 0, 0]);
  assert.deepEqual(wavelengthRGB(510), [0, 255, 0]);
  assert.deepEqual(wavelengthRGB(450).slice(0, 1), [0]);
  assert.equal(wavelengthRGB(450)[2], 255);
  assert.deepEqual(wavelengthRGB(900), [0, 0, 0]);
  assert.equal(colourName(532), 'green');
  assert.equal(colourName(633), 'red');
  assert.equal(colourName(405), 'violet');
});
