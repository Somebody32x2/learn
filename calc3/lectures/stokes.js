/**
 * Lecture 35 · Stokes' theorem (Workbook 5.5). Design: calc3/PLAN.md § 35.
 * Every field is typed once as text (core/expr.js); curls come from its derivative matrix, both sides of every
 * Stokes computation (the curl flux through the surface and the circulation around its edge) are computed with
 * core/calc.js and checked against each other and against the values the narration speaks. A mismatch throws.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { flux, integrate2, jacobian, lineIntegral, linspace, texNum, texVec } from '../../lectern/src/core/calc.js';
import { P } from '../../lectern/src/viz/surface.js';

// ---------------------------------------------------------------- helpers

const XYZ = ['x', 'y', 'z'];
const TAU = 2 * Math.PI;
const PI = Math.PI;
function assert(ok, what) {
  if (!ok) throw new Error(`stokes.js: ${what}`);
}
const close = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
/** A vector field from typed components: F(x, y, z) → array, with `.tex` (⟨P, Q, R⟩). */
function field(texts) {
  const cs = texts.map((t) => compile(t, XYZ));
  const F = (...p) => cs.map((c) => c(...p));
  F.tex = `\\langle ${texts.map((t) => toTex(parse(t, { vars: XYZ }))).join(',\\ ')}\\rangle`;
  return F;
}
/** curl F at p from the derivative matrix. */
function curl(F, p) {
  const J = jacobian(F, p);
  return [J[2][1] - J[1][2], J[0][2] - J[2][0], J[1][0] - J[0][1]];
}
const PTS = linspace(-1.3, 1.1, 4).flatMap((x) => linspace(-0.9, 1.4, 4).flatMap((y) => [[x, y, 0.3], [x, y, 1.7]]));
/** True when curl F equals G(x, y, z) at the sample points. */
const curlIs = (F, G) => PTS.every((p) => curl(F, p).every((c, i) => close(c, G(...p)[i], 1e-5)));
/** value = (p/q)·π as typed text ('pi', '3pi', '9pi/2'), checked against the computed value. */
function piText(value) {
  const x = value / PI;
  for (let q = 1; q <= 12; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-8 * Math.max(1, Math.abs(x))) {
      const text = q === 1 ? `${p === 1 ? '' : p === -1 ? '-' : p}pi` : `${p}pi/${q}`;
      assert(close(compile(text)(), value, 1e-8), `piText ${text}`);
      return text;
    }
  }
  throw new Error(`stokes.js: ${value} is not a simple multiple of π`);
}
const CAM = [-35, 20];
/** Upward-oriented unit disk at height h, as (r, θ): Φ_r × Φ_θ = ⟨0, 0, r⟩. */
const diskAt = (h, R = 1) => (r, th) => [R * r * Math.cos(th), R * r * Math.sin(th), h];
const circleAt = (h, R = 1) => (t) => [R * Math.cos(t), R * Math.sin(t), h];

// ---------------------------------------------------------------- data

/** Beat 1: the 2D cells (any field with varying curl). */
const CELL_F = (x, y) => [-y, 0.5 * x * x];

/** Beat 3: F = ⟨−y, x, x + y⟩ on the disk z = 1, x² + y² ≤ 1, upward. */
const F3 = field(['-y', 'x', 'x + y']);
const CURL_F3 = () => [1, -1, 2];
assert(curlIs(F3, CURL_F3), 'curl F3 = ⟨1, −1, 2⟩');
const CURL3 = CURL_F3();
const FLUX3 = flux(CURL_F3, diskAt(1), 0, 1, 0, TAU);
const CIRC3 = lineIntegral(F3, circleAt(1), 0, TAU);
assert(close(FLUX3, TAU, 1e-6) && close(CIRC3, TAU, 1e-9), 'disk example: both sides 2π');
assert(linspace(0, 6, 7).every((t) => close(F3(...circleAt(1)(t))[0] * -Math.sin(t) + F3(...circleAt(1)(t))[1] * Math.cos(t), 1, 1e-12)), 'F·r′ = 1');
const CURL3_DOT_N = CURL3[2];

/** Beat 5: F = ⟨−y, x, 0⟩, curl ⟨0, 0, 2⟩; caps over the fixed unit circle, as Φ(θ, s), s = 0 at the top, 1 on the rim. */
const F5 = field(['-y', 'x', '0']);
const CURL_F5 = () => [0, 0, 2];
assert(curlIs(F5, CURL_F5), 'curl F5 = ⟨0, 0, 2⟩');
const capOf = (rho, z) => (th, s) => [rho(s) * Math.cos(th), rho(s) * Math.sin(th), z(s)];
const CAPS = [
  { name: 'disk', fn: capOf((s) => s, () => 0) },
  { name: 'hemisphere', fn: capOf((s) => Math.sin((PI * s) / 2), (s) => Math.cos((PI * s) / 2)) },
  { name: 'bulb', fn: capOf((s) => s + 0.6 * Math.sin(PI * s), (s) => 2.1 * (1 - s * s)) },
];
// (θ, s) runs clockwise seen from above, so the caps are drawn flipped (normals up); calc.flux takes (s, θ) for the same
const CAP_FLUX = CAPS.map(({ fn }) => flux(CURL_F5, (s, th) => fn(th, s), 0, 1, 0, TAU));
const CIRC5 = lineIntegral(F5, circleAt(0), 0, TAU);
CAP_FLUX.forEach((v, i) => assert(close(v, CIRC5, 1e-5), `cap ${CAPS[i].name}: curl flux = circulation`));
assert(close(CIRC5, TAU, 1e-9), 'circulation 2π');
const HEMI_DIRECT = integrate2((ph) => 2 * Math.cos(ph) * Math.sin(ph), 0, PI / 2, 0, TAU);
assert(close(HEMI_DIRECT, TAU, 1e-8), 'hemisphere by hand: ∫∫ 2 cos φ sin φ = 2π');

/** Beats 6, 9, 10: F = ⟨−y², x, z²⟩ around the ellipse y + z = 2 ∩ x² + y² = 1, counterclockwise from above. */
const F6 = field(['-y^2', 'x', 'z^2']);
const CURL_F6 = (x, y) => [0, 0, 1 + 2 * y];
assert(curlIs(F6, CURL_F6), 'curl F6 = ⟨0, 0, 1 + 2y⟩');
const PLANE6 = (x, y) => 2 - y;
const ELLIPSE = (t) => [Math.cos(t), Math.sin(t), PLANE6(Math.cos(t), Math.sin(t))];
const ELLIPSE_CW = (t) => ELLIPSE(-t);
const PIECE6 = (r, th) => {
  const [x, y] = [r * Math.cos(th), r * Math.sin(th)];
  return [x, y, PLANE6(x, y)];
};
const FLUX6 = flux(CURL_F6, PIECE6, 0, 1, 0, TAU);
const CIRC6 = lineIntegral(F6, ELLIPSE, 0, TAU);
const CIRC6_CW = lineIntegral(F6, ELLIPSE_CW, 0, TAU);
assert(close(FLUX6, PI, 1e-6) && close(CIRC6, PI, 1e-9) && close(CIRC6_CW, -PI, 1e-9), 'plane-cylinder: π both ways, −π clockwise');
const N6 = [0, 1, 1];

/** Beat 7: F = ⟨z, x, y⟩ through the upper unit hemisphere (upward). */
const F7 = field(['z', 'x', 'y']);
const CURL_F7 = () => [1, 1, 1];
assert(curlIs(F7, CURL_F7), 'curl F7 = ⟨1, 1, 1⟩');
const HEMI = (ph, th) => [Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph)]; // Φ_φ × Φ_θ outward
const FLUX7 = flux(CURL_F7, HEMI, 0, PI / 2, 0, TAU, { tol: 1e-7 });
const CIRC7 = lineIntegral(F7, circleAt(0), 0, TAU);
assert(close(FLUX7, PI, 1e-6) && close(CIRC7, PI, 1e-9), 'fill-stokes: π');
const KEY7 = piText(CIRC7);

/** Beat 8: F = ⟨y, z, x⟩ (curl ⟨−1, −1, −1⟩) and a unit sphere with a hole around the north pole that closes up. */
const F8 = field(['y', 'z', 'x']);
const CURL_F8 = () => [-1, -1, -1];
assert(curlIs(F8, CURL_F8), 'curl F8 = ⟨−1, −1, −1⟩');
const SPHERE_FLUX8 = flux(CURL_F8, HEMI, 0, PI, 0, TAU, { tol: 1e-7 });
assert(Math.abs(SPHERE_FLUX8) < 1e-6, 'closed sphere: curl flux 0');
/** The sphere minus the cap φ < φ0 as (θ, s), and its rim, walked clockwise seen from above (the outward side's boundary). */
const holed = (ph0) => (th, s) => HEMI(ph0 + s * (PI - ph0), th);
const rimOf = (ph0) => (t) => HEMI(ph0, -t);
const HOLES = [1.1, 0.55, 0.02];
const HOLE_CIRC = HOLES.map((ph0) => lineIntegral(F8, rimOf(ph0), 0, TAU));
HOLES.forEach((ph0, i) => {
  const fl = flux(CURL_F8, (s, th) => holed(ph0)(th, s), 0, 1, 0, TAU, { tol: 1e-7 });
  assert(close(fl, HOLE_CIRC[i], 1e-5), `holed sphere ${ph0}: Stokes holds with the clockwise rim`);
});
assert(Math.abs(HOLE_CIRC[2]) < 0.01 && Math.abs(HOLE_CIRC[0]) > 1, 'the circulation shrinks with the hole');
const holeTex = (i) => (i === HOLES.length - 1 ? '\\to 0' : `= ${HOLE_CIRC[i].toFixed(2)}`);

// ---------------------------------------------------------------- workout: circulations through flat pieces of planes

/**
 * F = ⟨−k y², a x, z^n⟩ has curl ⟨0, 0, a + 2ky⟩. C = the plane z = c − m·(x or y) cut by the cylinder x² + y² = R²,
 * counterclockwise from above. Stokes with the flat piece of the plane (N = ⟨m, 0, 1⟩ or ⟨0, m, 1⟩, upward): the
 * curl flux is ∬ (a + 2ky) dA = aπR². The key is checked against the line integral computed directly.
 */
function stokesItem({ k, a, n, c, m, axis, R }) {
  const P = k === 1 ? '-y^2' : `-${k}y^2`;
  const Q = a === 1 ? 'x' : `${a}x`;
  const Rz = n === 1 ? 'z' : `z^${n}`;
  const F = field([P, Q, Rz]);
  assert(curlIs(F, (x, y) => [0, 0, a + 2 * k * y]), 'workout curl');
  const g = axis === 'y' ? (x, y) => c - m * y : (x, y) => c - m * x;
  const C0 = (t) => {
    const [x, y] = [R * Math.cos(t), R * Math.sin(t)];
    return [x, y, g(x, y)];
  };
  const direct = lineIntegral(F, C0, 0, TAU);
  const key = piText(a * PI * R * R);
  assert(close(direct, a * PI * R * R, 1e-8), 'workout: direct line integral = aπR²');
  const mTex = m === 1 ? '' : String(m);
  const plane = `${mTex}${axis} + z = ${c}`;
  const N = axis === 'y' ? `\\langle 0, ${m}, 1\\rangle` : `\\langle ${m}, 0, 1\\rangle`;
  const curlTex = `\\langle 0, 0, ${a} + ${2 * k === 1 ? '' : 2 * k}y\\rangle`;
  const R2 = R * R;
  return {
    prompt: `Use Stokes' theorem to compute $\\oint_C \\vec F\\cdot d\\vec r$ for $$\\vec F = ${F.tex},$$ where $C$ is the intersection of the plane $${plane}$ and the cylinder $x^2 + y^2 = ${R2}$, oriented counterclockwise seen from above.`,
    answer: { type: 'number', value: key },
    hints: [
      `$\\operatorname{curl}\\vec F = ${curlTex}$.`,
      `Take $S$ = the flat piece of the plane inside the cylinder: $z = ${c} - ${mTex}${axis}$ over the disk $x^2 + y^2 \\le ${R2}$, with upward normal $\\vec N = ${N}$.`,
    ],
    solution: [
      `$\\operatorname{curl}\\vec F = \\langle R_y - Q_z,\\ P_z - R_x,\\ Q_x - P_y\\rangle = \\langle 0 - 0,\\ 0 - 0,\\ ${a} - (-${2 * k === 1 ? '' : 2 * k}y)\\rangle = ${curlTex}$.`,
      `For $S$ take the flat piece of the plane inside the cylinder: the graph $z = ${c} - ${mTex}${axis}$ over the disk $D$: $x^2 + y^2 \\le ${R2}$. Its upward normal is $\\langle -g_x, -g_y, 1\\rangle = ${N}$, and counterclockwise from above is the boundary direction that goes with upward (right hand: thumb up).`,
      `$\\operatorname{curl}\\vec F\\cdot\\vec N = ${a} + ${2 * k === 1 ? '' : 2 * k}y$, so $$\\oint_C \\vec F\\cdot d\\vec r = \\iint_D (${a} + ${2 * k === 1 ? '' : 2 * k}y)\\,dA = ${a}\\cdot\\pi\\cdot ${R2} + 0 = ${texNum(a * PI * R2)},$$ because $y$ is odd and $D$ is symmetric about the $x$-axis.`,
      `Check directly: with $\\vec r(t) = \\langle ${R === 1 ? '' : R}\\cos t,\\ ${R === 1 ? '' : R}\\sin t,\\ ${c} - ${m * R === 1 ? '' : m * R}${axis === 'y' ? '\\sin t' : '\\cos t'}\\rangle$ the line integral, computed numerically, is $\\approx ${direct.toPrecision(6)}$: the same.`,
    ],
  };
}
const WO_STOKES = stokesItem({ k: 1, a: 1, n: 2, c: 2, m: 1, axis: 'y', R: 1 });
assert(WO_STOKES.answer.value === 'pi' && close(FLUX6, PI, 1e-6), "wo-stokes is PLAN's π");

// ---------------------------------------------------------------- scene helpers

const rowAt = (s, x = 45, size = 32) => (t, y, o = {}) => s.tex(t, { x, y, size, anchor: [0, 0.5], visible: false, ...o });
/** The plane-cylinder picture of beats 6 and 9. */
function ellipseSpace(s, { x = 715, y = 300, size = 380 } = {}) {
  const sp = s.space3d({ x, y, size, range: [[-1.5, 1.5], [-1.5, 1.5], [0, 3.4]], ticks: 1, floor: true, yaw: CAM[0], pitch: 22, visible: false });
  const cyl = sp.parametric(P.cylinder({ r: 1, h: [0, 3.2] }), { color: C.muted, opacity: 0.16, mesh: [12, 4], res: [32, 4], visible: false });
  const piece = sp.surface(PLANE6, { domain: { disk: 1 }, color: C.blue, opacity: 0.6, mesh: 6, res: 20, visible: false });
  const N = sp.vector(N6.map((c) => c * 0.75), { tail: [0, 0, 2], color: C.purple, label: '\\vec N', labelSize: 32, visible: false });
  return { sp, cyl, piece, N };
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'stokes',
  title: "Stokes' theorem",
  goals: [
    "State Stokes' theorem $\\oint_{\\partial S} \\vec F\\cdot d\\vec r = \\iint_S \\operatorname{curl}\\vec F\\cdot d\\vec S$ and orient the boundary by the right-hand rule",
    'Use either side: compute a hard circulation as a curl flux, or a curl flux through a simpler surface with the same boundary',
    'Explain why the flux of a curl through a closed surface is zero',
  ],
  beats: [
    // 1
    {
      id: 'cancel-cells',
      title: 'Little circulations add up',
      scene(s) {
        const p = s.plane({ x: 480, y: 250, width: 780, height: 420, range: [-3, 3, -1.6, 1.6], names: ['u', 'v'], labels: false, visible: false });
        const cells = p.circulation(CELL_F, { x: [-2.4, 2.4], y: [-1.2, 1.2], n: [5, 3], visible: false });
        const each = s.tex('\\text{each cell:}\\ \\ \\oint \\approx (\\operatorname{curl}\\vec F\\cdot\\hat n)\\,\\Delta S', { x: 480, y: 505, size: 32, visible: false });
        const sum = s.tex('\\oint_{\\partial S} \\vec F\\cdot d\\vec r = \\iint_S \\operatorname{curl}\\vec F\\cdot d\\vec S', { x: 480, y: 515, size: 38, color: C.green, visible: false });
        return { p, cells, each, sum };
      },
      steps: [
        {
          say: 'Take a surface, flattened out here, and cut it into tiny cells. Walk once around each cell: that little circulation is about $\\operatorname{curl}\\vec F\\cdot\\hat n${curl F dot n hat} times the cell\'s area. Blue cells spin one way, red the other.',
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            await o.cells.draw();
            await o.each.write();
            await o.cells.spin(3000);
          },
        },
        {
          say: 'Now add them all up. Two neighbouring cells walk their shared edge in opposite directions, so those contributions cancel, in pairs, everywhere inside.',
          do: async (s, o) => {
            await o.cells.cancel({ duration: 3200 });
          },
        },
        {
          say: 'What survives is the outer edge. The circulation around the boundary equals the total curl through the surface. That\'s Stokes\' theorem.',
          do: async (s, o) => {
            await o.each.fadeOut();
            await o.sum.write({ duration: 1400 });
          },
        },
      ],
    },

    // 2
    {
      id: 'stokes-card',
      title: 'The theorem and the right hand',
      scene(s) {
        const card = s.defCard({ kind: 'theorem', title: "Stokes' theorem", x: 480, y: 100, tex: '\\oint_{\\partial S} \\vec F\\cdot d\\vec r = \\iint_S \\operatorname{curl}\\vec F\\cdot d\\vec S', visible: false });
        const hyp = s.text('S piecewise smooth and oriented; ∂S a simple closed curve, oriented by the right hand; F with continuous partials near S.', { x: 480, y: 218, size: 30, width: 880, color: C.muted, visible: false });
        const row = rowAt(s, 45, 32);
        const thumb = row('\\text{thumb: } \\col{purple}{\\vec N}', 300);
        const fingers = row('\\text{fingers: direction of } \\col{red}{\\partial S}', 360);
        const walk = s.text('Walk along the edge with your head pointing along N: the surface stays on your left.', { x: 230, y: 475, size: 30, width: 380, visible: false });
        const sp = s.space3d({ x: 700, y: 405, size: 300, range: [[-1.8, 1.8], [-1.8, 1.8], [-0.3, 1.9]], ticks: 0, floor: true, yaw: CAM[0], pitch: 24, visible: false });
        const S = sp.parametric(P.sphere({ r: 1.4, phi: [0, PI / 2] }), { color: C.blue, opacity: 0.55, mesh: [10, 4], res: [28, 10], visible: false });
        const normals = S.normals({ n: [8, 3], length: 0.5, color: C.purple, visible: false });
        const rim = sp.curve(circleAt(0, 1.4), { t: [0, TAU], color: C.red, width: 5, arrows: 4, visible: false });
        const m = rim.marker(0, { tangent: { length: 0.7, color: C.red, label: null }, color: C.ink, visible: false });
        return { card, hyp, thumb, fingers, walk, sp, S, normals, rim, m };
      },
      steps: [
        {
          say: 'Here is the theorem. The work done by $\\vec F${F} around the boundary of $S${S} equals the flux of the curl of $\\vec F${F} through $S${S}, for a smooth enough surface with a nice boundary curve and a field with continuous partial derivatives.',
          do: async (s, o) => {
            await o.card.reveal();
            await s.all(o.hyp.fadeIn(), o.sp.draw());
            await o.S.grow({ along: 'v' });
          },
        },
        {
          say: 'The two orientations must match. Point your right thumb along the normal; your fingers curl in the direction to walk the boundary. For a hemisphere with outward normals, that\'s counterclockwise seen from above.',
          do: async (s, o) => {
            await s.all(o.normals.draw({ lag: 30 }), o.thumb.write());
            await s.all(o.rim.draw({ duration: 1600 }), o.fingers.write());
          },
        },
        {
          say: 'Another way to say it: walk along the edge with your head pointing along the normal, and the surface stays on your left.',
          do: async (s, o) => {
            await s.all(o.m.draw(), o.walk.fadeIn());
            await o.m.moveT(TAU, { duration: 4500 });
          },
        },
      ],
    },

    // 3
    {
      id: 'disk-example',
      title: 'Both sides on a disk',
      scene(s) {
        const row = rowAt(s, 45, 31);
        const rows = [
          row(`\\vec F = ${F3.tex}`, 65),
          row(`\\operatorname{curl}\\vec F = ${texVec(CURL3)}`, 130, { color: C.purple }),
          row(`\\vec N = \\langle 0, 0, 1\\rangle:\\ \\ \\operatorname{curl}\\vec F\\cdot\\vec N = ${texNum(CURL3_DOT_N)}`, 195),
          row(`\\iint_S ${texNum(CURL3_DOT_N)}\\,dS = ${texNum(CURL3_DOT_N)}\\cdot\\pi = \\col{green}{${texNum(FLUX3)}}`, 270),
          row('\\vec r(t) = \\langle \\cos t, \\sin t, 1\\rangle', 365, { color: C.red }),
          row("\\vec F\\cdot\\vec r\\,' = \\sin^2 t + \\cos^2 t = 1", 430),
          row(`\\oint_{\\partial S} \\vec F\\cdot d\\vec r = \\int_0^{2\\pi} 1\\,dt = \\col{green}{${texNum(CIRC3)}}\\ \\checkmark`, 510),
        ];
        const sp = s.space3d({ x: 720, y: 300, size: 320, range: [[-1.5, 1.5], [-1.5, 1.5], [0, 2.6]], ticks: 1, floor: true, yaw: CAM[0], pitch: 22, visible: false });
        const S = sp.surface(() => 1, { domain: { disk: 1 }, color: C.blue, opacity: 0.55, mesh: 6, res: 20, visible: false });
        const curls = sp.group3d({ visible: false });
        for (const q of [[0, 0], [0.55, 0.2], [-0.4, 0.5], [-0.2, -0.6], [0.45, -0.5]]) sp.vector(CURL3.map((c) => c * 0.3), { tail: [q[0], q[1], 1], color: C.purple, width: 4, parent: curls });
        const N = sp.vector([0, 0, 0.8], { tail: [0.75, 0.55, 1], color: C.ink, label: '\\vec N', labelSize: 30, visible: false });
        const rim = sp.curve(circleAt(1), { t: [0, TAU], color: C.red, width: 5, arrows: 4, visible: false });
        return { rows, sp, S, curls, N, rim };
      },
      steps: [
        {
          say: 'Check it on an example. $\\vec F = \\langle -y, x, x + y\\rangle${F equals the field minus y, x, x plus y}, and $S${S} is the flat unit disk at height one, facing up. The curl is one, minus one, two, and dotted with the upward normal it\'s two.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await o.S.grow();
            await s.all(o.rows[1].write(), o.curls.fadeIn());
            await s.all(o.N.grow(), o.rows[2].write());
          },
        },
        {
          say: 'A constant two over a disk of area pi: the curl flux is two pi.',
          do: async (s, o) => {
            await o.rows[3].write();
          },
        },
        {
          say: 'Now the other side. The boundary is the unit circle at height one, counterclockwise. The dot product with the velocity is one at every instant, so the circulation is two pi as well.',
          do: async (s, o) => {
            await s.all(o.rim.draw({ duration: 1500 }), o.rows[4].write());
            await o.rows[5].write();
            await o.rows[6].write();
            await o.sp.orbit(30, 3000);
          },
        },
      ],
    },

    // 4
    {
      id: 'try-boundary-orient',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Use your right hand.',
      prompt: '$S$ is the upper unit hemisphere with the outward (upward) normal. For Stokes\' theorem, $\\partial S$, the unit circle in the $xy$-plane, is traversed:',
      figure(s) {
        const sp = s.space3d({ x: 480, y: 320, size: 640, range: [[-1.4, 1.4], [-1.4, 1.4], [-0.2, 1.4]], ticks: 0, floor: true, yaw: CAM[0], pitch: 26 });
        const S = sp.parametric(P.sphere({ r: 1, phi: [0, PI / 2] }), { color: C.blue, opacity: 0.55, mesh: [10, 4], res: [28, 10] });
        S.normals({ n: [8, 3], length: 0.4, color: C.purple, width: 5 });
        sp.curve(circleAt(0), { t: [0, TAU], color: C.red, width: 7 });
      },
      answer: { type: 'choice', value: 'ccw' },
      choices: [
        { id: 'ccw', label: 'Counterclockwise, seen from above', why: 'Right: thumb along the outward (upward) normal, and your fingers curl counterclockwise seen from above. Walking that way with your head up, the hemisphere is on your left.' },
        { id: 'cw', label: 'Clockwise, seen from above', why: 'That goes with the inward (downward) normal. With your thumb up, your fingers curl counterclockwise.' },
        { id: 'either', label: 'Either way: it doesn\'t matter', why: 'It matters: reversing the boundary flips the sign of the line integral, so only one direction makes the two sides equal.' },
      ],
      hint: 'Point your right thumb up, along the normal. Which way do your fingers curl, seen from above?',
      solution: [
        'Stokes\' theorem needs the boundary oriented by the right-hand rule: thumb along $\\vec N$, fingers along $\\partial S$.',
        'Here $\\vec N$ points outward, which on the upper hemisphere means up-ish, so the fingers curl **counterclockwise** seen from above.',
        'Check with the walking rule: on the circle, head pointing out of the hemisphere, walking counterclockwise keeps the hemisphere on your left.',
      ],
    },

    // 5
    {
      id: 'any-surface',
      title: "The surface doesn't matter",
      scene(s) {
        const row = rowAt(s, 45, 32);
        const rows = [
          row(`\\vec F = ${F5.tex}`, 65),
          row('\\operatorname{curl}\\vec F = \\langle 0, 0, 2\\rangle', 125, { color: C.purple }),
          row(`\\oint_{\\partial S} \\vec F\\cdot d\\vec r = ${texNum(CIRC5)}`, 198, { color: C.red }),
        ];
        const head = row('\\iint_S \\operatorname{curl}\\vec F\\cdot d\\vec S\\,:', 290, { size: 30 });
        const reads = CAPS.map(({ name }, i) => row(`\\text{${name}:}\\ \\ \\col{green}{${texNum(CAP_FLUX[i])}}`, 352 + 48 * i, { size: 32 }));
        const hemi = row(`\\int_0^{2\\pi}\\!\\!\\int_0^{\\pi/2} 2\\cos\\varphi\\,\\sin\\varphi\\,d\\varphi\\,d\\theta = ${texNum(HEMI_DIRECT)}`, 518, { size: 30, color: C.muted });
        const sp = s.space3d({ x: 720, y: 300, size: 340, range: [[-1.6, 1.6], [-1.6, 1.6], [-0.2, 2.3]], ticks: 0, floor: true, yaw: CAM[0], pitch: 22, visible: false });
        const S = sp.parametric(CAPS[0].fn, { u: [0, TAU], v: [0, 1], res: [32, 12], edges: ['v1'], flip: true, color: C.blue, opacity: 0.6, mesh: [12, 5], clip: false, visible: false });
        const rim = sp.curve(circleAt(0), { t: [0, TAU], color: C.red, width: 5, arrows: 4, visible: false });
        return { rows, head, reads, hemi, sp, S, rim };
      },
      steps: [
        {
          say: 'Keep the boundary, and change the surface. The rim is the unit circle, counterclockwise; the field $\\langle -y, x, 0\\rangle${minus y, x, zero} has curl zero, zero, two. Through the flat disk the curl flux is two times pi.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await s.all(o.rim.draw({ duration: 1400 }), o.rows[1].write());
            await o.rows[2].write();
            await o.S.grow({ duration: 1000 });
            await s.all(o.head.write(), o.reads[0].write({ delay: 400 }));
          },
        },
        {
          say: 'Now balloon the surface into a hemisphere, then a tall bulb, with the rim held fixed. The curl flux can\'t change: it always equals the same line integral around the same rim. Two pi every time.',
          do: async (s, o) => {
            await o.S.setFn(CAPS[1].fn, { duration: 1800 });
            await s.all(o.reads[1].write(), o.hemi.fadeIn());
            await o.S.setFn(CAPS[2].fn, { duration: 1800 });
            await o.reads[2].write();
          },
        },
        {
          say: 'So when you need a curl flux, you may swap the surface for the easiest one with the same boundary, as long as the orientation matches. Usually that\'s something flat.',
          do: async (s, o) => {
            await o.S.setFn(CAPS[0].fn, { duration: 1800 });
            await s.ring(o.reads[0], { color: 'green' });
            await o.sp.orbit(30, 3000);
          },
        },
      ],
    },

    // lab
    {
      id: 'lab-stokes',
      kind: 'lab',
      title: "Stokes' theorem in the lab",
      say: 'The flux calculator checks Stokes\' theorem on any surface you type. Keep the rim, change the surface, and watch the curl flux stay put.',
      prompt: 'The lab\u2019s **flux calculator** works out both sides of Stokes\u2019 theorem for any surface: the circulation $\\oint_{\\partial S}\\vec F\\cdot d\\vec r$ around its boundary and the curl flux $\\iint_S \\operatorname{curl}\\vec F\\cdot d\\vec S$ (open the Stokes check).',
      tool: 'flux',
      hide: ['ambient', 'arrows'],
      example: {
        values: { Phi: ['u cos v', 'u sin v', '0'], U: ['0', '1'], V: ['0', '2pi'], flip: false, F: ['-y', 'x', '0'], boundary: true },
        steps: [
          { note: 'The flat unit disk in $\\vec F = \\langle -y, x, 0\\rangle$: $\\operatorname{curl}\\vec F = \\langle 0, 0, 2\\rangle$, so the curl flux is $2\\cdot\\pi = 2\\pi$, and the circulation around the rim is $2\\pi$ too.' },
          { note: 'Balloon it into the upper hemisphere: twice the area, same rim, and still $2\\pi$.', values: { Phi: ['R sin u cos v', 'R sin u sin v', 'R cos u'], U: ['0', 'pi/2'] }, params: { R: 1 } },
        ],
      },
      task: {
        prompt: 'Build a **third surface** whose edge is the unit circle in the $xy$-plane, counterclockwise from above, and check that its curl flux is still $2\\pi$.',
        check(snap, h) {
          const r = snap.results;
          const v = snap.values;
          if (r.error) return r.error;
          if (typeof r.curlFlux !== 'number' || typeof r.circulation !== 'number') return false;
          if (!['-y', 'x', '0'].every((c, i) => h.sameExpr(v.F?.[i], c, ['x', 'y', 'z']))) return 'Keep the field $\\vec F = \\langle -y, x, 0\\rangle$ and change the surface.';
          if (r.closed) return 'This surface is closed: it has no edge. Leave the unit circle open as its rim.';
          if (h.near(r.circulation, -2 * Math.PI, 1e-3)) return 'The rim runs clockwise: flip the normal so it points up and the rim runs counterclockwise.';
          if (!h.near(r.circulation, 2 * Math.PI, 1e-3)) return `The circulation around this edge is $${r.circulation.toFixed(3)}$, not $2\\pi$: the edge must be the unit circle $x^2 + y^2 = 1$, $z = 0$.`;
          if (h.near(r.area, Math.PI, 1e-3) || h.near(r.area, 2 * Math.PI, 1e-3)) return 'That one we have seen. Try a new shape with the same rim: a cone, or a bowl below the plane.';
          return h.near(r.curlFlux, 2 * Math.PI, 1e-3) || `The curl flux is $${r.curlFlux.toFixed(3)}$.`;
        },
        hint: 'Start from the disk $\\langle u\\cos v, u\\sin v, 0\\rangle$, $0 \\le u \\le 1$, and give it a height that is $0$ at $u = 1$: for example $z = 1 - u$ (a cone) or $z = u^2 - 1$ (a bowl).',
        solution: { values: { Phi: ['u cos v', 'u sin v', '1 - u'], U: ['0', '1'], V: ['0', '2pi'], flip: false }, note: 'The cone $z = 1 - u$ has area $\\sqrt2\\,\\pi$ and the same rim, and its curl flux is $2\\pi$ again.' },
        success: '**$2\\pi$ again.** The curl flux only depends on the rim (and its direction), so you may always swap in the easiest surface with the same boundary.',
      },
    },

    // 6
    {
      id: 'plane-cylinder',
      title: 'A circulation done as a flux',
      scene(s) {
        const row = rowAt(s, 45, 31);
        const rows = [
          row('C:\\ \\ y + z = 2\\ \\cap\\ x^2 + y^2 = 1', 70, { color: C.red }),
          row(`\\vec F = ${F6.tex}`, 135),
          row('\\operatorname{curl}\\vec F = \\langle 0, 0, 1 + 2y\\rangle', 200, { color: C.purple }),
          row('S:\\ z = 2 - y,\\ \\ \\vec N = \\langle 0, 1, 1\\rangle', 285),
          row('\\operatorname{curl}\\vec F\\cdot\\vec N = 1 + \\part{y}{2y}', 350),
          row(`\\iint_{x^2 + y^2 \\le 1} (1 + 2y)\\,dA = \\pi + 0 = \\col{green}{${texNum(FLUX6)}}`, 435),
          row(`\\text{direct: } \\oint_C \\vec F\\cdot d\\vec r = ${texNum(CIRC6)}\\ \\checkmark`, 520, { size: 30, color: C.muted }),
        ];
        const { sp, cyl, piece, N } = ellipseSpace(s, { x: 735, y: 290, size: 350 });
        const C1 = sp.curve(ELLIPSE, { t: [0, TAU], color: C.red, width: 5, arrows: 4, visible: false });
        return { rows, sp, cyl, piece, N, C1 };
      },
      steps: [
        {
          say: 'The plane $y + z = 2${y plus z equals two} cuts the cylinder $x^2 + y^2 = 1${x squared plus y squared equals one} in a tilted ellipse, $C${C}. Parametrizing it and integrating $\\vec F = \\langle -y^2, x, z^2\\rangle${F equals the field minus y squared, x, z squared} directly is messy.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await o.cyl.fadeIn({ shift: [0, 0] });
            await s.all(o.C1.draw({ duration: 1600 }), o.rows[1].write());
          },
        },
        {
          say: 'So use Stokes. The curl is zero, zero, one plus two y. For the surface, take the flat piece of the plane inside the cylinder. Its upward normal, zero, one, one, matches counterclockwise from above.',
          do: async (s, o) => {
            await o.rows[2].write();
            await o.piece.grow();
            await s.all(o.N.grow(), o.rows[3].write());
          },
        },
        {
          say: 'Curl dot normal is one plus two y. Over the unit disk, the two y part cancels by symmetry, leaving the area: pi. Grinding out the line integral directly gives pi too.',
          do: async (s, o) => {
            await o.rows[4].write();
            await s.ring([o.rows[4], 'y'], { color: 'muted' });
            await o.rows[5].write();
            await o.rows[6].fadeIn();
            await o.sp.orbit(30, 3000);
          },
        },
      ],
    },

    // 7
    {
      id: 'fill-stokes',
      kind: 'blanks',
      title: 'Both sides yourself',
      say: 'Fill these in. Then pick the easier side.',
      prompt: '$\\vec F = \\langle z, x, y\\rangle$ and $S$ is the upper unit hemisphere, oriented upward. Type the vector like `<1, 2, 3>` and the number exactly (`pi` works).',
      figure(s) {
        const sp = s.space3d({ x: 480, y: 320, size: 640, range: [[-1.4, 1.4], [-1.4, 1.4], [-0.2, 1.4]], ticks: 0, floor: true, yaw: CAM[0], pitch: 26 });
        sp.parametric(P.sphere({ r: 1, phi: [0, PI / 2] }), { color: C.blue, opacity: 0.55, mesh: [10, 4], res: [28, 10] });
        sp.curve(circleAt(0), { t: [0, TAU], color: C.red, width: 7, arrows: 4 });
      },
      lines: [
        ['\\operatorname{curl}\\vec F = ', { id: 'curl', answer: { type: 'vector', value: ['1', '1', '1'] }, hint: '$\\langle R_y - Q_z,\\ P_z - R_x,\\ Q_x - P_y\\rangle$ with $P = z$, $Q = x$, $R = y$.' }],
        ['\\iint_S \\operatorname{curl}\\vec F\\cdot d\\vec S = \\oint_C \\vec F\\cdot d\\vec r = ', { id: 'value', answer: { type: 'number', value: KEY7 }, hint: 'On the boundary circle $z = 0$, so only $\\int x\\,dy$ survives. Or use the flat unit disk instead of the hemisphere.' }],
      ],
      solution: [
        '$\\operatorname{curl}\\vec F = \\langle R_y - Q_z,\\ P_z - R_x,\\ Q_x - P_y\\rangle = \\langle 1 - 0,\\ 1 - 0,\\ 1 - 0\\rangle = \\langle 1, 1, 1\\rangle$.',
        `Boundary side: $\\vec r(t) = \\langle \\cos t, \\sin t, 0\\rangle$ counterclockwise. Then $\\vec F = \\langle 0, \\cos t, \\sin t\\rangle$, $\\vec r\\,' = \\langle -\\sin t, \\cos t, 0\\rangle$, and $\\int_0^{2\\pi} \\cos^2 t\\,dt = ${texNum(CIRC7)}$.`,
        `Or swap the hemisphere for the flat unit disk with $\\vec N = \\hat k$: $\\iint \\langle 1,1,1\\rangle\\cdot\\hat k\\,dA = \\text{area} = \\pi$. All three agree: $${texNum(FLUX7)}$.`,
      ],
    },

    // 8
    {
      id: 'closed-zero',
      title: 'Closed surfaces',
      scene(s) {
        const row = rowAt(s, 45, 32);
        const rows = [
          row(`\\vec F = ${F8.tex}`, 80),
          row('\\operatorname{curl}\\vec F = \\langle -1, -1, -1\\rangle', 145, { color: C.purple }),
        ];
        const read = row(`\\oint_{\\text{edge}} \\vec F\\cdot d\\vec r ${holeTex(0)}`, 245, { color: C.red });
        const zero = row('\\iint_{S \\text{ closed}} \\operatorname{curl}\\vec F\\cdot d\\vec S = 0', 345, { color: C.green }); // asserted above: |SPHERE_FLUX8| < 1e-6
        const div = row('\\operatorname{div}(\\operatorname{curl}\\vec F) = 0', 455, { color: C.muted });
        const sp = s.space3d({ x: 715, y: 300, size: 380, range: 1.5, ticks: 0, yaw: CAM[0], pitch: 22, visible: false });
        const S = sp.parametric(holed(HOLES[0]), { u: [0, TAU], v: [0, 1], res: [32, 16], edges: ['v0'], flip: true, color: C.blue, opacity: 0.55, mesh: [10, 6], clip: false, visible: false });
        const rim = sp.curve(rimOf(HOLES[0]), { t: [0, TAU], color: C.red, width: 5, arrows: 3, visible: false });
        const whole = sp.parametric(P.sphere({ r: 1 }), { visible: false });
        const arrows = whole.flux(CURL_F8, { n: [10, 6], scale: 0.3, visible: false });
        return { rows, read, zero, div, sp, S, rim, arrows };
      },
      steps: [
        {
          say: 'A closed surface, like a sphere, has no edge. Watch what that means. Cut a hole in the sphere: now it has an edge, and Stokes says the curl flux equals the circulation around that edge. Shrink the hole, and the edge and its circulation shrink to nothing.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write(), o.rows[1].write({ delay: 300 }));
            await s.all(o.S.grow({ along: 'v' }), o.rim.draw({ duration: 1400 }));
            await o.read.write();
            await s.all(o.S.setFn(holed(HOLES[1]), { duration: 1400 }), o.rim.setFn(rimOf(HOLES[1]), { duration: 1400 }));
            await o.read.swap(`\\oint_{\\text{edge}} \\vec F\\cdot d\\vec r ${holeTex(1)}`);
            await s.all(o.S.setFn(holed(HOLES[2]), { duration: 1400 }), o.rim.setFn(rimOf(HOLES[2]), { duration: 1400 }));
            await o.read.swap(`\\oint_{\\text{edge}} \\vec F\\cdot d\\vec r ${holeTex(2)}`);
          },
        },
        {
          say: 'So the flux of any curl through a closed surface is zero. Here the curl is the constant vector minus one, minus one, minus one: it enters one half of the sphere and leaves the other, and the two cancel exactly.',
          do: async (s, o) => {
            await s.all(o.rim.fadeOut(), o.arrows.draw({ lag: 20 }));
            await o.zero.write();
            await o.sp.orbit(50, 4000);
          },
        },
        {
          say: 'The divergence theorem will say the same thing another way: the divergence of a curl is always zero.',
          do: async (s, o) => {
            await o.div.write();
          },
        },
      ],
    },

    // 9
    {
      id: 'mistake-orientation',
      title: 'The trap: mismatched orientations',
      scene(s) {
        const row = rowAt(s, 45, 32);
        const up = row('\\vec N = \\langle 0, 1, 1\\rangle \\text{ (up)}:\\ \\ \\iint_S \\operatorname{curl}\\vec F\\cdot d\\vec S = ' + texNum(FLUX6), 90, { size: 30 });
        const bad = row(`C \\text{ clockwise}:\\ \\ \\oint_C \\vec F\\cdot d\\vec r = ${texNum(CIRC6_CW)}`, 175, { color: C.yellow });
        const neq = row(`${texNum(CIRC6_CW)} \\ne ${texNum(FLUX6)}`, 250, { color: C.red });
        const rule = s.text('Right hand first: choose N, read the boundary direction off your fingers, then compute.', { x: 245, y: 400, size: 30, width: 400, visible: false });
        const good = row(`C \\text{ counterclockwise}:\\ \\ ${texNum(CIRC6)}\\ \\col{green}{\\checkmark}`, 530, { size: 30 });
        const { sp, cyl, piece, N } = ellipseSpace(s, { x: 745, y: 320, size: 340 });
        const cw = sp.curve(ELLIPSE_CW, { t: [0, TAU], color: C.yellow, width: 5, arrows: 4, visible: false });
        const ccw = sp.curve(ELLIPSE, { t: [0, TAU], color: C.red, width: 5, arrows: 4, visible: false });
        return { up, bad, neq, rule, good, sp, cyl, piece, N, cw, ccw };
      },
      steps: [
        {
          say: 'Here\'s the trap: choosing the normal and the boundary direction separately. Keep the plane-cylinder example with the normal up, but walk the ellipse clockwise. The line integral comes out minus pi, and Stokes seems to fail.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.cyl.fadeIn({ shift: [0, 0] }), o.piece.fadeIn({ shift: [0, 0] }));
            await s.all(o.N.grow(), o.up.write());
            await o.cw.draw({ duration: 1600 });
            await o.bad.write();
            await o.neq.write();
          },
        },
        {
          say: 'It doesn\'t fail; the orientations don\'t match. Thumb up means fingers counterclockwise. Right hand first, then compute, and both sides give pi.',
          do: async (s, o) => {
            await s.strike(o.bad, { color: 'red' });
            await o.rule.fadeIn();
            await s.all(o.cw.fadeOut(), o.ccw.draw({ duration: 1600 }));
            await o.good.write();
          },
        },
      ],
    },

    // 10
    {
      id: 'wo-stokes',
      kind: 'workout',
      title: 'Work it out',
      say: 'Now one on paper. Find the curl, pick the easiest surface, match the orientation.',
      ...WO_STOKES,
      generate(rand) {
        return stokesItem({
          k: rand.pick([1, 2, 3]),
          a: rand.pick([1, 2, 3, 4]),
          n: rand.pick([1, 2, 3]),
          c: rand.pick([2, 3, 4, 5]),
          m: rand.pick([1, 2, 3]),
          axis: rand.pick(['x', 'y']),
          R: rand.pick([1, 2, 3]),
        });
      },
    },

    // 11
    {
      id: 'cp-stokes',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before we wrap up, explain the key move of this lecture in your own words.',
      prompt: 'Why can you replace the surface in Stokes\' theorem by any other surface with the same boundary? What has to stay the same, and how do you usually choose?',
      points: [
        'Both curl-flux integrals equal the same line integral around the shared boundary curve, so they equal each other',
        'The orientations must induce the same direction on the boundary (right-hand rule)',
        'Choose the simplest surface with that boundary, often a flat piece of a plane, whose normal is constant',
      ],
    },

    // 12
    {
      id: 'summary-stokes',
      title: 'What you have now',
      scene(s) {
        const p = s.plane({ x: 175, y: 250, width: 260, height: 170, range: [-3, 3, -1.9, 1.9], names: null, labels: false, grid: false, visible: false });
        const cells = p.circulation(CELL_F, { x: [-2.4, 2.4], y: [-1.2, 1.2], n: [4, 2], visible: false });
        const A = s.space3d({ x: 480, y: 250, size: 240, range: [[-1.6, 1.6], [-1.6, 1.6], [-0.2, 1.6]], ticks: 0, axes: false, yaw: CAM[0], pitch: 24, visible: false });
        const cap = A.parametric(P.sphere({ r: 1.2, phi: [0, PI / 2] }), { color: C.blue, opacity: 0.55, mesh: [8, 3], res: [24, 8], visible: false });
        const nrm = cap.normals({ n: [6, 2], length: 0.45, color: C.purple, visible: false });
        const rimA = A.curve(circleAt(0, 1.2), { t: [0, TAU], color: C.red, width: 4, arrows: 3, visible: false });
        const B = s.space3d({ x: 785, y: 250, size: 240, range: [[-1.6, 1.6], [-1.6, 1.6], [-0.2, 2.3]], ticks: 0, axes: false, yaw: CAM[0], pitch: 22, visible: false });
        const swap = B.parametric(CAPS[2].fn, { u: [0, TAU], v: [0, 1], res: [28, 10], edges: ['v1'], flip: true, color: C.blue, opacity: 0.5, mesh: [10, 4], clip: false, visible: false });
        const rimB = B.curve(circleAt(0), { t: [0, TAU], color: C.red, width: 4, arrows: 3, visible: false });
        const caps = ['circulation = curl flux', 'right-hand rule', 'swap surfaces'].map((t, i) => s.text(t, { x: [175, 480, 785][i], y: 430, size: 30, visible: false }));
        const next = s.text("Next: the flat case, Green's theorem", { x: 480, y: 520, size: 32, color: C.muted, visible: false });
        return { p, cells, A, cap, nrm, rimA, B, swap, rimB, caps, next };
      },
      steps: [
        {
          say: 'The circulation around the edge of a surface equals the flux of the curl through it: little circulations cancel everywhere inside.',
          do: async (s, o) => {
            await s.all(o.p.fadeIn({ shift: [0, 0] }), o.caps[0].fadeIn());
            await o.cells.draw({ duration: 900 });
            await o.cells.cancel({ duration: 1800 });
          },
        },
        {
          say: 'The orientations must match: thumb along the normal, fingers along the boundary.',
          do: async (s, o) => {
            await s.all(o.A.draw(), o.cap.grow({ duration: 900 }), o.caps[1].fadeIn());
            await s.all(o.nrm.draw({ lag: 30 }), o.rimA.draw({ duration: 1200 }));
          },
        },
        {
          say: 'And any surface with the same boundary gives the same answer, so pick the easiest. Next: the flat case, where the surface lies in the plane. That\'s Green\'s theorem.',
          do: async (s, o) => {
            await s.all(o.B.draw(), o.rimB.draw({ duration: 1000 }), o.caps[2].fadeIn());
            await o.swap.grow({ duration: 900 });
            await o.swap.setFn(CAPS[0].fn, { duration: 1600 });
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
