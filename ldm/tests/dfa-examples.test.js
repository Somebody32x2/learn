import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDFA, accepts, runDFA, strings } from '../model/automata.js';
import { parse, matches } from '../model/regex.js';
import {
  count, verify, PARITY, TABLE, ENDS1, ENDS1_ROWS, TWO, TWO_ODD, NUMERALS, ABM, AB_DESCS, AB_ANSWER, TINY,
  modMachine, design, designParams, DESIGN_FAMILIES,
} from '../model/dfa-examples.js';

const ALL01 = strings(['0', '1'], 8);
const ALLAB = strings(['a', 'b'], 8);

test('every lecture machine is a total DFA', () => {
  for (const M of [PARITY, TABLE, ENDS1, TWO, TWO_ODD, NUMERALS, ABM, ...Object.values(TINY), modMachine(3)]) assert.ok(isDFA(M));
});

test('the machines agree with regular expressions on all strings up to length 8', () => {
  const cases = [
    [PARITY, '0*(10*10*)*', ALL01],
    [ENDS1, '(0∪1)*1', ALL01],
    [NUMERALS, '0 | 1(0|1)*', ALL01],
    [ABM, '(a∪b)*ab(a∪b)*', ALLAB],
    [TINY.empty, '∅', ALLAB],
    [TINY.lambda, 'λ', ALLAB],
    [TINY.a, 'a', ALLAB],
  ];
  for (const [M, re, xs] of cases) {
    const E = parse(re);
    for (const x of xs) assert.equal(accepts(M, x), matches(E, x), `${re} on "${x}"`);
  }
});

test('two parities: F decides the language, the arrows stay', () => {
  for (const x of ALL01) {
    assert.equal(accepts(TWO, x), count(x, '0') % 2 === 0 && count(x, '1') % 2 === 1, x);
    assert.equal(accepts(TWO_ODD, x), x.length % 2 === 1, x);
    assert.equal(runDFA(TWO, x).at(-1), (count(x, '0') % 2 ? 'o' : 'e') + (count(x, '1') % 2 ? 'o' : 'e'), x);
  }
});

test('the remainder machine ends in the value mod m', () => {
  for (const m of [2, 3, 4, 5, 7]) {
    const M = modMachine(m);
    for (const x of strings(['0', '1'], 7)) assert.equal(Number(runDFA(M, x).at(-1)), parseInt(x || '0', 2) % m, `${m}: ${x}`);
  }
});

test('the language grid lists every string up to length 3 once, with the right verdict', () => {
  const flat = ENDS1_ROWS.flat();
  assert.deepEqual(flat.map((r) => r.x), strings(['0', '1'], 3));
  for (const r of flat) assert.equal(r.ok, r.x.endsWith('1'));
});

test('exactly one description of the try-language machine survives; the others have real witnesses', () => {
  assert.equal(AB_DESCS.find((d) => d.id === AB_ANSWER).pred('bbabaa'), true);
  for (const d of AB_DESCS) {
    if (d.id === AB_ANSWER) continue;
    assert.notEqual(accepts(ABM, d.witness), d.pred(d.witness), d.id);
  }
});

test('verify finds the first counterexample', () => {
  assert.equal(verify(ENDS1, (x) => x.includes('1')), '10');
  assert.equal(verify(ENDS1, (x) => x.endsWith('1')), null);
});

test('every design family builds a correct machine for every parameter choice', () => {
  const AB = ['a', 'b'];
  const words = ['', 'a', 'b', 'ab', 'ba', 'aa', 'bb', 'aba'];
  for (const family of DESIGN_FAMILIES) {
    for (const x of AB) for (const c of AB) for (const k of [1, 2, 3, 4]) for (const m of [2, 3, 4]) for (const p of ['aa', 'ab', 'ba', 'bb']) for (const w of words) {
      const r = k % m;
      const d = design(family, { x, c, k, m, r, p, w });
      assert.ok(isDFA(d.M));
      assert.equal(d.meaning.length, d.M.states.length, family);
      for (const s of ALLAB.filter((y) => y.length <= 6)) assert.equal(accepts(d.M, s), d.pred(s), `${family} ${s}`);
      for (const s of d.tests) assert.equal(accepts(d.M, s), d.pred(s));
    }
  }
});

test('design predicates mean what their text says (spot checks)', () => {
  assert.equal(design('exactly', { w: '' }).pred(''), true);
  assert.equal(design('exactly', { w: 'ab' }).pred('abb'), false);
  assert.equal(design('follow', { x: 'a' }).pred('abbab'), true);
  assert.equal(design('follow', { x: 'a' }).pred('aab'), false);
  assert.equal(design('avoid', { p: 'bb' }).pred('babab'), true);
  assert.equal(design('suffix', { p: 'ba' }).pred('abba'), true);
});

test('designParams produces usable problems', () => {
  let seed = 7;
  const next = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  const rand = { int: (a, b) => a + Math.floor(next() * (b - a + 1)), pick: (xs) => xs[Math.floor(next() * xs.length)] };
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    const { family, params } = designParams(rand);
    seen.add(family);
    assert.ok(isDFA(design(family, params).M));
  }
  assert.equal(seen.size, DESIGN_FAMILIES.length);
});
