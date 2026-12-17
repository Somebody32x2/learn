/**
 * Final review, section `quantum` (physics2/review/quantum.js): every key re-derived by hand from independent
 * constants, for the fixed problems and for generated draws; quick questions mark the hand-computed value right.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import section from '../review/quantum.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';

const item = (id) => section.items.find((b) => b.id === id);
const right = (b) => b.choices.find((c) => c.id === b.answer.value).label;
const near = (a, b, rel, msg) => assert.ok(Math.abs(a - b) <= rel * Math.abs(b), `${msg ?? ''} expected ${b}, got ${a}`);

// independent constants
const h = 6.626e-34;
const hbar = h / (2 * Math.PI);
const c = 2.998e8;
const e = 1.602e-19;
const me = 9.10938e-31;
const mp = 1.67262e-27;
const hc = (h * c) / e / 1e-9; // eV nm
const mH = 1.00782503;
const mn = 1.00866492;
const uMeV = 931.494;
const PHI = { sodium: 2.28, calcium: 2.87, zinc: 4.31, platinum: 5.65 };
const MASS = { 'H-2': [1, 2, 2.01410178], 'H-3': [1, 3, 3.01604928], 'He-4': [2, 4, 4.00260325], 'Li-6': [3, 6, 6.0151229], 'C-12': [6, 12, 12], 'O-16': [8, 16, 15.99491462], 'Fe-56': [26, 56, 55.9349375], 'Ni-62': [28, 62, 61.9283451], 'Kr-92': [36, 92, 91.9261731], 'Ba-141': [56, 141, 140.9144033], 'U-235': [92, 235, 235.0439299], 'U-238': [92, 238, 238.0507882] };
const binding = (id) => {
  const [Z, A, M] = MASS[id];
  return (Z * mH + (A - Z) * mn - M) * uMeV;
};

/** Hand formulas for each numeric workout, from its data. */
const HAND = {
  'wo-photoelectric': ({ id, nm }) => Math.sqrt((2 * (hc / nm - PHI[id]) * e) / me) / 1e3,
  'wo-hydrogen-line': ({ hi, lo }) => hc / (13.6 * (1 / lo ** 2 - 1 / hi ** 2)),
  'wo-electron-wave': ({ V }) => (h / Math.sqrt(2 * me * e * V)) * 1e12,
  'wo-confined-proton': ({ d }) => hbar / (2 * d * 1e-15) / mp / 1e3,
  'wo-binding': ({ id }) => binding(id),
  'wo-carbon-age': ({ pct }) => (5730 * Math.log(100 / pct)) / Math.LN2,
  'wo-activity': ({ N0, days }) => (N0 * 1e15 * 0.5 ** (days / 8.02) * Math.LN2) / (8.02 * 86400) / 1e6,
};
const FIXED = {
  'wo-photoelectric': { id: 'sodium', nm: 400 },
  'wo-hydrogen-line': { hi: 4, lo: 2 },
  'wo-electron-wave': { V: 150 },
  'wo-confined-proton': { d: 10 },
  'wo-binding': { id: 'He-4' },
  'wo-carbon-age': { pct: 30 },
  'wo-activity': { N0: 4, days: 20 },
};

test('review/quantum: shape (guide, ≥ 10 quick questions, ≥ 5 numeric workouts, a derivation, blanks)', () => {
  assert.equal(section.id, 'quantum');
  assert.ok(Array.isArray(section.guide) && section.guide.every((g) => g.length > 50));
  const tries = section.items.filter((b) => b.kind === 'try');
  assert.ok(tries.length >= 10);
  for (const b of tries) {
    for (const ch of b.choices) {
      assert.ok(ch.why && ch.why.length > 10, `${b.id}/${ch.id}: why missing`);
      assert.ok(!/\b(option|choice|answer) [A-E]\b|\([a-e]\)/.test(ch.why), `${b.id}/${ch.id}: why names a letter`);
    }
  }
  const numeric = section.items.filter((b) => b.kind === 'workout' && b.answer.type === 'number');
  assert.deepEqual(numeric.map((b) => b.id).sort(), Object.keys(HAND).sort());
  assert.ok(section.items.some((b) => b.kind === 'workout' && b.answer.type === 'proof' && b.rubric.length >= 3));
  assert.equal(section.items.filter((b) => b.kind === 'blanks').length, 2);
});

test('review/quantum: quick questions mark the hand-derived value right', () => {
  assert.ok(right(item('q-photon-energy')).includes(`${(hc / 500).toPrecision(3)}\\ \\text{eV}`));
  assert.match(right(item('q-intensity')), /^Twice as many electrons/);
  // 500 nm = 2.48 eV: only sodium (2.28 eV) is below it
  assert.deepEqual(Object.keys(PHI).filter((k) => hc / 500 > PHI[k]), ['sodium']);
  assert.equal(right(item('q-which-metal')), 'Sodium only');
  assert.ok(right(item('q-stopping')).includes(`${(hc / 400 - 2.28).toPrecision(3)}\\ \\text{V}`)); // 0.820 V
  assert.ok(right(item('q-balmer-red')).includes(`${(hc / (13.6 * (1 / 4 - 1 / 9))).toPrecision(3)}\\ \\text{nm}`)); // 656 nm
  assert.ok(right(item('q-ionize-n2')).includes(`${(13.6 / 4).toPrecision(3)}\\ \\text{eV}`)); // 3.40 eV
  assert.equal(right(item('q-line-count')), '$6$'); // C(4, 2)
  assert.equal(right(item('q-lambda-voltage')), '$0.50\\,\\lambda$'); // 1/sqrt(4)
  assert.equal(right(item('q-same-ke')), `The electron, by about ${Math.sqrt(mp / me).toPrecision(3)}`);
  const dv = hbar / (2 * me * 1e-10); // 5.79e5 m/s
  assert.ok(right(item('q-uncertainty')).includes(`${(dv / 1e5).toPrecision(3)} \\times 10^{5}`));
  const perA = (id) => binding(id) / MASS[id][1];
  assert.ok(['He-4', 'U-235', 'H-2'].every((id) => perA('Fe-56') > perA(id)));
  assert.equal(right(item('q-binding-peak')), 'Iron-56');
  assert.equal(right(item('q-half-life')), `$${(0.5 ** 3).toPrecision(3)}$`);
  assert.equal(right(item('q-alpha-daughter')), '$^{234}_{90}\\text{Th}$');
});

test('review/quantum: blanks keys', () => {
  const keys = (id) => Object.fromEntries(item(id).lines.flat().flatMap((p) => Object.entries(p.blanks)).map(([k, v]) => [k, v.answer.value]));
  assert.deepEqual(keys('blanks-scaling'), { e: 0.5, r: 9, n: 0.25, l: 0.5, h: 0.25 });
  assert.deepEqual(keys('blanks-decay'), { az: -2, aa: -4, mz: 1, ma: 0, pz: -1, pa: 0, gz: 0, ga: 0 });
  for (const id of ['blanks-scaling', 'blanks-decay'])
    for (const p of item(id).lines.flat()) for (const v of Object.values(p.blanks)) assert.equal(check(v.answer, String(v.answer.value)).ok, true);
});

test('review/quantum: numeric workouts, fixed and generated, match the hand formulas', () => {
  for (const [id, f] of Object.entries(HAND)) {
    const b = item(id);
    assert.deepEqual(b.data, FIXED[id], `${id}: fixed data`);
    near(b.answer.value, f(FIXED[id]), 1e-6, `${id} fixed`);
    assert.ok(b.answer.tol > 0 && b.answer.tol <= 0.02 * Math.abs(b.answer.value), `${id}: tolerance about 1–2 %`);
    assert.equal(check(b.answer, String(b.answer.value)).ok, true);
    if (!b.generate) continue;
    for (let seed = 1; seed <= 40; seed++) {
      const g = b.generate(rng(seed));
      const want = f(g.data);
      assert.ok(Number.isFinite(want) && want > 0, `${id} seed ${seed}: ${JSON.stringify(g.data)} has a positive answer`);
      near(g.answer.value, want, 1e-6, `${id} seed ${seed} ${JSON.stringify(g.data)}`);
      assert.equal(check(g.answer, String(Number(g.answer.value.toPrecision(4)))).ok, true, `${id} seed ${seed}: a 4-figure answer is accepted`);
    }
  }
  // sanity of the fixed numbers
  near(item('wo-photoelectric').answer.value, 537, 0.002);
  near(item('wo-hydrogen-line').answer.value, 486.3, 0.001);
  near(item('wo-electron-wave').answer.value, 100.1, 0.001);
  near(item('wo-binding').answer.value, 28.30, 0.001);
  near(item('wo-carbon-age').answer.value, 9953, 0.001);
});
