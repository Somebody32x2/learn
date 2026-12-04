import { prog, lerp, clamp, easeInOut } from '../board.js';
import { mark, line, circ, ell, arrow, box, poly, sub } from '../kit.js';

/* ---------- 1. Cantor's diagonal ---------- */
const ROWS = 6, COLS = 8;
// a fixed, irregular table of bits (a hash of the row and column), so the diagonal is not a pattern
const bit = (r, c) => { const s = Math.sin(r * 12.9898 + c * 78.233 + 1.7) * 43758.5453; return s - Math.floor(s) > 0.5 ? 1 : 0; };
const flip = (k) => 1 - bit(k, k);
const diagAt = (t) => clamp(Math.floor((t - 2.0) / 0.95), -1, ROWS);
const cantor = {
  id: 'diagonal',
  name: 'A sequence missing from every list',
  tex: 'd_n = 1 - s_n(n)',
  src: { lecture: 'uncountable' },
  dur: 10.6,
  still: 9.0,
  draw(g, t) {
    const X0 = 50, dx = 11, Y0 = 12, dy = 11;
    const X = (c) => X0 + c * dx, Y = (r) => Y0 + r * dy;
    for (let r = 0; r < ROWS; r++) {
      const p = prog(t, 0.1 + r * 0.22, 0.6 + r * 0.22);
      g.text(`s${sub(r + 1)}`, X0 - 16, Y(r), { size: 4.8, c: 'd', p });
      for (let c = 0; c < COLS; c++) g.text(String(bit(r, c)), X(c), Y(r), { size: 4.8, p });
      g.text('\u2026', X(COLS) + 2, Y(r), { size: 4.8, c: 'd', p });
    }
    const yd = Y(ROWS) + 8;
    g.line(X0 - 22, yd - 7, X(COLS) + 8, yd - 7, { c: 'd', w: 2, p: prog(t, 1.4, 2.0) });
    g.text('d', X0 - 16, yd, { size: 4.8, c: 'c', p: prog(t, 1.6, 2.0) });
    const k = diagAt(t);
    for (let i = 0; i <= Math.min(k, ROWS - 1); i++) {
      const p = prog(t, 2.0 + i * 0.95, 2.5 + i * 0.95);
      g.circle(X(i), Y(i), 4.2, { c: 'c', p });
      g.text(String(flip(i)), X(i), yd, { size: 4.8, c: 'c', p: prog(t, 2.4 + i * 0.95, 2.8 + i * 0.95) });
      if (i === k && k < ROWS) g.line(X(i), Y(i) + 4.6, X(i), yd - 4.6, { c: 'c', w: 2, dash: [1.5, 3], p });
    }
    const end = prog(t, 2.0 + ROWS * 0.95, 2.6 + ROWS * 0.95);
    for (let c = ROWS; c < COLS; c++) g.text(String(flip(c)), X(c), yd, { size: 4.8, c: 'c', a: 0.6, p: end });
    g.text('\u2026', X(COLS) + 2, yd, { size: 4.8, c: 'c', p: end });
    g.text('d \u2260 s\u2096 for every k', 90, yd + 14, { size: 4.6, p: end });
  },
  mark: (() => {
    const X = (c) => 11 + c * 9.5, Y = (r) => 4.5 + r * 6.8;
    const parts = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) if (r !== c) parts.push(circ(X(c), Y(r), 1.3, 'wdot'));
    for (let r = 0; r < 4; r++) parts.push(circ(X(r), Y(r), 3));
    parts.push(line([[6, 29], [54, 29]], 't w'));
    for (let c = 0; c < 5; c++) parts.push(circ(X(c), 32.6, 1.5, 'dot'));
    return mark(...parts);
  })(),
};

/* ---------- 2. functions as arrows: one-to-one, onto, both ---------- */
const CASES = [
  { A: 3, B: 4, f: [1, 3, 0] },
  { A: 4, B: 3, f: [0, 2, 0, 1] },
  { A: 3, B: 3, f: [2, 0, 1] },
].map((c) => ({ ...c, inj: new Set(c.f).size === c.f.length, sur: new Set(c.f).size === c.B }));
const say = (c) => (c.inj && c.sur ? 'a bijection' : c.inj ? 'one-to-one, not onto' : c.sur ? 'onto, not one-to-one' : 'neither');
const caseAt = (t) => clamp(Math.floor((t - 0.9) / 3.3), 0, CASES.length - 1);
const LET = 'abcd';
const functions = {
  id: 'functions',
  name: 'Functions as arrows between sets',
  tex: 'f(a_1) = f(a_2) \\Rightarrow a_1 = a_2',
  src: { lecture: 'functions' },
  dur: 11.4,
  still: 6.2,
  draw(g, t) {
    const L = [50, 50], R = [130, 50], rx = 20, ry = 38;
    const op = prog(t, 0, 1.0);
    g.curve((a) => [L[0] + rx * Math.cos(a), L[1] + ry * Math.sin(a)], 0, 2 * Math.PI, { c: 'd', w: 2, p: op });
    g.curve((a) => [R[0] + rx * Math.cos(a), R[1] + ry * Math.sin(a)], 0, 2 * Math.PI, { c: 'd', w: 2, p: op });
    g.text('A', L[0], L[1] - ry - 6, { size: 5, c: 'd', p: op, font: 'sans' });
    g.text('B', R[0], R[1] - ry - 6, { size: 5, c: 'd', p: op, font: 'sans' });
    const k = caseAt(t), c = CASES[k];
    const t0 = 0.9 + k * 3.3;
    const fade = k < CASES.length - 1 ? 1 - prog(t, t0 + 3.0, t0 + 3.3) : 1;
    const ys = (n) => Array.from({ length: n }, (_, i) => L[1] + (i - (n - 1) / 2) * (n > 3 ? 15 : 18));
    const ya = ys(c.A), yb = ys(c.B);
    const hit = c.f.reduce((m, j) => (m[j]++, m), Array(c.B).fill(0));
    ya.forEach((y, i) => { g.node(L[0], y, 3, { c: 'w', fill: 1, p: prog(t, t0, t0 + 0.3) * fade }); g.text(String(i + 1), L[0] - 9, y, { size: 4.6, c: 'd', p: prog(t, t0, t0 + 0.3) * fade }); });
    yb.forEach((y, j) => {
      const p = prog(t, t0, t0 + 0.3) * fade;
      const odd = hit[j] !== 1;
      g.node(R[0], y, 3, { c: odd ? 'c' : 'w', fill: hit[j] ? 1 : 0, p });
      g.text(LET[j], R[0] + 9, y, { size: 4.6, c: odd ? 'c' : 'd', p });
    });
    c.f.forEach((j, i) => {
      const a = [L[0] + 5, ya[i]], b = [R[0] - 5, yb[j]];
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 7];
      const pts = Array.from({ length: 17 }, (_, n) => { const s = n / 16; return [(1 - s) ** 2 * a[0] + 2 * s * (1 - s) * mid[0] + s * s * b[0], (1 - s) ** 2 * a[1] + 2 * s * (1 - s) * mid[1] + s * s * b[1]]; });
      g.arrowPath(pts, { c: 'c', w: 2, p: prog(t, t0 + 0.4 + i * 0.3, t0 + 0.9 + i * 0.3) * fade, head: 5 });
    });
    g.text(say(c), 90, 102, { size: 5, c: 'c', font: 'sans', p: prog(t, t0 + 1.6, t0 + 2.0) * fade });
  },
  mark: (() => {
    const ya = [10, 18, 26], yb = [10, 18, 26];
    const f = [1, 2, 0];
    return mark(
      ell(13, 18, 8, 15, 't w'), ell(47, 18, 8, 15, 't w'),
      ...f.map((j, i) => arrow(16, ya[i], 43, yb[j], '', 3.4)),
      ...ya.map((y) => circ(13, y, 1.8, 'wdot')),
      ...yb.map((y) => circ(47, y, 1.8, 'dot')),
    );
  })(),
};

/* ---------- 3. congruence mod 3 sorting 0..11 into three classes ---------- */
const M = 3, NUM = 12;
const sortP = (t, i) => easeInOut(clamp((t - 1.6 - i * 0.22) / 0.8, 0, 1));
const classes = {
  id: 'equivalence',
  name: 'Congruence mod 3 cutting ℤ into classes',
  tex: 'a \\sim b \\iff 3 \\mid (a - b)',
  src: { lecture: 'equivalence-relations' },
  dur: 10.2,
  still: 7.0,
  draw(g, t) {
    const bins = [36, 90, 144], bw = 42, by = 32, bh = 42;
    const bp = prog(t, 0.6, 1.4);
    bins.forEach((x, r) => {
      g.rect(x - bw / 2, by, bw, bh, { c: 'c', w: 2, p: bp, fill: 0.08 });
      g.text(`[${r}]`, x, by + bh + 8, { size: 5, c: 'c', p: bp });
    });
    for (let i = 0; i < NUM; i++) {
      const s = sortP(t, i);
      const r = i % M, q = Math.floor(i / M);
      const from = [14 + i * 13.8, 18];
      const to = [bins[r] + (q % 2 ? 9 : -9), by + 13 + Math.floor(q / 2) * 16];
      const x = lerp(from[0], to[0], s), y = lerp(from[1], to[1], s) - Math.sin(Math.PI * s) * 10;
      g.node(x, y, 5.2, { c: s >= 1 ? 'c' : 'w', p: prog(t, i * 0.06, 0.4 + i * 0.06) });
      g.text(String(i), x, y + 0.3, { size: 4.6, p: prog(t, i * 0.06, 0.4 + i * 0.06) });
    }
    const done = prog(t, 1.6 + NUM * 0.22 + 0.6, 1.6 + NUM * 0.22 + 1.2);
    g.text('\u2026', 172, 18, { size: 5, c: 'd', p: prog(t, 0.4, 0.8) * (1 - done) });
  },
  mark: mark(
    ...[4, 22.5, 41].map((x) => box(x, 9, 15, 20, '', 2)),
    ...[[8.5, 15], [14.5, 23], [27, 15], [33, 23], [45.5, 15], [51.5, 23]].map(([x, y], i) => circ(x, y, 1.8, i % 2 ? 'wdot' : 'dot')),
  ),
};

/* ---------- 4. induction: every domino falls ---------- */
const DOM = 8, dW = 5, dH = 32, dGap = 18;
const LEAN = Math.asin((dGap - dW) / dH); // the angle at which a domino meets the next one
const fallP = (t, i) => easeInOut(clamp((t - 1.6 - i * 0.55) / 0.45, 0, 1));
const fallen = (t) => { let k = 0; for (let i = 0; i < DOM; i++) if (fallP(t, i) >= 1) k = i + 1; return k; };
const tri = (n) => (n * (n + 1)) / 2;
const induction = {
  id: 'induction',
  name: 'Induction, one domino knocking the next',
  tex: 'P(k) \\Rightarrow P(k+1)',
  src: { lecture: 'induction' },
  dur: 10.6,
  still: 9.0,
  draw(g, t) {
    const x0 = 14, base = 70;
    g.line(8, base, 172, base, { c: 'd', w: 2, p: prog(t, 0, 0.8) });
    for (let i = 0; i < DOM; i++) {
      const p = prog(t, 0.2 + i * 0.08, 0.6 + i * 0.08);
      const th = (i === DOM - 1 ? Math.PI / 2 - 0.02 : LEAN) * fallP(t, i);
      const px = x0 + i * dGap + dW, py = base; // pivot: bottom right corner
      const rot = ([x, y]) => [px + (x - px) * Math.cos(th) - (y - py) * Math.sin(th), py + (x - px) * Math.sin(th) + (y - py) * Math.cos(th)];
      const c = [[px - dW, py], [px, py], [px, py - dH], [px - dW, py - dH]].map(rot);
      const down = fallP(t, i) >= 1;
      g.path([...c, c[0]], { c: down ? 'c' : 'w', p, fill: down ? 0.25 : 0 });
      g.text(`P(${i + 1})`, x0 + i * dGap + dW / 2, base + 7, { size: 4.2, c: down ? 'c' : 'd', p });
    }
    // the first push: the base case
    const push = prog(t, 0.9, 1.5) * (1 - prog(t, 1.9, 2.3));
    g.arrow(x0 - 12, base - dH + 4, x0 - 2, base - dH + 4, { c: 'c', p: push });
    const k = fallen(t);
    if (k) g.text(`1 + \u2026 + ${k} = ${tri(k)} = ${k}\u00b7${k + 1}/2`, 90, 96, { size: 5.2, c: 'w' });
  },
  mark: (() => {
    // four dominoes 4 wide, 22 tall, 12 apart: the fallen two lean exactly onto their neighbour
    const lean = Math.asin((12 - 4) / 22);
    const parts = [];
    [lean, lean, lean / 2.5, 0].forEach((th, i) => {
      const px = 12 + i * 12, py = 31;
      const rot = ([x, y]) => [px + (x - px) * Math.cos(th) - (y - py) * Math.sin(th), py + (x - px) * Math.sin(th) + (y - py) * Math.cos(th)];
      parts.push(poly([[px - 4, py], [px, py], [px, py - 22], [px - 4, py - 22]].map(rot), i < 2 ? 'soft' : 'w'));
    });
    return mark(line([[3, 31], [57, 31]], 't w'), ...parts);
  })(),
};

export default [cantor, functions, classes, induction];
