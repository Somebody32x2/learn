/**
 * Asymptotic notation (no DOM): expressions as sums of terms, their dominant term, witnesses c and n0, and
 * the frames of the c / n0 figure.
 *
 * A term { c, p, l, b } is c · b^n · n^p · (log2 n)^l (defaults p = 0, l = 0, b = 1). An expression is an
 * array of terms with positive coefficients.
 *
 *   evalExpr(f, n)               value at n
 *   compare(s, t)                -1 / 0 / 1: which term grows faster (base b first, then p, then l)
 *   dominant(f)                  the fastest-growing term
 *   simplest(f)                  the dominant term with its coefficient dropped: the simplest big-Oh class
 *   termHtml(t) / exprHtml(f)    "3n<sup>2</sup>", "5n log n + 7"
 *   bigOh(f, g, c, limit)        smallest n0 >= 1 with f(n) <= c·g(n) for all integers n0..limit; null if none
 *   bigOmega(f, g, c, limit)     same with f(n) >= c·g(n)
 *   sumOfCoefs(f)                for a polynomial f of degree d: c = sum of coefficients, n0 = 1 work for O(n^d)
 *   witnessFrames(mode, c)       the figure's frame for f = RUN against g = n^2 (mode 'oh' | 'omega')
 */
import { plotter, merge } from './plot.js';

export const T = (c, p = 0, l = 0, b = 1) => ({ c, p, l, b });
const lg = Math.log2;

export const termValue = (t, n) => t.c * t.b ** n * n ** t.p * (t.l ? lg(n) ** t.l : 1);
export const evalExpr = (f, n) => f.reduce((s, t) => s + termValue(t, n), 0);

export function compare(s, t) {
  for (const k of ['b', 'p', 'l']) {
    if (s[k] !== t[k]) return s[k] > t[k] ? 1 : -1;
  }
  return 0;
}

export const dominant = (f) => f.reduce((best, t) => (compare(t, best) > 0 ? t : best));
export const simplest = (f) => ({ ...dominant(f), c: 1 });

const SUPS = (k) => (k === 1 ? '' : `<sup>${k}</sup>`);

/** "3n<sup>2</sup> log n", "2<sup>n</sup>", "7". */
export function termHtml(t, { coef = true } = {}) {
  const parts = [];
  if (t.b !== 1) parts.push(`${t.b}<sup>n</sup>`);
  if (t.p) parts.push(`n${SUPS(t.p)}`);
  if (t.l) parts.push(t.l === 1 ? 'log n' : `log<sup>${t.l}</sup> n`);
  const body = parts.join(t.b !== 1 && t.p ? '\u00b7' : ' ');
  if (!parts.length) return String(coef ? t.c : 1);
  if (!coef || t.c === 1) return body;
  return `${t.c}${t.b !== 1 ? '\u00b7' : ''}${body}`;
}

export const exprHtml = (f) => f.map((t) => termHtml(t)).join(' + ');
export const bigOhHtml = (f) => `O(${termHtml(simplest(f), { coef: false })})`;

/** Smallest n0 >= 1 such that cmp(f(n), c·g(n)) holds for every integer n in [n0, limit]; null if it fails at limit. */
function from(f, g, c, limit, ok) {
  const F = typeof f === 'function' ? f : (n) => evalExpr(f, n);
  const G = typeof g === 'function' ? g : (n) => evalExpr(g, n);
  let n0 = null;
  for (let n = limit; n >= 1; n--) {
    if (ok(F(n), c * G(n))) n0 = n;
    else break;
  }
  return n0;
}

export const bigOh = (f, g, c, limit = 10000) => from(f, g, c, limit, (a, b) => a <= b);
export const bigOmega = (f, g, c, limit = 10000) => from(f, g, c, limit, (a, b) => a >= b);

/** For a polynomial with positive coefficients: f(n) <= (sum of coefficients)·n^d for n >= 1. */
export function sumOfCoefs(f) {
  const d = Math.max(...f.map((t) => t.p));
  return { c: f.reduce((s, t) => s + t.c, 0), n0: 1, d };
}

/* ---------- the figure ---------- */

/** The running example: f(n) = 3n^2 + 10n + 25, compared with g(n) = n^2. */
export const RUN = [T(3, 2), T(10, 1), T(25)];
export const G2 = [T(1, 2)];
export const OH_CS = [3, 4, 5, 8];
export const OMEGA_CS = [1, 3, 4];
export const FIG = { xmax: 16, ymax: 1200 };

export function witnessFrame(mode, c) {
  const P = plotter({ xmax: FIG.xmax, ymax: FIG.ymax, xticks: [0, 4, 8, 12, 16], yticks: [0, 400, 800, 1200], h: 300 });
  const f = (n) => evalExpr(RUN, n);
  const cg = (n) => c * evalExpr(G2, n);
  const n0 = mode === 'oh' ? bigOh(RUN, G2, c) : bigOmega(RUN, G2, c);
  const cname = `${c === 1 ? '' : c}n\u00b2`;
  const parts = [
    P.axes(),
    P.curve('f', f, { role: 'path', label: 'f(n)', step: 0.25, labelDx: -6, labelDy: mode === 'oh' ? 14 : -12 }),
    P.curve('cg', cg, { role: 'visit', cls: 'jedge', label: cname, step: 0.25, labelDx: 8, labelDy: mode === 'oh' ? -12 : 14 }),
  ];
  const fx = '3n\u00b2 + 10n + 25';
  let caption;
  if (n0 == null) {
    caption = mode === 'oh'
      ? `With c = ${c}, ${cname} never catches f(n) = ${fx}: the gap is 10n + 25 and it only widens. This c is too small; that does <b>not</b> make the claim false, it just is not a witness.`
      : `With c = ${c}, f(n) eventually drops below ${cname} for good, so this c fails. Pick a smaller one.`;
  } else {
    parts.push(P.vline('n0', n0, { text: `n\u2080 = ${n0}` }));
    caption = mode === 'oh'
      ? n0 === 1
        ? `With c = ${c}, f(n) \u2264 ${cname} already from n = 1: a large c buys n<sub>0</sub> = 1.`
        : `With c = ${c}, f(n) \u2264 ${cname} for every n \u2265 <b>${n0}</b> (at n = ${n0 - 1}: ${f(n0 - 1)} &gt; ${cg(n0 - 1)}; at n = ${n0}: ${f(n0)} \u2264 ${cg(n0)}). So c = ${c}, n<sub>0</sub> = ${n0} witnesses f(n) = O(n\u00b2).`
      : `With c = ${c}, f(n) \u2265 ${cname} for every n \u2265 <b>${n0}</b>, so c = ${c}, n<sub>0</sub> = ${n0} witnesses f(n) = \u03a9(n\u00b2).`;
  }
  return { ...merge(...parts), caption, badge: n0 == null ? 'no n\u2080' : `n\u2080 = ${n0}` };
}
