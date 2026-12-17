import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/overview.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);

const k = 8.98755e9;
const e = 1.602177e-19;

test('carried quizzes', () => {
  assert.equal(beat('b-source').answer.value, 'moving');
  assert.equal(beat('light').answer.value, 'fields');
  assert.equal(beat('induction-pick').answer.value, 'induction');
  for (const id of ['b-source', 'light', 'induction-pick']) for (const c of beat(id).choices) assert.ok(c.why);
});

test('new tries and blanks', () => {
  assert.equal(beat('shake-news').answer.value, 'delay');
  assert.equal(beat('ratio-distance').answer.value, 'same');
  assert.equal(beat('contact-force').answer.value, 'electric');
  assert.equal(beat('lc-analog').answer.value, 'spring');
  assert.equal(beat('which-link').answer.value, 'induction');
  const [a, b, c] = beat('scaling-blanks').lines.map((l) => Object.values(l[0].blanks)[0].answer.value);
  near(a, 0.25, 1e-9);
  near(b, 0.5, 1e-9);
  near(c, 0.125, 1e-9);
});

test('workouts re-derived by hand', () => {
  // two protons 2 fm apart: k e^2 / (2e-15)^2 = 57.7 N
  const F2 = (k * e * e) / 4e-30;
  near(beat('proton-workout').answer.value, F2, 0.01);
  near(F2, 57.7, 0.1);
  assert.equal(check(beat('proton-workout').answer, '57.7').ok, true);
  // 500 nm photon: 1239.84 / 500 = 2.48 eV
  near(beat('photon-workout').answer.value, 2.4797, 0.002);
  assert.equal(check(beat('photon-workout').answer, '2.48').ok, true);
  // 15 A at 3 cm: 2e-7 * 15 / 0.03 = 100 uT
  near(beat('wire-workout').answer.value, 100, 1e-6);
  assert.equal(check(beat('wire-workout').answer, '130').ok, false);
});

test('generators stay self-consistent', () => {
  const r = rng(7);
  for (let i = 0; i < 20; i++) {
    const p = beat('proton-workout').generate(r);
    near(p.answer.value, (k * e * e) / (p.data.r * 1e-15) ** 2, 1e-6 * p.answer.value);
    const g = beat('photon-workout').generate(r);
    near(g.answer.value, 1239.84 / g.data.nm, 0.005);
  }
});

test('one explain, goals present', () => {
  assert.equal(lecture.beats.filter((b) => b.kind === 'explain').length, 1);
  assert.ok(lecture.goals.length >= 3);
});
