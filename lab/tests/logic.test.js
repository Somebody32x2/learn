import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parse, parseList, tex, str, varsOf, evaluate, truthTable, classify, minterms, maxterms, qm, pattern, primeImplicants,
  simplest, canonicalDNF, canonicalCNF, compare, entails, assignment, kindWord, LogicError, N,
} from '../src/math/logic.js';

const { v, not, and, or, xor, imp, iff } = N;
const P = v('P');
const Q = v('Q');
const R = v('R');

/** Same truth value in every row over the union of their variables. */
function sameTruth(a, b) {
  assert.ok(compare(a, b).equivalent, `${str(a)} vs ${str(b)}`);
}

test('precedence: ¬ > ∧ > ⊕ > ∨ > → > ↔, → groups to the right', () => {
  assert.deepEqual(parse('P ∨ Q ∧ R'), or(P, and(Q, R)));
  assert.deepEqual(parse('¬P ∧ Q'), and(not(P), Q));
  assert.deepEqual(parse('P → Q → R'), imp(P, imp(Q, R)));
  assert.deepEqual(parse('P ↔ Q → R'), iff(P, imp(Q, R)));
  assert.deepEqual(parse('P | Q -> R'), imp(or(P, Q), R));
  assert.deepEqual(parse('P ∧ Q ∨ R'), or(and(P, Q), R));
  assert.deepEqual(parse('P xor Q or R'), or(xor(P, Q), R));
  assert.deepEqual(parse('P & Q xor R'), xor(and(P, Q), R));
  assert.deepEqual(parse('P <-> Q <-> R'), iff(iff(P, Q), R));
  assert.deepEqual(parse('(P → Q) → R'), imp(imp(P, Q), R));
  assert.deepEqual(parse('~~P'), not(not(P)));
});

test('every spelling of the operators, words and constants', () => {
  const target = iff(imp(and(not(P), Q), or(P, R)), xor(Q, R));
  for (const s of [
    '(¬P ∧ Q → P ∨ R) ↔ (Q ⊕ R)',
    '(~P & Q -> P | R) <-> (Q xor R)',
    '(!P && Q => P || R) <=> (Q ⊕ R)',
    '(not P and Q implies P or R) iff (Q xor R)',
    '(\\lnot P \\land Q \\to P \\lor R) \\leftrightarrow (Q \\oplus R)',
    "(P' * Q -> P + R) == (Q xor R)",
  ]) assert.deepEqual(parse(s), target, s);
  assert.deepEqual(parse('rain and not umbrella implies wet'), imp(and(v('rain'), not(v('umbrella'))), v('wet')));
  assert.deepEqual(parse('if P then Q'), imp(P, Q));
  assert.deepEqual(parse('T ∨ F'), or(N.k(true), N.k(false)));
  assert.deepEqual(varsOf(parse('wet ∧ Q ∨ P')), ['P', 'Q', 'wet']);
});

test('friendly errors', () => {
  const err = (s, re) => assert.throws(() => parse(s), (e) => e instanceof LogicError && re.test(e.message), s);
  err('P ∧', /missing after ∧/);
  err('P Q', /Missing an operator/);
  err('(P ∨ Q', /never closed/);
  err('P ∨ Q)', /without a matching/);
  err('∧ Q', /on its left/);
  err('P ∧ ∨ Q', /Two operators/);
  err('P # Q', /don't know the symbol/);
  err('()', /nothing inside/);
  err('', /Type a formula/);
  assert.deepEqual(parseList('P → Q, P'), [imp(P, Q), P]);
  assert.deepEqual(parseList('  '), []);
  assert.throws(() => parseList('P, '), /empty/);
});

test('TeX keeps the grouping visible', () => {
  assert.equal(tex(parse('P -> Q -> R')), 'P \\to (Q \\to R)');
  assert.equal(tex(parse('P ∨ Q ∧ R')), 'P \\lor (Q \\land R)');
  assert.equal(tex(parse('~(P & Q)')), '\\lnot (P \\land Q)');
  assert.equal(tex(parse('P & Q & R')), 'P \\land Q \\land R');
  assert.equal(tex(parse('p1 or rain_day')), 'p_{1} \\lor \\mathit{rain\\_day}');
});

test('truth table: a column per subformula in evaluation order, all-T row first', () => {
  const t = truthTable(parse('¬(P ∧ Q) ↔ ¬P ∨ ¬Q'));
  assert.deepEqual(t.vars, ['P', 'Q']);
  assert.deepEqual(t.columns.map((c) => str(c.node)), ['P ∧ Q', '¬(P ∧ Q)', '¬P', '¬Q', '¬P ∨ ¬Q', '¬(P ∧ Q) ↔ (¬P ∨ ¬Q)']);
  assert.deepEqual([...t.columns[0].values], [1, 0, 0, 0]);
  assert.deepEqual([...t.varCols[0].values], [1, 1, 0, 0]);
  assert.deepEqual([...t.varCols[1].values], [1, 0, 1, 0]);
  assert.equal(t.rootCols[0], t.columns.at(-1));
  assert.equal(evaluate(parse('P → Q'), { P: true, Q: false }), false);
});

test('tautologies, contradictions, contingencies', () => {
  const kind = (s) => classify(truthTable(parse(s)).rootCols[0].values);
  assert.equal(kind('((P → Q) ∧ P) → Q'), 'tautology');
  assert.equal(kind('((P → Q) ∧ ¬Q) → ¬P'), 'tautology');
  assert.equal(kind('((P ∧ Q) → R) ↔ (P → (Q → R))'), 'tautology');
  assert.equal(kind('P ∨ ¬P'), 'tautology');
  assert.equal(kind('P ∧ ¬P'), 'contradiction');
  assert.equal(kind('P → Q'), 'contingency');
  assert.equal(kind('((P → Q) ∧ Q) → P'), 'contingency');
  assert.equal(kind('T'), 'tautology');
  assert.equal(kind('F ∧ P'), 'contradiction');
});

test('equivalence and entailment', () => {
  assert.ok(compare(parse('¬(P ∧ Q)'), parse('¬P ∨ ¬Q')).equivalent);
  assert.ok(compare(parse('P → Q'), parse('¬Q → ¬P')).equivalent);
  assert.ok(compare(parse('P → Q'), parse('¬P ∨ Q')).equivalent);
  assert.ok(compare(parse('P ∧ (Q ∨ R)'), parse('(P ∧ Q) ∨ (P ∧ R)')).equivalent);
  const conv = compare(parse('P → Q'), parse('Q → P'));
  assert.equal(conv.equivalent, false);
  assert.deepEqual(conv.diff, [1, 2]); // rows TF and FT
  // different variable sets: P ∨ (Q ∧ ¬Q) ≡ P
  assert.ok(compare(parse('P ∨ (Q ∧ ¬Q)'), parse('P')).equivalent);

  const mp = entails(parseList('P → Q, P'), parse('Q'));
  assert.equal(mp.valid, true);
  assert.deepEqual(mp.support, [0]);
  const ac = entails(parseList('P → Q, Q'), parse('P'));
  assert.equal(ac.valid, false);
  assert.deepEqual(ac.counter, [2]); // P = F, Q = T
  assert.equal(entails([], parse('P ∨ ¬P')).valid, true);
  assert.equal(entails(parseList('P, ¬P'), parse('Q')).valid, true); // inconsistent premises
});

test('minterms, maxterms and the canonical forms', () => {
  const vals = truthTable(parse('P → Q')).rootCols[0].values;
  assert.deepEqual(minterms(vals), [0, 1, 3]);
  assert.deepEqual(maxterms(vals), [2]);
  assert.equal(str(canonicalDNF(vals, ['P', 'Q'])), '(¬P ∧ ¬Q) ∨ (¬P ∧ Q) ∨ (P ∧ Q)');
  assert.equal(str(canonicalCNF(vals, ['P', 'Q'])), '¬P ∨ Q');
  const f = parse('(P ∨ Q) → (P ∧ ¬R)');
  const fv = truthTable(f).rootCols[0].values;
  sameTruth(canonicalDNF(fv, ['P', 'Q', 'R']), f);
  sameTruth(canonicalCNF(fv, ['P', 'Q', 'R']), f);
});

test('Quine–McCluskey finds textbook minimal covers', () => {
  const pats = (n, ones, dc) => qm(n, ones, dc).terms.map((t) => pattern(t, n)).sort();
  // f(A,B,C,D) = Σm(4,8,10,11,12,15) + d(9,14) = AB′ + AC + BC′D′
  assert.deepEqual(pats(4, [4, 8, 10, 11, 12, 15], [9, 14]), ['-100', '1-1-', '10--']);
  // Σm(0,2,5,7,8,10,13,15) = B′D′ + BD
  assert.deepEqual(pats(4, [0, 2, 5, 7, 8, 10, 13, 15]), ['-0-0', '-1-1']);
  // Σm(0,1,2,5,6,7): cyclic cover, 6 primes, minimum 3 terms of 2 literals
  assert.equal(primeImplicants(3, [0, 1, 2, 5, 6, 7]).length, 6);
  const cyc = qm(3, [0, 1, 2, 5, 6, 7]);
  assert.equal(cyc.terms.length, 3);
  assert.ok(cyc.terms.every((t) => pattern(t, 3).split('-').length === 2));
  assert.deepEqual(pats(3, [0, 1, 2, 3, 4, 5, 6, 7]), ['---']);
  assert.deepEqual(pats(3, []), []);
  // 4-variable parity: no two minterms combine, all 8 are essential
  assert.equal(qm(4, [1, 2, 4, 7, 8, 11, 13, 14]).terms.length, 8);
});

test('simplified forms are equivalent and small', () => {
  const vars = ['P', 'Q', 'R'];
  const check = (s, dnf, cnf) => {
    const f = parse(s);
    const vals = truthTable(f, { vars }).rootCols[0].values;
    const out = simplest(vals, vars);
    assert.ok(out.exact);
    sameTruth(out.dnf, f);
    sameTruth(out.cnf, f);
    if (dnf) assert.equal(str(out.dnf), dnf);
    if (cnf) assert.equal(str(out.cnf), cnf);
  };
  check('(P ∧ Q) ∨ (P ∧ ¬Q)', 'P', 'P');
  check('P ∧ (Q ∨ R)', '(P ∧ Q) ∨ (P ∧ R)', 'P ∧ (Q ∨ R)');
  check('(P ∧ Q) ∨ (Q ∧ R) ∨ (P ∧ R)', '(P ∧ Q) ∨ (P ∧ R) ∨ (Q ∧ R)');
  check('P ∨ ¬P', 'T', 'T');
  check('P ∧ ¬P', 'F', 'F');
  check('(P ∨ Q) → (P ∧ ¬R)');
  check('P ⊕ Q ⊕ R');
});

test('assignment reads a row back as variable values; kindWord names the verdict', () => {
  const vars = ['P', 'Q', 'R'];
  assert.deepEqual(assignment(0, vars), { P: true, Q: true, R: true });
  assert.deepEqual(assignment(5, vars), { P: false, Q: true, R: false });
  const e = entails([parse('P → Q'), parse('Q')], parse('P'));
  assert.deepEqual(assignment(e.counter[0], e.table.vars), { P: false, Q: true });
  assert.equal(kindWord(classify([1, 0])), 'contingent');
  assert.equal(kindWord(classify([1, 1])), 'tautology');
  assert.equal(kindWord(classify([0, 0])), 'contradiction');
});
