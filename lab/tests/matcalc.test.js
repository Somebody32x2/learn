import test from 'node:test';
import assert from 'node:assert/strict';
import { F } from '../../lectern/src/core/frac.js';
import { det } from '../../lectern/src/core/linalg.js';
import {
  parseMatrix, parseVector, parseEntry, matText, MatrixError, plus, times, power, bestLine, cofactorSteps,
  sqrtFrac, texSurd, surdValue, gramSchmidt, qr, projection, rationalRoots, texPoly, texFactored, eigen,
} from '../src/math/matcalc.js';

const strs = (A) => A.map((r) => r.map(String));
const P = parseMatrix;

test('the parser reads lines, semicolons, commas, brackets, fractions and decimals', () => {
  assert.deepEqual(strs(P('1 2\n3 4')), [['1', '2'], ['3', '4']]);
  assert.deepEqual(strs(P('1, -3/4; 0.25 , 2')), [['1', '-3/4'], ['1/4', '2']]);
  assert.deepEqual(strs(P('[[1, 2], [3, 4]]')), [['1', '2'], ['3', '4']]);
  assert.deepEqual(strs(P('\n  1   2  \n\n  5 6\n')), [['1', '2'], ['5', '6']]);
  assert.deepEqual(strs(P('\u22122 1.5/3')), [['-2', '1/2']]);
  assert.deepEqual(parseVector('1\n2; 3, -4').map(String), ['1', '2', '3', '-4']);
  assert.equal(parseEntry('-.5').toString(), '-1/2');
  assert.equal(matText(P('1/2 3\n0 -1')), '1/2 3\n0 -1');
});

test('the parser rejects ragged rows, words, division by zero and huge matrices with a sentence', () => {
  assert.throws(() => P('1 2\n3'), (e) => e instanceof MatrixError && /Row 2 has 1 entry but row 1 has 2/.test(e.message));
  assert.throws(() => P('1 x'), /Can't read "x"/);
  assert.throws(() => P('1/0'), /divides by zero/);
  assert.throws(() => P(''), MatrixError);
  assert.throws(() => P('1 2 3 4 5 6 7'), /at most 6/);
});

test('sums, products and powers', () => {
  assert.deepEqual(strs(plus(P('1 1/2\n0 2'), P('1 1/2\n1 -2'))), [['2', '1'], ['1', '0']]);
  assert.throws(() => plus(P('1 2'), P('1\n2')), /same size/);
  assert.deepEqual(strs(times(P('1 2 3\n4 5 6'), P('1 0\n0 1\n1 1'))), [['4', '5'], ['10', '11']]);
  assert.throws(() => times(P('1 2'), P('1 2')), /columns in A as rows in B/);
  assert.deepEqual(strs(power(P('1 1\n1 0'), 10)), [['89', '55'], ['55', '34']]);
  assert.deepEqual(strs(power(P('0 -1\n1 0'), 4)), [['1', '0'], ['0', '1']]);
  assert.deepEqual(strs(power(P('2 1\n1 1'), -2)), [['2', '-3'], ['-3', '5']]);
  assert.equal(power(P('1 2\n2 4'), -1), null);
});

test('cofactor expansion picks the line with the most zeros', () => {
  assert.deepEqual(bestLine(P('1 2 3\n4 0 6\n7 0 9')), { along: 'col', index: 1, zeros: 2 });
  assert.deepEqual(bestLine(P('1 2 3\n4 5 6\n7 8 9')), { along: 'row', index: 0, zeros: 0 });
  assert.deepEqual(bestLine(P('1 0 0\n4 5 6\n7 0 9')).along, 'row');
});

test('cofactor steps: Lay 3.1 examples give the textbook determinants', () => {
  // 3×3: expand along row 3 (two zeros), one 2×2 minor.
  const A3 = P('1 5 0\n2 4 -1\n0 -2 0');
  const s3 = cofactorSteps(A3);
  assert.equal(s3.value.toString(), '-2');
  assert.equal(s3.along, 'row');
  assert.equal(s3.index, 2);
  assert.equal(s3.terms.filter((t) => !t.zero).length, 1);
  assert.equal(s3.terms[1].sign, -1);
  assert.equal(s3.steps.length, 2);
  assert.match(s3.steps[0].tex, /^\\det A = 2\\begin\{vmatrix\}1 & 0 \\\\ 2 & -1\\end\{vmatrix\}$/);
  assert.match(s3.steps.at(-1).tex, /= -2$/);

  // 4×4 with three zeros in row 2: one 3×3 minor that is expanded in turn.
  const A4 = P('1 -2 5 2\n0 0 3 0\n2 -6 -7 5\n5 0 4 4');
  const s4 = cofactorSteps(A4);
  assert.equal(s4.value.toString(), '-6');
  assert.deepEqual([s4.along, s4.index], ['row', 1]);
  assert.equal(s4.steps.length, 3);
  assert.match(s4.steps[1].tex, /= 2$/);
  assert.equal(s4.steps.at(-1).tex, '\\det A = -3(2) = -6');

  // Lay 3.1 example 3: a 5×5 that keeps expanding down the first column.
  const B = P('3 -7 8 9 -6\n0 2 -5 7 3\n0 0 1 5 0\n0 0 2 4 -1\n0 0 0 -2 0');
  assert.equal(cofactorSteps(B).value.toString(), '-12');
});

test('cofactor steps agree with elimination on many matrices, fractions included', () => {
  const ms = ['2', '1 2\n3 4', '1/2 1\n3 -2/3', '0 0 0\n1 2 3\n4 5 6', '1 2 3\n0 1 4\n5 6 0', '2 -1 0 3\n1 0 1/2 1\n0 4 -2 1\n3 1 1 0', '1 2 3 4\n5 6 7 8\n2 6 4 8\n3 1 1 2'];
  for (const t of ms) {
    const A = P(t);
    assert.equal(cofactorSteps(A).value.toString(), det(A).toString(), t);
  }
  assert.equal(cofactorSteps(P('1 2\n3 4')).steps[0].tex, '\\det A = 1\\cdot 4 - 2\\cdot 3 = -2');
  assert.equal(cofactorSteps(P('0 0 0\n1 2 3\n4 5 6')).steps[0].tex, '\\det A = 0');
});

test('square roots stay exact', () => {
  assert.deepEqual(sqrtFrac(F(12)), { k: F(2), s: 3n });
  assert.deepEqual(sqrtFrac(F(1, 12)), { k: F(1, 6), s: 3n });
  assert.equal(texSurd(sqrtFrac(F(1, 12))), '\\frac{\\sqrt{3}}{6}');
  assert.equal(texSurd({ k: F(-2), s: 5n }), '-2\\sqrt{5}');
  assert.equal(texSurd(sqrtFrac(F(9, 4))), '\\frac{3}{2}');
});

test('Gram–Schmidt: Lay 6.4 example 1 and a dependent column dropped', () => {
  const gs = gramSchmidt(P('3 1\n6 2\n0 2'));
  assert.deepEqual(gs[1].v.map(String), ['0', '0', '2']);
  assert.equal(gs[1].coeffs[0].c.toString(), '1/3');
  const dep = gramSchmidt(P('1 2 0\n1 2 1\n0 0 1'));
  assert.equal(dep[1].dropped, true);
  assert.equal(dep[2].index, 1);
});

test('QR: Lay 6.4 example 4 exactly, and A = QR with orthonormal Q', () => {
  const A = P('1 0 0\n1 1 0\n1 1 1\n1 1 1');
  const { Q, R, rank } = qr(A);
  assert.equal(rank, 3);
  const r = R.map((row) => row.map(texSurd));
  assert.deepEqual(r, [['2', '\\frac{3}{2}', '1'], ['0', '\\frac{\\sqrt{3}}{2}', '\\frac{\\sqrt{3}}{3}'], ['0', '0', '\\frac{\\sqrt{6}}{3}']]);
  assert.equal(texSurd(Q[0][1]), '-\\frac{\\sqrt{3}}{2}');
  const q = Q.map((row) => row.map(surdValue));
  const rr = R.map((row) => row.map(surdValue));
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const v = q[i].reduce((s, x, k) => s + x * rr[k][j], 0);
    assert.ok(Math.abs(v - Number(A[i][j])) < 1e-12);
  }
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
    const v = q.reduce((s, row) => s + row[a] * row[b], 0);
    assert.ok(Math.abs(v - (a === b ? 1 : 0)) < 1e-12);
  }
  const low = qr(P('1 2\n1 2\n0 0'));
  assert.equal(low.rank, 1);
  assert.equal(low.R[0].length, 2);
});

test('projection onto Col A: Lay 6.3 example 2', () => {
  const pr = projection(P('2 -2\n5 1\n-1 1'), parseVector('1 2 3'));
  assert.deepEqual(pr.p.map(String), ['-2/5', '2', '1/5']);
  assert.deepEqual(pr.z.map(String), ['7/5', '0', '14/5']);
  assert.equal(texSurd(pr.dist), '\\frac{7\\sqrt{5}}{5}');
  assert.throws(() => projection(P('1\n2'), parseVector('1 2 3')), /needs 2 entries/);
});

test('rational roots with multiplicity and the leftover factor', () => {
  const { roots, rest } = rationalRoots([1, 3, 0, -4].map((x) => F(x)));
  assert.deepEqual(roots.map((r) => [r.value.toString(), r.mult]), [['1', 1], ['-2', 2]]);
  assert.equal(rest.length, 1);
  const r2 = rationalRoots([1, -6, 14, -16, 8].map((x) => F(x)));
  assert.equal(texFactored(r2.roots, r2.rest), '(\\lambda - 2)^{2}(\\lambda^{2} - 2\\lambda + 2)');
  assert.equal(texPoly([F(1), F(-17, 10), F(7, 10)]), '\\lambda^{2} - \\frac{17}{10}\\lambda + \\frac{7}{10}');
});

test('eigen: Lay 5.3 diagonalizable and defective matrices, a rotation, a Markov matrix', () => {
  const d = eigen(P('1 3 3\n-3 -5 -3\n3 3 1'));
  assert.deepEqual(d.spaces.map((s) => [s.value.toString(), s.mult, s.basis.length]), [['1', 1, 1], ['-2', 2, 2]]);
  assert.ok(d.diag);
  assert.deepEqual(strs(times(times(d.diag.P, d.diag.D), d.diag.Pinv)), [['1', '3', '3'], ['-3', '-5', '-3'], ['3', '3', '1']]);
  const bad = eigen(P('2 4 3\n-4 -6 -3\n3 3 1'));
  assert.equal(bad.diag, null);
  assert.equal(bad.spaces[1].basis.length, 1);
  const rot = eigen(P('0 -1\n1 0'));
  assert.equal(rot.roots.length, 0);
  assert.equal(rot.restRoots[0].tex, '\\pm i');
  const markov = eigen(P('0.9 0.2\n0.1 0.8'));
  assert.deepEqual(markov.roots.map((r) => r.value.toString()), ['1', '7/10']);
  assert.deepEqual(markov.spaces[0].basis[0].map(String), ['2', '1']);
  assert.equal(eigen(P('1 1\n1 -1')).restRoots[0].tex, '\\pm \\sqrt{2}');
});
