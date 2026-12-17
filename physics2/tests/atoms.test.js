import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/atoms.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);
// independent constants
const h = 6.626e-34;
const c = 2.998e8;
const e = 1.602e-19;
const me = 9.10938e-31;
const mp = 1.67262e-27;
const hbar = h / (2 * Math.PI);
const hcEVnm = (h * c) / e / 1e-9;
const En = (n) => -13.6 / (n * n);
const lineNM = (a, b) => hcEVnm / Math.abs(En(a) - En(b));

test('carried quizzes', () => {
  const l32 = lineNM(3, 2);
  near(l32, 656, 2);
  near(beat('balmer-red').answer.value, l32, 1e-9);
  assert.equal(check(beat('balmer-red').answer, '656').ok, true);
  assert.equal(check(beat('balmer-red').answer, '122').ok, false);
  // ionize from n = 2: 13.6/4 = 3.4 eV
  assert.equal(beat('ionize-n2').answer.value, 'i34');
  assert.match(beat('ionize-n2').choices.find((x) => x.id === 'i34').label, /3\.4/);
  assert.equal(beat('debroglie-mass').answer.value, 'electron');
  // arrows [3,2],[4,3],[2,1],[6,2]: 2->1 (10.2 eV) biggest
  assert.equal(beat('shortest-lambda').answer.value, 't2');
  for (const b of lecture.beats.filter((x) => x.kind === 'try' && x.choices)) for (const ch of b.choices) assert.ok(ch.why, `${b.id}/${ch.id} why`);
});

test('new tries', () => {
  assert.equal(beat('same-wavelength').answer.value, 'same');
  assert.equal(beat('visible-series').answer.value, 'balmer');
  near(beat('ionize-extra').answer.value, 15 - 13.6, 1e-9);
  // electron vs baseball at equal speed: ratio 0.145/me ~ 1.6e29
  assert.equal(beat('baseball').answer.value, 'huge');
  assert.match(beat('baseball').choices[0].label, new RegExp(`10\\^\\{${Math.round(Math.log10(0.145 / me))}\\}`));
  assert.equal(beat('halve-dx').answer.value, 'double');
  assert.ok(mp / me > 1830 && mp / me < 1840);
});

test('blanks: 4 -> 2', () => {
  const b = beat('balmer-chain').lines.map((l) => l[0].blanks);
  near(b[0].a.answer.value, -0.85, 1e-9);
  near(b[1].b.answer.value, -3.4, 1e-9);
  near(b[2].c.answer.value, 2.55, 1e-9);
  near(b[3].d.answer.value, lineNM(4, 2), 1e-9);
  near(b[3].d.answer.value, 486, 1);
});

test('workouts and generated variants', () => {
  near(beat('line-workout').answer.value, lineNM(4, 3), 1e-9);
  near(beat('line-workout').answer.value, 1875, 3);
  const K = 50 * e;
  const db = h / Math.sqrt(2 * me * K) / 1e-9;
  near(beat('debroglie-workout').answer.value, db, 1e-9);
  near(db, 0.1734, 0.001);
  const dv = hbar / (2 * 1e-10) / me / 1000;
  near(beat('uncertainty-workout').answer.value, dv, 1e-6);
  near(dv, 579, 1);
  const rand = rng(3);
  for (let i = 0; i < 20; i++) {
    const g = beat('line-workout').generate(rand);
    near(g.answer.value, lineNM(g.data.a, g.data.b), 1e-6);
    const d = beat('debroglie-workout').generate(rand);
    near(d.answer.value, h / Math.sqrt(2 * me * d.data.ke * e) / 1e-9, 1e-9);
    const u = beat('uncertainty-workout').generate(rand);
    near(u.answer.value, hbar / (2 * u.data.pm * 1e-12) / me / 1000, 1e-6);
  }
  assert.equal(beat('derive-quantization').answer.type, 'proof');
  assert.equal(lecture.beats.filter((b) => b.kind === 'explain').length, 1);
});
