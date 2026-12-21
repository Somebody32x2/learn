// Logic and Discrete Mathematics (CSE 2400): the hub board's scenes for this private class (hub/scenes/README.md
// in the public hub repo documents the API; ../board.js and ../kit.js resolve to the public hub's copies).
import { prog, clamp, easeInOut, lerp } from '../board.js';
import { mark, line, link, circ, box, path, d } from '../kit.js';

/* ---------- 1. Pascal's triangle ---------- */
const ROWS = 8;
const PASCAL = (() => { const r = [[1]]; for (let n = 1; n < ROWS; n++) r.push(Array.from({ length: n + 1 }, (_, k) => (r[n - 1][k - 1] ?? 0) + (r[n - 1][k] ?? 0))); return r; })();
const BUILT = 0.6 + ROWS * 0.55;
const pickAt = (t) => (t < BUILT ? -1 : 1 + (Math.floor((t - BUILT) / 1.25) % 5)); // k = 1..5 in row 6
const pascal = {
  id: 'pascal',
  name: 'Pascal’s triangle, each entry the sum of two',
  tex: '\\tbinom{n}{k} = \\tbinom{n-1}{k-1} + \\tbinom{n-1}{k}',
  src: { lecture: 'binomial-identities' },
  dur: BUILT + 5 * 1.25 + 0.4,
  still: BUILT + 1.25 + 0.6,
  draw(g, t) {
    const P = (n, k) => [90 + (k - n / 2) * 17, 8 + n * 13];
    const pk = pickAt(t);
    for (let n = 0; n < ROWS; n++) {
      const p = prog(t, 0.6 + n * 0.55, 1.0 + n * 0.55);
      PASCAL[n].forEach((v, k) => {
        const [x, y] = P(n, k);
        const hot = n === 6 && k === pk, src = n === 5 && (k === pk - 1 || k === pk);
        if (n && p > 0) {
          if (k > 0) g.line(...P(n - 1, k - 1).map((c, i) => c + (i ? 4 : 3)), x - 3, y - 4, { c: hot ? 'c' : 'd', w: 2, p, a: hot ? 1 : 0.5 });
          if (k < n) g.line(...P(n - 1, k).map((c, i) => c + (i ? 4 : -3)), x + 3, y - 4, { c: hot ? 'c' : 'd', w: 2, p, a: hot ? 1 : 0.5 });
        }
        if (hot || src) g.circle(x, y, 5.6, { c: 'c', fill: hot ? 0.25 : 0 });
        g.text(String(v), x, y + 0.3, { size: 4.6, c: hot || src ? 'c' : 'w', p });
      });
    }
  },
  mark: (() => {
    const P = (n, k) => [30 + (k - n / 2) * 12, 5 + n * 8.5];
    const parts = [];
    for (let n = 0; n < 4; n++) for (let k = 0; k <= n; k++) {
      const hot = n === 3 && k === 1, src = n === 2 && k <= 1;
      parts.push(circ(...P(n, k), hot ? 3 : 1.8, hot ? 'dot' : src ? '' : 'wdot'));
    }
    parts.unshift(line([P(2, 0), P(3, 1)], 't'), line([P(2, 1), P(3, 1)], 't'));
    return mark(...parts);
  })(),
};

/* ---------- 2. pigeonhole: thirteen birthdays, twelve months ---------- */
const MONTHS = [...'JFMAMJJASOND']; // the months' narrow names (a date formatter costs more than the whole scene file)
const PEOPLE = Array.from({ length: 13 }, (_, i) => (5 * i + 3) % 12); // the first twelve all differ (5 is coprime to 12)
const dropAt = (t) => clamp(Math.floor((t - 1.2) / 0.55) + 1, 0, PEOPLE.length);
const pigeon = {
  id: 'pigeonhole',
  name: 'Thirteen birthdays in twelve months',
  tex: '\\text{some box holds} \\ge \\lceil n/k \\rceil',
  src: { lecture: 'pigeonhole' },
  dur: 1.2 + 13 * 0.55 + 2.4,
  still: 1.2 + 13 * 0.55 + 1.0,
  draw(g, t) {
    const bx = (m) => 22 + (m % 6) * 23, by = (m) => (m < 6 ? 16 : 62), bw = 20, bh = 32;
    const p = prog(t, 0, 1.0);
    const n = dropAt(t);
    const count = Array(12).fill(0);
    for (let i = 0; i < n; i++) count[PEOPLE[i]]++;
    for (let m = 0; m < 12; m++) {
      const full = count[m] > 1;
      g.rect(bx(m), by(m), bw, bh, { c: full ? 'c' : 'w', w: full ? 1 : 2, fill: full ? 0.15 : 0, p });
      g.text(MONTHS[m], bx(m) + bw / 2, by(m) + bh + 6, { size: 4, c: full ? 'c' : 'd', p, font: 'sans' });
    }
    const seen = Array(12).fill(0);
    for (let i = 0; i < n; i++) {
      const m = PEOPLE[i], j = seen[m]++;
      const s = easeInOut(clamp((t - 1.2 - i * 0.55) / 0.45, 0, 1));
      const tx = bx(m) + bw / 2 + (j ? 4 : count[m] > 1 ? -4 : 0), ty = by(m) + bh - 7 - j * 0;
      const x = lerp(170, tx, s), y = lerp(4, ty, s) - Math.sin(Math.PI * s) * 6;
      g.node(x, y, 3.4, { c: j ? 'c' : 'w', fill: 1 });
    }
  },
  mark: mark(
    box(4, 10, 15, 20, 't w', 1.5), box(22.5, 10, 15, 20, 'soft', 1.5), box(41, 10, 15, 20, 't w', 1.5),
    circ(11.5, 24, 2.4, 'wdot'), circ(27, 24, 2.4, 'dot'), circ(33, 24, 2.4, 'dot'), circ(48.5, 24, 2.4, 'wdot'),
  ),
};

/* ---------- 3. a relation as a matrix and as a digraph ---------- */
const SET = [1, 2, 3, 4, 6];
const REL = SET.flatMap((a) => SET.map((b) => [a, b])).filter(([a, b]) => b % a === 0);
const has = (a, b) => REL.some(([x, y]) => x === a && y === b);
const PROPS = {
  reflexive: SET.every((a) => has(a, a)),
  antisymmetric: REL.every(([a, b]) => a === b || !has(b, a)),
  transitive: REL.every(([a, b]) => REL.every(([c, e]) => c !== b || has(a, e))),
};
const relAt = (t) => clamp(Math.floor((t - 1.2) / 0.32) + 1, 0, REL.length);
const relation = {
  id: 'relation',
  name: '“Divides” as a matrix and as a graph',
  tex: 'a \\mid b \\iff b = ka',
  src: { lecture: 'orders' },
  dur: 1.2 + REL.length * 0.32 + 4.4,
  still: 1.2 + REL.length * 0.32 + 1.6,
  draw(g, t) {
    const p = prog(t, 0, 1.0);
    const mx = 26, my = 22, c = 11;
    SET.forEach((v, i) => {
      g.text(String(v), mx + i * c + c / 2, my - 6, { size: 4.2, c: 'd', p });
      g.text(String(v), mx - 6, my + i * c + c / 2, { size: 4.2, c: 'd', p });
    });
    g.rect(mx, my, SET.length * c, SET.length * c, { c: 'd', w: 2, p });
    const n = relAt(t);
    REL.slice(0, n).forEach(([a, b]) => {
      const i = SET.indexOf(a), j = SET.indexOf(b);
      g.rect(mx + j * c + 1.2, my + i * c + 1.2, c - 2.4, c - 2.4, { c: 'c', fill: 0.6, noStroke: true });
    });
    // the digraph: vertices on a circle, loops for a | a
    const C = [128, 56], R = 32;
    const pos = SET.map((_, i) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / SET.length; return [C[0] + R * Math.cos(a), C[1] + R * Math.sin(a)]; });
    REL.slice(0, n).forEach(([a, b]) => {
      const i = SET.indexOf(a), j = SET.indexOf(b);
      const [x1, y1] = pos[i];
      if (i === j) {
        const out = [x1 - C[0], y1 - C[1]].map((v) => v / R);
        g.circle(x1 + out[0] * 8, y1 + out[1] * 8, 4, { c: 'd', w: 2 });
        return;
      }
      const [x2, y2] = pos[j], L = Math.hypot(x2 - x1, y2 - y1);
      const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
      g.arrow(x1 + ux * 6, y1 + uy * 6, x2 - ux * 6.5, y2 - uy * 6.5, { c: 'c', w: 2, head: 4 });
    });
    SET.forEach((v, i) => { g.node(...pos[i], 5, { c: 'w', p }); g.text(String(v), pos[i][0], pos[i][1] + 0.3, { size: 4.4, p }); });
    const done = prog(t, 1.2 + REL.length * 0.32 + 0.2, 1.2 + REL.length * 0.32 + 0.8);
    const order = PROPS.reflexive && PROPS.antisymmetric && PROPS.transitive;
    g.text(order ? 'a partial order' : 'not a partial order', mx + (SET.length * c) / 2, my + SET.length * c + 12, { size: 4.6, c: 'c', p: done, font: 'sans' });
  },
  mark: (() => {
    const parts = [box(5, 3, 30, 30, 't w', 1)];
    const S = [1, 2, 3, 4];
    S.forEach((a, i) => S.forEach((b, j) => { if (b % a === 0) parts.push(box(6.8 + j * 7, 4.8 + i * 7, 5.4, 5.4, 'dot', 0.6)); }));
    parts.push(circ(46, 9, 3, 'w'), circ(53, 27, 3, 'w'), circ(41, 27, 3, 'w'));
    parts.push(link([46, 9], [53, 27], 3, ''), link([46, 9], [41, 27], 3, ''));
    return mark(...parts);
  })(),
};

/* ---------- 4. the house of Nikolaus in one stroke (an Euler path) ---------- */
const HV = { A: [62, 96], B: [118, 96], C: [62, 50], D: [118, 50], E: [90, 14] };
const HE = [['A', 'B'], ['A', 'C'], ['A', 'D'], ['B', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'E'], ['D', 'E']];
const DEG = Object.fromEntries(Object.keys(HV).map((v) => [v, HE.filter((e) => e.includes(v)).length]));
const ODD = Object.keys(DEG).filter((v) => DEG[v] % 2);
const EULER = (() => {
  // Hierholzer from an odd vertex
  const adj = Object.fromEntries(Object.keys(HV).map((v) => [v, []]));
  HE.forEach(([a, b], i) => { adj[a].push([b, i]); adj[b].push([a, i]); });
  const used = new Set(), stack = [ODD[0] ?? 'A'], out = [];
  while (stack.length) {
    const v = stack.at(-1), next = adj[v].find(([, i]) => !used.has(i));
    if (next) { used.add(next[1]); stack.push(next[0]); } else out.push(stack.pop());
  }
  return out.reverse();
})();
const ET = 0.75;
const eulerAt = (t) => clamp(Math.floor((t - 2.2) / ET) + 1, 0, EULER.length - 1);
const euler = {
  id: 'euler',
  name: 'An Euler path through every edge once',
  tex: '\\textstyle\\sum_v \\deg v = 2\\lvert E \\rvert',
  src: { lecture: 'euler-hamilton' },
  dur: 2.2 + (EULER.length - 1) * ET + 2.0,
  still: 2.2 + (EULER.length - 1) * ET + 1.0,
  draw(g, t) {
    const p = prog(t, 0, 1.0);
    for (const [a, b] of HE) g.line(...HV[a], ...HV[b], { c: 'd', w: 2, p });
    const k = eulerAt(t);
    for (let i = 0; i < k; i++) {
      const a = HV[EULER[i]], b = HV[EULER[i + 1]];
      const q = clamp((t - 2.2 - i * ET) / (ET * 0.8), 0, 1);
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
      const end = lerp(7, L - 7.5, q); // from rim to rim
      if (q > 0) g.arrow(a[0] + ux * 7, a[1] + uy * 7, a[0] + ux * end, a[1] + uy * end, { c: 'c', head: 5 });
      g.text(String(i + 1), (a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.09, (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.09, { size: 4, c: 'c', p: q });
    }
    const dp = prog(t, 0.9, 1.6);
    for (const v in HV) {
      const [x, y] = HV[v], odd = DEG[v] % 2;
      g.node(x, y, 6, { c: odd ? 'c' : 'w', fill: odd ? 0.25 : 0, p });
      g.text(v, x, y + 0.3, { size: 4.6, c: 'w', p, weight: 500 });
      const left = x < 90;
      g.text(`deg ${DEG[v]}`, x + (left ? -10 : 10), y, { size: 4, c: odd ? 'c' : 'd', p: dp, align: left ? 'right' : 'left' });
    }
  },
  mark: (() => {
    const P = { A: [18, 33], B: [42, 33], C: [18, 15], D: [42, 15], E: [30, 3] };
    const order = EULER.map((v) => P[v]);
    return mark(path(d(order)), circ(...P[EULER[0]], 2.2, 'wdot'), circ(...P[EULER.at(-1)], 2.2, 'wdot'));
  })(),
};

export default [pascal, pigeon, relation, euler];
