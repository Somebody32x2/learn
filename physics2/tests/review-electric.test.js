// Final review, section `electric`: every key re-derived by an independent closed-form hand calculation, for the fixed
// items and many seeds of every generator (constants typed here, not imported from the model).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import section from '../review/electric.js';
import { rng } from '../../lectern/src/core/hash.js';
import { check } from '../../lectern/src/core/answer.js';

const k = 8.99e9;
const eps0 = 8.85e-12;
const e = 1.602e-19;
const mp = 1.673e-27;
const me = 9.109e-31;
const g = 9.8;
const close = (got, want, rel = 0.01) => assert.ok(Math.abs(got - want) <= rel * Math.abs(want), `${got} vs ${want}`);
const item = (id) => {
  const it = section.items.find((x) => x.id === id);
  assert.ok(it, `no item ${id}`);
  return it;
};
const numericBlanks = (it) => {
  const out = {};
  for (const line of it.lines) for (const part of line) if (part && typeof part === 'object' && part.blanks)
    for (const [id, b] of Object.entries(part.blanks)) if (b.answer.type === 'number') out[id] = b.answer.value;
  return out;
};
const deg = (x, y) => ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
const rightLabel = (x) => {
  const id = typeof x.answer === 'object' ? x.answer.value : x.answer;
  return x.choices.find((c) => c.id === id).label;
};

/** A typed answer (an item or part with check): takes the hand value, rejects 5 % off (angles: 3° off) and its own accept. */
function takes(x, want, where) {
  assert.ok(x.check(String(want)).ok ?? x.check(String(want)), `${where}: rejects its hand value ${want}`);
  const bad = want * 1.05 + (/circ/.test(x.key) ? 3 : 0);
  const off = x.check(String(bad));
  assert.ok(!(off.ok ?? off), `${where}: takes ${bad} for ${want}`);
  const ok = x.check(x.accept);
  assert.ok(ok.ok ?? ok, `${where}: rejects its own accept ${x.accept}`);
}

// ---------------------------------------------------------------- hand calculations from an item's data

/** One-answer items (workouts and their generated short-answer versions). */
const hand1 = {
  'net-force-line': ({ Q1, Q2, a, b }) => ((k * Q1 * 1e-12) / b ** 2 + (k * Q2 * 1e-12) / (b - a) ** 2) * 1e3, // mN, +x
  'field-midpoint': ({ q1, q2, d }) => ((k * (q1 + q2) * 1e-6) / (d / 2) ** 2) / 1e3, // kN/C, both toward -q
  'sphere-inside': ({ Q, R, f }) => (k * Q * 1e-9 * f * R) / R ** 3, // kQr/R^3
  'proton-speed': ({ dV }) => Math.sqrt((2 * e * dV) / mp) / 1e3, // km/s
  'pair-work': ({ Q, q, r }) => ((k * Q * q * 1e-12) / r) * 1e3, // mJ
};
const WORKOUT_TYPE = { 'wo-net-force': 'net-force-line', 'wo-midpoint-field': 'field-midpoint', 'wo-sphere': 'sphere-inside', 'wo-proton-speed': 'proton-speed', 'wo-pair-work': 'pair-work' };

/**
 * Written problems: the checkable parts' hand values in order (numbers for answer parts, a label test for choice
 * parts).
 */
const handParts = {
  'force-2d': ({ q0, q1, x1, q2, y2 }) => {
    const Fx = (-k * q0 * q1 * 1e-12) / x1 ** 2; // q1 on +x: repulsion pushes q0 toward -x
    const Fy = (-k * q0 * q2 * 1e-12) / y2 ** 2;
    return [Math.abs(Fx), Math.abs(Fy), Fx, Fy, Math.hypot(Fx, Fy), deg(Fx, Fy)];
  },
  square: ({ q, a }) => {
    const Fadj = (k * (q * 1e-6) ** 2) / a ** 2;
    return [Fadj, Fadj / 2, Fadj * (Math.SQRT2 + 0.5), (l) => /away from the center/.test(l)];
  },
  hanging: ({ m, L, theta }) => {
    const t = (theta * Math.PI) / 180;
    const r = 2 * L * Math.sin(t);
    const F = (m / 1000) * g * Math.tan(t);
    return [r * 100, F * 1e3, (r * Math.sqrt(F / k)) / 1e-9];
  },
  'charge-share': ({ qa, qb, r }) => {
    const each = (qa + qb) / 2;
    return [(k * Math.abs(qa * qb) * 1e-12) / r ** 2, each, (k * each * each * 1e-12) / r ** 2, (l) => l === 'Repulsive'];
  },
  'field-2d': ({ q1, q2, x2, py }) => {
    const r2 = Math.hypot(x2, py);
    const Ex = (k * q2 * 1e-9 * -x2) / r2 ** 3;
    const Ey = (k * q1 * 1e-9) / py ** 2 + (k * q2 * 1e-9 * py) / r2 ** 3;
    return [(k * Math.abs(q1) * 1e-9) / py ** 2, (k * Math.abs(q2) * 1e-9) / r2 ** 2, Ex, Ey, Math.hypot(Ex, Ey), deg(Ex, Ey)];
  },
  'ring-axis': ({ Q, a, x }) => [(l) => /^Each bit/.test(l), (k * Math.abs(Q) * 1e-9 * x) / (x * x + a * a) ** 1.5, (l) => l === 'Zero', (a / Math.SQRT2) * 100],
  rod: ({ Q, L, y }) => [Q / L, (k * Q * 1e-9) / (y * Math.sqrt(y * y + (L * L) / 4)), (l) => /smaller/.test(l)],
  shell: ({ q, Qs, a, r3 }) => [-q, q + Qs, (k * Math.abs(q) * 1e-9) / (a / 2) ** 2, (l) => l === 'Zero', (k * Math.abs(q + Qs) * 1e-9) / r3 ** 2, (l) => l === (q + Qs > 0 ? 'Radially outward' : 'Radially inward')],
  coax: ({ l1, l2, a, r3 }) => [-l1, l1 + l2, (2 * k * Math.abs(l1) * 1e-9) / (a / 2), (l) => l === 'Zero', (2 * k * Math.abs(l1 + l2) * 1e-9) / r3],
  'potential-points': ({ q1, q2, x2, py, q }) => {
    const V1 = (k * q1 * 1e-9) / py;
    const V2 = (k * q2 * 1e-9) / Math.hypot(x2, py);
    return [V1, V2, V1 + V2, q * (V1 + V2), (l) => /scalar/.test(l)];
  },
  'release-speed': ({ Q, q, m, r1, r2 }) => {
    const U1 = (k * Q * q * 1e-12) / r1;
    const U2 = (k * Q * q * 1e-12) / r2;
    return [U1, U2, Math.sqrt((2 * (U1 - U2)) / (m / 1000)), Math.sqrt((2 * U1) / (m / 1000))];
  },
};
const WRITTEN_HAND = { 'w-force-2d': 'force-2d', 'w-square': 'square', 'w-hanging': 'hanging', 'w-field-2d': 'field-2d', 'w-ring': 'ring-axis', 'w-rod': 'rod', 'w-shell': 'shell', 'w-coax': 'coax', 'w-potential-points': 'potential-points', 'w-release': 'release-speed' };

function checkParts(it, hand, where) {
  const want = hand(it.data);
  const asked = it.parts.filter((p) => p.kind);
  assert.equal(asked.length, want.length, `${where}: ${asked.length} checkable parts, ${want.length} hand values`);
  assert.ok(it.parts.some((p) => !p.kind), `${where}: no part on paper`);
  asked.forEach((p, i) => {
    const w = `${where} part ${p.label}`;
    assert.ok(p.solution?.trim(), `${w}: no solution`);
    if (p.kind === 'choice') {
      assert.ok(want[i](rightLabel(p)), `${w}: right choice is "${rightLabel(p)}"`);
      for (const c of p.choices) assert.ok(c.why?.trim(), `${w}/${c.id}: no why`);
    } else takes(p, want[i], w);
  });
}

// ---------------------------------------------------------------- tests

test('electric: four topics, every item in exactly one, enough of each kind', () => {
  assert.deepEqual(section.topics.map((t) => t.id), ['charge', 'field', 'gauss', 'potential']);
  const placed = section.topics.flatMap((t) => t.items);
  assert.deepEqual([...placed].sort(), section.items.map((i) => i.id).sort());
  assert.equal(new Set(placed).size, placed.length);
  assert.ok(section.items.length >= 40);
  for (const t of section.topics) {
    const its = t.items.map(item);
    assert.ok(its.length >= 10, `${t.id}: ${its.length} items`);
    assert.ok(its.some((i) => i.kind === 'try' && i.answer.type === 'choice'), `${t.id}: no quick choice`);
    assert.ok(its.some((i) => i.kind === 'written' || i.kind === 'workout'), `${t.id}: no exam problem`);
    assert.ok(section.generators.filter((gn) => gn.topic === t.id).length >= 2, `${t.id}: fewer than 2 generators`);
  }
  for (const i of section.items) for (const c of i.choices ?? []) assert.ok(c.why?.trim(), `${i.id}/${c.id} has no why`);
  for (const i of section.items) if (i.kind !== 'explain') assert.ok(Array.isArray(i.solution) && i.solution.length >= 2, `${i.id}: solution needs steps`);
  const types = new Set(section.generators.map((gn) => gn.type));
  for (const i of section.items) if (i.type !== undefined) assert.ok(types.has(i.type), `${i.id}: type ${i.type} has no generator`);
});

test('electric: fixed workout keys match hand calculations', () => {
  for (const [id, type] of Object.entries(WORKOUT_TYPE)) close(item(id).answer.value, hand1[type](item(id).data));
  close(item('wo-net-force').answer.value, -99.9);
  close(item('wo-midpoint-field').answer.value, 4495);
  close(item('wo-sphere').answer.value, 2697);
  // electron between plates: y = ½ (eV / m d) (L / v0)^2, in mm
  close(item('wo-deflection').answer.value, 0.5 * ((e * 80) / (me * 0.01)) * (0.05 / 2e7) ** 2 * 1e3);
});

test('electric: typed tries match hand calculations', () => {
  const want = {
    'n-electrons': 4.8e-9 / e / 1e10,
    'n-coulomb': (k * 3e-6 * 5e-6) / 0.12 ** 2,
    'n-zero-force': 0.9, // 3/(0.30 + s) = 2/s → s = 0.60 m beyond the -4 μC
    'n-electron-accel': (e * 3e4) / me / 1e15,
    'n-plates': 2e-6 / eps0 / 1e3,
    'n-plates-dv': -30, // ΔV = +Ed = +30 V, ΔU = -e ΔV
  };
  const typedTries = section.items.filter((i) => i.kind === 'try' && i.answer.type !== 'choice').map((i) => i.id);
  assert.deepEqual(typedTries.sort(), Object.keys(want).sort());
  for (const [id, v] of Object.entries(want)) {
    close(item(id).answer.value, v);
    assert.ok(check(item(id).answer, String(v)).ok, id);
  }
});

test('electric: quick choices with numbers', () => {
  assert.match(rightLabel(item('q-quantization')), /4\.81 \\times 10\^\{-19\}/); // 3e
  assert.match(rightLabel(item('q-touch')), /\+2\.0.*0\.33/); // (+6 - 2)/2 each; 4/12 of the force
  assert.match(rightLabel(item('q-zero-opposite')), /x = -1\\,d/); // q/s^2 = 4q/(s + d)^2 → s = d
  assert.match(rightLabel(item('q-cube-flux')), /6\\varepsilon_0/);
  assert.match(rightLabel(item('q-zero-point')), /0\.667/);
  assert.match(rightLabel(item('q-coulomb-scale')), /0\.444/);
  assert.match(rightLabel(item('q-gauss-enclosed')), /-226/); // -2 nC / eps0
  assert.match(rightLabel(item('q-flux-angle')), /\$50\.0/);
  assert.match(rightLabel(item('q-field-from-v')), /2000.*\+x/);
});

test('electric: blanks keys', () => {
  // doubling the distance: point E ×1/4, line E ×1/2, sheet E ×1, point V ×1/2, Coulomb F ×1/4
  assert.deepEqual(numericBlanks(item('blanks-distance')), { p: 0.25, l: 0.5, s: 1, v: 0.5, f: 0.25 });
  assert.deepEqual(numericBlanks(item('blanks-energy')), {});
});

test('electric: written problems’ checkable parts match hand calculations', () => {
  for (const [id, type] of Object.entries(WRITTEN_HAND)) {
    const it = item(id);
    assert.equal(it.kind, 'written');
    assert.ok(it.hints.length >= 2 && it.rubric.length >= 1, `${id}: hints and rubric`);
    checkParts(it, handParts[type], id);
  }
  // spot values worked by hand
  assert.ok(item('w-hanging').parts[2].check('108').ok);
  assert.ok(item('w-shell').parts[1].check('-2').ok);
  assert.ok(item('w-coax').parts[0].check('-4').ok);
});

test('electric: workout generators are deterministic and keyed by hand', () => {
  for (const [id, type] of Object.entries(WORKOUT_TYPE)) {
    const it = item(id);
    for (let s = 1; s <= 60; s++) {
      const v = it.generate(rng(s));
      assert.deepEqual(it.generate(rng(s)).data, v.data, `${id} seed ${s} not deterministic`);
      close(v.answer.value, hand1[type](v.data));
      assert.ok(check(v.answer, String(v.answer.value)).ok);
    }
  }
});

test('electric: every generator, 200 seeds, keyed by hand', () => {
  for (const gn of section.generators) {
    for (let s = 1; s <= 200; s++) {
      const where = `${gn.type} seed ${s}`;
      const v = gn.generate(rng(`electric|${gn.type}|${s}`));
      assert.equal(JSON.stringify(gn.generate(rng(`electric|${gn.type}|${s}`))), JSON.stringify(v), `${where}: not deterministic`);
      assert.ok(Array.isArray(v.solution) && v.solution.length >= 3 && v.solution.every((x) => x.trim()), `${where}: step-by-step solution`);
      assert.ok(v.hints?.length >= 2, `${where}: hints`);
      assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify(v)), `${where}: NaN / undefined in text`);
      if (v.kind === 'answer') takes(v, hand1[gn.type](v.data), where);
      else {
        assert.equal(v.kind, 'written', where);
        checkParts(v, handParts[gn.type], where);
      }
    }
  }
});
