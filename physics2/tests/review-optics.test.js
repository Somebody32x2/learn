/**
 * Final review, section `optics`: every numeric key re-derived by hand (constants typed in, not imported), the right
 * option of each quick question checked against the hand value, and the generated workouts checked against the same
 * formulas for many seeds.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import section from '../review/optics.js';
import { rng } from '../../lectern/src/core/hash.js';

const item = (id) => section.items.find((b) => b.id === id);
const right = (id) => {
  const b = item(id);
  return b.choices.find((c) => c.id === b.answer.value).label;
};
const near = (a, b, rel, msg) => assert.ok(Math.abs(a - b) <= Math.abs(b) * rel, `${msg ?? ''} expected ${b}, got ${a}`);
const D = Math.PI / 180;
const c = 2.998e8;
const eps0 = 8.854e-12;

test('structure: quick questions, blanks, workouts and a derivation', () => {
  assert.equal(section.id, 'optics');
  const tries = section.items.filter((b) => b.kind === 'try');
  assert.ok(tries.length >= 10);
  for (const b of tries) {
    assert.ok(b.choices.every((ch) => ch.why && !/\b(option|choice) [a-e]\b|\([a-e]\)/i.test(ch.why)), b.id);
    assert.ok(b.choices.some((ch) => ch.id === b.answer.value), b.id);
  }
  const numeric = section.items.filter((b) => b.kind === 'workout' && b.answer.type === 'number');
  assert.ok(numeric.length >= 5);
  for (const b of numeric) {
    assert.ok(b.hints.length && b.solution.length && b.rubric.length, b.id);
    assert.ok(b.answer.tol > 0 && b.answer.tol <= Math.abs(b.answer.value) * 0.02, b.id);
  }
  assert.ok(section.items.some((b) => b.kind === 'workout' && b.answer.type === 'proof' && b.answer.noun === 'derivation' && b.rubric.length));
  assert.ok(section.items.filter((b) => b.kind === 'blanks').length >= 1);
  assert.ok(section.items.every((b) => !('say' in b)));
});

test('quick questions: the right option holds the hand value', () => {
  // B = E/c = 600 / 2.998e8 = 2.001e-6 T
  assert.match(right('q-em-ratio'), /2\.00\\ \\mu/);
  assert.match(right('q-intensity-scale'), /4/);
  assert.match(right('q-pressure'), /^\$2\$/);
  // I0/2 cos^2 60 = 0.125
  assert.match(right('q-polarizers'), /0\.125/);
  // sin th2 = sin 40 / 1.33 = 0.4833 -> 28.90 deg
  assert.match(right('q-snell'), /28\.9/);
  near(Math.asin(Math.sin(40 * D) / 1.33) / D, 28.9, 0.002);
  // asin(1/1.5) = 41.81 deg
  assert.match(right('q-critical'), /41\.8/);
  // 1/di = 1/20 - 1/30 = 1/60, m = -2
  assert.match(right('q-lens-image'), /60\\ \\text\{cm\}.*2 times/);
  // f = 20, 1/di = 1/20 - 1/10 -> di = -20, m = +2
  assert.match(right('q-mirror-close'), /20\\ \\text\{cm\}\$ behind.*\\times 2/);
  // 600e-9 * 1.5 / 2.5e-4 = 3.6e-3 m
  assert.match(right('q-fringe-spacing'), /3\.60\\ \\text\{mm\}/);
  // one flip: t = 550 / (4 * 1.33) = 103.4 nm
  assert.match(right('q-film'), /103\\ \\text\{nm\}/);
  // d = 1/600 mm = 1667 nm, 1667/500 = 3.33 -> 3
  assert.match(right('q-grating-orders'), /m = 3/);
  assert.match(right('q-medium'), /Frequency stays the same/);
  assert.match(right('q-diverging'), /Virtual, upright and smaller/);
  assert.match(right('q-single-slit'), /wider/);
  assert.match(right('q-rayleigh'), /larger mirror/);
});

test('blanks: wavelength and speed in glass', () => {
  const [l1] = item('blanks-medium').lines;
  const { l, v } = l1[0].blanks;
  near(l.answer.value, 400, 1e-9); // 600 / 1.5
  near(v.answer.value, 1.9986, 1e-3); // 2.998e8 / 1.5
});

// hand formulas, written out independently of the model
const hand = {
  'wo-laser': ({ P, D: dia }) => {
    const I = (P * 1e-3) / (Math.PI * ((dia * 1e-3) / 2) ** 2);
    return Math.sqrt((2 * I) / (c * eps0));
  },
  'wo-polarizers': ({ I0, a, b }) => (I0 / 2) * Math.cos(a * D) ** 2 * Math.cos((b - a) * D) ** 2,
  'wo-lens': ({ f, dO }) => 1 / (1 / f - 1 / dO),
  'wo-mirror': ({ R, dO, hO }) => {
    const di = 1 / (2 / R - 1 / dO);
    return (-di / dO) * hO;
  },
  'wo-double-slit': ({ lam, d, L, m }) => ((m * lam * 1e-9 * L) / (d * 1e-3)) * 1e3,
  'wo-grating': ({ perMm, lam }) => Math.asin((2 * lam * 1e-9) / (1e-3 / perMm)) / D,
  'wo-single-slit': ({ lam, L, w }) => ((2 * lam * 1e-9 * L) / (w * 1e-3)) * 1e6,
};

test('workouts: authored keys re-derived by hand', () => {
  // 5 mW over pi (1 mm)^2: I = 1591.5 W/m^2, E0 = sqrt(2 I / (c eps0)) = 1095 V/m
  near(item('wo-laser').answer.value, 1095, 0.002);
  // 800/2 = 400, x cos^2 30 = 300, x cos^2 45 = 150
  near(item('wo-polarizers').answer.value, 150, 1e-9);
  // 1/di = 1/15 - 1/10 = -1/30
  near(item('wo-lens').answer.value, -30, 1e-9);
  // f = 15, 1/di = 1/15 - 1/25 -> 37.5, m = -1.5, hI = -4.5 cm
  near(item('wo-mirror').answer.value, -4.5, 1e-9);
  // 3 * 550e-9 * 2 / 2e-4 = 16.5 mm
  near(item('wo-double-slit').answer.value, 16.5, 1e-9);
  // sin = 2 * 600e-9 / 2e-6 = 0.6 -> 36.87 deg
  near(item('wo-grating').answer.value, 36.87, 1e-4);
  // 2 * 633e-9 * 3 / 0.012 = 316.5 um
  near(item('wo-single-slit').answer.value, 316.5, 1e-9);
  for (const [id, f] of Object.entries(hand)) near(item(id).answer.value, f(item(id).data), 0.002, id);
});

test('workouts: generated versions match the hand formulas and are reproducible', () => {
  for (const id of Object.keys(hand)) {
    const b = item(id);
    for (let seed = 1; seed <= 60; seed++) {
      const g = b.generate(rng(seed));
      assert.ok(Number.isFinite(g.answer.value) && g.answer.value !== 0, `${id} seed ${seed}`);
      near(g.answer.value, hand[id](g.data), 0.002, `${id} seed ${seed}`);
      assert.deepEqual(b.generate(rng(seed)).data, g.data);
    }
  }
});
