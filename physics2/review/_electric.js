/**
 * Formulas and item builders for the `electric` review section (review/electric.js) that model/electric.js and
 * model/fields.js do not have. Pure; physics2/tests/review-electric.test.js re-derives every value by hand.
 *
 *   ringE(Q, a, x)            field on the axis of a ring (charge Q, radius a) at distance x from its center:
 *                             k Q x / (x^2 + a^2)^(3/2), signed with Q (N/C, along +x for Q > 0, x > 0)
 *   ringPeak(a)               where the ring's axial field is largest: x = a / sqrt(2) (m)
 *   rodE(Q, L, y)             field of a uniform rod (charge Q, length L) on its perpendicular bisector at distance y:
 *                             k|Q| / (y sqrt(y^2 + (L/2)^2)) (N/C)
 *   hanging({ m, L, theta })  two equal charges hung from a point on strings of length L, each string at theta (rad)
 *                             from the vertical: { r: 2 L sin theta, F: m g tan theta, q: r sqrt(F / k) } (SI)
 *   shell({ q, Qs, a, b })    point charge q at the center of a conducting shell (radii a < b, net charge Qs):
 *                             { inner: -q, outer: Qs + q, E(r) } (C, N/C)
 *   coax({ l1, l2, a, b })    line charge l1 on the axis of a conducting cylindrical shell (radii a < b, net l2 per m):
 *                             { inner: -l1, outer: l1 + l2, E(r) } (C/m, N/C)
 *   fieldAt(charges, x, y)    [Ex, Ey] of SI point charges [{ x, y, q }] (m, C): k times model/fields.js pointField
 *   potentialAt(charges, x, y) sum of k q / r (V), model/electric.js pointV per charge
 *   angleOf(x, y)             direction of a vector in degrees counterclockwise from +x, in [0, 360)
 *   angSpec(v)                a number answer spec for an angle in degrees, ±1° tolerance
 *   typed(spec, keyTex)       a short-answer item's (or part's) check / key / accept / inputmode from a number spec
 */
import { K, G_EARTH, pointV } from '../model/electric.js';
import { pointField } from '../model/fields.js';
import { check } from '../../lectern/src/core/answer.js';
import { sig, deg } from './_lib.js';

export const ringE = (Q, a, x) => (K * Q * x) / (x * x + a * a) ** 1.5;
export const ringPeak = (a) => a / Math.SQRT2;
export const rodE = (Q, L, y) => (K * Math.abs(Q)) / (y * Math.sqrt(y * y + (L / 2) ** 2));

export function hanging({ m, L, theta }) {
  const r = 2 * L * Math.sin(theta);
  const F = m * G_EARTH * Math.tan(theta);
  return { r, F, q: r * Math.sqrt(F / K) };
}

export function shell({ q, Qs, a, b }) {
  const E = (r) => (r < a ? (K * Math.abs(q)) / (r * r) : r < b ? 0 : (K * Math.abs(q + Qs)) / (r * r));
  return { inner: -q, outer: Qs + q, E };
}

export function coax({ l1, l2, a, b }) {
  const E = (r) => (r < a ? (2 * K * Math.abs(l1)) / r : r < b ? 0 : (2 * K * Math.abs(l1 + l2)) / r);
  return { inner: -l1, outer: l1 + l2, E };
}

export const fieldAt = (charges, x, y) => pointField(charges)(x, y).map((c) => K * c);
export const potentialAt = (charges, x, y) => charges.reduce((s, c) => s + pointV(c.q, Math.hypot(x - c.x, y - c.y)), 0);
export const angleOf = (x, y) => (deg(Math.atan2(y, x)) + 360) % 360;

export const angSpec = (v) => ({ type: 'number', value: v, tol: 1 });

/** check / key / accept / inputmode of a typed number answer (a bank 'answer' item or part). */
export function typed(spec, keyTex) {
  const accept = sig(spec.value, 4);
  return {
    check: (text) => check(spec, text),
    key: `$${keyTex}$`,
    accept,
    inputmode: spec.value < 0 ? 'text' : 'decimal',
  };
}
