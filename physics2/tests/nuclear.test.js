import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/nuclear.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';
import { spoken } from '../../lectern/tts/speech.mjs';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);
const MH = 1.00782503;
const MN = 1.00866492;
const UMEV = 931.494;

test('carried quizzes: keys re-derived by hand', () => {
  // Ra-226 alpha: Z 88 - 2, A 226 - 4
  assert.deepEqual(beat('alpha-daughter').answer.value, ['86', '222']);
  assert.equal(check(beat('alpha-daughter').answer, '(86, 222)').ok, true);
  assert.equal(check(beat('alpha-daughter').answer, '(90, 230)').ok, false);
  // (1/2)^3 = 1/8
  assert.equal(beat('three-half-lives').answer.value, 'eighth');
  assert.equal(beat('why-energy').answer.value, 'tighter');
  // Th-234 beta-minus: Z 91, N 143 -> square 1
  const b = beat('beta-daughter');
  assert.equal(b.answer.value, 'sq1');
  assert.match(b.choices.find((c) => c.id === 'sq1').label, /Z = 91.*N = 143/);
});

test('new tries: ranking, trap, direction, ratio', () => {
  // B/A by hand from masses: Fe-56 ~8.79 > U-235 ~7.59 > He-4 ~7.07
  const ba = (Z, A, M) => ((Z * MH + (A - Z) * MN - M) * UMEV) / A;
  const vals = { 'He-4': ba(2, 4, 4.00260325), 'Fe-56': ba(26, 56, 55.9349375), 'U-235': ba(92, 235, 235.0439299) };
  const order = Object.keys(vals).sort((a, b) => vals[b] - vals[a]).join();
  assert.equal(order, 'Fe-56,U-235,He-4');
  assert.equal(beat('rank-ba').answer.value, 'fe-u-he');
  assert.equal(beat('fuse-iron').answer.value, 'no');
  assert.equal(beat('beta-plus').answer.value, 'down-right');
  // R = (ln2 / T) N: ratio 6 / 2 = 3
  assert.equal(beat('activity-ratio').answer.value, 'three');
});

test('blanks: decay equations balance', () => {
  const lines = beat('decay-equations').lines.map((l) => l[0].blanks);
  assert.equal(lines[0].a1.answer.value, 222);
  assert.equal(lines[0].z1.answer.value, 86);
  assert.equal(lines[1].z2.answer.value, 7);
  assert.equal(lines[1].e.answer.value, -1);
  assert.equal(lines[2].na.answer.value, (238 - 206) / 4);
  assert.equal(lines[3].nb.answer.value, 82 - 92 + 2 * 8);
});

test('binding-energy workout: O-16 and generated variants', () => {
  const w = beat('binding-workout');
  near(w.answer.value, (8 * MH + 8 * MN - 15.99491462) * UMEV, 1e-9);
  near(w.answer.value, 127.6, 0.1);
  for (const seed of [1, 2, 3, 4, 5]) {
    const v = w.generate(rng(seed));
    const { Z, A, mass } = v.data;
    near(v.answer.value, (Z * MH + (A - Z) * MN - mass) * UMEV, 1e-9, `seed ${seed}`);
    assert.equal(check(v.answer, String(v.answer.value * 1.005)).ok, true);
  }
});

test('activity workout: R0 (1/2)^(t/T)', () => {
  const w = beat('activity-workout');
  near(w.answer.value, 800 / (4 * Math.SQRT2), 1e-9);
  for (const seed of [1, 2, 3, 4, 5]) {
    const v = w.generate(rng(seed));
    const { R0, T, t } = v.data;
    assert.ok(t % T !== 0 && t > T, `seed ${seed}: non-trivial number of half-lives`);
    near(v.answer.value, R0 * Math.exp((-Math.LN2 * t) / T), 1e-9, `seed ${seed}`);
  }
});

test('carbon workout: t = 5730 log2(1/f)', () => {
  const w = beat('carbon-workout');
  near(w.answer.value, (5730 * Math.log(1 / 0.3)) / Math.LN2, 1e-6);
  near(w.answer.value, 9953, 1);
  for (const seed of [1, 2, 3]) {
    const v = w.generate(rng(seed));
    near(v.answer.value, (5730 * Math.log(100 / v.data.p)) / Math.LN2, 1e-6);
  }
});

test('structure: narration speaks, specs accept their keys, one explain', () => {
  for (const b of lecture.beats) {
    const says = b.kind ? [b.say] : b.steps.map((s) => s.say);
    for (const say of says) {
      const warn = [];
      const text = spoken(say, { pauses: 'fish', warn: (m) => warn.push(m) });
      assert.deepEqual(warn, [], `${b.id}: ${say}`);
      assert.ok(!/[$<>{}]/.test(text), `${b.id}: markup left in "${text}"`);
    }
    if (!b.kind) assert.ok(b.steps.length >= 1 && b.steps.length <= 5, `${b.id}: 1-5 steps`);
    if (b.answer?.type === 'number') assert.equal(check(b.answer, String(b.answer.value)).ok, true, b.id);
    if (b.answer?.type === 'choice') for (const c of b.choices) assert.ok(c.why, `${b.id}/${c.id}: why`);
  }
  assert.equal(lecture.beats.filter((b) => b.kind === 'explain').length, 1);
});
