/**
 * Final review, section `cumulative`: every numeric key re-derived by hand from textbook constants (not the model), the
 * right option of every quick question carries the hand-derived value, and generated variants keep their keys honest.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../../lectern/src/core/hash.js';
import section from '../review/cumulative.js';

const e = 1.602e-19;
const mp = 1.673e-27;
const me = 9.109e-31;
const h = 6.626e-34;
const eps0 = 8.85e-12;
const mu0 = 4e-7 * Math.PI;
const hc = 1240; // eV nm
const DEG = 180 / Math.PI;

const item = (id) => {
  const it = section.items.find((x) => x.id === id);
  assert.ok(it, `no item ${id}`);
  return it;
};
const close = (a, b, rel = 0.005) => assert.ok(Math.abs(a - b) <= rel * Math.abs(b), `${a} vs ${b}`);
const right = (it) => it.choices.find((ch) => ch.id === it.answer.value);
const rightHas = (id, text) => assert.ok(right(item(id)).label.includes(text), `${id}: right label ${right(item(id)).label} lacks ${text}`);

// hand formulas, written out
const protonRadius = (V, B) => (mp * Math.sqrt((2 * e * V) / mp)) / (e * B);
const plateHeat = (A, d, emf) => 0.5 * ((eps0 * A) / d) * emf * emf; // battery C emf^2 minus stored half
const hGratingY = (n, lines, L) => {
  const dE = 13.6 * (1 / 4 - 1 / (n * n));
  const th = Math.asin(((hc / dE) * 1e-9) / (1e-3 / lines));
  return L * Math.tan(th);
};
const crystalAngle = (V, dnm) => Math.asin(h / Math.sqrt(2 * me * e * V) / (dnm * 1e-9)) * DEG;
const genPower = (N, Acm2, B, f, R) => (N * B * Acm2 * 1e-4 * 2 * Math.PI * f) ** 2 / (2 * R);
const selectorKV = (V, dcm, n, I) => {
  const v = V / (dcm / 100) / (mu0 * n * I);
  return (mp * v * v) / (2 * e) / 1e3;
};
const photoRadiusMM = (nm, phi, BmT) => {
  const K = (hc / nm - phi) * e;
  return ((me * Math.sqrt((2 * K) / me)) / (e * BmT * 1e-3)) * 1e3;
};

test('section shape: enough of each kind, a why on every option', () => {
  assert.equal(section.id, 'cumulative');
  const kinds = (k) => section.items.filter((x) => x.kind === k);
  assert.ok(kinds('try').length >= 8);
  const numeric = kinds('workout').filter((x) => x.answer.type === 'number');
  assert.ok(numeric.length >= 6);
  assert.ok(numeric.every((x) => x.hints.length && x.rubric.length && x.solution.length >= 3));
  assert.ok(kinds('workout').some((x) => x.answer.type === 'proof'));
  assert.equal(kinds('blanks').length, 1);
  for (const it of kinds('try')) for (const ch of it.choices) assert.ok(ch.why && !/^\(?[a-d]\)/.test(ch.label), `${it.id}/${ch.id}`);
});

test('quick questions: the right option carries the hand-derived value', () => {
  rightHas('q-radius-voltage', '2.0\\,r'); // r ∝ sqrt(V)
  rightHas('q-energy-in-b', '500'); // magnetic force does no work
  rightHas('q-rc-split', '0.50');
  const lam32 = hc / (13.6 * (1 / 4 - 1 / 9));
  rightHas('q-halpha-grating', `${(Math.asin((lam32 * 1e-9) / (1e-3 / 600)) * DEG).toFixed(1)}^\\circ`);
  rightHas('q-debroglie-v', '0.50\\,\\lambda');
  rightHas('q-generator-double', '4.0');
  rightHas('q-selector', `${(200 / 0.005 / (mu0 * 2000 * 2) / 1e6).toFixed(2)} \\times 10^{6}`);
  rightHas('q-xray-cutoff', (hc / 25000).toPrecision(3));
  rightHas('q-photo-stopping', (hc / 250 - 2.28).toFixed(2));
});

test('blanks: the electron-volt bridge', () => {
  const [l1, l2] = item('blanks-ev-bridge').lines;
  close(l1[0].blanks.k.answer.value, 150);
  close(l1[0].blanks.le.answer.value, (h / Math.sqrt(2 * me * e * 150)) * 1e12); // about 100 pm
  close(l2[0].blanks.lp.answer.value, hc / 150); // about 8.27 nm
});

test('workouts: every key re-derived by hand', () => {
  close(item('wo-mass-spec').answer.value, protonRadius(2000, 0.25) * 100);
  close(item('wo-plate-rc').answer.value, plateHeat(0.02, 1e-3, 100) * 1e9);
  close(item('wo-hydrogen-grating').answer.value, hGratingY(3, 600, 1.5) * 100);
  close(item('wo-electron-crystal').answer.value, crystalAngle(54, 0.215));
  close(item('wo-electron-crystal').answer.value, 50.9, 0.005); // Davisson–Germer
  close(item('wo-generator').answer.value, genPower(100, 50, 0.2, 60, 20));
  close(item('wo-selector-accel').answer.value, selectorKV(100, 1, 1000, 4));
  close(item('wo-photoelectron-circle').answer.value, photoRadiusMM(250, 2.28, 1));
});

test('generated variants: keys match the hand formulas for their data', () => {
  const phi = { sodium: 2.28, calcium: 2.87 };
  const hand = {
    'wo-mass-spec': ({ V, B }) => protonRadius(V, B) * 100,
    'wo-plate-rc': ({ A, d, emf }) => plateHeat(A * 1e-4, d * 1e-3, emf) * 1e9,
    'wo-hydrogen-grating': ({ n, lines, L }) => hGratingY(n, lines, L) * 100,
    'wo-electron-crystal': ({ V, d }) => crystalAngle(V, d),
    'wo-generator': ({ N, A, B, f, R }) => genPower(N, A, B, f, R),
    'wo-selector-accel': ({ V, d, n, I }) => selectorKV(V, d, n, I),
    'wo-photoelectron-circle': ({ nm, metalId, B }) => photoRadiusMM(nm, phi[metalId], B),
  };
  for (const [id, f] of Object.entries(hand)) {
    for (const seed of [1, 2, 3, 4, 5]) {
      const v = item(id).generate(rng(seed));
      assert.ok(Number.isFinite(v.answer.value) && v.answer.value > 0, `${id} seed ${seed}`);
      close(v.answer.value, f(v.data));
    }
  }
});
