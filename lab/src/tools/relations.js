/**
 * Relations and functions on finite sets: a set (list or range) and a relation typed as pairs or as a rule in x and
 * y. Draws the relation as a directed graph (a Hasse diagram for orders, two columns for A → B) with its 0/1 matrix,
 * and reports the six properties with counterexamples, equivalence classes, the order structure, the closures, and
 * whether it is a function (injective, surjective, inverse).
 */
import { el, svg } from '../../../lectern/src/core/dom.js';
import { C } from '../../../lectern/src/core/stage.js';
import { inlineMath } from '../../../lectern/src/core/mobject.js';
import { Form, Figure, FieldError, results, explain, math } from '../ui.js';
import {
  RelError,
  parseSet,
  parsePairs,
  fromPairs,
  compileRule,
  fromRule,
  pairsOf,
  countOf,
  properties,
  reflexiveClosure,
  symmetricClosure,
  transitiveClosure,
  equivalenceClosure,
  classes,
  order,
  functionInfo,
  cycles,
  added,
} from '../math/relations.js';

const PRESETS = [
  { label: 'Divides', values: { sets: 'one', how: 'rule', A: '1..12', rule: 'x | y', view: 'R' } },
  { label: 'Congruence mod $n$', values: { sets: 'one', how: 'rule', A: '0..11', rule: 'x ≡ y (mod n)', view: 'R' }, ruleParams: { n: 3 } },
  { label: '$x \\le y$', values: { sets: 'one', how: 'rule', A: '1..6', rule: 'x <= y', view: 'R' } },
  { label: 'Same parity', values: { sets: 'one', how: 'rule', A: '1..8', rule: 'x mod 2 = y mod 2', view: 'R' } },
  { label: 'Neighbours (not transitive)', values: { sets: 'one', how: 'rule', A: '1..6', rule: 'abs(x - y) <= 1', view: 'R' } },
  { label: 'Proper divisor', values: { sets: 'one', how: 'rule', A: '1..12', rule: 'x | y and x < y', view: 'R' } },
  { label: '$f(x) = 2x \\bmod 7$', values: { sets: 'one', how: 'rule', A: '0..6', rule: 'y = 2x mod 7', view: 'R' } },
  { label: 'Listed pairs', values: { sets: 'one', how: 'pairs', A: 'a..e', pairs: '(a,b), (b,c), (c,a), (d,d), (d,e)', view: 'R' } },
  { label: '$x \\bmod 3$ on $A \\to B$', values: { sets: 'two', how: 'rule', A: '1..7', B: '0..2', rule: 'y = x mod 3' } },
  { label: '$y^2 = x$ (not a function)', values: { sets: 'two', how: 'rule', A: '0..9', B: '-3..3', rule: 'y^2 = x' } },
  { label: 'Squares (one-to-one)', values: { sets: 'two', how: 'rule', A: '0..4', B: '0..16', rule: 'y = x^2' } },
];

const PROPS = [
  ['reflexive', '$a \\mathrel{R} a$ for every $a$'],
  ['irreflexive', 'no $a \\mathrel{R} a$'],
  ['symmetric', '$a \\mathrel{R} b \\Rightarrow b \\mathrel{R} a$'],
  ['antisymmetric', '$a \\mathrel{R} b$ and $b \\mathrel{R} a \\Rightarrow a = b$'],
  ['asymmetric', '$a \\mathrel{R} b \\Rightarrow$ not $b \\mathrel{R} a$'],
  ['transitive', '$a \\mathrel{R} b$ and $b \\mathrel{R} c \\Rightarrow a \\mathrel{R} c$'],
];

const CLOSURES = [
  ['r', 'r(R) = R \\cup \\Delta_A', 'reflexive closure'],
  ['s', 's(R) = R \\cup R^{-1}', 'symmetric closure'],
  ['t', 't(R) = R^{+}', 'transitive closure (Warshall)'],
  ['e', 'e(R)', 'equivalence closure: $t(s(r(R)))$'],
];

/** TeX of one element: numbers as they are, one letter in italics, x1 → x_1, words upright. */
const texEl = (v) => (typeof v === 'number' ? String(v) : /^[A-Za-z]$/.test(v) ? v : /^[A-Za-z]\d+$/.test(v) ? `${v[0]}_{${v.slice(1)}}` : `\\mathrm{${v.replace(/_/g, '\\_')}}`);
const texList = (items, max) => items.slice(0, max).join(',\\ ') + (items.length > max ? ',\\ \\ldots' : '');
const texSet = (items, max = 14) => (items.length ? `\\{${texList(items, max)}\\}` : '\\varnothing');
const texPair = (a, b) => `(${a}, ${b})`;
const yes = (ok) => (ok ? '\\text{yes}' : '\\text{no}');

export function render(page) {
  const css = el('link', { rel: 'stylesheet', href: 'css/relations.css' });
  document.head.append(css);

  const form = new Form(page.controls, { onChange: update });
  const fig = new Figure(page.figure, { label: 'The relation as a directed graph' });
  const matrixHost = el('div', { class: 'rel-matrix' });
  page.figure.append(matrixHost);

  // parameters of the rule (other letters than x, y): whole-number sliders
  const paramHost = el('div', { class: 'lab-params', hidden: true }, el('p', { class: 'lab-form-head', text: 'Parameters' }));
  form.paramHost.after(paramHost);
  const params = new Map();
  let pending = {};

  form.section('Relation');
  form.presets('Presets', PRESETS.map((p) => ({ ...p, onPick: () => (pending = p.ruleParams ?? {}) })));
  form.choice('sets', { label: 'Between', options: [['one', 'one set $A$'], ['two', 'two sets $A \\to B$']], value: 'one' });
  textField('A', { label: 'Set $A$', value: '1..12', placeholder: '1, 2, 3 or 1..12 or a..e', preview: setPreview('A') });
  textField('B', { label: 'Set $B$', value: '0..2', placeholder: '0..2', preview: setPreview('B') });
  form.choice('how', { label: 'Given by', options: [['rule', 'a rule in $x, y$'], ['pairs', 'a list of pairs']], value: 'rule' });
  textField('rule', { label: '$x \\mathrel{R} y$ when', value: 'x | y', placeholder: 'x mod 3 = y mod 3', preview: (t) => math(compileRule(t).tex) });
  textField('pairs', { label: '$R$ as ordered pairs', value: '(1,2), (2,3)', placeholder: '(1,2), (2,3), (3,3)', preview: (t) => math(`|R| = ${parsePairs(t).length}`) });
  form.hint('Rules: $<\\ \\le\\ =\\ \\ne$ (or <= !=), x | y (divides), x mod 3 = y mod 3 or x ≡ y (mod 3), + − * / ^, and, or, not, abs gcd min max. Other letters become sliders.');

  form.section('Show');
  form.choice('view', { label: 'Draw', options: [['R', '$R$'], ['r', '$r(R)$'], ['s', '$s(R)$'], ['t', '$t(R)$'], ['e', '$e(R)$']], value: 'R' });
  form.toggle('hasse', { label: 'Draw orders as Hasse diagrams', value: true });

  explain(page.notes, [
    ['Reading the picture', 'An arrow $a \\to b$ means $a \\mathrel{R} b$; a double-headed line goes both ways and a small loop is $a \\mathrel{R} a$. In the matrix, row $a$ and column $b$ hold 1 when $a \\mathrel{R} b$. Pick a closure under Draw to see, dashed in orange, the pairs it has to add.'],
    ['Orders and classes', 'A partial order is drawn as its Hasse diagram: smaller elements lower, only the covering pairs (nothing strictly between), loops and implied arrows left out. An equivalence relation is drawn with each class kept together; the grey arcs mark the classes, which partition the set.'],
    ['Functions', 'A relation is a function $A \\to B$ when every $a$ has exactly one arrow out. One-to-one: no two arrows land on the same $b$. Onto: every $b$ is hit. On one set, a bijection splits into cycles; try $f(x) = 2x \\bmod 7$, then change 7 to 8.'],
  ]);

  let last = null;
  let lastHow = form.get('how');
  form.fire();

  return () => {
    fig.destroy();
    css.remove();
  };

  // ---------------------------------------------------------------- fields

  function textField(name, { label, value, placeholder, preview }) {
    const id = `rel-f-${name}`;
    const input = el('input', { class: 'lab-in', id, type: 'text', value, placeholder, spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', 'aria-describedby': `${id}-p` });
    const out = el('div', { class: 'lab-preview', id: `${id}-p`, 'aria-live': 'polite' });
    const box = el('div', { class: 'lab-field' }, el('label', { for: id, class: 'lab-label', html: inlineMath(label) }), input, out);
    const refresh = () => {
      try {
        out.innerHTML = preview(input.value);
        box.classList.remove('is-bad');
      } catch (err) {
        out.textContent = err.message;
        box.classList.add('is-bad');
      }
    };
    input.addEventListener('input', () => {
      refresh();
      form.later();
    });
    const f = {
      name,
      kind: 'text',
      box,
      input,
      get value() {
        return input.value;
      },
      set(v) {
        input.value = v;
        refresh();
      },
    };
    refresh();
    form.host.append(box);
    form.fields.set(name, f);
    return f;
  }

  function setPreview(name) {
    return (t) => math(`|${name}| = ${parseSet(t).length}`);
  }

  function syncParams(names) {
    for (const [k, p] of params) {
      if (!names.includes(k)) {
        p.row.remove();
        params.delete(k);
      }
    }
    for (const k of names) if (!params.has(k)) addParam(k);
    for (const [k, v] of Object.entries(pending)) params.get(k)?.set(v);
    pending = {};
    paramHost.hidden = !names.length;
  }

  function addParam(name) {
    const id = `rel-p-${name}`;
    const input = el('input', { type: 'range', class: 'lab-slider', id, min: 1, max: 12, step: 1, value: 3 });
    const out = el('output', { class: 'lab-slider-val', for: id });
    const p = {
      input,
      get value() {
        return Number(input.value);
      },
      set(v) {
        input.value = v;
        out.innerHTML = math(String(input.value));
      },
    };
    p.set(3);
    input.addEventListener('input', () => {
      out.innerHTML = math(input.value);
      form.soon();
    });
    p.row = el('div', { class: 'lab-field lab-slide' }, el('label', { for: id, class: 'lab-label', html: math(name) }), out, input);
    paramHost.append(p.row);
    params.set(name, p);
  }

  // ---------------------------------------------------------------- update

  function update() {
    const two = form.get('sets') === 'two';
    const how = form.get('how');
    form.show('B', two);
    form.show('rule', how === 'rule');
    form.show('pairs', how === 'pairs');
    form.show('view', !two);
    form.show('hasse', !two);
    if (how === 'pairs' && lastHow === 'rule' && last && countOf(last.M) <= 80) {
      form.set({ pairs: pairsOf(last.M).map(([i, j]) => `(${last.A[i]}, ${last.B[j]})`).join(', ') });
    }
    lastHow = how;
    let st;
    try {
      st = compute(two, how);
    } catch (err) {
      const known = err instanceof RelError || err instanceof FieldError;
      if (!known) console.error(err);
      results(page.results, [{ text: known ? err.message : `Can’t compute this: ${err.message}`, tone: 'bad' }]);
      return;
    }
    last = st;
    draw(st);
    matrix(st);
    report(st);
  }

  function compute(two, how) {
    const A = parseSet(form.get('A'));
    if (!A.length) throw new RelError('The set $A$ is empty: list some elements, like 1..6.');
    const B = two ? parseSet(form.get('B')) : A;
    if (!B.length) throw new RelError('The set $B$ is empty: list some elements, like 0..2.');
    let M;
    let rule = null;
    if (how === 'rule') {
      rule = compileRule(form.get('rule'));
      syncParams(rule.params);
      M = fromRule(rule, A, B, Object.fromEntries([...params].map(([k, p]) => [k, p.value])));
    } else {
      syncParams([]);
      M = fromPairs(parsePairs(form.get('pairs')), A, B);
    }
    const F = functionInfo(M);
    if (two) return { two, A, B, M, V: M, add: [], F, rule };
    const P = properties(M);
    const eq = P.reflexive.holds && P.symmetric.holds && P.transitive.holds;
    const po = P.reflexive.holds && P.antisymmetric.holds && P.transitive.holds;
    const strict = P.irreflexive.holds && P.transitive.holds;
    const closures = { r: reflexiveClosure(M), s: symmetricClosure(M), t: transitiveClosure(M), e: equivalenceClosure(M) };
    const view = form.get('view');
    const V = view === 'R' ? M : closures[view];
    const VP = view === 'R' ? P : properties(V);
    const Veq = VP.reflexive.holds && VP.symmetric.holds && VP.transitive.holds;
    return {
      two,
      A,
      B,
      M,
      V,
      view,
      add: view === 'R' ? [] : added(M, V),
      F,
      rule,
      P,
      eq,
      po,
      strict,
      closures,
      ord: po || strict ? order(M) : null,
      cls: eq ? classes(M) : null,
      vcls: Veq ? classes(V) : null,
    };
  }

  // ---------------------------------------------------------------- figure

  function draw(st) {
    // a Hasse diagram needs room for its levels (46 px apart); a long chain is drawn on the ring instead
    const hasse = !st.two && st.view === 'R' && st.ord && !st.eq && form.get('hasse') && Math.max(...st.ord.rank) * 46 <= 442;
    fig.build((s) => {
      const g = svg('g');
      let layout;
      if (st.two) layout = bipartite(st);
      else if (hasse) layout = hasseLayout(st);
      else layout = circleLayout(st);
      const { pos, r, edges, loops, caption, extra } = layout;
      const many = edges.length > 40;
      const ink = many ? C.muted : C.ink;
      for (const e of edges) drawEdge(g, pos[e.from], pos[e.to], { r, bend: e.bend ?? 0, heads: e.heads, added: e.added, ink, width: e.width });
      for (const l of loops) drawLoop(g, pos[l.node], l.dir, r, l.added, ink);
      extra?.(g);
      pos.forEach((p) => g.append(svg('circle', { cx: p.x, cy: p.y, r, style: { fill: C.bg, stroke: p.bad ? C.red : p.missed ? C.muted : C.ink, strokeWidth: p.bad ? 3.5 : 2.5, strokeDasharray: p.missed ? '6 5' : null } })));
      s.svgMob(g);
      pos.forEach((p) => s.tex(p.tex, { x: p.x, y: p.y, size: 28, display: false, color: p.missed ? C.muted : C.ink }));
      for (const c of caption) if (c.text) s.text(c.text, { x: c.x, y: c.y, size: 28, color: C.muted, anchor: c.anchor ?? [0, 0.5] });
      return {};
    });
  }

  function edgesOf(V, add) {
    const n = V.length;
    const extra = new Set(add.map(([i, j]) => i * n + j));
    const edges = [];
    const loops = [];
    for (let i = 0; i < n; i++) {
      if (V[i][i]) loops.push({ node: i, added: extra.has(i * n + i) });
      for (let j = i + 1; j < n; j++) {
        const [a, b] = [V[i][j], V[j][i]];
        const [sa, sb] = [extra.has(i * n + j), extra.has(j * n + i)];
        if (a && b && sa === sb) edges.push({ from: i, to: j, heads: 'both', added: sa });
        else if (a && b) {
          edges.push({ from: i, to: j, heads: 'end', added: sa, bend: 1 });
          edges.push({ from: j, to: i, heads: 'end', added: sb, bend: 1 });
        } else if (a) edges.push({ from: i, to: j, heads: 'end', added: sa });
        else if (b) edges.push({ from: j, to: i, heads: 'end', added: sb });
      }
    }
    // dashed additions on top
    edges.sort((e, f) => Number(e.added) - Number(f.added));
    return { edges, loops };
  }

  function circleLayout(st) {
    const { A, V, add, vcls } = st;
    const n = A.length;
    const seq = vcls ? vcls.flat() : A.map((_, i) => i);
    const big = n > 8;
    const [rx, ry] = n === 1 ? [0, 0] : big ? [360, 200] : [200, 190];
    const cx = 480;
    const cy = 316;
    const r = n <= 12 ? 27 : n <= 20 ? 24 : 21;
    const pos = new Array(n);
    const angle = (k) => -Math.PI / 2 + (2 * Math.PI * k) / n;
    seq.forEach((i, k) => {
      const t = angle(k);
      pos[i] = { x: cx + rx * Math.cos(t), y: cy + ry * Math.sin(t), tex: texEl(A[i]), t };
    });
    const { edges, loops } = edgesOf(V, add);
    for (const l of loops) {
      const p = pos[l.node];
      const d = n === 1 ? [0, -1] : [Math.cos(p.t) / (rx || 1), Math.sin(p.t) / (ry || 1)];
      const L = Math.hypot(...d) || 1;
      l.dir = [d[0] / L, d[1] / L];
    }
    const caption = [{ text: captionOf(st), x: 24, y: 30 }];
    const extra =
      vcls && n > 1
        ? (g) => {
            // an arc outside the ring for each class
            const out = r + 30;
            const half = Math.PI / n;
            let k = 0;
            for (const c of vcls) {
              const t0 = angle(k) - half * 0.7;
              const t1 = angle(k + c.length - 1) + half * 0.7;
              k += c.length;
              const steps = Math.max(6, Math.ceil(((t1 - t0) * 40) / Math.PI));
              const pts = [];
              for (let q = 0; q <= steps; q++) {
                const t = t0 + ((t1 - t0) * q) / steps;
                pts.push(`${(cx + (rx + out) * Math.cos(t)).toFixed(1)},${(cy + (ry + out) * Math.sin(t)).toFixed(1)}`);
              }
              g.append(svg('polyline', { points: pts.join(' '), style: { fill: 'none', stroke: C.muted, strokeWidth: 3, strokeLinecap: 'round', opacity: 0.7 } }));
            }
          }
        : null;
    return { pos, r, edges, loops, caption, extra };
  }

  function hasseLayout(st) {
    const { A, ord } = st;
    const n = A.length;
    const L = Math.max(...ord.rank) + 1;
    const levels = Array.from({ length: L }, () => []);
    ord.rank.forEach((k, i) => levels[k].push(i));
    const down = Array.from({ length: n }, () => []);
    const up = Array.from({ length: n }, () => []);
    for (const [i, j] of ord.covers) {
      down[j].push(i);
      up[i].push(j);
    }
    const top = 104;
    const bottom = 546;
    const pos = new Array(n);
    const widest = Math.max(...levels.map((l) => l.length));
    const gap = Math.min(150, 880 / widest);
    const place = (k) => {
      const lv = levels[k];
      lv.forEach((i, q) => {
        pos[i] = { x: 480 + (q - (lv.length - 1) / 2) * gap, y: L === 1 ? 325 : bottom - (k * (bottom - top)) / (L - 1), tex: texEl(A[i]) };
      });
    };
    const mean = (list, i) => (list.length ? list.reduce((s, j) => s + pos[j].x, 0) / list.length : pos[i]?.x ?? 0);
    place(0);
    for (let k = 1; k < L; k++) {
      levels[k].sort((a, b) => mean(down[a], a) - mean(down[b], b) || a - b);
      place(k);
    }
    for (let k = L - 2; k >= 0; k--) {
      levels[k].sort((a, b) => mean(up[a], a) - mean(up[b], b) || a - b);
      place(k);
    }
    const r = Math.max(19, Math.min(27, gap * 0.38, L > 1 ? (bottom - top) / (L - 1) / 2 - 3 : 27));
    const edges = ord.covers.map(([i, j]) => ({ from: i, to: j, heads: 'none', width: 3 }));
    return { pos, r, edges, loops: [], caption: [{ text: `Hasse diagram of a ${ord.strict ? 'strict ' : ''}${ord.total ? 'total' : 'partial'} order`, x: 24, y: 34 }] };
  }

  function bipartite(st) {
    const { A, B, M, F } = st;
    const per = 9;
    const column = (list, side) => {
      const cols = Math.ceil(list.length / per);
      return list.map((_, k) => {
        const c = Math.floor(k / per);
        const inCol = Math.min(per, list.length - c * per);
        const q = k - c * per;
        const gap = Math.min(64, 440 / Math.max(1, inCol - 1));
        const x = side < 0 ? 300 - (cols - 1 - c) * 70 : 660 + c * 70;
        return { x, y: 330 + (q - (inCol - 1) / 2) * gap };
      });
    };
    const pa = column(A, -1).map((p, i) => ({ ...p, tex: texEl(A[i]), bad: F.noImage.includes(i) || F.multi.some((m) => m[0] === i) }));
    const pb = column(B, 1).map((p, j) => ({ ...p, tex: texEl(B[j]), missed: F.isFunction && F.missed.includes(j) }));
    const n = A.length;
    const edges = pairsOf(M).map(([i, j]) => ({ from: i, to: n + j, heads: 'end' }));
    const r = Math.max(A.length, B.length) > 7 ? 22 : 26;
    const xa = Math.min(...pa.map((p) => p.x));
    const xb = Math.max(...pb.map((p) => p.x));
    return {
      pos: [...pa, ...pb],
      r,
      edges,
      loops: [],
      caption: [
        { text: '$A$', x: xa, y: 34, anchor: [0.5, 0.5] },
        { text: '$B$', x: xb, y: 34, anchor: [0.5, 0.5] },
      ],
    };
  }

  function captionOf(st) {
    const name = { R: '$R$', r: 'reflexive closure $r(R)$', s: 'symmetric closure $s(R)$', t: 'transitive closure $t(R)$', e: 'equivalence closure $e(R)$' }[st.view];
    if (st.view !== 'R') return st.add.length ? `${name}: ${st.add.length} pair${st.add.length > 1 ? 's' : ''} added` : `${name}: nothing to add`;
    if (st.eq) return `Equivalence relation, ${st.cls.length} class${st.cls.length > 1 ? 'es' : ''}`;
    if (st.F.isFunction && st.F.bijective) return 'A bijection: it splits into cycles';
    return '';
  }

  function drawEdge(g, p, q, { r, bend, heads, added: isAdded, ink, width }) {
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const L = Math.hypot(dx, dy) || 1;
    const off = bend * Math.min(34, 0.18 * L);
    const c = { x: (p.x + q.x) / 2 - (dy / L) * off, y: (p.y + q.y) / 2 + (dx / L) * off };
    const toward = (a, b, d) => {
      const ux = b.x - a.x;
      const uy = b.y - a.y;
      const l = Math.hypot(ux, uy) || 1;
      return { x: a.x + (ux / l) * d, y: a.y + (uy / l) * d, ux: ux / l, uy: uy / l };
    };
    const head = 15;
    const a = toward(p, c, r + 3);
    const b = toward(q, c, r + 3);
    const a2 = heads === 'both' ? toward(p, c, r + 3 + head * 0.8) : a;
    const b2 = heads !== 'none' ? toward(q, c, r + 3 + head * 0.8) : b;
    const color = isAdded ? C.orange : ink;
    const d = bend ? `M${a2.x.toFixed(1)},${a2.y.toFixed(1)} Q${c.x.toFixed(1)},${c.y.toFixed(1)} ${b2.x.toFixed(1)},${b2.y.toFixed(1)}` : `M${a2.x.toFixed(1)},${a2.y.toFixed(1)} L${b2.x.toFixed(1)},${b2.y.toFixed(1)}`;
    g.append(svg('path', { d, style: { fill: 'none', stroke: color, strokeWidth: width ?? (isAdded ? 3 : 2.5), strokeDasharray: isAdded ? '8 6' : null, strokeLinecap: 'round' } }));
    const tip = (t) => {
      // t: point on the node rim, (ux, uy) pointing from the tip back toward the curve
      const bx = t.x + t.ux * head;
      const by = t.y + t.uy * head;
      const hw = head * 0.45;
      g.append(svg('polygon', { points: `${t.x.toFixed(1)},${t.y.toFixed(1)} ${(bx - t.uy * hw).toFixed(1)},${(by + t.ux * hw).toFixed(1)} ${(bx + t.uy * hw).toFixed(1)},${(by - t.ux * hw).toFixed(1)}`, style: { fill: color } }));
    };
    if (heads !== 'none') tip(b);
    if (heads === 'both') tip(a);
  }

  function drawLoop(g, p, [ux, uy], r, isAdded, ink) {
    const lr = 15;
    const cx = p.x + ux * (r + lr - 5);
    const cy = p.y + uy * (r + lr - 5);
    g.append(svg('circle', { cx, cy, r: lr, style: { fill: 'none', stroke: isAdded ? C.orange : ink, strokeWidth: isAdded ? 3 : 2.5, strokeDasharray: isAdded ? '6 5' : null } }));
  }

  // ---------------------------------------------------------------- matrix

  function matrix(st) {
    const { A, B, V, M } = st;
    const head = (v) => el('th', { scope: 'col', html: typeof v === 'number' ? String(v) : math(texEl(v)) });
    const table = el(
      'table',
      { class: 'lab-table' },
      el('thead', {}, el('tr', {}, el('th', { class: 'rel-corner', html: math(st.view && st.view !== 'R' ? `${st.view}(R)` : 'R') }), ...B.map(head))),
      el(
        'tbody',
        {},
        ...A.map((a, i) =>
          el(
            'tr',
            {},
            el('th', { scope: 'row', html: typeof a === 'number' ? String(a) : math(texEl(a)) }),
            ...B.map((_, j) => {
              const on = V[i][j];
              const extra = on && !M[i][j];
              return el('td', { class: [on ? 'is-t' : 'is-f', extra && 'rel-add'], text: on ? '1' : '0' });
            }),
          ),
        ),
      ),
    );
    matrixHost.replaceChildren(
      el('p', { class: 'rel-matrix-head', html: inlineMath(`Matrix: row $a$, column $b$${st.add.length ? ', orange = added by the closure' : ''}`) }),
      el('div', { class: 'lab-table-wrap' }, table),
    );
  }

  // ---------------------------------------------------------------- results

  function report(st) {
    const { A, B, M, F } = st;
    const ta = (i) => texEl(A[i]);
    const tb = (j) => texEl(B[j]);
    const pairs = pairsOf(M);
    const rows = [];
    rows.push({ head: st.two ? 'The relation $R \\subseteq A \\times B$' : 'The relation $R \\subseteq A \\times A$' });
    rows.push({ label: 'R', value: texSet(pairs.map(([i, j]) => texPair(ta(i), tb(j))), 10), note: `$|R| = ${pairs.length}$ of $|A \\times B| = ${A.length * B.length}$ pairs` });

    if (st.two) {
      rows.push({ text: 'Reflexive, symmetric, transitive and the rest compare elements of one set with each other, so they need $B = A$.' });
    } else {
      rows.push({ head: 'Properties' });
      for (const [name, def] of PROPS) {
        const p = st.P[name];
        rows.push({ label: `\\text{${name}}`, value: yes(p.holds), tone: p.holds ? 'ok' : null, note: p.holds ? def : witnessText(name, p.witness, ta) });
      }
      if (st.eq) rows.push({ text: 'An equivalence relation (reflexive, symmetric, transitive): its classes partition $A$.', tone: 'ok' });
      else if (st.po) rows.push({ text: `A partial order (reflexive, antisymmetric, transitive)${st.ord.total ? ', and total: any two elements compare, so it is a chain' : ''}.`, tone: 'ok' });
      else if (st.strict) rows.push({ text: `A strict partial order (irreflexive and transitive, so also asymmetric)${st.ord.total ? ', and total' : ''}.`, tone: 'ok' });
      else rows.push({ text: 'Neither an equivalence relation nor an order. The closures below show the fewest pairs to add to get there.' });

      if (st.eq) {
        rows.push({ head: `Equivalence classes ($${st.cls.length}$)` });
        for (const c of st.cls.slice(0, 12)) rows.push({ label: `[${ta(c[0])}]`, value: texSet(c.map(ta), 16), note: `${c.length} element${c.length > 1 ? 's' : ''}` });
        if (st.cls.length > 12) rows.push({ text: `and ${st.cls.length - 12} more classes.` });
      }
      if (st.ord) {
        const O = st.ord;
        rows.push({ head: st.po ? 'Partial order' : 'Strict partial order' });
        rows.push({ label: '\\text{covers}', value: texSet(O.covers.map(([i, j]) => texPair(ta(i), ta(j))), 12), note: 'pairs $a < b$ with nothing strictly between: the lines of the Hasse diagram' });
        rows.push({ label: '\\text{minimal}', value: texSet(O.minimal.map(ta)), note: 'nothing below them' });
        rows.push({ label: '\\text{maximal}', value: texSet(O.maximal.map(ta)), note: 'nothing above them' });
        rows.push({ label: '\\text{least}', value: O.least === null ? '\\text{none}' : ta(O.least), note: O.least === null ? 'no element is below all the others' : 'below every other element' });
        rows.push({ label: '\\text{greatest}', value: O.greatest === null ? '\\text{none}' : ta(O.greatest), note: O.greatest === null ? 'no element is above all the others' : 'above every other element' });
      }

      rows.push({ head: 'Closures' });
      for (const [key, label, what] of CLOSURES) {
        const add = added(M, st.closures[key]);
        rows.push({
          label,
          value: add.length ? `+${add.length}\\ \\text{pair${add.length > 1 ? 's' : ''}}` : '\\text{nothing to add}',
          note: add.length ? `${what}: adds $${texList(add.map(([i, j]) => texPair(ta(i), ta(j))), 8)}$` : what,
        });
      }
    }

    rows.push({ head: st.two ? 'As a function $f: A \\to B$' : 'As a function $f: A \\to A$' });
    if (!F.isFunction) {
      const why = [];
      if (F.noImage.length) why.push(`$${texList(F.noImage.map(ta), 4)}$ ${F.noImage.length > 1 ? 'have' : 'has'} no image`);
      if (F.multi.length) {
        const [i, ...js] = F.multi[0];
        why.push(`$${ta(i)}$ has ${js.length} images ($${texList(js.map(tb), 4)}$)`);
      }
      rows.push({ text: `Not a function: ${why.join('; ')}. A function sends every element of $A$ to exactly one element.` });
    } else {
      rows.push({ label: 'f', value: texList(F.image.map((j, i) => `${ta(i)} \\mapsto ${tb(j)}`), 10) });
      const [c1, c2, cb] = F.collision ?? [];
      rows.push({ label: '\\text{one-to-one}', value: yes(F.injective), tone: F.injective ? 'ok' : null, note: F.injective ? 'no two elements share an image' : `$f(${ta(c1)}) = f(${ta(c2)}) = ${tb(cb)}$` });
      rows.push({ label: '\\text{onto}', value: yes(F.surjective), tone: F.surjective ? 'ok' : null, note: F.surjective ? `every element of $${st.two ? 'B' : 'A'}$ is hit` : `nothing maps to $${texList(F.missed.map(tb), 4)}$` });
      rows.push({ label: '\\text{bijective}', value: yes(F.bijective), tone: F.bijective ? 'ok' : null });
      if (F.inverse) {
        rows.push({ label: 'f^{-1}', value: texList(F.inverse.map(([j, i]) => `${tb(j)} \\mapsto ${ta(i)}`), 10), note: F.bijective ? 'reverse every arrow' : 'defined only on the image $f(A)$, since $f$ is not onto' });
      } else rows.push({ text: 'No inverse function: reversing the arrows would give an element two images.' });
      if (!st.two && F.bijective) {
        const cyc = cycles(F.image);
        rows.push({ label: '\\text{cycles}', value: cyc.map((c) => `(${c.map(ta).join('\\ ')})`).join(''), note: 'follow the arrows until they come back' });
      }
    }
    results(page.results, rows);
  }
}

function witnessText(name, w, t) {
  const [i, j, k] = w;
  switch (name) {
    case 'reflexive':
      return `fails: $(${t(i)}, ${t(i)}) \\notin R$`;
    case 'irreflexive':
      return `fails: $(${t(i)}, ${t(i)}) \\in R$`;
    case 'symmetric':
      return `fails: $(${t(i)}, ${t(j)}) \\in R$ but $(${t(j)}, ${t(i)}) \\notin R$`;
    case 'antisymmetric':
      return `fails: $(${t(i)}, ${t(j)})$ and $(${t(j)}, ${t(i)})$ are both in $R$`;
    case 'asymmetric':
      return i === j ? `fails: $(${t(i)}, ${t(i)}) \\in R$` : `fails: $(${t(i)}, ${t(j)})$ and $(${t(j)}, ${t(i)})$ are both in $R$`;
    case 'transitive':
      return `fails: $(${t(i)}, ${t(j)}), (${t(j)}, ${t(k)}) \\in R$ but $(${t(i)}, ${t(k)}) \\notin R$`;
  }
  return '';
}
