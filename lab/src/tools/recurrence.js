/**
 * Divide-and-conquer recurrences T(n) = a T(n/b) + f(n). The answer comes first: Θ of T(n) with the case of the
 * master theorem and, in words, why. Then the work: the critical exponent log_b a, how f grows (n^k log^p n, read off
 * f at huge n), the comparison that picks the case (1, 2 in its extended form for any log power p, 3 with its
 * regularity check, or "does not apply" when f wobbles, has a log log n factor, or fails regularity). The figure
 * draws the recursion tree's level costs for n = b^k and plots T(n), computed from the recurrence itself, divided by
 * the Θ bound, so a flat line confirms the answer.
 *
 * Published: a, b (numbers), f (the text typed for f(n)), case (1 | 2 | 3, null when the theorem does not apply),
 * sub ('a' | 'b' | 'c' for the extended case 2: p > −1, p = −1, p < −1; else null), extended (boolean: the answer
 * needs the extended case 2, f = Θ(n^c log^p n) with p < 0), applies (boolean), why (null | 'shape' | 'regularity'),
 * theta (TeX of the Θ class, "n\,\log n"; null when the theorem does not apply), thetaText (the same as plain text,
 * "n log n", "n^(log_2 3)"; for case 3 the text typed for f), thetaK, thetaP, thetaLogLog (n^thetaK log^thetaP n,
 * times log log n when thetaLogLog; null in case 3 and when the theorem does not apply), criticalExponent (log_b a),
 * criticalExponentTex ("\log_{2} 3", "2"), fK, fP (f ≈ n^fK log^fP n; null when f grows faster than every power or is
 * not of that form), regularityC (the largest a f(n/b) / f(n) for large n, or null), total (T(b^k) by the tree),
 * error (message when the input doesn't parse).
 */
import { el } from '../../../lectern/src/core/dom.js';
import { C, FILL } from '../../../lectern/src/core/stage.js';
import { Form, Figure, FieldError, results, explain, worked, legend, decTex } from '../ui.js';
import { classify, levels, series, bound, powTex, powText, expTex } from '../math/recurrence.js';
import { niceStep } from '../figs.js';

const PRESETS = [
  { label: 'Merge sort (case 2)', values: { a: '2', b: '2', f: 'n' } },
  { label: 'Karatsuba (case 1)', values: { a: '3', b: '2', f: 'n' } },
  { label: '$T(n/2) + n^2$ (case 3)', values: { a: '1', b: '2', f: 'n^2' } },
  { label: 'Binary search (case 2)', values: { a: '1', b: '2', f: '1' } },
  { label: 'Strassen (case 1)', values: { a: '7', b: '2', f: 'n^2' } },
  { label: 'Naive matrix product (case 1)', values: { a: '8', b: '2', f: 'n^2' } },
  { label: '$3T(n/4) + n\\log n$ (case 3)', values: { a: '3', b: '4', f: 'n log n' } },
  { label: '$2T(n/2) + n\\log n$ (case 2, $p = 1$)', values: { a: '2', b: '2', f: 'n log n' } },
  { label: '$4T(n/2) + n^2\\sqrt{\\log n}$ (case 2, $p = \\frac12$)', values: { a: '4', b: '2', f: 'n^2 sqrt(log n)' } },
  { label: '$2T(n/2) + n/\\log n$ (extended case 2)', values: { a: '2', b: '2', f: 'n/log n' } },
  { label: '$4T(n/4) + n\\ln\\ln n$ (no case fits)', values: { a: '4', b: '4', f: 'n ln(ln n)' } },
];

const VERDICT = {
  1: 'the leaves dominate',
  2: 'every level costs about the same',
  3: 'the root dominates',
};

/** n^c as TeX, without an exponent of 1. */
const ncTex = (cTex) => (cTex === '1' ? 'n' : cTex === '0' ? '1' : `n^{${cTex}}`);

export function render(page) {
  const form = new Form(page.controls, { onChange: update });
  const fig = new Figure(page.figure, { label: 'Recursion tree level costs and T(n) against its bound' });
  const how = el('div');
  page.results.after(how);

  form.section('The recurrence');
  form.hint('$T(n) = a\\,T(n/b) + f(n)$, with $T(1) = 1$: $a$ calls on inputs of size $n/b$, plus $f(n)$ work of its own.');
  form.presets('Presets', PRESETS);
  form.number('a', { label: '$a$, how many subproblems each call makes', value: '2' });
  form.number('b', { label: '$b$, how much smaller each subproblem is ($n \\to n/b$)', value: '2' });
  form.hint('$a \\ge 1$ and $b > 1$; fractions such as "3/2" work.');
  form.expr('f', { label: '$f(n)$, the work outside the recursive calls', value: 'n', vars: ['n'], reserved: ['a', 'b'] });
  form.hint('For example "n", "n^2", "n log n", "sqrt(n)", "1", "2^n". The base of $\\log$ only changes a constant. Other letters become sliders.');
  form.section('Recursion tree');
  form.slider('k', { label: 'Depth drawn: $n = b^k$', min: 1, max: 10, step: 1, value: 6, fmt: (x) => `k = ${x}` });

  explain(page.notes, [
    ['What you see', 'Left: the cost of each level of the recursion tree, $a^i f(n/b^i)$, with the biggest level in blue. Right: $T(n)$ from the recurrence itself divided by the answer; a line that levels off means the $\\Theta$ is right.'],
    ['Try', 'Start from **Merge sort** and change $a$ to $3$, then to $1$: the blue level moves from every level (case 2) to the leaves (case 1) to the root (case 3).'],
    ['Also try', 'Pick the preset $2T(n/2) + n/\\log n$: the basic theorem has a gap there, and the extended case 2 answers $\\Theta(n\\log\\log n)$. Then pick $4T(n/4) + n\\ln\\ln n$, which no case covers.'],
  ]);

  form.fire();

  function update() {
    let st;
    try {
      st = compute();
      draw(st);
    } catch (err) {
      if (!(err instanceof FieldError)) console.error(err);
      const msg = err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`;
      results(page.results, [{ text: msg, tone: 'bad' }]);
      how.replaceChildren();
      fig.build((s) => {
        s.text('Nothing to draw for these inputs.', { x: 480, y: 300, size: 30, color: C.muted });
      });
      page.publish({ error: msg });
      return;
    }
    report(st);
    publish(st);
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
    // what the plot compares T(n) with: the answer, else n^(log_b a)
    const theta = r.theta ?? { k: r.c, p: 0 };
    const gTex = r.theta?.f ? fTex : powTex(theta, cTex);
    return { a, b, f, aTex, bTex, fTex, fText: form.values().f, r, cTex, cDec, theta, gTex, k: form.get('k') };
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
    st.levelPattern = r.case === 2 && r.sub !== 'a' ? (r.sub === 'b' ? 'the level costs creep up toward the leaves' : 'the level costs grow toward the leaves fast enough that the leaves set the total') : r.case ? VERDICT[r.case] : lv[0].cost >= lv.at(-1).cost * 4 ? 'the root dominates' : lv.at(-1).cost >= lv[0].cost * 4 ? 'the leaves dominate' : 'the levels are comparable';
    st.total = total;
    st.lv = lv;
    st.top = top;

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
      const ax = s.axes({ x: 770, y: 290, width: 320, height: 320, range: [0, xMax, 0, yMax], step: niceStep(yMax, 3), names: [`\\log_{${st.bTex}} n`, null] });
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
      s.text(flat ? 'Levels off: $\\Theta$ is tight' : 'Keeps drifting: not this $\\Theta$', { x: 770, y: 520, size: 28, color: flat ? C.green : C.red });
      s.text(`up to $n = ${st.bTex}^{${xMax}}$`, { x: 770, y: 566, size: 28, color: C.muted });
      return {};
    });

    legend(page.figure, [
      { color: 'blue', mark: 'swatch', text: 'the costliest level of the tree' },
      { color: 'muted', mark: 'swatch', text: 'the other levels (dashed outline: the $a^k$ leaves, $1$ each)' },
      { color: 'blue', mark: 'line', text: `$T(n)$ from the recurrence, divided by $${st.gTex}$ and scaled to end at $1$` },
      { color: 'orange', mark: 'dot', text: `$n = b^{${k}}$, the size drawn on the left` },
    ]);
  }

  function answerTex({ r, fTex, cTex }) {
    const g = r.g;
    const same = (x, y) => x.replace(/\\,|\s/g, '') === y.replace(/\\,|\s/g, '');
    if (r.theta.f) return `\\Theta\\!\\left(${fTex}\\right)${g.kind === 'poly' && g.clean && !same(powTex(g), fTex) ? ` = \\Theta\\!\\left(${powTex(g)}\\right)` : ''}`;
    return `\\Theta\\!\\left(${powTex(r.theta, cTex)}\\right)`;
  }

  function report(st) {
    const { r, aTex, bTex, fTex, cTex, cDec } = st;
    const lhs = `${aTex === '1' ? '' : `${aTex}\\,`}T\\!\\left(\\frac{n}{${bTex}}\\right) + ${fTex}`;
    const rows = [];
    if (r.case) {
      const name = r.case === 2 && r.extended ? `extended case 2${r.sub}` : `case ${r.case}`;
      rows.push({ label: 'T(n)', value: answerTex(st), big: true, tone: 'ok', note: `master theorem, ${name}: ${st.levelPattern}${cDec && !r.theta.f ? `; $n^{${cTex}} \\approx n^{${cDec}}$` : ''}` });
    } else {
      rows.push({ label: 'T(n)', value: '\\text{master theorem does not apply}', big: true, tone: 'bad', note: r.why === 'regularity' ? 'the regularity condition of case 3 fails' : '$f(n)$ is not of the form $n^k\\log^p n$' });
    }
    rows.push({ text: reason(st), tone: r.case ? null : 'warn' });
    rows.push({
      group: 'The recursion tree drawn above',
      rows: [
        { label: 'T(n)', value: lhs },
        { label: `T(${bTex}^{${st.k}})`, value: decTex(st.total, 6), note: `$T(1) = 1$; the sum of the ${st.lv.length} level costs` },
        { label: '\\text{biggest level}', value: `i = ${st.top}`, note: st.levelPattern },
      ],
    });
    results(page.results, rows);

    const g = r.g;
    const nc = ncTex(cTex);
    const fClass = g.kind === 'super' ? `$f(n)$ grows faster than every power of $n$` : g.clean ? `$f(n) = \\Theta(${powTex(g)})$: $k = ${decTex(g.k, 4)}$, log power $p = ${decTex(g.p, 3)}$` : `$f(n) \\approx n^{${decTex(g.k, 4)}}$ times a factor that is not a power of $\\log n$`;
    const cmp = r.case === 1 ? `$k < ${cTex}$: $f$ is polynomially smaller than $${nc}$` : r.case === 3 || r.why === 'regularity' ? `$f$ is polynomially bigger than $${nc}$` : `$k = ${cTex}$: $f$ has the same power of $n$ as $${nc}$, so its log factor decides`;
    worked(how, [
      { title: `The critical exponent: $c = \\log_b a = \\log_{${bTex}} ${aTex}${cTex === `\\log_{${bTex}} ${aTex}` ? '' : ` = ${cTex}`}${cDec ? ` \\approx ${cDec}` : ''}$`, text: `$${nc}$ is the number of leaves of the tree: their total cost.` },
      { title: 'How fast $f$ grows', text: `${fClass} (read off $f$ for $n$ up to $e^{${g.tmax}}$).` },
      { title: 'Compare $f(n)$ with $n^c$', text: `${cmp}.` },
      r.regularity && {
        title: 'Regularity: $a\\,f(n/b) \\le c\\,f(n)$ for some $c < 1$',
        tex: `\\max_{\\text{large } n} \\frac{${aTex === '1' ? '' : aTex}\\,f(n/${bTex})}{f(n)} \\approx ${decTex(r.regularity.c, 3)}`,
        text: r.regularity.holds ? 'Below 1, so the level costs shrink geometrically going down the tree.' : 'It reaches 1 or more, so case 3 cannot be used.',
        tone: r.regularity.holds ? 'ok' : undefined,
      },
      r.case
        ? { title: `So, ${r.case === 2 && r.extended ? `extended case 2${r.sub}` : `case ${r.case}`}`, tex: `T(n) = ${answerTex(st)}`, tone: 'ok' }
        : { title: 'So no case of the master theorem applies', text: r.why === 'shape' ? 'A recursion-tree sum or the Akra–Bazzi method is needed; the plot compares $T(n)$ with $n^c$ instead.' : 'The plot compares $T(n)$ with $n^c$ instead.' },
    ]);
  }

  function reason({ r, cTex, fTex }) {
    const g = r.g;
    const nc = ncTex(cTex);
    if (r.case === 1) {
      const eps = r.c - g.k;
      return `$f(n) = O(n^{${cTex} - \\varepsilon})$ with $\\varepsilon \\approx ${decTex(eps, 3)}$: it grows polynomially slower than $${nc}$, so the leaves win and $T(n) = \\Theta(${nc})$.`;
    }
    if (r.case === 2) {
      const fT = `$f(n) = \\Theta(${powTex({ k: r.c, p: g.p }, cTex)})$`;
      if (r.sub === 'a') return `${fT}, log power $p = ${decTex(g.p, 3)} > -1$: each of the $\\log_b n$ levels costs about $f(n)$, so the answer gains one factor of $\\log n$${r.extended ? ' (with $p < 0$ this is the extended case 2: the basic theorem only allows $p \\ge 0$)' : ''}.`;
      if (r.sub === 'b') return `${fT}, log power $p = -1$: level $i$ from the bottom costs about $${nc}/i$, and $\\sum 1/i$ over $\\log n$ levels is $\\log\\log n$. The basic theorem leaves this in the gap between cases 1 and 2; the extended case 2 covers it.`;
      return `${fT}, log power $p = ${decTex(g.p, 3)} < -1$: the level costs $${nc}/i^{${decTex(-g.p, 3)}}$ add up to a constant times $${nc}$, so the leaves set the answer. The basic theorem leaves this in the gap; the extended case 2 covers it.`;
    }
    if (r.case === 3) {
      const grows = g.kind === 'super' ? 'grows faster than every power of $n$' : `$= \\Omega(n^{${cTex} + \\varepsilon})$ with $\\varepsilon \\approx ${decTex(g.k - r.c, 3)}$`;
      return `$f(n)$ ${grows}, and regularity holds with $c \\approx ${decTex(r.regularity.c, 3)} < 1$: the root's $f(n)$ dominates, so $T(n) = \\Theta(${fTex})$.`;
    }
    if (r.why === 'regularity') {
      return `$f(n)$ grows faster than $${nc}$, but $a f(n/b) / f(n)$ reaches $${decTex(r.regularity.c, 3)} \\ge 1$ for large $n$: the regularity condition fails, so case 3 does not apply.`;
    }
    return `$f(n)$ is about $${nc}$ but does not settle into the form $n^{k}\\log^{p} n$ (a $\\log\\log n$ factor or an oscillation, say), so none of the cases can be checked, not even the extended ones.`;
  }

  function publish(st) {
    const { r, a, b } = st;
    const g = r.g;
    const plain = r.case && !r.theta.f;
    page.publish({
      a,
      b,
      f: st.fText,
      case: r.case,
      sub: r.sub,
      extended: r.extended,
      applies: r.case !== null,
      why: r.why,
      theta: r.case ? (r.theta.f ? st.fTex : powTex(r.theta, st.cTex)) : null,
      thetaText: r.case ? (r.theta.f ? st.fText : powText(r.theta, a, b)) : null,
      thetaK: plain ? r.theta.k : null,
      thetaP: plain ? r.theta.p : null,
      thetaLogLog: plain ? Boolean(r.theta.loglog) : null,
      criticalExponent: r.c,
      criticalExponentTex: st.cTex,
      fK: g.kind === 'poly' && g.clean ? g.k : null,
      fP: g.kind === 'poly' && g.clean ? g.p : null,
      regularityC: r.regularity ? r.regularity.c : null,
      total: st.total,
    });
  }

  return () => fig.destroy();
}
