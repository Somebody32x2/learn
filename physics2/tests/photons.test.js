import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/photons.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';
import { spoken } from '../../lectern/tts/speech.mjs';
import { rayleighJeans, planck } from '../model/quantum.js';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);
// independent constants
const h = 6.626e-34;
const c = 2.998e8;
const e = 1.602e-19;
const me = 9.10938e-31;
const hcEVnm = (h * c) / e / 1e-9;
const PHI = { sodium: 2.28, calcium: 2.87, zinc: 4.31, platinum: 5.65 };

test('carried quizzes: keys re-derived by hand', () => {
  // 700 nm photon: 1.77 eV < 2.28 eV -> still none
  assert.ok(hcEVnm / 700 < PHI.sodium);
  assert.equal(beat('brighter-red').answer.value, 'none');
  // KEmax = h f - phi = 4.1357e-15 * 1.5e15 - 4.31
  const k = (h / e) * 1.5e15 - PHI.zinc;
  near(beat('kemax').answer.value, k, 1e-9);
  near(k, 1.89, 0.01);
  assert.equal(check(beat('kemax').answer, '1.9').ok, true);
  assert.equal(check(beat('kemax').answer, '6.2').ok, false);
  assert.equal(beat('stopping-intensity').answer.value, 'same');
  // lamps on zinc: only 250 and 200 nm exceed 4.31 eV
  const ok = [700, 450, 250, 200].filter((nm) => hcEVnm / nm > PHI.zinc).map((nm) => `l${nm}`);
  assert.deepEqual(beat('which-lamps').answer.value, ok);
  assert.deepEqual(ok, ['l250', 'l200']);
});

test('new tries: ratio, ranking, counting, direction', () => {
  assert.equal(beat('redder-photon').answer.value, 'more');
  const k1 = hcEVnm / 400 - PHI.sodium;
  const k2 = hcEVnm / 200 - PHI.sodium;
  assert.ok(k2 > 2 * k1);
  assert.equal(beat('double-frequency').answer.value, 'more');
  assert.equal(beat('longest-threshold').answer.value, 'sodium');
  // photons/s = P lambda / hc: red/blue = 650/450
  assert.equal(beat('photon-count').answer.value, 'red');
  assert.match(beat('photon-count').choices.find((x) => x.id === 'red').label, /1\.44/);
  // Compton: 1 - cos(theta) max at 180
  assert.equal(beat('compton-angle').answer.value, 'a180');
});

test('blanks: 310 nm on calcium', () => {
  const b = beat('pe-chain').lines.map((l) => l[0].blanks);
  near(b[0].e.answer.value, hcEVnm / 310, 1e-9);
  near(b[1].k.answer.value, hcEVnm / 310 - 2.87, 1e-9);
  near(b[2].v.answer.value, 1.13, 0.01);
  near(b[3].l.answer.value, hcEVnm / 2.87, 1e-9);
  near(b[3].l.answer.value, 432, 1);
});

test('stopping-potential workout and generated variants', () => {
  const w = beat('stopping-workout');
  near(w.answer.value, hcEVnm / 365 - 2.87, 1e-9);
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const v = w.generate(rng(seed));
    const again = w.generate(rng(seed));
    assert.deepEqual(again.answer, v.answer);
    const { nm, phi } = v.data;
    near(v.answer.value, hcEVnm / nm - phi, 1e-9, `seed ${seed}`);
    assert.ok(v.answer.value >= 0.3 && v.answer.value <= 3.5);
    // the 1240 approximation in the prompt lands inside the tolerance
    assert.equal(check(v.answer, (1240 / nm - phi).toFixed(2)).ok, true, `seed ${seed}`);
  }
});

test('speed and photon-rate workouts', () => {
  const K = (hcEVnm / 350 - 2.28) * e;
  near(beat('speed-workout').answer.value, Math.sqrt((2 * K) / me) / 1000, 1e-6);
  near(beat('speed-workout').answer.value, 666, 2);
  const rate = 5e-3 / ((hcEVnm / 532) * e) / 1e15;
  near(beat('rate-workout').answer.value, rate, 1e-9);
  near(rate, 13.4, 0.05);
});

test('model: Rayleigh-Jeans matches Planck at long wavelength and blows up at short', () => {
  const T = 5800;
  const long = 1e-3;
  near(rayleighJeans(long, T) / planck(long, T), 1, 0.01);
  assert.ok(rayleighJeans(200e-9, T) > 10 * planck(200e-9, T));
  near(rayleighJeans(1e-6, 1000), (2 * c * 1.381e-23 * 1000) / 1e-24, 1e-6 * rayleighJeans(1e-6, 1000));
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
    if (['choice', 'multi'].includes(b.answer?.type)) for (const ch of b.choices) assert.ok(ch.why, `${b.id}/${ch.id}: why`);
  }
  assert.equal(lecture.beats.filter((b) => b.kind === 'explain').length, 1);
});
