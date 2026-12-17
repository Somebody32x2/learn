// Final review, section `magnetism`: every numeric key re-derived by an independent closed-form hand calculation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import section from '../review/magnetism.js';
import { rng } from '../../lectern/src/core/hash.js';
import { check } from '../../lectern/src/core/answer.js';

const e = 1.602e-19;
const mp = 1.673e-27;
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

const hand = {
  // v = sqrt(2 e ΔV / m), r = m v / (e B), in cm
  'wo-cyclotron': ({ dV, B }) => ((mp * Math.sqrt((2 * e * dV) / mp)) / (e * B)) * 100,
  // F/L = μ0 I1 I2 / (2π d) = 2e-7 I1 I2 / d, d in cm, answer in μN
  'wo-wires': ({ I1, I2, d }) => ((2e-7 * I1 * I2) / (d / 100)) * 1e6,
  'wo-sliding-bar': ({ B, L, v, R }) => ((B * L * v) / R) * 1e3, // mA
  // A in cm², dt in ms: N A ΔB / Δt
  'wo-coil': ({ N, A, B1, B2, dt }) => (N * A * 1e-4 * Math.abs(B2 - B1)) / (dt / 1e3),
  'wo-generator': ({ N, A, B, f }) => N * A * B * 2 * Math.PI * f, // peak emf, V
};

test('magnetism: structure (tries, workouts, proof, every choice explained)', () => {
  const { items } = section;
  assert.ok(items.filter((i) => i.kind === 'try').length >= 10);
  assert.ok(items.filter((i) => i.kind === 'workout').length >= 5);
  assert.ok(items.some((i) => i.kind === 'workout' && i.answer.type === 'proof'));
  for (const i of items) for (const c of i.choices ?? []) assert.ok(c.why?.trim(), `${i.id}/${c.id} has no why`);
  for (const i of items) if (i.kind === 'try') assert.equal(i.answer.type, 'choice', `${i.id}: numeric try needs a hand key`);
});

test('magnetism: fixed workout keys match hand calculations', () => {
  for (const [id, f] of Object.entries(hand)) close(item(id).answer.value, f(item(id).data));
  close(item('wo-wires').answer.value, 600);
  close(item('wo-sliding-bar').answer.value, 600);
  close(item('wo-coil').answer.value, 2.5);
  // RL: I = (emf/R)(1 - e^{-t R / L}) = 2 (1 - e^{-0.8})
  close(item('wo-rl').answer.value, (12 / 6) * (1 - Math.exp((-0.04 * 6) / 0.3)));
});

test('magnetism: blanks keys', () => {
  // wire B ∝ 1/r, loop B ∝ 1/R, solenoid B ∝ n, radius r = mv/(qB) ∝ 1/B
  assert.deepEqual(numericBlanks(item('blanks-scaling')), { w: 0.5, l: 0.5, s: 2, r: 0.5 });
});

test('magnetism: generated variants are deterministic and keyed by hand', () => {
  for (const it of section.items.filter((i) => i.generate)) {
    assert.ok(hand[it.id], `${it.id}: no hand calculation`);
    for (let s = 1; s <= 10; s++) {
      const g = it.generate(rng(s));
      assert.deepEqual(it.generate(rng(s)), g, `${it.id} seed ${s} not deterministic`);
      close(g.answer.value, hand[it.id](g.data));
      assert.ok(check(g.answer, String(g.answer.value)).ok);
    }
  }
});
