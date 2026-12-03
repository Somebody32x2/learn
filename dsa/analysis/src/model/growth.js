/**
 * The seven functions of algorithm analysis (no DOM): their values, comparisons and plot frames.
 *
 *   SEVEN                     [{ id, name, html, f }] from slowest to fastest growing (log base 2)
 *   byId(id)                  one of them
 *   value(id, n)              exact value at n (log2 n rounded to 2 decimals only when displayed)
 *   tableRows(ns)             [{ n, values: { id: number } }] for a table of values
 *   fmt(v)                    a value for a table cell: grouped digits, or a power of ten when huge
 *   largestN(id, budget)      the largest integer n with f(n) <= budget (how big an input fits a budget)
 *   overtakes(fast, slow, c)  the smallest n >= 1 from which fast(n) > c * slow(n) for good (checked to 4096)
 *   growthFrames()            plot frames: the curves join one at a time, slowest first
 */
import { plotter, merge } from './plot.js';

const lg = Math.log2;

export const SEVEN = [
  { id: 'const', name: 'constant', html: '1', f: () => 1 },
  { id: 'log', name: 'logarithm', html: 'log n', f: (n) => lg(n) },
  { id: 'lin', name: 'linear', html: 'n', f: (n) => n },
  { id: 'nlog', name: 'n-log-n', html: 'n log n', f: (n) => n * lg(n) },
  { id: 'quad', name: 'quadratic', html: 'n<sup>2</sup>', f: (n) => n * n },
  { id: 'cube', name: 'cubic', html: 'n<sup>3</sup>', f: (n) => n ** 3 },
  { id: 'exp', name: 'exponential', html: '2<sup>n</sup>', f: (n) => 2 ** n },
];

export const byId = (id) => SEVEN.find((s) => s.id === id);
export const value = (id, n) => byId(id).f(n);

export const tableRows = (ns) => ns.map((n) => ({ n, values: Object.fromEntries(SEVEN.map((s) => [s.id, s.f(n)])) }));

const SUP = { 0: '\u2070', 1: '\u00b9', 2: '\u00b2', 3: '\u00b3', 4: '\u2074', 5: '\u2075', 6: '\u2076', 7: '\u2077', 8: '\u2078', 9: '\u2079' };
const sup = (k) => String(k).split('').map((d) => SUP[d]).join('');

/** Table cell text: integers with thin-space groups up to 10^9, then "≈ m × 10^k". */
export function fmt(v) {
  if (!Number.isInteger(v)) return v.toFixed(2).replace(/\.?0+$/, '');
  if (v < 1e9) return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009');
  const k = Math.floor(Math.log10(v));
  const m = v / 10 ** k;
  return `\u2248 ${m.toFixed(1)} \u00d7 10${sup(k)}`;
}

/** Largest integer n >= 1 with f(n) <= budget (f increasing on n >= 1); Infinity for the constant function. */
export function largestN(id, budget) {
  const f = byId(id).f;
  if (id === 'const') return f(1) <= budget ? Infinity : 0;
  if (f(1) > budget) return 0;
  let lo = 1;
  let hi = 2;
  while (f(hi) <= budget) {
    lo = hi;
    hi *= 2;
    if (hi > 2 ** 60) return Infinity;
  }
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (f(mid) <= budget) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** Smallest n0 >= 1 such that fast(n) > c * slow(n) for every integer n0 <= n <= limit; null if none. */
export function overtakes(fast, slow, c = 1, limit = 4096) {
  const F = typeof fast === 'string' ? byId(fast).f : fast;
  const S = typeof slow === 'string' ? byId(slow).f : slow;
  let n0 = null;
  for (let n = limit; n >= 1; n--) {
    if (F(n) > c * S(n)) n0 = n;
    else break;
  }
  return n0;
}

/* ---------- plot ---------- */

export const PLOT = { xmax: 16, ymax: 64 };

const LABEL_NUDGE = { const: [0, -12], log: [0, -12], lin: [0, -12], nlog: [12, -2], quad: [-14, -2], cube: [-16, 6], exp: [12, 6] };

/** Frames for the growth figure: frame k shows the first k + 1 curves, the newest one highlighted. */
export function growthFrames({ xmax = PLOT.xmax, ymax = PLOT.ymax } = {}) {
  const P = plotter({ xmax, ymax, xticks: [0, 4, 8, 12, 16].filter((t) => t <= xmax), yticks: [0, 16, 32, 48, 64].filter((t) => t <= ymax) });
  const frames = [];
  for (let k = 0; k < SEVEN.length; k++) {
    const parts = [P.axes()];
    for (let j = 0; j <= k; j++) {
      const s = SEVEN[j];
      const [dx, dy] = LABEL_NUDGE[s.id];
      parts.push(
        P.curve(s.id, s.f, {
          role: j === k ? 'visit' : undefined,
          label: s.html.replace(/<sup>(\d)<\/sup>/g, (_, d) => SUP[d]),
          x0: s.id === 'log' || s.id === 'nlog' ? 1 : 0,
          step: s.id === 'exp' || s.id === 'cube' ? 0.05 : xmax / 80,
          labelDx: dx,
          labelDy: dy,
        }),
      );
    }
    const s = SEVEN[k];
    const at = overtakes(s.id, k > 0 ? SEVEN[k - 1].id : 'const');
    frames.push({
      ...merge(...parts),
      caption: CAPTIONS[s.id](at),
      badge: s.name,
    });
  }
  return frames;
}

const CAPTIONS = {
  const: () => '<b>Constant</b>, f(n) = c: the same work whatever the input size. Drawn as c = 1.',
  log: () => '<b>Logarithm</b>, log<sub>2</sub> n: grows, but barely. Doubling n adds just 1. At n = 16 it is only 4.',
  lin: () => '<b>Linear</b>, n: twice the input, twice the work. Touching every element once costs this much.',
  nlog: () => '<b>n log n</b>: just above linear. It is n copies of log n, the cost of the good sorting algorithms.',
  quad: () => '<b>Quadratic</b>, n<sup>2</sup>: doubling n multiplies the work by 4. Typical of a loop nested inside another loop over the same input.',
  cube: () => '<b>Cubic</b>, n<sup>3</sup>: doubling n multiplies the work by 8. It leaves this window before n = 4.',
  exp: (at) => `<b>Exponential</b>, 2<sup>n</sup>: adding 1 to n doubles the work. It starts below n<sup>3</sup> but passes it for good from n = ${at} on, and no polynomial can keep up.`,
};
