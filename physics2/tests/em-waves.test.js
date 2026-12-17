import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/em-waves.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);
const c = 299792458;
const eps0 = 8.8541878128e-12;

test('carried quizzes: keys re-derived by hand', () => {
  // E up x B out of screen = +x (travel)
  assert.equal(beat('b-direction').answer.value, 'zplus');
  // 3e8 / 500e-9 = 6.0e14
  near(beat('frequency').answer.value, 6, 1e-9);
  assert.equal(check(beat('frequency').answer, '6.0').ok, true);
  // 1/2 cos^2 60 = 1/8
  near(beat('malus').answer.value, 0.125, 1e-9);
  assert.equal(check(beat('malus').answer, '0.25').ok, false);
  // 1/2 * 1/2 * 1/2 = 1/8
  assert.equal(beat('three-polarizers').answer.value, 'eighth');
  assert.match(beat('three-polarizers').choices.find((x) => x.id === 'eighth').label, /I_0\/8/);
});

test('new tries and blanks', () => {
  assert.equal(beat('double-f').answer.value, 'half-lambda');
  // 3e8 / 1e8 = 3 m: radio
  assert.equal(beat('fm-band').answer.value, 'radio');
  assert.equal(beat('double-field').answer.value, 'x4');
  assert.equal(beat('first-polarizer').answer.value, 'half');
  const bl = beat('sunlight-blanks').lines.map((l) => l[0].blanks);
  const E0 = Math.sqrt(2000 / (c * eps0)); // ~868 V/m
  near(bl[0].e.answer.value, E0, 0.01);
  near(E0, 868, 1);
  near(bl[1].b.answer.value, (E0 / c) * 1e6, 1e-6); // ~2.9 uT
  near(bl[2].p.answer.value, (1000 / c) * 1e6, 1e-6); // ~3.34 uPa
});

test('workouts: keys re-derived by hand', () => {
  // 0.5 * c * eps0 * 500^2 = 331.8 W/m^2
  near(beat('intensity-workout').answer.value, 0.5 * c * eps0 * 250000, 1e-6);
  near(beat('intensity-workout').answer.value, 331.8, 0.1);
  // 2 * 1360 / c * 800 m^2 = 7.258e-3 N = 7.258 mN
  near(beat('sail-workout').answer.value, ((2 * 1360) / c) * 800 * 1e3, 1e-9);
  near(beat('sail-workout').answer.value, 7.258, 0.002);
  assert.equal(beat('malus-derivation').answer.type, 'proof');
  for (const id of ['intensity-workout', 'sail-workout']) {
    const g = beat(id).generate(rng(7));
    assert.ok(g.answer.value > 0 && g.solution.length >= 3);
  }
  const g = beat('intensity-workout').generate(rng(3));
  near(g.answer.value, 0.5 * c * eps0 * g.data.E0 ** 2, 1e-6);
});

test('exactly one explain, every mcq option explained', () => {
  assert.equal(lecture.beats.filter((b) => b.kind === 'explain').length, 1);
  for (const b of lecture.beats.filter((x) => x.kind === 'try' && x.choices)) for (const ch of b.choices) assert.ok(ch.why, `${b.id}/${ch.id}`);
});
