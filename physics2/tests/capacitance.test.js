import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/capacitance.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';
import { spoken } from '../../lectern/tts/speech.mjs';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);
const E0 = 8.85e-12;

test('carried quizzes: keys re-derived by hand', () => {
  // U = CV^2/2: doubling V multiplies U by 4
  assert.equal(beat('double-v').answer.value, 4);
  // isolated: Q fixed, C halves, V = Q/C doubles
  assert.equal(beat('isolated-pull').answer.value, 'doubles');
  // C = eps0 A / d = 8.85e-12 * 0.01 / 0.001 = 88.5 pF
  near(beat('plate-c').answer.value, 88.5, 1e-9);
  assert.equal(check(beat('plate-c').answer, '89').ok, true);
  assert.equal(check(beat('plate-c').answer, '885').ok, false);
  // C2 || C3 = 6 uF, with 2 uF in series: 1.5 uF, Q1 = 18 uC = Q2 (12) + Q3 (6)
  assert.equal(beat('most-charge').answer.value, 'c1');
  assert.match(beat('most-charge').choices.find((c) => c.id === 'c1').why, /18/);
});

test('new tries: trap, direction, ratio, ranking', () => {
  assert.equal(beat('gap-field').answer.value, 'gap');
  // connected: V fixed, C halves, U = CV^2/2 halves
  assert.equal(beat('battery-pull-energy').answer.value, 'half');
  // connected dielectric: Q = kappa C0 V, factor 3
  assert.equal(beat('dielectric-connected').answer.value, 'triples');
  // series 2 and 6 uF on 12 V: Q = 18 uC, V = 9 and 3: the 2 uF one
  assert.equal(beat('series-voltage').answer.value, 'small');
  assert.match(beat('series-voltage').choices[0].why, /9\\ \\text\{V\}.*3\\ \\text\{V\}/);
  // 1/(1/4 + 1/12) = 3
  assert.equal(beat('series-ceq').answer.value, 'three');
  assert.match(beat('series-ceq').choices.find((c) => c.id === 'three').label, /\$3\\/);
});

test('blanks: 3 and 6 uF on 12 V', () => {
  const b = beat('pair-blanks').lines.map((l) => l[0].blanks);
  assert.equal(b[0].cp.answer.value, 9);
  assert.equal(b[1].cs.answer.value, 2);
  assert.equal(b[2].q.answer.value, 24);
  assert.equal(b[3].v1.answer.value, 8);
  assert.equal(b[3].v2.answer.value, 4);
});

test('plate workout: default and generated variants', () => {
  const w = beat('plate-workout');
  // 150 cm^2, 0.5 mm, 12 V: C = 8.85e-12 * 0.015 / 5e-4 = 265.5 pF, U = C V^2 / 2 = 19.12 nJ
  near(w.answer.value, 0.5 * ((E0 * 0.015) / 5e-4) * 144 * 1e9, 1e-9);
  near(w.answer.value, 19.12, 0.01);
  for (const seed of [1, 2, 3, 4, 5]) {
    const v = w.generate(rng(seed));
    const { Acm2, dmm, V } = v.data;
    near(v.answer.value, 0.5 * ((E0 * Acm2 * 1e-4) / (dmm * 1e-3)) * V * V * 1e9, 1e-9, `seed ${seed}`);
    assert.equal(check(v.answer, String(v.answer.value * 1.01)).ok, true);
    assert.deepEqual(w.generate(rng(seed)).data, v.data);
  }
});

test('network workout: default and generated variants', () => {
  const w = beat('network-workout');
  const q3 = ({ c1, c2, c3, emf }) => {
    const c23 = c2 + c3;
    const ceq = (c1 * c23) / (c1 + c23);
    return (c3 * (ceq * emf)) / c23; // uC
  };
  // 6 uF in series with 3 uF: 2 uF, Q1 = 24 uC, V23 = 8 V, Q3 = 16 uC
  near(w.answer.value, 16, 1e-9);
  for (const seed of [1, 2, 3, 4, 5]) {
    const v = w.generate(rng(seed));
    near(v.answer.value, q3(v.data), 1e-9, `seed ${seed}`);
    assert.equal(check(v.answer, String(v.answer.value)).ok, true);
  }
});

test('written checks: one derivation, exactly one explain near the end', () => {
  assert.equal(beat('derive-energy').answer.type, 'proof');
  const ex = lecture.beats.filter((b) => b.kind === 'explain');
  assert.equal(ex.length, 1);
  assert.equal(lecture.beats.at(-1).kind, 'explain');
  assert.ok(ex[0].points.length >= 3 && ex[0].points.length <= 5);
});

test('narration speaks cleanly', () => {
  for (const b of lecture.beats) {
    for (const st of b.steps ?? [{ say: b.say }]) {
      if (!st.say) continue;
      const text = spoken(st.say, { warn: (m) => assert.fail(`${b.id}: ${m}`) });
      assert.ok(!/[$<>{}[\]]/.test(text), `${b.id}: ${text}`);
    }
  }
});

test('workout hints end with the variant\'s intermediate numbers', () => {
  // 6 uF in series with (1 + 2) uF: Ceq = 2 uF, Q1 = 24 uC
  const n = beat('network-workout');
  assert.match(n.hints[2], /C_\{\\text\{eq\}\} = 2\\ \\mu/);
  assert.match(n.hints[2], /Q_1 = 24\\ \\mu/);
  // 150 cm^2, 0.5 mm: C = 265.5 pF
  assert.match(beat('plate-workout').hints[2], /26[56]\\ \\text\{pF\}/);
});
