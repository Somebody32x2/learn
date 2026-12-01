/**
 * Least-squares fitting: data typed as "x y" lines or from presets, a model (line, polynomial of degree n,
 * exponential through ln y, or any linear combination of basis functions typed as expressions), the best
 * coefficients from A c ≈ y (Householder QR, see math/fit.js), the normal equations AᵀA c = Aᵀy written out for
 * small data, the fitted function, residuals, SSE and R². The figure shows the points, the fitted curve, the
 * residuals (blue above the curve, red below) and, on request, their squares, whose total area is what is minimised.
 */
import { C } from '../../../lectern/src/core/stage.js';
import { el } from '../../../lectern/src/core/dom.js';
import { Form, Figure, FieldError, results, explain, decTex, math } from '../ui.js';
import { read, fn as compileNode, simplify, tex, ExprError } from '../math/sym.js';
import { parseData, fitBasis, fitExp, normalEquations, polyFns, FitError } from '../math/fit.js';
import { niceStep, fitRange } from '../figs.js';

const rows = (s) => s.replace(/\\n/g, '\n');

const PRESETS = [
  { label: 'Noisy line', data: rows('0 2.35\\n1 2.9\\n2 2.92\\n3 4.25\\n4 4.96\\n5 4.92\\n6 6.96\\n7 7.39\\n8 7.65\\n9 8.34\\n10 8.26\\n11 10.57'), values: { model: 'line' } },
  { label: 'Three points', data: '0 6\n1 0\n2 0', values: { model: 'line' } },
  { label: 'Thrown ball', data: rows('0 0.95\\n0.2 2.65\\n0.4 3.89\\n0.6 5\\n0.8 5.26\\n1 4.96\\n1.2 4.76\\n1.4 4.23\\n1.6 2.7\\n1.8 1.7\\n2 -0.7'), values: { model: 'poly', deg: 2 } },
  { label: 'Bacteria growth', data: rows('0 47\\n1 75\\n2 101\\n3 127\\n4 199\\n5 286\\n6 420\\n7 576\\n8 825'), values: { model: 'exp' } },
  {
    label: 'Monthly temperature',
    data: rows('1 0.8\\n2 4\\n3 8.9\\n4 12.8\\n5 17.1\\n6 21.5\\n7 21.3\\n8 18.1\\n9 15.4\\n10 8.5\\n11 5.4\\n12 1.9\\n13 0.4\\n14 3.7\\n15 8.1\\n16 12.7\\n17 18.3\\n18 19.9\\n19 21.3\\n20 17.1\\n21 13.7\\n22 11.2\\n23 5.4\\n24 2.3'),
    values: { model: 'custom' },
    basis: '1, cos(w x), sin(w x)',
    params: { w: Math.PI / 6 },
  },
  { label: 'One outlier', data: rows('0 1.1\\n1 1.4\\n2 2.1\\n3 2.4\\n4 3.1\\n5 3.4\\n6 4.1\\n7 4.4\\n8 13\\n9 5.6'), values: { model: 'line' } },
  { label: 'Overfitting', data: rows('0 1.33\\n1 3.73\\n2 2.4\\n3 3.04\\n4 3.55\\n5 3.39\\n6 5.2'), values: { model: 'poly', deg: 6 } },
];

const T = '^{\\mathsf T}';
const bmat = (M) => `\\begin{bmatrix} ${M.map((r) => r.join(' & ')).join(' \\\\ ')} \\end{bmatrix}`;
const col = (v) => bmat(v.map((t) => [t]));
const d4 = (x) => decTex(x, 4);
const sub = (k) => `c_{${k}}`;

/** Splits "1, cos x, f(a, b)" at top-level commas. */
function splitList(text) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of text) {
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

/** c · f as TeX, signed for a sum (first term without "+"). */
function term(c, node, first) {
  const sign = c < 0 ? '-' : first ? '' : '+';
  const mag = d4(Math.abs(c));
  if (node.type === 'num') return Math.abs(node.value - 1) < 1e-15 ? `${sign} ${mag}` : `${sign} ${mag} \\cdot ${tex(node)}`;
  const t = tex(node);
  const wrap = (node.type === 'bin' && (node.op === '+' || node.op === '-')) || node.type === 'neg';
  return `${sign} ${mag}\\,${wrap ? `\\left(${t}\\right)` : t}`;
}

export function render(page) {
  const sheet = el('link', { rel: 'stylesheet', href: 'css/leastsq.css' });
  document.head.append(sheet);

  const form = new Form(page.controls, {
    onChange: update,
    paramDefaults: { w: { value: Math.PI / 6, min: 0.05, max: 2, step: 0.005 }, k: { value: 1, min: 0.1, max: 4 }, a: { value: 1, min: 0.1, max: 4 } },
  });
  const fig = new Figure(page.figure, { label: 'The data, the fitted curve and the residuals' });

  // ---- data ----
  form.section('Data');
  const dataId = 'lsq-data';
  const dataIn = el('textarea', { class: 'lab-in lsq-data', id: dataId, rows: 8, spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', 'aria-describedby': `${dataId}-p` });
  dataIn.value = PRESETS[0].data;
  const dataNote = el('div', { class: 'lab-preview', id: `${dataId}-p`, 'aria-live': 'polite' });
  const dataBox = el('div', { class: 'lab-field' }, el('label', { class: 'lab-label', for: dataId, html: 'Points, one per line: <i>x</i> <i>y</i>' }), dataIn, dataNote);
  dataIn.addEventListener('input', () => form.later());

  // ---- model ----
  form.presets('Presets', PRESETS.map((p) => ({ label: p.label, values: p.values, params: p.params, onPick: () => pick(p) })));
  form.host.append(dataBox);

  form.section('Model');
  form.choice('model', { options: [['line', 'Line'], ['poly', 'Polynomial'], ['exp', '$a e^{bx}$'], ['custom', 'Custom']], value: 'line' });
  form.slider('deg', { label: 'Degree $n$', min: 0, max: 6, step: 1, value: 2, fmt: (v) => String(v) });

  const basisId = 'lsq-basis';
  const basisIn = el('input', { class: 'lab-in', id: basisId, type: 'text', value: '1, cos x, sin x', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', 'aria-describedby': `${basisId}-p` });
  const basisNote = el('div', { class: 'lab-preview', id: `${basisId}-p`, 'aria-live': 'polite' });
  const basisBox = el('div', { class: 'lab-field' }, el('label', { class: 'lab-label', for: basisId, html: math('y = c_0 f_0(x) + c_1 f_1(x) + \\cdots') + ' with basis functions, separated by commas' }), basisIn, basisNote);
  form.host.append(basisBox);
  // A hidden expression holding the sum of the basis functions, so their letters get parameter sliders.
  const shadow = form.expr('basisSum', { label: 'basis', vars: ['x'], reserved: ['y'], value: '0' });
  shadow.box.hidden = true;
  basisIn.addEventListener('input', () => {
    syncBasis();
    form.later();
  });

  form.toggle('logview', { label: 'Show $(x, \\ln y)$, where the fit is a line' });

  form.section('Show');
  form.toggle('resid', { label: 'Residuals $y_i - \\hat y_i$', value: true });
  form.toggle('squares', { label: 'Their squares (the area being minimised)' });
  form.toggle('mean', { label: 'The mean $\\bar y$ (the baseline for $R^2$)' });

  explain(page.notes, [
    ['What is minimised', 'Each residual $r_i = y_i - \\hat y_i$ is a vertical gap between a point and the curve (blue: point above, red: below). Least squares picks the coefficients that make $\\sum r_i^2$ as small as possible: turn on the squares and their total area is the SSE. Squares punish big misses hard, which is why one outlier drags the whole line.'],
    ['Why it is linear algebra', 'Every model here is $y \\approx c_0 f_0(x) + \\dots + c_k f_k(x)$, linear in the $c$\u2019s even when the $f$\u2019s are curved. Stacking one equation per point gives $A\\mathbf c \\approx \\mathbf y$ with $A_{ij} = f_j(x_i)$; the best $\\mathbf c$ makes the error orthogonal to the columns of $A$, which is exactly the normal equations $A' + T + 'A\\mathbf c = A' + T + '\\mathbf y$. (They are solved here by a QR factorisation, which is more accurate than forming $A' + T + 'A$.)'],
    ['Things to try', 'Raise the polynomial degree until it passes through every point: SSE drops to 0 and $R^2$ to 1, yet the curve between and beyond the points is nonsense. For $a e^{bx}$ the fit is a line through $(x, \\ln y)$, so it minimises errors in $\\ln y$, not in $y$. In a custom basis, letters become sliders: in the temperature preset slide $w$ away from $\\pi/6$ and watch the SSE climb.'],
  ]);

  let basis = [];
  syncBasis();
  form.fire();

  function pick(p) {
    dataIn.value = p.data;
    shadow.hidden = p.values.model !== 'custom';
    if (p.basis) {
      basisIn.value = p.basis;
      syncBasis();
    }
  }

  function syncBasis() {
    const items = splitList(basisIn.value);
    basis = [];
    let error = null;
    for (const [i, s] of items.entries()) {
      if (!s) {
        error = `Basis function ${i + 1} is empty.`;
        break;
      }
      try {
        basis.push(read(s, { vars: ['x'], reserved: ['y'] }).node);
      } catch (err) {
        error = `${s}: ${err instanceof ExprError ? err.message : err.message}`;
        break;
      }
    }
    basisBox.classList.toggle('is-bad', Boolean(error));
    if (error) {
      basis = null;
      basisNote.textContent = error;
      shadow.input.value = '0';
    } else {
      basisNote.innerHTML = math(basis.map(tex).join(',\\quad '));
      shadow.input.value = items.map((s) => `(${s})`).join('+');
    }
    shadow.parse();
  }

  function update() {
    const model = form.get('model');
    form.show('deg', model === 'poly');
    form.show('logview', model === 'exp');
    basisBox.hidden = model !== 'custom';
    shadow.hidden = model !== 'custom';
    shadow.box.hidden = true;
    form.syncParams();
    let st;
    try {
      st = compute(model);
    } catch (err) {
      const known = err instanceof FieldError || err instanceof FitError;
      if (!known) console.error(err);
      results(page.results, [{ text: known ? err.message : `Can\u2019t compute this: ${err.message}`, tone: 'bad' }]);
      return;
    }
    draw(st);
    report(st);
  }

  function readData() {
    let d;
    try {
      d = parseData(dataIn.value);
    } catch (err) {
      dataBox.classList.add('is-bad');
      dataNote.textContent = err.message;
      throw err;
    }
    dataBox.classList.remove('is-bad');
    dataNote.textContent = `${d.x.length} point${d.x.length === 1 ? '' : 's'}`;
    if (!d.x.length) throw new FitError('Type some points, one “x y” pair per line, or pick a preset.');
    if (d.x.length > 400) throw new FitError('That is a lot of points: keep it to 400 or fewer.');
    return d;
  }

  function compute(model) {
    const { x, y } = readData();
    if (model === 'exp') {
      const e = fitExp(x, y);
      return {
        model,
        x,
        y,
        fit: e,
        f: (t) => e.a * Math.exp(e.b * t),
        lin: e.lin,
        names: ['1', 'x'],
        texFit: `${d4(e.a)}\\,e^{${e.b < 0 ? '-' : ''}${d4(Math.abs(e.b))}\\,x}`,
        texModel: 'y = a e^{bx}',
      };
    }
    let nodes;
    if (model === 'custom') {
      if (!basis) throw new FieldError(basisNote.textContent);
      nodes = basis.map((n) => simplify(form.bind(n)));
    } else {
      const n = model === 'line' ? 1 : form.get('deg');
      nodes = polyFns(n).map((_, k) => read(k === 0 ? '1' : k === 1 ? 'x' : `x^${k}`, { vars: ['x'], params: false }).node);
    }
    const fns = nodes.map((n) => compileNode(n, ['x']));
    const fit = fitBasis(x, y, fns);
    const f = (t) => fns.reduce((s, g, j) => s + fit.c[j] * g(t), 0);
    const texFit = nodes.map((n, j) => term(fit.c[j], n, j === 0)).join(' ');
    const sym = model === 'custom' ? basis : nodes;
    const texModel = `y = ${sym.map((n, j) => (n.type === 'num' && n.value === 1 ? sub(j) : `${sub(j)}\\,${tex(n)}`)).join(' + ')}`;
    return { model, x, y, fit, f, nodes, names: sym.map(tex), texFit, texModel };
  }

  // ---------------------------------------------------------------- figure

  function draw(st) {
    const logv = st.model === 'exp' && form.get('logview');
    const xs = st.x;
    const ys = logv ? st.y.map(Math.log) : st.y;
    const yhat = logv ? st.lin.yhat : st.fit.yhat;
    const f = logv ? (t) => st.lin.c[0] + st.lin.c[1] * t : st.f;
    const mean = ys.reduce((s, t) => s + t, 0) / ys.length;

    const [xr0, xr1] = span(xs);
    const X = fitRange(near0(xr0, xr1), { pad: 0.08, origin: false, min: minSpan(xr0, xr1) });
    let [ylo, yhi] = span(ys);
    const ys0 = yhi - ylo || Math.abs(yhi) || 1;
    for (let i = 0; i <= 60; i++) {
      const v = f(X[0] + ((X[1] - X[0]) * i) / 60);
      if (Number.isFinite(v) && v > ylo - 0.4 * ys0 && v < yhi + 0.4 * ys0) {
        ylo = Math.min(ylo, v);
        yhi = Math.max(yhi, v);
      }
    }
    const Y = fitRange(near0(ylo, yhi), { pad: 0.1, origin: false, min: minSpan(ylo, yhi) });

    fig.build((s) => {
      const p = s.plane({ x: 480, y: 300, width: 900, height: 548, range: [...X, ...Y], grid: false, labels: false, axes: true });
      ticks(s, p, X, Y);
      const big = xs.length > 60;
      if (form.get('mean')) {
        p.line({ a: 0, b: 1, c: mean }, { color: C.muted, width: 2.5, dash: true });
        p.label([X[1], mean], '\\bar y', { color: C.muted, size: 30, anchor: 'above left' });
      }
      if (form.get('squares')) {
        const k = p.uy / p.ux;
        xs.forEach((x, i) => {
          const r = ys[i] - yhat[i];
          if (!Number.isFinite(r) || Math.abs(r) < 1e-12) return;
          const w = Math.abs(r) * k;
          const dir = x + w > X[1] ? -1 : 1;
          const x2 = x + dir * w;
          p.polygon([[x, yhat[i]], [x2, yhat[i]], [x2, ys[i]], [x, ys[i]]], { color: r > 0 ? C.blue : C.red, width: 1.5 });
        });
      }
      p.graph(f, { domain: X, color: C.orange, width: 4.5, n: 360 });
      if (form.get('resid')) {
        xs.forEach((x, i) => {
          const r = ys[i] - yhat[i];
          if (!Number.isFinite(r) || Math.abs(r) < 1e-12) return;
          const y0 = yhat[i];
          const y1 = ys[i];
          p.parametric((t) => [x, y0 + (y1 - y0) * t], { t: [0, 1], n: 1, color: r > 0 ? C.blue : C.red, width: big ? 2 : 3.5 });
        });
      }
      xs.forEach((x, i) => p.point([x, ys[i]], { r: big ? 5 : 7.5, color: C.ink }));
      if (logv) p.label([X[0], Y[1]], '\\ln y', { color: C.muted, size: 30, anchor: 'below right' });
      return {};
    });
  }

  // ---------------------------------------------------------------- results

  function report(st) {
    const out = [];
    const { fit } = st;
    out.push({ label: '\\text{Best fit}', value: `y = ${st.texFit}`, big: true, note: st.model === 'exp' ? `from the line $\\ln y = ${term(st.lin.c[0], { type: 'num', value: 1 }, true)} ${term(st.lin.c[1], { type: 'var', name: 'x' }, false)}$, so $a = e^{${d4(st.lin.c[0])}}$` : null });
    out.push({ label: '\\text{Model}', value: st.texModel });
    if (st.model === 'exp') {
      out.push({ label: 'a', value: decTex(fit.a, 6) });
      out.push({ label: 'b', value: decTex(fit.b, 6), note: fit.b > 0 ? `grows by a factor $e^{b} \\approx ${d4(Math.exp(fit.b))}$ per unit of $x$; doubles every $\\ln 2 / b \\approx ${d4(Math.LN2 / fit.b)}$` : `shrinks by a factor $e^{b} \\approx ${d4(Math.exp(fit.b))}$ per unit of $x$` });
    } else fit.c.forEach((c, j) => out.push({ label: sub(j), value: decTex(c, 6), note: st.names[j] === '1' ? 'constant term' : `coefficient of $${st.names[j]}$` }));

    out.push({ head: 'How good' });
    out.push({ label: '\\text{SSE} = \\sum r_i^2', value: decTex(fit.sse, 6), note: `root mean square error $${d4(fit.rmse)}$ over ${st.x.length} points` });
    const r2note = st.model === 'exp' ? `on $\\ln y$ (what was fitted): $R^2 = ${d4(st.lin.r2)}$` : st.model === 'custom' && !st.nodes.some((n) => n.type === 'num') ? 'with no constant in the basis $R^2$ can be negative: the fit can be worse than the flat line $\\bar y$' : 'share of the spread of $y$ around $\\bar y$ that the model explains';
    out.push({ label: 'R^2 = 1 - \\text{SSE}/\\text{SST}', value: Number.isFinite(fit.r2) ? decTex(fit.r2, 6) : '\\text{undefined}', note: Number.isFinite(fit.r2) ? r2note : 'every $y$ is the same, so SST = 0' });

    const lin = st.model === 'exp' ? st.lin : fit;
    const yv = st.model === 'exp' ? st.y.map(Math.log) : st.y;
    const n = lin.c.length;
    if (n <= 5) {
      out.push({ head: 'Normal equations' });
      const ylab = st.model === 'exp' ? '\\ln \\mathbf y' : '\\mathbf y';
      if (st.x.length <= 8) out.push({ label: `A,\\ ${ylab}`, value: `A = ${bmat(lin.A.map((r) => r.map(d4)))},\\quad ${ylab} = ${col(yv.map(d4))}`, note: 'one row per point, one column per basis function' });
      const { AtA, Aty } = normalEquations(lin.A, yv);
      const cs = st.model === 'exp' ? ['\\ln a', 'b'] : lin.c.map((_, j) => sub(j));
      out.push({ label: `A${T}A\\,\\mathbf c = A${T}${ylab}`, value: `${bmat(AtA.map((r) => r.map(d4)))} ${col(cs)} = ${col(Aty.map(d4))}` });
    }

    results(page.results, out);
    page.results.append(table(st, yv, lin));
  }

  function table(st, yv, lin) {
    const logv = st.model === 'exp';
    const head = ['i', 'x_i', logv ? '\\ln y_i' : 'y_i', logv ? '\\widehat{\\ln y}_i' : '\\hat y_i', 'r_i'];
    const shown = Math.min(st.x.length, 40);
    const body = [];
    for (let i = 0; i < shown; i++) {
      const r = lin.res[i];
      const tone = Math.abs(r) < 1e-12 ? null : r > 0 ? 'lsq-pos' : 'lsq-neg';
      body.push(el('tr', {}, el('td', { text: String(i + 1) }), el('td', { html: math(d4(st.x[i])) }), el('td', { html: math(d4(yv[i])) }), el('td', { html: math(d4(lin.yhat[i])) }), el('td', { class: tone, html: math(d4(r)) })));
    }
    const wrap = el('div', { class: 'lab-table-wrap lsq-table' }, el('table', { class: 'lab-table' }, el('thead', {}, el('tr', {}, ...head.map((h) => el('th', { html: math(h) })))), el('tbody', {}, ...body)));
    const caption = el('p', { class: 'lsq-caption', html: `Residuals $r_i = ${logv ? '\\ln y_i - \\widehat{\\ln y}_i' : 'y_i - \\hat y_i'}$${st.x.length > shown ? ` (first ${shown} of ${st.x.length})` : ''}`.replace(/\$([^$]+)\$/g, (_, t) => math(t)) });
    return el('div', { class: 'lsq-resid' }, caption, wrap);
  }

  return () => {
    fig.destroy();
    sheet.remove();
  };
}

// ---------------------------------------------------------------- figure helpers

function span(v) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const t of v) {
    if (!Number.isFinite(t)) continue;
    lo = Math.min(lo, t);
    hi = Math.max(hi, t);
  }
  return Number.isFinite(lo) ? [lo, hi] : [-1, 1];
}

/** Pulls a range out to 0 when 0 is close by, so the axis shows. */
function near0(lo, hi) {
  const w = hi - lo;
  if (lo > 0 && lo < 0.35 * w) return [0, hi];
  if (hi < 0 && -hi < 0.35 * w) return [lo, 0];
  return [lo, hi];
}

const minSpan = (lo, hi) => 0.2 * Math.max(Math.abs(lo), Math.abs(hi)) || 1;

const clean = (v) => Number(v.toPrecision(10));

/** Grid lines and tick labels with separate x and y steps (the plane's own grid uses one step for both). */
function ticks(s, p, [x0, x1], [y0, y1]) {
  const sx = niceStep(x1 - x0, 6);
  const sy = niceStep(y1 - y0, 5);
  const xBase = x0 < 0 && x1 > 0 ? 0 : x0;
  const yBase = y0 < 0 && y1 > 0 ? 0 : y0;
  const xs = [];
  const ys = [];
  for (let i = Math.ceil(x0 / sx); i * sx <= x1; i++) xs.push(clean(i * sx));
  for (let i = Math.ceil(y0 / sy); i * sy <= y1; i++) ys.push(clean(i * sy));
  for (const k of xs) if (k !== 0) p.line({ a: 1, b: 0, c: k }, { color: C.line, width: 1.5 });
  for (const k of ys) if (k !== 0) p.line({ a: 0, b: 1, c: k }, { color: C.line, width: 1.5 });
  const edge = (k, a, b) => Math.abs(k - a) < 0.04 * (b - a) || Math.abs(k - b) < 0.04 * (b - a);
  for (const k of xs) {
    if ((k === 0 && xBase === 0) || edge(k, x0, x1)) continue;
    p.label([k, yBase], decTex(k, 4), { color: C.muted, size: 28, anchor: yBase === 0 ? 'below' : 'above' });
  }
  for (const k of ys) {
    if ((k === 0 && yBase === 0) || edge(k, y0, y1)) continue;
    p.label([xBase, k], decTex(k, 4), { color: C.muted, size: 28, anchor: 'right' });
  }
}
