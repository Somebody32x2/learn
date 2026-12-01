/**
 * Least-squares fitting: data typed as "x y" lines or from presets, a model (line, polynomial of degree n,
 * exponential through ln y, or any linear combination of basis functions typed as expressions), the best
 * coefficients from A c ≈ y (Householder QR, see math/fit.js), the normal equations AᵀA c = Aᵀy written out for
 * small data, the fitted function, residuals, SSE and R². The figure shows the points, the fitted curve, the
 * residuals (blue above the curve, red below) and, on request, their squares, whose total area is what is minimised.
 * The results lead with the fitted model as an equation and what it says; the worked panel sets up A c ≈ y, the
 * normal equations, the solution and the SSE and R² that measure it.
 *
 * Published: model ('line' | 'poly' | 'exp' | 'custom'), degree (for poly, else null), points (how many), coeffs
 * (c₀, c₁, … in basis order; for exp [a, b] of y = a e^{bx}), sse, sst, r2 (NaN becomes null), rmse, equation (the
 * fitted model as TeX, "y = 2.053 + 0.7095\,x"), basis (the basis functions as TeX), error (message when the data
 * or the basis doesn't parse or the fit is impossible).
 */
import { C } from '../../../lectern/src/core/stage.js';
import { el } from '../../../lectern/src/core/dom.js';
import { Form, Figure, FieldError, results, explain, worked, legend, decTex, math, useCss } from '../ui.js';
import { read, fn as compileNode, simplify, tex, ExprError } from '../math/sym.js';
import { parseData, fitBasis, fitExp, normalEquations, polyFns, FitError } from '../math/fit.js';
import { niceStep, fitRange } from '../figs.js';

const rows = (s) => s.replace(/\\n/g, '\n');

const PRESETS = [
  { label: 'Noisy line', values: { model: 'line', data: rows('0 2.35\\n1 2.9\\n2 2.92\\n3 4.25\\n4 4.96\\n5 4.92\\n6 6.96\\n7 7.39\\n8 7.65\\n9 8.34\\n10 8.26\\n11 10.57') } },
  { label: 'Three points', values: { model: 'line', data: '0 6\n1 0\n2 0' } },
  { label: 'Thrown ball', values: { model: 'poly', deg: 2, data: rows('0 0.95\\n0.2 2.65\\n0.4 3.89\\n0.6 5\\n0.8 5.26\\n1 4.96\\n1.2 4.76\\n1.4 4.23\\n1.6 2.7\\n1.8 1.7\\n2 -0.7') } },
  { label: 'Bacteria growth', values: { model: 'exp', data: rows('0 47\\n1 75\\n2 101\\n3 127\\n4 199\\n5 286\\n6 420\\n7 576\\n8 825') } },
  {
    label: 'Monthly temperature',
    values: { model: 'custom', basis: '1, cos(w x), sin(w x)', data: rows('1 0.8\\n2 4\\n3 8.9\\n4 12.8\\n5 17.1\\n6 21.5\\n7 21.3\\n8 18.1\\n9 15.4\\n10 8.5\\n11 5.4\\n12 1.9\\n13 0.4\\n14 3.7\\n15 8.1\\n16 12.7\\n17 18.3\\n18 19.9\\n19 21.3\\n20 17.1\\n21 13.7\\n22 11.2\\n23 5.4\\n24 2.3') },
    params: { w: Math.PI / 6 },
  },
  { label: 'One outlier', values: { model: 'line', data: rows('0 1.1\\n1 1.4\\n2 2.1\\n3 2.4\\n4 3.1\\n5 3.4\\n6 4.1\\n7 4.4\\n8 13\\n9 5.6') } },
  { label: 'Overfitting', values: { model: 'poly', deg: 6, data: rows('0 1.33\\n1 3.73\\n2 2.4\\n3 3.04\\n4 3.55\\n5 3.39\\n6 5.2') } },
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
  useCss('../../css/leastsq.css', import.meta.url);

  const form = new Form(page.controls, {
    onChange: update,
    paramDefaults: { w: { value: Math.PI / 6, min: 0.05, max: 2, step: 0.005 }, k: { value: 1, min: 0.1, max: 4 }, a: { value: 1, min: 0.1, max: 4 } },
  });
  const fig = new Figure(page.figure, { label: 'The data, the fitted curve and the residuals' });
  const how = el('div', { class: 'lsq-how' });
  page.results.after(how);

  // ---- data ----
  form.section('Data');
  form.presets('Presets', PRESETS);
  const dataF = form.text('data', { label: 'Points, one per line: $x$ then $y$', value: PRESETS[0].values.data, rows: 8 });
  const dataIn = dataF.input;
  const dataBox = dataF.box;
  dataIn.classList.add('lsq-data');
  const dataNote = el('div', { class: 'lab-preview', id: `${dataIn.id}-p`, 'aria-live': 'polite' });
  dataIn.setAttribute('aria-describedby', dataNote.id);
  dataBox.append(dataNote);
  form.hint('Type "x y" on each line, like "3 4.25" (spaces or commas between them). Lines starting with # are ignored.');

  // ---- model ----
  form.section('Model');
  form.choice('model', { options: [['line', 'Line'], ['poly', 'Polynomial'], ['exp', '$a e^{bx}$'], ['custom', 'Custom']], value: 'line' });
  form.slider('deg', { label: 'Degree $n$', min: 0, max: 6, step: 1, value: 2, fmt: (v) => String(v) });

  const basisF = form.text('basis', { label: '$y = c_0 f_0(x) + c_1 f_1(x) + \\cdots$ with the basis functions $f_j$, separated by commas', value: '1, cos x, sin x' });
  const basisIn = basisF.input;
  const basisBox = basisF.box;
  const basisNote = el('div', { class: 'lab-preview', id: `${basisIn.id}-p`, 'aria-live': 'polite' });
  basisIn.setAttribute('aria-describedby', basisNote.id);
  basisBox.append(basisNote);
  // Presets and lecture exercises set the basis through form.set: keep the parsed basis in step.
  const setBasis = basisF.set;
  basisF.set = (v) => {
    setBasis(v);
    syncBasis();
  };
  // A hidden expression holding the sum of the basis functions, so their letters get parameter sliders.
  const shadow = form.expr('basisSum', { label: 'basis', vars: ['x'], reserved: ['y'], value: '0' });
  shadow.box.hidden = true;
  basisIn.addEventListener('input', syncBasis);

  form.toggle('logview', { label: 'Show $(x, \\ln y)$, where the fit is a line' });

  form.section('Show');
  form.toggle('resid', { label: 'Residuals $y_i - \\hat y_i$', value: true });
  form.toggle('squares', { label: 'Their squares (the area being minimised)' });
  form.toggle('mean', { label: 'The mean $\\bar y$ (the baseline for $R^2$)' });

  explain(page.notes, [
    ['What you see', 'Least squares picks the coefficients that make the sum of squared residuals (the vertical gaps, blue above the curve and red below) as small as possible. Every model here is linear in its coefficients, so it is the solution of $A' + T + 'A\\mathbf c = A' + T + '\\mathbf y$.'],
    ['Try', 'Pick **One outlier** and switch on the squares: the one big square drags the whole line. Pick **Overfitting** and lower the degree from $6$: SSE rises, but the curve stops wiggling. In **Monthly temperature**, slide $w$ away from $\\pi/6$ and watch the SSE climb.'],
  ]);

  let basis = [];
  syncBasis();
  form.fire();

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
    form.show('basis', model === 'custom');
    shadow.hidden = model !== 'custom';
    shadow.box.hidden = true;
    form.syncParams();
    let st;
    try {
      st = compute(model);
    } catch (err) {
      const known = err instanceof FieldError || err instanceof FitError;
      if (!known) console.error(err);
      const msg = known ? err.message : `Can\u2019t compute this: ${err.message}`;
      results(page.results, [{ text: msg, tone: 'bad' }]);
      how.replaceChildren();
      page.publish({ error: msg });
      return;
    }
    draw(st);
    report(st);
    publish(st);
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

    const showRes = form.get('resid');
    legend(page.figure, [
      { color: 'ink', mark: 'dot', text: logv ? 'The points $(x_i, \\ln y_i)$' : 'The data points $(x_i, y_i)$' },
      { color: 'orange', mark: 'line', text: logv ? 'The fitted line $\\ln y = \\ln a + bx$' : 'The fitted curve $y = \\hat y(x)$' },
      showRes && { color: 'blue', mark: 'line', text: 'Residual of a point above the curve ($r_i > 0$)' },
      showRes && { color: 'red', mark: 'line', text: 'Residual of a point below ($r_i < 0$)' },
      form.get('squares') && { color: 'blue', mark: 'swatch', text: 'Squares of the residuals (red below the curve): their total area is the SSE being minimised' },
      form.get('mean') && { color: 'muted', mark: 'line', text: 'The mean $\\bar y$ (dashed), the baseline $R^2$ compares against' },
    ]);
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
    const r2 = Number.isFinite(fit.r2) ? fit.r2 : null;
    out.push({ label: '\\text{Best fit}', value: `y = ${st.texFit.trim()}`, big: true, note: reading(st) });
    out.push({ label: '\\text{SSE} = \\sum r_i^2', value: decTex(fit.sse, 6), note: `the smallest total of squared residuals any ${st.model === 'line' ? 'line' : 'choice of coefficients'} can reach; root mean square error $${d4(fit.rmse)}$ over ${st.x.length} points` });
    const r2note = st.model === 'exp' ? `measured on $y$; on $\\ln y$ (what was fitted) $R^2 = ${d4(st.lin.r2)}$` : st.model === 'custom' && !st.nodes.some((n) => n.type === 'num') ? 'with no constant in the basis $R^2$ can be negative: the fit can be worse than the flat line $\\bar y$' : `the model explains ${r2 === null ? '' : `${Number((100 * r2).toFixed(1))}% of `}the spread of $y$ around its mean $\\bar y$`;
    out.push({ label: 'R^2 = 1 - \\text{SSE}/\\text{SST}', value: r2 === null ? '\\text{undefined}' : decTex(r2, 6), note: r2 === null ? 'every $y$ is the same, so SST = 0' : r2note });

    const coefs = [{ label: '\\text{Model}', value: st.texModel }];
    if (st.model === 'exp') {
      coefs.push({ label: 'a', value: decTex(fit.a, 6), note: 'the value at $x = 0$' });
      coefs.push({ label: 'b', value: decTex(fit.b, 6), note: fit.b > 0 ? `grows by a factor $e^{b} \\approx ${d4(Math.exp(fit.b))}$ per unit of $x$; doubles every $\\ln 2 / b \\approx ${d4(Math.LN2 / fit.b)}$` : `shrinks by a factor $e^{b} \\approx ${d4(Math.exp(fit.b))}$ per unit of $x$` });
    } else fit.c.forEach((c, j) => coefs.push({ label: sub(j), value: decTex(c, 6), note: st.names[j] === '1' ? 'constant term' : `coefficient of $${st.names[j]}$` }));
    out.push({ group: 'Coefficients', rows: coefs });

    results(page.results, out);
    const lin = st.model === 'exp' ? st.lin : fit;
    const yv = st.model === 'exp' ? st.y.map(Math.log) : st.y;
    page.results.append(table(st, yv, lin));
    steps(st, yv, lin);
  }

  /** One line on what the fitted model says. */
  function reading(st) {
    const { fit } = st;
    if (st.model === 'exp') return fit.b > 0 ? `starts at $a \\approx ${d4(fit.a)}$ and grows by a factor $${d4(Math.exp(fit.b))}$ per unit of $x$ (doubling every $${d4(Math.LN2 / fit.b)}$)` : `starts at $a \\approx ${d4(fit.a)}$ and shrinks by a factor $${d4(Math.exp(fit.b))}$ per unit of $x$`;
    if (st.model === 'line') {
      const [c0, c1] = fit.c;
      return `the line through the points with the least squared vertical error: $y$ ${c1 >= 0 ? 'rises' : 'falls'} by $${d4(Math.abs(c1))}$ for each unit of $x$, starting from $${d4(c0)}$ at $x = 0$`;
    }
    if (st.model === 'poly') {
      const n = fit.c.length - 1;
      return fit.sse < 1e-9 * Math.max(1, fit.sst) ? `degree $${n}$ with $${n + 1}$ coefficients: it passes through every point (SSE $= 0$), which is not the same as a good model` : `the degree-$${n}$ polynomial with the least squared vertical error`;
    }
    return 'the combination of the basis functions with the least squared vertical error';
  }

  /** The lecture's route: A c ≈ y, the normal equations, c, then SSE and R². */
  function steps(st, yv, lin) {
    const { fit } = st;
    const exp = st.model === 'exp';
    const m = st.x.length;
    const n = lin.c.length;
    const ylab = exp ? '\\ln \\mathbf y' : '\\mathbf y';
    const cs = exp ? ['\\ln a', 'b'] : lin.c.map((_, j) => sub(j));
    const items = [];
    if (exp) items.push({ title: 'Take logs: $\\ln y = \\ln a + bx$ is a line, so fit a line to the points $(x_i, \\ln y_i)$.', text: 'This minimises the errors in $\\ln y$, not in $y$ itself.' });
    const fs = exp ? ['1', 'x'] : st.names;
    items.push({
      title: `Write $A\\mathbf c \\approx ${ylab}$: one row per point, one column per basis function (${fs.map((f) => `$${f}$`).join(', ')}), $A_{ij} = f_j(x_i)$.`,
      tex: m <= 8 ? `A = ${bmat(lin.A.map((r) => r.map(d4)))},\\quad ${ylab} = ${col(yv.map(d4))}` : null,
      text: m > 8 ? `With ${m} points $A$ is $${m}\\times ${n}$: too tall to write out.` : null,
    });
    if (n <= 5) {
      const { AtA, Aty } = normalEquations(lin.A, yv);
      items.push({ title: `The best $\\mathbf c$ makes the error orthogonal to every column of $A$: the normal equations $A${T}A\\,\\mathbf c = A${T}${ylab}$.`, tex: `${bmat(AtA.map((r) => r.map(d4)))} ${col(cs)} = ${col(Aty.map(d4))}` });
    }
    items.push({ title: 'Solve for the coefficients.', tex: `${col(cs)} = ${col(lin.c.map(d4))}`, text: 'Computed by a QR factorisation of $A$, which gives the same answer as the normal equations but more accurately.' });
    if (exp) items.push({ title: 'Undo the log: $a = e^{\\ln a}$.', tex: `a = e^{${d4(lin.c[0])}} = ${d4(fit.a)},\\quad b = ${d4(fit.b)}` });
    items.push({ title: 'The fitted model.', tex: `y = ${st.texFit.trim()}`, tone: 'ok' });
    items.push({
      title: 'How good: the squared residuals against the spread around the mean $\\bar y$.',
      tex: `\\begin{aligned} \\text{SSE} &= \\textstyle\\sum (y_i - \\hat y_i)^2 = ${d4(fit.sse)} \\\\ \\text{SST} &= \\textstyle\\sum (y_i - \\bar y)^2 = ${d4(fit.sst)} \\\\ R^2 &= 1 - \\frac{\\text{SSE}}{\\text{SST}} = ${Number.isFinite(fit.r2) ? d4(fit.r2) : '\\text{undefined}'} \\end{aligned}`,
    });
    worked(how, items);
  }

  function publish(st) {
    const { fit } = st;
    page.publish({
      model: st.model,
      degree: st.model === 'poly' ? fit.c.length - 1 : st.model === 'line' ? 1 : null,
      points: st.x.length,
      coeffs: st.model === 'exp' ? [fit.a, fit.b] : fit.c,
      sse: fit.sse,
      sst: fit.sst,
      r2: Number.isFinite(fit.r2) ? fit.r2 : null,
      rmse: fit.rmse,
      equation: `y = ${st.texFit.trim()}`,
      basis: st.model === 'exp' ? ['e^{bx}'] : st.names,
    });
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
    const caption = `Residuals $r_i = ${logv ? '\\ln y_i - \\widehat{\\ln y}_i' : 'y_i - \\hat y_i'}$, ${st.x.length > shown ? `first ${shown} of ${st.x.length}` : `${st.x.length} points`} (blue: point above the curve, red: below)`.replace(/\$([^$]+)\$/g, (_, t) => math(t));
    return el('details', { class: 'lsq-resid' }, el('summary', { class: 'lsq-caption', html: caption }), wrap);
  }

  return () => {
    fig.destroy();
    how.remove();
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
