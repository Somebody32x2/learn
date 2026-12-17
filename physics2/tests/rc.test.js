import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/rc.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';
import { spoken } from '../../lectern/tts/speech.mjs';
import { rcHalfTime, rcEnergy } from '../model/circuits.js';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);

test('carried quizzes: keys re-derived by hand', () => {
  // 2.0 kOhm x 50 uF = 0.1 s
  near(beat('tau').answer.value, 0.1, 1e-12);
  assert.equal(beat('t0').answer.value, 'wire');
  // 1 - e^-2 = 0.8647
  near(beat('two-tau').answer.value, 86.466, 0.01);
  assert.equal(check(beat('two-tau').answer, '86.5').ok, true);
  assert.equal(check(beat('two-tau').answer, '126').ok, false);
  // charged C is a break: R3 carries nothing; I = 12 / (2 + 4) = 2 A elsewhere
  assert.equal(beat('no-current').answer.value, 'R3');
  assert.match(beat('no-current').choices.find((c) => c.id === 'R1').why, /\$2\\ \\text\{A\}\$/);
  assert.match(beat('no-current').solution[2], /8\\ \\text\{V\}/);
});

test('new tries and blanks', () => {
  assert.equal(beat('double-r').answer.value, 'tau2-i-half');
  // tau: a 0.2 s, b 0.3 s, c 0.25 s
  assert.equal(beat('rank-tau').answer.value, 'bca');
  assert.equal(beat('discharge-direction').answer.value, 'reverse');
  assert.equal(beat('heat-trap').answer.value, 'same');
  // 5 kOhm x 200 uF = 1 s; 10 e^-1 = 3.679; 10 e^-3 = 0.4979
  const tex = beat('discharge-blanks').lines.map((l) => l[0].blanks);
  near(tex[0].t.answer.value, 1, 1e-12);
  near(tex[1].v1.answer.value, 3.6788, 1e-4);
  near(tex[2].v3.answer.value, 0.49787, 1e-5);
});

test('workouts: keys re-derived by hand', () => {
  // 3 kOhm x 220 uF = 0.66 s; t = 0.99 s = 1.5 tau; 9 (1 - e^-1.5) = 6.9918 V
  const cw = beat('charging-workout');
  near(cw.answer.value, 9 * (1 - Math.exp(-1.5)), 1e-9);
  for (const seed of [1, 2, 3, 4, 5]) {
    const v = cw.generate(rng(seed));
    const { Rk, Cu, emf, tms } = v.data;
    near(v.answer.value, emf * (1 - Math.exp(-tms / (Rk * Cu))), 1e-9, `seed ${seed}`);
    assert.equal(check(v.answer, String(v.answer.value * 1.005)).ok, true);
    assert.deepEqual(cw.generate(rng(seed)).answer, v.answer);
  }
  // heat = 1/2 (470e-6)(144) = 33.84 mJ
  near(beat('energy-workout').answer.value, 33.84, 1e-9);
  assert.equal(beat('half-life-derivation').answer.type, 'proof');
});

test('model additions', () => {
  near(rcHalfTime(1e4, 220e-6), 2.2 * Math.log(2), 1e-12);
  const e = rcEnergy(100e-6, 12);
  near(e.battery, 0.0144, 1e-12);
  near(e.stored, 0.0072, 1e-12);
  near(e.heat, 0.0072, 1e-12);
});

test('narration speaks cleanly; number keys accept themselves', () => {
  for (const b of lecture.beats) {
    for (const say of [b.say, ...(b.steps ?? []).map((st) => st.say)].filter(Boolean)) {
      const warn = [];
      const text = spoken(say, { pauses: 'fish', warn: (m) => warn.push(m) });
      assert.deepEqual(warn, [], `${b.id}: ${say}`);
      assert.ok(!/[$<>{}]/.test(text), `${b.id}: ${text}`);
    }
    if (b.answer?.type === 'number') assert.equal(check(b.answer, String(b.answer.value)).ok, true, b.id);
    if (b.answer?.type === 'choice') assert.ok(b.choices.every((c) => c.why), `${b.id}: every choice needs a why`);
  }
});

test('charging workout: progressive hints carry the variant\'s numbers', () => {
  const w = beat('charging-workout');
  for (const v of [w, ...[1, 2, 3, 4, 5].map((seed) => w.generate(rng(seed)))]) {
    const { Rk, Cu } = v.data;
    assert.equal(v.hints.length, 3);
    // kΩ × μF = ms
    assert.ok(v.hints[2].includes(`${Number((Rk * Cu).toPrecision(4))}\\ \\text{ms}`), v.hints[2]);
  }
});
