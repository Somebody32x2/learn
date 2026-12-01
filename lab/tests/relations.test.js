import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseSet,
  parsePairs,
  fromPairs,
  compileRule,
  fromRule,
  pairsOf,
  countOf,
  properties,
  kindOf,
  reflexiveClosure,
  symmetricClosure,
  transitiveClosure,
  equivalenceClosure,
  classes,
  order,
  functionInfo,
  added,
  RelError,
  cycles,
} from '../src/math/relations.js';

const rel = (rule, A, B = A, pv = {}) => fromRule(compileRule(rule), A, B, pv);
const holds = (P) => Object.entries(P).filter(([, v]) => v.holds).map(([k]) => k).sort();

test('sets: lists, ranges, letters, duplicates', () => {
  assert.deepEqual(parseSet('1,2,3,4'), [1, 2, 3, 4]);
  assert.deepEqual(parseSet('{1..5}'), [1, 2, 3, 4, 5]);
  assert.deepEqual(parseSet('-2 .. 2, 10, 2'), [-2, -1, 0, 1, 2, 10]);
  assert.deepEqual(parseSet('a..d'), ['a', 'b', 'c', 'd']);
  assert.deepEqual(parseSet('a b c'), ['a', 'b', 'c']);
  assert.deepEqual(parseSet(''), []);
  assert.throws(() => parseSet('1..100'), RelError);
  assert.throws(() => parseSet('5..1'), RelError);
  assert.throws(() => parseSet('1, ?'), RelError);
});

test('pairs: parentheses and arrows, membership checked', () => {
  assert.deepEqual(parsePairs('{(1,2), (2, 3)}'), [[1, 2], [2, 3]]);
  assert.deepEqual(parsePairs('a->b, b→c'), [['a', 'b'], ['b', 'c']]);
  assert.deepEqual(parsePairs(''), []);
  assert.throws(() => parsePairs('(1,2) 7'), RelError);
  const A = [1, 2, 3];
  const M = fromPairs(parsePairs('(1,2),(2,3)'), A);
  assert.deepEqual(pairsOf(M), [[0, 1], [1, 2]]);
  assert.throws(() => fromPairs([[1, 5]], A), /5 is not in/);
});

test('rules: comparisons, divides, congruence, chains, implicit products, logic', () => {
  const t = (s, x, y, pv) => compileRule(s).test(x, y, pv);
  assert.equal(t('x | y', 3, 12), true);
  assert.equal(t('x | y', 3, 13), false);
  assert.equal(t('x ∤ y', 3, 13), true);
  assert.equal(t('x mod 3 = y mod 3', 2, 8), true);
  assert.equal(t('x mod 3 = y mod 3', -1, 2), true, 'mod is never negative');
  assert.equal(t('x ≡ y (mod 4)', 1, 9), true);
  assert.equal(t('x ≡ y mod 4', 1, 10), false);
  assert.equal(t('x ≡ y (mod n)', 1, 6, { n: 5 }), true);
  assert.equal(t('y = 2x mod 7', 5, 3), true);
  assert.equal(t('y = 2x mod 7', 5, 4), false);
  assert.equal(t('1 <= x < y <= 3', 1, 3), true);
  assert.equal(t('1 <= x < y <= 3', 1, 4), false);
  assert.equal(t('x ≤ y and not x = y', 2, 2), false);
  assert.equal(t('x + y = 5 or xy = 6', 2, 3), true);
  assert.equal(t('abs(x - y) <= 1', 4, 5), true);
  assert.equal(t('gcd(x, y) = 1', 4, 9), true);
  assert.equal(t('x^2 + y^2 = 25', 3, -4), true);
  assert.equal(t('x / y = 2', 1, 0), false, 'division by zero is never true');
  assert.deepEqual(compileRule('x ≡ y (mod n)').params, ['n']);
  assert.equal(compileRule('x mod 3 = y mod 3').tex, 'x \\bmod 3 = y \\bmod 3');
  assert.equal(compileRule('x | y').tex, 'x \\mid y');
  assert.equal(compileRule('y = 2x mod 7').tex, 'y = 2x \\bmod 7');
  assert.equal(compileRule('x ≡ y (mod 3)').tex, 'x \\equiv y \\pmod{3}');
  assert.equal(compileRule('1 <= x < y').tex, '1 \\le x < y');
  assert.throws(() => compileRule('x + y'), /condition/);
  assert.throws(() => compileRule('x <'), RelError);
  assert.throws(() => compileRule('x ≡ y'), /modulus/);
  assert.throws(() => compileRule('foo(x) = y'), /Unknown word/);
  assert.throws(() => compileRule('alert(1)'), RelError);
  assert.throws(() => compileRule(''), RelError);
});

test('divides on 1..6 is a partial order (not total) with the textbook Hasse diagram', () => {
  const A = parseSet('1..6');
  const M = rel('x | y', A);
  const P = properties(M);
  assert.deepEqual(holds(P), ['antisymmetric', 'reflexive', 'transitive']);
  assert.deepEqual(P.symmetric.witness, [0, 1]); // 1 | 2 but 2 ∤ 1
  assert.equal(kindOf(P), 'partial');
  const O = order(M);
  const cover = O.covers.map(([i, j]) => `${A[i]}<${A[j]}`).sort();
  assert.deepEqual(cover, ['1<2', '1<3', '1<5', '2<4', '2<6', '3<6'].sort());
  assert.deepEqual(O.minimal.map((i) => A[i]), [1]);
  assert.deepEqual(O.maximal.map((i) => A[i]), [4, 5, 6]);
  assert.equal(A[O.least], 1);
  assert.equal(O.greatest, null);
  assert.equal(O.total, false);
  assert.deepEqual(O.rank, [0, 1, 1, 2, 1, 2]);
  assert.equal(O.strict, false);
});

test('≤ is a total order; < is a strict order with the same covers', () => {
  const A = parseSet('1..4');
  const le = order(rel('x <= y', A));
  assert.equal(le.total, true);
  assert.deepEqual(le.covers, [[0, 1], [1, 2], [2, 3]]);
  assert.equal(le.least, 0);
  assert.equal(le.greatest, 3);
  const P = properties(rel('x < y', A));
  assert.equal(kindOf(P), 'strict');
  assert.equal(P.asymmetric.holds, true);
  assert.deepEqual(order(rel('x < y', A)).covers, [[0, 1], [1, 2], [2, 3]]);
});

test('congruence mod 3 and same parity are equivalences with the expected classes', () => {
  const A = parseSet('1..7');
  const M = rel('x mod 3 = y mod 3', A);
  const P = properties(M);
  assert.equal(kindOf(P), 'equivalence');
  assert.equal(P.antisymmetric.holds, false);
  assert.deepEqual(classes(M).map((c) => c.map((i) => A[i])), [[1, 4, 7], [2, 5], [3, 6]]);
  const par = rel('x ≡ y (mod 2)', A);
  assert.deepEqual(classes(par).map((c) => c.map((i) => A[i])), [[1, 3, 5, 7], [2, 4, 6]]);
  assert.equal(countOf(par), 16 + 9);
});

test('a non-transitive relation names its counterexample; the closures fix each property', () => {
  const A = parseSet('1..4');
  const M = rel('abs(x - y) <= 1', A);
  const P = properties(M);
  assert.equal(P.reflexive.holds, true);
  assert.equal(P.symmetric.holds, true);
  assert.equal(P.transitive.holds, false);
  const [i, j, k] = P.transitive.witness;
  assert.ok(M[i][j] && M[j][k] && !M[i][k]);
  const T = transitiveClosure(M);
  assert.equal(countOf(T), 16);
  assert.equal(properties(T).transitive.holds, true);
  // a chain 1 → 2 → 3 → 4: Warshall adds exactly the three longer jumps
  const chain = fromPairs(parsePairs('(1,2),(2,3),(3,4)'), A);
  const C = transitiveClosure(chain);
  assert.deepEqual(added(chain, C).map(([a, b]) => [A[a], A[b]]), [[1, 3], [1, 4], [2, 4]]);
  assert.equal(countOf(reflexiveClosure(chain)), 7);
  assert.deepEqual(pairsOf(symmetricClosure(chain)).length, 6);
  const E = equivalenceClosure(fromPairs(parsePairs('(1,2),(3,4)'), A));
  assert.deepEqual(classes(E), [[0, 1], [2, 3]]);
  // a cycle closes to everything
  const cyc = fromPairs(parsePairs('(1,2),(2,3),(3,1)'), [1, 2, 3]);
  assert.equal(countOf(transitiveClosure(cyc)), 9);
});

test('irreflexive, asymmetric and antisymmetric witnesses', () => {
  const A = [1, 2, 3];
  const M = fromPairs(parsePairs('(1,1),(1,2),(2,1)'), A);
  const P = properties(M);
  assert.deepEqual(P.reflexive.witness, [1]);
  assert.deepEqual(P.irreflexive.witness, [0]);
  assert.deepEqual(P.antisymmetric.witness, [0, 1]);
  assert.deepEqual(P.asymmetric.witness, [0, 0]);
  assert.equal(P.symmetric.holds, true);
  assert.equal(P.transitive.holds, false); // 2 R 1, 1 R 2 but not 2 R 2
  assert.deepEqual(P.transitive.witness, [1, 0, 1]);
  const none = properties(fromPairs([], A));
  assert.deepEqual(holds(none), ['antisymmetric', 'asymmetric', 'irreflexive', 'symmetric', 'transitive']);
});

test('f(x) = 2x mod 7 is a bijection of 0..6 whose inverse is 4x mod 7', () => {
  const A = parseSet('0..6');
  const F = functionInfo(rel('y = 2x mod 7', A));
  assert.equal(F.isFunction, true);
  assert.equal(F.bijective, true);
  for (const [b, a] of F.inverse) assert.equal(A[a], (4 * A[b]) % 7);
  assert.deepEqual(cycles(F.image).map((c) => c.map((i) => A[i])), [[0], [1, 2, 4], [3, 6, 5]]);
});

test('functions between two sets: injective, surjective, failures', () => {
  const A = parseSet('1..6');
  const B = parseSet('0..2');
  const F = functionInfo(rel('y = x mod 3', A, B));
  assert.equal(F.isFunction, true);
  assert.equal(F.surjective, true);
  assert.equal(F.injective, false);
  const [a1, a2, b] = F.collision;
  assert.equal(A[a1] % 3, B[b]);
  assert.equal(A[a2] % 3, B[b]);
  assert.equal(F.inverse, null);
  const sq = functionInfo(rel('y = x^2', parseSet('0..3'), parseSet('0..9')));
  assert.equal(sq.injective, true);
  assert.equal(sq.surjective, false);
  assert.deepEqual(sq.missed.slice(0, 2), [2, 3]);
  const notF = functionInfo(rel('y^2 = x', parseSet('0..4'), parseSet('-2..2')));
  assert.equal(notF.isFunction, false);
  assert.deepEqual(notF.noImage, [2, 3]); // 2 and 3 are not squares
  assert.deepEqual(notF.multi[0], [1, 1, 3]); // 1 → −1 and 1
});
