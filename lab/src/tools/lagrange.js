/**
 * Lagrange multipliers in the plane: the largest and smallest values of any f(x, y) on any curve g(x, y) = c, typed
 * or from presets. Every solution of ∇f = λ∇g, g = c in the window is found numerically (Newton from points along
 * the curve), listed with its multiplier and classified; the figure shows the contours of f, the constraint, the
 * candidates with the level curves of f that touch the constraint there, and a point to slide along the curve
 * carrying ∇f and ∇g, which turns green where they line up.
 */
import { C } from '../../../lectern/src/core/stage.js';
import { el } from '../../../lectern/src/core/dom.js';
import { Form, Figure, FieldError, results, explain, numTex, decTex, vecTex, math } from '../ui.js';
import { tex, simplify, deriv } from '../math/sym.js';
import { solve } from '../math/lagrange.js';
import { niceStep } from '../figs.js';

const PRESETS = [
  { label: '$xy$ on a circle', values: { f: 'x y', g: 'x^2 + y^2', c: '2', X: ['-3.2', '3.2'], Y: ['-2', '2'] } },
  { label: '$x + y$ on an ellipse', values: { f: 'x + y', g: 'x^2/4 + y^2', c: '1', X: ['-3.6', '3.6'], Y: ['-2.2', '2.2'] } },
  { label: '$x^2 + y^2$ on a line', values: { f: 'x^2 + y^2', g: 'x + 2y', c: '5', X: ['-2.5', '5'], Y: ['-1', '3.6'] } },
  { label: 'Distance to a hyperbola', values: { f: 'sqrt((x - a)^2 + (y - b)^2)', g: 'x^2 - y^2', c: '1', X: ['-4.5', '4.5'], Y: ['-2.8', '2.8'] }, params: { a: 0, b: 2 } },
  { label: 'Cobb\u2013Douglas budget', values: { f: 'x^a y^(1 - a)', g: '2x + 3y', c: '12', X: ['-0.6', '7.4'], Y: ['-0.6', '4.4'] }, params: { a: 0.6 } },
  { label: '$x^2 y$ on $x^2 + y^2 = 3$', values: { f: 'x^2 y', g: 'x^2 + y^2', c: '3', X: ['-3.2', '3.2'], Y: ['-2', '2'] } },
  { label: 'Box in an ellipse', values: { f: '4 x y', g: 'x^2/9 + y^2/4', c: '1', X: ['-4.5', '4.5'], Y: ['-2.8', '2.8'] } },
  { label: 'Superellipse', values: { f: 'x^2 + y^2', g: 'x^4 + y^4', c: '1', X: ['-2', '2'], Y: ['-1.25', '1.25'] } },
];

const START = PRESETS[0].values;
const short = (t, max = 360) => (t.length <= max ? t : null);
const vecNodesTex = (ns) => `\\left\\langle ${ns.map(tex).join(',\\; ')} \\right\\rangle`;
const pt = (x, y, d = 5) => `(${decTex(x, d)},\\ ${decTex(y, d)})`;
const KIND = { max: 'local max', min: 'local min', flat: 'test fails' };

export function render(page) {
  const form = new Form(page.controls, {
    onChange: update,
    paramDefaults: { a: { value: 0.6, min: -4, max: 4, step: 0.01 }, b: { value: 2, min: -4, max: 4 } },
  });
  const fig = new Figure(page.figure, { label: 'Contours of f, the constraint curve and the candidates' });

  form.section('Problem');
  form.presets('Presets', PRESETS);
  form.expr('f', { label: 'Objective $f(x, y)$', vars: ['x', 'y'], value: START.f });
  form.expr('g', { label: 'Constraint $g(x, y)$', vars: ['x', 'y'], value: START.g });
  form.number('c', { label: '$g(x, y) = c$ with $c =$', value: START.c });

  form.section('Window');
  form.range('X', { label: '$x$ from … to …', value: START.X });
  form.range('Y', { label: '$y$ from … to …', value: START.Y });
  form.hint('Candidates are searched for along the part of the curve inside this window.');

  form.section('Explore');
  form.slider('u', { label: 'Point on the constraint', min: 0, max: 1, step: 0.001, value: 0.12 });
  form.toggle('touch', { label: 'Level curves of $f$ through the candidates', value: true });
  form.toggle('labels', { label: 'Contour values', value: true });

  explain(page.notes, [
    ['Why the gradients line up', 'At a highest or lowest point of $f$ along the orange curve, a small step along the curve leaves $f$ unchanged to first order, so $\\nabla f$ has no part along the curve: it is perpendicular to it, just like $\\nabla g$. Hence $\\nabla f = \\lambda \\nabla g$. In the picture the level curve of $f$ through such a point just touches the constraint. Slide the point and watch it turn green there.'],
    ['How the candidates are found', 'The curve $g = c$ is sampled on a grid, Newton\u2019s method is run on the three equations $f_x = \\lambda g_x$, $f_y = \\lambda g_y$, $g = c$ from points along it, and repeats are merged. Each point is classified by the bordered Hessian. When the whole curve fits in the window it is closed and bounded, so $f$ has an absolute max and min on it and they are among the candidates (unless $\\nabla g = 0$ somewhere on the curve).'],
    ['What $\\lambda$ means', '$\\lambda$ is how fast the best value moves with the constraint level: $\\frac{d}{dc} f_{\\max} = \\lambda$ at the maximiser. In the Cobb\u2013Douglas preset it is the extra output one more unit of budget buys. Nudge $c$ and compare.'],
  ]);

  let cacheKey = '';
  let cache = null;
  form.fire();

  function update() {
    let st;
    try {
      st = compute();
    } catch (err) {
      if (!(err instanceof FieldError)) console.error(err);
      results(page.results, [{ text: err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`, tone: 'bad' }]);
      return;
    }
    const moving = draw(st);
    report(st, moving);
  }

  function compute() {
    const fSym = form.get('f');
    const gSym = form.get('g');
    const c = form.get('c');
    const [x0, x1] = form.get('X');
    const [y0, y1] = form.get('Y');
    if (!(x1 > x0) || !(y1 > y0)) throw new FieldError('Each window range needs from < to.');
    const fNode = simplify(form.bind(fSym));
    const gNode = simplify(form.bind(gSym));
    const box = [x0, x1, y0, y1];
    const key = JSON.stringify([tex(fNode), tex(gNode), c, box]);
    if (key !== cacheKey) {
      cache = solve(fNode, gNode, c, box);
      cacheKey = key;
    }
    return { fSym, gSym, c, box, ...cache };
  }

  function draw({ P, c, box, candidates, seeds }) {
    const [x0, x1, y0, y1] = box;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const unit = Math.min(880 / dx, 530 / dy);
    let moving = null;
    fig.build((s) => {
      const p = s.plane({ x: 480, y: 300, width: dx * unit, height: dy * unit, range: box, step: niceStep(Math.max(dx, dy), 8), names: ['x', 'y'] });
      p.contours(P.f, 8, { labels: form.get('labels'), ramp: false, color: C.muted, width: 2.5, n: 64 });
      if (form.get('touch')) {
        const levels = [];
        for (const q of candidates) if (!levels.some((v) => Math.abs(v - q.f) < 1e-6 * (1 + Math.abs(q.f)))) levels.push(q.f);
        for (const v of levels.slice(0, 6)) p.levelCurve(P.f, v, { color: C.ink, width: 2.5, n: 64 });
      }
      p.levelCurve(P.g, c, { color: C.orange, width: 4.5, n: 72 });
      let labelledMax = false;
      let labelledMin = false;
      for (const q of candidates) {
        if (q.x < x0 || q.x > x1 || q.y < y0 || q.y > y1) continue;
        if (q.isMax || q.isMin) {
          const kind = q.isMax ? 'max' : 'min';
          const first = q.isMax ? !labelledMax : !labelledMin;
          if (q.isMax) labelledMax = true;
          else labelledMin = true;
          p.critical([q.x, q.y], kind, { label: first ? `\\${kind}` : undefined });
        } else if (q.kind !== 'flat') p.critical([q.x, q.y], q.kind, { size: 10 });
        else p.point([q.x, q.y], { color: C.ink, r: 7 });
      }
      if (seeds > 0) {
        const lag = p.lagrange(P.f, P.g, c, { at: form.get('u'), len: 0.12 * Math.min(dx, dy), curve: false, hitColor: C.green, n: 96 });
        const [x, y] = lag.pointAt(lag.u);
        moving = { x, y, angle: lag.angle() };
      }
      return { spaces: [] };
    });
    return moving;
  }

  function report(st, moving) {
    const { candidates: cs, bounded, fmax, fmin, seeds, P } = st;
    const top = [];
    if (!seeds) top.push({ text: 'The curve $g = c$ does not pass through this window. Widen the window or change $c$.', tone: 'bad' });
    else if (!cs.length) top.push({ text: 'No point in this window has $\\nabla f$ parallel to $\\nabla g$, so $f$ has no max or min on this part of the curve.', tone: 'warn' });
    else if (bounded && cs.length > 1 && fmax !== fmin) {
      const at = (flag) => cs.filter((q) => q[flag]).map((q) => pt(q.x, q.y, 4)).join(',\\ ');
      top.push({ label: '\\max_{g = c} f', value: numTex(fmax), big: true, note: `at $${at('isMax')}$` });
      top.push({ label: '\\min_{g = c} f', value: numTex(fmin), big: true, note: `at $${at('isMin')}$` });
      top.push({ text: 'The whole curve lies in the window (closed and bounded), so these are the absolute max and min.', tone: 'ok' });
    } else if (bounded && cs.length && fmax === fmin) {
      top.push({ label: 'f \\text{ at every candidate}', value: numTex(fmax), big: true });
      top.push({ text: '$f$ takes the same value at every candidate: it may be constant on the curve.' });
    } else {
      for (const q of cs.slice(0, 4)) top.push({ label: `\\text{${KIND[q.kind]}}`, value: `f = ${numTex(q.f)}`, note: `at $${pt(q.x, q.y, 4)}$` });
      if (!bounded) top.push({ text: 'The curve runs off the window, so an absolute max or min may not exist, or may lie outside. Each point is classified on its own.' });
    }

    const sym = [{ head: 'The equations' }];
    const fx = deriv(st.fSym, 'x');
    const fy = deriv(st.fSym, 'y');
    const gx = deriv(st.gSym, 'x');
    const gy = deriv(st.gSym, 'y');
    sym.push({ label: '\\nabla f', value: short(vecNodesTex([fx, fy])) ?? '\\text{(long)}' });
    sym.push({ label: '\\nabla g', value: short(vecNodesTex([gx, gy])) ?? '\\text{(long)}' });
    const cTex = form.texOf('c')[0];
    const system = short(`\\begin{cases} ${tex(fx)} = \\lambda\\,(${tex(gx)}) \\\\ ${tex(fy)} = \\lambda\\,(${tex(gy)}) \\\\ ${tex(st.gSym)} = ${cTex} \\end{cases}`, 520);
    if (system) sym.push({ label: '\\nabla f = \\lambda \\nabla g,\\ g = c', value: system });

    const after = [];
    if (moving) {
      after.push({ head: 'The moving point' });
      const [dfx, dfy] = P.df(moving.x, moving.y);
      const [dgx, dgy] = P.dg(moving.x, moving.y);
      after.push({ label: '(x, y)', value: pt(moving.x, moving.y, 4), note: `$f = ${decTex(P.f(moving.x, moving.y), 5)}$` });
      after.push({ label: '\\nabla f,\\ \\nabla g', value: `${vecTex([dfx, dfy], 3)},\\ ${vecTex([dgx, dgy], 3)}` });
      const deg = (moving.angle * 180) / Math.PI;
      const off = Math.min(deg, 180 - deg);
      const hit = off < 0.05 * (180 / Math.PI);
      after.push({ label: '\\text{angle between them}', value: `${decTex(deg, 3)}^\\circ` });
      after.push({
        text: hit ? 'Parallel: the level curve of $f$ is tangent to the constraint here, so this is (close to) a candidate.' : `Not parallel (off by $${decTex(off, 3)}^\\circ$): moving along the curve in the direction $\\nabla f$ leans still raises $f$.`,
        tone: hit ? 'ok' : undefined,
      });
    }

    const a = el('div');
    const b = el('div');
    const d = el('div');
    results(a, top);
    results(b, sym);
    if (after.length) results(d, after);
    page.results.replaceChildren(a, b, table(cs, bounded), d);
  }

  return () => fig.destroy();
}

/** The candidates as a table: x, y, λ, f, and what kind of point each is. */
function table(cs, bounded) {
  if (!cs.length) return el('div');
  const head = el('div', { class: 'lab-out-head', text: `Candidates (${cs.length})` });
  const cell = (t, cls) => el('td', { class: cls, html: math(t) });
  const rows = cs.slice(0, 24).map((q, i) => {
    const absolute = q.isMax ? (bounded ? 'absolute max' : 'largest here') : q.isMin ? (bounded ? 'absolute min' : 'smallest here') : null;
    const kind = absolute ? `${absolute}${q.kind !== 'flat' && !bounded ? `, ${KIND[q.kind]}` : ''}` : KIND[q.kind];
    return el(
      'tr',
      { class: absolute && bounded ? 'is-hit' : undefined },
      cell(String(i + 1), 'is-f'),
      cell(decTex(q.x, 5)),
      cell(decTex(q.y, 5)),
      cell(decTex(q.lambda, 5)),
      cell(decTex(q.f, 6)),
      el('td', { class: absolute ? 'is-t' : 'is-f', text: kind }),
    );
  });
  const th = (t) => el('th', { html: math(t) });
  return el(
    'div',
    {},
    head,
    el('div', { class: 'lab-table-wrap' }, el('table', { class: 'lab-table' }, el('thead', {}, el('tr', {}, th('\\#'), th('x'), th('y'), th('\\lambda'), th('f'), el('th', { text: 'type' }))), el('tbody', {}, ...rows))),
  );
}
