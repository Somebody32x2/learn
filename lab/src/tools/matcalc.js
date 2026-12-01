/**
 * Matrix calculator: type A (and B, or a vector b), pick an operation, get the exact answer with the work shown.
 * Sums and products, transpose, powers, the determinant by cofactor expansion, the inverse by row reducing [A | I],
 * rank with bases of the fundamental subspaces, eigenvalues, eigenspaces and A = PDP⁻¹, Gram–Schmidt and QR, and
 * the orthogonal projection onto Col A. The chosen operation's answer comes first with a plain reading of it, then
 * secondary results in collapsible groups, then the work. With two or three rows the figure draws the columns and
 * what the operation does to them, with a key.
 *
 * Published: op (the operation id: add, sub, mul, T, pow, det, inv, rank, eig, qr, proj), rows, cols (size of A),
 * det (number, null unless A is square), detText (exact, "-3/4"), rank (of A), result (the answer matrix as rows of
 * text, "1 -1/2 3", or null when the answer is not a matrix), value (a scalar answer as text: det for det, rank for
 * rank; else null), plus per operation: eig → eigenvalues (rational ones as text, repeated by multiplicity),
 * otherEigenvalues (TeX of irrational or complex ones), diagonalizable; inv → invertible; mul → commutes (AB = BA,
 * null when BA is undefined or a different size); qr → basis (orthogonal basis of Col A as text vectors);
 * proj → projection, residual (text vectors), distance (number), inColA (boolean), xhat (text vector or null);
 * k (the power, for pow); error (message when an input doesn't parse or the operation can't be done).
 */
import { C } from '../../../lectern/src/core/stage.js';
import { el } from '../../../lectern/src/core/dom.js';
import { inlineMath } from '../../../lectern/src/core/mobject.js';
import { F, ONE } from '../../../lectern/src/core/frac.js';
import { rref, inverse, transpose, nullspace, det, texRowOp, eqMat, identity, texMat, mul, leastSquares, dot } from '../../../lectern/src/core/linalg.js';
import { Form, Figure, FieldError, results, explain, worked, legend, math, decTex, useCss } from '../ui.js';
import * as M from '../math/matcalc.js';
import { fitSpace, fitRange, niceStep } from '../figs.js';

const OPS = [
  ['add', '$A+B$'],
  ['sub', '$A-B$'],
  ['mul', '$AB$'],
  ['T', '$A^T$'],
  ['pow', '$A^k$'],
  ['det', '$\\det A$'],
  ['inv', '$A^{-1}$'],
  ['rank', 'rank'],
  ['eig', 'eigen'],
  ['qr', 'Gram–Schmidt, QR'],
  ['proj', '$\\operatorname{proj}_{\\operatorname{Col} A}\\vec b$'],
];
const USES_B = new Set(['add', 'sub', 'mul']);

const ARITH = [
  { label: 'Sum with fractions', values: { op: 'add', A: '1 1/2 -3\n0 2 5', B: '2 -1/2 1\n4 0 -5' } },
  { label: 'Order matters', values: { op: 'mul', A: '1 2\n3 4', B: '0 1\n1 0' } },
  { label: '$2\\times 3$ times $3\\times 2$', values: { op: 'mul', A: '1 2 3\n4 5 6', B: '1 0\n0 1\n1 -1' } },
  { label: 'Fibonacci', values: { op: 'pow', A: '1 1\n1 0', k: 10 } },
  { label: 'Quarter turn', values: { op: 'pow', A: '0 -1\n1 0', k: 3 } },
  { label: 'Symmetric', values: { op: 'T', A: '2 -1 0\n-1 2 -1\n0 -1 2' } },
];
const DETS = [
  { label: '$3\\times 3$ with zeros', values: { op: 'det', A: '1 5 0\n2 4 -1\n0 -2 0' } },
  { label: '$4\\times 4$', values: { op: 'det', A: '1 -2 5 2\n0 0 3 0\n2 -6 -7 5\n5 0 4 4' } },
  { label: 'Shear keeps area', values: { op: 'det', A: '1 3/2\n0 1' } },
  { label: 'Inverse $3\\times 3$', values: { op: 'inv', A: '0 1 2\n1 0 3\n4 -3 8' } },
  { label: 'Inverse $2\\times 2$', values: { op: 'inv', A: '3 4\n5 6' } },
  { label: 'Singular', values: { op: 'rank', A: '1 2 3\n4 5 6\n7 8 9' } },
  { label: 'Wide', values: { op: 'rank', A: '1 3 0 -1\n0 1 -2 2\n2 7 -2 0' } },
];
const EIGS = [
  { label: 'Diagonalizable', values: { op: 'eig', A: '1 3 3\n-3 -5 -3\n3 3 1' } },
  { label: 'Defective', values: { op: 'eig', A: '2 4 3\n-4 -6 -3\n3 3 1' } },
  { label: 'Markov chain', values: { op: 'eig', A: '0.9 0.2\n0.1 0.8' } },
  { label: 'Stretch', values: { op: 'eig', A: '3 1\n0 2' } },
  { label: 'Rotation', values: { op: 'eig', A: '0 -1\n1 0' } },
  { label: 'Shear', values: { op: 'eig', A: '1 1\n0 1' } },
];
const ORTHO = [
  { label: 'Two vectors in $\\mathbb R^3$', values: { op: 'qr', A: '3 1\n6 2\n0 2' } },
  { label: 'QR of a $4\\times 3$', values: { op: 'qr', A: '1 0 0\n1 1 0\n1 1 1\n1 1 1' } },
  { label: 'Dependent columns', values: { op: 'qr', A: '1 2 0\n1 2 1\n0 0 1' } },
  { label: 'Onto a plane', values: { op: 'proj', A: '2 -2\n5 1\n-1 1', b: '1 2 3' } },
  { label: 'Onto a line', values: { op: 'proj', A: '2\n1', b: '1 3' } },
  { label: 'Least squares line', values: { op: 'proj', A: '1 2\n1 5\n1 7\n1 8', b: '1 2 3 3' } },
];

const tm = (A) => texMat(A);
const tv = (v) => texMat(v.map((x) => [x]));
const tset = (vs) => (vs.length ? `\\left\\{ ${vs.map(tv).join(',\\ ')} \\right\\}` : '\\{\\vec 0\\}');
const par = (x) => (x.sign() < 0 ? `(${x.tex()})` : x.tex());
const surdVec = (v) => `\\begin{bmatrix}${v.map(M.texSurd).join(' \\\\ ')}\\end{bmatrix}`;
const exactOrDec = (s) => (s.s === 1n ? M.texSurd(s) : `${M.texSurd(s)} \\approx ${decTex(M.surdValue(s), 5)}`);
/** "c x" with sign folded in for sums of vectors/matrices. */
const term = (c, body, first) => {
  const neg = c.sign() < 0;
  const a = c.abs();
  const coef = a.eq(ONE) ? '' : a.tex();
  return `${first ? (neg ? '-' : '') : neg ? ' - ' : ' + '}${coef}${body}`;
};

export function render(page) {
  useCss('../../css/matcalc.css', import.meta.url);
  const form = new Form(page.controls, { onChange: update });
  const fig = new Figure(page.figure, { label: 'The columns of A and what the operation does to them' });
  const how = el('div', { class: 'mc-how' });
  page.results.after(how);

  form.section('Examples');
  form.presets('Arithmetic', ARITH);
  form.presets('Determinant, inverse, rank', DETS);
  form.presets('Eigenvalues', EIGS);
  form.presets('Orthogonality', ORTHO);

  form.section('Operation');
  form.choice('op', { options: OPS, value: 'det' });
  form.slider('k', { label: 'Power $k$', min: -4, max: 12, step: 1, value: 3, fmt: (x) => String(x) });

  form.section('Matrices');
  matrixField('A', { label: 'Matrix $A$', value: DETS[0].values.A, rows: 4 });
  matrixField('B', { label: 'Matrix $B$', value: '1 0\n0 1', rows: 3 });
  matrixField('b', { label: 'Vector $\\vec b$', value: '1 2 3', vector: true });
  form.hint('Type one row per line, entries separated by spaces: "1 2" on one line and "3 4" on the next is a $2\\times 2$ matrix (or write "1 2; 3 4"). Fractions ("-3/4") and decimals stay exact. $\\vec b$ is one line: "1 2 3".');

  explain(page.notes, [
    ['What you see', 'The answer to the chosen operation first, exactly (fractions stay fractions), then the work. With two or three rows the figure draws the columns of $A$ and what the operation does with them; the key under it names every colour.'],
    ['Try', 'Pick **Diagonalizable**, then switch the operation to $A^k$ and raise $k$: only the eigenvalues in $D$ get powered. Or pick **Singular** and switch to $\\det A$: a zero determinant and rank $2$ say the same thing. The **Use the result** button under an answer chains operations.'],
  ]);

  form.fire();

  /** A textarea (or one-line input) read by the exact matrix parser, registered as a form field. */
  function matrixField(name, { label, value, rows = 3, vector = false }) {
    const id = `mc-${name}`;
    const input = vector
      ? el('input', { class: 'lab-in', id, type: 'text', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off' })
      : el('textarea', { class: 'lab-in mc-in', id, rows, spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off' });
    const preview = el('div', { class: 'lab-preview mc-preview', 'aria-live': 'polite' });
    const box = el('div', { class: 'lab-field' }, el('label', { for: id, class: 'lab-label', html: inlineMath(label) }), input, preview);
    const f = {
      name,
      kind: 'matrix',
      box,
      parsed: null,
      error: null,
      // raw text, so snapshots and form.load see what was typed; the parsed matrix comes from matrix()
      get value() {
        return input.value;
      },
      matrix() {
        if (!f.parsed) throw new FieldError(`${label.replace(/\$/g, '')}: ${f.error}`);
        return f.parsed;
      },
      set(v) {
        input.value = v;
        parse();
      },
    };
    const parse = () => {
      try {
        f.parsed = vector ? M.parseVector(input.value) : M.parseMatrix(input.value);
        f.error = null;
        box.classList.remove('is-bad');
        preview.innerHTML = vector ? math(`\\vec b = \\left(${f.parsed.map((x) => x.tex()).join(',\\ ')}\\right)`) : math(`${name} = ${tm(f.parsed)}\\quad ${f.parsed.length}\\times ${f.parsed[0].length}`);
      } catch (err) {
        f.parsed = null;
        f.error = err.message;
        box.classList.add('is-bad');
        preview.textContent = err.message;
      }
    };
    input.value = value;
    parse();
    input.addEventListener('input', () => {
      parse();
      form.later();
    });
    form.host.append(box);
    form.fields.set(name, f);
    return f;
  }

  function update() {
    const op = form.get('op');
    form.show('B', USES_B.has(op));
    form.show('k', op === 'pow');
    form.show('b', op === 'proj');
    let out;
    let A;
    try {
      A = form.field('A').matrix();
      out = compute(op, A);
    } catch (err) {
      const known = err instanceof FieldError || err instanceof M.MatrixError;
      if (!known) console.error(err);
      const msg = known ? err.message : `Can't compute this: ${err.message}`;
      results(page.results, [{ text: msg, tone: 'bad' }]);
      how.replaceChildren();
      page.figure.hidden = true;
      page.publish({ op, error: msg });
      return;
    }
    results(page.results, out.rows);
    if (out.result && out.result.length <= M.MAX && out.result[0].length <= M.MAX) page.results.append(useButton(out.result));
    how.replaceChildren(
      ...(out.work ?? []).map((w) => {
        const host = el('div', { class: 'mc-work' });
        worked(host, w.steps.map((st) => ({ title: st.op ?? '', tex: st.tex })), { title: w.title });
        return host;
      }),
    );
    draw(out.fig);
    publish(op, A, out);
  }

  function publish(op, A, out) {
    const [m, n] = M.dims(A);
    const d = m === n ? det(A) : null;
    const rows = (R) => M.matText(R).split('\n');
    page.publish({
      op,
      rows: m,
      cols: n,
      det: d ? Number(d) : null,
      detText: d ? String(d) : null,
      rank: rref(A).rank,
      result: out.result ? rows(out.result) : null,
      value: out.value ?? null,
      ...(op === 'pow' ? { k: form.get('k') } : {}),
      ...(out.pub ?? {}),
    });
  }

  function useButton(R) {
    const b = el('button', { type: 'button', class: 'lab-chip mc-use', html: inlineMath('Use the result as $A$') });
    b.addEventListener('click', () => {
      form.set({ A: M.matText(R) });
      form.fire();
    });
    return el('div', { class: 'mc-actions' }, b);
  }

  // ---------------------------------------------------------------- operations

  function compute(op, A) {
    const [m, n] = M.dims(A);
    const square = m === n;
    const needSquare = (what) => {
      if (!square) throw new M.MatrixError(`A is ${m}×${n}; ${what} needs a square matrix.`);
    };
    const mapFig = (Mx) => (Mx && Mx.length === Mx[0].length && Mx.length <= 3 && Mx.length >= 2 ? { map: Mx } : Mx && (Mx.length === 2 || Mx.length === 3) ? { cols: M.columns(Mx) } : null);

    if (op === 'add' || op === 'sub') {
      const B = form.field('B').matrix();
      const S = M.plus(A, B, op === 'add' ? 1 : -1);
      const s = op === 'add' ? '+' : '-';
      return {
        rows: [
          { label: `A ${s} B`, value: tm(S), big: true, note: `entry by entry: $(A ${s} B)_{ij} = a_{ij} ${s} b_{ij}$` },
          { label: '', value: `${tm(A)} ${s} ${tm(B)}` },
        ],
        result: S,
        fig: mapFig(S),
      };
    }

    if (op === 'mul') {
      const B = form.field('B').matrix();
      const P = M.times(A, B);
      const p = B[0].length;
      const first = A[0].map((a, k) => `${par(a)}\\cdot ${par(B[k][0])}`).join(' + ');
      const rows = [
        { label: 'AB', value: tm(P), big: true, note: `$${m}\\times ${n}$ times $${n}\\times ${p}$ gives $${m}\\times ${p}$: each entry is a row of $A$ dotted with a column of $B$` },
        { label: '(AB)_{11}', value: `${first} = ${P[0][0].tex()}`, note: 'row 1 of $A$ dotted with column 1 of $B$' },
      ];
      const order = [];
      let commutes = null;
      if (B[0].length === m) {
        const BA = mul(B, A);
        order.push({ label: 'BA', value: tm(BA) });
        if (BA.length === P.length) {
          commutes = eqMat(P, BA);
          order.push({ text: commutes ? 'Here $AB = BA$: these two commute.' : 'Here $AB \\ne BA$: the order of the factors matters.', tone: commutes ? 'ok' : 'warn' });
        } else order.push({ text: `$BA$ is $${p}\\times ${p}$ while $AB$ is $${m}\\times ${m}$, so they can't be equal.` });
      } else order.push({ text: `$BA$ is not defined: $B$ has ${p} columns but $A$ has ${m} rows.` });
      rows.push({ group: 'The other order, $BA$', rows: order });
      return { rows, result: P, fig: mapFig(P), pub: { commutes } };
    }

    if (op === 'T') {
      const T = transpose(A);
      const sym = square && eqMat(A, T);
      return {
        rows: [
          { label: 'A^T', value: tm(T), big: true, note: `$(A^T)_{ij} = a_{ji}$: rows become columns, $${m}\\times ${n}$ becomes $${n}\\times ${m}$` },
          square && { text: sym ? '$A^T = A$: $A$ is symmetric (its eigenvalues are real and it has an orthonormal eigenbasis).' : '$A^T \\ne A$, so $A$ is not symmetric.', tone: sym ? 'ok' : undefined },
          { group: '$A^TA$', rows: [{ label: 'A^TA', value: tm(mul(T, A)), note: 'always square and symmetric' }] },
        ],
        result: T,
        fig: mapFig(T),
      };
    }

    if (op === 'pow') {
      needSquare('a power');
      const k = form.get('k');
      const R = M.power(A, k);
      if (!R) return { rows: [{ label: '\\det A', value: '0' }, { text: '$A$ is singular, so $A^{-1}$ and negative powers do not exist.', tone: 'bad' }], fig: mapFig(A) };
      const rows = [{ label: `A^{${k}}`, value: tm(R), big: true, note: k === 0 ? 'any square matrix to the power 0 is $I$' : k < 0 ? `$(A^{-1})^{${-k}}$: the inverse, multiplied by itself $${-k}$ times` : `$A$ multiplied by itself: $${Array(Math.min(k, 4)).fill('A').join('')}${k > 4 ? '\\cdots' : ''}$, $${k}$ factors` }];
      if (n <= 4 && k > 1) {
        const e = M.eigen(A);
        if (e.diag) {
          const Dk = M.power(e.diag.D, k);
          rows.push({ group: 'Through the eigenvalues', rows: [{ label: `A^{${k}} = PD^{${k}}P^{-1}`, value: `${tm(e.diag.P)}${tm(Dk)}${tm(e.diag.Pinv)}`, note: 'diagonalizable: only the eigenvalues on the diagonal get raised to the power' }] });
        }
      }
      return { rows, result: R, fig: mapFig(R) };
    }

    if (op === 'det') {
      needSquare('the determinant');
      const rows = [];
      const work = [];
      let d;
      if (n <= 4) {
        const c = M.cofactorSteps(A);
        d = c.value;
        work.push({ title: 'Cofactor expansion', steps: c.steps });
      } else d = det(A);
      const reading = d.zero ? 'zero: $A$ is singular (not invertible), its columns are dependent' : `not zero: $A$ is invertible${n === 2 || n === 3 ? `; the columns span a ${n === 2 ? 'parallelogram of area' : 'box of volume'} $${d.abs().tex()}$${d.sign() < 0 ? ', and the minus sign means the map flips orientation' : ''}` : ''}`;
      rows.push({ label: '\\det A', value: d.tex(), big: true, tone: d.zero ? 'bad' : undefined, note: reading });
      if (n > 4) rows.push({ text: 'Found by row reduction: the product of the pivots, with a sign flip per row swap (cofactor expansion is shown up to $4\\times 4$).' });
      return { rows, work, fig: mapFig(A), value: String(d) };
    }

    if (op === 'inv') {
      needSquare('the inverse');
      const d = det(A);
      if (d.zero) {
        const r = rref(A).rank;
        return { rows: [{ label: 'A^{-1}', value: '\\text{none}', big: true, tone: 'bad', note: `$\\det A = 0$: $A$ is singular (rank ${r} < ${n}), so row reducing $[A\\mid I]$ never reaches $[I\\mid A^{-1}]$` }], fig: mapFig(A), pub: { invertible: false } };
      }
      const Ai = inverse(A);
      const ok = eqMat(mul(A, Ai), identity(n));
      const rows = [{ label: 'A^{-1}', value: tm(Ai), big: true, note: ok ? 'the matrix that undoes $A$: check, $AA^{-1} = I$' : 'check failed: $AA^{-1} \\ne I$', tone: ok ? undefined : 'bad' }, { label: '\\det A', value: d.tex(), note: `and $\\det A^{-1} = 1/\\det A = ${d.inv().tex()}$` }];
      if (n === 2) {
        const [[a, b], [c, dd]] = A;
        rows.push({ group: 'The $2\\times 2$ formula', rows: [{ label: 'A^{-1}', value: `\\frac{1}{${d.tex()}}${tm([[dd, b.neg()], [c.neg(), a]])}`, note: 'swap the diagonal, negate the rest, divide by $\\det A$' }] });
      }
      const work = [];
      if (n <= 4) {
        const aug = A.map((row, i) => [...row, ...identity(n)[i]]);
        const { steps } = rref(aug, { augmented: n });
        work.push({ title: 'Row reduce [A | I]', steps: [{ tex: texMat(aug, { augment: n }), op: 'Start with $[A\\mid I]$: $A$ on the left, the identity on the right.' }, ...steps.map((st) => ({ tex: texMat(st.after, { augment: n }), op: `$${texRowOp(st)}$` })), { tex: tm(Ai), op: 'The left half is now $I$, so the right half is $A^{-1}$.' }] });
      }
      return { rows, work, result: Ai, fig: mapFig(A), pub: { invertible: true } };
    }

    if (op === 'rank') {
      const { R, pivots, rank } = rref(A);
      const pc = pivots.map(([, c]) => c);
      const nul = nullspace(A);
      const colBasis = pc.map((c) => M.columns(A)[c]);
      const reading = `${rank} pivot${rank === 1 ? '' : 's'} (column${pc.length === 1 ? '' : 's'} ${pc.map((c) => c + 1).join(', ') || 'none'}): ${rank} independent column${rank === 1 ? '' : 's'}${square ? (rank === n ? ', full rank, so $A$ is invertible' : `, below ${n}, so $A$ is singular`) : ''}`;
      const rows = [
        { label: '\\operatorname{rank} A', value: String(rank), big: true, note: reading, tone: square && rank < n ? 'bad' : undefined },
        { label: '\\operatorname{rref}(A)', value: tm(R), note: 'the rank counts its pivots' },
        {
          group: 'Bases of the fundamental subspaces',
          open: true,
          rows: [
            { label: '\\operatorname{Col} A', value: `\\operatorname{Span}${tset(colBasis)}`, note: `the pivot columns of $A$ itself; a ${rank}-dimensional subspace of $\\mathbb R^{${m}}$` },
            { label: '\\operatorname{Nul} A', value: nul.length ? `\\operatorname{Span}${tset(nul)}` : '\\{\\vec 0\\}', note: `one vector per free variable: dimension ${n - rank}` },
            { label: '\\operatorname{Row} A', value: `\\operatorname{Span}${tset(R.filter((r) => r.some((x) => !x.zero)))}`, note: 'the nonzero rows of the RREF (written as columns)' },
            { text: `Rank–nullity: $\\operatorname{rank} A + \\dim\\operatorname{Nul} A = ${rank} + ${n - rank} = ${n}$, the number of columns.` },
          ],
        },
      ];
      return { rows, result: R, value: String(rank), fig: m === 2 || m === 3 ? { cols: M.columns(A), span: colBasis } : null };
    }

    if (op === 'eig') {
      needSquare('eigenvalues');
      const e = M.eigen(A);
      const defective = e.spaces.find((s) => s.basis.length < s.mult);
      const complex = e.restRoots.some((r) => !r.real);
      const list = [...e.spaces.map((s) => `${s.value.tex()}${s.mult > 1 ? `\\ (\\times ${s.mult})` : ''}`), ...e.restRoots.map((r) => r.tex)];
      const reading = e.diag
        ? `${n} independent eigenvectors, so $A$ is diagonalizable: $A = PDP^{-1}$`
        : defective
          ? `not diagonalizable: $\\lambda = ${defective.value.tex()}$ has multiplicity ${defective.mult} but only ${defective.basis.length} independent eigenvector${defective.basis.length === 1 ? '' : 's'}`
          : complex
            ? 'some are complex: no real eigenvector for those, the map turns every direction'
            : 'some are irrational; with distinct eigenvalues $A$ is still diagonalizable over $\\mathbb R$';
      const rows = [{ label: '\\lambda', value: list.join(',\\ \\ '), big: true, note: reading, tone: e.diag ? 'ok' : defective ? 'bad' : undefined }];
      const factored = e.roots.length && (e.roots.length > 1 || e.roots[0].mult > 1 || e.rest.length > 1) ? ` = ${M.texFactored(e.roots, e.rest)}` : '';
      rows.push({ label: '\\det(\\lambda I - A)', value: `${M.texPoly(e.poly)}${factored}`, note: 'the eigenvalues are its roots' });
      for (const s of e.spaces) {
        rows.push({ label: `E_{${s.value.tex()}}`, value: `\\operatorname{Span}${tset(s.basis)}`, note: `eigenvectors for $\\lambda = ${s.value.tex()}$: the null space of $A - ${par(s.value)}I$; dimension ${s.basis.length}, multiplicity ${s.mult}`, tone: s.basis.length < s.mult ? 'bad' : undefined });
      }
      for (const r of e.restRoots) rows.push({ label: '\\lambda', value: r.tex, note: r.real ? 'irrational: eigenvectors exist but need square roots' : 'complex: no real eigenvector, the map turns every direction' });
      if (e.diag) rows.push({ label: 'A = PDP^{-1}', value: `${tm(e.diag.P)}${tm(e.diag.D)}${tm(e.diag.Pinv)}`, note: 'the columns of $P$ are eigenvectors, $D$ holds their eigenvalues in the same order' });
      let tr = F(0);
      for (let i = 0; i < n; i++) tr = tr.add(A[i][i]);
      rows.push({ group: 'Checks', rows: [{ text: `The eigenvalues (with multiplicity) add up to $\\operatorname{tr} A = ${tr.tex()}$ and multiply to $\\det A = ${det(A).tex()}$.` }] });
      const eigvecs = e.spaces.flatMap((s) => s.basis.map((v) => ({ v, value: s.value })));
      return {
        rows,
        fig: n === 2 || n === 3 ? { map: A, eig: eigvecs } : null,
        pub: { eigenvalues: e.spaces.flatMap((s) => Array(s.mult).fill(String(s.value))), otherEigenvalues: e.restRoots.map((r) => r.tex), diagonalizable: Boolean(e.diag) },
      };
    }

    if (op === 'qr') {
      const gs = M.gramSchmidt(A);
      const { Q, R, V, rank } = M.qr(A);
      const steps = gs.map((g, k) => {
        const x = `\\vec x_{${k + 1}}`;
        const lhs = g.dropped ? `\\vec 0` : `\\vec v_{${g.index + 1}}`;
        const live = g.coeffs.filter((c) => !c.c.zero);
        const rhs = x + live.map((c) => term(c.c.neg(), `\\vec v_{${c.j + 1}}`, false)).join('');
        return {
          tex: `${lhs} = ${rhs} = ${tv(g.v)}`,
          op: g.dropped ? `$\\vec x_{${k + 1}}$ is already in the span of the earlier vectors: it is dropped.` : k === 0 ? 'Start with the first column.' : 'Subtract the projection onto each earlier $\\vec v_j$: coefficient $\\frac{\\vec x\\cdot\\vec v_j}{\\vec v_j\\cdot\\vec v_j}$.',
        };
      });
      V.forEach((v, j) => {
        const N = dot(v, v);
        steps.push({ tex: `\\vec q_{${j + 1}} = \\frac{\\vec v_{${j + 1}}}{\\lVert \\vec v_{${j + 1}}\\rVert} = \\frac{1}{${M.texSurd(M.sqrtFrac(N))}}${tv(v)} = ${surdVec(Q.map((r) => r[j]))}`, op: `Normalize: $\\lVert\\vec v_{${j + 1}}\\rVert^2 = ${N.tex()}$.` });
      });
      const rows = [
        { label: 'Q', value: M.texSurdMat(Q), big: true, note: 'orthonormal columns ($Q^TQ = I$): the Gram–Schmidt vectors, each scaled to length 1' },
        { label: 'R', value: M.texSurdMat(R), big: true, note: '$R = Q^TA$, upper triangular' },
        { label: '\\text{orthogonal basis}', value: tset(V), note: `of $\\operatorname{Col} A$ (dimension ${rank}), before normalizing` },
        { text: rank < n ? `The columns of $A$ are dependent, so $Q$ has ${rank} column${rank === 1 ? '' : 's'} and $R$ is $${rank}\\times ${n}$; still $A = QR$.` : '$A = QR$ with positive diagonal in $R$.', tone: rank < n ? 'warn' : 'ok' },
      ];
      return { rows, work: [{ title: 'Gram–Schmidt', steps }], fig: m === 2 || m === 3 ? { cols: M.columns(A), ortho: V } : null, pub: { basis: V.map((v) => v.map(String).join(' ')) } };
    }

    if (op === 'proj') {
      const b = form.field('b').matrix();
      const pr = M.projection(A, b);
      const inCol = pr.z.every((x) => x.zero);
      const combo = pr.coeffs.map((c, j) => term(c, `\\vec v_{${j + 1}}`, j === 0)).join('') || '\\vec 0';
      const ls = leastSquares(A, b);
      const rows = [
        { label: '\\hat{\\vec b} = \\operatorname{proj}_{\\operatorname{Col} A}\\vec b', value: tv(pr.p), big: true, note: inCol ? 'the same as $\\vec b$: it is already in $\\operatorname{Col} A$, so $A\\vec x = \\vec b$ is consistent' : 'the closest point to $\\vec b$ in $\\operatorname{Col} A$; $\\vec b$ is not in it, so $A\\vec x = \\vec b$ has no solution' },
        { label: '\\vec z = \\vec b - \\hat{\\vec b}', value: tv(pr.z), note: 'orthogonal to every column of $A$: $A^T\\vec z = \\vec 0$' },
        { label: '\\lVert \\vec z\\rVert', value: exactOrDec(pr.dist), note: 'the distance from $\\vec b$ to $\\operatorname{Col} A$' },
      ];
      if (ls.kind === 'unique') rows.push({ label: '\\hat{\\vec x}', value: tv(ls.x), note: 'the least-squares solution: $A\\hat{\\vec x} = \\hat{\\vec b}$ (solves $A^TA\\hat{\\vec x} = A^T\\vec b$)' });
      else if (ls.kind === 'infinite') rows.push({ text: 'The columns of $A$ are dependent, so many $\\hat{\\vec x}$ give $A\\hat{\\vec x} = \\hat{\\vec b}$.' });
      rows.push({
        group: 'How $\\hat{\\vec b}$ is built',
        rows: [
          { label: '\\text{orthogonal basis}', value: pr.basis.map((v, j) => `\\vec v_{${j + 1}} = ${tv(v)}`).join(',\\ '), note: 'Gram–Schmidt on the columns of $A$' },
          { label: '\\hat{\\vec b}', value: `${combo}`, note: 'coefficients $\\frac{\\vec b\\cdot\\vec v_j}{\\vec v_j\\cdot\\vec v_j}$' },
        ],
      });
      return {
        rows,
        fig: m === 2 || m === 3 ? { span: pr.basis, cols: M.columns(A), proj: pr, b } : null,
        pub: { projection: pr.p.map(String), residual: pr.z.map(String), distance: M.surdValue(pr.dist), inColA: inCol, xhat: ls.kind === 'unique' ? ls.x.map(String) : null },
      };
    }
    throw new M.MatrixError('Pick an operation.');
  }

  // ---------------------------------------------------------------- figure

  function draw(spec) {
    if (!spec) {
      page.figure.hidden = true;
      return;
    }
    page.figure.hidden = false;
    const dim = spec.map ? spec.map.length : spec.cols[0].length;
    const items = figureItems(spec);
    legend(page.figure, items.key);
    fig.build((s) => (dim === 2 ? plane2(s, items) : space3(s, items)));
  }

  return () => {
    fig.destroy();
    how.remove();
  };
}

const nums = (v) => v.map(Number);

/** What to draw, in plain numbers: vectors, a shaded parallelogram/box, lines and planes through 0. */
function figureItems(spec) {
  const vecs = [];
  const lines = [];
  let block = null;
  let plane = null;
  let right = null;
  const key = [];
  const colKey = (color = 'ink') => key.push({ color, mark: 'arrow', text: 'The columns $\\vec a_j$ of the matrix' });
  if (spec.map) {
    const cols = M.columns(spec.map);
    const d = Number(det(spec.map));
    const dim = cols.length;
    if (Math.abs(d) > 1e-12) block = { edges: cols.map(nums), color: d > 0 ? C.blue : C.red };
    cols.forEach((c, j) => vecs.push({ v: nums(c), color: C.ink, label: `\\vec a_{${j + 1}}` }));
    colKey();
    if (dim === 2) key.push({ color: 'muted', mark: 'line', text: 'The unit square (dashed)' });
    key.push(block ? { color: d > 0 ? 'blue' : 'red', mark: 'swatch', text: `Its image, the ${dim === 2 ? 'parallelogram' : 'box'} the columns span: ${dim === 2 ? 'area' : 'volume'} $|\\det| = ${decTex(Math.abs(d), 5)}$${d < 0 ? ', red because the map flips orientation' : ''}` } : { color: 'red', mark: 'swatch', text: `No ${dim === 2 ? 'parallelogram' : 'box'}: $\\det = 0$ flattens it` });
    for (const [k, { v }] of (spec.eig ?? []).entries()) {
      lines.push({ dir: nums(v), color: C.purple });
      vecs.push({ v: nums(v), color: C.purple, label: `\\vec v_{${k + 1}}` });
    }
    if (spec.eig?.length) key.push({ color: 'purple', mark: 'arrow', text: 'Eigenvectors $\\vec v_k$, on the lines $A$ keeps' });
  } else if (spec.ortho) {
    spec.cols.forEach((c, j) => {
      const same = spec.ortho.some((v) => v.every((x, i) => x.eq(c[i])));
      if (!same) vecs.push({ v: nums(c), color: C.muted, label: `\\vec x_{${j + 1}}` });
    });
    spec.ortho.forEach((v, j) => vecs.push({ v: nums(v), color: C.blue, label: `\\vec v_{${j + 1}}` }));
    key.push({ color: 'muted', mark: 'arrow', text: 'The columns $\\vec x_j$ of $A$ (when Gram–Schmidt changes them)' }, { color: 'blue', mark: 'arrow', text: 'The orthogonal vectors $\\vec v_j$ Gram–Schmidt makes' });
  } else if (spec.proj) {
    const b = nums(spec.b);
    const p = nums(spec.proj.p);
    const z = nums(spec.proj.z);
    spec.cols.forEach((c, j) => vecs.push({ v: nums(c), color: C.muted, label: spec.cols.length <= 3 ? `\\vec a_{${j + 1}}` : null }));
    vecs.push({ v: b, color: C.ink, label: '\\vec b' });
    vecs.push({ v: p, color: C.blue, label: '\\hat{\\vec b}' });
    if (z.some((x) => Math.abs(x) > 1e-12)) {
      vecs.push({ v: z, tail: p, color: C.orange, label: '\\vec z' });
      if (p.some((x) => Math.abs(x) > 1e-12)) right = { at: p, u: z, w: p };
    }
    spanShapes(spec.span);
    key.push({ color: 'muted', mark: 'arrow', text: 'The columns of $A$' }, { color: 'ink', mark: 'arrow', text: '$\\vec b$' }, { color: 'blue', mark: 'arrow', text: '$\\hat{\\vec b}$, its projection onto $\\operatorname{Col} A$ (blue line or plane)' }, { color: 'orange', mark: 'arrow', text: '$\\vec z = \\vec b - \\hat{\\vec b}$, perpendicular to $\\operatorname{Col} A$' });
  } else {
    spec.cols.forEach((c, j) => vecs.push({ v: nums(c), color: C.ink, label: spec.cols.length <= 4 ? `\\vec a_{${j + 1}}` : null }));
    colKey();
    if (spec.span) {
      spanShapes(spec.span);
      if (lines.length || plane) key.push({ color: 'blue', mark: plane ? 'swatch' : 'line', text: `$\\operatorname{Col} A$, the ${plane ? 'plane' : 'line'} the columns span` });
    }
  }
  function spanShapes(basis) {
    const bs = basis.map(nums).filter((v) => v.some((x) => Math.abs(x) > 1e-12));
    if (bs.length === 1) lines.push({ dir: bs[0], color: C.blue });
    else if (bs.length === 2 && bs[0].length === 3) plane = bs;
  }
  return { vecs: vecs.filter((a) => a.v.some((x) => Math.abs(x) > 1e-12)), lines, block, plane, right, key };
}

function plane2(s, { vecs, lines, block }) {
  const pts = [[0, 0], [1, 1]];
  for (const a of vecs) {
    const t = a.tail ?? [0, 0];
    pts.push(t, [t[0] + a.v[0], t[1] + a.v[1]]);
  }
  if (block) {
    const [u, v] = block.edges;
    pts.push(u, v, [u[0] + v[0], u[1] + v[1]]);
  }
  let [x0, x1] = fitRange([Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))], { pad: 0.14 });
  let [y0, y1] = fitRange([Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))], { pad: 0.14 });
  const step = niceStep(Math.max(x1 - x0, y1 - y0), 6);
  [x0, x1, y0, y1] = [Math.floor(x0 / step) * step, Math.ceil(x1 / step) * step, Math.floor(y0 / step) * step, Math.ceil(y1 / step) * step];
  const k = Math.min(880 / (x1 - x0), 548 / (y1 - y0));
  const p = s.plane({ x: 480, y: 300, width: (x1 - x0) * k, height: (y1 - y0) * k, range: [x0, x1, y0, y1], step });
  if (block) {
    p.polygon([[0, 0], [1, 0], [1, 1], [0, 1]], { color: C.muted, width: 2, dash: '6 5', fill: 'none' });
    p.parallelogram(block.edges[0], block.edges[1], { color: block.color, width: 2.5 });
  }
  for (const l of lines) p.span(l.dir, { color: l.color, width: 3 });
  for (const a of vecs) p.vector(a.v, { color: a.color, label: a.label ?? undefined, tail: a.tail, width: 5 });
  return {};
}

function space3(s, { vecs, lines, block, plane, right }) {
  const pts = [[0, 0, 0]];
  for (const a of vecs) {
    const t = a.tail ?? [0, 0, 0];
    pts.push(t, t.map((x, i) => x + a.v[i]));
  }
  if (block) {
    const [u, v, w] = block.edges;
    pts.push(u.map((x, i) => x + v[i] + w[i]), [1, 1, 1]);
  }
  const sp = fitSpace(s, pts, { origin: true });
  const size = Math.max(...sp.hi.map((h, k) => h - sp.lo[k]));
  if (block) sp.parallelepiped(...block.edges, { color: block.color, opacity: 0.3 });
  if (plane) {
    const [u, v] = orthonormal(plane);
    sp.plane(u, v, { color: C.blue, extent: 0.42 * size });
  }
  for (const l of lines) sp.line([0, 0, 0], l.dir, { color: l.color, width: 3 });
  if (right) sp.rightAngle(right.at, right.u, right.w.map((x) => -x), { size: 0.06 * size, color: C.muted });
  for (const a of vecs) sp.vector(a.v, { color: a.color, label: a.label ?? undefined, tail: a.tail, width: 4.5 });
  return { spaces: [sp] };
}

function orthonormal([a, b]) {
  const n = (v) => {
    const L = Math.hypot(...v) || 1;
    return v.map((x) => x / L);
  };
  const u = n(a);
  const d = b.reduce((s, x, i) => s + x * u[i], 0);
  return [u, n(b.map((x, i) => x - d * u[i]))];
}
