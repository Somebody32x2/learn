import { test } from 'node:test';
import assert from 'node:assert/strict';
import { strings } from '../model/automata.js';
import { parse, lang } from '../model/regex.js';
import { concat, power, closureUpTo, inClosure, cut, sameSet, shortlex, starLayer, EX, POWER_SETS, STAR_SETS } from '../model/strings.js';

const AB = ['a', 'b'];
const N = 8;

/** Brute force: x ∈ A^k by trying every split into k pieces. */
function inPower(A, x, k) {
  if (k === 0) return x === '';
  for (let i = 0; i <= x.length; i++) if (A.includes(x.slice(i)) && inPower(A, x.slice(0, i), k - 1)) return true;
  return false;
}
const regexOf = (A) => (A.length ? `(${A.map((x) => x || 'λ').join('∪')})*` : '∅*');

test('concat is every xy, deduplicated, and not commutative', () => {
  assert.deepEqual(concat(['re', 'un'], ['do', 'set']), ['redo', 'undo', 'reset', 'unset']);
  assert.deepEqual(concat(['a', 'ab'], ['b', 'bb']), ['ab', 'abb', 'abbb']);
  assert.notDeepEqual(concat(['ab', 'b'], ['a', 'ba']), concat(['a', 'ba'], ['ab', 'b']));
  assert.deepEqual(concat(['a', 'ba'], ['']), ['a', 'ba']);
  assert.deepEqual(concat(['a'], []), []);
  for (const x of strings(AB, 5)) {
    const P = ['a', 'ab'];
    const Q = ['b', 'bb', ''];
    const brute = [...Array(x.length + 1).keys()].some((i) => P.includes(x.slice(0, i)) && Q.includes(x.slice(i)));
    assert.equal(concat(P, Q).includes(x), brute, x);
  }
});

test('power matches the split definition of A^k', () => {
  for (const A of [...POWER_SETS, ['', 'a'], []]) {
    for (let k = 0; k <= 3; k++) {
      const P = power(A, k);
      const brute = strings(AB, 6).filter((x) => inPower(A, x, k));
      assert.deepEqual(P.filter((x) => x.length <= 6), brute, `${A} ^ ${k}`);
    }
  }
  assert.deepEqual(power([], 0), ['']);
  assert.deepEqual(power(['a', 'aa'], 3), ['aaa', 'aaaa', 'aaaaa', 'aaaaaa']);
});

test('closureUpTo agrees with the regular expression (A)* and with inClosure', () => {
  for (const A of [...POWER_SETS, ...STAR_SETS, ['ab'], ['a'], AB, ['', 'b'], []]) {
    const C = closureUpTo(A, N);
    assert.deepEqual(C, lang(parse(regexOf(A)), AB, N), String(A));
    for (const x of strings(AB, N)) {
      assert.equal(inClosure(A, x), C.includes(x), `${A}: ${x}`);
      const c = cut(A, x);
      if (c) assert.equal(c.join(''), x);
    }
    assert.ok(C.includes(''), 'λ is always in A*');
  }
});

test('the three standard closures', () => {
  assert.deepEqual(closureUpTo(['a'], 5), ['', 'a', 'aa', 'aaa', 'aaaa', 'aaaaa']);
  assert.deepEqual(closureUpTo(AB, 6), strings(AB, 6));
  assert.deepEqual(closureUpTo(['ab'], 8), ['', 'ab', 'abab', 'ababab', 'abababab']);
});

test('set-builder descriptions used in the lecture hold up to length 10', () => {
  const afterA = (x) => [...x].every((c, i) => c !== 'b' || x[i - 1] === 'a');
  const evenRuns = (x) => (x.match(/b+/g) ?? []).every((r) => r.length % 2 === 0);
  for (const x of strings(AB, 10)) {
    assert.equal(inClosure(EX.D, x), afterA(x), x);
    assert.equal(inClosure(EX.E, x), evenRuns(x), x);
  }
  assert.deepEqual(EX.starChoices.filter((c) => c.witness === undefined).map((c) => c.id), ['b']);
  for (const c of EX.starChoices.filter((c) => c.witness !== undefined)) assert.notEqual(c.pred(c.witness), inClosure(EX.E, c.witness));
});

test('lecture keys: |A^n| for {a, ba}, PQ vs QP, try-concat, workout layers', () => {
  assert.deepEqual(EX.pow.map((p) => p.length), [1, 2, 4, 8]);
  assert.equal(EX.PQ.length, 3);
  assert.equal(EX.QP.length, 4);
  assert.ok(!sameSet(EX.ST, EX.TS));
  assert.deepEqual(shortlex(['b', 'a', 'b', '']), ['', 'a', 'b']);
  for (const A of STAR_SETS) for (const n of [4, 5]) {
    assert.deepEqual(starLayer(A, n), strings(AB, n).filter((x) => x.length === n && inClosure(A, x)));
  }
});
