/**
 * Row reduction with exact fractions: any matrix typed as text (or a preset), every row operation listed with the
 * matrix after it and the pivots marked, then what the reduced form says: rank, pivot and free columns, the solution
 * set in parametric vector form (or the row that makes the system inconsistent), bases for Nul A and Col A, the
 * determinant and the inverse (optionally by reducing [A | I]). Systems in two or three unknowns are drawn as lines
 * or planes whose common points are the solutions.
 */
import { el } from '../../../lectern/src/core/dom.js';
import { C } from '../../../lectern/src/core/stage.js';
import { inlineMath } from '../../../lectern/src/core/mobject.js';
import { texMat, texRowOp, texVec } from '../../../lectern/src/core/linalg.js';
import { Form, Figure, FieldError, results, explain, math } from '../ui.js';
import { parseMatrix, formatMatrix, resize, analyze, inverseSteps, pivotsShown, texEquation, texParametric, texGeneral, MatrixInputError } from '../math/matinput.js';
import { fitSpace, fitRange, niceStep, bounds } from '../figs.js';

const fmt = (text) => formatMatrix(parseMatrix(text).A);

const PRESETS = [
  { label: 'Unique solution', values: { M: fmt('2 1 -1 8\n-3 -1 2 -11\n-2 1 2 -3'), aug: true, inv: false } },
  { label: 'Infinitely many', values: { M: fmt('1 1 1 6\n1 2 3 14\n2 3 4 20'), aug: true, inv: false } },
  { label: 'Inconsistent', values: { M: fmt('1 1 1 3\n1 2 3 6\n2 3 4 10'), aug: true, inv: false } },
  { label: 'Two free variables', values: { M: fmt('1 6 4 -13 -3 -1\n2 12 4 -10 -3 -1\n1 6 2 -5 -2 -4'), aug: true, inv: false } },
  { label: 'Singular $3\\times 3$', values: { M: fmt('1 2 3\n4 5 6\n7 8 9'), aug: false, inv: false } },
  { label: 'Lay 1.2, Example 1', values: { M: fmt('0 3 -6 6 4 -5\n3 -7 8 -5 8 9\n3 -9 12 -9 6 15'), aug: true, inv: false } },
  { label: 'Two lines', values: { M: fmt('1 2 4\n3 -1 5'), aug: true, inv: false } },
  { label: 'Fractions', values: { M: fmt('1/2 1/3 1\n0.25 -1 2'), aug: true, inv: false } },
  { label: 'Inverse by $[A\\mid I]$', values: { M: fmt('0 1 2\n1 0 3\n4 -3 8'), aug: false, inv: true } },
];

const ROW_COLORS = [C.blue, C.red, C.teal, C.purple, C.yellow, C.green, C.muted, C.ink];
const xs = (j) => `x_{${j + 1}}`;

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

export function render(page) {
  const link = el('link', { rel: 'stylesheet', href: 'css/rref.css' });
  document.head.append(link);

  const form = new Form(page.controls, { onChange: update });
  const fig = new Figure(page.figure, { label: 'Each equation as a line or plane' });

  form.section('Matrix');
  form.presets('Presets', PRESETS);

  // The matrix itself: a textarea registered as a form field so presets can fill it.
  const ta = el('textarea', { class: 'lab-in rref-in', id: 'rref-matrix', rows: 4, spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', 'aria-describedby': 'rref-matrix-p' });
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
  form.hint('Separate entries with spaces or commas. Fractions ($1/3$) and decimals ($0.25$) are kept exact. A $|$ in every row places the bar yourself.');

  form.choice('rows', { label: 'Rows', options: [1, 2, 3, 4, 5, 6].map((k) => [k, `${k}`]), value: 3 });
  form.choice('cols', { label: 'Columns', options: [1, 2, 3, 4, 5, 6, 7].map((k) => [k, `${k}`]), value: 4 });
  form.toggle('aug', { label: 'Augmented: a bar before the last column, $[A\\mid\\mathbf b]$', value: true });

  form.section('Show');
  form.choice('stop', { label: 'Reduce to', options: [['rref', 'Reduced echelon form'], ['ref', 'Echelon form']], value: 'rref' });
  form.toggle('inv', { label: 'Find $A^{-1}$ by row-reducing $[A\\mid I]$' });

  explain(page.notes, [
    ['The steps', 'Forward phase: take the leftmost column that still has a nonzero entry, swap a row with one up top if needed, and clear everything below it. That gives an echelon form. Backward phase: scale each pivot (blue) to $1$ and clear above it, right to left. Only three moves are ever used, and each can be undone, so the solution set never changes.'],
    ['Reading the answer', 'A pivot in every column of $A$ means exactly one solution. A column without a pivot is a free variable: choose it freely and the pivot variables follow, which gives $\\mathbf x = \\mathbf p + x_f\\mathbf v + \\dots$. A row $[\\,0\\ \\cdots\\ 0 \\mid c\\,]$ with $c \\ne 0$ says $0 = c$: no solution at all.'],
    ['The picture', 'With two unknowns each equation is a line; with three, a plane. Solutions are the points on all of them at once (orange): one point, a whole line, or none when they miss each other. Drag the 3D view to turn it.'],
  ]);

  const shown = { rows: 3, cols: 4, aug: true };
  form.fire();

  function update() {
    let st;
    try {
      st = compute();
    } catch (err) {
      if (!(err instanceof FieldError)) console.error(err);
      results(page.results, [{ text: err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`, tone: 'bad' }]);
      page.figure.hidden = true;
      return;
    }
    report(st);
    steps(st);
    draw(st);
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
    preview.innerHTML = inlineMath(`$${m}\\times${n}$${augment ? `, augmented: $${n - augment}$ ${n - augment === 1 ? 'unknown' : 'unknowns'}${augment > 1 ? `, ${augment} right-hand sides` : ''}` : ''}`);

    const r = analyze(A, { augment });
    const coef = A.map((row) => row.slice(0, r.nv));
    const inv = form.get('inv') && r.square ? inverseSteps(coef) : null;
    return { A, coef, r, inv, augment, stop: form.get('stop'), wantInv: form.get('inv') };
  }

  // ---------------------------------------------------------------- results

  function report({ r, augment, wantInv }) {
    const rows = [];
    const sol = r.solution;
    if (sol) {
      rows.push({ head: augment ? 'Solutions of $A\\mathbf x = \\mathbf b$' : 'Solutions of $A\\mathbf x = \\mathbf 0$' });
      if (sol.kind === 'none') {
        const k = sol.badRow;
        rows.push({ text: `Inconsistent: row $${k + 1}$ of the reduced matrix reads $0 = ${r.R[k][r.nv].tex()}$, so no $\\mathbf x$ satisfies every equation.`, tone: 'bad' });
        rows.push({ label: `R_{${k + 1}}`, value: texM([r.R[k]], { bar: r.nv, bad: 0 }), note: `means $${texEquation(r.R[k].slice(0, r.nv).map(() => 0), r.R[k][r.nv])}$` });
      } else if (sol.kind === 'unique') {
        rows.push({ label: '\\mathbf x', value: texVec(sol.particular), big: true, tone: 'ok' });
        rows.push({ text: augment ? 'Exactly one solution: every column of $A$ has a pivot.' : 'Only the trivial solution $\\mathbf x = \\mathbf 0$: every column has a pivot, so the columns are linearly independent.' });
      } else {
        rows.push({ label: '\\text{general solution}', value: `\\begin{array}{l} ${texGeneral(r).join(' \\\\ ')} \\end{array}` });
        rows.push({ label: '\\text{parametric form}', value: texParametric(sol), big: true });
        rows.push({ text: `Infinitely many: ${sol.free.length === 1 ? 'one free variable gives a line' : `${sol.free.length} free variables give a ${sol.free.length}-dimensional flat`} of solutions${augment && sol.particular.some((x) => !x.zero) ? ', the null space shifted by $\\mathbf p$' : ''}.` });
      }
    }

    rows.push({ head: 'Structure of $A$' });
    rows.push({ label: '\\operatorname{rank} A', value: `${r.rank}`, note: `out of at most $${Math.min(r.m, r.nv)}$ for a $${r.m}\\times${r.nv}$ coefficient matrix` });
    rows.push({ label: '\\text{pivot columns}', value: r.pivotCols.length ? r.pivotCols.map((c) => c + 1).join(',\\ ') : '\\text{none}' });
    rows.push({ label: '\\text{free variables}', value: r.free.length ? r.free.map(xs).join(',\\ ') : '\\text{none}' });
    rows.push({ label: '\\text{basis of } \\operatorname{Nul} A', value: r.nul.length ? set(r.nul) : '\\{\\mathbf 0\\}', note: `$\\dim \\operatorname{Nul} A = ${r.nul.length}$, one vector per free variable` });
    rows.push({ label: '\\text{basis of } \\operatorname{Col} A', value: r.colBasis.length ? set(r.colBasis) : '\\{\\mathbf 0\\}', note: `$\\dim \\operatorname{Col} A = ${r.rank}$: the pivot columns of $A$ itself, not of its reduced form` });
    if (r.square) {
      const product = r.echelon.map((row, i) => (row[i].sign() < 0 ? `(${row[i].tex()})` : row[i].tex())).join(' \\cdot ');
      rows.push({
        label: '\\det A',
        value: r.det.tex(),
        note: r.det.zero ? 'a column without a pivot makes it $0$' : `$(-1)^{${r.swaps}}$ times the pivots of the echelon form: $${r.swaps % 2 ? '-' : ''}${product}$`,
      });
      if (r.inverse) rows.push({ label: 'A^{-1}', value: texMat(r.inverse), note: wantInv ? 'the right half of the reduced $[A\\mid I]$ below' : 'switch on $[A\\mid I]$ under Show to see it row-reduced' });
      else rows.push({ text: 'Not invertible: $\\det A = 0$, and $[A\\mid I]$ cannot be reduced to $[I\\mid A^{-1}]$.' });
    } else if (wantInv) rows.push({ text: `Only a square matrix has an inverse; this coefficient matrix is $${r.m}\\times${r.nv}$.`, tone: 'warn' });
    if (r.augment > 1) rows.push({ text: 'Several columns after the bar: each is a right-hand side, and the reduced form solves all of them at once.' });
    results(page.results, rows);
  }

  // ---------------------------------------------------------------- steps

  function steps({ A, r, inv, stop }) {
    const start = inv ? inv.aug : A;
    const bar = inv ? r.nv : r.augment ? r.n - r.augment : null;
    const pivots = inv ? inv.pivots : r.pivots;
    let list = inv ? inv.steps : r.steps;
    if (stop === 'ref' && !inv) list = list.filter((s) => s.phase === 'forward');
    const shownPivots = pivotsShown(list, pivots);
    const bad = !inv && r.solution?.kind === 'none' ? r.solution.badRow : -1;
    const items = [];
    items.push(stepRow('Start', texM(start, { bar })));
    let phase = null;
    list.forEach((s, k) => {
      if (s.phase !== phase) {
        phase = s.phase;
        items.push(el('div', { class: 'rref-phase', text: phase === 'forward' ? 'Forward phase: zeros below each pivot' : 'Backward phase: pivots to 1, zeros above' }));
      }
      const last = k === list.length - 1;
      items.push(stepRow(texRowOp(s), texM(s.after, { bar, pivots: pivots.slice(0, shownPivots[k]), bad: last ? bad : -1 }), k + 1));
    });
    const final = list.length ? list.at(-1).after : start;
    const what = inv ? (inv.inverse ? 'Reduced: the left half is $I$, so the right half is $A^{-1}$.' : 'The left half cannot become $I$: $A$ is not invertible.') : stop === 'ref' ? 'Echelon form. Each pivot is the first nonzero entry of its row, with zeros below.' : 'Reduced echelon form: every pivot is $1$ and is the only nonzero entry in its column.';
    if (!list.length) items.push(el('div', { class: 'rref-phase', text: 'No row operations needed' }));
    const end = el('div', { class: 'lab-step rref-step-end' }, el('div', { class: 'lab-step-op', html: inlineMath(what) }), el('div', { class: 'rref-m', html: math(texM(final, { bar, pivots, bad })) }));
    items.push(end);
    page.results.append(
      el(
        'section',
        { class: 'rref-steps', 'aria-label': 'Row operations' },
        el('h3', { class: 'rref-steps-head', text: `${inv ? 'Row-reducing [A | I]' : 'Row operations'}: ${list.length} ${list.length === 1 ? 'step' : 'steps'}` }),
        el('div', { class: 'lab-steps' }, ...items),
      ),
    );
  }

  function stepRow(opTex, matTex, n) {
    const op = n ? el('div', { class: 'lab-step-op rref-op' }, el('span', { class: 'rref-n', text: `${n}` }), el('span', { html: math(opTex) })) : el('div', { class: 'lab-step-op rref-op', text: opTex });
    return el('div', { class: 'lab-step' }, op, el('div', { class: 'rref-m', html: math(matTex) }));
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
    const summary =
      sol.kind === 'none'
        ? `No point lies on every ${nv === 2 ? 'line' : 'plane'}: the system is inconsistent.`
        : sol.kind === 'unique'
          ? `They meet in one point (orange), the solution.`
          : dirs.length === 1
            ? `They share a whole line (orange): one free variable.`
            : dirs.length === 2 && nv === 3
              ? 'Every equation is the same plane: two free variables.'
              : 'Every point solves it: no equation constrains anything.';

    fig.build((s) => {
      const legendX = 610;
      const legendTop = Math.max(70, 300 - ((eqs.length + 2) * 52) / 2);
      eqs.forEach((e, k) => s.tex(e.tex, { x: legendX, y: legendTop + k * 52, size: 30, color: ROW_COLORS[e.i % ROW_COLORS.length], anchor: [0, 0.5] }));
      s.text(summary, { x: legendX, y: legendTop + eqs.length * 52 + 34, size: 28, color: sol.kind === 'none' ? C.red : C.muted, align: 'left', width: 330, anchor: [0, 0] });
      if (nv === 2) {
        const b = bounds([...pts, centre.map((x) => x - 3), centre.map((x) => x + 3)]);
        const rx = fitRange(b[0], { origin: true, min: 6 });
        const ry = fitRange(b[1], { origin: true, min: 6 });
        const span = Math.max(rx[1] - rx[0], ry[1] - ry[0]);
        const mid = [(rx[0] + rx[1]) / 2, (ry[0] + ry[1]) / 2];
        const step = niceStep(span, 6);
        const pl = s.plane({ x: 300, y: 300, width: 520, height: 520, range: [mid[0] - span / 2, mid[0] + span / 2, mid[1] - span / 2, mid[1] + span / 2], step, names: ['x_1', 'x_2'] });
        eqs.forEach((e) => pl.line({ a: e.a[0], b: e.a[1], c: e.c }, { color: ROW_COLORS[e.i % ROW_COLORS.length], width: 4 }));
        if (sol.kind === 'unique') pl.point(p, { color: C.orange, r: 11 });
        else if (sol.kind === 'infinite' && dirs.length === 1) pl.line({ through: p, dir: dirs[0] }, { color: C.orange, width: 7, dash: '14 10' });
        return {};
      }
      const extra = [-3, 3].map((d) => centre.map((x) => x + d));
      const line = sol.kind === 'infinite' && dirs.length === 1 ? [-2, 2].map((t) => p.map((x, k) => x + t * dirs[0][k])) : [];
      const sp = fitSpace(s, [...pts, ...extra, ...line], { x: 300, y: 312, size: 420, names: ['x_1', 'x_2', 'x_3'] });
      const big = Math.max(...bounds([...pts, ...extra, ...line]).map(([lo, hi]) => hi - lo));
      eqs.forEach((e) => sp.plane({ normal: e.a, d: e.c }, { color: ROW_COLORS[e.i % ROW_COLORS.length], extent: big * 0.4, center: centre, opacity: 0.26 }));
      if (sol.kind === 'unique') sp.point(p, { color: C.orange, r: 11 });
      else if (line.length) sp.line(p, dirs[0], { color: C.orange, width: 6 });
      return { spaces: [sp] };
    });
  }

  return () => {
    fig.destroy();
    link.remove();
  };
}
