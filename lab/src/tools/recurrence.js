/**
 * Divide-and-conquer recurrences T(n) = a T(n/b) + f(n): reads off how f grows (n^k log^p n, at huge n), applies
 * the master theorem (case 1, 2 with log powers, 3 with its regularity check, or "does not apply" with the
 * Akra–Bazzi answer for the log gap), draws the recursion tree's level costs for n = b^k, and plots T(n), computed
 * from the recurrence itself, divided by the Θ bound, so a flat line confirms the answer.
 */
import { C, FILL } from '../../../lectern/src/core/stage.js';
import { Form, Figure, FieldError, results, explain, decTex } from '../ui.js';
import { classify, levels, series, bound, powTex, expTex } from '../math/recurrence.js';
import { niceStep } from '../figs.js';

const PRESETS = [
  { label: 'Merge sort', values: { a: '2', b: '2', f: 'n' } },
  { label: 'Binary search', values: { a: '1', b: '2', f: '1' } },
  { label: 'Karatsuba', values: { a: '3', b: '2', f: 'n' } },
  { label: 'Strassen', values: { a: '7', b: '2', f: 'n^2' } },
  { label: '$3T(n/4) + n\\log n$', values: { a: '3', b: '4', f: 'n log n' } },
  { label: '$2T(n/2) + n\\log n$', values: { a: '2', b: '2', f: 'n log n' } },
  { label: '$2T(n/2) + n/\\log n$', values: { a: '2', b: '2', f: 'n/log n' } },
  { label: '$T(n/2) + n^2$', values: { a: '1', b: '2', f: 'n^2' } },
  { label: 'Naive matrix product', values: { a: '8', b: '2', f: 'n^2' } },
  { label: '$4T(n/2) + n^2\\sqrt{\\log n}$', values: { a: '4', b: '2', f: 'n^2 sqrt(log n)' } },
  { label: '$2T(n/2) + n\\log\\log n$', values: { a: '2', b: '2', f: 'n log(log n)' } },
];

const VERDICT = {
  1: 'the leaves dominate',
  2: 'every level costs about the same',
  3: 'the root dominates',
};

export function render(page) {
  const form = new Form(page.controls, { onChange: update });
  const fig = new Figure(page.figure, { label: 'Recursion tree level costs and T(n) against its bound' });

  form.section('Recurrence $T(n) = a\\,T(n/b) + f(n)$');
  form.presets('Presets', PRESETS);
  form.number('a', { label: '$a$, the number of subproblems', value: '2' });
  form.number('b', { label: '$b$, the factor each subproblem shrinks by', value: '2' });
  form.expr('f', { label: '$f(n)$, the work outside the recursive calls', value: 'n', vars: ['n'], reserved: ['a', 'b'] });
  form.hint('Logs: $\\log n$ or $\\ln n$ (the base only changes a constant). Other letters become sliders.');
  form.section('Recursion tree');
  form.slider('k', { label: 'Depth: $n = b^k$', min: 1, max: 10, step: 1, value: 6, fmt: (x) => `k = ${x}` });

  explain(page.notes, [
    ['The tree', 'Level $i$ of the recursion has $a^i$ subproblems of size $n/b^i$, each doing $f(n/b^i)$ work; the bars are those level totals (split into the $a^i$ nodes while they fit). The answer depends on where the sum $\\sum_i a^i f(n/b^i)$ is concentrated: at the top (case 3), spread evenly over the $\\log_b n$ levels (case 2), or at the $n^{\\log_b a}$ leaves (case 1).'],
    ['The plot', 'The right panel runs the recurrence itself for $n = b^j$ up to astronomically large $n$ and divides by the claimed bound, scaled to end at 1. A ratio that levels off means the $\\Theta$ is right; one that keeps drifting means it is not.'],
    ['Try', 'Change $a$ in merge sort to 3 or 1 to move between the cases, type $f(n) = n^{1.58}$ against Karatsuba (just under $\\log_2 3$), or see the $n/\\log n$ gap that falls between cases 1 and 2.'],
  ]);

  form.fire();

  function update() {
    let st;
    try {
      st = compute();
      draw(st);
    } catch (err) {
      if (!(err instanceof FieldError)) console.error(err);
      results(page.results, [{ text: err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`, tone: 'bad' }]);
      fig.build((s) => {
        s.text('Nothing to draw for these inputs.', { x: 480, y: 300, size: 30, color: C.muted });
      });
      return;
    }
    report(st);
  }

  function compute() {
    const a = form.get('a');
    const b = form.get('b');
    const f = form.fn('f', ['n']);
    const [aTex] = form.texOf('a');
    const [bTex] = form.texOf('b');
    const [fTex] = form.texOf('f');
    let r;
    try {
      r = classify(a, b, f);
    } catch (err) {
      throw new FieldError(err.message);
    }
    const cTex = expTex(r.c, a, b);
    const cDec = Number.isInteger(Number(cTex)) || cTex.includes('/') ? null : decTex(r.c, 4);
    // what the plot compares T(n) with: the answer, Akra–Bazzi's when the theorem fails, else n^(log_b a)
    const theta = r.theta ?? r.beyond ?? { k: r.c, p: 0 };
    const gTex = r.theta?.f ? fTex : powTex(theta, cTex);
    return { a, b, f, aTex, bTex, fTex, r, cTex, cDec, theta, gTex, k: form.get('k') };
  }

  function draw(st) {
    const { a, b, f, k, r } = st;
    const lv = levels(a, b, f, k);
    if (!lv.every((l) => Number.isFinite(l.cost) && l.cost >= 0)) throw new FieldError(`$f(n)$ isn't a finite positive number at every size $n/b^i$ for $n = b^{${k}}$.`);
    const total = lv.reduce((s, l) => s + l.cost, 0);
    const maxCost = Math.max(...lv.map((l) => l.cost), 1e-300);
    const top = lv.reduce((m, l, i) => (l.cost > lv[m].cost ? i : m), 0);

    // T(b^j) by the recurrence, divided by the bound
    const K = Math.max(8, Math.min(200, Math.floor(60 / Math.log(b))));
    const T = series(a, b, f, K);
    const g = bound(st.theta, f);
    const j0 = Math.max(1, Math.ceil((st.theta.loglog ? 3 : 1) / Math.log(b)));
    const pts = [];
    for (let j = j0; j < T.length; j++) {
      const v = T[j] / g(b ** j);
      if (Number.isFinite(v) && v > 0) pts.push([j, v]);
    }
    const last = pts.at(-1)?.[1] ?? 1;
    const ys = pts.map(([j, v]) => [j, v / last]);
    st.drift = ys.length > 3 ? Math.abs(ys[Math.floor(ys.length / 2)][1] - 1) : null;
    st.levelPattern = r.case ? VERDICT[r.case] : lv[0].cost >= lv.at(-1).cost * 4 ? 'the root dominates' : lv.at(-1).cost >= lv[0].cost * 4 ? 'the leaves dominate' : 'the levels are comparable';
    st.total = total;

    fig.build((s) => {
      // ---- left: level bars
      s.text(`Level costs for $n = ${st.bTex}^{${k}}$`, { x: 24, y: 34, size: 28, anchor: [0, 0.5], color: C.ink });
      s.text(`$i$`, { x: 40, y: 80, size: 28, color: C.muted });
      s.text(`$a^i f(n/b^i)$`, { x: 76, y: 80, size: 28, anchor: [0, 0.5], color: C.muted });
      const y0 = 112;
      const rowH = Math.min(58, (520 - y0) / lv.length);
      const barH = Math.max(10, rowH * 0.62);
      const x0 = 76;
      const W = 290;
      const nodesShown = Number.isInteger(a);
      lv.forEach((l, i) => {
        const yc = y0 + rowH * (i + 0.5);
        const w = Math.max(2, (W * l.cost) / maxCost);
        const hot = i === top;
        s.rect(x0, yc - barH / 2, w, barH, { color: hot ? C.blue : C.muted, fill: hot ? FILL.blue : FILL.ink, width: 2, dash: l.leaf });
        if (nodesShown && l.nodes > 1 && l.nodes <= 64 && w / l.nodes >= 4) {
          for (let m = 1; m < l.nodes; m++) {
            const x = x0 + (w * m) / l.nodes;
            s.line(x, yc - barH / 2 + 2, x, yc + barH / 2 - 2, { color: C.bg, width: 2 });
          }
        }
        s.text(`$${i}$`, { x: 40, y: yc, size: 28, color: hot ? C.blue : C.ink });
        s.text(`$${decTex(l.cost, 3)}$`, { x: x0 + w + 10, y: yc, size: 28, anchor: [0, 0.5], color: hot ? C.blue : C.ink });
      });
      s.text(`Sum $T(n) = ${decTex(total, 4)}$`, { x: 24, y: 566, size: 28, anchor: [0, 0.5], color: C.ink });

      // ---- right: T(n) / bound
      s.text(`$T(n)\\,/\\,${st.gTex}$`, { x: 600, y: 34, size: 28, anchor: [0, 0.5], color: C.ink });
      if (ys.length < 2) {
        s.text('Too few sizes to plot.', { x: 765, y: 300, size: 28, color: C.muted });
        return {};
      }
      const xMax = ys.at(-1)[0];
      const yMax = Math.min(3, Math.max(1.4, ...ys.map(([, v]) => v))) * 1.12;
      const ax = s.axes({ x: 770, y: 300, width: 320, height: 330, range: [0, xMax, 0, yMax], step: niceStep(yMax, 3), names: [`\\log_{${st.bTex}} n`, null] });
      const interp = (x) => {
        if (x <= ys[0][0]) return ys[0][1];
        let i = 1;
        while (i < ys.length - 1 && ys[i][0] < x) i++;
        const [xa, ya] = ys[i - 1];
        const [xb, yb] = ys[i];
        return ya + ((yb - ya) * (x - xa)) / (xb - xa || 1);
      };
      ax.graph(() => 1, { domain: [0, xMax], color: C.muted, width: 2, dash: true });
      const gr = ax.graph(interp, { domain: [ys[0][0], xMax], color: C.blue, width: 4, n: Math.min(320, 4 * ys.length) });
      if (k >= ys[0][0] && k <= xMax) ax.marker(k, { graph: gr, color: C.orange });
      const flat = st.drift !== null && st.drift < 0.1;
      s.text(flat ? 'Levels off: the bound is tight.' : 'Keeps drifting: not this $\\Theta$.', { x: 600, y: 520, size: 28, anchor: [0, 0.5], color: flat ? C.green : C.red });
      s.text(`up to $n = ${st.bTex}^{${xMax}}$`, { x: 600, y: 566, size: 28, anchor: [0, 0.5], color: C.muted });
      return {};
    });
  }

  function report(st) {
    const { r, aTex, bTex, fTex, cTex, cDec } = st;
    const rows = [];
    const lhs = `${aTex === '1' ? '' : `${aTex}\\,`}T\\!\\left(\\frac{n}{${bTex}}\\right) + ${fTex}`;
    rows.push({ label: 'T(n)', value: lhs });
    rows.push({ label: `n^{\\log_{${bTex}} ${aTex}}`, value: `n^{${cTex}}${cDec ? ` \\approx n^{${cDec}}` : ''}`, note: 'the total cost of the leaves' });

    const g = r.g;
    const fClass = g.kind === 'super' ? '\\text{faster than every power of } n' : g.clean ? `\\Theta\\!\\left(${powTex(g)}\\right)` : `\\approx n^{${decTex(g.k, 4)}} \\cdot (\\text{not a power of } \\log n)`;
    rows.push({ label: 'f(n)', value: fClass, note: `read off $f$ for $n$ up to $e^{${g.tmax}}$` });

    if (r.case) rows.push({ label: '\\text{Master theorem}', value: `\\text{case } ${r.case}`, tone: 'ok', note: st.levelPattern });
    else rows.push({ label: '\\text{Master theorem}', value: '\\text{does not apply}', tone: 'bad' });
    rows.push({ text: reason(st), tone: r.case ? null : 'warn' });

    if (r.regularity) {
      rows.push({
        label: `${aTex === '1' ? '' : aTex}\\,f(n/${bTex}) \\le c\\,f(n)`,
        value: `c \\approx ${decTex(r.regularity.c, 3)}`,
        note: r.regularity.holds ? 'the largest ratio for large $n$; below 1, so regularity holds' : 'the ratio reaches 1 or more, so regularity fails',
        tone: r.regularity.holds ? 'ok' : 'bad',
      });
    }

    if (r.case) {
      const value = r.theta.f ? `\\Theta\\!\\left(${fTex}\\right)${g.kind === 'poly' && g.clean && powTex(g) !== fTex ? ` = \\Theta\\!\\left(${powTex(g)}\\right)` : ''}` : `\\Theta\\!\\left(${powTex(r.theta, cTex)}\\right)`;
      rows.push({ label: 'T(n)', value, big: true, note: cDec && !r.theta.f ? `$n^{${cTex}} \\approx n^{${cDec}}$` : null });
    } else if (r.beyond) {
      rows.push({ head: 'Beyond the master theorem' });
      rows.push({ label: 'T(n)', value: `\\Theta\\!\\left(${powTex(r.beyond, cTex)}\\right)`, big: true, note: 'by the Akra–Bazzi method, which covers every $f(n) = n^{\\log_b a}\\log^p n$' });
    }

    rows.push({ head: 'Recursion tree' });
    rows.push({ label: `T(${bTex}^{${st.k}})`, value: decTex(st.total, 6), note: `T(1) = 1; the sum of the level costs, ${st.levelPattern}` });
    results(page.results, rows);
  }

  function reason({ r, cTex, fTex }) {
    const g = r.g;
    const nc = `n^{${cTex}}`;
    if (r.case === 1) {
      const eps = r.c - g.k;
      return `$f(n) = O(n^{${cTex} - \\varepsilon})$ with $\\varepsilon \\approx ${decTex(eps, 3)}$: it grows polynomially slower than $${nc}$, so the number of leaves wins and $T(n) = \\Theta(${nc})$.`;
    }
    if (r.case === 2) {
      return `$f(n) = \\Theta(${powTex({ k: r.c, p: g.p }, cTex)})$ with log power $p = ${decTex(g.p, 3)} \\ge 0$: each of the $\\log_b n$ levels costs about $f(n)$, so the answer gains one factor of $\\log n$ and $T(n) = \\Theta(${powTex(r.theta, cTex)})$.`;
    }
    if (r.case === 3) {
      const grows = g.kind === 'super' ? 'grows faster than every power of $n$' : `$= \\Omega(n^{${cTex} + \\varepsilon})$ with $\\varepsilon \\approx ${decTex(g.k - r.c, 3)}$`;
      return `$f(n)$ ${grows}, and $a f(n/b) \\le c f(n)$ with $c \\approx ${decTex(r.regularity.c, 3)} < 1$: the level costs shrink geometrically going down, so the root's $f(n)$ dominates and $T(n) = \\Theta(${fTex})$.`;
    }
    if (r.why === 'gap') {
      return `$f(n) = \\Theta(${powTex({ k: r.c, p: g.p }, cTex)})$ is smaller than $${nc}$, but not by any power $n^{\\varepsilon}$, and its log power is negative: it falls in the gap between cases 1 and 2, so the master theorem does not apply.`;
    }
    if (r.why === 'regularity') {
      return `$f(n)$ grows faster than $${nc}$, but $a f(n/b) / f(n)$ reaches $${decTex(r.regularity.c, 3)} \\ge 1$ for large $n$: the regularity condition fails, so case 3 does not apply.`;
    }
    return `$f(n)$ is about $${nc}$ but does not settle into the form $n^{k}\\log^{p} n$ (a $\\log\\log n$ factor or an oscillation, say), so none of the three cases can be checked.`;
  }

  return () => fig.destroy();
}
