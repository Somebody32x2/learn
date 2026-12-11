/**
 * Lecture 28 · Integrals in spherical coordinates (Workbook 4.6). Design: calc3/PLAN.md § 28.
 * Every value on stage and every answer key is computed below with core/calc.js (integrate, integrate2, integrate3,
 * bisect) and checked against the closed forms the narration speaks; a mismatch throws when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { integrate, integrate2, integrate3, bisect, texNum } from '../../lectern/src/core/calc.js';
import { compile } from '../../lectern/src/core/expr.js';
import { P } from '../../lectern/src/viz/surface.js';

// ---------------------------------------------------------------- checks

const TAU = 2 * Math.PI;
const PI = Math.PI;
const HALF = Math.PI / 2;
const close = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
function assert(ok, what) {
  if (!ok) throw new Error(`spherical-integrals: ${what}`);
}
/** An exact answer string (what a learner types), checked against the computed value. */
function keyed(text, value, what, tol = 1e-6) {
  const v = compile(text)();
  assert(close(v, value, tol), `${what}: ${text} = ${v}, computed ${value}`);
  return text;
}
const sq = (x) => Math.sqrt(Math.max(0, x));
/** [p, q] when x = p/q with q ≤ 200, else null. */
function rat(x) {
  for (let q = 1; q <= 200; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-8 * Math.max(1, Math.abs(x))) return [p, q];
  }
  return null;
}
/** A rational multiple of π as typed text and TeX: '15pi', '9pi/16' and '\\frac{9\\pi}{16}'. */
function piExact(x) {
  const r = rat(x / PI);
  assert(r, `${x} is not a rational multiple of π`);
  const [p, q] = r;
  const num = p === 1 ? '' : String(p);
  return {
    text: `${num}pi${q === 1 ? '' : `/${q}`}`,
    tex: q === 1 ? `${num}\\pi` : `\\frac{${num}\\pi}{${q}}`,
  };
}
/** 4 significant digits for a numeric check. */
const dec = (x) => (Math.abs(x) < 1e-9 ? '0' : String(Number(x.toPrecision(4))));

/** (ρ, θ, φ) → (x, y, z), φ down from +z. */
const sph = (r, t, p) => [r * Math.sin(p) * Math.cos(t), r * Math.sin(p) * Math.sin(t), r * Math.cos(p)];
/** ∫_ta^tb ∫_pa^pb ∫_{r0(θ,φ)}^{r1(θ,φ)} f(x, y, z) ρ² sin φ dρ dφ dθ. */
const sph3 = (f, ta, tb, pa, pb, r0, r1, { sine = true } = {}) =>
  integrate3((t, p, r) => f(...sph(r, t, p)) * r * r * (sine ? Math.sin(p) : 1), ta, tb, pa, pb, r0, r1, { tol: 1e-8 });
const ONE = () => 1;

// ---------------------------------------------------------------- data

/** Beat 2: the ball, three factors. */
const F_THETA = integrate(ONE, 0, TAU);
const F_PHI = integrate(Math.sin, 0, PI);
assert(close(F_PHI, 2), '∫ sin φ over [0, π] is 2');
for (const R of [1, 2]) assert(close(sph3(ONE, 0, TAU, 0, PI, 0, R), (4 / 3) * PI * R ** 3), `ball of radius ${R}`);
assert(close(F_THETA * F_PHI * (1 / 3), (4 / 3) * PI), 'the factors multiply to 4π/3');

/** Beat 3: the shell 1 ≤ ρ ≤ 2 with integrand ρ. */
const RHO_F = (x, y, z) => Math.hypot(x, y, z);
const SHELL_R = integrate((r) => r ** 3, 1, 2);
assert(close(SHELL_R, 15 / 4), 'shell radial factor 15/4');
const SHELL_V = sph3(RHO_F, 0, TAU, 0, PI, 1, 2);
keyed('15pi', SHELL_V, 'shell');

/** Beats 4, 5: the ice-cream cone; z = √(x² + y²) is φ = π/4. */
const IC_PHI = Math.atan2(1, 1);
assert(close(IC_PHI, PI / 4), 'the cone z = r makes the angle π/4');
const IC_R = bisect((r) => sq(1 - r * r) - r, 0, 1); // the shadow's radius, 1/√2
const IC_V = sph3(ONE, 0, TAU, 0, IC_PHI, 0, 1);
const IC_KEY = keyed('pi(2 - sqrt(2))/3', IC_V, 'ice-cream cone');
assert(close(IC_V, integrate2((t, r) => (sq(1 - r * r) - r) * r, 0, TAU, 0, IC_R)), 'ice-cream in cylindrical');
assert(close(integrate(Math.sin, 0, IC_PHI), 1 - Math.SQRT2 / 2), 'φ factor 1 − √2/2');
const IC_BIG = 2 * Math.SQRT2;
assert(close(IC_BIG ** 2, 8), 'z = √(8 − x² − y²) is ρ = 2√2');
const IC_BIG_V = sph3(ONE, 0, TAU, 0, IC_PHI, 0, IC_BIG);
keyed('32pi(sqrt(2) - 1)/3', IC_BIG_V, 'big ice-cream cone');
assert(close(IC_BIG ** 3, 16 * Math.SQRT2), '(2√2)³ = 16√2');
assert(close(TAU * (1 - Math.SQRT2 / 2) * ((16 * Math.SQRT2) / 3), IC_BIG_V), 'big cone factor by factor');
assert(close(TAU * (1 - Math.SQRT2 / 2) * ((16 * Math.SQRT2) / 3), (TAU * (16 * Math.SQRT2 - 16)) / 3), 'big cone: expanded');
/** The try's distractors, computed so their whys stay honest. */
const IC_BELOW = sph3(ONE, 0, TAU, IC_PHI, PI, 0, 1);
const IC_HALF = sph3(ONE, 0, TAU, 0, HALF, 0, 1);

/** The lab task: the ball ρ ≤ 2, the cone φ ≤ π/4 inside it, and the ball with the cone cut out. */
const LAB_BALL = sph3(ONE, 0, TAU, 0, PI, 0, 2);
const LAB_CONE = sph3(ONE, 0, TAU, 0, IC_PHI, 0, 2);
const LAB_CUT = sph3(ONE, 0, TAU, IC_PHI, PI, 0, 2);
assert(close(LAB_BALL, (32 * PI) / 3), 'lab: the ball ρ ≤ 2 is 32π/3');
assert(close(LAB_CUT, LAB_BALL - LAB_CONE) && close(LAB_CUT, ((16 * PI) / 3) * (1 + Math.SQRT2 / 2)), 'lab: the cut-out ball');

/** Beat 6 (and review-2): ρ ≤ 3, φ ≤ π/3. */
const FILL_V = sph3(ONE, 0, TAU, 0, PI / 3, 0, 3);
const FILL_KEY = keyed('9pi', FILL_V, 'fill-sph-int');
const FILL_CONE = bisect((r) => sq(9 - r * r) - r / Math.sqrt(3), 0, 3); // the shadow's radius, 3 sin(π/3)

/** Beat 7: the hemisphere's balance height. */
const MZ1 = sph3((x, y, z) => z, 0, TAU, 0, HALF, 0, 1);
keyed('pi/4', MZ1, 'moment of the unit hemisphere');
assert(close(sph3((x, y, z) => z, 0, TAU, 0, HALF, 0, 2), (PI * 2 ** 4) / 4), 'moment scales like R⁴');
const HEMI_V = sph3(ONE, 0, TAU, 0, HALF, 0, 1);
assert(close(HEMI_V, (2 / 3) * PI), 'hemisphere volume');
const ZBAR = MZ1 / HEMI_V;
assert(close(ZBAR, 3 / 8), 'z̄ = 3R/8');
assert(close(integrate((p) => Math.cos(p) * Math.sin(p), 0, HALF), 1 / 2), '∫ cos φ sin φ = 1/2');

/** Beat 8: the ball of radius 1 centred at (0, 0, 1) is ρ ≤ 2 cos φ. */
for (const p of [0.1, 0.6, 1.2]) {
  const [x, y, z] = sph(2 * Math.cos(p), 0.7, p);
  assert(close(x * x + y * y + (z - 1) ** 2, 1), 'ρ = 2 cos φ lies on the sphere');
}
const OFF_V = sph3(ONE, 0, TAU, 0, HALF, 0, (t, p) => 2 * Math.cos(p));
keyed('4pi/3', OFF_V, 'ball through the origin');
assert(close(integrate((p) => (8 / 3) * Math.cos(p) ** 3 * Math.sin(p), 0, HALF), 2 / 3), '∫ (8/3) cos³φ sin φ = 8/3 · 1/4');
assert(close(TAU * (8 / 3) * (1 / 4), OFF_V), 'ball through the origin: 2π · 8/3 · 1/4');

/** Beat 9: the ball without the sine. */
const NOSIN = sph3(ONE, 0, TAU, 0, PI, 0, 1, { sine: false });
keyed('2pi^2/3', NOSIN, 'ball without sin φ');
const NOSIN_PCT = Math.round(100 * (NOSIN / ((4 / 3) * PI) - 1));
assert(NOSIN_PCT === 57, 'the stamp says 57% too big');

/** Beat 10: first octant, inside ρ = 2, outside r = 1, in cylindrical and (as a check) in spherical. */
const WC_V = integrate2((t, r) => sq(4 - r * r) * r, 0, HALF, 1, 2);
assert(close(integrate((r) => sq(4 - r * r) * r, 1, 2), Math.sqrt(3)), 'which-coords: inner integral √3');
const WC_KEY = keyed('sqrt(3)pi/2', WC_V, 'which-coords');
const WC_PHI0 = Math.asin(1 / 2); // where the cylinder r = 1 meets the sphere ρ = 2
const WC_SPH = sph3(ONE, 0, HALF, WC_PHI0, HALF, (t, p) => 1 / Math.sin(p), 2);
assert(close(WC_SPH, WC_V, 1e-6), 'which-coords in spherical');

// ---------------------------------------------------------------- workout

/**
 * ∭_E f dV over E = { a ≤ ρ ≤ R, 0 ≤ φ ≤ β }: f = ρ^m g(φ), so the integral is
 * 2π · (R^{m+3} − a^{m+3})/(m+3) · ∫_0^β g(φ) sin φ dφ, a rational multiple of π for the angles allowed below.
 */
const ST = {
  one: { tex: '1', sph: '1', f: ONE, m: 0, g: (p) => 1, gTex: '\\sin\\varphi', anti: '-\\cos\\varphi', ev: (tr) => `1 - ${tr.c[0]}`, num: (tr) => 1 - tr.c[1], betas: [PI / 3, HALF] },
  rho: { tex: '\\sqrt{x^2 + y^2 + z^2}', sph: '\\rho', f: RHO_F, m: 1, g: (p) => 1, gTex: '\\sin\\varphi', anti: '-\\cos\\varphi', ev: (tr) => `1 - ${tr.c[0]}`, num: (tr) => 1 - tr.c[1], betas: [PI / 3, HALF] },
  z: { tex: 'z', sph: '\\rho\\cos\\varphi', f: (x, y, z) => z, m: 1, g: Math.cos, gTex: '\\cos\\varphi\\sin\\varphi', anti: '\\frac{\\sin^2\\varphi}{2}', ev: (tr) => `\\frac{1}{2}\\Big(${tr.s[0]}\\Big)^2 - 0`, num: (tr) => tr.s[1] ** 2 / 2, betas: [PI / 6, PI / 4, PI / 3, HALF] },
  r2: {
    tex: '(x^2 + y^2)', sph: '\\rho^2\\sin^2\\varphi', f: (x, y) => x * x + y * y, m: 2, g: (p) => Math.sin(p) ** 2, gTex: '\\sin^3\\varphi',
    pre: '(1 - \\cos^2\\varphi)\\sin\\varphi', anti: '-\\cos\\varphi + \\frac{\\cos^3\\varphi}{3}',
    ev: (tr) => (tr.c[0] === '0' ? '0 - \\Big(-1 + \\frac{1}{3}\\Big)' : `\\Big(-${tr.c[0]} + \\frac{1}{3}\\Big(${tr.c[0]}\\Big)^3\\Big) - \\Big(-1 + \\frac{1}{3}\\Big)`),
    num: (tr) => -tr.c[1] + tr.c[1] ** 3 / 3 + 2 / 3, betas: [PI / 3, HALF],
  },
};
const ST_KEYS = Object.keys(ST);
const CONE_TEX = new Map([
  [PI / 6, 'above the cone $z = \\sqrt{3(x^2 + y^2)}$'],
  [PI / 4, 'above the cone $z = \\sqrt{x^2 + y^2}$'],
  [PI / 3, 'above the cone $z = \\sqrt{(x^2 + y^2)/3}$'],
  [HALF, 'above the $xy$-plane'],
]);
for (const b of [PI / 6, PI / 4, PI / 3]) {
  const r = 0.8, z = r / Math.tan(b);
  const cot2 = { [PI / 6]: 3, [PI / 4]: 1, [PI / 3]: 1 / 3 }[b];
  assert(close(z, Math.sqrt(cot2 * r * r)), `cone formula for φ = ${b}`);
}
const PHI_TEX = new Map([[PI / 6, '\\frac{\\pi}{6}'], [PI / 4, '\\frac{\\pi}{4}'], [PI / 3, '\\frac{\\pi}{3}'], [HALF, '\\frac{\\pi}{2}']]);
/** cos β and sin β as TeX and value, for the φ-factor's evaluation line. */
const TRIG = new Map([
  [PI / 6, { c: ['\\frac{\\sqrt{3}}{2}', Math.sqrt(3) / 2], s: ['\\frac{1}{2}', 1 / 2] }],
  [PI / 4, { c: ['\\frac{\\sqrt{2}}{2}', Math.SQRT2 / 2], s: ['\\frac{\\sqrt{2}}{2}', Math.SQRT2 / 2] }],
  [PI / 3, { c: ['\\frac{1}{2}', 1 / 2], s: ['\\frac{\\sqrt{3}}{2}', Math.sqrt(3) / 2] }],
  [HALF, { c: ['0', 0], s: ['1', 1] }],
]);
for (const [b, tr] of TRIG) assert(close(Math.cos(b), tr.c[1]) && close(Math.sin(b), tr.s[1]), `cos and sin of ${b}`);

function sphItem({ t, R, a, beta }) {
  const T = ST[t];
  const radial = (R ** (T.m + 3) - a ** (T.m + 3)) / (T.m + 3);
  const ang = integrate((p) => T.g(p) * Math.sin(p), 0, beta);
  const angR = rat(ang);
  assert(angR, `angular factor ${ang} is rational`);
  const value = sph3(T.f, 0, TAU, 0, beta, a, R);
  const ans = piExact(TAU * radial * ang);
  keyed(ans.text, value, `wo-spherical ${t} ${R} ${a} ${beta}`);
  const shell = a === 0 ? `inside the sphere $x^2 + y^2 + z^2 = ${R * R}$` : `between the spheres $x^2 + y^2 + z^2 = ${a * a}$ and $x^2 + y^2 + z^2 = ${R * R}$`;
  const region = `${shell} and ${CONE_TEX.get(beta)}`;
  const bT = PHI_TEX.get(beta);
  const rho = `\\rho^{${T.m + 2}}`;
  const n = T.m + 3;
  const tr = TRIG.get(beta);
  assert(close(T.num(tr), ang), `φ factor evaluation for ${t} at ${beta}`);
  return {
    prompt: `Evaluate $\\iiint_E ${T.tex}\\,dV$, where $E$ is the solid ${region}. Give the exact value (\`pi\`, fractions and \`sqrt\` work).`,
    answer: { type: 'number', value: ans.text },
    hints: [
      `In spherical coordinates the integrand is $${T.sph}$ and $dV = \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta$. The solid is $${a} \\le \\rho \\le ${R}$, $0 \\le \\varphi \\le ${bT}$, $0 \\le \\theta \\le 2\\pi$.`,
      `All limits are constants, so the integral splits: $2\\pi\\cdot\\int_{${a}}^{${R}} ${rho}\\,d\\rho\\cdot\\int_0^{${bT}} ${T.gTex}\\,d\\varphi$.`,
    ],
    solution: [
      `Spherical coordinates: ${a === 0 ? `the sphere is $\\rho = ${R}$` : `the spheres are $\\rho = ${a}$ and $\\rho = ${R}$`}, and ${beta === HALF ? 'the $xy$-plane is $\\varphi = \\frac{\\pi}{2}$' : `the cone is $\\varphi = ${bT}$`}. So $E$ is $${a} \\le \\rho \\le ${R}$, $0 \\le \\varphi \\le ${bT}$, $0 \\le \\theta \\le 2\\pi$${T.sph === '1' ? '' : `, and $${T.tex} = ${T.sph}$`}.`,
      `$$\\iiint_E ${T.tex}\\,dV = \\int_0^{2\\pi}\\!\\int_0^{${bT}}\\!\\int_{${a}}^{${R}} ${T.sph === '1' ? '' : `${T.sph}\\cdot`}\\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta.$$`,
      `The limits are constants, so the integral is a product of three one-variable integrals. Around the axis, $\\int_0^{2\\pi} d\\theta = 2\\pi$. Along the radius: $$\\int_{${a}}^{${R}} ${rho}\\,d\\rho = \\Big[\\frac{\\rho^{${n}}}{${n}}\\Big]_{${a}}^{${R}} = \\frac{${R}^{${n}}${a === 0 ? '' : ` - ${a}^{${n}}`}}{${n}} = ${texNum(radial)}.$$`,
      `Down from the $z$-axis: $$\\int_0^{${bT}} ${T.gTex}\\,d\\varphi ${T.pre ? `= \\int_0^{${bT}} ${T.pre}\\,d\\varphi ` : ''}= \\Big[${T.anti}\\Big]_0^{${bT}} = ${T.ev(tr)} = ${texNum(ang)}.$$`,
      `So $$\\iiint_E ${T.tex}\\,dV = 2\\pi\\cdot ${texNum(radial)}\\cdot ${texNum(ang)} = ${ans.tex}.$$`,
      `Check: computed numerically the integral is $\\approx ${dec(value)}$, and $${ans.tex} \\approx ${dec(TAU * radial * ang)}$.`,
    ],
  };
}
const WO_SPH = sphItem({ t: 'z', R: 1, a: 0, beta: HALF });
assert(WO_SPH.answer.value === 'pi/4', 'wo-spherical is PLAN\'s π/4');

// ---------------------------------------------------------------- scene helpers

const L = { x: 45, anchor: [0, 0.5] }; // left column, anchored at its left edge

/** The spherical box of beat 1: ρ ∈ [RHO, RHO + DRHO], θ ∈ [TH, TH + DTH], φ ∈ [φ, φ + DPHI]. */
const W = { RHO: 1.35, DRHO: 0.5, TH: -0.38, DTH: 0.55, DPHI: 0.4, PHI0: 0.85, PHI1: 0.2 };
const ROUT = W.RHO + W.DRHO;
const wedgeF = (phi) => (s, t, w) => sph(W.RHO + s * W.DRHO, W.TH + t * W.DTH, phi + w * W.DPHI);
const latitude = (phi) => Array.from({ length: 73 }, (_, i) => sph(ROUT, (i / 72) * TAU, phi));
const lerp = (a, b, t) => a + (b - a) * t;

/** Every φ-dependent piece of beat 1, and setPhi(φ) to move them together. */
function wedgeRig(sp) {
  const o = {};
  o.block = sp.block(wedgeF(W.PHI0), { res: [2, 8, 8], color: C.yellow, opacity: 0.9, visible: false });
  o.ray = sp.path([[0, 0, 0], sph(W.RHO, W.TH, W.PHI0)], { color: C.orange, width: 3, dash: true, visible: false });
  o.rayL = sp.label3d([0, 0, 0], '\\rho', { color: C.orange, size: 32, backing: true, visible: false });
  o.meridian = sp.curve((p) => sph(ROUT, W.TH, p), { t: [0, HALF], color: C.purple, width: 2.5, visible: false });
  o.lat = sp.path(latitude(W.PHI0), { color: C.green, width: 3, closed: true, visible: false });
  o.radius = sp.path([[0, 0, 0], [0, 0, 0]], { color: C.green, width: 3, dash: true, visible: false });
  o.radiusL = sp.label3d([0, 0, 0], '\\rho\\sin\\varphi', { color: C.green, size: 32, backing: true, anchor: 'above', visible: false });
  o.edges = [C.orange, C.purple, C.green].map((color) => sp.path([[0, 0, 0], [0, 0, 0]], { color, width: 6, visible: false }));
  o.edgeL = ['d\\rho', '\\rho\\,d\\varphi', '\\rho\\sin\\varphi\\,d\\theta'].map((tex, i) =>
    sp.label3d([0, 0, 0], tex, { color: [C.orange, C.purple, C.green][i], size: 32, backing: true, visible: false }));
  o.setPhi = (phi) => {
    const F = wedgeF(phi);
    o.block.setF(F);
    o.ray.setPoints([[0, 0, 0], F(0, 0, 0)]);
    o.rayL.coords = F(-0.55 * W.RHO / W.DRHO, 0, 0);
    o.lat.setPoints(latitude(phi));
    const rim = sph(ROUT, W.TH + PI, phi); // the radius drawn on the far side, away from the box's labels
    o.radius.setPoints([[0, 0, rim[2]], rim]);
    o.radiusL.coords = [rim[0] / 2, rim[1] / 2, rim[2]];
    const n = 9;
    const line = (g) => Array.from({ length: n }, (_, i) => g(i / (n - 1)));
    const edges = [line((s) => F(s, 0, 1)), line((w) => F(1, 0, w)), line((t) => F(1, t, 0))];
    edges.forEach((pts, i) => o.edges[i].setPoints(pts));
    const away = F(0.5, 0.5, 0.5);
    [F(0.5, 0, 1), F(1, 0, 0.5), F(1, 0.5, 0)].forEach((p, i) => {
      const d = p.map((c, k) => c - away[k]);
      o.edgeL[i].coords = p.map((c, k) => c + [0.7, 0.75, 1.1][i] * d[k]);
    });
    for (const m of [o.rayL, o.radiusL, ...o.edgeL]) m.redraw();
  };
  o.setPhi(W.PHI0);
  return o;
}

/** The ice-cream cone (beats 4, 5, 13): inside ρ = 1, above φ = π/4. */
const icSolid = (sp, o) =>
  sp.solid({ domain: { disk: IC_R }, top: (x, y) => sq(1 - x * x - y * y), bottom: (x, y) => Math.hypot(x, y), walls: false, color: C.blue, opacity: 0.7, res: 28, ...o });
const icSpace = (s, o) => s.space3d({ range: [[-1.2, 1.2], [-1.2, 1.2], [0, 1.35]], ...o });

// ---------------------------------------------------------------- the lecture

export default {
  id: 'spherical-integrals',
  title: 'Integrals in spherical coordinates',
  goals: [
    'Explain $dV = \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta$ from the edges $d\\rho$, $\\rho\\,d\\varphi$, $\\rho\\sin\\varphi\\,d\\theta$ of a spherical box',
    'Set up and evaluate triple integrals over balls, shells, cones ("ice-cream cones") and spheres through the origin ($\\rho \\le 2\\cos\\varphi$)',
    'Find the center of mass of a hemisphere',
    'Choose between cylindrical and spherical coordinates from the boundaries of the solid',
  ],
  beats: [
    // 1
    {
      id: 'sph-element',
      title: 'Where ρ² sin φ comes from',
      scene(s) {
        const sp = s.space3d({ x: 700, y: 300, size: 420, range: [[-1.9, 1.9], [-1.9, 1.9], [-0.2, 1.95]], ticks: 0, yaw: -35, pitch: 26, visible: false });
        const rig = wedgeRig(sp);
        const rows = [
          '\\text{radial: } \\col{orange}{d\\rho}',
          '\\text{meridian: } \\col{purple}{\\rho\\,d\\varphi}',
          '\\text{latitude: } \\col{green}{\\rho\\sin\\varphi\\,d\\theta}',
        ].map((t, i) => s.tex(t, { ...L, y: 80 + 70 * i, size: 34, visible: false }));
        const note = s.text('$\\rho$: distance to the origin\n$\\varphi$: down from the $z$-axis\n$\\theta$: around the $z$-axis', { ...L, y: 325, size: 28, color: C.muted, align: 'left', visible: false });
        const prod = s.tex('dV \\approx \\col{orange}{d\\rho}\\cdot\\col{purple}{\\rho\\,d\\varphi}\\cdot\\col{green}{\\rho\\sin\\varphi\\,d\\theta}', { ...L, y: 330, size: 30, visible: false });
        const dV = s.tex('dV = \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta', { ...L, y: 420, size: 34, color: C.green, visible: false });
        const card = s.tex('\\rho \\ge 0,\\ \\ 0 \\le \\varphi \\le \\pi,\\ \\ 0 \\le \\theta \\le 2\\pi', { ...L, y: 505, size: 30, visible: false });
        return { sp, rig, rows, note, prod, dV, card };
      },
      steps: [
        {
          say: 'Here\'s a small spherical box: rho between $\\rho${rho} and $\\rho + d\\rho${rho plus d rho}, with a small change in phi and a small change in theta. Its radial edge points straight away from the origin, and its length is $d\\rho${d rho}.',
          do: async (s, o) => {
            const r = o.rig;
            await s.all(o.sp.draw(), o.note.fadeIn({ shift: [0, 0] }));
            await s.all(r.ray.draw({ duration: 800 }), r.rayL.fadeIn({ delay: 500 }));
            await r.block.draw();
            await s.all(r.edges[0].draw({ duration: 600 }), r.edgeL[0].fadeIn({ delay: 300 }), o.rows[0].write());
          },
        },
        {
          say: 'Change phi and the corner slides along a meridian: a circle of radius $\\rho${rho} through the poles. An angle $d\\varphi${d phi} on that circle cuts an arc of length $\\rho\\,d\\varphi${rho d phi}.',
          do: async (s, o) => {
            const r = o.rig;
            await r.meridian.draw({ duration: 1200 });
            await s.all(r.edges[1].draw({ duration: 600 }), r.edgeL[1].fadeIn({ delay: 300 }), o.rows[1].write());
          },
        },
        {
          say: 'Change theta and it runs around a circle of latitude. That circle\'s radius isn\'t rho: it\'s the distance to the z-axis, $\\rho\\sin\\varphi${rho sine phi}. So the third edge is $\\rho\\sin\\varphi\\,d\\theta${rho sine phi d theta}.',
          do: async (s, o) => {
            const r = o.rig;
            await r.lat.draw({ duration: 1400 });
            await s.all(r.radius.draw({ duration: 700 }), r.radiusL.fadeIn({ delay: 400 }));
            await s.all(r.edges[2].draw({ duration: 600 }), r.edgeL[2].fadeIn({ delay: 300 }), o.rows[2].write());
          },
        },
        {
          say: 'Slide the box up toward the north pole. The latitude circle shrinks, and the theta edge shrinks with it, while the other two edges keep their length. That shrinking is the sine.',
          do: async (s, o) => {
            const go = (a, b, duration) => s.clock.tween({ duration, update: (t) => o.rig.setPhi(lerp(a, b, t)) });
            await go(W.PHI0, W.PHI1, 2600);
            await s.wait(500);
            await go(W.PHI1, W.PHI0, 1800);
          },
        },
        {
          say: 'Multiply the three edges: $dV = \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta${d V equals rho squared sine phi, d rho d phi d theta}.',
          hold: 3000,
          do: async (s, o) => {
            await o.note.fadeOut();
            await o.prod.write();
            await o.dV.write();
            await o.card.write();
            await s.ring(o.dV, { color: 'green', shape: 'box', pad: 4 });
          },
        },
      ],
    },

    // 2
    {
      id: 'ball',
      title: 'The volume of a ball',
      scene(s) {
        const TH2 = 1.1; // the radius drawn across the screen, not toward the camera
        const sp = s.space3d({ x: 720, y: 300, size: 340, range: 2, ticks: 0, visible: false });
        const ball = sp.parametric(P.sphere({ r: 1.6 }), { color: C.blue, opacity: 0.5, mesh: [12, 6], res: [32, 18], visible: false });
        const coords = sp.sphCoords([1.6, TH2, 0.9], { labels: false, visible: false });
        const R = sp.label3d(sph(1, TH2, 0.9), 'R', { color: C.orange, size: 36, anchor: 'above left', backing: true, visible: false });
        const lim = s.tex('0 \\le \\col{orange}{\\rho} \\le R,\\ \\ 0 \\le \\col{purple}{\\varphi} \\le \\pi,\\ \\ 0 \\le \\col{green}{\\theta} \\le 2\\pi', { ...L, y: 60, size: 30, visible: false });
        const int = s.tex('V = \\int_0^{2\\pi}\\!\\int_0^{\\pi}\\!\\int_0^R \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta', { ...L, y: 158, size: 30, visible: false });
        const split = s.tex('= \\int_0^{2\\pi} d\\theta\\cdot\\int_0^{\\pi}\\sin\\varphi\\,d\\varphi\\cdot\\int_0^R \\rho^2\\,d\\rho', { ...L, y: 268, size: 30, visible: false });
        const brk = s.tex('= 2\\pi\\cdot\\Big[-\\cos\\varphi\\Big]_0^{\\pi}\\cdot\\Big[\\frac{\\rho^3}{3}\\Big]_0^R', { ...L, y: 372, size: 30, visible: false });
        const fac = s.tex(`= \\;\\part{t}{\\col{green}{${texNum(F_THETA)}}}\\;\\cdot\\;\\part{p}{\\col{purple}{${texNum(F_PHI)}}}\\;\\cdot\\;\\part{r}{\\col{orange}{\\frac{R^3}{3}}}`, { ...L, y: 482, size: 34, visible: false });
        const res = s.tex('= \\frac{4}{3}\\pi R^3', { ...L, y: 482, size: 40, color: C.green, visible: false });
        return { sp, ball, coords, R, lim, int, split, brk, fac, res };
      },
      steps: [
        {
          say: 'A ball of radius $R${R}. Rho runs from zero to $R${R}, phi runs from zero to pi, top to bottom, and theta goes all the way around.',
          do: async (s, o) => {
            await o.sp.draw();
            await s.all(o.coords.draw(), o.R.fadeIn({ delay: 600 }));
            await s.all(o.ball.grow({ along: 'v', duration: 1600 }), o.lim.write());
          },
        },
        {
          say: 'Every limit is a constant and the integrand is a product, so the integral splits into three factors: two pi from theta, two from phi, and $\\frac{R^3}{3}${R cubed over three} from rho.',
          hold: 3000,
          do: async (s, o) => {
            await o.int.write({ duration: 1100 });
            await o.split.write({ duration: 1100 });
            await o.brk.write({ duration: 1000 });
            await o.fac.write({ duration: 700 });
            await s.stagger(['t', 'p', 'r'].map((k) => () => s.ring([o.fac, k], { color: 'yellow', shape: 'box', pad: k === 'r' ? 10 : 6 })), 500);
          },
        },
        {
          say: 'Multiply them: $\\frac{4}{3}\\pi R^3${four thirds pi R cubed}. The formula you\'ve known for years, now derived.',
          do: async (s, o) => {
            const b = o.fac.box();
            o.res.set({ x: b.x + b.w + 22 });
            await o.res.write();
            await o.sp.orbit(45, 4000);
          },
        },
      ],
    },

    // 3
    {
      id: 'shell',
      title: 'A shell with a radial integrand',
      scene(s) {
        const sp = s.space3d({ x: 715, y: 300, size: 370, range: 2.3, ticks: 1, visible: false });
        const inner = sp.parametric(P.sphere({ r: 1 }), { color: C.blue, opacity: 0.9, mesh: [12, 6], res: [28, 16], visible: false });
        const outer = sp.parametric(P.sphere({ r: 2, theta: [HALF, TAU] }), { color: C.blue, opacity: 0.35, mesh: [12, 6], res: [32, 18], visible: false });
        const rows = [
          ['1 \\le \\rho \\le 2,\\ \\ 0 \\le \\varphi \\le \\pi,\\ \\ 0 \\le \\theta \\le 2\\pi', 60, 30],
          ['\\sqrt{x^2 + y^2 + z^2} = \\col{yellow}{\\rho}', 135, 32],
          ['\\int_0^{2\\pi}\\!\\int_0^{\\pi}\\!\\int_1^2 \\col{yellow}{\\rho}\\cdot\\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta', 235, 30],
          [`= \\int_0^{2\\pi} d\\theta\\cdot\\int_0^{\\pi}\\sin\\varphi\\,d\\varphi\\cdot\\int_1^2 \\rho^3\\,d\\rho`, 345, 30],
          [`= ${texNum(F_THETA)}\\cdot ${texNum(F_PHI)}\\cdot\\Big[\\frac{\\rho^4}{4}\\Big]_1^2`, 440, 30],
          [`= ${texNum(F_THETA)}\\cdot ${texNum(F_PHI)}\\cdot\\frac{${2 ** 4} - ${1 ** 4}}{4} = \\col{green}{${texNum(SHELL_V)}}`, 525, 30],
        ].map(([t, y, size]) => s.tex(t, { ...L, y, size, visible: false }));
        return { sp, inner, outer, rows };
      },
      steps: [
        {
          say: 'A thick shell: everything between the spheres $\\rho = 1${rho equals one} and $\\rho = 2${rho equals two}. Integrate the distance to the origin, $\\sqrt{x^2 + y^2 + z^2}${the square root of x squared plus y squared plus z squared}. In spherical coordinates that\'s just rho.',
          do: async (s, o) => {
            await o.sp.draw();
            await s.all(o.inner.grow({ along: 'v' }), o.rows[0].write());
            await s.all(o.outer.grow({ along: 'v', duration: 1400 }), o.rows[1].write());
          },
        },
        {
          say: 'The shell surrounds the origin on every side, so phi runs from zero to pi and theta all the way around. The integrand is rho, times the volume element $\\rho^2\\sin\\varphi${rho squared sine phi}.',
          hold: 2000,
          do: (s, o) => o.rows[2].write({ duration: 1300 }),
        },
        {
          say: 'Again every limit is a constant, so the integral splits: two pi, times two, times $\\frac{\\rho^4}{4}${rho to the fourth over four} from one to two, which is fifteen fourths. The answer is fifteen pi.',
          hold: 2500,
          do: async (s, o) => {
            await o.rows[3].write({ duration: 1100 });
            await o.rows[4].write({ duration: 1000 });
            await o.rows[5].write({ duration: 1000 });
            await o.sp.orbit(45, 4000);
          },
        },
      ],
    },

    // 4
    {
      id: 'try-sph-limits',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Turn the picture, and read the limits off it.',
      prompt: 'The solid above the cone $z = \\sqrt{x^2+y^2}$ and inside the sphere $x^2 + y^2 + z^2 = 1$ is described in spherical coordinates by:',
      figure(s) {
        const sp = icSpace(s, { x: 480, y: 330, size: 520, ticks: 0.5 });
        sp.parametric(P.coneAngle({ phi: IC_PHI, rho: 1.3 }), { color: C.red, opacity: 0.2, mesh: [12, 4] });
        icSolid(sp);
        s.tex('\\col{red}{z = \\sqrt{x^2 + y^2}}', { x: 50, y: 60, size: 46, anchor: [0, 0.5] });
        s.tex('\\col{blue}{x^2 + y^2 + z^2 = 1}', { x: 910, y: 60, size: 46, anchor: [1, 0.5] });
      },
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: '$0 \\le \\rho \\le 1$, $0 \\le \\varphi \\le \\frac{\\pi}{4}$, $0 \\le \\theta \\le 2\\pi$', why: 'Right: the cone $z = \\sqrt{x^2+y^2}$ is $\\varphi = \\frac{\\pi}{4}$, the solid is the part of the unit ball closer to the $z$-axis than that, all the way around.' },
        { id: 'b', label: '$0 \\le \\rho \\le 1$, $\\frac{\\pi}{4} \\le \\varphi \\le \\pi$, $0 \\le \\theta \\le 2\\pi$', why: `That's the part of the ball below the cone (volume $\\approx ${dec(IC_BELOW)}$): $\\varphi$ is measured down from the top.` },
        { id: 'c', label: '$0 \\le \\rho \\le 1$, $0 \\le \\varphi \\le \\frac{\\pi}{2}$, $0 \\le \\theta \\le 2\\pi$', why: `That's the whole upper half-ball (volume $\\approx ${dec(IC_HALF)}$): the cone cuts it down further.` },
        { id: 'd', label: '$0 \\le \\rho \\le 1$, $0 \\le \\varphi \\le \\pi$, $0 \\le \\theta \\le \\frac{\\pi}{4}$', why: 'The cone restricts phi, the angle from the $z$-axis, not theta: the solid goes all the way around.' },
      ],
      hint: 'On the cone $z = \\sqrt{x^2+y^2}$, the height equals the distance from the axis. What angle does that make with the $z$-axis?',
      solution: [
        'On the cone, $z = \\sqrt{x^2+y^2} = r$. With $z = \\rho\\cos\\varphi$ and $r = \\rho\\sin\\varphi$ that is $\\rho\\cos\\varphi = \\rho\\sin\\varphi$, so $\\tan\\varphi = 1$ and $\\varphi = \\frac{\\pi}{4}$: each point is as far from the axis as it is high. The solid above the cone is the part closer to the $z$-axis: $0 \\le \\varphi \\le \\frac{\\pi}{4}$.',
        'Inside the unit sphere: $0 \\le \\rho \\le 1$. Nothing restricts the direction around the axis: $0 \\le \\theta \\le 2\\pi$.',
        `Its volume is $\\int_0^{2\\pi}\\!\\int_0^{\\pi/4}\\!\\int_0^1 \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta = 2\\pi\\Big(1 - \\frac{\\sqrt{2}}{2}\\Big)\\frac{1}{3} = \\frac{\\pi(2 - \\sqrt{2})}{3} \\approx ${dec(IC_V)}$: next slide.`,
      ],
    },

    // 5
    {
      id: 'ice-cream',
      title: 'An ice-cream cone',
      scene(s) {
        const sp = icSpace(s, { x: 732, y: 300, size: 340, ticks: 0.5, visible: false });
        const ghost = sp.parametric(P.sphere({ r: 1, phi: [0, HALF] }), { color: C.blue, opacity: 0.12, mesh: [12, 4], res: [28, 10], visible: false });
        const cone = sp.parametric(P.coneAngle({ phi: IC_PHI, rho: 1.3 }), { color: C.red, opacity: 0.25, mesh: [12, 4], visible: false });
        const E = icSolid(sp, { visible: false });
        const GEN_TH = 1.6; // the generator across the screen, so the angle opens in view
        const gen = sph(1.3, GEN_TH, IC_PHI);
        const arc = sp.angleArc([0, 0, 1], gen, { r: 1.12, color: C.yellow, visible: false });
        const arcL = sp.label3d(sph(1.12, GEN_TH, IC_PHI / 2), '\\varphi = \\tfrac{\\pi}{4}', { color: C.yellow, size: 34, away: [0, 0, 0], gap: 20, backing: true, visible: false });
        const zAxis = sp.path([[0, 0, 0], [0, 0, 1.3]], { color: C.yellow, width: 2.5, dash: true, visible: false });
        const genLine = sp.path([[0, 0, 0], gen], { color: C.yellow, width: 2.5, dash: true, visible: false });
        const rows = [
          ['z = \\sqrt{x^2 + y^2}:\\ \\ \\rho\\cos\\varphi = \\rho\\sin\\varphi', 62, 30],
          ['\\Rightarrow\\ \\tan\\varphi = 1\\ \\Rightarrow\\ \\col{red}{\\varphi = \\frac{\\pi}{4}}', 128, 32],
          ['0 \\le \\rho \\le 1,\\ \\ 0 \\le \\varphi \\le \\frac{\\pi}{4},\\ \\ 0 \\le \\theta \\le 2\\pi', 203, 30],
          ['V = \\int_0^{2\\pi}\\!\\int_0^{\\pi/4}\\!\\int_0^1 \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta', 290, 30],
          ['= 2\\pi\\cdot\\Big[-\\cos\\varphi\\Big]_0^{\\pi/4}\\cdot\\Big[\\frac{\\rho^3}{3}\\Big]_0^1', 382, 30],
          ['= 2\\pi\\Big(1 - \\frac{\\sqrt{2}}{2}\\Big)\\frac{1}{3} = \\col{green}{\\frac{\\pi(2 - \\sqrt{2})}{3}}', 467, 30],
        ].map(([t, y, size]) => s.tex(t, { ...L, y, size, visible: false }));
        const big = [
          ['z = \\sqrt{8 - x^2 - y^2}:\\ \\ \\rho^2 = 8,\\ \\ \\rho = 2\\sqrt{2}', 80, 30],
          ['\\int_0^{2\\sqrt{2}} \\rho^2\\,d\\rho = \\frac{(2\\sqrt{2})^3}{3} = \\frac{16\\sqrt{2}}{3}', 180, 30],
          ['V = 2\\pi\\Big(1 - \\frac{\\sqrt{2}}{2}\\Big)\\frac{16\\sqrt{2}}{3}', 285, 30],
          ['= \\frac{2\\pi(16\\sqrt{2} - 16)}{3}', 385, 30],
          ['= \\col{green}{\\frac{32\\pi(\\sqrt{2} - 1)}{3}}', 480, 30],
        ].map(([t, y, size]) => s.tex(t, { ...L, y, size, visible: false }));
        const note = s.text('$z = \\rho\\cos\\varphi$,  $\\sqrt{x^2 + y^2} = \\rho\\sin\\varphi$', { ...L, y: 545, size: 28, color: C.muted, visible: false });
        return { sp, ghost, cone, E, arc, arcL, zAxis, genLine, rows, big, note };
      },
      steps: [
        {
          say: 'The cone $z = \\sqrt{x^2 + y^2}${z equals the square root of x squared plus y squared} makes a forty-five degree angle with the z-axis, so in spherical coordinates it\'s simply $\\varphi = \\frac{\\pi}{4}${phi equals pi over four}. Inside the unit sphere and above the cone: an ice-cream cone.',
          hold: 2500,
          do: async (s, o) => {
            await o.sp.draw();
            await s.all(o.cone.grow(), o.ghost.grow({ delay: 300 }), o.rows[0].write(), o.note.fadeIn({ shift: [0, 0] }));
            await s.all(o.zAxis.draw(), o.genLine.draw());
            await o.arc.draw();
            await s.all(o.arcL.fadeIn(), o.rows[1].write());
            await s.all(o.E.draw({ duration: 1400 }), o.rows[2].write());
          },
        },
        {
          say: 'All the limits are constants, so integrate factor by factor: two pi, times one minus root two over two, times one third.',
          hold: 3000,
          do: async (s, o) => {
            await o.rows[3].write({ duration: 1200 });
            await o.rows[4].write({ duration: 1100 });
            await o.rows[5].write({ duration: 1100 });
          },
        },
        {
          say: 'Same shape under the sphere $z = \\sqrt{8 - x^2 - y^2}${z equals the square root of eight minus x squared minus y squared}: now rho runs to two root two, and the volume is thirty-two pi times root two minus one, over three.',
          do: async (s, o) => {
            await s.all(...o.rows.map((r) => r.fadeOut()), o.note.fadeOut());
            await s.stagger(o.big.map((r) => () => r.write({ duration: 1000 })), 1100);
            await o.sp.orbit(50, 4500);
          },
        },
      ],
    },

    // lab
    {
      id: 'lab-spherical',
      kind: 'lab',
      title: 'Spherical integrals in the lab',
      say: 'The integrals calculator does spherical coordinates too. Look at the cone, then cut it out of a ball yourself.',
      prompt: 'The lab\u2019s **integrals calculator** in spherical mode: bounds for $\\theta$, $\\varphi$ and $\\rho$, the factor $\\rho^2\\sin\\varphi$ put in for you, and the solid drawn in space.',
      tool: 'integrals',
      hide: ['presets', 'notes', 'sys', 'riemann', 'n', 'strip'],
      example: {
        values: { sys: 'sph', f: '1', sp_o: ['0', '2pi'], sp_m: ['0', 'pi/4'], sp_i: ['0', '1'], element: true },
        steps: [
          { note: `The ice-cream cone from the slide: the cone is $\\varphi = \\frac{\\pi}{4}$, the sphere is $\\rho = 1$, and every bound is a constant. Volume $\\frac{\\pi(2 - \\sqrt2)}{3} \\approx ${IC_V.toFixed(4)}$.` },
          { note: `Under the bigger sphere, $\\rho$ runs to $2\\sqrt2$: the volume grows by the factor $(2\\sqrt2)^3$, to $\\frac{32\\pi(\\sqrt2 - 1)}{3} \\approx ${IC_BIG_V.toFixed(2)}$.`, values: { sp_i: ['0', '2sqrt(2)'] } },
        ],
      },
      task: {
        prompt: 'Now the ball $\\rho \\le 2$ with the ice-cream cone $\\varphi \\le \\frac{\\pi}{4}$ **cut out**. Change the bounds to find its volume.',
        start: { values: { f: '1', sp_o: ['0', '2pi'], sp_m: ['0', 'pi/4'], sp_i: ['0', '2'] } },
        check(snap, h) {
          const r = snap.results;
          if (r.error) return r.error;
          if (typeof r.value !== 'number') return false;
          if (!h.sameExpr(snap.values.f, '1', ['x', 'y', 'z'])) return 'Keep $f = 1$, so the integral is the volume.';
          if (h.near(r.value, LAB_CONE, 1e-4)) return 'That\u2019s the cone itself. You want everything else in the ball.';
          if (h.near(r.value, LAB_BALL, 1e-4)) return 'That\u2019s the whole ball, $\\frac{32\\pi}{3}$: the cone is still in it.';
          return h.near(r.value, LAB_CUT, 1e-4) || `The value is $${r.value.toFixed(4)}$. Keep $\\rho$ from $0$ to $2$ and $\\theta$ all the way around; what range of $\\varphi$ is outside the cone?`;
        },
        hint: 'Outside the cone means $\\varphi$ starts at $\\frac{\\pi}{4}$; it ends at the bottom of the ball, the negative $z$-axis.',
        solution: { values: { sp_m: ['pi/4', 'pi'], sp_i: ['0', '2'] }, note: `$\\frac{\\pi}{4} \\le \\varphi \\le \\pi$: $\\;2\\pi \\cdot \\big(\\cos\\frac{\\pi}{4} - \\cos\\pi\\big) \\cdot \\frac{8}{3} = \\frac{16\\pi}{3}\\big(1 + \\frac{\\sqrt2}{2}\\big) \\approx ${LAB_CUT.toFixed(2)}$.` },
        success: `**About $${LAB_CUT.toFixed(2)}$**, the ball\u2019s $\\frac{32\\pi}{3}$ minus the cone. In spherical coordinates the cut is just a different $\\varphi$-range, and the bounds stay constants.`,
      },
    },

    // 6
    {
      id: 'fill-sph-int',
      kind: 'blanks',
      title: 'Fill in the blank',
      say: 'Integrate this one yourself. The limits are constants, so it splits into three factors.',
      prompt: 'The solid inside $\\rho \\le 3$ with $0 \\le \\varphi \\le \\frac{\\pi}{3}$ (a wide ice-cream cone) has volume $$V = \\int_0^{2\\pi}\\!\\int_0^{\\pi/3}\\!\\int_0^3 \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta.$$ Evaluate it (exact; `pi` works).',
      figure(s) {
        const sp = s.space3d({ x: 480, y: 330, size: 500, range: [[-3, 3], [-3, 3], [0, 3.2]], ticks: 1 });
        sp.solid({ domain: { disk: FILL_CONE }, top: (x, y) => sq(9 - x * x - y * y), bottom: (x, y) => Math.hypot(x, y) / Math.sqrt(3), walls: false, color: C.blue, opacity: 0.7, res: 28 });
      },
      lines: [
        [
          {
            tex: 'V = \\blank{v}',
            blanks: { v: { answer: { type: 'number', value: FILL_KEY }, width: 3, hint: 'Three factors: $\\int_0^3 \\rho^2\\,d\\rho$, $\\int_0^{\\pi/3}\\sin\\varphi\\,d\\varphi$, and $2\\pi$.' } },
          },
        ],
      ],
      solution: [
        `All the limits are constants, so the integral is a product of three one-variable integrals: $$\\int_0^3 \\rho^2\\,d\\rho = \\Big[\\frac{\\rho^3}{3}\\Big]_0^3 = \\frac{27}{3} = 9,\\qquad \\int_0^{\\pi/3}\\sin\\varphi\\,d\\varphi = \\Big[-\\cos\\varphi\\Big]_0^{\\pi/3} = -\\frac{1}{2} + 1 = \\frac{1}{2},\\qquad \\int_0^{2\\pi} d\\theta = 2\\pi.$$`,
        `So $V = 9\\cdot\\frac{1}{2}\\cdot 2\\pi = ${texNum(FILL_V)}$.`,
      ],
    },

    // 7
    {
      id: 'centroid',
      title: 'Center of mass of a hemisphere',
      scene(s) {
        const RC = 1.8;
        const sp = s.space3d({ x: 710, y: 310, size: 360, range: [[-2, 2], [-2, 2], [0, 2]], ticks: 0, visible: false });
        const dome = sp.parametric(P.sphere({ r: RC, phi: [0, HALF] }), { color: C.blue, opacity: 0.45, mesh: [12, 5], res: [32, 12], visible: false });
        const base = sp.parametric(P.disk({ r: RC }), { color: C.blue, opacity: 0.3, mesh: false, visible: false });
        const plane = sp.slicePlane({ axis: 'z', value: ZBAR * RC, color: C.green, opacity: 0.18, visible: false });
        const dot = sp.point([0, 0, ZBAR * RC], { color: C.green, r: 9, visible: false });
        const tag = sp.label3d([0, 0, ZBAR * RC], '\\bar z = \\tfrac{3R}{8}', { color: C.green, size: 34, anchor: 'left', offset: [-14, -24], backing: true, visible: false });
        const rows = [
          ['\\bar z = \\frac{\\iiint_E z\\,dV}{\\iiint_E dV}', 85, 32],
          ['0 \\le \\rho \\le R,\\ \\ 0 \\le \\varphi \\le \\frac{\\pi}{2},\\ \\ 0 \\le \\theta \\le 2\\pi', 180, 30],
          ['\\int_0^{2\\pi}\\!\\int_0^{\\pi/2}\\!\\int_0^R \\col{yellow}{\\rho^3\\cos\\varphi}\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta', 270, 30],
          ['= 2\\pi\\cdot\\Big[\\frac{\\sin^2\\varphi}{2}\\Big]_0^{\\pi/2}\\cdot\\Big[\\frac{\\rho^4}{4}\\Big]_0^R', 370, 30],
          [`= 2\\pi\\cdot${texNum(integrate((p) => Math.cos(p) * Math.sin(p), 0, HALF))}\\cdot\\frac{R^4}{4} = \\frac{\\pi R^4}{4}`, 460, 30],
        ].map(([t, y, size]) => s.tex(t, { ...L, y, size, visible: false }));
        const mz = s.tex('\\iiint_E z\\,dV = \\frac{\\pi R^4}{4}', { ...L, y: 200, size: 30, visible: false });
        const vol = s.tex('\\iiint_E dV = \\frac{2}{3}\\pi R^3', { ...L, y: 300, size: 30, visible: false });
        const zbar = s.tex('\\bar z = \\frac{\\pi R^4 / 4}{2\\pi R^3 / 3} = \\frac{3R}{8}', { ...L, y: 415, size: 32, color: C.green, visible: false });
        const note = s.text('$z\\,dV = \\rho\\cos\\varphi\\cdot\\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta$', { ...L, y: 545, size: 28, color: C.muted, visible: false });
        const volNote = s.text('volume: half of a ball of radius $R$', { ...L, y: 545, size: 28, color: C.muted, visible: false });
        return { sp, dome, base, plane, dot, tag, rows, mz, vol, zbar, note, volNote };
      },
      steps: [
        {
          say: 'Where does a solid hemisphere balance? Its center of mass sits on the axis, at the average height: $\\bar z${z bar} is the integral of $z${z} over the solid, divided by its volume.',
          do: async (s, o) => {
            await o.sp.draw();
            await s.all(o.base.grow(), o.dome.grow({ along: 'v', duration: 1400 }));
            await o.rows[0].write();
          },
        },
        {
          say: 'In spherical coordinates $z = \\rho\\cos\\varphi${z equals rho cos phi}. Rho goes out to $R${R}, and phi only to pi over two.',
          hold: 2500,
          do: async (s, o) => {
            await s.all(o.rows[1].write(), o.note.fadeIn({ shift: [0, 0] }));
            await o.rows[2].write({ duration: 1300 });
          },
        },
        {
          say: 'The limits are constants, so it splits: two pi, times $\\frac{\\sin^2\\varphi}{2}${sine squared phi over two} from zero to pi over two, which is one half, times $\\frac{R^4}{4}${R to the fourth over four}. That\'s $\\frac{\\pi R^4}{4}${pi R to the fourth, over four}.',
          hold: 2500,
          do: async (s, o) => {
            await o.rows[3].write({ duration: 1200 });
            await o.rows[4].write({ duration: 1100 });
          },
        },
        {
          say: 'Divide by the volume, two thirds pi R cubed, and the balance point is three eighths of the way up: lower than halfway, because the hemisphere is widest at the bottom.',
          hold: 2500,
          do: async (s, o) => {
            await s.all(...o.rows.slice(1).map((r) => r.fadeOut()), o.note.fadeOut());
            await o.mz.write({ duration: 600 });
            await s.all(o.vol.write(), o.volNote.fadeIn({ shift: [0, 0] }));
            await o.zbar.write();
            await s.ring(o.zbar, { color: 'green', shape: 'box', pad: 6 });
            await s.all(o.plane.fadeIn({ shift: [0, 0] }), o.dot.draw(), o.tag.fadeIn({ delay: 400 }));
            await o.sp.orbit(40, 4000);
          },
        },
      ],
    },

    // 8
    {
      id: 'off-origin-sphere',
      title: 'A sphere through the origin',
      scene(s) {
        const TH8 = -0.75;
        const sp = s.space3d({ x: 748, y: 300, size: 300, range: [[-1.3, 1.3], [-1.3, 1.3], [0, 2.15]], ticks: 1, visible: false });
        const ball = sp.parametric(P.sphere({ r: 1, center: [0, 0, 1] }), { color: C.blue, opacity: 0.35, mesh: [12, 6], res: [28, 16], visible: false });
        const rim = sp.curve((p) => sph(2 * Math.cos(p), TH8, p), { t: [0, HALF], color: C.red, width: 4, visible: false });
        const end = (p) => sph(2 * Math.cos(p), TH8, p);
        const ray = sp.path([[0, 0, 0], end(0.35)], { color: C.yellow, width: 5, visible: false });
        const dot = sp.point(end(0.35), { color: C.red, r: 8, visible: false });
        const rows = [
          ['x^2 + y^2 + (z - 1)^2 = 1', 70, 32],
          ['x^2 + y^2 + z^2 = 2z', 145, 32],
          ['\\rho^2 = 2\\rho\\cos\\varphi \\;\\Rightarrow\\; \\col{red}{\\rho = 2\\cos\\varphi}', 220, 32],
          ['0 \\le \\rho \\le 2\\cos\\varphi,\\ \\ 0 \\le \\varphi \\le \\frac{\\pi}{2}', 300, 30],
        ].map(([t, y, size]) => s.tex(t, { ...L, y, size, visible: false }));
        const calc = [
          ['V = \\int_0^{2\\pi}\\!\\int_0^{\\pi/2}\\!\\int_0^{2\\cos\\varphi} \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta', 172, 30],
          ['\\int_0^{2\\cos\\varphi} \\rho^2\\,d\\rho = \\frac{(2\\cos\\varphi)^3}{3} = \\frac{8}{3}\\cos^3\\varphi', 285, 30],
          ['V = 2\\pi\\int_0^{\\pi/2} \\frac{8}{3}\\cos^3\\varphi\\sin\\varphi\\,d\\varphi', 190, 30],
          ['= 2\\pi\\cdot\\frac{8}{3}\\Big[-\\frac{\\cos^4\\varphi}{4}\\Big]_0^{\\pi/2}', 295, 30],
          [`= 2\\pi\\cdot\\frac{8}{3}\\cdot\\frac{1}{4} = \\col{green}{${texNum(OFF_V)}}`, 395, 32],
        ].map(([t, y, size]) => s.tex(t, { ...L, y, size, visible: false }));
        const note = s.text('$\\rho^2 = x^2 + y^2 + z^2$,  $z = \\rho\\cos\\varphi$', { ...L, y: 545, size: 28, color: C.muted, visible: false });
        const setPhi = (p) => {
          ray.setPoints([[0, 0, 0], end(p)]);
          dot.coords = end(p);
          dot.redraw();
        };
        return { sp, ball, rim, ray, dot, rows, calc, note, setPhi };
      },
      steps: [
        {
          say: 'This ball of radius one sits on the origin, centered at $(0, 0, 1)${zero, zero, one}. Expand its equation and use $x^2 + y^2 + z^2 = \\rho^2${x squared plus y squared plus z squared equals rho squared}: you get $\\rho^2 = 2\\rho\\cos\\varphi${rho squared equals two rho cos phi}, so the sphere is $\\rho = 2\\cos\\varphi${rho equals two cos phi}.',
          hold: 2500,
          do: async (s, o) => {
            await o.sp.draw();
            await s.all(o.ball.grow({ along: 'v', duration: 1400 }), o.rows[0].write(), o.note.fadeIn({ shift: [0, 0] }));
            await o.rows[1].write();
            await o.rows[2].write();
          },
        },
        {
          say: 'Each ray from the origin at angle $\\varphi${phi} runs through the ball and leaves it at $\\rho = 2\\cos\\varphi${rho equals two cos phi}, so rho runs from zero to there. Only rays with phi up to pi over two meet the ball: it sits on the xy-plane and touches it only at the origin.',
          do: async (s, o) => {
            await o.rim.draw({ duration: 1000 });
            await s.all(o.ray.draw({ duration: 600 }), o.dot.draw());
            await s.clock.tween({ duration: 2600, update: (t) => o.setPhi(lerp(0.35, 1.5, t)) });
            await s.clock.tween({ duration: 1500, update: (t) => o.setPhi(lerp(1.5, 0.75, t)) });
            await o.rows[3].write();
          },
        },
        {
          say: 'Now rho\'s upper limit depends on phi, so the integral doesn\'t split: do the rho integral first. It gives $\\frac{(2\\cos\\varphi)^3}{3}${two cos phi, cubed, over three}, which is eight thirds cos cubed phi.',
          hold: 2500,
          do: async (s, o) => {
            await s.all(...o.rows.slice(0, 3).map((r) => r.fadeOut()), o.note.fadeOut());
            await o.rows[3].moveTo(o.rows[3].state.x, 75, { duration: 600 });
            await o.calc[0].write({ duration: 1300 });
            await o.calc[1].write({ duration: 1300 });
          },
        },
        {
          say: 'Integrate: four pi over three, exactly the volume of a ball of radius one, as it must be.',
          hold: 2500,
          do: async (s, o) => {
            await s.all(o.rows[3].fadeOut(), o.calc[0].fadeOut());
            await o.calc[1].moveTo(o.calc[1].state.x, 85, { duration: 600 });
            await o.calc[2].write({ duration: 1100 });
            await o.calc[3].write({ duration: 1100 });
            await o.calc[4].write({ duration: 900 });
            await o.sp.orbit(45, 4000);
          },
        },
      ],
    },

    // 9
    {
      id: 'mistake-sin',
      title: 'The trap: losing sin φ',
      scene(s) {
        const sp = s.space3d({ x: 700, y: 300, size: 560, range: [[-2.8, 2.8], [-2, 2], [-2, 2]], ticks: 0, visible: false });
        const S = sp.parametric(P.sphere({ r: 1.6 }), { color: C.blue, opacity: 0.25, mesh: false, res: [32, 18], visible: false });
        const rings = [1, 2, 3, 4, 5, 6, 7].map((k) => S.isoCurve('v', (k * PI) / 8, { color: C.green, width: 3, visible: false }));
        const polar = S.patch(0.5, 1.1, 0.08, 0.38, { color: C.yellow, visible: false });
        const equator = S.patch(0.5, 1.1, 1.42, 1.72, { color: C.yellow, visible: false });
        const wrong = s.tex('\\int_0^{2\\pi}\\!\\int_0^{\\pi}\\!\\int_0^R \\rho^2\\,d\\rho\\,d\\varphi\\,d\\theta', { ...L, y: 80, size: 32, color: C.yellow, visible: false });
        const wrong2 = s.tex('= 2\\pi\\cdot\\pi\\cdot\\frac{R^3}{3}', { ...L, y: 168, size: 32, color: C.yellow, visible: false });
        const wrongV = s.tex(`= \\frac{2\\pi^2}{3}R^3 \\approx ${dec(NOSIN)}\\,R^3`, { ...L, y: 254, size: 32, color: C.yellow, visible: false });
        const right = s.tex(`\\frac{4}{3}\\pi R^3 \\approx ${dec((4 / 3) * PI)}\\,R^3`, { ...L, y: 336, size: 34, color: C.green, visible: false });
        const stamp = s.stamp(`${NOSIN_PCT}% too big`, { x: 200, y: 424, color: 'yellow', size: 30, rotate: -6 });
        const note = s.text('Same dφ, dθ: sin φ shrinks the patch at the pole.', { ...L, y: 515, size: 30, width: 420, visible: false });
        return { sp, S, rings, polar, equator, wrong, wrong2, wrongV, right, stamp, note };
      },
      steps: [
        {
          say: 'Here\'s the trap: drop the sine. The ball\'s volume comes out $\\frac{2\\pi^2}{3}R^3${two pi squared over three, R cubed}, about six point five eight R cubed instead of four point one nine. Fifty-seven percent too big.',
          hold: 2500,
          do: async (s, o) => {
            await o.wrong.write({ duration: 1300 });
            await o.wrong2.write({ duration: 700 });
            await o.wrongV.write();
            await o.right.write();
            await o.stamp.slam();
          },
        },
        {
          say: 'The sine is the shrinking of the latitude circles near the poles. Both yellow patches have the same $d\\varphi${d phi} and $d\\theta${d theta}, but the one at the pole is tiny. Without the sine, it would count as much as the one at the equator.',
          do: async (s, o) => {
            await o.sp.draw();
            await o.S.grow({ along: 'v', duration: 1000 });
            await s.stagger(o.rings.map((r) => () => r.draw({ duration: 500 })), 150);
            await s.all(o.polar.fadeIn({ shift: [0, 0] }), o.equator.fadeIn({ shift: [0, 0] }));
            await o.note.fadeIn();
            await s.strike(o.wrong, { color: 'red' });
          },
        },
      ],
    },

    // 10
    {
      id: 'try-which-coords',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. A sphere and a cylinder: which coordinates make this easy?',
      prompt: 'Find the volume of the solid in the first octant inside the sphere $x^2 + y^2 + z^2 = 4$ and outside the cylinder $x^2 + y^2 = 1$. Pick the coordinates that make it easy. Exact value (`sqrt`, `pi` work).',
      figure(s) {
        const sp = s.space3d({ x: 480, y: 345, size: 380, range: [[0, 2.2], [0, 2.2], [0, 2.2]], ticks: 1, yaw: -45, pitch: 22 });
        sp.parametric(P.sphere({ r: 2, theta: [0, HALF], phi: [0, HALF] }), { color: C.blue, opacity: 0.4, mesh: [6, 6], res: [20, 16] });
        sp.parametric(P.cylinder({ r: 1, h: [0, Math.sqrt(3)], theta: [0, HALF] }), { color: C.red, opacity: 0.6, mesh: [6, 4] });
        s.tex('\\col{red}{x^2 + y^2 = 1}', { x: 50, y: 55, size: 40, anchor: [0, 0.5] });
        s.tex('\\col{blue}{x^2 + y^2 + z^2 = 4}', { x: 910, y: 55, size: 40, anchor: [1, 0.5] });
      },
      answer: { type: 'number', value: WC_KEY },
      hint: 'The cylinder is $r = 1$ (in cylindrical coordinates $r = \\sqrt{x^2 + y^2}$ and $dV = r\\,dz\\,dr\\,d\\theta$): sticks from $z = 0$ up to the sphere. $V = \\int_0^{\\pi/2}\\!\\int_1^2 \\sqrt{4 - r^2}\\,r\\,dr\\,d\\theta$.',
      solution: [
        'The boundary "outside $x^2 + y^2 = 1$" is $r \\ge 1$ ($r$: the distance to the $z$-axis): cylindrical coordinates. In the first octant $0 \\le \\theta \\le \\frac{\\pi}{2}$, and each stick runs from $z = 0$ up to the sphere, $z = \\sqrt{4 - r^2}$, for $1 \\le r \\le 2$ (the sphere meets the floor at $r = 2$).',
        '$$V = \\int_0^{\\pi/2}\\!\\int_1^2\\!\\int_0^{\\sqrt{4 - r^2}} r\\,dz\\,dr\\,d\\theta = \\int_0^{\\pi/2}\\!\\int_1^2 \\sqrt{4 - r^2}\\;r\\,dr\\,d\\theta.$$',
        'Inner integral, with $u = 4 - r^2$, $du = -2r\\,dr$: $$\\int_1^2 \\sqrt{4 - r^2}\\;r\\,dr = \\Big[-\\frac{1}{3}(4 - r^2)^{3/2}\\Big]_1^2 = 0 - \\Big(-\\frac{1}{3}\\cdot 3^{3/2}\\Big) = \\sqrt{3}.$$ Then $V = \\int_0^{\\pi/2} \\sqrt{3}\\,d\\theta = \\frac{\\sqrt{3}\\,\\pi}{2}$.',
        `Check in spherical (the hard way): outside the cylinder means $\\rho\\sin\\varphi \\ge 1$, so $\\frac{1}{\\sin\\varphi} \\le \\rho \\le 2$, and that range is nonempty only for $\\sin\\varphi \\ge \\frac{1}{2}$, i.e. $\\frac{\\pi}{6} \\le \\varphi \\le \\frac{\\pi}{2}$: $$V = \\int_0^{\\pi/2}\\!\\int_{\\pi/6}^{\\pi/2}\\!\\int_{1/\\sin\\varphi}^{2} \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta \\approx ${dec(WC_SPH)}.$$ A sphere in the problem doesn't make spherical the best choice.`,
      ],
    },

    // 11
    {
      id: 'wo-spherical',
      kind: 'workout',
      title: 'Work it out',
      say: 'A workout. Describe the solid in spherical coordinates, then let the integral split.',
      ...WO_SPH,
      generate(rand) {
        const t = rand.pick(ST_KEYS);
        const a = rand.pick([0, 0, 1]);
        const R = rand.pick(a === 0 ? [1, 2, 3] : [2, 3]);
        return sphItem({ t, R, a, beta: rand.pick(ST[t].betas) });
      },
    },

    // 12
    {
      id: 'cp-spherical',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: where does each factor of $\\rho^2\\sin\\varphi${rho squared sine phi} come from?',
      prompt: 'Explain each factor in $dV = \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta$.',
      points: [
        '$d\\rho$ is the radial edge of the small spherical box',
        '$\\rho\\,d\\varphi$ is an arc of a circle of radius $\\rho$ (a meridian) through angle $d\\varphi$',
        '$\\rho\\sin\\varphi\\,d\\theta$ is an arc of the latitude circle, whose radius is the distance to the $z$-axis, $\\rho\\sin\\varphi$',
        'The volume of the small box is approximately the product of the three edges: $\\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta$',
      ],
    },

    // 13
    {
      id: 'summary-sph-int',
      title: 'What you have now',
      scene(s) {
        const a = s.space3d({ x: 215, y: 250, size: 210, range: [[0, 2.4], [0, 2.4], [0, 2.4]], axes: false, visible: false });
        const wedge = a.sphWedge({ rho: 1.2, theta: 0.2, phi: 0.5, drho: 0.9, dtheta: 0.9, dphi: 0.6, color: C.yellow, labels: ['d\\rho', '\\rho\\,d\\varphi', '\\rho\\sin\\varphi\\,d\\theta'], visible: false });
        const b = icSpace(s, { x: 430, y: 250, size: 230, ticks: 0, visible: false });
        const cone = b.parametric(P.coneAngle({ phi: IC_PHI, rho: 1.3 }), { color: C.red, opacity: 0.2, mesh: false, visible: false });
        const E = icSolid(b, { visible: false });
        const caps = [
          ['\\rho^2\\sin\\varphi', 215, 440, 34],
          ['\\text{cones: }\\varphi \\le \\varphi_0', 430, 425, 30],
          ['\\text{spheres: }\\rho \\le R', 430, 475, 30],
        ].map(([t, x, y, size]) => s.tex(t, { x, y, size, visible: false }));
        const guide = [
          ['planes: Cartesian', C.ink],
          ['cylinders: cylindrical', C.ink],
          ['spheres, cones: spherical', C.ink],
        ].map(([t, color], i) => s.text(t, { x: 565, y: 175 + 70 * i, size: 30, color, anchor: [0, 0.5], visible: false }));
        const next = s.text('Next: review, then surfaces', { x: 480, y: 525, size: 32, color: C.muted, visible: false });
        return { a, wedge, b, cone, E, caps, guide, next };
      },
      steps: [
        {
          say: 'The spherical volume element is $\\rho^2\\sin\\varphi${rho squared sine phi} times $d\\rho\\,d\\varphi\\,d\\theta${d rho d phi d theta}: three edges of a small box, multiplied.',
          do: async (s, o) => {
            await o.a.fadeIn({ shift: [0, 0] });
            await s.all(o.wedge.draw(), o.caps[0].write());
          },
        },
        {
          say: 'Cones about the z-axis become limits on phi, and spheres about the origin become limits on rho.',
          do: async (s, o) => {
            await o.b.draw();
            await s.all(o.cone.grow(), o.E.draw({ delay: 300 }), o.caps[1].write(), o.caps[2].write({ delay: 300 }));
          },
        },
        {
          say: 'Pick coordinates by the boundaries, not by the first sphere you see. Next: a review of this unit, and then integrals over surfaces.',
          do: async (s, o) => {
            await s.stagger(o.guide.map((g) => () => g.fadeIn()), 500);
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
