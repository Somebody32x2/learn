/**
 * A 2 × 2 matrix as a map of the plane. Four entries (any expressions; letters become sliders, so a rotation by θ
 * is typed as cos θ, −sin θ, sin θ, cos θ) or a preset. The figure shows the grid carried by A, the basis vectors
 * and their images (the columns), the unit square becoming a parallelogram of signed area det A (red once the
 * orientation flips), the real eigen-directions (lines the map keeps), and optionally the unit circle becoming the
 * singular-value ellipse. Play animates the map from I to A. The results lead with what the map does in words
 * (rotation by θ, shear, reflection, …), then det A and the eigenvalues; the worked panel goes the lecture's way:
 * det and trace, the characteristic polynomial, its discriminant, the eigenvalues and (A − λI)v = 0.
 *
 * Published: kind (classify2's name: 'rotation', 'reflection', 'shear', 'stretch', 'spiral', 'projection',
 * 'scaling', 'identity', …), det, trace, eigenKind ('distinct' | 'repeated' | 'scalar' | 'complex'), eigenvalues
 * (real eigenvalues largest first, a repeated one twice; null when complex), eigenRe, eigenIm (the complex pair
 * re ± im·i, else null), eigenvectors (real eigen-directions, one [x, y] per eigenvalue), angle (degrees, for
 * rotations, reflections (the mirror line) and spirals, else null), invertible, rank, matrix ([[a, b], [c, d]]),
 * singularValues ([σ1, σ2]), error (message when an entry doesn't parse).
 */
import { C } from '../../../lectern/src/core/stage.js';
import { el } from '../../../lectern/src/core/dom.js';
import { texNum } from '../../../lectern/src/core/calc.js';
import { soft } from '../../../lectern/src/viz/shapes.js';
import { Form, Figure, FieldError, results, explain, worked, legend, numTex, useCss } from '../ui.js';
import { simplify, tex } from '../math/sym.js';
import { det2, trace2, eigen2, inverse2, svd2, classify2, apply2 } from '../math/eigen2.js';
import { niceStep } from '../figs.js';

const PRESETS = [
  { label: 'Two eigen-directions', values: { r1: ['1', '1'], r2: ['1/2', '3/2'] } },
  { label: 'Rotation by $\\theta$', values: { r1: ['cos theta', '-sin theta'], r2: ['sin theta', 'cos theta'] }, params: { theta: 0.8 } },
  { label: 'Reflection', values: { r1: ['cos(2theta)', 'sin(2theta)'], r2: ['sin(2theta)', '-cos(2theta)'] }, params: { theta: 0.5 } },
  { label: 'Shear', values: { r1: ['1', 'k'], r2: ['0', '1'] }, params: { k: 1 } },
  { label: 'Projection', values: { r1: ['cos(theta)^2', 'sin(theta) cos(theta)'], r2: ['sin(theta) cos(theta)', 'sin(theta)^2'] }, params: { theta: 0.5 } },
  { label: 'Scaling', values: { r1: ['a', '0'], r2: ['0', 'b'] }, params: { a: 2, b: 0.5 } },
  { label: 'Complex $\\lambda$ (spiral)', values: { r1: ['1/2', '-1'], r2: ['1', '1'] } },
  { label: 'Defective', values: { r1: ['3/2', '1'], r2: ['0', '3/2'] } },
  { label: 'Symmetric', values: { r1: ['2', '1'], r2: ['1', '2'] } },
  { label: 'Orientation flip', values: { r1: ['1', '2'], r2: ['3/2', '1/2'] } },
  { label: 'Collapse (rank 1)', values: { r1: ['1', '2'], r2: ['1/2', '1'] } },
];

// Stage layout: the plane fills the stage.
const PW = 940;
const PH = 580;
const ASPECT = PW / PH;

const t = (x) => texNum(Math.abs(x) < 1e-10 ? 0 : x);
const matTex = (M) => `\\begin{bmatrix} ${M.map((r) => r.map(t).join(' & ')).join(' \\\\ ')} \\end{bmatrix}`;
const colTex = (v) => `\\begin{bmatrix} ${v.map(t).join(' \\\\ ')} \\end{bmatrix}`;
const deg = (a) => `${Number(((a * 180) / Math.PI).toFixed(1))}^\\circ`;
const near = (x, y) => Math.abs(x - y) < 1e-9 * Math.max(1, Math.abs(y));

/** "+ 3\lambda", "- \lambda", "" for 0: one signed term of a polynomial. */
function term(x, suffix = '') {
  if (Math.abs(x) < 1e-12) return '';
  const a = Math.abs(x);
  const body = suffix && near(a, 1) ? suffix : `${t(a)}${suffix}`;
  return ` ${x < 0 ? '-' : '+'} ${body}`;
}

/** x + y i in TeX. */
function cplx(x, y) {
  const re = Math.abs(x) < 1e-12 ? '' : t(x);
  if (Math.abs(y) < 1e-12) return re || '0';
  const im = near(Math.abs(y), 1) ? 'i' : `${t(Math.abs(y))}\\,i`;
  if (!re) return y < 0 ? `-${im}` : im;
  return `${re} ${y < 0 ? '-' : '+'} ${im}`;
}

export function render(page) {
  useCss('../../css/linmap.css', import.meta.url);

  const form = new Form(page.controls, {
    onChange: update,
    paramDefaults: {
      theta: { value: 0.8, min: -3.14, max: 3.14, step: 0.01 },
      k: { value: 1, min: -3, max: 3, step: 0.05 },
      a: { value: 2, min: -3, max: 3 },
      b: { value: 0.5, min: -3, max: 3 },
    },
  });
  const fig = new Figure(page.figure, { label: 'The plane before and after the map' });
  const playBtn = el('button', { type: 'button', class: 'lab-chip linmap-play', text: 'Play the map' });
  const status = el('span', { class: 'linmap-status', 'aria-live': 'polite' });
  page.figure.append(el('div', { class: 'linmap-bar' }, playBtn, status));
  const how = el('div', { class: 'linmap-how' });
  page.results.after(how);
  playBtn.addEventListener('click', () => play());

  let autoplay = false;
  form.section('Matrix $A$');
  form.presets(
    'Presets',
    PRESETS.map((p) => ({ ...p, onPick: () => (autoplay = true) })),
  );
  form.vector('r1', { label: 'Row 1', names: ['$a_{11}$', '$a_{12}$'], value: PRESETS[0].values.r1 });
  form.vector('r2', { label: 'Row 2', names: ['$a_{21}$', '$a_{22}$'], value: PRESETS[0].values.r2 });
  form.hint('Type each entry as a number or an expression: "1/2", "sqrt(2)/2", "cos theta". Any other letter (like $k$ in "1, k") becomes a slider.');

  form.section('Show');
  form.toggle('square', { label: 'Unit square $\\to$ parallelogram (area $\\det A$)', value: true });
  form.toggle('eig', { label: 'Eigen-directions (lines $A$ keeps)', value: true });
  form.toggle('circle', { label: 'Unit circle $\\to$ ellipse (singular values)' });

  explain(page.notes, [
    ['What you see', 'The grid after the map: the columns of $A$ are where $\\mathbf e_1$ and $\\mathbf e_2$ land, and the rest of the plane follows. The unit square becomes a parallelogram of area $|\\det A|$; the teal lines are the eigen-directions, the lines $A$ keeps.'],
    ['Try', 'Pick **Rotation** (by $\\theta$) and drag the $\\theta$ slider: $\\det A$ stays $1$ and the teal lines vanish (complex $\\lambda$). Then pick **Shear** and slide $k$: one eigen-direction only. Press **Play the map** to watch $I$ turn into $A$.'],
  ]);

  let scene = null; // what play() animates
  let last = null; // the last state that computed
  let run = 0;
  form.fire();

  function update() {
    try {
      last = compute();
    } catch (err) {
      last = null;
      if (!(err instanceof FieldError)) console.error(err);
      const msg = err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`;
      results(page.results, [{ text: msg, tone: 'bad' }]);
      how.replaceChildren();
      page.publish({ error: msg });
      return;
    }
    report(last);
    steps(last);
    publish(last);
    if (autoplay) {
      autoplay = false;
      play();
    } else draw(last);
  }

  function compute() {
    const nodes = [...form.get('r1'), ...form.get('r2')];
    const f1 = form.fn('r1', []);
    const f2 = form.fn('r2', []);
    const A = [f1(), f2()];
    if (!A.flat().every(Number.isFinite)) throw new FieldError('Every entry needs to be a finite number.');
    const hasParams = [...form.field('r1').parts, ...form.field('r2').parts].some((p) => p.parsed?.params.length);
    return { A, nodes, hasParams, det: det2(A), tr: trace2(A), eig: eigen2(A), inv: inverse2(A), svd: svd2(A), kind: classify2(A) };
  }

  function draw(st) {
    const { A, det, eig, svd } = st;
    const showSquare = form.get('square');
    const showEig = form.get('eig');
    const showCircle = form.get('circle');
    const realDirs = showEig && (eig.kind === 'distinct' || eig.kind === 'repeated') ? eig.vectors.map((v) => v.map((x) => x / Math.hypot(...v))) : [];

    // Fit what the map carries: the square and its image, the circle's image, the eigenvectors and theirs.
    const pts = [[1, 1], [-1, -1], apply2(A, [1, 0]), apply2(A, [0, 1]), apply2(A, [1, 1])];
    if (showCircle) for (let i = 0; i < 24; i++) pts.push(apply2(A, [Math.cos((i * Math.PI) / 12), Math.sin((i * Math.PI) / 12)]));
    for (const v of realDirs) pts.push(v, apply2(A, v));
    let half = 1.6;
    for (const [x, y] of pts) half = Math.max(half, (1.22 * Math.abs(x)) / ASPECT, 1.22 * Math.abs(y));
    const step = niceStep(2 * half, 5);
    const range = [-half * ASPECT, half * ASPECT, -half, half];

    const flips = det < -1e-9;
    legend(page.figure, [
      { color: 'muted', mark: 'line', text: 'The grid carried by $A$ (dotted: the grid before)' },
      { color: 'faint', mark: 'arrow', text: '$\\mathbf e_1, \\mathbf e_2$ before the map' },
      { color: 'ink', mark: 'arrow', text: '$A\\mathbf e_1, A\\mathbf e_2$: the columns of $A$' },
      showSquare && { color: flips ? 'red' : 'blue', mark: 'swatch', text: Math.abs(det) < 1e-9 ? 'The unit square, flattened: area $0$' : `The unit square's image: area $|\\det A| = ${t(Math.abs(det))}$${flips ? ', red because the map flips the plane over' : ''}` },
      showEig && realDirs.length && { color: 'teal', mark: 'line', text: 'Eigen-directions: lines $A$ keeps, each vector on one scaled by its $\\lambda$' },
      showEig && !realDirs.length && eig.kind === 'complex' && { color: 'teal', mark: 'line', text: 'No eigen-directions: every line is turned (complex $\\lambda$)' },
      showCircle && { color: 'purple', mark: 'line', text: 'The unit circle and its image, an ellipse with semi-axes $\\sigma_1, \\sigma_2$' },
    ]);

    const token = ++run;
    fig.build((s) => {
      const p = s.plane({ x: 480, y: 300, width: PW, height: PH, range, step });
      const labels = [];
      const swap = (obj, before, after) => labels.push((done) => obj.setLabel(done ? after : before));

      let square = null;
      if (showSquare) square = p.polygon([[0, 0], [1, 0], [1, 1], [0, 1]], { color: C.blue, width: 3, fill: soft(C.blue, 22) });
      if (showCircle) {
        const ring = Array.from({ length: 96 }, (_, i) => [Math.cos((i * Math.PI) / 48), Math.sin((i * Math.PI) / 48)]);
        p.polygon(ring, { color: C.purple, width: 3, fill: 'none' });
        svd.V.forEach((v, i) => {
          const sv = p.vector(v, { color: C.purple, width: 3.5 });
          swap(sv, `\\mathbf v_${i + 1}`, `\\sigma_${i + 1}\\mathbf u_${i + 1}`);
        });
      }
      realDirs.forEach((v, i) => {
        p.span(v, { color: C.teal, width: 3, dash: true });
        const ev = p.vector(v, { color: C.teal, width: 4.5 });
        const n = realDirs.length > 1 ? `_${i + 1}` : '';
        swap(ev, `\\mathbf v${n}`, `\\lambda${n}\\mathbf v${n}`);
      });
      // e1, e2 stay as faint references; their copies ride the map and become the columns of A.
      p.vector([1, 0], { color: C.faint, width: 3.5, transform: false });
      p.vector([0, 1], { color: C.faint, width: 3.5, transform: false });
      const e1 = p.vector([1, 0], { color: C.ink, width: 5 });
      const e2 = p.vector([0, 1], { color: C.ink, width: 5 });
      swap(e1, '\\mathbf e_1', 'A\\mathbf e_1');
      swap(e2, '\\mathbf e_2', 'A\\mathbf e_2');

      const sign = (d) => {
        if (!square) return;
        const c = d < -1e-9 ? C.red : C.blue;
        square.node.style.color = c;
        square.el.setAttribute('fill', soft(c, 22));
      };
      const setLabels = (done) => labels.forEach((f) => f(done));
      p.applyMatrix(A, { duration: 0 });
      sign(det);
      setLabels(true);
      scene = { token, p, A, sign, setLabels };
    });
    status.textContent = '';
  }

  async function play() {
    // A fresh build kills any animation still running, so presses never fight over the grid.
    if (!last) return;
    draw(last);
    const sc = scene;
    if (!sc || sc.token !== run) return;
    const s = fig.stage;
    const clock = s.clock;
    sc.p.resetMatrix();
    sc.sign(1);
    sc.setLabels(false);
    status.textContent = 'From I to A';
    const duration = 2200;
    await s.wait(450);
    if (stale()) return;
    await Promise.all([
      sc.p.applyMatrix(sc.A, { duration }),
      clock.tween({ duration, update: () => sc.sign(det2(sc.p.matrix)) }),
    ]);
    if (stale()) return;
    sc.sign(det2(sc.A));
    sc.setLabels(true);
    status.textContent = '';

    function stale() {
      return scene !== sc || sc.token !== run || s.clock !== clock;
    }
  }

  function publish({ A, det, tr, eig, svd, kind }) {
    const real = eig.kind === 'distinct' ? eig.values : eig.kind === 'complex' ? null : [eig.values[0], eig.values[0]];
    const angle = 'angle' in kind ? (kind.angle * 180) / Math.PI : null;
    page.publish({
      kind: kind.kind,
      det,
      trace: tr,
      eigenKind: eig.kind,
      eigenvalues: real,
      eigenRe: eig.kind === 'complex' ? eig.values[0].re : null,
      eigenIm: eig.kind === 'complex' ? eig.values[0].im : null,
      eigenvectors: eig.kind === 'complex' ? [] : eig.vectors,
      angle,
      invertible: kind.invertible,
      rank: kind.rank,
      matrix: A,
      singularValues: svd.values,
    });
  }

  function report(st) {
    const { det, tr, eig, inv, svd, kind, A } = st;
    const rows = [];
    const sym = st.hasParams ? symbolic(st.nodes) : null;
    rows.push({ label: '\\text{What } A \\text{ does}', value: kindName(kind), big: true, note: describe(kind) });
    rows.push({
      label: '\\det A',
      value: (sym && sym.det !== numTex(det) ? `${sym.det} = ` : '') + numTex(det),
      note: Math.abs(det) < 1e-9 ? 'area collapses to $0$: the plane is flattened and $A$ has no inverse' : det < 0 ? `negative: areas scale by $${t(-det)}$ and the plane is flipped over` : near(det, 1) ? 'areas are kept' : `areas scale by $${t(det)}$`,
    });
    if (eig.kind === 'distinct') {
      rows.push({ label: '\\lambda_1,\\ \\lambda_2', value: `${numTex(eig.values[0])},\\ \\ ${numTex(eig.values[1])}`, note: lambdaNote(eig.values) });
      eig.values.forEach((l, i) => rows.push({ label: `\\mathbf v_${i + 1}`, value: colTex(eig.vectors[i]), note: `$A\\mathbf v_${i + 1} = ${t(l)}\\,\\mathbf v_${i + 1}$: the line through $\\mathbf v_${i + 1}$ is kept${l < 0 ? ' and flipped' : Math.abs(l) < 1e-9 ? ' but crushed to $\\mathbf 0$' : ''}` }));
    } else if (eig.kind === 'repeated') {
      rows.push({ label: '\\lambda', value: `${numTex(eig.values[0])} \\ (\\text{twice})`, note: 'a double eigenvalue with only one eigen-direction: $A$ is defective (not diagonalizable)' });
      rows.push({ label: '\\mathbf v', value: colTex(eig.vectors[0]) });
    } else if (eig.kind === 'scalar') {
      rows.push({ label: '\\lambda', value: `${numTex(eig.values[0])} \\ (\\text{twice})`, note: `$A = ${t(eig.values[0])}I$: every nonzero vector is an eigenvector` });
    } else {
      const [{ re, im }] = eig.values;
      rows.push({ label: '\\lambda', value: `${Math.abs(re) > 1e-12 ? t(re) : ''} \\pm ${near(im, 1) ? '' : t(im)}\\,i`, note: `complex: no real eigen-direction, every line is turned by about $${deg(eig.angle)}$ and scaled by $|\\lambda| = ${t(eig.modulus)}$` });
    }
    rows.push({ label: '\\operatorname{tr} A', value: (sym && sym.tr !== numTex(tr) ? `${sym.tr} = ` : '') + numTex(tr), note: 'the sum of the eigenvalues' });

    const invRows = [{ label: '\\text{Invertible}', value: kind.invertible ? '\\text{yes}' : `\\text{no (rank ${kind.rank})}`, tone: kind.invertible ? 'ok' : 'bad' }];
    if (inv) invRows.push({ label: 'A^{-1}', value: `\\dfrac{1}{${t(det)}}\\begin{bmatrix} ${t(A[1][1])} & ${t(-A[0][1])} \\\\ ${t(-A[1][0])} & ${t(A[0][0])} \\end{bmatrix} = ${matTex(inv)}`, note: 'swap the diagonal, negate the other two, divide by $\\det A$' });
    rows.push({ group: 'Inverse', rows: invRows });
    if (eig.kind === 'complex') {
      const { re: vr, im: vi } = eig.vector;
      const [{ re, im }] = eig.values;
      rows.push({ group: 'Complex eigenvector', rows: [{ label: `\\mathbf v \\ (\\lambda = ${cplx(re, im)})`, value: `\\begin{bmatrix} ${cplx(vr[0], vi[0])} \\\\ ${cplx(vr[1], vi[1])} \\end{bmatrix}`, note: 'the other eigenvector is its complex conjugate' }] });
    }
    const svRows = [{ label: '\\sigma_1, \\sigma_2', value: `${numTex(svd.values[0])},\\ \\ ${numTex(svd.values[1])}`, note: 'semi-axes of the ellipse the unit circle becomes; $\\sigma_1\\sigma_2 = |\\det A|$' }];
    if (svd.values[1] > 1e-9) svRows.push({ label: '\\sigma_1/\\sigma_2', value: numTex(svd.values[0] / svd.values[1], { exact: false }), note: 'condition number: how unevenly $A$ stretches' });
    rows.push({ group: 'Singular values', open: form.get('circle'), rows: svRows });
    results(page.results, rows);
  }

  /** The lecture's route to the eigenvalues: det, trace, p(λ), the discriminant, the roots, (A − λI)v = 0. */
  function steps({ A, det, tr, eig }) {
    const [[a, b], [c, d]] = A;
    const p = (x) => (x < -1e-12 ? `(${t(x)})` : t(x));
    const disc = eig.kind === 'repeated' || eig.kind === 'scalar' ? 0 : tr * tr - 4 * det;
    const items = [
      { title: 'Determinant: $\\det A = ad - bc$, the signed area of the parallelogram.', tex: `\\det A = ${p(a)}\\cdot ${p(d)} - ${p(b)}\\cdot ${p(c)} = ${t(det)}` },
      { title: 'Trace: the sum of the diagonal.', tex: `\\operatorname{tr} A = ${p(a)} + ${p(d)} = ${t(tr)}` },
      { title: 'Characteristic polynomial: $\\det(A - \\lambda I) = \\lambda^2 - (\\operatorname{tr} A)\\lambda + \\det A$.', tex: `p(\\lambda) = \\lambda^2${term(-tr, '\\lambda')}${term(det)}` },
      {
        title: 'Discriminant: its sign says what kind of eigenvalues to expect.',
        tex: `\\Delta = (\\operatorname{tr} A)^2 - 4\\det A = \\left(${t(tr)}\\right)^2 - 4\\cdot ${p(det)} = ${t(disc)}`,
        text: eig.kind === 'complex' ? 'Negative: two complex eigenvalues, so no real line is kept.' : eig.kind === 'distinct' ? 'Positive: two different real eigenvalues.' : 'Zero: one repeated eigenvalue.',
      },
    ];
    if (eig.kind === 'complex') {
      const [{ re, im }] = eig.values;
      items.push({ title: 'Eigenvalues by the quadratic formula.', tex: `\\lambda = \\frac{${t(tr)} \\pm \\sqrt{${t(disc)}}}{2} = ${cplx(re, im).replace(/ [+-] /, ' \\pm ')}` });
      const { re: vr, im: vi } = eig.vector;
      items.push({ title: `Eigenvector: solve $(A - \\lambda I)\\mathbf v = \\mathbf 0$ for $\\lambda = ${cplx(re, im)}$ (complex entries).`, tex: `\\mathbf v = \\begin{bmatrix} ${cplx(vr[0], vi[0])} \\\\ ${cplx(vr[1], vi[1])} \\end{bmatrix}`, tone: 'ok' });
    } else {
      const ls = eig.kind === 'distinct' ? eig.values : [eig.values[0]];
      items.push({ title: 'Eigenvalues by the quadratic formula.', tex: `\\lambda = \\frac{${t(tr)} \\pm \\sqrt{${t(disc)}}}{2} = ${ls.map(t).join(',\\ ')}` });
      ls.forEach((l, i) => {
        const M = [[a - l, b], [c, d - l]];
        const n = ls.length > 1 ? `_${i + 1}` : '';
        if (eig.kind === 'scalar') items.push({ title: `Eigenvectors for $\\lambda = ${t(l)}$: $A - \\lambda I$ is the zero matrix, so every nonzero vector works.`, tex: `A - ${p(l)}I = ${matTex(M)}`, tone: 'ok' });
        else items.push({ title: `Eigenvector for $\\lambda${n} = ${t(l)}$: solve $(A - \\lambda${n} I)\\mathbf v = \\mathbf 0$. The rows are multiples of each other, so one row decides.`, tex: `A - ${p(l)}I = ${matTex(M)} \\;\\Rightarrow\\; \\mathbf v${n} = ${colTex(eig.vectors[i])}`, tone: i === ls.length - 1 ? 'ok' : undefined });
      });
    }
    worked(how, items);
  }

  return () => {
    run++;
    fig.destroy();
    how.remove();
  };
}

/** det and trace as formulas in the parameters (the entries as typed). */
function symbolic([a, b, c, d]) {
  const bin = (op, left, right) => ({ type: 'bin', op, left, right });
  try {
    const det = tex(simplify(bin('-', bin('*', a, d), bin('*', b, c))));
    const tr = tex(simplify(bin('+', a, d)));
    return det.length < 160 && tr.length < 120 ? { det, tr } : null;
  } catch {
    return null;
  }
}

const vecTex = (v) => `\\langle ${v.map(t).join(', ')} \\rangle`;

function describe(k) {
  const flip = k.orientation === 'reverses' ? ' It reverses orientation ($\\det A < 0$).' : '';
  switch (k.kind) {
    case 'zero':
      return 'The zero map: every vector goes to $\\mathbf 0$.';
    case 'identity':
      return 'The identity: nothing moves.';
    case 'scaling':
      if (near(k.k, -1)) return 'A half-turn ($A = -I$): every vector flips through the origin.';
      return k.k > 0 ? `Uniform scaling by $${t(k.k)}$: every vector is stretched the same way, and every direction is an eigen-direction.` : `Scaling by $${t(k.k)}$: a half-turn combined with scaling by $${t(-k.k)}$.`;
    case 'rotation':
      return `A rotation by $\\theta = ${t(k.angle)}$ ($${deg(k.angle)}$) ${k.angle < 0 ? 'clockwise' : 'counterclockwise'}: lengths, angles and areas are kept ($A^{\\mathsf T}A = I$, $\\det A = 1$).`;
    case 'reflection':
      return `A reflection across the line through 0 at angle $${deg(k.angle)}$ (along $${vecTex([Math.cos(k.angle), Math.sin(k.angle)])}$): lengths are kept, orientation flips ($\\det A = -1$).`;
    case 'rotation-scaling':
      return `A rotation by $${deg(k.angle)}$ combined with scaling by $${t(k.scale)}$: shapes keep their angles (a similarity, $A^{\\mathsf T}A = ${t(k.scale * k.scale)}I$).`;
    case 'reflection-scaling':
      return `A reflection across the line at $${deg(k.angle)}$ combined with scaling by $${t(k.scale)}$.`;
    case 'projection':
      return k.orthogonal
        ? `Orthogonal projection onto the line along $${vecTex(k.onto)}$: $A^2 = A$, and each point drops straight onto the line.`
        : `An oblique projection ($A^2 = A$): onto the line along $${vecTex(k.onto)}$, sliding parallel to $${vecTex(k.along)}$.`;
    case 'collapse':
      return `Rank 1: the plane collapses onto the line along $${vecTex(k.onto)}$, and the line along $${vecTex(k.kernel)}$ is crushed to $\\mathbf 0$. Not a projection, since $A^2 \\ne A$.`;
    case 'oblique-reflection':
      return `A skew reflection ($A^2 = I$ but not a mirror): vectors along $${vecTex(k.fixed)}$ stay put, vectors along $${vecTex(k.flipped)}$ flip.${flip}`;
    case 'shear':
      return near(k.lambda, 1)
        ? `A shear: vectors along $${vecTex(k.dir)}$ stay put and every other point slides parallel to that line. Areas are kept ($\\det A = 1$).`
        : `A shear combined with scaling by $${t(k.lambda)}$: one eigen-direction, along $${vecTex(k.dir)}$, and no second one.${flip}`;
    case 'spiral':
      return `Rotation-like: complex eigenvalues, so no line is kept. Each application turns by about $${deg(k.angle)}$ and scales by $|\\lambda| = ${t(k.modulus)}$${near(k.modulus, 1) ? ', so orbits are ellipses.' : k.modulus > 1 ? ', so points spiral outward.' : ', so points spiral inward.'}`;
    case 'stretch': {
      const neg = k.values.filter((l) => l < 0).length;
      const tail = neg === 2 ? ' Both eigenvalues are negative: a half-turn hides inside.' : neg === 1 ? ' One eigenvalue is negative, so that direction flips.' : '';
      return (k.orthogonal ? 'A stretch along two perpendicular axes ($A$ is symmetric, so the spectral theorem applies).' : 'A stretch along two eigen-directions that are not perpendicular.') + tail + flip;
    }
    default:
      return '';
  }
}

/** A short name for the map, as TeX text. */
function kindName(k) {
  const x = (s) => `\\text{${s}}`;
  switch (k.kind) {
    case 'zero':
      return x('The zero map');
    case 'identity':
      return x('The identity');
    case 'scaling':
      return near(k.k, -1) ? x('A half-turn') : `${x('Scaling by ')}${t(k.k)}`;
    case 'rotation':
      return `${x('Rotation by ')}${deg(k.angle)}`;
    case 'reflection':
      return x('Reflection');
    case 'rotation-scaling':
      return `${x('Rotation by ')}${deg(k.angle)}${x(', scaled by ')}${t(k.scale)}`;
    case 'reflection-scaling':
      return `${x('Reflection, scaled by ')}${t(k.scale)}`;
    case 'projection':
      return x(k.orthogonal ? 'Projection onto a line' : 'Oblique projection');
    case 'collapse':
      return x('Collapse onto a line');
    case 'oblique-reflection':
      return x('Skew reflection');
    case 'shear':
      return near(k.lambda, 1) ? x('Shear') : `${x('Shear, scaled by ')}${t(k.lambda)}`;
    case 'spiral':
      return x(near(k.modulus, 1) ? 'Rotation-like turn' : k.modulus > 1 ? 'Outward spiral' : 'Inward spiral');
    case 'stretch':
      return x(k.orthogonal ? 'Stretch along perpendicular axes' : 'Stretch along two directions');
    default:
      return x('A linear map');
  }
}

/** What two real eigenvalues say about the map. */
function lambdaNote([l1, l2]) {
  const z = (l) => Math.abs(l) < 1e-9;
  if (z(l1) || z(l2)) return 'one eigenvalue is $0$: that line is crushed to $\\mathbf 0$';
  if (l1 < 0 && l2 < 0) return 'both negative: both eigen-directions flip';
  if (l1 < 0 || l2 < 0) return 'one negative: that direction flips';
  return 'vectors on each eigen-direction are stretched by its $\\lambda$';
}
