import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dfa, accepts, runDFA, strings } from '../model/automata.js';
import { parse, matches } from '../model/regex.js';
import {
  firstRepeat, pumpLoop, prefixRepeat, chainMachine, unaryTable, unaryRun, allUnary, forcedLonger, exactCount, exactCountSet,
  unaryMachine, unaryLoopCase, NONREG, checkNonreg, SUSPECT, SUSPECT_PUMP, BRUTE, ZC, ZC_BAD, inZeroOne, STAR, TRY_NONREG, TRY_BOUND,
} from '../model/limits.js';

/** Every DFA over `alphabet` with states 0 … n−1 (start 0), as automata.js machines. */
function* allDFAs(n, alphabet) {
  const st = Array.from({ length: n }, (_, k) => `s${k}`);
  const cells = n * alphabet.length;
  for (let code = 0; code < n ** cells; code++) {
    const table = {};
    let c = code;
    for (const s of st) {
      table[s] = {};
      for (const a of alphabet) {
        table[s][a] = st[c % n];
        c = Math.floor(c / n);
      }
    }
    for (let mask = 0; mask < 1 << n; mask++) yield dfa(st, alphabet, 's0', st.filter((_, k) => mask & (1 << k)), table);
  }
}
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));

test('firstRepeat finds the earliest second visit', () => {
  assert.deepEqual(firstRepeat(['p', 'q', 'r', 'q', 'r']), [1, 3]);
  assert.deepEqual(firstRepeat(['a', 'b', 'a', 'b']), [0, 2]);
  assert.equal(firstRepeat(['a', 'b', 'c']), null);
  assert.deepEqual(SUSPECT_PUMP.run, runDFA(SUSPECT, '1111'));
});

test('going round a loop again, or skipping it, keeps the verdict (all DFAs with 2 states over {0, 1})', () => {
  for (const M of allDFAs(2, ['0', '1']))
    for (const x of strings(['0', '1'], 5)) {
      if (x.length < 2) continue;
      const p = pumpLoop(M, x);
      assert.ok(p.t >= 1 && p.t <= 2);
      assert.equal(accepts(M, p.longer), accepts(M, x));
      assert.equal(accepts(M, p.shorter), accepts(M, x));
      assert.equal(p.longer.length, x.length + p.t);
    }
});

test('Result A over {0, 1}: no DFA with at most 3 states accepts exactly {111}', () => {
  for (let n = 1; n <= 3; n++)
    for (const M of allDFAs(n, ['0', '1'])) {
      if (!accepts(M, '111')) continue;
      const longer = strings(['0', '1'], 3 + n).find((x) => x.length > 3 && accepts(M, x));
      assert.ok(longer !== undefined, 'a machine accepting 111 accepts nothing longer');
    }
});

test('forcedLonger matches a direct check with automata.js on every 3-state unary DFA', () => {
  let total = 0;
  let accepting = 0;
  for (const { next, finals } of allUnary(3)) {
    total++;
    const M = unaryMachine(next, finals);
    if (!accepts(M, '111')) continue;
    accepting++;
    assert.ok(['1111', '11111', '111111'].some((x) => accepts(M, x)));
  }
  assert.equal(total, 3 ** 3 * 2 ** 3);
  assert.equal(BRUTE.total, total);
  assert.equal(BRUTE.accepting, accepting);
  for (const [n, c] of [[2, 2], [3, 4], [4, 4], [4, 6]]) {
    const r = forcedLonger(n, c);
    assert.ok(r.all && r.max <= c + n, `n = ${n}, c = ${c}`);
  }
});

test('the chain machine has c + 2 states and accepts exactly {1^c}; c + 1 states never suffice', () => {
  for (let c = 0; c <= 6; c++) {
    const M = chainMachine(c);
    assert.equal(M.states.length, c + 2);
    for (const x of strings(['1'], c + 6)) assert.equal(accepts(M, x), x.length === c);
    assert.deepEqual(unaryRun(unaryTable(M).next, c + 2).at(-1), c + 1);
  }
  for (let c = 1; c <= 4; c++) {
    for (let n = 1; n <= c + 1; n++) assert.equal(exactCount(n, c), 0, `n = ${n}, c = ${c}`);
    if (c <= 3) assert.equal(exactCount(c + 2, c), fact(c + 1));
  }
});

test('exactCount agrees with languages computed by automata.js (4 states, {11})', () => {
  let count = 0;
  for (const { next, finals } of allUnary(4)) {
    const M = unaryMachine(next, finals);
    if (strings(['1'], 12).every((x) => accepts(M, x) === (x === '11'))) count++;
  }
  assert.equal(count, exactCount(4, 2));
  assert.equal(exactCountSet(4, [2]), count);
});

test('{11, 11111} needs at least 6 states', () => {
  assert.equal(TRY_BOUND, 6);
  for (let n = 1; n <= 5; n++) assert.equal(exactCountSet(n, [2, 5]), 0);
});

test('the counting attempt agrees with 0^n 1^n up to 00011 and accepts it', () => {
  const zo = (x) => /^0*1*$/.test(x) && 2 * x.split('').filter((c) => c === '0').length === x.length;
  for (const x of strings(['0', '1'], 9)) assert.equal(inZeroOne(x), zo(x));
  assert.deepEqual(prefixRepeat(ZC, '0', 3), [2, 3]);
  assert.ok(accepts(ZC, ZC_BAD) && !inZeroOne(ZC_BAD));
  for (const x of strings(['0', '1'], 4)) assert.equal(accepts(ZC, x), inZeroOne(x));
});

test('0*1* machine matches the regular expression (also written with | and ε)', () => {
  const E = parse('0*1*');
  const E2 = parse('(0|ε)*(1∪λ)*');
  for (const x of strings(['0', '1'], 8)) {
    assert.equal(accepts(STAR, x), matches(E, x));
    assert.equal(matches(E2, x), matches(E, x));
  }
});

test('every DFA with at most 3 states fails each non-regular language exactly as the proof says', () => {
  const by = { ab: ['a', 'b'], '01': ['0', '1'] };
  for (const L of NONREG) {
    const alpha = L.a === 'a' ? by.ab : by['01'];
    for (let N = 1; N <= 3; N++)
      for (const M of allDFAs(N, alpha)) {
        const x = L.base(N);
        const ok = !accepts(M, x) || [1, 2, 3].slice(0, N).some((t) => accepts(M, L.a.repeat(t) + x) && !L.in(L.a.repeat(t) + x));
        assert.ok(ok, `${L.id}: machine with ${N} states escapes`);
      }
    for (let N = 1; N <= 8; N++) assert.ok(checkNonreg(L, N));
  }
});

test('NONREG membership tests agree with their definitions', () => {
  const gen = {
    abb: (n) => 'a'.repeat(n) + 'b'.repeat(2 * n),
    abbb: (n) => 'a'.repeat(n) + 'b'.repeat(3 * n),
    aab: (n) => 'a'.repeat(2 * n) + 'b'.repeat(n),
    pal: (n) => '0'.repeat(n) + '1' + '0'.repeat(n),
  };
  for (const L of NONREG) {
    const alpha = L.a === 'a' ? ['a', 'b'] : ['0', '1'];
    for (const x of strings(alpha, 8)) {
      let want;
      if (gen[L.id]) want = Array.from({ length: 9 }, (_, n) => gen[L.id](n)).includes(x);
      else {
        const m = /^(0*)(1*)$/.exec(x);
        want = Boolean(m) && (L.id === 'le' ? m[1].length <= m[2].length : m[1].length < m[2].length);
      }
      assert.equal(L.in(x), want, `${L.id} on ${x}`);
    }
  }
});

test('the try-nonreg key: exactly the first choice is forced and outside the language', () => {
  assert.deepEqual(TRY_NONREG.map((c) => c.ok), [true, false, false, false]);
});

test('unaryLoopCase: the longer string is accepted and t is at most the number of states', () => {
  let seed = 7;
  const rnd = (k) => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed % k);
  for (let trial = 0; trial < 300; trial++) {
    const n = 3 + rnd(3);
    const next = Array.from({ length: n }, () => rnd(n));
    const c = n + rnd(4);
    const r = unaryLoopCase(next, c);
    assert.ok(r.t >= 1 && r.t <= n && r.j <= n);
    assert.ok(accepts(r.M, '1'.repeat(c)) && accepts(r.M, '1'.repeat(r.longer)));
  }
  assert.equal(unaryLoopCase([1, 2, 3, 1], 6).longer, 9);
});
