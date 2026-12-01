/**
 * A 2 × 2 matrix as a map of the plane. Four entries (any expressions; letters become sliders, so a rotation by θ
 * is typed as cos θ, −sin θ, sin θ, cos θ) or a preset. The figure shows the grid carried by A, the basis vectors
 * and their images (the columns), the unit square becoming a parallelogram of signed area det A (red once the
 * orientation flips), the real eigen-directions (lines the map keeps), and optionally the unit circle becoming the
 * singular-value ellipse. Play animates the map from I to A.
 */
import { C } from '../../../lectern/src/core/stage.js';
import { el } from '../../../lectern/src/core/dom.js';
import { texNum } from '../../../lectern/src/core/calc.js';
import { soft } from '../../../lectern/src/viz/shapes.js';
import { Form, Figure, FieldError, results, explain, numTex } from '../ui.js';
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
  const css = el('link', { rel: 'stylesheet', href: 'css/linmap.css' });
  document.head.append(css);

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
  playBtn.addEventListener('click', () => play());

  let autoplay = false;
  form.section('Matrix $A$');
  form.presets(
    'Presets',
    PRESETS.map((p) => ({ ...p, onPick: () => (autoplay = true) })),
  );
  form.vector('r1', { label: 'Row 1', names: ['$a_{11}$', '$a_{12}$'], value: PRESETS[0].values.r1 });
  form.vector('r2', { label: 'Row 2', names: ['$a_{21}$', '$a_{22}$'], value: PRESETS[0].values.r2 });
  form.hint('Entries can be expressions: $\\cos\\theta$, $\\sqrt 2/2$, $1/3$. Any other letter becomes a slider.');

  form.section('Show');
  form.toggle('square', { label: 'Unit square $\\to$ parallelogram (area $\\det A$)', value: true });
  form.toggle('eig', { label: 'Eigen-directions (lines $A$ keeps)', value: true });
  form.toggle('circle', { label: 'Unit circle $\\to$ ellipse (singular values)' });

  explain(page.notes, [
    ['Columns are images', 'The first column of $A$ is where $\\mathbf e_1$ lands, the second is where $\\mathbf e_2$ lands, and the grid follows: lines stay lines, parallel stays parallel, the origin stays put. Press Play to watch the plane move from $I$ to $A$.'],
    ['Area and orientation', 'The unit square becomes the parallelogram spanned by the columns. Its area is $|\\det A|$; when $\\det A < 0$ the square turns red because the map flips the plane over (going round $\\mathbf e_1 \\to \\mathbf e_2$ turns from counterclockwise to clockwise). When $\\det A = 0$ the square is flattened and $A$ has no inverse.'],
    ['Eigenvectors and the ellipse', 'An eigen-direction is a line through 0 that the map keeps: vectors on it are only scaled, by $\\lambda$. They are roots of $\\lambda^2 - (\\operatorname{tr} A)\\lambda + \\det A$, so a negative discriminant means no real direction survives and the map turns everything (complex $\\lambda$). The unit circle always becomes an ellipse whose semi-axes are the singular values $\\sigma_1 \\ge \\sigma_2$.'],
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
      results(page.results, [{ text: err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`, tone: 'bad' }]);
      return;
    }
    report(last);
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

  function report(st) {
    const { A, det, tr, eig, inv, svd, kind } = st;
    const rows = [];
    rows.push({ label: 'A', value: matTex(A) });
    const sym = st.hasParams ? symbolic(st.nodes) : null;
    rows.push({
      label: '\\det A',
      value: (sym ? `${sym.det} = ` : '') + numTex(det),
      big: true,
      note: Math.abs(det) < 1e-9 ? 'area collapses to 0: no inverse' : det < 0 ? 'negative: areas scale by $|\\det A|$ and the orientation flips' : 'areas scale by this factor',
    });
    rows.push({ label: '\\operatorname{tr} A', value: (sym ? `${sym.tr} = ` : '') + numTex(tr) });
    rows.push({ label: 'p(\\lambda)', value: `\\lambda^2${term(-tr, '\\lambda')}${term(det)}`, note: '$\\det(A - \\lambda I) = \\lambda^2 - (\\operatorname{tr}A)\\lambda + \\det A$' });

    rows.push({ head: 'Eigenvalues and eigenvectors' });
    const disc = tr * tr - 4 * det;
    rows.push({ label: '\\Delta = (\\operatorname{tr}A)^2 - 4\\det A', value: numTex(eig.kind === 'repeated' || eig.kind === 'scalar' ? 0 : disc), note: eig.kind === 'complex' ? 'negative: complex eigenvalues' : eig.kind === 'distinct' ? 'positive: two real eigenvalues' : 'zero: one repeated eigenvalue' });
    if (eig.kind === 'distinct') {
      eig.values.forEach((l, i) => {
        rows.push({ label: `\\lambda_${i + 1}`, value: numTex(l), note: l < 0 ? 'negative: vectors on this line flip' : Math.abs(l) < 1e-9 ? 'zero: this line is crushed to $\\mathbf 0$' : '' });
        rows.push({ label: `\\mathbf v_${i + 1}`, value: colTex(eig.vectors[i]), note: `$A\\mathbf v_${i + 1} = ${t(eig.values[i])}\\,\\mathbf v_${i + 1}$` });
      });
      if (!(kind.kind === 'stretch' && kind.orthogonal) && Math.abs(dotN(eig.vectors)) < 1e-9 && eig.vectors.length === 2) rows.push({ text: 'The eigen-directions are perpendicular.' });
    } else if (eig.kind === 'repeated') {
      rows.push({ label: '\\lambda', value: `${numTex(eig.values[0])} \\ (\\text{twice})` });
      rows.push({ label: '\\mathbf v', value: colTex(eig.vectors[0]) });
      rows.push({ text: 'Only one eigen-direction for a double eigenvalue: $A$ is defective, so it cannot be diagonalized (it is a shear in disguise).' });
    } else if (eig.kind === 'scalar') {
      rows.push({ label: '\\lambda', value: `${numTex(eig.values[0])} \\ (\\text{twice})` });
      rows.push({ text: `$A = ${t(eig.values[0])}I$: every nonzero vector is an eigenvector.` });
    } else {
      const [{ re, im }] = eig.values;
      const { re: vr, im: vi } = eig.vector;
      rows.push({ label: '\\lambda', value: `${re && Math.abs(re) > 1e-12 ? t(re) : ''} \\pm ${near(im, 1) ? '' : t(im)}\\,i` });
      rows.push({ label: `\\mathbf v \\ (\\lambda = ${cplx(re, im)})`, value: `\\begin{bmatrix} ${cplx(vr[0], vi[0])} \\\\ ${cplx(vr[1], vi[1])} \\end{bmatrix}`, note: 'the other eigenvector is its complex conjugate' });
      rows.push({ label: '|\\lambda| = \\sqrt{\\det A}', value: numTex(eig.modulus), note: eig.modulus > 1 + 1e-9 ? 'points spiral outward' : eig.modulus < 1 - 1e-9 ? 'points spiral inward' : 'points move around ellipses' });
      rows.push({ label: '\\arg\\lambda', value: `${numTex(eig.angle)} \\ (${deg(eig.angle)})`, note: 'how far the map turns, on average, per application' });
      rows.push({ text: 'No real eigenvector: every line through 0 is turned off itself.' });
    }

    rows.push({ head: 'What kind of map' });
    rows.push({ text: describe(kind) });
    rows.push({ label: '\\text{Invertible}', value: kind.invertible ? '\\text{yes}' : `\\text{no (rank ${kind.rank})}`, tone: kind.invertible ? 'ok' : 'bad' });
    if (inv) rows.push({ label: 'A^{-1}', value: `\\dfrac{1}{${t(det)}}\\begin{bmatrix} ${t(A[1][1])} & ${t(-A[0][1])} \\\\ ${t(-A[1][0])} & ${t(A[0][0])} \\end{bmatrix} = ${matTex(inv)}` });

    rows.push({ head: 'Singular values' });
    rows.push({ label: '\\sigma_1, \\sigma_2', value: `${numTex(svd.values[0])},\\ \\ ${numTex(svd.values[1])}`, note: 'semi-axes of the ellipse the unit circle becomes; $\\sigma_1\\sigma_2 = |\\det A|$' });
    if (svd.values[1] > 1e-9) rows.push({ label: '\\sigma_1/\\sigma_2', value: numTex(svd.values[0] / svd.values[1], { exact: false }), note: 'condition number: how unevenly $A$ stretches' });
    results(page.results, rows);
  }

  return () => {
    run++;
    fig.destroy();
    css.remove();
  };
}

const dotN = ([u, v]) => (u && v ? (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)) : 1);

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
      return `A rotation by $\\theta = ${t(k.angle)}$ (${deg(k.angle)}) ${k.angle < 0 ? 'clockwise' : 'counterclockwise'}: lengths, angles and areas are kept ($A^{\\mathsf T}A = I$, $\\det A = 1$).`;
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
