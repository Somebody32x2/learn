/**
 * Row reduction with exact fractions: any matrix typed as text (or a preset). The answer comes first, in words: one
 * solution (and what it is), infinitely many (with the free variables and the parametric form), or none (with the
 * row that says 0 = c). Below it every row operation is named (R₂ → R₂ + ³⁄₂R₁) with the matrix after it, the
 * pivots marked and a sentence on why that operation is next; then rank, pivot and free columns, bases for Nul A and
 * Col A, the determinant and the inverse (optionally by reducing [A | I]). Systems in two or three unknowns are
 * drawn as lines or planes whose common points are the solutions.
 *
 * Published: rows, cols (size of the matrix as typed), unknowns (columns before the bar), augmented (boolean),
 * rank, pivotCols (1-based column numbers), freeVars (1-based numbers of the free variables), consistent (boolean,
 * true for a homogeneous system), solutionKind ('unique' | 'infinite' | 'none'; null with several right-hand
 * sides), solution (the unique solution as strings like "-1/2", else null), rrefRows (rows of the reduced matrix as
 * text, "1 0 | 2"), det (number, null unless the coefficient matrix is square), detText (exact, "-3/4"),
 * invertible (boolean), inverseRows (rows of A⁻¹ as text, or null), error (message when the input doesn't parse).
 */
import { el } from '../../../lectern/src/core/dom.js';
import { C } from '../../../lectern/src/core/stage.js';
import { inlineMath } from '../../../lectern/src/core/mobject.js';
import { texMat, texRowOp, texVec } from '../../../lectern/src/core/linalg.js';
import { Form, Figure, FieldError, results, explain, worked, legend, useCss } from '../ui.js';
import { parseMatrix, formatMatrix, resize, analyze, inverseSteps, pivotsShown, stepReasons, rowStrings, texEquation, texParametric, texGeneral, MatrixInputError } from '../math/matinput.js';
import { fitSpace, fitRange, niceStep, bounds } from '../figs.js';

const fmt = (text) => formatMatrix(parseMatrix(text).A);

const PRESETS = [
  { label: 'One solution', values: { M: fmt('2 1 -1 8\n-3 -1 2 -11\n-2 1 2 -3'), aug: true, inv: false } },
  { label: 'Infinitely many', values: { M: fmt('1 1 1 6\n1 2 3 14\n2 3 4 20'), aug: true, inv: false } },
  { label: 'No solution', values: { M: fmt('1 1 1 3\n1 2 3 6\n2 3 4 10'), aug: true, inv: false } },
  { label: 'Two free variables', values: { M: fmt('1 6 4 -13 -3 -1\n2 12 4 -10 -3 -1\n1 6 2 -5 -2 -4'), aug: true, inv: false } },
  { label: 'A swap first (Lay 1.2)', values: { M: fmt('0 3 -6 6 4 -5\n3 -7 8 -5 8 9\n3 -9 12 -9 6 15'), aug: true, inv: false } },
  { label: 'Two lines meet', values: { M: fmt('1 2 4\n3 -1 5'), aug: true, inv: false } },
  { label: 'Fractions', values: { M: fmt('1/2 1/3 1\n0.25 -1 2'), aug: true, inv: false } },
  { label: 'Singular $3\\times 3$ ($A\\mathbf x = \\mathbf 0$)', values: { M: fmt('1 2 3\n4 5 6\n7 8 9'), aug: false, inv: false } },
  { label: 'Inverse by $[A\\mid I]$', values: { M: fmt('0 1 2\n1 0 3\n4 -3 8'), aug: false, inv: true } },
];

// One colour per equation in the figure. Red is kept for the row that makes a system inconsistent, orange for the
// solution set, so neither appears here.
const ROW_COLORS = ['teal', 'purple', 'blue', 'green', 'yellow', 'muted', 'ink'];
const rowColor = (i) => ROW_COLORS[i % ROW_COLORS.length];
const xs = (j) => `x_{${j + 1}}`;
const par = (x) => (x.sign() < 0 ? `(${x.tex()})` : x.tex());

/** TeX of a matrix with pivots coloured and (optionally) one row marked bad. */
function texM(A, { bar = null, pivots = [], bad = -1 } = {}) {
  const cells = A.map((row, i) =>
    row.map((x, j) => {
      if (i === bad) return `\\col{red}{${x.tex()}}`;
      if (pivots.some(([r, c]) => r === i && c === j)) return `\\col{blue}{${x.tex()}}`;
      return x;
    }),
  );
  return texMat(cells, { augment: bar });
}

const set = (vs) => `\\left\\{ ${vs.map((v) => texVec(v)).join(',\\ ')} \\right\\}`;
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

/** Why this row operation is next, in one sentence. */
function reason(w) {
  const c = w.col + 1;
  if (w.op === 'swap') return `Column ${c} needs a pivot in row ${w.i + 1}, but the entry there is $0$. Row ${w.j + 1} has $${w.pivot.tex()}$ in that column, so swap the rows.`;
  if (w.op === 'scale') return `Divide by the pivot $${w.target.tex()}$ so the pivot in column ${c} becomes $1$.`;
  const where = w.phase === 'forward' ? 'below' : 'above';
  const mult = w.phase === 'forward' ? `$-\\frac{${w.target.tex()}}{${w.pivot.tex()}} = ${w.k.tex()}$` : `$${w.k.tex()}$`;
  return `Make the $${w.target.tex()}$ ${where} the pivot in column ${c} a zero: add ${mult} times row ${w.j + 1} to row ${w.i + 1}.`;
}

export function render(page) {
  useCss('../../css/rref.css', import.meta.url);

  const form = new Form(page.controls, { onChange: update });
  const fig = new Figure(page.figure, { label: 'Each equation as a line or plane' });
  const how = el('div', { class: 'rref-how' });
  page.results.after(how);

  form.section('Matrix');
  form.presets('Presets', PRESETS);

  // The matrix itself: a textarea registered as a form field so presets can fill it.
  const ta = el('textarea', { class: 'lab-in rref-in', id: 'rref-matrix', rows: 4, spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', 'aria-describedby': 'rref-matrix-p rref-matrix-h' });
  ta.value = PRESETS[0].values.M;
  const preview = el('div', { class: 'lab-preview', id: 'rref-matrix-p', 'aria-live': 'polite' });
  const box = el('div', { class: 'lab-field is-wide' }, el('label', { for: 'rref-matrix', class: 'lab-label', html: inlineMath('Entries, one row per line') }), ta, preview);
  form.host.append(box);
  form.fields.set('M', {
    name: 'M',
    kind: 'matrix',
    box,
    get value() {
      return ta.value;
    },
    set(v) {
      ta.value = v;
    },
  });
  ta.addEventListener('input', () => form.later());
  form.hint('Type each equation as a row of numbers, spaces between them: $2x_1 + x_2 - x_3 = 8$ is "2 1 -1 8". Fractions ("1/3") and decimals ("0.25") stay exact. A "|" before the last number in every row ("2 1 -1 | 8") places the bar yourself.');
  form.host.lastElementChild.id = 'rref-matrix-h';

  form.choice('rows', { label: 'Rows', options: [1, 2, 3, 4, 5, 6].map((k) => [k, `${k}`]), value: 3 });
  form.choice('cols', { label: 'Columns', options: [1, 2, 3, 4, 5, 6, 7].map((k) => [k, `${k}`]), value: 4 });
  form.toggle('aug', { label: 'Augmented: the last column is the right-hand side, $[A\\mid\\mathbf b]$', value: true });

  form.section('Show');
  form.choice('stop', { label: 'Reduce to', options: [['rref', 'Reduced echelon form'], ['ref', 'Echelon form']], value: 'rref' });
  form.toggle('inv', { label: 'Find $A^{-1}$ by row-reducing $[A\\mid I]$' });

  explain(page.notes, [
    ['What you see', 'The answer first, then every row operation with the matrix after it and the reason for it (pivots in blue). With two or three unknowns each equation is a line or a plane, and the solutions are the points on all of them (orange).'],
    ['Try', 'Pick **Infinitely many** and find the column without a pivot: that is the free variable. Then pick **No solution** and change the last entry of row 3 from $10$ to $9$: the red row $0 = 1$ becomes $0 = 0$ and the planes share a line.'],
  ]);

  const shown = { rows: 3, cols: 4, aug: true };
  form.fire();

  function update() {
    let st;
    try {
      st = compute();
    } catch (err) {
      if (!(err instanceof FieldError)) console.error(err);
      const msg = err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`;
      results(page.results, [{ text: msg, tone: 'bad' }]);
      how.replaceChildren();
      page.figure.hidden = true;
      page.publish({ error: msg });
      return;
    }
    report(st);
    steps(st);
    draw(st);
    publish(st);
  }

  function compute() {
    let parsed;
    try {
      parsed = parseMatrix(ta.value);
    } catch (err) {
      if (!(err instanceof MatrixInputError)) throw err;
      box.classList.add('is-bad');
      preview.textContent = err.message;
      throw new FieldError(err.message);
    }
    let { A, augment } = parsed;

    // A click on a size button resizes the matrix (zeros fill new entries); typing updates the buttons.
    const rows = form.get('rows');
    const cols = form.get('cols');
    if (rows !== shown.rows || cols !== shown.cols) {
      A = resize(A, rows, cols);
      ta.value = formatMatrix(A);
      augment = null;
    }
    // A typed bar wins over the toggle, unless the toggle was just flipped: then the bar goes.
    const aug = form.get('aug');
    if (augment !== null && aug !== shown.aug) {
      ta.value = formatMatrix(A);
      augment = null;
    }
    if (augment === null) augment = aug && A[0].length > 1 ? 1 : 0;
    const m = A.length;
    const n = A[0].length;
    shown.rows = m;
    shown.cols = n;
    shown.aug = augment > 0;
    form.field('rows').set(m);
    form.field('cols').set(n);
    form.field('aug').set(augment > 0);

    box.classList.remove('is-bad');
    preview.innerHTML = inlineMath(`$${m}\\times${n}$${augment ? `, augmented: $${n - augment}$ ${n - augment === 1 ? 'unknown' : 'unknowns'}${augment > 1 ? `, ${augment} right-hand sides` : ''}` : ', read as $A\\mathbf x = \\mathbf 0$'}`);

    const r = analyze(A, { augment });
    const coef = A.map((row) => row.slice(0, r.nv));
    const inv = form.get('inv') && r.square ? inverseSteps(coef) : null;
    return { A, coef, r, inv, augment, stop: form.get('stop'), wantInv: form.get('inv') };
  }

  function publish({ A, r, augment }) {
    const sol = r.solution;
    page.publish({
      rows: r.m,
      cols: A[0].length,
      unknowns: r.nv,
      augmented: augment > 0,
      rank: r.rank,
      pivotCols: r.pivotCols.map((c) => c + 1),
      freeVars: r.free.map((c) => c + 1),
      consistent: sol ? sol.kind !== 'none' : true,
      solutionKind: sol?.kind ?? null,
      solution: sol?.kind === 'unique' ? sol.particular.map(String) : null,
      rrefRows: rowStrings(r.R, augment ? r.nv : null),
      det: r.square ? Number(r.det) : null,
      detText: r.square ? String(r.det) : null,
      invertible: Boolean(r.inverse),
      inverseRows: r.inverse ? rowStrings(r.inverse) : null,
    });
  }

  // ---------------------------------------------------------------- results

  /** The first row: how many solutions, in words, with the solution itself. */
  function headline({ r, augment }) {
    const sol = r.solution;
    const sys = augment ? 'A\\mathbf x = \\mathbf b' : 'A\\mathbf x = \\mathbf 0';
    if (!sol) return { label: '\\text{Reduced}', value: texM(r.R, { bar: r.nv, pivots: r.pivots }), big: true, note: `${r.augment} right-hand sides after the bar: the reduced form solves $A\\mathbf x = \\mathbf b$ for each of them at once` };
    if (sol.kind === 'none') {
      const k = sol.badRow;
      return { label: '\\text{No solution}', value: texM([r.R[k]], { bar: r.nv, bad: 0 }), big: true, tone: 'bad', note: `row $${k + 1}$ of the reduced matrix says $${texEquation(r.R[k].slice(0, r.nv).map(() => 0), r.R[k][r.nv])}$, which no $\\mathbf x$ can satisfy` };
    }
    if (sol.kind === 'unique') {
      const read = augment ? `every column of $A$ has a pivot, so nothing is free: $${sol.particular.map((x, j) => `${xs(j)} = ${x.tex()}`).join(',\\ ')}$` : 'only the trivial solution: every column has a pivot, so the columns of $A$ are linearly independent';
      return { label: '\\text{One solution}', value: `\\mathbf x = ${texVec(sol.particular)}`, big: true, tone: 'ok', note: read };
    }
    const k = sol.free.length;
    const shape = k === 1 ? 'a line' : k === 2 ? 'a plane' : `a ${k}-dimensional flat`;
    return {
      label: '\\text{Infinitely many}',
      value: texParametric(sol),
      big: true,
      note: `${k} free variable${k === 1 ? '' : 's'} (${list(sol.free.map((j) => `$${xs(j)}$`))}): choose ${k === 1 ? 'it' : 'them'} freely and the pivot variables follow, so the solutions of $${sys}$ form ${shape}`,
    };
  }

  function report(st) {
    const { r, augment, wantInv } = st;
    const rows = [headline(st)];
    if (r.solution?.kind === 'infinite') rows.push({ label: '\\text{general solution}', value: `\\begin{array}{l} ${texGeneral(r).join(' \\\\ ')} \\end{array}`, note: 'each pivot variable in terms of the free ones' });

    rows.push({ label: '\\operatorname{rank} A', value: `${r.rank}`, note: `the number of pivots; at most $${Math.min(r.m, r.nv)}$ for a $${r.m}\\times${r.nv}$ coefficient matrix` });
    rows.push({ label: '\\text{pivot columns}', value: r.pivotCols.length ? r.pivotCols.map((c) => c + 1).join(',\\ ') : '\\text{none}' });
    rows.push({ label: '\\text{free variables}', value: r.free.length ? r.free.map(xs).join(',\\ ') : '\\text{none}', note: r.free.length ? 'the columns of $A$ without a pivot' : null });

    const more = [];
    more.push({ label: '\\text{basis of } \\operatorname{Nul} A', value: r.nul.length ? set(r.nul) : '\\{\\mathbf 0\\}', note: `$\\dim \\operatorname{Nul} A = ${r.nul.length}$, one vector per free variable` });
    more.push({ label: '\\text{basis of } \\operatorname{Col} A', value: r.colBasis.length ? set(r.colBasis) : '\\{\\mathbf 0\\}', note: `$\\dim \\operatorname{Col} A = ${r.rank}$: the pivot columns of $A$ itself, not of its reduced form` });
    if (r.square) {
      const product = r.echelon.map((row, i) => par(row[i])).join(' \\cdot ');
      more.push({
        label: '\\det A',
        value: r.det.tex(),
        note: r.det.zero ? 'a column without a pivot makes it $0$' : `$(-1)^{${r.swaps}}$ times the pivots of the echelon form: $${r.swaps % 2 ? '-' : ''}${product}$`,
      });
      if (r.inverse) more.push({ label: 'A^{-1}', value: texMat(r.inverse), note: wantInv ? 'the right half of the reduced $[A\\mid I]$ below' : 'switch on $[A\\mid I]$ under Show to see it row-reduced' });
      else more.push({ text: 'Not invertible: $\\det A = 0$, and $[A\\mid I]$ cannot be reduced to $[I\\mid A^{-1}]$.' });
    } else if (wantInv) more.push({ text: `Only a square matrix has an inverse; this coefficient matrix is $${r.m}\\times${r.nv}$.`, tone: 'warn' });
    rows.push({ group: r.square ? 'Bases, $\\det A$ and $A^{-1}$' : 'Bases of $\\operatorname{Nul} A$ and $\\operatorname{Col} A$', open: !augment || wantInv, rows: more });
    results(page.results, rows);
  }

  // ---------------------------------------------------------------- steps

  function steps({ A, r, inv, stop }) {
    const start = inv ? inv.aug : A;
    const bar = inv ? r.nv : r.augment ? r.n - r.augment : null;
    const pivots = inv ? inv.pivots : r.pivots;
    let ops = inv ? inv.steps : r.steps;
    if (stop === 'ref' && !inv) ops = ops.filter((s) => s.phase === 'forward');
    const shownPivots = pivotsShown(ops, pivots);
    const why = stepReasons(start, ops, pivots);
    const bad = !inv && r.solution?.kind === 'none' ? r.solution.badRow : -1;
    const items = [{ title: inv ? 'Start with $[A\\mid I]$: $A$ on the left, the identity on the right.' : 'Start with the matrix as typed.', tex: texM(start, { bar }), text: ops.length ? 'Only three moves are allowed (swap two rows, scale a row, add a multiple of one row to another); each can be undone, so the solutions never change. Pivots turn blue as they are found.' : 'It is already in the requested form: no row operations needed.' }];
    let phase = null;
    why.forEach((w, k) => {
      const lead = w.phase !== phase ? (w.phase === 'forward' ? '**Forward phase**, left to right: zeros below each pivot. ' : '**Backward phase**, right to left: each pivot to $1$, zeros above it. ') : '';
      phase = w.phase;
      const last = k === why.length - 1;
      items.push({ title: `${lead}$${texRowOp(w)}$`, text: reason(w), tex: texM(w.after, { bar, pivots: pivots.slice(0, shownPivots[k]), bad: last ? bad : -1 }) });
    });
    const final = ops.length ? ops.at(-1).after : start;
    items.push({ title: finalTitle({ r, inv, stop }), tex: texM(final, { bar, pivots, bad }), text: finalReading({ r, inv, stop }), tone: bad >= 0 ? undefined : 'ok' });
    worked(how, items, { title: `${inv ? 'Row-reducing [A | I]' : 'Row operations'}: ${ops.length} ${ops.length === 1 ? 'step' : 'steps'}` });
  }

  function finalTitle({ r, inv, stop }) {
    if (inv) return inv.inverse ? 'Done: the left half is $I$, so the right half is $A^{-1}$.' : 'The left half cannot become $I$: $A$ is not invertible.';
    if (stop === 'ref') return 'Echelon form: each pivot is the first nonzero entry of its row, with zeros below it.';
    return r.solution?.kind === 'none' ? 'Reduced echelon form, with a row that says $0 = c$.' : 'Reduced echelon form: every pivot is $1$ and the only nonzero entry in its column.';
  }

  /** Reading the final matrix back as equations. */
  function finalReading({ r, inv, stop }) {
    if (inv) return inv.inverse ? 'Reducing $A$ to $I$ took the same operations that turn $I$ into $A^{-1}$.' : `Only $${inv.rank}$ pivots for $${r.nv}$ columns: a row of zeros appears on the left.`;
    if (stop === 'ref') return 'Switch "Reduce to" back to reduced echelon form to finish the backward phase and read off the solution.';
    const sol = r.solution;
    if (!sol) return 'Each column after the bar now holds the solution for that right-hand side (when every column of $A$ has a pivot).';
    if (sol.kind === 'none') return `Row $${sol.badRow + 1}$ reads $0 = ${r.R[sol.badRow][r.nv].tex()}$ (red): the equations contradict each other.`;
    const lines = texGeneral(r);
    return `Read it back as equations: $${lines.join('$, $')}$.`;
  }

  // ---------------------------------------------------------------- figure

  function draw({ A, r, augment }) {
    const nv = r.nv;
    if (augment > 1 || (nv !== 2 && nv !== 3)) {
      page.figure.hidden = true;
      return;
    }
    page.figure.hidden = false;
    const eqs = A.map((row, i) => ({
      i,
      a: row.slice(0, nv).map(Number),
      c: augment ? Number(row[nv]) : 0,
      tex: texEquation(row.slice(0, nv), augment ? row[nv] : undefined),
    })).filter((e) => e.a.some((x) => x !== 0));
    const sol = r.solution;
    const p = sol.kind === 'none' ? null : sol.particular.map(Number);
    const dirs = sol.kind === 'none' ? [] : sol.basis.map((v) => v.map(Number));
    const near = (e) => {
      const nn = e.a.reduce((s, x) => s + x * x, 0);
      return e.a.map((x) => (e.c * x) / nn);
    };
    const pts = eqs.map(near);
    if (p) pts.push(p);
    const centre = p ?? (pts.length ? pts[0].map((_, k) => pts.reduce((s, q) => s + q[k], 0) / pts.length) : Array(nv).fill(0));
    const thing = nv === 2 ? 'line' : 'plane';
    const solItem =
      sol.kind === 'none'
        ? { color: 'red', mark: 'swatch', text: `No point lies on every ${thing}: no solution` }
        : sol.kind === 'unique'
          ? { color: 'orange', mark: 'dot', text: `The solution $(${sol.particular.map((x) => x.tex()).join(',\\ ')})$, where they all meet` }
          : dirs.length === 1
            ? { color: 'orange', mark: 'line', text: `The line of solutions they share (one free variable)` }
            : { color: 'orange', mark: 'swatch', text: dirs.length === nv ? 'Every point solves it: no equation constrains anything' : `Every equation is the same ${thing}: ${dirs.length} free variables` };
    legend(page.figure, [...eqs.map((e) => ({ color: rowColor(e.i), mark: nv === 2 ? 'line' : 'swatch', text: `Row ${e.i + 1}: $${e.tex}$` })), solItem]);

    fig.build((s) => {
      if (nv === 2) {
        const b = bounds([...pts, centre.map((x) => x - 3), centre.map((x) => x + 3)]);
        const rx = fitRange(b[0], { origin: true, min: 6 });
        const ry = fitRange(b[1], { origin: true, min: 6 });
        const span = Math.max(rx[1] - rx[0], ry[1] - ry[0]);
        const mid = [(rx[0] + rx[1]) / 2, (ry[0] + ry[1]) / 2];
        const step = niceStep(span, 6);
        const pl = s.plane({ x: 480, y: 300, width: 560, height: 560, range: [mid[0] - span / 2, mid[0] + span / 2, mid[1] - span / 2, mid[1] + span / 2], step, names: ['x_1', 'x_2'] });
        eqs.forEach((e) => pl.line({ a: e.a[0], b: e.a[1], c: e.c }, { color: C[rowColor(e.i)], width: 4 }));
        if (sol.kind === 'unique') pl.point(p, { color: C.orange, r: 11 });
        else if (sol.kind === 'infinite' && dirs.length === 1) pl.line({ through: p, dir: dirs[0] }, { color: C.orange, width: 7, dash: '14 10' });
        return {};
      }
      const extra = [-3, 3].map((d) => centre.map((x) => x + d));
      const line = sol.kind === 'infinite' && dirs.length === 1 ? [-2, 2].map((t) => p.map((x, k) => x + t * dirs[0][k])) : [];
      const sp = fitSpace(s, [...pts, ...extra, ...line], { names: ['x_1', 'x_2', 'x_3'] });
      const big = Math.max(...bounds([...pts, ...extra, ...line]).map(([lo, hi]) => hi - lo));
      eqs.forEach((e) => sp.plane({ normal: e.a, d: e.c }, { color: C[rowColor(e.i)], extent: big * 0.4, center: centre, opacity: 0.26 }));
      if (sol.kind === 'unique') sp.point(p, { color: C.orange, r: 11 });
      else if (line.length) sp.line(p, dirs[0], { color: C.orange, width: 6 });
      return { spaces: [sp] };
    });
  }

  return () => {
    fig.destroy();
    how.remove();
  };
}
