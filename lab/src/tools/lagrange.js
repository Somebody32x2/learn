/**
 * Lagrange multipliers in the plane: the largest and smallest values of any f(x, y) on any curve g(x, y) = c, typed
 * or from presets. Every solution of ∇f = λ∇g, g = c in the window is found numerically (Newton from points along
 * the curve), listed with its multiplier and classified; the figure shows the contours of f, the constraint, the
 * candidates with the level curves of f that touch the constraint there, and a point to slide along the curve
 * carrying ∇f and ∇g, which turns green where they line up. The work is shown step by step: ∇f and ∇g, the system
 * ∇f = λ∇g, g = c, each solution with λ and f, and which is the max and the min.
 *
 * Published: points ([{ x, y, lambda, f, kind }], largest f first; kind 'max' | 'min' for the largest / smallest
 * value found, else 'localMax' | 'localMin' | 'flat' from the bordered Hessian), max and min (the largest and
 * smallest f among them, null when there are none), bounded (the whole curve lies in the window, so max and min are
 * absolute), count, error (when the inputs don't compute).
 */
import { C } from '../../../lectern/src/core/stage.js';
import { el } from '../../../lectern/src/core/dom.js';
import { Form, Figure, FieldError, results, explain, numTex, decTex, vecTex, worked, legend } from '../ui.js';
import { tex, simplify, deriv } from '../math/sym.js';
import { solve } from '../math/lagrange.js';
import { niceStep } from '../figs.js';

const PRESETS = [
  { label: '$xy$ on a circle', values: { f: 'x y', g: 'x^2 + y^2', c: '2', X: ['-3.2', '3.2'], Y: ['-2', '2'] } },
  { label: '$x + y$ on an ellipse', values: { f: 'x + y', g: 'x^2/4 + y^2', c: '1', X: ['-3.6', '3.6'], Y: ['-2.2', '2.2'] } },
  { label: '$x^2 + y^2$ on a line', values: { f: 'x^2 + y^2', g: 'x + 2y', c: '5', X: ['-2.5', '5'], Y: ['-1', '3.6'] } },
  { label: 'Distance to a hyperbola', values: { f: 'sqrt((x - a)^2 + (y - b)^2)', g: 'x^2 - y^2', c: '1', X: ['-4.5', '4.5'], Y: ['-2.8', '2.8'] }, params: { a: 0, b: 2 } },
  { label: 'Cobb\u2013Douglas budget', values: { f: 'x^a y^(1 - a)', g: '2x + 3y', c: '12', X: ['-0.6', '7.4'], Y: ['-0.6', '4.4'], u: 0.3 }, params: { a: 0.6 } },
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
  const how = el('div');
  page.results.after(how);

  form.section('Problem');
  form.presets('Presets', PRESETS);
  form.expr('f', { label: 'Objective $f(x, y)$: what to make largest and smallest', vars: ['x', 'y'], value: START.f });
  form.expr('g', { label: 'Constraint $g(x, y)$', vars: ['x', 'y'], value: START.g });
  form.number('c', { label: 'Level $c$ in $g(x, y) = c$', value: START.c });
  form.hint('Example: $f$ = x y on the circle $g$ = x^2 + y^2 with $c$ = 2.');

  form.section('Window');
  form.range('X', { label: '$x$ from … to …', value: START.X });
  form.range('Y', { label: '$y$ from … to …', value: START.Y });
  form.hint('Candidates are searched for along the part of the curve inside this window.');

  form.section('Explore');
  form.slider('u', { label: 'Slide a point along the constraint', min: 0, max: 1, step: 0.001, value: 0.12 });
  form.toggle('touch', { label: 'Level curves of $f$ through the candidates', value: true });
  form.toggle('labels', { label: 'Contour values', value: true });

  explain(page.notes, [
    ['What you see', 'Grey contours of $f$, the constraint $g = c$ in orange, and the candidates: points where a level curve of $f$ just touches the constraint. The sliding point carries $\\nabla f$ and $\\nabla g$.'],
    ['Try', 'Drag **Slide a point along the constraint**: where the two arrows line up (the point turns green) a level curve of $f$ is tangent to the curve. That is exactly $\\nabla f = \\lambda\\nabla g$.'],
    ['Also try', 'Nudge $c$ a little: $f_{\\max}$ moves by about $\\lambda\\,\\Delta c$. In **Cobb\u2013Douglas budget**, $\\lambda$ is what one more unit of budget buys.'],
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
      const msg = err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`;
      results(page.results, [{ text: msg, tone: 'bad' }]);
      how.replaceChildren();
      page.publish({ error: msg });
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
    const at = (flag) => cs.filter((q) => q[flag]).map((q) => pt(q.x, q.y, 4)).join(',\\ ');
    const rows = [];
    if (!seeds) rows.push({ text: 'The curve $g = c$ does not pass through this window. Widen the window or change $c$.', tone: 'bad' });
    else if (!cs.length) rows.push({ text: 'No point in this window has $\\nabla f$ parallel to $\\nabla g$, so $f$ has no max or min on this part of the curve.', tone: 'warn' });
    else if (cs.length === 1) {
      const q = cs[0];
      rows.push({ label: 'f', value: numTex(q.f), big: true, note: `at $${pt(q.x, q.y, 4)}$` });
      rows.push({ text: `The only candidate in the window: a ${KIND[q.kind]} of $f$ along the curve.` });
    } else if (fmax !== fmin) {
      rows.push({ label: bounded ? '\\max_{g = c} f' : '\\text{largest } f \\text{ here}', value: numTex(fmax), big: true, note: `at $${at('isMax')}$` });
      rows.push({ label: bounded ? '\\min_{g = c} f' : '\\text{smallest } f \\text{ here}', value: numTex(fmin), big: true, note: `at $${at('isMin')}$` });
      rows.push(
        bounded
          ? { text: `Along the curve, $f$ is never more than $${decTex(fmax, 5)}$ or less than $${decTex(fmin, 5)}$. The whole curve lies in the window (closed and bounded), so these are the absolute max and min.`, tone: 'ok' }
          : { text: 'The largest and smallest values among the candidates in this window. The curve runs off the window, so $f$ may have no absolute max or min on it.' },
      );
    } else {
      rows.push({ label: 'f \\text{ at every candidate}', value: numTex(fmax), big: true });
      rows.push({ text: '$f$ takes the same value at every candidate: it may be constant on the curve.' });
    }

    if (moving) {
      const [dfx, dfy] = P.df(moving.x, moving.y);
      const [dgx, dgy] = P.dg(moving.x, moving.y);
      const deg = (moving.angle * 180) / Math.PI;
      const off = Math.min(deg, 180 - deg);
      const hit = off < 0.05 * (180 / Math.PI);
      rows.push({
        group: 'The sliding point',
        open: true,
        rows: [
          { label: '(x, y)', value: pt(moving.x, moving.y, 4), note: `$f = ${decTex(P.f(moving.x, moving.y), 5)}$` },
          { label: '\\nabla f,\\ \\nabla g', value: `${vecTex([dfx, dfy], 3)},\\ ${vecTex([dgx, dgy], 3)}` },
          { label: '\\text{angle between them}', value: `${decTex(deg, 3)}^\\circ` },
          {
            text: hit ? 'Parallel: the level curve of $f$ is tangent to the constraint here, so this is (close to) a candidate.' : `Not parallel (off by $${decTex(off, 3)}^\\circ$): sliding along the curve the way $\\nabla f$ leans still raises $f$.`,
            tone: hit ? 'ok' : undefined,
          },
        ],
      });
    }
    results(page.results, rows);
    worked(how, steps(st));
    legend(page.figure, keyItems(st, moving));
    page.publish({
      points: cs.map((q) => ({ x: q.x, y: q.y, lambda: q.lambda, f: q.f, kind: kindOf(q) })),
      max: cs.length ? fmax : null,
      min: cs.length ? fmin : null,
      bounded,
      count: cs.length,
    });
  }

  /** ∇f, ∇g → the system → each solution with λ and f → which is the max and the min. */
  function steps(st) {
    const { candidates: cs, bounded, fmax, fmin, seeds } = st;
    const fx = deriv(st.fSym, 'x');
    const fy = deriv(st.fSym, 'y');
    const gx = deriv(st.gSym, 'x');
    const gy = deriv(st.gSym, 'y');
    const p = (n) => {
      const t = tex(n);
      return n.type === 'bin' && (n.op === '+' || n.op === '-') ? `\\left(${t}\\right)` : t;
    };
    const out = [];
    out.push({ title: 'Gradients of $f$ and $g$', tex: short(`\\nabla f = ${vecNodesTex([fx, fy])}, \\qquad \\nabla g = ${vecNodesTex([gx, gy])}`) ?? '\\nabla f = \\langle f_x, f_y\\rangle,\\ \\nabla g = \\langle g_x, g_y\\rangle' });
    const cTex = form.texOf('c')[0];
    out.push({
      title: 'Set $\\nabla f = \\lambda\\nabla g$ and stay on the curve $g = c$',
      tex: short(`\\begin{cases} ${tex(fx)} = \\lambda\\,${p(gx)} \\\\ ${tex(fy)} = \\lambda\\,${p(gy)} \\\\ ${tex(st.gSym)} = ${cTex} \\end{cases}`, 520) ?? '\\begin{cases} f_x = \\lambda g_x \\\\ f_y = \\lambda g_y \\\\ g = c \\end{cases}',
      text: 'Three equations in the three unknowns $x$, $y$, $\\lambda$.',
    });
    if (!seeds || !cs.length) {
      out.push({ title: 'Solve', text: seeds ? 'No solutions in this window.' : 'The curve does not pass through this window, so there is nothing to solve on.' });
      return out;
    }
    const shown = cs.slice(0, 10);
    const row = (q) => `(${decTex(q.x, 4)},\\ ${decTex(q.y, 4)}) & ${decTex(q.lambda, 4)} & ${decTex(q.f, 5)} & \\text{${typeOf(q, bounded)}}`;
    out.push({
      title: `Solve: ${cs.length === 1 ? 'one solution' : `${cs.length} solutions`} in the window`,
      tex: `\\begin{array}{c|c|c|l} (x, y) & \\lambda & f & \\text{type} \\\\ \\hline ${shown.map(row).join(' \\\\ ')} \\end{array}`,
      text: `Found numerically (Newton\u2019s method from points along the curve); each is classified on the curve by the bordered Hessian.${cs.length > shown.length ? ` The first ${shown.length} of ${cs.length} are shown.` : ''}`,
    });
    if (cs.length > 1 && fmax !== fmin) {
      out.push({
        title: 'Compare the values of $f$',
        tex: `f_{\\max} = ${numTex(fmax)}, \\qquad f_{\\min} = ${numTex(fmin)}`,
        text: bounded ? 'The curve is closed and bounded, so $f$ has an absolute max and min on it, and they are among these points: the largest value is the max, the smallest the min.' : 'The curve leaves the window, so these are only the largest and smallest among the points found here.',
        tone: bounded ? 'ok' : undefined,
      });
    }
    return out;
  }

  /** The figure's key. */
  function keyItems({ candidates: cs }, moving) {
    return [
      { color: 'muted', mark: 'line', text: 'contours of $f$' },
      form.get('touch') && cs.length && { color: 'ink', mark: 'line', text: 'level curves of $f$ through the candidates' },
      { color: 'orange', mark: 'line', text: 'the constraint $g = c$' },
      cs.some((q) => q.isMax || q.kind === 'max') && { color: 'red', mark: 'dot', text: 'max of $f$ on the curve' },
      cs.some((q) => q.isMin || q.kind === 'min') && { color: 'blue', mark: 'dot', text: 'min of $f$ on the curve' },
      cs.some((q) => !q.isMax && !q.isMin && q.kind === 'flat') && { color: 'ink', mark: 'dot', text: 'a candidate the test can\u2019t classify' },
      moving && { color: 'ink', mark: 'dot', text: 'the sliding point; green where $\\nabla f \\parallel \\nabla g$' },
      moving && { color: 'blue', mark: 'arrow', text: '$\\nabla f$' },
      moving && { color: 'red', mark: 'arrow', text: '$\\nabla g$' },
    ];
  }

  return () => fig.destroy();
}

/** Published kind: max / min for the largest / smallest value found, else the local type on the curve. */
function kindOf(q) {
  if (q.isMax) return 'max';
  if (q.isMin) return 'min';
  return q.kind === 'max' ? 'localMax' : q.kind === 'min' ? 'localMin' : 'flat';
}

/** Words for the type column. */
function typeOf(q, bounded) {
  if (q.isMax) return bounded ? 'max' : 'largest';
  if (q.isMin) return bounded ? 'min' : 'smallest';
  return KIND[q.kind];
}
