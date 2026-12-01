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
const K_AT = [[0, 0], [0.85, 0.5], [-0.75, 0.75], [-0.45, -0.85], [0.75, -0.6]];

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
assert(close(-CL_DOWN, CL_UP, 1e-6) && close(CL_UP, 12, 1e-6), 'close-path: 12 both ways');
assert(close(integrate((t) => 3 * t ** 3, 0, 2), CL_UP, 1e-6), 'close-path direct check');
const UNDER = { x: [0, 2], y: [0, (x) => x * x] };

// ---------------------------------------------------------------- workout: Green on a region

/**
 * Fields with simple scalar curls; `polar` = [c, m, g]: in polar coordinates curl · r = c r^m g(θ) (g = 1, sin, cos).
 * qx and py are the TeX of Q_x and P_y the solution shows; curlIs checks all of it numerically.
 */
const WF = [
  { P: 'y^2', Q: '3xy', qx: '3y', py: '2y', curl: 'y', polar: [1, 2, 'sin'] },
  { P: '-y^3', Q: 'x^3', qx: '3x^2', py: '-3y^2', curl: '3x^2 + 3y^2', polar: [3, 3, '1'] },
  { P: 'xy', Q: 'x^2', qx: '2x', py: 'x', curl: 'x', polar: [1, 2, 'cos'] },
  { P: '-3y', Q: 'x', qx: '1', py: '-3', curl: '4', polar: [4, 1, '1'] },
  { P: 'x^2 - y', Q: 'x + y^2', qx: '1', py: '-1', curl: '2', polar: [2, 1, '1'] },
  { P: '-x^2y', Q: 'xy^2', qx: 'y^2', py: '-x^2', curl: 'x^2 + y^2', polar: [1, 3, '1'] },
  { P: 'y^2 + x', Q: '2xy + x^2', qx: '2y + 2x', py: '2y', curl: '2x', polar: [2, 2, 'cos'] },
].map((w, i) => {
  const F = field(w.P, w.Q);
  curlIs(F, w.curl, `workout field ${i}`);
  const [c, m, g] = w.polar;
  const trig = { 1: () => 1, sin: Math.sin, cos: Math.cos }[g];
  for (const [r, th] of [[0.7, 0.4], [1.6, 2.2]]) assert(close(F.curl(r * Math.cos(th), r * Math.sin(th)) * r, c * r ** m * trig(th), 1e-6), `workout field ${i}: polar form`);
  const curlTex = toTex(parse(w.curl, { vars: ['x', 'y'] }));
  return { ...w, F, trig, curlTex, curlP: / /.test(w.curl) ? `(${curlTex})` : curlTex };
});
const TRIG_TEX = { 1: '', sin: '\\sin\\theta', cos: '\\cos\\theta' };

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
      `In polar coordinates $D$ is $${R.rr[0]} \\le r \\le ${R.rr[1]}$, $${R.th[0]} \\le \\theta \\le ${R.th[1]}$, and $${w.curlP}\\,dA$ becomes $${integrand}\\,dr\\,d\\theta$ (the extra $r$ is the Jacobian). It separates: $$\\int_{${R.th[0]}}^{${R.th[1]}}\\!\\int_{${R.rr[0]}}^{${R.rr[1]}} ${integrand}\\,dr\\,d\\theta = ${c === 1 ? '' : `${c}\\cdot`}\\Big(\\int_{${R.th[0]}}^{${R.th[1]}} ${TRIG_TEX[g] || '1'}\\,d\\theta\\Big)\\Big(\\int_{${R.rr[0]}}^{${R.rr[1]}} r^{${m}}\\,dr\\Big) = ${c === 1 ? '' : `${c}\\cdot`}${texNum(TH)}\\cdot${texNum(RR)} = ${texNum(value)}.$$`,
    ];
    hint2 = 'The region is round: use polar coordinates, and remember $dA = r\\,dr\\,d\\theta$.';
  } else if (R.rect) {
    value = integrate2((x, y) => w.F.curl(x, y), 0, a, 0, b);
    setup = [`$$\\iint_D ${w.curlP}\\,dA = \\int_0^{${a}}\\!\\int_0^{${b}} ${w.curlP}\\,dy\\,dx = ${texNum(value)}.$$`];
    hint2 = `Over the rectangle the limits are constants: $\\int_0^{${a}}\\!\\int_0^{${b}} \\dots\\,dy\\,dx$.`;
  } else {
    value = integrate2((x, y) => w.F.curl(x, y), 0, a, 0, (x) => b - (b / a) * x);
    setup = [`Vertical strips run from $y = 0$ up to the hypotenuse $y = ${R.hiTex}$: $$\\iint_D ${w.curlP}\\,dA = \\int_0^{${a}}\\!\\int_0^{${R.hiTex}} ${w.curlP}\\,dy\\,dx = ${texNum(value)}.$$`];
    hint2 = `Use vertical strips: $0 \\le x \\le ${a}$, and $y$ from $0$ up to the hypotenuse.`;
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
        K_AT.forEach(([x, y], i) => sp.vector([0, 0, 1], { tail: [x, y, 0], color: C.purple, width: 4, label: i === 1 ? '\\hat k' : undefined, parent: ks }));
        const edge = sp.curve((t) => [...blobPt(t), 0], { t: [0, TAU], color: C.red, width: 5, arrows: 4, visible: false });
        const hero = s.tex('\\oint_{\\col{red}{\\partial S}} \\vec F\\cdot d\\vec r = \\iint_S (\\operatorname{curl}\\vec F)\\cdot \\part{n}{\\vec N}\\,dS', { ...L, y: 80, size: 34, visible: false });
        const flat = s.tex('\\vec N = \\hat k,\\quad dS = dA', { ...L, y: 160, size: 34, color: C.purple, visible: false });
        const f = s.tex('\\vec F = \\langle P,\\ Q,\\ 0\\rangle', { ...L, y: 235, size: 34, visible: false });
        const c = s.tex('(\\operatorname{curl}\\vec F)\\cdot\\hat k = \\col{green}{Q_x - P_y}', { ...L, y: 305, size: 34, visible: false });
        const card = banner(s, "Green's theorem", ['\\oint_C P\\,dx + Q\\,dy', '= \\iint_D (Q_x - P_y)\\,dA'], { y: 232, note: '\\text{region } D \\text{ on the left of } C' });
        return { sp, reg, ks, edge, hero, flat, f, c, card };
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
            await o.f.write();
            await o.c.write();
            await s.all(o.ks.fadeOut({ duration: 900 }), o.sp.rotate(...TOP, { duration: 2000 }));
          },
        },
        {
          say: "So the circulation around the boundary equals the double integral of $Q_x - P_y${Q sub x minus P sub y}. That's Green's theorem. The boundary runs counterclockwise: walk it and the region stays on your left.",
          do: async (s, o) => {
            await s.all(o.edge.draw({ duration: 1800 }), o.f.fadeOut(), o.c.fadeOut());
            await o.card.reveal();
          },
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
        const rows = [
          `\\text{bottom: } ${texNum(TRI_W[0])}`,
          `\\text{hypotenuse: } ${texNum(TRI_W[1])}`,
          `\\text{left side: } ${texNum(TRI_W[2])}`,
        ].map((t, i) => s.tex(t, { ...L, y: 132 + 70 * i, size: 32, visible: false }));
        const sum = s.tex(`\\oint_C \\vec F\\cdot d\\vec r = \\col{green}{${texNum(TRI_LINE)}}`, { ...L, y: 350, size: 34, visible: false });
        const curl = s.tex('Q_x - P_y = 2x - x = \\col{yellow}{x}', { ...L, y: 430, size: 34, visible: false });
        const dbl = s.tex(`\\int_0^1\\!\\int_0^{1 - x} x\\,dy\\,dx = \\col{green}{${texNum(TRI_DBL)}}\\ \\checkmark`, { ...L, y: 512, size: 34, visible: false });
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
        },
        {
          say: "Green's theorem does it with one integral. $Q_x - P_y${Q sub x minus P sub y} is $2x - x${two x minus x}: just $x${x}.",
          do: async (s, o) => {
            await o.curl.write();
          },
        },
        {
          say: 'Integrate $x${x} over the triangle, strip by strip: one sixth. The same number, and nothing to parametrize.',
          do: async (s, o) => {
            await s.all(o.or.fadeOut(), o.st.draw());
            await o.st.sweep(0.8, { duration: 1600 });
            await o.st.slideTo(0.4, { duration: 800 });
            await o.dbl.write({ duration: 1200 });
          },
        },
      ],
    },

    // 3
    {
      id: 'half-annulus',
      title: "Easy inside, hard on the edge",
      scene(s) {
        const p = haPlane(s, { x: 710, y: 270, width: 410, visible: false });
        const R = p.region(HA, { visible: false });
        const pieces = haPieces(p);
        const st = R.strip(PI / 3, { visible: false, labelSize: 30, limits: false });
        const given = s.tex('\\oint_C y^2\\,dx + 3xy\\,dy', { ...L, y: 75, size: 38, visible: false });
        const four = s.text('four pieces to parametrize', { ...L, y: 165, size: 30, color: C.muted, visible: false });
        const curl = s.tex('Q_x - P_y = 3y - 2y = \\col{yellow}{y}', { ...L, y: 235, size: 34, visible: false });
        const pol = s.tex('\\int_0^{\\pi}\\!\\int_1^2 (r\\sin\\theta)\\,r\\,dr\\,d\\theta', { ...L, y: 330, size: 34, visible: false });
        const split = s.tex(`= \\Big(\\int_0^{\\pi}\\sin\\theta\\,d\\theta\\Big)\\Big(\\int_1^2 r^2\\,dr\\Big)`, { ...L, y: 440, size: 30, visible: false });
        const val = s.tex(`= ${texNum(HA_THETA)}\\cdot ${texNum(HA_R)} = \\col{green}{${texNum(HA_DBL)}}`, { ...L, y: 532, size: 32, visible: false });
        const cap = s.tex('1 \\le r \\le 2,\\ \\ 0 \\le \\theta \\le \\pi', { x: 730, y: 445, size: 30, visible: false });
        return { p, R, pieces, st, given, four, curl, pol, split, val, cap };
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
          say: 'The region is polar: $r${r} from one to two, $\\theta${theta} from zero to pi. With $y = r\\sin\\theta${y equals r sine theta} and the extra $r${r}, it splits into two easy integrals. Two times seven thirds: fourteen thirds.',
          do: async (s, o) => {
            await s.all(o.st.draw(), o.cap.fadeIn());
            await o.st.sweep(1.15, { duration: 1500 });
            await o.pol.write();
            await o.split.write();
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
        p.vectorField(F_ROT, { step: 0.5, colorBy: null, color: C.muted, width: 2.5 });
        p.parametric(circle(1, false)[0], { t: [0, TAU], color: C.red, width: 6, arrows: 4 });
        p.label([0.8, -0.8], 'C', { size: 56, color: C.red, anchor: 'below right' });
      },
      answer: { type: 'number', value: ROT_KEY },
      hint: "Green's theorem gives $2\\cdot(\\text{area})$ for the positive (counterclockwise) direction. What does going around the other way do?",
      solution: [
        `$Q_x - P_y = 1 - (-1) = 2$, so for the counterclockwise circle Green gives $\\iint_D 2\\,dA = 2\\cdot\\pi = ${texNum(-ROT_CW)}$.`,
        `Clockwise is the negative orientation: the region is on your right. Reversing the curve flips the sign, so $\\oint_C \\vec F\\cdot d\\vec r = ${texNum(ROT_CW)}$.`,
        'Check directly: $\\vec r(t) = \\langle\\cos t, -\\sin t\\rangle$ gives $\\vec F\\cdot\\vec r\\,\' = \\sin t\\cdot(-\\sin t) + \\cos t\\cdot(-\\cos t) = -1$, and $\\int_0^{2\\pi} -1\\,dt = -2\\pi$.',
      ],
    },

    // 5
    {
      id: 'flux-form',
      title: 'The flux form',
      scene(s) {
        const p = s.plane({ x: 700, y: 300, width: 420, range: [-2.7, 2.7, -2.7, 2.7], labels: false, names: ['x', 'y'], visible: false });
        const D = { theta: [0, TAU], r: [FX_R] };
        const R = p.region(D, { color: C.blue, visible: false });
        const nrm = R.normals({ count: 10, length: 0.55, color: C.purple, visible: false });
        const fld = p.vectorField(F_CUBE, { step: 0.6, domain: [-2.4, 2.4, -2.4, 2.4], visible: false });
        const cells = p.circulation(F_CUBE, { region: D, x: [-2, 2], y: [-2, 2], n: [6, 6], mode: 'flux', visible: false });
        const card = banner(s, 'Flux form', '\\oint_C \\vec F\\cdot\\hat n\\,ds = \\iint_D (P_x + Q_y)\\,dA', { y: 75, note: '\\hat n \\text{: the outward unit normal}' });
        const ex = s.tex(`\\vec F = \\langle ${F_CUBE.Ptex},\\ ${F_CUBE.Qtex}\\rangle,\\ \\ r \\le ${FX_R}`, { ...L, y: 330, size: 32, visible: false });
        const dv = s.tex('P_x + Q_y = 3x^2 + 3y^2 = 3r^2', { ...L, y: 400, size: 32, visible: false });
        const val = s.tex(`\\int_0^{2\\pi}\\!\\int_0^{${FX_R}} 3r^2\\cdot r\\,dr\\,d\\theta = \\col{green}{${texNum(FX_DBL)}}`, { ...L, y: 495, size: 32, visible: false });
        return { p, R, nrm, fld, cells, card, ex, dv, val };
      },
      steps: [
        {
          say: 'Now swap the tangent for the outward normal. $\\oint_C \\vec F\\cdot\\hat n\\,ds${the integral around C of F dot n, d s} measures how much of the flow crosses the curve, going out: the flux across it.',
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            await o.R.draw();
            await o.nrm.draw();
            await o.fld.draw();
          },
        },
        {
          say: 'Inside, the divergence takes over. Each little cell pushes out its divergence times its area; across a shared edge, what leaves one cell enters its neighbour, so only the outer edge is left.',
          do: async (s, o) => {
            await s.all(o.fld.fadeOut(), o.nrm.fadeOut());
            await o.cells.draw();
            await o.cells.cancel();
            await o.card.reveal();
          },
        },
        {
          say: 'For $\\vec F = \\langle x^3, y^3\\rangle${F equals x cubed, y cubed} across the circle of radius two, the divergence is $3x^2 + 3y^2${three x squared plus three y squared}, three $r^2${r squared}. In polar coordinates: twenty-four pi.',
          do: async (s, o) => {
            await o.ex.write();
            await o.dv.write();
            await o.val.write({ duration: 1200 });
          },
        },
      ],
    },

    // 6
    {
      id: 'area',
      title: 'Areas from line integrals',
      scene(s) {
        const p = s.plane({ x: 735, y: 300, width: 370, range: [-3.6, 3.6, -3.1, 3.1], labels: false, names: ['x', 'y'], visible: false });
        const fld = p.vectorField(F_AREA, { step: 0.9, colorBy: null, color: C.muted, width: 2.5, visible: false });
        const ell = p.parametric(ELLIPSE[0], { t: [0, TAU], color: C.blue, width: 5, arrows: 4, visible: false });
        const R = p.region({ theta: [0, TAU], r: [(th) => (EA * EB) / Math.hypot(EB * Math.cos(th), EA * Math.sin(th))] }, { color: C.blue, width: 0.01, visible: false });
        const rows = [
          ['Q_x - P_y = 1\\ \\Rightarrow\\ \\iint_D 1\\,dA = \\text{area}', 70],
          ['\\vec F = \\frac12\\langle -y,\\ x\\rangle', 150],
          ['A = \\frac12\\oint_C x\\,dy - y\\,dx', 240],
          [`x = ${EA}\\cos t,\\ \\ y = ${EB}\\sin t`, 330],
          [`x\\,dy - y\\,dx = ${EA * EB}\\,dt`, 405],
          [`A = \\frac12\\int_0^{2\\pi} ${EA * EB}\\,dt = \\col{green}{${texNum(E_AREA)}} = \\pi\\cdot ${EA}\\cdot ${EB}`, 500],
        ].map(([t, y]) => s.tex(t, { ...L, y, size: 30, visible: false }));
        return { p, fld, ell, R, rows };
      },
      steps: [
        {
          say: "Here's a trick. Choose any field with $Q_x - P_y = 1${Q sub x minus P sub y equals one}: then the double integral is just the area. The field one half of $\\langle -y, x\\rangle${minus y, x} works.",
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            await o.rows[0].write();
            await o.fld.draw();
            await o.rows[1].write();
            await o.rows[2].write();
          },
        },
        {
          say: 'For the ellipse $x = 3\\cos t${x equals three cosine t}, $y = 2\\sin t${y equals two sine t}, the integrand collapses to a constant, six. Half of six times two pi is six pi: pi times three times two, the formula pi a b.',
          do: async (s, o) => {
            await o.ell.draw({ duration: 1800 });
            await o.rows[3].write();
            await o.rows[4].write();
            await s.all(o.R.draw({ duration: 900 }), o.rows[5].write());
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
        p.label([0.75, 0.75], 'C', { size: 56, color: C.red, anchor: 'above right' });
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
        '$Q_x = 3x^2$ and $P_y = -3y^2$, so $Q_x - P_y = 3x^2 + 3y^2$.',
        `In polar coordinates: $\\int_0^{2\\pi}\\!\\int_0^1 3r^2\\cdot r\\,dr\\,d\\theta = 2\\pi\\cdot\\frac34 = ${texNum(FILL_V)}$.`,
      ],
    },

    // 8
    {
      id: 'holes',
      title: 'Regions with holes, and the vortex',
      scene(s) {
        const p = s.plane({ x: 725, y: 300, width: 400, range: [-2.5, 2.5, -2.5, 2.5], labels: false, names: ['x', 'y'], visible: false });
        const R = p.region(RING, { color: C.blue, visible: false });
        const or = R.orient({ count: 4, color: C.red, visible: false });
        const fld = p.vectorField(VORTEX, { step: 0.5, normalize: true, maxLen: 0.38, visible: false });
        const hole = p.point([0, 0], { color: C.red, visible: false });
        const rows = [
          ['\\vec F = \\Big\\langle \\frac{-y}{x^2 + y^2},\\ \\frac{x}{x^2 + y^2}\\Big\\rangle', 85],
          ['Q_x - P_y = 0 \\ \\text{ for } (x, y) \\ne (0, 0)', 180],
          [`\\oint_{r = 1} \\vec F\\cdot d\\vec r = ${texNum(V_IN)} \\ne \\iint_{\\text{disk}} 0`, 270],
          [`\\oint^{\\circlearrowleft}_{\\text{out}} - \\oint^{\\circlearrowleft}_{\\text{in}} = \\iint_{\\text{ring}} 0\\,dA = 0`, 390],
          [`\\text{every loop around 0: } \\col{green}{${texNum(V_OUT)}}`, 495],
        ].map(([t, y]) => s.tex(t, { ...L, y, size: 32, visible: false }));
        return { p, R, or, fld, hole, rows };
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
            await o.hole.draw();
            await o.rows[2].write();
          },
        },
        {
          say: 'On the ring, though, the field is smooth, and Green works. Its boundary is the outer circle counterclockwise plus the inner one clockwise, so the outer circulation minus the inner one, both taken counterclockwise, is the integral of zero. Every loop around the hole has the same circulation, two pi.',
          do: async (s, o) => {
            await o.rows[3].write();
            await o.or.indicate();
            await o.rows[4].write();
          },
        },
      ],
    },

    // 9
    {
      id: 'close-path',
      title: 'Closing an open path',
      scene(s) {
        const p = s.plane({ x: 745, y: 300, width: 300, range: [-0.6, 2.8, -0.6, 4.6], labels: false, names: ['x', 'y'], visible: false });
        const R = p.region(UNDER, { color: C.blue, width: 0.01, visible: false });
        const up = p.parametric((t) => [t, t * t], { t: [0, 2], color: C.blue, width: 5, arrows: 2, visible: false });
        const bot = p.parametric((t) => [t, 0], { t: [0, 2], color: C.red, width: 5, arrows: 1, visible: false });
        const right = p.parametric((t) => [2, t], { t: [0, 4], color: C.red, width: 5, arrows: 1, visible: false });
        const down = p.parametric((t) => [2 - t, (2 - t) ** 2], { t: [0, 2], color: C.red, width: 5, arrows: 2, visible: false });
        const end = p.label([2, 4], '(2, 4)', { size: 30, anchor: 'left', visible: false });
        const pad = s.scratch({ x: 40, y: 40, w: 530, h: 530, title: 'C: up the parabola $y = x^2$', visible: false });
        return { p, R, up, bot, right, down, end, pad };
      },
      steps: [
        {
          say: 'Green needs a closed curve, but this path, up the parabola $y = x^2${y equals x squared} from the origin to $(2, 4)${two, four}, is open. So close it: add the segment along the bottom, and the one up the right side.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.pad.reveal());
            await o.pad.add('\\int_C xy\\,dx + x^2\\,dy', { tex: true });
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
            await o.pad.add(`\\oint_{\\partial D} = \\int_0^2\\!\\!\\int_0^{x^2} x\\,dy\\,dx = ${texNum(CL_DBL)}`, { tex: true, color: 'blue' });
            await o.pad.add(`\\text{bottom } (dy = 0)\\text{: } ${texNum(CL_BOTTOM)}`, { tex: true });
            await o.pad.add(`\\text{right } (dx = 0)\\text{: } \\int_0^4 ${texNum(F_CL.Q(2, 0))}\\,dy = ${texNum(CL_RIGHT)}`, { tex: true });
          },
        },
        {
          say: 'So down the parabola gives four minus sixteen, minus twelve, and up, the way we asked, twelve. Check it directly with $x = t${x equals t}, $y = t^2${y equals t squared}: twelve again.',
          do: async (s, o) => {
            await o.pad.add(`\\int_{\\text{down}} = ${texNum(CL_DBL)} - ${texNum(CL_BOTTOM)} - ${texNum(CL_RIGHT)} = ${texNum(CL_DOWN)}`, { tex: true, color: 'blue' });
            await o.pad.add(`\\int_C = -\\int_{\\text{down}} = \\col{green}{${texNum(CL_UP)}}`, { tex: true });
            await s.all(o.down.fadeOut({ duration: 500 }), o.up.draw({ duration: 1200 }));
            await o.pad.add(`\\text{check: } \\int_0^2 3t^3\\,dt = ${texNum(CL_UP)}\\ \\checkmark`, { tex: true, color: 'green' });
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
          [`\\text{segments: } ${texNum(HA_W.right + HA_W.left)}`, 75],
          [`\\text{outer arc: } ${texNum(HA_W.outer)}`, 150],
          [`\\text{inner arc } \\col{yellow}{\\circlearrowleft}:\\ \\col{yellow}{+${texNum(-HA_W.inner)}}`, 235],
          [`\\text{total: } ${texNum(HA_WRONG)} \\ne ${texNum(HA_DBL)}`, 320],
          [`\\text{inner arc } \\col{green}{\\circlearrowright}:\\ \\col{green}{${texNum(HA_W.inner)}}`, 420],
          [`${texNum(HA_W.outer)} - ${texNum(-HA_W.inner)} = \\col{green}{${texNum(HA_LINE)}}\\ \\checkmark`, 510],
        ].map(([t, y]) => s.tex(t, { ...L, y, size: 32, visible: false }));
        return { p, R, pieces, wrongArc, rows };
      },
      steps: [
        {
          say: "Here's the trap: orienting every circle counterclockwise, out of habit. Do it to the inner arc, and the pieces add up to six, not fourteen thirds.",
          do: async (s, o) => {
            await o.pieces[3].fadeOut({ duration: 500 });
            await o.wrongArc.draw({ duration: 1200 });
            await s.stagger(o.rows.slice(0, 3).map((r) => () => r.fadeIn()), 500);
            await o.rows[3].fadeIn();
            await s.strike(o.rows[3], { color: 'red' });
          },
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
        'C is a simple closed curve, positively oriented: walking along it, the region D stays on your left (holes are traversed clockwise)',
        'F must have continuous partial derivatives on all of D: no singularities inside (the vortex field fails on the disk)',
        "It is Stokes' theorem for a flat surface in the xy-plane: $\\vec N = \\hat k$, and $(\\operatorname{curl}\\vec F)\\cdot\\hat k = Q_x - P_y$",
        'The flux form, with the outward normal and $P_x + Q_y$, is the divergence theorem in two dimensions',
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
          ['\\text{holes}', '\\text{region on the left}', 790],
        ].map(([t, f, x]) => {
          const a = s.tex(t, { x, y: 415, size: 30, visible: false });
          const b = s.tex(f, { x, y: 462, size: 30, visible: false });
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
