import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/magnetic-force.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';
import { spotSeparation, M_ALPHA, M_DEUTERON, AMU, E_CHARGE } from '../model/magnetism.js';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, rel = 2e-3) => assert.ok(Math.abs(a - b) <= rel * Math.abs(b), `expected ${b}, got ${a}`);
const e = 1.602e-19;
const u = 1.661e-27;
const mp = 1.673e-27;

test('carried quizzes', () => {
  // electron moving left, B into the page: a positive charge would be pushed down (v x B = (-x) x (+z) = +y, screen down); flip: up
  assert.equal(beat('electron-dir').answer.value, 'up');
  // r = mv/(qB) is linear in v
  assert.equal(check(beat('radius-double-v').answer, '2').ok, true);
  assert.equal(check(beat('radius-double-v').answer, '4').ok, false);
  // T = 2 pi m / (qB): no v
  assert.equal(beat('period-double-v').answer.value, 'same');
  assert.equal(beat('no-work').answer.value, 'nothing');
});

test('new tries: direction, ratio, ranking, torque', () => {
  // proton up, B right: (-y) x (+x) = +z (into the page)
  assert.equal(beat('along-b').answer.value, 'in');
  // current right, B out of the page: (+x) x (-z) = +y (screen down)
  assert.equal(beat('wire-dir').answer.value, 'down');
  assert.equal(beat('double-b').answer.value, 'both-halve');
  // m/|q|: alpha 2 mp, proton mp, electron mp/1836
  assert.equal(beat('rank-radius').answer.value, 'alpha>proton>electron');
  assert.equal(beat('torque-angle').answer.value, 'parallel');
  // F = ILB sin 40 = 4 * 1.5 * 0.08 * 0.6428 = 0.3085 N
  near(beat('wire-angle').answer.value, 4 * 1.5 * 0.08 * Math.sin((40 * Math.PI) / 180) * 1000);
});

test('blanks: proton radius', () => {
  const b = beat('circle-blanks');
  const rp = b.lines[3][0].blanks.rp.answer;
  near(rp.value, ((mp * 1e6) / (e * 0.5)) * 100); // 2.09 cm
  assert.equal(check(rp, '2.09').ok, true);
});

test('workouts: fixed problems by hand', () => {
  // alpha, 2e6 m/s, 0.8 T: r = m v / (2e B)
  near(beat('cyclotron-radius').answer.value, ((M_ALPHA * 2e6) / (2 * e * 0.8)) * 100);
  // deuteron, 1.2 T: T = 2 pi m / (e B), in ns
  near(beat('cyclotron-period').answer.value, ((2 * Math.PI * M_DEUTERON) / (e * 1.2)) * 1e9);
  // C-12 / C-14, 1e5 m/s, 0.25 T: 2 (r14 - r12) = 2 * 2u v / (eB), in mm
  near(beat('spectrometer-workout').answer.value, ((2 * 2 * u * 1e5) / (e * 0.25)) * 1e3);
  // 50 * 2 A * 20 cm^2 * 0.3 T * sin 30 = 0.03 N m = 30 mN m
  near(beat('torque-workout').answer.value, 30);
});

test('generated workouts self-check and are deterministic', () => {
  for (const id of ['cyclotron-radius', 'cyclotron-period', 'spectrometer-workout', 'torque-workout']) {
    for (const seed of [1, 2, 3, 4, 5]) {
      const a = beat(id).generate(rng(seed));
      const b = beat(id).generate(rng(seed));
      assert.deepEqual(a.answer, b.answer);
      assert.ok(a.answer.value > 0 && Number.isFinite(a.answer.value));
      assert.equal(check(a.answer, String(a.answer.value)).ok, true);
      assert.equal(check(a.answer, String(a.answer.value * 1.1)).ok, false);
    }
  }
});

test('model: spotSeparation', () => {
  near(spotSeparation(12 * AMU, 14 * AMU, 1e5, E_CHARGE, 0.25), (2 * 2 * u * 1e5) / (e * 0.25));
  assert.equal(spotSeparation(AMU, AMU, 1e5, E_CHARGE, 1), 0);
});

test('every interlude kind the course asks for is present', () => {
  const kinds = lecture.beats.map((b) => b.kind ?? 'scene');
  assert.equal(kinds.filter((k) => k === 'explain').length, 1);
  assert.ok(kinds.filter((k) => k === 'workout').length >= 3);
  assert.ok(kinds.includes('blanks'));
});

test('narration: spoken math everywhere, no markup left', async () => {
  const { spoken } = await import('../../lectern/tts/speech.mjs');
  const says = lecture.beats.flatMap((b) => (b.steps ? b.steps.map((s) => s.say) : [b.say]));
  for (const say of says) {
    const re = /\$((?:[^$\\]|\\.)+)\$(\{[^}]*\})?/g;
    for (let m; (m = re.exec(say)); ) assert.ok(m[2], `unspoken math in "${say}"`);
    assert.ok(!say.replace(re, '').includes('$'), `stray $ in "${say}"`);
    const warn = [];
    const text = spoken(say, { pauses: 'fish', warn: (w) => warn.push(w) });
    assert.deepEqual(warn, [], say);
    assert.ok(!/[$<>{}]/.test(text), text);
  }
});
