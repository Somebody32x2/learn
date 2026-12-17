import { C } from '../../lectern/src/core/stage.js';
import {
  levelEV, transitionEV, transitionNM, ionizationEV, ionizationNM, ionizeKE, deBroglie, deBroglieKE, electronLambdaV, seriesOf,
  minDeltaP, minDeltaV, orbitRadius, M_E, M_P, H, HBAR, E_CHARGE,
} from '../model/quantum.js';
import { energyScale, energyLadder, transitionArrow, photon, bandColor, lightRegion, bohrAtom, orbitWave, unrolledWave, wavePacket } from '../lib/quantum.js';

// ---------------------------------------------------------------- data (every number from the model)

const fx = (v, d = 2) => v.toFixed(d).replace('-', '\u2212');
const nm0 = (v) => Math.round(v);
const E = [0, 1, 2, 3, 4, 5, 6].map((n) => (n ? levelEV(n) : 0));
const L32 = transitionNM(3, 2);
const BALMER = [3, 4, 5, 6].map((n) => ({ n, eV: transitionEV(n, 2), nm: transitionNM(n, 2) }));
const L21 = transitionNM(2, 1);
const E21 = transitionEV(2, 1);
const ION1 = ionizationEV(1);
const ION2 = ionizationEV(2);
const ION1_NM = ionizationNM(1);
const LAMBDA_100V = electronLambdaV(100) * 1e9; // nm
const MASS_RATIO = M_P / M_E;
const R1_NM = orbitRadius(1) * 1e9;

// carried quizzes
const QARROWS = [[3, 2], [4, 3], [2, 1], [6, 2]];
const QGAPS = QARROWS.map(([a, b]) => transitionEV(a, b));
const SHORTEST = QGAPS.indexOf(Math.max(...QGAPS));
const ION_CHOICES = [
  { id: 'i136', v: ION1, why: `That is the cost from the ground state, $n = 1$. From $n = 2$ the electron is already ${fx(E21, 1)} eV up.` },
  { id: 'i102', v: E21, why: 'That is the $1 \\to 2$ gap, the energy to get *into* $n = 2$, not out of the atom.' },
  { id: 'i34', v: ION2, why: `Right: ionizing means lifting the electron to $E = 0$; from $E_2 = ${fx(E[2], 2)}$ eV that costs ${fx(ION2, 1)} eV.` },
  { id: 'i19', v: transitionEV(3, 2), why: 'That is the $2 \\to 3$ gap, the red Balmer line. The electron is still bound in $n = 3$.' },
];

// new tries
const ION_PHOTON = 15;
const ION_LEFT = ionizeKE(ION_PHOTON, 1);
const BB_V = 30; // m/s
const BB_ELECTRON = deBroglie(M_E, BB_V);
const BB_BASEBALL = deBroglie(0.145, BB_V);
const BB_POW = Math.round(Math.log10(BB_ELECTRON / BB_BASEBALL));

// blanks: 4 -> 2
const BL_DE = transitionEV(4, 2);
const BL_NM = transitionNM(4, 2);

// workouts
const PASCHEN = { a: 4, b: 3 };
function lineItem({ a, b }) {
  const Ea = levelEV(a);
  const Eb = levelEV(b);
  const dE = transitionEV(a, b);
  const nm = transitionNM(a, b);
  return {
    prompt: `A hydrogen electron drops from $n = ${a}$ to $n = ${b}$. Using $E_n = -13.6\\ \\text{eV}/n^2$ and $hc = 1240\\ \\text{eV}\\cdot\\text{nm}$, find the wavelength of the emitted photon **in nm**.`,
    answer: { type: 'number', value: nm, tol: nm * 0.015 },
    hints: [
      'A line is a gap, not a level: the photon carries the difference between the two levels.',
      `Find both levels from $-13.6/n^2$: $E_{${a}} = -13.6/${a * a}$ and $E_{${b}} = -13.6/${b * b}$ eV; subtract (upper minus lower) to get a positive $\\Delta E$.`,
      `$\\Delta E = ${fx(dE, 3)}$ eV; then $\\lambda = 1240/\\Delta E$ with $\\Delta E$ in eV gives nm.`,
    ],
    solution: [
      `Asked: the wavelength of the photon emitted as the electron drops from $n = ${a}$ (upper, closer to zero) to $n = ${b}$ (lower).`,
      `Energy is conserved, so the photon carries the gap: $hf = E_{${a}} - E_{${b}}$. Levels: $E_{${a}} = -13.6/${a * a} = ${fx(Ea, 3)}$ eV and $E_{${b}} = -13.6/${b * b} = ${fx(Eb, 3)}$ eV.`,
      `$\\Delta E = E_{${a}} - E_{${b}} = ${fx(Ea, 3)} - (${fx(Eb, 3)}) = ${fx(dE, 3)}$ eV.`,
      `$\\lambda = \\dfrac{hc}{\\Delta E} = \\dfrac{1240\\ \\text{eV}\\cdot\\text{nm}}{${fx(dE, 3)}\\ \\text{eV}} = ${fx(nm, 0)}$ nm, in the ${lightRegion(nm)}.`,
      `Check: a drop ending on $n = ${b}$ belongs to the ${seriesOf(a, b)} series${b === 1 ? ' (ultraviolet)' : b === 2 ? ' (visible and near UV)' : ' (infrared)'}, consistent with ${fx(nm, 0)} nm.`,
    ],
    data: { a, b },
  };
}

const DB = { ke: 50 };
const DB_NM = deBroglieKE(M_E, DB.ke) * 1e9;

/** de Broglie wavelength of an electron with kinetic energy ke (eV): the fixed workout and its variants. */
function dbItem({ ke }) {
  const KJ = ke * E_CHARGE;
  const p = Math.sqrt(2 * M_E * KJ);
  const nm = deBroglieKE(M_E, ke) * 1e9;
  const kExp = Math.floor(Math.log10(KJ));
  const pExp = Math.floor(Math.log10(p));
  const m = nm * 1e-9;
  const mExp = Math.floor(Math.log10(m));
  const v = p / M_E;
  return {
    prompt: `An electron has kinetic energy ${ke} eV. Using $m_e = 9.11\\times 10^{-31}$ kg, $1\\ \\text{eV} = 1.602\\times 10^{-19}$ J and $h = 6.626\\times 10^{-34}$ J·s, find its de Broglie wavelength **in nm**.`,
    answer: { type: 'number', value: nm, tol: nm * 0.015 },
    hints: [
      'Route: kinetic energy → momentum → wavelength, with $\\lambda = h/p$.',
      'Non-relativistic: $K = p^2/2m$, so $p = \\sqrt{2mK}$, with $K$ in joules ($\\times 1.602\\times 10^{-19}$).',
      `$p = \\sqrt{2(9.11\\times 10^{-31})(${fx(KJ / 10 ** kExp, 3)}\\times 10^{${kExp}})}$ kg·m/s; then $\\lambda = h/p$ in meters, times $10^9$ for nm.`,
    ],
    solution: [
      'Asked: the electron\'s de Broglie wavelength $\\lambda = h/p$, so we need its momentum from its kinetic energy.',
      `SI units first: $K = ${ke} \\times 1.602\\times 10^{-19} = ${fx(KJ / 10 ** kExp, 3)}\\times 10^{${kExp}}$ J.`,
      `${ke} eV is tiny next to the electron's rest energy $m_ec^2 = 511$ keV, so the non-relativistic $K = p^2/2m$ holds: $p = \\sqrt{2mK} = \\sqrt{2(9.11\\times 10^{-31})(${fx(KJ / 10 ** kExp, 3)}\\times 10^{${kExp}})} = ${fx(p / 10 ** pExp, 2)}\\times 10^{${pExp}}$ kg·m/s.`,
      `$\\lambda = \\dfrac{h}{p} = \\dfrac{6.626\\times 10^{-34}}{${fx(p / 10 ** pExp, 2)}\\times 10^{${pExp}}} = ${fx(m / 10 ** mExp, 3)}\\times 10^{${mExp}}$ m $= ${fx(nm, 3)}$ nm.`,
      `Check: a fraction of a nanometer, comparable to atomic spacings, which is why slow electrons diffract off crystals. (Speed $v = p/m_e \\approx ${fx(v / 1e6, 1)}\\times 10^{6}$ m/s, well below $c$.)`,
    ],
    data: { ke },
  };
}

const UN = { pm: 100 };
const UN_KMS = minDeltaV(M_E, UN.pm * 1e-12) / 1000;

/** Minimum speed spread of an electron confined to dx = pm picometers: the fixed workout and its variants. */
function unItem({ pm }) {
  const dx = pm * 1e-12;
  const dp = minDeltaP(dx);
  const kms = minDeltaV(M_E, dx) / 1000;
  const pExp = Math.floor(Math.log10(dp));
  const dxTex = `${fx(dx / 1e-10, 2)}\\times 10^{-10}`;
  return {
    prompt: `An electron is confined to a region $\\Delta x = ${pm}$ pm ($= ${fx(pm / 1000, 2)}$ nm${pm === 100 ? ', about the size of an atom' : ''}). Using $\\hbar = 1.055\\times 10^{-34}$ J·s and $m_e = 9.11\\times 10^{-31}$ kg, find the minimum uncertainty in its speed **in km/s**.`,
    answer: { type: 'number', value: kms, tol: kms * 0.015 },
    hints: [
      'The uncertainty principle bounds the momentum spread; the speed spread follows from $p = mv$.',
      `$\\Delta p_{\\min} = \\hbar/(2\\Delta x)$ with $\\Delta x = ${dxTex}$ m.`,
      `$\\Delta p_{\\min} = ${fx(dp / 10 ** pExp, 2)}\\times 10^{${pExp}}$ kg·m/s; divide by $m_e$, then by 1000 for km/s.`,
    ],
    solution: [
      'Asked: the smallest possible speed spread $\\Delta v$ for an electron pinned to $\\Delta x$.',
      'Heisenberg: $\\Delta x\\,\\Delta p \\ge \\hbar/2$, so the smallest momentum spread is $\\Delta p_{\\min} = \\hbar/(2\\Delta x)$; and $\\Delta p = m_e\\,\\Delta v$ because the mass is fixed.',
      `$\\Delta p_{\\min} = \\dfrac{1.055\\times 10^{-34}\\ \\text{J·s}}{2(${dxTex}\\ \\text{m})} = ${fx(dp / 10 ** pExp, 2)}\\times 10^{${pExp}}$ kg·m/s.`,
      `$\\Delta v = \\dfrac{\\Delta p}{m_e} = \\dfrac{${fx(dp / 10 ** pExp, 2)}\\times 10^{${pExp}}}{9.11\\times 10^{-31}} = ${fx(kms / 100, 2)}\\times 10^{5}$ m/s $= ${Math.round(kms)}$ km/s.`,
      'Check: hundreds of km/s, a small fraction of $c$ but far from zero: an electron squeezed to atomic size cannot sit still. A smaller box gives a bigger spread ($\\Delta v \\propto 1/\\Delta x$).',
    ],
    data: { pm },
  };
}

// ---------------------------------------------------------------- figure helpers

/** Hydrogen ladder n = 1..6 plus E = 0, with a broken axis so n = 1 fits. */
function ladder(s, { x0 = 200, x1 = 520, visible = false } = {}) {
  const y = energyScale({ top: 130, bottom: 530, lo: -13.6, hi: 0, cut: -3.6, cutY: 420 });
  const levels = [
    { key: 'inf', E: 0, dash: true, left: 'n=\\infty', right: '0' },
    ...[6, 5, 4, 3, 2, 1].map((n) => ({ key: n, E: E[n], left: n <= 4 ? `n=${n}` : null, right: n <= 3 ? `${fx(E[n], 2)}\\ \\text{eV}` : null })),
  ];
  return { lad: energyLadder(s, { levels, y, x0, x1, visible }), y };
}

/** A dark strip with bright lines at the given wavelengths (emission), 380-750 nm. */
function lineStrip(s, nms, { x0 = 140, x1 = 820, y = 440, h = 50, visible = false } = {}) {
  const X = (nm) => x0 + ((nm - 380) / (750 - 380)) * (x1 - x0);
  const box = s.rect(x0, y, x1 - x0, h, { color: C.muted, width: 2, visible });
  const lines = nms.map((nm) => s.line(X(nm), y, X(nm), y + h, { color: bandColor(nm), width: 6, visible }));
  const labs = nms.map((nm, i) => s.tex(`${nm0(nm)}`, { x: X(nm), y: y + h + 26 + (i % 2) * 40, size: 30, color: C.muted, visible }));
  const unit = s.tex('\\text{nm}', { x: x1 + 36, y: y + h / 2, size: 30, color: C.muted, visible });
  return { box, lines, labs, unit, X };
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'atoms',
  title: 'Atoms & matter waves',
  goals: [
    'Explain why a gas emits and absorbs only sharp spectral lines.',
    'Use the Bohr levels $E_n = -13.6\\ \\text{eV}/n^2$ and $hf = E_{\\text{upper}} - E_{\\text{lower}}$ to find line wavelengths.',
    'Find ionization energies and name the Lyman, Balmer and Paschen series.',
    'Compute de Broglie wavelengths $\\lambda = h/p$ and explain Bohr orbits as standing waves.',
    'Apply the uncertainty principle $\\Delta x\\,\\Delta p \\ge \\hbar/2$.',
  ],
  beats: [
    // ------------------------------------------------ spectra
    {
      id: 'barcodes',
      title: 'Every element has a barcode',
      scene(s) {
        const glow = s.tex('\\text{hot gas} \\to \\text{prism}', { x: 480, y: 120, size: 40, visible: false });
        const strip = lineStrip(s, BALMER.map((b) => b.nm), { y: 260 });
        const name = s.tex('\\text{hydrogen}', { x: 480, y: 220, size: 32, color: C.muted, visible: false });
        const q = s.tex('\\text{why only these?}', { x: 480, y: 450, size: 36, color: C.yellow, visible: false });
        return { glow, strip, name, q };
      },
      steps: [
        {
          say: 'Heat a gas, or run a current through it, and it glows. But not in a rainbow, like a hot solid. Through a prism, you see a few sharp, bright lines.',
          do: async (s, o) => {
            await o.glow.fadeIn();
            await s.all(o.strip.box.draw(), o.strip.unit.fadeIn(), o.name.fadeIn());
            await s.stagger(o.strip.lines.map((l, i) => () => s.all(l.fadeIn(), o.strip.labs[i].fadeIn())), 200);
          },
        },
        {
          say: 'Every element has its own set, a barcode, and the same element can absorb the same wavelengths out of white light.',
          do: (s, o) => o.name.swap('\\text{hydrogen: its own barcode}'),
        },
        {
          say: 'Nineteenth-century physicists could measure these lines to five digits, and had no idea why they existed.',
          do: (s, o) => o.q.write(),
        },
      ],
    },
    {
      id: 'lines-are-photons',
      title: 'A line is one photon energy',
      scene(s) {
        const top = s.line(300, 180, 660, 180, { color: C.ink, width: 4, visible: false });
        const bot = s.line(300, 400, 660, 400, { color: C.ink, width: 4, visible: false });
        const tU = s.tex('E_{\\text{upper}}', { x: 280, y: 180, size: 32, anchor: [1, 0.5], visible: false });
        const tL = s.tex('E_{\\text{lower}}', { x: 280, y: 400, size: 32, anchor: [1, 0.5], visible: false });
        const arr = transitionArrow(s, 420, 180, 400, { visible: false });
        const ph = photon(s, 500, 290, { visible: false });
        const eq = s.tex('hf = E_{\\text{upper}} - E_{\\text{lower}}', { x: 480, y: 500, size: 40, visible: false });
        return { top, bot, tU, tL, arr, ph, eq };
      },
      steps: [
        {
          say: 'The photon idea from the last chapter says each line is a photon of one exact energy.',
          do: (s, o) => o.ph.fadeIn(),
        },
        {
          say: 'So the atom itself can only have certain energies, and a line is the atom dropping from one allowed energy to a lower one.',
          do: async (s, o) => {
            await s.all(o.top.draw(), o.bot.draw(), o.tU.fadeIn(), o.tL.fadeIn());
            await o.arr.draw();
          },
        },
        {
          say: 'The spectrum is a direct read-out of the atom\'s energy levels: $hf = E_{\\text{upper}} - E_{\\text{lower}}${h f equals E upper minus E lower}.',
          do: (s, o) => o.eq.write(),
        },
      ],
    },
    // ------------------------------------------------ Bohr
    {
      id: 'bohr-model',
      title: 'The Bohr model',
      scene(s) {
        const atom = bohrAtom(s, { cx: 270, radii: [55, 130, 210], cy: 300, on: 2, visible: false });
        const nl = s.group(...[55, 130, 210].map((r, k) => s.tex(`n=${k + 1}`, { x: 270, y: 300 + r + 20, size: 30, color: C.muted, visible: false })));
        const eq = s.tex('E_n = -\\dfrac{13.6\\ \\text{eV}}{n^2}', { x: 740, y: 230, size: 40, visible: false });
        const ns = s.tex('n = 1, 2, 3, \\ldots', { x: 720, y: 320, size: 34, color: C.muted, visible: false });
        const r = s.tex(`r_1 = ${fx(R1_NM, 4)}\\ \\text{nm}`, { x: 720, y: 400, size: 32, color: C.muted, visible: false });
        return { atom, nl, eq, ns, r };
      },
      steps: [
        {
          say: 'In nineteen thirteen, Niels Bohr pictured hydrogen\'s electron circling the proton like a planet, but allowed only on certain orbits, labeled by a whole number, n.',
          do: (s, o) => s.all(o.atom.fadeIn(), o.nl.fadeIn()),
        },
        {
          say: 'On an allowed orbit, it doesn\'t radiate, even though classically it should spiral into the nucleus in a tiny fraction of a nanosecond. Light comes out only when it jumps between orbits.',
          do: (s, o) => o.r.fadeIn(),
        },
        {
          say: 'The allowed energies are $E_n = -13.6/n^2${minus thirteen point six electron-volts, over n squared}, with n equals one, two, three, and so on.',
          do: async (s, o) => {
            await o.eq.write();
            await o.ns.fadeIn();
          },
        },
        {
          say: 'They\'re negative, because the electron is bound, and they climb toward zero as n grows, crowding closer together. N equals one is the ground state, and thirteen point six electron-volts is the energy needed to pull the electron out from there.',
        },
      ],
    },
    {
      id: 'hydrogen-levels',
      title: 'Hydrogen\'s levels make its spectrum',
      scene(s) {
        const { lad, y } = ladder(s, { x0: 200, x1: 430 });
        const yy = (n) => (n === 'inf' ? y(0) : y(E[n]));
        const arrows = BALMER.map((b, i) => transitionArrow(s, 250 + i * 45, yy(b.n), yy(2), { color: bandColor(b.nm), visible: false }));
        const a21 = transitionArrow(s, 415, yy(2), yy(1), { color: C.purple, visible: false });
        const ion = transitionArrow(s, 220, yy(1), yy('inf'), { color: C.muted, visible: false });
        const cap = s.tex('\\ ', { x: 750, y: 200, size: 32, visible: false });
        const cap2 = s.tex('\\ ', { x: 750, y: 270, size: 32, color: C.muted, visible: false });
        const cap3 = s.tex('\\ ', { x: 750, y: 340, size: 32, color: C.muted, visible: false });
        return { lad, arrows, a21, ion, cap, cap2, cap3 };
      },
      steps: [
        {
          say: "Here are hydrogen's allowed energies. Negative means bound; zero means the electron just barely escapes. The levels crowd together near the top.",
          do: (s, o) => o.lad.draw(),
        },
        {
          say: `It drops from three to two, and emits one photon, carrying the difference: $${fx(E[3], 2)} - (${fx(E[2], 2)}) = ${fx(BALMER[0].eV, 2)}$\{minus one point five one, minus minus three point four, which is one point eight nine\} electron-volts. That's $${nm0(L32)}\\ \\text{nm}$\{six hundred fifty-six nanometers\}: red. Hydrogen's famous red line.`,
          do: async (s, o) => {
            await o.arrows[0].draw();
            o.cap.show();
            await s.all(o.cap.swap(`3 \\to 2:\\ ${nm0(L32)}\\ \\text{nm}`));
          },
        },
        {
          say: 'From n equals four down to two: four hundred eighty-six nanometers; from five, four hundred thirty-four; from six, four hundred ten, violet. These visible lines, all ending on n equals two, are the Balmer series.',
          do: async (s, o) => {
            await s.stagger(o.arrows.slice(1).map((a) => () => a.draw()), 300);
            o.cap2.show();
            await o.cap2.swap(`\\text{Balmer: visible}`);
          },
        },
        {
          say: `Down to the ground state, from two to one, the gap is huge: $${fx(E21, 1)}$\{ten point two\} electron-volts, so the wavelength is $${nm0(L21)}\\ \\text{nm}$\{a hundred twenty-two nanometers\}, in the ultraviolet. Drops to n equals one form the Lyman series; drops to three form the Paschen series, in the infrared.`,
          do: async (s, o) => {
            await o.a21.draw();
            await o.cap.swap(`2 \\to 1:\\ ${nm0(L21)}\\ \\text{nm, UV}`);
          },
        },
        {
          say: `Absorb $${fx(ION1, 1)}\\ \\text{eV}$\{thirteen point six electron-volts\} or more, and the electron is lifted from n equals one all the way to zero energy. The atom is ionized. From n equals two, it would take only $${fx(ION2, 1)}$\{three point four\}.`,
          do: async (s, o) => {
            await o.ion.draw();
            o.cap3.show();
            await o.cap3.swap(`\\text{ionize: } ${fx(ION1, 1)}\\ \\text{eV}`);
          },
        },
      ],
    },
    {
      id: 'absorption',
      title: 'Absorption lines',
      scene(s) {
        const nms = BALMER.map((b) => b.nm);
        const X = (nm) => 140 + ((nm - 380) / 370) * 680;
        const rainbow = Array.from({ length: 37 }, (_, i) => s.rect(140 + i * (680 / 37), 260, 680 / 37 + 1, 60, { color: bandColor(380 + i * 10), width: 0, fill: bandColor(380 + i * 10), visible: false }));
        const dark = nms.map((nm) => s.line(X(nm), 260, X(nm), 320, { color: C.bg, width: 7, visible: false }));
        const lab = s.tex('\\text{white light through hydrogen in } n=2', { x: 480, y: 200, size: 32, visible: false });
        const same = s.tex('\\text{same wavelengths as emission}', { x: 480, y: 400, size: 32, color: C.yellow, visible: false });
        return { rainbow, dark, lab, same };
      },
      steps: [
        {
          say: "Now run it backwards. Shine white light through hydrogen hot enough that many atoms sit in n equals two, like a star's atmosphere.",
          do: async (s, o) => {
            await s.all(o.lab.fadeIn(), ...o.rainbow.map((r) => r.fadeIn()));
          },
        },
        {
          say: 'An electron there can absorb only a photon that exactly fits a gap. Those wavelengths go missing, leaving dark lines at the same places.',
          do: (s, o) => s.stagger(o.dark.map((d) => () => d.fadeIn()), 200),
        },
        {
          say: "That's how we read the composition of stars. Emission and absorption between the same two levels give the same wavelength.",
          do: (s, o) => o.same.write(),
        },
      ],
    },
    {
      id: 'gaps-not-levels',
      title: 'Lines are differences of levels',
      scene(s) {
        const a = s.tex('\\lambda\\,(\\text{nm}) = \\dfrac{1240}{\\Delta E\\,(\\text{eV})}', { x: 480, y: 180, size: 44, visible: false });
        const m1 = s.tex('\\times\\ \\ 13.6/n^2 \\text{ is a level, not a photon}', { x: 480, y: 320, size: 32, color: C.red, visible: false });
        const m2 = s.tex('\\times\\ \\ \\text{upper level} = \\text{closer to zero}', { x: 480, y: 400, size: 32, color: C.red, visible: false });
        const m3 = s.tex('\\times\\ \\ 1240/\\lambda \\text{ needs } \\lambda \\text{ in nm}', { x: 480, y: 480, size: 32, color: C.red, visible: false });
        return { a, m1, m2, m3 };
      },
      steps: [
        {
          say: 'So remember: a spectral line never tells you a level. It tells you a gap. Find the two levels, subtract, and convert: $\\lambda = 1240/\\Delta E${the wavelength in nanometers is twelve hundred forty over the energy difference in electron-volts}.',
          do: (s, o) => o.a.write(),
        },
        {
          say: 'Classic mistakes. Using thirteen point six over n squared for the photon energy, instead of the difference of two levels.',
          do: (s, o) => o.m1.fadeIn(),
        },
        {
          say: 'Forgetting that the levels are negative, so the upper level is the one closer to zero. And mixing units: twelve hundred forty over lambda gives electron-volts only when lambda is in nanometers.',
          do: async (s, o) => {
            await o.m2.fadeIn();
            await o.m3.fadeIn();
          },
        },
      ],
    },
    // ------------------------------------------------ checks on spectra
    {
      id: 'balmer-red',
      kind: 'try',
      title: 'The red Balmer line',
      say: 'Your turn: the three-to-two line.',
      prompt: 'A hydrogen electron drops from $n = 3$ to $n = 2$. What is the wavelength of the emitted photon, **in nm**? ($E_n = -13.6\\ \\text{eV}/n^2$, $hc = 1240\\ \\text{eV}\\cdot\\text{nm}$)',
      answer: { type: 'number', value: L32, tol: 6 },
      hint: 'Subtract the two levels, then $\\lambda = 1240/\\Delta E$.',
      solution: [
        'Asked: the wavelength of the single photon emitted in the $3 \\to 2$ drop.',
        'Energy conservation: the photon carries the gap, $hf = E_3 - E_2$, and $\\lambda = hc/\\Delta E$.',
        `Levels: $E_3 = -13.6/9 = ${fx(E[3], 2)}$ eV and $E_2 = -13.6/4 = ${fx(E[2], 2)}$ eV, so $\\Delta E = ${fx(E[3], 2)} - (${fx(E[2], 2)}) = ${fx(transitionEV(3, 2), 2)}$ eV.`,
        `$\\lambda = 1240\\ \\text{eV·nm}/${fx(transitionEV(3, 2), 2)}\\ \\text{eV} \\approx ${nm0(L32)}$ nm.`,
        'Check: red light, the famous H-alpha line; the smallest Balmer gap gives the longest Balmer wavelength.',
      ],
    },
    {
      id: 'ionize-n2',
      kind: 'try',
      title: 'Ionizing from n = 2',
      say: 'How much does it cost to free an electron that is already excited?',
      prompt: 'How much energy does it take to ionize a hydrogen atom whose electron is already in the $n = 2$ level?',
      answer: { type: 'choice', value: 'i34' },
      choices: ION_CHOICES.map((c) => ({ id: c.id, label: `${fx(c.v, 1)} eV`, why: c.why })),
      hint: 'Ionized means the electron reaches $E = 0$. Start from $E_2$.',
      solution: [
        'Ionized means the electron is just free: lifted to $E = 0$ (the top of the ladder) with no kinetic energy to spare.',
        `So the cost is $0 - E_2$, where $E_2 = -13.6/2^2 = ${fx(E[2], 2)}$ eV: the energy needed is $${fx(ION2, 1)}$ eV.`,
        `The others: ${fx(ION1, 1)} eV is the cost from the ground state; ${fx(E21, 1)} eV is the $1 \\to 2$ gap; ${fx(transitionEV(3, 2), 1)} eV is the $2 \\to 3$ gap.`,
        `Check: ${fx(ION2, 1)} eV $= ${fx(ION1, 1)}/4$, a quarter of the ground-state cost, as $1/n^2$ says for $n = 2$.`,
      ],
    },
    {
      id: 'shortest-lambda',
      kind: 'try',
      title: 'Shortest wavelength',
      say: 'Read the energies, not the arrow lengths.',
      prompt: 'Four hydrogen transitions, A to D. Which one emits the photon with the **shortest wavelength**?',
      figure(s) {
        const y = energyScale({ top: 60, bottom: 520, lo: -13.6, hi: 0, cut: -3.6, cutY: 380 });
        energyLadder(s, { levels: [1, 2, 3, 4, 6].map((n) => ({ key: n, E: E[n], left: `n=${n}` })), y, x0: 260, x1: 760 });
        QARROWS.forEach(([a, b], i) => transitionArrow(s, 340 + i * 110, y(E[a]), y(E[b]), { label: 'ABCD'[i] }));
      },
      answer: { type: 'choice', value: `t${SHORTEST}` },
      choices: QARROWS.map(([a, b], i) => ({
        id: `t${i}`,
        label: `${'ABCD'[i]}: $${a} \\to ${b}$`,
        why: i === SHORTEST
          ? `Right: the drop into $n = 1$ is ${fx(QGAPS[i], 2)} eV, giving ${nm0(transitionNM(a, b))} nm in the ultraviolet. Its arrow only looks short because the axis is broken.`
          : `That gap is only ${fx(QGAPS[i], 2)} eV (${nm0(transitionNM(a, b))} nm). The drop into $n = 1$ is far bigger, because levels go as $-1/n^2$.`,
      })),
      hint: 'Shortest wavelength means biggest energy drop. Compute each $\\Delta E$.',
      solution: [
        'Since $\\lambda = hc/\\Delta E$, the shortest wavelength belongs to the **biggest** energy drop.',
        `Gaps from $E_n = -13.6/n^2$: ${QARROWS.map(([a, b], i) => `${'ABCD'[i]} ($${a} \\to ${b}$) ${fx(QGAPS[i], 2)} eV`).join(', ')}.`,
        `Arrow ${'ABCD'[SHORTEST]} has the biggest gap, so $\\lambda = 1240/${fx(QGAPS[SHORTEST], 2)} = ${nm0(transitionNM(...QARROWS[SHORTEST]))}$ nm (ultraviolet).`,
        `Check: the diagram's broken axis squeezes the ${fx(E21, 1)} eV gap below $n = 2$; read the energies, not the arrow lengths.`,
      ],
    },
    {
      id: 'same-wavelength',
      kind: 'try',
      title: 'Absorbing the red line',
      say: 'Emission and absorption, side by side.',
      prompt: `Hydrogen emits ${nm0(L32)} nm light when an electron drops $3 \\to 2$. Which photon can an atom with its electron in $n = 2$ absorb to reach $n = 3$?`,
      answer: { type: 'choice', value: 'same' },
      choices: [
        { id: 'same', label: `Exactly ${nm0(L32)} nm`, why: 'Right: the same two levels, the same gap, the same photon energy, so the same wavelength.' },
        { id: 'any-shorter', label: `Anything shorter than ${nm0(L32)} nm`, why: 'Extra energy has nowhere to go: a bound-to-bound jump needs a photon that fits the gap exactly.' },
        { id: 'half', label: `${nm0(L32 / 2)} nm`, why: 'Absorbing is not harder than emitting: the gap is the same both ways.' },
        { id: 'none', label: 'None: atoms only emit', why: 'Absorption lines in starlight show atoms absorbing exactly these wavelengths.' },
      ],
      hint: 'Which gap does each process cross?',
      solution: [
        'Emission $3 \\to 2$ and absorption $2 \\to 3$ cross the same gap, $E_3 - E_2$, in opposite directions.',
        `A bound-to-bound jump needs a photon that fits the gap exactly, $hf = E_3 - E_2 = ${fx(transitionEV(3, 2), 2)}$ eV, so $\\lambda = ${nm0(L32)}$ nm in both directions.`,
        'Check: that is why absorption lines in starlight sit exactly where the emission lines of the same gas are.',
      ],
    },
    {
      id: 'visible-series',
      kind: 'try',
      title: 'Which series can you see?',
      say: 'Which family of lines lands in the visible?',
      prompt: 'Which hydrogen series has lines in the **visible** range (380–750 nm)?',
      answer: { type: 'choice', value: 'balmer' },
      choices: [
        { id: 'lyman', label: 'Lyman (ending on $n = 1$)', why: `Drops to $n = 1$ are at least ${fx(E21, 1)} eV, ${nm0(L21)} nm or shorter: ultraviolet.` },
        { id: 'balmer', label: 'Balmer (ending on $n = 2$)', why: `Right: ${BALMER.map((b) => nm0(b.nm)).join(', ')} nm are all visible.` },
        { id: 'paschen', label: 'Paschen (ending on $n = 3$)', why: `Gaps down to $n = 3$ are at most ${fx(-E[3], 2)} eV, so every Paschen line is longer than $1240/${fx(-E[3], 2)} = ${nm0(ionizationNM(3))}$ nm (the longest, $4 \\to 3$, is ${nm0(transitionNM(4, 3))} nm): infrared.` },
        { id: 'all', label: 'All of them', why: 'Each series covers its own energy range; only the Balmer gaps match visible photon energies (1.6 to 3.3 eV).' },
      ],
      hint: 'Visible photons carry about 1.6 to 3.3 eV.',
      solution: [
        'Visible light (380–750 nm) means photon energies of about $1240/750 = 1.65$ to $1240/380 = 3.26$ eV, so we need a series whose gaps fall in that range.',
        `Lyman (down to $n = 1$): gaps from ${fx(E21, 1)} to ${fx(ION1, 1)} eV, so ${nm0(ION1_NM)}–${nm0(L21)} nm, ultraviolet.`,
        `Balmer (down to $n = 2$): gaps from ${fx(BALMER[0].eV, 2)} to ${fx(ION2, 1)} eV, so ${BALMER.map((b) => nm0(b.nm)).join(', ')} nm are visible (higher lines crowd into the near UV).`,
        `Paschen (down to $n = 3$): gaps at most ${fx(-E[3], 2)} eV, so longer than ${nm0(ionizationNM(3))} nm, infrared. Only Balmer is visible.`,
      ],
    },
    {
      id: 'ionize-extra',
      kind: 'try',
      title: 'Leftover energy',
      say: 'What if the photon has more than enough?',
      prompt: `A ${ION_PHOTON}.0 eV photon ionizes a ground-state hydrogen atom. How much kinetic energy does the freed electron carry, **in eV**?`,
      answer: { type: 'number', value: ION_LEFT, tol: 0.05 },
      hint: 'Freeing the electron costs 13.6 eV; the rest becomes kinetic energy.',
      solution: [
        'Asked: the kinetic energy of the electron once it is free.',
        `Energy conservation: the photon's energy pays the ionization energy from $n = 1$ (${fx(ION1, 1)} eV, lifting the electron to $E = 0$), and the rest is kinetic: $K = E_{\\text{photon}} - ${fx(ION1, 1)}$ eV.`,
        `$K = ${ION_PHOTON}.0\\ \\text{eV} - ${fx(ION1, 1)}\\ \\text{eV} = ${fx(ION_LEFT, 1)}$ eV.`,
        'Check: positive, so ionization happens. Above the ionization energy any photon can be absorbed, because a free electron can have any kinetic energy (no levels), unlike a bound-to-bound jump. (The proton\'s recoil is negligible.)',
      ],
    },
    {
      id: 'balmer-chain',
      kind: 'blanks',
      title: 'The blue-green line',
      say: 'Fill in the four-to-two line, one step at a time.',
      prompt: 'Hydrogen electron, $n = 4 \\to n = 2$. Fill in each step.',
      lines: [
        [{ tex: 'E_4 = -13.6/16 = \\blank{a}\\ \\text{eV}', blanks: { a: { answer: { type: 'number', value: E[4], tol: 0.01 } } } }],
        [{ tex: 'E_2 = -13.6/4 = \\blank{b}\\ \\text{eV}', blanks: { b: { answer: { type: 'number', value: E[2], tol: 0.01 } } } }],
        [{ tex: '\\Delta E = E_4 - E_2 = \\blank{c}\\ \\text{eV}', blanks: { c: { answer: { type: 'number', value: BL_DE, tol: 0.02 } } } }],
        [{ tex: '\\lambda = 1240/\\Delta E = \\blank{d}\\ \\text{nm}', blanks: { d: { answer: { type: 'number', value: BL_NM, tol: 4 }, hint: 'Divide 1240 by your energy gap.' } } }],
      ],
      solution: [
        `Levels from $E_n = -13.6\\ \\text{eV}/n^2$: $E_4 = -13.6/16 = ${fx(E[4], 3)}$ eV and $E_2 = -13.6/4 = ${fx(E[2], 2)}$ eV.`,
        `The photon carries the gap (upper minus lower, so it is positive): $\\Delta E = ${fx(E[4], 3)} - (${fx(E[2], 2)}) = ${fx(BL_DE, 3)}$ eV.`,
        `$\\lambda = hc/\\Delta E = 1240/${fx(BL_DE, 3)} = ${nm0(BL_NM)}$ nm.`,
        'Check: blue-green and shorter than the red $3 \\to 2$ line, because the $4 \\to 2$ gap is bigger.',
      ],
    },
    {
      id: 'line-workout',
      kind: 'workout',
      title: 'A Paschen line',
      say: 'A full calculation, outside the visible.',
      ...lineItem(PASCHEN),
      rubric: [
        'Computed both levels from $-13.6/n^2$ with correct signs.',
        'Took the difference as the photon energy.',
        'Converted with $\\lambda = 1240/\\Delta E$ and reported nm.',
      ],
      generate(rand) {
        const b = rand.int(1, 3);
        const a = rand.int(b + 1, 6);
        return lineItem({ a, b });
      },
    },
    // ------------------------------------------------ matter waves
    {
      id: 'de-broglie',
      title: 'Particles are waves too',
      scene(s) {
        const eq = s.tex('\\lambda = \\dfrac{h}{p} = \\dfrac{h}{mv}', { x: 480, y: 160, size: 48, visible: false });
        const pk = wavePacket(s, { x0: 120, x1: 840, y: 340, center: 480, visible: false });
        const note = s.tex('\\text{more momentum} \\Rightarrow \\text{shorter wavelength}', { x: 480, y: 480, size: 32, color: C.muted, visible: false });
        return { eq, pk, note };
      },
      steps: [
        {
          say: 'So why only certain orbits? In nineteen twenty-four, Louis de Broglie proposed that if light waves can act like particles, then particles can act like waves.',
          do: (s, o) => o.pk.fadeIn(),
        },
        {
          say: "A particle's wavelength is $\\lambda = h/(mv)${h over its momentum, h over m v}: the same relation as for a photon.",
          do: (s, o) => o.eq.write(),
        },
        {
          say: 'More momentum, shorter wavelength. And because h is so small, only very light particles have wavelengths big enough to notice.',
          do: (s, o) => o.note.fadeIn(),
        },
      ],
    },
    {
      id: 'standing-orbits',
      title: 'Bohr orbits are standing waves',
      scene(s) {
        const orbit = s.circle(260, 300, 150, { color: C.muted, width: 2, dash: true, visible: false });
        const core = s.dot(260, 300, { r: 10, color: C.red, visible: false });
        const ring = orbitWave(s, { cx: 260, cy: 300, r: 150, n: 3, amp: 22, visible: false });
        const bad = orbitWave(s, { cx: 260, cy: 300, r: 150, n: 3.5, amp: 22, color: C.red, visible: false });
        const unr = unrolledWave(s, { x0: 480, x1: 900, y: 260, n: 3, visible: false });
        const circ = s.brace(480, 310, 900, 310, { label: '2\\pi r', side: 'below', size: 30 });
        circ.hide();
        const cond = s.tex('2\\pi r = n\\lambda', { x: 690, y: 440, size: 44, visible: false });
        const lab = s.tex('n = 3', { x: 260, y: 520, size: 32, color: C.muted, visible: false });
        return { orbit, core, ring, bad, unr, circ, cond, lab };
      },
      steps: [
        {
          say: 'An electron wave going around the nucleus has to join itself smoothly after one lap, or it cancels itself out.',
          do: async (s, o) => {
            await s.all(o.orbit.fadeIn(), o.core.fadeIn(), o.ring.fadeIn(), o.lab.fadeIn());
            await s.all(o.unr.fadeIn(), o.circ.fadeIn());
          },
        },
        {
          say: "With a value that isn't a whole number, the wave comes back to the start out of step with itself, so it cancels. Only one, two, three, and so on, survive.",
          do: async (s, o) => {
            await s.all(o.ring.fadeOut(), o.bad.fadeIn(), o.lab.swap('n = 3.5\\ \\times'));
            await s.all(o.bad.fadeOut(), o.ring.fadeIn(), o.lab.swap('n = 3'));
          },
        },
        {
          say: "So the circumference must hold a whole number of wavelengths. That single condition reproduces Bohr's orbits, and the thirteen point six over n squared energies.",
          do: (s, o) => o.cond.write(),
        },
      ],
    },
    {
      id: 'electron-diffraction',
      title: 'Electrons diffract',
      scene(s) {
        const t = s.tex('\\text{1927: electrons on a nickel crystal}', { x: 480, y: 110, size: 34, visible: false });
        const rings = [50, 100, 150].map((r) => s.circle(480, 330, r, { color: C.blue, width: 4, visible: false }));
        const v = s.tex(`100\\ \\text{V}:\\ \\lambda = ${fx(LAMBDA_100V, 3)}\\ \\text{nm}`, { x: 480, y: 530, size: 34, color: C.yellow, visible: false });
        return { t, rings, v };
      },
      steps: [
        {
          say: 'The idea was confirmed in nineteen twenty-seven, when electrons fired at a nickel crystal came off in a diffraction pattern, just like X-rays.',
          do: async (s, o) => {
            await o.t.fadeIn();
            await s.stagger(o.rings.map((r) => () => r.draw()), 200);
          },
        },
        {
          say: `An electron accelerated through a hundred volts has a wavelength of about $${fx(LAMBDA_100V, 2)}\\ \\text{nm}$\{an eighth of a nanometer\}, about the spacing of atoms in a crystal.`,
          do: (s, o) => o.v.write(),
        },
        { say: 'Those short wavelengths are why an electron microscope resolves far finer detail than a light microscope.' },
      ],
    },
    {
      id: 'debroglie-mass',
      kind: 'try',
      title: 'Electron or proton?',
      say: 'Same speed, different masses.',
      prompt: 'An electron and a proton move at the same speed. Which has the longer de Broglie wavelength?',
      answer: { type: 'choice', value: 'electron' },
      choices: [
        { id: 'proton', label: 'The proton, because it is bigger', why: 'Size does not enter $\\lambda = h/(mv)$; the bigger mass gives the proton more momentum and a shorter wavelength.' },
        { id: 'equal', label: 'They are equal, because the speeds are equal', why: 'Wavelength depends on momentum $mv$, not speed alone, and the masses differ.' },
        { id: 'electron', label: 'The electron', why: `Right: same $v$, so the lighter particle has the longer wavelength, $m_p/m_e \\approx ${Math.round(MASS_RATIO)}$ times longer.` },
        { id: 'neither', label: 'Neither: only light has a wavelength', why: 'Electron diffraction shows matter has a wavelength too, $\\lambda = h/p$.' },
      ],
      hint: '$\\lambda = h/(mv)$: which has less momentum?',
      solution: [
        'de Broglie: $\\lambda = h/p = h/(mv)$, so the particle with less momentum has the longer wavelength.',
        `Same $v$, so $\\lambda \\propto 1/m$: $\\lambda_e/\\lambda_p = m_p/m_e \\approx ${Math.round(MASS_RATIO)}$. The electron\u2019s wavelength is the longer one.`,
        'Check: size has nothing to do with it; momentum does. That is why electrons, the lightest particles, are the ones that diffract easily.',
      ],
    },
    {
      id: 'baseball',
      kind: 'try',
      title: 'Why baseballs don\'t diffract',
      say: 'Compare an electron and a baseball at the same speed.',
      prompt: `An electron and a 0.145 kg baseball both move at ${BB_V} m/s. Roughly how many times longer is the electron's wavelength?`,
      answer: { type: 'choice', value: 'huge' },
      choices: [
        { id: 'huge', label: `About $10^{${BB_POW}}$ times`, why: `Right: $\\lambda \\propto 1/m$, and $0.145/(9.11\\times 10^{-31}) \\approx 10^{${BB_POW}}$. The baseball\u2019s wavelength, $${(BB_BASEBALL / 10 ** Math.floor(Math.log10(BB_BASEBALL))).toFixed(1)}\\times 10^{${Math.floor(Math.log10(BB_BASEBALL))}}$ m, is far smaller than a nucleus.` },
        { id: 'k', label: 'About 1000 times', why: 'The mass ratio is astronomically larger than 1000.' },
        { id: 'same', label: 'The same', why: 'Same speed, but momentum $mv$ is vastly different.' },
        { id: 'shorter', label: 'The electron\u2019s is shorter', why: 'Less momentum means a longer wavelength.' },
      ],
      hint: 'At equal speed, $\\lambda$ scales as $1/m$.',
      solution: [
        'de Broglie: $\\lambda = h/(mv)$. Same speed, so $\\lambda_e/\\lambda_{\\text{ball}} = m_{\\text{ball}}/m_e$.',
        `$\\dfrac{0.145\\ \\text{kg}}{9.11\\times 10^{-31}\\ \\text{kg}} = ${fx(0.145 / M_E / 10 ** BB_POW, 1)}\\times 10^{${BB_POW}}$, i.e. about $10^{${BB_POW}}$.`,
        `In numbers: $\\lambda_e = h/(m_e v) = ${fx(BB_ELECTRON * 1e6, 0)}\\ \\mu$m, while $\\lambda_{\\text{ball}} = ${(BB_BASEBALL / 10 ** Math.floor(Math.log10(BB_BASEBALL))).toFixed(1)}\\times 10^{${Math.floor(Math.log10(BB_BASEBALL))}}$ m.`,
        'Check: a wave effect needs a wavelength comparable to the openings it meets; the baseball\'s is far smaller than a nucleus, so baseballs never diffract.',
      ],
    },
    {
      id: 'debroglie-workout',
      kind: 'workout',
      title: 'Wavelength of a slow electron',
      say: 'Kinetic energy to momentum to wavelength.',
      ...dbItem(DB),
      rubric: ['Converted eV to J.', 'Used $p = \\sqrt{2mK}$ (non-relativistic).', 'Found $\\lambda = h/p$ and reported nm.'],
      generate(rand) {
        return dbItem({ ke: rand.int(2, 40) * 5 });
      },
    },
    // ------------------------------------------------ uncertainty
    {
      id: 'uncertainty',
      title: 'The uncertainty principle',
      scene(s) {
        const wide = wavePacket(s, { x0: 80, x1: 880, y: 200, sigma: 220, center: 480, amp: 50, visible: false });
        const narrow = wavePacket(s, { x0: 80, x1: 880, y: 380, sigma: 50, center: 480, amp: 60, wavelength: 30, visible: false });
        const wideLab = s.tex('\\text{large } \\Delta x,\\ \\text{one clear } \\lambda:\\ \\text{small } \\Delta p', { x: 480, y: 115, size: 30, color: C.muted, visible: false });
        const narrowLab = s.tex('\\text{small } \\Delta x:\\ \\text{large } \\Delta p', { x: 80, y: 335, size: 30, color: C.muted, anchor: [0, 0.5], visible: false });
        const eq = s.tex('\\Delta x\\,\\Delta p \\ge \\dfrac{\\hbar}{2}', { x: 480, y: 520, size: 44, visible: false });
        return { wide, narrow, wideLab, narrowLab, eq };
      },
      steps: [
        {
          say: 'Waves bring a built-in limit. A wave confined to a small region must mix many wavelengths, so its momentum is spread out.',
          do: async (s, o) => {
            await s.all(o.wide.fadeIn(), o.wideLab.fadeIn());
            await s.all(o.narrow.fadeIn(), o.narrowLab.fadeIn());
          },
        },
        {
          say: "Heisenberg's uncertainty principle makes this precise: $\\Delta x\\,\\Delta p \\ge \\hbar/2${delta x times delta p is at least h bar over two}.",
          do: (s, o) => o.eq.write(),
        },
        {
          say: "The more precisely you pin down where a particle is, the less precisely its momentum can be defined. That's not a flaw in the instruments; it's what being a wave means.",
        },
        {
          say: "It also explains why the electron doesn't fall into the nucleus: squeezing it closer would raise its momentum spread, and with it its kinetic energy.",
        },
      ],
    },
    {
      id: 'halve-dx',
      kind: 'try',
      title: 'Squeezing a particle',
      say: 'What happens to the momentum spread?',
      prompt: 'You halve the region $\\Delta x$ a particle is confined to. What happens to the **minimum** momentum spread $\\Delta p$?',
      answer: { type: 'choice', value: 'double' },
      choices: [
        { id: 'double', label: 'It doubles', why: 'Right: $\\Delta p_{\\min} = \\hbar/(2\\Delta x)$, inversely proportional to $\\Delta x$.' },
        { id: 'half', label: 'It halves', why: 'That treats them as proportional; the product is fixed, so one grows as the other shrinks.' },
        { id: 'same', label: 'It stays the same', why: 'The limit is on the product $\\Delta x\\,\\Delta p$, so shrinking $\\Delta x$ must raise $\\Delta p$.' },
        { id: 'four', label: 'It quadruples', why: 'No square: $\\Delta p_{\\min}$ goes as $1/\\Delta x$. (The kinetic energy, $\\propto p^2$, would quadruple.)' },
      ],
      hint: 'Solve $\\Delta x\\,\\Delta p = \\hbar/2$ for $\\Delta p$.',
      solution: [
        'The uncertainty principle bounds the product: $\\Delta x\\,\\Delta p \\ge \\hbar/2$, so the smallest allowed momentum spread is $\\Delta p_{\\min} = \\hbar/(2\\Delta x)$.',
        'That is inversely proportional to $\\Delta x$: with $\\Delta x \\to \\Delta x/2$, $\\Delta p_{\\min} \\to \\hbar/(2\\cdot\\Delta x/2) = 2\\,\\Delta p_{\\min}$. It doubles.',
        'Check: squeezing a wave into less space forces it to mix more wavelengths. (The kinetic energy, $\\propto p^2$, would go up four times.)',
      ],
    },
    {
      id: 'uncertainty-workout',
      kind: 'workout',
      title: 'An electron in an atom',
      say: 'How uncertain is the speed of an electron confined to an atom?',
      ...unItem(UN),
      rubric: ['Used $\\Delta p_{\\min} = \\hbar/(2\\Delta x)$ with $\\Delta x$ in meters.', 'Divided by $m_e$ to get $\\Delta v$.', 'Reported km/s.'],
      generate(rand) {
        return unItem({ pm: rand.int(5, 50) * 10 });
      },
    },
    {
      id: 'orbitals',
      title: 'From orbits to orbitals',
      scene(s) {
        const cloud = [40, 80, 120, 160].map((r, i) => s.circle(480, 300, r, { color: C.blue, width: 0, fill: C.blue, visible: false }));
        const core = s.dot(480, 300, { r: 8, color: C.red, visible: false });
        const t = s.tex('\\text{orbital: where the electron is likely}', { x: 480, y: 520, size: 32, visible: false });
        return { cloud, core, t };
      },
      steps: [
        {
          say: "Bohr's neat circular orbits turned out to be a stepping stone. In the full theory, Schrodinger's equation, the electron is a wave spread around the nucleus.",
          do: (s, o) => s.all(...o.cloud.map((c, i) => c.fadeIn({ to: 0.25 - i * 0.05 })), o.core.fadeIn()),
        },
        {
          say: "The orbit becomes an orbital: a cloud showing where the electron is likely to be found. But hydrogen's energies come out exactly as Bohr's, which is why his model is still the right tool for spectra in this course.",
          do: (s, o) => o.t.fadeIn(),
        },
      ],
    },
    // ------------------------------------------------ derivation + explain
    {
      id: 'derive-quantization',
      kind: 'workout',
      title: 'Deriving Bohr\'s rule',
      say: 'Derive Bohr\'s quantization rule from de Broglie\'s wave.',
      prompt: 'An electron of mass $m$ moves at speed $v$ on a circular orbit of radius $r$. Using $\\lambda = h/(mv)$ and the requirement that a whole number $n$ of wavelengths fit around the orbit, derive Bohr\'s rule $mvr = n\\hbar$ for the angular momentum. Explain why non-integer $n$ is not allowed.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'Think of the electron as a wave running around the orbit: what must be true after one full lap?',
        'Write the standing-wave condition as circumference $= n\\lambda$.',
        'Substitute $\\lambda = h/(mv)$, multiply through by $mv$, and use $\\hbar = h/2\\pi$.',
      ],
      solution: [
        'Picture: the electron\'s de Broglie wave runs around a circle of circumference $2\\pi r$. For a steady (standing) wave it must join itself smoothly after one lap: $2\\pi r = n\\lambda$, $n = 1, 2, 3, \\ldots$',
        'Substitute de Broglie\'s $\\lambda = h/(mv)$: $2\\pi r = \\dfrac{nh}{mv}$.',
        'Multiply by $mv/2\\pi$: $mvr = n\\dfrac{h}{2\\pi} = n\\hbar$. The angular momentum $L = mvr$ comes only in whole multiples of $\\hbar$, which is Bohr\'s rule.',
        'Why integers: for non-integer $n$ the wave returns out of phase with itself, and over many laps the mismatched passes cancel, so no steady state exists.',
        'Check: units of $mvr$ are kg·m²/s = J·s, the units of $\\hbar$. Combined with the Coulomb force for the circular orbit, this rule gives $r_n = n^2 a_0$ and $E_n = -13.6\\ \\text{eV}/n^2$.',
      ],
      rubric: ['Stated $2\\pi r = n\\lambda$.', 'Substituted $\\lambda = h/(mv)$.', 'Reached $mvr = n\\hbar$ and justified integer $n$.'],
    },
    {
      id: 'explain-atoms',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, explain the atom picture in your own words.',
      prompt: 'Explain why hydrogen gas shows sharp spectral lines instead of a rainbow, and how the wave nature of the electron accounts for the allowed energies.',
      points: [
        'The atom has only discrete energies, $E_n = -13.6\\ \\text{eV}/n^2$.',
        'Each line is one photon from a jump between two levels: $hf = E_{\\text{upper}} - E_{\\text{lower}}$; absorption uses the same gaps.',
        'The electron has a de Broglie wavelength $\\lambda = h/p$.',
        'Only orbits holding a whole number of wavelengths ($2\\pi r = n\\lambda$) are stable standing waves, giving the discrete levels.',
      ],
    },
  ],
};
