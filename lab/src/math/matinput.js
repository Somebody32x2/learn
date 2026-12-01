/**
 * Matrices typed as text, and everything the row-reduction tool reports about them, exactly (Frac).
 *
 *   parseMatrix(text) → { A, augment }        rows on lines (or split by ;), entries split by spaces or commas;
 *                                              integers, decimals, fractions (1/3, -2.5/4); an optional | in every
 *                                              row marks the augment bar (augment = columns after it, else null).
 *                                              Throws MatrixInputError with a message a learner can act on.
 *   formatMatrix(A) → text                     aligned columns, the inverse of parseMatrix
 *   resize(A, m, n) → A                        pads with zeros or cuts
 *   analyze(A, { augment = 0 })                row reduction with steps, rank, pivots, free variables, the solution
 *                                              set (parametric vector form) or the offending row, bases, det, inverse
 *   inverseSteps(A) → { steps, R, inverse }    row reduction of [A | I]
 *   pivotsShown(steps, pivots) → [k per step]  how many pivots are in place once each step is done
 *   stepReasons(start, steps, pivots)          each step with the pivot it uses ({ col, pivot }) and the entry it
 *                                              targets before the step (target), so the work can say why
 *   rowStrings(A, bar) → ['1 0 | 2', …]        rows as plain text (fractions as 1/2), a | after `bar` columns
 *   texEquation, texParametric                 TeX for one equation and for x = p + s v₁ + …
 */
import { F, Frac, ZERO, ONE, parseFrac } from '../../../lectern/src/core/frac.js';
import { rref, det, inverse, mul, identity, texMat } from '../../../lectern/src/core/linalg.js';

export class MatrixInputError extends Error {}

export const MAX_ROWS = 8;
export const MAX_COLS = 9;

/** One entry: "3", "-3/4", "0.25", "1.5/2", "−2" (unicode minus). */
export function parseEntry(text) {
  const s = String(text).trim().replace(/\u2212/g, '-');
  const direct = parseFrac(s);
  if (direct) return direct;
  const parts = s.split('/');
  if (parts.length === 2) {
    const [a, b] = parts.map(parseFrac);
    if (a && b) {
      if (b.zero) throw new MatrixInputError(`${s} divides by zero.`);
      return a.div(b);
    }
    if (/^[+-]?[\d.]+\/[+-]?0+$/.test(s)) throw new MatrixInputError(`${s} divides by zero.`);
  }
  if (s === '-' || s === '+') throw new MatrixInputError('A sign on its own: write −2 without a space after the minus.');
  if (/[a-z]/i.test(s)) throw new MatrixInputError(`"${s}" is not a number. Entries have to be numbers (2, −1/3, 0.75), not letters or functions.`);
  throw new MatrixInputError(`"${s}" is not a number. Use integers, decimals or fractions like 1/3.`);
}

/** Text → { A, augment }. */
export function parseMatrix(text) {
  const lines = String(text)
    .replace(/\u2212/g, '-')
    .replace(/\]\s*,?\s*\[/g, '\n')
    .split(/[\n;]/)
    .map((line) => line.trim().replace(/^[[({]+/, '').replace(/[\])}]+,?$/, '').replace(/,$/, '').trim())
    .filter((line) => line.length);
  if (!lines.length) throw new MatrixInputError('Type a matrix: one row per line, entries separated by spaces or commas.');
  if (lines.length > MAX_ROWS) throw new MatrixInputError(`That is ${lines.length} rows; this calculator takes up to ${MAX_ROWS}.`);
  const rows = [];
  const bars = [];
  lines.forEach((line, i) => {
    const segs = line.split('|');
    if (segs.length > 2) throw new MatrixInputError(`Row ${i + 1} has more than one bar |.`);
    const tokens = segs.map((seg) => seg.split(/[\s,]+/).filter(Boolean));
    if (segs.length === 2 && (!tokens[0].length || !tokens[1].length)) throw new MatrixInputError(`Row ${i + 1}: the bar | needs entries on both sides.`);
    const row = [];
    for (const t of tokens.flat()) {
      try {
        row.push(parseEntry(t));
      } catch (err) {
        throw new MatrixInputError(`Row ${i + 1}: ${err.message}`);
      }
    }
    rows.push(row);
    bars.push(segs.length === 2 ? tokens[1].length : null);
  });
  const n = rows[0].length;
  const bad = rows.findIndex((row) => row.length !== n);
  if (bad >= 0) throw new MatrixInputError(`Row ${bad + 1} has ${rows[bad].length} ${rows[bad].length === 1 ? 'entry' : 'entries'} but row 1 has ${n}. Every row needs the same number.`);
  if (n > MAX_COLS) throw new MatrixInputError(`That is ${n} columns; this calculator takes up to ${MAX_COLS}.`);
  let augment = null;
  if (bars.some((b) => b !== null)) {
    if (bars.some((b) => b !== bars[0])) throw new MatrixInputError('Put the bar | in the same place in every row (or in none).');
    augment = bars[0];
  }
  return { A: rows, augment };
}

/** Matrix → text with aligned columns. */
export function formatMatrix(A) {
  const cells = A.map((row) => row.map((x) => F(x).toString()));
  const widths = cells[0].map((_, j) => Math.max(...cells.map((row) => row[j].length)));
  return cells.map((row) => row.map((t, j) => t.padStart(widths[j])).join('  ')).join('\n');
}

export function resize(A, m, n) {
  return Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => A[i]?.[j] ?? ZERO));
}

/** For each step, how many pivots (in order) are in their final place once it is done. */
export function pivotsShown(steps, pivots) {
  return steps.map((st) => {
    if (st.phase !== 'forward') return pivots.length;
    const r = st.op === 'add' ? st.j : st.i;
    return Math.min(pivots.length, r + 1);
  });
}

/**
 * Why each row operation is made. For each step: `col`, the column of the pivot it works with; `pivot`, that
 * pivot's value before the step (for a swap, the nonzero entry brought up); `target`, the entry of row i in that
 * column before the step (cleared to 0 by an add, scaled to 1 by a scale, the 0 that forced a swap).
 */
export function stepReasons(start, steps, pivots) {
  let before = start;
  return steps.map((st) => {
    const row = st.op === 'add' ? st.j : st.i;
    const col = pivots.find(([r]) => r === row)?.[1] ?? null;
    const out = { ...st, col, target: null, pivot: null };
    if (col !== null) {
      out.target = before[st.i][col];
      out.pivot = before[st.op === 'swap' ? st.j : row][col];
    }
    before = st.after;
    return out;
  });
}

/** Rows as plain text a checker can compare: "1 0 -1/2 | 3" (the bar after `bar` columns, null for none). */
export function rowStrings(A, bar = null) {
  return A.map((row) => row.map((x, j) => (bar && j === bar ? `| ${F(x)}` : String(F(x)))).join(' '));
}

/**
 * Everything about the matrix as a system. `augment`: trailing columns after the bar (0: A itself, read as Ax = 0
 * for the solution set; 1: [A | b]; more: [A | B], reduced but not solved).
 */
export function analyze(M, { augment = 0 } = {}) {
  const m = M.length;
  const n = M[0].length;
  if (augment >= n) throw new MatrixInputError('The bar needs at least one column of coefficients before it.');
  const nv = n - augment;
  const { R, pivots, steps, rank, echelon } = rref(M, { augmented: augment });
  const pivotCols = pivots.map(([, c]) => c);
  const free = [...Array(nv).keys()].filter((c) => !pivotCols.includes(c));
  const A = M.map((row) => row.slice(0, nv));

  // Ax = 0: one basis vector per free variable.
  const nul = free.map((f) => {
    const v = Array(nv).fill(ZERO);
    v[f] = ONE;
    pivots.forEach(([r, c]) => (v[c] = R[r][f].neg()));
    return v;
  });
  const colBasis = pivotCols.map((c) => A.map((row) => row[c]));
  const rowBasis = R.slice(0, rank).map((row) => row.slice(0, nv));

  let solution = null;
  if (augment <= 1) {
    const badRow = augment ? R.findIndex((row) => row.slice(0, nv).every((x) => x.zero) && !row[nv].zero) : -1;
    if (badRow >= 0) solution = { kind: 'none', badRow };
    else {
      const particular = Array(nv).fill(ZERO);
      if (augment) pivots.forEach(([r, c]) => (particular[c] = R[r][nv]));
      solution = { kind: free.length ? 'infinite' : 'unique', particular, basis: nul, free };
    }
  }

  const square = m === nv;
  const swaps = steps.filter((s) => s.phase === 'forward' && s.op === 'swap').length;
  const determinant = square ? det(A) : null;
  const inv = square && rank === nv ? inverse(A) : null;
  return { m, n, nv, augment, R, echelon, pivots, pivotCols, steps, rank, free, nul, colBasis, rowBasis, solution, square, swaps, det: determinant, inverse: inv };
}

/** Row reduction of [A | I] (A square). */
export function inverseSteps(A) {
  const n = A.length;
  if (A.some((row) => row.length !== n)) throw new MatrixInputError('Only a square matrix has an inverse.');
  const I = identity(n);
  const aug = A.map((row, i) => [...row, ...I[i]]);
  const { R, pivots, steps, rank } = rref(aug, { augmented: n });
  const left = R.map((row) => row.slice(0, n));
  const ok = rank === n && left.every((row, i) => row.every((x, j) => x.eq(i === j ? ONE : ZERO)));
  return { aug, R, pivots, steps, rank, inverse: ok ? R.map((row) => row.slice(n)) : null };
}

/** A x for a column vector x. */
export const apply = (A, x) => mul(A, x.map((v) => [v])).map((row) => row[0]);

// ---------- TeX ----------

const varTex = (names, j) => names?.[j] ?? `x_{${j + 1}}`;

/** a₁x₁ + a₂x₂ + … = b (zero terms dropped). */
export function texEquation(coefs, rhs, names) {
  const terms = [];
  coefs.forEach((a0, j) => {
    const a = F(a0);
    if (a.zero) return;
    const mag = a.abs();
    const body = (mag.eq(ONE) ? '' : mag.tex({ inline: true })) + varTex(names, j);
    terms.push(terms.length ? `${a.sign() < 0 ? '-' : '+'} ${body}` : `${a.sign() < 0 ? '-' : ''}${body}`);
  });
  return `${terms.length ? terms.join(' ') : '0'} = ${rhs === undefined ? '0' : F(rhs).tex()}`;
}

const col = (v) => texMat(v.map((x) => [x]));

/** \mathbf x = p + x_f v + … in column vectors; the free variables are the parameters (Lay's form). */
export function texParametric({ particular, basis, free }, names) {
  const parts = [];
  if (!basis.length || particular.some((x) => !x.zero)) parts.push(col(particular));
  basis.forEach((v, k) => parts.push(`${varTex(names, free[k])}${col(v)}`));
  return `\\mathbf{x} = ${parts.join(' + ')}`;
}

/** The general solution as equations: x_1 = 2 - 3x_3 for pivot variables, x_3 free. */
export function texGeneral({ R, pivots, nv, augment, free }, names) {
  const lines = [];
  for (const [r, c] of pivots) {
    const rhs = augment ? F(R[r][nv]) : ZERO;
    const terms = [];
    if (!rhs.zero) terms.push(rhs.tex());
    for (const f of free) {
      const a = R[r][f].neg();
      if (a.zero) continue;
      const mag = a.abs();
      const body = (mag.eq(ONE) ? '' : mag.tex({ inline: true })) + varTex(names, f);
      terms.push(terms.length ? `${a.sign() < 0 ? '-' : '+'} ${body}` : `${a.sign() < 0 ? '-' : ''}${body}`);
    }
    lines.push(`${varTex(names, c)} = ${terms.length ? terms.join(' ') : '0'}`);
  }
  for (const f of free) lines.push(`${varTex(names, f)}\\ \\text{free}`);
  return lines;
}

export { Frac, texMat };
