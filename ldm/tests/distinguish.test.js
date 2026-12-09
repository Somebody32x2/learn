import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dfa, machine, strings, accepts, sameLanguage } from '../model/automata.js';
import { parse, matches } from '../model/regex.js';
import {
  residual, distinguishingSuffix, suffixTable, pairwiseDistinguishable, minimalFromPredicate, subsetDFA, minimize,
  allDFAs, consistentDFA, noDFAWith, FAMILIES, NTH, EQ01, HAS11, NFA11, SUB11, MIN11, END, ENDS_AB,
} from '../model/distinguish.js';

const BIN = ['0', '1'];
const AB = ['a', 'b'];
const agree = (M, pred, n = 8) => strings(M.alphabet, n).find((x) => accepts(M, x) !== pred(x)) ?? null;

test('residual lists exactly the completing suffixes', () => {
  for (const x of strings(AB, 3)) {
    const r = residual(ENDS_AB, AB, x, 4);
    assert.deepEqual(r, strings(AB, 4).filter((z) => (x + z).endsWith('ab')), x);
  }
});

test('distinguishingSuffix is the shortest separating suffix, null exactly when residuals agree', () => {
  const pred = (x) => x.includes('11');
  for (const x of strings(BIN, 3)) for (const y of strings(BIN, 3)) {
    const z = distinguishingSuffix(pred, BIN, x, y, 5);
    const all = strings(BIN, 5).filter((w) => pred(x + w) !== pred(y + w));
    assert.equal(z, all[0] ?? null, `${x} ${y}`);
    assert.equal(z === null, residual(pred, BIN, x, 5).join() === residual(pred, BIN, y, 5).join());
  }
  // 0^i vs 0^j for 0^k1^k: the suffix 1^min(i, j)
  const t = suffixTable(EQ01, BIN, ['', '0', '00', '000', '0000'], 6);
  t.forEach((row, i) => row.forEach((z, j) => assert.equal(z, i === j ? null : '1'.repeat(Math.min(i, j)))));
});

test('pairwiseDistinguishable finds as many strings as the smallest DFA has states', () => {
  const cases = [[ENDS_AB, AB, 3], [HAS11, BIN, 3], [NTH(2), BIN, 4], [NTH(3), BIN, 8], [(x) => x.length % 3 === 0, AB, 3]];
  for (const [pred, alpha, k] of cases) {
    const xs = pairwiseDistinguishable(pred, alpha, 4, 5);
    assert.equal(xs.length, k);
    for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) assert.notEqual(distinguishingSuffix(pred, alpha, xs[i], xs[j], 5), null);
  }
  // 0^k 1^k keeps growing with the length bound
  assert.ok(pairwiseDistinguishable(EQ01, BIN, 5, 6).length > 5);
});

test('subsetDFA recognizes the NFA language, using reachable subsets only', () => {
  assert.equal(agree(SUB11.dfa, HAS11), null);
  assert.equal(sameLanguage(SUB11.dfa, NFA11, 9), null);
  // n-th symbol from the end: the subset DFA has 2^n states
  for (const n of [2, 3]) {
    const states = ['s0', ...Array.from({ length: n }, (_, i) => `s${i + 1}`)];
    const delta = { s0: { 0: 's0', 1: ['s0', 's1'] } };
    for (let i = 1; i < n; i++) delta[`s${i}`] = { 0: `s${i + 1}`, 1: `s${i + 1}` };
    const N = machine({ states, alphabet: BIN, start: 's0', finals: [`s${n}`], delta });
    const D = subsetDFA(N).dfa;
    assert.equal(agree(D, NTH(n)), null);
    assert.equal(D.states.length, 2 ** n);
  }
});

test('minimize merges exactly the states with equal residuals', () => {
  assert.equal(MIN11.dfa.states.length, 3);
  assert.equal(agree(MIN11.dfa, HAS11), null);
  // padded "ends in ab": duplicate states and an unreachable one
  const big = dfa(['a0', 'b0', 'a1', 'b1', 'z', 'u'], AB, 'a0', ['z'], {
    a0: { a: 'a1', b: 'b0' }, b0: { a: 'b1', b: 'a0' }, a1: { a: 'b1', b: 'z' }, b1: { a: 'a1', b: 'z' }, z: { a: 'a1', b: 'b0' }, u: { a: 'u', b: 'z' },
  });
  const m = minimize(big);
  assert.equal(agree(m.dfa, ENDS_AB), null);
  assert.equal(m.dfa.states.length, 3);
  assert.ok(m.blocks.flat().every((s) => s !== 'u'));
  // every pair of states in one block has equal residuals; states in different blocks do not
  const access = (q) => strings(AB, 4).find((x) => {
    let s = big.start;
    for (const c of x) s = big.delta[s][c][0];
    return s === q;
  });
  const reps = m.blocks.map((b) => b.map(access));
  for (const b of reps) for (const x of b) assert.equal(distinguishingSuffix(ENDS_AB, AB, b[0], x, 5), null);
  for (let i = 0; i < reps.length; i++) for (let j = i + 1; j < reps.length; j++) assert.notEqual(distinguishingSuffix(ENDS_AB, AB, reps[i][0], reps[j][0], 5), null);
  // the refinement rounds only ever split blocks
  for (let k = 1; k < m.rounds.length; k++) assert.ok(m.rounds[k].length > m.rounds[k - 1].length);
});

test('minimalFromPredicate builds a correct DFA that minimize cannot shrink', () => {
  const preds = [
    [ENDS_AB, AB], [HAS11, BIN], [NTH(3), BIN], [(x) => x.startsWith('ab'), AB],
    [(x) => [...x].filter((c) => c === '1').length % 3 === 0, BIN],
  ];
  for (const [pred, alpha] of preds) {
    const { dfa: M, access } = minimalFromPredicate(pred, alpha);
    assert.equal(agree(M, pred), null);
    assert.equal(minimize(M).dfa.states.length, M.states.length);
    assert.equal(access.length, M.states.length);
  }
});

test('allDFAs enumerates k^(k|Σ|) · 2^k machines', () => {
  assert.equal([...allDFAs(2, BIN)].length, 2 ** 4 * 4);
  assert.equal([...allDFAs(1, AB)].length, 2);
});

test('brute force: no smaller DFA recognizes the language, and the minimal size does', () => {
  const cases = [[ENDS_AB, AB, 3], [HAS11, BIN, 3], [NTH(2), BIN, 4], [(x) => x.length % 2 === 0, AB, 2], [(x) => x.startsWith('a'), AB, 3]];
  for (const [pred, alpha, k] of cases) {
    if (k - 1 <= 3) assert.ok(noDFAWith(pred, alpha, k - 1, 7), `no ${k - 1}-state DFA`);
    if (k <= 3) {
      const M = consistentDFA(k, alpha, strings(alpha, 7).map((x) => [x, pred(x)]));
      assert.ok(M);
      assert.equal(agree(M, pred), null);
    }
  }
  assert.equal(minimize(END).dfa.states.length, 3);
});

test('regular expression of the worked problem agrees with its NFA', () => {
  const re = parse('(0|1)*11(0|1)*');
  for (const x of strings(BIN, 8)) assert.equal(matches(re, x), accepts(NFA11, x), x);
});

test('workout families: the answer equals the brute-force minimum', () => {
  const params = [['ends', 'ab'], ['ends', 'bbb'], ['contains', 'aa'], ['contains', 'aba'], ['starts', 'ba'], ['count', 3, 'a'], ['length', 4], ['nth', 2]];
  for (const [family, ...args] of params) {
    const L = FAMILIES[family](...args);
    const { dfa: M } = minimalFromPredicate(L.pred, L.alphabet);
    assert.equal(agree(M, L.pred), null);
    assert.equal(pairwiseDistinguishable(L.pred, L.alphabet, 5, 6).length, M.states.length, family);
    if (M.states.length <= 4) assert.ok(noDFAWith(L.pred, L.alphabet, M.states.length - 1, 7), `${family} ${args}`);
  }
});
