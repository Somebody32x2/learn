/**
 * Lecture 36 · Green's theorem (Workbook 5.6). Design: calc3/PLAN.md § 36.
 * Every circulation, flux and area on stage and every answer key is computed below with core/calc.js (lineIntegral,
 * integrate, integrate2, partial) and checked against the closed forms the narration speaks: each line integral is
 * computed piece by piece along its parametrized boundary, each double integral separately, and they must agree
 * (that is Green's theorem); a mismatch throws when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { integrate, integrate2, lineIntegral, partial, linspace, texNum } from '../../lectern/src/core/calc.js';

// ---------------------------------------------------------------- checks and formatting

const TAU = 2 * Math.PI;
const PI = Math.PI;
const close = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
function assert(ok, what) {
  if (!ok) throw new Error(`green.js: ${what}`);
}
/** A computed rational as typed text ('14/3', '-2'); null when it is not p/q with q ≤ 64. */
function ratOrNull(x) {
  for (let q = 1; q <= 64; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-8 * Math.max(1, Math.abs(x))) return q === 1 ? String(p) : `${p}/${q}`;
  }
  return null;
}
/** A computed value as typed exact text: a fraction, or a fraction times π ('3pi/2', '-2pi'). Throws otherwise. */
function exactText(x) {
  const r = ratOrNull(x);
  if (r !== null) return r;
  const k = ratOrNull(x / PI);
  if (k === null) throw new Error(`green.js: ${x} is neither p/q nor p/q·π`);
  const [p, q] = k.split('/');
  const top = p === '1' ? 'pi' : p === '-1' ? '-pi' : `${p}pi`;
  return q ? `${top}/${q}` : top;
}
/** The typed text, checked against the computed value. */
function keyed(text, value, what) {
  const v = compile(text)();
  assert(close(v, value, 1e-6), `${what}: ${text} = ${v}, computed ${value}`);
  return text;
}
const dfrac = (tex) => tex.replaceAll('\\frac', '\\dfrac');
const PTS2 = [[0.3, 0.7], [-1.1, 0.4], [0.9, -1.3], [1.7, 1.2], [-0.6, -0.8]];

/** A plane field from typed components: F(x, y) → [P, Q], with the TeX of P and Q and its scalar curl. */
function field(Ptext, Qtext) {
  const P = compile(Ptext, ['x', 'y']);
  const Q = compile(Qtext, ['x', 'y']);
  const F = (x, y) => [P(x, y), Q(x, y)];
  F.P = P;
  F.Q = Q;
  F.Ptex = toTex(parse(Ptext, { vars: ['x', 'y'] }));
  F.Qtex = toTex(parse(Qtext, { vars: ['x', 'y'] }));
  F.curl = (x, y) => partial(Q, [x, y], 0) - partial(P, [x, y], 1);
  F.div = (x, y) => partial(P, [x, y], 0) + partial(Q, [x, y], 1);
  return F;
}
/** Throws unless F's scalar curl (or divergence) equals the typed expression at sample points. */
function curlIs(F, text, what, kind = 'curl') {
  const g = compile(text, ['x', 'y']);
  for (const [x, y] of PTS2) assert(close(F[kind](x, y), g(x, y), 1e-6), `${what}: ${kind} is not ${text} at (${x}, ${y})`);
}
/** ∮ around pieces [r(t), t0, t1]: the sum of the line integrals. */
const around = (F, pieces) => pieces.reduce((s, [r, a, b]) => s + lineIntegral(F, r, a, b), 0);
/** ∬ over a polar region θ ∈ [a, b], r ∈ [r0, r1] of g(x, y) r dr dθ. */
const polar2 = (g, a, b, r0, r1) => integrate2((th, r) => g(r * Math.cos(th), r * Math.sin(th)) * r, a, b, r0, r1);
const circle = (R, ccw = true) => [(t) => [R * Math.cos(ccw ? t : -t), R * Math.sin(ccw ? t : -t)], 0, TAU];

// ---------------------------------------------------------------- data

/** Beat 1: the flat region and its boundary (Stokes lying in the floor). */
const BLOB = (th) => 1.45 + 0.25 * Math.cos(3 * th);
const blobPt = (t) => [BLOB(t) * Math.cos(t), BLOB(t) * Math.sin(t)];
/** Tails of the k̂ arrows, spread across the camera's view so none hides the z-axis; the label goes on the rightmost. */
const K_AT = [[0.75, -0.6], [-0.45, -0.85], [0.55, 0.8], [-0.75, 0.75]];
const K_LABEL = 3;

/** Beat 2: the triangle from the work lecture. */
const F_TRI = field('xy', 'x^2');
curlIs(F_TRI, 'x', 'triangle');
const TRI = { x: [0, 1], y: [0, (x) => 1 - x], tex: { a: '0', b: '1', hi: 'y = 1 - x' } };
const TRI_PIECES = [[(t) => [t, 0], 0, 1], [(t) => [1 - t, t], 0, 1], [(t) => [0, 1 - t], 0, 1]];
const TRI_W = TRI_PIECES.map((pc) => around(F_TRI, [pc]));
const TRI_LINE = TRI_W.reduce((a, b) => a + b, 0);
const TRI_DBL = integrate2((x, y) => F_TRI.curl(x, y), 0, 1, 0, (x) => 1 - x);
assert(close(TRI_LINE, 1 / 6) && close(TRI_DBL, TRI_LINE, 1e-6), 'triangle: both sides 1/6');
assert(close(TRI_W[0], 0) && close(TRI_W[2], 0), 'triangle: bottom and left side give 0');
// the inner integral ∫_0^{1−x} x dy = x(1 − x); then ∫_0^1 x − x² dx = 1/2 − 1/3
assert(close(integrate((x) => x * (1 - x), 0, 1), TRI_DBL, 1e-7) && close(1 / 2 - 1 / 3, TRI_DBL, 1e-7), 'triangle: inner and outer integrals');

/** Beats 3, 10, 11: the upper half-annulus 1 ≤ r ≤ 2. */
const F_HA = field('y^2', '3xy');
curlIs(F_HA, 'y', 'half-annulus');
const HA = { theta: [0, PI], r: [1, 2], tex: { lo: 'r = 1', hi: 'r = 2' } };
const HA_PIECES = {
  right: [(t) => [1 + t, 0], 0, 1],
  outer: [(t) => [2 * Math.cos(t), 2 * Math.sin(t)], 0, PI],
  left: [(t) => [-2 + t, 0], 0, 1],
  inner: [(t) => [Math.cos(PI - t), Math.sin(PI - t)], 0, PI], // clockwise: θ from π down to 0
};
const HA_INNER_CCW = [(t) => [Math.cos(t), Math.sin(t)], 0, PI];
const HA_W = Object.fromEntries(Object.entries(HA_PIECES).map(([k, pc]) => [k, around(F_HA, [pc])]));
const HA_LINE = Object.values(HA_W).reduce((a, b) => a + b, 0);
const HA_THETA = integrate(Math.sin, 0, PI); // 2
const HA_R = integrate((r) => r * r, 1, 2); // 7/3
const HA_DBL = polar2(F_HA.curl, 0, PI, 1, 2);
assert(close(HA_DBL, 14 / 3, 1e-6) && close(HA_THETA * HA_R, HA_DBL, 1e-6) && close(HA_LINE, HA_DBL, 1e-6), 'half-annulus: 14/3 both ways');
const HA_WRONG = HA_W.right + HA_W.outer + HA_W.left + around(F_HA, [HA_INNER_CCW]);
assert(close(HA_W.right, 0) && close(HA_W.left, 0), 'half-annulus: the segments give 0');
assert(close(HA_W.outer, 16 / 3) && close(HA_W.inner, -2 / 3) && close(HA_WRONG, 6), 'half-annulus pieces 16/3, −2/3; wrong total 6');
// antiderivatives on stage: [−cos θ]_0^π = 2 and [r³/3]_1^2 = 8/3 − 1/3 = 7/3
assert(close(-Math.cos(PI) + Math.cos(0), HA_THETA) && close(8 / 3 - 1 / 3, HA_R), 'half-annulus antiderivatives');
// beat 10's note: on the arc of radius R, counterclockwise, F · r′ = R³(3 sin t cos² t − sin³ t), whose integral over [0, π] is R³(2 − 4/3)
const haArc = (R, t) => R ** 3 * (3 * Math.sin(t) * Math.cos(t) ** 2 - Math.sin(t) ** 3);
assert([0.3, 1.2, 2.5].every((t) => {
  const [P, Q] = F_HA(2 * Math.cos(t), 2 * Math.sin(t));
  return close(P * -2 * Math.sin(t) + Q * 2 * Math.cos(t), haArc(2, t));
}), 'half-annulus: arc integrand');
assert(close(integrate((t) => haArc(1, t), 0, PI), 2 - 4 / 3, 1e-9) && close(2 / 3 * 8, HA_W.outer, 1e-6) && close(2 / 3, -HA_W.inner, 1e-6), 'half-annulus: arcs are 2R³/3');

/** Beat 4: ⟨−y, x⟩ around the unit circle clockwise. */
const F_ROT = field('-y', 'x');
curlIs(F_ROT, '2', 'rotation');
const ROT_CW = around(F_ROT, [circle(1, false)]);
const ROT_KEY = keyed('-2pi', ROT_CW, 'try-green-sign');
assert(close(polar2(F_ROT.curl, 0, TAU, 0, 1), -ROT_CW, 1e-6), 'rotation: Green gives 2π counterclockwise');

/** Beat 5: the flux form for ⟨x³, y³⟩ on the circle of radius 2. */
const F_CUBE = field('x^3', 'y^3');
curlIs(F_CUBE, '3x^2 + 3y^2', 'flux form', 'div');
const FX_R = 2;
const FX_OUT = integrate((t) => {
  const [P, Q] = F_CUBE(FX_R * Math.cos(t), FX_R * Math.sin(t));
  return (P * Math.cos(t) + Q * Math.sin(t)) * FX_R; // F · n̂ ds with ds = R dt
}, 0, TAU);
const FX_DBL = polar2(F_CUBE.div, 0, TAU, 0, FX_R);
assert(close(FX_DBL, 24 * PI, 1e-6) && close(FX_OUT, FX_DBL, 1e-6), 'flux form: 24π both ways');
// on stage: 2π · [3r⁴/4]_0^2 = 2π · 12
const FX_R4 = (3 / 4) * FX_R ** 4;
assert(close(integrate((r) => 3 * r ** 3, 0, FX_R), FX_R4) && close(TAU * FX_R4, FX_DBL, 1e-6), 'flux form: the r integral');

/** Beat 6: the area of an ellipse from a line integral. */
const EA = 3;
const EB = 2;
const F_AREA = field('-y/2', 'x/2');
curlIs(F_AREA, '1', 'area field');
const ELLIPSE = [(t) => [EA * Math.cos(t), EB * Math.sin(t)], 0, TAU];
const E_AREA = around(F_AREA, [ELLIPSE]);
assert(close(E_AREA, PI * EA * EB, 1e-6), 'ellipse area πab');
assert(linspace(0, 6, 7).every((t) => close(EA * Math.cos(t) * EB * Math.cos(t) + EB * Math.sin(t) * EA * Math.sin(t), EA * EB)), 'x dy − y dx = ab dt');

/** Beat 7: ∮ −y³ dx + x³ dy around the unit circle. */
const F_FILL = field('-y^3', 'x^3');
const FILL_CURL = '3x^2 + 3y^2';
curlIs(F_FILL, FILL_CURL, 'fill-green');
const FILL_V = around(F_FILL, [circle(1)]);
const FILL_KEY = keyed('3pi/2', FILL_V, 'fill-green');
assert(close(polar2(F_FILL.curl, 0, TAU, 0, 1), FILL_V, 1e-6), 'fill-green: both sides');

/** Beat 8: the vortex field and the annulus. */
const VORTEX = (x, y) => [-y / (x * x + y * y), x / (x * x + y * y)];
const vortexCurl = (x, y) => partial((u, v) => VORTEX(u, v)[1], [x, y], 0) - partial((u, v) => VORTEX(u, v)[0], [x, y], 1);
assert(PTS2.every(([x, y]) => Math.abs(vortexCurl(x, y)) < 1e-6), 'vortex: zero scalar curl');
// on stage: Q_x = P_y = (y² − x²)/(x² + y²)²
assert(PTS2.every(([x, y]) => {
  const both = (y * y - x * x) / (x * x + y * y) ** 2;
  return close(partial((u, v) => VORTEX(u, v)[1], [x, y], 0), both, 1e-6) && close(partial((u, v) => VORTEX(u, v)[0], [x, y], 1), both, 1e-6);
}), 'vortex: Q_x and P_y');
const V_OUT = lineIntegral(VORTEX, ...circle(2));
const V_IN = lineIntegral(VORTEX, ...circle(1));
assert(close(V_OUT, TAU, 1e-6) && close(V_IN, TAU, 1e-6), 'vortex: 2π around both circles');
const RING = { theta: [0, TAU], r: [1, 2] };

/** Beat 9: closing the parabola. */
const F_CL = field('xy', 'x^2');
const CL_UP = lineIntegral(F_CL, (t) => [t, t * t], 0, 2);
const CL_BOTTOM = lineIntegral(F_CL, (t) => [t, 0], 0, 2);
const CL_RIGHT = lineIntegral(F_CL, (t) => [2, t], 0, 4);
const CL_DBL = integrate2((x, y) => F_CL.curl(x, y), 0, 2, 0, (x) => x * x);
const CL_X3 = integrate((x) => x * x * x, 0, 2);
const CL_DOWN = CL_DBL - CL_BOTTOM - CL_RIGHT;
assert(close(CL_DBL, 4) && close(CL_X3, CL_DBL) && close(CL_BOTTOM, 0) && close(CL_RIGHT, 16), 'close-path pieces');
// the direct check: x = t, y = t², dx = dt, dy = 2t dt: t·t² + t²·2t = 3t³
assert([0.4, 1.3].every((t) => close(t * t * t + t * t * 2 * t, 3 * t ** 3)), 'close-path: check integrand');
assert(close(-CL_DOWN, CL_UP, 1e-6) && close(CL_UP, 12, 1e-6), 'close-path: 12 both ways');
assert(close(integrate((t) => 3 * t ** 3, 0, 2), CL_UP, 1e-6), 'close-path direct check');
const UNDER = { x: [0, 2], y: [0, (x) => x * x] };

// ---------------------------------------------------------------- workout: Green on a region

/**
 * Fields with simple scalar curls; `polar` = [c, m, g]: in polar coordinates curl · r = c r^m g(θ) (g = 1, sin, cos).
 * `terms` = [[c, i, j], …]: the curl as Σ c x^i y^j, for the inner and outer integrals the solutions write out.
 * qx and py are the TeX of Q_x and P_y the solution shows; curlIs checks all of it numerically.
 */
const WF = [
  { P: 'y^2', Q: '3xy', qx: '3y', py: '2y', curl: 'y', polar: [1, 2, 'sin'], terms: [[1, 0, 1]] },
  { P: '-y^3', Q: 'x^3', qx: '3x^2', py: '-3y^2', curl: '3x^2 + 3y^2', polar: [3, 3, '1'], terms: [[3, 2, 0], [3, 0, 2]] },
  { P: 'xy', Q: 'x^2', qx: '2x', py: 'x', curl: 'x', polar: [1, 2, 'cos'], terms: [[1, 1, 0]] },
  { P: '-3y', Q: 'x', qx: '1', py: '-3', curl: '4', polar: [4, 1, '1'], terms: [[4, 0, 0]] },
  { P: 'x^2 - y', Q: 'x + y^2', qx: '1', py: '-1', curl: '2', polar: [2, 1, '1'], terms: [[2, 0, 0]] },
  { P: '-x^2y', Q: 'xy^2', qx: 'y^2', py: '-x^2', curl: 'x^2 + y^2', polar: [1, 3, '1'], terms: [[1, 2, 0], [1, 0, 2]] },
  { P: 'y^2 + x', Q: '2xy + x^2', qx: '2y + 2x', py: '2y', curl: '2x', polar: [2, 2, 'cos'], terms: [[2, 1, 0]] },
].map((w, i) => {
  const F = field(w.P, w.Q);
  curlIs(F, w.curl, `workout field ${i}`);
  const [c, m, g] = w.polar;
  const trig = { 1: () => 1, sin: Math.sin, cos: Math.cos }[g];
  for (const [r, th] of [[0.7, 0.4], [1.6, 2.2]]) assert(close(F.curl(r * Math.cos(th), r * Math.sin(th)) * r, c * r ** m * trig(th), 1e-6), `workout field ${i}: polar form`);
  for (const [x, y] of PTS2) assert(close(F.curl(x, y), w.terms.reduce((s, [k, p, q]) => s + k * x ** p * y ** q, 0), 1e-6), `workout field ${i}: terms`);
  const curlTex = toTex(parse(w.curl, { vars: ['x', 'y'] }));
  return { ...w, F, trig, curlTex, curlP: / /.test(w.curl) ? `(${curlTex})` : curlTex };
});
const TRIG_TEX = { 1: '', sin: '\\sin\\theta', cos: '\\cos\\theta' };
const TRIG_ANTI = { 1: '\\theta', sin: '-\\cos\\theta', cos: '\\sin\\theta' };

// Polynomials in x as coefficient arrays [c0, c1, …], for the iterated integrals over rectangles and triangles.
const padd = (p, q) => Array.from({ length: Math.max(p.length, q.length) }, (_, k) => (p[k] ?? 0) + (q[k] ?? 0));
const pmul = (p, q) => {
  const out = Array(p.length + q.length - 1).fill(0);
  p.forEach((u, i) => q.forEach((v, j) => { out[i + j] += u * v; }));
  return out;
};
const ppow = (p, n) => Array.from({ length: n }).reduce((acc) => pmul(acc, p), [1]);
const pint = (p) => [0, ...p.map((c, k) => c / (k + 1))];
const peval = (p, x) => p.reduce((s, c, k) => s + c * x ** k, 0);
/** Σ c x^i y^j as TeX (coefficients through texNum), in the order listed. */
function monosTex(terms) {
  const out = [];
  for (const [c, i, j] of terms) {
    if (Math.abs(c) < 1e-12) continue;
    const body = `${i ? (i === 1 ? 'x' : `x^{${i}}`) : ''}${j ? (j === 1 ? 'y' : `y^{${j}}`) : ''}`;
    const mag = texNum(Math.abs(c));
    const t = body && mag === '1' ? body : `${mag}${body}`;
    out.push(out.length ? ` ${c < 0 ? '-' : '+'} ${t}` : `${c < 0 ? '-' : ''}${t}`);
  }
  return out.join('') || '0';
}
const polyTex = (p) => monosTex(p.map((c, k) => [c, k, 0]).reverse());

/** Regions: description, boundary pieces (positively oriented) and how to integrate over them. */
function region(kind, a, b) {
  const sq = (v) => `x^2 + y^2 \\le ${v * v}`;
  switch (kind) {
    case 'disk':
      return { kind, polar: [0, TAU, 0, a], th: ['0', '2\\pi'], rr: ['0', String(a)], md: `the disk $${sq(a)}$`, pieces: [circle(a)] };
    case 'half':
      return {
        kind, polar: [0, PI, 0, a], th: ['0', '\\pi'], rr: ['0', String(a)], md: `the upper half-disk $${sq(a)}$, $y \\ge 0$`,
        pieces: [[(t) => [-a + 2 * a * t, 0], 0, 1], [(t) => [a * Math.cos(t), a * Math.sin(t)], 0, PI]],
      };
    case 'ring':
      return {
        kind, polar: [0, PI, 1, a], th: ['0', '\\pi'], rr: ['1', String(a)], md: `the upper half-annulus $1 \\le x^2 + y^2 \\le ${a * a}$, $y \\ge 0$`,
        pieces: [[(t) => [1 + (a - 1) * t, 0], 0, 1], [(t) => [a * Math.cos(t), a * Math.sin(t)], 0, PI], [(t) => [-a + (a - 1) * t, 0], 0, 1], [(t) => [Math.cos(PI - t), Math.sin(PI - t)], 0, PI]],
      };
    case 'rect':
      return {
        kind, rect: [a, b], md: `the rectangle $0 \\le x \\le ${a}$, $0 \\le y \\le ${b}$`,
        pieces: [[(t) => [a * t, 0], 0, 1], [(t) => [a, b * t], 0, 1], [(t) => [a - a * t, b], 0, 1], [(t) => [0, b - b * t], 0, 1]],
      };
    default: {
      const hi = b === a ? `${a} - x` : `${texNum(b)} - ${texNum(b / a)}x`;
      return {
        kind, tri: [a, b], hiTex: hi, md: `the triangle with vertices $(0,0)$, $(${a},0)$ and $(0,${b})$`,
        pieces: [[(t) => [a * t, 0], 0, 1], [(t) => [a - a * t, b * t], 0, 1], [(t) => [0, b - b * t], 0, 1]],
      };
    }
  }
}
const termTex = (text) => {
  const t = toTex(parse(text, { vars: ['x', 'y'] }));
  return / [-+] /.test(text) ? `(${t})` : t;
};
const lineTex = (w) => `${termTex(w.P)}\\,dx + ${termTex(w.Q)}\\,dy`;

function greenItem({ f, kind, a, b }) {
  const w = WF[f];
  const R = region(kind, a, b);
  let value;
  let setup;
  let hint2;
  if (R.polar) {
    const [t0, t1, r0, r1] = R.polar;
    const [c, m, g] = w.polar;
    const TH = integrate(w.trig, t0, t1);
    const RR = integrate((r) => r ** m, r0, r1);
    value = polar2(w.F.curl, t0, t1, r0, r1);
    assert(close(value, c * TH * RR, 1e-6), 'workout polar split');
    const integrand = `${c === 1 ? '' : c}r^{${m}}${TRIG_TEX[g] ? `\\,${TRIG_TEX[g]}` : ''}`;
    setup = [
      `In polar coordinates $D$ is $${R.rr[0]} \\le r \\le ${R.rr[1]}$, $${R.th[0]} \\le \\theta \\le ${R.th[1]}$, and $${w.curlP}\\,dA$ becomes $${integrand}\\,dr\\,d\\theta$ (substitute $x = r\\cos\\theta$, $y = r\\sin\\theta$; the extra $r$ is from $dA = r\\,dr\\,d\\theta$). It separates: $$\\int_{${R.th[0]}}^{${R.th[1]}}\\!\\int_{${R.rr[0]}}^{${R.rr[1]}} ${integrand}\\,dr\\,d\\theta = ${c === 1 ? '' : `${c}\\cdot`}\\Big(\\int_{${R.th[0]}}^{${R.th[1]}} ${TRIG_TEX[g] || '1'}\\,d\\theta\\Big)\\Big(\\int_{${R.rr[0]}}^{${R.rr[1]}} r^{${m}}\\,dr\\Big).$$`,
      `Each factor: $$\\int_{${R.th[0]}}^{${R.th[1]}} ${TRIG_TEX[g] || '1'}\\,d\\theta = \\Big[${TRIG_ANTI[g]}\\Big]_{${R.th[0]}}^{${R.th[1]}} = ${texNum(TH)},\\qquad \\int_{${R.rr[0]}}^{${R.rr[1]}} r^{${m}}\\,dr = \\Big[\\frac{r^{${m + 1}}}{${m + 1}}\\Big]_{${R.rr[0]}}^{${R.rr[1]}} = ${texNum(RR)},$$ so the double integral is $${c === 1 ? '' : `${c}\\cdot`}${texNum(TH)}\\cdot${texNum(RR)} = ${texNum(value)}$.`,
    ];
    hint2 = 'The region is round: use polar coordinates, and remember $dA = r\\,dr\\,d\\theta$.';
  } else {
    // ∫_0^{h(x)} Σ c x^i y^j dy with h(x) = b + m x: Σ c x^i h^{j+1} / (j + 1)
    const m = R.rect ? 0 : -b / a;
    const hTex = R.rect ? String(b) : R.hiTex;
    const inner = w.terms.reduce((acc, [c, i, j]) => padd(acc, pmul([...Array(i).fill(0), c / (j + 1)], ppow([b, m], j + 1))), [0]);
    const outer = pint(inner);
    value = integrate2((x, y) => w.F.curl(x, y), 0, a, 0, (x) => b + m * x);
    assert([0.2, 0.7].every((t) => close(peval(inner, t * a), integrate((y) => w.F.curl(t * a, y), 0, b + m * t * a), 1e-6)), `workout ${f} ${kind}: inner integral`);
    assert(close(peval(outer, a), value, 1e-6), `workout ${f} ${kind}: outer integral`);
    const yAnti = monosTex(w.terms.map(([c, i, j]) => [c / (j + 1), i, j + 1]));
    const innerTex = polyTex(inner);
    setup = [
      `${R.rect ? 'Over the rectangle every limit is a constant' : `Vertical strips run from $y = 0$ up to the hypotenuse $y = ${R.hiTex}$, for $0 \\le x \\le ${a}$`}: $$\\iint_D ${w.curlP}\\,dA = \\int_0^{${a}}\\!\\int_0^{${hTex}} ${w.curlP}\\,dy\\,dx.$$`,
      `Inner integral, holding $x$ fixed: $$\\int_0^{${hTex}} ${w.curlP}\\,dy = \\Big[${yAnti}\\Big]_{y=0}^{y=${hTex}} = ${innerTex}.$$`,
      `Outer integral: $$\\int_0^{${a}} \\big(${innerTex}\\big)\\,dx = \\Big[${polyTex(outer)}\\Big]_0^{${a}} = ${texNum(value)}.$$`,
    ];
    hint2 = R.rect
      ? `Over the rectangle the limits are constants: $\\int_0^{${a}}\\!\\int_0^{${b}} \\dots\\,dy\\,dx$.`
      : `Use vertical strips: $0 \\le x \\le ${a}$, and $y$ from $0$ up to the hypotenuse.`;
  }
  const direct = around(w.F, R.pieces);
  assert(close(direct, value, 1e-6), `workout ${f} ${kind} ${a} ${b}: Green fails (${direct} vs ${value})`);
  const text = keyed(exactText(value), value, `workout ${f} ${kind}`);
  const integral = `\\oint_C ${lineTex(w)}`;
  return {
    prompt: `Use Green's theorem to evaluate $$${integral},$$ where $C$ is the positively oriented boundary of ${R.md}. Give the exact value.`,
    answer: { type: 'number', value: text },
    hints: ['Find $Q_x$ and $P_y$, then subtract: that difference is the integrand of the double integral.', hint2],
    solution: [
      `Here $P = ${w.F.Ptex}$ and $Q = ${w.F.Qtex}$, so $Q_x - P_y = ${w.qx} - (${w.py}) = ${w.curlTex}$. The field is a polynomial, smooth on all of $D$, and $C$ is positively oriented, so Green's theorem applies: $$${integral} = \\iint_D ${w.curlP}\\,dA.$$`,
      ...setup,
      `So the circulation is $${texNum(value)}$. Check: parametrizing the ${R.pieces.length} pieces of the boundary and adding their line integrals gives the same number (numerically $${value.toFixed(4)}$).`,
    ],
  };
}
const WO_KINDS = [
  ['disk', [1, 2, 3]],
  ['half', [1, 2, 3]],
  ['ring', [2, 3]],
  ['rect', [1, 2, 3]],
  ['tri', [1, 2, 3]],
];
const WO_GREEN = greenItem({ f: 0, kind: 'ring', a: 2 });
assert(WO_GREEN.answer.value === '14/3', 'wo-green is PLAN\'s 14/3');

// ---------------------------------------------------------------- scene helpers

const L = { x: 45, anchor: [0, 0.5] };
const CAM = [-35, 20];
const TOP = [90, 89];
const unitPlane = (s, o) => s.plane({ range: [-0.3, 1.35, -0.3, 1.35], step: 0.5, labels: false, names: ['x', 'y'], ...o });
const haPlane = (s, o) => s.plane({ range: [-2.6, 2.6, -0.7, 2.6], labels: false, names: ['x', 'y'], ...o });
/** A theorem stated on stage: a blue title, the formula, a note under it (left column); reveal() writes them in turn. */
function banner(s, title, tex, { y, note, x = 45 } = {}) {
  const t = s.text(title, { x, y, size: 30, color: C.blue, anchor: [0, 0.5], visible: false });
  const fs = [tex].flat().map((line, i) => s.tex(line, { x: x + (i ? 30 : 0), y: y + 62 + 92 * i, size: 32, anchor: [0, 0.5], visible: false }));
  const n = note ? s.tex(note, { x, y: y + 62 + 92 * fs.length - 15, size: 30, color: C.muted, anchor: [0, 0.5], visible: false }) : null;
  return {
    t, fs, n,
    reveal: async () => {
      await t.fadeIn();
      for (const f of fs) await f.write({ duration: 1000 });
      if (n) await n.fadeIn();
    },
  };
}
/** The four boundary pieces of the half-annulus as plane curves with orientation arrows. */
function haPieces(p, { visible = false, inner = HA_PIECES.inner, innerColor = C.red } = {}) {
  const mk = ([r, a, b], color = C.red, arrows = 1) => p.parametric(r, { t: [a, b], color, width: 5, arrows, visible });
  return [mk(HA_PIECES.right), mk(HA_PIECES.outer, C.red, 2), mk(HA_PIECES.left), mk(inner, innerColor, 1)];
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'green',
  title: "Green's theorem",
  goals: [
    "State Green's theorem $\\oint_C P\\,dx + Q\\,dy = \\iint_D (Q_x - P_y)\\,dA$ for a positively oriented boundary (region on the left), and see it as Stokes' theorem with $\\vec N = \\hat k$",
    'Use the flux form $\\oint_C \\vec F\\cdot\\hat n\\,ds = \\iint_D (P_x + Q_y)\\,dA$',
    'Compute areas as $\\frac12\\oint_C x\\,dy - y\\,dx$, handle regions with holes, and close an open path to use the theorem',
  ],
  beats: [
    // 1
    {
      id: 'green-from-stokes',
      title: 'Stokes, lying flat',
      scene(s) {
        const sp = s.space3d({ x: 690, y: 300, size: 330, range: [[-2, 2], [-2, 2], [0, 1.4]], floor: true, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const reg = sp.region({ polar: { r: [0, BLOB] } }, { color: C.blue, opacity: 0.4, visible: false });
        const ks = sp.group3d({ visible: false });
        K_AT.forEach(([x, y], i) => sp.vector([0, 0, 1], { tail: [x, y, 0], color: C.purple, width: 4, label: i === K_LABEL ? '\\hat k' : undefined, parent: ks }));
        const edge = sp.curve((t) => [...blobPt(t), 0], { t: [0, TAU], color: C.red, width: 5, arrows: 4, visible: false });
        const hero = s.tex('\\oint_{\\col{red}{\\partial S}} \\vec F\\cdot d\\vec r = \\iint_S (\\operatorname{curl}\\vec F)\\cdot \\part{n}{\\vec N}\\,dS', { ...L, y: 80, size: 34, visible: false });
        const flat = s.tex('\\vec N = \\hat k,\\quad dS = dA', { ...L, y: 168, size: 34, color: C.purple, visible: false });
        const f = s.tex('\\vec F = \\langle P(x, y),\\ Q(x, y),\\ 0\\rangle', { ...L, y: 243, size: 34, visible: false });
        // the reminder sits under the derivation, below the floor of the top view (it is wider than the left column)
        const cv = s.tex('\\operatorname{curl}\\vec F = \\langle 0,\\ 0,\\ Q_x - P_y\\rangle', { ...L, y: 325, size: 34, visible: false });
        const c = s.tex('(\\operatorname{curl}\\vec F)\\cdot\\hat k = \\col{green}{Q_x - P_y}', { ...L, y: 405, size: 34, visible: false });
        const rem = s.tex('\\operatorname{curl}\\vec F = \\langle R_y - Q_z,\\ P_z - R_x,\\ Q_x - P_y\\rangle', { ...L, y: 505, size: 28, color: C.muted, visible: false });
        const card = banner(s, "Green's theorem", ['\\oint_C P\\,dx + Q\\,dy', '= \\iint_D (Q_x - P_y)\\,dA'], { y: 232, note: '\\text{region } D \\text{ on the left of } C' });
        return { sp, reg, ks, edge, hero, flat, f, rem, cv, c, card };
      },
      steps: [
        {
          say: "Take Stokes' theorem and lay the surface flat in the xy-plane. Its normal is $\\hat k${k hat} everywhere, pointing straight up, and $dS${d S} is just $dA${d A}.",
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write({ duration: 1300 }));
            await o.reg.grow({ duration: 1200 });
            await s.all(o.ks.draw({ lag: 120 }), o.flat.write());
          },
        },
        {
          say: 'For a field $\\langle P, Q\\rangle${P, Q} in the plane, the curl has only a $\\hat k${k hat} component, $Q_x - P_y${Q sub x minus P sub y}. Dotted with $\\hat k${k hat}, that is all that survives.',
          do: async (s, o) => {
            await s.all(o.f.write(), o.ks.fadeOut({ duration: 900 }), o.sp.rotate(...TOP, { duration: 2000 }));
            await o.rem.fadeIn();
            await o.cv.write();
            await o.c.write();
          },
          hold: 3000,
        },
        {
          say: "So the circulation around the boundary equals the double integral of $Q_x - P_y${Q sub x minus P sub y}. That's Green's theorem. The boundary runs counterclockwise: walk it and the region stays on your left.",
          do: async (s, o) => {
            await s.all(o.edge.draw({ duration: 1800 }), o.f.fadeOut(), o.rem.fadeOut(), o.cv.fadeOut(), o.c.fadeOut());
            await o.card.reveal();
          },
          hold: 3000,
        },
      ],
    },

    // 2
    {
      id: 'triangle-check',
      title: 'Checking it on a triangle',
      scene(s) {
        const p = unitPlane(s, { x: 700, y: 300, width: 400, visible: false });
        const R = p.region(TRI, { visible: false });
        const or = R.orient({ count: 3, color: C.red, visible: false });
        const st = R.strip(0.35, { visible: false, labelSize: 30 });
        const hero = s.tex(`\\vec F = \\langle ${F_TRI.Ptex},\\ ${F_TRI.Qtex}\\rangle`, { ...L, y: 62, size: 36, visible: false });
        // inline fractions keep the three piece rows one line tall; the bottom and left rows say why they vanish
        const tfrac = (x) => texNum(x).replace(/\\frac\{(\d+)\}\{(\d+)\}/, '$1/$2');
        const rows = [
          `\\text{bottom } (y = 0)\\text{: } ${tfrac(TRI_W[0])}`,
          `\\text{hypotenuse: } ${tfrac(TRI_W[1])}`,
          `\\text{left side } (x = 0)\\text{: } ${tfrac(TRI_W[2])}`,
        ].map((t, i) => s.tex(t, { ...L, y: 125 + 55 * i, size: 32, visible: false }));
        const sum = s.tex(`\\oint_C \\vec F\\cdot d\\vec r = \\col{green}{${texNum(TRI_LINE)}}`, { ...L, y: 318, size: 34, visible: false });
        const curl = s.tex('Q_x - P_y = 2x - x = \\col{yellow}{x}', { ...L, y: 418, size: 34, visible: false });
        // step 3 clears the piece rows and lifts sum and curl; the double integral then runs down the column
        const dbl = [
          ['\\iint_D x\\,dA = \\int_0^1\\!\\int_0^{1 - x} x\\,dy\\,dx', 320],
          ['= \\int_0^1 x(1 - x)\\,dx', 412],
          [`= \\Big[\\frac{x^2}{2} - \\frac{x^3}{3}\\Big]_0^1 = \\frac12 - \\frac13 = \\col{green}{${texNum(TRI_DBL)}}`, 505],
        ].map(([t, y], i) => s.tex(t, { x: L.x + (i ? 30 : 0), y, size: 30, anchor: L.anchor, visible: false }));
        return { p, R, or, st, hero, rows, sum, curl, dbl };
      },
      steps: [
        {
          say: 'In the work lecture we walked around this triangle with $\\vec F = \\langle xy, x^2\\rangle${F equals x y, x squared}: three pieces, three parametrizations, and a total of one sixth.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.hero.write());
            await o.R.draw();
            await o.or.draw();
            await s.stagger(o.rows.map((r) => () => r.fadeIn()), 500);
            await o.sum.write();
          },
          hold: 2500,
        },
        {
          say: "Green's theorem does it with one integral. $Q_x - P_y${Q sub x minus P sub y} is $2x - x${two x minus x}: just $x${x}.",
          do: async (s, o) => {
            await o.curl.write();
          },
        },
        {
          say: 'Integrate $x${x} over the triangle with vertical strips: $y${y} runs from zero up to the hypotenuse $y = 1 - x${y equals one minus x}, and $x${x} from zero to one.',
          do: async (s, o) => {
            await s.all(o.or.fadeOut(), ...o.rows.map((r) => r.fadeOut()), o.sum.moveTo(L.x, 140), o.curl.moveTo(L.x, 232));
            await o.st.draw();
            await o.st.sweep(0.8, { duration: 1600 });
            await o.st.slideTo(0.4, { duration: 800 });
            await o.dbl[0].write({ duration: 1200 });
          },
        },
        {
          say: 'The inner integral just multiplies $x${x} by the strip\'s length, $1 - x${one minus x}. Then a half minus a third is one sixth: the same number, and nothing to parametrize.',
          do: async (s, o) => {
            await o.dbl[1].write();
            await o.dbl[2].write();
          },
        },
      ],
    },

    // 3
    {
      id: 'half-annulus',
      title: "Easy inside, hard on the edge",
      scene(s) {
        const p = haPlane(s, { x: 725, y: 270, width: 410, visible: false });
        // the strip's r = 1 label would land on the x-axis inside the hole; the bounds are spelled out in `cap`
        const R = p.region({ ...HA, tex: { hi: HA.tex.hi } }, { visible: false });
        const pieces = haPieces(p);
        const st = R.strip(PI / 3, { visible: false, labelSize: 30, limits: false });
        const given = s.tex('\\oint_C y^2\\,dx + 3xy\\,dy', { ...L, y: 75, size: 38, visible: false });
        const four = s.text('four pieces to parametrize', { ...L, y: 165, size: 30, color: C.muted, visible: false });
        const curl = s.tex('Q_x - P_y = 3y - 2y = \\col{yellow}{y}', { ...L, y: 235, size: 34, visible: false });
        // step 3 clears `four` and `curl`; the integral then runs down the left column under the given circulation
        const IX = L.x + 25;
        const dbl = s.tex('= \\iint_D \\col{yellow}{y}\\,dA', { x: IX, y: 172, size: 32, anchor: L.anchor, visible: false });
        const pol = s.tex('= \\int_0^{\\pi}\\!\\int_1^2 (r\\sin\\theta)\\,r\\,dr\\,d\\theta', { x: IX, y: 262, size: 30, anchor: L.anchor, visible: false });
        const split = s.tex('= \\Big(\\int_0^{\\pi}\\sin\\theta\\,d\\theta\\Big)\\Big(\\int_1^2 r^2\\,dr\\Big)', { x: IX, y: 352, size: 30, anchor: L.anchor, visible: false });
        const anti = s.tex('= \\Big[-\\cos\\theta\\Big]_0^{\\pi}\\cdot\\Big[\\frac{r^3}{3}\\Big]_1^2', { x: IX, y: 442, size: 30, anchor: L.anchor, visible: false });
        const val = s.tex(`= ${texNum(HA_THETA)}\\cdot\\Big(\\frac83 - \\frac13\\Big) = \\col{green}{${texNum(HA_DBL)}}`, { x: IX, y: 527, size: 30, anchor: L.anchor, visible: false });
        const cap = s.tex('1 \\le r \\le 2,\\ \\ 0 \\le \\theta \\le \\pi', { x: 745, y: 445, size: 30, visible: false });
        const rem = s.tex('y = r\\sin\\theta,\\ \\ dA = r\\,dr\\,d\\theta', { x: 745, y: 505, size: 28, color: C.muted, visible: false });
        return { p, R, pieces, st, given, four, curl, dbl, pol, split, anti, val, cap, rem };
      },
      steps: [
        {
          say: 'Here is a circulation around the upper half of a ring, between radius one and radius two. Keeping the region on the left, the boundary has four pieces: two segments and two arcs, and the inner arc runs clockwise.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.given.write());
            await o.R.draw({ duration: 900 });
            await s.stagger(o.pieces.map((c) => () => c.draw({ duration: 900 })), 800);
            await o.four.fadeIn();
          },
        },
        {
          say: 'Green turns all four into one double integral. $Q_x - P_y${Q sub x minus P sub y} is $3y - 2y${three y minus two y}, which is just $y${y}.',
          do: async (s, o) => {
            await o.curl.write();
          },
        },
        {
          say: 'The region is polar: $r${r} from one to two, $\\theta${theta} from zero to pi. With $y = r\\sin\\theta${y equals r sine theta} and the extra $r${r}, it splits into two easy integrals.',
          do: async (s, o) => {
            await s.all(o.four.fadeOut(), o.curl.fadeOut(), o.st.draw(), o.cap.fadeIn());
            await o.dbl.write();
            await o.st.sweep(1.15, { duration: 1500 });
            await s.all(o.pol.write(), o.rem.fadeIn());
            await o.split.write();
          },
          hold: 2500,
        },
        {
          say: 'Minus cosine from zero to pi is two, and $r^3/3${r cubed over three} from one to two is seven thirds. Two times seven thirds: fourteen thirds.',
          do: async (s, o) => {
            await o.anti.write();
            await o.val.write();
          },
        },
      ],
    },

    // 4
    {
      id: 'try-green-sign',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Watch the direction.',
      prompt: '$C$ is the unit circle traversed **clockwise**, and $\\vec F = \\langle -y, x\\rangle$. Find $\\oint_C \\vec F\\cdot d\\vec r$ (exact; type `pi` for π).',
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 540, height: 540, range: [-1.7, 1.7, -1.7, 1.7], labels: false, names: ['x', 'y'] });
        // arrows only at |x|, |y| ≤ 1, so none runs into the axis names at the plane's edge
        p.vectorField(F_ROT, { step: 0.5, domain: [-1.25, 1.25, -1.25, 1.25], colorBy: null, color: C.muted, width: 2.5 });
        p.parametric(circle(1, false)[0], { t: [0, TAU], color: C.red, width: 6, arrows: 4 });
        p.label([1.15, -1.15], 'C', { size: 56, color: C.red, anchor: 'below right' });
      },
      answer: { type: 'number', value: ROT_KEY },
      hint: "Green's theorem gives $2\\cdot(\\text{area})$ for the positive (counterclockwise) direction. What does going around the other way do?",
      solution: [
        `Here $P = -y$ and $Q = x$, so $Q_x - P_y = 1 - (-1) = 2$. For the counterclockwise circle Green gives $\\iint_D 2\\,dA = 2\\cdot(\\text{area of the unit disk}) = 2\\cdot\\pi = ${texNum(-ROT_CW)}$.`,
        `Clockwise is the negative orientation: the region is on your right. Reversing the curve flips the sign, so $\\oint_C \\vec F\\cdot d\\vec r = ${texNum(ROT_CW)}$.`,
        'Check directly: $\\vec r(t) = \\langle\\cos t, -\\sin t\\rangle$ gives $\\vec F\\cdot\\vec r\\,\' = \\sin t\\cdot(-\\sin t) + \\cos t\\cdot(-\\cos t) = -1$, and $\\int_0^{2\\pi} -1\\,dt = -2\\pi$.',
      ],
    },

    // 5
    {
      id: 'flux-form',
      title: 'The flux form',
      scene(s) {
        const p = s.plane({ x: 720, y: 300, width: 380, range: [-2.7, 2.7, -2.7, 2.7], labels: false, names: ['x', 'y'], visible: false });
        const D = { theta: [0, TAU], r: [FX_R] };
        const R = p.region(D, { color: C.blue, visible: false });
        const nrm = R.normals({ count: 10, length: 0.55, color: C.purple, visible: false });
        const fld = p.vectorField(F_CUBE, { step: 0.6, domain: [-2.4, 2.4, -2.4, 2.4], visible: false });
        const cells = p.circulation(F_CUBE, { region: D, x: [-2, 2], y: [-2, 2], n: [6, 6], mode: 'flux', visible: false });
        const card = banner(s, 'Flux form', ['\\oint_C \\vec F\\cdot\\hat n\\,ds', '= \\iint_D (P_x + Q_y)\\,dA'], { y: 75, note: '\\hat n \\text{: the outward unit normal}' });
        // step 3 fades the finished picture and works the example in the right column
        const RX = 490;
        const ex = s.tex(`\\vec F = \\langle ${F_CUBE.Ptex},\\ ${F_CUBE.Qtex}\\rangle,\\ \\ r \\le ${FX_R}`, { x: RX, y: 95, size: 32, anchor: L.anchor, visible: false });
        const dv = s.tex('P_x + Q_y = 3x^2 + 3y^2', { x: RX, y: 165, size: 32, anchor: L.anchor, visible: false });
        const rem = s.tex('x^2 + y^2 = r^2,\\ \\ dA = r\\,dr\\,d\\theta', { x: RX, y: 220, size: 28, color: C.muted, anchor: L.anchor, visible: false });
        const setup = s.tex('\\oint_C \\vec F\\cdot\\hat n\\,ds = \\iint_D 3r^2\\,dA', { x: RX, y: 285, size: 32, anchor: L.anchor, visible: false });
        const pol = s.tex(`= \\int_0^{2\\pi}\\!\\int_0^{${FX_R}} 3r^2\\cdot r\\,dr\\,d\\theta`, { x: RX + 30, y: 375, size: 32, anchor: L.anchor, visible: false });
        const anti = s.tex(`= 2\\pi\\cdot\\Big[\\frac34 r^4\\Big]_0^{${FX_R}}`, { x: RX + 30, y: 462, size: 30, anchor: L.anchor, visible: false });
        const val = s.tex(`= 2\\pi\\cdot ${texNum(FX_R4)} = \\col{green}{${texNum(FX_DBL)}}`, { x: RX + 30, y: 540, size: 30, anchor: L.anchor, visible: false });
        return { p, R, nrm, fld, cells, card, ex, dv, rem, setup, pol, anti, val };
      },
      steps: [
        {
          say: 'Now swap the tangent for the outward normal. $\\oint_C \\vec F\\cdot\\hat n\\,ds${the integral around C of F dot n, d s}, with $\\hat n${n hat} the outward unit normal, measures how much of the flow crosses the curve, going out: the flux across it.',
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            await o.R.draw();
            await o.nrm.draw();
            await s.all(o.fld.draw(), o.card.t.fadeIn());
            await o.card.fs[0].write({ duration: 1000 });
            await o.card.n.fadeIn();
          },
        },
        {
          say: 'Inside, the divergence $P_x + Q_y${P sub x plus Q sub y} takes over. Each little cell pushes out its divergence times its area; across a shared edge, what leaves one cell enters its neighbour, so only the outer edge is left.',
          do: async (s, o) => {
            await s.all(o.fld.fadeOut(), o.nrm.fadeOut());
            await o.cells.draw();
            await o.cells.cancel();
            await o.card.fs[1].write({ duration: 1000 });
          },
        },
        {
          say: 'For $\\vec F = \\langle x^3, y^3\\rangle${F equals x cubed, y cubed} across the circle of radius two, the divergence is $3x^2 + 3y^2${three x squared plus three y squared}, three $r^2${r squared}. In polar coordinates, with the extra $r${r} from $dA${d A}, the flux is one double integral.',
          do: async (s, o) => {
            await o.p.fadeOut({ duration: 600 });
            await o.ex.write();
            await o.dv.write();
            await o.rem.fadeIn();
            await o.setup.write();
            await o.pol.write({ duration: 1200 });
          },
          hold: 2500,
        },
        {
          say: 'The $\\theta${theta} integral gives two pi, and $3r^4/4${three quarters r to the fourth} at two is twelve. Two pi times twelve: twenty-four pi.',
          do: async (s, o) => {
            await o.anti.write();
            await o.val.write();
          },
        },
      ],
    },

    // 6
    {
      id: 'area',
      title: 'Areas from line integrals',
      scene(s) {
        const p = s.plane({ x: 745, y: 300, width: 330, range: [-3.6, 3.6, -3.1, 3.1], labels: false, names: ['x', 'y'], visible: false });
        // rows of arrows only up to |y| = 1.8, clear of the axis names
        const fld = p.vectorField(F_AREA, { step: 0.9, domain: [-3.2, 3.2, -2.4, 2.4], colorBy: null, color: C.muted, width: 2.5, visible: false });
        const ell = p.parametric(ELLIPSE[0], { t: [0, TAU], color: C.blue, width: 5, arrows: 4, visible: false });
        const R = p.region({ theta: [0, TAU], r: [(th) => (EA * EB) / Math.hypot(EB * Math.cos(th), EA * Math.sin(th))] }, { color: C.blue, width: 0.01, visible: false });
        const ab = EA * EB;
        const row = (t, y, dx = 0) => s.tex(t, { x: L.x + dx, y, size: 30, anchor: L.anchor, visible: false });
        const rows = {
          area: row('Q_x - P_y = 1\\ \\Rightarrow\\ \\iint_D 1\\,dA = \\text{area}', 70),
          F: row('\\vec F = \\Big\\langle -\\frac y2,\\ \\frac x2\\Big\\rangle', 155),
          curl: row('Q_x - P_y = \\frac12 - \\Big(-\\frac12\\Big) = 1', 240),
          A: row('A = \\oint_C -\\frac y2\\,dx + \\frac x2\\,dy', 330),
          half: row('= \\frac12\\oint_C x\\,dy - y\\,dx', 420, 30),
          // step 2 clears the first three rows and lifts the area formula to the top; the ellipse's lines follow
          par: row(`x = ${EA}\\cos t,\\ \\ y = ${EB}\\sin t`, 245),
          dif: row(`dx = -${EA}\\sin t\\,dt,\\ \\ dy = ${EB}\\cos t\\,dt`, 310),
          sub: row(`x\\,dy - y\\,dx = ${ab}(\\cos^2 t + \\sin^2 t)\\,dt`, 375),
          six: row(`= ${ab}\\,dt`, 440, 30),
          fin: row(`A = \\frac12\\int_0^{2\\pi} ${ab}\\,dt = \\col{green}{${texNum(E_AREA)}} = \\pi\\cdot ${EA}\\cdot ${EB}`, 520),
        };
        return { p, fld, ell, R, rows };
      },
      steps: [
        {
          say: "Here's a trick. Choose any field with $Q_x - P_y = 1${Q sub x minus P sub y equals one}: then the double integral is just the area. The field one half of $\\langle -y, x\\rangle${minus y, x} works, so the area is one half of $\\oint_C x\\,dy - y\\,dx${the integral around C of x d y minus y d x}.",
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            await o.rows.area.write();
            await o.fld.draw();
            await o.rows.F.write();
            await o.rows.curl.write();
            await o.rows.A.write();
            await o.rows.half.write();
          },
          hold: 2500,
        },
        {
          say: 'For the ellipse $x = 3\\cos t${x equals three cosine t}, $y = 2\\sin t${y equals two sine t}, substitute $dx = -3\\sin t\\,dt${d x equals minus three sine t, d t} and $dy = 2\\cos t\\,dt${d y equals two cosine t, d t}. The integrand collapses to a constant, six.',
          do: async (s, o) => {
            const r = o.rows;
            await s.all(r.area.fadeOut(), r.F.fadeOut(), r.curl.fadeOut(), r.A.moveTo(L.x, 70), r.half.moveTo(L.x + 30, 165), o.ell.draw({ duration: 1800 }));
            await r.par.write();
            await r.dif.write();
            await r.sub.write();
            await r.six.write();
          },
          hold: 2500,
        },
        {
          say: 'Half of six times two pi is six pi: pi times three times two, the formula pi a b.',
          do: async (s, o) => {
            await s.all(o.R.draw({ duration: 900 }), o.rows.fin.write());
          },
        },
      ],
    },

    // lab
    {
      id: 'lab-green',
      kind: 'lab',
      title: "Green's theorem in the lab",
      say: 'Now areas from line integrals in the field plotter. See the circulation track the area, then pick a field that measures an ellipse.',
      prompt: 'The lab\u2019s **vector field plotter** works out the circulation $\\oint_C \\vec F\\cdot d\\vec r$ around a closed curve and checks it against $\\iint_R (Q_x - P_y)\\,dA$ over the region inside.',
      tool: 'field2d',
      hide: ['presets', 'notes', 'r', 'T', 'px', 'py', 'motion', 'normals'],
      example: {
        values: { F: ['-y', 'x'], r: ['1.5 cos t', '1.5 sin t'], T: ['0', '2pi'], reverse: false, shade: 'curl' },
        steps: [
          { note: 'The rotation field has curl $2$ everywhere, so around the circle of radius $1.5$ the circulation is twice the area: $2 \\cdot 2.25\\pi = 4.5\\pi \\approx 14.14$.' },
          { note: 'Reverse the direction of $C$: the circulation becomes $-4.5\\pi$. Green\u2019s theorem needs the counterclockwise direction.', values: { reverse: true } },
        ],
      },
      task: {
        prompt: 'The curve is now the ellipse $\\langle 2\\cos t, \\sin t\\rangle$, counterclockwise. Change $\\vec F$ so that the circulation **equals the enclosed area**, $\\pi \\cdot 2 \\cdot 1 = 2\\pi \\approx 6.283$.',
        start: { values: { r: ['2cos t', 'sin t'], T: ['0', '2pi'], reverse: false, F: ['-y', 'x'] } },
        check(snap, h) {
          const r = snap.results;
          const ellipse = h.sameExpr(snap.values.r?.[0], '2cos(t)', ['t']) && h.sameExpr(snap.values.r?.[1], 'sin(t)', ['t']);
          if (r.error) return r.error;
          if (typeof r.circulation !== 'number' || typeof r.area !== 'number') return false;
          if (snap.values.reverse) return 'Turn the reverse off: Green\u2019s theorem goes counterclockwise.';
          if (!ellipse) return 'Keep the ellipse and change the field.';
          if (!h.near(r.circulation, r.area, 1e-4)) return `The circulation is $${r.circulation.toFixed(3)}$, the area is $${r.area.toFixed(3)}$. You need $Q_x - P_y = 1$.`;
          if (typeof r.curlAtProbe !== 'number' || !h.near(r.curlAtProbe, 1, 1e-4)) return 'That works for this ellipse, but the trick needs $Q_x - P_y = 1$ everywhere, so that it works for every region.';
          return true;
        },
        hint: 'The rotation field has $Q_x - P_y = 2$, twice too much.',
        solution: { values: { F: ['-y/2', 'x/2'] }, note: '$\\vec F = \\frac12\\langle -y, x\\rangle$ has $Q_x - P_y = \\frac12 + \\frac12 = 1$, so the circulation is $\\iint_R 1\\,dA = \\pi ab = 2\\pi$. ($\\langle 0, x\\rangle$ or $\\langle -y, 0\\rangle$ work too.)' },
        success: '**Circulation $=$ area.** Any field with $Q_x - P_y = 1$ turns Green\u2019s theorem into an area formula: $A = \\oint_C x\\,dy = \\oint_C -y\\,dx$.',
      },
    },

    // 7
    {
      id: 'fill-green',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Apply the theorem: first the integrand, then the number.',
      prompt: 'Evaluate $$\\oint_C -y^3\\,dx + x^3\\,dy$$ around the unit circle, counterclockwise, with Green\'s theorem: first the integrand $Q_x - P_y$ of the double integral (an expression in $x$ and $y$), then the exact value (type `pi` for π).',
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 520, height: 520, range: [-1.6, 1.6, -1.6, 1.6], labels: false, names: ['x', 'y'] });
        p.region({ theta: [0, TAU], r: [1] }, { color: C.blue });
        p.parametric(circle(1)[0], { t: [0, TAU], color: C.red, width: 5, arrows: 4 });
        p.label([1.1, 1.1], 'C', { size: 56, color: C.red, anchor: 'above right' });
      },
      lines: [
        [
          'Q_x - P_y = ',
          { id: 'curl', answer: { type: 'expr', value: FILL_CURL, vars: ['x', 'y'] }, width: 5, hint: 'Compute $Q_x - P_y$ with $P = -y^3$, $Q = x^3$. Mind the sign of $P_y$.' },
        ],
        [
          '\\oint_C -y^3\\,dx + x^3\\,dy = ',
          { id: 'val', answer: { type: 'number', value: FILL_KEY }, width: 3, hint: 'Polar: the integrand is $3r^2$, and $dA = r\\,dr\\,d\\theta$.' },
        ],
      ],
      solution: [
        'Here $P = -y^3$ and $Q = x^3$: $Q_x = 3x^2$ and $P_y = -3y^2$, so $Q_x - P_y = 3x^2 - (-3y^2) = 3x^2 + 3y^2$.',
        'Green\'s theorem turns the circulation into $\\iint_D (3x^2 + 3y^2)\\,dA$ over the unit disk $D$. In polar coordinates $3x^2 + 3y^2 = 3r^2$, $dA = r\\,dr\\,d\\theta$, $0 \\le r \\le 1$, $0 \\le \\theta \\le 2\\pi$: $$\\int_0^{2\\pi}\\!\\int_0^1 3r^2\\cdot r\\,dr\\,d\\theta = \\int_0^{2\\pi} \\Big[\\frac34 r^4\\Big]_0^1\\,d\\theta = \\int_0^{2\\pi} \\frac34\\,d\\theta = 2\\pi\\cdot\\frac34 = ' + `${texNum(FILL_V)}.$$`,
      ],
    },

    // 8
    {
      id: 'holes',
      title: 'Regions with holes, and the vortex',
      scene(s) {
        const p = s.plane({ x: 740, y: 300, width: 350, range: [-2.7, 2.7, -2.7, 2.7], labels: false, names: ['x', 'y'], visible: false });
        const R = p.region(RING, { color: C.blue, visible: false });
        const or = R.orient({ count: 4, color: C.red, visible: false });
        const fld = p.vectorField(VORTEX, { step: 0.5, domain: [-2.2, 2.2, -2.2, 2.0], normalize: true, maxLen: 0.38, visible: false });
        const hole = p.point([0, 0], { color: C.red, visible: false });
        const rows = [
          ['\\vec F = \\Big\\langle \\frac{-y}{x^2 + y^2},\\ \\frac{x}{x^2 + y^2}\\Big\\rangle', 85],
          ['Q_x = P_y = \\frac{y^2 - x^2}{(x^2 + y^2)^2}', 185],
          ['Q_x - P_y = 0,\\ \\ (x, y) \\ne (0, 0)', 255],
          [`\\oint_{r = 1} \\vec F\\cdot d\\vec r = ${texNum(V_IN)} \\ne \\iint_{\\text{disk}} 0`, 345],
          [`\\oint^{\\circlearrowleft}_{\\text{out}} - \\oint^{\\circlearrowleft}_{\\text{in}} = \\iint_{\\text{ring}} 0\\,dA = 0`, 445],
          [`\\text{every loop around the hole: } \\col{green}{${texNum(V_OUT)}}`, 530],
        ].map(([t, y]) => s.tex(t, { ...L, y, size: 32, visible: false }));
        // muted side notes under the plane: where the 2π comes from (the vortex lecture's computation), then the sign flip
        const unit = s.tex('\\vec F\\cdot\\vec r\\,\' = \\sin^2 t + \\cos^2 t = 1', { x: 700, y: 515, size: 28, color: C.muted, visible: false });
        const flip = s.tex('\\oint^{\\circlearrowright} = -\\oint^{\\circlearrowleft}', { x: 700, y: 515, size: 28, color: C.muted, visible: false });
        return { p, R, or, fld, hole, rows, unit, flip };
      },
      steps: [
        {
          say: 'A region with a hole has more than one boundary curve. Orient each one so the region stays on your left: the outer circle runs counterclockwise, the inner circle clockwise.',
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            await o.R.draw();
            await o.or.draw({ duration: 1200 });
          },
        },
        {
          say: "Now the vortex field. Its scalar curl is zero wherever it's defined, yet around the unit circle its circulation is two pi. No contradiction: it isn't defined at the origin, so Green's theorem doesn't apply to the disk.",
          do: async (s, o) => {
            await s.all(o.rows[0].write(), o.fld.draw());
            await o.rows[1].write();
            await o.rows[2].write();
            await o.hole.draw();
            await s.all(o.rows[3].write(), o.unit.fadeIn());
          },
          hold: 3000,
        },
        {
          say: 'On the ring, though, the field is smooth, and Green works. Its boundary is the outer circle counterclockwise plus the inner one clockwise, so the outer circulation minus the inner one, both taken counterclockwise, is the integral of zero. Every loop around the hole has the same circulation, two pi.',
          do: async (s, o) => {
            await s.all(o.fld.fadeOut({ duration: 500 }), o.unit.fadeOut({ duration: 500 }));
            await s.all(o.rows[4].write(), o.flip.fadeIn());
            await o.or.indicate();
            await o.rows[5].write();
          },
          hold: 2500,
        },
      ],
    },

    // 9
    {
      id: 'close-path',
      title: 'Closing an open path',
      scene(s) {
        const p = s.plane({ x: 765, y: 300, width: 300, range: [-0.6, 2.8, -0.6, 4.6], labels: false, names: ['x', 'y'], visible: false });
        const R = p.region(UNDER, { color: C.blue, width: 0.01, visible: false });
        const up = p.parametric((t) => [t, t * t], { t: [0, 2], color: C.blue, width: 5, arrows: 2, visible: false });
        const bot = p.parametric((t) => [t, 0], { t: [0, 2], color: C.red, width: 5, arrows: 1, visible: false });
        const right = p.parametric((t) => [2, t], { t: [0, 4], color: C.red, width: 5, arrows: 1, visible: false });
        const down = p.parametric((t) => [2 - t, (2 - t) ** 2], { t: [0, 2], color: C.red, width: 5, arrows: 2, visible: false });
        const end = p.label([2, 4], '(2, 4)', { size: 30, anchor: 'right', visible: false });
        // the given integral is the pane's title, so the eight work lines fit without scrolling
        const pad = s.scratch({ x: 40, y: 40, w: 548, h: 530, title: '$\\int_C xy\\,dx + x^2\\,dy$, C up $y = x^2$', visible: false });
        return { p, R, up, bot, right, down, end, pad };
      },
      steps: [
        {
          say: 'Green needs a closed curve, but this path, up the parabola $y = x^2${y equals x squared} from the origin to $(2, 4)${two, four}, is open. So close it: add the segment along the bottom, and the one up the right side.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.pad.reveal());
            await s.all(o.up.draw({ duration: 1300 }), o.end.fadeIn());
            await o.bot.draw({ duration: 900 });
            await o.right.draw({ duration: 900 });
            await o.R.draw({ duration: 700 });
          },
        },
        {
          say: 'The positive direction runs along the bottom, up the right side, then back down the parabola: the opposite way from ours. Green gives four for the whole loop. The bottom contributes zero, and the right side sixteen.',
          do: async (s, o) => {
            await s.all(o.up.fadeOut({ duration: 500 }), o.down.draw({ duration: 1400 }));
            await o.pad.add('Q_x - P_y = 2x - x = x', { tex: true });
            await o.pad.add(`\\oint_{\\partial D} = \\int_0^2\\!\\!\\int_0^{x^2} x\\,dy\\,dx`, { tex: true, color: 'blue' });
            await o.pad.add(`= \\int_0^2 x^3\\,dx = ${texNum(CL_DBL)}`, { tex: true, color: 'blue', indent: 1 });
            await o.pad.add(`\\text{bottom } (y = 0)\\text{: } ${texNum(CL_BOTTOM)}`, { tex: true });
            await o.pad.add(`\\text{right } (x = 2)\\text{: } \\int_0^4 ${texNum(F_CL.Q(2, 0))}\\,dy = ${texNum(CL_RIGHT)}`, { tex: true });
          },
          hold: 2500,
        },
        {
          say: 'So down the parabola gives four minus sixteen, minus twelve, and up, the way we asked, twelve. Check it directly with $x = t${x equals t}, $y = t^2${y equals t squared}: twelve again.',
          do: async (s, o) => {
            await o.pad.add(`\\int_{\\text{down}} = ${texNum(CL_DBL)} - ${texNum(CL_BOTTOM)} - ${texNum(CL_RIGHT)} = ${texNum(CL_DOWN)}`, { tex: true, color: 'blue' });
            await o.pad.add(`\\int_C = -\\int_{\\text{down}} = \\col{green}{${texNum(CL_UP)}}`, { tex: true });
            await s.all(o.down.fadeOut({ duration: 500 }), o.up.draw({ duration: 1200 }));
            await o.pad.add(`\\int_0^2 (t\\cdot t^2 + t^2\\cdot 2t)\\,dt = ${texNum(CL_UP)}\\ \\checkmark`, { tex: true, color: 'green' });
          },
        },
      ],
    },

    // 10
    {
      id: 'mistake-orient',
      title: 'The trap: the region on the wrong side',
      scene(s) {
        const p = haPlane(s, { x: 690, y: 270, width: 430 });
        const R = p.region(HA, {});
        const pieces = haPieces(p, { visible: true });
        const wrongArc = p.parametric(HA_INNER_CCW[0], { t: [0, PI], color: C.yellow, width: 6, arrows: 1, visible: false });
        const rows = [
          [`\\text{segments } (y = 0,\\ dy = 0)\\text{: } ${texNum(HA_W.right + HA_W.left)}`, 75],
          [`\\text{outer arc: } ${texNum(HA_W.outer)}`, 150],
          [`\\text{inner arc } \\col{yellow}{\\circlearrowleft}:\\ \\col{yellow}{+${texNum(-HA_W.inner)}}`, 235],
          [`\\text{total: } ${texNum(HA_WRONG)} \\ne ${texNum(HA_DBL)}`, 320],
          [`\\text{inner arc } \\col{green}{\\circlearrowright}:\\ \\col{green}{${texNum(HA_W.inner)}}`, 420],
          [`${texNum(HA_W.outer)} - ${texNum(-HA_W.inner)} = \\col{green}{${texNum(HA_LINE)}}\\ \\checkmark`, 510],
        ].map(([t, y]) => s.tex(t, { ...L, y, size: 32, visible: false }));
        // muted side work under the plane: every arc piece, from one parametrization (checked by haArc at the top)
        const notes = [
          ['\\vec r = \\langle R\\cos t,\\ R\\sin t\\rangle,\\ \\ 0 \\le t \\le \\pi', 430],
          ['\\vec F\\cdot\\vec r\\,\' = R^3(3\\sin t\\cos^2 t - \\sin^3 t)', 475],
          ['\\textstyle\\int_0^{\\pi} \\dots\\,dt = R^3(2 - 4/3) = 2R^3/3', 525],
        ].map(([t, y]) => s.tex(t, { x: 690, y, size: 28, color: C.muted, visible: false }));
        return { p, R, pieces, wrongArc, rows, notes };
      },
      steps: [
        {
          say: "Here's the trap: orienting every circle counterclockwise, out of habit. Do it to the inner arc, and the pieces add up to six, not fourteen thirds.",
          do: async (s, o) => {
            await o.pieces[3].fadeOut({ duration: 500 });
            await o.wrongArc.draw({ duration: 1200 });
            await s.stagger(o.rows.slice(0, 3).map((r) => () => r.fadeIn()), 500);
            await s.stagger(o.notes.map((n) => () => n.fadeIn()), 300);
            await o.rows[3].fadeIn();
            await s.strike(o.rows[3], { color: 'red' });
          },
          hold: 3500,
        },
        {
          say: 'The rule is region on your left, not counterclockwise. Around a hole, that means clockwise. Flip the inner arc and its piece is minus two thirds: sixteen thirds minus two thirds is fourteen thirds, as Green said.',
          do: async (s, o) => {
            await o.wrongArc.fadeOut({ duration: 500 });
            await o.pieces[3].draw({ duration: 1200 });
            await o.rows[4].fadeIn();
            await o.rows[5].write();
          },
        },
      ],
    },

    // 11
    {
      id: 'wo-green',
      kind: 'workout',
      title: 'Work it out',
      say: 'Your turn to use the theorem. Find the curl, describe the region, integrate.',
      ...WO_GREEN,
      generate(rand) {
        for (;;) {
          const f = rand.int(0, WF.length - 1);
          const [kind, sizes] = rand.pick(WO_KINDS);
          const a = rand.pick(sizes);
          const b = rand.pick([1, 2, 3]);
          const R = region(kind, a, b);
          const value = R.polar ? polar2(WF[f].F.curl, ...R.polar) : R.rect ? integrate2((x, y) => WF[f].F.curl(x, y), 0, a, 0, b) : integrate2((x, y) => WF[f].F.curl(x, y), 0, a, 0, (x) => b - (b / a) * x);
          if (Math.abs(value) < 1e-6 || Math.abs(value) > 300) continue;
          return greenItem({ f, kind, a, b });
        }
      },
    },

    // 12
    {
      id: 'cp-green',
      kind: 'explain',
      title: 'Explain it back',
      say: "Before we wrap up: when are you allowed to use Green's theorem, and where does it come from?",
      prompt: "When can Green's theorem be used, and how is it related to Stokes' theorem?",
      points: [
        'C is the whole boundary of D (one simple closed curve, or several when D has holes), positively oriented: walking along it, D stays on your left, so a hole\'s boundary runs clockwise',
        'P and Q must have continuous partial derivatives on all of D: no singularities inside (the vortex field fails on the disk)',
        "It is Stokes' theorem for a flat surface in the xy-plane: $\\vec N = \\hat k$, and $(\\operatorname{curl}\\vec F)\\cdot\\hat k = Q_x - P_y$",
        'The flux form uses the outward normal instead: the flux $\\oint_C \\vec F\\cdot\\hat n\\,ds$ out across C equals the integral of the divergence $P_x + Q_y$ over D',
      ],
    },

    // 13
    {
      id: 'summary-green',
      title: 'What you have now',
      scene(s) {
        const mk = (x, range) => s.plane({ x, y: 250, width: 250, range, labels: false, visible: false });
        const a = mk(170, [-0.3, 1.35, -0.3, 1.35]);
        const Ra = a.region(TRI, { visible: false });
        const oa = Ra.orient({ count: 3, color: C.red, visible: false });
        const b = mk(480, [-2.6, 2.6, -2.6, 2.6]);
        const D = { theta: [0, TAU], r: [2] };
        const Rb = b.region(D, { visible: false });
        const nb = Rb.normals({ count: 8, length: 0.5, color: C.purple, visible: false });
        const c = mk(790, [-2.6, 2.6, -2.6, 2.6]);
        const Rc = c.region(RING, { visible: false });
        const oc = Rc.orient({ count: 4, color: C.red, visible: false });
        const caps = [
          ['\\text{circulation}', 'Q_x - P_y', 170],
          ['\\text{flux}', 'P_x + Q_y', 480],
          ['\\text{area, holes}', '\\text{region on the left}', 790, 28],
        ].map(([t, f, x, size = 30]) => {
          const a = s.tex(t, { x, y: 415, size, visible: false });
          const b = s.tex(f, { x, y: 462, size, visible: false });
          return { fadeIn: () => s.all(a.fadeIn(), b.fadeIn()) };
        });
        const next = s.text('Next: the divergence theorem', { x: 480, y: 525, size: 32, color: C.muted, visible: false });
        return { a, Ra, oa, b, Rb, nb, c, Rc, oc, caps, next };
      },
      steps: [
        {
          say: 'Green\'s theorem in two forms: circulation around the edge is the integral of the scalar curl, and flux out across the edge is the integral of the divergence.',
          do: async (s, o) => {
            await s.all(o.a.draw({ duration: 500 }), o.b.draw({ duration: 500 }));
            await s.all(o.Ra.draw({ duration: 800 }), o.Rb.draw({ duration: 800 }), o.caps[0].fadeIn(), o.caps[1].fadeIn());
            await s.all(o.oa.draw(), o.nb.draw());
          },
        },
        {
          say: 'Choose a field with curl one and it measures area; around a hole, keep the region on your left. Next: the same flux idea in three dimensions, the divergence theorem.',
          do: async (s, o) => {
            await o.c.draw({ duration: 500 });
            await s.all(o.Rc.draw({ duration: 800 }), o.caps[2].fadeIn());
            await o.oc.draw();
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
