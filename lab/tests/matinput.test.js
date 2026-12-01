import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMatrix, parseEntry, formatMatrix, resize, analyze, inverseSteps, pivotsShown, stepReasons, rowStrings, apply, texEquation, texParametric, texGeneral, MatrixInputError } from '../src/math/matinput.js';
import { F } from '../../lectern/src/core/frac.js';
import { mat, mul, identity, applyRowOp, isEchelon } from '../../lectern/src/core/linalg.js';

const S = (A) => A.map((row) => row.map(String));
const vs = (v) => v.map(String);

test('entries: integers, decimals, fractions, unicode minus', () => {
  assert.equal(String(parseEntry('3')), '3');
  assert.equal(String(parseEntry('-3/4')), '-3/4');
  assert.equal(String(parseEntry('0.25')), '1/4');
  assert.equal(String(parseEntry('\u22122')), '-2');
  assert.equal(String(parseEntry('1.5/2')), '3/4');
  assert.equal(String(parseEntry('+.5')), '1/2');
});

test('entries: friendly errors', () => {
  assert.throws(() => parseEntry('1/0'), /divides by zero/);
  assert.throws(() => parseEntry('pi'), /not a number.*not letters/);
  assert.throws(() => parseEntry('2..3'), /not a number/);
  assert.throws(() => parseEntry('-'), /sign on its own/);
});

test('matrices: separators, brackets, the bar', () => {
  assert.deepEqual(S(parseMatrix('1 2, 3\n 4,5 6\n\n').A), [['1', '2', '3'], ['4', '5', '6']]);
  assert.deepEqual(S(parseMatrix('[[1, 2], [3, 4]]').A), [['1', '2'], ['3', '4']]);
  assert.deepEqual(S(parseMatrix('1 1/2; 0.5 -1').A), [['1', '1/2'], ['1/2', '-1']]);
  const { A, augment } = parseMatrix('1 2 | 3\n4 5 | 6');
  assert.deepEqual(S(A), [['1', '2', '3'], ['4', '5', '6']]);
  assert.equal(augment, 1);
  assert.equal(parseMatrix('1 0 | 1 0\n0 1 | 0 1').augment, 2);
  assert.equal(parseMatrix('1 2\n3 4').augment, null);
});

test('matrices: errors name the row', () => {
  assert.throws(() => parseMatrix('  \n '), MatrixInputError);
  assert.throws(() => parseMatrix('1 2 3\n4 5'), /Row 2 has 2 entries but row 1 has 3/);
  assert.throws(() => parseMatrix('1 2\n3 x'), /Row 2: "x" is not a number/);
  assert.throws(() => parseMatrix('1 | 2\n3 4 | 5'), /Row 2 has 3 entries/);
  assert.throws(() => parseMatrix('1 | 2 3\n3 4 | 5'), /same place/);
  assert.throws(() => parseMatrix(Array(9).fill('1').join('\n')), /up to 8/);
});

test('format and resize round-trip', () => {
  const A = mat([[1, '-1/2', 10], [0, 3, '2/3']]);
  assert.equal(formatMatrix(A), '1  -1/2   10\n0     3  2/3');
  assert.deepEqual(S(parseMatrix(formatMatrix(A)).A), S(A));
  assert.deepEqual(S(resize(A, 3, 2)), [['1', '-1/2'], ['0', '3'], ['0', '0']]);
});

test('unique solution: 2x + y − z = 8, −3x − y + 2z = −11, −2x + y + 2z = −3 gives (2, 3, −1)', () => {
  const M = mat([[2, 1, -1, 8], [-3, -1, 2, -11], [-2, 1, 2, -3]]);
  const r = analyze(M, { augment: 1 });
  assert.equal(r.solution.kind, 'unique');
  assert.deepEqual(vs(r.solution.particular), ['2', '3', '-1']);
  assert.equal(r.rank, 3);
  assert.equal(String(r.det), '-1');
  assert.deepEqual(vs(apply(M.map((row) => row.slice(0, 3)), r.solution.particular)), ['8', '-11', '-3']);
  // Every recorded step really is that row operation, and the last matrix is reduced echelon form.
  let cur = M;
  for (const st of r.steps) {
    cur = applyRowOp(cur, st);
    assert.deepEqual(S(cur), S(st.after));
  }
  assert.ok(isEchelon(r.R, { reduced: true }));
});

test('Lay 1.2 Example: free x3 and x4, x5 = 4', () => {
  const r = analyze(mat([[0, 3, -6, 6, 4, -5], [3, -7, 8, -5, 8, 9], [3, -9, 12, -9, 6, 15]]), { augment: 1 });
  assert.deepEqual(S(r.R), [['1', '0', '-2', '3', '0', '-24'], ['0', '1', '-2', '2', '0', '-7'], ['0', '0', '0', '0', '1', '4']]);
  assert.deepEqual(r.pivotCols, [0, 1, 4]);
  assert.deepEqual(r.free, [2, 3]);
  assert.equal(r.steps[0].op, 'swap');
  assert.deepEqual(vs(r.solution.particular), ['-24', '-7', '0', '0', '4']);
  assert.deepEqual(r.solution.basis.map(vs), [['2', '2', '1', '0', '0'], ['-3', '-2', '0', '1', '0']]);
  assert.deepEqual(texGeneral(r), ['x_{1} = -24 + 2x_{3} - 3x_{4}', 'x_{2} = -7 + 2x_{3} - 2x_{4}', 'x_{5} = 4', 'x_{3}\\ \\text{free}', 'x_{4}\\ \\text{free}']);
  assert.match(texParametric(r.solution), /^\\mathbf\{x\} = \\begin\{bmatrix\}-24 .* \+ x_\{3\}\\begin.* \+ x_\{4\}\\begin/);
});

test('inconsistent system: the offending row reads 0 = 1', () => {
  const r = analyze(mat([[1, 1, 1, 3], [1, 2, 3, 6], [2, 3, 4, 10]]), { augment: 1 });
  assert.equal(r.solution.kind, 'none');
  assert.equal(r.solution.badRow, 2);
  assert.deepEqual(vs(r.R[2]), ['0', '0', '0', '1']);
  assert.equal(r.rank, 2);
});

test('singular 3×3: rank 2, Nul A spanned by (1, −2, 1), det 0, no inverse', () => {
  const r = analyze(mat([[1, 2, 3], [4, 5, 6], [7, 8, 9]]));
  assert.equal(r.rank, 2);
  assert.equal(String(r.det), '0');
  assert.equal(r.inverse, null);
  assert.deepEqual(r.nul.map(vs), [['1', '-2', '1']]);
  assert.deepEqual(r.colBasis.map(vs), [['1', '4', '7'], ['2', '5', '8']]);
  assert.equal(r.solution.kind, 'infinite');
  assert.equal(texParametric(r.solution), '\\mathbf{x} = x_{3}\\begin{bmatrix}1 \\\\ -2 \\\\ 1\\end{bmatrix}');
});

test('determinant from the echelon form: (−1)^swaps × product of pivots', () => {
  const M = mat([[0, 2, 1], [3, 1, -1], [1, 0, 4]]);
  const r = analyze(M);
  let p = F(r.swaps % 2 ? -1 : 1);
  r.echelon.forEach((row, i) => (p = p.mul(row[i])));
  assert.equal(String(p), String(r.det));
  assert.equal(String(r.det), '-27');
});

test('inverse by reducing [A | I] (Lay 2.2 Example 7)', () => {
  const A = mat([[0, 1, 2], [1, 0, 3], [4, -3, 8]]);
  const { inverse, steps } = inverseSteps(A);
  assert.deepEqual(S(inverse), [['-9/2', '7', '-3/2'], ['-2', '4', '-1'], ['3/2', '-2', '1/2']]);
  assert.deepEqual(S(mul(A, inverse)), S(identity(3)));
  assert.ok(steps.length > 3);
  assert.equal(inverseSteps(mat([[1, 2], [2, 4]])).inverse, null);
  assert.throws(() => inverseSteps(mat([[1, 2, 3]])), /square/);
});

test('two free variables in a 3×5 system', () => {
  const r = analyze(mat([[1, 6, 4, -13, -3, -1], [2, 12, 4, -10, -3, -1], [1, 6, 2, -5, -2, -4]]), { augment: 1 });
  assert.deepEqual(r.free, [1, 3]);
  assert.deepEqual(vs(r.solution.particular), ['0', '0', '5', '0', '7']);
  assert.deepEqual(r.solution.basis.map(vs), [['-6', '1', '0', '0', '0'], ['-3', '0', '4', '1', '0']]);
});

test('pivots appear as the forward phase reaches their row', () => {
  const r = analyze(mat([[2, 1, -1, 8], [-3, -1, 2, -11], [-2, 1, 2, -3]]), { augment: 1 });
  const k = pivotsShown(r.steps, r.pivots);
  assert.equal(k.length, r.steps.length);
  assert.equal(k[0], 1);
  assert.equal(k.at(-1), 3);
  for (let i = 1; i < k.length; i++) assert.ok(k[i] >= k[i - 1]);
});

test('equations in TeX', () => {
  assert.equal(texEquation([F(1), F(-1), F(0), F('1/2')], F(3)), 'x_{1} - x_{2} + \\tfrac{1}{2}x_{4} = 3');
  assert.equal(texEquation([F(-2), F(1)], F('-1/3'), ['x', 'y']), '-2x + y = -\\frac{1}{3}');
  assert.equal(texEquation([F(0), F(0)], F(5)), '0 = 5');
});

test('step reasons: the pivot each operation uses and the entry it targets', () => {
  const M = mat([[2, 1, -1, 8], [-3, -1, 2, -11], [-2, 1, 2, -3]]);
  const r = analyze(M, { augment: 1 });
  const why = stepReasons(M, r.steps, r.pivots);
  assert.equal(why.length, r.steps.length);
  // R2 -> R2 + 3/2 R1 clears the -3 under the pivot 2 in column 1
  assert.deepEqual([why[0].op, why[0].col, String(why[0].target), String(why[0].pivot), String(why[0].k)], ['add', 0, '-3', '2', '3/2']);
  // every add's multiplier is -target/pivot (forward) or -target (backward, pivot already 1)
  for (const w of why) if (w.op === 'add') assert.equal(String(w.k), String(w.target.div(w.pivot).neg()));
  for (const w of why) if (w.op === 'scale') assert.equal(String(w.k), String(w.pivot.inv()));
});

test('step reasons: a swap brings up the nonzero entry', () => {
  const M = mat([[0, 3, -6, 6, 4, -5], [3, -7, 8, -5, 8, 9], [3, -9, 12, -9, 6, 15]]);
  const r = analyze(M, { augment: 1 });
  const [first] = stepReasons(M, r.steps, r.pivots);
  assert.deepEqual([first.op, first.col, String(first.target), String(first.pivot)], ['swap', 0, '0', '3']);
});

test('rows as plain text, with the bar', () => {
  assert.deepEqual(rowStrings(mat([[1, 0, F('1/2')], [0, 1, -3]]), 2), ['1 0 | 1/2', '0 1 | -3']);
  assert.deepEqual(rowStrings(mat([[1, 2], [3, 4]])), ['1 2', '3 4']);
});
