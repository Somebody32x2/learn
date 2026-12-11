/**
 * Lecture 34 · Flux integrals (Workbook 5.4). Design: calc3/PLAN.md § 34.
 * Every surface is a parametrization Φ written once below; its normal Φ_u × Φ_v, every flux on stage and every
 * answer key is computed from it with core/calc.js (flux, integrate2, cross) and checked at import against the
 * closed forms the narration speaks (32π, 8π, 24π, −π, 1/2); a mismatch throws.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile } from '../../lectern/src/core/expr.js';
import { cross, diff, dot, flux, integrate2, linspace, norm, scale, texNum } from '../../lectern/src/core/calc.js';
import { P } from '../../lectern/src/viz/surface.js';

// ---------------------------------------------------------------- helpers

const TAU = 2 * Math.PI;
const PI = Math.PI;
function assert(ok, what) {
  if (!ok) throw new Error(`flux.js: ${what}`);
}
const close = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const closeV = (a, b, tol = 1e-6) => a.every((x, i) => close(x, b[i], tol));
/** Φ_u × Φ_v at (u, v), by central differences. */
function normalOf(Phi, u, v) {
  const Pu = [0, 1, 2].map((i) => diff((s) => Phi(s, v)[i], u));
  const Pv = [0, 1, 2].map((i) => diff((s) => Phi(u, s)[i], v));
  return cross(Pu, Pv);
}
/** An exact answer string (what a learner types), checked against the computed value. */
function keyed(text, value, what) {
  const v = compile(text)();
  assert(close(v, value, 1e-7), `${what}: ${text} = ${v}, computed ${value}`);
  return text;
}
/** value = (p/q)·π as typed text ('32pi', '27pi/2'); throws unless q ≤ 12. */
function piText(value) {
  const x = value / PI;
  for (let q = 1; q <= 12; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-8 * Math.max(1, Math.abs(x))) return keyed(q === 1 ? `${p === 1 ? '' : p === -1 ? '-' : p}pi` : `${p}pi/${q}`, value, 'piText');
  }
  throw new Error(`flux.js: ${value} is not a simple multiple of π`);
}
const UV = linspace(0.2, 2.9, 5).flatMap((u) => linspace(0.3, 5.9, 5).map((v) => [u, v]));
const radial = (x, y, z) => [x, y, z];
/** Camera conventions (calc3/AUTHORING-notes): the default view. */
const CAM = [-35, 20];

// ---------------------------------------------------------------- data

/** Beat 1: a 2 × 2 patch at height 1 in the upward flow F = ⟨0, 0, 1⟩, tilted by α about its middle line. */
const UP = () => [0, 0, 1];
const tilt = (a, z = 1) => (u, v) => [u, v * Math.cos(a), z + v * Math.sin(a)];
const shadowOf = (a) => (u, v) => [u, v * Math.cos(a), 0.02];
const TILTS = [0, PI / 3, PI / 2];
const TILT_FLUX = TILTS.map((a) => flux(UP, tilt(a), -1, 1, -1, 1));
TILTS.forEach((a, i) => assert(close(TILT_FLUX[i], 4 * Math.cos(a), 1e-8), 'tilted patch flux = 4 cos α'));
const TILT_DEG = ['0^\\circ', '60^\\circ', '90^\\circ'];

/** Beat 4 (and the workout): the sphere ρ = 2 as Φ(φ, θ), outward N = Φ_φ × Φ_θ = 2 sin φ Φ. */
const sphereOf = (R) => (ph, th) => [R * Math.sin(ph) * Math.cos(th), R * Math.sin(ph) * Math.sin(th), R * Math.cos(ph)];
const SPH_R = 2;
const SPH = sphereOf(SPH_R);
assert(UV.every(([ph, th]) => closeV(normalOf(SPH, ph, th), scale(SPH_R * Math.sin(ph), SPH(ph, th)), 1e-6)), 'sphere N = 2 sin φ Φ');
assert(UV.every(([ph, th]) => close(dot(radial(...SPH(ph, th)), normalOf(SPH, ph, th)), 8 * Math.sin(ph), 1e-6)), 'F·N = 8 sin φ');
const SPH_FLUX = flux(radial, SPH, 0, PI, 0, TAU);
const SPH_KEY = keyed('32pi', SPH_FLUX, 'sphere flux');

/** Beats 3, 5, 10: the dome z = 4 − x² − y² over the disk r ≤ 2, upward; F = ⟨y, x, z⟩. */
const DOME_G = (x, y) => 4 - x * x - y * y;
const DOME = (r, th) => [r * Math.cos(th), r * Math.sin(th), DOME_G(r * Math.cos(th), r * Math.sin(th))];
const F5 = (x, y, z) => [y, x, z];
assert(UV.every(([r, th]) => {
  const [x, y] = DOME(r, th);
  return closeV(normalOf(DOME, r, th), scale(r, [2 * x, 2 * y, 1]), 1e-6);
}), 'dome N = r⟨2x, 2y, 1⟩ (upward)');
const DOME_FLUX = flux(F5, DOME, 0, 2, 0, TAU);
assert(close(DOME_FLUX, 8 * PI, 1e-7), 'dome flux 8π');
assert(close(integrate2((r, th) => 4 * r * r * Math.cos(th) * Math.sin(th) * r, 0, 2, 0, TAU), 0, 1e-6), 'the 4xy term integrates to 0');
/**
 * The trap of beat 10: dotting with N and then also multiplying by |N|, i.e. ∬_D (F·⟨2x, 2y, 1⟩)·√(1 + 4x² + 4y²) dA.
 * In polar form (dA = r dr dθ) the integrand is checked against (F·N)|N|/r from the parametrization's own normal.
 */
const wrongIntegrand = (r, th) => (4 * r * r * Math.cos(th) * Math.sin(th) + 4 - r * r) * Math.sqrt(1 + 4 * r * r) * r;
assert(UV.every(([r, th]) => {
  const N = normalOf(DOME, r / 1.5, th);
  return close(wrongIntegrand(r / 1.5, th), (dot(F5(...DOME(r / 1.5, th)), N) * norm(N)) / (r / 1.5), 1e-6);
}), 'the |N| trap integrand');
const DOME_WRONG = integrate2(wrongIntegrand, 0, 2, 0, TAU);
const WRONG_TEX = String(Number(DOME_WRONG.toPrecision(4)));

/** Beat 7: the cylinder x² + y² = 4, 0 ≤ z ≤ 3, Φ(θ, z), outward. */
const CYL_R = 2;
const CYL_H = 3;
const CYL = (th, z) => [CYL_R * Math.cos(th), CYL_R * Math.sin(th), z];
assert(UV.every(([th, z]) => closeV(normalOf(CYL, th, z), [CYL_R * Math.cos(th), CYL_R * Math.sin(th), 0], 1e-6)), 'cylinder N');
assert(UV.every(([th, z]) => close(dot(radial(...CYL(th, z)), normalOf(CYL, th, z)), CYL_R * CYL_R, 1e-6)), 'F·N = 4');
const CYL_FLUX = flux(radial, CYL, 0, TAU, 0, CYL_H);
assert(close(CYL_FLUX, 24 * PI, 1e-7), 'cylinder flux 24π');

/** Beat 8: the triangle x + y + z = 1 in the first octant as a graph over its shadow, upward. */
const TRI = (x, y) => [x, y, 1 - x - y];
const TRI_N = normalOf(TRI, 0.2, 0.3);
assert(closeV(TRI_N, [1, 1, 1]), 'triangle N = ⟨1, 1, 1⟩');
const TRI_FN = dot(radial(...TRI(0.2, 0.3)), TRI_N); // F·N = x + y + z = 1 on the plane
const TRI_FLUX = flux(radial, TRI, 0, 1, 0, (x) => 1 - x);
assert(close(TRI_FN, 1) && close(TRI_FLUX, 0.5, 1e-8), 'triangle flux 1/2');

/** Beat 9: the sideways bowl y = x² + z², 0 ≤ y ≤ 1, outward (away from the y-axis); F = ⟨0, y, −z⟩. */
const BOWL = (u, v) => [u, u * u + v * v, v];
const BOWL_P = (r, th) => [r * Math.cos(th), r * r, r * Math.sin(th)]; // the same surface in polar form, for drawing
const F9 = (x, y, z) => [0, y, -z];
assert(UV.every(([u, v]) => closeV(normalOf(BOWL, u / 3, v / 6), [(2 * u) / 3, -1, (2 * v) / 6], 1e-6)), 'bowl N = ⟨2u, −1, 2v⟩');
assert(UV.every(([u, v]) => close(dot(F9(...BOWL(u, v)), normalOf(BOWL, u, v)), -u * u - 3 * v * v, 1e-6)), 'bowl F·N');
assert(UV.every(([u, v]) => close(dot(F9(...BOWL_P(u / 3, v)), normalOf(BOWL_P, u / 3, v)), (u / 3) * -(((u / 3) * Math.cos(v)) ** 2 + 3 * ((u / 3) * Math.sin(v)) ** 2), 1e-6)), 'polar bowl: F·N = r(−u² − 3v²)');
const BOWL_FLUX = flux(F9, BOWL_P, 0, 1, 0, TAU);
assert(close(BOWL_FLUX, -PI, 1e-7), 'bowl flux −π');
assert(UV.every(([r, th]) => normalOf(BOWL_P, r / 3, th)[1] < 0), 'polar bowl normal points outward');

// ---------------------------------------------------------------- workout: flux through spheres and domes

/**
 * Two kinds: F = a⟨x, y, z⟩ outward through the sphere ρ = R (flux 4πaR³), and F = a⟨x, y, z⟩ upward through the
 * dome z = c − x² − y², z ≥ 0 (F·N = a(c + r²), flux 3πac²/2). Keys are computed with calc.flux on the
 * parametrization and checked against those closed forms.
 */
const aTex = (a) => (a === 1 ? '' : String(a));
function fluxItem({ kind, a, R, c }) {
  const F = (x, y, z) => [a * x, a * y, a * z];
  const Ftex = `\\vec F = ${a === 1 ? '' : a}\\langle x, y, z\\rangle`;
  if (kind === 'sphere') {
    const value = flux(F, sphereOf(R), 0, PI, 0, TAU);
    assert(close(value, 4 * PI * a * R ** 3, 1e-7), 'workout sphere');
    const key = piText(value);
    const R2 = R * R;
    return {
      prompt: `Compute the flux of $${Ftex}$ outward through the sphere $x^2 + y^2 + z^2 = ${R2}$.`,
      answer: { type: 'number', value: key },
      hints: [
        `Parametrize by $\\Phi(\\varphi, \\theta) = ${aTex(R)}\\langle \\sin\\varphi\\cos\\theta, \\sin\\varphi\\sin\\theta, \\cos\\varphi\\rangle$. Then $\\vec N = \\Phi_\\varphi\\times\\Phi_\\theta = ${aTex(R)}\\sin\\varphi\\,\\Phi$, pointing outward.`,
        `$\\vec F\\cdot\\vec N = ${aTex(a)}\\Phi\\cdot ${aTex(R)}\\sin\\varphi\\,\\Phi = ${aTex(a * R * R2)}\\sin\\varphi$, because $|\\Phi|^2 = ${R2}$.`,
      ],
      solution: [
        `Parametrize the sphere: $\\Phi(\\varphi, \\theta) = \\langle ${aTex(R)}\\sin\\varphi\\cos\\theta,\\ ${aTex(R)}\\sin\\varphi\\sin\\theta,\\ ${aTex(R)}\\cos\\varphi\\rangle$, $0 \\le \\varphi \\le \\pi$, $0 \\le \\theta \\le 2\\pi$. Its normal $\\vec N = \\Phi_\\varphi\\times\\Phi_\\theta = ${aTex(R)}\\sin\\varphi\\,\\Phi$ is a positive multiple of $\\Phi$, so it points outward: no sign change.`,
        `On the sphere $\\vec F = ${aTex(a)}\\Phi$, so $\\vec F\\cdot\\vec N = ${aTex(a * R)}\\sin\\varphi\\,|\\Phi|^2 = ${aTex(a * R * R2)}\\sin\\varphi$.`,
        `$$\\iint_S \\vec F\\cdot d\\vec S = \\int_0^{2\\pi}\\!\\!\\int_0^{\\pi} ${aTex(a * R * R2)}\\sin\\varphi\\,d\\varphi\\,d\\theta = \\int_0^{2\\pi}\\Big[-${aTex(a * R * R2)}\\cos\\varphi\\Big]_0^{\\pi}\\,d\\theta = \\int_0^{2\\pi} ${texNum(2 * a * R * R2)}\\,d\\theta = ${texNum(value)}.$$`,
        `Check another way: on the sphere $\\vec F$ is parallel to the outward unit normal with $\\vec F\\cdot\\hat n = ${texNum(a * R)}$, so the flux is $${texNum(a * R)}\\cdot\\text{area} = ${texNum(a * R)}\\cdot 4\\pi\\cdot ${R2} = ${texNum(value)}$.`,
      ],
    };
  }
  const Phi = (r, th) => [r * Math.cos(th), r * Math.sin(th), c - r * r];
  const rc = Math.sqrt(c);
  const value = flux(F, Phi, 0, rc, 0, TAU);
  assert(close(value, (3 * PI * a * c * c) / 2, 1e-7), 'workout dome');
  const key = piText(value);
  const rTex = texNum(rc);
  return {
    prompt: `Compute the flux of $${Ftex}$ upward through the part of the paraboloid $z = ${c} - x^2 - y^2$ with $z \\ge 0$.`,
    answer: { type: 'number', value: key },
    hints: [
      `For a graph $z = g(x, y)$ the upward normal is $\\langle -g_x, -g_y, 1\\rangle = \\langle 2x, 2y, 1\\rangle$.`,
      `$\\vec F\\cdot\\vec N = ${aTex(a)}(2x^2 + 2y^2 + z)$ with $z = ${c} - x^2 - y^2$: that's $${aTex(a)}(${c} + x^2 + y^2)$. Use polar coordinates over the disk $r \\le ${rTex}$.`,
    ],
    solution: [
      `Parametrize as a graph, $\\Phi(x, y) = \\langle x, y, ${c} - x^2 - y^2\\rangle$ over the disk $x^2 + y^2 \\le ${c}$ (where $z \\ge 0$). Then $\\vec N = \\Phi_x\\times\\Phi_y = \\langle 2x, 2y, 1\\rangle$: its $z$-component is positive, so it points up.`,
      `On the surface, $\\vec F\\cdot\\vec N = ${aTex(a)}\\big(2x^2 + 2y^2 + (${c} - x^2 - y^2)\\big) = ${aTex(a)}(${c} + x^2 + y^2)$.`,
      `In polar coordinates ($x^2 + y^2 = r^2$, $dA = r\\,dr\\,d\\theta$; the disk is $0 \\le r \\le ${rTex}$, $0 \\le \\theta \\le 2\\pi$): $$\\iint_S \\vec F\\cdot d\\vec S = \\iint_D ${aTex(a)}(${c} + x^2 + y^2)\\,dA = \\int_0^{2\\pi}\\!\\!\\int_0^{${rTex}} ${aTex(a)}(${c} + r^2)\\,r\\,dr\\,d\\theta$$ $$= \\int_0^{2\\pi} ${aTex(a)}\\Big[\\frac{${c}r^2}{2} + \\frac{r^4}{4}\\Big]_0^{${rTex}}\\,d\\theta = \\int_0^{2\\pi} ${texNum((3 * a * c * c) / 4)}\\,d\\theta = ${texNum(value)}.$$`,
      `Check: computed numerically from the parametrization, the flux is $\\approx ${value.toPrecision(6)}$, the same as $${texNum(value)}$.`,
    ],
  };
}
const WO_FLUX = fluxItem({ kind: 'sphere', a: 1, R: SPH_R });
assert(WO_FLUX.answer.value === SPH_KEY, "wo-flux is PLAN's 32π");

// ---------------------------------------------------------------- scene helpers

/** Left-column formula rows (AUTHORING-notes: anchored at their left edge). */
const rowAt = (s, x = 45, size = 32) => (t, y, o = {}) => s.tex(t, { x, y, size, anchor: [0, 0.5], visible: false, ...o });
/** The dome of beats 3, 5 and 10, in a space on the right. */
function domeSpace(s, { x = 690, y = 300, size = 400, visible = false } = {}) {
  const sp = s.space3d({ x, y, size, range: [[-2.3, 2.3], [-2.3, 2.3], [0, 4.4]], ticks: 1, floor: true, yaw: CAM[0], pitch: CAM[1], visible });
  const S = sp.surface(DOME_G, { domain: { disk: 2 }, color: C.blue, opacity: 0.7, mesh: 8, res: 28, visible });
  return { sp, S };
}
/** The sideways bowl in a space; normals and flux arrows are made by the caller. */
function bowlSpace(s, { x = 690, y = 290, size = 400, visible = false } = {}) {
  const sp = s.space3d({ x, y, size, range: [[-1.5, 1.5], [-0.4, 1.7], [-1.5, 1.5]], ticks: 1, yaw: CAM[0], pitch: CAM[1], visible });
  const S = sp.parametric(BOWL_P, { u: [0, 1], v: [0, TAU], res: [12, 32], edges: ['u1'], color: C.blue, opacity: 0.6, mesh: [5, 12], visible });
  return { sp, S };
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'flux',
  title: 'Flux integrals',
  goals: [
    'Orient a surface (a continuous choice of normal; outward for closed surfaces) and see what flux measures',
    'Compute $\\iint_S \\vec F\\cdot d\\vec S = \\iint_D \\vec F(\\Phi(u,v))\\cdot(\\Phi_u\\times\\Phi_v)\\,du\\,dv$, flipping the sign when $\\vec N$ points the wrong way',
    'Use the standard normals: graphs $\\langle -g_x, -g_y, 1\\rangle$, spheres $R\\sin\\varphi\\,\\Phi$, cylinders $\\langle R\\cos\\theta, R\\sin\\theta, 0\\rangle$',
  ],
  beats: [
    // 1
    {
      id: 'through',
      title: 'How much crosses?',
      scene(s) {
        const sp = s.space3d({ x: 680, y: 300, size: 400, range: [[-1.6, 1.6], [-1.6, 1.6], [0, 2.4]], ticks: 0, floor: true, yaw: CAM[0], pitch: 16, visible: false });
        const flow = sp.field(UP, { grid: [4, 4, 3], bounds: [[-1.3, 1.3], [-1.3, 1.3], [0.35, 2.05]], scale: 0.42, color: C.muted, width: 2.5, visible: false });
        const S = sp.parametric(tilt(0), { u: [-1, 1], v: [-1, 1], res: [6, 6], color: C.blue, opacity: 0.55, mesh: 4, clip: false, visible: false });
        const shadow = sp.parametric(shadowOf(0), { u: [-1, 1], v: [-1, 1], res: [4, 4], color: C.yellow, opacity: 0.5, mesh: false, clip: false, shade: false, visible: false });
        const arrows = S.flux(UP, { n: 4, scale: 0.5, visible: false });
        const N = S.normalAt(0, 0, { length: 0.9, color: C.purple, label: '\\hat n', visible: false });
        const row = rowAt(s, 45, 34);
        const def = row('\\text{flux} = \\text{flow through } S', 90);
        const comp = row('\\text{only } \\vec F\\cdot\\hat n \\text{ counts}', 160);
        const read = row(`\\alpha = ${TILT_DEG[0]}:\\ \\ \\text{flux} = ${texNum(TILT_FLUX[0])}`, 260, { color: C.green });
        const formula = row('= |\\vec F|\\,(\\text{area})\\cos\\alpha', 330, { size: 32 });
        const shade = row('\\col{yellow}{\\text{shadow}} = \\text{what it catches}', 450, { size: 30 });
        return { sp, flow, S, shadow, arrows, N, def, comp, read, formula, shade };
      },
      steps: [
        {
          say: 'Picture a steady flow straight up, and hold a square net in it. Flux measures how much of the flow passes through the surface each second.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.def.write());
            await o.flow.grow();
            await o.S.grow({ duration: 1000 });
            await o.arrows.draw({ lag: 40 });
          },
        },
        {
          say: 'Only the part of the flow along the normal counts: $\\vec F\\cdot\\hat n${F dot n hat}. Flat like this, all of it goes through: a flux of four, the area.',
          do: async (s, o) => {
            await o.N.grow();
            await o.comp.write();
            await o.read.write();
          },
        },
        {
          say: 'Now tilt the net. The normal turns away from the flow, and less gets through: at sixty degrees, half as much. Its shadow on the floor shrinks the same way.',
          do: async (s, o) => {
            await o.arrows.fadeOut();
            await o.shadow.fadeIn({ shift: [0, 0] });
            await s.all(o.S.setFn(tilt(TILTS[1]), { duration: 1600 }), o.shadow.setFn(shadowOf(TILTS[1]), { duration: 1600 }), o.N.slide([0, 0], { duration: 1600 }));
            await o.read.swap(`\\alpha = ${TILT_DEG[1]}:\\ \\ \\text{flux} = ${texNum(TILT_FLUX[1])}`);
            await s.all(o.formula.write(), o.shade.fadeIn());
          },
          hold: 2500,
        },
        {
          say: 'Turn it edge-on and the flow slides right past it. Nothing crosses: the flux is zero.',
          do: async (s, o) => {
            await s.all(o.S.setFn(tilt(TILTS[2]), { duration: 1600 }), o.shadow.setFn(shadowOf(TILTS[2]), { duration: 1600 }), o.N.slide([0, 0], { duration: 1600 }));
            await o.read.swap(`\\alpha = ${TILT_DEG[2]}:\\ \\ \\text{flux} = ${texNum(TILT_FLUX[2])}`);
            await s.all(o.sp.orbit(40, 3500), o.flow.animate({ opacity: 0.4 }));
          },
        },
      ],
    },

    // 2
    {
      id: 'orientation',
      title: 'Choosing a side',
      scene(s) {
        const L = s.space3d({ x: 245, y: 215, size: 250, range: 1.8, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const ball = L.parametric(P.sphere({ r: 1.15 }), { color: C.blue, opacity: 0.55, mesh: [10, 6], res: [28, 16], visible: false });
        const ballIn = L.parametric(P.sphere({ r: 1.15 }), { flip: true, visible: false });
        const out = ball.normals({ n: [8, 5], length: 0.55, color: C.purple, visible: false });
        const inw = ballIn.normals({ n: [8, 5], length: 0.55, color: C.purple, visible: false });
        const R = s.space3d({ x: 715, y: 215, size: 250, range: [[-1.8, 1.8], [-1.8, 1.8], [-0.4, 2.4]], ticks: 0, aspect: 'cube', yaw: CAM[0], pitch: CAM[1], visible: false });
        const cup = R.parametric(P.paraboloid({ a: 0.6, h: 2 }), { color: C.blue, opacity: 0.55, mesh: [10, 5], res: [28, 12], clip: false, visible: false });
        const cupDown = R.parametric(P.paraboloid({ a: 0.6, h: 2 }), { flip: true, visible: false });
        const up = cup.normals({ n: [8, 3], length: 0.55, color: C.purple, visible: false });
        const down = cupDown.normals({ n: [8, 3], length: 0.55, color: C.purple, visible: false });
        const card = s.defCard({ kind: 'definition', title: 'Orientation', x: 480, y: 475, width: 880, body: 'A continuous choice of unit normal $\\hat n$ (two-sided surfaces only). Closed: **outward** by default. Flip it, and the flux changes sign.', visible: false });
        return { L, ball, out, inw, R, cup, up, down, card };
      },
      steps: [
        {
          say: 'These surfaces have two sides, and flux needs you to pick one: the direction that counts as through. (A Möbius strip has only one side, so flux through it makes no sense.) You pick the side with normals, one at every point, changing smoothly.',
          do: async (s, o) => {
            await s.all(o.L.draw(), o.R.draw());
            await s.all(o.ball.grow(), o.cup.grow());
            await s.all(o.out.draw({ lag: 30 }), o.up.draw({ lag: 40 }));
          },
        },
        {
          say: 'That choice is an orientation. For a closed surface like the sphere, the standard choice is outward, unless the problem says otherwise.',
          do: async (s, o) => {
            await o.card.reveal();
          },
          hold: 3000,
        },
        {
          say: 'Swap to the other side and nothing about the surface changes, but every flux through it changes sign. Flow that counted as out now counts as in.',
          do: async (s, o) => {
            await s.all(o.out.fadeOut(), o.up.fadeOut(), o.ball.setOpacity(0.2));
            await s.all(o.inw.draw({ lag: 30 }), o.down.draw({ lag: 40 }));
            await s.all(o.L.orbit(-25, 3000), o.R.orbit(-25, 3000));
          },
        },
      ],
    },

    // 3
    {
      id: 'flux-formula',
      title: 'The formula',
      scene(s) {
        const card = s.defCard({ kind: 'theorem', title: 'Flux integral', x: 480, y: 95, tex: '\\iint_S \\vec F\\cdot d\\vec S = \\iint_D \\vec F(\\Phi(u,v))\\cdot\\vec N\\,du\\,dv', visible: false });
        const row = rowAt(s, 45, 34);
        const cross = row('\\vec N = \\Phi_u\\times\\Phi_v', 215, { color: C.purple });
        const partials = s.tex('\\Phi_u = \\partial\\Phi/\\partial u', { x: 335, y: 215, size: 28, color: C.muted, anchor: [0, 0.5], visible: false });
        const vec = row('d\\vec S = \\part{N}{\\vec N}\\,du\\,dv = \\hat n\\,dS', 285, { color: C.purple });
        const sca = row('dS = \\part{L}{|\\vec N|}\\,du\\,dv', 350, { color: C.muted });
        const note = s.text('Dot with N itself: |N| du dv is already the patch\u2019s area.', { x: 250, y: 450, size: 30, width: 440, visible: false });
        const flip = row('\\vec N \\text{ the wrong way?} \\;\\Rightarrow\\; \\times(-1)', 545, { size: 30, color: C.yellow });
        const { sp, S } = domeSpace(s, { x: 705, y: 355, size: 260 });
        const tile = S.patch(0.7, 1.1, 0.7, 1.1, { visible: false });
        const T = S.tangentsAt(0.9, 0.9, { scale: 0.7, labels: ['\\Phi_u', '\\Phi_v'], colors: [C.orange, C.teal], visible: false });
        const N = S.normalAt(0.9, 0.9, { unit: false, length: 0.45, color: C.purple, label: '\\vec N', visible: false });
        return { card, cross, partials, vec, sca, note, flip, sp, S, tile, T, N };
      },
      steps: [
        {
          say: 'Here is the recipe. Parametrize the surface by $\\Phi(u, v)${phi of u, v}, and plug $\\Phi${phi} into $\\vec F${F}, so the field is evaluated on the surface.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.sp.draw();
            await o.S.grow();
          },
        },
        {
          say: 'Then dot with $\\vec N = \\Phi_u \\times \\Phi_v${N equals phi sub u cross phi sub v} itself, not its length. A tiny patch of the surface has area $|\\vec N|\\,du\\,dv${the length of N, d u d v}, so the length of $\\vec N${N} is already built in.',
          do: async (s, o) => {
            await o.tile.fadeIn({ shift: [0, 0] });
            await s.all(o.T.du.grow(), o.T.dv.grow());
            await s.all(o.N.grow(), o.cross.write(), o.partials.fadeIn({ shift: [0, 0] }));
            await o.vec.write();
            await o.sca.write();
            await o.note.fadeIn();
          },
          hold: 3000,
        },
        {
          say: 'One more check: does $\\vec N${N} point the way the problem asks? If it points the wrong way, flip the sign of the answer.',
          do: async (s, o) => {
            await o.flip.write();
            await o.N.indicate();
            await o.sp.orbit(30, 3000);
          },
        },
      ],
    },

    // 4
    {
      id: 'sphere-flux',
      title: 'Out of a sphere',
      scene(s) {
        const row = rowAt(s, 45, 30);
        const r = {
          given: row('S:\\ \\rho = 2,\\ \\text{outward}; \\quad \\vec F = \\langle x, y, z\\rangle', 66),
          phi: row('\\Phi = 2\\langle \\sin\\varphi\\cos\\theta,\\ \\sin\\varphi\\sin\\theta,\\ \\cos\\varphi\\rangle', 113),
          dom: row('D:\\ 0 \\le \\varphi \\le \\pi,\\ \\ 0 \\le \\theta \\le 2\\pi', 160),
          N: row('\\vec N = \\Phi_\\varphi\\times\\Phi_\\theta = 2\\sin\\varphi\\,\\Phi', 209, { color: C.purple }),
          out: row('2\\sin\\varphi \\ge 0:\\ \\text{along } \\Phi\\text{, outward } \\col{green}{\\checkmark}', 253, { size: 28, color: C.muted }),
          onS: row('\\text{on } S:\\ \\vec F = \\Phi,\\ \\ |\\Phi|^2 = 4', 297),
          fn: row('\\vec F\\cdot\\vec N = 2\\sin\\varphi\\,|\\Phi|^2 = 8\\sin\\varphi', 342),
          set: row('\\iint_S \\vec F\\cdot d\\vec S = \\int_0^{2\\pi}\\!\\!\\int_0^{\\pi} 8\\sin\\varphi\\,d\\varphi\\,d\\theta', 412),
          ev: row(`= \\int_0^{2\\pi} \\big[-8\\cos\\varphi\\big]_0^{\\pi}\\,d\\theta = \\int_0^{2\\pi} 16\\,d\\theta = \\col{green}{${texNum(SPH_FLUX)}}`, 507),
        };
        const sp = s.space3d({ x: 780, y: 200, size: 250, range: 3, ticks: 1, yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = sp.parametric(P.sphere({ r: SPH_R }), { color: C.blue, opacity: 0.45, mesh: [10, 6], res: [28, 16], visible: false });
        const arrows = S.flux(radial, { n: [10, 6], scale: 0.32, visible: false });
        const keep = s.text('keep it: 32π', { x: 780, y: 380, size: 30, color: C.muted, visible: false });
        return { r, sp, S, arrows, keep };
      },
      steps: [
        {
          say: 'The sphere of radius two, oriented outward, in the radial field $\\vec F = \\langle x, y, z\\rangle${F equals the field x, y, z}. On the sphere, every arrow points straight out, parallel to the normal.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.r.given.write());
            await o.S.grow({ duration: 1200 });
            await o.arrows.draw({ lag: 25 });
            await o.r.phi.write();
            await o.r.dom.write();
          },
          hold: 2500,
        },
        {
          say: 'The normal $\\Phi_\\varphi \\times \\Phi_\\theta${phi sub phi cross phi sub theta} is $2\\sin\\varphi${two sine phi} times $\\Phi${phi}, pointing outward. On the sphere $\\vec F${F} is just $\\Phi${phi}, with length two, so the dot product is eight sine phi.',
          do: async (s, o) => {
            await o.r.N.write();
            await o.r.out.fadeIn();
            await o.r.onS.write();
            await o.r.fn.write();
          },
          hold: 3000,
        },
        {
          say: 'Now write the flux as an iterated integral over the parameter rectangle: $\\varphi${phi} from $0${zero} to $\\pi${pi}, and $\\theta${theta} from $0${zero} to $2\\pi${two pi}.',
          do: async (s, o) => {
            await o.r.set.write({ duration: 1200 });
          },
          hold: 2500,
        },
        {
          say: 'The inner integral, $-8\\cos\\varphi${minus eight cosine phi} from $0${zero} to $\\pi${pi}, is $16${sixteen}; around the full circle, that\'s $32\\pi${thirty-two pi}. Keep that number: a later lecture gets it without parametrizing anything.',
          do: async (s, o) => {
            await o.r.ev.write({ duration: 1200 });
            await o.keep.fadeIn();
            await o.sp.orbit(50, 4000);
          },
        },
      ],
    },

    // 5
    {
      id: 'graph-flux',
      title: 'Through a dome',
      scene(s) {
        const row = rowAt(s, 45, 30);
        const r = {
          given: row('S:\\ z = 4 - x^2 - y^2,\\ z \\ge 0,\\ \\text{up}; \\quad \\vec F = \\langle y, x, z\\rangle', 70),
          phi: row('\\Phi(x, y) = \\langle x,\\ y,\\ 4 - x^2 - y^2\\rangle', 125),
          dom: row('D:\\ x^2 + y^2 \\le 4 \\ \\ (\\text{where } z \\ge 0)', 178),
          N: row('\\vec N = \\langle -g_x, -g_y, 1\\rangle = \\langle 2x, 2y, 1\\rangle', 235, { color: C.purple }),
          up: row('g_x = -2x,\\ g_y = -2y;\\ \\ z\\text{-part } 1 > 0:\\ \\text{up } \\col{green}{\\checkmark}', 282, { size: 28, color: C.muted }),
          fn1: row('\\vec F\\cdot\\vec N = y(2x) + x(2y) + \\part{z}{z}(1)', 345),
          fn2: row('= 4xy + 4 - x^2 - y^2', 400),
          // the evaluation, once the setup is cleared
          set: row('\\iint_S \\vec F\\cdot d\\vec S = \\iint_D (\\part{xy}{4xy} + 4 - x^2 - y^2)\\,dA', 140),
          pol: row('= \\int_0^{2\\pi}\\!\\!\\int_0^2 (4r^2\\cos\\theta\\sin\\theta + 4 - r^2)\\,r\\,dr\\,d\\theta', 235),
          zero: row('4xy\\text{ part: } \\int_0^2 4r^3\\,dr\\cdot\\Big[\\frac12\\sin^2\\theta\\Big]_0^{2\\pi} = 16\\cdot 0 = 0', 330, { color: C.muted }),
          rest: row('= \\int_0^{2\\pi}\\!\\!\\int_0^2 (4r - r^3)\\,dr\\,d\\theta = \\int_0^{2\\pi}\\Big[2r^2 - \\frac{r^4}{4}\\Big]_0^2\\,d\\theta', 425),
          ans: row(`= \\int_0^{2\\pi} (8 - 4)\\,d\\theta = \\int_0^{2\\pi} 4\\,d\\theta = \\col{green}{${texNum(DOME_FLUX)}}`, 520),
        };
        const remind = s.tex('dA = r\\,dr\\,d\\theta', { x: 915, y: 235, size: 28, color: C.muted, anchor: [1, 0.5], visible: false });
        const { sp, S } = domeSpace(s, { x: 765, y: 285, size: 230 });
        const arrows = S.flux(F5, { n: 7, scale: 0.28, visible: false });
        const normals = S.normals({ n: 5, length: 0.6, color: C.purple, visible: false });
        return { r, remind, sp, S, arrows, normals };
      },
      steps: [
        {
          say: 'Now a dome: $z = 4 - x^2 - y^2${z equals four minus x squared minus y squared} above the floor, oriented upward. For any graph $z = g(x, y)${z equals g of x, y}, the upward normal is $\\langle -g_x, -g_y, 1\\rangle${the vector minus g sub x, minus g sub y, one}. Here, two x, two y, one.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.r.given.write());
            await o.S.grow();
            await s.all(o.r.phi.write(), o.r.dom.write());
            await o.normals.draw({ lag: 40 });
            await o.r.N.write();
            await o.r.up.fadeIn();
          },
          hold: 3000,
        },
        {
          say: 'Take $\\vec F = \\langle y, x, z\\rangle${F equals the field y, x, z}. Dot it with the normal, and replace $z${z} by $4 - x^2 - y^2${four minus x squared minus y squared}: everything must be on the surface. Where the arrows are red, the field crosses against the upward normal and counts against the flux.',
          do: async (s, o) => {
            await s.all(o.normals.fadeOut(), o.arrows.draw({ lag: 25 }));
            await o.r.fn1.write();
            o.ringZ = await s.ring([o.r.fn1, 'z'], { color: 'yellow', pad: 3 });
            await o.r.fn2.write();
          },
          hold: 2500,
        },
        {
          say: 'Now the integral. The flux is a double integral over the shadow, a disk of radius two, so switch to polar: $x = r\\cos\\theta${x equals r cos theta}, $y = r\\sin\\theta${y equals r sine theta}, and $dA = r\\,dr\\,d\\theta${d A equals r d r d theta}.',
          do: async (s, o) => {
            const { r } = o;
            await s.all(o.sp.fadeOut(), o.ringZ.fadeOut(), ...[r.phi, r.dom, r.N, r.up, r.fn1, r.fn2].map((m) => m.fadeOut()));
            await r.set.write();
            await s.all(r.pol.write({ duration: 1200 }), o.remind.fadeIn({ shift: [0, 0] }));
          },
          hold: 3000,
        },
        {
          say: 'The $4xy${four x y} term integrates to zero: cosine times sine, over a full turn, gives nothing.',
          do: async (s, o) => {
            await s.ring([o.r.set, 'xy'], { color: 'muted', pad: 3 });
            await o.r.zero.write({ duration: 1200 });
          },
          hold: 2500,
        },
        {
          say: 'What\'s left is $4r - r^3${four r minus r cubed}. Its integral from $0${zero} to $2${two} is four, and four around the full circle is eight pi.',
          do: async (s, o) => {
            await o.r.rest.write({ duration: 1200 });
            await o.r.ans.write();
          },
        },
      ],
    },

    // lab
    {
      id: 'lab-flux',
      kind: 'lab',
      title: 'Flux in the lab',
      say: 'The flux calculator colours a surface by how much field crosses it. Watch the orientation change the sign, then set up a flux with the orientation asked for.',
      prompt: 'The lab\u2019s **flux calculator**: type $\\Phi(u, v)$ and $\\vec F$ and it works out $\\iint_S \\vec F\\cdot d\\vec S$, colouring the surface blue where the field crosses along the normal and red where it crosses against it.',
      tool: 'flux',
      hide: ['ambient'],
      example: {
        values: { Phi: ['R sin u cos v', 'R sin u sin v', 'R cos u'], U: ['0', 'pi'], V: ['0', '2pi'], flip: false, F: ['x', 'y', 'z'], normals: true },
        params: { R: 2 },
        steps: [
          { note: 'The sphere of radius $2$ in the radial field $\\langle x, y, z\\rangle$, normal pointing out: all blue, flux $32\\pi \\approx 100.5$.' },
          { note: 'Flip the normal: same surface, same field, flux $-32\\pi$. The orientation is part of the question.', values: { flip: true } },
          { note: 'The dome from the slide, $z = 4 - x^2 - y^2$ with $\\vec F = \\langle y, x, z\\rangle$, oriented upward: the red patches count against it, and the flux is $8\\pi \\approx 25.13$.', values: { Phi: ['u cos v', 'u sin v', '4 - u^2'], U: ['0', '2'], V: ['0', '2pi'], F: ['y', 'x', 'z'], flip: false } },
        ],
      },
      task: {
        prompt: 'Find the flux of the radial field $\\langle x, y, z\\rangle$ through the cup $z = x^2 + y^2$, $z \\le 4$, oriented **outward** (away from the $z$-axis, so the normal points down).',
        check(snap, h) {
          const r = snap.results;
          const v = snap.values;
          const P = v.Phi ?? [];
          if (r.error) return r.error;
          if (typeof r.flux !== 'number') return false;
          if (!['x', 'y', 'z'].every((c, i) => h.sameExpr(v.F?.[i], c, ['x', 'y', 'z']))) return 'Use the radial field $\\vec F = \\langle x, y, z\\rangle$.';
          if (!h.sameExpr(P[2], `(${P[0]})^2 + (${P[1]})^2`, ['u', 'v'])) return 'Put the surface on the cup: $z$ must equal $x^2 + y^2$ (the Paraboloid preset is one).';
          if (!h.near(r.area, (Math.PI / 6) * (17 ** 1.5 - 1), 1e-3)) return 'The cup should go up to height $z = 4$, all the way around.';
          if (h.near(r.flux, -8 * Math.PI, 1e-4)) return 'This normal points up, into the cup. The question asks for outward: flip it.';
          return h.near(r.flux, 8 * Math.PI, 1e-4) || `The flux is $${r.flux.toFixed(3)}$; check the surface and its orientation.`;
        },
        hint: 'Pick the Paraboloid preset ($u$ is the radius, so the height is $u^2$), then check which way the normals point.',
        solution: { values: { Phi: ['u cos v', 'u sin v', 'u^2'], U: ['0', '2'], V: ['0', '2pi'], F: ['x', 'y', 'z'], flip: true }, note: 'The Paraboloid preset, $\\Phi(u, v) = \\langle u\\cos v, u\\sin v, u^2\\rangle$ on $0 \\le u \\le 2$, $0 \\le v \\le 2\\pi$, with the radial field. $\\Phi_u\\times\\Phi_v = \\langle -2u^2\\cos v, -2u^2\\sin v, u\\rangle$ points up into the cup, so flip it: $\\vec N = \\langle 2u^2\\cos v, 2u^2\\sin v, -u\\rangle$. Then $\\vec F\\cdot\\vec N = 2u^3 - u^3 = u^3$ and $\\iint_S \\vec F\\cdot d\\vec S = \\int_0^{2\\pi}\\!\\int_0^2 u^3\\,du\\,dv = \\int_0^{2\\pi} 4\\,dv = 8\\pi$.' },
        success: '**$8\\pi$ outward.** The parametrization hands you one of the two normals; checking its direction against the question is what decides the sign.',
      },
    },

    // 6
    {
      id: 'try-graph-normal',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Which normal points up?',
      prompt: 'The graph $z = g(x, y)$ is parametrized by $\\Phi(x, y) = \\langle x, y, g(x, y)\\rangle$. Which is its **upward** normal $\\Phi_x\\times\\Phi_y$?',
      figure(s) {
        const sp = s.space3d({ x: 480, y: 300, size: 440, range: [[-2.1, 2.1], [-2.1, 2.1], [0, 4.2]], ticks: 0, floor: true, yaw: CAM[0], pitch: 24 });
        const S = sp.surface(DOME_G, { domain: { disk: 2 }, color: C.blue, opacity: 0.65, mesh: 8, res: 24 });
        S.tangentsAt(1.0, -0.6, { scale: 0.75, labels: ['\\Phi_x', '\\Phi_y'], colors: [C.orange, C.teal], labelSize: 52, width: 8 });
      },
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: '$\\langle -g_x, -g_y, 1\\rangle$', why: 'Right: $\\langle 1, 0, g_x\\rangle\\times\\langle 0, 1, g_y\\rangle = \\langle -g_x, -g_y, 1\\rangle$, and its last entry is positive, so it points up.' },
        { id: 'b', label: '$\\langle g_x, g_y, 1\\rangle$', why: 'Compute $\\langle 1,0,g_x\\rangle\\times\\langle 0,1,g_y\\rangle$: the first two entries come out negative.' },
        { id: 'c', label: '$\\langle g_x, g_y, -1\\rangle$', why: 'That one is perpendicular to the surface, but it\'s the downward one: its $z$-component is negative.' },
        { id: 'd', label: '$\\langle 1, 1, g_x + g_y\\rangle$', why: 'That\'s a sum of the tangent vectors, which lies in the tangent plane: not a normal at all.' },
      ],
      hint: '$\\Phi_x = \\langle 1, 0, g_x\\rangle$ and $\\Phi_y = \\langle 0, 1, g_y\\rangle$. Take the cross product.',
      solution: [
        '$\\Phi_x = \\langle 1, 0, g_x\\rangle$, $\\Phi_y = \\langle 0, 1, g_y\\rangle$.',
        '$\\Phi_x\\times\\Phi_y = \\langle 0\\cdot g_y - g_x\\cdot 1,\\ g_x\\cdot 0 - 1\\cdot g_y,\\ 1\\cdot 1 - 0\\cdot 0\\rangle = \\langle -g_x, -g_y, 1\\rangle$.',
        'Its $z$-component is $1 > 0$, so it points up. The downward normal is its negative, $\\langle g_x, g_y, -1\\rangle$.',
      ],
    },

    // 7
    {
      id: 'cylinder-flux',
      title: "Through a cylinder's side",
      scene(s) {
        const row = rowAt(s, 45, 30);
        const r = {
          given: row('S:\\ x^2 + y^2 = 4,\\ \\ 0 \\le z \\le 3,\\ \\ \\text{outward}', 70),
          F: row('\\vec F = \\langle x, y, z\\rangle', 120),
          phi: row('\\Phi(\\theta, z) = \\langle 2\\cos\\theta, 2\\sin\\theta, z\\rangle', 175),
          dom: row('D:\\ 0 \\le \\theta \\le 2\\pi,\\ \\ 0 \\le z \\le 3', 227),
          tan: row('\\Phi_\\theta = \\langle -2\\sin\\theta, 2\\cos\\theta, 0\\rangle,\\ \\ \\Phi_z = \\langle 0, 0, 1\\rangle', 282),
          N: row('\\vec N = \\Phi_\\theta\\times\\Phi_z = \\langle 2\\cos\\theta, 2\\sin\\theta, \\part{0}{0}\\rangle', 337, { color: C.purple }),
          out: row('\\text{away from the axis: outward } \\col{green}{\\checkmark}', 384, { size: 28, color: C.muted }),
          fn: row('\\vec F\\cdot\\vec N = 4\\cos^2\\theta + 4\\sin^2\\theta + z\\cdot 0 = 4', 437),
          set: row('\\iint_S \\vec F\\cdot d\\vec S = \\int_0^{3}\\!\\!\\int_0^{2\\pi} 4\\,d\\theta\\,dz', 515),
          ev: row(`= \\int_0^{3} 8\\pi\\,dz = \\col{green}{${texNum(CYL_FLUX)}}`, 515, { x: 500 }),
        };
        const sp = s.space3d({ x: 780, y: 210, size: 220, range: [[-2.6, 2.6], [-2.6, 2.6], [0, 3.4]], ticks: 1, floor: true, yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = sp.parametric(CYL, { u: [0, TAU], v: [0, CYL_H], res: [28, 6], edges: ['v0', 'v1'], color: C.blue, opacity: 0.45, mesh: [12, 3], visible: false });
        const normals = S.normals({ n: [8, 3], length: 0.7, color: C.purple, visible: false });
        const arrows = S.flux(radial, { n: [10, 3], scale: 0.3, visible: false });
        return { r, sp, S, normals, arrows };
      },
      steps: [
        {
          say: 'The side of a cylinder of radius two, from height zero to three, oriented outward. Parametrize it by the angle and the height: $\\theta${theta} all the way around, $z${z} from $0${zero} to $3${three}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.r.given.write(), o.r.F.write());
            await o.S.grow({ along: 'u' });
            await o.r.phi.write();
            await o.r.dom.write();
          },
          hold: 2500,
        },
        {
          say: 'The tangent vectors are $\\Phi_\\theta${phi sub theta} and $\\Phi_z${phi sub z}. Their cross product is horizontal, pointing straight out, away from the axis: outward, as asked.',
          do: async (s, o) => {
            await o.r.tan.write();
            await s.all(o.normals.draw({ lag: 30 }), o.r.N.write());
            await o.r.out.fadeIn();
          },
          hold: 3000,
        },
        {
          say: 'So the vertical part of the field doesn\'t matter: it runs along the wall, not through it. Only $x${x} and $y${y} count, and the dot product is four, everywhere.',
          do: async (s, o) => {
            await s.all(o.normals.fadeOut(), o.arrows.draw({ lag: 25 }));
            await s.ring([o.r.N, '0'], { color: 'yellow', pad: 3 });
            await o.r.fn.write();
          },
        },
        {
          say: 'A constant four, over a parameter rectangle two pi by three: twenty-four pi.',
          do: async (s, o) => {
            await o.r.set.write();
            await o.r.ev.write();
            await o.sp.orbit(50, 4000);
          },
        },
      ],
    },

    // 8
    {
      id: 'fill-flux',
      kind: 'blanks',
      title: 'Through a triangle',
      say: 'Fill these in. The surface is a flat triangle, so this one is quick.',
      prompt: 'Compute the flux of $\\vec F = \\langle x, y, z\\rangle$ upward through the triangle cut from the plane $x + y + z = 1$ by the first octant, using $\\Phi(x, y) = \\langle x, y, 1 - x - y\\rangle$. Type the vector like `<1, 2, 3>`.',
      figure(s) {
        const sp = s.space3d({ x: 480, y: 300, size: 440, range: [[0, 1.3], [0, 1.3], [0, 1.3]], ticks: 0, floor: true, yaw: CAM[0], pitch: 24 });
        sp.planeIntercepts(1, 1, 1, { color: C.blue, labels: false });
        sp.vector([1, 1, 1].map((c) => c * 0.5), { tail: [1 / 3, 1 / 3, 1 / 3], color: C.purple, label: '\\vec N', labelSize: 52, width: 8 });
        sp.label3d([1.05, 0, 0.12], '1', { size: 44 });
        sp.label3d([0, 1.08, 0.12], '1', { size: 44 });
        sp.label3d([0.06, 0, 1.1], '1', { size: 44, anchor: 'left' });
      },
      lines: [
        ['\\vec N = \\Phi_x\\times\\Phi_y = ', { id: 'N', answer: { type: 'vector', value: TRI_N.map((c) => String(Math.round(c))) }, hint: '$\\langle -g_x, -g_y, 1\\rangle$ with $g = 1 - x - y$.' }],
        ['\\vec F\\cdot\\vec N = x + y + z = ', { id: 'FN', answer: { type: 'number', value: keyed('1', TRI_FN, 'triangle F·N') }, hint: 'On the triangle, $x + y + z$ is fixed by the plane\'s equation.' }],
        ['\\iint_S \\vec F\\cdot d\\vec S = ', { id: 'flux', answer: { type: 'number', value: keyed('1/2', TRI_FLUX, 'triangle flux') }, hint: 'A constant times the area of the shadow, the triangle $x, y \\ge 0$, $x + y \\le 1$.' }],
      ],
      solution: [
        '$\\Phi_x = \\langle 1, 0, -1\\rangle$ and $\\Phi_y = \\langle 0, 1, -1\\rangle$, so $\\vec N = \\langle 1, 1, 1\\rangle$: its $z$-component is positive, so it points up.',
        'On the triangle, $\\vec F\\cdot\\vec N = x + y + z = 1$, because every point of the triangle lies on the plane $x + y + z = 1$.',
        `So $$\\iint_S \\vec F\\cdot d\\vec S = \\iint_D 1\\,dA = \\int_0^1\\!\\!\\int_0^{1 - x} 1\\,dy\\,dx = \\int_0^1 (1 - x)\\,dx = \\Big[x - \\frac{x^2}{2}\\Big]_0^1 = ${texNum(TRI_FLUX)},$$ the area of the shadow $D$ (the triangle with corners $(0,0)$, $(1,0)$, $(0,1)$; for each $x$, $y$ runs from $0$ up to the line $x + y = 1$).`,
      ],
    },

    // 9
    {
      id: 'bowl',
      title: 'A sideways bowl, outward',
      scene(s) {
        const row = rowAt(s, 45, 30);
        const r = {
          given: row('S:\\ y = x^2 + z^2,\\ \\ 0 \\le y \\le 1,\\ \\ \\text{outward}', 70),
          phi: row('\\Phi(u, v) = \\langle u,\\ u^2 + v^2,\\ v\\rangle', 125),
          tan: row('\\Phi_u = \\langle 1, 2u, 0\\rangle,\\ \\ \\Phi_v = \\langle 0, 2v, 1\\rangle', 180),
          N: row('\\vec N = \\Phi_u\\times\\Phi_v = \\langle 2u,\\ \\part{y}{-1},\\ 2v\\rangle', 237, { color: C.purple }),
          out: row('\\text{out the bottom, away from the axis } \\col{green}{\\checkmark}', 284, { size: 28, color: C.muted }),
          onS: row('\\text{on } S:\\ \\vec F = \\langle 0, y, -z\\rangle = \\langle 0,\\ u^2 + v^2,\\ -v\\rangle', 345),
          fn1: row('\\vec F\\cdot\\vec N = -(u^2 + v^2) - 2v^2 = -u^2 - 3v^2', 405),
          // the evaluation, once the setup is cleared
          fn: row('\\vec F\\cdot\\vec N = -u^2 - 3v^2', 140),
          set: row('\\iint_S \\vec F\\cdot d\\vec S = \\iint_{u^2 + v^2 \\le 1} (-u^2 - 3v^2)\\,du\\,dv', 228),
          pol: row('= \\int_0^{2\\pi}\\!\\!\\int_0^1 -r^2(\\cos^2\\theta + 3\\sin^2\\theta)\\,r\\,dr\\,d\\theta', 322),
          inner: row('= -\\frac14\\int_0^{2\\pi} (\\cos^2\\theta + 3\\sin^2\\theta)\\,d\\theta', 417),
          ans: row(`= -\\frac14(\\pi + 3\\pi) = \\col{green}{${texNum(BOWL_FLUX)}}`, 512),
        };
        const note = (t, y) => s.tex(t, { x: 915, y, size: 28, color: C.muted, anchor: [1, 0.5], visible: false });
        const n = {
          polar: note('u = r\\cos\\theta,\\ v = r\\sin\\theta', 140),
          r4: note('\\int_0^1 r^3\\,dr = 1/4', 417),
          trig: note('\\int_0^{2\\pi}\\cos^2\\theta\\,d\\theta = \\int_0^{2\\pi}\\sin^2\\theta\\,d\\theta = \\pi', 512),
        };
        const { sp, S } = bowlSpace(s, { x: 780, y: 240, size: 290 });
        const normals = S.normals({ n: [3, 8], length: 0.45, color: C.purple, visible: false });
        const arrows = S.flux(F9, { n: [3, 10], scale: 0.45, visible: false });
        return { r, n, sp, S, normals, arrows };
      },
      steps: [
        {
          say: 'A bowl lying on its side: $y = x^2 + z^2${y equals x squared plus z squared}, opening along the y-axis, oriented outward, away from the axis. It\'s a graph over the xz-plane, so let $u${u} be $x${x} and $v${v} be $z${z}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.r.given.write());
            await o.S.grow({ along: 'u' });
            await o.r.phi.write();
          },
        },
        {
          say: 'The cross product gives $\\langle 2u, -1, 2v\\rangle${the vector two u, minus one, two v}. Check its direction before going on. The y-component is negative, so at the bottom of the bowl it points toward negative y, out through the bottom. And toward the rim, its sideways part, two u and two v, points away from the y-axis. That\'s outward, as asked.',
          do: async (s, o) => {
            await o.r.tan.write();
            await o.r.N.write();
            o.ringY = await s.ring([o.r.N, 'y'], { color: 'yellow' });
            await s.all(o.normals.draw({ lag: 30 }), o.r.out.fadeIn());
            await o.sp.rotate(-80, 18, { duration: 1400 });
          },
          hold: 2500,
        },
        {
          say: 'On the bowl, the field $\\langle 0, y, -z\\rangle${zero, y, minus z} is $\\langle 0, u^2 + v^2, -v\\rangle${zero, u squared plus v squared, minus v}. Dotted with the normal, that\'s $-u^2 - 3v^2${minus u squared minus three v squared}: never positive, so the arrows are all red.',
          do: async (s, o) => {
            await s.all(o.normals.fadeOut(), o.arrows.draw({ lag: 25 }));
            await o.r.onS.write();
            await o.r.fn1.write();
            await o.sp.rotate(...CAM, { duration: 1400 });
          },
          hold: 2500,
        },
        {
          say: 'The parameters fill the unit disk, since $y = u^2 + v^2${y equals u squared plus v squared} stops at one. Set up the double integral over that disk, then switch to polar coordinates.',
          do: async (s, o) => {
            const { r } = o;
            await s.all(o.sp.fadeOut(), o.ringY.fadeOut(), ...[r.phi, r.tan, r.N, r.out, r.onS, r.fn1].map((m) => m.fadeOut()));
            await r.fn.fadeIn({ shift: [0, 0] });
            await s.all(r.set.write(), o.n.polar.fadeIn({ shift: [0, 0] }));
            await r.pol.write({ duration: 1200 });
          },
          hold: 3000,
        },
        {
          say: 'The $r${r} integral gives a quarter, and over a full turn, $\\cos^2\\theta${cosine squared theta} and $\\sin^2\\theta${sine squared theta} each integrate to $\\pi${pi}. So the flux is $-\\pi${minus pi}: a net flow into the bowl.',
          do: async (s, o) => {
            await s.all(o.r.inner.write(), o.n.r4.fadeIn({ shift: [0, 0] }));
            await s.all(o.r.ans.write(), o.n.trig.fadeIn({ shift: [0, 0] }));
          },
        },
      ],
    },

    // 10
    {
      id: 'mistake-length',
      title: 'The trap: |N| instead of N',
      scene(s) {
        const row = rowAt(s, 45, 32);
        const t1 = row('\\text{The dome, with } \\part{L}{|\\vec N|} \\text{ thrown in:}', 75, { color: C.muted, size: 30 });
        const bad1 = row(`\\iint_D (\\vec F\\cdot\\vec N)\\,\\part{L}{|\\vec N|}\\,dA \\approx ${WRONG_TEX}`, 150, { color: C.yellow });
        const good1 = row(`\\iint_S \\vec F\\cdot d\\vec S = \\iint_D \\vec F\\cdot\\vec N\\,dA \\approx ${Number(DOME_FLUX.toPrecision(4))}\\ \\col{green}{\\checkmark}`, 255);
        const t2 = row('\\text{The bowl, with the inward normal:}', 350, { color: C.muted, size: 30 });
        const bad2 = row(`\\langle -2u, 1, -2v\\rangle \\;\\Rightarrow\\; +${texNum(-BOWL_FLUX)}`, 420, { color: C.yellow });
        const good2 = row(`\\langle 2u, -1, 2v\\rangle \\;\\Rightarrow\\; ${texNum(BOWL_FLUX)}\\ \\col{green}{\\checkmark}`, 490);
        const { sp, S } = bowlSpace(s, { x: 760, y: 420, size: 270 });
        const wrongN = sp.parametric(BOWL_P, { u: [0, 1], v: [0, TAU], flip: true, visible: false }).normals({ n: [2, 8], length: 0.45, color: C.yellow, visible: false });
        return { t1, bad1, good1, t2, bad2, good2, sp, S, wrongN };
      },
      steps: [
        {
          say: `Here's the trap: multiplying by the length of the normal, as you would for a surface area. The dot product with $\\vec N\${N} already includes that length. Counted twice, the dome's flux comes out about ${(DOME_WRONG / DOME_FLUX).toFixed(1)} times too big: ${WRONG_TEX} instead of ${Number(DOME_FLUX.toPrecision(4))}.`,
          do: async (s, o) => {
            await o.t1.fadeIn();
            await o.bad1.write();
            await s.ring([o.bad1, 'L'], { color: 'red' });
            await o.good1.write();
            await s.strike(o.bad1, { color: 'red' });
          },
        },
        {
          say: 'And the sign. With the normal pointing into the bowl, the same computation gives plus pi instead of minus pi. Check the direction of $\\vec N${N} against the problem before you integrate.',
          do: async (s, o) => {
            await s.all(o.t2.fadeIn(), o.sp.draw());
            await o.S.grow({ duration: 900 });
            await s.all(o.bad2.write(), o.wrongN.draw({ lag: 30 }));
            await s.ring(o.bad2, { color: 'red' });
            await o.good2.write();
          },
        },
      ],
    },

    // 11
    {
      id: 'wo-flux',
      kind: 'workout',
      title: 'Work it out',
      say: 'Now one on paper. Parametrize, find the normal, check its direction, then integrate.',
      ...WO_FLUX,
      generate(rand) {
        const a = rand.pick([1, 2, 3]);
        return rand.int(0, 1) ? fluxItem({ kind: 'sphere', a, R: rand.pick([1, 2, 3]) }) : fluxItem({ kind: 'dome', a, c: rand.pick([1, 2, 3, 4]) });
      },
    },

    // 12
    {
      id: 'cp-flux',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before we wrap up, compare the two kinds of surface integral in your own words.',
      prompt: 'What is the difference between $\\iint_S f\\,dS$ and $\\iint_S \\vec F\\cdot d\\vec S$? Say what each one measures, how you compute it, and what happens to each when you flip the orientation.',
      points: [
        '$dS = |\\vec N|\\,du\\,dv$ is an element of area: $\\iint_S f\\,dS$ adds up $f$ times area, with no direction involved',
        '$d\\vec S = \\vec N\\,du\\,dv = \\hat n\\,dS$ carries a direction: $\\iint_S \\vec F\\cdot d\\vec S = \\iint_D \\vec F(\\Phi)\\cdot\\vec N\\,du\\,dv$',
        'Flux measures how much of $\\vec F$ passes through $S$: only the component along the normal counts',
        'Flipping the orientation negates the flux but leaves $\\iint_S f\\,dS$ unchanged',
      ],
    },

    // 13
    {
      id: 'summary-flux',
      title: 'What you have now',
      scene(s) {
        const sp = s.space3d({ x: 170, y: 260, size: 240, range: 1.8, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const ball = sp.parametric(P.sphere({ r: 1.15 }), { color: C.blue, opacity: 0.55, mesh: [10, 6], res: [28, 16], visible: false });
        const out = ball.normals({ n: [8, 5], length: 0.55, color: C.purple, visible: false });
        const recipe = [
          s.tex('\\text{orient: pick } \\vec N', { x: 330, y: 95, size: 32, anchor: [0, 0.5], visible: false }),
          s.tex('\\iint_S \\vec F\\cdot d\\vec S = \\iint_D \\vec F(\\Phi)\\cdot\\vec N\\,du\\,dv', { x: 330, y: 170, size: 32, anchor: [0, 0.5], visible: false }),
        ];
        const table = [
          ['\\text{graph } z = g', '\\langle -g_x, -g_y, 1\\rangle'],
          ['\\text{sphere } \\rho = R', 'R\\sin\\varphi\\,\\Phi'],
          ['\\text{cylinder } r = R', '\\langle R\\cos\\theta, R\\sin\\theta, 0\\rangle'],
        ].map(([a, b], i) => s.tex(`${a}:\\ \\ ${b}`, { x: 330, y: 285 + 62 * i, size: 30, anchor: [0, 0.5], visible: false }));
        const next = s.text("Next: Stokes' theorem", { x: 480, y: 520, size: 32, color: C.muted, visible: false });
        return { sp, ball, out, recipe, table, next };
      },
      steps: [
        {
          say: 'Flux measures flow through a surface. First orient it: pick the normal the problem asks for, outward for closed surfaces. Then parametrize, plug in, and dot with $\\vec N${N} itself.',
          do: async (s, o) => {
            await o.sp.draw();
            await o.ball.grow({ duration: 900 });
            await s.all(o.out.draw({ lag: 25 }), o.recipe[0].write());
            await o.recipe[1].write();
          },
        },
        {
          say: 'Three normals come up again and again: graphs, spheres and cylinders. Next, Stokes\' theorem: a flux integral and a line integral that turn out to be the same thing.',
          do: async (s, o) => {
            await s.stagger(o.table.map((t) => () => t.write({ duration: 700 })), 700);
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
