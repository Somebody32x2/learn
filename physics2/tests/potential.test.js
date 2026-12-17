import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/potential.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';
import { spoken } from '../../lectern/tts/speech.mjs';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);
const k = 8.99e9;
const e = 1.602e-19;
const me = 9.109e-31;
const mp = 1.673e-27;

test('carried quizzes: keys re-derived by hand', () => {
  assert.equal(beat('dipole-midpoint').answer.value, 'v0-e');
  assert.equal(beat('electron-drift').answer.value, 'right');
  // 1000 eV electron: v = sqrt(2 e 1000 / me) ≈ 1.875e7 m/s
  const v = Math.sqrt((2 * e * 1000) / me);
  near(beat('electron-1000v').answer.value, v / 1e7, 1e-9);
  assert.equal(check(beat('electron-1000v').answer, '1.88').ok, true);
  // between the charges the fields add and the point is closest: A
  assert.equal(beat('strongest-field').answer.value, 'A');
});

test('new tries', () => {
  assert.equal(beat('like-midpoint').answer.value, 'v-e0');
  assert.match(beat('like-midpoint').choices[0].label, /36/); // 2 k 4e-9 / 1 = 35.96 V
  assert.equal(beat('along-equipotential').answer.value, 'zero');
  assert.equal(beat('quadruple-v').answer.value, '2v');
  assert.equal(beat('proton-electron').answer.value, 'same-k');
  assert.match(beat('proton-electron').choices[0].label, /43/);
});

test('like-midpoint: the prompt\'s geometry gives the keyed numbers', () => {
  const b = beat('like-midpoint');
  const d = Number(b.prompt.match(/sit \$(\d+)\\ \\text\{m\}\$ apart/)[1]);
  const each = (k * 4e-9) / (d / 2);
  assert.match(b.choices.find((c) => c.id === 'v-e0').label, new RegExp(String(Math.round(2 * each))));
  assert.match(b.choices.find((c) => c.id === 'half').label, new RegExp(String(Math.round(each))));
  assert.match(b.solution[0], new RegExp(`/${d / 2} = ${Number(each.toPrecision(3))}`));
});

test('workout variants carry progressive hints and full solutions', () => {
  for (let seed = 1; seed <= 30; seed++) {
    for (const id of ['two-charge-v', 'accel-workout']) {
      const g = beat(id).generate(rng(seed));
      assert.equal(g.hints.length, 3, `${id} seed ${seed}`);
      assert.ok(g.solution.length >= 5, `${id} seed ${seed}`);
    }
    const g = beat('two-charge-v').generate(rng(seed));
    const V = k * 1e-9 * (g.data.q1 / (g.data.r1 / 100) + g.data.q2 / (g.data.r2 / 100));
    assert.match(g.solution.at(-1), V > 0 ? /is positive\.$/ : /is negative\.$/);
  }
});

test('plate blanks: 120 V over 4 mm', () => {
  const [l1, l2, l3] = beat('plate-blanks').lines;
  near(l1[0].blanks.e.answer.value, 30, 1e-9); // kV/m
  near(l2[0].blanks.v.answer.value, 30, 1e-9); // V per mm
  near(l3[0].blanks.k.answer.value, 120, 1e-9); // eV
});

test('two-charge potential workout and variants', () => {
  const w = beat('two-charge-v');
  near(w.answer.value, k * (3e-9 / 0.06 - 5e-9 / 0.08), 1e-6);
  for (let seed = 1; seed <= 20; seed++) {
    const g = w.generate(rng(seed));
    const { q1, q2, r1, r2 } = g.data;
    near(g.answer.value, k * 1e-9 * (q1 / (r1 / 100) + q2 / (r2 / 100)), 1e-6);
  }
});

test('acceleration workout: proton through 500 V, and variants', () => {
  const w = beat('accel-workout');
  near(w.answer.value, Math.sqrt((2 * e * 500) / mp) / 1e3, 1e-6);
  for (let seed = 1; seed <= 20; seed++) {
    const g = w.generate(rng(seed));
    const { kind, V } = g.data;
    const m = kind === 'electron' ? me : mp;
    near(g.answer.value, Math.sqrt((2 * e * V) / m) / 1e3, 1e-6 * g.answer.value);
    assert.equal(check(g.answer, String(g.answer.value)).ok, true);
  }
});

test('one explain, one derivation', () => {
  assert.equal(lecture.beats.filter((b) => b.kind === 'explain').length, 1);
  assert.equal(beat('point-v-derivation').answer.type, 'proof');
  assert.match(beat('point-v-derivation').solution.at(-1), /= 180\\ /); // k 2e-9 / 0.1 = 179.8 V, 3 figures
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
