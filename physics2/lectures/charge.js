import { C } from '../../lectern/src/core/stage.js';
import { K, E_CHARGE, G_EARTH, coulomb, forceRatio, netCoulomb, zeroFieldBetween, chargeCount } from '../model/electric.js';
import { forceOn } from '../model/fields.js';
import { pointCharge, chargeTex, chargeRadius, vector, distance } from '../lib/phys.js';

// ---------------------------------------------------------------- data (every number from the model)

const fx = (v, d = 2) => (+v.toFixed(d)).toString().replace('-', '\u2212');
/** Three significant figures, plain decimal, trailing zeros kept (1.80, 3.00); whole numbers from 1000 up. */
const s3 = (v) => (Math.abs(v) >= 1000 ? String(Math.round(v)) : v.toPrecision(3)).replace('-', '\u2212');
const sci = (x, d = 2) => {
  const [m, e] = x.toExponential(d).split('e');
  return `${m}\\times 10^{${Number(e)}}`;
};

// "How the force scales": frames of { q1, q2, r (units of r0) }
const SCALE_FRAMES = [
  { q1: 1, q2: 1, r: 1 },
  { q1: 1, q2: 1, r: 2 },
  { q1: 1, q2: 1, r: 1 },
  { q1: 3, q2: 1, r: 1 },
  { q1: 3, q2: 1, r: 0.5 },
  { q1: 1, q2: -1, r: 1 },
].map((f) => ({ ...f, F: forceRatio(f) }));
const TRIPLE_R = 1 / forceRatio({ r: 3 });
const BOTH_DOUBLE = forceRatio({ q1: 2, q2: 2, r: 2 });

// superposition demo (figure units, k = 1): the sandbox's starting trio, moved onto the stage
const TRIO = [
  { x: 230, y: 330, q: 2 },
  { x: 520, y: 200, q: -1 },
  { x: 610, y: 440, q: 1 },
];
const pairF = (cs, i, j) => forceOn([cs[i], cs[j]], 0);
const TRIO_NET = TRIO.map((_, i) => forceOn(TRIO, i));
const TRIO_PART = TRIO.map((_, i) => TRIO.map((__, j) => (i === j ? null : pairF(TRIO, i, j))));
const TRIO_MAX = Math.max(...TRIO_NET.map((f) => Math.hypot(...f)));
const TSCALE = 150 / TRIO_MAX; // px per unit force, linear so pieces add head to tail

// biggest-net pick: +1, -2, +1 on a line (source spacing 200 and 120)
const PICK = [
  { x: 60, y: 70, q: 1 },
  { x: 260, y: 70, q: -2 },
  { x: 380, y: 70, q: 1 },
];
const PICK_MAG = PICK.map((_, i) => Math.hypot(...forceOn(PICK, i)));
const PICK_IDS = ['left', 'mid', 'right'];
const BIGGEST = PICK_IDS[PICK_MAG.indexOf(Math.max(...PICK_MAG))];
const rel = (i) => fx(PICK_MAG[i] / PICK_MAG[0], 1);
// each charge's two pieces, signed x components (k = 1, figure units), scaled so the left charge's net is 1
const PICK_PIECES = PICK.map((_, i) => PICK.map((__, j) => (i === j ? null : pairF(PICK, i, j)[0] / PICK_MAG[0])).filter((v) => v !== null));
const pieceTex = (v) => `${v > 0 ? '+' : '-'}${fx(Math.abs(v), 2)}`;

// lab: +5 nC on +1 nC at 2 m
const F0_LAB = coulomb(5e-9, 1e-9, 2);

// blanks: the same F0 in nN, then scaled
const B0 = F0_LAB * 1e9;
const B_FAR = coulomb(5e-9, 1e-9, 4) * 1e9;
const B_TWELVE = coulomb(5e-9, 3e-9, 1) * 1e9;

// quantization
const PROTON_COUNT = chargeCount(4.806e-19);

// zero-force point between two like charges (derivation)
const ZP = { q1: 4, q2: 1, d: 0.3 };
const ZX = zeroFieldBetween(ZP.q1, ZP.q2, ZP.d);

// ---------------------------------------------------------------- interlude items

function pairItem({ q1, q2, rcm }) {
  const F = Math.abs(coulomb(q1 * 1e-6, q2 * 1e-6, rcm / 100));
  const r = rcm / 100;
  const a1 = Math.abs(q1);
  const a2 = Math.abs(q2);
  const top = K * a1 * 1e-6 * a2 * 1e-6; // k|q1||q2|, N·m²
  const like = q1 * q2 > 0;
  return {
    prompt: `A $${q1 > 0 ? '+' : '-'}${a1}\\ \\mu\\text{C}$ charge and a $${q2 > 0 ? '+' : '-'}${a2}\\ \\mu\\text{C}$ charge are $${rcm}\\ \\text{cm}$ apart. How big is the force on each, **in newtons**? Use $k = 8.99\\times 10^{9}\\ \\text{N·m}^2/\\text{C}^2$.`,
    answer: { type: 'number', value: F, tol: F * 0.015 },
    hints: [
      'Coulomb\u2019s law gives the size from the magnitudes alone, $F = k|q_1||q_2|/r^2$; the signs only decide attract or repel.',
      `Work in SI, because $k$ is in N·m²/C²: $|q_1| = ${a1}\\times 10^{-6}\\ \\text{C}$, $|q_2| = ${a2}\\times 10^{-6}\\ \\text{C}$, $r = ${fx(r, 3)}\\ \\text{m}$. Square $r$ before you divide.`,
      `The top is $k|q_1||q_2| = ${s3(top)}\\ \\text{N·m}^2$ and $r^2 = ${s3(r * r)}\\ \\text{m}^2$: divide one by the other.`,
    ],
    solution: [
      `**Asked:** the size of the force between the charges. The signs are ${like ? 'alike, so they **repel**: each is pushed away from the other' : 'opposite, so they **attract**: each is pulled toward the other'}.`,
      '**Law:** Coulomb\u2019s law for two point charges, $F = k\\dfrac{|q_1||q_2|}{r^2}$. Only magnitudes go in (the direction came from the signs), and every quantity must be in SI because $k$ is in N·m²/C².',
      `**Substitute:** $|q_1| = ${a1}\\times 10^{-6}\\ \\text{C}$, $|q_2| = ${a2}\\times 10^{-6}\\ \\text{C}$, $r = ${rcm}\\ \\text{cm} = ${fx(r, 3)}\\ \\text{m}$: $$F = \\dfrac{(8.99\\times 10^{9}\\ \\text{N·m}^2/\\text{C}^2)(${a1}\\times 10^{-6}\\ \\text{C})(${a2}\\times 10^{-6}\\ \\text{C})}{(${fx(r, 3)}\\ \\text{m})^2}$$`,
      `**Compute:** the top is $${s3(top)}\\ \\text{N·m}^2$ and $r^2 = ${s3(r * r)}\\ \\text{m}^2$, so $F = ${s3(top)}/${s3(r * r)} = ${s3(F)}\\ \\text{N}$ (three significant figures).`,
      `**Check:** units $(\\text{N·m}^2/\\text{C}^2)(\\text{C}^2)/\\text{m}^2 = \\text{N}$. By Newton\u2019s third law **both** charges feel this same $${s3(F)}\\ \\text{N}$, in opposite directions.`,
    ],
    data: { q1, q2, rcm, F },
  };
}

function lineItem({ qa, qb, qc, da, db }) {
  // charges in µC on the x axis: a at -da, b (target) at 0, c at +db (cm)
  const cs = [
    { x: -da / 100, y: 0, q: qa * 1e-6 },
    { x: 0, y: 0, q: qb * 1e-6 },
    { x: db / 100, y: 0, q: qc * 1e-6 },
  ];
  const Fx = netCoulomb(cs, 1)[0];
  const Fa = (K * qa * qb * 1e-12) / (da / 100) ** 2; // > 0 pushes b right (away from a)
  const Fc = -(K * qc * qb * 1e-12) / (db / 100) ** 2; // > 0 from c repulsion pushes b left
  const s = (q) => `${q > 0 ? '+' : '-'}${Math.abs(q)}`;
  const piece = (side, q, d, F) => {
    const rep = q * qb > 0;
    return `**From the ${side} charge** (${d} cm $= ${fx(d / 100, 2)}$ m away): $|F| = \\dfrac{(8.99\\times 10^{9})(${Math.abs(q)}\\times 10^{-6})(${Math.abs(qb)}\\times 10^{-6})}{(${fx(d / 100, 2)})^2} = ${s3(Math.abs(F))}\\ \\text{N}$. ${rep ? 'Like signs repel, so it pushes the middle charge **away from** the' : 'Unlike signs attract, so it pulls the middle charge **toward** the'} ${side} charge: toward ${F > 0 ? '$+x$, so $+' : '$-x$, so $-'}${s3(Math.abs(F))}\\ \\text{N}$.`;
  };
  return {
    prompt: `Three charges on the $x$ axis: $${s(qa)}\\ \\mu\\text{C}$ at $x = -${da}\\ \\text{cm}$, $${s(qb)}\\ \\mu\\text{C}$ at the origin, and $${s(qc)}\\ \\mu\\text{C}$ at $x = +${db}\\ \\text{cm}$. What is the net force on the middle charge, **in newtons**, with $+$ meaning toward $+x$?`,
    answer: { type: 'number', value: Fx, tol: Math.abs(Fx) * 0.015 },
    hints: [
      'Superposition: find each pair force with Coulomb\u2019s law separately, as if the third charge were not there, then add them as vectors.',
      'All three charges are on one line, so each force is a signed $x$ component. Get its sign from the picture: repel means away from the other charge, attract means toward it.',
      `The left charge alone gives $${Fa > 0 ? '+' : '-'}${s3(Math.abs(Fa))}\\ \\text{N}$ on the middle one. Find the right charge\u2019s force the same way and add, signs included.`,
    ],
    solution: [
      '**Asked:** the net force on the middle charge, a signed $x$ component ($+$ = toward $+x$). Two charges act on it, both along the axis.',
      '**Law:** superposition. Each pair obeys Coulomb\u2019s law, $|F| = k|q_1||q_2|/r^2$, regardless of the third charge; the net force is their vector sum, which on a line is a signed sum.',
      piece('left', qa, da, Fa),
      piece('right', qc, db, Fc),
      `**Add:** $F_{\\text{net}} = (${s3(Fa)}\\ \\text{N}) + (${s3(Fc)}\\ \\text{N}) = ${s3(Fx)}\\ \\text{N}$, i.e. $${s3(Math.abs(Fx))}\\ \\text{N}$ toward ${Fx > 0 ? '$+x$' : '$-x$'}.`,
      `**Check:** ${Fa * Fc > 0 ? 'both pieces point the same way, so here (and only because of that) the sizes simply add' : 'the pieces point opposite ways, so the sizes subtract and the net follows the larger piece; adding the magnitudes blindly would be the classic mistake'}. The net points toward ${Fx > 0 ? '$+x$' : '$-x$'}, the way of the ${Math.abs(Fa) > Math.abs(Fc) ? 'left' : 'right'} charge\u2019s larger force.`,
    ],
    data: { qa, qb, qc, da, db, Fx, Fa, Fc },
  };
}

const PAIR0 = pairItem({ q1: 3, q2: -5, rcm: 12 });
const LINE0 = lineItem({ qa: 2, qb: 1, qc: -3, da: 10, db: 15 });

// ---------------------------------------------------------------- figure helpers

const PAIR_Y = 300;
const PAIR_CX = 480;
const R0PX = 260;
const FBASE = 21; // px of arrow for F0, so 12F0 still fits at true scale
const fLen = (F) => Math.abs(F) * FBASE;

/** The two charges and their force arrows for frame f. Returns positions and arrow ends. */
function pairGeom(f) {
  const x1 = PAIR_CX - (f.r * R0PX) / 2;
  const x2 = PAIR_CX + (f.r * R0PX) / 2;
  const dir = Math.sign(f.F) || 1; // repulsion: 1 pushed left, 2 right
  const len = fLen(f.F);
  const r1 = chargeRadius(f.q1) + 6;
  const r2 = chargeRadius(f.q2) + 6;
  const a1 = dir > 0 ? [x1 - r1, PAIR_Y, x1 - r1 - len, PAIR_Y] : [x1 + r1, PAIR_Y, x1 + r1 + len, PAIR_Y];
  const a2 = dir > 0 ? [x2 + r2, PAIR_Y, x2 + r2 + len, PAIR_Y] : [x2 - r2, PAIR_Y, x2 - r2 - len, PAIR_Y];
  return { x1, x2, a1, a2 };
}
const fTex = (F) => `F = ${F === 1 || F === -1 ? '' : fx(Math.abs(F), 2)}F_0${F < 0 ? '\\ \\text{(attract)}' : ''}`;
const qTex = (q) => `${q > 0 ? '+' : '-'}${Math.abs(q)}`;

function pickFigure(s) {
  PICK.forEach((c, i) => {
    pointCharge(s, 150 + 1.8 * c.x, 300, c.q, { label: qTex(c.q), visible: true });
    s.tex(`\\text{${PICK_IDS[i]}}`, { x: 150 + 1.8 * c.x, y: 220, size: 30, color: C.muted, visible: true });
  });
}

// ---------------------------------------------------------------- Why? (prepared explanations, CONTRACT.md "Scene beat")

// "a few electrons": a 1 nC static charge against the electrons in one gram of water (10 per molecule, 18.015 g/mol)
const PER_NC = 1e-9 / E_CHARGE;
const WATER_ELECTRONS = (1 / 18.015) * 10 * 6.022e23;
const ONE_IN = WATER_ELECTRONS / PER_NC;
// two 1 C charges 1 m apart: k newtons, as a weight in tonnes
const K_TONNES = Math.round(K / G_EARTH / 1000 / 1e4) * 1e4;
const thousands = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\\,');

const WHY = {
  electrons: {
    title: 'What moves when something gets charged, and how little',
    figure(s) {
      s.rect(90, 170, 330, 230, { color: C.muted, width: 3 });
      s.rect(540, 170, 330, 230, { color: C.muted, width: 3 });
      const protons = [[150, 230], [255, 230], [360, 230], [150, 340], [255, 340], [360, 340]];
      protons.forEach(([x, y]) => {
        pointCharge(s, x, y, 1, { r: 17, visible: true });
        pointCharge(s, x + 450, y, 1, { r: 17, visible: true });
      });
      // 4 electrons left (6 − 4 = +2e), 8 right (6 − 8 = −2e)
      [[130, 285], [205, 285], [280, 285], [355, 285]].forEach(([x, y]) => pointCharge(s, x, y, -1, { r: 15, visible: true }));
      [[580, 285], [655, 285], [730, 285], [805, 285], [652, 190], [757, 190], [652, 382], [757, 382]]
        .forEach(([x, y]) => pointCharge(s, x, y, -1, { r: 15, visible: true }));
      s.arrow(330, 120, 630, 120, { color: C.blue, width: 3 });
      s.tex('\\text{2 electrons move}', { x: 480, y: 80, size: 30, color: C.blue });
      s.tex('6 - 4 = +2e', { x: 255, y: 450, size: 34, color: C.red });
      s.tex('6 - 8 = -2e', { x: 705, y: 450, size: 34, color: C.blue });
      s.tex('\\text{total } (+2e) + (-2e) = 0', { x: 480, y: 535, size: 32, color: C.muted });
    },
    body: [
      '**Neutral is balanced, not empty.** Every atom has as many electrons ($-e$ each) as protons ($+e$ each). An ordinary object is full of both kinds of charge; they just add to zero. In the drawing each block has $6$ protons and started with $6$ electrons.',
      '**Only electrons move.** Protons sit inside nuclei, held by the strong nuclear force. The outer electrons of an atom are held loosely, so rubbing, touching or a wire moves *electrons*. Two electrons going from the left block to the right one leave the left block with $6 - 4 = +2e$ and the right with $6 - 8 = -2e$.',
      '**Conservation.** Nothing was created: the $+2e$ and the $-2e$ add to zero, the total you started with. Charging by rubbing always makes equal and opposite charges, like a balloon and the hair it was rubbed on.',
      `**"A few."** A typical static charge is about $1\\ \\text{nC}$: $10^{-9}/(1.602\\times 10^{-19}) \\approx ${fx(PER_NC / 1e9, 1)}$ billion electrons. One gram of water holds about $${sci(WATER_ELECTRONS, 1)}$ electrons, so that is roughly one electron in $${fx(ONE_IN / 1e12, 0)}$ trillion. Charging something barely touches its electrons.`,
    ],
  },
  square: {
    title: 'Why the distance is squared',
    figure(s) {
      const cx = 290;
      const cy = 300;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6 + Math.PI / 12;
        s.line(cx + 38 * Math.cos(a), cy + 38 * Math.sin(a), cx + 250 * Math.cos(a), cy + 250 * Math.sin(a), { color: C.orange, width: 2.5 });
      }
      s.circle(cx, cy, 110, { color: C.muted, width: 2.5, dash: '9 7' });
      s.circle(cx, cy, 220, { color: C.muted, width: 2.5, dash: '9 7' });
      pointCharge(s, cx, cy, 1, { visible: true });
      // radius labels on a patch of background, so the lines pass behind them
      for (const [t, r] of [['r', 110], ['2r', 220]]) {
        s.rect(cx + r - 22, cy - 20, 44, 40, { color: C.bg, width: 0, fill: C.bg });
        s.tex(t, { x: cx + r, y: cy, size: 32, color: C.muted });
      }
      s.tex('r:\\ \\ 4\\pi r^2', { x: 760, y: 170, size: 34 });
      s.tex('2r:\\ \\ 4 \\times 4\\pi r^2', { x: 760, y: 280, size: 34 });
      s.tex('F \\to \\tfrac14 F', { x: 760, y: 400, size: 40, color: C.orange });
    },
    body: [
      '**Picture the influence spreading.** A charge acts equally in every direction, like light leaving a bulb. Whatever it does at a distance $r$ is shared over a sphere of radius $r$, whose area is $4\\pi r^2$.',
      '**Twice as far, four times the area.** At $2r$ the sphere has area $4\\pi(2r)^2 = 4 \\times 4\\pi r^2$. The same total influence spread over four times the area leaves each spot a quarter of it, so a charge sitting there feels a quarter of the force: $F \\propto 1/r^2$.',
      '**Same reason elsewhere.** Anything spreading from a point into three-dimensional space thins out this way: the brightness of a bulb, the loudness of a speaker, gravity. That is why Coulomb\u2019s law looks like Newton\u2019s.',
      '**A picture, backed by measurement.** The square is measured, not assumed (Coulomb used a torsion balance; modern experiments confirm the power is $2$ to extraordinary precision). This same spreading picture becomes Gauss\u2019s law in the third lecture.',
    ],
  },
  k: {
    title: 'What $k$ does, and why it is so big',
    figure(s) {
      pointCharge(s, 300, 250, 1, { label: '+1\\ \\text{C}', labelAt: 'above', visible: true });
      pointCharge(s, 660, 250, 1, { label: '+1\\ \\text{C}', labelAt: 'above', visible: true });
      vector(s, 266, 250, 160, 250, { label: false, visible: true });
      vector(s, 694, 250, 800, 250, { label: false, visible: true });
      distance(s, 300, 320, 660, 320, { label: '1\\ \\text{m}', visible: true });
      s.tex('F = 8.99\\times 10^{9}\\ \\text{N}', { x: 480, y: 440, size: 40 });
      s.tex(`\\approx \\text{the weight of } ${thousands(K_TONNES)}\\ \\text{tonnes}`, { x: 480, y: 525, size: 32, color: C.muted });
    },
    body: [
      '**Units.** $|q_1||q_2|/r^2$ is in $\\text{C}^2/\\text{m}^2$, and a force must come out in newtons. $k$, in $\\text{N·m}^2/\\text{C}^2$, cancels the $\\text{C}^2$ and the $\\text{m}^2$ and leaves N.',
      `**Its size is about the coulomb.** Put $q_1 = q_2 = 1\\ \\text{C}$ and $r = 1\\ \\text{m}$: $F = k = 8.99\\times 10^{9}\\ \\text{N}$, the weight of about $${thousands(K_TONNES)}$ tonnes. So a coulomb is an enormous amount of charge, and real static charges are nanocoulombs to microcoulombs.`,
      '**Two spellings.** $k = \\dfrac{1}{4\\pi\\varepsilon_0}$ with $\\varepsilon_0 = 8.85\\times 10^{-12}\\ \\text{C}^2/(\\text{N·m}^2)$. The $4\\pi$ is the $4\\pi r^2$ of a sphere from the previous explanation; $\\varepsilon_0$ is the form that shows up in Gauss\u2019s law and capacitors.',
    ],
  },
  quarter: {
    title: 'Twice as far, a quarter: the arithmetic',
    figure(s) {
      s.tex('F = \\dfrac{k|q_1||q_2|}{r^2}', { x: 480, y: 110, size: 42 });
      s.tex('r \\to 2r:\\quad \\dfrac{k|q_1||q_2|}{(2r)^2} = \\dfrac{k|q_1||q_2|}{4r^2} = \\dfrac{F}{4}', { x: 480, y: 290, size: 36 });
      s.tex('r \\to \\tfrac12 r:\\quad \\dfrac{k|q_1||q_2|}{(r/2)^2} = \\dfrac{k|q_1||q_2|}{r^2/4} = 4F', { x: 480, y: 470, size: 36, color: C.orange });
    },
    body: [
      '**Only $r$ changes.** The charges and $k$ stay the same, so compare the bottoms of the fraction.',
      '**Double it.** $(2r)^2 = 4r^2$: the bottom is four times bigger, so the force is a quarter, $F/4$. In general, $r \\to nr$ makes the bottom $n^2r^2$ and divides $F$ by $n^2$.',
      '**Halve it.** $n = \\tfrac12$ gives $n^2 = \\tfrac14$, and dividing by $\\tfrac14$ is multiplying by $4$. Closer always means stronger, by the square of the factor.',
    ],
  },
  thirdLaw: {
    title: 'Why the small charge pushes the big one just as hard',
    figure(s) {
      pointCharge(s, 330, 220, 3, { label: '+3q', labelAt: 'above', visible: true });
      pointCharge(s, 630, 220, 1, { label: '+q', labelAt: 'above', visible: true });
      vector(s, 284, 220, 164, 220, { label: '\\vec F', visible: true });
      vector(s, 662, 220, 782, 220, { label: '\\vec F', visible: true });
      s.tex('F_{\\text{on } 3q} = \\dfrac{k\\,(q)(3q)}{r^2}', { x: 250, y: 390, size: 34 });
      s.tex('F_{\\text{on } q} = \\dfrac{k\\,(3q)(q)}{r^2}', { x: 710, y: 390, size: 34 });
      s.tex('\\text{same product, same } r \\Rightarrow \\text{same size}', { x: 480, y: 520, size: 32, color: C.muted });
    },
    body: [
      '**One number for both.** Coulomb\u2019s law uses the product $|q_1||q_2|$. The force on the $+3q$ and the force on the $+q$ use the same product, $3q^2$, and the same $r$. There is only one size to compute, so the two arrows are equal: Newton\u2019s third law, built into the formula.',
      '**Where intuition slips.** "Bigger charge, bigger push" is half right: the $+3q$ pushes three times harder on anything than a $+q$ would. But what it pushes on here is only a $+q$, a third as much charge to push. Three times the pusher, a third the target, the same as the other way round.',
      '**What does differ is the motion.** $a = F/m$: if the $+q$ is the lighter object, it flies off faster. Equal forces, unequal accelerations.',
    ],
  },
  twelve: {
    title: 'Why it is twelve: chaining the factors',
    figure(s) {
      s.tex('F_0 = \\dfrac{k|q_1||q_2|}{r_0^2}', { x: 480, y: 100, size: 40 });
      s.tex('q_1 \\to 3q_1:\\quad \\text{top} \\times 3', { x: 480, y: 230, size: 36, color: C.red });
      s.tex('r \\to \\tfrac12 r_0:\\quad r^2 \\to \\tfrac14 r_0^2,\\ \\ F \\times 4', { x: 480, y: 340, size: 36, color: C.muted });
      s.tex('F = 3 \\times 4 \\times F_0 = 12F_0', { x: 480, y: 480, size: 42, color: C.orange });
    },
    body: [
      '**Each change touches one part of the formula.** Tripling $q_1$ triples the top of $\\dfrac{k|q_1||q_2|}{r^2}$: $\\times 3$.',
      '**Halving $r$** makes the bottom $(\\tfrac12 r_0)^2 = \\tfrac14 r_0^2$, and dividing by a quarter multiplies by $4$.',
      '**Independent factors multiply**, in any order: $3 \\times 4 = 12$, so $F = 12F_0$. Written out: $\\dfrac{k(3|q_1|)|q_2|}{r_0^2/4} = 12\\,\\dfrac{k|q_1||q_2|}{r_0^2}$.',
    ],
  },
  vectorSum: {
    title: 'Why the pieces simply add, and how to add them',
    figure(s) {
      TRIO.forEach((c) => pointCharge(s, c.x, c.y, c.q, { label: qTex(c.q), labelAt: c.q < 0 ? 'right' : 'below', visible: true }));
      // the +2's two pieces, head to tail, scaled up so the longer one is 200 px (one scale, so they still add)
      const c = TRIO[0];
      const [p1, p2] = TRIO_PART[0].filter(Boolean);
      const sc = 200 / Math.max(Math.hypot(...p1), Math.hypot(...p2));
      const h1 = [c.x + p1[0] * sc, c.y + p1[1] * sc];
      const h2 = [h1[0] + p2[0] * sc, h1[1] + p2[1] * sc];
      s.arrow(c.x, c.y, ...h1, { color: C.ink, width: 3, dash: '8 6' });
      s.arrow(...h1, ...h2, { color: C.muted, width: 3, dash: '8 6' });
      vector(s, c.x, c.y, ...h2, { label: false, visible: true });
      // each label just off the middle of its arrow, on the side away from the triangle
      const mid = [(c.x + h1[0] + h2[0]) / 3, (c.y + h1[1] + h2[1]) / 3];
      const tag = (a, b, tex, color, off = 44) => {
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        let n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
        if (n[0] * (m[0] - mid[0]) + n[1] * (m[1] - mid[1]) < 0) n = [-n[0], -n[1]];
        s.tex(tex, { x: m[0] + n[0] * off, y: m[1] + n[1] * off, size: 30, color });
      };
      tag([c.x, c.y], h1, '\\vec F_{\\text{from } -1}', C.ink);
      tag(h1, h2, '\\vec F_{\\text{from } +1}', C.muted, 60);
      tag([c.x, c.y], h2, '\\vec F_{\\text{net}}', C.ink);
      s.tex('\\vec F_{\\text{net}} = \\vec F_{\\text{from } -1} + \\vec F_{\\text{from } +1}', { x: 480, y: 60, size: 34 });
    },
    body: [
      '**An experimental fact.** The force between two charges is the same whether or not other charges are nearby: a third charge does not shield or change it. So each pair force is plain Coulomb\u2019s law, worked out as if the others were absent.',
      '**List the pieces.** For the $+2$ on the left: the $-1$ pulls it toward the $-1$ (unlike signs), and the $+1$ pushes it away from the $+1$ (like signs). Each piece has its own size $k|q_i||q_j|/r^2$ and points along the line joining the pair. (The arrows are drawn larger than on the slide, to the same scale as each other.)',
      '**Add head to tail.** Put the tail of the second piece (grey dashed) at the head of the first (dark dashed); the net force runs from the first tail to the last head (solid). With numbers, add the $x$ components and the $y$ components separately.',
      '**The size of the sum is not the sum of the sizes**, unless the pieces happen to point the same way. Here they point in different directions, so the net is shorter than the two pieces laid end to end in a straight line.',
    ],
  },
};

// ---------------------------------------------------------------- lab

const forceLab = {
  id: 'lab-force',
  kind: 'lab',
  title: 'Lab: Coulomb\u2019s law with numbers',
  say: 'Now test the ratio habit on real numbers, in the point-charge calculator.',
  tool: 'charges',
  prompt: 'The lab\u2019s **point-charge calculator** works out the force on a test charge $q_0$ at the probe $P$ in newtons, so you can test the ratio habit on real numbers. Read the row $\\vec F = q_0\\vec E$: its size $|\\vec F|$ is the force.',
  hide: ['presets', 'notes', 'unit', 'equip', 'arrows', 'probeE'],
  example: {
    values: { charges: '5, 0, 0', unit: 'nC', px: 2, py: 0, q0: '1', lines: true, equip: false, arrows: false, probeE: false },
    steps: [
      { note: `A $+5$ nC charge at the origin and a $+1$ nC test charge $2$ m away: $|\\vec F| = k\\dfrac{q\\,q_0}{r^2} = ${sci(F0_LAB)}$ N, pointing away (like charges repel). Call it $F_0$.` },
      { note: `Move $P$ to $x = 4$ m, twice as far: the force drops to a **quarter**, $${sci(F0_LAB / 4)}$ N. Distance divides by its square.`, values: { px: 4 } },
      { note: `Now double the test charge to $q_0 = 2$ nC at the same spot: the force doubles, $${sci(F0_LAB / 2)}$ N. Each charge multiplies.`, values: { q0: '2' } },
    ],
  },
  task: {
    prompt: `Back at the start ($q_0 = 1$ nC, $2$ m away, force $F_0$). Make the force on the test charge exactly **$12F_0 = ${sci(12 * F0_LAB)}$ N**, changing only $q_0$ and where $P$ is. Leave the $+5$ nC charge alone.`,
    start: { values: { px: 2, py: 0, q0: '1' } },
    check(snap, h) {
      const r = snap.results;
      if (r.error) return r.error;
      if (r.charges?.length !== 1 || !h.near(r.charges[0][0], 5) || !h.near(r.charges[0][1], 0) || !h.near(r.charges[0][2], 0)) return 'Leave the $+5$ nC charge where it is: change only $q_0$ and $P$.';
      if (typeof r.F !== 'number') return 'Move $P$ off the charge.';
      if (h.near(r.F / F0_LAB, 12, 1e-2)) return true;
      return `$|\\vec F| = ${sci(r.F)}$ N, which is $${(r.F / F0_LAB).toPrecision(3)}F_0$. You want $12F_0$.`;
    },
    hint: '$12 = 3 \\times 4$. A charge factor multiplies $F$; bringing $P$ closer by a factor $n$ multiplies it by $n^2$.',
    solution: { values: { q0: '3', px: 1, py: 0 }, note: 'Triple $q_0$ ($\\times 3$) and halve the distance to $1$ m ($\\times 4$): $3 \\times 4 = 12$. Keeping $P$ at $2$ m and setting $q_0 = 12$ nC works too.' },
    success: '**That\u2019s $12F_0$.** Ask what got multiplied: each charge factor multiplies $F$, and the distance factor divides it by its square.',
  },
};

// ---------------------------------------------------------------- lecture

export default {
  id: 'charge',
  title: 'Charge & Coulomb\u2019s law',
  goals: [
    'Describe charge: two signs, conserved, quantized in units of $e$.',
    'Use Coulomb\u2019s law $F = k|q_1||q_2|/r^2$ for the size, and like/unlike signs for the direction.',
    'Answer scaling questions with ratios: charge factors multiply, a distance factor $n$ divides by $n^2$.',
    'Find a net force by superposition: add the pair forces as vectors.',
  ],
  beats: [
    // ------------------------------------------------ charge
    {
      id: 'one-force',
      title: 'One force',
      scene(s) {
        const title = s.tex('\\text{Physics II: the electromagnetic force}', { x: 480, y: 120, size: 44, visible: false });
        const words = ['\\text{fields}', '\\text{circuits}', '\\text{magnets}', '\\text{light}'].map((t, i) =>
          s.tex(t, { x: 180 + i * 200, y: 300, size: 38, color: [C.orange, C.teal, C.purple, C.yellow][i], visible: false }));
        const q = pointCharge(s, 480, 470, 1, { label: '\\text{charge}', labelAt: 'right' });
        return { title, words, q };
      },
      steps: [
        { say: 'Physics One was about forces in general. Physics Two is about one force, the electromagnetic one,', do: (s, o) => o.title.write() },
        { say: 'and everything it builds: fields, circuits, magnets, light.', do: (s, o) => s.all(...o.words.map((w, i) => w.fadeIn({ delay: i * 250 }))) },
        { say: 'And it all starts with charge.', do: (s, o) => o.q.pop() },
      ],
    },
    {
      id: 'two-kinds',
      title: 'Two kinds of charge',
      scene(s) {
        const row = (y, q1, q2, rep) => {
          const a = pointCharge(s, 330, y, q1);
          const b = pointCharge(s, 630, y, q2);
          const dir = rep ? 1 : -1;
          const fa = vector(s, 330 - dir * 40 + (rep ? 0 : 0), y, 330 - dir * 130, y, { label: null });
          const fb = vector(s, 630 + dir * 40, y, 630 + dir * 130, y, { label: null });
          const t = s.tex(rep ? '\\text{repel}' : '\\text{attract}', { x: 480, y: y - 50, size: 32, color: C.muted, visible: false });
          return { a, b, fa, fb, t };
        };
        const like = row(150, 1, 1, true);
        const unlike = row(330, 1, -1, false);
        const e = s.tex(`e = ${sci(E_CHARGE, 1)}\\ \\text{C}`, { x: 480, y: 470, size: 40, visible: false });
        const pe = s.tex('\\text{proton } +e,\\quad \\text{electron } -e', { x: 480, y: 535, size: 32, color: C.muted, visible: false });
        return { like, unlike, e, pe };
      },
      steps: [
        {
          say: 'Charge comes in two kinds, called positive and negative. Like charges repel; unlike charges attract.',
          do: async (s, o) => {
            for (const r of [o.like, o.unlike]) {
              await s.all(r.a.pop(), r.b.pop(), r.t.fadeIn());
              await s.all(r.fa.draw(), r.fb.draw());
            }
          },
        },
        { say: 'Charge is conserved: you can move it around, but you can never create net charge.', do: (s, o) => s.all(o.like.t.fadeOut(), o.unlike.t.fadeOut()) },
        {
          say: 'And it\'s quantized: every charge is a whole-number multiple of the elementary charge, e, which is $1.6\\times 10^{-19}${one point six times ten to the minus nineteen} coulombs. A proton carries plus e, and an electron, minus e.',
          do: async (s, o) => {
            await o.e.write();
            await o.pe.fadeIn();
          },
        },
        { say: 'Ordinary objects are neutral, so "charging" something just means moving a few electrons on or off it.', do: () => {}, more: WHY.electrons },
      ],
    },
    {
      id: 'quantized',
      kind: 'try',
      title: 'Which charge is possible?',
      say: 'A quick check on quantization.',
      prompt: 'Which of these could be the net charge on a speck of dust?',
      answer: { type: 'choice', value: 'three-e' },
      choices: [
        { id: 'three-e', label: '$+4.806\\times 10^{-19}$ C', why: `Right: that is $${fx(PROTON_COUNT, 2)}e$, three missing electrons.` },
        { id: 'half', label: '$+0.8\\times 10^{-19}$ C', why: 'That is half of $e$. Free charges come only in whole multiples of $e$.' },
        { id: 'one-half', label: '$-2.4\\times 10^{-19}$ C', why: 'That is $1.5e$: not a whole number of electrons.' },
        { id: 'any', label: 'All of them; charge can take any value', why: 'Charge is **quantized**: every charge is a whole-number multiple of $e = 1.602\\times 10^{-19}$ C.' },
      ],
      hint: 'Divide each charge by $e = 1.602\\times 10^{-19}$ C. Which gives a whole number?',
      solution: [
        '**Rule:** charge is quantized. Any object\u2019s net charge is $q = ne$ with $n$ a whole number (electrons added or removed), so $q/e$ must come out whole.',
        `$\\dfrac{4.806\\times 10^{-19}}{1.602\\times 10^{-19}} = ${fx(PROTON_COUNT, 2)}$: whole, so possible. Positive means three electrons were **removed** from the speck.`,
        '$0.8\\times 10^{-19}/1.602\\times 10^{-19} \\approx 0.5$ and $2.4\\times 10^{-19}/1.602\\times 10^{-19} \\approx 1.5$: not whole, so no real object can carry them (you cannot move half an electron).',
      ],
    },
    // ------------------------------------------------ Coulomb's law
    {
      id: 'coulomb',
      title: 'Coulomb\u2019s law',
      scene(s) {
        const law = s.tex('F = k\\,\\dfrac{|q_1|\\,|q_2|}{r^2}', { x: 480, y: 130, size: 60, color: C.ink, visible: false });
        const a = pointCharge(s, 300, 330, 1, { label: 'q_1', labelAt: 'above' });
        const b = pointCharge(s, 660, 330, 1, { label: 'q_2', labelAt: 'above' });
        const d = distance(s, 300, 385, 660, 385, { label: 'r' });
        const fa = vector(s, 270, 330, 170, 330, { label: '\\vec F' });
        const fb = vector(s, 690, 330, 790, 330, { label: '\\vec F' });
        const k = s.tex('k = \\dfrac{1}{4\\pi\\varepsilon_0} \\approx 8.99\\times 10^{9}\\ \\text{N·m}^2/\\text{C}^2', { x: 480, y: 528, size: 34, color: C.muted, visible: false });
        return { law, a, b, d, fa, fb, k };
      },
      steps: [
        {
          say: 'The force between two point charges is Coulomb\'s law, and it looks just like Newton\'s gravity, with charge in place of mass.',
          do: async (s, o) => {
            await s.all(o.a.pop(), o.b.pop());
            await o.d.fadeIn();
          },
        },
        { say: '$F = k|q_1||q_2|/r^2${F equals k, times the size of q one, times the size of q two, all over r squared}.', do: (s, o) => o.law.write() },
        {
          say: 'So the force grows with each charge, and falls off with the square of the distance between them, because its influence spreads over the surface of ever bigger spheres. It acts along the line joining the charges: repulsive for like signs, attractive for unlike.',
          do: (s, o) => s.all(o.fa.draw(), o.fb.draw()),
          more: WHY.square,
        },
        { say: 'The constant k is about nine times ten to the nine, and it\'s really just there to make the units work.', do: (s, o) => o.k.write(), more: WHY.k },
      ],
    },
    {
      id: 'scaling',
      title: 'How the force scales',
      scene(s) {
        const f = SCALE_FRAMES[0];
        const g = pairGeom(f);
        const a = pointCharge(s, g.x1, PAIR_Y, f.q1, { label: chargeTex(f.q1) });
        const b = pointCharge(s, g.x2, PAIR_Y, f.q2, { label: chargeTex(f.q2) });
        const fa = vector(s, ...g.a1, { label: null });
        const fb = vector(s, ...g.a2, { label: null });
        const r = distance(s, g.x1, 420, g.x2, 420, { label: 'r = r_0', size: 34 });
        const fLab = s.tex(fTex(f.F), { x: 480, y: 110, size: 48, visible: false });
        return { a, b, fa, fb, r, fLab };
      },
      steps: SCALE_FRAMES.map((f, i) => {
        const says = [
          'Let\'s see how that force scales. Here are two equal positive charges, a distance $r_0${r naught} apart. Call the force on each one $F_0${F naught}. Like charges repel, so each arrow points away from the other charge.',
          'Double the distance, and the force drops to a quarter of F naught, not a half. Distance is squared in the denominator, so twice as far means two squared, four times weaker.',
          'Back to r naught, and the force returns to F naught.',
          'Now triple the left charge. The force on both charges triples, to three F naught. Notice the arrows stay equal: the formula only uses the product of the two charges, so Newton\'s third law holds even though one charge is bigger.',
          'Halve the distance as well. That\'s three, times two squared: twelve F naught. The factors just multiply.',
          'Finally, go back to two single charges at r naught, and make the right one negative. Same size force as at the start, but now it\'s attractive, so each arrow points toward the other charge.',
        ];
        const rTex = ['r = r_0', 'r = 2r_0', 'r = r_0', 'r = r_0', 'r = \\tfrac12 r_0', 'r = r_0'][i];
        const more = [null, WHY.quarter, null, WHY.thirdLaw, WHY.twelve, null][i];
        return {
          say: says[i],
          ...(more && { more }),
          do: async (s, o) => {
            const g = pairGeom(f);
            if (i === 0) {
              await s.all(o.a.pop(), o.b.pop(), o.r.fadeIn());
              await s.all(o.fa.draw(), o.fb.draw(), o.fLab.write());
              return;
            }
            const prev = SCALE_FRAMES[i - 1];
            const anims = [
              o.a.animate({ x: g.x1 }, { duration: 900 }), o.b.animate({ x: g.x2 }, { duration: 900 }),
              o.fa.setEnds(...g.a1, { duration: 900 }), o.fb.setEnds(...g.a2, { duration: 900 }),
              o.r.setEnds(g.x1, 420, g.x2, 420, { duration: 900 }),
            ];
            if (f.q1 !== prev.q1) anims.push(o.a.setCharge(f.q1, { label: chargeTex(f.q1) }));
            if (f.q2 !== prev.q2) anims.push(o.b.setCharge(f.q2, { label: chargeTex(f.q2) }));
            await s.all(...anims);
            o.r.setLabel(rTex);
            o.fLab.setTex(fTex(f.F));
          },
          hold: 1200,
        };
      }),
    },
    {
      id: 'ratio-habit',
      title: 'The habit to build',
      scene(s) {
        const row = (t, y, color = C.ink) => s.tex(t, { x: 480, y, size: 40, color, visible: false });
        const q = row('\\text{Ask: what got multiplied?}', 120);
        const a = row('q \\to a\\,q \\quad\\Rightarrow\\quad F \\to a\\,F', 240, C.red);
        const n = row('r \\to n\\,r \\quad\\Rightarrow\\quad F \\to F/n^2', 340, C.muted);
        const ex = row('3 \\times 2^2 = 12', 440, C.ink);
        const eq = row('F_{1\\text{ on }2} = F_{2\\text{ on }1}', 530, C.ink);
        return { q, a, n, ex, eq };
      },
      steps: [
        { say: 'Here\'s the habit to build. Most Coulomb questions are really ratio questions. Ask what got multiplied.', do: (s, o) => o.q.write() },
        { say: 'Each charge factor multiplies F.', do: (s, o) => o.a.write() },
        { say: 'And a distance factor n divides F by n squared.', do: async (s, o) => { await o.n.write(); await o.ex.fadeIn(); } },
        { say: 'And the force on each of the two charges is always the same size.', do: (s, o) => o.eq.write() },
      ],
    },
    {
      id: 'triple-r',
      kind: 'try',
      title: 'Three times farther',
      say: 'Try a ratio question.',
      prompt: 'Two charges feel a force $F$. You move them **three times** farther apart. The new force is $F$ divided by what?',
      answer: { type: 'number', value: TRIPLE_R, tol: 1e-9 },
      hint: 'Distance sits squared in the denominator.',
      solution: [
        'Coulomb\u2019s law has $r^2$ in the denominator, and nothing else changes, so compare $F_{\\text{new}}/F = r^2/r_{\\text{new}}^2$.',
        `$r_{\\text{new}} = 3r$: $\\dfrac{F_{\\text{new}}}{F} = \\dfrac{r^2}{(3r)^2} = \\dfrac{1}{${fx(TRIPLE_R, 0)}}$. The force is divided by $${fx(TRIPLE_R, 0)}$, not by $3$.`,
        'Check: inverse square means each factor of distance costs its square, as twice as far cost a factor of $4$ in the scene.',
      ],
    },
    {
      id: 'third-law',
      kind: 'try',
      title: 'Which feels more?',
      say: 'Now a question about the two forces.',
      prompt: 'A $+5\\ \\mu\\text{C}$ charge sits near a $+1\\ \\mu\\text{C}$ charge. Which one feels the larger electric force?',
      answer: { type: 'choice', value: 'same' },
      choices: [
        { id: 'big', label: 'The $+5\\ \\mu\\text{C}$ charge', why: 'Being bigger does not mean being pushed harder: $q_1q_2$ appears symmetrically in Coulomb\u2019s law.' },
        { id: 'small', label: 'The $+1\\ \\mu\\text{C}$ charge', why: 'It may **accelerate** more if it is lighter, but the forces are an equal and opposite pair.' },
        { id: 'same', label: 'Both feel the same size force', why: 'Right: $F = k|q_1||q_2|/r^2$ is the same for both, and Newton\u2019s third law makes them equal and opposite.' },
        { id: 'none', label: 'Neither; like charges do not interact', why: 'Like charges interact by repelling each other.' },
      ],
      hint: 'Swap the labels 1 and 2 in Coulomb\u2019s law. Does anything change?',
      solution: [
        'The force on the $+1\\ \\mu\\text{C}$ charge and the force on the $+5\\ \\mu\\text{C}$ charge both come from the same formula, $F = k|q_1||q_2|/r^2$, with the same two charges and the same $r$: the product $|q_1||q_2| = 5\\ (\\mu\\text{C})^2$ either way.',
        'So the two forces have the same size and point opposite ways (both away from each other, since they repel): a Newton\u2019s third law pair.',
        'What differs is the **response**: the acceleration $a = F/m$ is larger for whichever is lighter. Charge size does not enter that at all.',
      ],
    },
    {
      id: 'double-everything',
      kind: 'try',
      title: 'Double everything',
      say: 'Another ratio question.',
      prompt: 'Both charges are **doubled**, and the distance between them is **doubled** too. What happens to the force?',
      answer: { type: 'choice', value: 'same' },
      choices: [
        { id: 'same', label: 'It stays the same', why: `Right: $2 \\times 2 / 2^2 = ${fx(BOTH_DOUBLE, 0)}$.` },
        { id: 'double', label: 'It doubles', why: 'That divides by the distance factor only once ($4/2$), as if $F \\propto 1/r$. Distance is squared: $4/2^2 = 1$.' },
        { id: 'four', label: 'It is four times bigger', why: 'That counts the charges but forgets the distance, which divides by $2^2$.' },
        { id: 'half', label: 'It halves', why: 'That doubles only one charge: $2/2^2 = \\tfrac12$. **Both** charges doubled, a factor $2 \\times 2 = 4$ on top.' },
      ],
      hint: 'Multiply the factors: one per charge, and $1/n^2$ for the distance.',
      solution: [
        'Ratio habit: in $F = k|q_1||q_2|/r^2$ each charge factor multiplies $F$, and a distance factor $n$ divides it by $n^2$.',
        `Charges: $\\times 2$ and $\\times 2$, so $\\times 4$. Distance: $\\times 2$, so $\\div 2^2 = \\div 4$. Together $4/4 = ${fx(BOTH_DOUBLE, 0)}$: no change.`,
        'Check: $\\dfrac{k(2q_1)(2q_2)}{(2r)^2} = \\dfrac{4kq_1q_2}{4r^2}$, the original force.',
      ],
    },
    {
      id: 'sign-flip',
      kind: 'try',
      title: 'Flip a sign',
      say: 'What does a sign change do?',
      prompt: 'Two charges $+q$ and $+q$ repel with force $F$. One is replaced by $-q$ at the same spot. What now?',
      answer: { type: 'choice', value: 'attract' },
      choices: [
        { id: 'attract', label: 'Same size $F$, now attractive', why: 'Right: the size uses $|q_1||q_2|$, unchanged; unlike signs attract.' },
        { id: 'zero', label: 'The forces cancel to zero', why: 'Nothing cancels: there is still one pair of charges, just with unlike signs.' },
        { id: 'smaller', label: 'Attractive, but weaker', why: 'The size depends only on $|q_1||q_2|/r^2$, which did not change.' },
        { id: 'repel2', label: 'Still repulsive, size $F$', why: 'Unlike signs attract.' },
      ],
      hint: 'Separate the size (from magnitudes) from the direction (from the signs).',
      solution: [
        'Size: $F = k|q_1||q_2|/r^2$ uses only magnitudes, and $|-q| = |q|$ with $r$ unchanged, so the size is still $F$.',
        'Direction: the signs are now unlike, so the force flips from repulsion to attraction: each charge is pulled toward the other, still an equal and opposite pair.',
      ],
    },
    {
      ...forceLab,
    },
    {
      id: 'force-blanks',
      kind: 'blanks',
      title: 'Ratios with real numbers',
      say: 'Fill in the forces, using the ratio habit.',
      prompt: 'A $+5$ nC charge and a $+1$ nC charge are $2$ m apart. Fill in each force, **in nanonewtons**.',
      lines: [
        [{ tex: 'F_0 = \\dfrac{(8.99\\times 10^{9})(5\\times 10^{-9})(1\\times 10^{-9})}{2^2} = \\blank{a}\\ \\text{nN}', blanks: { a: { answer: { type: 'number', value: B0, tol: B0 * 0.01 }, hint: 'Work out the newtons, then multiply by $10^9$ for nanonewtons.' } } }],
        [{ tex: '\\text{at } 4\\ \\text{m}: \\ F = F_0/4 = \\blank{b}\\ \\text{nN}', blanks: { b: { answer: { type: 'number', value: B_FAR, tol: B_FAR * 0.01 }, hint: 'Only the distance changed, by a factor of 2.' } } }],
        [{ tex: '3\\ \\text{nC at } 1\\ \\text{m}: \\ F = 12F_0 = \\blank{c}\\ \\text{nN}', blanks: { c: { answer: { type: 'number', value: B_TWELVE, tol: B_TWELVE * 0.01 }, hint: 'Charge $\\times 3$, distance $\\times\\tfrac12$: multiply $F_0$ by both factors.' } } }],
      ],
      solution: [
        `Coulomb\u2019s law in SI: the top is $(8.99\\times 10^{9})(5\\times 10^{-9})(1\\times 10^{-9}) = ${fx(K * 5e-9, 2)}\\times 10^{-9}\\ \\text{N·m}^2$, and $r^2 = 4\\ \\text{m}^2$, so $F_0 = ${fx(B0, 2)}\\times 10^{-9}\\ \\text{N} = ${fx(B0, 2)}$ nN.`,
        `Twice as far: only $r$ changed, by $\\times 2$, so $F$ is divided by $2^2 = 4$: $${fx(B0, 2)}/4 = ${fx(B_FAR, 2)}$ nN.`,
        `$3$ nC at $1$ m: the charge is $\\times 3$ and the distance is $\\times\\tfrac12$, which multiplies $F$ by $2^2 = 4$. Together $3 \\times 4 = 12$: $12 \\times ${fx(B0, 2)} = ${fx(B_TWELVE, 2)}$ nN.`,
        `Check: straight from the law, $(8.99\\times 10^{9})(5\\times 10^{-9})(3\\times 10^{-9})/1^2 = ${fx(B_TWELVE, 2)}\\times 10^{-9}$ N, the same.`,
      ],
    },
    {
      id: 'pair-force',
      kind: 'workout',
      title: 'Force between two charges',
      say: 'Now compute a Coulomb force from scratch, every line.',
      ...PAIR0,
      rubric: ['Converted microcoulombs and centimeters to SI.', 'Used magnitudes in $k|q_1||q_2|/r^2$ and squared $r$.', 'Stated the size in newtons and whether it attracts or repels.'],
      generate(rand) {
        return pairItem({ q1: rand.pick([1, 2, 3, 4, 5, -2, -3]), q2: rand.pick([1, 2, 5, -1, -4, -6]), rcm: rand.int(5, 40) });
      },
    },
    // ------------------------------------------------ superposition
    {
      id: 'superposition',
      title: 'Superposition',
      scene(s) {
        const qs = TRIO.map((c) => pointCharge(s, c.x, c.y, c.q, { label: qTex(c.q), labelAt: c.q < 0 ? 'right' : 'below' }));
        const parts = TRIO.map((c, i) => TRIO_PART[i].filter(Boolean).map((f) => s.arrow(c.x, c.y, c.x + f[0] * TSCALE, c.y + f[1] * TSCALE, { color: C.ink, width: 3, dash: '8 6', visible: false })));
        // the second piece drawn head to tail from the first
        const tails = TRIO.map((c, i) => {
          const [p1, p2] = TRIO_PART[i].filter(Boolean);
          const hx = c.x + p1[0] * TSCALE;
          const hy = c.y + p1[1] * TSCALE;
          return s.arrow(hx, hy, hx + p2[0] * TSCALE, hy + p2[1] * TSCALE, { color: C.muted, width: 3, dash: '8 6', visible: false });
        });
        const nets = TRIO.map((c, i) => vector(s, c.x, c.y, c.x + TRIO_NET[i][0] * TSCALE, c.y + TRIO_NET[i][1] * TSCALE, { label: null }));
        const sum = s.tex('\\vec F_{\\text{net}} = \\vec F_1 + \\vec F_2 + \\cdots', { x: 480, y: 60, size: 40, visible: false });
        return { qs, parts, tails, nets, sum };
      },
      steps: [
        {
          say: 'With more than two charges, each pair interacts as if the others weren\'t there.',
          do: async (s, o) => {
            await s.all(...o.qs.map((q) => q.pop()));
            await s.all(...o.parts[0].map((a) => a.draw()));
          },
        },
        {
          say: 'The net force on a charge is the vector sum of all those pairwise forces.',
          do: async (s, o) => {
            await o.sum.write();
            await o.tails[0].draw();
            await o.nets[0].draw();
          },
          more: WHY.vectorSum,
        },
        {
          say: 'The same goes for every charge: dashed arrows are the pieces, solid arrows the net.',
          do: async (s, o) => {
            await s.all(...o.parts[1].map((a) => a.draw()), ...o.parts[2].map((a) => a.draw()));
            await s.all(o.nets[1].draw(), o.nets[2].draw());
          },
        },
        {
          say: 'This is called superposition, and it\'s the reason almost every problem in the first third of this course comes down to adding arrows.',
          do: async (s, o) => {
            await s.all(...o.parts.flat().map((a) => a.fadeOut()), o.tails[0].fadeOut());
          },
        },
      ],
    },
    {
      id: 'classic-mistake',
      title: 'Classic mistake',
      scene(s) {
        const q = pointCharge(s, 480, 300, 1, { label: '+q' });
        const l = pointCharge(s, 220, 300, -1, { label: '-q' });
        const r = pointCharge(s, 740, 300, -1, { label: '-q' });
        const fl = vector(s, 450, 300, 330, 300, { label: null });
        const fr = vector(s, 510, 300, 630, 300, { label: null });
        const wrong = s.tex('F + F = 2F\\ ?', { x: 480, y: 140, size: 44, color: C.muted, visible: false });
        const right = s.tex('\\vec F + (-\\vec F) = 0', { x: 480, y: 470, size: 44, visible: false });
        return { q, l, r, fl, fr, wrong, right };
      },
      steps: [
        {
          say: 'A classic mistake: adding force magnitudes instead of vectors.',
          do: async (s, o) => {
            await s.all(o.q.pop(), o.l.pop(), o.r.pop());
            await s.all(o.fl.draw(), o.fr.draw());
            await o.wrong.write();
          },
        },
        { say: 'Two equal pulls in opposite directions add up to zero, not to twice the pull.', do: async (s, o) => { await o.wrong.fadeOut(); await o.right.write(); } },
        { say: 'So draw the arrows first, then add the components.', do: () => {} },
      ],
    },
    {
      id: 'biggest-net',
      kind: 'try',
      title: 'Largest net force',
      say: 'Find the charge with the largest net force.',
      prompt: 'Three charges on a line: $+1$, $-2$, $+1$. The right $+1$ sits closer to the $-2$ than the left one does. Which charge feels the **largest net force**?',
      figure(s) {
        pickFigure(s);
      },
      answer: { type: 'choice', value: BIGGEST },
      choices: [
        { id: 'left', label: 'The left $+1$', why: `It is far from the $-2$, so its pull is weak, and the right $+1$ pushes back a little: smallest of the three (we call it $1$).` },
        { id: 'mid', label: 'The middle $-2$', why: `It is pulled both ways, so its two pulls partly cancel: $${rel(1)}$ times the left one\u2019s.` },
        { id: 'right', label: 'The right $+1$', why: `Right: it is closest to the big $-2$, and the far $+1$ barely subtracts: $${rel(2)}$ times the left one\u2019s.` },
        { id: 'equal', label: 'All three feel the same net force', why: 'Third law pairs are equal, but each charge has **two** partners at different distances, so the nets differ.' },
      ],
      hint: 'Inverse square rewards being close. For each charge, do its two pieces add or partly cancel?',
      solution: [
        'Superposition: each charge feels two Coulomb forces, $k|q_iq_j|/r^2$, along the line. Give each a sign ($+$ = to the right) from attract or repel, then add.',
        `Left $+1$: pulled right by the $-2$, pushed left by the far $+1$: $${pieceTex(PICK_PIECES[0][0])} ${pieceTex(PICK_PIECES[0][1])} = ${fx(PICK_MAG[0] / PICK_MAG[0], 2)}$ (we use this net as the unit).`,
        `Middle $-2$: pulled left by the left $+1$ and right by the nearer right $+1$: $${pieceTex(PICK_PIECES[1][0])} ${pieceTex(PICK_PIECES[1][1])}$, net size $${rel(1)}$. The pulls partly cancel.`,
        `Right $+1$: pushed right a little by the far $+1$, pulled left hard by the close $-2$: $${pieceTex(PICK_PIECES[2][0])} ${pieceTex(PICK_PIECES[2][1])}$, net size $${rel(2)}$.`,
        `The right $+1$ wins ($1 : ${rel(1)} : ${rel(2)}$): it is closest to the biggest charge, and inverse square rewards being close, while the other $+1$ is so far away that its repulsion barely subtracts.`,
      ],
    },
    {
      id: 'midpoint',
      kind: 'try',
      title: 'Balanced in the middle',
      say: 'A superposition question you can answer without numbers.',
      prompt: 'Two equal charges $+Q$ sit a distance $d$ apart. A small charge $-q$ is placed exactly at the midpoint. What is the net force on it?',
      answer: { type: 'choice', value: 'zero' },
      choices: [
        { id: 'zero', label: 'Zero', why: 'Right: two equal pulls, equal distances, opposite directions.' },
        { id: 'double', label: '$2kQq/(d/2)^2$', why: 'That adds the magnitudes. The pulls point opposite ways.' },
        { id: 'one', label: '$kQq/(d/2)^2$, toward one of them', why: 'By symmetry neither side wins.' },
        { id: 'away', label: 'It is pushed out sideways', why: 'Both forces lie along the line; there is no sideways part.' },
      ],
      hint: 'Draw both arrows on the $-q$.',
      solution: [
        'Picture: the $-q$ is attracted toward each $+Q$, so one pull points left and the other right.',
        'Sizes: both are $kQq/(d/2)^2$, since the charges and the distances $d/2$ are equal.',
        'Superposition adds them as vectors: equal size, opposite directions, so $\\vec F_{\\text{net}} = 0$. (Adding magnitudes, $2kQq/(d/2)^2$, is the classic mistake from the scene.)',
      ],
    },
    {
      id: 'line-net',
      kind: 'workout',
      title: 'Net force on a line',
      say: 'Your turn: a net force by superposition, every line.',
      ...LINE0,
      rubric: ['Computed each pair force separately with Coulomb\u2019s law.', 'Gave each a sign from its direction (repel or attract).', 'Added them as signed components and stated the direction.'],
      generate(rand) {
        // redraw until the net is not a near-cancellation (a tiny answer would make the 1.5 % tolerance meaningless)
        for (;;) {
          const it = lineItem({ qa: rand.pick([1, 2, 3, -1, -2]), qb: rand.pick([1, 2, -1]), qc: rand.pick([2, -3, 4, -1]), da: rand.int(5, 20), db: rand.int(5, 20) });
          if (Math.abs(it.data.Fx) >= 0.15 * Math.max(Math.abs(it.data.Fa), Math.abs(it.data.Fc))) return it;
        }
      },
    },
    {
      id: 'zero-point',
      kind: 'workout',
      title: 'Derive the balance point',
      say: 'Derive where a third charge feels no force.',
      prompt: `Two positive charges, $q_1$ at $x = 0$ and $q_2$ at $x = d$. Derive where between them a third charge feels **no net force**, and show it lies nearer the smaller charge. Then evaluate it for $q_1 = ${ZP.q1}q$, $q_2 = ${ZP.q2}q$, $d = ${ZP.d}$ m.`,
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'First the picture: put a test charge between them at distance $x$ from $q_1$. Which way does each force push it? Only if they are opposite can they cancel.',
        'At distance $x$ from $q_1$ (and $d - x$ from $q_2$), set the two Coulomb force sizes equal: $kq_1q/x^2 = kq_2q/(d-x)^2$.',
        'Everything is positive, so take square roots: $\\sqrt{q_1}/x = \\sqrt{q_2}/(d - x)$. Cross-multiply and collect the $x$ terms.',
      ],
      solution: [
        '**Picture:** a third charge $q$ between two like charges is pushed (or pulled, if $q < 0$) by each in **opposite** directions, so the two forces can cancel there. Outside the pair both act the same way, so the balance point must lie between them.',
        '**Condition:** at distance $x$ from $q_1$, the distance to $q_2$ is $d - x$. Equal sizes: $\\dfrac{kq_1q}{x^2} = \\dfrac{kq_2q}{(d - x)^2}$. $k$ and $q$ cancel, so the answer does not depend on the third charge at all.',
        '**Solve:** square roots (all quantities positive): $\\sqrt{q_1}\\,(d - x) = \\sqrt{q_2}\\,x$, so $\\sqrt{q_1}\\,d = (\\sqrt{q_1} + \\sqrt{q_2})\\,x$ and $x = \\dfrac{d}{1 + \\sqrt{q_2/q_1}}$.',
        '**Nearer the smaller charge:** if $q_2 < q_1$ then $\\sqrt{q_2/q_1} < 1$, the denominator is below $2$, and $x > d/2$: the point sits closer to $q_2$. The weaker charge must be nearer to push as hard. (Equal charges give $x = d/2$, the midpoint, as symmetry demands.)',
        `**Numbers:** $x = \\dfrac{${ZP.d}}{1 + \\sqrt{${ZP.q2}/${ZP.q1}}} = \\dfrac{${ZP.d}}{${fx(1 + Math.sqrt(ZP.q2 / ZP.q1), 2)}} = ${fx(ZX, 2)}\\ \\text{m}$ from the $${ZP.q1}q$, i.e. $${fx(ZP.d - ZX, 2)}$ m from the $q$. Check: $${ZP.q1}/${fx(ZX, 2)}^2 = ${fx(ZP.q1 / ZX ** 2, 0)}$ and $${ZP.q2}/${fx(ZP.d - ZX, 2)}^2 = ${fx(ZP.q2 / (ZP.d - ZX) ** 2, 0)}$: equal, so the two forces balance.`,
      ],
      rubric: ['Set the two force magnitudes equal at the unknown point.', 'Solved for $x$ by taking square roots.', 'Argued it is nearer the smaller charge.', `Evaluated $x = ${fx(ZX, 2)}$ m.`],
    },
    {
      id: 'explain-coulomb',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, explain the big picture in your own words.',
      prompt: 'A proton and an electron are a distance $r$ apart. Explain which feels the larger force, how the force changes if the distance doubles, and how you would find the force on the electron if a second proton were added nearby.',
      points: [
        'The forces are equal and opposite (Coulomb\u2019s law is symmetric; Newton\u2019s third law); the electron accelerates more because it is lighter.',
        'Doubling $r$ divides the force by $2^2 = 4$.',
        'With more charges, find each pair force separately and add them as vectors (superposition), not as magnitudes.',
      ],
    },
  ],
};
