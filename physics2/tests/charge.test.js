import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/charge.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);
const k = 8.99e9;

test('carried quizzes: keys re-derived by hand', () => {
  // F ∝ 1/r^2: tripling r divides by 9
  assert.equal(beat('triple-r').answer.value, 9);
  assert.equal(check(beat('triple-r').answer, '9').ok, true);
  assert.equal(beat('third-law').answer.value, 'same');
  // +1 at 0, -2 at 200, +1 at 320 (k = 1)
  const left = 2 / 200 ** 2 - 1 / 320 ** 2;
  const mid = Math.abs(2 / 200 ** 2 - 2 / 120 ** 2);
  const right = 2 / 120 ** 2 - 1 / 320 ** 2;
  assert.ok(right > mid && right > left);
  assert.equal(beat('biggest-net').answer.value, 'right');
});

test('new tries', () => {
  // 4.806e-19 / 1.602e-19 = 3
  assert.equal(beat('quantized').answer.value, 'three-e');
  // 2·2/2^2 = 1
  assert.equal(beat('double-everything').answer.value, 'same');
  assert.equal(beat('sign-flip').answer.value, 'attract');
  assert.equal(beat('midpoint').answer.value, 'zero');
  for (const b of lecture.beats.filter((x) => x.kind === 'try' && x.choices)) {
    for (const c of b.choices) assert.ok(c.why, `${b.id}/${c.id} has why`);
  }
});

test('blanks: 5 nC, 1 nC, 2 m in nN', () => {
  const F0 = (k * 5e-9 * 1e-9) / 4 * 1e9;
  const [[a], [b], [c]] = beat('force-blanks').lines;
  near(a.blanks.a.answer.value, F0, 1e-9);
  near(b.blanks.b.answer.value, F0 / 4, 1e-9);
  near(c.blanks.c.answer.value, 12 * F0, 1e-9);
});

test('workouts', () => {
  // 3 µC, -5 µC, 12 cm
  near(beat('pair-force').answer.value, (k * 3e-6 * 5e-6) / 0.12 ** 2, 1e-9);
  // +2 at -10 cm pushes +1 right; -3 at +15 cm pulls it right
  near(beat('line-net').answer.value, (k * 2e-12) / 0.01 + (k * 3e-12) / 0.0225, 1e-9);
  assert.deepEqual(beat('zero-point').answer, { type: 'proof', noun: 'derivation' });
  // x = 0.3 / (1 + 1/2) = 0.2 m
  assert.match(beat('zero-point').solution.at(-1), /0\.2\\/);
  const rand = rng(7);
  for (const id of ['pair-force', 'line-net']) {
    const it = beat(id).generate(rand);
    assert.ok(Number.isFinite(it.answer.value) && it.answer.tol > 0);
  }
});

test('workout variants: keys re-derived, no near-cancelling nets, full solutions', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const p = beat('pair-force').generate(rng(seed));
    const { q1, q2, rcm } = p.data;
    near(p.answer.value, (k * Math.abs(q1 * q2) * 1e-12) / (rcm / 100) ** 2, 1e-9 * p.answer.value);
    assert.equal(p.hints.length, 3);
    assert.ok(p.solution.length >= 4);
    const l = beat('line-net').generate(rng(seed));
    const { qa, qb, qc, da, db } = l.data;
    // +x: a (left) repels b to the right; c (right) repels b to the left
    const Fx = (k * qa * qb * 1e-12) / (da / 100) ** 2 - (k * qc * qb * 1e-12) / (db / 100) ** 2;
    near(l.answer.value, Fx, 1e-9 * Math.abs(Fx));
    const pieces = Math.max(Math.abs(l.data.Fa), Math.abs(l.data.Fc));
    assert.ok(Math.abs(Fx) >= 0.15 * pieces, `seed ${seed}: net ${Fx} nearly cancels`);
    assert.equal(l.hints.length, 3);
    assert.ok(l.solution.length >= 5);
  }
});

test('biggest-net pieces add up to the nets', () => {
  // +1 at 0, -2 at 200, +1 at 320 (k = 1), in units of the left charge's net
  const unit = 2 / 200 ** 2 - 1 / 320 ** 2;
  const sol = beat('biggest-net').solution.join(' ');
  assert.match(sol, new RegExp(`\\+${(2 / 200 ** 2 / unit).toFixed(2)} -${(1 / 320 ** 2 / unit).toFixed(2)}`));
  assert.match(sol, new RegExp(`-${(2 / 200 ** 2 / unit).toFixed(2)} \\+${(2 / 120 ** 2 / unit).toFixed(2)}`));
});

test('one explain, lab id', () => {
  assert.equal(lecture.beats.filter((b) => b.kind === 'explain').length, 1);
  assert.ok(beat('lab-force'));
});
