import { C } from '../../lectern/src/core/stage.js';
import { K, E_CHARGE, M_E, M_P, G_EARTH, pointE, forceInField, zeroFieldBetween, deflection } from '../model/electric.js';
import { pointField } from '../model/fields.js';
import { pointCharge, vector, fieldLines, plates, distance } from '../lib/phys.js';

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
        { say: 'Field is measured in newtons per coulomb, which is the same as volts per meter.', do: (s, o) => o.units.fadeIn() },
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
          say: 'And the direction is away from a positive charge, and toward a negative one.',
          do: async (s, o) => {
            await o.q.fadeOut();
            await o.neg.fadeIn();
            await s.all(o.near.pointTo(540, 300, 360, 300), o.far.pointTo(725, 300, 680, 300));
          },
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
          say: 'Set the two sizes equal. The square roots give d minus x equals two x, so the zero sits a third of the way from the smaller charge.',
          do: async (s, o) => {
            await o.eqn.write();
            await o.mark.fadeIn();
          },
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
        { say: 'Next to a long line of charge, the field points straight out from the line and falls off as one over r, more slowly than for a point charge.', do: (s, o) => o.line.write() },
        { say: 'Next to a large flat sheet, the field is the same at every distance: sigma over two epsilon naught, where sigma is the charge per area.', do: (s, o) => o.sheet.write() },
        {
          say: 'And between two oppositely charged parallel plates, the sheets\' fields add up inside and cancel outside. So between the plates the field is uniform: sigma over epsilon naught, pointing from plus to minus.',
          do: (s, o) => o.pl.write(),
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
          say: 'Here, an electron flies between plates five centimeters long and two centimeters apart. At three hundred volts the field is fifteen thousand volts per meter, and the electron crosses in about two nanoseconds.',
          do: (s, o) => o.nums.fadeIn(),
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
