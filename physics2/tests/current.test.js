import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/current.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';
import { spoken } from '../../lectern/tts/speech.mjs';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);
const RHO = { copper: 1.68e-8, aluminum: 2.65e-8, nichrome: 1.1e-6 };

test('carried quizzes: keys re-derived by hand', () => {
  assert.equal(beat('drift-direction').answer.value, 'left-slow');
  // R ∝ L / d^2: 2 / 4
  near(beat('wire-factor').answer.value, 0.5, 1e-12);
  assert.equal(check(beat('wire-factor').answer, '0.5').ok, true);
  // R = V^2 / P = 14400 / 60
  near(beat('bulb-r').answer.value, 240, 1e-9);
  // 12 V, 4 Ω, 2 Ω: b = 12, c = 4, d = 0
  assert.equal(beat('highest-v').answer.value, 'b');
});

test('new tries', () => {
  // fixed V, doubled A: I doubles, vd unchanged
  assert.equal(beat('wider-drift').answer.value, 'same');
  // filament at 3 V: I = (1/4)^0.6 ≈ 0.435 A → R ≈ 6.9 Ω < 12 Ω
  const I3 = 0.25 ** 0.6;
  assert.ok(3 / I3 < 12);
  assert.equal(beat('filament').answer.value, 'lower');
  // series 60 W (240 Ω) and 100 W (144 Ω): same I, bigger R brighter
  const I = 120 / 384;
  assert.ok(I * I * 240 > I * I * 144);
  assert.equal(beat('series-bulbs').answer.value, 'sixty');
  // short: 9 / 0.5 = 18 A
  const sc = beat('short-circuit');
  assert.equal(sc.answer.value, 'emf-r');
  assert.match(sc.choices.find((c) => c.id === 'emf-r').label, /18/);
});

test('power blanks: 9 V, 0.5 Ω, 4 Ω → 2 A, 8 V, 16 W three ways', () => {
  for (const line of beat('power-blanks').lines) for (const b of Object.values(line[0].blanks)) near(b.answer.value, 16, 1e-9);
});

test('heater-wire workout: nichrome 2 m, 0.5 mm, and variants', () => {
  const w = beat('heater-wire');
  near(w.answer.value, (1.1e-6 * 2) / (Math.PI * 0.25e-3 ** 2), 1e-6);
  for (let seed = 1; seed <= 20; seed++) {
    const v = w.generate(rng(seed));
    const { mat, L, dmm } = v.data;
    near(v.answer.value, (RHO[mat] * L) / (Math.PI * (dmm / 2000) ** 2), 1e-9 * v.answer.value);
    assert.equal(check(v.answer, String(v.answer.value)).ok, true);
  }
});

test('battery workout: 12 V, 0.4 Ω, 5.6 Ω → 11.2 V, and variants', () => {
  const w = beat('battery-workout');
  near(w.answer.value, 12 - (12 / 6) * 0.4, 1e-9);
  for (let seed = 1; seed <= 20; seed++) {
    const v = w.generate(rng(seed));
    const { emf, r, R } = v.data;
    near(v.answer.value, (emf * R) / (R + r), 1e-9);
  }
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

test('worked numbers shown in solutions match the keys', () => {
  // n e A for 1.5 mm^2 copper: 8.5e28 * 1.602e-19 * 1.5e-6 ≈ 2.04e4 C/m (not 2.04e5)
  const last = beat('derive-drift').solution.at(-1);
  assert.match(last, /2\.04\\times 10\^\{4\}/);
  // the resistance shown at the end of the heater solution is within the answer's tolerance, for every variant
  const w = beat('heater-wire');
  for (const v of [w, ...[1, 2, 3, 4, 5, 6, 7, 8].map((seed) => w.generate(rng(seed)))]) {
    const shown = Number(v.solution.find((l) => l.startsWith('$R = ')).match(/= ([\d.]+)\\ \\Omega\$\.$/)[1]);
    near(shown, v.answer.value, v.answer.tol, 'shown R');
    assert.equal(v.hints.length, 3);
  }
});
