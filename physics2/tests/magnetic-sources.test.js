import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/magnetic-sources.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';
import { spoken } from '../../lectern/tts/speech.mjs';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);
const MU0 = 4e-7 * Math.PI;
const Bwire = (I, r) => (2e-7 * I) / r; // mu0 / 2pi = 2e-7

test('carried quizzes: keys re-derived by hand', () => {
  // B ~ 1/r: 3 cm -> 6 cm halves it
  near(beat('twice-distance').answer.value, 0.5, 1e-12);
  assert.equal(check(beat('twice-distance').answer, '1/2').ok, true);
  assert.equal(check(beat('twice-distance').answer, '0.25').ok, false);
  // current out of the page, P to the right: counterclockwise -> up
  assert.equal(beat('wire-dir').answer.value, 'up');
  assert.equal(beat('parallel').answer.value, 'attract');
  // n: 2500 -> 1250 per meter, B halves
  assert.equal(beat('stretch').answer.value, 'halves');
});

test('new tries: ratio, superposition, enclosed current, ranking, force scaling', () => {
  assert.equal(beat('triple-double').answer.value, 'x15'); // 3 / 2
  assert.equal(beat('midpoint').answer.value, 'double'); // equal fields, same direction between opposite currents
  assert.equal(beat('enclosed').answer.value, 'i2'); // 5 - 3
  // nI: A 200/0.1*1 = 2000, B 400/0.4*2 = 2000, C 100/0.05*3 = 6000
  assert.equal(beat('rank-solenoids').answer.value, 'c-ab');
  assert.equal(beat('force-ratio').answer.value, 'f2'); // 2*2/2
});

test('blanks: loop centre field', () => {
  const v = beat('formulas').lines[3][0].blanks.v.answer;
  near(v.value, ((MU0 * 4) / (2 * 0.05)) * 1e6, 1e-9); // 50.27 uT
  near(v.value, 50.27, 0.01);
});

test('two-wire workout: fixed and generated variants', () => {
  const w = beat('two-wire-workout');
  // 8 A and 3 A opposite, 4 cm apart: r = 0.02 m, 80 + 30 uT
  near(w.answer.value, 110, 1e-9);
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const v = w.generate(rng(seed));
    const { I1, I2, d, same } = v.data;
    const r = d / 200;
    const hand = (same ? Math.abs(Bwire(I1, r) - Bwire(I2, r)) : Bwire(I1, r) + Bwire(I2, r)) * 1e6;
    near(v.answer.value, hand, 1e-9, `seed ${seed}`);
    assert.ok(v.answer.value > 0);
    assert.equal(check(v.answer, String(hand * 1.005)).ok, true);
    assert.deepEqual(w.generate(rng(seed)).answer, v.answer);
  }
});

test('solenoid workout: 600 turns, 25 cm, 1.5 A', () => {
  near(beat('solenoid-workout').answer.value, MU0 * (600 / 0.25) * 1.5 * 1e3, 1e-9); // 4.52 mT
});

test('narration: every say speaks cleanly', () => {
  for (const b of lecture.beats) {
    for (const say of [b.say, ...(b.steps ?? []).map((st) => st.say)].filter(Boolean)) {
      const warnings = [];
      const text = spoken(say, { warn: (m) => warnings.push(m) });
      assert.deepEqual(warnings, [], `${b.id}: ${say}`);
      assert.ok(!/[$<>{}]/.test(text), `${b.id}: ${text}`);
    }
  }
});

test('structure: one explain, choice whys, unique ids', () => {
  const ids = lecture.beats.map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(lecture.beats.filter((b) => b.kind === 'explain').length, 1);
  for (const b of lecture.beats.filter((x) => x.kind === 'try')) {
    for (const c of b.choices ?? []) assert.ok(c.why, `${b.id}.${c.id}`);
    assert.equal(check(b.answer, b.answer.value).ok, true, b.id);
  }
});
