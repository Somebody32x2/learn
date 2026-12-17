/**
 * Shared helpers for the final review sections (review/*.js): number formatting for TeX, answer specs, choice lists
 * built from computed values, and the few formulas the review needs that model/ does not have. Pure.
 *
 *   fx(v, d)            v to d decimals ('-' sign), for TeX
 *   sig(v, n)           v to n significant figures as a plain decimal (no exponent)
 *   sci(v, n)           v in TeX scientific notation, n significant figures: 1.33 \times 10^{7}
 *   num(v, rel)         a number answer spec { type: 'number', value: v, tol: rel·|v| } (default 1.5 %)
 *   choices(rows, order) choice list from rows [{ label, why }] (the first row is right), placed in `order`; ids a, b, …
 *   deg(rad), rad(deg)  angle conversions
 *   eFromDrop(dV, d)    uniform field from a potential drop dV over a distance d: E = dV / d (V/m)
 *   pairU(q1, q2, r)    potential energy of two point charges, k q1 q2 / r (J)
 *   faradayEmf(N, dPhi, dt)  average induced emf, N |dPhi| / dt (V)
 *   timeToFraction(tau, f)   time for an exponential decay e^(-t/tau) to fall to the fraction f: tau ln(1/f) (s)
 *   selectorSpeed(E, B) speed passed undeflected by crossed fields: v = E / B (m/s)
 *   lcFrequency(L, C)   LC frequency in hertz, 1 / (2 pi sqrt(LC))
 *   intensityFromPower(P, A)  intensity of a beam of power P over area A, P / A (W/m^2)
 *   quick(id, title, prompt, rows, hint, solution, order)  a try item built with choices()
 */
import { K } from '../model/electric.js';

/** v to d decimals. */
export const fx = (v, d = 2) => {
  const s = v.toFixed(d);
  return /^-0\.?0*$/.test(s) ? s.slice(1) : s;
};

/** v to n significant figures as a plain decimal string (no exponent). */
export function sig(v, n = 3) {
  if (v === 0) return '0';
  const r = Number(v.toPrecision(n)); // rounded first: 0.09999 → 0.100, whose exponent is one up
  const e = Math.floor(Math.log10(Math.abs(r)));
  const d = Math.max(0, n - 1 - e);
  return fx(r, d);
}

/** v in TeX scientific notation with n significant figures (plain decimal when 0.01 ≤ |v| < 10000). */
export function sci(v, n = 3) {
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 0.01 && a < 1e4) return sig(v, n);
  let e = Math.floor(Math.log10(a));
  let m = Number((v / 10 ** e).toPrecision(n));
  if (Math.abs(m) >= 10) {
    m /= 10;
    e += 1;
  }
  return `${m.toFixed(n - 1)} \\times 10^{${e}}`;
}

/** A number answer: tolerance rel·|v| (about 1–2 %). */
export const num = (v, rel = 0.015) => ({ type: 'number', value: v, tol: Math.abs(v) * rel });

/**
 * Choices from rows [{ label, why }]: the first row is the right one. `order` lists row indices in the order they are
 * shown (ids a, b, c, …). Throws when two labels are the same (computed distractors that collide).
 */
export function choices(rows, order = [2, 0, 3, 1]) {
  if (order.length !== rows.length) throw new Error(`review: order ${order} does not fit ${rows.length} rows`);
  const labels = rows.map((r) => r.label);
  if (new Set(labels).size !== labels.length) throw new Error(`review: duplicate choice labels ${labels.join(' | ')}`);
  const ids = 'abcde'.split('');
  return {
    answer: { type: 'choice', value: ids[order.indexOf(0)] },
    choices: order.map((i, k) => ({ id: ids[k], label: rows[i].label, why: rows[i].why })),
  };
}

export const deg = (r) => (r * 180) / Math.PI;
export const rad = (d) => (d * Math.PI) / 180;

// ---------------------------------------------------------------- formulas model/ does not have

export const eFromDrop = (dV, d) => dV / d;
export const pairU = (q1, q2, r) => (K * q1 * q2) / r;
export const faradayEmf = (N, dPhi, dt) => (N * Math.abs(dPhi)) / dt;
export const timeToFraction = (tau, f) => tau * Math.log(1 / f);
export const selectorSpeed = (E, B) => E / B;
export const lcFrequency = (L, C) => 1 / (2 * Math.PI * Math.sqrt(L * C));
export const intensityFromPower = (P, A) => P / A;

/** Four-row orders for quick(): picked from the item id so the right answer moves around the section. */
const ORDERS = [[2, 0, 3, 1], [0, 2, 1, 3], [1, 3, 0, 2], [3, 1, 2, 0], [1, 0, 2, 3], [2, 3, 1, 0]];
const idOrder = (id, n) => {
  if (n !== 4) return Array.from({ length: n }, (_, i) => (i + 1) % n);
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return ORDERS[h % ORDERS.length];
};

/** A quick try item: rows [{ label, why }] with the right one first, shown in `order` (default: chosen from the id). */
export const quick = (id, title, prompt, rows, hint, solution, order = idOrder(id, rows.length)) => ({
  id,
  kind: 'try',
  title: `Quick: ${title}`,
  prompt,
  ...choices(rows, order),
  hint,
  solution: Array.isArray(solution) ? solution : [solution],
});

/** Accelerating voltage that brings a charge q of mass m from rest to speed v: V = m v^2 / (2 |q|) (V). */
export const voltageForSpeed = (m, q, v) => (m * v * v) / (2 * Math.abs(q));
/** Average power of a sinusoidal emf of peak emf0 across a resistor R: emf0^2 / (2R) (W). */
export const acPowerAvg = (emf0, R) => (emf0 * emf0) / (2 * R);
