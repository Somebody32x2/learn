/**
 * Lecture 27 · Integrals in polar and cylindrical coordinates (Workbook 4.5). Design: calc3/PLAN.md § 27.
 * Every value on stage and every answer key is computed below with core/calc.js (integrate, integrate2, integrate3,
 * jacobian, bisect) and checked against the closed forms the narration speaks; a mismatch throws when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { integrate, integrate2, integrate3, jacobian, bisect, texNum } from '../../lectern/src/core/calc.js';
import { compile } from '../../lectern/src/core/expr.js';
import { P } from '../../lectern/src/viz/surface.js';

// ---------------------------------------------------------------- checks

const TAU = 2 * Math.PI;
const PI = Math.PI;
const HALF = Math.PI / 2;
const close = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
function assert(ok, what) {
  if (!ok) throw new Error(`polar-cyl-integrals: ${what}`);
}
/** An exact answer string (what a learner types), checked against the computed value. */
function keyed(text, value, what, tol) {
  const v = compile(text)();
  assert(close(v, value, tol), `${what}: ${text} = ${v}, computed ${value}`);
  return text;
}
const sq = (x) => Math.sqrt(Math.max(0, x));
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** [p, q] when x = p/q with q ≤ 64, else null. */
function rat(x) {
  for (let q = 1; q <= 64; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-9 * Math.max(1, Math.abs(x))) return [p, q];
  }
  return null;
}
/** A computed rational (or rational multiple of π) as typed text: '4/3', '15pi/8', 'pi'. */
function exactText(x) {
  const r = rat(x);
  if (r) return r[1] === 1 ? String(r[0]) : `${r[0]}/${r[1]}`;
  const s = rat(x / PI);
  if (s) return `${s[0] === 1 ? '' : s[0] === -1 ? '-' : s[0]}pi${s[1] === 1 ? '' : `/${s[1]}`}`;
  throw new Error(`polar-cyl-integrals: ${x} is not a simple exact number`);
}
/** Inline TeX (scratch lines render in text style) with full-size fractions. */
const dfrac = (tex) => tex.replaceAll('\\frac', '\\dfrac');
/** 2 significant decimals for "≈" on stage. */
const approx = (x) => x.toFixed(2);
/** 4 significant digits for a numeric check (0 when it is round-off). */
const dec = (x) => (Math.abs(x) < 1e-9 ? '0' : String(Number(x.toPrecision(4))));

/** ∫_a^b ∫_{r0(θ)}^{r1(θ)} f(r cos θ, r sin θ) r dr dθ (the origin itself is nudged off r = 0, where 1/r · r is 0/0). */
const polar2 = (f, a, b, r0, r1) => integrate2((t, r) => ((rr) => f(rr * Math.cos(t), rr * Math.sin(t)) * rr)(r || 1e-15), a, b, r0, r1);
/** ∫∫∫ f r dz dr dθ with z between z0(θ, r) and z1(θ, r). */
const cyl3 = (f, a, b, r0, r1, z0, z1) => integrate3((t, r, z) => f(r * Math.cos(t), r * Math.sin(t), z) * r, a, b, r0, r1, z0, z1, { tol: 1e-8 });

// ---------------------------------------------------------------- data

/** Beat 1: the Jacobian of (r, θ) ↦ (r cos θ, r sin θ) is r. */
const TPOL = (r, t) => [r * Math.cos(t), r * Math.sin(t)];
for (const [r, t] of [[0.5, 0.3], [1.7, 2.1], [3, -1]]) {
  const J = jacobian(TPOL, [r, t]);
  assert(close(J[0][0] * J[1][1] - J[0][1] * J[1][0], r, 1e-6), 'polar Jacobian is r');
}
/** The exact tile area ½((r + dr)² − r²)dθ = (r + dr/2) dr dθ. */
{
  const [r, dr, dt] = [1.3, 0.4, 0.3];
  const exact = polar2(() => 1, 0, dt, r, r + dr);
  assert(close(exact, (r + dr / 2) * dr * dt), 'tile area');
}
const TILE = { at0: [0.8, PI / 6], at1: [2.2, PI / 6], dr: 0.4, dtheta: PI / 10 };

/** Beats 2, 3: f = x² + y². */
const R2 = (x, y) => x * x + y * y;
const DISK = { theta: [0, TAU], r: [0, 2], tex: { hi: 'r = 2' } };
const DISK_V = polar2(R2, 0, TAU, 0, 2);
keyed('8pi', DISK_V, 'disk');
assert(close(integrate((r) => r ** 3, 0, 2), 4), 'disk inner integral');
assert(close(integrate2(R2, -2, 2, (x) => -sq(4 - x * x), (x) => sq(4 - x * x)), DISK_V, 1e-5), 'disk in Cartesian');
/** The scratch lines: [r⁴/4]₀² = 2⁴/4 − 0 = 4 for every θ. */
const DISK_TOP = 2 ** 4;
assert(close(DISK_TOP / 4, DISK_V / TAU), 'disk: 16/4 per radian');

const QA = { theta: [0, HALF], r: [1, 2], tex: { lo: 'r = 1', hi: 'r = 2' } };
const QA_V = polar2(R2, 0, HALF, 1, 2);
const QA_WRONG = integrate2((t, r) => R2(r, 0), 0, HALF, 1, 2); // the same without the r
keyed('15pi/8', QA_V, 'quarter annulus');
keyed('7pi/6', QA_WRONG, 'quarter annulus without r');
/** The stage lines: [r⁴/4]₁² = (16 − 1)/4 with the r, [r³/3]₁² = (8 − 1)/3 without it, each times π/2. */
const QA_IN = { hi: 2 ** 4, lo: 1 ** 4, n: 4, v: (2 ** 4 - 1) / 4 };
const QA_WIN = { hi: 2 ** 3, lo: 1 ** 3, n: 3, v: (2 ** 3 - 1) / 3 };
assert(close(HALF * QA_IN.v, QA_V) && close(HALF * QA_WIN.v, QA_WRONG), 'quarter annulus stage lines');
assert(QA_IN.hi - QA_IN.lo === 15 && QA_WIN.hi - QA_WIN.lo === 7, 'quarter annulus numerators 15 and 7');
const QA_LOW = Math.round(100 * (1 - QA_WRONG / QA_V));
assert(QA_LOW === 38, 'the narration says thirty-eight percent low');
assert(approx(QA_V) === '5.89' && approx(QA_WRONG) === '3.67', 'the narration reads 5.89 and 3.67');

/** Beat 4: the Gaussian over the disk of radius 2. */
const GAUSS = (x, y) => Math.exp(-(x * x + y * y));
const GAUSS_V = polar2(GAUSS, 0, TAU, 0, 2);
const GAUSS_KEY = keyed('pi(1 - e^(-4))', GAUSS_V, 'gaussian');

/** Beats 5, 10: the upper half of (x − 1)² + y² = 1, i.e. r ≤ 2 cos θ, 0 ≤ θ ≤ π/2. */
const OC_TOP = (x) => sq(2 * x - x * x);
const OC_I = { x: [0, 2], y: [0, OC_TOP], tex: { a: '0', b: '2', hi: 'y = \\sqrt{2x - x^2}' } };
const OC_P = { theta: [0, HALF], r: [0, (t) => 2 * Math.cos(t)], tex: { hi: 'r = 2\\cos\\theta' } };
for (const [x, y] of [[0.3, 0.2], [1.2, 0.9], [1.9, 0.1], [0.5, 0.9], [1.5, 0.9]]) {
  const inI = y <= OC_TOP(x), inP = Math.hypot(x, y) <= 2 * Math.cos(Math.atan2(y, x));
  assert(inI === inP, `off-center region at (${x}, ${y})`);
}
const INV_R = (x, y) => 1 / Math.hypot(x, y);
const OC_V = polar2(INV_R, 0, HALF, 0, (t) => 2 * Math.cos(t));
keyed('2', OC_V, 'off-center');
assert(close(integrate2(INV_R, 0, 2, 0, OC_TOP, { tol: 1e-7 }), OC_V, 1e-3), 'off-center in Cartesian');
const OC_WRONG = polar2(INV_R, 0, TAU, 0, 2);
keyed('4pi', OC_WRONG, 'off-center with default limits');
const OC_WRONG_SPEC = { theta: [0, TAU], r: [0, 2] };
/** The stage lines: [r]₀^{2cos θ} = 2 cos θ, [2 sin θ]₀^{π/2} = 2; the default limits give ∫₀^{2π} 2 dθ = 4π. */
assert(close(integrate((t) => 2 * Math.cos(t), 0, HALF), OC_V, 1e-6) && close(2 * Math.sin(HALF) - 2 * Math.sin(0), 2), 'off-center stage lines');
assert(close(TAU * 2, OC_WRONG, 1e-6), 'default limits: 2π · 2');

/** Beat 6: the upper half of the unit disk; θ ends at the angle of (−1, 0). */
const FILL_THETA = Math.atan2(0, -1);
keyed('pi', FILL_THETA, 'fill θ limit');
assert(close(polar2(() => 1, 0, FILL_THETA, 0, 1), integrate2(() => 1, -1, 1, 0, (x) => sq(1 - x * x)), 1e-6), 'fill: both descriptions have the same area');

/** Beats 7, 8: between the bowl z = r² and the dome z = 2 − r². */
const BOWL = (x, y) => x * x + y * y;
const DOME = (x, y) => 2 - x * x - y * y;
const MEET = bisect((r) => DOME(r, 0) - BOWL(r, 0), 0, 2); // 1
const MEET_Z = BOWL(MEET, 0); // 1
const LENS_DOM = { disk: MEET };
const LENS_V = cyl3(() => 1, 0, TAU, 0, MEET, (t, r) => r * r, (t, r) => 2 - r * r);
keyed('pi', LENS_V, 'lens volume');
const LENS2 = (x, y) => (x * x + y * y) ** 1.5;
const LENS2_V = cyl3(LENS2, 0, TAU, 0, MEET, (t, r) => r * r, (t, r) => 2 - r * r);
const [LENS2_P, LENS2_Q] = rat(LENS2_V / PI); // 8, 35 (texNum stops at denominators of 24)
keyed(`${LENS2_P}pi/${LENS2_Q}`, LENS2_V, 'lens with (x² + y²)^{3/2}');
assert(LENS2_P === 8 && LENS2_Q === 35, 'the narration says eight pi over thirty-five');
assert(close(LENS2_V, TAU * (2 / 5 - 2 / 7)), 'the scratch line 2π(2/5 − 2/7)');
/** Beat 7: ∫_{r²}^{2−r²} r dz = 2r − 2r³, then [r² − r⁴/2]₀¹ = 1/2, times 2π. Beat 8: [2r⁵/5 − 2r⁷/7]₀¹ = 4/35. */
assert(close(MEET, 1) && close(MEET_Z, 1), 'the bowl and the dome meet at r = 1, height 1');
assert(close(integrate((r) => 2 * r - 2 * r ** 3, 0, 1), 1 / 2) && close(TAU / 2, LENS_V), 'lens volume stage lines');
assert(close(integrate((r) => r ** 4 * (2 - 2 * r * r), 0, 1), 4 / 35) && close(2 / 5 - 2 / 7, 4 / 35) && close(TAU * 4 / 35, LENS2_V), 'lens r⁴ stage lines');

/** Beat 9: inside x² + y² + z² = 16, outside x² + y² = 4. */
const SC_V = polar2((x, y) => 2 * sq(16 - x * x - y * y), 0, TAU, 2, 4);
const SC_KEY = keyed('32sqrt(3)pi', SC_V, 'sphere minus cylinder', 1e-6);
/** The solution's lines: u = 16 − r² runs 12 → 0, and ⅔ · 12^{3/2} = ⅔ · 24√3 = 16√3. */
assert(close(12 ** 1.5, 24 * Math.sqrt(3)) && close((2 / 3) * 24 * Math.sqrt(3), 16 * Math.sqrt(3)) && close(TAU * 16 * Math.sqrt(3), SC_V, 1e-6), 'sphere minus cylinder lines');
/** The figure: the sphere with the quarter facing the camera peeled away, and the cylinder up to where it meets it. */
const SC_ZTOP = Math.sqrt(16 - 4);
const P_SPHERE4 = P.sphere({ r: 4, theta: [HALF, TAU] });
const P_CYL2 = P.cylinder({ r: 2, h: [-SC_ZTOP, SC_ZTOP] });

// ---------------------------------------------------------------- workout: polar integrals with clean answers

/**
 * Integrands r^m · g(θ) (or the Gaussian) over a disk/annulus a ≤ r ≤ b, first all the way around, then over a
 * sector 0 ≤ θ ≤ β. The limits are constants, so each answer is (∫ g dθ)(∫ r^{m+1} dr), built exactly here and
 * checked against polar2 of the Cartesian integrand.
 */
const G = {
  1: { tex: '', anti: '\\theta', int: (b) => ({ c: b / PI, pi: true }) },
  cs: { tex: '\\cos\\theta\\sin\\theta', anti: '\\frac{\\sin^2\\theta}{2}', int: (b) => ({ c: Math.sin(b) ** 2 / 2, pi: false }) },
  s: { tex: '\\sin\\theta', anti: '-\\cos\\theta', int: (b) => ({ c: 1 - Math.cos(b), pi: false }) },
};
const PT = {
  xy: { tex: 'xy', polar: 'r^2\\cos\\theta\\sin\\theta', f: (x, y) => x * y, m: 2, g: 'cs', sectors: [HALF] },
  r2: { tex: '(x^2 + y^2)', polar: 'r^2', f: R2, m: 2, g: '1', sectors: [HALF, PI] },
  r4: { tex: '(x^2 + y^2)^2', polar: 'r^4', f: (x, y) => R2(x, y) ** 2, m: 4, g: '1', sectors: [HALF, PI] },
  y: { tex: 'y', polar: 'r\\sin\\theta', f: (x, y) => y, m: 1, g: 's', sectors: [HALF, PI] },
  gauss: { tex: 'e^{-(x^2 + y^2)}', polar: 'e^{-r^2}', f: GAUSS, m: null, g: '1', sectors: [HALF, PI] },
};
const PT_KEYS = Object.keys(PT);

/** ∫_a^b r^{m+1} dr exactly: { k (rational factor), E: { text, tex } | null (the Gaussian's bracket), anti (TeX) }. */
function radial(T, a, b) {
  if (T.m !== null) return { k: (b ** (T.m + 2) - a ** (T.m + 2)) / (T.m + 2), E: null, tex: `r^{${T.m + 1}}`, anti: `\\frac{r^{${T.m + 2}}}{${T.m + 2}}` };
  const B = b * b;
  const E = a === 0 ? { text: `(1 - e^(-${B}))`, tex: `1 - e^{-${B}}` } : { text: `(e^(-${a * a}) - e^(-${B}))`, tex: `e^{-${a * a}} - e^{-${B}}` };
  return { k: 1 / 2, E, tex: 'r\\,e^{-r^2}', anti: '-\\frac{1}{2}e^{-r^2}' };
}
/** coefficient k (rational) · [π] · [E] as typed text and TeX. */
function product(k, pi, E) {
  if (Math.abs(k) < 1e-12) return { text: '0', tex: '0' };
  const [p, q] = rat(k) ?? (() => { throw new Error(`polar-cyl-integrals: ${k} is not rational`); })();
  const sym = `${pi ? 'pi' : ''}${E ? E.text : ''}`;
  const text = `${p === 1 && sym ? '' : p}${sym}${q === 1 ? '' : `/${q}`}`;
  const head = pi ? texNum(k * PI) : texNum(k);
  const tex = E ? `${head === '1' ? '' : head}\\left(${E.tex}\\right)` : head;
  return { text, tex };
}

function polarItem({ t, a, b, beta }) {
  const T = PT[t];
  const rad = radial(T, a, b);
  const g = G[T.g];
  const region = a === 0 ? (b === 1 ? 'the unit disk $x^2 + y^2 \\le 1$' : `the disk $x^2 + y^2 \\le ${b * b}$`) : `the annulus $${a * a} \\le x^2 + y^2 \\le ${b * b}$`;
  const sector = beta === HALF ? 'the part of it in the first quadrant' : 'the part of it with $y \\ge 0$';
  const parts = [TAU, beta].map((B, i) => {
    const th = g.int(B);
    const ans = product(th.c * rad.k, th.pi, rad.E);
    const thTex = th.pi ? texNum(th.c * PI) : texNum(th.c);
    const value = polar2(T.f, 0, B, a, b);
    keyed(ans.text, value, `wo-polar ${t} ${a} ${b} ${i}`, 1e-6);
    return { B, ans, thTex, value };
  });
  const radTex = rad.E ? `\\frac{1}{2}\\left(${rad.E.tex}\\right)` : texNum(rad.k);
  const dth = (B) => `\\int_0^{${texNum(B)}} ${g.tex || '1'}\\,d\\theta`;
  const line = ({ B, ans, thTex }) =>
    `$$\\begin{aligned}&\\int_0^{${texNum(B)}}\\!\\int_{${a}}^{${b}} ${T.polar}\\cdot r\\,dr\\,d\\theta\\\\ &= \\Big(${dth(B)}\\Big)\\Big(\\int_{${a}}^{${b}} ${rad.tex}\\,dr\\Big)\\\\ &= \\Big[${g.anti}\\Big]_0^{${texNum(B)}}\\cdot\\Big[${rad.anti}\\Big]_{${a}}^{${b}}\\\\ &= ${thTex}\\cdot ${radTex} = ${ans.tex}.\\end{aligned}$$`;
  return {
    prompt: `Evaluate $\\iint_R ${T.tex}\\,dA$ over ${region}, then over ${sector}. Enter the two values in that order (exact values: \`pi\`, \`e\` and fractions all work).`,
    answer: { type: 'vector', value: parts.map((p) => p.ans.text) },
    hints: [
      `In polar, $${T.tex} = ${T.polar}$ and $dA = r\\,dr\\,d\\theta$. The region is $${a} \\le r \\le ${b}$; the first time $0 \\le \\theta \\le 2\\pi$, then $0 \\le \\theta \\le ${texNum(beta)}$.`,
      `Every limit is a constant, so the double integral splits into a $\\theta$-integral times an $r$-integral: $\\int_{${a}}^{${b}} ${rad.tex}\\,dr = ${radTex}$.`,
    ],
    solution: [
      `Polar form: with $x = r\\cos\\theta$ and $y = r\\sin\\theta$, $${T.tex} = ${T.polar}$, and $dA = r\\,dr\\,d\\theta$. The region is $${a} \\le r \\le ${b}$, all the way around for the first integral, $0 \\le \\theta \\le ${texNum(beta)}$ for the second.`,
      `All the way around: ${line(parts[0])}`,
      `Over the sector: ${line(parts[1])}`,
      `Check: computed numerically, the two integrals are $\\approx ${dec(parts[0].value)}$ and $\\approx ${dec(parts[1].value)}$.${T.g !== '1' ? ' (A zero over the full circle is symmetry: the positive and negative parts of the integrand cancel.)' : ''}`,
    ],
  };
}
const WO_POLAR = polarItem({ t: 'xy', a: 0, b: 1, beta: HALF });
assert(WO_POLAR.answer.value.join('|') === '0|1/8', 'wo-polar is PLAN\'s ⟨0, 1/8⟩');
assert(close(integrate((r) => 2 * sq(16 - r * r) * r, 2, 4), 16 * Math.sqrt(3)), 'sphere minus cylinder inner integral 16√3');
assert(OC_WRONG / OC_V > 6 && OC_WRONG / OC_V < 7, 'the narration says more than six times too big');

// ---------------------------------------------------------------- scene helpers

const L = { x: 45, anchor: [0, 0.5] }; // left column, anchored at its left edge
/** The first-quadrant plane under the polar tile (beats 1, 13). */
const tilePlane = (s, o) => s.plane({ range: [-0.35, 3.1, -0.35, 3.1], grid: false, labels: false, names: ['x', 'y'], ...o });
/** The plane of the circle through the origin (beats 5, 13). */
const ocPlane = (s, o) => s.plane({ range: [-0.5, 2.5, -0.6, 1.6], grid: false, labels: false, names: ['x', 'y'], ...o });
/** The lens between the bowl and the dome (beats 7, 8, 13). */
const lensSpace = (s, o) => s.space3d({ range: [[-1.5, 1.5], [-1.5, 1.5], [0, 2.3]], floor: true, ...o });
const lensSolid = (sp, o) => sp.solid({ domain: LENS_DOM, top: DOME, bottom: BOWL, walls: false, color: C.blue, opacity: 0.5, res: 24, ...o });
const STICK = [0.55, -0.25];

// ---------------------------------------------------------------- the lecture

export default {
  id: 'polar-cyl-integrals',
  title: 'Integrals in polar and cylindrical coordinates',
  goals: [
    'Explain $dA = r\\,dr\\,d\\theta$ from the polar tile and as the Jacobian of $x = r\\cos\\theta$, $y = r\\sin\\theta$',
    'Describe disks, annuli, sectors and circles through the origin ($r \\le 2\\cos\\theta$) in polar, including regions given by Cartesian limits',
    'Convert and evaluate double integrals in polar coordinates',
    'Set up triple integrals over solids with circular symmetry in cylindrical coordinates, $dV = r\\,dz\\,dr\\,d\\theta$',
  ],
  beats: [
    // 1
    {
      id: 'polar-tile',
      title: 'Why the extra r',
      scene(s) {
        const p = tilePlane(s, { x: 722, y: 300, width: 396, visible: false });
        const grid = p.polarGrid({ rMax: 3, rStep: 0.5, thetaStep: PI / 12, visible: false });
        const ghost = p.polarTile(TILE.at0, { dr: TILE.dr, dtheta: TILE.dtheta, color: C.muted, labels: false, visible: false });
        const tile = p.polarTile(TILE.at0, { dr: TILE.dr, dtheta: TILE.dtheta, visible: false });
        const sides = s.tex('\\text{sides: } \\col{orange}{dr} \\text{ and } \\col{orange}{r\\,d\\theta}', { ...L, y: 80, size: 36, visible: false });
        // the tile is a sector of radius r + dr minus a sector of radius r (a sector's area is ½ R² · angle)
        const ex1 = s.tex('\\Delta A = \\frac{1}{2}(r + dr)^2\\,d\\theta - \\frac{1}{2}r^2\\,d\\theta', { ...L, y: 165, size: 30, visible: false });
        const ex2 = s.tex('= \\frac{1}{2}\\big(2r\\,dr + dr^2\\big)\\,d\\theta', { ...L, y: 250, size: 30, visible: false });
        const ex3 = s.tex('= \\Big(r + \\frac{dr}{2}\\Big)\\,dr\\,d\\theta', { ...L, y: 335, size: 30, visible: false });
        const dA = s.tex('dA = \\part{r}{\\col{green}{r}}\\,dr\\,d\\theta', { ...L, y: 425, size: 44, visible: false });
        const card = s.defCard({
          kind: 'theorem',
          title: 'The Jacobian',
          x: 250,
          y: 200,
          tex: '{\\displaystyle\\begin{aligned}&\\begin{vmatrix}\\cos\\theta & -r\\sin\\theta\\\\ \\sin\\theta & r\\cos\\theta\\end{vmatrix}\\\\ &= r\\cos^2\\theta + r\\sin^2\\theta = \\part{r}{r}\\end{aligned}}',
          visible: false,
        });
        const jac = s.text('from change of variables: $dA = \\lvert\\partial(x,y)/\\partial(r,\\theta)\\rvert\\,dr\\,d\\theta$', { ...L, y: 510, size: 28, width: 460, align: 'left', color: C.muted, visible: false });
        return { p, grid, ghost, tile, sides, ex1, ex2, ex3, dA, card, jac };
      },
      steps: [
        {
          say: 'In polar coordinates the natural pieces are bits of rings. One tile runs between two circles and two rays. Along the ray its side is $dr${d r}. Along the circle it\'s an arc of radius $r${r}, so its length is $r\\,d\\theta${r d theta}.',
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            await o.grid.draw({ duration: 900 });
            await o.tile.grow();
            await o.sides.write();
          },
        },
        {
          say: 'Slide it outward, with the same $dr${d r} and the same $d\\theta${d theta}, and it gets bigger: the arc grows in proportion to $r${r}.',
          do: async (s, o) => {
            await o.ghost.fadeIn({ shift: [0, 0], duration: 300 });
            await o.tile.moveTo(TILE.at1, { duration: 2000 });
          },
        },
        {
          say: 'Its exact area is a big sector minus a small one, and a sector\'s area is half its radius squared times its angle. Subtract and expand: $\\frac{1}{2}\\left(2r\\,dr + dr^2\\right)d\\theta${one half of two r d r plus d r squared, times d theta}, which is $\\left(r + \\frac{dr}{2}\\right)dr\\,d\\theta${r plus half of d r, times d r d theta}.',
          hold: 2500,
          do: async (s, o) => {
            await o.ex1.write();
            await o.ex2.write();
            await o.ex3.write();
          },
        },
        {
          say: 'For a thin tile, half of $dr${d r} is nothing next to $r${r}, so $dA = r\\,dr\\,d\\theta${d A equals r d r d theta}.',
          do: async (s, o) => {
            await o.dA.write();
          },
        },
        {
          say: 'The Jacobian agrees. For $x = r\\cos\\theta${x equals r cos theta} and $y = r\\sin\\theta${y equals r sine theta}, the determinant is $r\\cos^2\\theta + r\\sin^2\\theta${r cos squared theta plus r sine squared theta}, which is just $r${r}. Either way, $dA = r\\,dr\\,d\\theta${d A equals r d r d theta}.',
          hold: 3000,
          do: async (s, o) => {
            await s.all(o.sides.fadeOut(), o.ex1.fadeOut(), o.ex2.fadeOut(), o.ex3.fadeOut());
            await s.all(o.card.reveal(), o.jac.fadeIn());
            await s.all(s.ring([o.card, 'r'], { color: 'green' }), s.ring([o.dA, 'r'], { color: 'green' }));
          },
        },
      ],
    },

    // 2
    {
      id: 'disk-example',
      title: 'Over a disk',
      scene(s) {
        const p = s.plane({ x: 715, y: 285, width: 400, range: [-2.6, 2.6, -2.6, 2.6], grid: false, labels: false, names: ['x', 'y'], visible: false });
        const grid = p.polarGrid({ rMax: 2.5, rStep: 0.5, thetaStep: PI / 6, visible: false });
        const R = p.region(DISK, { visible: false });
        const st = R.strip(PI / 4, { visible: false, labelSize: 30 });
        const cells = p.riemann(DISK, { n: [4, 12], f: R2, readout: { x: 715, y: 532, tex: (v) => `\\sum f\\,\\Delta A \\approx ${approx(v)}` }, visible: false });
        const pad = s.scratch({ x: 40, y: 40, w: 440, h: 520, title: '$x^2 + y^2 = r^2$, $dA = r\\,dr\\,d\\theta$', visible: false });
        return { p, grid, R, st, cells, pad };
      },
      steps: [
        {
          say: 'Integrate $x^2 + y^2${x squared plus y squared} over the disk of radius two. In polar the integrand is just $r^2${r squared}, and the disk is $r${r} from zero to two, with $\\theta${theta} all the way around.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.pad.reveal());
            await s.all(o.grid.draw({ duration: 800 }), o.R.draw());
            await o.st.draw();
            await o.st.sweep(TAU - 0.5, { duration: 2600 });
            await o.st.slideTo(PI / 4, { duration: 900 });
            await o.pad.add('\\iint_D (x^2 + y^2)\\,dA', { tex: true });
            await o.pad.add('0 \\le r \\le 2,\\ \\ 0 \\le \\theta \\le 2\\pi', { tex: true });
          },
        },
        {
          say: 'Don\'t forget the $r${r}: $r^2${r squared} from the integrand times $r${r} from $dA${d A} makes $r^3${r cubed}. The inner integral comes out to four.',
          hold: 2500,
          do: async (s, o) => {
            await o.pad.add('= \\int_0^{2\\pi}\\!\\int_0^2 r^2\\cdot\\col{yellow}{r}\\,dr\\,d\\theta', { color: 'blue', tex: true });
            await o.pad.add(dfrac('= \\int_0^{2\\pi}\\Big[\\frac{r^4}{4}\\Big]_0^2\\,d\\theta'), { color: 'blue', tex: true });
            await o.pad.add(dfrac(`= \\int_0^{2\\pi}\\Big(\\frac{${DISK_TOP}}{4} - 0\\Big)\\,d\\theta`), { color: 'blue', tex: true });
          },
        },
        {
          say: 'Theta contributes a factor of two pi: eight pi. Add up polar tiles, each weighted by $f${f}, and the sum settles toward eight pi, about twenty-five point one.',
          do: async (s, o) => {
            await o.pad.add(`= \\int_0^{2\\pi} ${texNum(DISK_V / TAU)}\\,d\\theta = 2\\pi\\cdot ${texNum(DISK_V / TAU)} = \\col{green}{${texNum(DISK_V)}}`, { tex: true });
            await s.all(o.st.fadeOut(), o.cells.draw());
            await o.cells.refine([8, 24]);
            await o.cells.refine([16, 48]);
          },
        },
      ],
    },

    // 3
    {
      id: 'quarter-annulus',
      title: 'A quarter annulus, and the missing r',
      scene(s) {
        const p = s.plane({ x: 730, y: 275, width: 380, range: [-0.35, 2.4, -0.35, 2.4], grid: false, labels: false, names: ['x', 'y'], visible: false });
        const grid = p.polarGrid({ rMax: 2.4, rStep: 0.5, thetaStep: PI / 6, visible: false });
        const R = p.region(QA, { visible: false });
        const st = R.strip(PI / 4, { visible: false, labelSize: 30, limits: false });
        const cells = p.riemann(QA, { n: [8, 8], f: R2, readout: { x: 730, y: 528, tex: (v) => `\\sum f\\,\\Delta A \\approx ${approx(v)}` }, visible: false });
        const tiles = [1.0, 1.65].map((r) => p.polarTile([r, 0.55], { dr: 0.3, dtheta: 0.3, color: C.yellow, labels: false, visible: false }));
        const desc = s.tex('1 \\le r \\le 2,\\quad 0 \\le \\theta \\le \\frac{\\pi}{2}', { ...L, y: 60, size: 34, visible: false });
        const right = s.tex('\\int_0^{\\pi/2}\\!\\int_1^2 r^2\\cdot\\col{green}{r}\\,dr\\,d\\theta', { ...L, y: 155, size: 32, visible: false });
        const right2 = s.tex('= \\int_0^{\\pi/2}\\Big[\\frac{r^4}{4}\\Big]_1^2\\,d\\theta', { ...L, y: 255, size: 32, visible: false });
        const rightV = s.tex(`= \\frac{\\pi}{2}\\cdot\\frac{${QA_IN.hi} - ${QA_IN.lo}}{${QA_IN.n}} = \\col{green}{${texNum(QA_V)}} \\approx ${approx(QA_V)}`, { ...L, y: 350, size: 32, visible: false });
        const rightS = s.tex(`\\text{with the } \\col{green}{r}\\text{:}\\ \\ \\col{green}{${texNum(QA_V)}} \\approx ${approx(QA_V)}`, { ...L, y: 150, size: 32, visible: false });
        const wrong = s.tex('\\int_0^{\\pi/2}\\!\\int_1^2 r^2\\,dr\\,d\\theta', { ...L, y: 250, size: 32, color: C.yellow, visible: false });
        const wrong2 = s.tex('= \\int_0^{\\pi/2}\\Big[\\frac{r^3}{3}\\Big]_1^2\\,d\\theta', { ...L, y: 350, size: 32, color: C.yellow, visible: false });
        const wrongV = s.tex(`= \\frac{\\pi}{2}\\cdot\\frac{${QA_WIN.hi} - ${QA_WIN.lo}}{${QA_WIN.n}} = ${texNum(QA_WRONG)} \\approx ${approx(QA_WRONG)}`, { ...L, y: 445, size: 32, color: C.yellow, visible: false });
        const stamp = s.stamp(`${QA_LOW}% low`, { x: 330, y: 528, color: 'yellow', size: 30, rotate: -6 });
        return { p, grid, R, st, cells, tiles, desc, right, right2, rightV, rightS, wrong, wrong2, wrongV, stamp };
      },
      steps: [
        {
          say: 'A quarter of a ring: between the circles $r = 1${r equals one} and $r = 2${r equals two}, in the first quadrant. That\'s painful in $x${x} and $y${y}. In polar it\'s a rectangle: $r${r} from one to two, and $\\theta${theta} from zero to pi over two.',
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            await s.all(o.grid.draw({ duration: 800 }), o.R.draw());
            await s.all(o.grid.animate({ opacity: 0.3 }), o.st.draw());
            await o.st.sweep(1.35, { duration: 1500 });
            await o.st.slideTo(PI / 4, { duration: 900 });
            await o.desc.write();
          },
        },
        {
          say: 'Integrate $x^2 + y^2${x squared plus y squared} again: $r^2${r squared}, times the $r${r} from $dA${d A}. The answer is fifteen pi over eight, about five point eight nine, and the sum over polar tiles settles right there.',
          hold: 2500,
          do: async (s, o) => {
            await s.all(o.st.fadeOut(), o.right.write());
            await o.right2.write();
            await o.rightV.write();
            await o.cells.draw();
            await o.cells.refine([16, 16]);
            await o.cells.refine([32, 32]);
          },
        },
        {
          say: 'Here\'s the trap: drop the $r${r} and you get seven pi over six, about three point six seven. That\'s thirty-eight percent low, and it looks perfectly reasonable.',
          hold: 2500,
          do: async (s, o) => {
            await s.all(o.right.fadeOut(), o.right2.fadeOut(), o.rightV.fadeOut());
            await o.rightS.fadeIn({ shift: [0, 0] });
            await o.wrong.write();
            await o.wrong2.write();
            await o.wrongV.write();
            await o.stamp.slam();
          },
        },
        {
          say: 'Without the $r${r}, a big outer tile counts no more than a small inner one.',
          do: async (s, o) => {
            await o.cells.fadeOut();
            await s.stagger(o.tiles.map((t) => () => t.grow()), 500);
            await s.strike(o.wrong, { color: 'red' });
          },
        },
      ],
    },

    // 4
    {
      id: 'try-gaussian',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. This one is impossible in $x${x} and $y${y}, and easy in polar.',
      prompt: 'Evaluate $\\iint_D e^{-(x^2+y^2)}\\,dA$, where $D$ is the disk $x^2 + y^2 \\le 4$. Give the exact value (`pi`, `e` and powers like `e^(-1)` all work).',
      figure(s) {
        const sp = s.space3d({ x: 480, y: 330, size: 520, range: [[-2.3, 2.3], [-2.3, 2.3], [0, 1.15]], aspect: [1, 1, 2.2], floor: true, ticks: 1 });
        sp.region({ disk: 2 }, { color: C.blue, opacity: 0.25 });
        sp.surface(GAUSS, { domain: { disk: 2 }, colorBy: 'height', opacity: 0.85, mesh: 8, res: 32 });
        s.tex('z = e^{-(x^2+y^2)}', { x: 60, y: 70, size: 50, color: C.blue, anchor: [0, 0.5] });
      },
      answer: { type: 'number', value: GAUSS_KEY },
      hint: 'In polar the integrand is $e^{-r^2}$, and the $r$ in $dA = r\\,dr\\,d\\theta$ makes the substitution $u = r^2$ work.',
      solution: [
        '$x^2 + y^2 = r^2$ and $dA = r\\,dr\\,d\\theta$; the disk is $0 \\le r \\le 2$, $0 \\le \\theta \\le 2\\pi$: $$\\iint_D e^{-(x^2+y^2)}\\,dA = \\int_0^{2\\pi}\\!\\int_0^2 e^{-r^2}\\,r\\,dr\\,d\\theta.$$',
        'Inner: with $u = r^2$, $du = 2r\\,dr$, so $r\\,dr = \\frac{1}{2}\\,du$, and $r = 0 \\to u = 0$, $r = 2 \\to u = 4$: $$\\int_0^2 e^{-r^2}\\,r\\,dr = \\frac{1}{2}\\int_0^4 e^{-u}\\,du = \\frac{1}{2}\\Big[-e^{-u}\\Big]_0^4 = \\frac{1}{2}\\left(1 - e^{-4}\\right).$$',
        `Outer: the inner result is a constant, so $$\\int_0^{2\\pi} \\frac{1}{2}\\left(1 - e^{-4}\\right)d\\theta = 2\\pi\\cdot\\frac{1}{2}\\left(1 - e^{-4}\\right) = \\pi\\left(1 - e^{-4}\\right) \\approx ${dec(GAUSS_V)}.$$`,
        'In Cartesian coordinates you would be stuck: $e^{-x^2}$ has no elementary antiderivative. The $r$ from $dA$ is exactly what makes the substitution possible.',
      ],
    },

    // 5
    {
      id: 'off-center',
      title: 'A circle off the origin',
      scene(s) {
        // taller than the shared plane: room above the strip for its bound label, and the whole circle below the axis
        const p = ocPlane(s, { x: 718, y: 285, width: 400, range: [-0.5, 2.5, -1.1, 1.9], visible: false });
        // the lower half breaks around the axis row, where the strip's limit labels 0 and 2 sit
        const circ = p.parametric((t) => [1 + Math.cos(t), Math.sin(t)], { t: [PI + 0.45, TAU - 0.45], color: C.muted, width: 2.5, visible: false });
        const R = p.region(OC_I, { visible: false });
        const st = R.strip(0.6, { visible: false, labelSize: 30 });
        const given = s.tex('\\int_0^2\\!\\int_0^{\\sqrt{2x - x^2}} \\frac{1}{\\sqrt{x^2 + y^2}}\\,dy\\,dx', { ...L, y: 80, size: 32, visible: false });
        const cA = s.tex('y^2 = 2x - x^2', { ...L, y: 165, size: 32, visible: false });
        const cB = s.tex('x^2 - 2x + y^2 = 0', { ...L, y: 220, size: 32, visible: false });
        const c1 = s.tex('(x - 1)^2 + y^2 = 1', { ...L, y: 275, size: 32, visible: false });
        const rem = s.tex('x = r\\cos\\theta,\\ \\ x^2 + y^2 = r^2', { ...L, y: 220, size: 28, color: C.muted, visible: false });
        const c2 = s.tex('x^2 + y^2 = 2x \\;\\Rightarrow\\; r^2 = 2r\\cos\\theta', { ...L, y: 270, size: 30, visible: false });
        const c3 = s.tex('\\col{red}{r = 2\\cos\\theta},\\quad 0 \\le \\theta \\le \\frac{\\pi}{2}', { ...L, y: 340, size: 32, visible: false });
        const rem2 = s.tex('\\frac{1}{\\sqrt{x^2 + y^2}} = \\frac{1}{r}', { ...L, y: 140, size: 28, color: C.muted, visible: false });
        const i1 = s.tex('\\int_0^{\\pi/2}\\!\\int_0^{2\\cos\\theta} \\frac{1}{r}\\cdot r\\,dr\\,d\\theta', { ...L, y: 230, size: 30, visible: false });
        const i2 = s.tex('= \\int_0^{\\pi/2}\\Big[\\,r\\,\\Big]_0^{2\\cos\\theta}d\\theta', { ...L, y: 327, size: 30, visible: false });
        const i3 = s.tex('= \\int_0^{\\pi/2} 2\\cos\\theta\\,d\\theta', { ...L, y: 424, size: 30, visible: false });
        const i4 = s.tex(`= \\Big[2\\sin\\theta\\Big]_0^{\\pi/2} = \\col{green}{${texNum(OC_V)}}`, { ...L, y: 515, size: 30, visible: false });
        return { p, circ, R, st, given, cA, cB, c1, rem, c2, c3, rem2, i1, i2, i3, i4 };
      },
      steps: [
        {
          say: 'Read the region first. For each $x${x} from zero to two, $y${y} runs from zero up to $\\sqrt{2x - x^2}${the square root of two x minus x squared}. Square that: $(x - 1)^2 + y^2 = 1${x minus one, squared, plus y squared equals one}, the circle of radius one centered at $(1, 0)${the point one, zero}. The region is its upper half.',
          hold: 2500,
          do: async (s, o) => {
            await o.given.write({ duration: 1200 });
            await o.p.draw({ duration: 700 });
            await o.R.draw();
            await o.st.draw();
            await o.st.sweep(1.6, { duration: 1400 });
            await o.st.slideTo(1, { duration: 700 });
            await o.cA.write();
            await o.cB.write();
            await s.all(o.circ.draw({ duration: 1200 }), o.c1.write());
          },
        },
        {
          say: 'That circle passes through the origin. In polar, $x^2 + y^2 = 2x${x squared plus y squared equals two x} becomes $r^2 = 2r\\cos\\theta${r squared equals two r cos theta}, so the circle is $r = 2\\cos\\theta${r equals two cos theta}. Rays from the origin cross the upper half for $\\theta${theta} from zero to pi over two.',
          hold: 2500,
          do: async (s, o) => {
            await s.all(o.cA.fadeOut(), o.cB.fadeOut(), o.c1.shift(0, -110));
            await s.all(o.rem.fadeIn(), o.c2.write());
            await o.R.switchTo(OC_P);
            await o.R.activeStrip.sweep(1.3, { duration: 1300 });
            await o.R.activeStrip.slideTo(0.6, { duration: 900 });
            await o.c3.write();
          },
        },
        {
          say: 'And the integrand $\\frac{1}{\\sqrt{x^2 + y^2}}${one over the square root of x squared plus y squared} is just $\\frac{1}{r}${one over r}: the $r${r} from $dA${d A} cancels it. What\'s left integrates to two.',
          hold: 3000,
          do: async (s, o) => {
            await s.all(o.given.fadeOut(), o.c1.fadeOut(), o.rem.fadeOut(), o.c2.fadeOut(), o.c3.shift(0, -275));
            await s.all(o.rem2.fadeIn(), o.i1.write({ duration: 1200 }));
            await o.i2.write({ duration: 1000 });
            await o.i3.write({ duration: 900 });
            await o.i4.write({ duration: 900 });
          },
        },
      ],
    },

    // lab
    {
      id: 'lab-polar',
      kind: 'lab',
      title: 'Polar integrals in the lab',
      say: 'Now set up a polar integral in the calculator. It draws the region your bounds describe, and shows where the extra $r${r} goes.',
      prompt: 'The lab\u2019s **integrals calculator** in polar mode: you type $f$ in $x, y$ (or $r, \\theta$) and the bounds for $r$ and $\\theta$; it rewrites $f$, puts in the Jacobian $r$, and draws the region.',
      tool: 'integrals',
      hide: ['presets', 'notes', 'sys', 'riemann', 'n'],
      example: {
        values: { sys: 'polar', f: 'x^2 + y^2', po_o: ['0', '2pi'], po_m: ['0', '2'], strip: true },
        steps: [
          { note: 'The disk of radius $2$ with $f = x^2 + y^2 = r^2$. The worked steps show the integrand $r^2 \\cdot r$: the Jacobian adds the extra $r$. Value $8\\pi \\approx 25.13$.' },
          { note: 'A quarter annulus is a rectangle in $r, \\theta$: $1 \\le r \\le 2$, $0 \\le \\theta \\le \\frac{\\pi}{2}$. Value $\\frac{15\\pi}{8}$.', values: { po_o: ['0', 'pi/2'], po_m: ['1', '2'] } },
          { note: 'The circle off the origin from the slide: $r$ runs out to $2\\cos\\theta$. With $f = \\frac{1}{\\sqrt{x^2 + y^2}}$ the $r$ cancels and the value is $2$.', values: { f: '1/sqrt(x^2 + y^2)', po_m: ['0', '2cos(theta)'] } },
        ],
      },
      task: {
        prompt: 'The calculator is back on the unit disk with $f = y$. Change the bounds so it integrates $f = y$ over the upper half of the disk $(x - 1)^2 + y^2 \\le 1$.',
        start: { values: { f: 'y', po_o: ['0', '2pi'], po_m: ['0', '1'] } },
        check(snap, h) {
          const r = snap.results;
          const f = snap.values.f;
          if (r.error) return r.error;
          if (typeof r.value !== 'number') return false;
          if (!h.sameExpr(f, 'y', ['x', 'y']) && !h.sameExpr(f, 'r sin(theta)', ['r', 'theta'])) return 'Set the integrand to $f = y$ (or $r\\sin\\theta$).';
          if (!h.near(r.regionMeasure, Math.PI / 2, 1e-4)) return `Your region has area $${r.regionMeasure.toFixed(4)}$; the half disk has area $\\frac{\\pi}{2} \\approx 1.5708$. The circle is $r = 2\\cos\\theta$; which $\\theta$ cover its upper half?`;
          if (h.near(r.value, -2 / 3, 1e-4)) return 'That\u2019s the lower half, where $y < 0$: you want the upper half.';
          return h.near(r.value, 2 / 3, 1e-4) || `The value is $${r.value.toFixed(4)}$; check that the region is the upper half of the circle.`;
        },
        hint: 'In polar, the circle $(x - 1)^2 + y^2 = 1$ is $r = 2\\cos\\theta$. Rays from the origin cross its upper half for $\\theta$ from $0$ to $\\frac{\\pi}{2}$.',
        solution: { values: { f: 'y', po_o: ['0', 'pi/2'], po_m: ['0', '2cos(theta)'] }, note: '$\\int_0^{\\pi/2}\\!\\int_0^{2\\cos\\theta} (r\\sin\\theta)\\,r\\,dr\\,d\\theta = \\int_0^{\\pi/2} \\Big[\\frac{r^3}{3}\\Big]_0^{2\\cos\\theta}\\sin\\theta\\,d\\theta = \\int_0^{\\pi/2} \\frac{8}{3}\\cos^3\\theta\\sin\\theta\\,d\\theta = \\frac{8}{3}\\Big[-\\frac{\\cos^4\\theta}{4}\\Big]_0^{\\pi/2} = \\frac{8}{3}\\cdot\\frac{1}{4} = \\frac{2}{3}$.' },
        success: '**$\\frac{2}{3}$.** The region is a plain $\\theta$-range with $r$ out to the circle $r = 2\\cos\\theta$, and $f\\,dA$ becomes $r\\sin\\theta \\cdot r\\,dr\\,d\\theta$.',
      },
    },

    // 6
    {
      id: 'fill-polar-limits',
      kind: 'blanks',
      title: 'Fill in the limits',
      say: 'Convert this one yourself. Draw the region, then read the polar limits off the picture.',
      prompt: 'Rewrite $$\\int_{-1}^{1}\\!\\int_0^{\\sqrt{1 - x^2}} f\\,dy\\,dx$$ in polar coordinates: fill in the two upper limits (exact numbers; `pi` works).',
      figure(s) {
        const p = s.plane({ x: 480, y: 320, width: 860, height: 470, range: [-1.4, 2.1, -0.3, 1.6], grid: false, labels: false, names: ['x', 'y'] });
        p.region({ x: [-1, 1], y: [0, (x) => sq(1 - x * x)] }, {});
        p.label([0.72, 0.72], 'y = \\sqrt{1 - x^2}', { size: 54, color: C.blue, anchor: 'above right' });
        p.label([-1, 0], '-1', { size: 50, anchor: 'below' });
        p.label([1, 0], '1', { size: 50, anchor: 'below' });
      },
      lines: [
        [
          {
            tex: '\\int_0^{\\blank{t}}\\!\\int_0^{\\blank{r}} f\\,r\\,dr\\,d\\theta',
            blanks: {
              t: { answer: { type: 'number', value: exactText(FILL_THETA) }, hint: 'Which directions do rays from the origin need to cover the region?' },
              r: { answer: { type: 'number', value: '1' }, hint: 'How far out does each ray go before it leaves the region?' },
            },
          },
        ],
      ],
      solution: [
        'The limits say $-1 \\le x \\le 1$ and $0 \\le y \\le \\sqrt{1 - x^2}$: the upper half of the unit disk.',
        'Rays from the origin sweep it from $\\theta = 0$ (the positive $x$-axis) to $\\theta = \\pi$ (the negative $x$-axis), and each one runs out to the circle $r = 1$. So the integral is $\\int_0^{\\pi}\\!\\int_0^1 f\\,r\\,dr\\,d\\theta$, with the $r$ from $dA$.',
        'Check with $f = 1$: $\\int_0^{\\pi}\\!\\int_0^1 r\\,dr\\,d\\theta = \\int_0^{\\pi}\\Big[\\frac{r^2}{2}\\Big]_0^1 d\\theta = \\pi\\cdot\\frac{1}{2} = \\frac{\\pi}{2}$, the area of half a unit disk, as it should be.',
      ],
    },

    // 7
    {
      id: 'cylindrical-volume',
      title: 'Solids in cylindrical coordinates',
      scene(s) {
        const sp = lensSpace(s, { x: 700, y: 290, size: 360, visible: false });
        const bowl = sp.surface(BOWL, { domain: { disk: 1.25 }, color: C.blue, opacity: 0.6, mesh: 8, res: 28, visible: false });
        const dome = sp.surface(DOME, { domain: { disk: 1.25 }, color: C.red, opacity: 0.45, mesh: 8, res: 28, visible: false });
        const ring = sp.curve((t) => [MEET * Math.cos(t), MEET * Math.sin(t), MEET_Z], { t: [0, TAU], color: C.green, width: 5, visible: false });
        const E = lensSolid(sp, { visible: false });
        const shadow = sp.region(LENS_DOM, { color: C.blue, visible: false });
        const stick = E.stick(...STICK, { color: C.yellow, visible: false });
        const wedge = sp.cylWedge({ r: 0.35, theta: 0.4, z: 0.6, dr: 0.4, dtheta: 0.9, dz: 0.3, visible: false });
        const b = s.tex('\\col{blue}{z = x^2 + y^2 = r^2}', { ...L, y: 75, size: 34, visible: false });
        const d = s.tex('\\col{red}{z = 2 - x^2 - y^2 = 2 - r^2}', { ...L, y: 135, size: 34, visible: false });
        const m = s.tex(`r^2 = 2 - r^2 \\;\\Rightarrow\\; 2r^2 = 2 \\;\\Rightarrow\\; \\col{green}{r = ${texNum(MEET)}}`, { ...L, y: 200, size: 32, visible: false });
        const stk = s.tex('\\col{blue}{r^2} \\le z \\le \\col{red}{2 - r^2}', { ...L, y: 280, size: 34, visible: false });
        const sh = s.tex('0 \\le r \\le 1,\\ \\ 0 \\le \\theta \\le 2\\pi', { ...L, y: 345, size: 32, visible: false });
        const dV = s.tex('dV = \\col{orange}{r}\\,dz\\,dr\\,d\\theta', { ...L, y: 210, size: 34, visible: false });
        const v1 = s.tex('V = \\int_0^{2\\pi}\\!\\int_0^1\\!\\int_{r^2}^{2 - r^2} \\col{orange}{r}\\,dz\\,dr\\,d\\theta', { ...L, y: 305, size: 32, visible: false });
        const v2 = s.tex('= \\int_0^{2\\pi}\\!\\int_0^1 \\Big[\\,rz\\,\\Big]_{z = r^2}^{2 - r^2}\\,dr\\,d\\theta', { ...L, y: 187, size: 32, visible: false });
        const v3 = s.tex('= \\int_0^{2\\pi}\\!\\int_0^1 (2r - 2r^3)\\,dr\\,d\\theta', { ...L, y: 289, size: 32, visible: false });
        const v4 = s.tex('= \\int_0^{2\\pi}\\Big[r^2 - \\frac{r^4}{2}\\Big]_0^1 d\\theta', { ...L, y: 389, size: 32, visible: false });
        const v5 = s.tex(`= 2\\pi\\cdot\\frac{1}{2} = \\col{green}{${texNum(LENS_V)}}`, { ...L, y: 480, size: 32, visible: false });
        return { sp, bowl, dome, ring, E, shadow, stick, wedge, b, d, m, stk, sh, dV, v1, v2, v3, v4, v5 };
      },
      steps: [
        {
          say: 'A bowl, $z = x^2 + y^2${z equals x squared plus y squared}, under a dome, $z = 2 - x^2 - y^2${z equals two minus x squared minus y squared}. In cylindrical coordinates they\'re $z = r^2${z equals r squared} and $z = 2 - r^2${z equals two minus r squared}. They meet where $r^2 = 2 - r^2${r squared equals two minus r squared}: on the circle $r = 1${r equals one}, at height one.',
          do: async (s, o) => {
            await o.sp.draw();
            await s.all(o.bowl.grow({ duration: 1200 }), o.b.write());
            await s.all(o.dome.grow({ duration: 1200 }), o.d.write());
            await s.all(o.ring.draw({ duration: 1200 }), o.m.write());
          },
        },
        {
          say: 'The solid is the lens between them. Every vertical stick starts on the bowl and ends on the dome, and the sticks stand on the shadow: the unit disk, $r${r} from zero to one, all the way around.',
          hold: 2500,
          do: async (s, o) => {
            await s.all(o.bowl.fadeOut(), o.dome.fadeOut(), o.E.draw({ duration: 1400 }), o.shadow.fadeIn({ shift: [0, 0] }));
            await s.all(o.stick.draw(), o.stk.write());
            await o.stick.moveTo([-0.35, 0.6], { duration: 1500 });
            await o.stick.moveTo(STICK, { duration: 1500 });
            await o.sh.write();
          },
        },
        {
          say: 'The volume element is a small cylindrical wedge: $dz${d z} tall, $dr${d r} deep and $r\\,d\\theta${r d theta} wide. So $dV = r\\,dz\\,dr\\,d\\theta${d V equals r d z d r d theta}, and the limits come straight from the stick and the shadow.',
          hold: 3000,
          do: async (s, o) => {
            await s.all(o.stick.fadeOut(), o.E.top.setOpacity(0.2), o.E.bottom.setOpacity(0.2), o.b.fadeOut(), o.d.fadeOut(), o.m.fadeOut());
            await s.all(o.stk.shift(0, -205), o.sh.shift(0, -205));
            await s.all(o.wedge.draw(), o.dV.write());
            await o.v1.write({ duration: 1300 });
          },
        },
        {
          say: 'Integrate $z${z} first: $r${r} times the length of the stick, $2 - 2r^2${two minus two r squared}. Then $r${r} from zero to one leaves one half, and $\\theta${theta} adds a factor of two pi: the volume is exactly pi.',
          hold: 2500,
          do: async (s, o) => {
            await s.all(o.stk.fadeOut(), o.sh.fadeOut(), o.dV.fadeOut(), o.v1.shift(0, -220));
            await o.v2.write({ duration: 1100 });
            await o.v3.write({ duration: 1000 });
            await o.v4.write({ duration: 1000 });
            await o.v5.write({ duration: 800 });
            await o.sp.orbit(50, 4500);
          },
        },
      ],
    },

    // 8
    {
      id: 'cyl-example-2',
      title: 'An integrand that loves cylindrical',
      scene(s) {
        const sp = lensSpace(s, { x: 700, y: 290, size: 360 });
        const shadow = sp.region(LENS_DOM, { color: C.blue });
        const E = lensSolid(sp);
        const hot = lensSolid(sp, { colorBy: (x, y) => LENS2(x, y), opacity: 0.75, visible: false });
        const stick = hot.stick(...STICK, { color: C.yellow, visible: false });
        const a1 = s.tex('\\iiint_E (x^2 + y^2)^{3/2}\\,dV', { ...L, y: 85, size: 32, visible: false });
        const a2 = s.tex('(x^2 + y^2)^{3/2} = (r^2)^{3/2} = \\col{yellow}{r^3}', { ...L, y: 165, size: 32, visible: false });
        const rem = s.tex('dV = r\\,dz\\,dr\\,d\\theta, \\ \\text{so}\\ \\ r^3\\cdot r = r^4', { ...L, y: 228, size: 28, color: C.muted, visible: false });
        const a3 = s.tex('= \\int_0^{2\\pi}\\!\\int_0^1\\!\\int_{r^2}^{2 - r^2} r^4\\,dz\\,dr\\,d\\theta', { ...L, y: 305, size: 32, visible: false });
        const a4 = s.tex('= \\int_0^{2\\pi}\\!\\int_0^1 r^4\\,(2 - 2r^2)\\,dr\\,d\\theta', { ...L, y: 405, size: 32, visible: false });
        const a5 = s.tex('= 2\\pi\\Big[\\frac{2r^5}{5} - \\frac{2r^7}{7}\\Big]_0^1', { ...L, y: 285, size: 32, visible: false });
        const a6 = s.tex('= 2\\pi\\Big(\\frac{2}{5} - \\frac{2}{7}\\Big)', { ...L, y: 380, size: 32, visible: false });
        const a7 = s.tex(`= 2\\pi\\cdot\\frac{4}{35} = \\col{green}{\\frac{${LENS2_P}\\pi}{${LENS2_Q}}}`, { ...L, y: 475, size: 32, visible: false });
        return { sp, shadow, E, hot, stick, a1, a2, rem, a3, a4, a5, a6, a7 };
      },
      steps: [
        {
          say: 'Same lens, new integrand: $(x^2 + y^2)^{3/2}${x squared plus y squared, to the three halves}. Since $x^2 + y^2 = r^2${x squared plus y squared equals r squared}, that\'s just $r^3${r cubed}: it grows as you move away from the axis.',
          do: async (s, o) => {
            await o.a1.write();
            await s.all(o.E.fadeOut(), o.hot.draw({ duration: 1200 }));
            await o.a2.write();
          },
        },
        {
          say: 'Times the $r${r} from $dV${d V}, that\'s $r^4${r to the fourth}, over the same limits as before: $z${z} from the bowl to the dome, $r${r} from zero to one. Nothing depends on $z${z}, so the inner integral just multiplies by the length of the stick, $2 - 2r^2${two minus two r squared}.',
          hold: 2500,
          do: async (s, o) => {
            await o.rem.fadeIn();
            await o.a3.write({ duration: 1200 });
            await o.stick.draw();
            await o.stick.moveTo([0.1, 0.1], { duration: 1200 });
            await o.stick.moveTo(STICK, { duration: 1200 });
            await o.a4.write({ duration: 1100 });
          },
        },
        {
          say: 'Theta contributes two pi, and the rest is a polynomial. The answer is eight pi over thirty-five.',
          hold: 2500,
          do: async (s, o) => {
            await s.all(o.a1.fadeOut(), o.a2.fadeOut(), o.rem.fadeOut(), o.a3.shift(0, -220), o.a4.shift(0, -220));
            await o.a5.write();
            await o.a6.write({ duration: 800 });
            await o.a7.write({ duration: 800 });
            await o.sp.orbit(45, 4000);
          },
        },
      ],
    },

    // 9
    {
      id: 'try-sphere-cyl',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn: a ball with a cylindrical hole drilled through it. Pick the coordinates that fit the hole.',
      prompt: 'Find the volume of the solid inside the sphere $x^2 + y^2 + z^2 = 16$ and outside the cylinder $x^2 + y^2 = 4$. Give the exact value (`sqrt` and `pi` work).',
      figure(s) {
        const sp = s.space3d({ x: 640, y: 320, size: 460, range: 4.4, ticks: 2 });
        sp.parametric(P_SPHERE4, { color: C.blue, opacity: 0.4, mesh: [12, 6], res: [32, 18] });
        sp.parametric(P_CYL2, { color: C.red, opacity: 0.6, mesh: [12, 4] });
        s.tex('\\col{red}{x^2 + y^2 = 4}', { x: 50, y: 60, size: 48, anchor: [0, 0.5] });
        s.tex('\\col{blue}{x^2 + y^2 + z^2 = 16}', { x: 50, y: 540, size: 48, anchor: [0, 0.5] });
      },
      answer: { type: 'number', value: SC_KEY },
      hint: 'Cylindrical: a stick at radius $r$ runs from $z = -\\sqrt{16 - r^2}$ to $z = \\sqrt{16 - r^2}$, for $2 \\le r \\le 4$.',
      solution: [
        'In cylindrical coordinates the sphere is $r^2 + z^2 = 16$, so $z = \\pm\\sqrt{16 - r^2}$, and the cylinder is $r = 2$. The solid is $2 \\le r \\le 4$, all the way around, with sticks from the bottom of the sphere to the top, and $dV = r\\,dz\\,dr\\,d\\theta$: $$V = \\int_0^{2\\pi}\\!\\int_2^4\\!\\int_{-\\sqrt{16 - r^2}}^{\\sqrt{16 - r^2}} r\\,dz\\,dr\\,d\\theta = \\int_0^{2\\pi}\\!\\int_2^4 2\\sqrt{16 - r^2}\\;r\\,dr\\,d\\theta.$$',
        'With $u = 16 - r^2$, $du = -2r\\,dr$, so $2r\\,dr = -du$; $r = 2 \\to u = 12$ and $r = 4 \\to u = 0$: $$\\int_2^4 2\\sqrt{16 - r^2}\\;r\\,dr = -\\int_{12}^{0} \\sqrt{u}\\,du = \\int_0^{12} \\sqrt{u}\\,du = \\Big[\\frac{2}{3}u^{3/2}\\Big]_0^{12} = \\frac{2}{3}\\cdot 24\\sqrt{3} = 16\\sqrt{3}.$$',
        `So $V = 2\\pi\\cdot 16\\sqrt{3} = 32\\sqrt{3}\\,\\pi \\approx ${dec(SC_V)}$.`,
        `Check: the whole ball is $\\frac{4}{3}\\pi\\cdot 4^3 \\approx ${dec((4 / 3) * PI * 64)}$, so the drilled-out core takes $\\approx ${dec((4 / 3) * PI * 64 - SC_V)}$: less than half, as the picture suggests.`,
      ],
    },

    // 10
    {
      id: 'mistake-limits',
      title: 'The trap: always 0 to 2π',
      scene(s) {
        const p = s.plane({ x: 722, y: 300, width: 380, range: [-2.4, 2.6, -2.4, 2.4], grid: false, labels: false, names: ['x', ''], visible: false });
        const wrongR = p.region(OC_WRONG_SPEC, { color: C.yellow, visible: false });
        const R = p.region(OC_P, { visible: false });
        const st = R.strip(0.4, { visible: false, labelSize: 30 });
        const wrong = s.tex('\\int_0^{2\\pi}\\!\\int_0^{2} \\frac{1}{r}\\cdot r\\,dr\\,d\\theta', { ...L, y: 85, size: 32, color: C.yellow, visible: false });
        const wrong2 = s.tex(`= \\int_0^{2\\pi} 2\\,d\\theta = ${texNum(OC_WRONG)}`, { ...L, y: 187, size: 32, color: C.yellow, visible: false });
        const right = s.tex('\\int_0^{\\pi/2}\\!\\int_0^{2\\cos\\theta} \\frac{1}{r}\\cdot r\\,dr\\,d\\theta', { ...L, y: 300, size: 32, visible: false });
        const right2 = s.tex(`= \\int_0^{\\pi/2} 2\\cos\\theta\\,d\\theta = \\col{green}{${texNum(OC_V)}}`, { ...L, y: 402, size: 32, visible: false });
        const note = s.text('Draw the region first: the picture sets the limits.', { ...L, y: 500, size: 30, width: 400, visible: false });
        return { p, wrongR, R, st, wrong, wrong2, right, right2, note };
      },
      steps: [
        {
          say: 'Here\'s the trap: default limits. Write $\\theta${theta} from zero to two pi and $r${r} from zero to two, and you\'ve described the whole disk of radius two around the origin. The integral comes out four pi, more than six times too big.',
          hold: 2500,
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            await o.wrong.write({ duration: 1200 });
            await o.wrongR.draw();
            await o.wrong2.write({ duration: 1000 });
          },
        },
        {
          say: 'Draw the region and let the picture choose. Ours is the upper half of a small circle through the origin: $\\theta${theta} only runs from zero to pi over two, and $r${r} only reaches the circle $r = 2\\cos\\theta${r equals two cos theta}.',
          hold: 2500,
          do: async (s, o) => {
            await s.all(s.strike(o.wrong, { color: 'red' }), o.wrong2.recolor(C.muted));
            await s.all(o.wrongR.fadeOut(), o.R.draw());
            await o.st.draw();
            await o.right.write({ duration: 1200 });
            await o.right2.write({ duration: 1000 });
            await o.note.fadeIn();
          },
        },
      ],
    },

    // 11
    {
      id: 'wo-polar',
      kind: 'workout',
      title: 'Work it out',
      say: 'A workout. Convert to polar, split the integral, and watch for symmetry.',
      ...WO_POLAR,
      generate(rand) {
        const t = rand.pick(PT_KEYS);
        const a = rand.pick([0, 1]);
        const b = rand.pick(a === 0 ? [1, 2, 3] : [2, 3]);
        return polarItem({ t, a, b, beta: rand.pick(PT[t].sectors) });
      },
    },

    // 12
    {
      id: 'cp-polar',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: where does the extra $r${r} come from?',
      prompt: 'Where does the $r$ in $dA = r\\,dr\\,d\\theta$ come from? Explain it as if to a classmate who keeps forgetting it.',
      points: [
        'A polar tile has a radial side $dr$ and an arc side $r\\,d\\theta$ (an arc of radius $r$ through angle $d\\theta$)',
        'Its area is approximately the product, $r\\,dr\\,d\\theta$',
        'Equivalently, the Jacobian of $x = r\\cos\\theta$, $y = r\\sin\\theta$ is $r$',
        'Tiles farther from the origin are bigger, and the $r$ counts that; without it the integral is wrong',
      ],
    },

    // 13
    {
      id: 'summary-polar-int',
      title: 'What you have now',
      scene(s) {
        const a = tilePlane(s, { x: 170, y: 250, width: 250, visible: false });
        const grid = a.polarGrid({ rMax: 3, rStep: 0.5, thetaStep: PI / 12, visible: false });
        const tile = a.polarTile([1.6, PI / 6], { dr: 0.5, dtheta: PI / 8, visible: false });
        const b = ocPlane(s, { x: 480, y: 250, width: 260, visible: false });
        const R = b.region(OC_P, { visible: false });
        const st = R.strip(0.5, { labels: false, limits: false, visible: false });
        const c = lensSpace(s, { x: 775, y: 250, size: 230, ticks: 0, visible: false });
        const E = lensSolid(c, { visible: false });
        const stick = E.stick(...STICK, { color: C.yellow, visible: false });
        const caps = [
          ['dA = r\\,dr\\,d\\theta', 170],
          ['r \\le 2\\cos\\theta,\\ \\theta \\le \\frac{\\pi}{2}', 480],
          ['dV = r\\,dz\\,dr\\,d\\theta', 790],
        ].map(([t, x]) => s.tex(t, { x, y: 440, size: 34, visible: false }));
        const next = s.text('Next: spherical coordinates', { x: 480, y: 525, size: 32, color: C.muted, visible: false });
        return { a, grid, tile, b, R, st, c, E, stick, caps, next };
      },
      steps: [
        {
          say: 'The polar area element is $r\\,dr\\,d\\theta${r d r d theta}: tiles farther out are bigger, and the $r${r} counts that.',
          do: async (s, o) => {
            await o.a.draw({ duration: 500 });
            await s.all(o.grid.draw({ duration: 700 }), o.caps[0].write());
            await o.tile.grow();
          },
        },
        {
          say: 'Read regions in polar from a picture, never from habit: a circle through the origin, like $r = 2\\cos\\theta${r equals two cos theta}, needs only half a turn, and its upper half only a quarter.',
          do: async (s, o) => {
            await o.b.draw({ duration: 500 });
            await s.all(o.R.draw({ duration: 800 }), o.caps[1].write());
            await o.st.draw({ duration: 600 });
            await o.st.sweep(1.3, { duration: 1300 });
            await o.st.slideTo(0.6, { duration: 700 });
          },
        },
        {
          say: 'And in three dimensions, cylindrical coordinates add a height: $dV = r\\,dz\\,dr\\,d\\theta${d V equals r d z d r d theta}. Next: spherical coordinates, for balls and cones.',
          do: async (s, o) => {
            await o.c.draw();
            await s.all(o.E.draw({ duration: 1000 }), o.caps[2].write());
            await o.stick.draw();
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
