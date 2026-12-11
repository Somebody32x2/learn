/**
 * Lecture 20 · Review: curves, surfaces, and derivatives (Workbook 1.1–3.4). Design: calc3/PLAN.md § 20.
 * Exam-format practice. Every function is typed once as text and read with core/expr.js; each answer key (the plane,
 * the intersection curve, the linearization, the chain-rule value, the critical points) is computed below with
 * core/calc.js and checked against the closed form the solution writes. A mismatch throws when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { add, cross, dot, gradient, hessian, integrate, jacobian, linspace, norm, scalarLineIntegral, scale, sub, texNum } from '../../lectern/src/core/calc.js';
import { P } from '../../lectern/src/viz/surface.js';

// ---------------------------------------------------------------- helpers

const XY = ['x', 'y'];
const XYZ = ['x', 'y', 'z'];
const TAU = 2 * Math.PI;

/** A function from its typed form: callable positionally, with `.text` and `.tex` (as expr.js reads it). */
function fn(text, vars = XY) {
  const f = compile(text, vars);
  const g = (...a) => f(...a);
  g.text = text;
  g.tex = toTex(parse(text, { vars }));
  return g;
}
function assert(ok, what) {
  if (!ok) throw new Error(`review-1.js: ${what}`);
}
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const value = (text) => compile(text)();
const n = (x) => texNum(Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : x);
const pt = (p) => `(${p.map(n).join(', ')})`;
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const SAMPLES = linspace(-2, 2, 9);
const det2 = (H) => H[0][0] * H[1][1] - H[0][1] * H[1][0];
/** Linear text a·x + b·y + c·z (integers), e.g. '9x - 4y + 11z'. */
function linText(cs, vars = XYZ) {
  return cs.reduce((s, k, i) => {
    if (k === 0) return s;
    const body = `${Math.abs(k) === 1 ? '' : Math.abs(k)}${vars[i]}`;
    return s ? `${s} ${k < 0 ? '-' : '+'} ${body}` : `${k < 0 ? '-' : ''}${body}`;
  }, '');
}

const CAM = [-35, 20];

// ---------------------------------------------------------------- data

/** Beat 2: x² − y² + 4y = z² + 2z  ⇔  (y − 2)² + (z + 1)² − x² = 5. */
const Q_LHS = fn('x^2 - y^2 + 4y - z^2 - 2z', XYZ);
const Q_STD = fn('(y - 2)^2 + (z + 1)^2 - x^2', XYZ);
const Q_K = 5;
assert(SAMPLES.every((x) => SAMPLES.every((y) => near(Q_LHS(x, y, 0.7), Q_K - Q_STD(x, y, 0.7)))), 'quadric completes to (y−2)² + (z+1)² − x² = 5');

/** Beat 3: the plane through three points. */
const PL_P = [5, 3, 1];
const PL_Q = [-2, 1, 6];
const PL_R = [4, -2, 0];
const PQ = sub(PL_Q, PL_P);
const PR = sub(PL_R, PL_P);
const PL_N0 = cross(PQ, PR); // ⟨27, −12, 33⟩
const PL_G = PL_N0.reduce((g, v) => gcd(g, v), 0);
const PL_N = PL_N0.map((v) => v / PL_G); // ⟨9, −4, 11⟩
const PL_D = dot(PL_N, PL_P); // 44
assert([PL_Q, PL_R].every((q) => dot(PL_N, q) === PL_D), 'plane passes through Q and R');
const PL_EQ = `${linText(PL_N)} = ${PL_D}`;
assert(PL_EQ === '9x - 4y + 11z = 44', `plane is PLAN's 9x − 4y + 11z = 44: ${PL_EQ}`);

/** Beats 4, 5: y² + z² = 4 and x = y + z. */
const CYL_R = 2;
const IX = fn('2cos(t) + 2sin(t)', ['t']);
const IR = (t) => [IX(t), CYL_R * Math.cos(t), CYL_R * Math.sin(t)];
assert(linspace(0, TAU, 13).every((t) => { const [x, y, z] = IR(t); return near(y * y + z * z, 4) && near(x, y + z); }), 'intersection curve on both surfaces');
const IR_TOP_T = Math.PI / 2; // z = 2 sin t is largest
const IR_TOP = IR(IR_TOP_T).map((v) => Math.round(v * 1e9) / 1e9); // (2, 0, 2)

/** Beat 6: the particle leaving r(t) = ⟨e^t, e^{−t}, cos t⟩ at t = 1. */
const FL_R = (t) => [Math.exp(t), Math.exp(-t), Math.cos(t)];
const FL_V = (t) => [Math.exp(t), -Math.exp(-t), -Math.sin(t)];
const FLY = (dt) => add(FL_R(1), scale(dt, FL_V(1)));
const FL_CH = {
  a: FL_R(1),
  b: FL_R(3),
  c: [3 * Math.E, -1 / Math.E, Math.cos(1) - 2 * Math.sin(1)],
  d: [4 * Math.E, -2 / Math.E, Math.cos(1) - 3 * Math.sin(1)],
};
assert(FL_CH.c.every((v, i) => near(v, FLY(2)[i])) && FL_CH.d.every((v, i) => near(v, FLY(3)[i])), 'tangent flight: c is r(1) + 2r′(1)');

/** Beat 7: x² + y² + z² = 6z in spherical coordinates. */
const SPH = (rho, phi, th) => [rho * Math.sin(phi) * Math.cos(th), rho * Math.sin(phi) * Math.sin(th), rho * Math.cos(phi)];
assert(linspace(0.1, 1.4, 6).every((phi) => { const [x, y, z] = SPH(6 * Math.cos(phi), phi, 0.7); return near(x * x + y * y + z * z, 6 * z); }), 'ρ = 6 cos φ');

/** Beat 8: Φ(u, v) = ⟨u², uv, v²⟩. */
const PHI = (u, v) => [u * u, u * v, v * v];
assert(SAMPLES.every((u) => SAMPLES.every((v) => { const [x, y, z] = PHI(u, v); return near(y * y, x * z); })), 'Φ lies on y² = xz');
assert(SAMPLES.every((v) => { const [x, y, z] = PHI(-1, v); return x === 1 && near(z, y * y); }), 'u = −1 slice: z = y² in x = 1');
assert(SAMPLES.every((u) => { const [x, y, z] = PHI(u, 1); return z === 1 && near(x, y * y); }), 'v = 1 slice: x = y² in z = 1');

/** Beat 9: a surface with a min and a saddle. */
const D_F = fn('x^3 - 3x + y^2');
const D_MIN = [1, 0];
const D_SAD = [-1, 0];
assert([D_MIN, D_SAD].every((p) => gradient(D_F, p).every((g) => Math.abs(g) < 1e-6)), 'derivatives scene: critical points');
assert(det2(hessian(D_F, D_MIN)) > 0 && hessian(D_F, D_MIN)[0][0] > 0 && det2(hessian(D_F, D_SAD)) < 0, 'derivatives scene: min and saddle');
// Tangent-plane stops in step 1: on the hump near x = −1, where f_x is small, so the plane stays inside the box.
const D_T0 = [-0.9, -0.6];
const D_T1 = [-0.9, 0.3];
assert([D_T0, D_T1].every((p) => D_F(...p) > 1.5 && Math.abs(gradient(D_F, p)[0]) < 1), 'derivatives scene: gentle tangent-plane stops');

/** Beat 10: linearize √(x² + y² + z²) at (2, 3, 6). */
const LIN_F = fn('sqrt(x^2 + y^2 + z^2)', XYZ);
const LIN_P = [2, 3, 6];
const LIN_Q = [1.9, 3.2, 6.1];
const LIN_F0 = LIN_F(...LIN_P); // 7
const LIN_G = gradient(LIN_F, LIN_P);
const LIN_VAL = LIN_F0 + dot(LIN_G, sub(LIN_Q, LIN_P));
const LIN_KEY = '50/7';
assert(near(LIN_VAL, value(LIN_KEY)) && near(LIN_F0, 7), 'linearization is 50/7');

/** Beat 11: d/dt f(r(t)) at t = 1 for f = x e^y, r(1) = (2, 0), r′(1) = ⟨3, −1⟩. */
const CH_F = fn('x e^y');
const CH_P = [2, 0];
const CH_V = [3, -1];
const CH_VAL = dot(gradient(CH_F, CH_P), CH_V);
assert(near(CH_VAL, 1), 'chain rule value 1');

/** Beat 12: max rate of increase of ln(x² + y²) at (1, 2). */
const MR_F = fn('ln(x^2 + y^2)');
const MR_P = [1, 2];
const MR_G = gradient(MR_F, MR_P);
const MR_KEY = '2/sqrt(5)';
assert(near(norm(MR_G), value(MR_KEY)), 'max rate 2/√5');

/** Beat 13: tangent plane to x² + y² − z = 1 at (1, 1, 1). */
const TL_F = fn('x^2 + y^2 - z', XYZ);
const TL_P = [1, 1, 1];
const TL_N = gradient(TL_F, TL_P).map((v) => Math.round(v)); // ⟨2, 2, −1⟩
const TL_D = dot(TL_N, TL_P);
const TL_EQ = `${linText(TL_N)} = ${TL_D}`;
assert(near(TL_F(...TL_P), 1) && TL_EQ === '2x + 2y - z = 3', `tangent plane ${TL_EQ}`);

/** Beat 14: f = x³ − 12x + y² + 4y. */
const EX_F = fn('x^3 - 12x + y^2 + 4y');
const EX_PTS = [[2, -2], [-2, -2]];
const EX_INFO = EX_PTS.map((p) => {
  assert(gradient(EX_F, p).every((g) => Math.abs(g) < 1e-6), `written extrema: ${p} critical`);
  const H = hessian(EX_F, p);
  const D = Math.round(det2(H));
  return { p, D, fxx: Math.round(H[0][0]), val: EX_F(...p), kind: D < 0 ? 'saddle' : H[0][0] > 0 ? 'local min' : 'local max' };
});
assert(EX_INFO[0].kind === 'local min' && EX_INFO[0].D === 24 && near(EX_INFO[0].val, -20) && EX_INFO[1].kind === 'saddle' && EX_INFO[1].D === -24, 'written extrema: min −20 (D = 24), saddle (D = −24)');

/** Beat 15: f(u, v) = uv², g(x, y) = (x + y, x − y), at (2, 1). */
const WC_F = fn('u v^2', ['u', 'v']);
const WC_G = (x, y) => [x + y, x - y];
const WC_P = [2, 1];
const WC_UV = WC_G(...WC_P); // (3, 1)
const WC_DF = jacobian((u, v) => [WC_F(u, v)], WC_UV)[0].map((v) => Math.round(v)); // [1, 6]
const WC_DG = jacobian(WC_G, WC_P).map((r) => r.map((v) => Math.round(v))); // [[1, 1], [1, −1]]
const WC_DH = [0, 1].map((j) => WC_DF[0] * WC_DG[0][j] + WC_DF[1] * WC_DG[1][j]); // [7, −5]
const WC_H = (x, y) => WC_F(...WC_G(x, y));
const WC_H0 = WC_H(...WC_P); // 3
assert(jacobian((x, y) => [WC_H(x, y)], WC_P)[0].every((v, i) => near(v, WC_DH[i])), 'chain rule matrix product = direct derivative');
const WC_EQ = `z = ${WC_H0} + ${WC_DH[0]}(x - ${WC_P[0]}) ${WC_DH[1] < 0 ? '-' : '+'} ${Math.abs(WC_DH[1])}(y - ${WC_P[1]})`;
assert(WC_EQ === 'z = 3 + 7(x - 2) - 5(y - 1)', `written chain rule: ${WC_EQ}`);

/** Beat 3b: sets, lines and projections. */
const SP_A = [3, 4, 0];
const SP_B = [1, 2, 2];
const SP_COMP = dot(SP_A, SP_B) / norm(SP_A); // 11/5
const SP_LINE = { p: [1, 0, 2], d: [2, -1, 1] };
const SP_PLANE = { n: [1, 2, 0], c: 7 };
const SP_PARALLEL = dot(SP_LINE.d, SP_PLANE.n) === 0 && dot(SP_LINE.p, SP_PLANE.n) !== SP_PLANE.c;
assert(near(SP_COMP, 11 / 5) && SP_PARALLEL, 'sets/projections: comp = 11/5, line parallel to the plane and off it');

/** Beat 6b: position from acceleration. */
const KA = (t) => [6 * t, 2, 0];
const KV0 = [1, -1, 2];
const KR0 = [0, 3, -1];
const KT = 2;
const KV = (t) => KV0.map((v, i) => v + integrate((s) => KA(s)[i], 0, t));
const KR = (t) => KR0.map((r, i) => r + integrate((s) => KV(s)[i], 0, t));
const KR_T = KR(KT).map((v) => Math.round(v * 1e6) / 1e6);
assert(KR_T.join() === '10,5,3', `kinematics r(2) = ⟨10, 5, 3⟩: ${KR_T}`);
assert(linspace(0, 2, 5).every((t) => near(KR(t)[0], t ** 3 + t) && near(KR(t)[1], t * t - t + 3) && near(KR(t)[2], 2 * t - 1)), 'kinematics closed form');

/** Beat 6c: ∫_C (x²y + 2) ds on the circle of radius 2. */
const LI_F = (x, y) => x * x * y + 2;
const LI_R = (t) => [2 * Math.cos(t), 2 * Math.sin(t), 0];
const LI_VAL = scalarLineIntegral(LI_F, LI_R, 0, TAU);
const LI_KEY = '8pi';
assert(near(LI_VAL, value(LI_KEY)), `scalar line integral 8π: ${LI_VAL}`);

/** Beat 8b: tangent plane of the cone 4x² + 16y² = z² from Φ(u, v) = ⟨(u/2)cos v, (u/4)sin v, u⟩ at (0, −1, 4). */
const CN = (u, v) => [(u / 2) * Math.cos(v), (u / 4) * Math.sin(v), u];
const CN_UV = [4, (3 * Math.PI) / 2];
const CN_P = CN(...CN_UV).map((v) => Math.round(v * 1e9) / 1e9); // (0, −1, 4)
const CN_J = jacobian(CN, CN_UV); // columns Φ_u, Φ_v
const CN_PU = CN_J.map((r) => r[0]);
const CN_PV = CN_J.map((r) => r[1]);
const CN_N = cross(CN_PU, CN_PV); // ⟨0, 2, ½⟩
const CN_NI = CN_N.map((v) => Math.round(v * 2)); // ⟨0, 4, 1⟩
assert(CN_N.every((v, i) => near(v, CN_NI[i] / 2)) && SAMPLES.every((u) => { const [x, y, z] = CN(u, 0.9); return near(4 * x * x + 16 * y * y, z * z); }), 'cone normal ⟨0, 2, ½⟩');
const CN_EQ = `${linText(CN_NI)} = ${dot(CN_NI, CN_P)}`;
assert(CN_EQ === '4y + z = 0', `cone tangent plane ${CN_EQ}`);
const r2 = (v) => n(Math.round(v * 1e6) / 1e6);

/** Beat 12b: signs of partials from a contour map of the dome 4 − x² − y². */
const CS_F = fn('4 - x^2 - y^2');
const CS_LEVELS = [0, 3, 3.75];
// Each point sits in the wide ring between the levels 0 and 3, so its letter fits between two curves.
const CS_PTS = { A: [1.5, 0], B: [0, -1.5], C: [-1.1, 1.1] };
const CS_ANCHOR = { A: 'above', B: 'right', C: 'above right' };
const sgn = (v) => (Math.abs(v) < 1e-6 ? 0 : Math.sign(v));
const CS_G = Object.fromEntries(Object.entries(CS_PTS).map(([k, p]) => [k, gradient(CS_F, p).map(sgn)]));
const CS_CHOICES = [
  { id: 'a', label: '$f_x(A) < 0$', ok: CS_G.A[0] < 0, why: 'Moving right from $A$ you cross toward lower levels: $f$ decreases, so $f_x < 0$.' },
  { id: 'b', label: '$f_y(A) > 0$', ok: CS_G.A[1] > 0, why: 'At $A$ the level curve runs vertically: moving up you stay on the same level to first order, so $f_y(A) = 0$.' },
  { id: 'c', label: '$f_x(B) = 0$', ok: CS_G.B[0] === 0, why: 'At $B$ the level curve is horizontal, so moving in $x$ does not change $f$ to first order: $f_x(B) = 0$.' },
  { id: 'd', label: '$f_y(B) < 0$', ok: CS_G.B[1] < 0, why: 'From $B$, moving up (increasing $y$) goes toward the centre, where the labels rise: $f_y(B) > 0$.' },
  { id: 'e', label: '$f_y(C) > 0$', ok: CS_G.C[1] > 0, why: 'From $C$, moving up leads away from the centre, to lower levels: $f_y(C) < 0$.' },
];
const CS_ANSWER = CS_CHOICES.filter((c) => c.ok).map((c) => c.id);
assert(CS_ANSWER.join() === 'a,c', `contour signs: ${CS_ANSWER}`);

/** Beat 13b: how many critical points of x³ − 6xy + 3y² − 9x. */
const CC_F = fn('x^3 - 6xy + 3y^2 - 9x');
const CC_PTS = [[3, 3], [-1, -1]];
assert(CC_PTS.every((p) => gradient(CC_F, p).every((g) => Math.abs(g) < 1e-6)), 'count-crit: (3, 3) and (−1, −1) are critical');
assert(linspace(-5, 5, 11).every((x) => near(gradient(CC_F, [x, x])[1], 0)), 'count-crit: f_y = 0 on y = x');

// ---------------------------------------------------------------- try-beat items added after review

const BEAT_SETS = {
  id: 'r1-sets-proj',
  kind: 'try',
  title: 'Sets, lines, projections',
  say: 'A select-all on chapter one. Check each statement on its own.',
  prompt: 'Select **all** true statements.',
  answer: { type: 'multi', value: ['a', 'c', 'd'] },
  choices: [
    { id: 'a', label: 'The set $\\{(x, y, z) : x^2 + y^2 + z^2 < 4\\}$ is open.', why: 'True: a strict inequality leaves out the boundary sphere, so every point has a small ball around it inside the set.' },
    { id: 'b', label: 'The slab $\\{(x, y, z) : 1 \\le z \\le 3\\}$ is bounded.', why: 'False: $x$ and $y$ are unrestricted, so the slab runs off to infinity sideways (it is closed, not bounded).' },
    { id: 'c', label: `For $\\vec a = \\langle ${SP_A.join(', ')}\\rangle$, $\\vec b = \\langle ${SP_B.join(', ')}\\rangle$: $\\operatorname{comp}_{\\vec a}\\vec b = ${n(SP_COMP)}$.`, why: `True: $\\frac{\\vec a\\cdot\\vec b}{|\\vec a|} = \\frac{${dot(SP_A, SP_B)}}{${norm(SP_A)}}$.` },
    { id: 'd', label: `The line $\\langle ${SP_LINE.p.join(', ')}\\rangle + t\\langle ${SP_LINE.d.join(', ')}\\rangle$ is parallel to the plane $${linText(SP_PLANE.n)} = ${SP_PLANE.c}$ and does not lie in it.`, why: `True: the direction is perpendicular to the normal ($\\langle ${SP_LINE.d.join(', ')}\\rangle\\cdot\\langle ${SP_PLANE.n.join(', ')}\\rangle = 0$), and the point $${pt(SP_LINE.p)}$ gives $${dot(SP_LINE.p, SP_PLANE.n)} \\ne ${SP_PLANE.c}$.` },
    { id: 'e', label: 'The solid cylinder $\\{x^2 + y^2 \\le 1\\}$ in $\\mathbb{R}^3$ is compact.', why: 'False: it is closed but unbounded ($z$ is free), and compact means closed **and** bounded.' },
  ],
  hint: 'Open: no boundary points included. Bounded: fits inside some ball. $\\operatorname{comp}_{\\vec a}\\vec b = \\vec a\\cdot\\vec b/|\\vec a|$.',
  solution: [
    '**(a) True.** $<$ excludes the sphere $\\rho = 2$; every point inside has a ball around it still inside.',
    '**(b) False.** Points like $(1000, 0, 2)$ are in the slab, so no ball contains the whole slab. **(e) False** for the same reason in $z$: the cylinder is closed but unbounded, and compact means closed **and** bounded.',
    `**(c) True.** $\\vec a\\cdot\\vec b = ${dot(SP_A, SP_B)}$, $|\\vec a| = ${norm(SP_A)}$, so $\\operatorname{comp}_{\\vec a}\\vec b = ${n(SP_COMP)}$.`,
    `**(d) True.** $\\langle ${SP_LINE.d.join(', ')}\\rangle\\cdot\\langle ${SP_PLANE.n.join(', ')}\\rangle = 0$, so the line is parallel to the plane; its point $${pt(SP_LINE.p)}$ gives $${linText(SP_PLANE.n)} = ${dot(SP_LINE.p, SP_PLANE.n)} \\ne ${SP_PLANE.c}$, so it is not in the plane.`,
  ],
};

const BEAT_KIN = {
  id: 'r1-kinematics',
  kind: 'try',
  title: 'Position from acceleration',
  say: 'Integrate twice, and use the initial values each time.',
  prompt: `A particle has $\\vec a(t) = \\langle 6t, 2, 0\\rangle$, $\\vec v(0) = \\langle ${KV0.join(', ')}\\rangle$ and $\\vec r(0) = \\langle ${KR0.join(', ')}\\rangle$. Find $\\vec r(${KT})$.`,
  answer: { type: 'vector', value: KR_T.map(String) },
  hint: 'Integrate $\\vec a$ and add $\\vec v(0)$; then integrate $\\vec v$ and add $\\vec r(0)$.',
  solution: [
    `$\\vec v(t) = \\langle 3t^2, 2t, 0\\rangle + \\langle ${KV0.join(', ')}\\rangle = \\langle 3t^2 + 1,\\ 2t - 1,\\ 2\\rangle$.`,
    `$\\vec r(t) = \\langle t^3 + t,\\ t^2 - t,\\ 2t\\rangle + \\langle ${KR0.join(', ')}\\rangle = \\langle t^3 + t,\\ t^2 - t + 3,\\ 2t - 1\\rangle$.`,
    `$\\vec r(${KT}) = \\langle 8 + 2,\\ 4 - 2 + 3,\\ 4 - 1\\rangle = \\langle ${KR_T.join(', ')}\\rangle$. Check: $\\vec r(0) = \\langle ${KR0.join(', ')}\\rangle$ ✓ and $\\vec r\\,''(t) = \\langle 6t, 2, 0\\rangle$ ✓.`,
  ],
};

const BEAT_LINE = {
  id: 'r1-line-integral',
  kind: 'try',
  title: 'A scalar line integral',
  say: 'Parametrize, find $ds${d s}, and look for a symmetry before you integrate.',
  prompt: 'Evaluate $\\displaystyle\\int_C (x^2y + 2)\\,ds$, where $C$ is the circle $x^2 + y^2 = 4$. (Answers like `3pi/2` work.)',
  answer: { type: 'number', value: LI_KEY },
  hint: 'With $\\vec r(t) = \\langle 2\\cos t, 2\\sin t\\rangle$, $ds = |\\vec r\\,\'(t)|\\,dt = 2\\,dt$. Is $x^2y$ odd in $y$?',
  solution: [
    '$\\vec r(t) = \\langle 2\\cos t, 2\\sin t\\rangle$, $0 \\le t \\le 2\\pi$, $|\\vec r\\,\'(t)| = 2$, so $ds = 2\\,dt$.',
    '$\\int_C x^2y\\,ds = \\int_0^{2\\pi} 8\\cos^2 t\\sin t\\cdot 2\\,dt = \\Big[-\\tfrac{16}{3}\\cos^3 t\\Big]_0^{2\\pi} = 0$ (the circle is symmetric and $x^2y$ is odd in $y$).',
    `$\\int_C 2\\,ds = 2\\cdot(\\text{length } 4\\pi) = 8\\pi$. Total: $8\\pi$. (Computed numerically: $${LI_VAL.toFixed(4)}$.)`,
  ],
};

const BEAT_SURF = {
  id: 'r1-surface-plane',
  kind: 'try',
  title: 'Tangent plane of a parametrized surface',
  say: 'Find the parameters of the point first, then cross the two partials.',
  prompt: `The cone $4x^2 + 16y^2 = z^2$ is parametrized by $\\Phi(u, v) = \\left\\langle \\tfrac u2\\cos v,\\ \\tfrac u4\\sin v,\\ u\\right\\rangle$. Find the tangent plane at $${pt(CN_P)}$. Type it as an equation.`,
  figure(s) {
    const sp = s.space3d({ x: 480, y: 305, size: 420, range: [[-2.6, 2.6], [-1.4, 1.4], [0, 5]], aspect: 'cube', ticks: 0, yaw: 20, pitch: 22 });
    sp.parametric(CN, { u: [0, 5], v: [0, TAU], color: C.blue, opacity: 0.6, mesh: [6, 12], res: [16, 36] });
    sp.point(CN_P, { color: C.yellow, r: 10 });
    sp.label3d(CN_P, pt(CN_P), { size: 50, anchor: 'left', backing: true });
  },
  answer: { type: 'equation', value: CN_EQ, vars: XYZ },
  hint: '$u = z = 4$; then $\\tfrac u4\\sin v = -1$ gives $\\sin v = -1$, $v = 3\\pi/2$.',
  solution: [
    `At $${pt(CN_P)}$: $u = 4$ and $\\sin v = -1$, $\\cos v = 0$, so $v = \\tfrac{3\\pi}{2}$.`,
    `$\\Phi_u = \\left\\langle \\tfrac12\\cos v, \\tfrac14\\sin v, 1\\right\\rangle = \\langle ${CN_PU.map(r2).join(', ')}\\rangle$, $\\Phi_v = \\left\\langle -\\tfrac u2\\sin v, \\tfrac u4\\cos v, 0\\right\\rangle = \\langle ${CN_PV.map(r2).join(', ')}\\rangle$.`,
    `$\\vec N = \\Phi_u\\times\\Phi_v = \\langle ${CN_N.map(r2).join(', ')}\\rangle \\parallel \\langle ${CN_NI.join(', ')}\\rangle$. Plane: $4(y + 1) + (z - 4) = 0$, i.e. $$${CN_EQ}.$$`,
    'Check: the plane passes through the vertex $(0, 0, 0)$, as every tangent plane of a cone must, and contains the line from the vertex through $(0, -1, 4)$: $4(-1) + 4 = 0$ ✓.',
  ],
};

const BEAT_SIGNS = {
  id: 'r1-contour-signs',
  kind: 'try',
  title: 'Signs of partials from a contour map',
  say: 'Read the labels, then imagine stepping right, or up, from each point.',
  prompt: 'The contour map of $f$ is shown, with each level curve labelled. Select **all** true statements.',
  figure(s) {
    const p = s.plane({ x: 480, y: 300, width: 560, height: 560, range: [-2.3, 2.3, -2.3, 2.3], labels: false });
    p.contours(CS_F, CS_LEVELS, { labels: true, width: 5, labelSize: 54 });
    Object.entries(CS_PTS).forEach(([k, q]) => {
      p.point(q, { color: C.ink, r: 11 });
      p.label(q, k, { size: 64, anchor: CS_ANCHOR[k] });
    });
  },
  answer: { type: 'multi', value: CS_ANSWER },
  choices: CS_CHOICES.map(({ id, label, why }) => ({ id, label, why })),
  hint: '$f_x$: step to the right. $f_y$: step up. Toward a higher label means positive; along the curve means zero.',
  solution: [
    'The labels rise toward the centre: $f$ is a hill with its top in the middle.',
    '**A** (on the positive $x$-axis): stepping right goes downhill, so $f_x(A) < 0$; the curve there is vertical, so $f_y(A) = 0$.',
    '**B** (below the centre): the curve there is horizontal, so $f_x(B) = 0$; stepping up goes toward the top, so $f_y(B) > 0$.',
    '**C** (upper left): stepping right goes toward the top ($f_x > 0$), stepping up goes away from it ($f_y(C) < 0$). True: (a) and (c).',
  ],
};

const BEAT_COUNT = {
  id: 'r1-count-crit',
  kind: 'try',
  title: 'How many critical points?',
  say: 'Use the simpler equation to eliminate a variable.',
  prompt: `How many critical points does $f(x, y) = ${CC_F.tex}$ have?`,
  answer: { type: 'choice', value: 'two' },
  choices: [
    { id: 'zero', label: 'None', why: '$f_y = 0$ gives $y = x$, and then $f_x = 0$ has real roots.' },
    { id: 'one', label: 'Exactly one', why: 'The quadratic $x^2 - 2x - 3 = 0$ has two roots, $3$ and $-1$.' },
    { id: 'two', label: 'Exactly two', why: 'Right: $y = x$ and $x^2 - 2x - 3 = 0$ give $(3, 3)$ and $(-1, -1)$.' },
    { id: 'more', label: 'Three or more', why: 'Once $y = x$, $f_x = 0$ is a quadratic: at most two solutions.' },
  ],
  hint: '$f_y = -6x + 6y$.',
  solution: [
    '$f_x = 3x^2 - 6y - 9$ and $f_y = -6x + 6y$.',
    '$f_y = 0$ gives $y = x$. Then $f_x = 3x^2 - 6x - 9 = 3(x - 3)(x + 1) = 0$: $x = 3$ or $x = -1$.',
    'Exactly **two** critical points: $(3, 3)$ and $(-1, -1)$.',
  ],
};

// ---------------------------------------------------------------- scene helpers

/** One thumbnail of the opening map: a small space at grid cell (col, row). */
const COLS = [135, 365, 595, 825];
const ROWS = [170, 400];
function thumb(s, col, row, range, extra = {}) {
  return s.space3d({ x: COLS[col], y: ROWS[row], size: 175, range, ticks: 0, names: ['', '', ''], yaw: CAM[0], pitch: CAM[1], interactive: false, visible: false, ...extra });
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'review-1',
  title: 'Review: curves, surfaces, and derivatives',
  goals: [
    'Recognize quadrics, write planes and lines, and parametrize curves of intersection',
    'Move between coordinate systems and read parametrized surfaces',
    'Linearize, use the chain rule and the gradient, and classify critical points, in the exam\'s format',
  ],
  beats: [
    // 1
    {
      id: 'review1-map',
      title: 'What\'s on the exam',
      scene(s) {
        const t = [];
        // geometry
        const a = thumb(s, 0, 0, 2.2);
        t.push([a, a.parametric(P.hyperboloid1({ a: 1, b: 1, c: 1, h: 1.6 }), { color: C.blue, opacity: 0.8, mesh: [10, 5], res: [24, 12], visible: false })]);
        const b = thumb(s, 1, 0, 2.2);
        t.push([b, b.plane({ normal: [1, 1, 2], d: 1.5 }, { extent: 1.4, color: C.blue, visible: false }), b.line([-1, -1, 0.2], [1, 1, 1.2], { color: C.red, width: 4, visible: false })]);
        // curves and surfaces
        const c = thumb(s, 2, 0, 3);
        t.push([c, c.parametric(P.cylinder({ r: 2, h: [-2.8, 2.8], axis: 'x' }), { color: C.blue, opacity: 0.35, mesh: [10, 4], res: [24, 8], visible: false }), c.curve(IR, { t: [0, TAU], color: C.green, width: 4, visible: false })]);
        const d = thumb(s, 3, 0, 2.2);
        t.push([d, d.sphCoords([1.8, 0.7, 0.8], { visible: false })]);
        const e = thumb(s, 0, 1, 2.2);
        const eS = e.parametric(P.sphere({ r: 1.4 }), { color: C.blue, opacity: 0.6, mesh: [10, 5], res: [24, 12], visible: false });
        t.push([e, eS, eS.normalAt(0.6, 0.9, { length: 1, visible: false })]);
        // derivatives
        const f = thumb(s, 1, 1, [[-2, 2], [-2, 2], [-0.5, 4]]);
        const fS = f.surface((x, y) => 3 - 0.4 * x * x - 0.3 * y * y, { domain: { disk: 1.9 }, color: C.blue, opacity: 0.7, mesh: 6, res: 20, visible: false });
        t.push([f, fS, f.tangentPlane(fS, [0.7, 0.6], { extent: 0.8, visible: false })]);
        const p = s.plane({ x: COLS[2], y: ROWS[1], width: 170, range: [-2, 2, -2, 2], labels: false, grid: false, visible: false });
        const gmap = p.contours((x, y) => x * x + 2 * y * y, [0.5, 1.5, 3], { width: 2.5, visible: false });
        const gvec = p.vector(scale(0.4, gradient((x, y) => x * x + 2 * y * y, [0.6, 0.45])), { tail: [0.6, 0.45], color: C.purple, visible: false });
        const h = thumb(s, 3, 1, 1.6);
        t.push([h, h.surface((x, y) => x * x - y * y, { domain: { disk: 1.2 }, color: C.blue, opacity: 0.8, mesh: 6, res: 20, visible: false })]);
        const caps = ['quadrics', 'lines, planes', 'intersections', 'spherical', 'normals', 'tangent planes', 'gradients', 'critical points'].map((txt, i) => s.text(txt, { x: COLS[i % 4], y: ROWS[Math.floor(i / 4)] + 112, size: 30, visible: false }));
        return { t, p, gmap, gvec, caps };
      },
      steps: [
        {
          say: 'Here\'s what the exam covers. Geometry first: the quadric surfaces, and lines and planes in space.',
          do: async (s, o) => {
            for (const i of [0, 1]) {
              const [sp, ...objs] = o.t[i];
              await s.all(sp.draw({ duration: 500 }), o.caps[i].fadeIn(), ...objs.map((m) => m.fadeIn({ delay: 300 })));
            }
          },
        },
        {
          say: 'Then curves and surfaces as parametrizations: where two surfaces meet, coordinates that fit the shape, and normal vectors.',
          do: async (s, o) => {
            for (const i of [2, 3, 4]) {
              const [sp, ...objs] = o.t[i];
              await s.all(sp.draw({ duration: 500 }), o.caps[i].fadeIn(), ...objs.map((m) => m.fadeIn({ delay: 300 })));
            }
          },
        },
        {
          say: 'And derivatives: tangent planes, the chain rule, gradients on contour maps, and finding and classifying critical points.',
          do: async (s, o) => {
            const [sp, ...objs] = o.t[5];
            await s.all(sp.draw({ duration: 500 }), o.caps[5].fadeIn(), ...objs.map((m) => m.fadeIn({ delay: 300 })));
            await s.all(o.p.draw({ duration: 500 }), o.gmap.draw({ duration: 700 }), o.gvec.grow({ delay: 500 }), o.caps[6].fadeIn());
            const [sp2, ...objs2] = o.t[6];
            await s.all(sp2.draw({ duration: 500 }), o.caps[7].fadeIn(), ...objs2.map((m) => m.fadeIn({ delay: 300 })));
          },
        },
      ],
    },

    // 2
    {
      id: 'r1-quadric',
      kind: 'try',
      title: 'Name the quadric',
      say: 'Complete the squares first, then name it.',
      prompt: 'What surface is $$x^2 - y^2 + 4y = z^2 + 2z\\,?$$',
      answer: { type: 'choice', value: 'one-sheet' },
      choices: [
        { id: 'one-sheet', label: 'A hyperboloid of one sheet', why: `Right: $x^2 - (y-2)^2 + 4 = (z+1)^2 - 1$ rearranges to $(y-2)^2 + (z+1)^2 - x^2 = ${Q_K}$: one minus sign and a positive right side, a hyperboloid of one sheet around the x-axis.` },
        { id: 'two-sheet', label: 'A hyperboloid of two sheets', why: 'Make the right side positive first: then only one minus sign remains, which is one sheet.' },
        { id: 'paraboloid', label: 'An elliptic paraboloid', why: 'Every variable appears squared; a paraboloid has one variable only to the first power.' },
        { id: 'cone', label: 'A cone', why: `A cone has $0$ on the right after completing squares; here it is $${Q_K}$.` },
      ],
      hint: 'Complete the square in $y$ and in $z$, and move everything so the right side is a positive constant.',
      solution: [
        'Complete the squares: $-y^2 + 4y = -(y - 2)^2 + 4$ and $z^2 + 2z = (z + 1)^2 - 1$.',
        `So $x^2 - (y - 2)^2 + 4 = (z + 1)^2 - 1$, that is $(y - 2)^2 + (z + 1)^2 - x^2 = ${Q_K}$.`,
        'Two plus signs, one minus sign, positive constant: a **hyperboloid of one sheet**, centred at $(0, 2, -1)$, around the axis of the odd variable out, $x$.',
      ],
    },

    // 3
    {
      id: 'r1-plane',
      kind: 'try',
      title: 'A plane through three points',
      say: 'Two vectors in the plane, cross them, and use any of the points.',
      prompt: `Find an equation of the plane through $P${pt(PL_P)}$, $Q${pt(PL_Q)}$ and $R${pt(PL_R)}$. Type it as an equation, like \`2x - y + 3z = 5\`.`,
      answer: { type: 'equation', value: PL_EQ, vars: XYZ },
      hint: `$\\vec{PQ} = \\langle ${PQ.join(', ')}\\rangle$ and $\\vec{PR} = \\langle ${PR.join(', ')}\\rangle$; their cross product is a normal.`,
      solution: [
        `$\\vec{PQ} = \\langle ${PQ.join(', ')}\\rangle$, $\\vec{PR} = \\langle ${PR.join(', ')}\\rangle$, and $\\vec{PQ}\\times\\vec{PR} = \\langle ${PL_N0.join(', ')}\\rangle = ${PL_G}\\langle ${PL_N.join(', ')}\\rangle$.`,
        `With normal $\\langle ${PL_N.join(', ')}\\rangle$ through $P$: $${PL_N[0]}(${PL_P[0]}) - ${-PL_N[1]}(${PL_P[1]}) + ${PL_N[2]}(${PL_P[2]}) = ${PL_D}$, so $$${toTex(parse(PL_EQ.split('=')[0], { vars: XYZ }))} = ${PL_D}.$$`,
        `Check $Q$: $${dot(PL_N, PL_Q)} = ${PL_D}$ ✓; check $R$: $${dot(PL_N, PL_R)} = ${PL_D}$ ✓.`,
      ],
    },

    BEAT_SETS,

    // 4
    {
      id: 'review1-curves',
      title: 'Curves and surfaces',
      scene(s) {
        const L = { x: 45, anchor: [0, 0.5] };
        const rows = [
          '\\col{blue}{y^2 + z^2 = 4}',
          '\\col{red}{x = y + z}',
          'y = 2\\cos t,\\ \\ z = 2\\sin t',
          'x = y + z = 2\\cos t + 2\\sin t',
          '\\col{green}{\\vec r(t) = \\langle 2\\cos t + 2\\sin t,\\ 2\\cos t,\\ 2\\sin t\\rangle}',
        ].map((t, i) => s.tex(t, { ...L, y: 110 + 80 * i, size: i === 4 ? 30 : 34, visible: false }));
        const sp = s.space3d({ x: 700, y: 290, size: 380, range: 3, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const cyl = sp.parametric(P.cylinder({ r: CYL_R, h: [-2.9, 2.9], axis: 'x' }), { color: C.blue, opacity: 0.3, mesh: [12, 5], res: [32, 10], visible: false });
        const pl = sp.plane({ normal: [1, -1, -1], d: 0 }, { extent: 2.6, color: C.red, visible: false });
        const circ = sp.curve((t) => [0, CYL_R * Math.cos(t), CYL_R * Math.sin(t)], { t: [0, TAU], color: C.green, width: 5, visible: false });
        return { rows, sp, cyl, pl, circ };
      },
      steps: [
        {
          say: 'Where does the cylinder $y^2 + z^2 = 4${y squared plus z squared equals four} meet the plane $x = y + z${x equals y plus z}? The cylinder\'s cross-section is a circle of radius two, so start there: $y = 2\\cos t${y equals two cosine t}, $z = 2\\sin t${z equals two sine t}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write(), o.rows[1].write({ delay: 400 }));
            await s.all(o.cyl.grow({ duration: 1100 }), o.pl.fadeIn({ delay: 500 }));
            await o.rows[2].write();
            await o.circ.draw({ duration: 1400 });
          },
        },
        {
          say: 'Then the plane hands you the last coordinate: $x = y + z${x equals y plus z}. Lift the circle into the plane, and that\'s the curve of intersection, an ellipse.',
          do: async (s, o) => {
            await o.rows[3].write();
            await o.circ.setFn(IR, { duration: 1800 });
            await o.rows[4].write();
            await o.sp.orbit(55, 4500);
          },
        },
      ],
    },

    // 5
    {
      id: 'r1-intersection',
      kind: 'blanks',
      title: 'Fill in the curve',
      say: 'Finish the parametrization, then read off its highest point.',
      prompt: 'The cylinder $y^2 + z^2 = 4$ meets the plane $x = y + z$. Using $y = 2\\cos t$ and $z = 2\\sin t$, complete the curve of intersection and find its highest point (largest $z$).',
      lines: [
        ['\\vec r(t) = \\Big\\langle', { id: 'x', answer: { type: 'expr', value: IX.text, vars: ['t'] }, hint: 'The plane says $x = y + z$.' }, ',\\ 2\\cos t,\\ 2\\sin t \\Big\\rangle'],
        [
          {
            tex: `\\text{highest point: } (\\blank{a},\\ \\blank{b},\\ ${n(IR_TOP[2])})`,
            blanks: {
              a: { answer: { type: 'number', value: n(IR_TOP[0]) }, hint: '$z = 2\\sin t$ is largest at $t = \\pi/2$.' },
              b: { answer: { type: 'number', value: n(IR_TOP[1]) }, hint: '$y = 2\\cos(\\pi/2)$.' },
            },
          },
        ],
      ],
      solution: [
        'On the cylinder, $(y, z) = (2\\cos t, 2\\sin t)$ traces the circle of radius 2. The plane then fixes $x = y + z = 2\\cos t + 2\\sin t$.',
        `So $\\vec r(t) = \\langle 2\\cos t + 2\\sin t,\\ 2\\cos t,\\ 2\\sin t\\rangle$, $0 \\le t \\le 2\\pi$. Check: $y^2 + z^2 = 4$ and $x - y - z = 0$ for every $t$. (Other parametrizations, like starting with $y = 2\\sin t$, describe the same ellipse.)`,
        `The height $z = 2\\sin t$ is largest at $t = \\pi/2$: $\\vec r(\\pi/2) = ${pt(IR_TOP)}$.`,
      ],
    },

    // 6
    {
      id: 'r1-tangent-flight',
      kind: 'try',
      title: 'Leaving on the tangent',
      say: 'Where does a particle end up if it flies off along the tangent?',
      prompt: 'A particle moves along $\\vec r(t) = \\langle e^t, e^{-t}, \\cos t\\rangle$. At $t = 1$ it leaves the curve and flies along its tangent line (at the same velocity). Where is it at $t = 3$?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: '$(e, e^{-1}, \\cos 1)$', why: 'That is where it leaves, at $t = 1$.' },
        { id: 'b', label: '$(e^3, e^{-3}, \\cos 3)$', why: 'That is $\\vec r(3)$, but the particle no longer follows the curve.' },
        { id: 'c', label: '$(3e, -e^{-1}, \\cos 1 - 2\\sin 1)$', why: 'Right: $\\vec r(1) + 2\\,\\vec r\\,\'(1)$.' },
        { id: 'd', label: '$(4e, -2e^{-1}, \\cos 1 - 3\\sin 1)$', why: 'From $t = 1$ to $t = 3$ two units of time pass, not three.' },
      ],
      hint: 'The tangent line is $\\vec r(1) + (t - 1)\\,\\vec r\\,\'(1)$.',
      solution: [
        '$\\vec r\\,\'(t) = \\langle e^t, -e^{-t}, -\\sin t\\rangle$, so $\\vec r(1) = (e, e^{-1}, \\cos 1)$ and $\\vec r\\,\'(1) = \\langle e, -e^{-1}, -\\sin 1\\rangle$.',
        'The flight path is $\\vec r(1) + (t - 1)\\vec r\\,\'(1)$. At $t = 3$: $(e + 2e,\\ e^{-1} - 2e^{-1},\\ \\cos 1 - 2\\sin 1) = (3e, -e^{-1}, \\cos 1 - 2\\sin 1)$.',
      ],
    },

    BEAT_KIN,
    BEAT_LINE,

    // 7
    {
      id: 'r1-spherical',
      kind: 'try',
      title: 'Into spherical coordinates',
      say: 'Rewrite this surface in spherical coordinates.',
      prompt: 'Which is $x^2 + y^2 + z^2 = 6z$ in spherical coordinates?',
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: '$\\rho = 6\\cos\\varphi$', why: 'Right: $\\rho^2 = 6\\rho\\cos\\varphi$, and dividing by $\\rho$ keeps the origin ($\\varphi = \\pi/2$ gives $\\rho = 0$).' },
        { id: 'b', label: '$\\rho = 6\\sin\\varphi$', why: '$z$ is $\\rho\\cos\\varphi$; $\\rho\\sin\\varphi$ is the distance from the z-axis.' },
        { id: 'c', label: '$\\varphi = \\pi/4$', why: 'That is a cone; this surface is a sphere.' },
        { id: 'd', label: '$\\rho = 6$', why: 'That sphere is centred at the origin; this one is centred at $(0, 0, 3)$.' },
      ],
      hint: '$x^2 + y^2 + z^2 = \\rho^2$ and $z = \\rho\\cos\\varphi$.',
      solution: [
        'Substitute $x^2 + y^2 + z^2 = \\rho^2$ and $z = \\rho\\cos\\varphi$: $\\rho^2 = 6\\rho\\cos\\varphi$.',
        'Divide by $\\rho$: $\\rho = 6\\cos\\varphi$. (No point is lost: the origin is $\\varphi = \\pi/2$.) It is the sphere $x^2 + y^2 + (z - 3)^2 = 9$ resting on the origin.',
      ],
    },

    // 8
    {
      id: 'r1-param-surface',
      kind: 'try',
      title: 'Reading a parametrized surface',
      say: 'Exam style: select the two true statements. Turn the surface to check.',
      prompt: '$\\Phi(u, v) = \\langle u^2, uv, v^2\\rangle$. Select the **two** true statements.',
      figure(s) {
        const sp = s.space3d({ x: 480, y: 320, size: 600, range: [[0, 1.6], [-1.6, 1.6], [0, 1.6]], ticks: 0, yaw: -50, pitch: 22 });
        sp.parametric((u, v) => PHI(u, v), { u: [-1.2, 1.2], v: [-1.2, 1.2], color: C.blue, opacity: 0.75, mesh: [8, 8], res: [28, 28] });
      },
      answer: { type: 'multi', value: ['a', 'd'] },
      choices: [
        { id: 'a', label: 'It lies on $y^2 = xz$ with $x, z \\ge 0$', why: 'True: $(uv)^2 = u^2\\cdot v^2$, and $u^2, v^2 \\ge 0$.' },
        { id: 'b', label: 'The $u = -1$ slice is $y = z^2$ in the plane $x = 1$', why: 'It is $(1, -v, v^2)$: $z = v^2 = y^2$, the parabola $z = y^2$, not $y = z^2$.' },
        { id: 'c', label: 'The $v = 0$ slice is a parabola', why: '$(u^2, 0, 0)$ stays on the x-axis.' },
        { id: 'd', label: 'The $v = 0$ slice is the nonnegative x-axis', why: 'True: $(u^2, 0, 0)$ with $u^2 \\ge 0$.' },
        { id: 'e', label: 'The $v = 1$ slice is a hyperbola', why: '$(u^2, u, 1)$ is the parabola $x = y^2$ in the plane $z = 1$.' },
      ],
      hint: 'Fix one parameter and eliminate the other, slice by slice.',
      solution: [
        '**(a)** $y^2 = u^2v^2 = x\\cdot z$, and $x = u^2 \\ge 0$, $z = v^2 \\ge 0$. True.',
        '**(b)** $u = -1$: $(1, -v, v^2)$, so $y = -v$ and $z = v^2 = y^2$: the parabola $z = y^2$. False as stated.',
        '**(c), (d)** $v = 0$: $(u^2, 0, 0)$, every point with $x \\ge 0$ on the x-axis: (d) true, (c) false.',
        '**(e)** $v = 1$: $(u^2, u, 1)$, so $x = y^2$ in the plane $z = 1$: a parabola. False.',
      ],
    },

    BEAT_SURF,

    // 9
    {
      id: 'review1-derivatives',
      title: 'Derivatives',
      scene(s) {
        const L = { x: 45, anchor: [0, 0.5] };
        const hero = s.tex(`f = ${D_F.tex}`, { ...L, y: 80, size: 36, visible: false });
        const rows = [
          'L(\\vec x) = f(\\vec a) + \\nabla f(\\vec a)\\cdot(\\vec x - \\vec a)',
          '\\dfrac{d}{dt} f(\\vec r(t)) = \\nabla f\\cdot\\vec r\\,\'(t)',
          'D_{\\hat u} f = \\nabla f\\cdot\\hat u \\le |\\nabla f|',
          `\\col{green}{${pt(D_MIN)}}:\\ D > 0,\\ f_{xx} > 0:\\ \\text{min}`,
          `\\col{green}{${pt(D_SAD)}}:\\ D < 0:\\ \\text{saddle}`,
        ].map((t, i) => s.tex(t, { ...L, y: 170 + 76 * i, size: 30, visible: false }));
        const sp = s.space3d({ x: 730, y: 300, size: 330, range: [[-2, 2], [-1.6, 1.6], [-1.8, 4.5]], aspect: [1, 1, 0.6], floor: true, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = sp.surface(D_F, { domain: [-1.9, 1.9, -1.3, 1.3], colorBy: 'height', opacity: 0.6, mesh: 7, res: 28, visible: false });
        const T = sp.tangentPlane(S, D_T0, { extent: 0.7, visible: false });
        const g = sp.gradient(D_F, D_T0, { scale: 0.5, visible: false });
        return { hero, rows, sp, S, T, g };
      },
      steps: [
        {
          say: 'Every derivative question so far comes from one picture. The tangent plane gives the linearization. The gradient, drawn on the floor, feeds the chain rule and the directional derivative, and its length is the steepest rate of increase.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write());
            await o.S.grow({ duration: 1200 });
            await s.all(o.T.draw(), o.rows[0].write());
            await s.all(o.g.grow(), o.rows[1].write({ delay: 300 }), o.rows[2].write({ delay: 900 }));
            await s.all(o.T.moveTo(D_T1, { duration: 1800 }), o.g.moveAt(D_T1, { duration: 1800 }));
          },
        },
        {
          say: 'Then the flat points, where the gradient vanishes and the tangent plane is level. The second derivative test sorts them: here a minimum at $(1, 0)${one, zero} and a saddle at $(-1, 0)${minus one, zero}.',
          do: async (s, o) => {
            await s.all(o.g.fadeOut(), o.T.moveTo(D_MIN, { duration: 1500 }));
            await o.rows[3].write();
            await o.T.moveTo(D_SAD, { duration: 1800 });
            await o.rows[4].write();
            await o.sp.orbit(-30, 3500);
          },
        },
      ],
    },

    // 10
    {
      id: 'r1-linearize',
      kind: 'try',
      title: 'Estimate with a linearization',
      say: 'No calculator: use the linearization.',
      prompt: `Use the linearization of $f(x, y, z) = \\sqrt{x^2 + y^2 + z^2}$ at $${pt(LIN_P)}$ to estimate $f(${LIN_Q.join(', ')})$. Give the estimate as a fraction or a decimal to three significant figures.`,
      answer: { type: 'number', value: LIN_KEY, tol: 0.005 },
      hint: `$f${pt(LIN_P)} = ${n(LIN_F0)}$ and $\\nabla f = \\frac{\\langle x, y, z\\rangle}{\\sqrt{x^2 + y^2 + z^2}} = \\langle ${LIN_G.map(n).join(', ')}\\rangle$ there.`,
      solution: [
        `$f${pt(LIN_P)} = \\sqrt{4 + 9 + 36} = ${n(LIN_F0)}$ and $\\nabla f${pt(LIN_P)} = \\langle ${LIN_G.map(n).join(', ')}\\rangle$.`,
        `The change is $\\Delta = \\langle ${sub(LIN_Q, LIN_P).map((v) => n(Math.round(v * 10) / 10)).join(', ')}\\rangle$, so $L = ${n(LIN_F0)} + \\frac{2(-0.1) + 3(0.2) + 6(0.1)}{7} = 7 + \\frac{1}{7} = ${n(LIN_VAL)}$.`,
        `Check: the true value $\\sqrt{${n(dot(LIN_Q, LIN_Q))}} \\approx ${LIN_F(...LIN_Q).toFixed(4)}$, very close to $${n(LIN_VAL)} \\approx ${LIN_VAL.toFixed(4)}$.`,
      ],
    },

    // 11
    {
      id: 'r1-chain',
      kind: 'try',
      title: 'Chain rule along a path',
      say: 'Gradient at the point, dotted with the velocity.',
      prompt: `$f(x, y) = x e^y$ and a path has $\\vec r(1) = ${pt(CH_P)}$, $\\vec r\\,'(1) = \\langle ${CH_V.join(', ')}\\rangle$. Find $\\dfrac{d}{dt} f(\\vec r(t))\\Big|_{t = 1}$.`,
      answer: { type: 'number', value: n(CH_VAL) },
      hint: '$\\frac{d}{dt}f(\\vec r(t)) = \\nabla f(\\vec r(t))\\cdot\\vec r\\,\'(t)$.',
      solution: [
        `$\\nabla f = \\langle e^y, xe^y\\rangle$, so $\\nabla f${pt(CH_P)} = \\langle ${gradient(CH_F, CH_P).map(n).join(', ')}\\rangle$.`,
        `$\\frac{d}{dt}f(\\vec r(t))\\big|_{t=1} = \\langle ${gradient(CH_F, CH_P).map(n).join(', ')}\\rangle\\cdot\\langle ${CH_V.join(', ')}\\rangle = 3 - 2 = ${n(CH_VAL)}$.`,
      ],
    },

    // 12
    {
      id: 'r1-max-rate',
      kind: 'try',
      title: 'Steepest increase',
      say: 'What\'s the fastest this function can increase at that point?',
      prompt: `Find the maximum rate of increase of $f(x, y) = \\ln(x^2 + y^2)$ at $${pt(MR_P)}$. (Typed answers like \`3/sqrt(2)\` work.)`,
      answer: { type: 'number', value: MR_KEY },
      hint: 'The maximum rate of increase is $|\\nabla f|$.',
      solution: [
        `$\\nabla f = \\left\\langle \\frac{2x}{x^2 + y^2}, \\frac{2y}{x^2 + y^2}\\right\\rangle$, so $\\nabla f${pt(MR_P)} = \\langle ${MR_G.map(n).join(', ')}\\rangle$.`,
        `$|\\nabla f| = \\sqrt{\\frac{4}{25} + \\frac{16}{25}} = \\frac{\\sqrt{20}}{5} = \\frac{2}{\\sqrt5}$, in the direction of $\\nabla f$, i.e. of $\\langle 1, 2\\rangle$.`,
      ],
    },

    BEAT_SIGNS,

    // 13
    {
      id: 'r1-tangent-level',
      kind: 'blanks',
      title: 'Tangent plane to a level surface',
      say: 'The gradient is normal to the level surface. Use it.',
      prompt: `Find the tangent plane to the surface $${TL_F.tex} = 1$ at $${pt(TL_P)}$. Type it as an equation.`,
      lines: [
        ['\\text{tangent plane: }', { id: 'eq', answer: { type: 'equation', value: TL_EQ, vars: XYZ }, hint: '$\\nabla F$ for $F = x^2 + y^2 - z$ is a normal vector.' }],
      ],
      solution: [
        `With $F(x, y, z) = ${TL_F.tex}$, the surface is the level set $F = 1$, and $\\nabla F = \\langle 2x, 2y, -1\\rangle = \\langle ${TL_N.join(', ')}\\rangle$ at $${pt(TL_P)}$.`,
        `$2(x - 1) + 2(y - 1) - (z - 1) = 0$, that is $${toTex(parse(TL_EQ.split('=')[0], { vars: XYZ }))} = ${TL_D}$.`,
        'Check another way: the surface is the graph $z = x^2 + y^2 - 1$, whose tangent plane at $(1, 1)$ is $z = 1 + 2(x - 1) + 2(y - 1)$: the same plane.',
      ],
    },

    BEAT_COUNT,

    // 14
    {
      id: 'r1-written-extrema',
      kind: 'workout',
      title: 'Written problem: critical points',
      say: 'A written problem like the exam\'s. Show all four parts.',
      prompt: `Let $f(x, y) = ${EX_F.tex}$. (a) Find $\\nabla f$. (b) Find the Hessian $Hf$. (c) Find all critical points. (d) Classify each one. Enter the critical points from (c).`,
      answer: { type: 'points', value: EX_PTS.map((p) => p.map(String)) },
      hints: ['$f_x = 3x^2 - 12$ and $f_y = 2y + 4$: each involves one variable only.', 'The Hessian is diagonal, so $D = f_{xx}f_{yy} = 6x\\cdot 2$.'],
      solution: [
        '(a) $\\nabla f = \\langle 3x^2 - 12,\\ 2y + 4\\rangle$.',
        '(b) $Hf = \\begin{bmatrix} 6x & 0 \\\\ 0 & 2 \\end{bmatrix}$.',
        '(c) $3x^2 = 12$ gives $x = \\pm 2$; $2y + 4 = 0$ gives $y = -2$. Critical points $(2, -2)$ and $(-2, -2)$.',
        `(d) ${EX_INFO.map((e) => `At $${pt(e.p)}$: $D = ${e.D}$${e.D > 0 ? `, $f_{xx} = ${e.fxx} > 0$: a **${e.kind}**, value $f = ${n(e.val)}$` : `: a **${e.kind}** (value $${n(e.val)}$)`}.`).join(' ')}`,
      ],
      rubric: ['(a) gradient, 2 points', '(b) Hessian, 2 points', '(c) both critical points, 2 points', '(d) each classification with its $D$ (and $f_{xx}$), 4 points'],
    },

    // 15
    {
      id: 'r1-written-chain',
      kind: 'workout',
      title: 'Written problem: the chain rule',
      say: 'The second written problem: derivative matrices and the chain rule.',
      prompt: `Let $f(u, v) = uv^2$ and $g(x, y) = (x + y,\\ x - y)$, and $h = f\\circ g$. Find $Df$, $Dg$, and $Dh${pt(WC_P)}$ by the chain rule, then the linearization of $h$ at $${pt(WC_P)}$. Enter the linearization as an equation that starts with \`z =\`.`,
      answer: { type: 'equation', value: WC_EQ, vars: XYZ },
      hints: [`$g${pt(WC_P)} = ${pt(WC_UV)}$: evaluate $Df$ there.`, '$Dh = Df(g(\\vec p))\\,Dg(\\vec p)$, a $1\\times 2$ times a $2\\times 2$ matrix.'],
      solution: [
        `$Df = \\begin{bmatrix} v^2 & 2uv \\end{bmatrix}$ and $Dg = \\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix}$. At $${pt(WC_P)}$, $g = ${pt(WC_UV)}$, so $Df${pt(WC_UV)} = \\begin{bmatrix} ${WC_DF.join(' & ')} \\end{bmatrix}$.`,
        `$Dh${pt(WC_P)} = \\begin{bmatrix} ${WC_DF.join(' & ')} \\end{bmatrix}\\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix} = \\begin{bmatrix} ${WC_DH.join(' & ')} \\end{bmatrix}$.`,
        `$h${pt(WC_P)} = f${pt(WC_UV)} = ${WC_H0}$, so the linearization is $$${WC_EQ}.$$`,
        `Check directly: $h = (x + y)(x - y)^2$, $h_x = (x - y)^2 + 2(x + y)(x - y) = ${WC_DH[0]}$ and $h_y = (x - y)^2 - 2(x + y)(x - y) = ${WC_DH[1]}$ at $${pt(WC_P)}$ ✓.`,
      ],
    },

    // 16
    {
      id: 'cp-review1',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Now in your own words: the whole recipe for classifying critical points.',
      prompt: 'Explain how to find and classify the critical points of $f(x, y)$, including what to do when the second derivative test fails.',
      points: [
        'Solve $\\nabla f = \\vec 0$ (and note where it is undefined), factoring instead of dividing so no solution is lost.',
        'Compute the Hessian and $D = f_{xx}f_{yy} - f_{xy}^2$ at each point.',
        '$D > 0$: a local min if $f_{xx} > 0$, a local max if $f_{xx} < 0$; $D < 0$: a saddle.',
        '$D = 0$: the test is inconclusive; examine $f$ directly (along lines or curves through the point, or by comparing values).',
      ],
    },

    // 17
    {
      id: 'summary-review1',
      title: 'Where you stand',
      scene(s) {
        const L = { x: 60, anchor: [0, 0.5] };
        const rows = [
          ['Geometry: quadrics, lines, planes', C.blue],
          ['Curves and surfaces: parametrize', C.teal],
          ['Derivatives: linearize, chain, gradient', C.purple],
          ['Critical points: Hessian and D', C.green],
        ].map(([t, c], i) => s.text(`✓  ${t}`, { ...L, y: 130 + 70 * i, size: 30, color: c, visible: false }));
        const bank = s.text('Skipped something? It waits in the bank.', { ...L, y: 445, size: 30, color: C.muted, visible: false });
        const next = s.text('Next: global extrema', { ...L, y: 515, size: 32, visible: false });
        const sp = s.space3d({ x: 770, y: 300, size: 260, range: 1.6, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = sp.surface((x, y) => x * x - y * y, { domain: { disk: 1.15 }, colorBy: 'height', opacity: 0.85, mesh: 6, res: 24, visible: false });
        return { rows, bank, next, sp, S };
      },
      steps: [
        {
          say: 'That\'s chapters one through three, up to local extrema. Any interlude you skipped is waiting in the bank: redo those first.',
          do: async (s, o) => {
            await s.stagger(o.rows.map((r) => () => r.fadeIn()), 450);
            await o.bank.fadeIn();
          },
        },
        {
          say: 'Next we go from local to global: the largest and smallest values of a function on a whole region.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.next.fadeIn());
            await o.S.grow({ duration: 1100 });
            await o.sp.orbit(50, 4000);
          },
        },
      ],
    },
  ],
};
