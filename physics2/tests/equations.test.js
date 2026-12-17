import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/equations.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';
import { spoken } from '../../lectern/tts/speech.mjs';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);
const k = 8.98755e9;
const eps0 = 8.854188e-12;

test('carried quizzes', () => {
  assert.equal(beat('gauss').answer.value, 'flux');
  assert.equal(beat('faraday').answer.value, 'faraday');
  // E ∝ 1/r²: 1/4 ; V ∝ 1/r: 1/2
  assert.equal(beat('e-vs-v').answer.value, 'ev');
  assert.match(beat('e-vs-v').choices[0].label, /1\/4.*1\/2/);
  // R ∝ L/D²: 2/4
  near(beat('wire-scale').answer.value, 0.5, 1e-12);
  assert.equal(check(beat('wire-scale').answer, '0.5').ok, true);
  for (const id of ['gauss', 'faraday', 'e-vs-v']) for (const c of beat(id).choices) assert.ok(c.why);
});

test('new tries', () => {
  assert.equal(beat('wire-distance').answer.value, 'third');
  assert.match(beat('wire-distance').choices[0].label, /1\/3/);
  assert.equal(beat('cap-gap').answer.value, 'double');
  assert.match(beat('cap-gap').choices[0].label, /2/);
  assert.equal(beat('photon-half').answer.value, 'two');
  assert.match(beat('photon-half').choices[0].label, /2/);
  assert.equal(beat('decay-four').answer.value, 'sixteenth');
  assert.match(beat('decay-four').choices[0].label, /1\/16/);
  assert.equal(beat('units-ev').answer.value, 'ev');
});

test('blanks: 2·3 = 6, 1/9, 3', () => {
  const [a, b, c] = beat('scaling-blanks').lines.map((l) => Object.values(l[0].blanks)[0].answer.value);
  near(a, 6, 1e-9);
  near(b, 1 / 9, 1e-9);
  near(c, 3, 1e-9);
});

test('workouts re-derived by hand', () => {
  // 2 μC, 5 μC at 0.1 m: k·1e-11/0.01 = 8.99 N
  near(beat('coulomb-workout').answer.value, (k * 2e-6 * 5e-6) / 0.01, 1e-9);
  assert.equal(check(beat('coulomb-workout').answer, '8.99').ok, true);
  // 100 cm² = 0.01 m², 2 mm: eps0·0.01/0.002 = 44.3 pF
  near(beat('cap-workout').answer.value, (eps0 * 0.01) / 0.002 * 1e12, 1e-9);
  assert.equal(check(beat('cap-workout').answer, '44.3').ok, true);
});

test('generators stay self-consistent', () => {
  const r = rng(3);
  for (let i = 0; i < 20; i++) {
    const g = beat('coulomb-workout').generate(r);
    const { q1, q2, rcm } = g.data;
    near(g.answer.value, (k * q1 * q2 * 1e-12) / (rcm / 100) ** 2, 1e-9 * g.answer.value);
    const h = beat('cap-workout').generate(r);
    near(h.answer.value, ((eps0 * h.data.Acm2 * 1e-4) / (h.data.dmm * 1e-3)) * 1e12, 1e-9 * h.answer.value);
  }
});

test('the rest of the sheet: every unit after the core eight is on a slide, and the narration speaks cleanly', () => {
  const sheet = ['sheet-circuits', 'sheet-light-quantum'].map(beat);
  for (const b of sheet) {
    assert.ok(b && !b.kind && b.steps.length >= 2, `${b?.id}: scene beat`);
    for (const st of b.steps) {
      const warn = [];
      const text = spoken(st.say, { pauses: 'fish', warn: (m) => warn.push(m) });
      assert.deepEqual(warn, [], `${b.id}: ${st.say}`);
      assert.ok(!/[$<>{}]/.test(text), `${b.id}: markup left in "${text}"`);
    }
  }
  // the sheet comes before the scaling practice that uses it
  const ids = lecture.beats.map((b) => b.id);
  assert.ok(ids.indexOf('sheet-light-quantum') < ids.indexOf('wire-distance'));
});

test('one explain, goals present', () => {
  assert.equal(lecture.beats.filter((b) => b.kind === 'explain').length, 1);
  assert.ok(lecture.goals.length >= 3);
});
