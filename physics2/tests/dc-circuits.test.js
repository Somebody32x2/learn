import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/dc-circuits.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';
import { spoken } from '../../lectern/tts/speech.mjs';
import { twoLoopCramer, bulbPair, twoLoop } from '../model/circuits.js';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);

/** Hand solution of the two-loop layout by elimination (independent of the model). */
function handTwoLoop({ emf1, emf2, R1, R2, R3 }) {
  // (R1+R3) I1 + R3 I2 = emf1 ; R3 I1 + (R2+R3) I2 = emf2
  const a = R1 + R3, b = R3, c = R2 + R3;
  const I2 = (emf2 - (b / a) * emf1) / (c - (b * b) / a);
  const I1 = (emf1 - b * I2) / a;
  return { I1, I2, I3: I1 + I2 };
}
/** Hand ladder: current through R4. */
function handLadder({ emf, R1, R2, R3, R4 }) {
  const Rp = 1 / (1 / (R2 + R3) + 1 / R4);
  const I = emf / (R1 + Rp);
  return { Rp, Req: R1 + Rp, I, I4: (emf - I * R1) / R4 };
}

test('carried quizzes', () => {
  // A carries all of I = 12/18 A; B, C half each -> A brightest
  assert.equal(beat('brightest').answer.value, 'bulbA');
  // open: 24 ohm, P_A = P_B = 3 W; closed: P_A = 16/3 W up, P_B = 4/3 W down
  assert.equal(beat('close-switch').answer.value, 'a-up-b-down');
  near(beat('i3').answer.value, 3, 1e-9);
  near(handTwoLoop({ emf1: 24, emf2: 9, R1: 3, R2: 3, R3: 4 }).I3, beat('i3').answer.value, 1e-9);
  assert.equal(check(beat('i3').answer, '3.02').ok, true);
  assert.equal(check(beat('i3').answer, '3.2').ok, false);
  assert.equal(beat('meters').answer.value, 'series');
});

test('new tries', () => {
  assert.equal(beat('add-parallel').answer.value, 'same');
  // series I = 2/3: 6 ohm 8/3 W, 12 ohm 16/3 W; parallel 24 W vs 12 W
  assert.equal(beat('unequal-bulbs').answer.value, 'twelve-six');
  // 4 || 12 = 48 / 16 = 3
  assert.equal(beat('parallel-smaller').answer.value, 'r3');
  assert.equal(beat('negative-current').answer.value, 'flip');
  assert.equal(beat('voltmeter-series').answer.value, 'dark-12');
});

test('blanks: ladder 24 V, 2, 6, 6, 4 ohm', () => {
  const vals = Object.fromEntries(beat('ladder-blanks').lines.flat().filter((p) => typeof p === 'object').map((p) => [p.id, p.answer.value]));
  const h = handLadder({ emf: 24, R1: 2, R2: 6, R3: 6, R4: 4 });
  near(vals.r23, 12, 1e-9);
  near(vals.r234, h.Rp, 1e-9);
  near(vals.req, h.Req, 1e-9);
  near(vals.i, h.I, 1e-9);
  near(vals.i, 4.8, 1e-9);
});

test('workouts: fixed keys and generated variants', () => {
  near(beat('ladder-workout').answer.value, 2, 1e-9);
  near(beat('two-loop-workout').answer.value, 2.625, 1e-9);
  for (const seed of [1, 2, 3, 4, 5]) {
    for (const id of ['ladder-workout', 'two-loop-workout']) {
      const v = beat(id).generate(rng(seed));
      assert.deepEqual(beat(id).generate(rng(seed)).answer, v.answer);
      const nums = [...v.prompt.matchAll(/= (\d+)\\ /g)].map((m) => Number(m[1]));
      const hand = id === 'ladder-workout'
        ? handLadder({ emf: nums[0], R1: nums[1], R2: nums[2], R3: nums[3], R4: nums[4] }).I4
        : handTwoLoop({ emf1: nums[0], R1: nums[1], emf2: nums[2], R2: nums[3], R3: nums[4] }).I3;
      near(v.answer.value, hand, 1e-9, `${id} seed ${seed}`);
      assert.equal(check(v.answer, String(hand)).ok, true);
    }
  }
});

test('model: twoLoopCramer and bulbPair', () => {
  const c = twoLoopCramer();
  assert.deepEqual([c.a, c.b, c.c, c.D, c.N1, c.N2], [5, 3, 6, 21, 63, -21]);
  near(c.I1, 3, 1e-12);
  near(c.I2, -1, 1e-12);
  near(c.I3, twoLoop().I3, 1e-12);
  const p = bulbPair(12, 6, 12);
  near(p.series.A, 8 / 3, 1e-12);
  near(p.series.B, 16 / 3, 1e-12);
  near(p.parallel.A, 24, 1e-12);
});

test('narration speaks cleanly', () => {
  const says = lecture.beats.flatMap((b) => (b.steps ? b.steps.map((s) => s.say) : [b.say]));
  for (const say of says) {
    const warn = [];
    const text = spoken(say, { pauses: 'fish', warn: (m) => warn.push(m) });
    assert.deepEqual(warn, [], say);
    assert.ok(!/[$<>{}]/.test(text), text);
  }
});

test('negative-current options follow the model', () => {
  // 24 V, 9 V, 3, 3, 4 ohm: I2 = (7*9 - 4*24)/33 = -1 A
  const b = lecture.beats.find((x) => x.id === 'negative-current');
  assert.match(b.choices.find((c) => c.id === 'flip').label, /1\\,\\text\{A\} flowing down through the 9\\,\\text\{V\} battery/);
});

test('two-loop workout: the check line agrees for every variant', () => {
  const w = beat('two-loop-workout');
  for (const v of [w, ...[1, 2, 3, 4, 5, 6, 7, 8].map((seed) => w.generate(rng(seed)))]) {
    const chk = v.solution.at(-1);
    const vals = [...chk.matchAll(/= (-?[\d.]+)\\,\\text\{V\}/g)].map((m) => Number(m[1]));
    assert.equal(vals.length, 2, chk);
    near(vals[0], vals[1], 0.02 * Math.max(1, Math.abs(vals[0])), 'top junction two ways');
    assert.equal(v.hints.length, 3);
  }
});
