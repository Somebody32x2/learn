import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/rays.js';
import { rng } from '../../lectern/src/core/hash.js';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);
const D = Math.PI / 180;

test('carried quizzes', () => {
  // sin thc = 1/1.33 -> 48.75 deg
  near(beat('critical-water').answer.value, Math.asin(1 / 1.33) / D, 1e-9);
  near(beat('critical-water').answer.value, 48.75, 0.01);
  assert.equal(beat('glass-to-water').answer.value, 'away');
  // 1.5/1.33 * 0.5 = 0.5639 -> 34.33 deg
  assert.match(beat('glass-to-water').choices[1].why, /34\.3/);
  assert.equal(beat('wrong-ray').answer.value, 'focal');
  assert.equal(beat('inside-f').answer.value, 'virtual');
  // 1/di = 1/10 - 1/6 -> -15, m = 2.5
  assert.match(beat('inside-f').choices[1].why, /-15/);
});

test('new checks', () => {
  assert.equal(beat('prism-colour').answer.value, 'violet');
  assert.equal(beat('tir-direction').answer.value, 'water-air');
  assert.equal(beat('glass-speed').answer.value, 'two');
  // -1/15 - 1/30 = -1/10
  assert.equal(beat('diverging-image').answer.value, 'virtual-small');
  const bl = beat('lens-blanks').lines.map((l) => l[0].blanks);
  near(bl[0].di.answer.value, 60, 1e-9);
  near(bl[1].m.answer.value, -2, 1e-9);
});

test('workouts', () => {
  // air->water 35 deg: sin = sin35/1.33 = 0.43126 -> 25.55 deg
  near(beat('snell-workout').answer.value, 25.55, 0.01);
  // 1/di = 1/12 - 1/40 -> 17.143
  near(beat('lens-workout').answer.value, 120 / 7, 1e-9);
  // 1/do = 1/5 - 1/30 -> 6
  near(beat('projector').answer.value, 6, 1e-9);
  assert.equal(beat('derive-critical').answer.type, 'proof');
  for (const id of ['snell-workout', 'lens-workout']) {
    const r = rng(7);
    for (let i = 0; i < 20; i++) assert.ok(Number.isFinite(beat(id).generate(r).answer.value));
  }
});

test('labs carried', () => {
  // mirror lab: 1/10 = 3/(2 dO) -> 15, di 30
  assert.match(beat('lab-mirror').task.solution.note, /d_o = 15/);
  // fibre: 1.48 sin 80 = 1.4575
  assert.match(beat('lab-fibre').task.solution.note, /1\.4575/);
  assert.equal(lecture.beats.filter((b) => b.kind === 'explain').length, 1);
});
