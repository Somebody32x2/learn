import { prog, lerp, clamp, easeInOut } from '../board.js';
import { mark, line, link, circ, box, arrow, fmt } from '../kit.js';

/* ---------- 1. AVL: the right-left case fixed by restructure(x) ---------- */
const SUBH = { T0: 2, T1: 1, T2: 2, T3: 2 }; // subtree heights
const BEFORE = { z: ['T0', 'y'], y: ['x', 'T3'], x: ['T1', 'T2'] };
const AFTER = { x: ['z', 'y'], z: ['T0', 'T1'], y: ['T2', 'T3'] };
const KEY = { z: 44, y: 62, x: 50 };
function heights(shape) {
  const h = (n) => (n in SUBH ? SUBH[n] : 1 + Math.max(h(shape[n][0]), h(shape[n][1])));
  const bf = {};
  for (const n in shape) bf[n] = h(shape[n][0]) - h(shape[n][1]);
  return { h, bf };
}
const HB = heights(BEFORE), HA = heights(AFTER);
const POS_B = { z: [70, 14], T0: [40, 44], y: [112, 38], x: [92, 62], T3: [138, 66], T1: [74, 90], T2: [110, 90] };
const POS_A = { x: [90, 14], z: [54, 40], y: [126, 40], T0: [34, 70], T1: [72, 70], T2: [108, 70], T3: [146, 70] };
const rotS = (t) => easeInOut(clamp((t - 4.2) / 1.6, 0, 1));
const avl = {
  id: 'avl',
  name: 'An AVL double rotation',
  tex: '\\text{bf}(v) = h(v_L) - h(v_R)',
  src: { topic: 'Trees & AVL rotations' },
  dur: 10.4,
  still: 8.8,
  draw(g, t) {
    const s = rotS(t);
    const P = (n) => [lerp(POS_B[n][0], POS_A[n][0], s), lerp(POS_B[n][1], POS_A[n][1], s) - Math.sin(Math.PI * s) * (n === 'x' ? 12 : 0)];
    const p = prog(t, 0, 1.2);
    for (const [shape, a] of [[BEFORE, 1 - clamp(s * 2, 0, 1)], [AFTER, clamp(s * 2 - 1, 0, 1)]]) {
      if (a <= 0) continue;
      for (const n in shape) for (const c of shape[n]) {
        const [x1, y1] = P(n), [x2, y2] = P(c);
        g.line(x1, y1 + 6, x2, y2 - (c in SUBH ? 0 : 6), { c: 'd', w: 2, a, p });
      }
    }
    for (const T in SUBH) {
      const [x, y] = P(T), h = 8 + SUBH[T] * 5;
      g.path([[x, y], [x + 9, y + h], [x - 9, y + h], [x, y]], { c: 'w', w: 2, p, fill: 0.06, fc: 'w' });
      g.text(T, x, y + h - 4, { size: 4, c: 'd', p });
    }
    const bf = s < 0.5 ? HB.bf : HA.bf;
    for (const n of ['z', 'y', 'x']) {
      const [x, y] = P(n);
      const bad = Math.abs(bf[n]) > 1;
      g.node(x, y, 6.5, { c: n === 'x' ? 'c' : 'w', fill: n === 'x' ? 0.25 : 0, p });
      g.text(String(KEY[n]), x, y + 0.3, { size: 4.4, c: n === 'x' ? 'c' : 'w', p });
      const q = s > 0 && s < 1 ? 0 : prog(t, s >= 1 ? 6.0 : 1.4, s >= 1 ? 6.5 : 2.0);
      g.text(`${bf[n] > 0 ? '+' : ''}${fmt(bf[n], 0)}`, x + 11, y - 5, { size: 4, c: bad ? 'c' : 'd', p: q, align: 'left' });
    }
    g.text(s < 1 ? 'restructure(50)' : 'balanced', 160, 100, { size: 4.4, c: 'c', p: prog(t, 2.6, 3.2), align: 'right' });
  },
  // before (a zig-zag z, y, x) and after (x on top), with x in the class's chalk both times
  mark: mark(
    link([7, 7], [19, 17], 3.6), link([19, 17], [11, 28], 3.6),
    circ(7, 7, 3.6, 'w'), circ(19, 17, 3.6, 'w'), circ(11, 28, 3.6, 'dot'),
    arrow(26, 18, 33, 18, 't', 3),
    link([47, 9], [39, 25], 3.6), link([47, 9], [55, 25], 3.6),
    circ(47, 9, 3.6, 'dot'), circ(39, 25, 3.6, 'w'), circ(55, 25, 3.6, 'w'),
  ),
};

/* ---------- 2. recursion trees for the three cases of the master theorem ---------- */
const MCASES = [
  { a: 4, b: 2, c: 1 },
  { a: 2, b: 2, c: 1 },
  { a: 2, b: 2, c: 2 },
].map((m) => {
  const crit = Math.log(m.a) / Math.log(m.b);
  const r = m.a / m.b ** m.c; // ratio of one level's total to the one above
  const fn = m.c === 1 ? 'n' : `n\u00b2`;
  const lvl = (dd) => { const q = r ** dd; return q === 1 ? fn : q > 1 ? `${q}${fn}` : `${fn}/${1 / q}`; };
  const theta = Math.abs(crit - m.c) < 1e-9 ? `\u0398(${fn} log n)` : crit > m.c ? `\u0398(n${crit === 2 ? '\u00b2' : '^' + fmt(crit)})` : `\u0398(${fn})`;
  return { ...m, r, lvl, theta, f: fn, which: crit > m.c ? 'leaves dominate' : crit < m.c ? 'root dominates' : 'every level ties' };
});
const mAt = (t) => clamp(Math.floor((t - 0.6) / 3.4), 0, 2);
const master = {
  id: 'master',
  name: 'Recursion trees, level by level',
  tex: 'T(n) = a\\,T(n/b) + f(n)',
  src: { topic: 'The master theorem' },
  dur: 11.2,
  still: 7.0,
  draw(g, t) {
    const k = mAt(t), m = MCASES[k], t0 = 0.6 + k * 3.4;
    const fade = k < 2 ? 1 - prog(t, t0 + 3.1, t0 + 3.4) : 1;
    g.text(`T(n) = ${m.a}T(n/${m.b}) + ${m.f}`, 58, 8, { size: 4.8, c: 'c', p: prog(t, t0, t0 + 0.4) * fade });
    const ys = [22, 44, 66];
    let prev = [58];
    ys.forEach((y, dd) => {
      const n = m.a ** dd, cur = Array.from({ length: n }, (_, i) => 6 + ((i + 0.5) / n) * 104);
      const p = prog(t, t0 + 0.3 + dd * 0.45, t0 + 0.8 + dd * 0.45) * fade;
      if (dd) cur.forEach((x, i) => g.line(prev[Math.floor(i / m.a)], ys[dd - 1] + 2.5, x, y - 2.5, { c: 'd', w: 2, p }));
      const r = Math.max(1.4, 5 - dd * 1.6);
      cur.forEach((x) => g.node(x, y, r, { c: 'w', fill: dd === 2 ? 1 : 0, p }));
      prev = cur;
      // the level's total, as a bar
      const len = (36 * m.r ** dd) / Math.max(1, m.r ** 2); // the widest of the three levels is 36 long
      g.rect(122, y - 4, len, 8, { c: 'c', fill: 0.3, w: 2, p });
      g.text(m.lvl(dd), 122 + len + 3, y, { size: 4.2, c: 'c', align: 'left', p });
    });
    g.text('\u22ee', 58, 80, { size: 5, c: 'd', p: prog(t, t0 + 1.6, t0 + 2.0) * fade });
    g.text(`${m.which}: ${m.theta}`, 90, 100, { size: 4.8, c: 'w', font: 'sans', p: prog(t, t0 + 2.0, t0 + 2.4) * fade });
  },
  mark: mark(
    link([13, 6], [6, 18], 3.2), link([13, 6], [20, 18], 3.2),
    circ(13, 6, 3.2, 'w'), circ(6, 18, 3.2, 'w'), circ(20, 18, 3.2, 'w'),
    ...[3, 8, 13, 18, 23].map((x) => circ(x, 30, 1.6, 'wdot')),
    ...[[6, 32], [18, 24], [30, 16]].map(([y, w]) => box(30, y - 3, w * 0.9, 6, 'soft', 1)),
  ),
};

/* ---------- 3. a min-heap: insert sifts up, removeMin sifts down ---------- */
const HEAP0 = [2, 4, 3, 8, 5, 7, 6, 11, 9];
const HEAP_STEPS = (() => {
  const out = [];
  let a = [...HEAP0];
  const push = (note, swap) => out.push({ a: [...a], note, swap });
  a.push(1); push('insert 1 at i = 9');
  let i = a.length - 1;
  while (i > 0 && a[(i - 1) >> 1] > a[i]) { const p = (i - 1) >> 1; const note = `up-heap: swap ${a[i]} \u2194 ${a[p]}`; [a[i], a[p]] = [a[p], a[i]]; push(note, [i, p]); i = p; }
  const min = a[0]; a[0] = a.pop(); push(`removeMin = ${min}; ${a[0]} to the root`);
  i = 0;
  for (;;) {
    const l = 2 * i + 1, r = l + 1;
    let m = i;
    if (l < a.length && a[l] < a[m]) m = l;
    if (r < a.length && a[r] < a[m]) m = r;
    if (m === i) break;
    const note = `down-heap: swap ${a[i]} \u2194 ${a[m]}`;
    [a[i], a[m]] = [a[m], a[i]]; push(note, [i, m]); i = m;
  }
  return out;
})();
const heapAt = (t) => { const u = t - 1.4; const k = clamp(Math.floor(u / 1.0), -1, HEAP_STEPS.length - 1); return { k, s: easeInOut(clamp(u - k * 1.0, 0, 0.6) / 0.6) }; };
const nodeXY = (i) => { const dd = Math.floor(Math.log2(i + 1)), j = i - (2 ** dd - 1), n = 2 ** dd; return [12 + ((j + 0.5) / n) * 156, 10 + dd * 19]; };
const heaps = {
  id: 'heap',
  name: 'A heap as a tree and as an array',
  tex: '\\text{parent}(i) = \\lfloor (i-1)/2 \\rfloor',
  src: { topic: 'Heaps' },
  dur: 10.8,
  still: 5.2,
  draw(g, t) {
    const { k, s } = heapAt(t);
    const st = k < 0 ? { a: HEAP0 } : HEAP_STEPS[k];
    const prev = k <= 0 ? { a: k < 0 ? HEAP0 : HEAP_STEPS[0].a } : HEAP_STEPS[k - 1];
    const sw = st.swap;
    const p = prog(t, 0, 1.2);
    const n = st.a.length;
    for (let i = 1; i < Math.max(n, prev.a.length); i++) {
      const [x1, y1] = nodeXY((i - 1) >> 1), [x2, y2] = nodeXY(i);
      g.line(x1, y1 + 5, x2, y2 - 5, { c: 'd', w: 2, p, a: i < n ? 1 : 1 - s });
    }
    const cw = 14, ax = 90 - (10 * cw) / 2, ay = 92;
    const val = (i) => {
      // during a swap the two values glide between their places
      if (sw && (i === sw[0] || i === sw[1])) { const o = i === sw[0] ? sw[1] : sw[0]; return { v: st.a[i], from: o }; }
      return { v: st.a[i], from: i };
    };
    for (let i = 0; i < 10; i++) {
      g.rect(ax + i * cw, ay - 6, cw, 12, { c: 'd', w: 2, p });
      g.text(String(i), ax + i * cw + cw / 2, ay + 11, { size: 3.8, c: 'd', p });
    }
    for (let i = 0; i < n; i++) {
      const { v, from } = val(i);
      const hot = sw && (i === sw[0] || i === sw[1]);
      const [x1, y1] = nodeXY(from), [x2, y2] = nodeXY(i);
      const x = lerp(x1, x2, s), y = lerp(y1, y2, s);
      g.node(x2, y2, 5.5, { c: 'w', p });
      g.text(String(v), x, y + 0.3, { size: 4.4, c: hot || v === 1 ? 'c' : 'w', p });
      const ax1 = ax + from * cw + cw / 2, ax2 = ax + i * cw + cw / 2;
      g.text(String(v), lerp(ax1, ax2, s), ay + 0.3, { size: 4.4, c: hot || v === 1 ? 'c' : 'w', p });
    }
    if (sw) for (const i of sw) { const [x, y] = nodeXY(i); g.circle(x, y, 5.5, { c: 'c' }); g.rect(ax + i * cw + 1, ay - 5, cw - 2, 10, { c: 'c', w: 2 }); }
  },
  // the same three keys as a tree and as the first cells of its array
  mark: mark(
    link([30, 6], [20, 15], 3.4), link([30, 6], [40, 15], 3.4),
    circ(30, 6, 3.4, 'dot'), circ(20, 15, 3.4, 'w'), circ(40, 15, 3.4, 'w'),
    ...[0, 1, 2, 3, 4].map((i) => box(5 + i * 10, 23, 10, 9, i ? 't w' : 'soft', 1)),
  ),
};

/* ---------- 4. Dijkstra relaxing edges from the nearest settled vertex ---------- */
const V = { S: [14, 55], A: [56, 18], B: [56, 92], C: [108, 22], D: [112, 88], E: [164, 55] };
const E = [['S', 'A', 4], ['S', 'B', 1], ['B', 'A', 2], ['A', 'C', 5], ['B', 'D', 8], ['C', 'D', 2], ['C', 'E', 3], ['D', 'E', 1]];
const DIJ = (() => {
  const dist = Object.fromEntries(Object.keys(V).map((v) => [v, Infinity])), pred = {}, done = new Set(), ev = [];
  dist.S = 0;
  while (done.size < Object.keys(V).length) {
    const u = Object.keys(V).filter((v) => !done.has(v)).reduce((a, b) => (dist[b] < dist[a] ? b : a));
    done.add(u);
    ev.push({ type: 'pop', u, d: dist[u], dist: { ...dist }, pred: { ...pred }, done: new Set(done) });
    for (const [a, b, w] of E) {
      const v = a === u ? b : b === u ? a : null;
      if (!v || done.has(v)) continue;
      const old = dist[v], nw = dist[u] + w;
      if (nw < old) { dist[v] = nw; pred[v] = u; }
      ev.push({ type: 'relax', u, v, old, nw, better: nw < old, dist: { ...dist }, pred: { ...pred }, done: new Set(done) });
    }
  }
  return ev;
})();
const STEP = 0.62;
const dijAt = (t) => clamp(Math.floor((t - 1.4) / STEP), -1, DIJ.length - 1);
const num = (x) => (x === Infinity ? '\u221e' : String(x));
const dijkstra = {
  id: 'dijkstra',
  name: 'Dijkstra settling the nearest vertex',
  tex: 'd[v] \\leftarrow \\min(d[v],\\ d[u] + w(u,v))',
  src: { topic: 'Dijkstra\u2019s algorithm' },
  dur: 1.4 + DIJ.length * STEP + 2.0,
  still: 1.4 + DIJ.length * STEP + 0.6,
  draw(g, t) {
    const k = dijAt(t);
    const ev = k < 0 ? null : DIJ[k];
    const dist = ev ? ev.dist : { S: 0 }, pred = ev ? ev.pred : {}, done = ev ? ev.done : new Set();
    const p = prog(t, 0, 1.2);
    for (const [a, b, w] of E) {
      const tree = pred[b] === a || pred[a] === b;
      const live = ev && ev.type === 'relax' && ((ev.u === a && ev.v === b) || (ev.u === b && ev.v === a));
      const [x1, y1] = V[a], [x2, y2] = V[b];
      g.line(x1, y1, x2, y2, { c: tree || live ? 'c' : 'd', w: tree ? 1 : 2, p, a: live && !tree ? 1 : undefined });
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, L = Math.hypot(x2 - x1, y2 - y1);
      g.text(String(w), mx + ((y2 - y1) / L) * 5, my - ((x2 - x1) / L) * 5, { size: 4.2, c: live ? 'c' : 'd', p });
    }
    for (const v in V) {
      const [x, y] = V[v], settled = done.has(v);
      g.node(x, y, 6.5, { c: settled ? 'c' : 'w', fill: settled ? 0.9 : 0, p });
      g.text(v, x, y + 0.3, { size: 4.6, c: settled ? 'b' : 'w', p, weight: 500 });
      const above = y > 55 ? 11 : -11;
      g.text(num(dist[v] ?? Infinity), x, y + above, { size: 4.4, c: Number.isFinite(dist[v]) ? 'c' : 'd', p });
    }
  },
  mark: mark(
    line([[6, 18], [22, 6], [40, 8], [54, 22]]), line([[6, 18], [24, 30], [42, 28], [54, 22]], 't w'), line([[22, 6], [24, 30]], 't w'),
    circ(6, 18, 3.2, 'dot'), circ(22, 6, 3.2, 'dot'), circ(40, 8, 3.2, 'dot'), circ(54, 22, 3.2, 'dot'), circ(24, 30, 3.2, 'w'), circ(42, 28, 3.2, 'w'),
  ),
};

export default [avl, master, heaps, dijkstra];
