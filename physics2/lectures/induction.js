import { C, FILL } from '../../lectern/src/core/stage.js';
import { ease } from '../../lectern/src/core/tween.js';
import {
  flux, slidingBar, generator, generatorPeak, transformer, secondaryTurns, inducedSense, faradayEmf,
  dipoleFlux, dipoleFluxSlope, magnetCycle, lorentz,
} from '../model/magnetism.js';
import { bField, perpMark, bLines, charge, vec } from '../lib/magnetism.js';
import { resistor, currentArrow } from '../lib/circuits.js';

// ---------------------------------------------------------------- data (every number from the model)

const fmt = (v, d = 2) => String(Number(v.toFixed(d))).replace('-', '\u2212');
const PI = Math.PI;
const rad = (deg) => (deg * PI) / 180;

// generator of the stepped figure: 100 turns, 10 cm x 10 cm, 0.2 T, 60 Hz
const GEN = { N: 100, B: 0.2, A: 0.01, omega: 2 * PI * 60 };
const GEN_PEAK = generatorPeak(GEN); // 75.4 V
const genAt = (deg) => generator(GEN, rad(deg) / GEN.omega);
const PHI_MAX = GEN.N * GEN.B * GEN.A;
const G45 = { phi: genAt(45).phi / PHI_MAX, emf: genAt(45).emf / GEN_PEAK };
const G180 = genAt(180);
const QUARTER = genAt(90);
const GEN_DOUBLE = generatorPeak({ ...GEN, omega: 2 * GEN.omega }) / GEN_PEAK;

// magnet and coil: positions in coil radii, flux normalized to 1 with the magnet in the coil
const cycleAt = (t, speed = 1) => {
  const st = magnetCycle(t, { zFar: -3, zNear: 0, speed });
  return { ...st, phi: dipoleFlux(st.z, 1), emf: -dipoleFluxSlope(st.z, 1) * st.vz };
};
const EMF_MAX = Math.max(...Array.from({ length: 601 }, (_, i) => Math.abs(cycleAt(i / 100).emf)));
const STILL = cycleAt(2.2); // holding still inside: emf 0
const AWAY = inducedSense(-dipoleFluxSlope(1.5, 1) * 1); // flux with the normal toward the viewer is -Phi; pulling away shrinks Phi

// Lenz quiz: B into the page and growing => the flux with the normal out of the page decreases
const LENZ = inducedSense(-1);

// sliding bar: carried quiz and the sandbox numbers
const BAR_Q = { B: 0.5, L: 0.2, v: 4, R: 2 };
const BAR_QR = slidingBar(BAR_Q);
const DEMO = { B: 0.6, L: 0.5, v: 2, R: 2 };
const DEMO_R = slidingBar(DEMO);
const F_ON_POS = lorentz(1, [1, 0, 0], [0, 0, 1]); // + charge moving right in B into the page: pushed up (y < 0)

// transformer
const TR = transformer(120, 500, 50);
const TR_Q = { Vp: 240, Np: 1200, Vs: 6 };
const TR_NS = secondaryTurns(TR_Q.Vp, TR_Q.Np, TR_Q.Vs);

// ranking three coils by average emf (Faraday)
const RANK = [
  { id: 'A', N: 100, dPhi: 0.02, dt: 0.1 },
  { id: 'B', N: 50, dPhi: 0.06, dt: 0.1 },
  { id: 'C', N: 400, dPhi: 0.01, dt: 0.5 },
].map((c) => ({ ...c, emf: Math.abs(faradayEmf(c.N, c.dPhi, c.dt)) }));
const RANK_ORDER = [...RANK].sort((a, b) => b.emf - a.emf).map((c) => c.id).join('');
const RANK_OF = Object.fromEntries(RANK.map((c) => [c.id, c]));

// coil workout: a field that ramps through a tilted coil
const COIL = { N: 200, side: 10, B1: 0.1, B2: 0.5, dt: 0.2, deg: 60 };
function coilItem(d) {
  const A = (d.side / 100) ** 2;
  const phi1 = flux(d.B1, A, rad(d.deg));
  const phi2 = flux(d.B2, A, rad(d.deg));
  const emf = Math.abs(faradayEmf(d.N, phi2 - phi1, d.dt));
  return {
    prompt: `A flat square coil of ${d.N} turns, ${d.side} cm on a side, sits in a uniform magnetic field that makes ${d.deg}° with the coil's normal. The field grows steadily from ${d.B1} T to ${d.B2} T in ${d.dt} s. What is the magnitude of the average induced emf, in volts?`,
    answer: { type: 'number', value: emf, tol: Math.max(0.01, 0.015 * emf) },
    hints: [
      'Faraday\'s law: the emf is set by how fast the flux through the coil changes. Only $B$ changes here; the area and the angle stay fixed.',
      'Flux through one turn is $\\Phi_B = BA\\cos\\theta$, with $\\theta$ measured from the normal, not from the face; $A$ in m².',
      'Find $\\Delta\\Phi_B = \\Delta B\\,A\\cos\\theta$ for one turn, then $|\\mathcal E| = N\\,\\Delta\\Phi_B/\\Delta t$.',
    ],
    solution: [
      `**Picture.** The coil does not move; the field through it grows steadily, so the flux grows steadily and Faraday's law gives a constant emf $|\\mathcal E| = N\\,\\Delta\\Phi_B/\\Delta t$ while it ramps. Every one of the ${d.N} turns sees the same flux change, so their emfs add.`,
      `**Flux.** $\\Phi_B = BA\\cos\\theta$ with $\\theta = ${d.deg}^\\circ$ from the normal. Area: $A = (${fmt(d.side / 100, 2)}\\ \\text{m})^2 = ${fmt(A, 4)}\\ \\text{m}^2$, and $\\cos ${d.deg}^\\circ = ${fmt(Math.cos(rad(d.deg)), 3)}$.`,
      `**Substitute.** $\\Phi_1 = (${d.B1}\\ \\text{T})(${fmt(A, 4)}\\ \\text{m}^2)(${fmt(Math.cos(rad(d.deg)), 3)}) = ${fmt(phi1 * 1000, 3)}\\ \\text{mWb}$ and $\\Phi_2 = (${d.B2}\\ \\text{T})(${fmt(A, 4)}\\ \\text{m}^2)(${fmt(Math.cos(rad(d.deg)), 3)}) = ${fmt(phi2 * 1000, 3)}\\ \\text{mWb}$, so $\\Delta\\Phi_B = ${fmt((phi2 - phi1) * 1000, 3)}\\ \\text{mWb} = ${fmt(phi2 - phi1, 5)}\\ \\text{Wb}$.`,
      `**Result.** $|\\mathcal E| = N\\dfrac{\\Delta\\Phi_B}{\\Delta t} = ${d.N} \\times \\dfrac{${fmt(phi2 - phi1, 5)}\\ \\text{Wb}}{${d.dt}\\ \\text{s}} = ${fmt(emf, 3)}\\ \\text{V}$.`,
      `**Check.** Units: Wb/s = T·m²/s = V. Using $\\sin\\theta$ (the angle to the face) instead of $\\cos\\theta$ is the usual slip; it would give ${fmt(Math.abs(faradayEmf(d.N, (d.B2 - d.B1) * A * Math.sin(rad(d.deg)), d.dt)), 3)} V instead.`,
    ],
  };
}
const COIL_ITEM = coilItem(COIL);

// sliding-bar workout (fixed + generated)
function barItem(d) {
  const r = slidingBar(d);
  const mA = r.I * 1000;
  const Lcm = Math.round(d.L * 100);
  return {
    prompt: `A metal bar slides at ${d.v} m/s along frictionless rails ${Lcm} cm apart, closed at one end by a ${d.R} Ω resistor. A uniform ${d.B} T field is perpendicular to the plane of the rails. Find the current in the circuit, in mA.`,
    answer: { type: 'number', value: mA, tol: Math.max(0.05, 0.015 * mA) },
    hints: [
      'The bar, rails and resistor form a loop whose area grows as the bar slides: the moving bar acts as a battery. What is its emf?',
      'Motional emf: $\\mathcal E = BLv$, with $L$ the rail spacing in meters.',
      'Then Ohm\'s law for the whole loop: $I = \\mathcal E / R$; multiply amps by 1000 for milliamps.',
    ],
    solution: [
      '**Picture.** The bar, the rails and the resistor form a closed loop. As the bar slides, the loop\'s area grows by $Lv$ every second, so the flux through it grows by $BLv$ every second; the bar is the "battery" and the resistor the load.',
      `**Law.** Faraday (or $q\\vec v\\times\\vec B$ on the charges in the bar) gives the motional emf $\\mathcal E = BLv$. With $L = ${Lcm}\\ \\text{cm} = ${fmt(d.L, 2)}\\ \\text{m}$: $\\mathcal E = (${d.B}\\ \\text{T})(${fmt(d.L, 2)}\\ \\text{m})(${d.v}\\ \\text{m/s}) = ${fmt(r.emf, 4)}\\ \\text{V}$.`,
      `**Current.** Ohm's law for the loop (the bar and rails have negligible resistance): $I = \\dfrac{\\mathcal E}{R} = \\dfrac{${fmt(r.emf, 4)}\\ \\text{V}}{${d.R}\\ \\Omega} = ${fmt(r.I, 5)}\\ \\text{A}$.`,
      `**Result.** $I \\approx ${fmt(mA, 3)}\\ \\text{mA}$.`,
      `**Check** with energy: the drag on the bar is $F = ILB = ${fmt(r.F, 5)}\\ \\text{N}$, so keeping it at constant speed takes a push delivering $Fv = ${fmt(r.Pmech, 5)}\\ \\text{W}$, exactly the $I^2R = ${fmt(r.Pheat, 5)}\\ \\text{W}$ the resistor turns into heat.`,
    ],
  };
}
const BAR_W = { B: 0.4, L: 0.25, v: 3, R: 5 };

// ---------------------------------------------------------------- figure helpers (stage coordinates)

/** Linear tween on the stage clock; update(u) with u in [0, 1]. */
const run = (s, duration, update) => s.clock.tween({ duration, ease: ease.linear, update });

/** A coil seen from the side: `turns` thin ellipses around the horizontal axis through (cx, cy). */
function coil(s, cx, cy, { turns = 5, gap = 18, rx = 14, ry = 70, color = C.ink, width = 4, visible = false } = {}) {
  let d = '';
  for (let k = 0; k < turns; k++) {
    const x = cx + (k - (turns - 1) / 2) * gap;
    d += `M${x} ${cy - ry}A${rx} ${ry} 0 1 0 ${x} ${cy + ry}A${rx} ${ry} 0 1 0 ${x} ${cy - ry}`;
  }
  return s.path(d, { color, width, visible });
}

/** A coil wound round a vertical core leg: `turns` flat ellipses stacked between y0 and y1. */
function legCoil(s, cx, y0, y1, turns, { rx = 34, ry = 9, visible = false } = {}) {
  let d = '';
  for (let k = 0; k < turns; k++) {
    const y = turns === 1 ? (y0 + y1) / 2 : y0 + ((y1 - y0) * k) / (turns - 1);
    d += `M${cx - rx} ${y}A${rx} ${ry} 0 1 0 ${cx + rx} ${y}A${rx} ${ry} 0 1 0 ${cx - rx} ${y}`;
  }
  return s.path(d, { color: C.ink, width: 4, visible });
}

/** Bar magnet centred at (cx, cy), N on the right; .setX(x) slides it now. */
function magnet(s, cx, cy, { len = 120, h = 44, visible = false } = {}) {
  const half = len / 2;
  const mobs = [
    s.rect(cx - half, cy - h / 2, half, h, { color: C.blue, fill: FILL.blue, width: 3, visible }),
    s.rect(cx, cy - h / 2, half, h, { color: C.red, fill: FILL.red, width: 3, visible }),
    s.tex('S', { x: cx - half / 2, y: cy, size: 30, color: C.blue, visible }),
    s.tex('N', { x: cx + half / 2, y: cy, size: 30, color: C.red, visible }),
  ];
  const base = mobs.map((m) => m.state.x);
  const o = { mobs, x: cx };
  o.setX = (x) => {
    mobs.forEach((m, i) => m.set({ x: base[i] + x - cx }));
    o.x = x;
  };
  o.fadeIn = () => Promise.all(mobs.map((m) => m.fadeIn({ shift: [0, 0] })));
  o.fadeOut = () => Promise.all(mobs.map((m) => m.fadeOut()));
  return o;
}

/** A circular arrow (current sense) of radius r around (cx, cy). */
function arcArrow(s, cx, cy, r, ccw, { color = C.teal, width = 5, visible = false } = {}) {
  const a0 = ccw ? -60 : 240;
  const a1 = ccw ? 240 : -60;
  const pts = Array.from({ length: 61 }, (_, i) => {
    const a = rad(a0 + ((a1 - a0) * i) / 60);
    return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
  });
  const [px, py] = pts[60];
  const [qx, qy] = pts[57];
  const L = Math.hypot(px - qx, py - qy);
  const [ux, uy] = [(px - qx) / L, (py - qy) / L];
  const head = s.polygon([[px + ux * 14, py + uy * 14], [px - uy * 10, py + ux * 10], [px + uy * 10, py - ux * 10]], { color, fill: color, width: 2, visible });
  const arc = s.path('M' + pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L'), { color, width, visible });
  return s.group(arc, head);
}

/** Galvanometer: circle with a needle; .set(v) with v in [-1, 1]. */
function meter(s, cx, cy, { r = 46, visible = false } = {}) {
  const ring = s.circle(cx, cy, r, { color: C.ink, width: 4, fill: FILL.muted, visible });
  const needle = s.line(cx, cy + r * 0.4, cx, cy - r * 0.75, { color: C.teal, width: 4, visible });
  const pivot = s.dot(cx, cy + r * 0.4, { r: 5, color: C.ink, visible });
  const o = { mobs: [ring, needle, pivot] };
  o.set = (v) => {
    const a = Math.max(-1, Math.min(1, v)) * rad(60);
    const L = r * 1.1;
    needle.setEndsNow(cx, cy + r * 0.4, cx + L * Math.sin(a), cy + r * 0.4 - L * Math.cos(a));
  };
  o.fadeIn = () => Promise.all(o.mobs.map((m) => m.fadeIn({ shift: [0, 0] })));
  return o;
}

/**
 * A loop seen end-on in a field pointing right, turning about (cx, cy). th = angle (degrees) of its normal from B.
 * sides: velocity arrows (green) on its two sides and the induced current there (teal ⊙ / ⊗, faded when weak).
 */
function genLoop(s, cx, cy, { R = 110, th = 0, sides = true, visible = false } = {}) {
  const loop = s.line(0, 0, 1, 0, { color: C.ink, width: 7, visible });
  const axle = s.dot(cx, cy, { r: 6, color: C.muted, visible });
  const n = vec(s, cx, cy, cx + 1, cy, { color: C.muted, width: 3, label: '\\hat n', visible });
  const vs = sides ? [0, 1].map(() => vec(s, 0, 0, 1, 0, { color: C.green, width: 4, visible })) : [];
  const marks = sides ? [0, 1].map(() => perpMark(s, 0, 0, 'in', { r: 15, color: C.teal, visible })) : [];
  const o = { th, live: false, loop, axle, n, vs, marks };
  o.set = (deg) => {
    o.th = deg;
    const r = rad(deg);
    const u = [-Math.sin(r), -Math.cos(r)];
    const nn = [Math.cos(r), -Math.sin(r)];
    loop.setEndsNow(cx + R * u[0], cy + R * u[1], cx - R * u[0], cy - R * u[1]);
    n.point(cx, cy, cx + nn[0] * R * 0.75, cy + nn[1] * R * 0.75);
    if (!sides) return o;
    [1, -1].forEach((k, i) => {
      const x = cx + k * R * u[0];
      const y = cy + k * R * u[1];
      const v = [-k * Math.cos(r), k * Math.sin(r)];
      vs[i].point(x + v[0] * 18, y + v[1] * 18, x + v[0] * 78, y + v[1] * 78);
      const F = lorentz(1, [v[0], v[1], 0], [1, 0, 0]);
      marks[i].setDir(F[2] > 0 ? 'in' : 'out').place(x, y);
      if (o.live) marks[i].set({ opacity: 0.15 + 0.85 * Math.abs(Math.sin(r)) });
    });
    return o;
  };
  o.turnTo = (deg, { duration = 1200, linear = false, onUpdate } = {}) => {
    let d0 = null;
    return s.clock.tween({
      duration,
      ease: linear ? ease.linear : ease.inOut,
      start: () => (d0 = o.th),
      update: (t) => {
        d0 ??= o.th;
        o.set(d0 + (deg - d0) * t);
        onUpdate?.(o.th);
      },
    });
  };
  const mobs = [loop, axle, n, ...vs, ...marks];
  o.draw = async () => {
    await Promise.all([loop.draw({ duration: 600 }), axle.draw()]);
    await n.draw({ duration: 500 });
    if (sides) {
      await Promise.all([...vs.map((m) => m.draw({ duration: 500 })), ...marks.map((m) => m.fadeIn({ shift: [0, 0] }))]);
      o.live = true;
      o.set(o.th);
    }
  };
  o.fadeOut = () => Promise.all(mobs.map((m) => m.fadeOut()));
  if (visible && sides) o.live = true;
  o.set(th);
  return o;
}

/** Plot panel with one graph and a TeX name at its top left. */
function panel(s, { x, y, w, h, range, f, color, name, dash, visible = false, graphVisible = visible }) {
  const ax = s.axes({ x, y, width: w, height: h, range, labels: false, visible });
  const g = ax.graph(f, { color, width: 4, dash, visible: graphVisible });
  const label = s.tex(name, { x: x - w / 2 + 14, y: y - h / 2 - 4, size: 32, color, anchor: [0, 1], visible });
  return { ax, g, label };
}

/** Angle ticks (radians on the x axis) under a plot. */
function degTicks(s, ax, y, visible = false) {
  return s.group(...[90, 180, 270, 360].map((d) => s.tex(`${d}^\\circ`, { x: ax.toStage([rad(d), 0])[0], y, size: 30, color: C.muted, visible })));
}

/** Generator figure: loop + field on the left, flux and emf against the angle on the right. */
function genFigure(s, th, { visible = true } = {}) {
  const field = bLines(s, { x: 60, y: 140, w: 330, h: 330, n: 5, dir: 'right', visible });
  const loop = genLoop(s, 225, 305, { R: 105, th, visible });
  const range = [0, 2 * PI + 0.2, -1.3, 1.3];
  const fl = panel(s, { x: 690, y: 175, w: 400, h: 170, range, f: Math.cos, color: C.purple, name: '\\Phi_B', visible });
  const em = panel(s, { x: 690, y: 420, w: 400, h: 170, range, f: Math.sin, color: C.teal, name: '\\mathcal E', visible });
  const ticks = degTicks(s, em.ax, 535, visible);
  const m1 = fl.ax.marker(rad(th), { graph: fl.g, color: C.purple, visible });
  const m2 = em.ax.marker(rad(th), { graph: em.g, color: C.teal, visible });
  const readout = s.tex('', { x: 45, y: 545, size: 30, anchor: [0, 0.5], visible: false });
  const o = { field, loop, fl, em, ticks, m1, m2, readout };
  o.sync = (deg) => {
    const x = rad(((deg % 360) + 360) % 360);
    for (const m of [m1, m2]) {
      m.xv = x;
      m.redraw();
    }
  };
  o.turn = (deg, opts = {}) => loop.turnTo(deg, { ...opts, onUpdate: o.sync });
  return o;
}

/** Rails, resistor, field, shaded circuit area and the sliding bar; .place(x, dir) moves the bar now. */
const RL = { x0: 230, x1: 860, top: 270, bot: 470 };
const RMID = (RL.top + RL.bot) / 2;
function rails(s, { bx = 360, dir = 1, visible = false, vLen = 90 } = {}) {
  const field = bField(s, { x: RL.x0 + 10, y: RL.top - 40, w: RL.x1 - RL.x0 - 10, h: RL.bot - RL.top + 80, dir: 'in', step: 66, opacity: 0.4, visible });
  const area = s.rect(RL.x0, RL.top, bx - RL.x0, RL.bot - RL.top, { color: C.purple, fill: FILL.purple, width: 0, visible });
  const top = s.line(RL.x0, RL.top, RL.x1, RL.top, { color: C.ink, width: 5, visible });
  const bot = s.line(RL.x0, RL.bot, RL.x1, RL.bot, { color: C.ink, width: 5, visible });
  const res = resistor(s, [RL.x0, RL.top], [RL.x0, RL.bot], { visible });
  const bar = s.line(bx, RL.top - 22, bx, RL.bot + 22, { color: C.ink, width: 10, visible });
  const v = vec(s, bx, RMID, bx + 1, RMID, { color: C.green, width: 5, label: '\\vec v', visible });
  const o = { field, area, top, bot, res, bar, v, bx, dir, vLen };
  o.place = (x, d = o.dir) => {
    o.bx = x;
    o.dir = d;
    area.setRectNow(RL.x0, RL.top, x - RL.x0, RL.bot - RL.top);
    bar.setEndsNow(x, RL.top - 22, x, RL.bot + 22);
    v.point(x + d * 14, RMID, x + d * (14 + o.vLen), RMID);
    o.follow?.(x, d);
  };
  o.slide = (x1, duration, d = o.dir) => {
    let x0 = null;
    return s.clock.tween({
      duration,
      ease: ease.inOut,
      start: () => (x0 = o.bx),
      update: (t) => {
        x0 ??= o.bx;
        o.place(x0 + (x1 - x0) * t, d);
      },
    });
  };
  o.draw = async () => {
    await field.fadeIn({ shift: [0, 0] });
    await Promise.all([top.draw({ duration: 600 }), bot.draw({ duration: 600 }), res.draw({ duration: 600 })]);
    await Promise.all([bar.draw({ duration: 500 }), area.fadeIn({ shift: [0, 0] })]);
  };
  o.place(bx, dir);
  return o;
}

/** The lenz figure: a loop in a ⊗ field whose strength we change. */
function lenzFig(s, { visible = false } = {}) {
  const field = bField(s, { x: 70, y: 140, w: 400, h: 380, dir: 'in', step: 64, opacity: 0.35, visible });
  const loop = s.rect(150, 220, 240, 220, { color: C.ink, width: 6, radius: 6, visible });
  const bind = perpMark(s, 270, 330, 'out', { r: 24, color: C.purple, width: 4, visible: false });
  const bLab = s.tex('\\vec B_{\\text{ind}}', { x: 270, y: 385, size: 30, color: C.purple, visible: false });
  const ccw = arcArrow(s, 270, 330, 82, true);
  const cw = arcArrow(s, 270, 330, 82, false);
  return { field, loop, bind, bLab, ccw, cw };
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'induction',
  title: 'Induction',
  goals: [
    'Compute magnetic flux $\\Phi_B = BA\\cos\\theta$ through a loop.',
    'Use Faraday\'s law $\\mathcal E = -N\\,d\\Phi_B/dt$: only a changing flux induces an emf.',
    'Find the direction of an induced current with Lenz\'s law.',
    'Apply motional emf $\\mathcal E = BLv$ to a bar sliding on rails, including the drag force and energy balance.',
    'Explain generators (emf peaks when the flux is zero) and transformers ($V_s/V_p = N_s/N_p$).',
  ],
  beats: [
    // ------------------------------------------------ the discovery
    {
      id: 'discovery',
      title: 'A changing field makes a current',
      scene(s) {
        const before = s.tex('I \\;\\longrightarrow\\; \\vec B', { x: 240, y: 90, size: 40, color: C.muted, visible: false });
        const after = s.tex('\\text{changing } \\vec B \\;\\longrightarrow\\; I', { x: 660, y: 90, size: 40, color: C.teal, visible: false });
        const c = coil(s, 560, 280);
        const leads = s.path('M542 350 L542 470 L620 470 M578 350 L578 430', { color: C.ink, width: 4, visible: false });
        const g = meter(s, 680, 455);
        const lead2 = s.path('M578 430 L640 430', { color: C.ink, width: 4, visible: false });
        const mag = magnet(s, 160, 280);
        const name = s.text('electromagnetic induction', { x: 480, y: 545, size: 36, visible: false });
        return { before, after, c, leads, lead2, g, mag, name };
      },
      steps: [
        { say: 'So far, currents made magnetic fields.', do: (s, o) => o.before.write() },
        {
          say: 'In $1831${eighteen thirty-one}, Faraday found the reverse: a changing magnetic field makes a current.',
          do: (s, o) => o.after.write(),
        },
        {
          say: 'Move a magnet near a coil of wire, and a current flows, with no battery anywhere.',
          do: async (s, o) => {
            await Promise.all([o.c.draw({ duration: 700 }), o.leads.draw({ duration: 700 }), o.lead2.draw({ duration: 700 }), o.g.fadeIn(), o.mag.fadeIn()]);
            await run(s, 1500, (u) => {
              const st = cycleAt(1.5 * u);
              o.mag.setX(560 + st.z * 133);
              o.g.set(st.emf / EMF_MAX);
            });
          },
        },
        { say: 'This is electromagnetic induction, and it\'s how nearly all electric power is generated.', do: (s, o) => o.name.fadeIn() },
      ],
    },
    // ------------------------------------------------ flux
    {
      id: 'flux',
      title: 'Magnetic flux',
      scene(s) {
        const field = bLines(s, { x: 70, y: 150, w: 380, h: 340, n: 5, dir: 'right' });
        const loop = genLoop(s, 260, 320, { R: 120, th: 0, sides: false });
        const gauss = s.tex('\\Phi_E = \\oint \\vec E\\cdot d\\vec A', { x: 700, y: 140, size: 32, color: C.muted, visible: false });
        const eq = s.tex('\\Phi_B = BA\\cos\\theta', { x: 700, y: 250, size: 48, visible: false });
        const theta = s.tex('\\theta', { x: 345, y: 295, size: 32, color: C.muted, visible: false });
        const read = s.tex('\\theta = 0^\\circ:\\ \\Phi_B = BA', { x: 700, y: 350, size: 36, color: C.green, visible: false });
        const unit = s.tex('1\\ \\text{Wb} = 1\\ \\text{T}\\cdot\\text{m}^2', { x: 700, y: 460, size: 36, visible: false });
        return { field, loop, gauss, eq, theta, read, unit };
      },
      steps: [
        {
          say: 'The quantity that matters is the magnetic flux through a loop: how much field passes through the area it encloses.',
          do: async (s, o) => {
            await o.field.draw();
            await o.loop.draw();
          },
        },
        {
          say: 'It\'s the same idea as electric flux in Gauss\'s law, but now through a surface bounded by a wire.',
          do: (s, o) => o.gauss.fadeIn(),
        },
        {
          say: '$\\Phi_B = BA\\cos\\theta${Magnetic flux equals B, times A, times the cosine of theta}, where theta is the angle between B and the loop\'s normal.',
          do: async (s, o) => {
            await o.eq.write();
            await o.loop.turnTo(40, { duration: 900 });
            await o.theta.fadeIn();
          },
        },
        {
          say: 'It\'s largest when the loop faces the field, and zero when the loop is edge-on.',
          do: async (s, o) => {
            await o.theta.fadeOut();
            await o.loop.turnTo(0, { duration: 700 });
            await o.read.fadeIn();
            await s.wait(600);
            await s.all(o.loop.turnTo(90, { duration: 1200 }), o.read.swap('\\theta = 90^\\circ:\\ \\Phi_B = 0'));
          },
        },
        { say: 'Flux is measured in webers: tesla square meters.', do: (s, o) => o.unit.fadeIn() },
      ],
    },
    // ------------------------------------------------ Faraday's law
    {
      id: 'faraday-law',
      title: 'Faraday\'s law',
      scene(s) {
        const eq = s.tex('\\mathcal E = -\\part{N}{N}\\,\\part{rate}{\\dfrac{d\\Phi_B}{dt}}', { x: 480, y: 105, size: 56, visible: false });
        const mk = (x, f, title, out, outColor) => ({
          ...panel(s, { x, y: 360, w: 340, h: 170, range: [0, 4, -0.15, 1.2], f, color: C.purple, name: '\\Phi_B' }),
          title: s.tex(title, { x, y: 240, size: 32, color: C.muted, visible: false }),
          out: s.tex(out, { x, y: 490, size: 36, color: outColor, visible: false }),
        });
        const big = mk(250, () => 1, '\\text{huge, steady}', '\\mathcal E = 0', C.muted);
        const fast = mk(710, (t) => (t < 1.5 ? 0 : t < 2 ? (t - 1.5) * 0.8 : 0.4), '\\text{small, fast}', '\\mathcal E\\ \\text{large}', C.teal);
        const three = s.tex('\\Phi_B = \\part{B}{B}\\,\\part{A}{A}\\cos\\part{th}{\\theta}', { x: 480, y: 380, size: 52, visible: false });
        return { eq, big, fast, three };
      },
      steps: [
        {
          say: 'And Faraday\'s law: $\\mathcal E = -N\\,\\frac{d\\Phi_B}{dt}${the induced emf equals minus N, times the rate of change of the flux}.',
          do: (s, o) => o.eq.write({ duration: 1400 }),
        },
        {
          say: 'So the emf depends on how fast the flux changes, times the number of turns.',
          do: async (s, o) => {
            o.ring1 = s.surround(o.eq.partBox('rate'), { color: C.yellow });
            await o.ring1.fadeIn({ shift: [0, 0] });
            await s.wait(500);
            await o.ring1.retarget(o.eq.partBox('N'));
          },
        },
        {
          say: 'A huge steady flux induces nothing. A small flux that changes quickly induces a lot.',
          do: async (s, o) => {
            await o.ring1.fadeOut();
            await s.all(o.big.ax.fadeIn(), o.big.label.fadeIn(), o.big.title.fadeIn());
            await o.big.g.draw({ duration: 900 });
            await o.big.out.fadeIn();
            await s.all(o.fast.ax.fadeIn(), o.fast.label.fadeIn(), o.fast.title.fadeIn());
            await o.fast.g.draw({ duration: 900 });
            await o.fast.out.fadeIn();
          },
        },
        {
          say: 'Change B, change the area, or change the angle: any of the three works.',
          do: async (s, o) => {
            await s.all(...[o.big, o.fast].flatMap((p) => [p.ax.fadeOut(), p.g.fadeOut(), p.label.fadeOut(), p.title.fadeOut(), p.out.fadeOut()]));
            await o.three.write();
            await s.stagger(['B', 'A', 'th'].map((k) => () => o.three.color(k, C.yellow)), 600);
          },
        },
      ],
    },
    // ------------------------------------------------ Lenz
    {
      id: 'lenz',
      title: 'Lenz\'s law: oppose the change',
      scene(s) {
        const eq = s.tex('\\mathcal E = \\part{minus}{-}N\\,\\dfrac{d\\Phi_B}{dt}', { x: 480, y: 88, size: 44 });
        const f = lenzFig(s);
        const up = s.tex('\\Phi_B\\uparrow\\ \\Rightarrow\\ \\vec B_{\\text{ind}}\\ \\text{against}', { x: 700, y: 240, size: 36, visible: false });
        const down = s.tex('\\Phi_B\\downarrow\\ \\Rightarrow\\ \\vec B_{\\text{ind}}\\ \\text{along}', { x: 700, y: 330, size: 36, visible: false });
        const stamp = s.stamp('energy conservation', { x: 700, y: 460, color: 'green', rotate: -4 });
        return { eq, ...f, up, down, stamp };
      },
      steps: [
        {
          say: 'The minus sign is Lenz\'s law.',
          do: async (s, o) => {
            o.ring = s.ring([o.eq, 'minus'], { color: 'yellow' });
          },
        },
        {
          say: 'The induced current flows in the direction whose own magnetic field opposes the change in flux.',
          do: async (s, o) => {
            await o.field.fadeIn({ shift: [0, 0] });
            await o.loop.draw({ duration: 700 });
          },
        },
        {
          say: 'Flux increasing? The induced field points against it.',
          do: async (s, o) => {
            await o.field.animate({ opacity: 0.95 }, { duration: 1200 });
            await s.all(o.bind.fadeIn({ shift: [0, 0] }), o.bLab.fadeIn(), o.ccw.fadeIn({ shift: [0, 0] }));
            await o.up.fadeIn();
          },
        },
        {
          say: 'Flux decreasing? The induced field points along it, trying to keep it up.',
          do: async (s, o) => {
            await s.all(o.ccw.fadeOut(), o.field.animate({ opacity: 0.2 }, { duration: 1200 }));
            o.bind.setDir('in');
            await s.all(o.cw.fadeIn({ shift: [0, 0] }), o.bind.indicate());
            await o.down.fadeIn();
          },
        },
        {
          say: 'It\'s energy conservation in disguise. If the induced current helped the change, a tiny nudge would run away into free energy.',
          do: (s, o) => o.stamp.slam(),
        },
      ],
    },
    // ------------------------------------------------ magnet and coil
    {
      id: 'magnet-coil',
      title: 'A magnet, a coil, and a meter',
      scene(s) {
        const CX = 290;
        const SC = 56;
        const c = coil(s, CX, 300, { visible: true });
        const mag = magnet(s, CX - 3 * SC, 300, { visible: true });
        const fl = panel(s, { x: 690, y: 175, w: 400, h: 170, range: [0, 6, -0.2, 1.2], f: (t) => cycleAt(t).phi, color: C.purple, name: '\\Phi_B', visible: true, graphVisible: false });
        const em = panel(s, { x: 690, y: 420, w: 400, h: 170, range: [0, 6, -1.25, 1.25], f: (t) => cycleAt(t).emf / EMF_MAX, color: C.teal, name: '\\mathcal E', visible: true, graphVisible: false });
        const phases = s.group(...['in', 'hold', 'out', 'hold'].map((w, i) => s.text(w, { x: em.ax.toStage([0.75 + 1.5 * i, 0])[0], y: 545, size: 30, color: C.muted, visible: false })));
        const m1 = fl.ax.marker(0, { graph: fl.g, color: C.purple, visible: false });
        const m2 = em.ax.marker(0, { graph: em.g, color: C.teal, visible: false });
        const poleL = s.tex('N', { x: CX - 58, y: 205, size: 32, color: C.red, visible: false });
        const poleR = s.tex('S', { x: CX + 58, y: 205, size: 32, color: C.blue, visible: false });
        const bumps = [0, 3].map((t0) => {
          const [x0, y0] = em.ax.toStage([t0, 1.2]);
          const [x1, y1] = em.ax.toStage([t0 + 1.5, -1.2]);
          return s.rect(x0, y0, x1 - x0, y1 - y0, { color: C.yellow, width: 3, radius: 10, visible: false });
        });
        const work = s.text('you do work', { x: CX, y: 450, size: 32, color: C.green, visible: false });
        const o = { c, mag, fl, em, phases, m1, m2, poleL, poleR, bumps, work };
        o.at = (t, trace = true) => {
          const st = cycleAt(t);
          mag.setX(CX + st.z * SC);
          if (trace) {
            fl.g.setShown(0, t);
            em.g.setShown(0, t);
          }
          for (const m of [m1, m2]) {
            m.xv = t;
            m.redraw();
          }
        };
        return o;
      },
      steps: [
        {
          say: 'Watch a magnet go into a coil, wait, come out, and wait.',
          do: async (s, o) => {
            o.fl.g.setShown(0, 0);
            o.em.g.setShown(0, 0);
            o.fl.g.show();
            o.em.g.show();
            o.m1.show();
            o.m2.show();
            await run(s, 4800, (u) => o.at(6 * u));
          },
        },
        {
          say: 'On the right, the purple curve is the flux through the coil, and the teal curve is the induced emf.',
          do: async (s, o) => {
            await s.all(o.fl.label.indicate(), o.fl.g.flash?.() ?? null);
            await s.all(o.em.label.indicate(), o.phases.fadeIn());
          },
        },
        {
          say: 'The emf only appears while the magnet moves.',
          do: (s, o) => s.stagger(o.bumps.map((b) => () => b.fadeIn({ shift: [0, 0] })), 500),
        },
        {
          say: 'And while it moves, the coil becomes a magnet itself: its near face repels the incoming magnet, and attracts the outgoing one.',
          do: async (s, o) => {
            await s.all(...o.bumps.map((b) => b.fadeOut()));
            await s.all(o.poleL.fadeIn(), o.poleR.fadeIn());
            await run(s, 1800, (u) => o.at(1.5 * u, false));
            await s.wait(500);
            await s.all(o.poleL.swap('S'), o.poleR.swap('N'));
            o.poleL.recolor(C.blue);
            o.poleR.recolor(C.red);
            await run(s, 1800, (u) => o.at(3 + 1.5 * u, false));
          },
        },
        {
          say: 'That\'s Lenz\'s law, and it\'s why you have to do work to generate the current.',
          do: (s, o) => o.work.fadeIn(),
        },
      ],
    },
    {
      id: 'change-counts',
      title: 'Change is what counts',
      scene(s) {
        const top = s.tex('\\mathcal E \\propto \\dfrac{d\\Phi_B}{dt}', { x: 480, y: 80, size: 44, visible: false });
        const ax = s.axes({ x: 480, y: 320, width: 760, height: 300, range: [0, 6, -2.4, 2.4], labels: false });
        const name = s.tex('\\mathcal E', { x: 114, y: 165, size: 32, color: C.teal, anchor: [0, 1] });
        const slow = ax.graph((t) => cycleAt(t).emf / EMF_MAX, { color: C.teal, width: 4, dash: true });
        const fast = ax.graph((t) => cycleAt(t, 2).emf / EMF_MAX, { color: C.teal, width: 5, visible: false });
        const [hx0, hy0] = ax.toStage([1.5, 0.5]);
        const [hx1, hy1] = ax.toStage([3, -0.5]);
        const hold = s.rect(hx0, hy0, hx1 - hx0, hy1 - hy0, { color: C.yellow, width: 3, radius: 8, visible: false });
        const still = s.text('magnet still: no emf', { x: (hx0 + hx1) / 2 + 60, y: hy1 + 40, size: 30, color: C.yellow, visible: false });
        const twice = s.text('twice as fast', { x: 790, y: 150, size: 30, color: C.teal, visible: false });
        const opp = s.text('the induced current opposes the change', { x: 480, y: 535, size: 32, color: C.green, visible: false });
        return { top, ax, name, slow, fast, hold, still, twice, opp };
      },
      steps: [
        { say: 'The lesson: change is what counts. The emf comes from the rate of change of flux.', do: (s, o) => o.top.write() },
        {
          say: 'A magnet sitting still inside a coil, however strong, induces nothing.',
          do: async (s, o) => {
            await o.hold.fadeIn({ shift: [0, 0] });
            await o.still.fadeIn();
          },
        },
        {
          say: 'Move it twice as fast, and the emf doubles, for half as long.',
          do: async (s, o) => {
            await s.all(o.hold.fadeOut(), o.still.fadeOut());
            await o.fast.draw({ duration: 2200 });
            await o.twice.fadeIn();
          },
        },
        { say: 'And the induced current always opposes the change that caused it.', do: (s, o) => o.opp.fadeIn() },
      ],
    },
    {
      id: 'magnet-still',
      kind: 'try',
      title: 'Holding the magnet still',
      say: 'Check yourself: what happens while the magnet sits still?',
      prompt: 'You push a bar magnet into a coil, then hold it still deep inside, where the flux through the coil is largest. While you hold it still, the current in the coil is…',
      answer: { type: 'choice', value: 'zero' },
      choices: [
        { id: 'largest', label: 'largest, because the flux is largest', why: 'This confuses flux with its rate of change. Faraday\'s law cares only about how fast $\\Phi_B$ changes.' },
        { id: 'zero', label: 'zero, because the flux is not changing', why: 'Right: $\\mathcal E = -N\\,d\\Phi_B/dt$, and a big flux that is not changing gives no emf.' },
        { id: 'steady', label: 'steady and nonzero, as the magnet keeps magnetizing the coil', why: 'A steady flux drives nothing: there is no "magnetizing" current in a copper coil without a change.' },
        { id: 'reversed', label: 'reversed from when it was entering', why: 'The current reverses when you pull the magnet back out (flux falling), not while it sits still.' },
      ],
      hint: 'Faraday\'s law depends on $d\\Phi_B/dt$, not on $\\Phi_B$.',
      solution: [
        'What drives a current here is an induced emf, and Faraday\'s law says $\\mathcal E = -N\\,\\dfrac{d\\Phi_B}{dt}$. The flux is at its largest, but it is not changing, so $d\\Phi_B/dt = 0$ and the current is zero.',
        `In the magnet-and-coil cycle the emf reads ${fmt(Math.abs(STILL.emf))} the whole time the magnet sits inside, and swings only while it moves: one way going in, the other way coming out.`,
      ],
    },
    {
      id: 'lenz-dir',
      kind: 'try',
      title: 'Which way does it flow?',
      say: 'Now use Lenz\'s law to find a direction.',
      prompt: 'A wire loop lies in the page. The magnetic field through it points **into** the page and is **increasing**. Which way does the induced current flow?',
      figure(s) {
        bField(s, { x: 270, y: 110, w: 420, h: 360, dir: 'in', step: 70, r: 14, opacity: 0.55, visible: true });
        s.rect(370, 190, 220, 200, { color: C.ink, width: 8, radius: 6 });
        s.tex('\\vec B\\ \\text{into page, growing}', { x: 480, y: 530, size: 44, color: C.purple });
      },
      answer: { type: 'choice', value: LENZ },
      choices: [
        { id: 'cw', label: 'Clockwise', why: 'Clockwise current makes a field **into** the page inside the loop: that would help the growing flux, not oppose it. (It is the answer if B were decreasing.)' },
        { id: 'ccw', label: 'Counterclockwise', why: 'Right: the induced field must point out of the page to fight the growth, and a counterclockwise current makes a field out of the page inside the loop.' },
        { id: 'none', label: 'No current: the field is perpendicular to the loop', why: 'Perpendicular is the best case for flux. The flux is changing, so there is an emf and a current.' },
      ],
      hint: 'First decide which way the induced field must point inside the loop; then use the grip rule.',
      solution: [
        'The flux into the page is growing. Lenz: the induced current makes its own field to fight that growth, so its field inside the loop points **out of** the page.',
        'Grip rule: a current whose field points out of the page inside the loop runs **counterclockwise**.',
        'The common trap is to make the induced field oppose $\\vec B$ itself. It opposes the **change**: if $B$ were decreasing, the current would be clockwise, to prop the flux up.',
      ],
    },
    {
      id: 'lenz-away',
      kind: 'try',
      title: 'Pulling the magnet away',
      say: 'One more direction, this time with a magnet moving away.',
      prompt: 'The north pole of a bar magnet faces a wire loop. You pull the magnet straight **away** from the loop. Seen from the magnet\'s side, which way does the induced current flow in the loop?',
      figure(s) {
        s.path('M300 180 A30 120 0 1 0 300 420 A30 120 0 1 0 300 180', { color: C.ink, width: 7 });
        // the north pole faces the loop (the shared magnet() helper draws N on the right, so build it here)
        s.rect(470, 270, 90, 60, { color: C.red, fill: FILL.red, width: 3 });
        s.rect(560, 270, 90, 60, { color: C.blue, fill: FILL.blue, width: 3 });
        s.tex('N', { x: 515, y: 300, size: 40, color: C.red });
        s.tex('S', { x: 605, y: 300, size: 40, color: C.blue });
        vec(s, 680, 300, 820, 300, { color: C.green, width: 6, label: '\\vec v', size: 44, visible: true });
        s.text('loop', { x: 300, y: 470, size: 40, color: C.muted });
      },
      answer: { type: 'choice', value: AWAY },
      choices: [
        { id: 'cw', label: 'Clockwise, as seen from the magnet', why: 'Right: the field through the loop points away from you (out of the N pole, toward the loop) and is shrinking, so the induced field points away from you too; a field pointing away from you comes from a clockwise current.' },
        { id: 'ccw', label: 'Counterclockwise, as seen from the magnet', why: 'That opposes the field itself. The flux is **decreasing**, so the induced field points along the magnet\'s field, not against it.' },
        { id: 'none', label: 'No current: the magnet is moving away, not toward the loop', why: 'Moving away changes the flux just as much as moving closer: there is a current, in the opposite sense to the approach.' },
      ],
      hint: 'Which way does the magnet\'s field point through the loop, and is that flux growing or shrinking?',
      solution: [
        'Field lines leave the north pole, so through the loop they point from the magnet toward the loop: **away** from an observer on the magnet\'s side.',
        'Pulling the magnet away weakens that field at the loop, so the flux is **decreasing**. Lenz: the induced field points **along** the original field, away from the observer, to keep the flux up.',
        'Grip rule: a field pointing away from you inside the loop comes from a **clockwise** current as you see it. (Equivalently, the loop\'s near face becomes a south pole and attracts the retreating north pole.)',
      ],
    },
    // ------------------------------------------------ motional emf
    {
      id: 'sliding-bar',
      title: 'Changing the area: a sliding bar',
      scene(s) {
        const r = rails(s, { bx: 360 });
        const q = charge(s, 360, RMID + 50, 1, { r: 16 });
        const F = vec(s, 390, RMID + 50, 390, RMID - 40, { color: C.ink, width: 6, label: '\\vec F', visible: false });
        r.follow = (x) => {
          q.place(x, RMID + 50);
          const up = F_ON_POS[1] < 0 ? -1 : 1;
          F.point(x + 30, RMID + 50, x + 30, RMID + 50 + up * 90);
        };
        r.place(360);
        const brace = s.brace(RL.x0 - 30, RL.bot, RL.x0 - 30, RL.top, { label: 'L', side: 'left', visible: false });
        const area = s.tex('\\Delta A = Lv\\,\\Delta t', { x: 250, y: 90, size: 36, visible: false });
        const dphi = s.tex('\\Delta\\Phi_B = BLv\\,\\Delta t', { x: 250, y: 160, size: 36, color: C.purple, visible: false });
        const force = s.tex('\\vec F = q\\,\\vec v\\times\\vec B', { x: 700, y: 90, size: 36, visible: false });
        const emf = s.tex('\\mathcal E = BLv', { x: 700, y: 165, size: 44, color: C.green, visible: false });
        return { r, q, F, brace, area, dphi, force, emf };
      },
      steps: [
        {
          say: 'The flux can also change because the area changes.',
          do: (s, o) => o.r.draw(),
        },
        {
          say: 'Slide a metal bar along two rails in a field, and the circuit\'s area grows by $Lv${L times v} every second, so the flux grows by $BLv${B L v} every second.',
          do: async (s, o) => {
            await s.all(o.r.v.draw({ duration: 500 }), o.brace.draw?.() ?? o.brace.fadeIn());
            await s.all(o.r.slide(580, 2600), o.area.fadeIn());
            await o.dphi.fadeIn();
          },
        },
        {
          say: 'Or, equivalently: the charges in the moving bar feel $q\\vec v\\times\\vec B${q v cross B}, last chapter\'s force, and get pushed along the bar.',
          do: async (s, o) => {
            await o.force.fadeIn();
            await o.q.fadeIn({ shift: [0, 0] });
            await o.F.draw({ duration: 600 });
          },
        },
        { say: 'Both views give the same answer.', do: (s, o) => o.emf.write() },
      ],
    },
    {
      id: 'motional-emf',
      title: 'Motional emf',
      scene(s) {
        const r = rails(s, { bx: 580, visible: true });
        const brace = s.brace(RL.x0 - 30, RL.bot, RL.x0 - 30, RL.top, { label: 'L', side: 'left' });
        const eq = s.tex('\\mathcal E = BLv', { x: 480, y: 95, size: 56, visible: false });
        const dbl = s.tex('2v\\ \\Rightarrow\\ 2\\,\\mathcal E', { x: 760, y: 170, size: 36, color: C.green, visible: false });
        const i1 = currentArrow(s, [580 + 36, RMID + 70], 'up', { label: 'I', side: 'right', visible: false });
        const i2 = currentArrow(s, [420, RL.top - 26], 'left', { visible: false });
        const i3 = currentArrow(s, [RL.x0 + 40, RMID], 'down', { visible: false });
        const fb = vec(s, 566, RL.top + 40, 460, RL.top + 40, { color: C.ink, width: 6, label: '\\vec F_B', visible: false });
        const push = s.text('keep pushing', { x: 760, y: 530, size: 30, color: C.muted, visible: false });
        return { r, brace, eq, dbl, i1, i2, i3, fb, push };
      },
      steps: [
        { say: 'That\'s motional emf: $\\mathcal E = BLv${the emf equals B L v}.', do: (s, o) => o.eq.write() },
        {
          say: 'A conductor of length $L${L}, moving at speed $v${v} across a field $B${B}, has an emf $BLv${B L v} between its ends.',
          do: async (s, o) => {
            await o.brace.indicate();
            await o.r.v.indicate();
            await o.r.field.indicate();
          },
        },
        {
          say: 'Double the speed, double the emf.',
          do: async (s, o) => {
            const v = o.r.v;
            await v.pointTo(580 + 14, RMID, 580 + 14 + 180, RMID, { duration: 700 });
            o.r.vLen = 180;
            await o.dbl.fadeIn();
          },
        },
        {
          say: 'And the current it drives feels a force that opposes the motion, so you have to keep pushing.',
          do: async (s, o) => {
            await s.all(o.i1.fadeIn({ shift: [0, 0] }), o.i2.fadeIn({ shift: [0, 0] }), o.i3.fadeIn({ shift: [0, 0] }));
            await o.fb.draw({ duration: 700 });
            await o.push.fadeIn();
          },
        },
      ],
    },
    {
      id: 'bar-demo',
      title: 'Numbers on the rails',
      scene(s) {
        const r = rails(s, { bx: 380, visible: true });
        const given = s.tex(`L = ${DEMO.L}\\ \\text{m},\\quad R = ${DEMO.R}\\ \\Omega,\\quad v = ${DEMO.v}\\ \\text{m/s},\\quad B = ${DEMO.B}\\ \\text{T}`, { x: 480, y: 70, size: 34, visible: false });
        const row1 = s.tex(`\\mathcal E = BLv = ${fmt(DEMO_R.emf)}\\ \\text{V},\\quad I = \\mathcal E/R = ${fmt(DEMO_R.I)}\\ \\text{A}`, { x: 480, y: 135, size: 32, visible: false });
        const row2 = s.tex(`F = ILB = ${fmt(DEMO_R.F, 3)}\\ \\text{N}`, { x: 250, y: 200, size: 32, visible: false });
        const row3 = s.tex(`Fv = I^2R = ${fmt(DEMO_R.Pheat, 3)}\\ \\text{W}`, { x: 700, y: 200, size: 32, color: C.green, visible: false });
        const fb = vec(s, 0, 0, 1, 0, { color: C.ink, width: 6, label: '\\vec F_B', visible: false });
        const ib = currentArrow(s, [0, 0], 'up', { label: 'I', side: 'right', visible: false });
        r.follow = (x, d) => {
          fb.point(x - d * 14, RL.top + 40, x - d * 110, RL.top + 40);
          ib.set({ x: 0 });
        };
        r.place(380, 1);
        const flip = s.tex('v < 0:\\ \\text{everything reverses}', { x: 700, y: 540, size: 32, color: C.yellow, visible: false });
        return { r, given, row1, row2, row3, fb, ib, flip };
      },
      steps: [
        { say: 'Here the rails are fifty centimeters apart, closed by a two ohm resistor.', do: (s, o) => o.given.fadeIn() },
        {
          say: 'At two meters per second in six tenths of a tesla, the emf is six tenths of a volt, driving three tenths of an amp.',
          do: async (s, o) => {
            await o.r.slide(600, 2200);
            await o.row1.fadeIn();
          },
        },
        {
          say: 'The field drags back on the bar with about nine hundredths of a newton.',
          do: async (s, o) => {
            await o.fb.draw({ duration: 600 });
            await o.row2.fadeIn();
          },
        },
        { say: 'Your push supplies exactly the power the resistor turns into heat.', do: (s, o) => o.row3.fadeIn() },
        {
          say: 'Now set v negative, and everything reverses.',
          do: async (s, o) => {
            await o.r.slide(420, 2000, -1);
            await s.all(o.row1.swap(`v = -${DEMO.v}\\ \\text{m/s}:\\quad \\mathcal E = ${fmt(-DEMO_R.emf)}\\ \\text{V},\\quad I = ${fmt(-DEMO_R.I)}\\ \\text{A}`), o.flip.fadeIn());
          },
        },
      ],
    },
    {
      id: 'bar-emf',
      kind: 'try',
      title: 'Emf of a sliding bar',
      say: 'Your turn: the emf of a sliding bar.',
      prompt: `A metal bar slides at ${BAR_Q.v} m/s along rails ${Math.round(BAR_Q.L * 100)} cm apart, in a ${BAR_Q.B} T field perpendicular to the plane of the rails. What emf is induced, in volts?`,
      answer: { type: 'number', value: BAR_QR.emf, tol: 0.005 },
      hint: 'Motional emf is $\\mathcal E = BLv$, with $L$ in meters.',
      solution: [
        'A conductor of length $L$ moving at $v$ perpendicular to $\\vec B$ has the motional emf $\\mathcal E = BLv$ between its ends (the rail spacing is the length of bar in the circuit).',
        `$\\mathcal E = BLv = (${BAR_Q.B}\\ \\text{T})(${BAR_Q.L}\\ \\text{m})(${BAR_Q.v}\\ \\text{m/s}) = ${fmt(BAR_QR.emf, 3)}\\ \\text{V}$.`,
        `Check with Faraday: each second the loop gains $Lv = ${fmt(BAR_Q.L * BAR_Q.v)}\\ \\text{m}^2$ of area, so the flux grows by $BLv = ${fmt(BAR_QR.emf, 3)}\\ \\text{Wb}$ per second: the same number, in volts.`,
        `With ${BAR_Q.R} Ω of resistance that drives $${fmt(BAR_QR.I, 3)}\\ \\text{A}$, and the field pushes back on the bar with $${fmt(BAR_QR.F, 3)}\\ \\text{N}$.`,
      ],
    },
    {
      id: 'bar-coast',
      kind: 'try',
      title: 'Stop pushing',
      say: 'A trap about the force on the bar.',
      prompt: 'The bar on the rails is moving to the right, with current flowing through the resistor. You let go of it. Ignoring friction, what does the bar do?',
      answer: { type: 'choice', value: 'slows' },
      choices: [
        { id: 'slows', label: 'It slows down and eventually stops', why: 'Right: the magnetic force $ILB$ on the current in the bar points against $\\vec v$, so it decelerates; its kinetic energy ends up as heat in the resistor.' },
        { id: 'coasts', label: 'It keeps sliding at constant speed, since there is no friction', why: 'Newton\'s first law needs zero net force, but the induced current feels a drag $ILB$ opposite to the motion.' },
        { id: 'faster', label: 'It speeds up, because the current pushes it along', why: 'That would violate Lenz\'s law and energy conservation: the bar would gain kinetic energy while also heating the resistor.' },
        { id: 'instant', label: 'It stops instantly, since the emf disappears without a push', why: 'The emf depends on the bar\'s speed, not on your push; the speed drops gradually, so the emf and drag fade gradually too.' },
      ],
      hint: 'Which way does the force on the induced current in the bar point?',
      solution: [
        'The moving bar has an emf $BLv$, which drives a current $I = BLv/R$ through the circuit. That current in the field feels $F = ILB$, and by Lenz\'s law it points **against** the motion.',
        'With nothing pushing, this is the only horizontal force, so the bar decelerates. As $v$ drops, so do the emf, the current and the drag: the bar slows ever more gently and coasts to a stop.',
        'Energy: the kinetic energy of the bar becomes $I^2R$ heat in the resistor. This is magnetic braking.',
      ],
    },
    {
      id: 'bar-workout',
      kind: 'workout',
      title: 'Current from a sliding bar',
      say: 'Work a sliding-bar problem all the way through.',
      ...barItem(BAR_W),
      rubric: [
        'Converted the rail spacing to meters before using $\\mathcal E = BLv$.',
        'Divided by $R$ for the current and converted to mA.',
        'Units carried on every line (T, m, m/s, V, Ω, A).',
      ],
      generate(rand) {
        return barItem({ B: rand.pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.8]), L: rand.int(2, 10) * 0.05, v: rand.int(1, 8), R: rand.pick([1, 2, 4, 5, 10]) });
      },
    },
    // ------------------------------------------------ generators
    {
      id: 'generator',
      title: 'Changing the angle: a generator',
      scene(s) {
        const field = bLines(s, { x: 60, y: 140, w: 330, h: 330, n: 5, dir: 'right' });
        const loop = genLoop(s, 225, 305, { R: 105, th: 0, sides: false, visible: false });
        const eq = s.tex('\\Phi_B = BA\\part{c}{\\cos\\theta}', { x: 690, y: 160, size: 48, visible: false });
        const swing = s.tex('-1 \\le \\cos\\theta \\le 1', { x: 690, y: 250, size: 36, color: C.muted, visible: false });
        const motor = s.text('a motor run backwards', { x: 690, y: 360, size: 34, visible: false });
        const ac = s.text('turn the shaft: AC comes out', { x: 690, y: 450, size: 34, color: C.teal, visible: false });
        return { field, loop, eq, swing, motor, ac };
      },
      steps: [
        {
          say: 'The third way to change flux is to change the angle.',
          do: async (s, o) => {
            await o.field.draw();
            await o.loop.draw();
          },
        },
        {
          say: 'Spin a coil in a steady field, and the cosine swings between plus one and minus one, so the flux oscillates, and so does the emf.',
          do: async (s, o) => {
            await o.eq.write();
            await s.all(o.loop.turnTo(360, { duration: 3200, linear: true }), o.eq.color('c', C.yellow), o.swing.fadeIn());
          },
        },
        { say: 'That\'s a generator: a motor run backwards.', do: (s, o) => o.motor.fadeIn() },
        { say: 'Turn the shaft with steam, water, or wind, and alternating current comes out.', do: (s, o) => o.ac.fadeIn() },
      ],
    },
    {
      id: 'gen-turn',
      title: 'One turn, step by step',
      scene(s) {
        return genFigure(s, 0);
      },
      steps: [
        {
          say: 'Here\'s the loop, seen end-on. It faces the field, so the flux is at its maximum.',
          do: async (s, o) => {
            await o.loop.n.indicate();
            await o.m1.flash?.();
            o.readout.setTex('\\Phi_B = \\Phi_{\\max},\\ \\ \\mathcal E = 0');
            await o.readout.fadeIn();
          },
        },
        {
          say: 'Yet the emf is zero! The two sides are moving along the field lines, not across them.',
          do: async (s, o) => {
            await s.all(...o.loop.vs.map((v) => v.indicate()));
            await o.em.label.indicate();
          },
        },
        {
          say: 'Turned forty-five degrees, the flux is down to about seventy-one percent of its maximum, and falling.',
          do: async (s, o) => {
            await o.turn(45);
            await o.readout.swap(`\\Phi_B = ${fmt(G45.phi)}\\,\\Phi_{\\max}`);
          },
        },
        {
          say: 'The sides now cut across the field at an angle, so the emf is about seventy-one percent of its peak.',
          do: (s, o) => o.readout.swap(`\\Phi_B = ${fmt(G45.phi)}\\,\\Phi_{\\max},\\ \\ \\mathcal E = ${fmt(G45.emf)}\\,\\mathcal E_{\\max}`),
        },
      ],
    },
    {
      id: 'gen-edge',
      title: 'Edge-on, then half a turn',
      scene(s) {
        const o = genFigure(s, 45);
        o.readout.setTex(`\\Phi_B = ${fmt(G45.phi)}\\,\\Phi_{\\max},\\ \\ \\mathcal E = ${fmt(G45.emf)}\\,\\mathcal E_{\\max}`);
        o.readout.show();
        return o;
      },
      steps: [
        {
          say: 'Edge-on to the field: no flux at all. But this is where the flux is changing fastest, and the sides cut straight across the field.',
          do: async (s, o) => {
            await s.all(o.turn(90), o.readout.swap('\\Phi_B = 0'));
          },
        },
        {
          say: 'The emf peaks: about seventy-five volts, for a hundred turns of a ten centimeter coil in two tenths of a tesla, at sixty hertz.',
          do: (s, o) => o.readout.swap(`\\mathcal E_{\\max} = NBA\\omega = ${fmt(GEN_PEAK, 1)}\\ \\text{V}`),
        },
        {
          say: 'Half a turn. The flux is at its maximum again, but negative, since the field now enters the other face.',
          do: async (s, o) => {
            await s.all(o.turn(180, { duration: 1600 }), o.readout.swap('\\Phi_B = -\\Phi_{\\max}'));
          },
        },
        {
          say: 'For a moment it isn\'t changing, so the emf is zero.',
          do: (s, o) => o.readout.swap(`\\Phi_B = -\\Phi_{\\max},\\ \\ \\mathcal E = ${fmt(Math.abs(G180.emf), 0)}`),
        },
      ],
    },
    {
      id: 'gen-ac',
      title: 'Alternating current',
      scene(s) {
        const o = genFigure(s, 180);
        o.readout.setTex(`\\Phi_B = -\\Phi_{\\max},\\ \\ \\mathcal E = ${fmt(Math.abs(G180.emf), 0)}`);
        o.readout.show();
        return o;
      },
      steps: [
        {
          say: 'Edge-on the other way, the emf peaks again, with the opposite sign.',
          do: async (s, o) => {
            await s.all(o.turn(270), o.readout.swap('\\mathcal E = -\\mathcal E_{\\max}'));
          },
        },
        {
          say: 'The current in the loop has reversed. That\'s alternating current: it reverses twice every turn.',
          do: (s, o) => s.all(...o.loop.marks.map((m) => m.indicate())),
        },
        {
          say: 'Spinning steadily, the flux follows a cosine, and the emf follows a sine, a quarter cycle behind.',
          do: async (s, o) => {
            await o.readout.swap('\\Phi_B \\propto \\cos\\omega t,\\ \\ \\mathcal E \\propto \\sin\\omega t');
            await o.turn(270 + 720, { duration: 5000, linear: true });
          },
        },
        {
          say: 'Every peak of one lines up with a zero of the other.',
          do: async (s, o) => {
            const [x, y0] = o.fl.ax.toStage([PI, 1.3]);
            const [, y1] = o.em.ax.toStage([PI, -1.3]);
            o.guide = s.line(x, y0, x, y1, { color: C.yellow, width: 3, dash: true, visible: false });
            await o.guide.draw({ duration: 800 });
          },
        },
        {
          say: 'Every power plant generator works like this; at sixty hertz, the loop turns sixty times a second.',
          do: (s, o) => o.turn(270 + 720 + 360, { duration: 2400, linear: true }),
        },
      ],
    },
    {
      id: 'classic-trap',
      title: 'The classic trap',
      scene(s) {
        const ax = s.axes({ x: 480, y: 330, width: 760, height: 300, range: [0, 2 * PI + 0.2, -1.3, 1.3], labels: false });
        const g = ax.graph(Math.cos, { color: C.purple, width: 5, visible: false });
        const name = s.tex('\\Phi_B', { x: 114, y: 175, size: 32, color: C.purple, anchor: [0, 1] });
        const ticks = degTicks(s, ax, 500, true);
        const claim = s.tex('\\Phi_B\\ \\text{max} \\Rightarrow \\mathcal E\\ \\text{max}', { x: 480, y: 90, size: 40, visible: false });
        const steep = g.tangent(PI / 2, { length: 1.6, color: C.yellow, label: '\\mathcal E\\ \\text{max}', visible: false });
        const flat = g.tangent(PI, { length: 1.6, color: C.green, label: '\\mathcal E = 0', visible: false });
        const rule = s.tex('\\mathcal E = -N\\,d\\Phi_B/dt\\ :\\ \\text{slope, not height}', { x: 480, y: 546, size: 30, color: C.green, visible: false });
        return { ax, g, name, ticks, claim, steep, flat, rule };
      },
      steps: [
        {
          say: 'Which brings us to the classic trap. Maximum flux does not mean maximum emf.',
          do: async (s, o) => {
            await o.g.draw({ duration: 1000 });
            await o.claim.fadeIn();
            await s.strike(o.claim, { color: 'yellow' });
          },
        },
        {
          say: 'In the generator, the emf is largest when the flux is zero, because that\'s when it\'s changing fastest.',
          do: (s, o) => o.steep.draw(),
        },
        { say: 'And it\'s zero when the flux is at its peak.', do: (s, o) => o.flat.draw() },
        {
          say: 'The same trap shows up on graphs: the emf is the slope of the flux curve, not its height.',
          do: (s, o) => o.rule.write(),
        },
      ],
    },
    {
      id: 'gen-peak',
      kind: 'try',
      title: 'When is the emf largest?',
      say: 'Check yourself on the trap.',
      prompt: 'A coil spins at a steady rate in a uniform magnetic field. At which moment is the induced emf **largest**?',
      answer: { type: 'choice', value: 'edge' },
      choices: [
        { id: 'facing', label: 'When the coil faces the field, so the flux through it is maximum', why: 'The classic trap: at maximum flux the flux is momentarily not changing, so the emf is zero.' },
        { id: 'edge', label: 'When the coil is edge-on to the field, so the flux through it is zero', why: 'Right: $\\Phi_B \\propto \\cos\\omega t$ changes fastest as it passes through zero, and the sides cut straight across $\\vec B$.' },
        { id: 'half', label: 'Halfway between those two positions', why: 'At 45° the emf is only $\\sin 45^\\circ \\approx 0.71$ of its peak.' },
        { id: 'same', label: 'The emf is the same at every moment because the spin rate is constant', why: 'A steady spin gives a steady **frequency**, but the emf still swings as $\\sin\\omega t$.' },
      ],
      hint: 'Emf follows the slope of the flux, not its size.',
      solution: [
        'Faraday: $\\mathcal E = -N\\,d\\Phi_B/dt$, so the emf depends on how fast the flux is **changing**, not on how much there is.',
        'Spinning steadily, $\\Phi_B = BA\\cos\\omega t$, a cosine, whose slope is steepest as it passes through zero (coil edge-on) and zero at its peaks (coil facing the field). Physically: edge-on, the sides cut straight across $\\vec B$; facing it, they move along $\\vec B$.',
        `Check with the 60 Hz coil (100 turns, 10 cm square, 0.2 T): at the edge-on moment $\\Phi_B = ${fmt(Math.abs(QUARTER.phi), 2)}$ and $\\mathcal E = ${fmt(QUARTER.emf, 1)}\\ \\text{V}$, the peak; facing the field, $\\Phi_B$ is maximum and $\\mathcal E = 0$.`,
      ],
    },
    {
      id: 'gen-double',
      kind: 'try',
      title: 'Spin it twice as fast',
      say: 'A ratio question about the generator.',
      prompt: 'You double the rate at which a generator\'s coil spins, keeping the field, coil and number of turns the same. What happens to the **peak** emf?',
      answer: { type: 'choice', value: GEN_DOUBLE === 2 ? 'double' : 'same' },
      choices: [
        { id: 'same', label: 'It stays the same; only the frequency doubles', why: 'The flux swings between the same limits, but twice as fast, so $d\\Phi_B/dt$ is twice as large.' },
        { id: 'double', label: 'It doubles, and so does the frequency', why: 'Right: $\\mathcal E_{\\max} = NBA\\omega$ is proportional to $\\omega$, and the AC frequency is $\\omega/2\\pi$.' },
        { id: 'quad', label: 'It quadruples', why: 'Only one factor of $\\omega$ appears in $NBA\\omega$; nothing here is squared.' },
        { id: 'half', label: 'It halves, because each position is passed in half the time', why: 'Less time for the same flux change means a **larger** rate of change, not a smaller one.' },
      ],
      hint: 'Write the peak emf of a rotating coil and look for $\\omega$.',
      solution: [
        'For a coil of $N$ turns and area $A$ spinning at $\\omega$ in a field $B$: $\\Phi_B = BA\\cos\\omega t$ per turn, so $\\mathcal E = NBA\\omega\\sin\\omega t$ and $\\mathcal E_{\\max} = NBA\\omega$.',
        `Doubling $\\omega$ multiplies the peak by ${fmt(GEN_DOUBLE, 0)} and also doubles the frequency: twice as many reversals per second, each twice as tall.`,
        `Check: the flux through each turn still swings between $\\pm BA$, but in half the time, so its rate of change, and the emf, is twice as big. For the 60 Hz coil, ${fmt(GEN_PEAK, 1)} V becomes ${fmt(GEN_PEAK * GEN_DOUBLE, 1)} V at 120 Hz.`,
      ],
    },
    {
      id: 'rank-emf',
      kind: 'try',
      title: 'Rank the coils',
      say: 'Rank three coils by their induced emf.',
      prompt: `Three coils each see a steady change of flux. Rank the magnitudes of their average emfs, largest first.\n\n- Coil A: ${RANK_OF.A.N} turns, flux per turn changes by ${RANK_OF.A.dPhi} Wb in ${RANK_OF.A.dt} s.\n- Coil B: ${RANK_OF.B.N} turns, ${RANK_OF.B.dPhi} Wb in ${RANK_OF.B.dt} s.\n- Coil C: ${RANK_OF.C.N} turns, ${RANK_OF.C.dPhi} Wb in ${RANK_OF.C.dt} s.`,
      answer: { type: 'choice', value: RANK_ORDER },
      choices: [
        { id: 'BAC', label: 'B > A > C', why: `Right: $N\\,\\Delta\\Phi/\\Delta t$ gives ${RANK.map((c) => `${c.id}: ${fmt(c.emf, 1)} V`).join(', ')}.` },
        { id: 'CAB', label: 'C > A > B', why: 'Ranking by number of turns alone ignores how much and how fast the flux changes; C changes slowly.' },
        { id: 'ABC', label: 'A > B > C', why: 'B has half the turns of A but three times the flux change in the same time, so it wins.' },
        { id: 'BCA', label: 'B > C > A', why: `C\'s large $N$ is outweighed by its small, slow change: ${fmt(RANK_OF.C.emf, 1)} V against A\'s ${fmt(RANK_OF.A.emf, 1)} V.` },
      ],
      hint: 'Compute $|\\mathcal E| = N\\,\\Delta\\Phi_B/\\Delta t$ for each coil.',
      solution: [
        'Faraday\'s law for a steady change: each turn contributes $\\Delta\\Phi_B/\\Delta t$ and the $N$ turns add, so $|\\mathcal E| = N\\,\\Delta\\Phi_B/\\Delta t$.',
        ...RANK.map((c) => `Coil ${c.id}: $|\\mathcal E| = ${c.N} \\times \\dfrac{${c.dPhi}\\ \\text{Wb}}{${c.dt}\\ \\text{s}} = ${fmt(c.emf, 1)}\\ \\text{V}$.`),
        `So the order is ${RANK_ORDER.split('').join(' > ')}. All three factors matter: turns, size of the change, and its speed.`,
      ],
    },
    // ------------------------------------------------ transformers and eddy currents
    {
      id: 'transformer',
      title: 'Transformers',
      scene(s) {
        const core = s.rect(330, 110, 300, 230, { color: C.muted, width: 30, radius: 6, visible: false });
        const pri = legCoil(s, 330, 150, 300, 8);
        const sec = legCoil(s, 630, 195, 255, 3);
        const fluxPath = s.path('M330 110 L630 110 L630 340 L330 340 Z', { color: C.purple, width: 3, dash: true, visible: false });
        const fa = s.arrow(460, 110, 500, 110, { color: C.purple, width: 4, visible: false });
        const fb = s.arrow(500, 340, 460, 340, { color: C.purple, width: 4, visible: false });
        const lp = s.tex(`N_p = 500`, { x: 180, y: 200, size: 32, visible: false });
        const vp = s.tex(`V_p = 120\\ \\text{V}`, { x: 180, y: 250, size: 32, visible: false });
        const ls = s.tex(`N_s = 50`, { x: 770, y: 200, size: 32, visible: false });
        const ratio = s.tex('\\dfrac{V_s}{V_p} = \\dfrac{N_s}{N_p}', { x: 250, y: 440, size: 44, visible: false });
        const work = s.tex(`\\begin{gathered}V_s = 120 \\times 50/500 = ${fmt(TR.Vs)}\\ \\text{V}\\\\ I_s = ${fmt(TR.Is)}\\,I_p\\end{gathered}`, { x: 640, y: 440, size: 32, color: C.green, visible: false });
        const ac = s.tex('\\text{AC only: steady DC} \\Rightarrow \\text{steady flux} \\Rightarrow \\mathcal E = 0', { x: 480, y: 530, size: 32, color: C.yellow, visible: false });
        return { core, pri, sec, fluxPath, fa, fb, lp, vp, ls, ratio, work, ac };
      },
      steps: [
        {
          say: 'Two more applications. A transformer is two coils wound on one iron core.',
          do: async (s, o) => {
            await o.core.fadeIn({ shift: [0, 0] });
            await s.all(o.pri.draw({ duration: 900 }), o.sec.draw({ duration: 900 }));
          },
        },
        {
          say: 'Alternating current in the primary coil makes a changing flux, and that same flux passes through every turn of the secondary.',
          do: async (s, o) => {
            await o.fluxPath.draw({ duration: 1500 });
            await s.all(o.fa.draw(), o.fb.draw());
          },
        },
        {
          say: 'So each coil\'s voltage is proportional to its number of turns.',
          do: async (s, o) => {
            await s.all(o.lp.fadeIn(), o.ls.fadeIn());
            await o.ratio.write();
          },
        },
        {
          say: 'A five hundred turn primary on a hundred twenty volts, with a fifty turn secondary, gives twelve volts, and ten times the current, so power in equals power out.',
          do: async (s, o) => {
            await o.vp.fadeIn();
            await o.work.write({ duration: 1400 });
          },
          hold: 2500,
        },
        {
          say: 'That\'s why the grid runs on $\\text{AC}${A C}. And it\'s why transformers don\'t work on steady $\\text{DC}${D C}: steady current means unchanging flux.',
          do: (s, o) => o.ac.fadeIn(),
        },
      ],
    },
    {
      id: 'transformer-turns',
      kind: 'try',
      title: 'Design a transformer',
      say: 'Design a transformer for a phone charger.',
      prompt: `A charger runs from ${TR_Q.Vp} V AC and needs ${TR_Q.Vs} V. Its primary has ${TR_Q.Np} turns. How many turns does the secondary need (an ideal transformer)?`,
      answer: { type: 'number', value: TR_NS, tol: 0.3 },
      hint: 'Voltages are in the ratio of the turns: $V_s/V_p = N_s/N_p$.',
      solution: [
        'Both coils share the same changing flux in the core, so each turn has the same emf $d\\Phi_B/dt$, and each coil\'s voltage is proportional to its number of turns: $V_s/V_p = N_s/N_p$.',
        `$N_s = N_p\\,\\dfrac{V_s}{V_p} = ${TR_Q.Np} \\times \\dfrac{${TR_Q.Vs}\\ \\text{V}}{${TR_Q.Vp}\\ \\text{V}} = ${fmt(TR_NS, 1)}$ turns.`,
        `It is a step-down transformer by a factor of ${fmt(TR_Q.Vp / TR_Q.Vs, 0)}, so the secondary current is ${fmt(TR_Q.Vp / TR_Q.Vs, 0)} times the primary current: power in equals power out.`,
      ],
    },
    {
      id: 'eddy',
      title: 'Eddy currents',
      scene(s) {
        const plate = s.rect(70, 170, 200, 220, { color: C.ink, width: 4, fill: FILL.orange, radius: 8, visible: false });
        const sw1 = arcArrow(s, 122, 280, 38, true);
        const sw2 = arcArrow(s, 218, 280, 38, false);
        const pipeL = s.line(440, 120, 440, 470, { color: C.ink, width: 6, visible: false });
        const pipeR = s.line(520, 120, 520, 470, { color: C.ink, width: 6, visible: false });
        const mag = s.group(s.rect(462, 130, 36, 35, { color: C.red, fill: FILL.red, width: 3, visible: false }), s.rect(462, 165, 36, 35, { color: C.blue, fill: FILL.blue, width: 3, visible: false }));
        const slow = s.text('falls slowly', { x: 480, y: 520, size: 30, color: C.muted, visible: false });
        const sheets = s.group(...Array.from({ length: 9 }, (_, i) => s.rect(700 + i * 20, 170, 14, 220, { color: C.muted, width: 2, fill: FILL.muted, visible: false })));
        const heat = s.text('thin, insulated sheets', { x: 790, y: 440, size: 30, color: C.muted, visible: false });
        return { plate, sw1, sw2, pipeL, pipeR, mag, slow, sheets, heat };
      },
      steps: [
        {
          say: 'Eddy currents are induced currents swirling inside solid chunks of metal.',
          do: async (s, o) => {
            await o.plate.fadeIn({ shift: [0, 0] });
            await s.all(o.sw1.fadeIn({ shift: [0, 0] }), o.sw2.fadeIn({ shift: [0, 0] }));
          },
        },
        {
          say: 'By Lenz\'s law they oppose the motion that creates them. So a magnet falls slowly through a copper pipe, and trains use them as brakes.',
          do: async (s, o) => {
            await s.all(o.pipeL.draw({ duration: 600 }), o.pipeR.draw({ duration: 600 }), o.mag.fadeIn({ shift: [0, 0] }));
            await s.all(o.mag.shift(0, 250, { duration: 4200 }), o.slow.fadeIn());
          },
        },
        {
          say: 'In transformers they waste energy as heat, which is why transformer cores are made of thin, insulated sheets.',
          do: async (s, o) => {
            await o.sheets.stagger('fadeIn', 90);
            await o.heat.fadeIn();
          },
        },
      ],
    },
    // ------------------------------------------------ practice
    {
      id: 'induction-blanks',
      kind: 'blanks',
      title: 'The four formulas',
      say: 'Fill in the four formulas of induction.',
      prompt: 'Complete each formula. In the last line, use the transformer from the lecture: 500 turns on 120 V, 50 turns on the secondary (in volts).',
      lines: [
        ['\\Phi_B = BA', { id: 'cos', chips: ['\\cos\\theta', '\\sin\\theta', '\\tan\\theta'], answer: '\\cos\\theta' }],
        ['\\mathcal E = -N', { id: 'rate', chips: ['\\dfrac{d\\Phi_B}{dt}', '\\Phi_B', '\\dfrac{dt}{d\\Phi_B}'], answer: '\\dfrac{d\\Phi_B}{dt}' }],
        ['\\mathcal E_{\\text{bar}} =', { id: 'blv', chips: ['BLv', '\\dfrac{BL}{v}', 'qvB'], answer: 'BLv' }],
        ['\\dfrac{V_s}{V_p} =', { id: 'ratio', chips: ['\\dfrac{N_s}{N_p}', '\\dfrac{N_p}{N_s}'], answer: '\\dfrac{N_s}{N_p}' }, '\\quad V_s =', { id: 'vs', answer: { type: 'number', value: TR.Vs } }, '\\ \\text{V}'],
      ],
      solution: [
        '$\\Phi_B = BA\\cos\\theta$, with $\\theta$ between $\\vec B$ and the normal: only the component of $\\vec B$ along the normal passes through the loop, so facing the field ($\\theta = 0$) gives the full $BA$.',
        '$\\mathcal E = -N\\,d\\Phi_B/dt$: the rate of change, not the flux itself; each of the $N$ turns adds its emf, and the minus sign is Lenz\'s law.',
        '$\\mathcal E = BLv$ for a bar of length $L$ moving at $v$ across $B$: the loop\'s area grows by $Lv$ per second.',
        `Transformer: both coils share one flux, so volts per turn are equal and $V_s/V_p = N_s/N_p$. $V_s = V_p\\,\\dfrac{N_s}{N_p} = (120\\ \\text{V})\\dfrac{50}{500} = ${fmt(TR.Vs)}\\ \\text{V}$, a step-down by 10 (and the current steps up by 10, so the power is unchanged).`,
      ],
    },
    {
      id: 'coil-workout',
      kind: 'workout',
      title: 'Average emf of a coil',
      say: 'A numeric Faraday problem, with a tilted coil.',
      ...COIL_ITEM,
      rubric: [
        'Used $\\cos\\theta$ with $\\theta$ measured from the normal.',
        'Converted centimeters to meters before squaring for the area.',
        'Multiplied by the number of turns and divided by the time; answer in volts.',
      ],
    },
    {
      id: 'derive-generator',
      kind: 'workout',
      title: 'Derive the generator emf',
      say: 'Derive the emf of a rotating coil from Faraday\'s law.',
      prompt: 'A flat coil of $N$ turns and area $A$ spins at constant angular speed $\\omega$ about an axis perpendicular to a uniform field $B$. At $t = 0$ its normal points along $\\vec B$. Derive the induced emf $\\mathcal E(t)$, its peak value, and the angles at which the emf is zero and largest.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'Start from the flux: what is the angle between the normal and $\\vec B$ at time $t$?',
        'With $\\theta = \\omega t$, the flux per turn is $BA\\cos\\omega t$; apply Faraday\'s law $\\mathcal E = -N\\,d\\Phi_B/dt$.',
        'Differentiate with the chain rule: $\\dfrac{d}{dt}\\cos\\omega t = -\\omega\\sin\\omega t$. Then find where $\\sin\\omega t$ is $0$ and $\\pm 1$.',
      ],
      solution: [
        'Angle between normal and field: $\\theta = \\omega t$, so the flux through one turn is $\\Phi_B = BA\\cos\\omega t$.',
        'Faraday: $\\mathcal E = -N\\dfrac{d\\Phi_B}{dt} = -NBA\\dfrac{d}{dt}\\cos\\omega t = NBA\\omega\\sin\\omega t$.',
        'The peak is $\\mathcal E_{\\max} = NBA\\omega$, reached when $\\sin\\omega t = \\pm 1$: $\\theta = 90^\\circ, 270^\\circ$, the coil edge-on, where the flux is zero.',
        'The emf is zero when $\\sin\\omega t = 0$: $\\theta = 0^\\circ, 180^\\circ$, the coil facing the field, where $|\\Phi_B|$ is largest.',
        `Check with the 60 Hz generator: $NBA\\omega = 100 \\times 0.2 \\times 0.01 \\times 2\\pi(60) = ${fmt(GEN_PEAK, 1)}\\ \\text{V}$.`,
      ],
      rubric: [
        'Wrote the flux as $BA\\cos\\omega t$ (angle from the normal).',
        'Differentiated correctly, including the factor $\\omega$ from the chain rule and the sign from Faraday\'s minus.',
        'Identified the peak $NBA\\omega$ and placed the zeros and peaks of the emf at the right angles.',
      ],
    },
    {
      id: 'explain-induction',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, explain induction in your own words.',
      prompt: 'A friend says: "A generator makes the most voltage when the most field goes through its coil, and the induced current helps the coil turn." Explain what is wrong, using Faraday\'s and Lenz\'s laws.',
      points: [
        'Faraday: the emf is $-N\\,d\\Phi_B/dt$, set by how fast the flux changes, not by how much flux there is.',
        'In a spinning coil $\\Phi_B \\propto \\cos\\omega t$, so the emf $\\propto \\sin\\omega t$ peaks when the flux is zero (edge-on) and is zero when the flux is largest.',
        'Lenz: the induced current opposes the change that causes it, so the forces on it resist the rotation.',
        'That resistance is why turning a loaded generator takes work: the mechanical power in equals the electrical power out (energy conservation).',
      ],
    },
  ],
};
