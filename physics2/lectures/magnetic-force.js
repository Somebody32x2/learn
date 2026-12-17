import { C } from '../../lectern/src/core/stage.js';
import {
  lorentz, forceMagnitude, cyclotronRadius, cyclotronPeriod, wireForce, loopTorque, spotSeparation,
  E_CHARGE, AMU, M_PROTON, M_ELECTRON, M_DEUTERON, M_ALPHA,
} from '../model/magnetism.js';
import { bField, perpMark, bLines, charge, vec, mover, circlePts, helixPts, wire, triad, motorLoop, dirName, DIR_WORDS } from '../lib/magnetism.js';

// ---------------------------------------------------------------- data (every number from the model)

const fx = (v, d = 2) => v.toFixed(d).replace('-', '\u2212');
/** a × 10^n with d significant digits, as TeX. */
function sci(v, d = 3) {
  let n = Math.floor(Math.log10(Math.abs(v)));
  let a = v / 10 ** n;
  if (Math.abs(+a.toFixed(d - 1)) >= 10) {
    n += 1;
    a /= 10;
  }
  return `${a.toFixed(d - 1)}\\times10^{${n}}`;
}
/** v to d significant figures, plain decimal (for results in convenient units). */
const sf = (v, d = 3) => v.toFixed(Math.max(0, d - 1 - Math.floor(Math.log10(Math.abs(v))))).replace('-', '\u2212');
const tolOf = (v) => Math.abs(v) * 0.015;
const DEG = Math.PI / 180;

const IN = [0, 0, 1];
const OUT = [0, 0, -1];
const RIGHT = [1, 0, 0];
const dirOf = (deg) => [Math.cos(deg * DEG), -Math.sin(deg * DEG), 0];

// right-hand-rule cases (the figure's frames)
const RHR = [
  { q: 1, deg: 0, B: IN },
  { q: 1, deg: 90, B: IN },
  { q: -1, deg: 90, B: IN },
  { q: 1, deg: 0, B: OUT },
  { q: 1, deg: 0, B: RIGHT },
  { q: 1, deg: 30, B: RIGHT },
  { q: 1, deg: 90, B: RIGHT },
].map((c) => {
  const v = dirOf(c.deg);
  const F = lorentz(c.q, v, c.B);
  const theta = Math.acos(Math.max(-1, Math.min(1, v[0] * c.B[0] + v[1] * c.B[1] + v[2] * c.B[2])));
  return { ...c, v, F, dir: dirName(F, 1e-9), mag: forceMagnitude(1, 1, 1, theta) };
});

// the worked proton example (and the carried quizzes' numbers)
const SPEC = { m: M_PROTON, v: 1e6, B: 0.5 };
const R_P = cyclotronRadius(SPEC.m, SPEC.v, E_CHARGE, SPEC.B); // m
const R_P2 = cyclotronRadius(SPEC.m, 2 * SPEC.v, E_CHARGE, SPEC.B);
const T_P = cyclotronPeriod(SPEC.m, E_CHARGE, SPEC.B); // s
const T_P2 = cyclotronPeriod(SPEC.m, E_CHARGE, SPEC.B);
const RADIUS_FACTOR = R_P2 / R_P;

// the sandbox demo: a 1 u ion, charge e, 2 × 10^5 m/s, 1 T
const ION = { m: AMU, v: 2e5, B: 1 };
const R_ION = cyclotronRadius(ION.m, ION.v, E_CHARGE, ION.B);
const HALF_ION = cyclotronPeriod(ION.m, E_CHARGE, ION.B) / 2;
const ionPx = (mu, vk) => (70 * cyclotronRadius(mu * AMU, vk * ION.v, E_CHARGE, ION.B)) / R_ION;

// the wire demo: 2 A, 20 cm, 0.6 T
const WIRE = { I: 2, L: 0.2, B: 0.6 };
const F_WIRE = wireForce(WIRE.I, WIRE.L, WIRE.B);
const WIRE_DIR = dirName(lorentz(1, [0, -1, 0], IN)); // current up, B into the page

// ---------------------------------------------------------------- particles for the problems

const PARTICLES = {
  proton: { name: 'proton', m: M_PROTON, q: 1 },
  deuteron: { name: 'deuteron', m: M_DEUTERON, q: 1 },
  alpha: { name: 'alpha particle', m: M_ALPHA, q: 2 },
  electron: { name: 'electron', m: M_ELECTRON, q: -1 },
};
const qTex = (q) => (q === 1 ? '+e' : q === 2 ? '+2e' : '-e');
const mTex = (p) => `${sci(p.m, 4)}\\ \\text{kg}`;

function radiusItem({ key, v6, B }) {
  const p = PARTICLES[key];
  const q = Math.abs(p.q) * E_CHARGE;
  const r = cyclotronRadius(p.m, v6 * 1e6, q, B);
  const cm = r * 100;
  const qWord = Math.abs(p.q) === 2 ? '2e' : 'e';
  return {
    prompt: `A ${p.name} (mass $${mTex(p)}$, charge $${qTex(p.q)}$, $e = 1.602\\times10^{-19}$ C) moves at $v = ${fx(v6, 1)}\\times10^{6}$ m/s perpendicular to a uniform field $B = ${fx(B, 2)}$ T. Find the radius of its circular path, **in cm**.`,
    answer: { type: 'number', value: cm, tol: tolOf(cm) },
    hints: [
      'The magnetic force is the only force, and it is always perpendicular to $\\vec v$: what kind of motion does that make, and what force does it have to supply?',
      'Set the magnetic force equal to the centripetal force, $|q|vB = mv^2/r$, and solve for $r$.',
      `$r = mv/(|q|B)$ with $|q| = ${qWord} = ${sci(q, 4)}$ C, everything in SI units; the result is in meters, so multiply by 100 at the end.`,
    ],
    solution: [
      `**Picture.** $\\vec v\\perp\\vec B$, so the force has the constant size $|q|vB$ and is always perpendicular to $\\vec v$: it does no work, the speed stays $v$, and the ${p.name} moves on a circle.`,
      `**Law.** The magnetic force is what supplies the centripetal force: $|q|vB = \\dfrac{mv^2}{r}$, so $r = \\dfrac{mv}{|q|B}$.`,
      `**Charge.** $|q| = ${qWord} = ${Math.abs(p.q) === 2 ? `2(1.602\\times10^{-19}\\ \\text{C}) = ${sci(q, 4)}` : '1.602\\times10^{-19}'}$ C (the radius depends only on $|q|$; the sign sets which way it circles).`,
      `**Substitute.** $r = \\dfrac{(${sci(p.m, 4)}\\ \\text{kg})(${fx(v6, 1)}\\times10^{6}\\ \\text{m/s})}{(${sci(q, 4)}\\ \\text{C})(${fx(B, 2)}\\ \\text{T})} = ${sci(r, 3)}\\ \\text{m} \\approx ${sf(cm)}\\ \\text{cm}$.`,
      `**Check.** Units: $\\dfrac{\\text{kg·m/s}}{\\text{C·T}} = \\text{m}$, since $1\\ \\text{T} = 1\\ \\text{kg/(C·s)}$. Size: a proton at $10^{6}$ m/s in 0.5 T circles at about 2 cm, and $r$ scales as $mv/(|q|B)$, so centimeters are right.`,
    ],
  };
}

function periodItem({ key, v6, B }) {
  const p = PARTICLES[key];
  const q = Math.abs(p.q) * E_CHARGE;
  const T = cyclotronPeriod(p.m, q, B);
  const ns = T * 1e9;
  const r = cyclotronRadius(p.m, v6 * 1e6, q, B);
  return {
    prompt: `A ${p.name} (mass $${mTex(p)}$, charge $${qTex(p.q)}$) circles in a uniform field $B = ${fx(B, 2)}$ T at a speed of $${fx(v6, 1)}\\times10^{6}$ m/s. How long does one full circle take, **in ns**?`,
    answer: { type: 'number', value: ns, tol: tolOf(ns) },
    hints: [
      'One lap is one circumference travelled at constant speed: $T = 2\\pi r/v$.',
      'Put in the radius $r = mv/(|q|B)$ and simplify before using any numbers. What happens to $v$?',
      `The speed cancels: $T = 2\\pi m/(|q|B)$ with $|q| = ${sci(q, 4)}$ C. The speed in the problem is a distractor; convert seconds to ns at the end.`,
    ],
    solution: [
      `**Picture.** The ${p.name} moves on a circle at constant speed (the magnetic force does no work), so one period is one circumference divided by the speed.`,
      '**Law.** $T = \\dfrac{2\\pi r}{v}$ with $r = \\dfrac{mv}{|q|B}$: $T = \\dfrac{2\\pi}{v}\\cdot\\dfrac{mv}{|q|B} = \\dfrac{2\\pi m}{|q|B}$. The speed cancels, so it is not needed.',
      `**Substitute.** $T = \\dfrac{2\\pi(${sci(p.m, 4)}\\ \\text{kg})}{(${sci(q, 4)}\\ \\text{C})(${fx(B, 2)}\\ \\text{T})} = ${sci(T, 3)}\\ \\text{s} \\approx ${sf(ns)}\\ \\text{ns}$.`,
      `**Check.** Going the long way gives the same: $r = ${sci(r, 3)}$ m, and $2\\pi r/v = ${sci((2 * Math.PI * r) / (v6 * 1e6), 3)}$ s. The frequency $f = 1/T \\approx ${sf(1e-6 / T)}$ MHz is the radio range a cyclotron runs at.`,
    ],
  };
}

const ION_PAIRS = [
  { a: 12, b: 14, name: 'carbon-12 and carbon-14' },
  { a: 35, b: 37, name: 'chlorine-35 and chlorine-37' },
  { a: 39, b: 41, name: 'potassium-39 and potassium-41' },
  { a: 235, b: 238, name: 'uranium-235 and uranium-238' },
];
function spectroItem({ pair, v5, B }) {
  const v = v5 * 1e5;
  const r1 = cyclotronRadius(pair.a * AMU, v, E_CHARGE, B);
  const r2 = cyclotronRadius(pair.b * AMU, v, E_CHARGE, B);
  const mm = spotSeparation(pair.a * AMU, pair.b * AMU, v, E_CHARGE, B) * 1e3;
  const sub = (mu) => `\\dfrac{(${mu})(1.661\\times10^{-27}\\ \\text{kg})(${fx(v5, 1)}\\times10^{5}\\ \\text{m/s})}{(1.602\\times10^{-19}\\ \\text{C})(${fx(B, 2)}\\ \\text{T})}`;
  return {
    prompt: `In a mass spectrometer, singly charged ions of ${pair.name} (masses ${pair.a} u and ${pair.b} u, $1\\ \\text{u} = 1.661\\times10^{-27}$ kg) enter a uniform field $B = ${fx(B, 2)}$ T at $${fx(v5, 1)}\\times10^{5}$ m/s, perpendicular to it. Each makes a half circle and lands on a detector plate beside the entrance slit. How far apart are the two landing spots, **in mm**?`,
    answer: { type: 'number', value: mm, tol: tolOf(mm) },
    hints: [
      'Sketch one ion: it enters through the slit, makes a half circle, and lands on the plate. How far from the slit is that, in terms of $r$?',
      'Each ion lands a diameter, $2r$, from the slit, with $r = mv/(|q|B)$; only the mass differs between the two.',
      `Find $r_1$ and $r_2$ with $m = (\\text{mass in u})(1.661\\times10^{-27}\\ \\text{kg})$ and $|q| = e$; the separation is $2(r_2 - r_1)$.`,
    ],
    solution: [
      '**Picture.** Each ion enters through the slit moving perpendicular to $\\vec B$, goes round a half circle at constant speed, and lands a diameter, $2r$, from the slit. The two ions have the same $v$, $|q| = e$ and $B$; only $m$ differs.',
      '**Law.** The magnetic force is the centripetal force, $evB = mv^2/r$, so $r = \\dfrac{mv}{eB}$ and the spots are $2r_1$ and $2r_2$ from the slit.',
      `**Substitute.** $r_1 = ${sub(pair.a)} = ${fx(r1 * 1e3, 2)}\\ \\text{mm}$, and $r_2 = ${sub(pair.b)} = ${fx(r2 * 1e3, 2)}\\ \\text{mm}$.`,
      `**Result.** Separation $= 2(r_2 - r_1) = 2(${fx(r2 * 1e3, 2)} - ${fx(r1 * 1e3, 2)})\\ \\text{mm} \\approx ${sf(mm)}$ mm.`,
      `**Check.** Since $r \\propto m$, the separation is $2r_1\\,\\dfrac{\\Delta m}{m_1} = 2(${fx(r1 * 1e3, 2)}\\ \\text{mm})\\dfrac{${pair.b - pair.a}}{${pair.a}}$, the same number. Heavier ions land farther away.`,
    ],
  };
}

function torqueItem({ N, I, a, b, B, deg }) {
  const A = a * b * 1e-4;
  const tau = loopTorque(N, I, A, B, deg * DEG);
  const mNm = tau * 1e3;
  const max = loopTorque(N, I, A, B, Math.PI / 2) * 1e3;
  return {
    prompt: `A rectangular coil of $N = ${N}$ turns, ${a} cm by ${b} cm, carries $I = ${fx(I, 1)}$ A in a uniform field $B = ${fx(B, 2)}$ T. The coil's normal makes an angle of $${deg}^\\circ$ with $\\vec B$. Find the torque on the coil, **in mN·m**.`,
    answer: { type: 'number', value: mNm, tol: tolOf(mNm) },
    hints: [
      'Each turn is a current loop; the torques of all $N$ turns add. Which formula gives the torque on a loop in a uniform field?',
      'Use $\\tau = NIAB\\sin\\theta$, with $\\theta$ measured between $\\vec B$ and the **normal** to the coil (the angle you are given).',
      `The area must be in m²: $A = (${fx(a / 100, 2)}\\ \\text{m})(${fx(b / 100, 2)}\\ \\text{m})$; the result is in N·m, so multiply by 1000 for mN·m.`,
    ],
    solution: [
      `**Picture.** The forces on opposite sides of each turn are equal and opposite, so there is no net force, only a twist. The angle given, $${deg}^\\circ$, is already between the normal and $\\vec B$, which is the $\\theta$ the formula wants.`,
      `**Law.** $\\tau = NIAB\\sin\\theta$: $N$ turns, each with torque $IAB\\sin\\theta$. Area in SI: $A = (${fx(a / 100, 2)}\\ \\text{m})(${fx(b / 100, 2)}\\ \\text{m}) = ${sci(A, 3)}\\ \\text{m}^2$.`,
      `**Substitute.** $\\tau = (${N})(${fx(I, 1)}\\ \\text{A})(${sci(A, 3)}\\ \\text{m}^2)(${fx(B, 2)}\\ \\text{T})\\sin ${deg}^\\circ$, with $\\sin ${deg}^\\circ = ${fx(Math.sin(deg * DEG), 3)}$.`,
      `**Result.** $\\tau = ${sci(tau, 3)}\\ \\text{N·m} \\approx ${sf(mNm)}$ mN·m.`,
      deg === 90
        ? `**Check.** At $90^\\circ$ the plane of the coil lies along $\\vec B$, the orientation with the biggest lever arm, so this is the maximum torque $NIAB$. Units: $\\text{A·m}^2\\text{·T} = \\text{N·m}$.`
        : `**Check.** The maximum, at $90^\\circ$, is $NIAB = ${sf(max)}$ mN·m; at $${deg}^\\circ$ we get the fraction $\\sin ${deg}^\\circ$ of it. Units: $\\text{A·m}^2\\text{·T} = \\text{N·m}$.`,
    ],
  };
}

const WIRE_Q = { I: 4, L: 1.5, B: 0.08, deg: 40 };
const F_WIRE_Q = wireForce(WIRE_Q.I, WIRE_Q.L, WIRE_Q.B, WIRE_Q.deg * DEG) * 1e3; // mN

// ---------------------------------------------------------------- interlude choices computed from the model

const PICK_V = [-1, 0, 0];
const PICK_ANSWER = dirName(lorentz(-1, PICK_V, IN));
const PICK_POS = dirName(lorentz(1, PICK_V, IN));

const ALONG_ANSWER = dirName(lorentz(1, [0, -1, 0], RIGHT)); // positive charge moving up, B to the right
const WIRE_Q_DIR = dirName(lorentz(1, RIGHT, OUT)); // current to the right, B out of the page

const RANK = ['alpha', 'proton', 'electron'].map((k) => ({ k, r: cyclotronRadius(PARTICLES[k].m, 1e6, Math.abs(PARTICLES[k].q) * E_CHARGE, 0.5) }));
const RANK_ORDER = RANK.slice().sort((a, b) => b.r - a.r).map((x) => x.k).join('>');
const RANK_CHOICES = [
  { id: 'alpha>proton>electron', label: 'alpha > proton > electron', why: 'Right: $r = mv/(|q|B)$, so at equal $v$ and $B$ the radius goes as $m/|q|$. The alpha has 4 times the mass but only twice the charge.' },
  { id: 'proton>alpha>electron', label: 'proton > alpha > electron', why: 'The alpha\'s doubled charge does not beat its fourfold mass: $m/|q|$ is twice the proton\'s.' },
  { id: 'electron>proton>alpha', label: 'electron > proton > alpha', why: 'Backwards: a heavier particle has more momentum at the same speed and swings wider, not tighter.' },
  { id: 'alpha=proton>electron', label: 'alpha = proton > electron', why: 'Mass and charge do not cancel here: the alpha\'s $m/|q|$ is $4/2 = 2$ times the proton\'s.' },
];

const B2 = { r: cyclotronRadius(M_PROTON, 1e6, E_CHARGE, 1) / R_P, T: cyclotronPeriod(M_PROTON, E_CHARGE, 1) / T_P };
const B2_CHOICES = [
  { id: 'both-halve', r: 0.5, T: 0.5, label: 'Both the radius and the period halve', why: 'Right: $B$ sits in the denominator of both $r = mv/(|q|B)$ and $T = 2\\pi m/(|q|B)$.' },
  { id: 'r-halves', r: 0.5, T: 1, label: 'The radius halves; the period stays the same', why: 'The period does not depend on $v$, but it does depend on $B$: $T = 2\\pi m/(|q|B)$.' },
  { id: 'r-doubles', r: 2, T: 0.5, label: 'The radius doubles; the period halves', why: 'A stronger field pushes harder and curls the path **tighter**: $r$ goes as $1/B$.' },
  { id: 'same', r: 1, T: 1, label: 'Neither changes; the field does no work', why: 'No work means constant speed, not a constant circle: the sideways force doubles, so the turning is sharper.' },
];
const B2_ANSWER = B2_CHOICES.find((c) => Math.abs(c.r - B2.r) < 1e-9 && Math.abs(c.T - B2.T) < 1e-9).id;

// ---------------------------------------------------------------- small stage helpers

/** Crossfade a Tex to new TeX. */
async function swapTex(m, latex) {
  await m.animate({ opacity: 0 }, { duration: 200 });
  m.setTex(latex);
  await m.animate({ opacity: 1 }, { duration: 250 });
}

const FW = { up: '\\text{up}', down: '\\text{down}', left: '\\text{left}', right: '\\text{right}', in: '\\otimes\\ \\text{into the page}', out: '\\odot\\ \\text{out of the page}', zero: '0' };
const forceTex = (c) => (c.dir === 'zero' ? '\\vec F = 0' : `\\vec F:\\ ${FW[c.dir]}`);
const magTex = (c) => (c.mag < 1e-9 ? '|\\vec F| = 0' : Math.abs(c.mag - 1) < 1e-9 ? '|\\vec F| = |q|vB' : `|\\vec F| = ${fx(c.mag, 1)}\\,|q|vB`);

/** The right-hand-rule figure: charge at (cx, cy), v (green), F (ink) or an F mark, a panel on the right. */
function rhrScene(s, k, plane) {
  const c = RHR[k];
  const cx = 250;
  const cy = 320;
  const o = { cx, cy, k };
  if (plane) o.lines = bLines(s, { x: 60, y: 90, w: 400, h: 440, n: 4, dir: 'right', visible: true });
  else o.field = bField(s, { x: 40, y: 70, w: 420, h: 500, dir: c.B[2] > 0 ? 'in' : 'out', step: 70, visible: true });
  o.v = vec(s, cx, cy, cx + 1, cy, { color: C.green, width: 5, label: '\\vec v', visible: false });
  o.F = vec(s, cx, cy, cx + 1, cy, { color: C.ink, width: 6, label: '\\vec F', visible: false });
  o.fMark = perpMark(s, cx - 110, cy - 110, 'in', { r: 22, color: C.ink, visible: false });
  o.fLab = s.tex('\\vec F', { x: cx - 160, y: cy - 110, size: 34, visible: false });
  o.arc = s.path('M0 0', { color: C.muted, width: 3, visible: false });
  o.q = charge(s, cx, cy, c.q, { r: 24, visible: true });
  o.p1 = s.tex(c.q > 0 ? 'q > 0' : 'q < 0', { x: 560, y: 150, size: 36, color: c.q > 0 ? C.red : C.blue, anchor: [0, 0.5], visible: false });
  o.p2 = s.tex(plane ? '\\vec B\\ \\text{right, in the page}' : c.B[2] > 0 ? '\\vec B\\ \\otimes\\ \\text{into the page}' : '\\vec B\\ \\odot\\ \\text{out of the page}', { x: 560, y: 230, size: 34, color: C.purple, anchor: [0, 0.5], visible: false });
  o.p3 = s.tex(forceTex(c), { x: 560, y: 330, size: 36, anchor: [0, 0.5], visible: false });
  o.p4 = s.tex(magTex(c), { x: 560, y: 420, size: 34, color: C.muted, anchor: [0, 0.5], visible: false });
  return o;
}

/** Point v and F (or the F mark) for case k; animated unless `now`. */
async function rhrPose(s, o, k, { now = false } = {}) {
  const c = RHR[k];
  const { cx, cy } = o;
  const [ux, uy] = c.v;
  const vEnds = [cx + ux * 30, cy + uy * 30, cx + ux * 160, cy + uy * 160];
  const jobs = [];
  if (now) o.v.point(...vEnds);
  else jobs.push(o.v.pointTo(...vEnds));
  const inPlane = Math.hypot(c.F[0], c.F[1]);
  if (inPlane > 1e-6) {
    const fx1 = c.F[0] / inPlane;
    const fy1 = c.F[1] / inPlane;
    const fEnds = [cx + fx1 * 30, cy + fy1 * 30, cx + fx1 * 160, cy + fy1 * 160];
    if (now) o.F.point(...fEnds);
    else jobs.push(o.F.pointTo(...fEnds));
  }
  if (c.deg > 0 && c.B === RIGHT) {
    const R = 70;
    o.arc.setPath(`M${cx + R} ${cy} A${R} ${R} 0 0 0 ${(cx + R * Math.cos(c.deg * DEG)).toFixed(1)} ${(cy - R * Math.sin(c.deg * DEG)).toFixed(1)}`);
  }
  await Promise.all(jobs);
}

/** Show the force for case k (arrow, mark, or nothing). */
async function rhrShowF(s, o, k) {
  const c = RHR[k];
  const inPlane = Math.hypot(c.F[0], c.F[1]) > 1e-6;
  const out = Math.abs(c.F[2]) > 1e-6;
  const jobs = [];
  if (inPlane) jobs.push(o.F.draw({ duration: 600 }));
  if (out) {
    o.fMark.setDir(c.F[2] > 0 ? 'in' : 'out');
    jobs.push(o.fMark.fadeIn({ shift: [0, 0] }), o.fLab.fadeIn({ shift: [0, 0] }));
  }
  await Promise.all(jobs);
}
async function rhrHideF(o) {
  await Promise.all([o.F.fadeOut({ duration: 250 }), o.fMark.fadeOut({ duration: 250 }), o.fLab.fadeOut({ duration: 250 })]);
}
/** Move from the current case to case k: hide F, turn v, flip what changes, show the new F and panel. */
async function rhrTo(s, o, k) {
  const prev = RHR[o.k];
  const c = RHR[k];
  o.k = k;
  await rhrHideF(o);
  const jobs = [rhrPose(s, o, k)];
  if (c.q !== prev.q) {
    jobs.push(o.q.setSign(c.q), swapTex(o.p1, c.q > 0 ? 'q > 0' : 'q < 0'));
  }
  if (o.field && c.B[2] !== prev.B[2]) {
    jobs.push(o.field.swapDir(c.B[2] > 0 ? 'in' : 'out'), swapTex(o.p2, c.B[2] > 0 ? '\\vec B\\ \\otimes\\ \\text{into the page}' : '\\vec B\\ \\odot\\ \\text{out of the page}'));
  }
  await Promise.all(jobs);
  if (c.deg > 0 && c.B === RIGHT && !o.arcShown) {
    o.arcShown = true;
    await o.arc.fadeIn({ shift: [0, 0] });
  }
  await rhrShowF(s, o, k);
  await Promise.all([swapTex(o.p3, forceTex(c)), swapTex(o.p4, magTex(c))]);
}

/** Path of the spectrometer demo: lead-in, half circle in the field, a short exit. */
const SP = { fx: 380, y: 500, lead: 120 };
function spectroPath(R) {
  const pts = [[SP.fx - SP.lead, SP.y], [SP.fx, SP.y]];
  pts.push(...circlePts(SP.fx, SP.y - R, R, { from: -Math.PI / 2, turns: 0.5, n: 120 }).slice(1));
  pts.push([SP.fx - 50, SP.y - 2 * R]);
  const L = SP.lead + Math.PI * R + 50;
  return { pts, entry: SP.lead / L, exit: (SP.lead + Math.PI * R) / L };
}
const inSpectro = (x) => x >= SP.fx - 0.5;
async function spectroRun(movers, ms = 2400) {
  await Promise.all(movers.map(([m, p]) => m.go(p.entry, { duration: 500 })));
  await Promise.all(movers.map(([m, p]) => m.go(p.exit, { duration: ms })));
  await Promise.all(movers.map(([m]) => m.go(1, { duration: 300 })));
}

/** A small "wrong vs right" panel for the mistakes beat. */
function panelFrame(s, x, title) {
  return s.group(s.rect(x - 140, 90, 280, 380, { color: C.muted, width: 2, radius: 14, visible: false }), s.text(title, { x, y: 510, size: 30, color: C.muted, visible: false }));
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'magnetic-force',
  title: 'Magnetic force',
  goals: [
    'Find the direction of the magnetic force on a moving charge with the right-hand rule, flipping it for negative charges.',
    'Use $|F| = |q|vB\\sin\\theta$ and explain why a magnetic force does no work.',
    'Derive and use $r = mv/(|q|B)$ and $T = 2\\pi m/(|q|B)$ for circular motion, mass spectrometers and helices.',
    'Find the force on a current-carrying wire, $F = ILB\\sin\\theta$, and the torque on a current loop, $\\tau = NIAB\\sin\\theta$.',
  ],
  beats: [
    // ------------------------------------------------ the force on a moving charge
    {
      id: 'moving-only',
      title: 'A force only on moving charges',
      scene(s) {
        const o = {};
        o.eLines = s.group(...[130, 230, 370, 470].map((y) => s.arrow(60, y, 440, y, { color: C.orange, width: 3, visible: false })));
        o.eLab = s.tex('\\vec E', { x: 420, y: 95, size: 34, color: C.orange, visible: false });
        o.qE = charge(s, 230, 300, 1, { visible: false });
        o.fE = vec(s, 258, 300, 380, 300, { color: C.ink, width: 6, label: '\\vec F', visible: false });
        o.still = s.tex('v = 0', { x: 230, y: 540, size: 32, color: C.muted, visible: false });
        o.field = bField(s, { x: 560, y: 70, w: 360, h: 420, dir: 'in', step: 70, visible: false });
        o.bLab = s.tex('\\vec B', { x: 880, y: 70, size: 34, color: C.purple, visible: false });
        o.qB = charge(s, 710, 330, 1, { visible: false });
        o.zero = s.tex('\\vec F = 0\\ \\text{while}\\ v = 0', { x: 730, y: 540, size: 32, color: C.muted, visible: false });
        o.vB = vec(s, 738, 330, 860, 330, { color: C.green, width: 5, label: '\\vec v', visible: false });
        o.fB = vec(s, 710, 302, 710, 180, { color: C.ink, width: 6, label: '\\vec F', visible: false });
        o.scale = [
          ['\\text{fridge magnet}', '\\approx 10^{-2}\\ \\text{T}'],
          ['\\text{Earth}', '\\approx 5\\times10^{-5}\\ \\text{T}'],
          ['\\text{MRI}', '1.5\\text{–}3\\ \\text{T}'],
        ].map(([a, b], i) => s.group(s.tex(a, { x: 60, y: 200 + i * 110, size: 32, anchor: [0, 0.5], visible: false }), s.tex(b, { x: 300, y: 200 + i * 110, size: 32, color: C.purple, anchor: [0, 0.5], visible: false })));
        o.unit = s.tex('[B] = \\text{T (tesla)}', { x: 230, y: 80, size: 36, color: C.purple, visible: false });
        return o;
      },
      steps: [
        {
          say: 'Electric fields push on charges whether they move or not.',
          do: async (s, o) => {
            await Promise.all([o.eLines.fadeIn({ shift: [0, 0] }), o.eLab.fadeIn()]);
            await o.qE.pop();
            await Promise.all([o.fE.draw({ duration: 600 }), o.still.fadeIn()]);
          },
        },
        {
          say: 'A magnetic field, $\\vec B${B}, is pickier. It only pushes on charges that are moving, and it pushes sideways, perpendicular to the motion.',
          do: async (s, o) => {
            await Promise.all([o.field.fadeIn({ shift: [0, 0] }), o.bLab.fadeIn()]);
            await o.qB.pop();
            await o.zero.fadeIn();
            await o.vB.draw({ duration: 600 });
            await Promise.all([o.fB.draw({ duration: 600 }), o.zero.fadeOut()]);
          },
        },
        {
          say: 'Its unit is the tesla. A fridge magnet is about a hundredth of a tesla near its surface. Earth\'s field is about five times ten to the minus five tesla.',
          do: async (s, o) => {
            await Promise.all([o.eLines.fadeOut(), o.eLab.fadeOut(), o.qE.fadeOut(), o.fE.fadeOut(), o.still.fadeOut()]);
            await o.unit.write();
            await o.scale[0].fadeIn();
            await s.wait(900);
            await o.scale[1].fadeIn();
          },
        },
        { say: 'And an MRI magnet is one and a half to three tesla.', do: (s, o) => o.scale[2].fadeIn() },
      ],
    },
    {
      id: 'into-out',
      title: 'Into and out of the page',
      scene(s) {
        const o = {};
        o.sketch = s.group(
          s.line(220, 200, 740, 200, { color: C.muted, width: 2, visible: false }),
          s.line(220, 200, 220, 470, { color: C.muted, width: 2, visible: false }),
          s.line(220, 200, 380, 90, { color: C.muted, width: 2, dash: true, visible: false }),
          s.tex('x', { x: 760, y: 200, size: 32, color: C.muted, anchor: [0, 0.5], visible: false }),
          s.tex('y', { x: 220, y: 500, size: 32, color: C.muted, visible: false }),
          s.tex('z\\ (\\text{into the page})', { x: 395, y: 80, size: 30, color: C.muted, anchor: [0, 0.5], visible: false }),
        );
        o.arrow3 = s.arrow(300, 380, 520, 230, { color: C.purple, width: 5, visible: false });
        o.inBig = perpMark(s, 270, 290, 'in', { r: 70, width: 6, visible: false });
        o.inTxt = s.text('tail feathers, flying away: into the page', { x: 270, y: 430, size: 30, width: 380, visible: false });
        o.outBig = perpMark(s, 690, 290, 'out', { r: 70, width: 6, visible: false });
        o.outTxt = s.text('arrow tip, coming at you: out of the page', { x: 690, y: 430, size: 30, width: 380, visible: false });
        return o;
      },
      steps: [
        {
          say: 'Most pictures in this unit are flat, but magnetic forces are fully three-dimensional. So we need a way to draw arrows pointing into or out of the page.',
          do: async (s, o) => {
            await o.sketch.fadeIn({ shift: [0, 0] });
            await o.arrow3.draw({ duration: 800 });
          },
        },
        {
          say: 'The convention: a circle with an X is an arrow\'s tail feathers, seen as it flies away from you. That means into the page.',
          do: async (s, o) => {
            await Promise.all([o.sketch.fadeOut(), o.arrow3.fadeOut()]);
            await o.inBig.fadeIn({ shift: [0, 0] });
            await o.inTxt.fadeIn();
          },
        },
        {
          say: 'A circle with a dot is the arrow\'s tip, coming at you. That means out of the page.',
          do: async (s, o) => {
            await o.outBig.fadeIn({ shift: [0, 0] });
            await o.outTxt.fadeIn();
          },
        },
      ],
    },
    {
      id: 'cross-product',
      title: 'F = qv × B',
      scene(s) {
        const o = {};
        const B = dirOf(60);
        o.q = charge(s, 260, 360, 1, { r: 14, visible: true });
        o.t = triad(s, 260, 360, { v: RIGHT, B, q: 1, len: 200 });
        const R = 80;
        o.arc = s.path(`M${260 + R} 360 A${R} ${R} 0 0 0 ${(260 + R * Math.cos(60 * DEG)).toFixed(1)} ${(360 - R * Math.sin(60 * DEG)).toFixed(1)}`, { color: C.muted, width: 3, visible: false });
        o.th = s.tex('\\theta', { x: 370, y: 315, size: 32, color: C.muted, visible: false });
        o.eq1 = s.tex('\\vec F = q\\,\\vec v\\times\\vec B', { x: 700, y: 130, size: 44, visible: false });
        o.eq2 = s.tex('|\\vec F| = |q|\\,vB\\sin\\theta', { x: 700, y: 220, size: 40, visible: false });
        o.n1 = s.tex('\\theta = 90^\\circ:\\ \\text{largest}', { x: 560, y: 320, size: 32, anchor: [0, 0.5], visible: false });
        o.n2 = s.tex('\\theta = 0:\\ F = 0', { x: 560, y: 380, size: 32, anchor: [0, 0.5], visible: false });
        o.n3 = s.tex('-q,\\ -\\vec v\\ \\text{or}\\ -\\vec B:\\ -\\vec F', { x: 560, y: 440, size: 30, anchor: [0, 0.5], visible: false });
        o.n4 = s.tex('v \\to 2v:\\ F \\to 2F', { x: 560, y: 500, size: 32, color: C.green, anchor: [0, 0.5], visible: false });
        return o;
      },
      steps: [
        {
          say: 'The force on a charge $q${q} moving with velocity $\\vec v${v} is a cross product.',
          do: async (s, o) => {
            await o.t.v.draw({ duration: 600 });
            await o.t.B.draw({ duration: 600 });
          },
        },
        {
          say: 'You met cross products for torque in Physics One: the result is perpendicular to both inputs, and its size depends on the sine of the angle between them.',
          do: async (s, o) => {
            await o.t.F.draw();
            await Promise.all([o.arc.fadeIn({ shift: [0, 0] }), o.th.fadeIn()]);
          },
        },
        { say: 'So $\\vec F = q\\vec v\\times\\vec B${F equals q, v cross B}.', do: (s, o) => o.eq1.write() },
        {
          say: 'Its size is $|F| = |q|vB\\sin\\theta${the size of q, times v, times B, times the sine of theta}, the angle between v and B.',
          do: async (s, o) => {
            await o.eq2.write();
            await s.ring(o.th, { color: 'yellow' });
          },
        },
        {
          say: 'The force is perpendicular to both v and B. It\'s biggest when v is perpendicular to B, zero when the charge moves along B, and it reverses if q, v, or B reverses. And doubling the speed doubles the force.',
          do: (s, o) => s.stagger([o.n1, o.n2, o.n3, o.n4].map((m) => () => m.fadeIn()), 1800),
          hold: 3000,
        },
      ],
    },
    {
      id: 'rhr-perp',
      title: 'The right-hand rule, case by case',
      scene(s) {
        return rhrScene(s, 0, false);
      },
      steps: [
        {
          say: 'Let\'s take the right-hand rule case by case. A positive charge moves right, through a field pointing into the page.',
          do: async (s, o) => {
            await rhrPose(s, o, 0, { now: true });
            await o.v.draw({ duration: 600 });
            await Promise.all([o.p1.fadeIn(), o.p2.fadeIn()]);
          },
        },
        {
          say: 'Right hand: fingers along $\\vec v${v}, curl them toward $\\vec B${B}, and your thumb points along $\\vec F${F}. Here, F points up: perpendicular to both v and B, at full strength because v is perpendicular to B.',
          do: async (s, o) => {
            await rhrShowF(s, o, 0);
            await Promise.all([o.p3.fadeIn(), o.p4.fadeIn()]);
          },
        },
        { say: 'Same charge, now moving up. The force turns with the velocity, and now points left. It\'s always ninety degrees from v, which is why it can bend the path, but never speed the charge up.', do: (s, o) => rhrTo(s, o, 1) },
        {
          say: 'Now swap in an electron. Use the same right hand, then flip the answer: the force now points right. Forgetting this flip is the most common sign error in the chapter.',
          do: async (s, o) => {
            await rhrTo(s, o, 2);
            await s.ring(o.p1, { color: 'yellow' });
          },
        },
        { say: 'Positive charge moving right, with the field now pointing out of the page. Reversing B reverses F, so it points down.', do: (s, o) => rhrTo(s, o, 3) },
      ],
    },
    {
      id: 'rhr-plane',
      title: 'When B lies in the page',
      scene(s) {
        const o = rhrScene(s, 4, true);
        rhrPose(s, o, 4, { now: true });
        o.v.show();
        [o.p1, o.p2].forEach((m) => m.show());
        return o;
      },
      steps: [
        { say: 'Now the field lies in the page, pointing right, and v points right too.', do: (s, o) => o.lines.draw() },
        {
          say: 'V is parallel to B, $\\sin 0 = 0${the sine of zero is zero}, so the force is zero. A charge moving along a field line feels nothing.',
          do: async (s, o) => {
            await Promise.all([o.p3.fadeIn(), o.p4.fadeIn()]);
            await s.ring(o.p3, { color: 'yellow' });
          },
        },
        { say: 'Tilt v to thirty degrees from B. Only the part of v perpendicular to B counts, so the force is half the maximum, since the sine of thirty degrees is one half. Both v and B lie in the page, so F sticks straight into the page.', do: (s, o) => rhrTo(s, o, 5) },
        { say: 'At ninety degrees, the force is back to full size, still into the page. Whenever v and B both lie in the page, F has to point straight into or out of it.', do: (s, o) => rhrTo(s, o, 6) },
      ],
    },
    {
      id: 'electron-dir',
      kind: 'try',
      title: 'Which way on the electron?',
      say: 'Your turn with the right hand, and watch the sign.',
      prompt: 'An **electron** moves to the left through a magnetic field that points into the page (figure). Which way does the magnetic force on it point?',
      figure(s) {
        bField(s, { x: 60, y: 60, w: 840, h: 480, dir: 'in', step: 90, r: 14, visible: true });
        s.tex('\\vec B\\ \\otimes', { x: 830, y: 40, size: 50, color: C.purple, visible: true });
        vec(s, 450, 300, 200, 300, { color: C.green, width: 7, label: '\\vec v', size: 56, visible: true });
        charge(s, 480, 300, -1, { r: 34, visible: true });
      },
      answer: { type: 'choice', value: PICK_ANSWER },
      choices: [
        { id: 'up', label: 'Up', why: PICK_ANSWER === 'up' ? 'Right: for a positive charge the thumb points down; the electron is negative, so the force flips to up.' : 'That is the direction for the wrong sign.' },
        { id: 'down', label: 'Down', why: PICK_POS === 'down' ? 'That is the force on a **positive** charge. The electron is negative: flip it.' : 'Check the right-hand rule again.' },
        { id: 'right', label: 'Right, opposite to $\\vec v$', why: 'A force along (or against) $\\vec v$ would change the speed; the magnetic force is always perpendicular to $\\vec v$.' },
        { id: 'in', label: 'Into the page', why: 'The force is perpendicular to $\\vec B$, and $\\vec B$ already points into the page, so the force must lie in the page.' },
        { id: 'out', label: 'Out of the page', why: 'Out of the page is parallel to $\\vec B$ (just reversed); the magnetic force is always perpendicular to $\\vec B$.' },
      ],
      hint: 'Do the right-hand rule as if it were a positive charge, then flip the answer.',
      solution: [
        'The force is $\\vec F = q\\,\\vec v\\times\\vec B$, perpendicular to both $\\vec v$ (left) and $\\vec B$ (into the page), so it must lie in the page and point up or down.',
        `Right-hand rule for a positive charge: fingers left (along $\\vec v$), curl them into the page (toward $\\vec B$): the thumb points **${DIR_WORDS[PICK_POS]}**.`,
        `The electron has $q = -e < 0$, so $\\vec F = q\\,\\vec v\\times\\vec B$ is reversed: the force points **${DIR_WORDS[PICK_ANSWER]}**.`,
        'Check: the force is perpendicular to $\\vec v$, so it bends the electron\'s path without speeding it up or slowing it down.',
      ],
    },
    {
      id: 'along-b',
      kind: 'try',
      title: 'Field in the page',
      say: 'Now a field that lies in the page.',
      prompt: 'A proton moves **up** the page through a uniform magnetic field that points to the **right**, in the page. Which way is the magnetic force on it?',
      answer: { type: 'choice', value: ALONG_ANSWER },
      choices: [
        { id: 'right', label: 'Right, along $\\vec B$', why: 'That is how an electric force behaves. A magnetic force is always perpendicular to $\\vec B$.' },
        { id: 'left', label: 'Left, against $\\vec B$', why: 'Still parallel to $\\vec B$. The magnetic force is perpendicular to both $\\vec v$ and $\\vec B$.' },
        { id: 'in', label: 'Into the page', why: 'Right: fingers up, curl toward the right, thumb into the page. With $\\vec v$ and $\\vec B$ both in the page, $\\vec F$ must point into or out of it.' },
        { id: 'out', label: 'Out of the page', why: 'Out of the page is the force on a negative charge here (or $\\vec B\\times\\vec v$, the factors in the wrong order).' },
      ],
      hint: 'Both $\\vec v$ and $\\vec B$ are in the page, so $\\vec F$ is perpendicular to the page. Which way?',
      solution: [
        'Since $\\vec v$ (up) and $\\vec B$ (right) both lie in the page, $\\vec F = q\\,\\vec v\\times\\vec B$ is perpendicular to the page.',
        `Right hand: fingers up along $\\vec v$, curl toward $\\vec B$ on the right, and the thumb points **${DIR_WORDS[ALONG_ANSWER]}**. The proton is positive, so no flip.`,
        'Check: $\\vec v$ and $\\vec B$ are at $90^\\circ$, so the force has its full size $evB$; swapping the order to $\\vec B\\times\\vec v$ would give the opposite (wrong) direction, out of the page.',
      ],
    },
    // ------------------------------------------------ circular motion
    {
      id: 'no-work-circle',
      title: 'Sideways force, no work',
      scene(s) {
        const o = {};
        o.field = bField(s, { x: 40, y: 40, w: 480, h: 520, dir: 'in', step: 80, visible: true });
        o.m = mover(s, circlePts(280, 300, 170, { from: -Math.PI / 2, turns: 1 }), { sign: 1, B: IN, vLen: 90, fLen: 80 });
        o.e1 = s.tex('\\vec F\\perp\\vec v\\ \\Rightarrow\\ W = 0', { x: 740, y: 160, size: 38, visible: false });
        o.e2 = s.tex('|\\vec v|\\ \\text{constant},\\ \\ KE\\ \\text{constant}', { x: 715, y: 260, size: 30, visible: false });
        o.e3 = s.text('uniform circular motion', { x: 740, y: 380, size: 34, color: C.green, visible: false });
        return o;
      },
      steps: [
        {
          say: 'Here\'s a big consequence. Because the force is always perpendicular to v, a magnetic field never does work on a charge.',
          do: async (s, o) => {
            await o.m.draw();
            await o.e1.write();
          },
        },
        {
          say: 'It can\'t speed a charge up, or slow it down. It can only turn it.',
          do: async (s, o) => {
            await o.m.go(0.5, { duration: 2400 });
            await o.e2.fadeIn();
          },
        },
        {
          say: 'And a constant speed, with a constant-size sideways force, is exactly uniform circular motion from Physics One.',
          do: async (s, o) => {
            await o.m.go(1, { duration: 2400 });
            await o.e3.fadeIn();
          },
        },
      ],
    },
    {
      id: 'radius-period',
      title: 'Radius and period',
      scene(s) {
        const o = {};
        o.eq0 = s.tex('|q|vB = \\dfrac{mv^2}{r}', { x: 300, y: 82, size: 40, visible: false });
        o.eqR = s.tex('r = \\dfrac{\\part{num}{mv}}{\\part{den}{|q|B}}', { x: 300, y: 192, size: 48, color: C.green, visible: false });
        o.eqT1 = s.tex('T = \\dfrac{2\\pi r}{v} = \\dfrac{2\\pi}{\\part{va}{v}}\\cdot\\dfrac{m\\part{vb}{v}}{|q|B}', { x: 290, y: 330, size: 44, visible: false });
        o.eqT = s.tex('T = \\dfrac{2\\pi m}{|q|B}', { x: 300, y: 470, size: 48, color: C.green, visible: false });
        o.wide = s.text('heavier or faster: wider', { x: 750, y: 190, size: 30, color: C.muted, width: 320, visible: false });
        o.tight = s.text('stronger B or bigger q: tighter', { x: 750, y: 290, size: 30, color: C.muted, width: 320, visible: false });
        return o;
      },
      steps: [
        {
          say: 'Set the magnetic force equal to the centripetal force, and you get the radius: $r = \\frac{mv}{|q|B}${r equals m v over q B}.',
          do: async (s, o) => {
            await o.eq0.write();
            await o.eqR.write();
          },
        },
        {
          say: 'A heavier or faster particle swings wider; a stronger field or a bigger charge curls it tighter.',
          do: async (s, o) => {
            await s.ring([o.eqR, 'num'], { color: 'yellow' });
            await o.wide.fadeIn();
            await s.ring([o.eqR, 'den'], { color: 'yellow' });
            await o.tight.fadeIn();
          },
        },
        {
          say: 'The time for one full circle is $T = \\frac{2\\pi m}{|q|B}${two pi m over q B}.',
          do: async (s, o) => {
            await o.eqT1.write();
            await o.eqT.write();
          },
        },
        {
          say: 'Notice the speed cancels out: faster particles go around bigger circles, in exactly the same time.',
          do: async (s, o) => {
            await s.strike([o.eqT1, 'va'], { color: 'yellow' });
            await s.strike([o.eqT1, 'vb'], { color: 'yellow' });
            await s.surround(o.eqT, { color: C.yellow, pad: 12 }).draw();
          },
        },
      ],
    },
    {
      id: 'proton-example',
      title: 'Worked example: a proton circles',
      scene(s) {
        const o = {};
        const L = (t, y, opts = {}) => s.tex(t, { x: 60, y, size: 34, anchor: [0, 0.5], visible: false, ...opts });
        o.given = s.group(L(`m = ${sci(SPEC.m, 4)}\\ \\text{kg},\\ \\ |q| = e`, 55, { size: 30, color: C.muted }), L(`v = ${sci(SPEC.v, 2)}\\ \\text{m/s},\\ \\ B = ${fx(SPEC.B, 2)}\\ \\text{T}`, 105, { size: 30, color: C.muted }));
        o.r1 = L(`r = \\dfrac{mv}{|q|B} = \\dfrac{(${sci(SPEC.m, 4)})(${sci(SPEC.v, 2)})}{(1.602\\times10^{-19})(${fx(SPEC.B, 2)})}`, 190);
        o.r2 = L(`r = ${sci(R_P, 3)}\\ \\text{m} = ${fx(R_P * 100, 2)}\\ \\text{cm}`, 275, { color: C.green });
        o.t1 = L(`T = \\dfrac{2\\pi m}{|q|B} = \\dfrac{2\\pi(${sci(SPEC.m, 4)})}{(1.602\\times10^{-19})(${fx(SPEC.B, 2)})}`, 385);
        o.t2 = L(`T = ${sci(T_P, 3)}\\ \\text{s} = ${fx(T_P * 1e9, 0)}\\ \\text{ns}`, 485, { color: C.green });
        o.chk = s.tex(`\\text{check: } 2\\pi r/v = ${sci((2 * Math.PI * R_P) / SPEC.v, 3)}\\ \\text{s}\\ \\checkmark`, { x: 900, y: 545, size: 30, color: C.muted, anchor: [1, 0.5], visible: false });
        return o;
      },
      steps: [
        { say: 'Try it on a proton moving at a million meters per second, perpendicular to a field of half a tesla.', do: (s, o) => o.given.fadeIn() },
        { say: 'The radius is m v over q B: put in the mass, the speed, the charge and the field.', do: (s, o) => o.r1.write() },
        { say: 'That comes to about two point oh nine centimeters.', do: (s, o) => o.r2.fadeIn() },
        {
          say: 'The period is two pi m over q B, about one hundred thirty-one nanoseconds, whatever the speed.',
          do: async (s, o) => {
            await o.t1.write();
            await o.t2.fadeIn();
            await o.chk.fadeIn();
          },
        },
      ],
    },
    {
      id: 'radius-double-v',
      kind: 'try',
      title: 'Double the speed: radius',
      say: 'What happens to the circle if the proton goes twice as fast?',
      prompt: 'A proton circles in a uniform magnetic field. Its speed is doubled (same field). By what **factor** does the radius of its circle change? (Enter a number, e.g. 3 for "three times as big".)',
      answer: { type: 'number', value: RADIUS_FACTOR, tol: 0.02 },
      hint: 'Which quantities appear in $r = mv/(|q|B)$, and which of them change?',
      solution: [
        'The magnetic force is the centripetal force, $|q|vB = mv^2/r$, so $r = \\dfrac{mv}{|q|B}$. Here $m$, $q$ and $B$ stay the same; only $v$ changes.',
        `$r$ is proportional to $v$, so doubling $v$ doubles $r$: the factor is ${fx(RADIUS_FACTOR, 0)}.`,
        `Check with numbers: at $1.0\\times10^{6}$ m/s in 0.50 T a proton circles with $r = ${fx(R_P * 100, 2)}$ cm; at twice the speed, $r = ${fx(R_P2 * 100, 2)}$ cm. Why: the force grows as $v$, but the force needed to turn grows as $v^2$, so the faster proton turns less sharply.`,
      ],
    },
    {
      id: 'period-double-v',
      kind: 'try',
      title: 'Double the speed: period',
      say: 'And the time for one lap?',
      prompt: 'Same proton, same field, speed doubled. What happens to the time it takes to go around once?',
      answer: { type: 'choice', value: Math.abs(T_P2 / T_P - 1) < 1e-12 ? 'same' : 'double' },
      choices: [
        { id: 'double', label: 'It doubles, because the circle is twice as big', why: 'The circle is twice as big, but the proton is also twice as fast: the two effects cancel.' },
        { id: 'half', label: 'It halves, because the proton is twice as fast', why: 'That forgets the circle grew too: twice the circumference at twice the speed takes the same time.' },
        { id: 'same', label: 'It stays the same', why: 'Right: $T = 2\\pi m/(|q|B)$ has no $v$ in it.' },
        { id: 'quad', label: 'It quadruples', why: 'Nothing here goes as $v^2$; in fact $T$ does not depend on $v$ at all.' },
      ],
      hint: 'Write $T = 2\\pi r/v$ and substitute $r = mv/(|q|B)$.',
      solution: [
        'Twice the circumference at twice the speed: the two effects cancel. $T = \\dfrac{2\\pi r}{v} = \\dfrac{2\\pi m}{|q|B}$ has no $v$ in it.',
        `For a proton in 0.50 T, $T = ${fx(T_P * 1e9, 0)}$ ns at any (non-relativistic) speed. That is the principle of the cyclotron, which kicks particles at a fixed frequency as they spiral outward.`,
      ],
    },
    {
      id: 'no-work',
      kind: 'try',
      title: 'Energy in a magnetic field',
      say: 'What does the field do to the proton\'s energy?',
      prompt: 'A proton circles in a uniform magnetic field. What does the field do to its kinetic energy over time?',
      answer: { type: 'choice', value: 'nothing' },
      choices: [
        { id: 'increase', label: 'Increases it, since there is a nonzero force', why: 'A force does work only through its component along the motion; this one has none.' },
        { id: 'nothing', label: 'Nothing: the force is always perpendicular to $\\vec v$, so it does no work', why: 'Right: $\\vec F\\cdot\\vec v = 0$ at every instant, so the power and the work are zero.' },
        { id: 'decrease', label: 'Decreases it, as the field slowly drains energy', why: 'There is no mechanism for that: zero work means the kinetic energy cannot change.' },
        { id: 'turning', label: 'Increases it only while the proton is turning', why: 'It is always turning, and turning changes only the direction of $\\vec v$, not its size.' },
      ],
      hint: 'Work is $\\vec F\\cdot\\vec d$. What is the angle between $\\vec F$ and the motion?',
      solution: [
        'Work is $\\vec F\\cdot\\vec d$ (Physics I). $\\vec F = q\\,\\vec v\\times\\vec B$ is perpendicular to $\\vec v$ at every instant, so $\\vec F\\cdot\\vec v = 0$: zero power, zero work.',
        'Speed and kinetic energy stay constant; only the **direction** of motion changes. Electric fields are what speed charges up.',
      ],
    },
    {
      id: 'double-b',
      kind: 'try',
      title: 'Double the field',
      say: 'Now keep the speed and double the field instead.',
      prompt: 'A proton circles at constant speed in a uniform field. The field is doubled. What happens to the radius and the period?',
      answer: { type: 'choice', value: B2_ANSWER },
      choices: B2_CHOICES.map(({ id, label, why }) => ({ id, label, why })),
      hint: 'Where does $B$ appear in $r = mv/(|q|B)$ and in $T = 2\\pi m/(|q|B)$?',
      solution: [
        'The speed stays the same (the field still does no work), so only $B$ changes in $r = \\dfrac{mv}{|q|B}$ and $T = \\dfrac{2\\pi m}{|q|B}$.',
        `$B$ is in the denominator of both, so doubling $B$ multiplies both by ${fx(B2.r, 1)}: the circle is half as big and the proton gets round it in half the time.`,
        'Check: half the circumference at the same speed takes half the time, consistent with $T = 2\\pi r/v$.',
      ],
    },
    {
      id: 'rank-radius',
      kind: 'try',
      title: 'Rank the circles',
      say: 'Rank three particles by the size of their circles.',
      prompt: 'An electron, a proton and an alpha particle (mass about $4m_p$, charge $+2e$) all move at the same speed perpendicular to the same uniform field. Rank the radii of their circles, largest first.',
      answer: { type: 'choice', value: RANK_ORDER },
      choices: RANK_CHOICES,
      hint: 'At the same $v$ and $B$, $r = mv/(|q|B)$ goes as $m/|q|$.',
      solution: [
        '$r = \\dfrac{mv}{|q|B}$, so with equal $v$ and $B$ the radius is proportional to $m/|q|$.',
        `At $1.0\\times10^{6}$ m/s in 0.50 T: ${RANK.map((x) => `${PARTICLES[x.k].name} $${fx(x.r * 1000, 3)}$ mm`).join(', ')}.`,
        'The alpha has four times the proton\'s mass but only twice its charge, so its circle is twice as big; the electron, nearly 2000 times lighter, curls in a tiny circle.',
      ],
    },
    {
      id: 'circle-blanks',
      kind: 'blanks',
      title: 'Build the formulas',
      say: 'Fill in the steps from force to radius and period.',
      prompt: 'Complete the derivation for a charge moving perpendicular to a uniform field, then use it: a proton at $1.0\\times10^{6}$ m/s in $0.50$ T (give $r$ in cm).',
      lines: [
        [{ tex: '|q|vB = \\dfrac{m\\blank{p}}{r}', blanks: { p: { chips: ['v', 'v^2', '1'], answer: 'v^2' } } }],
        [{ tex: 'r = \\dfrac{\\blank{num}}{\\blank{den}}', blanks: { num: { chips: ['mv', 'mv^2', '|q|B'], answer: 'mv' }, den: { chips: ['|q|B', 'm', '|q|vB'], answer: '|q|B' } } }],
        [{ tex: 'T = \\dfrac{2\\pi r}{v} = \\dfrac{2\\pi\\,\\blank{tm}}{|q|B}', blanks: { tm: { chips: ['m', 'mv', 'r'], answer: 'm' } } }],
        [{ tex: 'r_{\\text{proton}} = \\blank{rp}\\ \\text{cm}', blanks: { rp: { answer: { type: 'number', value: R_P * 100, tol: tolOf(R_P * 100) } } } }],
      ],
      solution: [
        'With $\\vec v\\perp\\vec B$ the force has size $|q|vB$ and is always perpendicular to $\\vec v$, so it is the centripetal force: $|q|vB = mv^2/r$ (one factor of $v$ cancels).',
        'Solving for the radius gives $r = mv/(|q|B)$.',
        'The period is the circumference over the (constant) speed: $T = 2\\pi r/v = \\dfrac{2\\pi}{v}\\cdot\\dfrac{mv}{|q|B} = 2\\pi m/(|q|B)$; the $v$ cancels, leaving $m$.',
        `For the proton: $r = \\dfrac{(${sci(M_PROTON, 4)}\\ \\text{kg})(1.0\\times10^{6}\\ \\text{m/s})}{(1.602\\times10^{-19}\\ \\text{C})(0.50\\ \\text{T})} = ${sci(R_P, 3)}\\ \\text{m} = ${fx(R_P * 100, 2)}$ cm.`,
        'Check: units $\\text{kg·m/s} / (\\text{C·T}) = \\text{m}$, and a couple of centimeters is a sensible size for a lab magnet.',
      ],
    },
    {
      id: 'cyclotron-radius',
      kind: 'workout',
      title: 'Radius of a circle',
      say: 'Now a full calculation: the radius of a particle\'s circle.',
      ...radiusItem({ key: 'alpha', v6: 2, B: 0.8 }),
      rubric: [
        'Equated $|q|vB$ with $mv^2/r$ and solved $r = mv/(|q|B)$.',
        'Used the right charge (twice $e$ for an alpha particle).',
        'Kept SI units throughout and converted the answer to cm.',
      ],
      generate(rand) {
        return radiusItem({ key: rand.pick(['proton', 'deuteron', 'alpha']), v6: rand.int(5, 40) / 10, B: rand.int(2, 15) / 10 });
      },
    },
    {
      id: 'cyclotron-period',
      kind: 'workout',
      title: 'Time for one lap',
      say: 'And the period, which has a trap built in.',
      ...periodItem({ key: 'deuteron', v6: 3, B: 1.2 }),
      rubric: [
        'Wrote $T = 2\\pi r/v$ and showed that $v$ cancels: $T = 2\\pi m/(|q|B)$.',
        'Did not need the speed.',
        'Gave the period in ns.',
      ],
      generate(rand) {
        return periodItem({ key: rand.pick(['proton', 'deuteron', 'alpha']), v6: rand.int(5, 40) / 10, B: rand.int(2, 20) / 10 });
      },
    },
    {
      id: 'derive-circle',
      kind: 'workout',
      title: 'Derive the circle',
      say: 'Derive the circular motion from the force law yourself.',
      prompt: 'A particle of mass $m$ and charge $q$ moves with speed $v$ perpendicular to a uniform field $\\vec B$. Starting from $\\vec F = q\\,\\vec v\\times\\vec B$, show that its speed is constant, that it moves on a circle of radius $r = \\dfrac{mv}{|q|B}$, and that the period $T = \\dfrac{2\\pi m}{|q|B}$ does not depend on $v$.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'Compute the power $\\vec F\\cdot\\vec v$. What does it tell you about the kinetic energy?',
        'With constant speed and $\\vec v\\perp\\vec B$, the force has a constant size and is always perpendicular to $\\vec v$: that is a centripetal force, so set it equal to $mv^2/r$.',
        'For the period, one lap is $2\\pi r$ at speed $v$; substitute your $r$ and watch what happens to $v$.',
      ],
      solution: [
        'Power: $\\vec F\\cdot\\vec v = q(\\vec v\\times\\vec B)\\cdot\\vec v = 0$, since $\\vec v\\times\\vec B$ is perpendicular to $\\vec v$. So the kinetic energy, and the speed $v$, are constant.',
        'With $\\vec v\\perp\\vec B$, $|\\vec F| = |q|vB$: constant in size and always perpendicular to $\\vec v$. That is uniform circular motion, with $|\\vec F|$ the centripetal force.',
        'So $|q|vB = \\dfrac{mv^2}{r}$, which gives $r = \\dfrac{mv}{|q|B}$.',
        'One lap is $2\\pi r$ at speed $v$: $T = \\dfrac{2\\pi r}{v} = \\dfrac{2\\pi m}{|q|B}$. The $v$ cancels, so $T$ is the same at every (non-relativistic) speed.',
      ],
      rubric: [
        'Showed $\\vec F\\cdot\\vec v = 0$, so the speed is constant.',
        'Identified the magnetic force as the centripetal force and solved for $r$.',
        'Wrote $T = 2\\pi r/v$ and showed $v$ cancels.',
      ],
    },
    {
      id: 'spectrometer',
      title: 'Sorting ions by mass',
      scene(s) {
        const o = {};
        o.field = bField(s, { x: SP.fx, y: 40, w: 920 - SP.fx, h: 520, dir: 'in', step: 70, visible: true });
        o.edge = s.line(SP.fx, 40, SP.fx, 560, { color: C.purple, width: 3, dash: true, visible: true });
        o.p1 = spectroPath(ionPx(1, 1));
        o.p2 = spectroPath(ionPx(1, 2));
        o.p3 = spectroPath(ionPx(2, 1));
        o.p4 = spectroPath(ionPx(3, 1));
        o.m1 = mover(s, o.p1.pts, { sign: 1, B: IN, inField: inSpectro, r: 12, vLen: 60, fLen: 55 });
        o.m2 = mover(s, o.p2.pts, { sign: 1, B: IN, inField: inSpectro, r: 12, vLen: 90, fLen: 55, vLabel: '', fLabel: '' });
        o.m3 = mover(s, o.p3.pts, { sign: 1, B: IN, inField: inSpectro, r: 12, vLen: 60, fLen: 55, vLabel: '', fLabel: '' });
        o.m4 = mover(s, o.p4.pts, { sign: 1, B: IN, inField: inSpectro, r: 12, vLen: 60, fLen: 55, vLabel: '', fLabel: '' });
        o.rd1 = s.tex(`r = ${fx(R_ION * 1e3, 2)}\\ \\text{mm}`, { x: 50, y: 150, size: 34, anchor: [0, 0.5], visible: false });
        o.rd2 = s.tex(`\\tfrac12 T = ${fx(HALF_ION * 1e9, 1)}\\ \\text{ns}`, { x: 50, y: 290, size: 34, anchor: [0, 0.5], visible: false });
        o.given = s.tex('\\begin{gathered}1\\ \\text{u},\\ e\\\\ 2\\times10^{5}\\ \\text{m/s},\\ 1\\ \\text{T}\\end{gathered}', { x: 50, y: 515, size: 30, color: C.muted, anchor: [0, 0.5], visible: false });
        o.same = s.tex('2v:\\ 2r,\\ \\text{same}\\ T', { x: 50, y: 430, size: 34, color: C.green, anchor: [0, 0.5], visible: false });
        o.marks = [o.p1, o.p3, o.p4].map((p, i) => s.tex(`${i + 1}\\,\\text{u}`, { x: SP.fx - 70, y: p.pts.at(-1)[1] - 34, size: 30, color: C.muted, visible: false }));
        return o;
      },
      steps: [
        {
          say: 'Here, an ion with charge e enters the field from the left.',
          do: async (s, o) => {
            await Promise.all([o.m1.draw(), o.given.fadeIn()]);
            await o.m1.go(o.p1.entry, { duration: 900 });
          },
        },
        {
          say: 'At two times ten to the five meters per second in one tesla, a one u ion curls around in a circle about two millimeters in radius, taking about thirty-three nanoseconds to come back out.',
          do: async (s, o) => {
            await o.m1.go(o.p1.exit, { duration: 3200 });
            await o.m1.go(1, { duration: 300 });
            await s.all(o.rd1.fadeIn(), o.rd2.fadeIn());
          },
        },
        {
          say: 'Double the speed: the circle doubles, but the time in the field stays the same.',
          do: async (s, o) => {
            o.m1.at(0);
            await o.m2.draw();
            await spectroRun([[o.m1, o.p1], [o.m2, o.p2]], 2600);
            await o.same.fadeIn();
          },
        },
        {
          say: 'At the same speed, heavier ions swing wider, so they land farther from the slit. That is how a mass spectrometer sorts ions by mass.',
          do: async (s, o) => {
            await o.m2.fadeOut();
            await Promise.all([o.m3.draw(), o.m4.draw()]);
            await spectroRun([[o.m3, o.p3], [o.m4, o.p4]], 2600);
            await s.stagger(o.marks.map((m) => () => m.fadeIn()), 250);
          },
        },
      ],
    },
    {
      id: 'spectrometer-workout',
      kind: 'workout',
      title: 'Separating isotopes',
      say: 'Use the radius formula to separate two isotopes.',
      ...spectroItem({ pair: ION_PAIRS[0], v5: 1, B: 0.25 }),
      rubric: [
        'Recognized that each ion lands $2r$ from the slit.',
        'Computed both radii with $r = mv/(|q|B)$, masses converted from u to kg.',
        'Gave the separation $2(r_2 - r_1)$ in mm.',
      ],
      generate(rand) {
        return spectroItem({ pair: rand.pick(ION_PAIRS), v5: rand.int(5, 30) / 10, B: rand.int(10, 60) / 100 });
      },
    },
    {
      id: 'helix',
      title: 'Helices and the aurora',
      scene(s) {
        const o = {};
        const H = helixPts(140, 800, 320, 100, 220, { n: 700 });
        o.lines = bLines(s, { x: 60, y: 100, w: 840, h: 460, n: 2, dir: 'right', visible: true });
        o.back = s.path(H.back, { color: C.muted, width: 2.5, dash: true, visible: false });
        o.m = mover(s, H.pts, { sign: 1, force: false, vLen: 55 });
        const x0 = 140;
        const y0 = 320;
        o.vPar = vec(s, x0, y0, x0 + 110, y0, { color: C.green, width: 4, label: 'v_\\parallel', visible: false });
        o.vPerp = vec(s, x0, y0, x0, y0 - 110, { color: C.green, width: 4, label: 'v_\\perp', visible: false });
        o.dim = s.line(140 + 55, 190, 140 + 275, 190, { color: C.ink, width: 3, visible: false });
        o.dimLab = s.tex('p = v_\\parallel T', { x: 305, y: 160, size: 34, visible: false });
        o.aurora = s.text('Earth\'s field guides solar particles to the poles: the aurora', { x: 480, y: 545, size: 30, color: C.muted, visible: false });
        return o;
      },
      steps: [
        {
          say: 'If v also has a part along B, that part feels no force, and just carries on, while the perpendicular part goes around in a circle.',
          do: async (s, o) => {
            await o.vPar.draw({ duration: 600 });
            await o.vPerp.draw({ duration: 600 });
          },
        },
        {
          say: 'The result is a helix, wrapped around the field lines.',
          do: async (s, o) => {
            await Promise.all([o.vPar.fadeOut(), o.vPerp.fadeOut(), o.back.fadeIn({ shift: [0, 0] })]);
            await o.m.draw();
            await o.m.go(1, { duration: 4500 });
          },
        },
        {
          say: 'Each turn takes one period, so the helix advances $v_\\parallel T${v parallel times T} per turn.',
          do: async (s, o) => {
            await o.dim.draw({ duration: 600 });
            await o.dimLab.fadeIn();
          },
        },
        { say: 'That\'s how Earth\'s field steers charged particles from the Sun toward the poles, where they make the aurora.', do: (s, o) => o.aurora.fadeIn() },
      ],
    },
    // ------------------------------------------------ currents
    {
      id: 'wire-force',
      title: 'Force on a current-carrying wire',
      scene(s) {
        const o = {};
        o.field = bField(s, { x: 540, y: 40, w: 380, h: 520, dir: 'in', step: 76, visible: true });
        o.w = wire(s, 730, 540, 730, 60, { I: 1, side: 1, arrowAt: 0.3 });
        const fLeft = WIRE_DIR === 'left';
        o.F = vec(s, 715, 300, fLeft ? 575 : 885, 300, { color: C.ink, width: 6, label: '\\vec F', visible: false });
        o.eq1 = s.tex('\\vec F = I\\vec L\\times\\vec B', { x: 60, y: 100, size: 44, anchor: [0, 0.5], visible: false });
        o.eq2 = s.tex('|\\vec F| = ILB\\sin\\theta', { x: 60, y: 190, size: 40, anchor: [0, 0.5], visible: false });
        o.sub = s.tex('q\\vec v\\ \\to\\ I\\vec L', { x: 60, y: 270, size: 34, color: C.muted, anchor: [0, 0.5], visible: false });
        o.n1 = s.tex(`F = (${fx(WIRE.I, 1)}\\ \\text{A})(${fx(WIRE.L, 2)}\\ \\text{m})(${fx(WIRE.B, 2)}\\ \\text{T})`, { x: 60, y: 380, size: 32, anchor: [0, 0.5], visible: false });
        o.n2 = s.tex(`F = ${fx(F_WIRE, 2)}\\ \\text{N}`, { x: 60, y: 450, size: 36, color: C.green, anchor: [0, 0.5], visible: false });
        return o;
      },
      steps: [
        {
          say: 'A current is just many moving charges, so a wire carrying current through a field feels the sum of all their sideways pushes.',
          do: async (s, o) => {
            await o.w.draw();
            await Promise.all([o.w.flow(1600), o.F.draw({ duration: 700, delay: 500 })]);
          },
        },
        {
          say: '$\\vec F = I\\vec L\\times\\vec B${F equals I, L cross B}. It\'s the same rule as for one charge, with $q\\vec v${q v} replaced by $I\\vec L${I L}.',
          do: async (s, o) => {
            await o.eq1.write();
            await o.sub.fadeIn();
            await o.eq2.write();
          },
        },
        {
          say: 'The force is perpendicular to the wire and to B, and zero for a wire lying along B.',
          do: (s, o) => (o.fRing = s.ring(o.F, { color: 'yellow' })),
        },
        {
          say: 'Two amps through twenty centimeters of wire, in a field of six tenths of a tesla, feel a force of about a quarter of a newton.',
          do: async (s, o) => {
            await o.n1.write();
            await o.n2.fadeIn();
          },
        },
        {
          say: 'Reverse the current, and the push flips to the other side.',
          do: async (s, o) => {
            const fLeft = WIRE_DIR === 'left';
            await Promise.all([o.w.setCurrent(-1), o.F.pointTo(745, 300, fLeft ? 885 : 575, 300), o.fRing.mob.fadeOut()]);
            await o.w.flow(1600);
          },
        },
      ],
    },
    {
      id: 'wire-dir',
      kind: 'try',
      title: 'Which way is the wire pushed?',
      say: 'Find the push on a wire.',
      prompt: 'A horizontal wire carries current to the **right** through a uniform magnetic field pointing **out of the page**. Which way is the force on the wire?',
      answer: { type: 'choice', value: WIRE_Q_DIR },
      choices: [
        { id: 'up', label: 'Up', why: 'That is the force for a field **into** the page (or for current to the left). Fingers right, curl out of the page.' },
        { id: 'down', label: 'Down', why: 'Right: fingers along $I$ (right), curl toward $\\vec B$ (out of the page), thumb down. $\\vec F = I\\vec L\\times\\vec B$.' },
        { id: 'right', label: 'Right, along the current', why: 'The force is perpendicular to the wire: it pushes the wire sideways, not along itself.' },
        { id: 'out', label: 'Out of the page, along $\\vec B$', why: 'A magnetic force is always perpendicular to $\\vec B$.' },
      ],
      hint: 'Treat the current like a positive charge moving to the right.',
      solution: [
        '$\\vec F = I\\vec L\\times\\vec B$, with $\\vec L$ along the current (right) and $\\vec B$ out of the page. The current acts like positive charges moving right, so no sign flip.',
        `Right hand: fingers right, curl them out of the page; the thumb points **${DIR_WORDS[WIRE_Q_DIR]}**.`,
        'Check: the force is perpendicular to both the wire and the field, as it must be; reversing either the current or the field would flip it to up.',
      ],
    },
    {
      id: 'wire-angle',
      kind: 'try',
      title: 'A wire at an angle',
      say: 'Now a wire that crosses the field at an angle.',
      prompt: `A straight wire ${fx(WIRE_Q.L, 1)} m long carries ${fx(WIRE_Q.I, 1)} A in a uniform field of ${fx(WIRE_Q.B, 2)} T. The wire makes an angle of $${WIRE_Q.deg}^\\circ$ with the field. What is the size of the force on it, **in mN**?`,
      answer: { type: 'number', value: F_WIRE_Q, tol: tolOf(F_WIRE_Q) },
      hint: 'Use $F = ILB\\sin\\theta$ with $\\theta$ the angle between the wire and $\\vec B$.',
      solution: [
        `The force on a straight wire in a uniform field is $\\vec F = I\\vec L\\times\\vec B$, so its size is $F = ILB\\sin\\theta$, with $\\theta = ${WIRE_Q.deg}^\\circ$ the angle between the wire and $\\vec B$.`,
        `Substitute: $F = (${fx(WIRE_Q.I, 1)}\\ \\text{A})(${fx(WIRE_Q.L, 1)}\\ \\text{m})(${fx(WIRE_Q.B, 2)}\\ \\text{T})\\sin ${WIRE_Q.deg}^\\circ$, with $\\sin ${WIRE_Q.deg}^\\circ = ${fx(Math.sin(WIRE_Q.deg * DEG), 3)}$.`,
        `$F = ${fx(F_WIRE_Q / 1000, 3)}$ N $\\approx ${fx(F_WIRE_Q, 0)}$ mN.`,
        `Check: at $90^\\circ$ it would be $ILB = ${fx((WIRE_Q.I * WIRE_Q.L * WIRE_Q.B) * 1000, 0)}$ mN; only the part of the wire perpendicular to $\\vec B$ counts, exactly like the part of $\\vec v$ perpendicular to $\\vec B$ for a single charge. Units: $\\text{A·m·T} = \\text{N}$.`,
      ],
    },
    {
      id: 'motor',
      title: 'Torque on a loop: the motor',
      scene(s) {
        const o = {};
        o.lines = bLines(s, { x: 80, y: 100, w: 800, h: 400, n: 4, dir: 'right', visible: true });
        o.loop = motorLoop(s, 480, 290, { R: 140, phi: 0.35, fLen: 70 });
        o.eq = s.tex('\\tau = NIAB\\sin\\theta', { x: 60, y: 60, size: 38, anchor: [0, 0.5], visible: false });
        return o;
      },
      steps: [
        { say: 'Put a rectangular loop in a field, and the forces on its two long sides point opposite ways.', do: (s, o) => o.loop.draw() },
        { say: 'They don\'t move the loop anywhere, but they twist it.', do: (s, o) => o.loop.turnTo(1.1, { duration: 1600 }) },
        {
          say: 'The torque is $\\tau = NIAB\\sin\\theta${N I A B, times the sine of theta}: N turns, current I, area A, and theta, the angle between B and the loop\'s normal.',
          do: async (s, o) => {
            await o.eq.write();
            await o.loop.normal.draw({ duration: 600 });
          },
        },
        { say: 'That twist is an electric motor.', do: (s, o) => o.loop.spin(2 * Math.PI, { duration: 4000 }) },
      ],
    },
    {
      id: 'torque-angle',
      kind: 'try',
      title: 'When is the twist strongest?',
      say: 'When does the loop feel the biggest twist?',
      prompt: 'A current loop sits in a uniform field. In which orientation is the torque on it **largest**?',
      answer: { type: 'choice', value: 'parallel' },
      choices: [
        { id: 'parallel', label: 'When the plane of the loop is parallel to $\\vec B$ (normal perpendicular to $\\vec B$)', why: 'Right: $\\theta$ between the normal and $\\vec B$ is $90^\\circ$, so $\\sin\\theta = 1$.' },
        { id: 'facing', label: 'When the loop faces the field (normal along $\\vec B$)', why: 'There the forces on the sides pull straight outward and cancel with no lever arm: $\\sin 0 = 0$, zero torque. That is where the loop comes to rest.' },
        { id: 'always', label: 'The torque is the same at every angle', why: 'The torque goes as $\\sin\\theta$, so it changes as the loop turns; a motor needs a commutator to keep it going.' },
        { id: 'diag', label: 'At $45^\\circ$, halfway between', why: '$\\sin 45^\\circ \\approx 0.71$ is less than the maximum, $\\sin 90^\\circ = 1$.' },
      ],
      hint: 'In $\\tau = NIAB\\sin\\theta$, $\\theta$ is measured between $\\vec B$ and the **normal** to the loop.',
      solution: [
        '$\\tau = NIAB\\sin\\theta$ is largest at $\\theta = 90^\\circ$: the normal perpendicular to $\\vec B$, so the plane of the loop lies **along** the field.',
        'Then the forces on the two long sides are equal and opposite and as far apart sideways as they can be: the biggest lever arm.',
        'With the normal along $\\vec B$ the torque is zero; this is the loop\'s equilibrium, which is why a motor flips the current each half turn.',
      ],
    },
    {
      id: 'torque-workout',
      kind: 'workout',
      title: 'Torque on a coil',
      say: 'Compute the torque on a motor coil.',
      ...torqueItem({ N: 50, I: 2, a: 4, b: 5, B: 0.3, deg: 30 }),
      rubric: [
        'Used $\\tau = NIAB\\sin\\theta$ with $\\theta$ between the normal and $\\vec B$.',
        'Converted the area from cm² to m².',
        'Gave the torque in mN·m.',
      ],
      generate(rand) {
        return torqueItem({ N: rand.pick([20, 50, 100, 200]), I: rand.int(5, 40) / 10, a: rand.int(2, 8), b: rand.int(2, 8), B: rand.int(5, 60) / 100, deg: rand.pick([30, 45, 60, 90]) });
      },
    },
    // ------------------------------------------------ wrap-up
    {
      id: 'mistakes',
      title: 'Three classic mistakes',
      scene(s) {
        const o = {};
        o.f1 = panelFrame(s, 170, 'electron: flip');
        o.f2 = panelFrame(s, 480, 'F is never along B');
        o.f3 = panelFrame(s, 790, 'speed never changes');
        // panel 1: electron moving right in B into the page
        o.p1 = s.group(...[[110, 140], [230, 140], [110, 420], [230, 420]].map(([x, y]) => perpMark(s, x, y, 'in', { r: 12, visible: false })));
        o.e1 = charge(s, 140, 280, -1, { r: 20, visible: false });
        o.v1 = vec(s, 165, 280, 270, 280, { color: C.green, width: 4, label: '\\vec v', visible: false });
        const pos = dirName(lorentz(1, RIGHT, IN));
        const neg = dirName(lorentz(-1, RIGHT, IN));
        o.w1 = vec(s, 140, pos === 'up' ? 255 : 305, 140, pos === 'up' ? 160 : 400, { color: C.ink, width: 5, visible: false });
        o.r1 = vec(s, 140, neg === 'down' ? 305 : 255, 140, neg === 'down' ? 400 : 160, { color: C.green, width: 5, label: '\\vec F', visible: false });
        // panel 2: B to the right, charge moving up
        o.p2 = s.group(...[150, 410].map((y) => s.arrow(370, y, 590, y, { color: C.purple, width: 3, visible: false })));
        o.e2 = charge(s, 450, 300, 1, { r: 20, visible: false });
        o.v2 = vec(s, 450, 275, 450, 190, { color: C.green, width: 4, label: '\\vec v', visible: false });
        o.w2 = vec(s, 475, 300, 580, 300, { color: C.ink, width: 5, visible: false });
        o.r2 = perpMark(s, 530, 240, ALONG_ANSWER, { r: 18, color: C.green, visible: false });
        // panel 3: a circle at constant speed
        o.c3 = s.circle(790, 255, 105, { color: C.green, width: 3, visible: false });
        o.w3 = s.tex('v\\uparrow', { x: 790, y: 405, size: 36, visible: false });
        o.r3 = s.tex('|\\vec v| = \\text{const}', { x: 790, y: 255, size: 30, color: C.green, visible: false });
        return o;
      },
      steps: [
        {
          say: 'Three classic mistakes. One: using the right-hand rule for an electron and forgetting to flip the answer.',
          do: async (s, o) => {
            await Promise.all([o.f1.fadeIn(), o.p1.fadeIn({ shift: [0, 0] }), o.e1.pop(), o.v1.draw({ duration: 500 })]);
            await o.w1.draw({ duration: 500 });
            await s.strike(o.w1, { color: 'yellow' });
            await o.r1.draw({ duration: 500 });
          },
        },
        {
          say: 'Two: drawing the force along B, the way you would for an electric field. Magnetic forces are always perpendicular to B.',
          do: async (s, o) => {
            await Promise.all([o.f2.fadeIn(), o.p2.fadeIn({ shift: [0, 0] }), o.e2.pop(), o.v2.draw({ duration: 500 })]);
            await o.w2.draw({ duration: 500 });
            await s.strike(o.w2, { color: 'yellow' });
            await o.r2.fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'And three: thinking a magnetic field can change a particle\'s speed. It only ever changes the direction.',
          do: async (s, o) => {
            await Promise.all([o.f3.fadeIn(), o.c3.draw({ duration: 700 })]);
            await o.w3.fadeIn();
            await s.strike(o.w3, { color: 'yellow' });
            await o.r3.fadeIn();
          },
        },
      ],
    },
    {
      id: 'explain-motion',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, put the whole picture into your own words.',
      prompt: 'A proton enters a uniform magnetic field with its velocity at an angle to the field. Explain what path it follows and why, what happens to its speed and kinetic energy, and which properties of the proton and the field set the size of the path and the time per turn.',
      points: [
        '$\\vec F = q\\,\\vec v\\times\\vec B$ is perpendicular to $\\vec v$, so it does no work: speed and kinetic energy stay constant.',
        'The part of $\\vec v$ along $\\vec B$ feels no force and carries on; the perpendicular part goes around a circle, so the path is a helix around the field lines.',
        'The circle has $r = mv_\\perp/(|q|B)$: bigger for more momentum, smaller for a stronger field or bigger charge.',
        'The period $T = 2\\pi m/(|q|B)$ does not depend on the speed; the helix advances $v_\\parallel T$ per turn.',
      ],
    },
  ],
};
