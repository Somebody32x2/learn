import { C } from '../../lectern/src/core/stage.js';
import { K, EPS0, flux, gaussFlux, sphereE, lineE, sheetE, pointE, enclosed } from '../model/electric.js';
import { pointCharge, gaussianSurface, vector } from '../lib/phys.js';

// ---------------------------------------------------------------- data (every number from the model)

const fx = (v, d = 2) => (+v.toFixed(d)).toString().replace('-', '\u2212');
const DEG = Math.PI / 180;

// flux through a tilted 20 cm square in 1000 N/C
const TILT = { E: 1000, A: 0.2 * 0.2 };
const TILT_0 = flux(TILT.E, TILT.A, 0);
const TILT_60 = flux(TILT.E, TILT.A, 60 * DEG);

// carried quizzes
const NC_FLUX = gaussFlux(1e-9);
const QS = [
  { id: 'a', cx: 150, cy: 290, r: 85, charges: [{ x: 150, y: 290, q: 1 }] },
  { id: 'b', cx: 370, cy: 290, r: 85, charges: [{ x: 335, y: 290, q: 1 }, { x: 405, y: 290, q: -1 }] },
  { id: 'c', cx: 590, cy: 290, r: 85, charges: [{ x: 590, y: 430, q: 2 }] },
  { id: 'd', cx: 810, cy: 290, r: 85, charges: [{ x: 810, y: 290, q: -1 }, { x: 810, y: 150, q: 2 }] },
];
const QS_ENC = Object.fromEntries(QS.map((s) => [s.id, enclosed(s.charges, { x: s.cx, y: s.cy, r: s.r })]));
const ZERO_IDS = QS.filter((s) => QS_ENC[s.id] === 0).map((s) => s.id);
const LINE_RATIO = lineE(1, 0.02) / lineE(1, 0.06);
const LINE_AT6 = 600 / LINE_RATIO;
const LINE_POINT = (600 * pointE(1, 0.06)) / pointE(1, 0.02);

// new tries
const SHEET_RATIO = sheetE(1e-6) / sheetE(1e-6); // a sheet's field does not depend on distance: 1

// blanks: 2 nC at the center of a 30 cm sphere
const BL = { Q: 2e-9, r: 0.3 };
const BL_FLUX = gaussFlux(BL.Q);
const BL_E = BL_FLUX / (4 * Math.PI * BL.r ** 2);

// three symmetries, figure units
const SYM = { sphere: (r) => 1 / (r * r), line: (r) => 1 / r, plane: () => 1 };

// ---------------------------------------------------------------- interlude items

/** Flux workout: E (N/C), square side (cm), tilt of the normal (deg). */
function fluxItem({ E, side, deg }) {
  const A = (side / 100) ** 2;
  const F = flux(E, A, deg * DEG);
  return {
    prompt: `A flat square $${side}\\ \\text{cm}$ on a side sits in a uniform field of $${E}\\ \\text{N/C}$. Its normal makes an angle of $${deg}^\\circ$ with the field. What is the electric flux through it, **in N·m²/C**?`,
    answer: { type: 'number', value: F, tol: Math.max(Math.abs(F) * 0.015, 0.01) },
    hints: [
      'For a flat surface in a uniform field, $\\Phi_E = EA\\cos\\theta$, with $\\theta$ measured from the surface\u2019s **normal**, not from the surface.',
      `Work in SI: the side is $${fx(side / 100, 2)}\\ \\text{m}$, so $A = (${fx(side / 100, 2)}\\ \\text{m})^2$. The angle given is already from the normal.`,
      `$A = ${fx(A, 4)}\\ \\text{m}^2$ and $\\cos ${deg}^\\circ = ${fx(Math.cos(deg * DEG), 3)}$: multiply them by $E$.`,
    ],
    solution: [
      `**Picture:** flux counts the field lines through the square. Face-on ($\\theta = 0$) it would catch the most, $EA$; tilted by $${deg}^\\circ$ it catches the fraction $\\cos ${deg}^\\circ$.`,
      '**Law:** uniform field, flat area: $\\Phi_E = EA\\cos\\theta$, where $\\theta$ is the angle between $\\vec E$ and the normal $\\hat n$ (here given directly).',
      `**Substitute:** $A = (${fx(side / 100, 2)}\\ \\text{m})^2 = ${fx(A, 4)}\\ \\text{m}^2$, $\\cos ${deg}^\\circ = ${fx(Math.cos(deg * DEG), 3)}$: $\\Phi_E = (${E}\\ \\text{N/C})(${fx(A, 4)}\\ \\text{m}^2)(${fx(Math.cos(deg * DEG), 3)})$.`,
      `**Compute:** $\\Phi_E = ${fx(F, 2)}\\ \\text{N}\\cdot\\text{m}^2/\\text{C}$.`,
      `**Check:** it is ${deg === 0 ? 'the full face-on value $EA$, since $\\cos 0 = 1$' : `less than the face-on value $EA = ${fx(E * A, 1)}$, as a tilt must give`}. Units: $(\\text{N/C})(\\text{m}^2)$.`,
    ],
    data: { E, side, deg, F },
  };
}

/** Charged shell workout: Q (nC) on a shell of radius R (cm), field at r (cm) outside. */
function shellItem({ Qn, Rcm, rcm }) {
  const E = sphereE(Qn * 1e-9, rcm / 100, Rcm / 100);
  const inside = sphereE(Qn * 1e-9, (Rcm / 2) / 100, Rcm / 100);
  return {
    prompt: `A thin metal shell of radius $${Rcm}\\ \\text{cm}$ carries $${Qn}\\ \\text{nC}$ spread over its surface. What is the field strength $${rcm}\\ \\text{cm}$ from its center, **in N/C**? (And what is it at the center?)`,
    answer: { type: 'number', value: E, tol: E * 0.015 },
    hints: [
      'Draw a Gaussian sphere of radius $r$ through the point, concentric with the shell. By symmetry $E$ is the same everywhere on it and points straight out.',
      `Is the point inside or outside the shell? That decides $Q_{\\text{enc}}$. Then $E\\cdot 4\\pi r^2 = Q_{\\text{enc}}/\\varepsilon_0$.`,
      `Outside, that gives $E = kQ/r^2$ with $r = ${fx(rcm / 100, 2)}\\ \\text{m}$, as if all the charge sat at the center.`,
    ],
    solution: [
      '**Symmetry:** the charge is spread evenly over a sphere, so the field can only point radially and its size can only depend on $r$. A concentric Gaussian sphere then has $\\vec E$ perpendicular to it and the same size everywhere on it, so the flux is simply $E\\cdot 4\\pi r^2$.',
      `**Enclosed charge:** $r = ${rcm}\\ \\text{cm} > R = ${Rcm}\\ \\text{cm}$, so the Gaussian sphere encloses the whole shell: $Q_{\\text{enc}} = ${Qn}\\times 10^{-9}\\ \\text{C}$.`,
      '**Gauss:** $E\\cdot 4\\pi r^2 = Q/\\varepsilon_0$, so $E = \\dfrac{Q}{4\\pi\\varepsilon_0 r^2} = \\dfrac{kQ}{r^2}$.',
      `**Compute:** $E = \\dfrac{(8.99\\times 10^{9}\\ \\text{N·m}^2/\\text{C}^2)(${Qn}\\times 10^{-9}\\ \\text{C})}{(${fx(rcm / 100, 2)}\\ \\text{m})^2} = ${fx(E, 1)}\\ \\text{N/C}$, pointing away from the shell.`,
      `**Inside:** a Gaussian sphere with $r < R$ encloses no charge, so $E\\cdot 4\\pi r^2 = 0$ and $E = ${fx(inside, 0)}$ everywhere inside, center included. Check: outside it is exactly a point charge\u2019s field, the same as if the $${Qn}$ nC sat at the center.`,
    ],
    data: { Qn, Rcm, rcm, E },
  };
}

// ---------------------------------------------------------------- figure helpers

/** The four surfaces of the zero-flux quiz. */
function surfacesFigure(s, { visible = true, enc = false } = {}) {
  for (const q of QS) {
    gaussianSurface(s, { cx: q.cx, cy: q.cy, r: q.r }, { label: `\\text{${q.id.toUpperCase()}}`, visible });
    for (const c of q.charges) pointCharge(s, c.x, c.y, c.q, { r: 22, label: c.q > 0 ? `+${c.q}` : `${c.q}`, labelAt: 'right', visible });
    if (enc) s.tex(`Q_{\\text{enc}} = ${fx(QS_ENC[q.id], 0)}`, { x: q.cx, y: 530, size: 30, visible });
  }
}

/** Horizontal uniform-field lines across the stage. */
const hLines = (s, ys, { x1 = 60, x2 = 900 } = {}) => ys.map((y) => s.arrow(x1, y, x2, y, { color: C.orange, width: 3, head: 14, visible: false }));

// ---------------------------------------------------------------- the lecture

export default {
  id: 'gauss',
  title: 'Gauss\u2019s law',
  goals: [
    'Compute electric flux $\\Phi_E = EA\\cos\\theta$, measuring $\\theta$ from the normal.',
    'State Gauss\u2019s law, $\\Phi_E = Q_{\\text{enc}}/\\varepsilon_0$, and read it as counting field lines.',
    'Choose a sphere, cylinder or pillbox to get the fields of a ball, a line and a sheet.',
    'Explain why a conductor has $E = 0$ inside and its excess charge on the surface.',
  ],
  beats: [
    // ------------------------------------------------ flux
    {
      id: 'flux-idea',
      title: 'Counting field lines',
      scene(s) {
        const lines = hLines(s, [130, 200, 270, 340, 410, 480]);
        const face = s.line(480, 110, 480, 500, { color: C.blue, width: 8, visible: false });
        const tilt = s.line(480 - 98, 300 - 169, 480 + 98, 300 + 169, { color: C.blue, width: 8, visible: false });
        const edge = s.line(300, 300, 660, 300, { color: C.blue, width: 8, visible: false });
        const bucket = s.tex('\\text{flux} \\sim \\text{rain into a bucket}', { x: 480, y: 535, size: 34, color: C.muted, visible: false });
        return { lines, face, tilt, edge, bucket };
      },
      steps: [
        {
          say: 'Field lines give us a way to count field. Electric flux through a surface is how much field pokes through it. Picture the number of field lines crossing it.',
          do: (s, o) => s.stagger(o.lines.map((l) => () => l.draw()), 120),
        },
        { say: 'A big surface facing the field head-on catches lots of lines.', do: (s, o) => o.face.draw() },
        {
          say: 'Tilt it, and it catches fewer. Turn it edge-on, and it catches none.',
          do: async (s, o) => {
            await s.all(o.face.fadeOut(), o.tilt.fadeIn());
            await s.all(o.tilt.fadeOut(), o.edge.fadeIn());
          },
        },
        {
          say: 'Think of flux as how much rain falls into a bucket. It depends on how hard it\'s raining, that\'s E, on the size of the opening, that\'s A, and on how the opening is tilted relative to the rain.',
          do: (s, o) => o.bucket.fadeIn(),
        },
      ],
    },
    {
      id: 'flux-formula',
      title: 'Flux through a flat area',
      scene(s) {
        const law = s.tex('\\Phi_E = EA\\cos\\theta', { x: 480, y: 90, size: 60, visible: false });
        const lines = hLines(s, [210, 290, 370], { x1: 120, x2: 840 });
        const sq = s.line(480 - 121, 290 - 70, 480 + 121, 290 + 70, { color: C.blue, width: 8, visible: false });
        const nrm = s.arrow(480, 290, 480 + 70 * 1.1, 290 - 121 * 1.1, { color: C.ink, width: 4, head: 14, visible: false });
        const nlab = s.tex('\\hat n', { x: 590, y: 165, size: 34, visible: false });
        const th = s.tex('\\theta', { x: 545, y: 258, size: 32, visible: false });
        const v0 = s.tex(`\\theta = 0:\\ \\Phi_E = (${TILT.E})(${fx(TILT.A, 2)}) = ${fx(TILT_0, 0)}\\ \\text{N}\\cdot\\text{m}^2/\\text{C}`, { x: 480, y: 480, size: 32, visible: false });
        const v60 = s.tex(`\\theta = 60^\\circ:\\ \\Phi_E = ${fx(TILT_0, 0)}\\times 0.5 = ${fx(TILT_60, 0)}\\ \\text{N}\\cdot\\text{m}^2/\\text{C}`, { x: 480, y: 540, size: 32, color: C.green, visible: false });
        return { law, lines, sq, nrm, nlab, th, v0, v60 };
      },
      steps: [
        { say: 'So for a flat area in a uniform field: the flux, $\\Phi_E${capital phi}, equals $EA\\cos\\theta${E times A times the cosine of theta}.', do: (s, o) => o.law.write() },
        {
          say: 'Theta is the angle between the field and the surface\'s normal, the line sticking straight out of it, not the surface itself.',
          do: async (s, o) => {
            await s.all(...o.lines.map((l) => l.draw()), o.sq.draw());
            await s.all(o.nrm.draw(), o.nlab.fadeIn(), o.th.fadeIn());
          },
        },
        { say: 'Here\'s a twenty centimeter square in a uniform field of a thousand newtons per coulomb. Face-on, the flux is forty.', do: (s, o) => o.v0.write() },
        { say: 'Tilt it to sixty degrees, and the flux halves to twenty, because the cosine of sixty is one half. At ninety degrees the field just skims along the surface, and the flux is zero.', do: (s, o) => o.v60.write() },
      ],
    },
    {
      id: 'edge-on',
      kind: 'try',
      title: 'Which angle?',
      say: 'Check the angle convention.',
      prompt: 'A flat card lies so that the uniform field **skims along its face** (the field is parallel to the card). What is the flux through it?',
      answer: { type: 'choice', value: 'zero' },
      choices: [
        { id: 'zero', label: 'Zero: the normal is at $90^\\circ$ to the field', why: 'Right: $\\cos 90^\\circ = 0$. No lines pierce the card.' },
        { id: 'max', label: '$EA$, the maximum: the field is at $0^\\circ$ to the card', why: 'The classic mistake: $\\theta$ is measured from the **normal**, not the surface.' },
        { id: 'half', label: '$EA/2$', why: 'That would need $\\theta = 60^\\circ$ from the normal.' },
        { id: 'neg', label: '$-EA$', why: 'Negative flux means the field enters against the normal, $\\theta = 180^\\circ$, face-on from behind.' },
      ],
      hint: 'Find the angle between the field and the card\u2019s **normal**.',
      solution: [
        'In $\\Phi_E = EA\\cos\\theta$ the angle is measured from the **normal**, the direction sticking straight out of the card.',
        'The field lies along the card, so it is perpendicular to the normal: $\\theta = 90^\\circ$, and $\\Phi_E = EA\\cos 90^\\circ = 0$.',
        'Check with the picture: the field lines skim past the card and none passes through it, so no flux.',
      ],
    },
    {
      id: 'flux-workout',
      kind: 'workout',
      title: 'Flux through a tilted square',
      say: 'Compute a flux, every line.',
      ...fluxItem({ E: 1500, side: 30, deg: 40 }),
      rubric: ['Converted the side to meters and squared it.', 'Used the angle from the normal in $\\cos\\theta$.', 'Gave the flux in N·m²/C.'],
      generate(rand) {
        return fluxItem({ E: rand.pick([500, 800, 1000, 1500, 2000, 2500]), side: rand.pick([10, 20, 25, 30, 40, 50]), deg: rand.pick([0, 20, 30, 45, 50, 60, 70]) });
      },
    },
    // ------------------------------------------------ Gauss's law
    {
      id: 'closed',
      title: 'Gauss\u2019s law',
      scene(s) {
        const q = pointCharge(s, 300, 300, 1, { label: '+Q', labelAt: 'below' });
        const g = gaussianSurface(s, { cx: 300, cy: 300, r: 150 }, { flux: 'out', n: 10 });
        const law = s.tex('\\Phi_E = \\oint \\vec E\\cdot d\\vec A = \\dfrac{Q_{\\text{enc}}}{\\varepsilon_0}', { x: 690, y: 200, size: 36, visible: false });
        const eps = s.tex(`\\varepsilon_0 = ${fx(EPS0 * 1e12, 2)}\\times 10^{-12}`, { x: 700, y: 310, size: 32, color: C.muted, visible: false });
        const out = pointCharge(s, 520, 470, 2, { label: '+2Q', labelAt: 'right' });
        const note = s.tex('\\text{outside: in} = \\text{out}', { x: 720, y: 400, size: 32, color: C.muted, visible: false });
        return { q, g, law, eps, out, note };
      },
      steps: [
        {
          say: 'Now wrap a surface all the way around something: a closed surface, like a balloon. By convention, flux leaving counts as positive, and flux entering counts as negative.',
          do: async (s, o) => {
            await o.q.fadeIn();
            await o.g.draw();
          },
        },
        {
          say: 'The net flux out of any closed surface equals the charge enclosed, divided by $\\varepsilon_0${epsilon naught}. The shape and size of the surface don\'t matter.',
          do: (s, o) => o.law.write(),
        },
        { say: 'Epsilon naught is the permittivity of free space, about eight point eight five times ten to the minus twelve.', do: (s, o) => o.eps.fadeIn() },
        {
          say: 'Charges outside contribute zero net flux, because their lines go in and come back out. Outside charges change the field on the surface, but not the net flux through it.',
          do: async (s, o) => {
            await o.out.fadeIn();
            await o.note.fadeIn();
          },
        },
      ],
    },
    {
      id: 'line-count',
      title: 'Counting lines in and out',
      scene(s) {
        const g = gaussianSurface(s, { x: 260, y: 140, w: 440, h: 320 });
        const start = s.arrow(380, 300, 760, 220, { color: C.orange, width: 3, head: 14, visible: false });
        const sDot = pointCharge(s, 380, 300, 1, { r: 22 });
        const end = s.arrow(160, 380, 560, 360, { color: C.orange, width: 3, head: 14, visible: false });
        const eDot = pointCharge(s, 580, 360, -1, { r: 22 });
        const pass = s.arrow(120, 200, 840, 170, { color: C.orange, width: 3, head: 14, visible: false });
        const sum = s.tex('\\text{lines out} - \\text{lines in} \\propto Q_{\\text{enc}}', { x: 480, y: 535, size: 36, visible: false });
        return { g, start, sDot, end, eDot, pass, sum };
      },
      steps: [
        { say: 'In the language of lines: every line that starts inside has to cross out.', do: async (s, o) => { await o.g.draw(); await o.sDot.fadeIn(); await o.start.draw(); } },
        { say: 'Every line that ends inside has to cross in.', do: async (s, o) => { await o.eDot.fadeIn(); await o.end.draw(); } },
        { say: 'And a line that just passes through crosses in once and out once.', do: (s, o) => o.pass.draw() },
        { say: 'So lines out, minus lines in, counts the charge inside. Field lines are only created and destroyed by charge.', do: (s, o) => o.sum.write() },
      ],
    },
    {
      id: 'double-radius',
      kind: 'try',
      title: 'Double the radius',
      say: 'Try the first checkpoint question.',
      prompt: 'A point charge sits at the center of a spherical Gaussian surface. You double the sphere\u2019s radius. What happens to the net electric flux through it?',
      answer: { type: 'choice', value: 'same' },
      choices: [
        { id: 'quarter', label: 'It drops to a quarter ($E$ goes as $1/r^2$)', why: 'E does drop to a quarter, but the area grows fourfold: the two cancel.' },
        { id: 'half', label: 'It halves', why: 'Nothing here goes as $1/r$; and flux depends only on the enclosed charge.' },
        { id: 'same', label: 'It stays the same', why: `Right: $\\Phi_E = Q_{\\text{enc}}/\\varepsilon_0$ and $Q_{\\text{enc}}$ did not change. For 1 nC it is ${fx(NC_FLUX, 0)} N·m²/C at any radius.` },
        { id: 'quadruple', label: 'It quadruples (the area goes as $r^2$)', why: 'The area does quadruple, but $E$ falls to a quarter on the bigger sphere.' },
      ],
      hint: 'Ask what changed inside the surface.',
      solution: [
        `Gauss\u2019s law: $\\Phi_E = Q_{\\text{enc}}/\\varepsilon_0$. Doubling the radius does not change the enclosed charge, so the flux is unchanged. For 1 nC it is $${fx(NC_FLUX, 0)}\\ \\text{N·m}^2/\\text{C}$ at any radius.`,
        'Check by hand: on the bigger sphere $E = kq/r^2$ is $\\tfrac14$ as strong, but the area $4\\pi r^2$ is $4\\times$ as big, so $EA$ is $(\\tfrac14)(4) = 1\\times$ the old flux.',
        'In line language: the same lines leave the charge, and every one of them crosses each sphere exactly once.',
      ],
    },
    {
      id: 'zero-flux',
      kind: 'try',
      title: 'Zero net flux',
      say: 'Pick every surface with zero net flux.',
      prompt: 'Select **every** closed surface with zero net electric flux through it.',
      figure(s) {
        surfacesFigure(s);
      },
      answer: { type: 'multi', value: ZERO_IDS },
      choices: QS.map((q) => ({
        id: q.id,
        label: q.id.toUpperCase(),
        why: QS_ENC[q.id] === 0
          ? `Yes: $Q_{\\text{enc}} = 0$. ${q.id === 'b' ? 'Lines still pass through, as many in as out.' : 'The $+2$ outside sends lines in one side and out the other.'}`
          : `No: $Q_{\\text{enc}} = ${fx(QS_ENC[q.id], 0)}$.${q.id === 'd' ? ' The $+2$ outside does not count.' : ''}`,
      })),
      hint: 'Net flux depends only on the charge **inside** each surface.',
      solution: [
        'Gauss\u2019s law: the net flux through a closed surface is $Q_{\\text{enc}}/\\varepsilon_0$, so it is zero exactly when the charge **inside** adds to zero. Charges outside never count: their lines enter and leave.',
        `Enclosed charges: A $${fx(QS_ENC.a, 0)}$, B $${fx(QS_ENC.b, 0)}$, C $${fx(QS_ENC.c, 0)}$, D $${fx(QS_ENC.d, 0)}$.`,
        'B encloses $+1$ and $-1$, C encloses nothing: both have zero net flux, even though field lines cross both. A and D (whose $+2$ is outside, so only the $-1$ counts) do not.',
      ],
    },
    {
      id: 'zero-not-field',
      kind: 'try',
      title: 'Zero flux, zero field?',
      say: 'A classic mistake to dodge.',
      prompt: 'A closed surface has zero net flux through it. What can you conclude?',
      answer: { type: 'choice', value: 'charge' },
      choices: [
        { id: 'field', label: '$E = 0$ everywhere on the surface', why: 'A neutral surface beside a charge has strong field all over it; just as much goes in as comes out.' },
        { id: 'charge', label: 'The net charge inside is zero', why: 'Right: that is all Gauss\u2019s law says.' },
        { id: 'none', label: 'There are no charges inside at all', why: 'Equal $+$ and $-$ charges inside also give zero net flux.' },
        { id: 'nothing', label: 'Nothing: flux and charge are unrelated', why: 'Gauss\u2019s law ties them exactly: $\\Phi_E = Q_{\\text{enc}}/\\varepsilon_0$.' },
      ],
      hint: 'Gauss\u2019s law constrains a sum over the whole surface, not each patch.',
      solution: [
        '$\\Phi_E = Q_{\\text{enc}}/\\varepsilon_0 = 0$ forces $Q_{\\text{enc}} = 0$: the **net** charge inside is zero. That could be no charge, or equal $+$ and $-$ charges.',
        'It says nothing about $E$ at each point: the flux is a sum over the whole surface. A neutral surface next to a charge has strong field everywhere on it, with the inward flux on one side exactly matching the outward flux on the other.',
      ],
    },
    {
      id: 'flux-blanks',
      kind: 'blanks',
      title: 'Flux, then field',
      say: 'Fill in the flux from a charge, then the field it implies.',
      prompt: `A $${BL.Q * 1e9}\\ \\text{nC}$ charge sits at the center of a sphere of radius $${BL.r}\\ \\text{m}$. Fill in the flux, then $E$ on the sphere.`,
      lines: [
        [{ tex: `\\Phi_E = \\dfrac{Q}{\\varepsilon_0} = \\dfrac{${BL.Q * 1e9}\\times 10^{-9}}{${fx(EPS0 * 1e12, 2)}\\times 10^{-12}} = \\blank{a}\\ \\text{N}\\cdot\\text{m}^2/\\text{C}`, blanks: { a: { answer: { type: 'number', value: BL_FLUX, tol: BL_FLUX * 0.01 }, hint: 'Divide the mantissas, then subtract the exponents: $10^{-9}/10^{-12} = 10^{3}$.' } } }],
        [{ tex: `E = \\dfrac{\\Phi_E}{4\\pi r^2} = \\blank{b}\\ \\text{N/C}`, blanks: { b: { answer: { type: 'number', value: BL_E, tol: BL_E * 0.015 }, hint: `By symmetry $E$ is the same all over the sphere, so the flux is just $E$ times the area $4\\pi (${BL.r})^2$.` } } }],
      ],
      solution: [
        `Gauss: the flux depends only on the enclosed charge: $\\Phi_E = \\dfrac{${BL.Q * 1e9}\\times 10^{-9}\\ \\text{C}}{${fx(EPS0 * 1e12, 2)}\\times 10^{-12}\\ \\text{C}^2/(\\text{N·m}^2)} = ${fx(BL_FLUX, 1)}\\ \\text{N}\\cdot\\text{m}^2/\\text{C}$.`,
        `The charge is at the center, so $\\vec E$ is radial and the same size everywhere on the sphere: $\\Phi_E = E\\cdot 4\\pi r^2$. With $4\\pi r^2 = 4\\pi(${BL.r}\\ \\text{m})^2 = ${fx(4 * Math.PI * BL.r ** 2, 4)}\\ \\text{m}^2$: $E = ${fx(BL_FLUX, 1)}/${fx(4 * Math.PI * BL.r ** 2, 4)} = ${fx(BL_E, 1)}\\ \\text{N/C}$.`,
        `Check: Coulomb\u2019s form gives the same, $kQ/r^2 = (8.99\\times 10^{9})(${BL.Q * 1e9}\\times 10^{-9})/(${BL.r})^2 = ${fx(pointE(BL.Q, BL.r), 1)}\\ \\text{N/C}$: Gauss\u2019s law and Coulomb\u2019s law are the same physics.`,
      ],
    },
    // ------------------------------------------------ symmetry
    {
      id: 'symmetry',
      title: 'Three symmetries, three laws',
      scene(s) {
        const ax = s.axes({ x: 640, y: 390, width: 480, height: 300, range: [0.3, 4, 0, 3], labels: false, visible: false });
        const t = (tex, x, y, color = C.ink) => s.tex(tex, { x, y, size: 32, color, visible: false });
        const gs = ax.graph(SYM.sphere, { domain: [0.58, 4], color: C.red, visible: false });
        const gl = ax.graph(SYM.line, { domain: [0.34, 4], color: C.orange, visible: false });
        const gp = ax.graph(SYM.plane, { domain: [0.3, 4], color: C.green, visible: false });
        const ls = t('\\text{sphere:}\\ E\\cdot 4\\pi r^2 = Q/\\varepsilon_0 \\Rightarrow E \\propto 1/r^2', 480, 55, C.red);
        const ll = t('\\text{cylinder:}\\ E\\cdot 2\\pi rL = \\lambda L/\\varepsilon_0 \\Rightarrow E \\propto 1/r', 480, 110, C.orange);
        const lp = t('\\text{pillbox:}\\ E\\cdot 2A = \\sigma A/\\varepsilon_0 \\Rightarrow E = \\sigma/2\\varepsilon_0', 480, 165, C.green);
        const xr = t('r', 890, 520, C.muted);
        const ye = t('E', 370, 250, C.muted);
        return { ax, gs, gl, gp, ls, ll, lp, xr, ye };
      },
      steps: [
        {
          say: 'Gauss\'s law is always true. But it only hands you the field when the charge is so symmetric that you can pick a surface where E has the same size everywhere, and points straight through it. Then the flux is just E times the area, and you solve for E.',
          do: (s, o) => s.all(o.ax.draw(), o.xr.fadeIn(), o.ye.fadeIn()),
        },
        { say: 'Around a point or a ball, the surface is a sphere, whose area grows as r squared, so the field falls as one over r squared.', do: async (s, o) => { await o.ls.write(); await o.gs.draw(); } },
        { say: 'Around a line, it\'s a cylinder, whose side grows as r, so the field falls as one over r.', do: async (s, o) => { await o.ll.write(); await o.gl.draw(); } },
        { say: 'And for a flat sheet, it\'s a little pillbox, whose ends don\'t grow at all. So the field is constant.', do: async (s, o) => { await o.lp.write(); await o.gp.draw(); } },
      ],
    },
    {
      id: 'shell',
      title: 'Outside and inside a shell',
      scene(s) {
        const ball = s.circle(300, 300, 110, { color: C.red, width: 6, visible: false });
        const signs = Array.from({ length: 10 }, (_, i) => s.tex('+', { x: 300 + 110 * Math.cos((i * Math.PI) / 5), y: 300 + 110 * Math.sin((i * Math.PI) / 5), size: 30, color: C.red, visible: false }));
        const outG = gaussianSurface(s, { cx: 300, cy: 300, r: 200 }, { flux: 'out', n: 10 });
        const inG = gaussianSurface(s, { cx: 300, cy: 300, r: 60 }, { fill: false });
        const outE = s.tex('r > R:\\ E = \\dfrac{kQ}{r^2}', { x: 720, y: 220, size: 40, visible: false });
        const inE = s.tex('r < R:\\ E = 0', { x: 720, y: 360, size: 40, color: C.green, visible: false });
        return { ball, signs, outG, inG, outE, inE };
      },
      steps: [
        { say: 'The sphere result has a bonus. Outside any spherically symmetric charge, a charged ball, a planet, a shell, the field is exactly that of a point charge at the center.', do: async (s, o) => { await o.ball.draw(); await s.all(...o.signs.map((x) => x.fadeIn())); await o.outG.draw(); await o.outE.write(); } },
        { say: 'Newton needed calculus to prove this for gravity; Gauss makes it one line.', do: (s, o) => o.outG.setFlux('out') },
        { say: 'And inside a uniform shell, the enclosed charge is zero, so the field is zero.', do: async (s, o) => { await o.inG.draw(); await o.inE.write(); } },
      ],
    },
    {
      id: 'shell-workout',
      kind: 'workout',
      title: 'Field of a charged shell',
      say: 'Use a Gaussian sphere on a charged shell.',
      ...shellItem({ Qn: 5, Rcm: 10, rcm: 25 }),
      rubric: [
        'Chose a spherical Gaussian surface through the point, concentric with the shell.',
        'Noted the point is outside, so the whole charge is enclosed.',
        'Computed $kQ/r^2$ with $r$ in meters, and stated $E = 0$ inside.',
      ],
      generate(rand) {
        const Rcm = rand.pick([5, 8, 10, 15, 20]);
        return shellItem({ Qn: rand.pick([1, 2, 3, 4, 5, 8, 10]), Rcm, rcm: Rcm + rand.pick([5, 10, 15, 20, 30, 50]) });
      },
    },
    {
      id: 'line-charge',
      kind: 'try',
      title: 'Line of charge',
      say: 'Use the cylinder result.',
      prompt: 'A long charged wire makes a field of $600\\ \\text{N/C}$ at $2\\ \\text{cm}$ from it. What is the field at $6\\ \\text{cm}$, **in N/C**?',
      answer: { type: 'number', value: LINE_AT6, tol: 0.5 },
      hint: 'A cylinder around a line: $E\\cdot 2\\pi rL = \\lambda L/\\varepsilon_0$. How does $E$ scale with $r$?',
      solution: [
        'Gauss with a coaxial cylinder: $E\\cdot 2\\pi rL = \\lambda L/\\varepsilon_0$, so $E = \\lambda/(2\\pi\\varepsilon_0 r)$ and $E \\propto 1/r$ (not $1/r^2$): the cylinder\u2019s side grows only as $r$.',
        `From $2$ cm to $6$ cm, $r$ triples, so $E$ is divided by $${fx(LINE_RATIO, 0)}$: $600/${fx(LINE_RATIO, 0)} = ${fx(LINE_AT6, 0)}\\ \\text{N/C}$.`,
        `Check: $Er$ stays fixed, $600\\times 2 = ${fx(LINE_AT6, 0)}\\times 6$. (A point charge would give $600/9 \\approx ${fx(LINE_POINT, 0)}$; a big sheet would still give $600$.)`,
      ],
    },
    {
      id: 'sheet-distance',
      kind: 'try',
      title: 'Farther from a sheet',
      say: 'Now a big flat sheet.',
      prompt: 'You stand $1\\ \\text{cm}$ from a large uniformly charged sheet, then move to $2\\ \\text{cm}$ (still close compared with its size). By what factor does $E$ change?',
      answer: { type: 'choice', value: 'same' },
      choices: [
        { id: 'quarter', label: '$\\tfrac14$', why: 'That is the point-charge law; a sheet has no $r$ in its field.' },
        { id: 'half', label: '$\\tfrac12$', why: 'That is the line-charge law, $1/r$.' },
        { id: 'same', label: `$${fx(SHEET_RATIO, 0)}$: unchanged`, why: 'Right: $E = \\sigma/2\\varepsilon_0$, whatever the distance. The pillbox end does not grow with distance.' },
        { id: 'double', label: '$2$', why: 'Fields of charge never grow as you move away.' },
      ],
      hint: 'Draw a pillbox through the sheet. Does its end area depend on how far it reaches?',
      solution: [
        'Symmetry: a large flat sheet looks the same from every point at a given distance, so $\\vec E$ points straight away from it. A pillbox through the sheet has flux only through its two ends: $E\\cdot 2A$.',
        'Gauss: $E\\cdot 2A = \\sigma A/\\varepsilon_0$, so $E = \\sigma/2\\varepsilon_0$.',
        'No distance appears: making the pillbox longer does not change its end area or the charge inside. So the field stays the same, factor 1 (as long as you stay close compared with the sheet\u2019s size).',
      ],
    },
    {
      id: 'derive-line',
      kind: 'workout',
      title: 'Derive the line-charge field',
      say: 'Derive the field of a long line of charge with Gauss\'s law.',
      prompt: 'A long straight wire carries charge $\\lambda$ per unit length. Using Gauss\u2019s law with a well-chosen surface, derive $E(r)$ at distance $r$. Justify why $E$ can be pulled out of the flux integral and why the end caps contribute nothing.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'Start from symmetry: which way can $\\vec E$ point near a long straight wire, and what can its size depend on?',
        'Use a cylinder of radius $r$ and length $L$, coaxial with the wire. Treat the curved side and the two flat ends separately.',
        'On the ends $\\vec E$ skims along the surface; on the side it is parallel to the normal and constant. The enclosed charge is $\\lambda L$.',
      ],
      solution: [
        '**Symmetry:** the wire looks the same from every angle around it and from every point along it, so $\\vec E$ must point radially (straight out from the wire) and its size can depend only on $r$.',
        '**Surface:** a Gaussian cylinder of radius $r$ and length $L$, coaxial with the wire. On the flat ends $\\vec E$ is radial, so it lies along the surface ($\\theta = 90^\\circ$ from the end\u2019s normal): zero flux through them.',
        '**Side:** on the curved side $\\vec E$ is parallel to the normal and, at fixed $r$, the same size everywhere, so it comes out of the sum: $\\Phi_E = E\\cdot 2\\pi rL$ (side area $2\\pi r\\times L$).',
        '**Gauss:** the enclosed charge is $\\lambda L$, so $E\\cdot 2\\pi rL = \\lambda L/\\varepsilon_0$ and $E = \\dfrac{\\lambda}{2\\pi\\varepsilon_0 r} = \\dfrac{2k\\lambda}{r}$ (using $k = 1/4\\pi\\varepsilon_0$).',
        '**Check:** $L$ cancelled, as it must for an infinite wire. Units: $(\\text{C/m})/(\\text{C}^2/(\\text{N·m}^2)\\cdot\\text{m}) = \\text{N/C}$. And $E \\propto 1/r$, slower than a point charge\u2019s $1/r^2$.',
      ],
      rubric: [
        'Argued the field is radial with constant size on a cylinder.',
        'Showed the end caps carry zero flux.',
        'Wrote the side flux as $E\\cdot 2\\pi rL$ and the enclosed charge as $\\lambda L$.',
        'Solved for $E = \\lambda/(2\\pi\\varepsilon_0 r)$.',
      ],
    },
    // ------------------------------------------------ conductors
    {
      id: 'conductor',
      title: 'A conductor cancels the field inside',
      scene(s) {
        const lines = hLines(s, [180, 240, 300, 360, 420]);
        const ball = s.circle(480, 300, 140, { color: C.muted, width: 5, fill: 'rgba(150,150,150,0.15)', visible: false });
        const neg = Array.from({ length: 6 }, (_, i) => { const a = Math.PI * (0.62 + (0.76 * i) / 5); return s.tex('-', { x: 480 + 125 * Math.cos(a), y: 300 - 125 * Math.sin(a), size: 34, color: C.blue, visible: false }); });
        const pos = Array.from({ length: 6 }, (_, i) => { const a = Math.PI * (-0.38 + (0.76 * i) / 5); return s.tex('+', { x: 480 + 125 * Math.cos(a), y: 300 - 125 * Math.sin(a), size: 34, color: C.red, visible: false }); });
        const ein = vector(s, 420, 300, 540, 300, { kind: 'E', label: '\\vec E_{\\text{in}}' });
        const pct = s.tex('100\\%', { x: 480, y: 500, size: 36, visible: false });
        const zero = s.tex('E_{\\text{in}} = 0', { x: 480, y: 478, size: 36, color: C.green, visible: false });
        const cav = s.circle(480, 300, 60, { color: C.muted, width: 3, dash: true, visible: false });
        const cage = s.tex('\\text{Faraday cage}', { x: 480, y: 545, size: 32, color: C.muted, visible: false });
        const broken = [180, 240, 300, 360, 420].flatMap((y) => { const dx = Math.sqrt(140 * 140 - (y - 300) ** 2); return [s.line(60, y, 480 - dx, y, { color: C.orange, width: 3, visible: false }), s.arrow(480 + dx, y, 900, y, { color: C.orange, width: 3, head: 14, visible: false })]; });
        return { lines, ball, neg, pos, ein, pct, zero, cav, cage, broken };
      },
      steps: [
        {
          say: 'A conductor, any metal, has electrons that are free to move. A neutral metal ball is dropped into a uniform field. For the first instant, the field lines go straight through it.',
          do: async (s, o) => { await s.all(...o.lines.map((l) => l.draw())); await o.ball.fadeIn(); await s.all(o.ein.draw(), o.pct.fadeIn()); },
        },
        {
          say: 'Electrons pile up on the left surface, and leave uncovered positive ions on the right. That separated charge makes its own field inside the metal, pointing left, which cancels part of the applied field.',
          do: async (s, o) => { await s.all(...o.neg.slice(0, 3).map((m) => m.fadeIn()), ...o.pos.slice(0, 3).map((m) => m.fadeIn())); await s.all(o.ein.pointTo(456, 300, 504, 300), o.pct.setTex?.('60\\%')); },
        },
        {
          say: 'Equilibrium: the field inside is zero. With no field, there\'s no force on the free electrons, so they stop moving. And the ball is still neutral overall; the charge has only moved to the surface.',
          do: async (s, o) => { await s.all(...o.neg.slice(3).map((m) => m.fadeIn()), ...o.pos.slice(3).map((m) => m.fadeIn())); await s.all(o.ein.fadeOut(), o.pct.fadeOut(), ...o.lines.map((l) => l.fadeOut()), ...o.broken.map((l) => l.fadeIn())); await o.zero.write(); },
        },
        {
          say: 'Now hollow it out. The empty cavity has zero field too, whatever the field outside does. That\'s a Faraday cage: a car in a lightning storm, the metal mesh in a microwave door, a shielded cable.',
          do: async (s, o) => { await o.cav.draw(); await o.cage.fadeIn(); },
        },
      ],
    },
    {
      id: 'conductor-gauss',
      title: 'Where the charge sits',
      scene(s) {
        const ball = s.circle(210, 300, 150, { color: C.muted, width: 5, visible: false });
        const g = gaussianSurface(s, { cx: 210, cy: 300, r: 120 }, { fill: false });
        const facts = [
          '1.\\ E = 0 \\text{ inside the metal}',
          '2.\\ \\text{excess charge on the surface}',
          '3.\\ E_\\perp = \\sigma/\\varepsilon_0 \\text{ just outside}',
          '4.\\ \\text{a closed shell shields its inside}',
        ].map((t, i) => s.tex(t, { x: 390, y: 160 + 90 * i, size: 30, anchor: [0, 0.5], visible: false }));
        return { ball, g, facts };
      },
      steps: [
        { say: 'Gauss\'s law finishes the argument. Draw a Gaussian surface just inside the metal.', do: async (s, o) => { await o.ball.draw(); await o.g.draw(); } },
        { say: 'The field is zero everywhere on it, so the flux is zero, so the enclosed charge is zero. Any excess charge on a conductor sits on its outer surface.', do: (s, o) => s.all(o.facts[0].fadeIn(), o.facts[1].fadeIn()) },
        {
          say: 'The field just outside is perpendicular to the surface, with size $\\sigma/\\varepsilon_0${sigma over epsilon naught}. And a closed metal shell shields its inside.',
          do: (s, o) => s.stagger([() => o.facts[2].fadeIn(), () => o.facts[3].fadeIn()], 500),
        },
      ],
    },
    {
      id: 'conductor-charge',
      kind: 'try',
      title: 'Charge on a metal sphere',
      say: 'Try the conductor question.',
      prompt: 'You put extra negative charge on a solid metal sphere. Once things settle, where is that charge and what is $E$ inside the metal?',
      answer: { type: 'choice', value: 'surface-zero' },
      choices: [
        { id: 'volume', label: 'Spread evenly through the volume; $E$ inside points inward', why: 'Any field inside would keep pushing free electrons: not equilibrium.' },
        { id: 'surface-zero', label: 'On the outer surface; $E = 0$ everywhere inside the metal', why: 'Right: $E = 0$ inside, so a Gaussian surface just inside encloses no charge.' },
        { id: 'center', label: 'Concentrated at the center; $E$ inside is strongest there', why: 'Like charges push each other as far apart as they can: outward, not inward.' },
        { id: 'surface-kq', label: 'On the outer surface; $E$ inside is $kQ/r^2$, as for a point charge', why: 'The location is right, but $kQ/r^2$ holds only outside. Inside the metal $E = 0$.' },
      ],
      hint: 'What must $E$ be inside the metal for free electrons to stop moving?',
      solution: [
        'Equilibrium means the free electrons have stopped moving. Any field inside the metal would push them, so $E = 0$ everywhere inside the metal.',
        'Gauss: a Gaussian surface just inside the metal has $E = 0$ at every point, so zero flux, so it encloses zero net charge. The excess cannot be inside it: it sits on the outer surface. (Physically, the extra electrons repel each other as far apart as they can get.)',
        'Outside, the charge is spherically symmetric, so the sphere acts like a point charge, $kQ/r^2$; inside the metal, $E = 0$.',
      ],
    },
    {
      id: 'cavity',
      kind: 'try',
      title: 'Inside a metal box',
      say: 'One more about shielding.',
      prompt: 'An empty, closed metal box sits near a strongly charged rod. What is the field in the empty space inside the box?',
      answer: { type: 'choice', value: 'zero' },
      choices: [
        { id: 'zero', label: 'Zero, whatever the rod does', why: 'Right: charges on the outer surface rearrange to cancel the field everywhere inside. That is a Faraday cage.' },
        { id: 'same', label: 'The same as without the box', why: 'Metal is not transparent to static fields: its free charges move until the inside field is gone.' },
        { id: 'weaker', label: 'Weaker, but not zero', why: 'In equilibrium the cancellation is exact, not partial.' },
        { id: 'stronger', label: 'Stronger, because charge collects on the box', why: 'The induced charge sits on the outside and makes the inside field zero.' },
      ],
      hint: 'Think of a Gaussian surface inside the metal walls, around the cavity.',
      solution: [
        'In equilibrium the metal walls have $E = 0$ inside them. A Gaussian surface drawn within the walls, around the cavity, therefore has zero flux and encloses zero net charge: the cavity is empty, so the inner wall carries no net charge.',
        'Could the inner wall still have a $+$ patch and an equal $-$ patch? Then a field line would run across the cavity from $+$ to $-$. Follow it across, and come back through the metal, where $E = 0$: the field would do net work on a charge around that closed loop, impossible for a conservative force. So no such patches.',
        'No charge inside and none on the cavity wall: $E = 0$ in the cavity, whatever the rod does. The induced charge sits on the box\u2019s outer surface. That is a Faraday cage.',
      ],
    },
    {
      id: 'no-symmetry',
      kind: 'try',
      title: 'When Gauss doesn\u2019t help',
      say: 'Last trap: using Gauss where it can\'t give the field.',
      prompt: 'You draw a cube around a single point charge placed off-center inside it. Which statement is true?',
      answer: { type: 'choice', value: 'flux-only' },
      choices: [
        { id: 'flux-only', label: 'The total flux is $Q/\\varepsilon_0$, but $E$ cannot be found from it', why: 'Right: the law holds, but $E$ varies over the cube, so it cannot come out of the sum.' },
        { id: 'e-area', label: '$E = Q/(\\varepsilon_0 \\cdot 6a^2)$ on every face', why: 'That assumes $E$ is constant and perpendicular over the surface, which fails for a cube.' },
        { id: 'fails', label: 'Gauss\u2019s law fails for cubes', why: 'Gauss\u2019s law holds for any closed surface.' },
        { id: 'depends', label: 'The total flux depends on where the charge sits', why: 'Only whether it is inside matters.' },
      ],
      hint: 'Separate "is the law true?" from "can I solve it for $E$?"',
      solution: [
        'Gauss\u2019s law holds for every closed surface: the total flux through the cube is $Q/\\varepsilon_0$, wherever inside the charge sits.',
        'To get $E$ out you need $\\oint \\vec E\\cdot d\\vec A = E\\times(\\text{area})$, which requires $E$ to be the same size and perpendicular everywhere on the surface. On a cube around an off-center charge, $E$ changes in size and angle from point to point, so one number for the flux cannot be undone into the field at each point.',
      ],
    },
    {
      id: 'explain-gauss',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, explain the big picture in your own words.',
      prompt: 'A charged metal sphere sits on an insulating stand. Explain, using Gauss\u2019s law, why its excess charge ends up on the surface, why the field outside is $kQ/r^2$, and why that same law could not give you the field of a charged cube.',
      points: [
        'In equilibrium free charges stop moving, so $E = 0$ inside the metal.',
        'A Gaussian surface just inside the metal has zero flux, so it encloses no net charge: the excess sits on the surface.',
        'Outside, spherical symmetry makes $E$ constant on a concentric sphere: $E\\cdot 4\\pi r^2 = Q/\\varepsilon_0$ gives $kQ/r^2$.',
        'A cube lacks that symmetry: the law is true, but $E$ varies over any surface, so it cannot be pulled out of the flux.',
      ],
    },
  ],
};
