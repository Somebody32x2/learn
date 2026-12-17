import { C } from '../../lectern/src/core/stage.js';
import {
  nuclide, massDefect, bindingEnergy, bindingPerNucleon, semfCurve, stableZ, fusionDT, fissionU235, nuclearRadius,
  DECAYS, decay, decayChain, U238_SERIES, symbol, ELEMENT_NAMES, nucName, M_H1, M_N, U_MEV,
  remaining, activity, decayConstant, ageFromFraction, C14_HALF_LIFE, lifetimes, aliveCount,
} from '../model/quantum.js';
import { coulomb, E_CHARGE } from '../model/electric.js';

// ---------------------------------------------------------------- data (every number from the model)

const fx = (v, d = 2) => v.toFixed(d).replace('-', '\u2212');
const iso = ({ Z, A }) => `{}^{${A}}_{${Z}}\\mathrm{${symbol(Z)}}`;
const isoA = ({ Z, A }) => `{}^{${A}}\\mathrm{${symbol(Z)}}`;

const HE = nuclide('He-4');
const FE = nuclide('Fe-56');
const U235 = nuclide('U-235');
const BA = nuclide('Ba-141');
const KR = nuclide('Kr-92');
const H2 = nuclide('H-2');
const H3 = nuclide('H-3');
const O16 = nuclide('O-16');
const R_U = nuclearRadius(238) * 1e15; // fm
const F_PP = coulomb(E_CHARGE, E_CHARGE, 2e-15); // N, two protons 2 fm apart
const Q_FUS = fusionDT();
const Q_FIS = fissionU235();

const CHAIN = decayChain({ Z: 92, A: 238 }, U238_SERIES);
const N_ALPHA = CHAIN.filter((c) => c.mode === 'alpha').length;
const N_BETA = CHAIN.filter((c) => c.mode === 'betaMinus').length;
const LAST = CHAIN.at(-1);

const RA = { Z: 88, A: 226 };
const RA_D = decay(RA, 'alpha');
const TH234 = { Z: 90, A: 234 };
const TH_D = decay(TH234, 'betaMinus');
const C14 = { Z: 6, A: 14 };
const C14_D = decay(C14, 'betaMinus');

const LIVES = lifetimes(144, 7);
const ALIVE = [0, 1, 2, 3].map((k) => aliveCount(LIVES, k));
const AGE_QUARTER = ageFromFraction(0.25, C14_HALF_LIFE);

// ---------------------------------------------------------------- figure helpers (stage coordinates)

/** A nucleus of Z protons (red) and N neutrons (muted), packed on a sunflower spiral around (x, y). */
function nucleus(s, { x, y, Z, N, r = 9, visible = false }) {
  const n = Z + N;
  const dots = [];
  for (let i = 0; i < n; i++) {
    const rho = r * 1.15 * Math.sqrt(i + 0.5);
    const th = i * 2.39996;
    const proton = Math.floor(((i + 1) * Z) / n) > Math.floor((i * Z) / n);
    dots.push(s.dot(x + rho * Math.cos(th), y + rho * Math.sin(th), { r, color: proton ? C.red : C.muted, visible }));
  }
  return s.group(...dots);
}

/** Binding-energy-per-nucleon panel: axes (x = A / 100), the liquid-drop curve and the measured dots. */
function beFigure(s, visible) {
  const ax = s.axes({ x: 500, y: 300, width: 760, height: 400, range: [0, 2.5, 0, 10], labels: false, visible });
  const curve = ax.graph((x) => semfCurve(100 * x), { domain: [0.12, 2.45], color: C.ink, width: 4, visible });
  const at = (nuc) => ax.toStage([nuc.A / 100, bindingPerNucleon(nuc)]);
  const tick = (t, x, y, anchor) => s.tex(t, { x, y, size: 30, color: C.muted, anchor, visible });
  const frame = s.group(
    tick('B/A\\ (\\text{MeV})', 125, 55, [0, 0.5]),
    tick('A', 880, 535, [1, 0.5]),
    ...[5, 10].map((v) => tick(String(v), 108, ax.toStage([0, v])[1], [1, 0.5])),
    ...[50, 100, 150, 200].map((v) => tick(String(v), ax.toStage([v / 100, 0])[0], 525, [0.5, 0.5])),
  );
  const mk = (nuc, label, dx, dy) => {
    const [px, py] = at(nuc);
    return { dot: s.dot(px, py, { r: 8, color: C.ink, visible }), label: label ? s.tex(label, { x: px + dx, y: py + dy, size: 30, visible }) : null, at: [px, py] };
  };
  const he = mk(HE, isoA(HE), 40, -28);
  const c12 = mk(nuclide('C-12'), '', 0, 0);
  const fe = mk(FE, isoA(FE), 0, -40);
  const u = mk(U235, isoA(U235), 0, -40);
  const h2 = mk(H2, isoA(H2), 44, 0);
  return { ax, curve, frame, he, c12, fe, u, h2, at };
}
/** Draw the measured dots one after another. */
const beShow = (s, b) => s.stagger([b.h2, b.he, b.c12, b.fe, b.u].map((m) => () => Promise.all([m.dot.draw(), m.label?.fadeIn()])), 300);

/** N–Z chart: one column per N (123–147), one row per Z (81–93). */
const NZ = { n0: 123, n1: 147, z0: 81, z1: 93, cw: 32, x0: 100, y0: 95 };
const ncx = (N) => NZ.x0 + (N - NZ.n0 + 0.5) * NZ.cw;
const ncy = (Z) => NZ.y0 + (NZ.z1 - Z + 0.5) * NZ.cw;
function chartFigure(s) {
  const W = (NZ.n1 - NZ.n0 + 1) * NZ.cw;
  const H = (NZ.z1 - NZ.z0 + 1) * NZ.cw;
  let d = '';
  for (let i = 0; i <= NZ.n1 - NZ.n0 + 1; i++) d += `M${NZ.x0 + i * NZ.cw} ${NZ.y0}v${H}`;
  for (let j = 0; j <= NZ.z1 - NZ.z0 + 1; j++) d += `M${NZ.x0} ${NZ.y0 + j * NZ.cw}h${W}`;
  const grid = s.path(d, { color: C.muted, width: 1, opacity: 0.45 });
  const valley = [];
  for (let A = 204; A <= 242; A++) {
    const Z = stableZ(A);
    const N = A - Z;
    if (N >= NZ.n0 && N <= NZ.n1 + 1 && Z >= NZ.z0 && Z <= NZ.z1 + 1) valley.push([NZ.x0 + (N - NZ.n0 + 0.5) * NZ.cw, NZ.y0 + (NZ.z1 - Z + 0.5) * NZ.cw]);
  }
  const stable = s.path('M' + valley.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L'), { color: C.muted, width: 3, dash: true });
  const t = (tex, x, y, anchor) => s.tex(tex, { x, y, size: 30, color: C.muted, anchor });
  const ticks = s.group(
    t('Z', NZ.x0 - 12, NZ.y0 - 12, [1, 0.5]),
    t('92', NZ.x0 - 12, ncy(92), [1, 0.5]),
    t('82', NZ.x0 - 12, ncy(82), [1, 0.5]),
    t('124', ncx(124), NZ.y0 + H + 24, [0.5, 0.5]),
    t('146', ncx(146), NZ.y0 + H + 24, [0.5, 0.5]),
    t('N', NZ.x0 + W + 22, NZ.y0 + H + 24, [1, 0.5]),
  );
  return { grid, stable, ticks };
}
const chainDot = (s, c, visible) => s.dot(ncx(c.N), ncy(c.Z), { r: 11, color: c === LAST ? C.green : C.ink, visible });
const chainInfo = (i) => `${isoA(CHAIN[i])}${CHAIN[i + 1] ? `\\quad T_{1/2} = \\text{${CHAIN[i + 1].halfLife}}` : '\\quad \\text{stable}'}`;
function chainArrow(s, i) {
  const a = CHAIN[i - 1];
  const b = CHAIN[i];
  const [x1, y1, x2, y2] = [ncx(a.N), ncy(a.Z), ncx(b.N), ncy(b.Z)];
  const L = Math.hypot(x2 - x1, y2 - y1);
  const k = 12 / L;
  return s.arrow(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, x2 - (x2 - x1) * k, y2 - (y2 - y1) * k, { color: b.mode === 'alpha' ? C.red : C.blue, width: 4, visible: false });
}
/** A chain scene's starting picture: everything up to index k already drawn. */
function chainScene(s, k) {
  const fig = chartFigure(s);
  const dots = CHAIN.map((c, i) => chainDot(s, c, i <= k));
  const arrows = CHAIN.map((c, i) => (i === 0 ? null : chainArrow(s, i)));
  arrows.slice(1, k + 1).forEach((a) => a.show());
  const label = s.tex(isoA(CHAIN[k]), { x: ncx(CHAIN[k].N) + 18, y: ncy(CHAIN[k].Z) - 26, size: 30, anchor: [0, 0.5] });
  const info = s.tex(chainInfo(k), { x: 900, y: 55, size: 32, anchor: [1, 0.5] });
  return { ...fig, dots, arrows, label, info };
}
/** Step the chain from its current nucleus to index i. */
async function chainTo(s, o, i, { fast = false } = {}) {
  const c = CHAIN[i];
  await s.all(o.label.fadeOut({ duration: 200 }), o.info.fadeOut({ duration: 200 }));
  await o.arrows[i].draw({ duration: fast ? 250 : 800 });
  await o.dots[i].draw({ duration: fast ? 150 : 450 });
  o.label = s.tex(isoA(c), { x: ncx(c.N) + 18, y: ncy(c.Z) - 26, size: 30, anchor: [0, 0.5], visible: false });
  o.info = s.tex(chainInfo(i), { x: 900, y: 55, size: 32, anchor: [1, 0.5], visible: false });
  await s.all(o.label.fadeIn(), o.info.fadeIn());
}

/** Decay-curve panel: N / N0 against t in half-lives. */
function decayAxes(s, { x = 330, y = 330, width = 500, height = 320, visible = false } = {}) {
  const ax = s.axes({ x, y, width, height, range: [0, 4.4, 0, 1.15], labels: false, visible });
  const t = (tex, px, py, anchor) => s.tex(tex, { x: px, y: py, size: 30, color: C.muted, anchor, visible });
  const [ox, oy] = ax.toStage([0, 0]);
  const frame = s.group(
    t('N/N_0', ox, oy - height - 10, [0, 1]),
    t('1', ox - 12, ax.toStage([0, 1])[1], [1, 0.5]),
    ...[1, 2, 3, 4].map((k) => t(`${k}T`, ax.toStage([k, 0])[0], oy + 24, [0.5, 0.5])),
    t('t', ox + width, oy - 22, [1, 0.5]),
  );
  return { ax, frame };
}

/** Small chart for the beta-daughter question: N 141–145, Z 88–92, cells 90 px. */
const PK = { n0: 141, n1: 145, z0: 88, z1: 92, cw: 90, x0: 290, y0: 50 };
const pkx = (N) => PK.x0 + (N - PK.n0 + 0.5) * PK.cw;
const pky = (Z) => PK.y0 + (PK.z1 - Z + 0.5) * PK.cw;
const CANDS = [
  { id: 'sq1', n: 1, Z: TH234.Z + 1, N: TH234.A - TH234.Z - 1 },
  { id: 'sq2', n: 2, Z: TH234.Z + 1, N: TH234.A - TH234.Z },
  { id: 'sq3', n: 3, Z: TH234.Z - 1, N: TH234.A - TH234.Z + 1 },
  { id: 'sq4', n: 4, Z: TH234.Z - 2, N: TH234.A - TH234.Z - 2 },
];
const BETA_ANSWER = CANDS.find((c) => c.Z === TH_D.Z && c.N === TH_D.A - TH_D.Z).id;
function pickChart(s) {
  for (let N = PK.n0; N <= PK.n1; N++) {
    for (let Z = PK.z0; Z <= PK.z1; Z++) s.rect(pkx(N) - PK.cw / 2, pky(Z) - PK.cw / 2, PK.cw, PK.cw, { color: C.muted, width: 2 });
  }
  const thN = TH234.A - TH234.Z;
  s.rect(pkx(thN) - PK.cw / 2 + 4, pky(TH234.Z) - PK.cw / 2 + 4, PK.cw - 8, PK.cw - 8, { color: C.yellow, width: 6 });
  s.tex(isoA(TH234), { x: pkx(thN), y: pky(TH234.Z), size: 40 });
  for (const c of CANDS) s.tex(String(c.n), { x: pkx(c.N), y: pky(c.Z), size: 54, color: C.blue });
  for (let Z = PK.z0; Z <= PK.z1; Z++) s.tex(String(Z), { x: PK.x0 - 16, y: pky(Z), size: 40, color: C.muted, anchor: [1, 0.5] });
  for (let N = PK.n0; N <= PK.n1; N++) s.tex(String(N), { x: pkx(N), y: PK.y0 + 5 * PK.cw + 34, size: 40, color: C.muted });
  s.tex('Z', { x: PK.x0 - 80, y: PK.y0 + 20, size: 44, color: C.muted });
  s.tex('N', { x: PK.x0 + 5 * PK.cw + 40, y: PK.y0 + 5 * PK.cw + 34, size: 44, color: C.muted });
}

// ---------------------------------------------------------------- interlude data

const THREE = remaining(1, 3, 1);
const THREE_CHOICES = [
  { id: 'third', v: 1 / 3, label: '$1/3$', why: 'That treats decay as losing a third each time, so it would be gone after three: decay is exponential, not linear.' },
  { id: 'sixth', v: 1 / 6, label: '$1/6$', why: 'That doubles and then triples the denominator. Each half-life multiplies what is left by $\\tfrac12$ again.' },
  { id: 'eighth', v: 1 / 8, label: '$1/8$', why: 'Right: each half-life halves what is left, $\\tfrac12\\cdot\\tfrac12\\cdot\\tfrac12 = \\tfrac18$.' },
  { id: 'ninth', v: 1 / 9, label: '$1/9$', why: 'That squares three. The fraction left is $(\\tfrac12)^n$ with $n = 3$ half-lives, not $1/n^2$.' },
];
const THREE_ANSWER = THREE_CHOICES.find((c) => Math.abs(c.v - THREE) < 1e-12).id;

const RANKED = [HE, FE, U235].slice().sort((a, b) => bindingPerNucleon(b) - bindingPerNucleon(a));
const RANK_CHOICES = [
  { id: 'fe-u-he', order: ['Fe-56', 'U-235', 'He-4'] },
  { id: 'fe-he-u', order: ['Fe-56', 'He-4', 'U-235'] },
  { id: 'u-fe-he', order: ['U-235', 'Fe-56', 'He-4'] },
  { id: 'he-fe-u', order: ['He-4', 'Fe-56', 'U-235'] },
];
const RANK_ANSWER = RANK_CHOICES.find((c) => c.order.join() === RANKED.map((n) => n.id).join()).id;
const RANK_WHY = {
  'fe-u-he': `Right: iron sits at the peak (${fx(bindingPerNucleon(FE))} MeV), uranium-235 a bit lower (${fx(bindingPerNucleon(U235))} MeV), and helium-4, though unusually tight for its size, lower still (${fx(bindingPerNucleon(HE))} MeV).`,
  'fe-he-u': `Helium-4 is a bump above its light neighbors, but at ${fx(bindingPerNucleon(HE))} MeV it is still below uranium-235's ${fx(bindingPerNucleon(U235))} MeV.`,
  'u-fe-he': 'More nucleons means more total binding energy, not more per nucleon: the Coulomb repulsion drags heavy nuclei below iron.',
  'he-fe-u': 'Being "very stable" for a light nucleus is not the same as the highest B/A: the curve peaks at iron.',
};

/** Binding-energy workout from a nuclide's measured atomic mass. */
function bindingItem(nuc) {
  const N = nuc.A - nuc.Z;
  const dm = massDefect(nuc);
  const E = bindingEnergy(nuc);
  return {
    prompt: `The neutral ${nucName(nuc)} atom ($Z = ${nuc.Z}$, $A = ${nuc.A}$) has mass $${nuc.mass}\\ \\text{u}$. With $m_{\\text{H}} = ${M_H1}\\ \\text{u}$ (a hydrogen atom), $m_n = ${M_N}\\ \\text{u}$ and $1\\ \\text{u}\\cdot c^2 = ${U_MEV}\\ \\text{MeV}$, find its **total binding energy in MeV**.`,
    answer: { type: 'number', value: E, tol: Math.abs(E) * 0.01 },
    hints: [
      'Binding energy is the energy of the missing mass: (mass of the separate parts) minus (mass of the whole), times $c^2$.',
      `Count the parts: $Z = ${nuc.Z}$ protons (as hydrogen atoms, so the electrons cancel) and $N = A - Z = ${N}$ neutrons.`,
      `Parts weigh $${fx(nuc.Z * M_H1 + N * M_N, 5)}$ u; $\\Delta m = $ that $- ${nuc.mass}$ u; then multiply by $${U_MEV}\\ \\text{MeV/u}$.`,
    ],
    solution: [
      'Asked: the energy needed to pull the nucleus completely apart. A bound nucleus weighs less than its free parts, and that mass defect times $c^2$ is the binding energy: $E_B = (Z m_{\\text{H}} + N m_n - M_{\\text{atom}})\\,c^2$.',
      `Parts: $Z = ${nuc.Z}$ hydrogen atoms and $N = ${nuc.A} - ${nuc.Z} = ${N}$ neutrons. Using hydrogen-atom masses makes the $Z$ electrons cancel against the atom's electrons.`,
      `$Z m_{\\text{H}} + N m_n = ${nuc.Z}(${M_H1}\\ \\text{u}) + ${N}(${M_N}\\ \\text{u}) = ${fx(nuc.Z * M_H1 + N * M_N, 5)}\\ \\text{u}$, so $\\Delta m = ${fx(nuc.Z * M_H1 + N * M_N, 5)} - ${nuc.mass} = ${fx(dm, 5)}\\ \\text{u}$.`,
      `$E_B = \\Delta m\\,c^2 = ${fx(dm, 5)}\\ \\text{u} \\times ${U_MEV}\\ \\text{MeV/u} = ${fx(E, 1)}\\ \\text{MeV}$.`,
      `Check: per nucleon $${fx(E, 1)}/${nuc.A} = ${fx(E / nuc.A)}\\ \\text{MeV}$, on the B/A curve (about 7–9 MeV for all but the lightest nuclei); $\\Delta m$ is positive and under 1% of the mass, as it must be.`,
    ],
    data: nuc,
  };
}
const BIND_POOL = ['Li-6', 'C-12', 'O-16', 'Fe-56', 'Ni-62', 'U-238'].map(nuclide);

/** Activity after t days, from R0 (kBq) and T (days). */
function activityItem({ R0, T, t }) {
  const n = t / T;
  const R = remaining(R0, t, T);
  const lam = decayConstant(T);
  return {
    prompt: `A radioactive tracer has activity $R_0 = ${R0}\\ \\text{kBq}$ and a half-life of $T_{1/2} = ${T}\\ \\text{days}$. What is its activity after $t = ${t}\\ \\text{days}$, **in kBq**?`,
    answer: { type: 'number', value: R, tol: R * 0.015 },
    hints: [
      'Activity $R = \\lambda N$ falls by the same factor as $N$.',
      `Count half-lives: $t/T_{1/2} = ${t}/${T}$ (it need not be a whole number), then $R = R_0(\\tfrac12)^{t/T_{1/2}}$.`,
      `$R = ${R0}\\times(\\tfrac12)^{${fx(n, 3)}}$ kBq; evaluate the power on a calculator.`,
    ],
    solution: [
      'Asked: the activity (decays per second) after a time that is not a whole number of half-lives.',
      `Activity is proportional to the number of nuclei ($R = \\lambda N$, with $\\lambda$ fixed), so it decays by the same law: $R = R_0\\,(\\tfrac12)^{t/T_{1/2}}$.`,
      `Half-lives elapsed: $t/T_{1/2} = ${t}\\ \\text{days}/${T}\\ \\text{days} = ${fx(n, 3)}$.`,
      `$(\\tfrac12)^{${fx(n, 3)}} = ${fx(2 ** -n, 4)}$, so $R = ${R0}\\ \\text{kBq} \\times ${fx(2 ** -n, 4)} = ${fx(R, 1)}\\ \\text{kBq}$.`,
      `Check with the decay constant: $\\lambda = \\ln 2/T_{1/2} = ${fx(lam, 4)}\\ \\text{day}^{-1}$, $R = R_0 e^{-\\lambda t} = ${R0}\\,e^{-${fx(lam * t, 3)}} = ${fx(R, 1)}\\ \\text{kBq}$. It lies between $R_0/2^{${Math.floor(n)}} = ${fx(R0 / 2 ** Math.floor(n), 1)}$ and $R_0/2^{${Math.floor(n) + 1}} = ${fx(R0 / 2 ** (Math.floor(n) + 1), 1)}$ kBq, as it should.`,
    ],
    data: { R0, T, t },
  };
}

/** Carbon-14 age from the percentage left. */
function carbonItem(p) {
  const age = ageFromFraction(p / 100, C14_HALF_LIFE);
  return {
    prompt: `A wooden tool has ${p}% of the carbon-14 fraction of living wood. Carbon-14 has $T_{1/2} = ${C14_HALF_LIFE}\\ \\text{years}$. How old is the tool, **in years**?`,
    answer: { type: 'number', value: age, tol: age * 0.01 },
    hints: [
      'The carbon-14 fraction falls by half every half-life after death; you need how many half-lives give the fraction left.',
      `Solve $\\tfrac{N}{N_0} = (\\tfrac12)^{t/T_{1/2}}$ for $t$ with $\\tfrac{N}{N_0} = ${fx(p / 100)}$.`,
      `Take logs: $t = T_{1/2}\\,\\log_2(N_0/N) = T_{1/2}\\,\\dfrac{\\ln(1/${fx(p / 100)})}{\\ln 2}$.`,
    ],
    solution: [
      'Asked: the time since the wood died. While alive it keeps the atmospheric carbon-14 fraction; after death the carbon-14 decays and is not replaced.',
      `Decay law: $\\tfrac{N}{N_0} = (\\tfrac12)^{t/T_{1/2}} = ${fx(p / 100)}$.`,
      `Take logs: $\\tfrac{t}{T_{1/2}} = \\log_2\\tfrac{N_0}{N} = \\dfrac{\\ln(1/${fx(p / 100)})}{\\ln 2} = ${fx(Math.log2(100 / p), 4)}$ half-lives.`,
      `$t = ${fx(Math.log2(100 / p), 4)} \\times ${C14_HALF_LIFE}\\ \\text{years} = ${Math.round(age)}\\ \\text{years}$.`,
      `Check: ${p}% is ${p > 50 ? 'more than half, so less than one half-life' : p > 25 ? 'between a half and a quarter, so between one and two half-lives' : p > 12.5 ? 'between a quarter and an eighth, so between two and three half-lives' : 'less than an eighth, so more than three half-lives'}, consistent with ${fx(Math.log2(100 / p), 2)}.`,
    ],
    data: { p },
  };
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'nuclear',
  title: 'Nuclear physics',
  goals: [
    'Read nuclide notation: Z protons, N neutrons, A = Z + N nucleons.',
    'Explain the strong force and why heavy nuclei need extra neutrons.',
    'Compute a mass defect and binding energy, and read the B/A curve to see why fusion and fission release energy.',
    'Balance alpha, beta and gamma decays and follow a decay chain on the N–Z chart.',
    'Use the decay law, half-life, decay constant and activity, including carbon dating.',
  ],
  beats: [
    // ------------------------------------------------ the nucleus
    {
      id: 'nucleus',
      title: 'A tiny, dense core',
      scene(s) {
        const atom = s.circle(250, 310, 200, { color: C.muted, width: 3, dash: true, visible: false });
        const core = s.dot(250, 310, { r: 5, color: C.red, visible: false });
        const zoom = s.group(
          s.line(254, 306, 600, 180, { color: C.muted, width: 2, dash: true, visible: false }),
          s.line(254, 314, 600, 440, { color: C.muted, width: 2, dash: true, visible: false }),
        );
        const nuc = nucleus(s, { x: 700, y: 310, Z: 6, N: 6, r: 16 });
        const legend = s.group(
          s.dot(610, 500, { r: 12, color: C.red, visible: false }),
          s.tex('p', { x: 632, y: 500, size: 32, anchor: [0, 0.5], visible: false }),
          s.dot(700, 500, { r: 12, color: C.muted, visible: false }),
          s.tex('n', { x: 722, y: 500, size: 32, anchor: [0, 0.5], visible: false }),
        );
        const fm = s.tex('1\\ \\text{fm} = 10^{-15}\\ \\text{m}', { x: 700, y: 90, size: 36, visible: false });
        const rLaw = s.tex('R \\approx 1.2\\ \\text{fm}\\cdot A^{1/3}', { x: 250, y: 75, size: 36, visible: false });
        const rU = s.tex(`R_{\\,{}^{238}\\mathrm{U}} \\approx ${fx(R_U, 1)}\\ \\text{fm}`, { x: 250, y: 545, size: 34, color: C.green, visible: false });
        return { atom, core, zoom, nuc, legend, fm, rLaw, rU };
      },
      steps: [
        {
          say: 'Every atom has a tiny, dense core: the nucleus, made of protons and neutrons, together called nucleons.',
          do: async (s, o) => {
            await s.all(o.atom.fadeIn(), o.core.draw());
            await o.zoom.fadeIn();
            await s.all(o.nuc.fadeIn(), o.legend.fadeIn());
          },
        },
        { say: 'Nuclei are measured in femtometers, $10^{-15}\\ \\text{m}${ten to the minus fifteen meters}.', do: (s, o) => o.fm.write() },
        {
          say: 'Even uranium-238 has a radius of only about seven femtometers, roughly ten thousand times smaller than the atom. Yet nearly all the atom\'s mass is in there.',
          do: async (s, o) => {
            await o.rLaw.write();
            await o.rU.fadeIn();
            await o.core.flash({ color: C.yellow });
          },
        },
      ],
    },
    {
      id: 'notation',
      title: 'Labeling a nucleus',
      scene(s) {
        const big = s.tex('{}^{\\part{A}{A}}_{\\part{Z}{Z}}\\mathrm{X}', { x: 240, y: 200, size: 110, visible: false });
        const zNote = s.tex('Z = \\text{protons (the element)}', { x: 420, y: 160, size: 34, color: C.red, anchor: [0, 0.5], visible: false });
        const aNote = s.tex('A = Z + N\\ \\ \\text{(all nucleons)}', { x: 420, y: 230, size: 34, anchor: [0, 0.5], visible: false });
        const c12 = nucleus(s, { x: 300, y: 430, Z: 6, N: 6, r: 13 });
        const c14 = nucleus(s, { x: 660, y: 430, Z: 6, N: 8, r: 13 });
        const l12 = s.tex(`${iso({ Z: 6, A: 12 })}\\ \\ N = 6`, { x: 300, y: 535, size: 34, visible: false });
        const l14 = s.tex(`${iso({ Z: 6, A: 14 })}\\ \\ N = 8`, { x: 660, y: 535, size: 34, visible: false });
        return { big, zNote, aNote, c12, c14, l12, l14 };
      },
      steps: [
        { say: 'A nucleus is labeled by two numbers.', do: (s, o) => o.big.write() },
        {
          say: '$Z${Z}, the atomic number, counts the protons, and that defines the element.',
          do: async (s, o) => {
            o.big.color('Z', C.red);
            await o.zNote.fadeIn({ shift: [-20, 0] });
          },
        },
        {
          say: 'A, the mass number, counts all the nucleons, so $A = Z + N${A equals Z plus N}, the number of neutrons.',
          do: async (s, o) => {
            await s.ring([o.big, 'A'], { color: 'yellow' });
            await o.aNote.fadeIn({ shift: [-20, 0] });
          },
        },
        {
          say: 'Isotopes have the same Z, but a different N, like carbon-12 and carbon-14.',
          do: async (s, o) => {
            await s.all(o.c12.fadeIn(), o.l12.fadeIn());
            await s.all(o.c14.fadeIn(), o.l14.fadeIn());
          },
        },
      ],
    },
    {
      id: 'strong-force',
      title: 'The strong force',
      scene(s) {
        const p1 = s.dot(180, 200, { r: 22, color: C.red, visible: false });
        const p2 = s.dot(300, 200, { r: 22, color: C.red, visible: false });
        const gap = s.brace(180, 245, 300, 245, { label: '2\\ \\text{fm}', side: 'below', size: 30 });
        gap.hide();
        const fl = s.arrow(155, 200, 70, 200, { color: C.ink, width: 6, visible: false });
        const fr = s.arrow(325, 200, 410, 200, { color: C.ink, width: 6, visible: false });
        const fLab = s.tex(`F_C = \\dfrac{ke^2}{r^2} \\approx ${Math.round(F_PP)}\\ \\text{N}`, { x: 240, y: 90, size: 34, visible: false });
        const sl = s.arrow(205, 165, 235, 165, { color: C.ink, width: 6, visible: false });
        const sr = s.arrow(275, 165, 245, 165, { color: C.ink, width: 6, visible: false });
        const sLab = s.tex('\\text{strong: range} \\approx 2\\text{–}3\\ \\text{fm}', { x: 240, y: 340, size: 32, visible: false });
        // a nucleus: one ringed proton, bonds to its neighbours, Coulomb reaching across
        const nuc = nucleus(s, { x: 690, y: 260, Z: 10, N: 12, r: 18 });
        const n = 22;
        const pos = Array.from({ length: n }, (_, i) => {
          const rho = 18 * 1.15 * Math.sqrt(i + 0.5);
          return [690 + rho * Math.cos(i * 2.39996), 260 + rho * Math.sin(i * 2.39996)];
        });
        const isP = (i) => Math.floor(((i + 1) * 10) / n) > Math.floor((i * 10) / n);
        const me = pos.findIndex((_, i) => isP(i) && i > 12);
        const near = pos.map((p, i) => [i, Math.hypot(p[0] - pos[me][0], p[1] - pos[me][1])]).filter(([i, d]) => i !== me && d < 50);
        const bonds = s.group(...near.map(([i]) => s.line(pos[me][0], pos[me][1], pos[i][0], pos[i][1], { color: C.ink, width: 5, visible: false })));
        const far = pos.map((_, i) => i).filter((i) => i !== me && isP(i) && !near.some(([j]) => j === i));
        const reach = s.group(...far.map((i) => s.line(pos[me][0], pos[me][1], pos[i][0], pos[i][1], { color: C.red, width: 2, dash: true, visible: false })));
        const heavy = s.tex(`${iso({ Z: 92, A: 238 })}:\\ N = ${238 - 92} > Z = 92`, { x: 690, y: 470, size: 34, visible: false });
        const bi = s.tex('Z > 83:\\ \\text{no stable nuclei}', { x: 690, y: 530, size: 32, color: C.muted, visible: false });
        return { p1, p2, gap, fl, fr, fLab, sl, sr, sLab, nuc, me: pos[me], bonds, reach, heavy, bi };
      },
      steps: [
        {
          say: 'Packing positive protons a few femtometers apart takes a huge force: two protons two femtometers apart repel with about sixty newtons.',
          do: async (s, o) => {
            await s.all(o.p1.draw(), o.p2.draw(), o.gap.fadeIn());
            await s.all(o.fl.draw(), o.fr.draw());
            await o.fLab.write();
          },
        },
        {
          say: 'What holds them together is the strong nuclear force, an attraction between any two nucleons, stronger than the Coulomb force at short range, but dying off within two or three femtometers.',
          do: async (s, o) => {
            await s.all(o.sl.draw(), o.sr.draw());
            await o.sLab.fadeIn();
          },
        },
        {
          say: 'Each nucleon only feels its nearest neighbors, while the electric repulsion reaches across the whole nucleus.',
          do: async (s, o) => {
            await o.nuc.fadeIn();
            await s.ring({ x: o.me[0] - 18, y: o.me[1] - 18, w: 36, h: 36 }, { color: 'yellow' });
            await o.bonds.fadeIn();
            await o.reach.fadeIn();
          },
        },
        {
          say: 'That\'s why heavy nuclei need more neutrons than protons, extra glue with no extra repulsion, and why nothing past bismuth is stable.',
          do: async (s, o) => {
            await o.heavy.write();
            await o.bi.fadeIn();
          },
        },
      ],
    },
    {
      id: 'mass-defect',
      title: 'The mass defect',
      scene(s) {
        const whole = nucleus(s, { x: 200, y: 230, Z: 2, N: 2, r: 20 });
        const parts = s.group(
          s.dot(560, 170, { r: 20, color: C.red, visible: false }),
          s.dot(660, 290, { r: 20, color: C.red, visible: false }),
          s.dot(780, 160, { r: 20, color: C.muted, visible: false }),
          s.dot(860, 280, { r: 20, color: C.muted, visible: false }),
        );
        const arrow = s.arrow(300, 230, 500, 230, { color: C.ink, width: 4, visible: false });
        const eLab = s.tex('+E_B', { x: 400, y: 195, size: 34, visible: false });
        const mWhole = s.tex(`M_{\\text{atom}} = ${HE.mass.toFixed(5)}\\ \\text{u}`, { x: 200, y: 380, size: 34, visible: false });
        const mParts = s.tex(`2m_{\\text{H}} + 2m_n = ${fx(2 * M_H1 + 2 * M_N, 5)}\\ \\text{u}`, { x: 700, y: 380, size: 34, visible: false });
        const law = s.tex('E_B = (\\Delta m)\\,c^2', { x: 480, y: 500, size: 48, color: C.green, visible: false });
        return { whole, parts, arrow, eLab, mWhole, mParts, law };
      },
      steps: [
        {
          say: 'Taking a nucleus apart costs energy.',
          do: async (s, o) => {
            await o.whole.fadeIn();
            await s.all(o.arrow.draw(), o.eLab.fadeIn());
            await o.parts.fadeIn();
          },
        },
        {
          say: 'So an assembled nucleus has less energy, and therefore less mass, than its separate parts.',
          do: async (s, o) => {
            await s.all(o.mWhole.fadeIn(), o.mParts.fadeIn());
            await s.surround(o.mWhole, { color: C.yellow }).draw();
          },
        },
        { say: 'The missing mass is the mass defect, and Einstein\'s $E = mc^2${E equals m c squared} converts it into the binding energy.', do: (s, o) => o.law.write() },
      ],
    },
    {
      id: 'binding-energy',
      title: 'Binding energy from masses',
      scene(s) {
        const row = (t, y, o = {}) => s.tex(t, { x: 60, y, size: 36, anchor: [0, 0.5], visible: false, ...o });
        const eq1 = row('\\Delta m = Z\\,m_{\\text{H}} + N\\,m_n - M_{\\text{atom}}', 80);
        const eq2 = row('E_B = (\\Delta m)\\,c^2', 140);
        const unit = row(`1\\ \\text{u}\\cdot c^2 = ${fx(U_MEV, 1)}\\ \\text{MeV}`, 192, { color: C.muted, x: 500 });
        const w1 = row(`\\begin{aligned}{}^{4}\\mathrm{He}:\\ \\Delta m &= 2(${M_H1}) + 2(${M_N})\\\\ &\\quad - ${HE.mass}\\end{aligned}`, 282);
        const w2 = row(`\\Delta m = ${fx(massDefect(HE), 5)}\\ \\text{u}`, 372);
        const w3 = row(`E_B = ${fx(massDefect(HE), 5)} \\times ${fx(U_MEV, 1)} = ${fx(bindingEnergy(HE), 1)}\\ \\text{MeV}`, 427);
        const w4 = row(`E_B/A = ${fx(bindingEnergy(HE), 1)}/4 = ${fx(bindingPerNucleon(HE))}\\ \\text{MeV per nucleon}`, 482, { color: C.green });
        const chem = row('\\text{chemistry: a few eV per atom}', 535, { color: C.muted, size: 32 });
        return { eq1, eq2, unit, w1, w2, w3, w4, chem };
      },
      steps: [
        { say: 'Add up the masses of the parts, subtract the mass of the whole, and multiply by $c^2${c squared}.', do: async (s, o) => { await o.eq1.write(); await o.eq2.write(); } },
        { say: 'In nuclear units, $1\\ \\text{u}\\cdot c^2 = 931.5\\ \\text{MeV}${one atomic mass unit is worth nine hundred thirty-one and a half M e V}.', do: (s, o) => o.unit.write() },
        {
          say: 'Helium-4: two hydrogen atoms and two neutrons, minus the atom, leave $0.0304\\ \\text{u}${zero point zero three zero four mass units}.',
          do: async (s, o) => { await o.w1.write(); await o.w2.write(); },
          hold: 2500,
        },
        {
          say: 'Times $931.5${nine thirty-one point five}, that is $28.3\\ \\text{MeV}${twenty-eight point three M e V}, about $7.07${seven point zero seven} per nucleon.',
          do: async (s, o) => { await o.w3.write(); await o.w4.write(); },
        },
        { say: 'Binding energies are millions of electron-volts per nucleon: about a million times the electron-volt scale of chemistry.', do: (s, o) => o.chem.fadeIn() },
      ],
    },
    {
      id: 'be-curve',
      title: 'The curve of binding energy',
      scene(s) {
        return beFigure(s, false);
      },
      steps: [
        {
          say: 'This is the curve of binding energy per nucleon: the energy needed to pull a nucleus apart, divided by its number of nucleons. Higher means more tightly bound. The smooth curve is the liquid-drop formula.',
          do: async (s, o) => {
            await s.all(o.ax.draw(), o.frame.fadeIn());
            await o.curve.draw({ duration: 2000 });
          },
        },
        {
          say: 'The dots are measured, from masses. A helium-4 atom is about three hundredths of a mass unit lighter than its parts. That missing mass is twenty-eight point three M e V, or about seven M e V per nucleon.',
          do: (s, o) => beShow(s, o),
        },
        { say: 'Helium-4 is unusually tightly bound.', do: (s, o) => s.ring(o.he.label, { color: 'yellow' }) },
        { say: 'The curve peaks around iron-56, at eight point eight M e V per nucleon: the most tightly bound region of all nuclei.', do: (s, o) => s.ring(o.fe.label, { color: 'yellow' }) },
        {
          say: 'Light nuclei have too much surface, and heavy ones have too much proton-proton repulsion.',
          do: async (s, o) => {
            const a = s.text('surface', { x: 230, y: 378, size: 30, color: C.muted, visible: false });
            const b = s.text('repulsion', { x: 800, y: 300, size: 30, color: C.muted, visible: false });
            await a.fadeIn();
            await b.fadeIn();
          },
        },
      ],
    },
    {
      id: 'fusion',
      title: 'Fusion climbs the curve',
      scene(s) {
        const b = beFigure(s, true);
        const [hx, hy] = b.h2.at;
        const [ex, ey] = b.he.at;
        b.arrow = s.arrow(hx + 16, hy - 10, ex + 16, ey + 14, { color: C.ink, width: 5, visible: false });
        b.react = s.tex(`${iso(H2)} + ${iso(H3)} \\to ${iso(HE)} + n`, { x: 600, y: 360, size: 36, visible: false });
        b.q = s.tex(`Q = ${fx(Q_FUS, 1)}\\ \\text{MeV}`, { x: 600, y: 425, size: 36, color: C.green, visible: false });
        return b;
      },
      steps: [
        { say: 'Fusion: join light nuclei, and the product sits higher on the curve. The difference comes out as energy.', do: (s, o) => o.arrow.draw({ duration: 1200 }) },
        {
          say: 'Deuterium plus tritium, making helium-4 and a neutron, releases seventeen point six M e V. That\'s what powers the Sun, by a slower route from plain hydrogen.',
          do: async (s, o) => { await o.react.write(); await o.q.fadeIn(); },
        },
      ],
    },
    {
      id: 'fission',
      title: 'Fission climbs it too',
      scene(s) {
        const b = beFigure(s, true);
        const [ux, uy] = b.u.at;
        const ba = b.at(BA);
        const kr = b.at(KR);
        b.frags = s.group(s.dot(ba[0], ba[1], { r: 8, color: C.ink, visible: false }), s.dot(kr[0], kr[1], { r: 8, color: C.ink, visible: false }));
        b.fragLab = s.group(
          s.tex(isoA(BA), { x: ba[0], y: ba[1] - 38, size: 30, visible: false }),
          s.tex(isoA(KR), { x: kr[0], y: kr[1] - 38, size: 30, visible: false }),
        );
        b.a1 = s.arrow(ux - 14, uy - 4, ba[0] + 14, ba[1] + 2, { color: C.ink, width: 5, visible: false });
        b.react = s.tex(`n + ${isoA(U235)} \\to ${isoA(BA)} + ${isoA(KR)} + 3n`, { x: 600, y: 340, size: 34, visible: false });
        b.q = s.tex(`Q = ${Math.round(Q_FIS)}\\ \\text{MeV}`, { x: 600, y: 400, size: 36, color: C.green, visible: false });
        b.per = s.tex(`\\tfrac{Q}{A}:\\ \\ ${fx(Q_FUS / 5, 1)}\\ \\text{(fusion)},\\ \\ ${fx(Q_FIS / 236)}\\ \\text{(fission) MeV}`, { x: 560, y: 465, size: 36, visible: false });
        return b;
      },
      steps: [
        {
          say: 'Fission: split a heavy nucleus. Uranium-235 sits at about seven point six M e V per nucleon, and its fragments, like barium and krypton, sit near eight point four.',
          do: async (s, o) => {
            await s.ring(o.u.label, { color: 'yellow' });
            await o.a1.draw();
            await s.all(o.frags.fadeIn(), o.fragLab.fadeIn());
          },
        },
        { say: 'One fission releases about a hundred seventy-three M e V.', do: async (s, o) => { await o.react.write(); await o.q.fadeIn(); } },
        {
          say: 'Both processes move nuclei toward the peak, and the energy released equals the gain in total binding energy.',
          do: async (s, o) => { await s.surround(o.fe.dot, { color: C.yellow, pad: 14 }).draw(); await o.per.fadeIn(); },
        },
        { say: 'And iron is the bottom of the energy hill: you can\'t get energy by fusing iron, or by splitting it.', do: (s, o) => s.ring(o.fe.label, { color: 'yellow' }) },
      ],
    },
    {
      id: 'why-energy',
      kind: 'try',
      title: 'Why both release energy',
      say: 'Check yourself: why do fusion and fission both release energy?',
      prompt: 'Why do both fusion of light nuclei and fission of heavy nuclei release energy?',
      answer: { type: 'choice', value: 'tighter' },
      choices: [
        { id: 'bonds', label: 'Breaking nuclear bonds always releases energy', why: 'Breaking bonds **costs** energy: that is what the binding energy measures.' },
        { id: 'tighter', label: 'In both cases the products are more tightly bound per nucleon, so the total mass goes down', why: 'Right: both move toward the iron peak of the B/A curve, the products weigh less, and the missing mass leaves as energy.' },
        { id: 'heavier', label: 'The products have more mass, and the extra mass becomes energy', why: 'Backwards: energy is released when mass **disappears**; products with more mass would need energy put in.' },
        { id: 'neutrons', label: 'Fusion releases energy but fission absorbs it; reactors run on the neutrons', why: `Fission of U-235 releases about ${Math.round(Q_FIS)} MeV; the neutrons only keep the chain reaction going.` },
      ],
      hint: 'Where are the products on the binding-energy-per-nucleon curve compared with what you started with?',
      solution: [
        `The binding-energy curve peaks near iron, at ${fx(bindingPerNucleon(FE))} MeV per nucleon. Light nuclei fusing and heavy nuclei splitting both move up toward the peak.`,
        'Higher on the curve means more tightly bound: the same nucleons now have more total binding energy, i.e. lower total energy, so the products have **less** mass than the reactants.',
        `The missing mass comes out as energy, $Q = (\\Delta m)\\,c^2$: about ${fx(Q_FUS, 1)} MeV for D–T fusion and ${Math.round(Q_FIS)} MeV for one U-235 fission.`,
        `Check: per nucleon, U-235 fission releases about $${fx(Q_FIS / 236)}$ MeV and D–T fusion about $${fx(Q_FUS / 5, 1)}$ MeV, both positive: both reactions go uphill on B/A.`,
      ],
    },
    {
      id: 'rank-ba',
      kind: 'try',
      title: 'Rank the binding',
      say: 'Rank three nuclei by how tightly each nucleon is bound.',
      prompt: 'Rank by binding energy **per nucleon**, largest first: helium-4, iron-56, uranium-235.',
      answer: { type: 'choice', value: RANK_ANSWER },
      choices: RANK_CHOICES.map((c) => ({ id: c.id, label: c.order.join(' > '), why: RANK_WHY[c.id] })),
      hint: 'Picture the B/A curve: where is its peak, and how far does it fall at each end?',
      solution: [
        'Asked about B/A (binding energy **per nucleon**), not total binding energy: it measures how tightly each nucleon is held.',
        `From the measured masses: ${RANKED.map((n) => `${n.id}: ${fx(bindingPerNucleon(n))} MeV`).join('; ')}.`,
        'The curve rises steeply through the light nuclei (helium-4 is a bump on that rise), peaks near iron, then falls slowly as Coulomb repulsion grows.',
        `So the order is ${RANKED.map((n) => n.id).join(' > ')}. Total binding energy is a different ranking (uranium's is largest), because it has the most nucleons.`,
      ],
    },
    {
      id: 'fuse-iron',
      kind: 'try',
      title: 'Burning iron?',
      say: 'Here is a trap about the top of the curve.',
      prompt: 'A star\'s core has turned to iron-56. Can fusing two iron-56 nuclei into a heavier nucleus release energy to keep the star shining?',
      answer: { type: 'choice', value: 'no' },
      choices: [
        { id: 'no', label: 'No: products past the peak are less tightly bound per nucleon, so fusing iron costs energy', why: 'Right: iron sits at the top of the B/A curve, so any reaction starting from iron moves down it and needs energy put in.' },
        { id: 'yes-fusion', label: 'Yes: fusion always releases energy', why: 'Fusion releases energy only for nuclei below the peak; past iron, the product is less tightly bound per nucleon.' },
        { id: 'yes-mass', label: 'Yes: the product is heavier, and more mass means more energy released', why: 'Energy comes from mass disappearing, not appearing. Here the product weighs **more** than the two irons.' },
        { id: 'fission', label: 'No, but splitting iron in half would release energy instead', why: 'Splitting iron moves down the light side of the peak: that costs energy too.' },
      ],
      hint: 'Iron sits at the peak. Which way does any reaction starting there move on the curve?',
      solution: [
        `Iron-56 has ${fx(bindingPerNucleon(FE))} MeV per nucleon, essentially the top of the curve.`,
        'Fusing iron makes a heavier nucleus, further right, where B/A is lower; splitting it makes lighter nuclei, further left, also lower. Either way the products are less tightly bound and weigh more, so energy must be supplied.',
        'Check: that is why a massive star\'s iron core stops producing energy and collapses; elements heavier than iron are made only in events that supply energy, like supernovae and neutron-star mergers.',
      ],
    },
    {
      id: 'binding-workout',
      kind: 'workout',
      title: 'Binding energy of oxygen-16',
      say: 'Work out a binding energy from a measured mass, every line.',
      ...bindingItem(O16),
      rubric: [
        'Counted $Z$ hydrogen atoms and $N = A - Z$ neutrons.',
        'Computed $\\Delta m$ as parts minus whole, positive and in u.',
        'Converted with $931.494\\ \\text{MeV/u}$ and gave the answer in MeV.',
      ],
      generate(rand) {
        return bindingItem(rand.pick(BIND_POOL));
      },
    },
    // ------------------------------------------------ decay
    {
      id: 'decay-modes',
      title: 'Kinds of decay',
      scene(s) {
        const cols = [90, 330, 690, 830];
        const head = s.group(...['\\text{decay}', '\\text{emits}', '\\Delta Z', '\\Delta A'].map((t, i) => s.tex(t, { x: cols[i], y: 80, size: 34, color: C.muted, anchor: [i < 2 ? 0 : 0.5, 0.5], visible: false })));
        const sgn = (v) => (v > 0 ? `+${v}` : v < 0 ? `-${-v}` : '0');
        const ROWS = [
          ['alpha', '\\alpha', '{}^{4}_{2}\\mathrm{He}\\ \\text{nucleus}', C.red],
          ['betaMinus', '\\beta^-', 'e^- + \\bar\\nu\\ \\ (n \\to p)', C.blue],
          ['betaPlus', '\\beta^+', 'e^+ + \\nu\\ \\ (p \\to n)', C.red],
          ['gamma', '\\gamma', '\\text{photon}', C.yellow],
        ];
        const rows = ROWS.map(([mode, name, emits, col], r) => {
          const y = 160 + r * 80;
          return s.group(
            s.tex(name, { x: cols[0], y, size: 40, color: col, anchor: [0, 0.5], visible: false }),
            s.tex(emits, { x: cols[1], y, size: 34, anchor: [0, 0.5], visible: false }),
            s.tex(sgn(DECAYS[mode].dZ), { x: cols[2], y, size: 36, visible: false }),
            s.tex(sgn(DECAYS[mode].dA), { x: cols[3], y, size: 36, visible: false }),
          );
        });
        const zBox = s.rect(640, 50, 100, 420, { color: C.yellow, width: 3, radius: 12, visible: false });
        const aBox = s.rect(780, 50, 100, 420, { color: C.yellow, width: 3, radius: 12, visible: false });
        const rule = s.tex('\\textstyle\\sum Z\\ \\text{and}\\ \\sum A\\ \\text{balance}', { x: 480, y: 520, size: 38, color: C.green, visible: false });
        return { head, rows, zBox, aBox, rule };
      },
      steps: [
        { say: 'Most nuclei are unstable: eventually they transform on their own, emitting radiation.', do: (s, o) => o.head.fadeIn() },
        { say: 'Alpha decay throws out a helium-4 nucleus, as heavy nuclei shed mass.', do: (s, o) => o.rows[0].fadeIn({ shift: [0, 10] }) },
        {
          say: 'Beta-minus decay turns a neutron into a proton, emitting an electron, when there are too many neutrons. Beta-plus does the reverse.',
          do: async (s, o) => { await o.rows[1].fadeIn({ shift: [0, 10] }); await o.rows[2].fadeIn({ shift: [0, 10] }); },
        },
        { say: 'And gamma decay is just an excited nucleus settling down, emitting a photon.', do: (s, o) => o.rows[3].fadeIn({ shift: [0, 10] }) },
        {
          say: 'Every decay obeys two bookkeeping rules: charge is conserved, and nucleon number is conserved.',
          do: async (s, o) => { await s.all(o.zBox.fadeIn(), o.aBox.fadeIn()); await o.rule.write(); },
        },
      ],
    },
    {
      id: 'chain',
      title: 'A decay chain on the chart',
      scene(s) {
        const o = chainScene(s, 0);
        for (const k of ['grid', 'stable', 'ticks', 'label', 'info']) o[k].hide();
        o.dots[0].hide();
        return o;
      },
      steps: [
        {
          say: 'On this chart, every nucleus is a square: protons up, neutrons across. Start at uranium-238.',
          do: async (s, o) => {
            await s.all(o.grid.fadeIn(), o.ticks.fadeIn(), o.stable.fadeIn());
            await o.dots[0].draw();
            await s.all(o.label.fadeIn(), o.info.fadeIn());
          },
        },
        {
          say: 'Its half-life is four and a half billion years, about the age of the Earth, so roughly half of the Earth\'s original uranium-238 is still here.',
          do: (s, o) => s.ring(o.info, { color: 'yellow' }),
        },
        {
          say: 'Alpha decay, to thorium-234. The nucleus throws out two protons and two neutrons, so Z drops by two, and A by four: two squares down, two left.',
          do: (s, o) => chainTo(s, o, 1),
        },
        {
          say: 'Beta-minus decay, to protactinium. Inside the nucleus, a neutron turns into a proton. Z goes up by one, and A stays the same: one up, one left.',
          do: (s, o) => chainTo(s, o, 2),
        },
        {
          say: 'Another beta-minus, back to uranium. Same element as the start, but a different isotope: uranium-234, which lives about two hundred forty-five thousand years.',
          do: (s, o) => chainTo(s, o, 3),
        },
      ],
    },
    {
      id: 'chain-end',
      title: 'Down to lead',
      scene(s) {
        return chainScene(s, 3);
      },
      steps: [
        { say: 'Then alpha, to thorium-230, and on down the chain. Each step conserves charge and nucleon number, when you count the emitted particle.', do: (s, o) => chainTo(s, o, 4) },
        { say: 'Alpha, to radium-226, the element Marie Curie isolated. Its half-life is sixteen hundred years.', do: (s, o) => chainTo(s, o, 5) },
        {
          say: 'Alpha, to radon-222. Radon is a gas, with a half-life of under four days. It seeps out of the ground into basements, and it\'s the largest source of natural radiation dose for most people.',
          do: (s, o) => chainTo(s, o, 6),
        },
        {
          say: 'The chain continues until it reaches lead-206, which is stable. In total: eight alphas, and six beta-minus decays.',
          do: async (s, o) => {
            for (let i = 7; i < CHAIN.length; i++) await chainTo(s, o, i, { fast: true });
            o.tally = s.tex(`${N_ALPHA}\\,\\alpha + ${N_BETA}\\,\\beta^-`, { x: 900, y: 110, size: 34, color: C.green, anchor: [1, 0.5], visible: false });
            await o.tally.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'Check: A drops by eight times four, thirty-two. And Z changes by minus sixteen, plus six: minus ten, from uranium\'s ninety-two to lead\'s eighty-two.',
          do: async (s, o) => {
            const ck = s.tex(`\\Delta A = -4(${N_ALPHA}) = ${LAST.A - 238},\\quad \\Delta Z = -2(${N_ALPHA}) + ${N_BETA} = ${LAST.Z - 92}`, { x: 900, y: 160, size: 30, anchor: [1, 0.5], visible: false });
            await ck.write();
          },
        },
      ],
    },
    {
      id: 'alpha-daughter',
      kind: 'try',
      title: 'Radium decays',
      say: 'Your turn: what does radium-226 become?',
      prompt: 'Radium-226 ($Z = 88$) undergoes alpha decay. What are $Z$ and $A$ of the daughter nucleus? Enter them as $(Z, A)$.',
      answer: { type: 'point', value: [String(RA_D.Z), String(RA_D.A)] },
      hint: 'An alpha particle is ${}^{4}_{2}\\mathrm{He}$: subtract 2 from $Z$ and 4 from $A$.',
      solution: [
        'An alpha particle is ${}^{4}_{2}\\mathrm{He}$: 2 protons and 4 nucleons.',
        `$Z = 88 - 2 = ${RA_D.Z}$ and $A = 226 - 4 = ${RA_D.A}$. Element ${RA_D.Z} is ${ELEMENT_NAMES[RA_D.Z]}: $${iso(RA_D)}$.`,
        `Check: charge $88 = ${RA_D.Z} + 2$ and nucleons $226 = ${RA_D.A} + 4$ both balance.`,
      ],
    },
    {
      id: 'beta-daughter',
      kind: 'try',
      title: 'Thorium decays',
      say: 'Find the daughter on the chart.',
      prompt: 'Thorium-234 (yellow square) undergoes **beta-minus** decay. Which numbered square is its daughter nucleus?',
      figure(s) {
        pickChart(s);
      },
      answer: { type: 'choice', value: BETA_ANSWER },
      choices: [
        { id: 'sq1', label: `Square 1 ($Z = ${CANDS[0].Z}$, $N = ${CANDS[0].N}$)`, why: 'Right: a neutron becomes a proton, so Z goes up 1 and N down 1, with A unchanged: one up, one left.' },
        { id: 'sq2', label: `Square 2 ($Z = ${CANDS[1].Z}$, $N = ${CANDS[1].N}$)`, why: 'Straight up adds a proton without losing a neutron, so A would grow by 1. In beta decay A stays the same.' },
        { id: 'sq3', label: `Square 3 ($Z = ${CANDS[2].Z}$, $N = ${CANDS[2].N}$)`, why: 'That is beta-plus: a proton turning into a neutron. Beta-minus goes the other way.' },
        { id: 'sq4', label: `Square 4 ($Z = ${CANDS[3].Z}$, $N = ${CANDS[3].N}$)`, why: 'Two down and two left is alpha decay, which loses 2 protons and 2 neutrons.' },
      ],
      hint: 'In beta-minus decay a neutron turns into a proton. What happens to Z, to N, and to A?',
      solution: [
        'The chart has $N$ across and $Z$ up, so we need $\\Delta Z$ and $\\Delta N$ for beta-minus decay.',
        `In beta-minus decay a neutron becomes a proton (emitting an electron and an antineutrino): $Z$ goes from 90 to ${TH_D.Z}, $N$ from 144 to ${TH_D.A - TH_D.Z}, and $A$ stays ${TH_D.A}.`,
        `On the chart that is one square up and one left: $${iso(TH_D)}$, ${ELEMENT_NAMES[TH_D.Z]}.`,
        `Check: charge $90 = ${TH_D.Z} + (-1)$ with the electron, nucleons $234 = 234 + 0$. Straight up would add a proton without losing a neutron, which changes A.`,
      ],
    },
    {
      id: 'beta-plus',
      kind: 'try',
      title: 'Which way for beta-plus?',
      say: 'A direction question on the chart.',
      prompt: 'On an N–Z chart (N across, Z up), which way does a nucleus move in **beta-plus** decay?',
      answer: { type: 'choice', value: 'down-right' },
      choices: [
        { id: 'down-right', label: 'One down, one right', why: `Right: a proton becomes a neutron, $\\Delta Z = ${DECAYS.betaPlus.dZ}$, $\\Delta N = +1$, $\\Delta A = ${DECAYS.betaPlus.dA}$.` },
        { id: 'up-left', label: 'One up, one left', why: 'That is beta-minus, a neutron turning into a proton.' },
        { id: 'down', label: 'One down only', why: 'Losing a proton without gaining a neutron would change A; beta decays keep A fixed.' },
        { id: 'stay', label: 'It stays on the same square', why: 'That is gamma decay. A positron carries away charge, so Z must drop.' },
      ],
      hint: 'Which particle turns into which, and does A change?',
      solution: [
        'In beta-plus decay a proton turns into a neutron, emitting a positron and a neutrino.',
        `So $\\Delta Z = ${DECAYS.betaPlus.dZ}$ (one row down) and $\\Delta N = +1$ (one column right), with $\\Delta A = ${DECAYS.betaPlus.dA}$.`,
        'It happens in proton-rich nuclei: the step moves them toward the valley of stability from the proton-rich side, just as beta-minus fixes neutron-rich ones.',
      ],
    },
    {
      id: 'decay-equations',
      kind: 'blanks',
      title: 'Balance the decays',
      say: 'Balance these decay equations by conserving Z and A.',
      prompt: 'Fill in the missing numbers. Every equation conserves charge ($Z$) and nucleon number ($A$).',
      lines: [
        [{ tex: `${iso(RA)} \\to {}^{\\blank{a1}}_{\\blank{z1}}\\mathrm{Rn} + {}^{4}_{2}\\mathrm{He}`, blanks: { a1: { answer: { type: 'number', value: RA_D.A } }, z1: { answer: { type: 'number', value: RA_D.Z } } } }],
        [{ tex: `${iso(C14)} \\to {}^{${C14_D.A}}_{\\blank{z2}}\\mathrm{N} + {}^{0}_{\\blank{e}}e + \\bar\\nu`, blanks: { z2: { answer: { type: 'number', value: C14_D.Z } }, e: { answer: { type: 'number', value: C14.Z - C14_D.Z }, hint: 'The electron carries charge $-1$.' } } }],
        [{ tex: `238 - 4\\,n_\\alpha = ${LAST.A} \\;\\Rightarrow\\; n_\\alpha = \\blank{na}`, blanks: { na: { answer: { type: 'number', value: N_ALPHA } } } }],
        [{ tex: `92 - 2\\,n_\\alpha + n_\\beta = ${LAST.Z} \\;\\Rightarrow\\; n_\\beta = \\blank{nb}`, blanks: { nb: { answer: { type: 'number', value: N_BETA } } } }],
      ],
      solution: [
        'Rule for every line: the totals of $A$ (top numbers) and $Z$ (bottom numbers) are the same on both sides, counting the emitted particle.',
        `Alpha: $A = 226 - 4 = ${RA_D.A}$, $Z = 88 - 2 = ${RA_D.Z}$, so $${iso(RA_D)}$.`,
        `Beta-minus: $A$ stays ${C14_D.A}; $Z = 6 + 1 = ${C14_D.Z}$ (nitrogen), and the electron's lower number is $${C14.Z - C14_D.Z}$ so $6 = 7 + (-1)$.`,
        `Uranium-238 to lead-206: only alphas change $A$, so $n_\\alpha = (238 - ${LAST.A})/4 = ${N_ALPHA}$; then $92 - ${2 * N_ALPHA} + n_\\beta = ${LAST.Z}$ gives $n_\\beta = ${LAST.Z} - ${92 - 2 * N_ALPHA} = ${N_BETA}$.`,
        `Check: $${N_ALPHA}$ alphas take away $${2 * N_ALPHA}$ units of charge, $${N_BETA}$ beta-minus decays add back $${N_BETA}$: $92 - ${2 * N_ALPHA} + ${N_BETA} = ${LAST.Z}$, lead.`,
      ],
    },
    // ------------------------------------------------ decay law
    {
      id: 'random-decay',
      title: 'Random decays',
      scene(s) {
        const dots = LIVES.map((_, i) => s.dot(100 + (i % 12) * 30, 130 + Math.floor(i / 12) * 30, { r: 10, color: C.ink, visible: false }));
        const grid = s.group(...dots);
        const count = s.tex(`N = ${ALIVE[0]}`, { x: 720, y: 200, size: 44, visible: false });
        const lines = [1, 2, 3].map((k) => s.tex(`t = ${k}T:\\ \\ ${ALIVE[k]}\\ \\ \\col{muted}{(\\text{formula } ${fx(remaining(144, k, 1), 0)})}`, { x: 680, y: 220 + k * 70, size: 34, visible: false }));
        return { dots, grid, count, lines };
      },
      steps: [
        { say: 'So when does a particular nucleus decay? Nobody can say: decay is random.', do: async (s, o) => { await o.grid.fadeIn(); await o.count.fadeIn(); } },
        {
          say: 'Every nucleus of a given kind has the same chance of decaying in the next second, no matter how long it has already existed.',
          do: async (s, o) => {
            await s.all(...o.dots.filter((_, i) => LIVES[i] <= 1).map((d) => d.recolor(C.muted)));
            await o.lines[0].fadeIn();
          },
        },
        {
          say: 'With many nuclei, that turns into a smooth exponential law.',
          do: async (s, o) => {
            for (const k of [2, 3]) {
              await s.all(...o.dots.filter((_, i) => LIVES[i] > k - 1 && LIVES[i] <= k).map((d) => d.recolor(C.muted)));
              await o.lines[k - 1].fadeIn();
            }
          },
        },
      ],
    },
    {
      id: 'decay-law',
      title: 'The decay law',
      scene(s) {
        const { ax, frame } = decayAxes(s);
        const curve = ax.graph((x) => remaining(1, x, 1), { domain: [0, 4.4], color: C.ink, width: 4, visible: false });
        const eq = s.tex('N = N_0\\,e^{-\\lambda t} = N_0\\left(\\tfrac12\\right)^{t/T_{1/2}}', { x: 480, y: 60, size: 40, visible: false });
        const marks = [1, 2, 3].map((k) => {
          const [px, py] = ax.toStage([k, remaining(1, k, 1)]);
          const [, by] = ax.toStage([k, 0]);
          return s.group(
            s.line(px, by, px, py, { color: C.muted, width: 2, dash: true, visible: false }),
            s.dot(px, py, { r: 7, color: C.green, visible: false }),
            s.tex(`\\tfrac{1}{${2 ** k}}`, { x: px + 26, y: py - 26, size: 34, color: C.green, visible: false }),
          );
        });
        const lam = s.tex('\\lambda = \\dfrac{\\ln 2}{T_{1/2}}', { x: 770, y: 220, size: 40, visible: false });
        const act = s.tex('R = \\lambda N', { x: 770, y: 330, size: 40, visible: false });
        const pts = [1, 2, 3].map((k) => {
          const [px, py] = ax.toStage([k, ALIVE[k] / 144]);
          return s.dot(px, py, { r: 7, color: C.blue, visible: false });
        });
        const sample = s.tex('\\text{our 144 nuclei}', { x: 770, y: 440, size: 30, color: C.blue, visible: false });
        return { ax, frame, curve, eq, marks, lam, act, pts, sample };
      },
      steps: [
        {
          say: '$N = N_0 e^{-\\lambda t}${N equals N naught, times e to the minus lambda t}, or $N_0 (\\tfrac12)^{t/T_{1/2}}${N naught times one half, to the power t over the half-life}.',
          do: async (s, o) => {
            await s.all(o.eq.write(), o.ax.draw(), o.frame.fadeIn());
            await o.curve.draw({ duration: 1600 });
          },
        },
        { say: 'Every half-life, half of what\'s left decays.', do: (s, o) => s.stagger(o.marks.map((m) => () => m.fadeIn()), 500) },
        { say: '$\\lambda${Lambda}, the decay constant, is $\\frac{\\ln 2}{T_{1/2}}${ln two over the half-life}.', do: (s, o) => o.lam.write() },
        { say: 'And the activity, decays per second, is $R = \\lambda N${lambda times N}, so it falls by the same factor.', do: (s, o) => o.act.write() },
        {
          say: 'Our hundred forty-four random nuclei land close to the curve, but never exactly on it.',
          do: async (s, o) => { await s.stagger(o.pts.map((p) => () => p.draw()), 300); await o.sample.fadeIn(); },
        },
      ],
    },
    {
      id: 'linear-trap',
      title: 'The classic mistake',
      scene(s) {
        const { ax, frame } = decayAxes(s, { visible: true });
        const curve = ax.graph((x) => remaining(1, x, 1), { domain: [0, 4.4], color: C.ink, width: 4, visible: false });
        const wrong = ax.graph((x) => Math.max(0, 1 - x / 2), { domain: [0, 4.4], color: C.yellow, width: 4, dash: true, visible: false });
        const stamp = s.stamp('not linear', { x: 760, y: 522, color: 'yellow' });
        const q = [2, 3].map((k) => {
          const [px, py] = ax.toStage([k, remaining(1, k, 1)]);
          return s.group(s.dot(px, py, { r: 7, color: C.green, visible: false }), s.tex(`\\tfrac{1}{${2 ** k}}`, { x: px + 24, y: py - 28, size: 34, color: C.green, visible: false }));
        });
        const rA = s.tex('\\alpha:\\ A - 4,\\ Z - 2', { x: 770, y: 180, size: 36, color: C.red, visible: false });
        const rB = s.tex('\\beta^-:\\ A,\\ Z + 1', { x: 770, y: 260, size: 36, color: C.blue, visible: false });
        const ck = s.tex(`\\begin{aligned}226 &= ${RA_D.A} + 4\\\\ 88 &= ${RA_D.Z} + 2\\end{aligned}`, { x: 770, y: 410, size: 36, color: C.green, visible: false });
        return { ax, frame, curve, wrong, stamp, q, rA, rB, ck };
      },
      steps: [
        { say: 'Classic mistakes. Treating decay as linear: "after two half-lives, it\'s all gone".', do: (s, o) => o.wrong.draw({ duration: 1200 }) },
        {
          say: 'No: after two half-lives, a quarter is left, and after three, an eighth.',
          do: async (s, o) => {
            await o.stamp.slam();
            await o.curve.draw({ duration: 1200 });
            await s.stagger(o.q.map((m) => () => m.fadeIn()), 400);
          },
        },
        {
          say: 'And in alpha decay, A drops by four and Z by two; in beta-minus decay, Z goes up by one, and A doesn\'t change.',
          do: async (s, o) => { await o.rA.write(); await o.rB.write(); },
        },
        { say: 'Check every reaction by balancing Z and A on both sides.', do: (s, o) => o.ck.fadeIn() },
      ],
    },
    {
      id: 'carbon-dating',
      title: 'Carbon dating',
      scene(s) {
        const W = 520;
        const ax = s.axes({ x: 330, y: 330, width: W, height: 320, range: [0, 25, 0, 1.15], labels: false, visible: false });
        const [ox, oy] = ax.toStage([0, 0]);
        const t = (tex, px, py, anchor) => s.tex(tex, { x: px, y: py, size: 30, color: C.muted, anchor, visible: false });
        const frame = s.group(
          t('N/N_0', ox, oy - 330, [0, 1]),
          ...[5730, 11460, 17190].map((v) => t(String(v), ax.toStage([v / 1000, 0])[0], oy + 24, [0.5, 0.5])),
          t('\\text{years}', ox + W, oy - 22, [1, 0.5]),
        );
        const curve = ax.graph((x) => remaining(1, 1000 * x, C14_HALF_LIFE), { domain: [0, 25], color: C.ink, width: 4, visible: false });
        const [qx, qy] = ax.toStage([AGE_QUARTER / 1000, 0.25]);
        const mark = s.group(
          s.line(ox, qy, qx, qy, { color: C.muted, width: 2, dash: true, visible: false }),
          s.line(qx, qy, qx, oy, { color: C.muted, width: 2, dash: true, visible: false }),
          s.dot(qx, qy, { r: 8, color: C.green, visible: false }),
        );
        const half = s.tex(`T_{1/2} = ${C14_HALF_LIFE}\\ \\text{yr}`, { x: 780, y: 160, size: 36, visible: false });
        const calc = s.tex(`\\begin{aligned}t &= T_{1/2}\\log_2\\tfrac{N_0}{N}\\\\ &= ${C14_HALF_LIFE}\\cdot 2\\end{aligned}`, { x: 750, y: 245, size: 36, visible: false });
        const ans = s.tex(`t = ${Math.round(AGE_QUARTER)}\\ \\text{yr}`, { x: 780, y: 345, size: 40, color: C.green, visible: false });
        const rocks = s.tex('{}^{238}\\mathrm{U}:\\ 4.5\\times 10^{9}\\ \\text{yr}', { x: 765, y: 450, size: 30, color: C.muted, visible: false });
        return { ax, frame, curve, mark, half, calc, ans, rocks };
      },
      steps: [
        {
          say: 'Carbon dating puts the decay law to work. Living things keep the same small fraction of carbon-14 as the atmosphere.',
          do: async (s, o) => { await s.all(o.ax.draw(), o.frame.fadeIn()); },
        },
        {
          say: 'After death, the carbon-14 decays, with a half-life of fifty-seven hundred thirty years, and isn\'t replaced.',
          do: async (s, o) => { await o.curve.draw({ duration: 1600 }); await o.half.fadeIn(); },
        },
        {
          say: 'So a bone with a quarter of the living ratio has been through two half-lives: about eleven and a half thousand years.',
          do: async (s, o) => { await o.mark.fadeIn(); await o.calc.write(); await o.ans.fadeIn(); },
        },
        { say: 'The same idea with uranium-238 dates the oldest rocks.', do: (s, o) => o.rocks.fadeIn() },
      ],
    },
    {
      id: 'three-half-lives',
      kind: 'try',
      title: 'Three half-lives',
      say: 'Quick check on the decay law.',
      prompt: 'A sample starts with $N_0$ radioactive nuclei. What fraction is left after three half-lives?',
      answer: { type: 'choice', value: THREE_ANSWER },
      choices: THREE_CHOICES.map(({ id, label, why }) => ({ id, label, why })),
      hint: 'Each half-life multiplies what is left by one half.',
      solution: [
        'Decay law: $N/N_0 = (\\tfrac12)^{t/T_{1/2}}$, because in each half-life every remaining nucleus has a 50% chance to decay, whatever happened before.',
        'With $t = 3T_{1/2}$: $(\\tfrac12)^3 = \\tfrac12 \\cdot \\tfrac12 \\cdot \\tfrac12 = \\tfrac18$.',
        `Check: the decay is exponential, not linear: it loses a fixed **fraction**, not a fixed amount, each half-life, and never reaches zero. For 144 nuclei, $\\tfrac18$ is ${fx(remaining(144, 3, 1), 0)}.`,
      ],
    },
    {
      id: 'activity-ratio',
      kind: 'try',
      title: 'Which sample is hotter?',
      say: 'A ratio question about activity.',
      prompt: 'Samples X and Y contain the same number of nuclei. X has a half-life of 2 hours, Y of 6 hours. What is the ratio of activities $R_X/R_Y$ right now?',
      answer: { type: 'choice', value: 'three' },
      choices: [
        { id: 'three', label: '$3$', why: `Right: $R = \\lambda N$ with $\\lambda = \\ln 2/T_{1/2}$, so $R_X/R_Y = 6/2 = ${fx(activity(1, 2) / activity(1, 6), 0)}$.` },
        { id: 'third', label: '$1/3$', why: 'Upside down: a short half-life means a high decay rate, not a low one.' },
        { id: 'one', label: '$1$', why: 'Same N does not mean same activity: each nucleus of X is more likely to decay per second.' },
        { id: 'eight', label: '$8$', why: 'That is $2^3$, as if activity depended exponentially on the half-life ratio. Right now both have the same $N$, and $R = \\lambda N$ is simply proportional to $\\lambda$.' },
      ],
      hint: 'Activity is $R = \\lambda N$. How does λ depend on the half-life?',
      solution: [
        'Activity $R = \\lambda N$, and $\\lambda = \\ln 2/T_{1/2}$.',
        `With equal $N$: $\\dfrac{R_X}{R_Y} = \\dfrac{\\lambda_X}{\\lambda_Y} = \\dfrac{T_Y}{T_X} = \\dfrac{6}{2} = ${fx(activity(1, 2) / activity(1, 6), 0)}$.`,
        'Check: a short half-life means a high decay rate. Sample X is three times as active now, though it also runs out sooner.',
      ],
    },
    {
      id: 'activity-workout',
      kind: 'workout',
      title: 'Tracer activity',
      say: 'Now a numeric problem: how active is the tracer later?',
      ...activityItem({ R0: 800, T: 8, t: 20 }),
      rubric: [
        'Used that activity decays with the same half-life as N.',
        'Counted half-lives $t/T_{1/2}$ (not necessarily a whole number).',
        'Gave the answer in kBq.',
      ],
      generate(rand) {
        const T = rand.int(2, 12);
        let t = rand.int(T + 1, 4 * T);
        if (t % T === 0) t += 1;
        return activityItem({ R0: rand.int(2, 10) * 100, T, t });
      },
    },
    {
      id: 'carbon-workout',
      kind: 'workout',
      title: 'How old is the tool?',
      say: 'Date an artifact from its carbon-14.',
      ...carbonItem(30),
      rubric: [
        'Wrote $N/N_0 = (\\tfrac12)^{t/T_{1/2}}$ with the given fraction.',
        'Solved with a logarithm for the number of half-lives.',
        'Multiplied by 5730 years and gave the age in years.',
      ],
      generate(rand) {
        let p = rand.int(5, 90);
        if ([25, 50].includes(p)) p += 3;
        return carbonItem(p);
      },
    },
    {
      id: 'derive-lambda',
      kind: 'workout',
      title: 'Half-life from the decay constant',
      say: 'Derive the link between the half-life and the decay constant.',
      prompt: 'Starting from $N = N_0 e^{-\\lambda t}$, derive $T_{1/2} = \\dfrac{\\ln 2}{\\lambda}$, and show that the law can be written $N = N_0 \\left(\\tfrac12\\right)^{t/T_{1/2}}$.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'The half-life is the time when $N = N_0/2$.',
        'Set $\\tfrac12 = e^{-\\lambda T_{1/2}}$ and take the natural log of both sides.',
        'For the second form, write $e^{-\\lambda t} = \\left(e^{-\\lambda T_{1/2}}\\right)^{t/T_{1/2}}$.',
      ],
      solution: [
        'At $t = T_{1/2}$, $N = N_0/2$: $\\tfrac12 N_0 = N_0 e^{-\\lambda T_{1/2}}$, so $e^{-\\lambda T_{1/2}} = \\tfrac12$.',
        'Take logs: $-\\lambda T_{1/2} = \\ln\\tfrac12 = -\\ln 2$, so $T_{1/2} = \\dfrac{\\ln 2}{\\lambda}$ (equivalently $\\lambda = \\ln 2/T_{1/2}$).',
        'Then $e^{-\\lambda t} = \\left(e^{-\\lambda T_{1/2}}\\right)^{t/T_{1/2}} = \\left(\\tfrac12\\right)^{t/T_{1/2}}$, so $N = N_0 \\left(\\tfrac12\\right)^{t/T_{1/2}}$.',
        `Check: at $t = T_{1/2}$ the second form gives $(\\tfrac12)^1$, as it must, and $\\lambda$ has units of 1/time. Example: carbon-14 has $\\lambda = \\ln 2/${C14_HALF_LIFE}\\ \\text{yr} = ${(decayConstant(C14_HALF_LIFE) * 1e4).toFixed(3)}\\times 10^{-4}$ per year.`,
      ],
      rubric: [
        'Set $N = N_0/2$ at $t = T_{1/2}$.',
        'Solved with a natural log, keeping the sign straight.',
        'Rewrote $e^{-\\lambda t}$ as a power of $\\tfrac12$ with exponent $t/T_{1/2}$.',
      ],
    },
    {
      id: 'explain-curve',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, explain the big picture in your own words.',
      prompt: 'Explain, using the binding-energy-per-nucleon curve, why both fusion of hydrogen and fission of uranium release energy, why neither works for iron, and why the energy per reaction is about a million times a chemical reaction\'s.',
      points: [
        'Binding energy is the mass defect times $c^2$: a bound nucleus weighs less than its free nucleons.',
        'B/A rises through light nuclei, peaks near iron-56, and falls for heavy nuclei (surface vs. Coulomb repulsion).',
        'Fusion and fission both move toward the peak, so products weigh less; the missing mass is the released energy.',
        'Iron is at the peak: fusing or splitting it moves down the curve and costs energy.',
        'Nuclear binding is MeV per nucleon versus eV per atom in chemistry: a factor of about a million.',
      ],
    },
  ],
};
