/**
 * Helpers for lecture exercise checks (exercise.js passes them to task.check as `h`). Pure: no DOM.
 *
 *   near(a, b, tol = 1e-6)          |a − b| ≤ tol · max(1, |a|, |b|); a or b may be typed text ("2pi")
 *   num(text)                       the value of a typed number ("2pi", "sqrt 2", "-1/3"), NaN when it isn't one
 *   sameExpr(text, expected, vars)  two typed expressions in `vars` agree at a spread of sample points
 *   verdict(result)                 a check's return value → { ok, why }: true | false | string (why) | { ok, why }
 */
import { read, fn } from './sym.js';

export function num(text) {
  if (typeof text === 'number') return text;
  try {
    const v = fn(read(String(text), { params: false }).node)();
    return typeof v === 'number' ? v : NaN;
  } catch {
    return NaN;
  }
}

export function near(a, b, tol = 1e-6) {
  const x = num(a);
  const y = num(b);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  return Math.abs(x - y) <= tol * Math.max(1, Math.abs(x), Math.abs(y));
}

// fixed, irregular sample points (no symmetric values that hide a wrong sign or factor)
const POINTS = [0.37, -1.21, 1.73, 0.62, -0.48, 2.09, -1.66, 1.14, 0.91, -0.27];

export function sameExpr(text, expected, vars = ['x']) {
  let f;
  let g;
  try {
    f = fn(read(String(text), { vars, params: false }).node, vars);
    g = fn(read(String(expected), { vars, params: false }).node, vars);
  } catch {
    return false;
  }
  let compared = 0;
  for (let k = 0; k < POINTS.length; k++) {
    const p = vars.map((_, i) => POINTS[(k + 3 * i) % POINTS.length]);
    const u = f(...p);
    const w = g(...p);
    const okU = Number.isFinite(u);
    const okW = Number.isFinite(w);
    if (okU !== okW) return false;
    if (!okU) continue;
    if (Math.abs(u - w) > 1e-7 * Math.max(1, Math.abs(u), Math.abs(w))) return false;
    compared += 1;
  }
  return compared >= 3;
}

export function verdict(result) {
  if (result === true) return { ok: true, why: null };
  if (typeof result === 'string') return { ok: false, why: result || null };
  if (result && typeof result === 'object') return { ok: Boolean(result.ok), why: result.ok ? null : result.why ?? null };
  return { ok: false, why: null };
}

export const helpers = { near, num, sameExpr };
