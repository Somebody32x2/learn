import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/induction.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, rel = 2e-3) => assert.ok(Math.abs(a - b) <= rel * Math.abs(b), `expected ${b}, got ${a}`);

test('choice tries', () => {
  assert.equal(beat('magnet-still').answer.value, 'zero');
  // B into the page and growing: the induced field points out, counterclockwise current
  assert.equal(beat('lenz-dir').answer.value, 'ccw');
  // N pole pulled away: field toward the loop shrinks, induced field away from the viewer, clockwise
  assert.equal(beat('lenz-away').answer.value, 'cw');
  assert.equal(beat('bar-coast').answer.value, 'slows');
  assert.equal(beat('gen-peak').answer.value, 'edge');
  // peak emf N B A omega is linear in omega
  assert.equal(beat('gen-double').answer.value, 'double');
  // A: 100 * 0.02 / 0.1 = 20 V, B: 50 * 0.06 / 0.1 = 30 V, C: 400 * 0.01 / 0.5 = 8 V
  assert.equal(beat('rank-emf').answer.value, 'BAC');
});

test('numeric tries and blanks by hand', () => {
  // E = BLv = 0.5 * 0.2 * 4 = 0.4 V
  near(beat('bar-emf').answer.value, 0.4);
  assert.equal(check(beat('bar-emf').answer, '0.4').ok, true);
  // N_s = 1200 * 6 / 240 = 30 turns
  near(beat('transformer-turns').answer.value, 30);
  assert.equal(check(beat('transformer-turns').answer, '30').ok, true);
  // V_s = 120 * 50 / 500 = 12 V
  const vs = beat('induction-blanks').lines.flat().find((p) => p?.id === 'vs');
  near(vs.answer.value, 12);
});

test('workouts: fixed problems by hand', () => {
  // E = 0.4 * 0.25 * 3 = 0.3 V; I = 0.3 / 5 = 0.06 A = 60 mA
  near(beat('bar-workout').answer.value, 60);
  // A = 0.01 m^2, cos 60 = 0.5: dPhi = 0.4 * 0.01 * 0.5 = 0.002 Wb; E = 200 * 0.002 / 0.2 = 2 V
  near(beat('coil-workout').answer.value, 2);
});

test('generated bar workout self-checks and is deterministic', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const a = beat('bar-workout').generate(rng(seed));
    const b = beat('bar-workout').generate(rng(seed));
    assert.deepEqual(a.answer, b.answer);
    assert.ok(a.answer.value > 0 && Number.isFinite(a.answer.value));
    assert.equal(check(a.answer, String(a.answer.value)).ok, true);
    assert.equal(check(a.answer, String(a.answer.value * 1.1)).ok, false);
  }
});
