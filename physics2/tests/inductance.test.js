import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/inductance.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';
import { spoken } from '../../lectern/tts/speech.mjs';
import { lcFrequency, rlcCurrent, tuningC } from '../model/magnetism.js';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);
const MU0 = 4e-7 * Math.PI;

test('carried quizzes: keys re-derived by hand', () => {
  // f = 1/(2 pi sqrt(LC)); C x 4 -> f / 2
  const q = beat('lc-quad-c').answer;
  near(q.value, 0.5, 1e-9);
  assert.equal(check(q, '0.5').ok, true);
  assert.equal(check(q, '2').ok, false);
  assert.equal(beat('rl-instant').answer.value, 'zero');
  assert.equal(beat('lc-zero-charge').answer.value, 'max');
  assert.equal(beat('analogy-L').answer.value, 'mass');
  // 100 uC on 5 uF: U = Q^2/2C = 1 mJ; I = Q0 / sqrt(LC) = 1e-4 / 1e-4 = 1 A
  assert.match(beat('lc-zero-charge').solution[1], /stores \$1\$ mJ.*LI\^2 = 1\$ mJ with \$I = 1\$ A/);
});

test('new tries: ratio, direction, trap, ranking', () => {
  // (6/2)^2 = 9
  assert.equal(beat('energy-triple').answer.value, 'nine');
  assert.equal(beat('open-switch').answer.value, 'same');
  // tau = L/R halves, E/R halves
  assert.equal(beat('rl-double-r').answer.value, 'half-half');
  assert.equal(beat('rl-late').answer.value, 'zero');
  // LC products: A 4e-9, B 16e-9, C 2e-9 -> C, A, B
  const f = (L, C) => 1 / (2 * Math.PI * Math.sqrt(L * C));
  assert.ok(f(2e-3, 1e-6) > f(1e-3, 4e-6) && f(1e-3, 4e-6) > f(4e-3, 4e-6));
  assert.equal(beat('rank-lc').answer.value, 'c-a-b');
});

test('blanks: the dictionary', () => {
  const ans = Object.fromEntries(beat('dictionary').lines.map((l) => [l[1].id, l[1].answer]));
  assert.deepEqual(ans, { x: 'Q', m: 'L', k: '1/C', u: '\\tfrac12 LI^2', w: '1/\\sqrt{LC}' });
});

test('rl-tau workout: base numbers and generated variants', () => {
  // 12 V, 30 ohm, 0.6 H: tau = 20 ms, If = 0.4 A, t = 40 ms -> 400 (1 - e^-2) mA
  const b = beat('rl-tau');
  near(b.answer.value, 400 * (1 - Math.exp(-2)), 1e-6);
  for (const seed of [1, 2, 3, 4, 5]) {
    const v = b.generate(rng(seed));
    const m = v.prompt.match(/\$(\d+)\\ \\text\{V\}\$ battery, a \$(\d+)\\ \\Omega\$ resistor and a \$([\d.]+)\\ \\text\{H\}\$ .*t = ([\d.]+)\\ \\text\{ms\}/);
    assert.ok(m, v.prompt);
    const [emf, R, L, t] = m.slice(1).map(Number);
    const I = (emf / R) * (1 - Math.exp(-(t / 1000) / (L / R))) * 1000;
    near(v.answer.value, I, 1e-9, `seed ${seed}`);
    assert.equal(check(v.answer, String(Number(I.toFixed(1)))).ok, true);
  }
});

test('lc-freq and coil-energy workouts', () => {
  // 25 mH, 10 uF: omega = 1/sqrt(2.5e-7) = 2000 rad/s, f = 318.3 Hz
  near(beat('lc-freq').answer.value, 2000 / (2 * Math.PI), 1e-9);
  // L = mu0 (3000)^2 (4e-4)(0.25) = mu0 * 900; U = 1/2 L 2^2 = 2 L
  near(beat('coil-energy').answer.value, 2 * MU0 * 900 * 1000, 1e-9);
  assert.equal(beat('slosh-derivation').answer.type, 'proof');
});

test('model additions: lcFrequency, rlcCurrent, tuningC', () => {
  near(lcFrequency(2e-3, 5e-6), 1e4 / (2 * Math.PI), 1e-9);
  const L = 0.25e-3;
  const C = 365e-12;
  const f0 = 1 / (2 * Math.PI * Math.sqrt(L * C));
  near(rlcCurrent(1, 10, L, C, f0), 0.1, 1e-9);
  assert.ok(rlcCurrent(1, 10, L, C, 1e6) < 1e-3);
  near(lcFrequency(L, tuningC(L, 1e6)), 1e6, 1e-3);
});

test('labs carried', () => {
  for (const id of ['lab-period', 'lab-tuner']) {
    const b = beat(id);
    assert.equal(b.kind, 'lab');
    assert.equal(b.tool, 'circuits');
    assert.equal(typeof b.task.check, 'function');
  }
  const h = { near: (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)) };
  const ok = beat('lab-period').task.check({ results: { mode: 'step', type: 'LC', L: 0.1, period: 4 * Math.PI * 1e-3 } }, h);
  assert.equal(ok, true);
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
