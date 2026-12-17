import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/diffraction.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';
import { spoken } from '../../lectern/tts/speech.mjs';
import { gratingSpacing, maxOrder, highestOrder, slitForWidth, gratingLambda, resolvableSeparation, resolvableDistance } from '../model/optics.js';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);
const deg = (r) => (r * 180) / Math.PI;

test('carried quizzes: keys re-derived by hand', () => {
  assert.equal(beat('trap').answer.value, 'dark');
  assert.equal(beat('narrower').answer.value, 'wider');
  // W = 2 lambda L / a = 2 * 500e-9 * 2 / 1e-4 = 0.020 m
  near(beat('central-width').answer.value, 20, 1e-9);
  assert.equal(check(beat('central-width').answer, '20').ok, true);
  assert.equal(check(beat('central-width').answer, '10').ok, false);
  // d / a = 60 / 20 = 3: order 3 sits on the first envelope zero
  assert.equal(beat('missing-order').answer.value, 'm3');
});

test('new tries', () => {
  // W proportional to 1/a: 0.05 mm -> 40 mm
  assert.equal(beat('halve-width').answer.value, 'w40');
  assert.match(beat('halve-width').choices.find((c) => c.id === 'w40').label, /40/);
  // sin(theta) = lambda/d grows with lambda: red > green > violet
  assert.equal(beat('color-order').answer.value, 'rgv');
  // d/a = 4: m = 4, 8
  assert.match(beat('missing-ratio').choices.find((c) => c.id === beat('missing-ratio').answer.value).label, /4, 8/);
  assert.equal(beat('rayleigh-improve').answer.value, 'diameter');
});

test('workouts: fixed keys by hand', () => {
  // a = 2 * 633e-9 * 2 / 0.025 = 101.28 um
  near(beat('slit-workout').answer.value, 101.28, 1e-6);
  // d = 2000 nm, sin = 2 * 589 / 2000 = 0.589
  near(beat('grating-workout').answer.value, deg(Math.asin(0.589)), 1e-9);
  // s = 3.84e8 * 1.22 * 550e-9 / 2.4
  near(beat('rayleigh-workout').answer.value, (3.84e8 * 1.22 * 550e-9) / 2.4, 1e-6);
  assert.equal(beat('slit-derivation').answer.type, 'proof');
});

test('grating blanks and lab', () => {
  const b = beat('grating-blanks');
  const spec = (id) => b.lines.flat().find((p) => p.blanks?.[id]).blanks[id].answer;
  near(spec('d').value, 1e6 / 600, 1e-6);
  near(spec('s').value, 532 / (1e6 / 600), 1e-9);
  near(spec('t').value, deg(Math.asin(0.3192)), 0.01);
  assert.equal(spec('m').value, 3);
  const lab = beat('lab-grating');
  const lam = lab.task.solution.values.lambda; // 1666.7 * sin 22 = 624.3 -> 624
  assert.equal(lam, 624);
  const ang = deg(Math.asin((lam * 600) / 1e6));
  const h = { near: (a, c, t = 1e-6) => Math.abs(a - c) <= t * Math.abs(c) };
  assert.equal(lab.task.check({ results: { mode: 'slits', d: 1 / 600, firstOrderAngle: ang } }, h), true);
  assert.notEqual(lab.task.check({ results: { mode: 'slits', d: 1 / 600, firstOrderAngle: 21.9 } }, h), true);
});

test('generators self-check and are deterministic', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const s = beat('slit-workout').generate(rng(seed));
    const { lamNm, L, wMm } = s.data;
    near(s.answer.value, (2 * lamNm * 1e-9 * L) / (wMm / 1000) * 1e6, 1e-6);
    const g = beat('grating-workout').generate(rng(seed));
    const d = 1e6 / g.data.per; // nm
    near(g.answer.value, deg(Math.asin((g.data.m * g.data.lamNm) / d)), 1e-9);
    assert.ok((g.data.m * g.data.lamNm) / d <= 0.95);
    const r = beat('rayleigh-workout').generate(rng(seed));
    near(r.answer.value, (r.data.L * 1.22 * r.data.lamNm * 1e-9) / r.data.D, 1e-6 * r.answer.value);
    assert.deepEqual(beat('grating-workout').generate(rng(seed)).answer, g.answer);
  }
});

test('model additions', () => {
  near(gratingSpacing(500), 2e-6, 1e-18);
  assert.equal(maxOrder(1e-3 / 600, 532e-9), 3);
  assert.equal(maxOrder(2e-6, 500e-9), 4);
  // d / lambda = 4 exactly: order 4 would graze at 90 degrees, so the highest order that reaches a screen is 3
  assert.equal(highestOrder(2e-6, 500e-9), 3);
  assert.equal(highestOrder(1e-3 / 600, 532e-9), 3);
  assert.equal(highestOrder(2e-6, 589e-9), 3);
  near(slitForWidth(500e-9, 2, 0.02), 1e-4, 1e-15);
  near(gratingLambda(2e-6, Math.asin(0.3), 1), 6e-7, 1e-15);
  near(resolvableSeparation(500e-9, 1, 1000), 1.22 * 500e-9 * 1000, 1e-12);
  near(resolvableDistance(550e-9, 3e-3, 1.5), 1.5 / ((1.22 * 550e-9) / 3e-3), 1e-6);
});

test('narration is speakable', () => {
  for (const b of lecture.beats) {
    for (const say of [b.say, ...(b.steps ?? []).map((st) => st.say)].filter(Boolean)) {
      const warn = [];
      const text = spoken(say, { pauses: 'fish', warn: (m) => warn.push(m) });
      assert.deepEqual(warn, [], `${b.id}: ${say}`);
      assert.ok(!/[$<>{}]/.test(text), `${b.id}: ${text}`);
    }
  }
});
