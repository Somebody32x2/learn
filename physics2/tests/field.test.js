import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/field.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';
import { spoken } from '../../lectern/tts/speech.mjs';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);
const k = 8.99e9;
const e = 1.602e-19;
const me = 9.109e-31;

test('carried quizzes: keys re-derived by hand', () => {
  // above the midpoint of +q (left) and -q (right): vertical parts cancel, points right
  assert.equal(beat('dipole-direction').answer.value, 'right');
  // 900 N/C at 2 m → divided by 9 at 6 m
  near(beat('triple-distance').answer.value, 100, 1e-9);
  assert.equal(check(beat('triple-distance').answer, '100').ok, true);
  // +q, +4q: d - x = 2x → x = d/3 → B
  assert.equal(beat('zero-point').answer.value, 'z1');
  // electron, E down → force up, parabola
  assert.equal(beat('electron-plates').answer.value, 'up');
});

test('lab-zero: +4 nC at -2, +1 nC at 2 → x = 2/3', () => {
  near(beat('lab-zero').task.solution.values.px, 2 / 3, 1e-3);
});

test('new tries', () => {
  assert.equal(beat('test-charge').answer.value, 'same');
  assert.equal(beat('lines-cross').answer.value, 'one-dir');
  assert.equal(beat('half-speed').answer.value, 'four');
  assert.equal(beat('proton-plates').answer.value, 'opp-less');
});

test('force blanks: 3 µC and an electron in 5000 N/C', () => {
  const [[a], [b]] = beat('force-blanks').lines;
  near(a.blanks.a.answer.value, 0.015, 1e-9);
  near(b.blanks.b.answer.value, -e * 5000 * 1e16, 1e-9);
});

test('point-field workout: 5 nC at 4 cm, and variants', () => {
  const w = beat('point-workout');
  near(w.answer.value, (k * 5e-9) / 0.04 ** 2 / 1000, 1e-9);
  for (let seed = 1; seed <= 20; seed++) {
    const v = w.generate(rng(seed));
    const { qn, rcm } = v.data;
    near(v.answer.value, (k * qn * 1e-9) / (rcm / 100) ** 2 / 1000, 1e-9 * v.answer.value);
    assert.equal(check(v.answer, String(v.answer.value)).ok, true);
  }
});

test('deflection workout: 300 V, 2 cm, 5 cm, 2.5e7 m/s, and variants', () => {
  const y = (V, v0) => 0.5 * ((e * V) / 0.02 / me) * (0.05 / v0) ** 2 * 1000;
  const w = beat('deflect-workout');
  near(w.answer.value, y(300, 2.5e7), 1e-9);
  near(w.answer.value, 5.28, 0.01);
  for (let seed = 1; seed <= 20; seed++) {
    const v = w.generate(rng(seed));
    near(v.answer.value, y(v.data.V, v.data.v7 * 1e7), 1e-9 * v.answer.value);
  }
});

test('deflection variants all clear the plates; half speed would hit them', () => {
  const y = (V, v0) => 0.5 * ((e * V) / 0.02 / me) * (0.05 / v0) ** 2;
  for (let seed = 1; seed <= 60; seed++) {
    const v = beat('deflect-workout').generate(rng(seed));
    assert.ok(v.data.y < 0.01, `seed ${seed}: y = ${v.data.y} m reaches a plate 1 cm away`);
    assert.equal(v.hints.length, 3);
  }
  // 300 V at 1.25e7 m/s: 21.1 mm > 10 mm, and the solution says so
  assert.ok(y(300, 1.25e7) > 0.01);
  assert.match(beat('half-speed').solution.at(-1), /21\.1/);
});

test('lab-zero example: two +4 nC at x = ±2 m, P at (0, 1.5) → 6.9 N/C up', () => {
  const up = 2 * ((k * 4e-9) / 6.25) * (1.5 / 2.5);
  assert.match(beat('lab-zero').example.steps[1].note, new RegExp(up.toFixed(1).replace('.', '\\.')));
});

test('narration speaks cleanly', () => {
  for (const b of lecture.beats) {
    for (const say of [b.say, ...(b.steps ?? []).map((s) => s.say)].filter(Boolean)) {
      const warn = [];
      const text = spoken(say, { pauses: 'fish', warn: (m) => warn.push(m) });
      assert.deepEqual(warn, [], `${b.id}: ${say}`);
      assert.ok(!/[$<>{}]/.test(text), `${b.id}: ${text}`);
    }
  }
});
