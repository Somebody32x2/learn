/**
 * Shared helpers for Unit 6 (sequences, induction and recursion): pure number helpers used to compute every term,
 * sum and answer key, plus a few scene builders (bar charts of terms, a trace table, recap lines). Pure parts run in
 * Node; the scene builders only touch the stage when a scene calls them.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- pure helpers

/** Throws at import time when a hand-written narration number disagrees with the computed one. */
export function expect(cond, msg) {
  if (!cond) throw new Error(`unit 6 data check failed: ${msg}`);
}

/** [a, a + 1, …, b] (empty when b < a). */
export const range = (a, b) => (b < a ? [] : Array.from({ length: b - a + 1 }, (_, i) => a + i));

/** Σ_{k=lo}^{hi} f(k). */
export const sigma = (lo, hi, f) => range(lo, hi).reduce((acc, k) => acc + f(k), 0);

/** Terms of an explicitly defined sequence: [f(start), …, f(start + count - 1)]. */
export const explicitTerms = (f, start, count) => range(start, start + count - 1).map(f);

/**
 * Terms of a recurrence: `init` = the initial values, `rule(prev, n)` gives term n where prev(j) is term j.
 * `start` is the index of init[0]. Returns `count` terms.
 */
export function recTerms(init, rule, count, start = 0) {
  const t = init.slice(0, count);
  for (let i = t.length; i < count; i++) t.push(rule((j) => t[j - start], start + i));
  return t;
}

/** Which monotonicity words describe a finite list of terms (checked on consecutive pairs). */
export function monotone(xs) {
  const pairs = xs.slice(1).map((v, i) => [xs[i], v]);
  return {
    increasing: pairs.every(([a, b]) => a < b),
    nondecreasing: pairs.every(([a, b]) => a <= b),
    decreasing: pairs.every(([a, b]) => a > b),
    nonincreasing: pairs.every(([a, b]) => a >= b),
  };
}

/** The strictest single word for a list, or 'neither'. */
export function monoWord(xs) {
  const m = monotone(xs);
  if (m.increasing) return 'increasing';
  if (m.decreasing) return 'decreasing';
  if (m.nondecreasing && m.nonincreasing) return 'constant';
  if (m.nondecreasing) return 'nondecreasing';
  if (m.nonincreasing) return 'nonincreasing';
  return 'neither';
}

/** Rounds to 2 decimals and drops trailing zeros (money, model values). */
export const r2 = (x) => Math.round(x * 100) / 100;

/** TeX for a signed term after an operator: tSigned(-3) → '- 3', tSigned(4) → '+ 4'. */
export const tSigned = (v) => (v < 0 ? `- ${-v}` : `+ ${v}`);

/** Parenthesize negatives for substitution: par(-2) → '(-2)'. */
export const par = (v) => (v < 0 ? `(${v})` : String(v));

export const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** n! for a small nonnegative integer n. */
export const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));

/** Σ_{j=0}^{n-1} (a + j d): the sum of the first n terms of an arithmetic sequence (closed form). */
export const arithSum = (a, d, n) => n * a + (d * n * (n - 1)) / 2;

/** Σ_{j=0}^{n-1} a r^j for r ≠ 1: the sum of the first n terms of a geometric sequence (closed form). */
export const geoSum = (a, r, n) => (a * (r ** n - 1)) / (r - 1);

/** TeX list of terms: '1, 3, 7, \\ldots' (more = false drops the dots). */
export const texTerms = (xs, more = true) => xs.join(', ') + (more ? ', \\ldots' : '');

/** A coefficient in front of a letter: 1 → '', -1 → '-', 3 → '3'. */
export const coef = (c) => (c === 1 ? '' : c === -1 ? '-' : String(c));

/** Which amounts 0..max are sums of nonnegative multiples of the given sizes (brute force). */
export function reachable(sizes, max) {
  const ok = Array(max + 1).fill(false);
  ok[0] = true;
  for (let n = 1; n <= max; n++) ok[n] = sizes.some((s) => n - s >= 0 && ok[n - s]);
  return ok;
}

/** One way to write n as a·p + b·q (a, b ≥ 0), or null. */
export function combo(n, p, q) {
  for (let b = 0; b * q <= n; b++) if ((n - b * q) % p === 0) return [(n - b * q) / p, b];
  return null;
}

/** The smallest N with every n ≥ N reachable from coprime sizes (the largest unreachable + 1). */
export function threshold(p, q) {
  const max = p * q + p + q;
  const ok = reachable([p, q], max);
  let last = -1;
  ok.forEach((v, n) => {
    if (!v) last = n;
  });
  return last + 1;
}

// ---------------------------------------------------------------- scene builders

/** A left-aligned recap line. */
export const recapItem = (s, str, y, color = C.ink) =>
  s.text(str, { x: 80, y, size: 32, anchor: [0, 0.5], width: 820, align: 'left', color, visible: false });

/**
 * Bars for terms: values drawn upward from a baseline at y, centered at x. Returns { rects, vals, idx, grow(i),
 * growAll() }. `labels(i)` gives the TeX under bar i (an index), values above the bars. Created hidden.
 */
export function bars(s, values, { x = 480, y = 400, w = 34, gap = 14, scale, maxH = 200, color = 'blue', labels, size = 30 } = {}) {
  const top = Math.max(...values.map(Math.abs), 1e-9);
  const k = scale ?? maxH / top;
  const total = values.length * w + (values.length - 1) * gap;
  const x0 = x - total / 2;
  const rects = [];
  const vals = [];
  const idx = [];
  values.forEach((v, i) => {
    const bx = x0 + i * (w + gap);
    const h = Math.max(2, v * k);
    const r = s.rect(bx, y - h, w, h, { color: C[color], fill: FILL[color], width: 3, visible: false });
    r.full = [bx, y - h, w, h];
    r.setRectNow(bx, y - 2, w, 2);
    rects.push(r);
    vals.push(s.tex(String(v), { x: bx + w / 2, y: y - h - 24, size, visible: false }));
    if (labels) idx.push(s.tex(labels(i), { x: bx + w / 2, y: y + 26, size, color: C.muted, visible: false }));
  });
  const grow = (i) => {
    const r = rects[i];
    r.show();
    return s.all(r.resize(...r.full, { duration: 450 }), vals[i].fadeIn(), idx[i] ? idx[i].fadeIn() : null);
  };
  return { rects, vals, idx, grow, growAll: (gap2 = 180) => s.stagger(values.map((_, i) => () => grow(i)), gap2) };
}

/**
 * A trace table: column headers (TeX) and rows of TeX cells, all created hidden. `x` is the table's left edge,
 * `colW` one width per column. showHeader(), showRow(i, { color }), highlightRow(i, color) (a soft band).
 */
export function traceTable(s, { x = 80, y = 120, cols, rows, colW, rowH = 50, size = 32 } = {}) {
  const widths = colW ?? cols.map(() => 130);
  const lefts = widths.map((_, j) => x + widths.slice(0, j).reduce((a, b) => a + b, 0));
  const cx = (j) => lefts[j] + widths[j] / 2;
  const totalW = widths.reduce((a, b) => a + b, 0);
  const header = cols.map((c, j) => s.tex(c, { x: cx(j), y, size, color: C.muted, visible: false }));
  const rule = s.line(x, y + rowH / 2, x + totalW, y + rowH / 2, { color: C.muted, width: 2, visible: false });
  const bands = rows.map((_, i) => s.rect(x - 8, y + (i + 0.5) * rowH + 3, totalW + 16, rowH - 6, { color: C.yellow, fill: FILL.yellow, width: 0, radius: 6, visible: false }));
  const cells = rows.map((r, i) => r.map((c, j) => s.tex(c, { x: cx(j), y: y + (i + 1) * rowH, size, visible: false })));
  return {
    header,
    rule,
    cells,
    cx,
    rowY: (i) => y + (i + 1) * rowH,
    showHeader: () => s.all(...header.map((h) => h.fadeIn()), rule.fadeIn()),
    showRow: (i, { color } = {}) => {
      if (color) cells[i].forEach((c) => c.recolor(color, { duration: 0 }));
      return s.all(...cells[i].map((c, j) => c.fadeIn({ delay: j * 70, shift: [0, -6] })));
    },
    colorCell: (i, j, color) => cells[i][j].recolor(color),
    band: (i) => bands[i].fadeIn({ shift: [0, 0] }),
    unband: (i) => bands[i].fadeOut(),
  };
}
