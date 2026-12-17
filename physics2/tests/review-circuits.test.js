// Final review, section `circuits`: every key re-derived by an independent closed-form hand calculation, over the fixed
// items and many seeds of every generator; topics, structure and step-by-step solutions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import section from '../review/circuits.js';
import { rng } from '../../lectern/src/core/hash.js';
import { check } from '../../lectern/src/core/answer.js';

const e = 1.602e-19;
const eps0 = 8.85e-12;
const nCu = 8.5e28;
const RHO = { copper: 1.68e-8, aluminum: 2.65e-8, nichrome: 1.1e-6 };
const TOPICS = ['capacitance', 'current', 'dc-circuits', 'rc'];

const close = (got, want, where, rel = 0.01) => assert.ok(Math.abs(got - want) <= rel * Math.abs(want) + 1e-12, `${where}: ${got} vs ${want}`);
const item = (id) => {
  const it = section.items.find((x) => x.id === id);
  assert.ok(it, `no item ${id}`);
  return it;
};
const par = (a, b) => (a * b) / (a + b);
/** The number in a choice label like '$\times 0.5$' (1 for '(unchanged)'). */
const factorOf = (label) => (/unchanged/.test(label) ? 1 : Number(/\\times ([-\d.e]+)/.exec(label)[1]));
const rightLabel = (x) => {
  const want = x.answer?.value ?? x.answer;
  return x.choices.find((c) => c.id === want).label;
};

// ---------------------------------------------------------------- hand calculations, by item id (workouts) and generator type

/** Workout beats (one number each). */
const byId = {
  // C1 in series with C2 ∥ C3 (μF): Q = Ceq emf; V23 = Q / (C2 + C3); Q2 = C2 V23 (μC)
  'wo-cap-network': ({ C1, C2, C3, emf }) => {
    const Cp = C2 + C3;
    return (C2 * ((par(C1, Cp) * emf) / Cp));
  },
  'wo-real-battery': ({ emf, r, R }) => (emf / (R + r)) ** 2 * R, // W
  // R1 + ((R2 + R3) ∥ R4); current divider into R4
  'wo-ladder': ({ emf, R1, R2, R3, R4 }) => {
    const Ra = R2 + R3;
    const I = emf / (R1 + par(Ra, R4));
    return (I * Ra) / (Ra + R4);
  },
  // node voltage V of the top wire: (emf1 - V)/R1 + (emf2 - V)/R2 = V/R3; current down R3 = V/R3
  'wo-two-loop': ({ emf1, emf2, R1, R2, R3 }) => (emf1 / R1 + emf2 / R2) / (1 / R1 + 1 / R2 + 1 / R3) / R3,
  // R in kΩ, C in μF, t in ms: τ = R C (ms)
  'wo-rc-charge': ({ R, C, emf, tms }) => emf * (1 - Math.exp(-tms / (R * C))),
  // drift speed v = I / (n e A) with I = V A / (ρ L): v = V / (ρ L n e), in mm/s
  'wo-wire': ({ V, L }) => (V / (RHO.copper * L * nCu * e)) * 1e3,
};

/**
 * Generator types: the checkable keys of an item in order: numbers, or { label: RegExp } / { factor } for the right
 * choice.
 */
const byType = {
  'cap-network': ({ C1, C2, C3, emf }) => {
    const Cp = C2 + C3;
    const Ceq = par(C1, Cp);
    const Q = Ceq * emf;
    return [Ceq, Q, Q / C1, (C2 * Q) / Cp, 0.5 * Ceq * emf * emf];
  },
  'cap-pair': ({ C1, C2, emf, how, ask }) => {
    const Ceq = how === 'series' ? par(C1, C2) : C1 + C2;
    return [{ Ceq, Q: Ceq * emf, U: 0.5 * Ceq * emf * emf, V1: (Ceq * emf) / C1 }[ask]];
  },
  'plate-c': ({ Acm2, dmm, kappa, V, ask }) => {
    const C = (kappa * eps0 * Acm2 * 1e-4) / (dmm * 1e-3);
    return [ask === 'C' ? C * 1e12 : C * V * 1e9];
  },
  'plate-change': ({ mode, change, f, ask }) => {
    const c = change === 'gap' ? 1 / f : f; // C ratio
    const bat = mode === 'battery';
    const E = change === 'gap' ? (bat ? 1 / f : 1) : bat ? 1 : 1 / f;
    return [{ factor: { Q: bat ? c : 1, V: bat ? 1 : 1 / c, U: bat ? c : 1 / c, E }[ask] }];
  },
  dielectric: ({ Acm2, dmm, V0, kappa, mode }) => {
    const C0 = (eps0 * Acm2 * 1e-4) / (dmm * 1e-3);
    const Q0 = C0 * V0;
    return [C0 * 1e12, Q0 * 1e9, mode === 'battery' ? kappa * Q0 * 1e9 : V0 / kappa, { label: mode === 'battery' ? /multiplied by/ : /divided by/ }];
  },
  'cap-share': ({ C1, V0, C2 }) => {
    const V = (C1 * V0) / (C1 + C2);
    return [C1 * V0, V, C2 * V, 0.5 * C1 * V0 * V0 - 0.5 * (C1 + C2) * V * V];
  },
  'battery-load': ({ emf, r, R, ask = 'P' }) => {
    const I = emf / (R + r);
    return [{ I, V: I * R, P: I * I * R }[ask]];
  },
  'wire-r': ({ metal, L, dmm }) => [(RHO[metal] * L) / ((Math.PI / 4) * (dmm * 1e-3) ** 2)],
  'wire-drift': ({ V, L }) => [(V / (RHO.copper * L * nCu * e)) * 1e3],
  'charge-count': ({ I, tmin }) => [(I * tmin * 60) / e / 1e20],
  'emf-r': ({ V1, I1, V2, I2 }) => {
    const r = (V1 - V2) / (I2 - I1);
    const emf = V2 + I2 * r;
    return [r, emf, V1 / I1, { label: /internal resistance/ }, (emf * emf) / (4 * r)];
  },
  heater: ({ P, V, hours, Vlow }) => [(V * V) / P, P / V, (P * hours) / 1000, (P * Vlow * Vlow) / (V * V)],
  ladder: (d) => [byId['wo-ladder'](d)],
  'two-loop': (d) => [byId['wo-two-loop'](d)],
  'two-loop-full': ({ emf1, emf2, R1, R2, R3 }) => {
    const V = (emf1 / R1 + emf2 / R2) / (1 / R1 + 1 / R2 + 1 / R3);
    const I2 = (emf2 - V) / R2;
    return [(emf1 - V) / R1, I2, V / R3, { label: I2 < 0 ? /Being charged/ : /Discharging/ }];
  },
  req: ({ R1, R2, R3 }) => [R1 + par(R2, R3)],
  divider: ({ emf, R1, R2 }) => [(emf * R2) / (R1 + R2)],
  'bulb-pair': ({ P1, P2, V }) => {
    const R1 = (V * V) / P1;
    const R2 = (V * V) / P2;
    const I = V / (R1 + R2);
    return [R1, R2, I, { label: new RegExp(`The \\$${P1}\\\\ `) }, I * I * R1];
  },
  'rc-charge': (d) => [byId['wo-rc-charge'](d)],
  'rc-discharge': ({ R, C, V0, tms }) => [V0 * Math.exp(-tms / (R * C))],
  'rc-time': ({ R, C, f, mode }) => [R * C * -Math.log(mode === 'charge' ? 1 - f : f)],
  'rc-switch': ({ emf, R1, R2, R3, C }) => {
    const I0 = emf / (R1 + par(R2, R3));
    return [I0, (emf - I0 * R1) / R3, emf / (R1 + R2), (emf * R2) / (R1 + R2), (R3 + par(R1, R2)) * C];
  },
  'rc-discharge-full': ({ C, V0, R, ts }) => {
    const T = R * C * 1e-3; // kΩ μF = ms
    return [T, V0 / R, C * V0 * Math.exp(-ts / T), 0.5 * C * 1e-6 * V0 * V0 * 1e3 * (1 - Math.exp((-2 * ts) / T))];
  },
};

/** The checkable keys an item carries, in order (numbers, or the right choice's label). */
function keysOf(it) {
  if (it.parts) return it.parts.filter((p) => p.kind).map((p) => (p.kind === 'answer' ? p.value : rightLabel(p)));
  if (it.kind === 'choice' || it.answer?.type === 'choice') return [rightLabel(it)];
  return [it.value ?? it.answer.value];
}

function assertKeys(it, want, where) {
  const got = keysOf(it);
  assert.equal(got.length, want.length, `${where}: ${got.length} keys, want ${want.length}`);
  want.forEach((w, i) => {
    if (typeof w === 'number') close(got[i], w, `${where} key ${i + 1}`);
    else if (w.factor !== undefined) close(factorOf(got[i]), w.factor, `${where} key ${i + 1} (${got[i]})`, 0.005);
    else assert.match(got[i], w.label, `${where} key ${i + 1}`);
  });
}

/** Every checkable number accepts its own key and its shown value; every choice is explained. */
function assertCheckable(it, where) {
  const nums = it.parts ? it.parts.filter((p) => p.kind === 'answer') : it.kind === 'answer' ? [it] : [];
  for (const p of nums) {
    assert.ok(p.check(String(p.value)), `${where}: rejects its own key`);
    assert.equal(check({ type: 'number', value: p.value, tol: Math.abs(p.value) * 0.015 }, p.accept).ok, true, `${where}: accept ${p.accept}`);
    assert.match(p.key, /^\$.+\$$/, `${where}: key is TeX`);
  }
  const lists = it.parts ? it.parts.filter((p) => p.kind === 'choice') : it.choices ? [it] : [];
  for (const l of lists) for (const c of l.choices) assert.ok(c.why?.trim(), `${where}: choice ${c.id} has no why`);
}

const steps = (x) => [x.solution].flat().filter(Boolean);

// ---------------------------------------------------------------- tests

test('circuits: four topics, every item in exactly one, at least ten each', () => {
  assert.deepEqual(section.topics.map((t) => t.id), TOPICS);
  const placed = section.topics.flatMap((t) => t.items);
  assert.equal(new Set(placed).size, placed.length, 'an item is in two topics');
  assert.deepEqual([...placed].sort(), section.items.map((i) => i.id).sort());
  for (const t of section.topics) assert.ok(t.items.length >= 10, `${t.id}: ${t.items.length} items`);
  assert.ok(section.items.length >= 40);
  // the items that existed before the topics keep their ids
  for (const id of ['q-cap-series', 'q-dielectric', 'q-isolated', 'q-wire-scale', 'q-terminal', 'q-bulb-r', 'q-series-bulbs', 'q-parallel-r', 'q-tau', 'q-cap-energy', 'q-drift', 'q-meters', 'blanks-rc', 'wo-cap-network', 'wo-real-battery', 'wo-ladder', 'wo-two-loop', 'wo-rc-charge', 'wo-wire', 'wo-rc-derive', 'explain-rc']) item(id);
});

test('circuits: generators: at least two per topic, and every item type names one', () => {
  const types = new Set(section.generators.map((g) => g.type));
  assert.equal(types.size, section.generators.length);
  for (const t of TOPICS) assert.ok(section.generators.filter((g) => g.topic === t).length >= 2, `${t}: fewer than 2 generators`);
  for (const g of section.generators) assert.ok(byType[g.type], `${g.type}: no hand calculation`);
  const topicOf = new Map(section.topics.flatMap((t) => t.items.map((id) => [id, t.id])));
  for (const it of section.items) if (it.type) {
    const g = section.generators.find((x) => x.type === it.type);
    assert.ok(g, `${it.id}: type ${it.type} has no generator`);
    assert.equal(g.topic, topicOf.get(it.id), `${it.id}: its generator is in another topic`);
  }
});

test('circuits: kinds, explained choices, step-by-step solutions, hints', () => {
  const { items } = section;
  assert.ok(items.filter((i) => i.kind === 'try' && i.answer.type === 'choice').length >= 20);
  assert.ok(items.filter((i) => i.kind === 'try' && i.answer.type === 'number').length >= 8);
  assert.ok(items.filter((i) => i.kind === 'written').length >= 8);
  for (const i of items) {
    for (const c of i.choices ?? []) assert.ok(c.why?.trim() && !/option [A-E]\b/.test(c.why), `${i.id}/${c.id}: why`);
    if (i.kind === 'explain') continue;
    const n = steps(i).length;
    assert.ok(n >= (i.kind === 'try' && i.answer.type === 'choice' ? 2 : 3), `${i.id}: ${n} solution steps`);
    if (i.kind === 'workout' || i.kind === 'written') assert.ok(i.hints.length >= 2, `${i.id}: progressive hints`);
    if (i.kind === 'written') {
      assert.ok(i.parts.some((p) => p.kind) && i.parts.some((p) => !p.kind), `${i.id}: checkable parts and a part on paper`);
      for (const p of i.parts) assert.ok(p.solution?.trim(), `${i.id} ${p.label}: part solution`);
      assert.ok(i.rubric.length >= 1);
      assertCheckable(i, i.id);
    }
  }
});

test('circuits: fixed keys match hand calculations', () => {
  let n = 0;
  for (const it of section.items) {
    if (byId[it.id]) {
      close(it.answer.value, byId[it.id](it.data), it.id);
      n++;
    } else if (it.type && it.data) {
      assertKeys(it, byType[it.type](it.data), it.id);
      n++;
    }
  }
  assert.ok(n >= 20, `only ${n} fixed items keyed by hand`);
  // the textbook numbers, written out
  close(item('wo-cap-network').answer.value, 8, 'wo-cap-network');
  close(item('wo-real-battery').answer.value, 8, 'wo-real-battery');
  close(item('wo-ladder').answer.value, 1, 'wo-ladder');
  close(item('wo-two-loop').answer.value, 2, 'wo-two-loop');
  close(item('wo-rc-charge').answer.value, 9 * (1 - Math.exp(-1.5)), 'wo-rc-charge');
  close(item('n-req').answer.value, 8, 'n-req');
  close(item('n-divider').answer.value, 3, 'n-divider');
  close(item('n-half-time').answer.value, 1000 * Math.LN2, 'n-half-time');
  close(item('n-cap-pair').answer.value, 0.5 * 2 * 144, 'n-cap-pair');
  assertKeys(item('wr-emf-r'), [0.5, 12, 5.5, { label: /internal/ }, 72], 'wr-emf-r');
  assertKeys(item('wr-cap-share'), [48, 8, 16, 96], 'wr-cap-share');
  assertKeys(item('wr-two-loop'), [2.25, -0.375, 1.875, { label: /Being charged/ }], 'wr-two-loop'); // V_top = 7.5 V
  assertKeys(item('wr-rc-switch'), [18 / 5.4, (18 - (18 / 5.4) * 3) / 4, 2, 12, 60], 'wr-rc-switch');
  assertKeys(item('q-connected-pull'), [{ factor: 0.5 }], 'q-connected-pull');
});

test('circuits: fixed choice keys with computed labels', () => {
  const label = (id) => rightLabel(item(id));
  assert.match(label('q-series-voltage'), /\$9\.00\\/); // Q = 1.5·12 = 18 μC on 2 μF
  assert.match(label('q-power-parallel'), /72\.0 W vs 24\.0 W/);
  assert.match(label('q-max-power'), /^\$2\.0\\ \\Omega\$ \(18\.0 W\)/); // 12²/(4·2)
  assert.match(label('q-voltmeter-load'), /^\$4\.00\\/); // 12 · 5/15
  assert.match(label('q-rc-energy'), /^\$7\.20\\/); // ½ · 100 μF · 144
  assert.match(label('q-rc-longtime'), /^\$2\.00\\/); // 12/(2 + 4)
  assert.match(label('q-bulb-remove'), /A gets dimmer, B gets brighter/);
  assert.match(label('q-c-depends'), /same/);
  assert.match(label('q-ohmic'), /cooler/);
});

test('circuits: generated items are deterministic and keyed by hand', () => {
  for (const g of section.generators) {
    for (let s = 1; s <= 120; s++) {
      const it = g.generate(rng(s));
      const where = `${g.type} seed ${s}`;
      assert.deepEqual(keysOf(g.generate(rng(s))), keysOf(it), `${where}: not deterministic`);
      assertKeys(it, byType[g.type](it.data), where);
      assertCheckable(it, where);
      assert.ok(steps(it).length >= 3, `${where}: solution steps`);
      assert.ok(it.hints.length >= 2, `${where}: hints`);
      assert.ok(!/NaN|Infinity|undefined/.test(JSON.stringify([it.prompt, it.solution, it.parts ?? null, it.choices ?? null, it.key ?? null])), `${where}: bad number in the text`);
      for (const n of keysOf(it).filter((k) => typeof k === 'number')) assert.ok(Number.isFinite(n) && n !== 0, `${where}: key ${n}`);
    }
  }
});

test('circuits: workout beats\' New numbers match the generator math', () => {
  for (const it of section.items.filter((i) => i.generate)) {
    for (let s = 1; s <= 20; s++) {
      const g = it.generate(rng(s));
      assert.deepEqual(it.generate(rng(s)), g, `${it.id} seed ${s} not deterministic`);
      close(g.answer.value, byId[it.id](g.data), `${it.id} seed ${s}`);
      assert.ok(check(g.answer, String(g.answer.value)).ok);
    }
  }
});
