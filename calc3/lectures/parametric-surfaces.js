/**
 * Lecture 13 · Parametric surfaces (Workbook 2.4). Design: calc3/PLAN.md § 13.
 * Every parametrization is checked against the Cartesian equation it claims at sample parameters; tangent vectors
 * come from calc.jacobian, normals from calc.cross, and every vector or plane on stage is compared with those
 * computations when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { cross, dot, jacobian, linspace, texNum, texVec } from '../../lectern/src/core/calc.js';
import { P } from '../../lectern/src/viz/surface.js';

// ---------------------------------------------------------------- helpers

const PI = Math.PI;
const TAU = 2 * PI;
const close = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
function assert(ok, what) {
  if (!ok) throw new Error(`parametric-surfaces.js: ${what}`);
}
const near = (u, v) => u.length === v.length && u.every((x, i) => close(x, v[i]));
/** Numeric derivatives snapped to 6 decimals, so texNum sees clean integers. */
const snap = (x) => Math.round(x * 1e6) / 1e6 + 0;
/** [Φ_u, Φ_v] at (u, v), from the derivative matrix DΦ (columns). */
function tangents(Phi, u, v) {
  const J = jacobian((a, b) => Phi(a, b), [u, v]);
  return [J.map((row) => snap(row[0])), J.map((row) => snap(row[1]))];
}
const SAMPLES = linspace(-1.3, 1.4, 6).flatMap((u) => linspace(-1.1, 1.2, 6).map((v) => [u, v]));
/** Φ lies on F = 0 at every sample. */
const onSurface = (Phi, F, pts = SAMPLES) => pts.every(([u, v]) => close(F(...Phi(u, v)), 0, 1e-8));
const n = texNum;
const L = { anchor: [0, 0.5] };
const CAM = [-35, 20];
/** The paraboloid's camera (beats 7, 8): x swung left so Φ_u and Φ_v separate on screen. */
const PCAM = [-75, 20];
const dfrac = (tex) => tex.replaceAll('\\frac', '\\dfrac');
/**
 * a × b written out entry by entry (the determinant's cofactors), negatives parenthesized; `short` multiplies the
 * products out first (⟨0 − 0, 0 − (−2), −2 − 0⟩) for rows that would not fit.
 */
function crossEntries(a, b, short = false) {
  const q = (x) => (x < 0 ? `(${n(x)})` : n(x));
  const c = (i, j) => (short ? `${n(a[i] * b[j])} - ${q(a[j] * b[i])}` : `${q(a[i])}\\cdot ${q(b[j])} - ${q(a[j])}\\cdot ${q(b[i])}`);
  return [c(1, 2), c(2, 0), c(0, 1)];
}
const crossTex = (a, b, short) => `\\langle ${crossEntries(a, b, short).join(',\\ ')} \\rangle`;

// ---------------------------------------------------------------- data

/** Beats 1, 10, 14: the cylinder of radius 3. */
const CYL_R = 3;
const CYL = (u, v) => [CYL_R * Math.cos(u), CYL_R * Math.sin(u), v];
const CYL_V = 4;
assert(onSurface(CYL, (x, y) => x * x + y * y - 9), 'cylinder');
{
  const [pu, pv] = tangents(CYL, 0.7, 1);
  const N = cross(pu, pv);
  assert(dot(N, [Math.cos(0.7), Math.sin(0.7), 0]) > 0 && close(N[2], 0), 'Φ_u × Φ_v points out of the cylinder');
}
/** Beat 1: the rectangle stood up as a flat sheet tangent to the cylinder at u = π (compressed to fit), and the
 * grid line that faces the camera. */
const FLAT = (u, v) => [-CYL_R, -0.9 * (u - PI), v];
const U_HOT = (11 * PI) / 6;

/** Beat 2: the gallery. */
const PL0 = [1, 2, 3];
const PLA = [1, 0, 1];
const PLB = [0, 1, 2];
const PLANE = (s, t) => PL0.map((c, i) => c + s * PLA[i] + t * PLB[i]);
const PARAB = (u, v) => [u, v, u * u + v * v];
const SPHERE2 = (th, ph) => [2 * Math.sin(ph) * Math.cos(th), 2 * Math.sin(ph) * Math.sin(th), 2 * Math.cos(ph)];
const CONE = (u, v) => [v * Math.cos(u), v * Math.sin(u), v];
/** A surface of revolution: y = f(x) spun about the x-axis. */
const REV_TEXT = '1 + u^2/4';
const REV_F = compile(REV_TEXT, ['u']);
const REV_TEX = toTex(parse(REV_TEXT, { vars: ['u'] }));
const REV_U = [-2, 2];
const REV = (u, v) => [u, REV_F(u) * Math.cos(v), REV_F(u) * Math.sin(v)];
assert(onSurface(REV, (x, y, z) => y * y + z * z - REV_F(x) ** 2), 'surface of revolution');
{
  const Npl = cross(PLA, PLB);
  assert(onSurface(PLANE, (x, y, z) => dot(Npl, [x, y, z]) - dot(Npl, PL0)), 'plane');
  assert(onSurface(PARAB, (x, y, z) => z - x * x - y * y), 'graph');
  assert(onSurface(SPHERE2, (x, y, z) => x * x + y * y + z * z - 4), 'sphere');
  assert(onSurface(CONE, (x, y, z) => x * x + y * y - z * z), 'cone');
}

/** Beat 3: which Φ parametrizes which surface. */
const MATCH = {
  a: { Phi: (u, v) => [u * Math.cos(v), u * Math.sin(v), u * u], F: (x, y, z) => x * x + y * y - z * z },
  b: { Phi: (u, v) => [u, v ** 3 - 1, v], F: (x, y, z) => y - (z ** 3 - 1) },
  c: { Phi: (u, v) => [Math.cos(u), Math.sin(v), 1], F: (x, y) => x * x + y * y - 1 },
  d: { Phi: (u, v) => [3 * Math.cos(u), 3 * Math.sin(u), v], F: (x, y) => x * x + y * y - 9 },
  e: { Phi: (u, v) => [v * v - 1, u, v], F: (x, y, z) => z - (x * x - 1) },
};
const ANS3 = Object.keys(MATCH).filter((k) => onSurface(MATCH[k].Phi, MATCH[k].F));
assert(ANS3.join() === 'b,d', `try-match answers ${ANS3}`);

/** Beat 4: the unit sphere stretched into x²/4 + y²/9 + z² = 1. */
const AX = [2, 3, 1];
const UNIT = (th, ph) => [Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph)];
const ELL = (th, ph) => UNIT(th, ph).map((c, i) => AX[i] * c);
assert(onSurface(ELL, (x, y, z) => (x / AX[0]) ** 2 + (y / AX[1]) ** 2 + (z / AX[2]) ** 2 - 1), 'ellipsoid');

/** Beat 5: eliminating parameters. */
const SAD = (u, v) => [u + v, u - v, u * v];
assert(onSurface(SAD, (x, y, z) => z - (x * x - y * y) / 4), 'z = (x² − y²)/4');
const HALF = (u, v) => [u * u, u * v, v * v];
const OTHER = (u, v) => [-u * u, u * v, -v * v]; // the half Φ misses
assert(onSurface(HALF, (x, y, z) => y * y - x * z) && onSurface(OTHER, (x, y, z) => y * y - x * z), 'both halves lie on y² = xz');
assert(SAMPLES.every(([u, v]) => HALF(u, v)[0] >= 0 && HALF(u, v)[2] >= 0), 'Φ has x, z ≥ 0');

/** Beat 6: Φ = ⟨u, v² − u², v⟩ lies on y = z² − x² and covers it. */
const KEY6 = 'z^2 - x^2';
{
  const g = compile(KEY6, ['x', 'z']);
  const F6 = (u, v) => [u, v * v - u * u, v];
  assert(onSurface(F6, (x, y, z) => y - g(x, z)), 'fill-eliminate key');
}

/** Beats 7, 8: the paraboloid ⟨u, v, u² + v²⟩ at (1, 1). */
const G0 = [1, 1];
const GP = PARAB(...G0);
const [GU, GV] = tangents(PARAB, ...G0);
const GN = cross(GU, GV);
assert(near(GP, [1, 1, 2]) && near(GU, [1, 0, 2]) && near(GV, [0, 1, 2]) && near(GN, [-2, -2, 1]), 'paraboloid tangents and normal');
/** The tangent plane solved for z: z = GP[2] − (N_x (x − 1) + N_y (y − 1)) / N_z. */
const TPX = -GN[0] / GN[2];
const TPY = -GN[1] / GN[2];
const TPC = GP[2] - TPX * GP[0] - TPY * GP[1];
assert(close(TPX, 2) && close(TPY, 2) && close(TPC, -2), 'z = 2x + 2y − 2');

/** Beat 9: the cone at (0, 2, 2). */
const K0 = [PI / 2, 2];
const KP = CONE(...K0).map(snap);
const [KU, KV] = tangents(CONE, ...K0);
const KN = cross(KU, KV);
assert(near(KP, [0, 2, 2]) && near(KU, [-2, 0, 0]) && near(KV, [0, 1, 1]) && near(KN, [0, 2, -2]), 'cone tangents and normal');
assert(linspace(0, 2.5, 6).every((v) => close(dot(KN, CONE(K0[0], v)), 0)), 'the plane y = z contains the whole ruling u = π/2');

/** Beat 12: the cone x² + y² = 4z², Φ = ⟨2v cos u, 2v sin u, v⟩, at (0, 4, 2). */
const WCONE = (u, v) => [2 * v * Math.cos(u), 2 * v * Math.sin(u), v];
assert(onSurface(WCONE, (x, y, z) => x * x + y * y - 4 * z * z), 'workout cone');
const W0 = [PI / 2, 2];
const WP = WCONE(...W0).map(snap);
const [WU, WV] = tangents(WCONE, ...W0);
const WN = cross(WU, WV);
assert(near(WP, [0, 4, 2]) && near(WU, [-4, 0, 0]) && near(WV, [0, 2, 1]) && near(WN, [0, 4, -8]), 'workout tangents and normal');
const KEY12 = 'y - 2z = 0';
{
  const f = compile('y - 2z', ['x', 'y', 'z']);
  assert(close(f(...WP), 0), 'workout plane passes through the point');
  // the key's normal ⟨0, 1, −2⟩ is parallel to N
  const kn = [0, 1, -2];
  assert(near(cross(kn, WN), [0, 0, 0]), 'workout normal ∥ ⟨0, 1, −2⟩');
}

// ---------------------------------------------------------------- scene helpers

/** The beat-7/8 picture: the paraboloid with the two grid curves through (1, 1). */
function paraScene(s, { shown = false } = {}) {
  const vis = { visible: shown };
  const sp = s.space3d({ x: 720, y: 288, size: 350, range: [[-1.7, 1.7], [-1.7, 1.7], [0, 4.6]], floor: true, yaw: PCAM[0], pitch: PCAM[1], ...vis });
  const S = sp.parametric(PARAB, { u: [-1.5, 1.5], v: [-1.5, 1.5], color: C.blue, opacity: 0.5, mesh: 8, res: 28, ...vis });
  const cu = S.isoCurve('v', G0[1], { color: C.orange, width: 5, ...vis });
  const cv = S.isoCurve('u', G0[0], { color: C.teal, width: 5, ...vis });
  const dot0 = sp.point(GP, { color: C.ink, r: 7, ...vis });
  const { du, dv } = S.tangentsAt(...G0, { scale: 0.85, colors: [C.orange, C.teal], labels: ['\\Phi_u', '\\Phi_v'], ...vis });
  return { sp, S, cu, cv, dot0, du, dv };
}
/** Left-column rows. */
const rowsAt = (s, texs, { y0 = 110, dy = 70, size = 34, x = 40 } = {}) => texs.map((t, i) => s.tex(t, { ...L, x, y: y0 + dy * i, size, visible: false }));

// ---------------------------------------------------------------- the lecture

export default {
  id: 'parametric-surfaces',
  title: 'Parametric surfaces',
  goals: [
    'Read $\\Phi: D \\subseteq \\mathbb{R}^2 \\to \\mathbb{R}^3$ as bending a flat parameter domain into space; grid curves $u = c$, $v = c$',
    'Parametrize planes ($P + s\\vec a + t\\vec b$), graphs, cylinders, spheres and ellipsoids, cones and surfaces of revolution',
    'Eliminate parameters to find a Cartesian equation, and decide whether $\\Phi$ covers the whole surface',
    'Find tangent vectors $\\Phi_u$, $\\Phi_v$, the normal $\\vec N = \\Phi_u \\times \\Phi_v$ and the tangent plane at a point',
  ],
  beats: [
    // 1
    {
      id: 'bend-domain',
      title: 'Bending a flat sheet',
      scene(s) {
        const hero = s.tex('\\Phi(u, v) = \\langle 3\\cos u,\\ 3\\sin u,\\ v \\rangle', { x: 480, y: 55, size: 38, visible: false });
        const p = s.plane({ x: 240, y: 320, width: 380, range: [-0.7, 7.2, -0.7, 4.8], labels: false, names: ['u', 'v'], visible: false });
        const D = p.region({ x: [0, TAU], y: [0, CYL_V] }, { color: C.blue, visible: false });
        const uLines = [PI / 2, PI, (3 * PI) / 2].map((u) => p.parametric((t) => [u, t], { t: [0, CYL_V], color: C.teal, width: 2.5, visible: false }));
        const vLines = [1, 3].map((v) => p.parametric((t) => [t, v], { t: [0, TAU], color: C.orange, width: 2.5, visible: false }));
        const uHot = p.parametric((t) => [U_HOT, t], { t: [0, CYL_V], color: C.teal, width: 5.5, visible: false });
        const vHot = p.parametric((t) => [t, 2], { t: [0, TAU], color: C.orange, width: 5.5, visible: false });
        const tags = [
          p.label([TAU, 0], '2\\pi', { size: 30, anchor: 'below', visible: false }),
          p.label([0, CYL_V], `${CYL_V}`, { size: 30, anchor: 'left', visible: false }),
        ];
        const sp = s.space3d({ x: 690, y: 330, size: 360, range: [[-3.4, 3.4], [-3.4, 3.4], [0, 4.4]], ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const cyl = sp.parametric(CYL, { u: [0, TAU], v: [0, CYL_V], visible: false });
        const S = sp.parametric(FLAT, { u: [0, TAU], v: [0, CYL_V], color: C.blue, opacity: 0.55, mesh: [12, 4], res: [36, 6], along: 'v', visible: false });
        const isoU = cyl.isoCurve('u', U_HOT, { color: C.teal, width: 5.5, visible: false });
        const isoV = cyl.isoCurve('v', 2, { color: C.orange, width: 5.5, visible: false });
        const seam = cyl.isoCurve('u', 0, { color: C.yellow, width: 6, visible: false });
        return { hero, p, D, uLines, vLines, uHot, vHot, tags, sp, S, isoU, isoV, seam };
      },
      steps: [
        {
          say: 'A parametric surface takes a flat region of the uv-plane and places it in space: each point $(u, v)${u, v} is sent to the point $\\Phi(u, v)${phi of u, v}.',
          do: async (s, o) => {
            await s.all(o.hero.write(), o.p.draw({ duration: 700 }), o.sp.draw());
            await s.all(o.D.draw(), ...o.tags.map((t) => t.draw({ delay: 500 })));
            await s.stagger([...o.uLines, ...o.vLines].map((l) => () => l.draw({ duration: 500 })), 150);
          },
        },
        {
          say: 'Hold $u${u} fixed and let $v${v} run: a vertical segment of the rectangle becomes a vertical line in space. Hold $v${v} fixed and let $u${u} run: a horizontal segment wraps into a circle.',
          do: async (s, o) => {
            await o.uHot.draw({ duration: 700 });
            await o.isoU.flyFrom(o.uHot, { duration: 1400 });
            await o.vHot.draw({ duration: 700 });
            await o.isoV.flyFrom(o.vHot, { duration: 1600 });
          },
        },
        {
          say: 'Now the whole rectangle: stand it up as a flat sheet, and roll it around the axis into a cylinder of radius three. Its left and right edges, $u = 0${u equals zero} and $u = 2\\pi${u equals two pi}, land on the same line: the seam.',
          do: async (s, o) => {
            await o.S.grow({ duration: 1200 });
            await o.S.setFn(CYL, { duration: 2600 });
            await o.seam.draw({ duration: 800 });
            await o.sp.orbit(50, 4500);
          },
        },
      ],
    },

    // 2
    {
      id: 'gallery-param',
      title: 'A gallery',
      scene(s) {
        const sp = s.space3d({ x: 690, y: 300, size: 430, range: [[-2.6, 2.6], [-2.6, 3.2], [-2.2, 6]], ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const pt = sp.point(PL0, { color: C.ink, r: 7, visible: false });
        const va = sp.vector(PLA.map((c) => 1.4 * c), { tail: PL0, color: C.orange, label: '\\vec a', visible: false });
        const vb = sp.vector(PLB.map((c) => 1.4 * c), { tail: PL0, color: C.teal, label: '\\vec b', visible: false });
        const plane = sp.parametric(PLANE, { u: [-1.1, 1.1], v: [-1.1, 1.1], color: C.blue, opacity: 0.55, mesh: 6, res: 8, visible: false });
        const graph = sp.parametric(PARAB, { u: [-1.5, 1.5], v: [-1.5, 1.5], color: C.blue, opacity: 0.6, mesh: 8, res: 26, visible: false });
        const ball = sp.parametric(SPHERE2, { u: [0, TAU], v: [0, PI], color: C.blue, opacity: 0.6, mesh: [12, 6], res: [32, 18], along: 'v', visible: false });
        const cone = sp.parametric(CONE, { u: [0, TAU], v: [0, 2.6], color: C.blue, opacity: 0.6, mesh: [12, 5], res: [32, 10], along: 'v', visible: false });
        const profile = sp.curve((t) => [t, REV_F(t), 0], { t: REV_U, color: C.orange, width: 5, visible: false });
        const rev = sp.parametric(REV, { u: REV_U, v: [0, TAU], color: C.blue, opacity: 0.6, mesh: [8, 10], res: [24, 32], along: 'v', visible: false });
        const items = [
          ['\\Phi(s, t) = (1, 2, 3)', '\\quad + s\\,\\col{orange}{\\langle 1, 0, 1 \\rangle} + t\\,\\col{teal}{\\langle 0, 1, 2 \\rangle}', 'a plane: a point plus two directions'],
          ['\\Phi(u, v) = \\langle u,\\ v,\\ u^2 + v^2 \\rangle', '', 'a graph: x and y are the parameters'],
          ['\\Phi(\\theta, \\varphi) = \\langle 2\\sin\\varphi\\cos\\theta,', '\\quad 2\\sin\\varphi\\sin\\theta,\\ 2\\cos\\varphi \\rangle', 'a sphere: spherical with ρ\u00a0=\u00a02'],
          ['\\Phi(u, v) = \\langle v\\cos u,\\ v\\sin u,\\ v \\rangle', '', 'a cone: circles of radius v at height v'],
          ['\\Phi = \\langle u,\\ f(u)\\cos v,\\ f(u)\\sin v \\rangle', `\\quad f(u) = ${REV_TEX}`, 'a surface of revolution: y\u00a0=\u00a0f(x) spun about the x-axis'],
        ].map(([a, b, cap, size = 32]) => ({
          rows: [a, b].filter(Boolean).map((t, i) => s.tex(t, { ...L, x: 40, y: 150 + 70 * i, size, visible: false })),
          cap: s.text(cap, { ...L, x: 40, y: 330, size: 30, color: C.green, width: 400, visible: false }),
        }));
        return { sp, pt, va, vb, plane, graph, ball, cone, profile, rev, items };
      },
      steps: [
        {
          say: 'Five quick builds. A plane: start at a point, and add any combination of two directions, $s\\vec a + t\\vec b${s a plus t b}.',
          do: async (s, o) => {
            const it = o.items[0];
            await s.all(o.sp.draw(), ...it.rows.map((r) => r.write()));
            await s.all(o.pt.draw(), o.va.grow({ delay: 300 }), o.vb.grow({ delay: 500 }));
            await s.all(o.plane.grow({ duration: 1200 }), it.cap.fadeIn());
          },
        },
        {
          say: 'A graph $z = f(x, y)${z equals f of x, y}: let x and y themselves be the parameters, and the third coordinate is the function.',
          do: async (s, o) => {
            const [a, b] = o.items;
            await s.all(o.pt.fadeOut(), o.va.fadeOut(), o.vb.fadeOut(), o.plane.fadeOut(), ...a.rows.map((r) => r.fadeOut()), a.cap.fadeOut());
            await s.all(...b.rows.map((r) => r.write()), o.graph.grow({ duration: 1300 }), b.cap.fadeIn({ delay: 600 }));
          },
        },
        {
          say: 'A sphere: spherical coordinates with rho held fixed. Theta and phi are the two parameters.',
          do: async (s, o) => {
            const [, b, c] = o.items;
            await s.all(o.graph.fadeOut(), ...b.rows.map((r) => r.fadeOut()), b.cap.fadeOut());
            await s.all(...c.rows.map((r) => r.write()), o.ball.grow({ duration: 1500 }), c.cap.fadeIn({ delay: 600 }));
          },
        },
        {
          say: 'A cone: at height $v${v}, a circle of radius $v${v}. Circles whose radius grows with the height.',
          do: async (s, o) => {
            const [, , c, d] = o.items;
            await s.all(o.ball.fadeOut(), ...c.rows.map((r) => r.fadeOut()), c.cap.fadeOut());
            await s.all(...d.rows.map((r) => r.write()), o.cone.grow({ duration: 1500 }), d.cap.fadeIn({ delay: 600 }));
          },
        },
        {
          say: 'A surface of revolution: draw a curve $y = f(x)${y equals f of x} and spin it about the x-axis. The point at $x = u${x equals u} sweeps a circle of radius $f(u)${f of u}, and the spin angle $v${v} is the second parameter.',
          do: async (s, o) => {
            const [, , , d, e] = o.items;
            await s.all(o.cone.fadeOut(), ...d.rows.map((r) => r.fadeOut()), d.cap.fadeOut());
            await s.all(...e.rows.map((r) => r.write()), o.sp.rotate(80, 22, { duration: 1200 }));
            await o.profile.draw({ duration: 1000 });
            await s.all(o.rev.grow({ duration: 2000 }), e.cap.fadeIn({ delay: 600 }));
            await o.sp.orbit(50, 4500);
          },
        },
      ],
    },

    // 3
    {
      id: 'try-match-param',
      kind: 'try',
      title: 'Your turn',
      say: 'Exam style. Select the two options where the map really parametrizes the surface.',
      prompt: 'Select the **TWO** options where $\\Phi$ parametrizes the given surface.',
      answer: { type: 'multi', value: ANS3 },
      choices: [
        { id: 'a', label: '$\\Phi = \\langle u\\cos v, u\\sin v, u^2\\rangle$; $\\ x^2 + y^2 = z^2$', why: 'This gives $x^2 + y^2 = u^2 = z$: a paraboloid, not the cone.' },
        { id: 'b', label: '$\\Phi = \\langle u, v^3 - 1, v\\rangle$; $\\ y = z^3 - 1$', why: 'Yes: $y = v^3 - 1 = z^3 - 1$, and every $(x, z)$ is reached with $u = x$, $v = z$.' },
        { id: 'c', label: '$\\Phi = \\langle \\cos u, \\sin v, 1\\rangle$; $\\ x^2 + y^2 = 1$', why: 'Two different angles: $\\cos^2 u + \\sin^2 v \\ne 1$ in general, and $z$ is stuck at 1.' },
        { id: 'd', label: '$\\Phi = \\langle 3\\cos u, 3\\sin u, v\\rangle$; $\\ x^2 + y^2 = 9$', why: 'Yes: $x^2 + y^2 = 9\\cos^2 u + 9\\sin^2 u = 9$, with $v$ free for the height.' },
        { id: 'e', label: '$\\Phi = \\langle v^2 - 1, u, v\\rangle$; $\\ z = x^2 - 1$', why: 'This gives $x = v^2 - 1 = z^2 - 1$: the roles of $x$ and $z$ are swapped.' },
      ],
      hint: 'Substitute the components of $\\Phi$ into the equation. Does it hold for every $u$ and $v$?',
      solution: [
        '**(b)** $x = u$, $y = v^3 - 1$, $z = v$: then $y = z^3 - 1$ always, and every point of that surface comes from $u = x$, $v = z$. ✓',
        '**(d)** $x^2 + y^2 = 9(\\cos^2 u + \\sin^2 u) = 9$ for every $u$, and $v$ runs over all heights. ✓',
        '**(a)** gives $x^2 + y^2 = u^2 = z$ (a paraboloid). **(c)** uses two different angles, so $x^2 + y^2 = \\cos^2 u + \\sin^2 v$ is not 1 in general; its image is the flat square $-1 \\le x, y \\le 1$ in the plane $z = 1$, not a cylinder. **(e)** satisfies $x = z^2 - 1$, not $z = x^2 - 1$.',
      ],
    },

    // 4
    {
      id: 'ellipsoid-param',
      title: 'Ellipsoids: stretch a sphere',
      scene(s) {
        const sp = s.space3d({ x: 670, y: 300, size: 420, range: [[-2.4, 2.4], [-3.4, 3.4], [-1.6, 1.6]], ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = sp.parametric(UNIT, { u: [0, TAU], v: [0, PI], color: C.blue, opacity: 0.65, mesh: [12, 6], res: [32, 18], along: 'v', visible: false });
        const tips = [[AX[0], 0, 0], [0, AX[1], 0], [0, 0, AX[2]]];
        const marks = sp.group3d({ visible: false });
        tips.forEach((q, i) => {
          sp.point(q, { color: [C.orange, C.teal, C.purple][i], r: 7, parent: marks });
          sp.label3d(q, `${n(AX[i])}`, { color: [C.orange, C.teal, C.purple][i], size: 32, anchor: ['above', 'below', 'right'][i], offset: [[0, -12], [0, 10], [12, 0]][i], backing: true, parent: marks });
        });
        const rows = rowsAt(s, [
          '\\langle \\sin\\varphi\\cos\\theta,\\ \\sin\\varphi\\sin\\theta,\\ \\cos\\varphi \\rangle',
          `\\langle \\col{orange}{${n(AX[0])}}\\sin\\varphi\\cos\\theta,\\ \\col{teal}{${n(AX[1])}}\\sin\\varphi\\sin\\theta,\\ \\cos\\varphi \\rangle`,
          `\\frac{x^2}{${n(AX[0] ** 2)}} + \\frac{y^2}{${n(AX[1] ** 2)}} + z^2`,
          '= \\sin^2\\varphi + \\cos^2\\varphi = 1',
          '0 \\le \\theta < 2\\pi,\\ \\ 0 \\le \\varphi \\le \\pi',
        ], { y0: 100, dy: 85, size: 30 });
        return { sp, S, marks, rows };
      },
      steps: [
        {
          say: 'Start from the unit sphere, written in spherical coordinates. To get an ellipsoid, scale each coordinate by its semi-axis: two in x, three in y, one in z.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await o.S.grow({ duration: 1400 });
            await o.rows[1].write();
            await s.all(o.S.setFn(ELL, { duration: 2000 }), o.marks.fadeIn({ delay: 1200 }));
          },
        },
        {
          say: 'Substitute to check it: $\\frac{x^2}{4} + \\frac{y^2}{9} + z^2${x squared over four plus y squared over nine plus z squared} comes out to sine squared phi plus cosine squared phi, which is one. And with theta all the way around and phi from zero to pi, it covers the whole ellipsoid.',
          do: async (s, o) => {
            await o.rows[2].write();
            await o.rows[3].write();
            await o.rows[4].write();
            await o.sp.orbit(50, 4500);
          },
        },
      ],
    },

    // 5
    {
      id: 'eliminate',
      title: 'From Φ back to an equation',
      scene(s) {
        const pad = s.scratch({ x: 40, y: 40, w: 440, h: 520, title: '$\\Phi = \\langle u + v,\\ u - v,\\ uv \\rangle$', visible: false });
        const sp = s.space3d({ x: 690, y: 300, size: 370, range: 3, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const sad = sp.parametric(SAD, { u: [-1.5, 1.5], v: [-1.5, 1.5], color: C.blue, opacity: 0.6, mesh: 8, res: 26, visible: false });
        const half = sp.parametric(HALF, { u: [-1.4, 1.4], v: [-1.4, 1.4], color: C.blue, opacity: 0.6, mesh: 8, res: 28, visible: false });
        const ray = half.isoCurve('v', 0, { color: C.yellow, width: 6, visible: false });
        return { pad, sp, sad, half, ray };
      },
      steps: [
        {
          say: 'Going back: solve for the parameters in terms of x and y, then substitute into z. Here $x + y = 2u${x plus y equals two u} and $x - y = 2v${x minus y equals two v}.',
          do: async (s, o) => {
            await s.all(o.pad.reveal(), o.sp.draw());
            await o.pad.add('x + y = 2u,\\ \\ x - y = 2v', { color: 'blue', tex: true });
            await o.pad.add(dfrac('z = uv = \\frac{x + y}{2}\\cdot\\frac{x - y}{2}'), { color: 'blue', tex: true });
          },
        },
        {
          say: 'So $z = \\frac{x^2 - y^2}{4}${z equals x squared minus y squared, over four}: a hyperbolic paraboloid, the saddle.',
          do: async (s, o) => {
            await o.pad.add(dfrac('\\col{green}{z = \\frac{x^2 - y^2}{4}}'), { tex: true });
            await o.sad.grow({ duration: 1600 });
          },
        },
        {
          say: 'Second example: $\\Phi = \\langle u^2, uv, v^2\\rangle${phi equals u squared, u v, v squared}. Multiply out: $y^2 = u^2v^2 = xz${y squared equals u squared v squared, which is x z}. So it lies on the surface $y^2 = xz${y squared equals x z}.',
          do: async (s, o) => {
            await s.all(o.sad.fadeOut(), o.pad.clear(), o.pad.retitle('$\\Phi = \\langle u^2,\\ uv,\\ v^2 \\rangle$'));
            await o.pad.add('y^2 = u^2v^2 = xz', { color: 'blue', tex: true });
            await o.half.grow({ duration: 1500 });
          },
        },
        {
          say: 'But squares are never negative, so $x = u^2${x equals u squared} and $z = v^2${z equals v squared} are both at least zero: $\\Phi${phi} only reaches that part. The whole x-axis lies on the surface, yet the curve $v = 0${v equals zero} traces only its nonnegative half.',
          do: async (s, o) => {
            await o.pad.add('x = u^2 \\ge 0,\\ \\ z = v^2 \\ge 0', { color: 'yellow', tex: true });
            await o.ray.draw({ duration: 900 });
            await o.sp.orbit(45, 4000);
          },
        },
      ],
    },

    // 6
    {
      id: 'fill-eliminate',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Eliminate the parameters, then decide how much of the surface you get.',
      prompt: 'For $\\Phi(u, v) = \\langle u,\\ v^2 - u^2,\\ v \\rangle$: find the surface it lies on (solve for $y$ in terms of $x$ and $z$), and how much of it $\\Phi$ covers.',
      lines: [
        ['y =', { id: 'y', answer: { type: 'expr', value: KEY6, vars: ['x', 'z'] }, hint: 'Which parameter equals $x$? Which equals $z$?' }],
        ['\\Phi \\text{ covers}', { id: 'cover', chips: ['\\text{the whole surface}', '\\text{only } y \\ge 0', '\\text{only } x \\ge 0'], answer: '\\text{the whole surface}', hint: 'Given any point $(x, y, z)$ of the surface, can you pick $u$ and $v$?' }],
      ],
      solution: [
        '$x = u$ and $z = v$, so $y = v^2 - u^2 = z^2 - x^2$: a saddle.',
        'Every point $(x, z^2 - x^2, z)$ of the surface is hit, by $u = x$, $v = z$: $\\Phi$ covers **the whole surface**.',
      ],
    },

    // 7
    {
      id: 'grid-curves',
      title: 'Grid curves and tangent vectors',
      scene(s) {
        const o = paraScene(s);
        o.rows = rowsAt(s, [
          '\\Phi = \\langle u,\\ v,\\ u^2 + v^2 \\rangle',
          `\\col{orange}{\\Phi_u} = \\langle 1, 0, 2u \\rangle = ${texVec(GU)}`,
          `\\col{teal}{\\Phi_v} = \\langle 0, 1, 2v \\rangle = ${texVec(GV)}`,
        ], { y0: 110, dy: 90, size: 32 });
        o.at = s.tex(`\\text{at } (u, v) = (${G0.join(', ')}):\\ \\ (${GP.map(n).join(', ')})`, { ...L, x: 40, y: 470, size: 30, color: C.muted, visible: false });
        return o;
      },
      steps: [
        {
          say: 'Take the graph $\\langle u, v, u^2 + v^2\\rangle${u, v, u squared plus v squared}, and the point one, one, two. Freeze $v${v} at one and vary $u${u}: you trace a curve on the surface, and its velocity is $\\Phi_u${phi sub u}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write(), o.S.grow({ duration: 1200 }));
            await s.all(o.dot0.draw(), o.at.fadeIn());
            await o.cu.draw({ duration: 1100 });
            await s.all(o.du.grow(), o.rows[1].write());
          },
        },
        {
          say: 'Freeze $u${u} instead and vary $v${v}: another curve through the same point, with velocity $\\Phi_v${phi sub v}.',
          do: async (s, o) => {
            await o.cv.draw({ duration: 1100 });
            await s.all(o.dv.grow(), o.rows[2].write());
          },
        },
        {
          say: 'Both curves lie in the surface, so both velocity vectors are tangent to it.',
          do: async (s, o) => {
            await o.sp.orbit(40, 4500);
          },
        },
      ],
    },

    // 8
    {
      id: 'normal',
      title: 'The normal: cross the two',
      scene(s) {
        const o = paraScene(s, { shown: true });
        o.sp.setCamera(PCAM[0] + 40, PCAM[1]);
        o.N = o.S.normalAt(...G0, { unit: false, length: 0.45, color: C.purple, label: '\\vec N', visible: false });
        o.TP = o.sp.tangentPlane(o.S, G0, { color: C.green, extent: 1.1, opacity: 0.5, lines: false, point: false, visible: false });
        o.rows = rowsAt(s, [
          '\\vec N = \\col{orange}{\\Phi_u} \\times \\col{teal}{\\Phi_v}',
          `\\quad = \\langle ${crossEntries(GU, GV).slice(0, 2).join(',\\ ')},`,
          `\\qquad\\ \\ ${crossEntries(GU, GV)[2]} \\rangle`,
          `\\quad = \\col{purple}{${texVec(GN)}}`,
          `${n(GN[0])}(x - 1) ${n(GN[1])}(y - 1) + (z - 2) = 0`,
          `\\col{green}{z = ${n(TPX)}x + ${n(TPY)}y ${n(TPC)}}`,
        ], { y0: 90, dy: 70, size: 28 });
        return o;
      },
      steps: [
        {
          say: 'Two tangent vectors span the tangent plane, so their cross product is perpendicular to the surface. That is the normal, $\\vec N = \\Phi_u \\times \\Phi_v${N equals phi sub u cross phi sub v}.',
          do: async (s, o) => {
            await o.sp.rotate(...PCAM, { duration: 1200 });
            await s.all(o.rows[0].write(), o.du.label?.fadeOut(), o.dv.label?.fadeOut());
          },
        },
        {
          say: 'Cross them entry by entry. First: zero times two minus two times one, minus two. Second: two times zero minus one times two, minus two. Third: one times one minus zero, one. So the normal is minus two, minus two, one.',
          do: async (s, o) => {
            await o.rows[1].write({ duration: 1300 });
            await o.rows[2].write({ duration: 600 });
            await o.rows[3].write();
            await o.N.grow();
          },
        },
        {
          say: 'Point plus normal gives the tangent plane: minus two times x minus one, minus two times y minus one, plus z minus two, equals zero. Solved for z, $z = 2x + 2y - 2${z equals two x plus two y minus two}.',
          do: async (s, o) => {
            await o.rows[4].write();
            await o.TP.draw();
            await o.rows[5].write();
            await o.sp.orbit(-30, 5000);
          },
        },
      ],
    },

    // 9
    {
      id: 'cone-normal',
      title: 'A normal on a cone',
      scene(s) {
        const sp = s.space3d({ x: 690, y: 300, size: 340, range: [[-2.7, 2.7], [-2.7, 4.5], [0, 3.8]], ticks: 0, floor: true, yaw: 48, pitch: 22, visible: false });
        const S = sp.parametric(CONE, { u: [0, TAU], v: [0, 2.7], color: C.blue, opacity: 0.45, mesh: [12, 5], res: [32, 10], along: 'v', visible: false });
        const dot0 = sp.point(KP, { color: C.ink, r: 7, visible: false });
        const { du, dv } = S.tangentsAt(...K0, { scale: 0.9, colors: [C.orange, C.teal], visible: false });
        const N = S.normalAt(...K0, { unit: false, length: 0.38, color: C.purple, label: '\\vec N', visible: false });
        const TP = sp.plane({ normal: KN, d: dot(KN, KP) }, { center: KP, extent: 1.2, color: C.green, opacity: 0.35, visible: false });
        const line = S.isoCurve('u', K0[0], { color: C.yellow, width: 6, visible: false });
        const rows = rowsAt(s, [
          `(${KP.map(n).join(', ')}):\\ \\ u = ${n(K0[0])},\\ v = ${n(K0[1])}`,
          `\\col{orange}{\\Phi_u} = \\langle -v\\sin u,\\ v\\cos u,\\ 0 \\rangle`,
          `\\qquad = ${texVec(KU)}`,
          `\\col{teal}{\\Phi_v} = \\langle \\cos u,\\ \\sin u,\\ 1 \\rangle`,
          `\\qquad = ${texVec(KV)}`,
          `\\vec N = ${crossTex(KU, KV, true)}`,
          `\\qquad = \\col{purple}{${texVec(KN)}}`,
          `${n(KN[1])}(y - 2) ${n(KN[2])}(z - 2) = 0:\\ \\col{green}{y = z}`,
        ], { y0: 75, dy: 62, size: 28 });
        return { sp, S, dot0, du, dv, N, TP, line, rows };
      },
      steps: [
        {
          say: 'The cone $\\langle v\\cos u, v\\sin u, v\\rangle${v cos u, v sine u, v} at the point zero, two, two. First find the parameters for the point: height two means $v = 2${v equals two}, and the point is straight out along y, so $u = \\frac{\\pi}{2}${u equals pi over two}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.S.grow({ duration: 1300 }));
            await s.all(o.dot0.draw(), o.rows[0].write());
          },
        },
        {
          say: 'Differentiate and plug in: $\\Phi_u${phi sub u} is minus two, zero, zero, pointing around the circle, and $\\Phi_v${phi sub v} is zero, one, one, pointing up the cone.',
          do: async (s, o) => {
            await s.all(o.rows[1].write(), o.rows[2].write({ delay: 500 }), o.du.grow());
            await s.all(o.rows[3].write(), o.rows[4].write({ delay: 500 }), o.dv.grow());
          },
        },
        {
          say: 'Cross them entry by entry: zero minus zero, then zero minus minus two, then minus two minus zero. The normal is zero, two, minus two.',
          do: async (s, o) => {
            await o.rows[5].write({ duration: 1500 });
            await s.all(o.rows[6].write(), o.N.grow());
          },
        },
        {
          say: 'The tangent plane is $y = z${y equals z}. Notice it touches the cone along an entire line through the vertex, not just at one point.',
          do: async (s, o) => {
            await o.rows[7].write();
            await o.TP.fadeIn({ shift: [0, 0] });
            await o.line.draw({ duration: 1000 });
            await o.sp.orbit(-30, 4000);
          },
        },
      ],
    },

    // 10
    {
      id: 'try-normal-order',
      kind: 'try',
      title: 'Your turn',
      say: 'Which way does the normal point? Picture the two tangent vectors first.',
      prompt: 'For the cylinder $\\Phi(u, v) = \\langle 3\\cos u,\\ 3\\sin u,\\ v \\rangle$, the normal $\\Phi_u \\times \\Phi_v$ points:',
      figure(s) {
        const sp = s.space3d({ x: 480, y: 320, size: 500, range: [[-3.4, 3.4], [-3.4, 3.4], [0, 4]], ticks: 0, floor: true, yaw: CAM[0], pitch: CAM[1] });
        const S = sp.parametric(CYL, { u: [0, TAU], v: [0, CYL_V], color: C.blue, opacity: 0.5, mesh: [12, 4], res: [36, 6] });
        // Φ_u has length 3 and Φ_v length 1: scale them apart so both arrows read at figure size
        const opts = { colors: [C.orange, C.teal], width: 8, labelSize: 60 };
        S.tangentsAt(0.6, 2, { scale: 0.55, ...opts }).dv.remove();
        S.tangentsAt(0.6, 2, { scale: 1.6, ...opts }).du.remove();
      },
      answer: { type: 'choice', value: 'out' },
      choices: [
        { id: 'out', label: 'Outward, away from the z-axis', why: '$\\Phi_u \\times \\Phi_v = \\langle 3\\cos u, 3\\sin u, 0 \\rangle$ points away from the axis.' },
        { id: 'in', label: 'Inward, toward the z-axis', why: "That's $\\Phi_v \\times \\Phi_u$: reversing the order flips it." },
        { id: 'up', label: 'Straight up', why: 'The normal is perpendicular to $\\Phi_v = \\langle 0, 0, 1 \\rangle$, so it is horizontal.' },
      ],
      hint: '$\\Phi_u = \\langle -3\\sin u, 3\\cos u, 0 \\rangle$ and $\\Phi_v = \\langle 0, 0, 1 \\rangle$. Cross them in this order.',
      solution: [
        '$\\Phi_u = \\langle -3\\sin u,\\ 3\\cos u,\\ 0 \\rangle$ (around the circle) and $\\Phi_v = \\langle 0, 0, 1 \\rangle$ (up).',
        '$\\Phi_u \\times \\Phi_v = \\langle 3\\cos u \\cdot 1 - 0,\\ 0 - (-3\\sin u)\\cdot 1,\\ 0 \\rangle = \\langle 3\\cos u,\\ 3\\sin u,\\ 0 \\rangle$: the position\'s horizontal part, pointing **outward**.',
        'Right-hand check: fingers along the circle (counter-clockwise), curl them up: the thumb points out. In the other order the normal points in.',
      ],
    },

    // 11
    {
      id: 'mistake-coverage',
      title: 'The trap: checking only the equation',
      scene(s) {
        const sp = s.space3d({ x: 670, y: 300, size: 360, range: 2.2, ticks: 0, yaw: CAM[0], pitch: 22, visible: false });
        const ghost = sp.parametric(OTHER, { u: [-1.4, 1.4], v: [-1.4, 1.4], color: C.muted, opacity: 0.22, mesh: 6, res: 24, visible: false });
        const half = sp.parametric(HALF, { u: [-1.4, 1.4], v: [-1.4, 1.4], color: C.blue, opacity: 0.65, mesh: 8, res: 28, visible: false });
        const rows = rowsAt(s, [
          '\\Phi = \\langle u^2,\\ uv,\\ v^2 \\rangle',
          'y^2 = xz\\ \\ \\col{green}{\\checkmark}',
          '\\text{but } x \\ge 0,\\ z \\ge 0 \\text{ only}',
        ], { y0: 120, dy: 85, size: 34 });
        const stamp = s.stamp('half missing', { x: 220, y: 450, color: 'yellow', size: 32 });
        return { sp, ghost, half, rows, stamp };
      },
      steps: [
        {
          say: "Here's the trap. Substituting proves that $\\Phi${phi} lies on the surface $y^2 = xz${y squared equals x z}. It does not prove that $\\Phi${phi} covers all of it.",
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await s.all(o.half.grow({ duration: 1400 }), o.rows[1].write());
          },
        },
        {
          say: 'The whole surface is a double cone, and the half with x and z negative is never reached. So always ask the second question: is every point of the surface hit?',
          do: async (s, o) => {
            await o.ghost.grow({ duration: 1400 });
            await o.rows[2].write();
            await o.stamp.slam();
            await o.sp.orbit(50, 4500);
          },
        },
      ],
    },

    // lab
    {
      id: 'lab-coverage',
      kind: 'lab',
      title: 'Covering a surface in the lab',
      say: 'Here is the surface calculator from the lab. Type any $\\Phi${phi} and it draws the surface, its normals and its area, so you can see whether you covered the whole surface exactly once.',
      prompt: 'The lab\u2019s **surface calculator** draws any $\\Phi(u, v)$, its normals $\\Phi_u \\times \\Phi_v$ and its area: the picture answers the second question, whether $\\Phi$ covers all of the surface.',
      tool: 'flux',
      hide: ['presets', 'notes', 'F', 'arrows', 'ambient', 'boundary'],
      example: {
        values: { Phi: ['u', 'v', 'u^2 + v^2'], U: ['-1.5', '1.5'], V: ['-1.5', '1.5'], flip: false, F: ['x', 'y', '0'], normals: true },
        steps: [
          { note: 'The graph $z = x^2 + y^2$ written as $\\Phi = \\langle u, v, u^2 + v^2\\rangle$. The normals are $\\Phi_u \\times \\Phi_v = \\langle -2u, -2v, 1\\rangle$: always pointing up, into the bowl.' },
          { note: 'The trap from the board: $\\Phi = \\langle u^2, uv, v^2\\rangle$ satisfies $y^2 = xz$, but only the half with $x, z \\ge 0$ is drawn. Turn it around: the other half is missing.', values: { Phi: ['u^2', 'u v', 'v^2'], U: ['-1', '1'], V: ['-1', '1'] } },
        ],
      },
      task: {
        prompt: 'Parametrize the whole cylinder $x^2 + y^2 = 9$, $0 \\le z \\le 4$, going around **exactly once**, with the normals pointing **outward** (use the flip toggle if they point in). The area should be $24\\pi$.',
        check(snap, h) {
          const r = snap.results;
          if (r.error) return r.error;
          if (typeof r.area !== 'number') return false;
          const [x, y] = snap.values.Phi ?? [];
          if (!h.sameExpr(`(${x})^2 + (${y})^2`, '9', ['u', 'v'])) return 'Every point should satisfy $x^2 + y^2 = 9$: try $x = 3\\cos u$, $y = 3\\sin u$.';
          if (h.near(r.area, 12 * Math.PI, 1e-3)) return 'The area is $12\\pi$: only half the cylinder is covered. Let the angle run all the way around.';
          if (h.near(r.area, 48 * Math.PI, 1e-3)) return 'The area is $48\\pi$: the surface is covered twice. Once around is enough.';
          if (!h.near(r.area, 24 * Math.PI, 1e-3)) return `The area is $${r.area.toFixed(3)}$, not $24\\pi \\approx 75.398$: check the angle and the height ranges.`;
          if (!(r.flux > 0)) return 'The cylinder is right, but the normals point in toward the axis. Flip them so they point outward.';
          return true;
        },
        hint: 'Use the angle and the height as parameters: $\\Phi = \\langle 3\\cos u, 3\\sin u, v\\rangle$; what ranges cover it once?',
        solution: { values: { Phi: ['3cos u', '3sin u', 'v'], U: ['0', '2pi'], V: ['0', '4'], flip: false }, note: '$\\Phi = \\langle 3\\cos u, 3\\sin u, v\\rangle$ with $0 \\le u \\le 2\\pi$, $0 \\le v \\le 4$. Here $\\Phi_u \\times \\Phi_v = \\langle 3\\cos u, 3\\sin u, 0\\rangle$ already points outward; the area is $2\\pi \\cdot 3 \\cdot 4 = 24\\pi$.' },
        success: '**The whole cylinder, once, outward.** The equation only says $\\Phi$ stays on the surface; the ranges decide how much of it you cover, and the order of the cross product decides the side.',
      },
    },

    // 12
    {
      id: 'wo-surface-plane',
      kind: 'workout',
      title: 'Work it out',
      say: 'A full problem, the way it shows up on exams: parametrize, find the parameters of the point, cross, and write the plane.',
      prompt: 'Parametrize the cone $x^2 + y^2 = 4z^2$, then find the tangent plane at $(0, 4, 2)$. Enter the plane\'s equation in `x`, `y`, `z`.',
      answer: { type: 'equation', value: KEY12, vars: ['x', 'y', 'z'] },
      hints: ['At height $v$ the cross-section is the circle $x^2 + y^2 = 4v^2$: radius $2v$.', 'Find $u$ and $v$ for the point $(0, 4, 2)$ before you plug into $\\Phi_u$ and $\\Phi_v$.'],
      solution: [
        'At height $z = v$ the cone is a circle of radius $2v$, so $\\Phi(u, v) = \\langle 2v\\cos u,\\ 2v\\sin u,\\ v \\rangle$. Check: $x^2 + y^2 = 4v^2 = 4z^2$ ✓.',
        `The point $(${WP.map(n).join(', ')})$: $v = ${n(W0[1])}$ and $u = ${n(W0[0])}$ (straight out along $y$).`,
        `$\\Phi_u = \\langle -2v\\sin u,\\ 2v\\cos u,\\ 0 \\rangle = ${texVec(WU)}$ and $\\Phi_v = \\langle 2\\cos u,\\ 2\\sin u,\\ 1 \\rangle = ${texVec(WV)}$.`,
        `$\\vec N = \\Phi_u \\times \\Phi_v = ${texVec(WN)}$, parallel to $\\langle 0, 1, -2 \\rangle$. The plane: $(y - 4) - 2(z - 2) = 0$, that is $y - 2z = 0$.`,
        'Check: $\\vec N \\cdot \\Phi_u = 0$ and $\\vec N \\cdot \\Phi_v = 0$, and the plane contains the whole ruling $\\langle 0, 2t, t \\rangle$ of the cone, as tangent planes to cones do.',
      ],
    },

    // 13
    {
      id: 'cp-normal',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: why is the cross product of the two partials normal to the surface?',
      prompt: 'Why is $\\Phi_u \\times \\Phi_v$ normal to the surface? What changes if you swap the order?',
      points: [
        '$\\Phi_u$ and $\\Phi_v$ are the velocities of the grid curves through the point, which lie in the surface, so both are tangent to it.',
        'Together they span the tangent plane (when they are not parallel).',
        'The cross product is perpendicular to both, hence to the tangent plane: it is normal to the surface.',
        'Swapping the order gives $\\Phi_v \\times \\Phi_u = -\\Phi_u \\times \\Phi_v$: the same line, the opposite direction.',
      ],
    },

    // 14
    {
      id: 'summary-surfaces',
      title: 'What you have now',
      scene(s) {
        const mk = (x, range, size = 240) => s.space3d({ x, y: 245, size, range, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const a = mk(175, [[-3.4, 3.4], [-3.4, 3.4], [0, 4.4]]);
        const cyl = a.parametric(CYL, { u: [0, TAU], v: [0, CYL_V], color: C.blue, opacity: 0.55, mesh: [12, 4], res: [32, 6], visible: false });
        const b = mk(480, 3);
        const sad = b.parametric(SAD, { u: [-1.5, 1.5], v: [-1.5, 1.5], color: C.blue, opacity: 0.6, mesh: 8, res: 24, visible: false });
        const c = mk(785, [[-1.7, 1.7], [-1.7, 1.7], [0, 4.6]], 210);
        const par = c.parametric(PARAB, { u: [-1.5, 1.5], v: [-1.5, 1.5], color: C.blue, opacity: 0.5, mesh: 8, res: 24, visible: false });
        const N = par.normalAt(...G0, { unit: false, length: 0.4, color: C.purple, visible: false });
        const TP = c.tangentPlane(par, G0, { color: C.green, extent: 0.8, lines: false, point: false, visible: false });
        const caps = [
          s.text('bend a flat domain', { x: 175, y: 470, size: 30, visible: false }),
          s.text('eliminate, check', { x: 480, y: 470, size: 30, visible: false }),
          s.tex('\\vec N = \\Phi_u \\times \\Phi_v', { x: 785, y: 470, size: 32, visible: false }),
        ];
        const next = s.text('Chapter 2 done. Next: limits and partial derivatives', { x: 480, y: 530, size: 30, color: C.muted, visible: false });
        return { a, cyl, b, sad, c, par, N, TP, caps, next };
      },
      steps: [
        {
          say: 'A parametric surface bends a flat domain into space, and its grid curves are the images of the domain\'s lines.',
          do: async (s, o) => {
            await s.all(o.a.draw(), o.caps[0].fadeIn());
            await o.cyl.grow({ along: 'u', duration: 1400 });
          },
        },
        {
          say: 'To recognize one, eliminate the parameters; then check that it covers the whole surface.',
          do: async (s, o) => {
            await s.all(o.b.draw(), o.caps[1].fadeIn());
            await o.sad.grow({ duration: 1300 });
          },
        },
        {
          say: 'And $\\vec N = \\Phi_u \\times \\Phi_v${N equals phi sub u cross phi sub v} gives normals and tangent planes. That finishes chapter two; next, limits and partial derivatives of functions of several variables.',
          do: async (s, o) => {
            await s.all(o.c.draw(), o.par.grow({ duration: 1100 }), o.caps[2].fadeIn());
            await s.all(o.N.grow(), o.TP.draw({ delay: 300 }));
            await s.all(o.next.fadeIn(), o.a.orbit(40, 4000), o.b.orbit(40, 4000), o.c.orbit(40, 4000));
          },
        },
      ],
    },
  ],
};
