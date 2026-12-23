import { C } from '../../lectern/src/core/stage.js';
import { K, E_CHARGE, M_E, M_P, G_EARTH, pointE, forceInField, zeroFieldBetween, deflection } from '../model/electric.js';
import { pointField } from '../model/fields.js';
import { pointCharge, vector, fieldLines, fieldGrid, plates, distance } from '../lib/phys.js';

// ---------------------------------------------------------------- data (every number from the model)

const fx = (v, d = 2) => (+v.toFixed(d)).toString().replace('-', '\u2212');
const sci = (v, d = 2) => {
  const e = Math.floor(Math.log10(Math.abs(v)));
  return `${fx(v / 10 ** e, d)}\\times 10^{${e}}`;
};

// gravity analogy
const BALL_W = 2 * G_EARTH;

// triple-distance quiz: 900 N/C at 2 m → 6 m
const E2 = 900;
const R2OVER6 = pointE(1, 2) / pointE(1, 6);
const E6 = E2 / R2OVER6;

// a 2 nC charge, 3 cm away (scene numbers)
const PT = { q: 2e-9, r: 0.03 };
const PT_E = pointE(PT.q, PT.r);
const PT_E2 = pointE(PT.q, 2 * PT.r);

// dipole figure (stage units, k = 1)
const DIP = [{ x: 300, y: 380, q: 1 }, { x: 660, y: 380, q: -1 }];
const DP = { x: 480, y: 220 };
const unit = ([x, y], L) => { const m = Math.hypot(x, y); return [(x / m) * L, (y / m) * L]; };
const E1P = unit(pointField([DIP[0]])(DP.x, DP.y), 110);
const E2P = unit(pointField([DIP[1]])(DP.x, DP.y), 110);
const ENET = pointField(DIP)(DP.x, DP.y);
const DIP_DIR = Math.abs(ENET[1]) < 1e-9 * Math.abs(ENET[0]) ? (ENET[0] > 0 ? 'right' : 'left') : 'other';
const SAME = [{ x: 300, y: 300, q: 1 }, { x: 660, y: 300, q: 1 }];

// zero point: +q and +4q a distance d apart
const ZERO_X = zeroFieldBetween(1, 4, 1);
const ZFRACS = [0.2, 1 / 3, 0.5, 2 / 3, 0.8];
const ZERO_ID = 'z' + ZFRACS.reduce((b, f, i) => (Math.abs(f - ZERO_X) < Math.abs(ZFRACS[b] - ZERO_X) ? i : b), 0);
// lab: +4 nC at x = -2, +1 nC at x = 2
const LAB_X = -2 + zeroFieldBetween(4, 1, 4);
// lab example: two +4 nC at x = ±2 m, P at (0, 1.5): the vertical parts add (2.5 m from each, sin = 1.5/2.5)
const LAB_UP = 2 * pointE(4e-9, Math.hypot(2, 1.5)) * (1.5 / Math.hypot(2, 1.5));

// deflection plates: 5 cm long, 2 cm apart
const PL = { L: 0.05, d: 0.02 };
const DEF = deflection({ V: 300, d: PL.d, L: PL.L, v0: 2.5e7 });
const DEF_HALF = deflection({ V: 300, d: PL.d, L: PL.L, v0: 1.25e7 });
const PROTON = deflection({ V: 300, d: PL.d, L: PL.L, v0: 2.5e7, q: E_CHARGE, m: M_P });
const MASS_RATIO = M_P / M_E;

// blanks: force on charges in a 5000 N/C field
const FB = { E: 5000, q: 3e-6 };
const FB_F = forceInField(FB.q, FB.E);
const FB_FE = forceInField(-E_CHARGE, FB.E);

// ---------------------------------------------------------------- interlude items

function pointItem({ qn, rcm }) {
  const E = pointE(qn * 1e-9, rcm / 100);
  const val = E / 1000;
  return {
    prompt: `A point charge of $${qn}\\ \\text{nC}$ sits in empty space. How strong is its electric field $${rcm}\\ \\text{cm}$ away, **in kN/C**? Use $k = 8.99\\times 10^{9}\\ \\text{N m}^2/\\text{C}^2$.`,
    answer: { type: 'number', value: val, tol: Math.abs(val) * 0.015 },
    hints: [
      'The field of a single point charge is Coulomb\u2019s law with the test charge divided out: $E = k|q|/r^2$.',
      `Put everything in SI first: $q = ${qn}\\times 10^{-9}\\ \\text{C}$ and $r = ${fx(rcm / 100, 3)}\\ \\text{m}$, so $r^2 = ${sci((rcm / 100) ** 2, 3)}\\ \\text{m}^2$.`,
      `$k|q| = ${fx(K * qn * 1e-9, 2)}\\ \\text{N·m}^2/\\text{C}$; divide by $r^2$ to get N/C, then by $1000$ for kN/C.`,
    ],
    solution: [
      `**Asked:** the field strength $${rcm}$ cm from a lone $${qn}$ nC charge. For a positive charge the field points straight **away** from it.`,
      '**Law:** for a point charge, $E = k|q|/r^2$ (the force $k|q|q_0/r^2$ on a test charge, divided by $q_0$). The test charge never appears: the field belongs to the source.',
      `**Substitute (SI):** $q = ${qn}\\times 10^{-9}\\ \\text{C}$, $r = ${rcm}\\ \\text{cm} = ${fx(rcm / 100, 3)}\\ \\text{m}$, $r^2 = ${sci((rcm / 100) ** 2, 3)}\\ \\text{m}^2$: $$E = \\dfrac{(8.99\\times 10^{9}\\ \\text{N·m}^2/\\text{C}^2)(${qn}\\times 10^{-9}\\ \\text{C})}{${sci((rcm / 100) ** 2, 3)}\\ \\text{m}^2}$$`,
      `**Compute:** $E = ${fx(K * qn * 1e-9, 2)}/${sci((rcm / 100) ** 2, 3)} = ${sci(E, 3)}\\ \\text{N/C} = ${fx(val, 3)}\\ \\text{kN/C}$, pointing away from the charge.`,
      `**Check:** units $(\\text{N·m}^2/\\text{C}^2)(\\text{C})/\\text{m}^2 = \\text{N/C}$. Inverse square: at $${2 * rcm}$ cm it would be a quarter of this, $${fx(val / 4, 3)}\\ \\text{kN/C}$.`,
    ],
    data: { qn, rcm, E },
  };
}

function deflItem({ V, v7 }) {
  const r = deflection({ V, d: PL.d, L: PL.L, v0: v7 * 1e7 });
  const mm = r.y * 1000;
  return {
    prompt: `An electron enters horizontally, along the midline, at $${v7}\\times 10^{7}\\ \\text{m/s}$ between plates $${PL.L * 100}\\ \\text{cm}$ long and $${PL.d * 100}\\ \\text{cm}$ apart, with $${V}\\ \\text{V}$ across them. How far sideways has it moved when it leaves the plates, **in mm**? ($e = 1.602\\times 10^{-19}\\ \\text{C}$, $m_e = 9.109\\times 10^{-31}\\ \\text{kg}$.)`,
    answer: { type: 'number', value: mm, tol: Math.abs(mm) * 0.015 },
    hints: [
      'Treat it like a projectile turned sideways: no force along the plates, a constant force $eE$ across them. Split the motion into those two directions.',
      `Across: the field between plates is uniform, $E = V/d$ with $d = ${PL.d}\\ \\text{m}$, so $a = eE/m_e$. Along: the speed stays $v_0$, so the time inside is $t = L/v_0$ with $L = ${PL.L}\\ \\text{m}$.`,
      `With $a = ${sci(r.a, 3)}\\ \\text{m/s}^2$ and $t = ${sci(r.t, 3)}\\ \\text{s}$, the sideways drift from rest is $y = \\tfrac12 a t^2$. Convert meters to mm at the end.`,
    ],
    solution: [
      '**Picture:** the electron is negative, so its force $q\\vec E$ points **against** $\\vec E$, toward the $+$ plate. That force is constant and perpendicular to $v_0$: constant speed along the plates, constant acceleration across them, a parabola. Gravity is negligible (checked at the end).',
      `**Field:** between parallel plates the field is uniform, $E = V/d = (${V}\\ \\text{V})/(${PL.d}\\ \\text{m}) = ${fx(r.E, 0)}\\ \\text{V/m}$.`,
      `**Acceleration:** Newton\u2019s second law with $F = eE$: $a = \\dfrac{eE}{m_e} = \\dfrac{(1.602\\times 10^{-19}\\ \\text{C})(${fx(r.E, 0)}\\ \\text{V/m})}{9.109\\times 10^{-31}\\ \\text{kg}} = ${sci(r.a, 3)}\\ \\text{m/s}^2$.`,
      `**Time inside:** no force along the plates, so $t = L/v_0 = (${PL.L}\\ \\text{m})/(${v7}\\times 10^{7}\\ \\text{m/s}) = ${sci(r.t, 3)}\\ \\text{s}$.`,
      `**Deflection:** starting with no sideways speed, $y = \\tfrac12 a t^2 = \\tfrac12 (${sci(r.a, 3)})(${sci(r.t, 3)})^2 = ${sci(r.y, 3)}\\ \\text{m} = ${fx(mm, 2)}\\ \\text{mm}$, toward the $+$ plate.`,
      `**Check:** it entered on the midline, $${fx(PL.d * 500, 0)}\\ \\text{mm}$ from each plate, and $${fx(mm, 2)}\\ \\text{mm}$ is less, so it does get out. And $a/g \\approx ${sci(r.a / G_EARTH, 1)}$: gravity really is negligible.`,
    ],
    data: { V, v7, y: r.y },
  };
}

function dipoleFigure(s) {
  s.line(DIP[0].x, DIP[0].y, DIP[1].x, DIP[1].y, { color: C.muted, width: 2, dash: true });
  pointCharge(s, DIP[0].x, DIP[0].y, 1, { label: '+q', visible: true });
  pointCharge(s, DIP[1].x, DIP[1].y, -1, { label: '-q', visible: true });
  s.dot(DP.x, DP.y, { r: 8, color: C.ink });
  s.tex('P', { x: DP.x - 30, y: DP.y - 20, size: 34 });
}

function zeroFigure(s) {
  const y = 300;
  const xa = 120;
  const xb = 840;
  s.line(xa, y, xb, y, { color: C.muted, width: 2 });
  pointCharge(s, xa, y, 1, { label: '+q', visible: true });
  pointCharge(s, xb, y, 4, { label: '+4q', visible: true });
  ZFRACS.forEach((f, i) => {
    const x = xa + f * (xb - xa);
    s.circle(x, y, 10, { color: C.ink, width: 3 });
    s.tex(String.fromCharCode(65 + i), { x, y: y - 45, size: 34 });
  });
}

// ---------------------------------------------------------------- Why? (prepared explanations, CONTRACT.md "Scene beat")

/** An ellipse outline (a circle seen at a slant: the ends of a cylinder). */
const ellipse = (s, cx, cy, rx, ry, opts) =>
  s.path(`M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}`, opts);
// the zero between +q and +4q (scene numbers): both fields at d/3, in units of kq/d²
const ZERO_E1 = 1 / ZERO_X ** 2;
const ZERO_E2 = 4 / (1 - ZERO_X) ** 2;
// the electron through the plates: the force across them
const DEF_F = E_CHARGE * DEF.E;
// dipole: the angle each piece makes with the axis at P
const DIP_TH = Math.atan2(DIP[0].y - DP.y, DP.x - DIP[0].x);

const WHY = {
  dropCharge: {
    title: 'From Coulomb\u2019s law to $E = k|q|/r^2$',
    figure(s) {
      pointCharge(s, 220, 300, 1, { label: '+q', labelAt: 'above', visible: true });
      pointCharge(s, 600, 300, 0.5, { label: 'q_0', labelAt: 'above', visible: true });
      vector(s, 632, 300, 760, 300, { label: '\\vec F', visible: true });
      distance(s, 220, 360, 600, 360, { label: 'r', visible: true });
      s.tex('F = \\dfrac{k|q|\\,q_0}{r^2}', { x: 480, y: 110, size: 40 });
      s.tex('E = \\dfrac{F}{q_0} = \\dfrac{k|q|}{r^2}', { x: 480, y: 490, size: 40, color: C.orange });
    },
    body: [
      '**Start from the force.** Put a small positive test charge $q_0$ a distance $r$ from the source $q$. Coulomb\u2019s law: $F = k|q|q_0/r^2$.',
      '**Divide by the test charge**, as the definition $E = F/q_0$ says. The $q_0$ on top cancels: $E = k|q|/r^2$.',
      '**What is left** depends only on the source $q$ and the distance $r$, not on what you used to probe it. That is the sense in which the field belongs to the source.',
    ],
  },
  whyField: {
    title: 'Why invent a field at all?',
    figure(s) {
      fieldGrid(s, [{ x: 270, y: 300, q: 2 }], { x: 40, y: 40, w: 480, h: 520, step: 80, skip: 50, visible: true });
      pointCharge(s, 270, 300, 2, { label: '+Q', labelAt: 'below', visible: true });
      s.tex('\\vec E \\text{ at each point}', { x: 760, y: 150, size: 34, color: C.orange });
      s.tex('q \\text{ there: } \\vec F = q\\vec E', { x: 760, y: 280, size: 34 });
      s.tex('2q \\text{ there: } \\vec F = 2q\\vec E', { x: 760, y: 380, size: 34 });
      s.tex('\\text{no new Coulomb sum}', { x: 760, y: 490, size: 30, color: C.muted });
    },
    body: [
      '**The force a charge feels at a point is its own charge times something.** Put $q$ there and measure $\\vec F$; put $2q$ there and the force doubles. The charge is only a multiplier.',
      '**Divide the multiplier out.** $\\vec E = \\vec F/q_0$ is what stays the same whatever you put there. It depends only on the source charges and on the point, so you work it out once (one arrow per point, as drawn) and then any charge $q$ at that point feels $q\\vec E$.',
      '**Why the test charge is "small":** so that it does not push the source charges around and change the very field it is measuring.',
      '**More than bookkeeping.** The field is there with no test charge at all. Later in the course it stores energy (capacitors) and travels on its own as light, so it is a real thing, not just a shortcut.',
    ],
  },
  units: {
    title: 'Why newtons per coulomb are volts per meter',
    figure(s) {
      s.tex('1\\ \\text{V} = 1\\ \\text{J/C}\\quad (\\text{energy per charge})', { x: 480, y: 110, size: 36 });
      s.tex('1\\ \\text{J} = 1\\ \\text{N·m}\\quad (\\text{force} \\times \\text{distance})', { x: 480, y: 230, size: 36 });
      s.tex('\\dfrac{\\text{V}}{\\text{m}} = \\dfrac{\\text{J}}{\\text{C·m}} = \\dfrac{\\text{N·m}}{\\text{C·m}} = \\dfrac{\\text{N}}{\\text{C}}', { x: 480, y: 400, size: 42, color: C.orange });
    },
    body: [
      '**A volt is a joule per coulomb**: the energy each coulomb of charge gains or loses. You will meet it properly in the Electric potential lecture; for now it is just a unit.',
      '**A joule is a newton-meter**: work is force times distance.',
      '**Substitute and cancel:** $\\text{V/m} = \\text{J}/(\\text{C·m}) = \\text{N·m}/(\\text{C·m}) = \\text{N/C}$. The meters cancel, so the two are the same unit.',
      '**Why both are used:** between charged plates it is far easier to measure the voltage and the gap than a force, so fields are usually quoted in V/m. The deflection example at the end of this lecture does exactly that.',
    ],
  },
  direction: {
    title: 'Why the field points away from a positive charge',
    figure(s) {
      pointCharge(s, 200, 180, 1, { label: '+q', labelAt: 'left', visible: true });
      pointCharge(s, 420, 180, 0.5, { label: 'q_0 > 0', labelAt: 'above', visible: true });
      vector(s, 452, 180, 572, 180, { kind: 'E', label: '\\vec E', visible: true });
      s.tex('\\text{pushed away}', { x: 790, y: 180, size: 32, color: C.muted });
      pointCharge(s, 200, 420, -1, { label: '-q', labelAt: 'left', visible: true });
      pointCharge(s, 420, 420, 0.5, { label: 'q_0 > 0', labelAt: 'above', visible: true });
      vector(s, 388, 420, 268, 420, { kind: 'E', label: false, visible: true });
      s.tex('\\vec E', { x: 300, y: 380, size: 32, color: C.orange });
      s.tex('\\text{pulled toward}', { x: 790, y: 420, size: 32, color: C.muted });
    },
    body: [
      '**The direction is defined by a positive test charge.** $\\vec E = \\vec F/q_0$ with $q_0 > 0$, so $\\vec E$ points the same way as the force on a positive charge.',
      '**Near $+q$:** a positive test charge is repelled (like signs), pushed away. So $\\vec E$ points away from $+q$, in every direction around it.',
      '**Near $-q$:** a positive test charge is attracted, pulled toward it. So $\\vec E$ points toward $-q$.',
      '**A negative charge** placed in either spot feels $q\\vec E$ with $q < 0$: opposite to the arrow. The arrow describes the field, not every charge in it.',
    ],
  },
  density: {
    title: 'Why crowded lines mean a strong field',
    figure(s) {
      const cx = 290;
      const cy = 300;
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8 + Math.PI / 16;
        s.line(cx + 34 * Math.cos(a), cy + 34 * Math.sin(a), cx + 240 * Math.cos(a), cy + 240 * Math.sin(a), { color: C.orange, width: 2.5 });
      }
      s.circle(cx, cy, 100, { color: C.muted, width: 2.5, dash: '9 7' });
      s.circle(cx, cy, 200, { color: C.muted, width: 2.5, dash: '9 7' });
      pointCharge(s, cx, cy, 1, { visible: true });
      // radius labels on a patch of background, so the lines pass behind them
      for (const [t, r] of [['r', 100], ['2r', 200]]) {
        s.rect(cx + r - 22, cy - 20, 44, 40, { color: C.bg, width: 0, fill: C.bg });
        s.tex(t, { x: cx + r, y: cy, size: 32, color: C.muted });
      }
      s.tex('N \\text{ lines in all}', { x: 730, y: 130, size: 32 });
      s.tex('r:\\ \\ \\dfrac{N}{4\\pi r^2}', { x: 730, y: 250, size: 34 });
      s.tex('2r:\\ \\ \\dfrac{N}{4\\pi (2r)^2} = \\tfrac14', { x: 730, y: 390, size: 34 });
      s.tex('\\text{like } E \\propto 1/r^2', { x: 730, y: 510, size: 32, color: C.orange });
    },
    body: [
      '**Fix the number of lines.** Draw $N$ lines leaving the charge (more for a bigger charge). Lines never start or stop in empty space, so all $N$ cross every sphere around the charge.',
      '**Count per area.** At radius $r$ they cross a sphere of area $4\\pi r^2$: $N/(4\\pi r^2)$ lines per square meter. At $2r$ the same $N$ lines cross four times the area: a quarter as many per square meter.',
      '**That is exactly how the field falls**, $E = k|q|/r^2$: a quarter at twice the distance. So "how crowded the lines are" and "how strong the field is" go up and down together, which is why the picture can show strength.',
      '**A caution about flat drawings.** On a slide you see a slice of the 3-D picture, where lines thin out only as $1/r$. Read a drawing for "denser = stronger", not for exact ratios.',
    ],
  },
  dipoleMid: {
    title: 'Why the up and down parts cancel above a dipole',
    figure(s) {
      s.line(DIP[0].x, DIP[0].y, DP.x, DP.y, { color: C.muted, width: 2, dash: '8 6' });
      s.line(DIP[1].x, DIP[1].y, DP.x, DP.y, { color: C.muted, width: 2, dash: '8 6' });
      pointCharge(s, DIP[0].x, DIP[0].y, 1, { label: '+q', labelAt: 'below', visible: true });
      pointCharge(s, DIP[1].x, DIP[1].y, -1, { label: '-q', labelAt: 'below', visible: true });
      s.dot(DP.x, DP.y, { r: 8, color: C.ink });
      s.tex('P', { x: DP.x - 32, y: DP.y - 12, size: 34 });
      const [e1x, e1y] = E1P;
      const [e2x, e2y] = E2P;
      s.line(DP.x + e1x, DP.y, DP.x + e1x, DP.y + e1y, { color: C.orange, width: 2, dash: '6 6' });
      s.line(DP.x + e2x, DP.y, DP.x + e2x, DP.y + e2y, { color: C.orange, width: 2, dash: '6 6' });
      vector(s, DP.x, DP.y, DP.x + e1x, DP.y + e1y, { kind: 'E', label: false, visible: true });
      vector(s, DP.x, DP.y, DP.x + e2x, DP.y + e2y, { kind: 'E', label: false, visible: true });
      // labels beside the tips, clear of the dashed parts and the line to −q
      s.tex('\\vec E_1', { x: DP.x + e1x - 42, y: DP.y + e1y - 24, size: 32, color: C.orange });
      s.tex('\\vec E_2', { x: DP.x + e2x - 42, y: DP.y + e2y + 26, size: 32, color: C.orange });
      vector(s, DP.x, DP.y, DP.x + e1x + e2x, DP.y, { kind: 'F', label: '\\vec E', visible: true });
      s.tex('\\theta', { x: DIP[0].x + 70, y: DIP[0].y - 22, size: 30, color: C.muted });
      s.tex('\\text{up-part of } \\vec E_1 = \\text{down-part of } \\vec E_2', { x: 480, y: 520, size: 32, color: C.muted });
    },
    body: [
      '**Equal sizes.** P is the same distance $r$ from both charges, and both have size $q$, so $|\\vec E_1| = |\\vec E_2| = kq/r^2$.',
      '**Directions.** $\\vec E_1$ points away from $+q$, along the line from $+q$ through P: up and to the right. $\\vec E_2$ points toward $-q$, along the line from P to $-q$: down and to the right.',
      '**Mirror images.** The two lines make the same angle $\\theta$ with the axis. Split each arrow into a sideways part and an up/down part (dashed): the up-part of $\\vec E_1$ and the down-part of $\\vec E_2$ are equal and opposite, so they cancel; the two rightward parts are equal and add.',
      `**Result:** $E = 2\\,\\dfrac{kq}{r^2}\\cos\\theta$, parallel to the axis, from $+$ toward $-$ (here $\\theta \\approx ${fx((DIP_TH * 180) / Math.PI, 0)}^\\circ$). Off the midline the distances differ and the cancelling is no longer exact.`,
    ],
  },
  zeroAlgebra: {
    title: 'The zero point, step by step',
    figure(s) {
      const y = 230;
      const xa = 100;
      const xb = 860;
      const xz = xa + ZERO_X * (xb - xa);
      s.line(xa, y, xb, y, { color: C.muted, width: 2 });
      pointCharge(s, xa, y, 1, { label: '+q', labelAt: 'below', visible: true });
      pointCharge(s, xb, y, 4, { label: '+4q', labelAt: 'below', visible: true });
      vector(s, 190, y - 60, 270, y - 60, { kind: 'E', label: false, visible: true });
      s.dot(xz, y, { r: 9, color: C.ink });
      s.tex('E = 0', { x: xz, y: y - 60, size: 30 });
      vector(s, 640, y - 60, 520, y - 60, { kind: 'E', label: false, visible: true });
      distance(s, xa, y + 85, xz, y + 85, { label: 'x', visible: true });
      s.tex('\\dfrac{kq}{x^2} = \\dfrac{k(4q)}{(d-x)^2}\\ \\Rightarrow\\ (d-x)^2 = 4x^2', { x: 480, y: 435, size: 32 });
      s.tex('d - x = 2x\\ \\Rightarrow\\ x = \\dfrac{d}{3}', { x: 480, y: 530, size: 34, color: C.orange });
    },
    body: [
      '**Name the distances.** Let $x$ be the distance from $+q$ to the point; then the distance to $+4q$ is $d - x$. The two field sizes there are $$E_q = \\frac{kq}{x^2}, \\qquad E_{4q} = \\frac{k(4q)}{(d-x)^2}.$$',
      '**Set them equal and cancel.** $k$ and $q$ appear on both sides, so they cancel: $$\\frac{1}{x^2} = \\frac{4}{(d-x)^2}.$$ Cross-multiply: $(d-x)^2 = 4x^2$.',
      '**Take square roots.** Both $d - x$ and $x$ are distances between the charges, so both are positive and we take the positive roots: $d - x = 2x$. (The negative root would put the point outside the pair, where the fields cannot cancel.)',
      `**Solve and check.** $d = 3x$, so $x = d/3$. At $d/3$ the two sizes are $$\\frac{kq}{(d/3)^2} = ${fx(ZERO_E1, 0)}\\,\\frac{kq}{d^2}, \\qquad \\frac{4kq}{(2d/3)^2} = ${fx(ZERO_E2, 0)}\\,\\frac{kq}{d^2}:$$ equal.`,
      '**Read the arrows.** Left of the zero the $+q$ is closer and wins (net field to the right, toward $+4q$); right of it the $+4q$ wins (net to the left). Outside the pair both fields point the same way, so there is no zero there at all.',
    ],
  },
  lineField: {
    title: 'Why a line\u2019s field falls as $1/r$, not $1/r^2$',
    figure(s) {
      s.circle(230, 330, 80, { color: C.muted, width: 2.5, dash: '9 7' });
      s.circle(230, 330, 160, { color: C.muted, width: 2.5, dash: '9 7' });
      pointCharge(s, 230, 330, 1, { visible: true });
      s.tex('\\text{point: spheres}', { x: 230, y: 90, size: 32 });
      s.tex('\\propto r^2 \\Rightarrow 1/r^2', { x: 230, y: 140, size: 32, color: C.orange });
      const x = 690;
      s.line(x, 210, x, 560, { color: C.red, width: 6 });
      for (const r of [70, 140]) {
        ellipse(s, x, 270, r, r * 0.28, { color: C.muted, width: 2.5, dash: '9 7' });
        ellipse(s, x, 500, r, r * 0.28, { color: C.muted, width: 2.5, dash: '9 7' });
        s.line(x - r, 270, x - r, 500, { color: C.muted, width: 2.5, dash: '9 7' });
        s.line(x + r, 270, x + r, 500, { color: C.muted, width: 2.5, dash: '9 7' });
      }
      s.tex('\\text{line: cylinders}', { x, y: 90, size: 32 });
      s.tex('2\\pi r L \\propto r \\Rightarrow 1/r', { x, y: 140, size: 32, color: C.orange });
    },
    body: [
      '**The same spreading picture as Coulomb\u2019s law.** A point charge\u2019s field spreads out over spheres, whose area grows as $r^2$: hence $1/r^2$.',
      '**A long line can only spread sideways.** By symmetry its field points straight out from the line, so it spreads over cylinders around the line. A cylinder of length $L$ and radius $r$ has side area $2\\pi rL$, which grows only as $r$.',
      '**Twice as far, twice the area, half the field:** $E \\propto 1/r$. The exact result, $E = 2k\\lambda/r$ ($\\lambda$ = charge per meter), comes out in two lines with Gauss\u2019s law in the next lecture.',
      '**"Long" matters.** This holds while you are close compared to the line\u2019s length. Far from a short rod, it looks like a point and falls as $1/r^2$ again.',
    ],
  },
  sheet: {
    title: 'Why a sheet\u2019s field does not weaken with distance',
    figure(s) {
      const y = 430;
      const P = [480, 220];
      s.line(70, y, 890, y, { color: C.red, width: 6 });
      for (let x = 110; x <= 850; x += 80) s.tex('+', { x, y: y + 34, size: 30, color: C.red });
      for (const px of [200, 480, 760]) {
        s.line(px, y, P[0], P[1], { color: C.muted, width: 2, dash: '8 6' });
        s.dot(px, y, { r: 8, color: C.red });
        const dx = P[0] - px;
        const dy = P[1] - y;
        const m = Math.hypot(dx, dy);
        vector(s, P[0], P[1], P[0] + (dx / m) * 110, P[1] + (dy / m) * 110, { kind: 'E', label: false, visible: true });
      }
      s.dot(P[0], P[1], { r: 8, color: C.ink });
      s.tex('P', { x: P[0] - 34, y: P[1] + 14, size: 34 });
      s.tex('\\text{sideways parts cancel in pairs; the up-parts add}', { x: 480, y: 50, size: 30, color: C.muted });
      s.tex('E = \\dfrac{\\sigma}{2\\varepsilon_0}\\ \\text{at any height}', { x: 480, y: 535, size: 32, color: C.orange });
    },
    body: [
      '**Chop the sheet into small patches.** Each patch acts like a point charge: at P its field points away from the patch and falls as $1/r^2$.',
      '**Pairs cancel sideways.** The patch straight below P pushes straight up. A patch off to the left pushes up and to the right; its mirror patch on the right pushes up and to the left. Their sideways parts cancel, so only the up-parts count.',
      '**Backing away: two effects.** Move P higher and every patch is farther, so each push is weaker. But the patches over a wider area now point more upward and less sideways, so more of the sheet pushes usefully. For a sheet that goes on and on, the two effects cancel exactly: $E = \\sigma/(2\\varepsilon_0)$ at every height ($\\sigma$ = charge per square meter).',
      '**"Large" matters.** Real sheets end. This holds while you are close compared to the sheet\u2019s size; far away a finite sheet looks like a point charge and falls as $1/r^2$. Gauss\u2019s law, next lecture, gives $\\sigma/(2\\varepsilon_0)$ in two lines.',
    ],
  },
  plates: {
    title: 'Why the plates\u2019 fields add inside and cancel outside',
    figure(s) {
      s.rect(372, 120, 16, 320, { color: C.red, width: 3, fill: C.red });
      s.rect(572, 120, 16, 320, { color: C.blue, width: 3, fill: C.blue });
      s.tex('+\\sigma', { x: 380, y: 475, size: 32, color: C.red });
      s.tex('-\\sigma', { x: 580, y: 475, size: 32, color: C.blue });
      const arrow = (x1, x2, y, color) => s.arrow(x1, y, x2, y, { color, width: 4 });
      // from +σ: away from it on both sides; from −σ: toward it on both sides
      arrow(250, 160, 200, C.red); arrow(440, 520, 200, C.red); arrow(720, 810, 200, C.red);
      arrow(160, 250, 280, C.blue); arrow(440, 520, 280, C.blue); arrow(810, 720, 280, C.blue);
      s.tex('0', { x: 205, y: 375, size: 38 });
      s.arrow(420, 375, 540, 375, { color: C.orange, width: 6 });
      s.tex('0', { x: 765, y: 375, size: 38 });
      s.tex('\\col{red}{\\text{from } +\\sigma}\\qquad \\col{blue}{\\text{from } -\\sigma}\\qquad \\text{each } \\dfrac{\\sigma}{2\\varepsilon_0}', { x: 480, y: 60, size: 30 });
      s.tex('\\text{inside: } \\dfrac{\\sigma}{2\\varepsilon_0} + \\dfrac{\\sigma}{2\\varepsilon_0} = \\dfrac{\\sigma}{\\varepsilon_0}', { x: 480, y: 540, size: 30, color: C.orange });
    },
    body: [
      '**Each plate is a sheet**, with a field of size $\\sigma/(2\\varepsilon_0)$ on both of its sides. The $+\\sigma$ plate\u2019s field points **away** from it on both sides (red); the $-\\sigma$ plate\u2019s points **toward** it on both sides (blue).',
      '**Between the plates** both point the same way, from $+$ toward $-$. They add: $\\sigma/(2\\varepsilon_0) + \\sigma/(2\\varepsilon_0) = \\sigma/\\varepsilon_0$.',
      '**Outside, on either side,** one points left and the other right, with the same size. They cancel: zero.',
      '**Uniform inside.** Each sheet\u2019s field is the same at every distance, so their sum is the same everywhere between the plates: one constant arrow. That constant field is why a charge between plates moves like a thrown ball.',
    ],
  },
  plateNumbers: {
    title: 'Where the numbers between the plates come from',
    figure(s) {
      s.rect(220, 80, 400, 14, { color: C.red, width: 3, fill: C.red });
      s.rect(220, 250, 400, 14, { color: C.blue, width: 3, fill: C.blue });
      s.tex('+', { x: 190, y: 87, size: 34, color: C.red });
      s.tex('-', { x: 190, y: 257, size: 34, color: C.blue });
      pointCharge(s, 130, 172, -1, { r: 12, visible: true });
      vector(s, 146, 172, 216, 172, { kind: 'v', label: 'v_0', visible: true });
      distance(s, 220, 295, 620, 295, { label: 'L = 5\\ \\text{cm}', visible: true });
      distance(s, 660, 94, 660, 250, { label: null, side: -1, visible: true });
      s.tex('d = 2\\ \\text{cm}', { x: 770, y: 172, size: 32, color: C.muted });
      s.tex(`E = \\dfrac{V}{d} = \\dfrac{300\\ \\text{V}}{0.02\\ \\text{m}} = ${fx(DEF.E, 0)}\\ \\text{V/m}`, { x: 480, y: 415, size: 32, color: C.orange });
      s.tex(`t = \\dfrac{L}{v_0} = \\dfrac{0.05\\ \\text{m}}{2.5\\times 10^{7}\\ \\text{m/s}} = ${fx(DEF.t * 1e9, 1)}\\ \\text{ns}`, { x: 480, y: 515, size: 30 });
    },
    body: [
      `**The field: voltage over gap.** Between parallel plates the field is uniform, and its size is the voltage across them divided by their separation, $E = V/d$. (Why: a volt is a joule per coulomb, and in a uniform field the energy per coulomb gained across the gap is $E \\times d$; the Electric potential lecture shows it properly.) Here $E = 300\\ \\text{V}/0.02\\ \\text{m} = ${fx(DEF.E, 0)}\\ \\text{V/m}$, which is also $${fx(DEF.E, 0)}\\ \\text{N/C}$.`,
      `**The time: no force along the plates.** The force is across the plates only, so the electron keeps its entry speed $v_0 = 2.5\\times 10^{7}\\ \\text{m/s}$ along them. It is inside for $t = L/v_0 = 0.05/(2.5\\times 10^{7}) = ${sci(DEF.t, 1)}\\ \\text{s}$, about $${fx(DEF.t * 1e9, 1)}$ ns.`,
      `**The acceleration across.** Force $F = eE = (1.602\\times 10^{-19}\\ \\text{C})(${fx(DEF.E, 0)}\\ \\text{N/C}) = ${sci(DEF_F, 2)}\\ \\text{N}$, so $a = F/m_e = ${sci(DEF_F, 2)}/(9.109\\times 10^{-31}) = ${sci(DEF.a, 2)}\\ \\text{m/s}^2$.`,
      `**Against gravity:** $a/g = ${sci(DEF.a, 2)}/9.8 \\approx ${sci(DEF.a / G_EARTH, 1)}$. The electric force is about $10^{14}$ times the electron\u2019s weight, so gravity can be ignored.`,
      `**The sideways drift** while inside: $y = \\tfrac12 a t^2 = \\tfrac12(${sci(DEF.a, 2)})(${sci(DEF.t, 1)})^2 = ${fx(DEF.y * 1000, 2)}\\ \\text{mm}$ toward the $+$ plate, less than the $${fx(PL.d * 500, 0)}$ mm to it, so the electron gets out.`,
    ],
  },
};

// ---------------------------------------------------------------- lecture

export default {
  id: 'field',
  title: 'The electric field',
  goals: [
    'Define the electric field as force per coulomb, and use $\\vec F = q\\vec E$ for either sign of charge.',
    'Compute the field of a point charge, $E = k|q|/r^2$, and its direction.',
    'Add fields as vectors, as for a dipole, and read and draw field lines.',
    'Locate the point where the field of two charges vanishes.',
    'Treat a charge in a uniform field as projectile motion and compute its deflection.',
  ],
  beats: [
    // ------------------------------------------------ field as force per coulomb
    {
      id: 'two-steps',
      title: 'Splitting Coulomb\u2019s law',
      scene(s) {
        const src = pointCharge(s, 220, 300, 2, { label: '+Q', labelAt: 'left' });
        const lines = fieldLines(s, [{ x: 220, y: 300, q: 2 }], { perUnit: 4 });
        const test = pointCharge(s, 640, 300, 0.5, { label: 'q_0', labelAt: 'below' });
        const E = vector(s, 670, 300, 800, 300, { kind: 'E' });
        const law = s.tex('\\vec E = \\dfrac{\\vec F}{q_0}', { x: 480, y: 120, size: 44, color: C.orange, visible: false });
        return { src, lines, test, E, law };
      },
      steps: [
        {
          say: 'Coulomb\'s law gives the force between two charges that both exist. The electric field splits that into two steps.',
          do: (s, o) => o.src.fadeIn(),
        },
        {
          say: 'First, a charge, or a whole arrangement of charges, sets up a field in the space around it.',
          do: (s, o) => o.lines.fadeIn(),
        },
        {
          say: 'Second, any other charge placed in that space feels a force from the field, right at the spot where it sits.',
          do: async (s, o) => {
            await o.test.fadeIn();
            await o.E.draw();
          },
        },
        {
          say: 'The field is an arrow at every point: the force a charge would feel there, per coulomb.',
          do: (s, o) => o.law.write(),
          more: WHY.whyField,
        },
      ],
    },
    {
      id: 'gravity-analogy',
      title: 'Same move as gravity',
      scene(s) {
        const row = (t, y, color = C.ink) => s.tex(t, { x: 480, y, size: 38, color, visible: false });
        const g1 = row(`\\vec g = ${G_EARTH}\\ \\text{N/kg}\\ \\downarrow\\qquad F = mg = ${fx(BALL_W, 1)}\\ \\text{N}`, 120);
        const law = row('\\vec E = \\dfrac{\\vec F}{q_0}\\qquad \\vec F = q\\vec E', 250, C.orange);
        const units = row('[E] = \\text{N/C} = \\text{V/m}', 360, C.muted);
        const neg = row('q < 0:\\ \\vec F \\text{ opposite to } \\vec E', 470, C.blue);
        return { g1, law, units, neg };
      },
      steps: [
        {
          say: 'It\'s the same move you made with gravity. Instead of saying the Earth pulls this two kilogram ball with nineteen point six newtons, you say near the Earth, g is nine point eight newtons per kilogram, pointing down.',
          do: (s, o) => o.g1.write(),
        },
        {
          say: 'In symbols: the field E is the force F on a small test charge, divided by that charge, q naught. Turn it around, and a charge q in a field feels a force q times E.',
          do: (s, o) => o.law.write(),
        },
        { say: 'Field is measured in newtons per coulomb, which, once you meet voltage, turns out to be the same as volts per meter.', do: (s, o) => o.units.fadeIn(), more: WHY.units },
        {
          say: 'One difference from gravity: charge has a sign. So a negative charge feels a force opposite to the field.',
          do: (s, o) => o.neg.write(),
        },
      ],
    },
    {
      id: 'test-charge',
      kind: 'try',
      title: 'Double the test charge',
      say: 'Check the definition.',
      prompt: 'A test charge $q_0$ at point P feels a force $\\vec F$. You replace it with $2q_0$ at the same spot. What happens to the **field** at P?',
      answer: { type: 'choice', value: 'same' },
      choices: [
        { id: 'double', label: 'It doubles', why: 'The **force** doubles, but the field is force per coulomb: $2F/2q_0$ is the same.' },
        { id: 'half', label: 'It halves', why: 'Dividing a doubled force by a doubled charge gives the same ratio, not half.' },
        { id: 'same', label: 'It stays the same', why: 'Right: the field belongs to the source charges. The test charge only reads it.' },
        { id: 'zero', label: 'It drops to zero, since the test charge cancels it', why: 'A small test charge does not cancel the source\'s field at its own location; the field at P comes from the other charges.' },
      ],
      hint: 'The field is defined as force divided by test charge.',
      solution: [
        'Definition: $\\vec E = \\vec F/q_0$, the force per coulomb at P.',
        'The force on a test charge is proportional to it ($F = k|Q|q_0/r^2$ for each source charge $Q$), so doubling $q_0$ doubles $\\vec F$, and $2\\vec F/2q_0 = \\vec F/q_0$.',
        'So $\\vec E$ is unchanged: it is set by the source charges and their distances, and the test charge only reads it.',
      ],
    },
    // ------------------------------------------------ point charge
    {
      id: 'point-field',
      title: 'Field of a point charge',
      scene(s) {
        const q = pointCharge(s, 200, 300, 1, { label: '+q', labelAt: 'above' });
        const near = vector(s, 360, 300, 540, 300, { kind: 'E', label: 'E' });
        const far = vector(s, 680, 300, 725, 300, { kind: 'E', label: 'E/4', gap: 34 });
        const d1 = distance(s, 200, 350, 360, 350, { label: 'r' });
        const d2 = distance(s, 200, 420, 680, 420, { label: '2r' });
        const law = s.tex('E = \\dfrac{k|q|}{r^2}', { x: 480, y: 110, size: 54, color: C.orange, visible: false });
        const nums = s.tex(`2\\ \\text{nC},\\ 3\\ \\text{cm}:\\ E = ${fx(PT_E / 1000, 1)}\\ \\text{kN/C};\\quad 6\\ \\text{cm}:\\ ${fx(PT_E2 / 1000, 1)}\\ \\text{kN/C}`, { x: 480, y: 530, size: 30, visible: false });
        const neg = pointCharge(s, 200, 300, -1, { label: '-q', labelAt: 'above' });
        return { q, near, far, d1, d2, law, nums, neg };
      },
      steps: [
        {
          say: 'For a single point charge, the field comes straight from Coulomb\'s law: just drop the second charge. $E = k|q|/r^2${E equals k times the size of q, over r squared}.',
          do: async (s, o) => {
            await o.q.fadeIn();
            await o.law.write();
          },
          more: WHY.dropCharge,
        },
        {
          say: 'So the field grows with the source charge, and falls off as one over r squared. Twice as far, a quarter as strong.',
          do: async (s, o) => {
            await s.all(o.near.draw(), o.d1.fadeIn());
            await s.all(o.far.draw(), o.d2.fadeIn());
          },
        },
        {
          say: 'A two nanocoulomb charge makes twenty kilonewtons per coulomb at three centimeters, and only a quarter of that at six.',
          do: (s, o) => o.nums.fadeIn(),
        },
        {
          say: 'And the direction is the way a positive test charge would be pushed: away from a positive charge, and toward a negative one.',
          do: async (s, o) => {
            await o.q.fadeOut();
            await o.neg.fadeIn();
            await s.all(o.near.pointTo(540, 300, 360, 300), o.far.pointTo(725, 300, 680, 300));
          },
          more: WHY.direction,
        },
      ],
    },
    {
      id: 'triple-distance',
      kind: 'try',
      title: 'Three times as far',
      say: 'Try the inverse square.',
      prompt: `A point charge makes a field of $${E2}\\ \\text{N/C}$ at $2\\ \\text{m}$. What is the field strength at $6\\ \\text{m}$, **in N/C**?`,
      answer: { type: 'number', value: E6, tol: 0.5 },
      hint: 'Going from 2 m to 6 m multiplies $r$ by 3. How does $E$ depend on $r$?',
      solution: [
        'Law: a point charge\u2019s field is $E = k|q|/r^2$; the charge is the same, so only $r^2$ changes and $E_{\\text{new}}/E = r^2/r_{\\text{new}}^2$.',
        'Going from 2 m to 6 m multiplies $r$ by $3$.',
        `So $E$ is divided by $3^2 = ${fx(R2OVER6, 0)}$: $${E2}/${fx(R2OVER6, 0)} = ${fx(E6, 0)}\\ \\text{N/C}$.`,
        `Check: $E r^2$ must stay the same: $${E2}\\times 2^2 = ${fx(E6, 0)}\\times 6^2 = ${fx(E2 * 4, 0)}\\ \\text{N·m}^2/\\text{C}$.`,
      ],
    },
    {
      id: 'point-workout',
      kind: 'workout',
      title: 'Field of a small charge',
      say: 'Now compute a field in SI units, every line.',
      ...pointItem({ qn: 5, rcm: 4 }),
      rubric: ['Converted nanocoulombs and centimeters to SI.', 'Squared the distance.', 'Applied $E = k|q|/r^2$ and converted to kN/C.'],
      generate(rand) {
        return pointItem({ qn: rand.int(1, 9), rcm: rand.pick([2, 3, 4, 5, 6, 8, 10]) });
      },
    },
    // ------------------------------------------------ superposition: the dipole
    {
      id: 'dipole-build',
      title: 'Building a dipole field',
      scene(s) {
        const lone = fieldLines(s, [DIP[0]], { perUnit: 8 });
        const both = fieldLines(s, DIP, { perUnit: 8 });
        const qa = pointCharge(s, DIP[0].x, DIP[0].y, 1, { label: '+q', labelAt: 'left' });
        const qb = pointCharge(s, DIP[1].x, DIP[1].y, -1, { label: '-q', labelAt: 'right' });
        const p = s.dot(DP.x, DP.y, { r: 8, color: C.ink, visible: false });
        const pl = s.tex('P', { x: DP.x - 28, y: DP.y + 28, size: 34, visible: false });
        const e1 = vector(s, DP.x, DP.y, DP.x + E1P[0], DP.y + E1P[1], { kind: 'E', label: '\\vec E_1' });
        const e2 = vector(s, DP.x + E1P[0], DP.y + E1P[1], DP.x + E1P[0] + E2P[0], DP.y + E1P[1] + E2P[1], { kind: 'E', label: '\\vec E_2' });
        const net = vector(s, DP.x, DP.y, DP.x + E1P[0] + E2P[0], DP.y + E1P[1] + E2P[1], { kind: 'F', label: false });
        const sum = s.tex('\\vec E = \\vec E_1 + \\vec E_2', { x: 480, y: 60, size: 40, visible: false });
        return { lone, both, qa, qb, p, pl, e1, e2, net, sum };
      },
      steps: [
        {
          say: 'Start with a lone positive charge. Its field lines point straight out, in every direction. Those lines spread over bigger and bigger spheres, so their density, which is the field strength, falls off as one over r squared.',
          do: async (s, o) => {
            await o.qa.fadeIn();
            await o.lone.fadeIn();
          },
          more: WHY.density,
        },
        {
          say: 'With several charges, each one makes its own field, and the fields add as vectors. Add an equal negative charge: the lines now start on the plus charge and end on the minus.',
          do: async (s, o) => {
            await o.qb.fadeIn();
            await s.all(o.lone.fadeOut(), o.both.fadeIn());
          },
        },
        {
          say: 'Here\'s superposition at P. E one points away from the positive charge, and E two points toward the negative charge. Place them head to tail, and they add up to the net field.',
          do: async (s, o) => {
            await s.all(o.p.fadeIn(), o.pl.fadeIn());
            await o.e1.draw();
            await o.e2.draw();
            await o.net.draw();
            await o.sum.write();
          },
        },
        {
          say: 'On the midline, the two pieces are mirror images. Their up and down parts cancel, so the net field points parallel to the axis, from plus toward minus.',
          do: (s, o) => s.all(o.e1.fadeOut(), o.e2.fadeOut()),
          more: WHY.dipoleMid,
        },
      ],
    },
    {
      id: 'dipole-direction',
      kind: 'try',
      title: 'Field above a dipole',
      say: 'Pick the direction of the field at P.',
      prompt: 'Point P sits above the midpoint between $+q$ and $-q$. Which way does the electric field at P point?',
      figure: dipoleFigure,
      answer: { type: 'choice', value: DIP_DIR },
      choices: [
        { id: 'up', label: 'Straight up, away from both charges', why: 'Only the $+q$ pushes up; the $-q$ pulls down by the same amount, so the vertical parts cancel.' },
        { id: 'left', label: 'Left, toward $+q$', why: 'The field points away from positive charges, never toward them.' },
        { id: 'right', label: 'Right, parallel to the axis from $+$ toward $-$', why: 'Right: $\\vec E_1$ is up-right, $\\vec E_2$ is down-right, equal in size; the vertical parts cancel and the rightward parts add.' },
        { id: 'down', label: 'Straight down, toward the axis', why: 'The down part from $-q$ is cancelled by the up part from $+q$.' },
      ],
      hint: 'Draw $\\vec E_1$ away from $+q$ and $\\vec E_2$ toward $-q$. P is equally far from both.',
      solution: [
        '$\\vec E_1$ points away from $+q$: up and to the right. $\\vec E_2$ points toward $-q$: down and to the right.',
        'P is equally far from both, so they are the same size: the up and down parts cancel, the rights add.',
        'Net: parallel to the axis, from $+$ toward $-$.',
      ],
    },
    {
      id: 'line-rules',
      title: 'Rules for field lines',
      scene(s) {
        const lines = fieldLines(s, SAME, { perUnit: 10 });
        const qs = SAME.map((c) => pointCharge(s, c.x, c.y, 1));
        const zero = s.group(
          s.rect(425, 278, 110, 44, { color: C.bg, width: 0, fill: C.bg, visible: false }),
          s.tex('E = 0', { x: 480, y: 300, size: 34, color: C.ink, visible: false }),
        );
        const rules = s.group(
          s.rect(190, 452, 580, 120, { color: C.bg, width: 0, fill: C.bg, visible: false }),
          s.tex('\\text{start on } +,\\ \\text{end on } -\\qquad N \\propto q', { x: 480, y: 480, size: 30, visible: false }),
          s.tex('\\text{dense} = \\text{strong}\\qquad \\text{never cross}', { x: 480, y: 535, size: 30, visible: false }),
        );
        return { lines, qs, zero, rules };
      },
      steps: [
        {
          say: 'Now make both charges positive. The lines push away from each other, and none of them end between the charges.',
          do: async (s, o) => {
            await s.all(...o.qs.map((q) => q.fadeIn()));
            await o.lines.fadeIn();
          },
        },
        {
          say: 'At the midpoint, the two fields are equal and opposite, so the field is zero there. Field lines never cross; where they would, the field is zero.',
          do: (s, o) => o.zero.fadeIn(),
        },
        {
          say: 'So, the rules for field lines. They start on positive charges and end on negative ones, or run off to infinity. The number of lines leaving a charge is proportional to its charge. Where the lines are dense, the field is strong.',
          do: (s, o) => o.rules.fadeIn(),
        },
        { say: 'The field at any point is tangent to the line through it. And lines never cross, because the field has only one direction at each point.' },
      ],
    },
    {
      id: 'lines-cross',
      kind: 'try',
      title: 'Crossing lines?',
      say: 'Field lines, one more time.',
      prompt: 'A student sketches two field lines crossing at a point X, well away from any charge. What is wrong?',
      answer: { type: 'choice', value: 'one-dir' },
      choices: [
        { id: 'one-dir', label: 'The field has one direction at X, so only one line can pass through it', why: 'Right: a crossing would give two directions for the same field arrow.' },
        { id: 'strong', label: 'Nothing: crossing just means the field is very strong at X', why: 'Strength shows as line density, not crossings; two tangents at one point would mean two directions.' },
        { id: 'charge', label: 'Nothing: lines may cross where a charge is hidden', why: 'X is away from any charge, and even at a charge lines start or end rather than cross.' },
        { id: 'zero', label: 'Crossing lines mean E points along both, so E is doubled', why: 'Vectors at one point add to a single vector; the line follows that one sum.' },
      ],
      hint: 'A field line is tangent to $\\vec E$ at each of its points.',
      solution: [
        'A field line is drawn so that at every point it is tangent to $\\vec E$ there.',
        'At X the fields of all the charges add (superposition) to **one** vector with one direction, so exactly one line can pass through X. Two crossing lines would claim two directions at once.',
        'The only places lines seem to meet are points where $\\vec E = 0$ (no direction at all), like the midpoint of two equal charges.',
      ],
    },
    {
      id: 'mistake',
      title: 'A classic mistake',
      scene(s) {
        const E = vector(s, 280, 220, 680, 220, { kind: 'E' });
        const p = pointCharge(s, 280, 360, 1, { label: '+' , labelAt: 'below' });
        const fp = vector(s, 320, 360, 420, 360, { kind: 'F' });
        const e = pointCharge(s, 680, 360, -1, { label: 'e^-', labelAt: 'below' });
        const fe = vector(s, 640, 360, 540, 360, { kind: 'F' });
        const note = s.tex('\\text{field: the source}\\qquad \\text{force } q\\vec E:\\ \\text{the pair}', { x: 480, y: 510, size: 32, color: C.muted, visible: false });
        return { E, p, fp, e, fe, note };
      },
      steps: [
        {
          say: 'A classic mistake: the field arrow tells you the force on a positive charge.',
          do: async (s, o) => {
            await o.E.draw();
            await o.p.fadeIn();
            await o.fp.draw();
          },
        },
        {
          say: 'An electron at the same point gets pushed the opposite way.',
          do: async (s, o) => {
            await o.e.fadeIn();
            await o.fe.draw();
          },
        },
        {
          say: 'And the field at a point doesn\'t depend on whether anything is sitting there. The field belongs to the source charges; the force, q E, belongs to the pair.',
          do: (s, o) => o.note.fadeIn(),
        },
      ],
    },
    {
      id: 'force-blanks',
      kind: 'blanks',
      title: 'Force from a field',
      say: 'Fill in the forces from one field.',
      prompt: `A uniform field of $${FB.E}\\ \\text{N/C}$ points to the right. Fill in the force on each charge, in newtons (negative means to the left).`,
      lines: [
        [{ tex: `F = qE = (3\\times 10^{-6})(${FB.E}) = \\blank{a}\\ \\text{N}`, blanks: { a: { answer: { type: 'number', value: FB_F, tol: Math.abs(FB_F) * 0.01 }, hint: 'Multiply the charge in coulombs by the field in N/C.' } } }],
        [{ tex: `F_e = (-1.602\\times 10^{-19})(${FB.E}) = \\blank{b}\\times 10^{-16}\\ \\text{N}`, blanks: { b: { answer: { type: 'number', value: FB_FE * 1e16, tol: Math.abs(FB_FE * 1e16) * 0.01 }, hint: 'Keep the sign: an electron\u2019s charge is negative. Then write the result as a number times $10^{-16}$.' } } }],
      ],
      solution: [
        '$\\vec F = q\\vec E$ for any charge in a field, with the sign of $q$ kept: a positive result means along $\\vec E$ (right), a negative one against it (left).',
        `$3\\ \\mu\\text{C}$: $F = (3\\times 10^{-6}\\ \\text{C})(${FB.E}\\ \\text{N/C}) = ${fx(FB_F, 3)}\\ \\text{N}$, to the right.`,
        `Electron: $F_e = (-1.602\\times 10^{-19}\\ \\text{C})(${FB.E}\\ \\text{N/C}) = ${fx(FB_FE * 1e16, 3)}\\times 10^{-16}\\ \\text{N}$: negative, so to the left, against the field.`,
        'Check: units $\\text{C}\\cdot\\text{N/C} = \\text{N}$. The same field pushes the two charges opposite ways because their signs differ.',
      ],
    },
    // ------------------------------------------------ zero-field point
    {
      id: 'zero-scene',
      title: 'Where the field vanishes',
      scene(s) {
        const a = pointCharge(s, 120, 300, 1, { label: '+q' });
        const b = pointCharge(s, 840, 300, 4, { label: '+4q' });
        const mark = s.dot(120 + ZERO_X * 720, 300, { r: 9, color: C.ink, visible: false });
        const eqn = s.tex('\\dfrac{kq}{x^2} = \\dfrac{k(4q)}{(d - x)^2}\\ \\Rightarrow\\ d - x = 2x\\ \\Rightarrow\\ x = \\dfrac{d}{3}', { x: 480, y: 470, size: 36, visible: false });
        const ea = vector(s, 360, 230, 450, 230, { kind: 'E', label: false });
        const eb = vector(s, 360, 250, 270, 250, { kind: 'E', label: false });
        return { a, b, mark, eqn, ea, eb };
      },
      steps: [
        {
          say: 'Two positive charges, plus q and plus four q. Between them, each field points away from its own charge, so the two can cancel.',
          do: async (s, o) => {
            await s.all(o.a.fadeIn(), o.b.fadeIn());
            await s.all(o.ea.draw(), o.eb.draw());
          },
        },
        {
          say: 'Set the two sizes equal, and k and q cancel. Take the square root of both sides: d minus x equals two x, so x is d over three. The zero sits a third of the way from the smaller charge.',
          do: async (s, o) => {
            await o.eqn.write();
            await o.mark.fadeIn();
          },
          more: WHY.zeroAlgebra,
        },
        { say: 'The weaker charge has to be nearer, to keep up with the stronger one.' },
      ],
    },
    {
      id: 'zero-point',
      kind: 'try',
      title: 'Find the zero',
      say: 'Pick the point where the field is zero.',
      prompt: 'Charges $+q$ and $+4q$ sit on a line. Which marked point has **zero** electric field?',
      figure: zeroFigure,
      answer: { type: 'choice', value: ZERO_ID },
      choices: [
        { id: 'z0', label: 'A (one fifth of the way from $+q$)', why: 'Too close to $+q$: there its field beats the $+4q$, so E points toward $+4q$.' },
        { id: 'z1', label: 'B (one third of the way from $+q$)', why: 'Right: $kq/x^2 = 4kq/(d-x)^2$ gives $d - x = 2x$, $x = d/3$.' },
        { id: 'z2', label: 'C (the midpoint)', why: 'The trap: at equal distances the $+4q$ wins by a factor of 4.' },
        { id: 'z3', label: 'D (two thirds of the way)', why: 'Closer to the bigger charge makes it win by even more.' },
        { id: 'z4', label: 'E (four fifths of the way)', why: 'Right next to $+4q$, its field dominates completely.' },
      ],
      hint: 'The zero must be closer to the smaller charge. Set $kq/x^2 = k(4q)/(d-x)^2$ and take square roots.',
      solution: [
        'Between two positive charges each field points away from its own charge, so the two point opposite ways and can cancel. (Outside the pair they point the same way and cannot.)',
        'Let $x$ be the distance from $+q$. Equal sizes: $\\dfrac{kq}{x^2} = \\dfrac{k(4q)}{(d-x)^2}$.',
        `Square roots: $\\dfrac{1}{x} = \\dfrac{2}{d-x}$, so $d - x = 2x$ and $x = d/3 = ${fx(ZERO_X, 3)}\\,d$: point B.`,
        'Check: B is closer to the smaller charge, as it must be: $+q$ is weaker, so it needs to be nearer to match the $+4q$. At the midpoint C the $+4q$ still wins by a factor of 4.',
      ],
    },
    {
      id: 'lab-zero',
      kind: 'lab',
      title: 'Lab: where does the field vanish?',
      say: 'In the lab, find the zero between two unequal charges.',
      tool: 'charges',
      prompt: 'The lab\u2019s **point-charge calculator** adds up $k q\\,\\hat r / r^2$ from every charge at the probe $P$ and draws the field lines. Between *equal* charges the field vanishes at the midpoint; with unequal charges the zero moves.',
      hide: ['presets', 'notes', 'unit', 'equip'],
      example: {
        values: { charges: '4, -2, 0; 4, 2, 0', unit: 'nC', px: 0, py: 0, q0: '1', lines: true, equip: false, arrows: false, probeE: true },
        steps: [
          { note: 'Two $+4$ nC charges $4$ m apart, with $P$ midway. Their fields there are equal and opposite, so $\\vec E = 0$ (the row $\\vec E(P)$ reads $\\langle 0, 0\\rangle$). The field lines bend away from this point; none runs through it.' },
          { note: `Move $P$ up to $(0,\\ 1.5)$: each charge is now $2.5$ m away, the sideways parts cancel and the upward parts add, so $\\vec E$ points straight up, about $${fx(LAB_UP, 2)}$ N/C. Superposition is vector addition.`, values: { py: 1.5 } },
        ],
      },
      task: {
        prompt: 'Now the right charge is only $+1$ nC. **Move $P$ to the point between the charges where $\\vec E = 0$.** Watch $|\\vec E|$ in the results and which way the arrow at $P$ points.',
        start: { values: { charges: '4, -2, 0; 1, 2, 0', px: 0, py: 0 } },
        check(snap, h) {
          const r = snap.results;
          if (r.error) return r.error;
          const c = r.charges ?? [];
          const same = c.length === 2 && [[4, -2, 0], [1, 2, 0]].every((want, i) => want.every((v, j) => h.near(c[i][j], v)));
          if (!same) return 'Keep the charges as they are ($+4$ nC at $x = -2$, $+1$ nC at $x = 2$) and move only $P$.';
          if (typeof r.E !== 'number') return 'Move $P$ off the charge.';
          const [x, y] = r.probe;
          if (r.E < 0.5 && Math.abs(x) < 2 && Math.abs(y) < 0.5) return true;
          if (Math.abs(y) > 0.05) return `$|\\vec E| = ${r.E.toFixed(2)}$ N/C. Off the line through the charges their fields are not opposite, so they cannot cancel: bring $P$ back to $y = 0$.`;
          return `$|\\vec E| = ${r.E.toFixed(2)}$ N/C, pointing ${r.Ex > 0 ? 'right: the $+4$ nC charge wins here, so move $P$ toward the $+1$ nC one' : 'left: the $+1$ nC charge wins here, so move $P$ toward the $+4$ nC one'}.`;
        },
        hint: 'Where the two fields cancel, $\\dfrac{k \\cdot 4}{(x+2)^2} = \\dfrac{k \\cdot 1}{(2-x)^2}$. Take the square root of both sides.',
        solution: { values: { px: +LAB_X.toFixed(3), py: 0 }, note: `$\\dfrac{2}{x+2} = \\dfrac{1}{2-x}$ gives $x = 2/3 \\approx ${fx(LAB_X, 2)}$ m. $P$ is then twice as far from the $+4$ nC charge as from the $+1$ nC one, because $\\sqrt 4 = 2$.` },
        success: '**$\\vec E = 0$ near $x = 2/3$ m**, closer to the smaller charge: the field falls off as $1/r^2$, so the weaker charge has to be nearer to keep up.',
      },
    },
    // ------------------------------------------------ uniform fields and deflection
    {
      id: 'continuous',
      title: 'Lines, sheets and plates',
      scene(s) {
        const row = (t, y, color = C.ink) => s.tex(t, { x: 480, y, size: 38, color, visible: false });
        const line = row('\\text{line: } E = \\dfrac{2k\\lambda}{r}\\ \\ (\\propto 1/r)', 110);
        const sheet = row('\\text{sheet: } E = \\dfrac{\\sigma}{2\\varepsilon_0}\\ \\ (\\text{same at every distance})', 230);
        const pl = row('\\text{plates: } E = \\dfrac{\\sigma}{\\varepsilon_0}\\ \\ (\\text{uniform}, + \\to -)', 350, C.orange);
        const sup = row('\\text{all from } \\vec E = \\textstyle\\sum \\vec E_i', 480, C.muted);
        return { line, sheet, pl, sup };
      },
      steps: [
        {
          say: 'Real objects carry charge spread over lines, surfaces, and volumes. The recipe is still superposition: chop the object into little pieces, treat each one as a point charge, and add up the field of every piece.',
          do: (s, o) => o.sup.fadeIn(),
        },
        {
          say: 'Next to a long line of charge, the field points straight out from the line and falls off as one over r, more slowly than for a point charge, because it can only spread out sideways, over cylinders instead of spheres.',
          do: (s, o) => o.line.write(),
          more: WHY.lineField,
        },
        {
          say: 'Next to a large flat sheet, the field is the same at every distance: sigma over two epsilon naught, where sigma is the charge per area. Backing away weakens each piece\'s push, but more of the sheet ends up pushing straight out, and the two effects cancel.',
          do: (s, o) => o.sheet.write(),
          more: WHY.sheet,
        },
        {
          say: 'And between two oppositely charged parallel plates, the sheets\' fields add up inside and cancel outside. So between the plates the field is uniform: sigma over epsilon naught, pointing from plus to minus.',
          do: (s, o) => o.pl.write(),
          more: WHY.plates,
        },
      ],
    },
    {
      id: 'deflection',
      title: 'An electron through deflection plates',
      scene(s) {
        const pl = s.group(
          s.rect(220, 140, 400, 14, { color: C.red, width: 3, visible: false }),
          s.rect(220, 366, 400, 14, { color: C.blue, width: 3, visible: false }),
          s.tex('+', { x: 420, y: 110, size: 36, color: C.red, visible: false }),
          s.tex('-', { x: 420, y: 410, size: 36, color: C.blue, visible: false }),
          ...[300, 420, 540].map((x) => s.arrow(x, 175, x, 345, { color: C.orange, width: 3, visible: false })),
        );
        const pts = [];
        for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push([200 + 440 * u, 280 - 90 * u * u]); }
        pts.push([900, 280 - 90 - 2 * 90 * (260 / 440)]);
        const path = s.path('M' + pts.map((p) => p.join(' ')).join('L'), { color: C.green, width: 3, dash: true, visible: false });
        const e = pointCharge(s, 140, 280, -1, { r: 12 });
        const v = vector(s, 150, 280, 220, 280, { kind: 'v' });
        const f = vector(s, 360, 290, 360, 235, { kind: 'F' });
        const nums = s.tex(`300\\ \\text{V},\\ 2\\ \\text{cm}:\\ E = ${fx(DEF.E, 0)}\\ \\text{V/m},\\quad t = ${fx(DEF.t * 1e9, 1)}\\ \\text{ns}`, { x: 480, y: 470, size: 32, visible: false });
        const acc = s.tex(`a = ${sci(DEF.a, 2)}\\ \\text{m/s}^2 \\approx ${sci(DEF.a / G_EARTH, 1)}\\,g`, { x: 480, y: 535, size: 32, color: C.muted, visible: false });
        return { pl, path, e, v, f, nums, acc };
      },
      steps: [
        {
          say: 'The uniform field between plates is the workhorse of this course. A charge inside it feels a constant force, so it moves exactly like a ball thrown in Physics One.',
          do: async (s, o) => {
            await o.pl.fadeIn();
            await s.all(o.e.fadeIn(), o.v.draw());
          },
        },
        {
          say: 'Constant velocity across the field, constant acceleration along it. A parabola. For the electron, the force points against the field, toward the plus plate.',
          do: async (s, o) => {
            await o.f.draw();
            await o.path.draw({ duration: 2000 });
          },
        },
        {
          say: 'Here, an electron flies between plates five centimeters long and two centimeters apart. Between plates, the field is the voltage divided by the gap, so three hundred volts across two centimeters gives fifteen thousand volts per meter. The electron crosses in about two nanoseconds.',
          do: (s, o) => o.nums.fadeIn(),
          more: WHY.plateNumbers,
        },
        {
          say: 'The acceleration is around ten to the fifteen meters per second squared, so gravity is completely negligible for electrons and ions in any realistic field.',
          do: (s, o) => o.acc.fadeIn(),
        },
      ],
    },
    {
      id: 'electron-plates',
      kind: 'try',
      title: 'Path between the plates',
      say: 'Which way does the electron bend?',
      prompt: 'An electron enters horizontally between two horizontal plates; the top plate is $+$, the bottom is $-$, so $\\vec E$ points down. What path does it follow between the plates?',
      answer: { type: 'choice', value: 'up' },
      choices: [
        { id: 'down', label: 'A parabola curving down, along $\\vec E$', why: 'That is the path of a **positive** charge. The electron is negative, so $q\\vec E$ points up.' },
        { id: 'up', label: 'A parabola curving up, toward the $+$ plate', why: 'Right: the force is constant and opposite to $\\vec E$, so it is projectile motion turned sideways.' },
        { id: 'straight', label: 'A straight line: the field is uniform, so nothing changes', why: 'A uniform field still exerts a constant force, which accelerates the electron sideways.' },
        { id: 'circle', label: 'A circular arc, like a ball on a string', why: 'A circle needs a force that keeps turning toward a center; this force always points the same way.' },
      ],
      hint: '$\\vec F = q\\vec E$ with $q$ negative. Is the force constant?',
      solution: [
        '$\\vec F = q\\vec E$ with $q$ negative, so the force on the electron is opposite to $\\vec E$: up.',
        'The force is constant, so this is projectile motion turned sideways: constant forward speed, constant sideways acceleration, a parabola.',
        `With 300 V across 2 cm at $2.5\\times 10^{7}$ m/s, $a = ${sci(DEF.a, 2)}\\ \\text{m/s}^2$, about $${sci(DEF.a / G_EARTH, 1)}\\,g$, so gravity is irrelevant.`,
      ],
    },
    {
      id: 'half-speed',
      kind: 'try',
      title: 'Half the entry speed',
      say: 'Change the speed.',
      prompt: 'The electron enters the same plates at **half** the speed. How does its deflection at the exit change (assuming it still gets out)?',
      answer: { type: 'choice', value: 'four' },
      choices: [
        { id: 'half', label: 'It halves', why: 'Slower electrons spend **longer** in the field, so they bend more, not less.' },
        { id: 'two', label: 'It doubles', why: 'Twice the time, but sideways distance grows as $t^2$.' },
        { id: 'four', label: 'It grows four times', why: 'Right: $t = L/v_0$ doubles, and $y = \\tfrac12 a t^2$ with the same $a$, so $y$ quadruples.' },
        { id: 'same', label: 'It stays the same: the force is unchanged', why: 'The acceleration is unchanged, but it acts for twice as long.' },
      ],
      hint: '$t = L/v_0$ and $y = \\tfrac12 a t^2$.',
      solution: [
        'The force $eE$, and so the acceleration $a = eE/m_e$, does not depend on speed. What changes is how long it acts.',
        'Halving $v_0$ doubles the time in the plates, $t = L/v_0$.',
        '$y = \\tfrac12 a t^2$ with the same $a$, so $y$ is multiplied by $2^2 = 4$ (equivalently $y \\propto 1/v_0^2$).',
        `Check with the scene\u2019s plates: $${fx(DEF.y * 1000, 2)}$ mm would become $${fx(DEF_HALF.y * 1000, 1)}$ mm. That is more than the $${fx(PL.d * 500, 0)}$ mm to a plate, so at half speed this electron would actually **hit the plate**: the "assuming it still gets out" in the question matters.`,
      ],
    },
    {
      id: 'proton-plates',
      kind: 'try',
      title: 'A proton instead',
      say: 'Swap the particle.',
      prompt: 'A proton enters the same plates at the same speed as the electron. Compared with the electron, its deflection is…',
      answer: { type: 'choice', value: 'opp-less' },
      choices: [
        { id: 'same', label: 'The same size, the other way', why: 'The force is the same size, but the acceleration $F/m$ is much smaller for the heavier proton.' },
        { id: 'opp-less', label: `The other way, about ${fx(MASS_RATIO, 0)} times smaller`, why: 'Right: same size force, opposite direction, and $a = eE/m$ is smaller by the mass ratio.' },
        { id: 'opp-more', label: 'The other way, larger, since the proton is bigger', why: 'Bigger mass means smaller acceleration for the same force.' },
        { id: 'same-less', label: 'The same way, smaller', why: 'Opposite charge, opposite force: the proton bends toward the $-$ plate.' },
      ],
      hint: 'Same $|q|$, opposite sign; compare masses.',
      solution: [
        'Direction: $\\vec F = q\\vec E$ and the proton\u2019s $q = +e$ is opposite to the electron\u2019s, so it bends the other way, toward the $-$ plate (along $\\vec E$).',
        'Size of the force: the same, $eE$. But the deflection depends on the acceleration $a = eE/m$, and the time $t = L/v_0$ is the same for both.',
        `$y = \\tfrac12 a t^2 \\propto 1/m$, and $m_p/m_e = ${fx(MASS_RATIO, 0)}$, so the proton\u2019s deflection is ${fx(MASS_RATIO, 0)} times smaller: $${sci(DEF.y, 2)}\\ \\text{m}$ for the electron becomes $${sci(PROTON.y, 2)}\\ \\text{m}$.`,
      ],
    },
    {
      id: 'deflect-workout',
      kind: 'workout',
      title: 'How far does the beam bend?',
      say: 'Compute a deflection, every line.',
      ...deflItem({ V: 300, v7: 2.5 }),
      rubric: ['Found the uniform field $E = V/d$.', 'Found the acceleration $eE/m_e$.', 'Used the constant forward speed for the time $L/v_0$.', 'Used $y = \\tfrac12 at^2$ and gave the answer in mm.'],
      generate(rand) {
        return deflItem({ V: rand.pick([100, 150, 200, 250, 300]), v7: rand.pick([2.5, 3, 3.5, 4, 5]) });
      },
    },
    {
      id: 'derive-deflection',
      kind: 'workout',
      title: 'Derive the deflection',
      say: 'Derive the deflection formula.',
      prompt: 'A particle of charge $q$ and mass $m$ enters a uniform field $E$ (perpendicular to its velocity $v_0$) that extends a length $L$. Derive its sideways deflection at the exit, $y = \\dfrac{qEL^2}{2mv_0^2}$, and use it to explain why halving $v_0$ quadruples $y$.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'Split the motion into two independent directions, as for a projectile: along $v_0$ there is no force; across, the force $qE$ is constant.',
        'From the forward motion, find how long the particle spends in the field.',
        'Across, it starts with zero sideways speed and constant $a = qE/m$: use $y = \\tfrac12 a t^2$ with your $t$.',
      ],
      solution: [
        '**Picture:** the field is perpendicular to $v_0$, so the force $qE$ is perpendicular to the initial motion and constant: projectile motion turned sideways (gravity neglected, since $qE \\gg mg$ for particles).',
        '**Along the plates** there is no force, so $x = v_0 t$ and the time in the field is $t = L/v_0$.',
        '**Across**, $F = qE$ is constant, so $a = qE/m$ and, starting from zero sideways speed, $y = \\tfrac12 a t^2$.',
        '**Substitute** $t$: $y = \\tfrac12 \\dfrac{qE}{m}\\dfrac{L^2}{v_0^2} = \\dfrac{qEL^2}{2mv_0^2}$.',
        '**Check:** units $\\dfrac{(\\text{C})(\\text{N/C})(\\text{m}^2)}{(\\text{kg})(\\text{m}^2/\\text{s}^2)} = \\dfrac{\\text{N}}{\\text{kg}/\\text{s}^2} = \\text{m}$. And $y \\propto 1/v_0^2$, so halving $v_0$ multiplies $y$ by $2^2 = 4$: half the speed means twice the time, and the drift grows as time squared.',
      ],
      rubric: ['Separated forward and sideways motion.', 'Used $t = L/v_0$.', 'Used $a = qE/m$ and $y = \\tfrac12 at^2$.', 'Reached $y = qEL^2/(2mv_0^2)$ and explained the $1/v_0^2$ scaling.'],
    },
    {
      id: 'explain-field',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, explain the field in your own words.',
      prompt: 'Explain what the electric field is and why it is useful, how the fields of several charges combine, what field lines tell you, and why an electron fired between charged plates follows a parabola.',
      points: [
        'The field is the force per coulomb a test charge would feel at each point; it belongs to the source charges, and $\\vec F = q\\vec E$ (opposite for negative $q$).',
        'Fields of several charges add as vectors (superposition); a point charge gives $k|q|/r^2$.',
        'Field lines start on $+$ and end on $-$, are tangent to $\\vec E$, are dense where the field is strong, and never cross.',
        'Between plates the field is uniform, so the force is constant: constant velocity along, constant acceleration across, a parabola.',
      ],
    },
  ],
};
