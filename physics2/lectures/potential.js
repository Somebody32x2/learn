import { C } from '../../lectern/src/core/stage.js';
import { E_CHARGE, M_E, M_P, C_LIGHT, FIG_VOLTS, accelerate, pointV, uniformDeltaV } from '../model/electric.js';
import { pointField, pointPotential } from '../model/fields.js';
import { pointCharge, pointCharges, vector, fieldLines, equipotentials, plates } from '../lib/phys.js';
import { num } from '../lib/circuits.js';

// ---------------------------------------------------------------- data (every number from the model)

// the dipole landscape: +1 nC and -1 nC, 1 figure unit = 1 mm, V along the axis in volts
const LS = { xa: 180, xb: 460 };
const lsCharges = [{ x: LS.xa, y: 0, q: 1 }, { x: LS.xb, y: 0, q: -1 }];
const lsVolts = (x) => FIG_VOLTS * pointPotential(lsCharges)(x, 0);
const GAP = 26;
const VMAX = lsVolts(LS.xa + GAP) * 1.04;
const LS_V1 = lsVolts(250);
const LS_V2 = lsVolts(405);
const LS_DROP = LS_V1 - LS_V2;

// carried quizzes
const MID_V = pointV(1e-9, 0.1);
const E1000 = accelerate(-E_CHARGE, 1000, M_E);
const P1000 = accelerate(E_CHARGE, -1000, M_P);
const QM_CHARGES = [{ x: 170, y: 125, q: 1 }, { x: 310, y: 125, q: -1 }];
const QM_POINTS = [[240, 125], [240, 40], [420, 210], [60, 60]];
const QM_STRENGTH = QM_POINTS.map(([x, y]) => Math.hypot(...pointField(QM_CHARGES)(x, y)));
const QM_BEST = 'ABCD'[QM_STRENGTH.indexOf(Math.max(...QM_STRENGTH))];
const QM_STAGE = (x, y) => [60 + x * 1.75, 90 + y * 1.75];

// like pair: two +4 nC, 4 m apart, so the midpoint is 2 m from each (the lab example's arrangement)
const LIKE = { q: 4e-9, d: 4 };
const LIKE_V = 2 * pointV(LIKE.q, LIKE.d / 2);

// blanks: parallel plates
const PL = { V: 120, dmm: 4 };
const PL_E = PL.V / (PL.dmm / 1000);
const PL_1MM = uniformDeltaV(PL_E, 1e-3);

// derivation numbers
const DER = { q: 2e-9, r: 0.1 };
const DER_V = pointV(DER.q, DER.r);

const sig = (x, d = 3) => Number(x.toPrecision(d));

// ---------------------------------------------------------------- interlude items

/** Speed after falling through V volts from rest, in km/s. */
function accelItem({ kind, V }) {
  const e = kind === 'electron';
  const m = e ? M_E : M_P;
  const r = accelerate(e ? -E_CHARGE : E_CHARGE, e ? V : -V, m);
  const vk = r.v / 1e3;
  const name = e ? 'An electron' : 'A proton';
  const mTex = e ? '9.109\\times 10^{-31}' : '1.673\\times 10^{-27}';
  return {
    prompt: `${name} starts at rest and is accelerated through a potential difference of $${V}\\ \\text{V}$. What is its final speed, **in km/s**? ($m = ${mTex}\\ \\text{kg}$, $e = 1.602\\times 10^{-19}\\ \\text{C}$)`,
    answer: { type: 'number', value: vk, tol: vk * 0.015 },
    hints: [
      'Energy conservation: the electric force is conservative, so the potential energy the particle loses becomes kinetic energy, $\\Delta K = -q\\,\\Delta V$. From rest, $K = |q|\\,|\\Delta V|$.',
      `$|q| = e$, so $K = ${V}\\ \\text{eV}$. Convert to joules with $1\\ \\text{eV} = 1.602\\times 10^{-19}\\ \\text{J}$.`,
      `With $K = ${num(r.K, 4)}\\ \\text{J}$, solve $\\tfrac12 mv^2 = K$ for $v = \\sqrt{2K/m}$, then divide by $1000$ for km/s.`,
    ],
    solution: [
      `**Picture:** ${e ? 'the electron is negative, so it is pushed toward **higher** potential' : 'the proton is positive, so it is pushed toward **lower** potential'}; "accelerated through $${V}\\ \\text{V}$" means it moves the way its force points, so it speeds up.`,
      '**Law:** energy conservation, $\\Delta K = -q\\,\\Delta V$. Starting from rest, $\\tfrac12 mv^2 = |q|\\,|\\Delta V|$: like a dropped ball turning $mgh$ into kinetic energy.',
      `**Energy:** $K = |q|\\,|\\Delta V| = (1.602\\times 10^{-19}\\ \\text{C})(${V}\\ \\text{V}) = ${num(r.K, 4)}\\ \\text{J}$ (that is $${V}\\ \\text{eV}$).`,
      `**Speed:** $v = \\sqrt{\\dfrac{2K}{m}} = \\sqrt{\\dfrac{2(${num(r.K, 4)}\\ \\text{J})}{${mTex}\\ \\text{kg}}} = ${num(r.v, 4)}\\ \\text{m/s} = ${num(vk, 4)}\\ \\text{km/s}$.`,
      `**Check:** units $\\sqrt{\\text{J/kg}} = \\text{m/s}$. That is ${sig((r.v / C_LIGHT) * 100, 2)}% of the speed of light, ${(r.v / C_LIGHT) < 0.1 ? 'slow enough that $\\tfrac12 mv^2$ is accurate' : 'fast enough that relativity starts to matter a little; $K = e\\,\\Delta V$ itself stays exact'}.`,
    ],
    data: { kind, V },
  };
}
const ACCEL_BASE = { kind: 'proton', V: 500 };

/** Potential at P from two point charges (nC) at distances r1, r2 (cm), in volts. */
function twoVItem({ q1, q2, r1, r2 }) {
  const v1 = pointV(q1 * 1e-9, r1 / 100);
  const v2 = pointV(q2 * 1e-9, r2 / 100);
  const V = v1 + v2;
  return {
    prompt: `A $${q1}\\ \\text{nC}$ charge sits $${r1}\\ \\text{cm}$ from point $P$, and a $${q2}\\ \\text{nC}$ charge sits $${r2}\\ \\text{cm}$ from $P$. Taking $V = 0$ far away, what is the potential at $P$, **in volts**? ($k = 8.99\\times 10^{9}\\ \\text{N m}^2/\\text{C}^2$)`,
    answer: { type: 'number', value: V, tol: Math.max(Math.abs(V) * 0.015, 1) },
    hints: [
      'Potential is a scalar: find $kq/r$ for each charge, **keeping the sign of $q$**, and add the numbers. No components, no angles.',
      `Convert first: $q_1 = ${q1}\\times 10^{-9}\\ \\text{C}$ at $r_1 = ${r1 / 100}\\ \\text{m}$, $q_2 = ${q2}\\times 10^{-9}\\ \\text{C}$ at $r_2 = ${r2 / 100}\\ \\text{m}$.`,
      `$V_1 = ${num(v1, 4)}\\ \\text{V}$. Find $V_2$ the same way (it comes out negative) and add.`,
    ],
    solution: [
      '**Picture:** each charge makes its own potential at $P$; the positive charge raises it, the negative one lowers it. Only the distances matter, not the directions to the charges.',
      '**Law:** a point charge\u2019s potential (zero far away) is $V = kq/r$, with the sign of $q$; potentials of several charges add as plain signed numbers (superposition of scalars).',
      `**First charge:** $V_1 = \\dfrac{kq_1}{r_1} = \\dfrac{(8.99\\times 10^{9}\\ \\text{N·m}^2/\\text{C}^2)(${q1}\\times 10^{-9}\\ \\text{C})}{${r1 / 100}\\ \\text{m}} = ${num(v1, 4)}\\ \\text{V}$.`,
      `**Second charge:** $V_2 = \\dfrac{kq_2}{r_2} = \\dfrac{(8.99\\times 10^{9}\\ \\text{N·m}^2/\\text{C}^2)(${q2}\\times 10^{-9}\\ \\text{C})}{${r2 / 100}\\ \\text{m}} = ${num(v2, 4)}\\ \\text{V}$.`,
      `**Add:** $V = V_1 + V_2 = ${num(v1, 4)} + (${num(v2, 4)}) = ${num(V, 4)}\\ \\text{V}$.`,
      `**Check:** units $(\\text{N·m}^2/\\text{C}^2)(\\text{C})/\\text{m} = \\text{N·m/C} = \\text{J/C} = \\text{V}$. The sign follows the bigger of $|q_1|/r_1$ and $|q_2|/r_2$: here the ${Math.abs(v1) > Math.abs(v2) ? 'positive' : 'negative'} charge\u2019s, so $V$ is ${V > 0 ? 'positive' : 'negative'}.`,
    ],
    data: { q1, q2, r1, r2 },
  };
}
const TWOV_BASE = { q1: 3, q2: -5, r1: 6, r2: 8 };

// ---------------------------------------------------------------- figure helpers

/** The dipole landscape: charges on a strip at the top, V(x) below. */
function landscape(s) {
  const ax = s.axes({ x: 480, y: 360, width: 800, height: 330, range: [20, 620, -VMAX, VMAX], labels: false, visible: false });
  const X = (x) => ax.toStage([x, 0])[0];
  const stripY = 80;
  const strip = s.line(X(20), stripY, X(620), stripY, { color: C.muted, width: 2, visible: false });
  const [qa, qb] = pointCharges(s, lsCharges.map((c) => ({ x: X(c.x), y: stripY, q: c.q })), { r: 22 });
  const segs = [[20, LS.xa - GAP], [LS.xa + GAP, LS.xb - GAP], [LS.xb + GAP, 620]];
  const gV = segs.map((domain) => ax.graph(lsVolts, { domain, color: C.ink, width: 4, visible: false }));
  const gU = segs.map((domain) => ax.graph((x) => -lsVolts(x), { domain, color: C.blue, width: 4, visible: false }));
  const vName = s.tex('V', { x: 90, y: 240, size: 34, visible: false });
  const uName = s.tex('U = qV\\ (\\text{electron})', { x: 900, y: 160, size: 30, color: C.blue, anchor: [1, 0.5], visible: false });
  const zero = s.tex('V = 0', { x: X(320), y: ax.toStage([0, 0])[1] + 34, size: 30, color: C.muted, visible: false });
  const mV = ax.marker(250, { graph: gV[1], color: C.red, visible: false });
  const mU = ax.marker(405, { graph: gU[1], color: C.blue, visible: false });
  const n1 = s.tex(`V = +${Math.round(LS_V1)}\\ \\text{V}`, { x: X(250), y: 150, size: 30, color: C.red, visible: false });
  const n2 = s.tex(`V = ${Math.round(LS_V2)}\\ \\text{V}`, { x: X(405) - 160, y: 500, size: 30, color: C.blue, visible: false });
  const gain = s.tex(`\\Delta K = ${Math.round(LS_DROP)}\\ \\text{eV}`, { x: 780, y: 215, size: 32, color: C.green, visible: false });
  const field = pointField(lsCharges);
  const arrows = [];
  for (let x = 40; x <= 600; x += 40) {
    if (Math.abs(x - LS.xa) < 34 || Math.abs(x - LS.xb) < 34) continue;
    const [ex] = field(x, 0);
    const len = Math.sign(ex) * 34 * Math.min(1, Math.sqrt(Math.abs(ex) / 8e-4));
    if (Math.abs(len) > 6) arrows.push(vector(s, X(x) - len / 2, stripY + 50, X(x) + len / 2, stripY + 50, { kind: 'E', label: false }));
  }
  return { ax, X, strip, qa, qb, gV, gU, vName, uName, zero, mV, mU, n1, n2, gain, arrows: s.group(...arrows) };
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'potential',
  title: 'Electric potential',
  goals: [
    'Treat the electric potential V as a height map: energy per coulomb, measured in volts, with only differences mattering.',
    'Use V = kq/r for point charges and add potentials as signed scalars.',
    'Read equipotentials as contour lines, crossed at right angles by the field, crowded where the field is strong.',
    'Relate field and potential: E points downhill in V, with E = −ΔV/Δx and ΔV = Ed in a uniform field.',
    'Use energy conservation, ΔK = −qΔV, and the electron-volt to find the speed of an accelerated charge.',
  ],
  beats: [
    // ------------------------------------------------ energy per charge
    {
      id: 'energy-per-charge',
      title: 'Potential: energy per charge',
      scene(s) {
        const grav = s.tex('U = mgh', { x: 240, y: 120, size: 44, color: C.muted, visible: false });
        const src = pointCharge(s, 600, 140, 2, { label: '+Q' });
        const test = pointCharge(s, 860, 140, 1, { r: 16 });
        const push = vector(s, 830, 140, 720, 140, { kind: 'F', label: false });
        const def = s.tex('V = \\dfrac{U}{q}', { x: 300, y: 330, size: 56, visible: false });
        const unit = s.tex('1\\ \\text{V} = 1\\ \\text{J/C}', { x: 300, y: 450, size: 36, color: C.muted, visible: false });
        const dU = s.tex('\\Delta U = q\\,\\Delta V', { x: 690, y: 330, size: 52, color: C.red, visible: false });
        const diff = s.tex('\\text{only differences matter}', { x: 690, y: 450, size: 32, color: C.muted, visible: false });
        return { grav, src, test, push, def, unit, dU, diff };
      },
      steps: [
        {
          say: 'In Physics One, gravity had a potential energy. Lift a mass m by a height h, and you store $mgh${m g h}, which comes back as kinetic energy when it falls.',
          do: (s, o) => o.grav.write(),
        },
        {
          say: 'The electric force is also conservative, so a charge in an electric field has a potential energy too. Push a positive charge toward another positive charge, and you store energy.',
          do: async (s, o) => {
            await s.all(o.src.fadeIn(), o.test.fadeIn());
            await s.all(o.test.moveTo(760, 140, { duration: 1400 }));
            await o.push.draw();
          },
        },
        {
          say: 'As with the field, it pays to divide out the charge you place. The electric potential, V, is the potential energy per coulomb: a number at every point, belonging to the source charges. Its unit, joules per coulomb, is the volt.',
          do: async (s, o) => {
            await o.def.write();
            await o.unit.fadeIn();
          },
        },
        {
          say: 'Turned around: a charge q moved through a potential difference, $\\Delta V${delta V}, changes its potential energy by $q\\,\\Delta V${q times delta V}. Only differences in V matter. When people say "voltage", they mean a potential difference.',
          do: async (s, o) => {
            await o.dU.write();
            await o.diff.fadeIn();
          },
        },
      ],
    },
    {
      id: 'electron-volt',
      title: 'Volts and electron-volts',
      scene(s) {
        const bat = s.rect(140, 200, 220, 120, { color: C.ink, width: 4, visible: false });
        const plus = s.tex('+9\\ \\text{V}', { x: 250, y: 160, size: 36, color: C.red, visible: false });
        const minus = s.tex('0\\ \\text{V}', { x: 250, y: 370, size: 36, color: C.blue, visible: false });
        const per = s.tex('9\\ \\text{J per coulomb}', { x: 250, y: 450, size: 34, visible: false });
        const ev = s.tex('1\\ \\text{eV} = e\\times 1\\ \\text{V}', { x: 680, y: 230, size: 42, color: C.green, visible: false });
        const evJ = s.tex(`= ${E_CHARGE.toPrecision(4).replace('e-19', '')}\\times 10^{-19}\\ \\text{J}`, { x: 680, y: 320, size: 40, color: C.green, visible: false });
        const where = s.tex('\\text{atoms, nuclei, accelerators}', { x: 680, y: 440, size: 30, color: C.muted, visible: false });
        return { bat, plus, minus, per, ev, evJ, where };
      },
      steps: [
        {
          say: 'A nine volt battery keeps one terminal nine volts above the other, so every coulomb that goes around the circuit gets nine joules.',
          do: async (s, o) => {
            await o.bat.draw();
            await s.all(o.plus.fadeIn(), o.minus.fadeIn());
            await o.per.fadeIn();
          },
        },
        {
          say: 'For a single particle, the natural unit is the electron-volt: the energy an electron gains crossing one volt, about one point six times ten to the minus nineteen joules.',
          do: async (s, o) => {
            await o.ev.write();
            await o.evJ.fadeIn();
          },
        },
        { say: "You'll meet it again in atoms and nuclei.", do: (s, o) => o.where.fadeIn() },
      ],
    },
    // ------------------------------------------------ the landscape
    {
      id: 'landscape',
      title: 'Charges on the potential landscape',
      scene: (s) => landscape(s),
      steps: [
        {
          say: "Here's the potential along the line through a dipole: plus one and minus one nanocoulomb, twenty-eight centimeters apart. It's a landscape. A peak at the positive charge, a pit at the negative charge, and exactly zero halfway between.",
          do: async (s, o) => {
            await s.all(o.strip.draw(), o.qa.fadeIn(), o.qb.fadeIn());
            await o.ax.fadeIn();
            await s.all(...o.gV.map((g) => g.draw({ duration: 1600 })), o.vName.fadeIn());
            await o.zero.fadeIn();
          },
        },
        {
          say: `Put a small positive charge seven centimeters from the plus charge, where V is about plus ${Math.round(LS_V1)} volts. The force on it points downhill on the curve, like a ball on a hillside.`,
          do: async (s, o) => {
            await o.mV.draw();
            await o.n1.fadeIn();
          },
        },
        {
          say: `Let go, and it rolls downhill, to a spot where V is about minus ${Math.round(-LS_V2)} volts. It dropped ${Math.round(LS_DROP)} volts, so a proton would gain ${Math.round(LS_DROP)} electron-volts of kinetic energy.`,
          do: async (s, o) => {
            await o.mV.slideTo(405, { duration: 2200 });
            await s.all(o.n2.fadeIn(), o.gain.fadeIn());
          },
        },
      ],
    },
    {
      id: 'landscape-electron',
      title: 'The electron rolls the other way',
      scene: (s) => {
        const o = landscape(s);
        for (const m of [o.strip, o.qa, o.qb, o.ax, ...o.gV, o.vName, o.zero]) m.show();
        o.mE = o.ax.marker(405, { graph: o.gV[1], color: C.blue, visible: false });
        o.gain = s.tex(`\\Delta K = ${Math.round(LS_DROP)}\\ \\text{eV}`, { x: 470, y: 165, size: 32, color: C.green, visible: false });
        return o;
      },
      steps: [
        {
          say: 'Now put an electron at the same spot. Same field, opposite charge, so the force flips. It gets pushed uphill in V, toward the positive charge.',
          do: (s, o) => o.mE.draw(),
        },
        {
          say: "Here's the cure for the confusion. Plot the electron's potential energy, $U = qV${U equals q V}, the colored curve. With q negative, the landscape flips upside down. And on its own energy landscape, the electron rolls downhill too.",
          do: async (s, o) => {
            await s.all(...o.gV.map((g) => g.recolor(C.muted)), o.mE.fadeOut());
            await s.all(...o.gU.map((g) => g.draw({ duration: 1600 })), o.uName.fadeIn());
            await o.mU.draw();
          },
        },
        {
          say: `It rolls to the left, gaining ${Math.round(LS_DROP)} electron-volts, exactly what the proton gained going the other way. Every charge rolls downhill in U. Only positive ones also roll downhill in V.`,
          do: async (s, o) => {
            await o.mU.slideTo(250, { duration: 2200 });
            await o.gain.fadeIn();
          },
        },
        {
          say: "Finally, the field arrows along the axis. E points downhill in V everywhere, and it's longest where the slope is steepest, near the charges. Where V is flat, the field is zero.",
          do: async (s, o) => {
            await s.all(...o.gU.map((g) => g.fadeOut()), o.mU.fadeOut(), o.uName.fadeOut(), o.gain.fadeOut(), ...o.gV.map((g) => g.recolor(C.ink)));
            await o.arrows.fadeIn();
          },
        },
      ],
    },
    {
      id: 'downhill-rules',
      title: 'Downhill rules',
      scene(s) {
        const rows = [
          ['\\vec E\\ \\text{points downhill in}\\ V', C.orange],
          ['+\\ \\text{charges: pushed downhill in}\\ V', C.red],
          ['-\\ \\text{charges: pushed uphill in}\\ V', C.blue],
          ['\\text{every charge: downhill in}\\ U = qV', C.ink],
        ].map(([t, color], i) => s.tex(t, { x: 480, y: 130 + i * 110, size: 38, color, visible: false }));
        return { rows };
      },
      steps: [
        { say: 'So, the downhill rules. E points downhill in V.', do: (s, o) => o.rows[0].write() },
        { say: 'Positive charges are pushed downhill in V, and negative charges uphill.', do: (s, o) => s.stagger([() => o.rows[1].fadeIn(), () => o.rows[2].fadeIn()], 800) },
        { say: 'And every charge, left alone, moves to lower potential energy, $U = qV${U equals q V}, turning the energy it loses into kinetic energy.', do: (s, o) => o.rows[3].write() },
      ],
    },
    {
      id: 'electron-drift',
      kind: 'try',
      title: 'Which way does the electron go?',
      say: 'Use the downhill rules on an electron.',
      prompt: 'In some region the potential rises steadily to the right ($V = 0$ at the left, $+100\\ \\text{V}$ at the right). An electron is released at rest in the middle. Which way does it go?',
      answer: { type: 'choice', value: 'right' },
      choices: [
        { id: 'left', label: 'Left, downhill toward lower $V$', why: 'Downhill in $V$ is the rule for positive charges. The electron is negative, so $\\vec F = q\\vec E$ points against $\\vec E$: uphill in $V$.' },
        { id: 'right', label: 'Right, toward higher $V$', why: 'Right: $\\vec E$ points downhill in $V$, to the left; with $q < 0$ the force points right. Its $U = qV$ falls to the right.' },
        { id: 'none', label: 'Nowhere: a uniform potential gradient exerts no force', why: 'A steady slope in $V$ is a uniform field, $E = (100\\ \\text{V})/(\\text{the region\u2019s width})$. Only a flat $V$ means zero force.' },
        { id: 'turn', label: 'Left at first, then it turns around', why: 'The field is uniform, so the force is the same everywhere: it accelerates steadily one way.' },
      ],
      hint: 'Which way does $\\vec E$ point? Then flip it for a negative charge.',
      solution: [
        '$\\vec E$ points downhill in $V$, so here $\\vec E$ points left.',
        'The electron\'s charge is negative, so $\\vec F = q\\vec E$ points right: electrons go toward higher potential.',
        'In energy terms, $U = qV$ decreases to the right for a negative $q$, so it rolls downhill in $U$.',
      ],
    },
    // ------------------------------------------------ slope
    {
      id: 'slope',
      title: 'The field is the downhill slope',
      scene(s) {
        const P = plates(s, { cx: 280, cy: 310, gap: 300, len: 260 });
        const vp = s.tex('V_+', { x: 130, y: 110, size: 34, color: C.red, visible: false });
        const vm = s.tex('V_-', { x: 430, y: 110, size: 34, color: C.blue, visible: false });
        const eq = s.tex('E = -\\dfrac{\\Delta V}{\\Delta x}', { x: 720, y: 170, size: 50, color: C.orange, visible: false });
        const uni = s.tex('\\Delta V = E\\,d', { x: 720, y: 320, size: 46, visible: false });
        const unit = s.tex('\\text{V/m} = \\text{N/C}', { x: 720, y: 450, size: 36, color: C.muted, visible: false });
        return { P, vp, vm, eq, uni, unit };
      },
      steps: [
        {
          say: 'The slope connection works both ways. The field is the downhill slope of the potential, and the potential difference is the field times distance.',
          do: async (s, o) => {
            await o.P.draw();
            await s.all(o.vp.fadeIn(), o.vm.fadeIn());
          },
        },
        {
          say: 'In symbols: $E = -\\Delta V/\\Delta x${E equals minus delta V over delta x}. The field strength is how fast V changes with distance: steep potential, strong field. The minus sign says E points toward decreasing V.',
          do: (s, o) => o.eq.write(),
        },
        {
          say: 'In a uniform field, like between parallel plates, the potential difference is simply $Ed${E times d}.',
          do: (s, o) => o.uni.write(),
        },
        {
          say: "And that's why field strength can be quoted in volts per meter, the same unit as newtons per coulomb.",
          do: (s, o) => o.unit.fadeIn(),
        },
      ],
    },
    {
      id: 'plate-blanks',
      kind: 'blanks',
      title: 'Plates in numbers',
      say: 'Put numbers on a uniform field.',
      prompt: `Two parallel plates $${PL.dmm}\\ \\text{mm}$ apart are held at a potential difference of $${PL.V}\\ \\text{V}$. Fill in the field, the drop across the first millimeter, and the kinetic energy a proton gains crossing from the + plate to the − plate.`,
      lines: [
        [{ tex: `E = \\dfrac{\\Delta V}{d} = \\dfrac{${PL.V}\\ \\text{V}}{${PL.dmm / 1000}\\ \\text{m}} = \\blank{e}\\ \\text{kV/m}`, blanks: { e: { answer: { type: 'number', value: PL_E / 1000, tol: 0.3 } } } }],
        [{ tex: '\\Delta V_{1\\,\\text{mm}} = E\\,(0.001\\ \\text{m}) = \\blank{v}\\ \\text{V}', blanks: { v: { answer: { type: 'number', value: PL_1MM, tol: 0.3 }, hint: 'A uniform field drops the same voltage every millimeter.' } } }],
        [{ tex: '\\Delta K_{\\text{proton}} = e\\,\\Delta V = \\blank{k}\\ \\text{eV}', blanks: { k: { answer: { type: 'number', value: PL.V, tol: 0.5 } } } }],
      ],
      solution: [
        `$E = ${PL.V} / ${PL.dmm / 1000} = ${num(PL_E)}\\ \\text{V/m} = ${num(PL_E / 1000)}\\ \\text{kV/m}$.`,
        `Each millimeter: $\\Delta V = (${num(PL_E)}\\ \\text{V/m})(0.001\\ \\text{m}) = ${num(PL_1MM)}\\ \\text{V}$, a quarter of the total.`,
        `A proton (charge $+e$) falling through $${PL.V}\\ \\text{V}$ gains $${PL.V}\\ \\text{eV}$, whatever the plate spacing.`,
      ],
    },
    // ------------------------------------------------ point charge
    {
      id: 'point-v',
      title: 'Potential of a point charge',
      scene(s) {
        const q = pointCharge(s, 280, 300, 1, { label: '+q' });
        const rings = equipotentials(s, [{ x: 280, y: 300, q: 1 }], [[365, 300], [420, 300], [490, 300]], { bounds: [60, 60, 500, 540] });
        const eq = s.tex('V = k\\,\\dfrac{q}{r}', { x: 740, y: 150, size: 54, visible: false });
        const falls = s.tex('V \\propto \\dfrac{1}{r},\\quad E \\propto \\dfrac{1}{r^2}', { x: 740, y: 290, size: 38, color: C.muted, visible: false });
        const sum = s.tex('V = \\sum_i k\\,\\dfrac{q_i}{r_i}', { x: 740, y: 440, size: 44, color: C.red, visible: false });
        return { q, rings, eq, falls, sum };
      },
      steps: [
        {
          say: "For a point charge, the potential follows from Coulomb's law, with one power of r fewer than the field. $V = kq/r${V equals k q over r}.",
          do: async (s, o) => {
            await o.q.fadeIn();
            await o.eq.write();
          },
        },
        {
          say: "It's positive near a plus charge, negative near a minus charge, and zero far away. It falls as one over r, more slowly than the field's one over r squared.",
          do: async (s, o) => {
            await o.rings.draw();
            await o.falls.fadeIn();
          },
        },
        {
          say: "And it's a scalar with a sign. For several charges, you just add the numbers: no components, no arrows.",
          do: (s, o) => o.sum.write(),
        },
      ],
    },
    {
      id: 'dipole-midpoint',
      kind: 'try',
      title: 'Halfway between +q and −q',
      say: 'Height and slope at the middle of a dipole.',
      prompt: 'Point M is exactly halfway between $+q$ and $-q$. What are $V$ and $E$ there ($V = 0$ far away)?',
      answer: { type: 'choice', value: 'v0-e' },
      choices: [
        { id: 'both0', label: '$V = 0$ and $E = 0$: the two charges cancel', why: 'Only the scalar cancels. The two fields both point from $+q$ toward $-q$ at M, so they add.' },
        { id: 'v0-e', label: '$V = 0$, but $E$ is not zero: it points toward $-q$', why: 'Right: $kq/r + k(-q)/r = 0$, but the two field vectors point the same way at M.' },
        { id: 'e0', label: '$V$ is not zero, but $E = 0$', why: 'That is the midpoint of two *like* charges. With opposite charges the potentials cancel and the fields add.' },
        { id: 'double', label: '$V = 2kq/r$ and $E = 2kq/r^2$', why: '$V$ adds with signs: $+kq/r$ and $-kq/r$ make zero. Only $E$ doubles.' },
      ],
      hint: 'Add the potentials as signed numbers; add the fields as arrows.',
      solution: [
        `Potential is a scalar: M is the same distance $r$ from both, so $V = kq/r + k(-q)/r = 0$. For example, $1\\ \\text{nC}$ charges $10\\ \\text{cm}$ from M: $${num(MID_V)}\\ \\text{V} - ${num(MID_V)}\\ \\text{V} = 0$.`,
        'Field is a vector: the $+q$\u2019s field points away from it and the $-q$\u2019s field points toward it, which at M is the **same** direction (toward $-q$). Equal sizes, same direction: they add to $2kq/r^2$.',
        '$V = 0$ is a height, not a slope: it only means no net work to bring a charge in from far away. The field is the slope, and the ground is steep here.',
      ],
    },
    {
      id: 'like-midpoint',
      kind: 'try',
      title: 'Halfway between two like charges',
      say: 'Now the mirror case: two equal positive charges.',
      prompt: `Two $+4\\ \\text{nC}$ charges sit $${LIKE.d}\\ \\text{m}$ apart. At the midpoint, what are $V$ and $E$ ($V = 0$ far away)?`,
      answer: { type: 'choice', value: 'v-e0' },
      choices: [
        { id: 'v-e0', label: `$V \\approx ${num(LIKE_V)}\\ \\text{V}$, $E = 0$`, why: `Right: each charge gives $kq/r = ${num(LIKE_V / 2)}\\ \\text{V}$ and the scalars add; the two fields point in opposite directions and cancel.` },
        { id: 'both0', label: '$V = 0$ and $E = 0$', why: 'Two positive potentials cannot cancel: $V$ is a sum of positive numbers here.' },
        { id: 'v0-e', label: '$V = 0$, $E$ not zero', why: 'That is the dipole case. Here the fields cancel and the potentials add.' },
        { id: 'half', label: `$V \\approx ${num(LIKE_V / 2)}\\ \\text{V}$, $E = 0$`, why: 'That is one charge\'s share. Both charges contribute $kq/r$, and potentials add.' },
      ],
      hint: 'Same as before: scalars add with signs, vectors add as arrows.',
      solution: [
        `The midpoint is $${LIKE.d / 2}\\ \\text{m}$ from each charge. Each one gives $V = kq/r = (8.99\\times 10^{9})(4\\times 10^{-9})/${LIKE.d / 2} = ${num(LIKE_V / 2)}\\ \\text{V}$.`,
        `Potentials add as signed numbers, and both are positive: $V = 2 \\times ${num(LIKE_V / 2)} = ${num(LIKE_V)}\\ \\text{V}$.`,
        'Fields add as vectors: each points away from its own charge, so at the midpoint they are equal and opposite, and $\\vec E = 0$. A flat spot high up: the mirror image of the dipole midpoint.',
      ],
    },
    // ------------------------------------------------ equipotentials
    {
      id: 'equipotentials',
      title: 'Equipotentials',
      scene(s) {
        const ch = [{ x: 330, y: 300, q: 1 }, { x: 630, y: 300, q: -1 }];
        const qs = pointCharges(s, ch);
        const levels = [-0.02, -0.012, -0.007, -0.0035, 0, 0.0035, 0.007, 0.012, 0.02];
        const eqp = equipotentials(s, ch, levels, { bounds: [60, 90, 900, 500] });
        const lines = fieldLines(s, ch, { perUnit: 10, bounds: [60, 90, 900, 500] });
        const work = s.tex('W = q\\,\\Delta V = 0\\ \\text{along one}', { x: 480, y: 60, size: 32, visible: false });
        const perp = s.tex('\\vec E \\perp \\text{equipotentials}', { x: 480, y: 540, size: 34, color: C.orange, visible: false });
        return { qs, eqp, lines, work, perp };
      },
      steps: [
        {
          say: 'Connect all the points with the same V, and you get equipotentials: the contour lines of the height map.',
          do: async (s, o) => {
            await s.all(...o.qs.map((q) => q.fadeIn()));
            await o.eqp.draw();
          },
        },
        {
          say: 'Moving a charge along one takes no work, so the field can have no component along it. That means field lines cross equipotentials at right angles.',
          do: async (s, o) => {
            await o.work.fadeIn();
            await o.lines.draw();
            await o.perp.fadeIn();
          },
        },
        {
          say: 'And drawn at equal steps of V, the contours crowd together where the field is strong.',
          do: (s, o) => o.eqp.indicate(),
        },
      ],
    },
    {
      id: 'strongest-field',
      kind: 'try',
      title: 'Where is the field strongest?',
      say: 'Read field strength off the contour map.',
      prompt: 'Grey curves: equipotentials of a dipole at equal steps of $V$. At which point is the **electric field strongest**?',
      figure: (s) => {
        const ch = QM_CHARGES.map((c) => ({ ...c, x: QM_STAGE(c.x, c.y)[0], y: QM_STAGE(c.x, c.y)[1] }));
        equipotentials(s, ch, [-0.03, -0.015, -0.008, -0.004, 0, 0.004, 0.008, 0.015, 0.03]).show();
        pointCharges(s, ch, { r: 22 }).forEach((q) => q.show());
        QM_POINTS.forEach(([x, y], i) => {
          const [X, Y] = QM_STAGE(x, y);
          s.dot(X, Y, { r: 9, color: C.ink });
          s.tex('ABCD'[i], { x: X + 24, y: Y - 22, size: 32 });
        });
      },
      answer: { type: 'choice', value: QM_BEST },
      choices: [
        { id: 'A', label: 'A, between the charges', why: 'Right: the potential drops from the + hill to the − pit over a short run, and the contours are packed tightest there.' },
        { id: 'B', label: 'B, above the middle', why: 'B is on the same zero contour as A, but farther from the charges: the contours around it are wider apart.' },
        { id: 'C', label: 'C, out to the lower right', why: 'Far from both charges the contours spread out: weak slope, weak field.' },
        { id: 'D', label: 'D, out to the upper left', why: 'Far corner, widely spaced contours: the weakest of the four regions.' },
      ],
      hint: 'E is the steepness of V: look for the tightest spacing of the contours.',
      solution: [
        'The field is the downhill slope, $E = -\\Delta V/\\Delta x$. With the contours drawn at equal steps of $V$, the same $\\Delta V$ over a shorter distance means a steeper slope: closely spaced contours, strong field.',
        `Strengths relative to A: B ${sig(QM_STRENGTH[1] / QM_STRENGTH[0], 2)}, C ${sig(QM_STRENGTH[2] / QM_STRENGTH[0], 2)}, D ${sig(QM_STRENGTH[3] / QM_STRENGTH[0], 2)}. A wins, and note that $V = 0$ at A: zero potential, strongest field.`,
      ],
    },
    {
      id: 'along-equipotential',
      kind: 'try',
      title: 'Work along an equipotential',
      say: 'How much work does it take to move along a contour?',
      prompt: 'You carry a $+2\\ \\mu\\text{C}$ charge slowly from one point on the $50\\ \\text{V}$ equipotential to another point on it, along a curved path. How much work do you do?',
      answer: { type: 'choice', value: 'zero' },
      choices: [
        { id: 'zero', label: 'Zero', why: 'Right: $W = q\\,\\Delta V$ and $\\Delta V = 0$ between two points on one equipotential, whatever path you take.' },
        { id: '100', label: '$100\\ \\mu\\text{J}$', why: 'That is $qV$, the potential energy at either end. The work is the *change*, and both ends have the same $U$.' },
        { id: 'path', label: 'It depends on the path', why: 'The electric force is conservative: the work depends only on the end points.' },
        { id: 'neg', label: '$-100\\ \\mu\\text{J}$', why: 'Both ends sit at $50\\ \\text{V}$, so $\\Delta U = q\\,\\Delta V = 0$.' },
      ],
      hint: 'What is $\\Delta V$ between the two ends?',
      solution: [
        'Carrying a charge slowly (no change in kinetic energy), the work you do equals its change in potential energy: $W = \\Delta U = q\\,\\Delta V$.',
        'Both ends are on the $50\\ \\text{V}$ equipotential, so $\\Delta V = 0$ and $W = (2\\times 10^{-6}\\ \\text{C})(0) = 0$.',
        'The curved path does not matter, because the electric force is conservative: work depends only on the end points. (Along the way you may do positive and negative work that cancel.)',
      ],
    },
    {
      id: 'conductors',
      title: 'Plates and conductors',
      scene(s) {
        const ax = { x1: 120, x2: 440 };
        const pos = s.rect(ax.x1 - 14, 120, 14, 360, { color: C.red, fill: C.red, visible: false });
        const neg = s.rect(ax.x2, 120, 14, 360, { color: C.blue, fill: C.blue, visible: false });
        const lines = [1, 2, 3, 4, 5].map((i) => {
          const x = ax.x1 + (i * (ax.x2 - ax.x1)) / 6;
          return s.line(x, 130, x, 470, { color: C.muted, width: 2.5, dash: true, visible: false });
        });
        const even = s.tex('\\text{evenly spaced}', { x: 280, y: 530, size: 32, color: C.muted, visible: false });
        const metal = s.circle(700, 290, 120, { color: C.ink, fill: C.muted, opacity: 0.4, visible: false });
        const inside = s.tex('E = 0', { x: 700, y: 245, size: 38, visible: false });
        const same = s.tex('V = \\text{const}', { x: 700, y: 335, size: 34, visible: false });
        const wire = s.tex('\\text{wire: } R \\approx 0,\\ \\Delta V \\approx 0', { x: 700, y: 500, size: 30, color: C.muted, visible: false });
        return { pos, neg, lines, even, metal, inside, same, wire };
      },
      steps: [
        {
          say: 'Two important cases. Between parallel plates, the equipotentials are evenly spaced planes: V drops by the same amount every centimeter, which is what a uniform field means.',
          do: async (s, o) => {
            await s.all(o.pos.fadeIn(), o.neg.fadeIn());
            await s.stagger(o.lines.map((l) => () => l.draw()), 200);
            await o.even.fadeIn();
          },
        },
        {
          say: 'And every conductor in equilibrium is an equipotential. No field inside means no slope, so the whole piece of metal sits at one potential.',
          do: async (s, o) => {
            await o.metal.fadeIn();
            await s.all(o.inside.fadeIn(), o.same.fadeIn({ delay: 600 }));
          },
        },
        {
          say: 'Wires in a circuit diagram are treated the same way, for a different reason: their resistance is negligible, so almost no voltage drops along them.',
          do: (s, o) => o.wire.fadeIn(),
        },
      ],
    },
    {
      id: 'mistakes',
      title: 'Classic mistakes',
      scene(s) {
        const rows = [
          '1.\\ \\ V = 0 \\ \\not\\Rightarrow\\ E = 0',
          '2.\\ \\ V\\ \\text{is a signed scalar, not a vector}',
          '3.\\ \\ \\text{electrons go toward higher}\\ V',
        ].map((t, i) => s.tex(t, { x: 80, y: 160 + i * 140, size: 38, anchor: [0, 0.5], visible: false }));
        return { rows };
      },
      steps: [
        { say: 'Three classic mistakes. One: thinking that V equals zero means E equals zero. V is the height; E is the slope. Halfway between a plus and a minus charge, the height is zero, but the ground is steep.', do: (s, o) => o.rows[0].write() },
        { say: 'Two: adding potentials as vectors, or forgetting their signs. V is a signed scalar.', do: (s, o) => o.rows[1].fadeIn() },
        { say: 'And three: getting electron directions backward. Electrons go toward higher V.', do: (s, o) => o.rows[2].fadeIn() },
      ],
    },
    {
      id: 'lab-volts',
      kind: 'lab',
      title: 'Lab: height and slope in numbers',
      say: 'In the lab, read height and slope as numbers.',
      tool: 'charges',
      prompt: 'The lab\u2019s **point-charge calculator** gives $V$ (the height) and $\\vec E$ (the slope) at the probe $P$ as numbers, with the equipotentials labelled in volts. First the classic mistake above, in numbers; then a point on one equipotential.',
      hide: ['presets', 'notes', 'unit', 'arrows'],
      example: {
        values: { charges: '4, -2, 0; -4, 2, 0', unit: 'nC', px: 0, py: 2, q0: '1', lines: true, equip: true, arrows: false, probeE: true },
        steps: [
          { note: 'A dipole, $+4$ and $-4$ nC, with $P$ at $(0, 2)$, on the perpendicular bisector, equally far from both: $V(P) = 0$, but $\\vec E \\approx \\langle 6.36, 0\\rangle$ N/C. Zero height, steep ground: the $0$ V equipotential runs straight through $P$ and $\\vec E$ crosses it at a right angle.' },
          { note: 'Two $+4$ nC charges with $P$ midway: now $\\vec E = 0$, but $V(P) \\approx 36.0$ V. A flat spot high up. $V$ adds as signed numbers, $\\vec E$ as vectors.', values: { charges: '4, -2, 0; 4, 2, 0', px: 0, py: 0 } },
        ],
      },
      task: {
        prompt: 'One $+5$ nC charge at the origin. **Put the probe on the $15$ V equipotential.**',
        start: { values: { charges: '5, 0, 0', px: 1, py: 1 } },
        check(snap, h) {
          const r = snap.results;
          if (r.error) return r.error;
          const c = r.charges ?? [];
          if (c.length !== 1 || !h.near(c[0][0], 5) || !h.near(c[0][1], 0) || !h.near(c[0][2], 0)) return 'Keep the single $+5$ nC charge at the origin and move only $P$.';
          if (typeof r.V !== 'number') return 'Move $P$ off the charge.';
          if (h.near(r.V, 15, 1e-2)) return true;
          return `$V(P) = ${r.V.toFixed(2)}$ V: ${r.V > 15 ? 'too high, so move $P$ farther from the charge' : 'too low, so move $P$ closer to the charge'}.`;
        },
        hint: 'For one point charge $V = kq/r$. Solve $15 = (8.99\\times 10^{9})(5\\times 10^{-9})/r$ for $r$, then put $P$ that far from the origin.',
        solution: { values: { px: 3, py: 0 }, note: '$r = kq/V = 44.95/15 \\approx 3.00$ m. Any point $3$ m from the charge works: the $15$ V equipotential is a circle of radius $3$ m.' },
        success: '**On the $15$ V equipotential.** Every point $3$ m from the charge has the same $V$: around a point charge the equipotentials are circles, and $\\vec E$ crosses them at right angles.',
      },
    },
    {
      id: 'two-charge-v',
      kind: 'workout',
      title: 'Potential from two charges',
      say: 'Add two potentials, signs and all.',
      ...twoVItem(TWOV_BASE),
      rubric: ['Converted nC to C and cm to m.', 'Kept the sign of each charge in $kq/r$.', 'Added the two potentials as plain numbers and gave volts.'],
      generate(rand) {
        const q1 = rand.pick([2, 3, 4, 6]);
        const q2 = -rand.pick([1, 2, 5, 8]);
        const r1 = rand.int(3, 12);
        let r2 = rand.int(4, 15);
        while (Math.abs(q1 / r1 + q2 / r2) < 0.1 * (q1 / r1)) r2 += 1;
        return twoVItem({ q1, q2, r1, r2 });
      },
    },
    // ------------------------------------------------ energy
    {
      id: 'energy-conservation',
      title: 'Energy conservation with charges',
      scene(s) {
        const eq1 = s.tex('\\Delta K = -q\\,\\Delta V', { x: 480, y: 120, size: 50, visible: false });
        const ball = s.tex('mgh \\to \\tfrac12 mv^2', { x: 480, y: 220, size: 36, color: C.muted, visible: false });
        const eq2 = s.tex('\\tfrac12 m v^2 = |q|\\,|\\Delta V|', { x: 480, y: 340, size: 48, color: C.green, visible: false });
        const root = s.tex('v \\propto \\sqrt{\\Delta V}:\\ 4\\times V \\Rightarrow 2\\times v', { x: 480, y: 470, size: 38, visible: false });
        return { eq1, ball, eq2, root };
      },
      steps: [
        {
          say: 'Because the electric force is conservative, kinetic plus potential energy stays constant for a charge moving in an electrostatic field.',
          do: (s, o) => o.eq1.write(),
        },
        {
          say: "Falling through a potential difference turns $qV${q V} into kinetic energy, exactly like a dropped ball turns $mgh${m g h} into one half m v squared. That's how every particle accelerator, X-ray tube, and old TV tube works.",
          do: (s, o) => o.ball.fadeIn(),
        },
        {
          say: 'Starting from rest, one half m v squared equals the size of q, times the size of delta V. An electron crossing a thousand volts toward higher V gains a thousand electron-volts.',
          do: (s, o) => o.eq2.write(),
        },
        { say: 'And the speed grows as the square root of the voltage: four times the voltage, twice the speed.', do: (s, o) => o.root.fadeIn() },
      ],
    },
    {
      id: 'accelerate',
      title: 'Accelerating through a potential difference',
      scene(s) {
        const left = s.rect(150, 160, 16, 260, { color: C.blue, fill: C.blue, visible: false });
        const rTop = s.rect(520, 160, 16, 110, { color: C.red, fill: C.red, visible: false });
        const rBot = s.rect(520, 310, 16, 110, { color: C.red, fill: C.red, visible: false });
        const v0 = s.tex('0\\ \\text{V}', { x: 158, y: 120, size: 32, color: C.blue, visible: false });
        const v1 = s.tex('1000\\ \\text{V}', { x: 528, y: 120, size: 32, color: C.red, visible: false });
        const E = vector(s, 490, 460, 200, 460, { kind: 'E' });
        const e = pointCharge(s, 190, 290, -1, { r: 14 });
        const ve = s.tex(`v_e = ${num(E1000.v / 1e6, 3)}\\times 10^{6}\\ \\text{m/s}`, { x: 740, y: 230, size: 32, color: C.green, visible: false });
        const pc = s.tex(`\\approx ${Math.round((E1000.v / C_LIGHT) * 100)}\\%\\ \\text{of}\\ c`, { x: 740, y: 290, size: 32, color: C.muted, visible: false });
        const vp = s.tex(`v_p = ${num(P1000.v / 1e3, 3)}\\ \\text{km/s}`, { x: 740, y: 390, size: 32, color: C.red, visible: false });
        const ratio = s.tex(`\\sqrt{${Math.round(M_P / M_E)}} \\approx ${Math.round(Math.sqrt(M_P / M_E))}`, { x: 740, y: 450, size: 32, color: C.muted, visible: false });
        return { left, rTop, rBot, v0, v1, E, e, ve, pc, vp, ratio };
      },
      steps: [
        {
          say: 'Here an electron starts at rest at the left plate, and exits through a hole in the right one. It needs the right plate higher.',
          do: async (s, o) => {
            await s.all(o.left.fadeIn(), o.rTop.fadeIn(), o.rBot.fadeIn(), o.v0.fadeIn(), o.v1.fadeIn());
            await s.all(o.E.draw(), o.e.fadeIn());
          },
        },
        {
          say: 'At a thousand volts, an electron leaves at about nineteen million meters per second, six percent of the speed of light.',
          do: async (s, o) => {
            await o.e.moveTo(528, 290, { duration: 1600 });
            await s.all(o.e.moveTo(700, 290, { duration: 500 }), o.e.fadeOut({ duration: 500 }));
            await s.all(o.ve.fadeIn(), o.pc.fadeIn());
          },
        },
        {
          say: 'A proton gets the same thousand electron-volts, but being eighteen hundred thirty-six times heavier, it ends up about forty-three times slower.',
          do: (s, o) => s.all(o.vp.fadeIn(), o.ratio.fadeIn({ delay: 600 })),
        },
        {
          say: "Above a few tens of kilovolts, relativity takes over and one half m v squared stops being accurate. But the energy statement, $K = e\\,\\Delta V${K equals e times delta V}, stays exactly right. That's one reason physicists quote particle energies in electron-volts.",
          do: (s, o) => o.ve.indicate(),
        },
      ],
    },
    {
      id: 'electron-1000v',
      kind: 'try',
      title: 'An electron through 1000 V',
      say: 'Put numbers on it.',
      prompt: 'An electron starts at rest and is accelerated through a potential difference of $1000\\ \\text{V}$. What is its speed, **in units of $10^{7}$ m/s**? ($m_e = 9.11\\times 10^{-31}\\ \\text{kg}$)',
      answer: { type: 'number', value: E1000.v / 1e7, tol: 0.04 },
      hint: 'Energy conservation: $K = |q|\\,\\Delta V = 1000\\ \\text{eV}$. Convert to joules, then $v = \\sqrt{2K/m}$.',
      solution: [
        'Energy conservation from rest: the potential energy lost becomes kinetic, $\\tfrac12 mv^2 = |q|\\,|\\Delta V|$.',
        `$K = (1.602\\times 10^{-19}\\ \\text{C})(1000\\ \\text{V}) = 1000\\ \\text{eV} = ${num(E1000.K)}\\ \\text{J}$.`,
        `$v = \\sqrt{2K/m} = \\sqrt{\\dfrac{2(${num(E1000.K)}\\ \\text{J})}{9.11\\times 10^{-31}\\ \\text{kg}}} = ${num(E1000.v / 1e7)}\\times 10^{7}\\ \\text{m/s}$, so enter $${num(E1000.v / 1e7)}$.`,
        `Check: about ${Math.round((E1000.v / C_LIGHT) * 100)}% of the speed of light, small enough that $\\tfrac12 mv^2$ is accurate.`,
      ],
    },
    {
      id: 'quadruple-v',
      kind: 'try',
      title: 'Four times the voltage',
      say: 'Scale the voltage up.',
      prompt: 'A proton accelerated from rest through $\\Delta V$ reaches speed $v$. Through $4\\,\\Delta V$, its speed is:',
      answer: { type: 'choice', value: '2v' },
      choices: [
        { id: '2v', label: '$2v$', why: 'Right: $K \\propto \\Delta V$ and $v \\propto \\sqrt{K}$, so $v \\propto \\sqrt{\\Delta V}$.' },
        { id: '4v', label: '$4v$', why: 'The kinetic energy is four times as large, but $K = \\tfrac12 mv^2$: speed grows as its square root.' },
        { id: '16v', label: '$16v$', why: 'That squares instead of taking the square root. $v = \\sqrt{2e\\Delta V/m}$.' },
        { id: 'v', label: '$v$: the field is the same', why: 'A larger $\\Delta V$ means more energy delivered: $K = e\\,\\Delta V$.' },
      ],
      hint: 'Write $v$ in terms of $\\Delta V$.',
      solution: [
        'Energy conservation from rest: $\\tfrac12 mv^2 = e\\,\\Delta V$, so $v = \\sqrt{2e\\,\\Delta V/m}$.',
        'Four times the voltage gives four times the kinetic energy; speed goes as its square root, so $v$ is multiplied by $\\sqrt4 = 2$.',
        'Check: $\\tfrac12 m(2v)^2 = 4\\cdot\\tfrac12 mv^2$, four times the energy.',
      ],
    },
    {
      id: 'proton-electron',
      kind: 'try',
      title: 'Proton or electron?',
      say: 'Same voltage, two particles.',
      prompt: 'A proton and an electron are each accelerated from rest through $1000\\ \\text{V}$ (each in the direction its force pushes). Which statement is true?',
      answer: { type: 'choice', value: 'same-k' },
      choices: [
        { id: 'same-k', label: `Same kinetic energy; the electron is about ${Math.round(Math.sqrt(M_P / M_E))} times faster`, why: 'Right: both gain $e\\,\\Delta V = 1000\\ \\text{eV}$, and $v \\propto 1/\\sqrt m$ at fixed $K$.' },
        { id: 'same-v', label: 'Same speed', why: 'Same energy, different masses: the lighter electron must move much faster.' },
        { id: 'proton-k', label: 'The proton gets more energy, being heavier', why: 'The energy is $|q|\\,\\Delta V$, and both charges have size $e$. Mass does not enter.' },
        { id: 'ratio1836', label: 'The electron is 1836 times faster', why: 'The speed goes as $1/\\sqrt m$: $\\sqrt{1836} \\approx 43$.' },
      ],
      hint: 'What does $K = |q|\\,\\Delta V$ depend on? Then use $K = \\tfrac12 mv^2$.',
      solution: [
        'The energy gained is $K = |q|\\,|\\Delta V|$: charge times voltage, with no mass in it. Both have charge of size $e$, so both gain $1000\\ \\text{eV}$.',
        `Same $K = \\tfrac12 mv^2$ means $v = \\sqrt{2K/m} \\propto 1/\\sqrt m$: $v_e/v_p = \\sqrt{m_p/m_e} = \\sqrt{${Math.round(M_P / M_E)}} \\approx ${Math.round(Math.sqrt(M_P / M_E))}$.`,
        `Numbers: $${num(E1000.v / 1e3, 3)}\\ \\text{km/s}$ for the electron, $${num(P1000.v / 1e3, 3)}\\ \\text{km/s}$ for the proton.`,
      ],
    },
    {
      id: 'accel-workout',
      kind: 'workout',
      title: 'Speed from a potential difference',
      say: 'A full acceleration problem, every line.',
      ...accelItem(ACCEL_BASE),
      rubric: ['Wrote energy conservation $\\tfrac12 mv^2 = |q|\\,|\\Delta V|$.', 'Converted eV to joules with $e = 1.602\\times 10^{-19}$ C.', 'Solved $v = \\sqrt{2K/m}$ and gave km/s.'],
      generate(rand) {
        const kind = rand.pick(['electron', 'proton']);
        const V = rand.pick([50, 100, 200, 500, 800, 1500, 2000]);
        return accelItem({ kind, V });
      },
    },
    {
      id: 'point-v-derivation',
      kind: 'workout',
      title: 'Deriving V = kq/r',
      say: 'Derive the point-charge potential from the field.',
      prompt: `Starting from the field of a point charge, $E = kq/r^2$, and $\\Delta V = -\\int \\vec E\\cdot d\\vec r$, derive $V(r) = kq/r$ with $V = 0$ at infinity. Check that $-dV/dr$ gives back $E$, then evaluate $V$ at $${DER.r * 100}\\ \\text{cm}$ from a $${DER.q * 1e9}\\ \\text{nC}$ charge.`,
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'The potential difference between two points is minus the integral of the field along any path between them. Pick the easy path: a radial line from infinity in to $r$.',
        'Along a radial line $\\vec E\\cdot d\\vec r = E\\,dr\'$. Use a dummy variable $r\'$, since $r$ is the end point.',
        '$\\int r\'^{-2}\\,dr\' = -1/r\'$; evaluate from $\\infty$ to $r$, and use $V(\\infty) = 0$.',
      ],
      solution: [
        'Why it works: $\\Delta V = -\\int \\vec E\\cdot d\\vec r$ is "the field is the downhill slope", summed up along a path. The electric force is conservative, so any path gives the same answer; a radial line from infinity makes $\\vec E\\cdot d\\vec r = E\\,dr\'$.',
        '$V(r) - V(\\infty) = -\\int_{\\infty}^{r} E\\,dr\' = -\\int_{\\infty}^{r} \\dfrac{kq}{r\'^2}\\,dr\'$.',
        '$= -kq\\left[-\\dfrac{1}{r\'}\\right]_{\\infty}^{r} = \\dfrac{kq}{r}$, and with $V(\\infty) = 0$: $V(r) = kq/r$.',
        'Check: $-\\dfrac{dV}{dr} = -\\dfrac{d}{dr}\\dfrac{kq}{r} = \\dfrac{kq}{r^2} = E$. The field is the downhill slope.',
        `Numbers: $V = (8.99\\times 10^{9})(${DER.q * 1e9}\\times 10^{-9})/${DER.r} = ${num(DER_V)}\\ \\text{V}$.`,
      ],
      rubric: [
        'Set up $\\Delta V = -\\int E\\,dr$ from infinity with the right sign.',
        'Integrated $r^{-2}$ correctly and used $V(\\infty) = 0$.',
        'Verified $E = -dV/dr$.',
        `Evaluated $V \\approx ${num(DER_V)}\\ \\text{V}$.`,
      ],
    },
    {
      id: 'explain-potential',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, explain the whole picture in your own words.',
      prompt: 'Explain what the electric potential is, how it relates to the field and to equipotentials, and why an electron released from rest moves toward higher potential.',
      points: [
        '$V$ is potential energy per charge, a signed scalar set by the source charges; $\\Delta U = q\\,\\Delta V$, and only differences matter.',
        'The field is the downhill slope of $V$: $E = -\\Delta V/\\Delta x$, strongest where equipotentials crowd together.',
        'Field lines cross equipotentials at right angles, because moving along one takes no work.',
        'An electron has $q < 0$, so $U = qV$ falls where $V$ rises: it rolls downhill in $U$, toward higher $V$, turning $|q|\\,|\\Delta V|$ into kinetic energy.',
      ],
    },
  ],
};
