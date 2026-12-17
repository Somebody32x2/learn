import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/gauss.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);
const k = 8.99e9;
const eps0 = 8.85e-12;

test('carried quizzes: keys re-derived by hand', () => {
  assert.equal(beat('double-radius').answer.value, 'same');
  // A: +1, B: +1 -1, C: +2 outside, D: -1 (+2 outside)
  assert.deepEqual([...beat('zero-flux').answer.value].sort(), ['b', 'c']);
  assert.equal(beat('conductor-charge').answer.value, 'surface-zero');
  // E ∝ 1/r: 600 × 2/6
  near(beat('line-charge').answer.value, 200, 1e-9);
  assert.equal(check(beat('line-charge').answer, '200').ok, true);
});

test('new tries', () => {
  assert.equal(beat('edge-on').answer.value, 'zero');
  assert.equal(beat('zero-not-field').answer.value, 'charge');
  assert.equal(beat('sheet-distance').answer.value, 'same');
  assert.equal(beat('cavity').answer.value, 'zero');
  assert.equal(beat('no-symmetry').answer.value, 'flux-only');
  for (const b of lecture.beats.filter((x) => x.kind === 'try' && x.choices)) for (const c of b.choices) assert.ok(c.why, `${b.id}.${c.id} why`);
});

test('flux blanks: 2 nC, r = 0.3 m', () => {
  const [[a], [b]] = beat('flux-blanks').lines;
  near(a.blanks.a.answer.value, 2e-9 / eps0, 1e-6);
  near(b.blanks.b.answer.value, (k * 2e-9) / 0.09, 0.5);
});

test('flux workout: 1500 N/C, 30 cm square, 40° → 103.4, and variants', () => {
  const w = beat('flux-workout');
  near(w.answer.value, 1500 * 0.09 * Math.cos((40 * Math.PI) / 180), 1e-9);
  for (let seed = 1; seed <= 20; seed++) {
    const v = w.generate(rng(seed));
    const { E, side, deg } = v.data;
    near(v.answer.value, E * (side / 100) ** 2 * Math.cos((deg * Math.PI) / 180), 1e-9);
    assert.equal(check(v.answer, String(v.answer.value)).ok, true);
  }
});

test('shell workout: 5 nC at 25 cm → 719 N/C, and variants', () => {
  const w = beat('shell-workout');
  near(w.answer.value, (k * 5e-9) / 0.0625, 1e-6);
  for (let seed = 1; seed <= 20; seed++) {
    const v = w.generate(rng(seed));
    const { Qn, Rcm, rcm } = v.data;
    assert.ok(rcm > Rcm);
    near(v.answer.value, (k * Qn * 1e-9) / (rcm / 100) ** 2, 1e-9 * v.answer.value);
    assert.equal(check(v.answer, String(v.answer.value)).ok, true);
  }
});

test('one derivation workout and exactly one explain', () => {
  assert.equal(beat('derive-line').answer.type, 'proof');
  assert.equal(lecture.beats.filter((b) => b.kind === 'explain').length, 1);
});
