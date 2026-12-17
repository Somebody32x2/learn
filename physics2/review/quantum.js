/**
 * Final review, section `quantum` · Quantum & nuclear: photons and the photoelectric effect, Bohr's hydrogen atom,
 * matter waves and the uncertainty principle, binding energy, decay and half-life (the "Quantum & nuclear" unit).
 * Every number comes from physics2/model/quantum.js (or the review's _lib.js); physics2/tests/review-quantum.test.js
 * re-derives each key by hand.
 *
 * Items, in section order:
 *   q-photon-energy … q-alpha-daughter   thirteen quick questions (every option explained)
 *   blanks-scaling, blanks-decay         how quantum quantities scale; how each decay changes Z and A
 *   wo-photoelectric  fastest photoelectron from a metal (generated)
 *   wo-hydrogen-line  wavelength of a hydrogen transition (generated)
 *   wo-electron-wave  de Broglie wavelength of an accelerated electron (generated)
 *   wo-confined-proton  speed uncertainty of a proton in a nucleus (generated)
 *   wo-binding        binding energy of a nucleus from its atomic mass (generated)
 *   wo-carbon-age     radiocarbon age from the fraction of carbon-14 left (generated)
 *   wo-activity       activity of an iodine-131 sample after some days (generated)
 *   wo-bohr-levels    derivation: Bohr's radii and energy levels from standing electron waves
 *   explain-photoelectric  why the photoelectric effect needs photons
 */
import { C, E_CHARGE, M_E, M_P, C14_HALF_LIFE, DECAYS, METALS, metal, photonEV, photonNM, freqOf, kMax, thresholdNM, electronSpeed, levelEV, transitionEV, transitionNM, seriesOf, ionizationEV, orbitRadius, deBroglie, electronLambdaV, momentumKE, deBroglieKE, minDeltaP, minDeltaV, NUCLIDES, nuclide, massDefect, bindingEnergy, bindingPerNucleon, M_H1, M_N, decay, symbol, ELEMENT_NAMES, remaining, decayConstant, activity, ageFromFraction } from '../model/quantum.js';
import { fx, sig, sci, num, quick } from './_lib.js';

/** TeX for a nuclide: ^{A}_{Z}X. */
const nucTex = ({ Z, A }) => `^{${A}}_{${Z}}\\text{${symbol(Z)}}`;
/** A ratio as a clean number key (drops floating-point dust such as 9.000000000000002). */
const clean = (x) => Number(x.toPrecision(12));

// q-photon-energy: 500 nm light
const PE = photonEV(500);
const PE_INV = 500 / photonNM(1); // lambda / hc, upside down
const PE_J = PE * E_CHARGE; // the joule value, mislabelled eV
const PE_F = freqOf(500); // the frequency, mislabelled eV

// q-which-metal: 500 nm on the four metals
const WM = METALS.filter((m) => photonEV(500) > m.phi).map((m) => m.name);
const WM_NA = thresholdNM(metal('sodium').phi);
const WM_CA = metal('calcium').phi;

// q-stopping: sodium lit by 400 nm
const ST_PHI = metal('sodium').phi;
const ST = kMax(freqOf(400), ST_PHI);
const ST_E = photonEV(400);
const ST_ADD = ST_E + ST_PHI;

// q-balmer-red: 3 -> 2
const BR = transitionNM(3, 2);
const BR_LEVEL = photonNM(-levelEV(3));
const BR_LYMAN = transitionNM(3, 1);
const BR_NOSQ = photonNM(ionizationEV(1) * (1 / 2 - 1 / 3));

// q-ionize-n2
const IZ = ionizationEV(2);
const IZ_GROUND = ionizationEV(1);
const IZ_JUMP = transitionEV(2, 1);
const IZ_NOSQ = ionizationEV(1) / 2;

// q-line-count: lines from n = 4 cascading down
const pairs = (n) => Array.from({ length: n }, (_, i) => i + 1).reduce((s, hi) => s + (hi - 1), 0);
const LC = pairs(4);
const LC_STEPS = 4 - 1;
const LC_5 = pairs(5);

// q-lambda-voltage: accelerating voltage x4
const LV = electronLambdaV(400) / electronLambdaV(100);
const LV_Q = LV * LV;
const LV_2 = 1 / LV;

// q-same-ke: electron and proton with the same kinetic energy
const SK = deBroglieKE(M_E, 100) / deBroglieKE(M_P, 100);
const SK_V = deBroglie(M_E, 1) / deBroglie(M_P, 1);

// q-uncertainty: electron confined to 0.10 nm
const UV = minDeltaV(M_E, 1e-10);
const UV_H = UV * 2 * Math.PI;
const UV_2 = UV * 2;
const UV_P = minDeltaV(M_P, 1e-10);

// q-binding-peak
const BP = Object.fromEntries(['Fe-56', 'He-4', 'U-235', 'H-2'].map((id) => [id, bindingPerNucleon(nuclide(id))]));

// q-half-life: T = 8.0 h, t = 24 h
const HL = remaining(1, 24, 8);
const HL_TWO = remaining(1, 16, 8);
const HL_SIX = 1 / (2 * 3);
const HL_E = Math.exp(-24 / 8);

// q-alpha-daughter: U-238
const U238 = { Z: 92, A: 238 };
const AD = decay(U238, 'alpha');
const AD_ADD = { Z: U238.Z - DECAYS.alpha.dZ, A: U238.A - DECAYS.alpha.dA };
const AD_A = { Z: U238.Z, A: AD.A };
const AD_BETA = decay(U238, 'betaMinus');

// blanks-scaling
const SC = {
  e: clean(photonEV(1000) / photonEV(500)),
  r: clean(orbitRadius(3) / orbitRadius(1)),
  n: clean(levelEV(2) / levelEV(1)),
  l: clean(deBroglie(1, 2) / deBroglie(1, 1)),
  h: clean(remaining(1, 2, 1)),
};

// ---------------------------------------------------------------- generated workouts

/** Fastest photoelectron: light of wavelength nm on metal `id`. */
function photoItem({ id, nm }) {
  const m = metal(id);
  const E = photonEV(nm);
  const K = kMax(freqOf(nm), m.phi);
  const KJ = K * E_CHARGE;
  const v = electronSpeed(K);
  return {
    prompt: `Light of wavelength $${nm}\\ \\text{nm}$ shines on a clean ${m.name.toLowerCase()} surface (work function $\\phi = ${fx(m.phi, 2)}\\ \\text{eV}$). What is the maximum speed of the ejected electrons, **in km/s**? Use $hc = 1240\\ \\text{eV}\\cdot\\text{nm}$, $m_e = 9.109 \\times 10^{-31}\\ \\text{kg}$ and $1\\ \\text{eV} = 1.602 \\times 10^{-19}\\ \\text{J}$.`,
    answer: num(v / 1e3),
    hints: [
      'One photon gives one electron all of its energy $hf = hc/\\lambda$. The least tightly bound electrons leave with $K_\\text{max} = hf - \\phi$.',
      `$E = 1240/${nm}$ eV; subtract $\\phi$, then convert $K_\\text{max}$ from eV to joules ($\\times 1.602 \\times 10^{-19}$) before using $K = \\tfrac12 m v^2$.`,
      `$K_\\text{max} = ${sig(K, 3)}\\ \\text{eV} = ${sci(KJ, 3)}\\ \\text{J}$; now $v = \\sqrt{2K/m_e}$.`,
    ],
    solution: [
      'Asked: the speed of the fastest photoelectrons, i.e. those that lose only the work function on the way out. Route: photon energy → $K_\\text{max}$ → speed.',
      `Photon energy: $E = \\dfrac{hc}{\\lambda} = \\dfrac{1240\\ \\text{eV}\\cdot\\text{nm}}{${nm}\\ \\text{nm}} = ${sig(E, 4)}\\ \\text{eV}$. That is more than $\\phi$, so electrons are ejected.`,
      `Einstein's equation (one photon per electron): $K_\\text{max} = E - \\phi = ${sig(E, 4)} - ${fx(m.phi, 2)} = ${sig(K, 3)}\\ \\text{eV} = ${sig(K, 3)} \\times 1.602 \\times 10^{-19} = ${sci(KJ, 3)}\\ \\text{J}$. (The stopping potential is $${sig(K, 3)}\\ \\text{V}$.)`,
      `$K = \\tfrac12 m_e v^2$, so $v = \\sqrt{\\dfrac{2K_\\text{max}}{m_e}} = \\sqrt{\\dfrac{2(${sci(KJ, 3)}\\ \\text{J})}{9.109 \\times 10^{-31}\\ \\text{kg}}} = ${sci(v, 3)}\\ \\text{m/s} = ${sig(v / 1e3, 3)}\\ \\text{km/s}$.`,
      `Check: well under 1% of $c$ ($${sig((v / C) * 100, 2)}\\,\\%$), so the non-relativistic $\\tfrac12 mv^2$ is fine; a few eV always gives hundreds of km/s for an electron.`,
    ],
    data: { id, nm },
  };
}

/** Wavelength of the photon from a hydrogen jump hi -> lo. */
function lineItem({ hi, lo }) {
  const Ehi = levelEV(hi);
  const Elo = levelEV(lo);
  const dE = transitionEV(hi, lo);
  const nm = transitionNM(hi, lo);
  const region = nm < 380 ? 'ultraviolet' : nm > 750 ? 'infrared' : 'visible';
  return {
    prompt: `A hydrogen atom drops from the $n = ${hi}$ level to the $n = ${lo}$ level and emits one photon. What is the photon's wavelength, **in nm**? Use $E_n = -13.6\\ \\text{eV}/n^2$ and $hc = 1240\\ \\text{eV}\\cdot\\text{nm}$.`,
    answer: num(nm),
    hints: [
      'Find both level energies; the photon carries away the difference.',
      `$E_{${hi}} = -13.6/${hi * hi}$ eV and $E_{${lo}} = -13.6/${lo * lo}$ eV; $\\Delta E = E_{${hi}} - E_{${lo}}$ is positive.`,
      `$\\Delta E = ${sig(dE, 4)}$ eV; then $\\lambda = hc/\\Delta E$ with $hc = 1240\\ \\text{eV}\\cdot\\text{nm}$.`,
    ],
    solution: [
      `Asked: the wavelength of the one photon emitted in the drop $n = ${hi} \\to ${lo}$. Energy conservation: the photon carries the difference of the two levels, $hf = E_{${hi}} - E_{${lo}}$.`,
      `Levels: $E_{${hi}} = -13.6/${hi}^2 = ${sig(Ehi, 4)}\\ \\text{eV}$ and $E_{${lo}} = -13.6/${lo}^2 = ${sig(Elo, 4)}\\ \\text{eV}$.`,
      `$\\Delta E = E_{${hi}} - E_{${lo}} = ${sig(Ehi, 4)} - (${sig(Elo, 4)}) = ${sig(dE, 4)}\\ \\text{eV}$, the photon's energy.`,
      `$\\lambda = \\dfrac{hc}{\\Delta E} = \\dfrac{1240\\ \\text{eV}\\cdot\\text{nm}}{${sig(dE, 4)}\\ \\text{eV}} = ${sig(nm, 4)}\\ \\text{nm}$.`,
      `Check: a ${region} line of the ${seriesOf(hi, lo)} series (named by the lower level, $n = ${lo}$), as expected for drops ending there.`,
    ],
    data: { hi, lo },
  };
}

/** de Broglie wavelength of an electron accelerated from rest through V volts, in pm. */
function waveItem({ V }) {
  const KJ = V * E_CHARGE;
  const p = momentumKE(M_E, V);
  const lam = electronLambdaV(V);
  return {
    prompt: `An electron starts from rest and is accelerated through a potential difference of $${V}\\ \\text{V}$. What is its de Broglie wavelength, **in pm** ($1\\ \\text{pm} = 10^{-12}\\ \\text{m}$)? Use $h = 6.626 \\times 10^{-34}\\ \\text{J}\\cdot\\text{s}$, $m_e = 9.109 \\times 10^{-31}\\ \\text{kg}$ and $e = 1.602 \\times 10^{-19}\\ \\text{C}$.`,
    answer: num(lam * 1e12),
    hints: [
      'The electron gains kinetic energy $K = eV$. Its momentum follows from $K = p^2/(2m)$.',
      '$\\lambda = h/p = h/\\sqrt{2m_eK}$. Do not use $\\lambda = hc/E$: that is for photons.',
      `$K = ${sci(KJ, 4)}$ J, $p = \\sqrt{2(9.109 \\times 10^{-31})K}$; divide $h$ by $p$ and multiply by $10^{12}$ for pm.`,
    ],
    solution: [
      'Asked: the de Broglie wavelength $\\lambda = h/p$, so we need the electron\'s momentum after the acceleration.',
      `Energy conservation: the field does work $eV$ on the electron, so $K = eV = (1.602 \\times 10^{-19}\\ \\text{C})(${V}\\ \\text{V}) = ${sci(KJ, 4)}\\ \\text{J}$ (that is $${V}$ eV, far below $m_ec^2 = 511$ keV, so non-relativistic).`,
      `Momentum: $p = \\sqrt{2m_eK} = \\sqrt{2(9.109 \\times 10^{-31})(${sci(KJ, 4)})} = ${sci(p, 4)}\\ \\text{kg}\\cdot\\text{m/s}$.`,
      `$\\lambda = \\dfrac{h}{p} = \\dfrac{6.626 \\times 10^{-34}}{${sci(p, 4)}} = ${sci(lam, 4)}\\ \\text{m} = ${sig(lam * 1e12, 4)}\\ \\text{pm}$, comparable to the spacing of atoms in a crystal, which is why such electrons diffract.`,
    ],
    data: { V },
  };
}

/** Smallest speed spread of a proton confined to dx = d femtometers, in km/s. */
function confinedItem({ d }) {
  const dx = d * 1e-15;
  const dp = minDeltaP(dx);
  const dv = minDeltaV(M_P, dx);
  return {
    prompt: `A proton is confined inside a nucleus, so its position is uncertain by $\\Delta x = ${d}\\ \\text{fm}$ ($1\\ \\text{fm} = 10^{-15}\\ \\text{m}$). What is the smallest possible uncertainty in its speed, **in km/s**? Use $\\hbar = 1.055 \\times 10^{-34}\\ \\text{J}\\cdot\\text{s}$ and $m_p = 1.673 \\times 10^{-27}\\ \\text{kg}$.`,
    answer: num(dv / 1e3),
    hints: [
      'Heisenberg: $\\Delta x\\,\\Delta p \\ge \\hbar/2$. The smallest spread is the equality.',
      `$\\Delta p_\\text{min} = \\hbar/(2\\Delta x)$ with $\\Delta x = ${sci(dx, 3)}$ m.`,
      `$\\Delta p_\\text{min} = ${sci(dp, 4)}$ kg·m/s; then $\\Delta v = \\Delta p/m_p$, and divide by 1000 for km/s.`,
    ],
    solution: [
      'Asked: the smallest speed spread allowed by the uncertainty principle; the mass is fixed, so $\\Delta p = m_p\\,\\Delta v$.',
      `$\\Delta p_\\text{min} = \\dfrac{\\hbar}{2\\Delta x} = \\dfrac{1.055 \\times 10^{-34}\\ \\text{J}\\cdot\\text{s}}{2(${sci(dx, 3)}\\ \\text{m})} = ${sci(dp, 4)}\\ \\text{kg}\\cdot\\text{m/s}$.`,
      `$\\Delta v_\\text{min} = \\dfrac{\\Delta p}{m_p} = \\dfrac{${sci(dp, 4)}}{1.673 \\times 10^{-27}} = ${sci(dv, 4)}\\ \\text{m/s} = ${sig(dv / 1e3, 4)}\\ \\text{km/s}$.`,
      `Check: that is about $${sig((dv / C) * 100, 2)}\\,\\%$ of the speed of light, so non-relativistic is fine; a particle squeezed into a nucleus cannot sit still (nuclear energies are MeV, not eV).`,
    ],
    data: { d },
  };
}

/** Binding energy (MeV) of nuclide `id` from its atomic mass. */
function bindItem({ id }) {
  const nuc = nuclide(id);
  const { Z, A } = nuc;
  const N = A - Z;
  const dm = massDefect(nuc);
  const B = bindingEnergy(nuc);
  const per = bindingPerNucleon(nuc);
  return {
    prompt: `The neutral atom $${nucTex(nuc)}$ has mass $${nuc.mass}\\ \\text{u}$. Using $m(^1\\text{H}) = 1.007825\\ \\text{u}$, $m_n = 1.008665\\ \\text{u}$ and $1\\ \\text{u} = 931.5\\ \\text{MeV}/c^2$, find the total binding energy of its nucleus, **in MeV**.`,
    answer: num(B),
    hints: [
      `The nucleus has $Z = ${Z}$ protons and $N = A - Z = ${N}$ neutrons. Compare the mass of the separate pieces with the mass of the atom.`,
      'Use hydrogen-atom masses for the protons so the electrons cancel against the atom\'s electrons. Then $B = \\Delta m\\,c^2$ with $931.5\\ \\text{MeV}$ per u.',
      `Pieces: $${fx(Z * M_H1 + N * M_N, 6)}$ u; $\\Delta m = $ pieces $-\\ ${nuc.mass}$ u; multiply by 931.5 MeV/u.`,
    ],
    solution: [
      'Asked: the energy needed to separate the nucleus into free protons and neutrons. A bound nucleus weighs less than its pieces; that mass defect times $c^2$ is the binding energy.',
      `Separate pieces: $Z\\,m(^1\\text{H}) + N\\,m_n = ${Z}(1.007825\\ \\text{u}) + ${N}(1.008665\\ \\text{u}) = ${fx(Z * M_H1 + N * M_N, 6)}\\ \\text{u}$ (the $Z$ electrons in the H atoms cancel the atom's $Z$ electrons).`,
      `Mass defect: $\\Delta m = ${fx(Z * M_H1 + N * M_N, 6)} - ${nuc.mass} = ${fx(dm, 6)}\\ \\text{u}$.`,
      `$B = \\Delta m\\,c^2 = (${fx(dm, 6)}\\ \\text{u})(931.5\\ \\text{MeV/u}) = ${sig(B, 4)}\\ \\text{MeV}$.`,
      `Check: $B/A = ${sig(B, 4)}/${A} = ${sig(per, 3)}\\ \\text{MeV}$ per nucleon, ${per < 7 ? 'below the 7–9 MeV plateau, as expected for a light nucleus on the steep rise of the binding-energy curve' : 'on the 7–9 MeV plateau of the binding-energy curve'}; $\\Delta m$ is a tiny fraction of the mass, as it must be.`,
    ],
    data: { id },
  };
}

/** Radiocarbon age (years) of a sample with pct % of its carbon-14 left. */
function ageItem({ pct }) {
  const f = pct / 100;
  const halves = Math.log2(1 / f);
  const t = ageFromFraction(f, C14_HALF_LIFE);
  return {
    prompt: `A piece of old wood has ${pct} % of the carbon-14 per gram that living wood has. Carbon-14 has a half-life of $${C14_HALF_LIFE}$ years. How old is the wood, **in years**?`,
    answer: num(t),
    hints: [
      'After death the wood takes in no new carbon-14, so the fraction left falls by half every half-life.',
      `The fraction left after time $t$ is $(1/2)^{t/T_{1/2}}$. Set it equal to ${fx(f, 2)}.`,
      'Take logarithms: $t = T_{1/2}\\,\\dfrac{\\ln(1/f)}{\\ln 2}$.',
    ],
    solution: [
      'Asked: the time since the tree died. Living wood keeps the atmospheric carbon-14 level; after death the carbon-14 decays and is not replaced.',
      `Decay law: $\\left(\\tfrac12\\right)^{t/T_{1/2}} = ${fx(f, 2)}$. Take logs: $\\dfrac{t}{T_{1/2}} = \\dfrac{\\ln(1/${fx(f, 2)})}{\\ln 2} = ${sig(halves, 4)}$ half-lives.`,
      `$t = ${sig(halves, 4)} \\times ${C14_HALF_LIFE}\\ \\text{y} = ${sig(t, 4)}\\ \\text{years}$.`,
      `Check: ${pct} % is ${f > 0.5 ? 'more than half, so under one half-life' : `between $(1/2)^{${Math.floor(halves) + 1}}$ and $(1/2)^{${Math.floor(halves)}}$, so between ${Math.floor(halves)} and ${Math.floor(halves) + 1} half-lives`}. Equivalently $N = N_0 e^{-\\lambda t}$ with $\\lambda = \\ln 2/T_{1/2}$ gives the same $t = \\ln(N_0/N)/\\lambda$.`,
    ],
    data: { pct },
  };
}

const I131_DAYS = 8.02; // iodine-131 half-life (days), given in the prompt
const DAY = 86400;

/** Activity (MBq) of N0 × 10^15 iodine-131 nuclei after `days` days. */
function activityItem({ N0, days }) {
  const Ts = I131_DAYS * DAY;
  const N = remaining(N0 * 1e15, days, I131_DAYS);
  const lam = decayConstant(Ts);
  const R = activity(N, Ts);
  return {
    prompt: `A sample holds $${N0}.0 \\times 10^{15}$ nuclei of iodine-131, whose half-life is $${I131_DAYS}$ days. What is its activity $${days}$ days later, **in MBq** ($1\\ \\text{MBq} = 10^6$ decays per second)?`,
    answer: num(R / 1e6),
    hints: [
      'First find how many nuclei are left: $N = N_0 (1/2)^{t/T_{1/2}}$.',
      'Activity is $R = \\lambda N$ with $\\lambda = \\ln 2/T_{1/2}$. For becquerels the half-life must be in seconds.',
      `$N = ${sci(N, 4)}$; $\\lambda = \\ln 2/(${I131_DAYS} \\times 86400\\ \\text{s})$; multiply and divide by $10^6$.`,
    ],
    solution: [
      'Asked: decays per second at a later time. Activity is proportional to the number of nuclei still there, $R = \\lambda N$, so first find $N$.',
      `Nuclei left: $N = (${N0}.0 \\times 10^{15})\\left(\\tfrac12\\right)^{${days}/${I131_DAYS}} = ${sci(N, 4)}$.`,
      `Decay constant: $\\lambda = \\dfrac{\\ln 2}{(${I131_DAYS})(86400\\ \\text{s})} = ${sci(lam, 4)}\\ \\text{s}^{-1}$.`,
      `$R = \\lambda N = (${sci(lam, 4)}\\ \\text{s}^{-1})(${sci(N, 4)}) = ${sci(R, 4)}\\ \\text{Bq} = ${sig(R / 1e6, 4)}\\ \\text{MBq}$.`,
      `Check: the initial activity was $\\lambda N_0 = ${sig((lam * N0 * 1e15) / 1e6, 4)}$ MBq; after $${days}/${I131_DAYS} = ${sig(days / I131_DAYS, 3)}$ half-lives it has fallen by the same factor as $N$.`,
    ],
    data: { N0, days },
  };
}

export default {
  id: 'quantum',
  title: 'Quantum & nuclear',
  guide: [
    '#### What the exam asks\n- Photons: energy and momentum from wavelength or frequency, photons per second in a beam, the photoelectric effect (work function, threshold, stopping potential, what intensity does and does not change).\n- Bohr\'s hydrogen: level energies and radii, the photon from a jump (wavelength, series), ionization energy, how many lines a cascade can emit.\n- Matter waves: de Broglie wavelengths of electrons, protons and baseballs; the uncertainty principle as an estimate.\n- Nuclei: mass defect and binding energy (total and per nucleon), what alpha, beta and gamma decay do to $Z$ and $A$, the decay law, activity and radiocarbon ages.',
    '#### Key equations\n| Equation | Symbols | Units |\n| --- | --- | --- |\n| $E = hf = \\dfrac{hc}{\\lambda}$, $p = \\dfrac{h}{\\lambda}$ | $h = 6.626 \\times 10^{-34}\\ \\text{J}\\cdot\\text{s}$, $hc = 1240\\ \\text{eV}\\cdot\\text{nm}$ | eV or J, kg·m/s |\n| $K_\\text{max} = hf - \\phi = eV_0$ | work function $\\phi$, stopping potential $V_0$ | eV |\n| $f_0 = \\phi/h$, $\\lambda_0 = hc/\\phi$ | threshold (lowest $f$, longest $\\lambda$) | Hz, nm |\n| $E_n = -\\dfrac{13.6\\ \\text{eV}}{n^2}$, $r_n = n^2 a_0$ | hydrogen, $a_0 = 0.0529\\ \\text{nm}$ | eV, m |\n| $hf = \\lvert E_i - E_f\\rvert$ | photon from a jump between levels | eV |\n| $\\lambda = \\dfrac{h}{p} = \\dfrac{h}{mv} = \\dfrac{h}{\\sqrt{2mK}}$ | de Broglie wavelength of a massive particle | m |\n| $\\Delta x\\,\\Delta p \\ge \\dfrac{\\hbar}{2}$ | $\\hbar = h/2\\pi = 1.055 \\times 10^{-34}\\ \\text{J}\\cdot\\text{s}$ | |\n| $B = \\Delta m\\,c^2$, $\\Delta m = Zm(^1\\text{H}) + Nm_n - M_\\text{atom}$ | $1\\ \\text{u} = 931.5\\ \\text{MeV}/c^2$ | MeV |\n| $N = N_0\\left(\\tfrac12\\right)^{t/T_{1/2}} = N_0e^{-\\lambda t}$ | $\\lambda = \\ln 2/T_{1/2}$ | |\n| $R = \\lambda N$ | activity | Bq = decays/s |',
    '#### Templates\n**Photoelectric.** Photon energy $hc/\\lambda$ in eV; if it is below $\\phi$, nothing comes out at any brightness. Otherwise $K_\\text{max} = hc/\\lambda - \\phi$, which in eV is also the stopping potential in volts; convert to joules for a speed.\n\n**Bohr line.** $E_n = -13.6/n^2$ for both levels, $\\Delta E$ is the photon energy, $\\lambda = 1240/\\Delta E$ nm. The series is named by the lower level (Lyman 1, Balmer 2, Paschen 3).\n\n**Matter wave.** Find the momentum first ($mv$, or $\\sqrt{2mK}$ with $K = eV$ for an accelerated charge), then $\\lambda = h/p$.\n\n**Decay.** Count half-lives $t/T_{1/2}$, then $(1/2)^{t/T_{1/2}}$; to go backwards, $t = T_{1/2}\\ln(N_0/N)/\\ln 2$. Activity $R = \\lambda N$ with $\\lambda$ in the time unit you want ($\\text{s}^{-1}$ for Bq).',
    '#### Traps\n- Brighter light means more photons, not more energy per photon: intensity sets the number of electrons, frequency sets $K_\\text{max}$.\n- eV versus J: $1\\ \\text{eV} = 1.602 \\times 10^{-19}\\ \\text{J}$. Use eV with $hc = 1240\\ \\text{eV}\\cdot\\text{nm}$, joules in $\\tfrac12 mv^2$.\n- $E = hc/\\lambda$ is for photons only; an electron\'s wavelength comes from its momentum.\n- Square $n$ in the Bohr formulas; level energies are negative, the photon energy is their positive difference.\n- Uncertainty uses $\\hbar = h/2\\pi$, not $h$.\n- Decay is exponential, not linear: two half-lives leave $1/4$, not zero. $e^{-t/T_{1/2}}$ is wrong; the exponent is $\\lambda t = (\\ln 2)\\,t/T_{1/2}$.\n- Alpha: $Z - 2$, $A - 4$. Beta-minus: $Z + 1$. Beta-plus: $Z - 1$. Gamma: neither changes. Larger $B/A$ means more tightly bound; the curve peaks near iron and nickel.',
  ],
  items: [
    quick(
      'q-photon-energy',
      'energy of a photon',
      'What is the energy of one photon of green light with wavelength $500\\ \\text{nm}$?',
      [
        { label: `$${sig(PE, 3)}\\ \\text{eV}$`, why: `Right: $E = hc/\\lambda = 1240\\ \\text{eV}\\cdot\\text{nm}/500\\ \\text{nm} = ${sig(PE, 3)}\\ \\text{eV}$.` },
        { label: `$${sig(PE_INV, 3)}\\ \\text{eV}$`, why: 'This is $\\lambda/hc$, upside down: shorter wavelengths carry more energy, so $\\lambda$ belongs in the denominator.' },
        { label: `$${sci(PE_J, 3)}\\ \\text{eV}$`, why: `That number is the energy in joules; in electron-volts divide by $1.602 \\times 10^{-19}$.` },
        { label: `$${sci(PE_F, 3)}\\ \\text{eV}$`, why: 'That is the frequency $c/\\lambda$ in hertz; multiply by $h$ to get the energy.' },
      ],
      'Use $E = hc/\\lambda$ with $hc = 1240\\ \\text{eV}\\cdot\\text{nm}$.',
      [
        'One photon carries $E = hf = hc/\\lambda$; with $hc = 1240\\ \\text{eV}\\cdot\\text{nm}$ and $\\lambda$ in nm, $E$ comes out in eV.',
        `$E = \\dfrac{hc}{\\lambda} = \\dfrac{1240\\ \\text{eV}\\cdot\\text{nm}}{500\\ \\text{nm}} = ${sig(PE, 3)}\\ \\text{eV} = ${sig(PE, 3)} \\times 1.602 \\times 10^{-19}\\ \\text{J} = ${sci(PE_J, 3)}\\ \\text{J}$.`,
        'Check: visible photons carry about 1.6–3.3 eV, and green sits in the middle.',
      ],
    ),
    quick(
      'q-intensity',
      'brighter light on a metal',
      'Light above the threshold frequency ejects electrons from a metal. The intensity is doubled while the frequency stays the same. What happens?',
      [
        { label: 'Twice as many electrons per second, with the same maximum kinetic energy', why: 'Right: twice the intensity is twice as many photons, each with the same $hf$, so each electron still leaves with at most $hf - \\phi$.' },
        { label: 'The maximum kinetic energy doubles', why: 'That is the classical wave prediction the experiment refutes: $K_\\text{max} = hf - \\phi$ does not involve intensity.' },
        { label: 'Both the number of electrons and their maximum kinetic energy double', why: 'Only the number of photons changes; each photon\'s energy is still $hf$.' },
        { label: 'Nothing changes', why: 'More photons per second eject more electrons per second: the current doubles.' },
      ],
      'Think of the light as a stream of photons of energy $hf$. What does intensity change about that stream?',
      [
        'Intensity is (number of photons per second) × $hf$. At fixed $f$, doubling it doubles the photon rate.',
        'Each photon frees at most one electron, so the number of ejected electrons, and the photocurrent, doubles.',
        'Each electron still absorbs one photon of the same $hf$, so $K_\\text{max} = hf - \\phi$ and the stopping potential are unchanged.',
      ],
      [1, 0, 3, 2],
    ),
    quick(
      'q-which-metal',
      'which metals respond',
      'Green light of wavelength $500\\ \\text{nm}$ falls on sodium ($\\phi = 2.28\\ \\text{eV}$), calcium ($2.87\\ \\text{eV}$), zinc ($4.31\\ \\text{eV}$) and platinum ($5.65\\ \\text{eV}$). Which of them emit electrons?',
      [
        { label: `${WM.join(' and ')} only`, why: `Right: each photon carries $${sig(PE, 3)}\\ \\text{eV}$, more than sodium's $2.28\\ \\text{eV}$ and less than every other work function.` },
        { label: 'Sodium and calcium', why: `Calcium needs $${fx(WM_CA, 2)}\\ \\text{eV}$ per electron, more than the $${sig(PE, 3)}\\ \\text{eV}$ a $500\\ \\text{nm}$ photon has.` },
        { label: 'All four, if the light is bright enough', why: 'Brighter light adds photons, not energy per photon; below threshold no electrons come out at any intensity.' },
        { label: 'None of them: visible light cannot eject electrons', why: `Sodium's threshold wavelength is $hc/\\phi = ${sig(WM_NA, 3)}\\ \\text{nm}$, longer than $500\\ \\text{nm}$, so green light works on sodium.` },
      ],
      'Compare the photon energy $hc/\\lambda$ with each work function.',
      [
        'One electron absorbs one photon, so a metal emits only if a single photon beats its work function: $hc/\\lambda > \\phi$. Brightness is irrelevant.',
        `A $500\\ \\text{nm}$ photon has $E = 1240/500 = ${sig(PE, 3)}\\ \\text{eV}$.`,
        'Compare: sodium ($2.28$) yes; calcium ($2.87$), zinc ($4.31$) and platinum ($5.65$) no.',
        `Check: sodium's threshold wavelength is $1240/2.28 = ${sig(WM_NA, 3)}\\ \\text{nm}$, longer than 500 nm, consistent.`,
      ],
      [0, 2, 1, 3],
    ),
    quick(
      'q-stopping',
      'stopping potential',
      'Sodium ($\\phi = 2.28\\ \\text{eV}$) is lit with $400\\ \\text{nm}$ light. What stopping potential halts even the fastest photoelectrons?',
      [
        { label: `$${sig(ST, 3)}\\ \\text{V}$`, why: `Right: $hc/\\lambda = ${sig(ST_E, 3)}\\ \\text{eV}$, so $K_\\text{max} = ${sig(ST_E, 3)} - 2.28 = ${sig(ST, 3)}\\ \\text{eV}$ and $eV_0 = K_\\text{max}$.` },
        { label: `$${sig(ST_E, 3)}\\ \\text{V}$`, why: 'This is the whole photon energy; the electron spends $\\phi$ of it just to leave the metal.' },
        { label: `$${sig(ST_ADD, 3)}\\ \\text{V}$`, why: 'The work function is subtracted, not added: it is energy the electron loses on the way out.' },
        { label: '$0\\ \\text{V}$', why: `A $400\\ \\text{nm}$ photon carries $${sig(ST_E, 3)}\\ \\text{eV}$, more than $2.28\\ \\text{eV}$, so electrons do come out and need a nonzero potential to stop.` },
      ],
      '$eV_0 = K_\\text{max} = hc/\\lambda - \\phi$; in eV and volts the number is the same.',
      [
        `Photon energy: $E = 1240/400 = ${sig(ST_E, 3)}\\ \\text{eV}$, above $\\phi$, so electrons come out.`,
        `The fastest lose only $\\phi$ escaping: $K_\\text{max} = E - \\phi = ${sig(ST_E, 3)} - 2.28 = ${sig(ST, 3)}\\ \\text{eV}$.`,
        `The reverse voltage takes $eV_0$ of kinetic energy from each electron, so it stops the fastest when $eV_0 = K_\\text{max}$: $V_0 = ${sig(ST, 3)}\\ \\text{V}$ (the same number as in eV).`,
      ],
    ),
    quick(
      'q-balmer-red',
      'the red hydrogen line',
      'A hydrogen atom jumps from $n = 3$ to $n = 2$. What is the wavelength of the emitted photon? ($E_n = -13.6\\ \\text{eV}/n^2$)',
      [
        { label: `$${sig(BR, 3)}\\ \\text{nm}$`, why: `Right: $\\Delta E = 13.6(1/4 - 1/9) = ${sig(transitionEV(3, 2), 3)}\\ \\text{eV}$, and $\\lambda = 1240/\\Delta E = ${sig(BR, 3)}\\ \\text{nm}$, the red Balmer line.` },
        { label: `$${sig(BR_LEVEL, 3)}\\ \\text{nm}$`, why: 'This uses the energy of the $n = 3$ level alone ($1.51\\ \\text{eV}$); the photon carries the difference between the two levels.' },
        { label: `$${sig(BR_LYMAN, 3)}\\ \\text{nm}$`, why: 'That is the jump from $n = 3$ all the way to $n = 1$, an ultraviolet Lyman line.' },
        { label: `$${sig(BR_NOSQ, 3)}\\ \\text{nm}$`, why: 'This used $1/n$ instead of $1/n^2$: the levels go as the inverse square of $n$.' },
      ],
      'Photon energy is $|E_3 - E_2|$; then $\\lambda = hc/\\Delta E$.',
      [
        'The photon carries the difference of the two levels (energy conservation), not the energy of either level.',
        `$E_3 = -13.6/9 = ${sig(levelEV(3), 3)}\\ \\text{eV}$, $E_2 = -13.6/4 = ${sig(levelEV(2), 3)}\\ \\text{eV}$, so $\\Delta E = ${sig(transitionEV(3, 2), 3)}\\ \\text{eV}$.`,
        `$\\lambda = hc/\\Delta E = 1240/${sig(transitionEV(3, 2), 3)} = ${sig(BR, 3)}\\ \\text{nm}$.`,
        'Check: red, the first Balmer line (H-alpha), as a drop ending on $n = 2$ should be.',
      ],
    ),
    quick(
      'q-ionize-n2',
      'ionizing an excited atom',
      'How much energy does it take to ionize a hydrogen atom whose electron is already in the $n = 2$ level?',
      [
        { label: `$${sig(IZ, 3)}\\ \\text{eV}$`, why: `Right: the electron must go from $E_2 = -13.6/4 = ${sig(levelEV(2), 3)}\\ \\text{eV}$ up to $0$.` },
        { label: `$${sig(IZ_GROUND, 3)}\\ \\text{eV}$`, why: 'That is the ionization energy from the ground state, $n = 1$.' },
        { label: `$${sig(IZ_JUMP, 3)}\\ \\text{eV}$`, why: 'That is the energy of the jump between $n = 1$ and $n = 2$, not the energy to free the electron.' },
        { label: `$${sig(IZ_NOSQ, 3)}\\ \\text{eV}$`, why: 'This divides by $n$ instead of $n^2$.' },
      ],
      'Ionized means the electron reaches $E = 0$.',
      [
        'Ionized means the electron is just free, at $E = 0$; the cost from level $n$ is $0 - E_n = 13.6/n^2$ eV.',
        `For $n = 2$: $13.6/4 = ${sig(IZ, 3)}\\ \\text{eV}$.`,
        'Check: a quarter of the ground-state 13.6 eV, because the electron already sits higher up.',
      ],
    ),
    quick(
      'q-line-count',
      'counting spectral lines',
      'A gas of hydrogen atoms is excited to the $n = 4$ level and the atoms cascade down to $n = 1$ by every possible route. How many different wavelengths can appear in the emission spectrum?',
      [
        { label: `$${LC}$`, why: `Right: every pair of levels among $n = 1$ to $4$ gives its own line: $4 \\cdot 3/2 = ${LC}$.` },
        { label: `$${LC_STEPS}$`, why: 'That counts only the one-step route $4 \\to 3 \\to 2 \\to 1$; atoms can also skip levels ($4 \\to 2$, $4 \\to 1$, $3 \\to 1$).' },
        { label: '$4$', why: 'Lines belong to pairs of levels, not to single levels.' },
        { label: `$${LC_5}$`, why: 'That is the count starting from $n = 5$.' },
      ],
      'Each emitted photon corresponds to one pair (upper, lower) of levels.',
      [
        'Each line is one photon energy, fixed by a pair (upper, lower) of levels; different pairs of hydrogen levels have different gaps.',
        `The jumps are $4\\to3$, $4\\to2$, $4\\to1$, $3\\to2$, $3\\to1$, $2\\to1$: $\\binom{4}{2} = 4\\cdot 3/2 = ${LC}$ distinct energies, so ${LC} lines.`,
      ],
    ),
    quick(
      'q-lambda-voltage',
      'faster electrons, shorter waves',
      'An electron accelerated from rest through $100\\ \\text{V}$ has de Broglie wavelength $\\lambda$. What is its wavelength if the voltage is raised to $400\\ \\text{V}$?',
      [
        { label: `$${sig(LV, 2)}\\,\\lambda$`, why: 'Right: $\\lambda = h/\\sqrt{2meV} \\propto 1/\\sqrt{V}$, and $\\sqrt{4} = 2$.' },
        { label: `$${sig(LV_Q, 2)}\\,\\lambda$`, why: 'The wavelength goes as $1/\\sqrt{V}$, not $1/V$: the momentum grows only as the square root of the energy.' },
        { label: `$${sig(LV_2, 2)}\\,\\lambda$`, why: 'More energy means more momentum and a shorter wavelength, not a longer one.' },
        { label: '$\\lambda$, unchanged', why: 'The wavelength depends on the momentum, which grows with the accelerating voltage.' },
      ],
      'Write $\\lambda = h/p$ with $p = \\sqrt{2meV}$.',
      [
        'Chain: $K = eV$, $p = \\sqrt{2mK}$, $\\lambda = h/p$, so $\\lambda \\propto 1/\\sqrt{V}$.',
        `$V \\times 4$ gives $K \\times 4$, $p \\times \\sqrt4 = 2$, and $\\lambda \\times \\tfrac12$: the new wavelength is $${sig(LV, 2)}\\,\\lambda$.`,
      ],
    ),
    quick(
      'q-same-ke',
      'electron versus proton',
      'An electron and a proton have the same kinetic energy. Which has the longer de Broglie wavelength, and by about what factor?',
      [
        { label: `The electron, by about ${sig(SK, 3)}`, why: `Right: $\\lambda = h/\\sqrt{2mK}$, so at equal $K$ the ratio is $\\sqrt{m_p/m_e} = ${sig(SK, 3)}$.` },
        { label: `The electron, by about ${sig(SK_V, 4)}`, why: 'That ratio $m_p/m_e$ holds at equal speeds. At equal kinetic energy the momenta differ by only $\\sqrt{m_p/m_e}$.' },
        { label: `The proton, by about ${sig(SK, 3)}`, why: 'The heavier particle has more momentum at the same energy, so its wavelength is shorter.' },
        { label: 'Neither: equal energies give equal wavelengths', why: 'That holds for photons ($\\lambda = hc/E$). For massive particles $\\lambda = h/p$ and $p = \\sqrt{2mK}$ depends on the mass.' },
      ],
      '$p = \\sqrt{2mK}$, $\\lambda = h/p$.',
      [
        'For a massive particle $\\lambda = h/p$ with $p = \\sqrt{2mK}$, so at equal $K$, $\\lambda \\propto 1/\\sqrt m$.',
        `$\\dfrac{\\lambda_e}{\\lambda_p} = \\dfrac{\\sqrt{2m_pK}}{\\sqrt{2m_eK}} = \\sqrt{\\dfrac{m_p}{m_e}} = \\sqrt{1836} = ${sig(SK, 3)}$: the electron's wave is longer.`,
      ],
      [2, 1, 0, 3],
    ),
    quick(
      'q-uncertainty',
      'an electron in an atom',
      'An electron is confined to a region $\\Delta x = 0.10\\ \\text{nm}$ across, about the size of an atom. What is the smallest possible uncertainty in its speed?',
      [
        { label: `$${sci(UV, 3)}\\ \\text{m/s}$`, why: `Right: $\\Delta v = \\hbar/(2m_e\\Delta x) = (1.055 \\times 10^{-34})/(2 \\cdot 9.109 \\times 10^{-31} \\cdot 10^{-10}) = ${sci(UV, 3)}\\ \\text{m/s}$.` },
        { label: `$${sci(UV_H, 3)}\\ \\text{m/s}$`, why: 'This used $h$ in place of $\\hbar = h/2\\pi$.' },
        { label: `$${sci(UV_2, 3)}\\ \\text{m/s}$`, why: 'The bound is $\\Delta x\\,\\Delta p \\ge \\hbar/2$; this dropped the factor $1/2$.' },
        { label: `$${sci(UV_P, 3)}\\ \\text{m/s}$`, why: 'That would be a proton; the electron is about 1836 times lighter, so its speed spread is that much larger.' },
      ],
      '$\\Delta p \\ge \\hbar/(2\\Delta x)$ and $\\Delta v = \\Delta p/m$.',
      [
        'Heisenberg: $\\Delta x\\,\\Delta p \\ge \\hbar/2$, so the smallest spread is $\\Delta p = \\hbar/(2\\Delta x)$, and $\\Delta v = \\Delta p/m_e$.',
        `$\\Delta p = \\dfrac{1.055 \\times 10^{-34}\\ \\text{J}\\cdot\\text{s}}{2(1.0 \\times 10^{-10}\\ \\text{m})} = ${sci(minDeltaP(1e-10), 3)}\\ \\text{kg}\\cdot\\text{m/s}$, so $\\Delta v = \\dfrac{\\Delta p}{9.109 \\times 10^{-31}\\ \\text{kg}} = ${sci(UV, 3)}\\ \\text{m/s}$.`,
        'Check: hundreds of km/s, so electrons in atoms cannot sit still.',
      ],
    ),
    quick(
      'q-binding-peak',
      'the most tightly bound nucleus',
      'Of these four nuclei, which has the largest binding energy per nucleon?',
      [
        { label: 'Iron-56', why: `Right: about $${sig(BP['Fe-56'], 3)}\\ \\text{MeV}$ per nucleon, near the peak of the binding-energy curve.` },
        { label: 'Helium-4', why: `Helium-4 is unusually tight for a light nucleus, but only about $${sig(BP['He-4'], 3)}\\ \\text{MeV}$ per nucleon.` },
        { label: 'Uranium-235', why: `It has the largest total binding energy, but per nucleon only about $${sig(BP['U-235'], 3)}\\ \\text{MeV}$: Coulomb repulsion among 92 protons loosens it.` },
        { label: 'Deuterium (hydrogen-2)', why: `With two nucleons there is little to bind: about $${sig(BP['H-2'], 3)}\\ \\text{MeV}$ per nucleon.` },
      ],
      'Per nucleon, not total. Where does the binding-energy curve peak?',
      [
        'Asked: binding energy **per nucleon** $B/A$, which measures how tightly each nucleon is held (not the total $B$).',
        `$B/A$ from the measured masses: ${['H-2', 'He-4', 'Fe-56', 'U-235'].map((id) => `${id} $${sig(BP[id], 3)}\\ \\text{MeV}$`).join(', ')}.`,
        'The curve rises steeply for light nuclei, peaks near iron and nickel and falls slowly for heavy ones (Coulomb repulsion); that is why fusing light nuclei and splitting heavy ones both release energy.',
      ],
    ),
    quick(
      'q-half-life',
      'three half-lives',
      'A radioactive sample has a half-life of $8.0\\ \\text{h}$. What fraction of the original nuclei is left after $24\\ \\text{h}$?',
      [
        { label: `$${sig(HL, 3)}$`, why: 'Right: $24/8 = 3$ half-lives, and $(1/2)^3 = 1/8$.' },
        { label: `$${sig(HL_TWO, 3)}$`, why: 'That is two half-lives (16 h); 24 h is three.' },
        { label: `$${sig(HL_SIX, 3)}$`, why: 'Each half-life halves what is left; the halvings multiply ($1/2 \\cdot 1/2 \\cdot 1/2$), they do not add up to $1/(2 \\cdot 3)$.' },
        { label: `$${sig(HL_E, 3)}$`, why: 'This is $e^{-t/T_{1/2}}$. With base $e$ the exponent is $\\lambda t = (\\ln 2)\\,t/T_{1/2}$.' },
      ],
      'Count half-lives: $t/T_{1/2}$.',
      [
        'Decay law: $N/N_0 = (1/2)^{t/T_{1/2}}$, since each half-life halves whatever is left.',
        `$t/T_{1/2} = 24\\ \\text{h}/8.0\\ \\text{h} = 3$, so $N/N_0 = (1/2)^3 = ${sig(HL, 3)}$.`,
        'Check: $1 \\to \\tfrac12 \\to \\tfrac14 \\to \\tfrac18$ after 8, 16, 24 h.',
      ],
    ),
    quick(
      'q-alpha-daughter',
      'alpha decay of uranium',
      `Uranium-238, $${nucTex(U238)}$, undergoes alpha decay. What is the daughter nucleus?`,
      [
        { label: `$${nucTex(AD)}$`, why: `Right: the alpha particle $^4_2\\text{He}$ carries off 2 protons and 2 neutrons: $Z = 92 - 2 = ${AD.Z}$, $A = 238 - 4 = ${AD.A}$.` },
        { label: `$${nucTex(AD_ADD)}$`, why: 'The alpha particle leaves the nucleus, so $Z$ and $A$ go down, not up.' },
        { label: `$${nucTex(AD_A)}$`, why: 'The alpha particle includes two protons, so $Z$ drops by 2 and the element changes.' },
        { label: `$${nucTex(AD_BETA)}$`, why: 'That is beta-minus decay (a neutron turns into a proton): $Z + 1$, same $A$.' },
      ],
      'Balance $Z$ and $A$: $^{238}_{92}\\text{U} \\to\\ ? + {}^4_2\\text{He}$.',
      [
        'An alpha particle is a helium-4 nucleus, $^4_2\\text{He}$: it carries off 2 protons and 4 nucleons.',
        `$Z = 92 - 2 = ${AD.Z}$ and $A = 238 - 4 = ${AD.A}$: $${nucTex(U238)} \\to ${nucTex(AD)} + {}^4_2\\text{He}$; element ${AD.Z} is ${ELEMENT_NAMES[AD.Z]}.`,
        `Check: mass numbers $238 = ${AD.A} + 4$ and charges $92 = ${AD.Z} + 2$ both balance.`,
      ],
    ),
    {
      id: 'blanks-scaling',
      kind: 'blanks',
      title: 'Fill in: how quantum quantities scale',
      prompt: 'Enter the factor by which each quantity is multiplied (decimals are fine).',
      lines: [
        [{ tex: `E_\\text{photon}\\ (\\lambda \\to 2\\lambda):\\ \\times\\,\\blank{e} \\qquad r_n\\ (n = 1 \\to 3):\\ \\times\\,\\blank{r} \\qquad \\lvert E_n\\rvert\\ (n = 1 \\to 2):\\ \\times\\,\\blank{n}`, blanks: { e: { answer: { type: 'number', value: SC.e } }, r: { answer: { type: 'number', value: SC.r } }, n: { answer: { type: 'number', value: SC.n } } } }],
        [{ tex: `\\lambda_\\text{dB}\\ (p \\to 2p):\\ \\times\\,\\blank{l} \\qquad N\\ (\\text{after } 2\\,T_{1/2}):\\ \\times\\,\\blank{h}`, blanks: { l: { answer: { type: 'number', value: SC.l } }, h: { answer: { type: 'number', value: SC.h } } } }],
      ],
      solution: [
        'Method: write each quantity as a power of the input that changes, then raise the factor to that power.',
        'Photon: $E = hc/\\lambda \\propto \\lambda^{-1}$, so doubling $\\lambda$ halves $E$ ($0.5$). Bohr radius: $r_n = n^2a_0$, so $n = 3$ is $3^2 = 9$ times farther out. Level energy: $\\lvert E_n\\rvert = 13.6/n^2$, so $n = 2$ is $1/2^2 = 0.25$ as deep.',
        'de Broglie: $\\lambda = h/p \\propto p^{-1}$, so doubling $p$ halves $\\lambda$ ($0.5$). Decay: each half-life halves $N$, so two leave $(1/2)^2 = 0.25$.',
      ],
    },
    {
      id: 'blanks-decay',
      kind: 'blanks',
      title: 'Fill in: what each decay does to the nucleus',
      prompt: 'Enter the change in atomic number $Z$ and mass number $A$ for each kind of decay (with a sign, or 0).',
      lines: [
        [{ tex: `\\alpha:\\ \\Delta Z = \\blank{az},\\ \\Delta A = \\blank{aa} \\qquad \\beta^-:\\ \\Delta Z = \\blank{mz},\\ \\Delta A = \\blank{ma}`, blanks: { az: { answer: { type: 'number', value: DECAYS.alpha.dZ } }, aa: { answer: { type: 'number', value: DECAYS.alpha.dA } }, mz: { answer: { type: 'number', value: DECAYS.betaMinus.dZ } }, ma: { answer: { type: 'number', value: DECAYS.betaMinus.dA } } } }],
        [{ tex: `\\beta^+:\\ \\Delta Z = \\blank{pz},\\ \\Delta A = \\blank{pa} \\qquad \\gamma:\\ \\Delta Z = \\blank{gz},\\ \\Delta A = \\blank{ga}`, blanks: { pz: { answer: { type: 'number', value: DECAYS.betaPlus.dZ } }, pa: { answer: { type: 'number', value: DECAYS.betaPlus.dA } }, gz: { answer: { type: 'number', value: DECAYS.gamma.dZ } }, ga: { answer: { type: 'number', value: DECAYS.gamma.dA } } } }],
      ],
      solution: [
        'Alpha: the nucleus emits $^4_2\\text{He}$ (2 protons, 2 neutrons), so $\\Delta Z = -2$, $\\Delta A = -4$.',
        'Beta-minus: a neutron becomes a proton and emits an electron and an antineutrino, so $\\Delta Z = +1$, $\\Delta A = 0$. Beta-plus: a proton becomes a neutron (positron and neutrino out), so $\\Delta Z = -1$, $\\Delta A = 0$.',
        'Gamma: an excited nucleus drops to a lower energy state by emitting a photon; $Z$ and $A$ stay the same.',
      ],
    },
    {
      id: 'wo-photoelectric',
      kind: 'workout',
      title: 'Problem: the fastest photoelectron',
      ...photoItem({ id: 'sodium', nm: 400 }),
      rubric: [
        'Photon energy $hc/\\lambda$ in eV, checked against $\\phi$ (1 point).',
        '$K_\\text{max} = hc/\\lambda - \\phi$ (2 points).',
        '$K_\\text{max}$ converted to joules and $v = \\sqrt{2K/m_e}$, answer in km/s (2 points).',
      ],
      generate(rand) {
        for (;;) {
          const m = rand.pick(METALS);
          const nm = rand.int(15, 50) * 10;
          if (photonEV(nm) - m.phi >= 0.3) return photoItem({ id: m.id, nm });
        }
      },
    },
    {
      id: 'wo-hydrogen-line',
      kind: 'workout',
      title: 'Problem: a hydrogen spectral line',
      ...lineItem({ hi: 4, lo: 2 }),
      rubric: [
        'Both level energies from $-13.6/n^2$ (2 points).',
        'Photon energy as the difference of the levels (1 point).',
        '$\\lambda = hc/\\Delta E$ in nm (1 point) and the series named by the lower level (1 point).',
      ],
      generate(rand) {
        const lo = rand.int(1, 3);
        return lineItem({ hi: lo + rand.int(1, 4), lo });
      },
    },
    {
      id: 'wo-electron-wave',
      kind: 'workout',
      title: 'Problem: the wavelength of an electron',
      ...waveItem({ V: 150 }),
      rubric: [
        'Kinetic energy $K = eV$ in joules (1 point).',
        'Momentum $p = \\sqrt{2m_eK}$ (2 points).',
        '$\\lambda = h/p$, converted to pm (2 points).',
      ],
      generate(rand) {
        return waveItem({ V: rand.int(1, 50) * 20 });
      },
    },
    {
      id: 'wo-confined-proton',
      kind: 'workout',
      title: 'Problem: a proton squeezed into a nucleus',
      ...confinedItem({ d: 10 }),
      rubric: [
        '$\\Delta p_\\text{min} = \\hbar/(2\\Delta x)$ with $\\Delta x$ in meters (2 points).',
        '$\\Delta v = \\Delta p/m_p$ (2 points).',
        'Answer in km/s (1 point).',
      ],
      generate(rand) {
        return confinedItem({ d: rand.int(2, 15) });
      },
    },
    {
      id: 'wo-binding',
      kind: 'workout',
      title: 'Problem: the binding energy of a nucleus',
      ...bindItem({ id: 'He-4' }),
      rubric: [
        'Counts $Z$ protons (as hydrogen atoms) and $N = A - Z$ neutrons (1 point).',
        'Mass defect $\\Delta m = Zm(^1\\text{H}) + Nm_n - M_\\text{atom}$ in u (2 points).',
        '$B = \\Delta m \\times 931.5\\ \\text{MeV/u}$ (2 points).',
      ],
      generate(rand) {
        return bindItem({ id: rand.pick(NUCLIDES).id });
      },
    },
    {
      id: 'wo-carbon-age',
      kind: 'workout',
      title: 'Problem: radiocarbon dating',
      ...ageItem({ pct: 30 }),
      rubric: [
        'Decay law $N/N_0 = (1/2)^{t/T_{1/2}}$ (or $e^{-\\lambda t}$) set equal to the fraction (2 points).',
        'Solved with logarithms for $t$ (2 points).',
        'Answer in years (1 point).',
      ],
      generate(rand) {
        return ageItem({ pct: rand.int(1, 19) * 5 });
      },
    },
    {
      id: 'wo-activity',
      kind: 'workout',
      title: 'Problem: the activity of a medical isotope',
      ...activityItem({ N0: 4, days: 20 }),
      rubric: [
        'Nuclei left $N = N_0(1/2)^{t/T_{1/2}}$ (2 points).',
        'Decay constant $\\lambda = \\ln 2/T_{1/2}$ with $T_{1/2}$ in seconds (2 points).',
        '$R = \\lambda N$ converted to MBq (1 point).',
      ],
      generate(rand) {
        return activityItem({ N0: rand.int(1, 9), days: rand.int(2, 30) });
      },
    },
    {
      id: 'wo-bohr-levels',
      kind: 'workout',
      title: 'Derivation: Bohr\'s hydrogen levels',
      prompt: 'In Bohr\'s model the electron (mass $m$, charge $-e$) circles the proton at radius $r$ and speed $v$. Assume (i) the Coulomb attraction supplies the centripetal force and (ii) the electron\'s de Broglie wave fits a whole number $n$ of wavelengths around the orbit. Derive $r_n = n^2\\dfrac{\\hbar^2}{mke^2}$ and $E_n = -\\dfrac{ke^2}{2r_n}$, and explain why $E_n \\propto -1/n^2$.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'Standing wave: $2\\pi r = n\\lambda$ with $\\lambda = h/(mv)$. What does that say about $mvr$?',
        'Coulomb: $\\dfrac{mv^2}{r} = \\dfrac{ke^2}{r^2}$. Eliminate $v$ between the two conditions.',
        'For the energy, $K = \\tfrac12 mv^2 = ke^2/(2r)$ from the force equation, and $U = -ke^2/r$; add them.',
      ],
      solution: [
        '**Standing wave.** $2\\pi r = n\\lambda = n\\dfrac{h}{mv}$, so $mvr = n\\dfrac{h}{2\\pi} = n\\hbar$: angular momentum is quantized.',
        '**Force.** $\\dfrac{mv^2}{r} = \\dfrac{ke^2}{r^2}$ gives $mv^2 = \\dfrac{ke^2}{r}$.',
        '**Radius.** From the first condition $v = \\dfrac{n\\hbar}{mr}$; substitute: $m\\dfrac{n^2\\hbar^2}{m^2r^2} = \\dfrac{ke^2}{r}$, so $r_n = n^2\\dfrac{\\hbar^2}{mke^2} = n^2a_0$ with $a_0 = 0.0529\\ \\text{nm}$.',
        '**Energy.** $K = \\tfrac12 mv^2 = \\dfrac{ke^2}{2r}$ and $U = -\\dfrac{ke^2}{r}$, so $E = K + U = -\\dfrac{ke^2}{2r_n}$.',
        '**Levels.** Since $r_n \\propto n^2$, $E_n = -\\dfrac{ke^2}{2a_0}\\dfrac{1}{n^2} = -\\dfrac{13.6\\ \\text{eV}}{n^2}$. The energy is negative because the electron is bound; higher $n$ means a larger orbit and an energy closer to zero.',
        '**Check.** $\\dfrac{ke^2}{2a_0} = \\dfrac{(8.99 \\times 10^{9})(1.602 \\times 10^{-19})^2}{2(5.29 \\times 10^{-11})} = 2.18 \\times 10^{-18}\\ \\text{J} = 13.6\\ \\text{eV}$, the measured ionization energy of hydrogen.',
      ],
      rubric: [
        'Standing-wave condition turned into $mvr = n\\hbar$ (2 points).',
        'Coulomb force set equal to $mv^2/r$ (1 point).',
        '$v$ eliminated to get $r_n = n^2\\hbar^2/(mke^2)$ (2 points).',
        '$E = K + U = -ke^2/(2r_n)$ with the sign explained (2 points).',
        '$E_n \\propto -1/n^2$ concluded from $r_n \\propto n^2$ (1 point).',
      ],
    },
    {
      id: 'explain-photoelectric',
      kind: 'explain',
      title: 'Explain it back',
      prompt: 'Explain what the photoelectric effect shows about light: what is observed when you change the frequency and the intensity, why a classical wave picture cannot explain it, and how Einstein\'s photon picture does.',
      points: [
        'Below a threshold frequency no electrons come out, however bright the light; above it they come out at once, even in dim light.',
        'The maximum kinetic energy $K_\\text{max}$ grows linearly with frequency and does not depend on intensity; intensity sets only the number of electrons (the current).',
        'A classical wave delivers energy continuously in proportion to intensity, so it predicts brighter light gives faster electrons, no threshold, and a delay in dim light: all wrong.',
        'Einstein: light comes in photons of energy $hf$; one photon frees one electron, which spends $\\phi$ to escape, so $K_\\text{max} = hf - \\phi$ and the threshold is $f_0 = \\phi/h$.',
      ],
    },
  ],
};
