/**
 * Final review, section `cumulative` · Problems that cross units: a result from one unit (a speed, an energy, a
 * wavelength, an emf) is the input of the next. Every number comes from physics2/model/*.js (or the review's _lib.js);
 * physics2/tests/review-cumulative.test.js re-derives each key by hand.
 *
 * Items, in section order:
 *   q-radius-voltage … q-photo-stopping   nine quick questions (every option explained)
 *   blanks-ev-bridge   the electron-volt as the bridge between an accelerating voltage, an electron and a photon
 *   wo-mass-spec       a proton accelerated through V, then bent by B (generated)
 *   wo-plate-rc        a parallel-plate capacitor charged through a resistor: stored energy versus heat (generated)
 *   wo-hydrogen-grating  a hydrogen line through a grating onto a screen (generated)
 *   wo-electron-crystal  an accelerated electron diffracted by crystal planes (generated)
 *   wo-generator       a rotating coil driving a resistor (generated)
 *   wo-selector-accel  a capacitor's E and a solenoid's B as a velocity selector, then the accelerating voltage (generated)
 *   wo-photoelectron-circle  a photoelectron's circle in a magnetic field (generated)
 *   wo-derive-mass     derivation: the mass-spectrometer formula m = qB²r²/(2V)
 *   explain-chain      how to chain equations across units
 */
import { E_CHARGE, M_P, accelerate } from '../model/electric.js';
import { cyclotronRadius, solenoidB, generatorPeak } from '../model/magnetism.js';
import { plateC, rcEnergy, tau } from '../model/circuits.js';
import { M_E, transitionNM, levelEV, electronLambdaV, photonNM, photonEV, kMax, freqOf, electronSpeed, metal, HC_EV_NM } from '../model/quantum.js';
import { gratingSpacing, brightAngle } from '../model/optics.js';
import { fx, sig, sci, num, quick, deg, eFromDrop, selectorSpeed, voltageForSpeed, acPowerAvg } from './_lib.js';

// q-radius-voltage: the accelerating voltage quadrupled, same B (any V and B: the ratio is what matters)
const radiusAt = (V) => cyclotronRadius(M_P, accelerate(E_CHARGE, -V, M_P).v, E_CHARGE, 0.5);
const RV = radiusAt(4000) / radiusAt(1000);

// q-energy-in-b: a proton through 500 V, then half a circle in B
const EB = accelerate(E_CHARGE, -500, M_P).eV;

// q-rc-split: fraction of the battery's work stored (any C, emf)
const RS = rcEnergy(1e-6, 12);
const RS_FRAC = RS.stored / RS.battery;

// q-halpha-grating: the n = 3 → 2 line through 600 lines/mm
const HG_D = gratingSpacing(600);
const HG = {
  right: deg(brightAngle(1, transitionNM(3, 2) * 1e-9, HG_D)),
  beta: deg(brightAngle(1, transitionNM(4, 2) * 1e-9, HG_D)),
  second: deg(brightAngle(2, transitionNM(3, 2) * 1e-9, HG_D)),
  level: deg(brightAngle(1, photonNM(-levelEV(3)) * 1e-9, HG_D)),
};

// q-debroglie-v: the accelerating voltage quadrupled
const DB = electronLambdaV(400) / electronLambdaV(100);

// q-generator-double: rotation rate doubled, same coil, field and resistor
const genP = (omega) => acPowerAvg(generatorPeak({ N: 1, B: 1, A: 1, omega }), 1);
const GD = genP(2) / genP(1);

// q-selector: 200 V across 5.0 mm, inside a solenoid of 2000 turns/m carrying 2.0 A
const SEL_B = solenoidB(2000, 2);
const SEL = {
  right: selectorSpeed(eFromDrop(200, 0.005), SEL_B),
  volts: selectorSpeed(200, SEL_B),
  mm: selectorSpeed(eFromDrop(200, 5), SEL_B),
  product: eFromDrop(200, 0.005) * SEL_B,
};

// q-xray-cutoff: a 25 kV X-ray tube
const XR = {
  right: HC_EV_NM / accelerate(-E_CHARGE, 25000, M_E).eV,
  debroglie: electronLambdaV(25000) / 1e-9,
  ev: photonNM(25),
  half: photonNM(25000 / 2),
};

// q-photo-stopping: 250 nm on sodium
const PS_PHI = metal('sodium').phi;
const PS = { right: kMax(freqOf(250), PS_PHI), photon: photonEV(250), sum: photonEV(250) + PS_PHI };

// blanks-ev-bridge: an electron through 150 V, and a photon with the same energy
const EVB = { K: accelerate(-E_CHARGE, 150, M_E).eV, lamE: electronLambdaV(150) * 1e12, lamP: photonNM(150) };

// ---------------------------------------------------------------- generated workouts

/** Proton from rest through V (volts), then perpendicular into B (tesla); radius in cm. */
function massSpecItem({ V, B }) {
  const { K: KE, v } = accelerate(E_CHARGE, -V, M_P);
  const r = cyclotronRadius(M_P, v, E_CHARGE, B);
  return {
    prompt: `A proton ($m = 1.673 \\times 10^{-27}\\ \\text{kg}$, $q = 1.602 \\times 10^{-19}\\ \\text{C}$) starts from rest and is accelerated through a potential difference of $${V}\\ \\text{V}$. It then enters a uniform magnetic field $B = ${fx(B, 2)}\\ \\text{T}$ moving perpendicular to it. What is the radius of its circular path, **in cm**?`,
    answer: num(r * 100),
    hints: [
      'Two units, two steps: the electric unit gives the speed (energy conservation), the magnetic unit turns the speed into a radius.',
      'First $\\tfrac12 mv^2 = qV$, so $v = \\sqrt{2qV/m}$. Then $qvB = mv^2/r$, so $r = mv/(qB)$.',
      `$v = ${sci(v, 3)}$ m/s; $r = (1.673 \\times 10^{-27})v/((1.602 \\times 10^{-19})(${fx(B, 2)}))$ in m, times 100 for cm.`,
    ],
    solution: [
      `**Electric unit: the speed.** The proton loses potential energy $qV$ and gains the same kinetic energy: $K = (1.602 \\times 10^{-19})(${V}) = ${sci(KE, 4)}\\ \\text{J}$.`,
      `$v = \\sqrt{\\dfrac{2K}{m}} = \\sqrt{\\dfrac{2(${sci(KE, 4)})}{1.673 \\times 10^{-27}}} = ${sci(v, 4)}\\ \\text{m/s}$.`,
      `**Magnetic unit: the radius.** The magnetic force is the centripetal force: $qvB = \\dfrac{mv^2}{r}$, so $r = \\dfrac{mv}{qB} = \\dfrac{(1.673 \\times 10^{-27})(${sci(v, 4)})}{(1.602 \\times 10^{-19})(${fx(B, 2)})} = ${sci(r, 4)}\\ \\text{m} = ${sig(r * 100, 4)}\\ \\text{cm}$.`,
      `Check: the field does no work (the force is perpendicular to the velocity), so the speed from the first step holds all the way around; $r = \\tfrac1B\\sqrt{2mV/q}$ gives the same $${sig(r * 100, 4)}\\ \\text{cm}$.`,
    ],
    data: { V, B },
  };
}

/** Parallel-plate capacitor (area A in cm², gap d in mm) charged from empty to emf (V) through a resistor R (MΩ). */
function plateRcItem({ A, d, emf, R }) {
  const C = plateC(A * 1e-4, d * 1e-3);
  const { battery, stored, heat } = rcEnergy(C, emf);
  const T = tau(R * 1e6, C);
  return {
    prompt: `An air-filled parallel-plate capacitor has plates of area $${A}\\ \\text{cm}^2$, $${fx(d, 1)}\\ \\text{mm}$ apart. Starting uncharged, it is charged through a $${R}\\ \\text{M}\\Omega$ resistor by a $${emf}\\ \\text{V}$ battery until the current stops. How much energy is converted to heat in the resistor, **in nJ**? ($\\varepsilon_0 = 8.85 \\times 10^{-12}\\ \\text{C}^2/(\\text{N}\\cdot\\text{m}^2)$.)`,
    answer: num(heat * 1e9),
    hints: [
      'Electric unit first: the geometry gives $C = \\varepsilon_0 A/d$ (convert cm² and mm to SI).',
      'Circuit unit next: the battery moves charge $Q = C\\mathcal{E}$ through the full emf, doing work $Q\\mathcal{E}$; the capacitor ends up storing $\\tfrac12 C\\mathcal{E}^2$. The rest became heat.',
      `$C = ${sci(C, 3)}$ F; heat $= C\\mathcal{E}^2 - \\tfrac12 C\\mathcal{E}^2 = \\tfrac12 C\\mathcal{E}^2$; multiply by $10^9$ for nJ.`,
    ],
    solution: [
      `**Capacitance.** $C = \\dfrac{\\varepsilon_0 A}{d} = \\dfrac{(8.85 \\times 10^{-12})(${sci(A * 1e-4, 3)})}{${sci(d * 1e-3, 3)}} = ${sci(C, 4)}\\ \\text{F}$.`,
      `**Battery's work.** Final charge $Q = C\\mathcal{E}$, all pushed through the full emf: $W = Q\\mathcal{E} = C\\mathcal{E}^2 = ${sci(battery, 4)}\\ \\text{J}$.`,
      `**Stored.** $U = \\tfrac12 C\\mathcal{E}^2 = ${sci(stored, 4)}\\ \\text{J}$: exactly half.`,
      `**Heat.** $W - U = ${sci(heat, 4)}\\ \\text{J} = ${sig(heat * 1e9, 4)}\\ \\text{nJ}$, the other half.`,
      `The resistance sets only how fast this happens ($\\tau = RC = ${sci(T, 3)}\\ \\text{s}$), not how much heat: a smaller $R$ gives a larger current for a shorter time and the same $\\int I^2R\\,dt$.`,
    ],
    data: { A, d, emf, R },
  };
}

/** Hydrogen line n → 2 through a grating of `lines` per mm, first order on a screen L (m) away; position in cm. */
function hydrogenGratingItem({ n, lines, L }) {
  const dE = levelEV(n) - levelEV(2);
  const nm = transitionNM(n, 2);
  const d = gratingSpacing(lines);
  const th = brightAngle(1, nm * 1e-9, d);
  const y = L * Math.tan(th);
  return {
    prompt: `Hydrogen atoms drop from $n = ${n}$ to $n = 2$ ($E_n = -13.6\\ \\text{eV}/n^2$, $hc = ${fx(HC_EV_NM, 0)}\\ \\text{eV}\\cdot\\text{nm}$). The light falls at normal incidence on a grating with $${lines}$ lines per millimeter, and a screen stands $${fx(L, 2)}\\ \\text{m}$ beyond it. How far from the central maximum is the first-order line on the screen, **in cm**?`,
    answer: num(y * 100),
    hints: [
      'Modern unit first: the photon carries the energy difference of the two levels, $\\Delta E = E_n - E_2$, and $\\lambda = hc/\\Delta E$.',
      'Optics next: $d = (1\\ \\text{mm})/N$, $d\\sin\\theta = m\\lambda$ with $m = 1$, then $y = L\\tan\\theta$ (the angle is too large for the small-angle shortcut).',
      `$\\lambda = ${sig(nm, 4)}$ nm, $d = ${sci(d, 4)}$ m; $\\theta = \\arcsin(\\lambda/d)$, then $y = ${fx(L, 2)}\\tan\\theta$.`,
    ],
    solution: [
      `**Photon energy.** $\\Delta E = -\\dfrac{13.6}{${n * n}} - \\left(-\\dfrac{13.6}{4}\\right) = ${sig(dE, 4)}\\ \\text{eV}$.`,
      `**Wavelength.** $\\lambda = \\dfrac{hc}{\\Delta E} = \\dfrac{${fx(HC_EV_NM, 0)}}{${sig(dE, 4)}} = ${sig(nm, 4)}\\ \\text{nm}$.`,
      `**Grating.** $d = \\dfrac{10^{-3}\\ \\text{m}}{${lines}} = ${sci(d, 4)}\\ \\text{m}$; $\\sin\\theta = \\dfrac{\\lambda}{d} = \\dfrac{${sci(nm * 1e-9, 4)}}{${sci(d, 4)}} = ${fx(Math.sin(th), 4)}$, so $\\theta = ${fx(deg(th), 2)}^\\circ$.`,
      `**Screen.** $y = L\\tan\\theta = (${fx(L, 2)}\\ \\text{m})\\tan ${fx(deg(th), 2)}^\\circ = ${sig(y, 4)}\\ \\text{m} = ${sig(y * 100, 4)}\\ \\text{cm}$.`,
      `**Check.** The small-angle form $y \\approx L\\lambda/d = ${sig((L * nm * 1e-9 / d) * 100, 4)}\\ \\text{cm}$ would be off by $${sig(Math.abs(y - (L * nm * 1e-9) / d) / y * 100, 2)}\\,\\%$ at this angle, which is why $\\tan\\theta$ is used.`,
    ],
    data: { n, lines, L },
  };
}

/** Electron from rest through V (volts), diffracted by crystal planes of spacing d (nm) used as a grating; angle in degrees. */
function electronCrystalItem({ V, d }) {
  const lam = electronLambdaV(V);
  const p = Math.sqrt(2 * M_E * E_CHARGE * V);
  const th = brightAngle(1, lam, d * 1e-9);
  return {
    prompt: `An electron ($m = 9.109 \\times 10^{-31}\\ \\text{kg}$) starts from rest and is accelerated through $${V}\\ \\text{V}$. It strikes a crystal whose surface rows of atoms are $${fx(d, 3)}\\ \\text{nm}$ apart and act as a reflection grating, $d\\sin\\theta = m\\lambda$. At what angle is the first-order maximum, **in degrees**? ($h = 6.626 \\times 10^{-34}\\ \\text{J}\\cdot\\text{s}$.)`,
    answer: num(deg(th), 0.01),
    hints: [
      'Electric unit: $K = eV$. Mechanics: $p = \\sqrt{2mK}$. Quantum: $\\lambda = h/p$.',
      'Optics: the atom rows play the part of grating lines, so $\\sin\\theta = \\lambda/d$ for $m = 1$.',
      `$\\lambda = ${sig(lam * 1e9, 4)}$ nm; $\\theta = \\arcsin(\\lambda/${fx(d, 3)}\\ \\text{nm})$.`,
    ],
    solution: [
      `**Kinetic energy.** $K = eV = (1.602 \\times 10^{-19})(${V}) = ${sci(E_CHARGE * V, 4)}\\ \\text{J}$.`,
      `**Momentum.** $p = \\sqrt{2mK} = \\sqrt{2(9.109 \\times 10^{-31})(${sci(E_CHARGE * V, 4)})} = ${sci(p, 4)}\\ \\text{kg}\\cdot\\text{m/s}$.`,
      `**de Broglie wavelength.** $\\lambda = \\dfrac{h}{p} = \\dfrac{6.626 \\times 10^{-34}}{${sci(p, 4)}} = ${sci(lam, 4)}\\ \\text{m} = ${sig(lam * 1e9, 4)}\\ \\text{nm}$.`,
      `**Diffraction.** $\\sin\\theta = \\dfrac{\\lambda}{d} = \\dfrac{${sig(lam * 1e9, 4)}}{${fx(d, 3)}} = ${fx(Math.sin(th), 4)}$, so $\\theta = ${fx(deg(th), 2)}^\\circ$.`,
      'Check: $\\lambda < d$, so $\\sin\\theta < 1$ and a first-order maximum exists. This is the Davisson–Germer experiment: electrons diffract exactly like light with the de Broglie wavelength.',
    ],
    data: { V, d },
  };
}

/** Coil of N turns, area A (cm²), in B (T), spun at f (Hz), driving a resistor R (Ω); average power in W. */
function generatorItem({ N, A, B, f, R }) {
  const omega = 2 * Math.PI * f;
  const emf0 = generatorPeak({ N, B, A: A * 1e-4, omega });
  const I0 = emf0 / R;
  const P = acPowerAvg(emf0, R);
  return {
    prompt: `A generator coil of $${N}$ turns, each of area $${A}\\ \\text{cm}^2$, spins at $${f}\\ \\text{Hz}$ in a uniform magnetic field of $${fx(B, 2)}\\ \\text{T}$. Its terminals are connected to a $${R}\\ \\Omega$ resistor (ignore the coil's own resistance). What is the average power delivered to the resistor, **in W**?`,
    answer: num(P),
    hints: [
      'Induction unit: the flux is $NBA\\cos\\omega t$, so Faraday\'s law gives $\\mathcal{E} = NBA\\omega\\sin\\omega t$ with peak $\\mathcal{E}_0 = NBA\\omega$ and $\\omega = 2\\pi f$.',
      'Circuit unit: $P = \\mathcal{E}^2/R$ at each instant; the average of $\\sin^2$ over a cycle is $\\tfrac12$.',
      `$\\omega = ${sig(omega, 4)}$ rad/s, $A = ${sci(A * 1e-4, 3)}$ m²; $\\mathcal{E}_0 = NBA\\omega$, then $P = \\mathcal{E}_0^2/(2R)$.`,
    ],
    solution: [
      `**Angular speed.** $\\omega = 2\\pi f = 2\\pi(${f}) = ${sig(omega, 4)}\\ \\text{rad/s}$.`,
      `**Peak emf.** $\\mathcal{E}_0 = NBA\\omega = (${N})(${fx(B, 2)})(${sci(A * 1e-4, 3)})(${sig(omega, 4)}) = ${sig(emf0, 4)}\\ \\text{V}$.`,
      `**Peak current.** $I_0 = \\mathcal{E}_0/R = ${sig(emf0, 4)}/${R} = ${sig(I0, 4)}\\ \\text{A}$.`,
      `**Average power.** $P = \\dfrac{\\mathcal{E}_0^2}{2R} = \\dfrac{(${sig(emf0, 4)})^2}{2(${R})} = ${sig(P, 4)}\\ \\text{W}$ (that is, $\\tfrac12 I_0\\mathcal{E}_0$). Whatever spins the coil must supply this power against the magnetic torque on the induced current.`,
    ],
    data: { N, A, B, f, R },
  };
}

/** Capacitor (V volts over d cm) inside a solenoid (n turns/m, I amps): accelerating voltage (kV) for a proton to pass straight. */
function selectorItem({ V, d, n, I }) {
  const E = eFromDrop(V, d / 100);
  const B = solenoidB(n, I);
  const v = selectorSpeed(E, B);
  const Vacc = voltageForSpeed(M_P, E_CHARGE, v);
  return {
    prompt: `A parallel-plate capacitor with $${V}\\ \\text{V}$ across a $${fx(d, 1)}\\ \\text{cm}$ gap sits inside a long solenoid of $${n}$ turns per meter carrying $${fx(I, 1)}\\ \\text{A}$; the solenoid's field is perpendicular to the capacitor's field. Protons, accelerated from rest through a voltage $V_\\text{acc}$, enter moving perpendicular to both fields. What $V_\\text{acc}$ lets them pass straight through, **in kV**? ($\\mu_0 = 4\\pi \\times 10^{-7}\\ \\text{T}\\cdot\\text{m/A}$, $m_p = 1.673 \\times 10^{-27}\\ \\text{kg}$.)`,
    answer: num(Vacc / 1e3),
    hints: [
      'Each field comes from its own unit: $E = V/d$ between the plates, $B = \\mu_0 nI$ inside the solenoid.',
      'Straight through means $qE = qvB$, so $v = E/B$. Then energy: $eV_\\text{acc} = \\tfrac12 m v^2$.',
      `$E = ${sci(E, 3)}$ V/m, $B = ${sci(B, 3)}$ T, $v = E/B$; then $V_\\text{acc} = m_pv^2/(2e)$.`,
    ],
    solution: [
      `**Electric field.** $E = \\dfrac{V}{d} = \\dfrac{${V}}{${fx(d / 100, 3)}} = ${sci(E, 4)}\\ \\text{V/m}$.`,
      `**Magnetic field.** $B = \\mu_0 nI = (4\\pi \\times 10^{-7})(${n})(${fx(I, 1)}) = ${sci(B, 4)}\\ \\text{T}$.`,
      `**Selected speed.** The forces $qE$ and $qvB$ balance: $v = \\dfrac{E}{B} = ${sci(v, 4)}\\ \\text{m/s}$ (the charge cancels, so the same speed works for any ion).`,
      `**Accelerating voltage.** $eV_\\text{acc} = \\tfrac12 m v^2 \\Rightarrow V_\\text{acc} = \\dfrac{mv^2}{2e} = \\dfrac{(1.673 \\times 10^{-27})(${sci(v, 4)})^2}{2(1.602 \\times 10^{-19})} = ${sci(Vacc, 4)}\\ \\text{V} = ${sig(Vacc / 1e3, 4)}\\ \\text{kV}$.`,
      `**Check.** $v/c = ${sig((v / 2.998e8) * 100, 2)}\\,\\%$, so the non-relativistic energy is fine; protons slower than $v$ are pushed one way by the electric force, faster ones the other way by the magnetic force.`,
    ],
    data: { V, d, n, I },
  };
}

/** Light of `nm` on a metal (work function from model/quantum.js); the fastest photoelectron circles in B (mT); radius in mm. */
function photoCircleItem({ nm, metalId, B }) {
  const m = metal(metalId);
  const Eph = photonEV(nm);
  const K = kMax(freqOf(nm), m.phi);
  const v = electronSpeed(K);
  const r = cyclotronRadius(M_E, v, E_CHARGE, B * 1e-3);
  return {
    prompt: `Light of wavelength $${nm}\\ \\text{nm}$ falls on ${m.name.toLowerCase()} (work function $${fx(m.phi, 2)}\\ \\text{eV}$). The fastest photoelectrons leave moving perpendicular to a uniform magnetic field of $${fx(B, 1)}\\ \\text{mT}$. What is the radius of their circular path, **in mm**? ($hc = ${fx(HC_EV_NM, 0)}\\ \\text{eV}\\cdot\\text{nm}$, $m_e = 9.109 \\times 10^{-31}\\ \\text{kg}$.)`,
    answer: num(r * 1e3),
    hints: [
      'Quantum unit: $K_\\text{max} = hc/\\lambda - \\phi$, in eV; convert to joules with $1\\ \\text{eV} = 1.602 \\times 10^{-19}\\ \\text{J}$.',
      'Then $v = \\sqrt{2K/m_e}$ and, from the magnetic unit, $r = m_e v/(eB)$.',
      `$K_\\text{max} = ${sig(K, 3)}$ eV $= ${sci(K * E_CHARGE, 3)}$ J; $v = \\sqrt{2K/m_e}$, then $r = m_ev/(e \\cdot ${sci(B * 1e-3, 2)}\\ \\text{T})$.`,
    ],
    solution: [
      `**Photon energy.** $E = \\dfrac{hc}{\\lambda} = \\dfrac{${fx(HC_EV_NM, 0)}}{${nm}} = ${sig(Eph, 4)}\\ \\text{eV}$.`,
      `**Photoelectric effect.** $K_\\text{max} = E - \\phi = ${sig(Eph, 4)} - ${fx(m.phi, 2)} = ${sig(K, 4)}\\ \\text{eV} = ${sci(K * E_CHARGE, 4)}\\ \\text{J}$.`,
      `**Speed.** $v = \\sqrt{\\dfrac{2K}{m_e}} = ${sci(v, 4)}\\ \\text{m/s}$ (well below $c$, so the classical formula is fine).`,
      `**Circle.** The magnetic force is the centripetal force, $evB = m_ev^2/r$: $r = \\dfrac{m_e v}{eB} = \\dfrac{(9.109 \\times 10^{-31})(${sci(v, 4)})}{(1.602 \\times 10^{-19})(${sci(B * 1e-3, 2)})} = ${sci(r, 4)}\\ \\text{m} = ${sig(r * 1e3, 4)}\\ \\text{mm}$.`,
      '**Check.** Millimeters for eV electrons in mT fields is typical; slower photoelectrons (not the fastest) move on smaller circles.',
    ],
    data: { nm, metalId, B },
  };
}

export default {
  id: 'cumulative',
  title: 'Cumulative: problems across units',
  guide: [
    '#### What the exam asks\n- Problems that run through two or three units: a voltage gives a charge its speed and a magnetic field bends it; a capacitor\'s geometry sets $C$ and a circuit charges it; an atom emits a photon and a grating spreads it; an accelerated electron diffracts; a spinning coil drives a resistor.\n- The physics in each step is a standard one-unit result. What is tested is choosing the link quantity that carries the answer of one step into the next.',
    '#### The link quantities\n| Link | From | To |\n| --- | --- | --- |\n| kinetic energy $K = q\\lvert\\Delta V\\rvert$ | potential difference | speed $v = \\sqrt{2K/m}$, momentum $p = \\sqrt{2mK}$ |\n| speed $v$ | energy, or $v = E/B$ in crossed fields | radius $r = mv/(\\lvert q\\rvert B)$, magnetic force $\\lvert q\\rvert vB$ |\n| momentum $p$ | $\\sqrt{2mK}$ | de Broglie wavelength $\\lambda = h/p$, radius $r = p/(\\lvert q\\rvert B)$ |\n| photon energy $E = hc/\\lambda$ | atomic levels $\\Delta E$, or a work function | wavelength for interference and gratings $d\\sin\\theta = m\\lambda$ |\n| capacitance $C = \\varepsilon_0 A/d$ | plate geometry | charge $Q = CV$, energy $\\tfrac12 CV^2$, time constant $RC$ |\n| emf $\\mathcal{E}_0 = NBA\\omega$ | Faraday\'s law | current $\\mathcal{E}/R$, power $\\mathcal{E}_0^2/(2R)$ |',
    '#### Templates\n**Charge through $V$, then into $B$.** $qV = \\tfrac12 mv^2$; $r = mv/(qB)$. Combined: $r = \\dfrac{1}{B}\\sqrt{\\dfrac{2mV}{q}}$, so $r \\propto \\sqrt{V}$ and $r \\propto \\sqrt{m}$.\n\n**Electron through $V$, then a wave.** $\\lambda = \\dfrac{h}{\\sqrt{2meV}}$; then use $\\lambda$ exactly as you would for light.\n\n**Atom to grating.** $\\Delta E = 13.6\\left(\\tfrac{1}{n_f^2} - \\tfrac{1}{n_i^2}\\right)\\ \\text{eV}$, $\\lambda = hc/\\Delta E$ with $hc \\approx 1240\\ \\text{eV}\\cdot\\text{nm}$, $\\sin\\theta = m\\lambda/d$, $y = L\\tan\\theta$.\n\n**Energy bookkeeping.** Charging from empty: the battery supplies $C\\mathcal{E}^2$, the capacitor keeps half, the resistor heats with the other half, whatever $R$ is.',
    '#### Traps\n- Keep electron-volts and joules apart: $1\\ \\text{eV} = 1.602 \\times 10^{-19}\\ \\text{J}$. Convert before $\\sqrt{2K/m}$, not after.\n- A magnetic field never changes a particle\'s speed or kinetic energy; only an electric field does.\n- The photon\'s energy is the difference of two levels, not the energy of one level.\n- An electron and a photon with the same energy have very different wavelengths: $\\lambda_e = h/\\sqrt{2mK}$, $\\lambda_\\text{photon} = hc/E$.\n- Squares hide in the links: $r \\propto \\sqrt{V}$, $\\lambda \\propto 1/\\sqrt{V}$, $P \\propto \\mathcal{E}^2 \\propto \\omega^2$.',
  ],
  items: [
    quick(
      'q-radius-voltage',
      'more voltage, wider circle',
      'Protons accelerated from rest through a voltage $V$ enter a uniform magnetic field and move on a circle of radius $r$. The voltage is quadrupled; the field is unchanged. What is the new radius?',
      [
        { label: `$${sig(RV, 2)}\\,r$`, why: `Right: $K = eV$ grows 4 times, so $v = \\sqrt{2eV/m}$ grows $\\sqrt 4 = 2$ times, and $r = mv/(eB)$ follows $v$: $${sig(RV, 2)}\\,r$.` },
        { label: `$${sig(RV * RV, 2)}\\,r$`, why: 'This makes the radius proportional to $V$. The radius is proportional to the speed, and the speed only to $\\sqrt{V}$.' },
        { label: '$r$', why: 'It is the period $2\\pi m/(eB)$ that does not depend on the speed; the radius does.' },
        { label: `$${sig(1 / RV, 2)}\\,r$`, why: 'A faster proton needs a larger radius for the same magnetic force to bend it ($qvB = mv^2/r$ gives $r \\propto v$).' },
      ],
      'Chain it: $V \\to K \\to v \\to r$, and track the factor through each link.',
      [
        'Two links: the electric unit sets the speed ($eV = \\tfrac12 mv^2$), the magnetic unit turns speed into radius ($evB = mv^2/r$, so $r = mv/(eB)$).',
        `$K = eV$ is multiplied by 4. $v = \\sqrt{2K/m}$ is multiplied by $\\sqrt 4 = 2$. $r = mv/(eB)$ is multiplied by 2: the new radius is $${sig(RV, 2)}\\,r$.`,
        'Check in one formula: $r = \\dfrac{1}{B}\\sqrt{\\dfrac{2mV}{e}} \\propto \\sqrt{V}$.',
      ],
    ),
    quick(
      'q-energy-in-b',
      'energy in a magnetic field',
      'A proton is accelerated from rest through $500\\ \\text{V}$, then enters a uniform magnetic field perpendicular to its velocity. After it has gone half way around its circle, what is its kinetic energy?',
      [
        { label: `$${sig(EB, 3)}\\ \\text{eV}$`, why: `Right: the electric field gave it $eV = ${sig(EB, 3)}\\ \\text{eV}$. The magnetic force is always perpendicular to the velocity, so it does no work.` },
        { label: '$0$', why: 'The magnetic force turns the proton but never slows it: force perpendicular to velocity does no work.' },
        { label: `$${sig(2 * EB, 3)}\\ \\text{eV}$`, why: 'Only the electric field changed its energy. The magnetic field adds none, however long the proton circles.' },
        { label: 'It depends on the field strength', why: 'The field strength sets the radius $mv/(eB)$, not the speed: no magnetic field does work on a moving charge.' },
      ],
      'Which force does work: $q\\vec E$ or $q\\vec v \\times \\vec B$?',
      [
        `Electric unit: through $500\\ \\text{V}$ the proton gains $K = e\\,\\Delta V = ${sig(EB, 3)}\\ \\text{eV}$ (by the definition of the electron-volt).`,
        'Magnetic unit: $\\vec F = q\\vec v \\times \\vec B$ is always perpendicular to $\\vec v$, so its power $P = \\vec F \\cdot \\vec v = 0$: it does no work.',
        `So the speed and kinetic energy stay $${sig(EB, 3)}\\ \\text{eV}$ all the way around; $B$ only sets the radius.`,
      ],
    ),
    quick(
      'q-rc-split',
      'where the battery\'s energy goes',
      'An uncharged capacitor is connected through a resistor $R$ to a battery of emf $\\mathcal{E}$ and charges fully. What fraction of the energy the battery supplies ends up stored in the capacitor?',
      [
        { label: `$${sig(RS_FRAC, 2)}$, whatever the value of $R$`, why: `Right: the battery does work $Q\\mathcal{E} = C\\mathcal{E}^2$; the capacitor stores $\\tfrac12 C\\mathcal{E}^2$. The other half heats the resistor.` },
        { label: 'All of it, since an ideal capacitor loses no energy', why: 'The capacitor loses nothing, but the current through the resistor turns energy into heat while the capacitor charges.' },
        { label: `$${sig(1 - Math.exp(-1), 2)}$, the charged fraction after one time constant`, why: 'That is the fraction of the final charge reached at $t = RC$, not an energy fraction of the full charge.' },
        { label: 'Less than half, and less still for a larger $R$', why: 'A larger $R$ means a smaller current for a longer time; the heat $\\int I^2R\\,dt$ comes out the same, $\\tfrac12 C\\mathcal{E}^2$.' },
      ],
      'Compare the battery\'s work $Q\\mathcal{E}$ with the stored energy $\\tfrac12 Q\\mathcal{E}$.',
      [
        'Battery: it pushes the final charge $Q = C\\mathcal{E}$ through its full emf, so it does work $W = Q\\mathcal{E} = C\\mathcal{E}^2$.',
        'Capacitor: it stores $U = \\tfrac12 C\\mathcal{E}^2$, only half, because the early charge went on at low voltage (the average voltage while charging is $\\mathcal{E}/2$).',
        `Fraction stored: $U/W = ${sig(RS_FRAC, 2)}$; the other half is heat in the resistor, for any $R$ (a larger $R$ just spreads the same heat over a longer time).`,
      ],
    ),
    quick(
      'q-halpha-grating',
      'a hydrogen line through a grating',
      'Light from hydrogen atoms dropping from $n = 3$ to $n = 2$ ($E_n = -13.6\\ \\text{eV}/n^2$) falls on a grating with $600$ lines per millimeter. At what angle is the first-order line?',
      [
        { label: `$${fx(HG.right, 1)}^\\circ$`, why: `Right: $\\Delta E = 13.6(\\tfrac14 - \\tfrac19) = 1.89\\ \\text{eV}$, $\\lambda = ${sig(transitionNM(3, 2), 3)}\\ \\text{nm}$; $d = 1.667\\ \\mu\\text{m}$, so $\\sin\\theta = \\lambda/d$.` },
        { label: `$${fx(HG.beta, 1)}^\\circ$`, why: `That is the $n = 4 \\to 2$ line ($${sig(transitionNM(4, 2), 3)}\\ \\text{nm}$). From $n = 3$ the drop is smaller and the wavelength longer.` },
        { label: `$${fx(HG.second, 1)}^\\circ$`, why: 'That is the second order ($m = 2$); the first order has $\\sin\\theta = \\lambda/d$.' },
        { label: `$${fx(HG.level, 1)}^\\circ$`, why: 'This uses the energy of the $n = 3$ level alone ($1.51\\ \\text{eV}$). The photon carries the difference between the two levels.' },
      ],
      'Levels → photon energy → wavelength → $d\\sin\\theta = m\\lambda$.',
      [
        'Atomic unit: the photon carries the gap between the two levels.',
        `$\\Delta E = E_3 - E_2 = -1.51 - (-3.40) = 1.89\\ \\text{eV}$, so $\\lambda = hc/\\Delta E = 1240/1.89 = ${sig(transitionNM(3, 2), 3)}\\ \\text{nm}$.`,
        `Optics unit: $d = 10^{-3}\\ \\text{m}/600 = 1.667 \\times 10^{-6}\\ \\text{m}$, and first order means $d\\sin\\theta = \\lambda$: $\\sin\\theta = \\lambda/d = ${fx(Math.sin((HG.right * Math.PI) / 180), 3)}$, $\\theta = ${fx(HG.right, 1)}^\\circ$.`,
        'Check: red light bends more than blue on a grating, and $\\sin\\theta < 1$, so the first order exists.',
      ],
    ),
    quick(
      'q-debroglie-v',
      'an electron\'s wavelength and its voltage',
      'An electron accelerated from rest through a voltage $V$ has de Broglie wavelength $\\lambda$. If the voltage is quadrupled, what is its new wavelength?',
      [
        { label: `$${sig(DB, 2)}\\,\\lambda$`, why: `Right: $K = eV$ grows 4 times, $p = \\sqrt{2mK}$ grows 2 times, and $\\lambda = h/p$ shrinks to $${sig(DB, 2)}\\,\\lambda$.` },
        { label: `$${sig(DB * DB, 2)}\\,\\lambda$`, why: 'This divides by the energy factor. The wavelength goes as $1/p$, and $p$ only as $\\sqrt{K}$.' },
        { label: `$${sig(1 / DB, 2)}\\,\\lambda$`, why: 'A faster electron has a larger momentum, so a shorter wavelength, not a longer one.' },
        { label: '$\\lambda$', why: 'The wavelength depends on the momentum, which the voltage sets: $\\lambda = h/\\sqrt{2meV}$.' },
      ],
      'Chain it: $V \\to K \\to p \\to \\lambda$.',
      [
        'Chain: $K = eV$ (electric), $p = \\sqrt{2mK}$ (mechanics), $\\lambda = h/p$ (de Broglie).',
        `Together $\\lambda = \\dfrac{h}{\\sqrt{2meV}} \\propto \\dfrac{1}{\\sqrt V}$, so quadrupling $V$ multiplies $\\lambda$ by $1/\\sqrt 4 = ${sig(DB, 2)}$.`,
      ],
    ),
    quick(
      'q-generator-double',
      'a generator spun faster',
      'A generator coil drives a resistor. The coil is spun twice as fast; the field, the coil and the resistor stay the same. By what factor does the average power in the resistor change?',
      [
        { label: `$\\times ${sig(GD, 2)}$`, why: `Right: the peak emf $NBA\\omega$ doubles, and the power $\\mathcal{E}_0^2/(2R)$ goes as its square: $\\times ${sig(GD, 2)}$.` },
        { label: `$\\times ${sig(Math.sqrt(GD), 2)}$`, why: 'The emf doubles, but the power in a resistor goes as the emf squared.' },
        { label: '$\\times 1$', why: 'The emf is not fixed by $B$ and $A$ alone: Faraday\'s law gives the rate of change of flux, which doubles when the coil turns twice as fast.' },
        { label: `$\\times ${sig(1 / Math.sqrt(GD), 2)}$`, why: 'Faster rotation changes the flux faster, which raises the emf and the power.' },
      ],
      'Induction gives $\\mathcal{E}_0 = NBA\\omega$; the circuit gives $P = \\mathcal{E}_0^2/(2R)$.',
      [
        'Induction unit: the flux $NBA\\cos\\omega t$ changes twice as fast, so the peak emf $\\mathcal{E}_0 = NBA\\omega$ doubles.',
        `Circuit unit: $P_\\text{avg} = \\mathcal{E}_0^2/(2R)$ goes as the emf squared, so it is multiplied by $2^2 = ${sig(GD, 2)}$.`,
        `Check (energy): the agent turning the coil must supply ${sig(GD, 2)} times the power, because the magnetic torque on the larger current opposes the rotation.`,
      ],
    ),
    quick(
      'q-selector',
      'a capacitor and a solenoid as a velocity selector',
      'A parallel-plate capacitor with $200\\ \\text{V}$ across a $5.0\\ \\text{mm}$ gap sits inside a long solenoid of $2000$ turns per meter carrying $2.0\\ \\text{A}$, with the two fields perpendicular. What speed do charged particles moving perpendicular to both fields need to pass straight through?',
      [
        { label: `$${sci(SEL.right, 3)}\\ \\text{m/s}$`, why: `Right: $E = V/d = 4.0 \\times 10^4\\ \\text{V/m}$, $B = \\mu_0 nI = ${sci(SEL_B, 3)}\\ \\text{T}$, and $qE = qvB$ gives $v = E/B$.` },
        { label: `$${sci(SEL.volts, 3)}\\ \\text{m/s}$`, why: 'This divides the voltage by $B$. The force needs the field $E = V/d$, not the voltage.' },
        { label: `$${sci(SEL.mm, 3)}\\ \\text{m/s}$`, why: 'The gap must be in meters: $5.0\\ \\text{mm} = 0.0050\\ \\text{m}$.' },
        { label: `$${sci(SEL.product, 3)}\\ \\text{m/s}$`, why: 'Balancing $qE = qvB$ gives $v = E/B$, not $EB$ (which is not even a speed).' },
      ],
      'Find each field from its own unit, then balance the forces.',
      [
        'Electric unit: uniform field between plates, $E = V/d = 200\\ \\text{V}/0.0050\\ \\text{m} = 4.0 \\times 10^4\\ \\text{V/m}$.',
        `Magnetic unit: inside a long solenoid $B = \\mu_0 nI = (4\\pi \\times 10^{-7})(2000)(2.0) = ${sci(SEL_B, 3)}\\ \\text{T}$.`,
        `Straight through means zero net force: $qE = qvB$, so $v = E/B = ${sci(SEL.right, 3)}\\ \\text{m/s}$, for any charge and mass (the $q$ cancels).`,
      ],
    ),
    quick(
      'q-xray-cutoff',
      'the shortest X-ray from a tube',
      'Electrons accelerated from rest through $25\\ \\text{kV}$ hit a metal target. An electron that stops in a single collision emits one photon. What is the shortest wavelength in the X-ray spectrum?',
      [
        { label: `$${sig(XR.right, 3)}\\ \\text{nm}$`, why: `Right: the whole kinetic energy $eV = 25\\ \\text{keV}$ goes into one photon: $\\lambda = hc/(eV) = ${fx(HC_EV_NM, 0)}/25000\\ \\text{nm}$.` },
        { label: `$${sig(XR.debroglie, 3)}\\ \\text{nm}$`, why: 'That is the electron\'s own de Broglie wavelength $h/\\sqrt{2meV}$. The photon of the same energy obeys $\\lambda = hc/E$.' },
        { label: `$${sig(XR.ev, 3)}\\ \\text{nm}$`, why: 'This treats the energy as $25\\ \\text{eV}$. Through $25\\ \\text{kV}$ the electron gains $25\\,000\\ \\text{eV}$.' },
        { label: `$${sig(XR.half, 3)}\\ \\text{nm}$`, why: 'The kinetic energy is $eV$, not $\\tfrac12 eV$; the $\\tfrac12$ belongs in $\\tfrac12 mv^2$.' },
      ],
      'Electric unit: $K = eV$ in eV. Quantum unit: $\\lambda = hc/E$.',
      [
        'Electric unit: $K = e(25\\ \\text{kV}) = 25\\,000\\ \\text{eV}$.',
        'Quantum unit: the shortest wavelength is the most energetic photon, which takes all of $K$ in one go; a photon obeys $\\lambda = hc/E$.',
        `$\\lambda_\\text{min} = \\dfrac{hc}{K} = \\dfrac{${fx(HC_EV_NM, 0)}\\ \\text{eV}\\cdot\\text{nm}}{25\\,000\\ \\text{eV}} = ${sig(XR.right, 3)}\\ \\text{nm}$.`,
        'Check: a few hundredths of a nm is squarely X-ray, as expected for keV photons.',
      ],
    ),
    quick(
      'q-photo-stopping',
      'stopping the fastest photoelectrons',
      `Light of wavelength $250\\ \\text{nm}$ falls on sodium (work function $${fx(PS_PHI, 2)}\\ \\text{eV}$). What reverse voltage between the sodium and a collector just stops every photoelectron?`,
      [
        { label: `$${sig(PS.right, 3)}\\ \\text{V}$`, why: `Right: $K_\\text{max} = hc/\\lambda - \\phi = ${sig(PS.photon, 3)} - ${fx(PS_PHI, 2)} = ${sig(PS.right, 3)}\\ \\text{eV}$, and $eV_s = K_\\text{max}$.` },
        { label: `$${sig(PS.photon, 3)}\\ \\text{V}$`, why: 'That is the whole photon energy. The electron spends the work function getting out of the metal first.' },
        { label: `$${sig(PS.sum, 3)}\\ \\text{V}$`, why: 'The work function is subtracted, not added: it is the energy the electron loses on the way out.' },
        { label: `$${fx(PS_PHI, 2)}\\ \\text{V}$`, why: 'The work function sets the threshold; the stopping voltage measures the energy left over.' },
      ],
      'Quantum: $K_\\text{max} = hc/\\lambda - \\phi$. Electric: a charge $e$ climbing a potential difference $V_s$ loses $eV_s$.',
      [
        `Quantum unit: photon energy $E = ${fx(HC_EV_NM, 0)}/250 = ${sig(PS.photon, 3)}\\ \\text{eV}$, above $\\phi$, so electrons come out.`,
        `The fastest lose only the work function: $K_\\text{max} = ${sig(PS.photon, 3)} - ${fx(PS_PHI, 2)} = ${sig(PS.right, 3)}\\ \\text{eV}$.`,
        `Electric unit: climbing a potential difference $V_s$ costs $eV_s$, so all are stopped when $eV_s = K_\\text{max}$: $V_s = ${sig(PS.right, 3)}\\ \\text{V}$.`,
      ],
    ),
    {
      id: 'blanks-ev-bridge',
      kind: 'blanks',
      title: 'Fill in: the electron-volt as a bridge',
      prompt: 'An electron is accelerated from rest through $150\\ \\text{V}$. A photon has the same energy. Fill in each value ($hc = 1240\\ \\text{eV}\\cdot\\text{nm}$, $h = 6.626 \\times 10^{-34}\\ \\text{J}\\cdot\\text{s}$, $m_e = 9.109 \\times 10^{-31}\\ \\text{kg}$).',
      lines: [
        [{ tex: `K_\\text{electron} = \\blank{k}\\ \\text{eV} \\qquad \\lambda_\\text{electron} = \\dfrac{h}{\\sqrt{2m_eK}} = \\blank{le}\\ \\text{pm}`, blanks: { k: { answer: num(EVB.K, 0.01) }, le: { answer: num(EVB.lamE) } } }],
        [{ tex: `\\lambda_\\text{photon} = \\dfrac{hc}{E} = \\blank{lp}\\ \\text{nm}`, blanks: { lp: { answer: num(EVB.lamP) } } }],
        ['\\text{The photon\'s wavelength is}', { id: 'cmp', chips: ['\\text{longer}', '\\text{shorter}', '\\text{the same}'], answer: '\\text{longer}' }, '\\text{than the electron\'s.}'],
      ],
      solution: [
        `Energy: $K = e\\,\\Delta V$, which is $${sig(EVB.K, 3)}\\ \\text{eV}$ by the definition of the electron-volt ($${sci(EVB.K * E_CHARGE, 4)}\\ \\text{J}$).`,
        `Electron (massive): $p = \\sqrt{2m_eK}$ with $K$ in joules, $= \\sqrt{2(9.109 \\times 10^{-31})(${sci(EVB.K * E_CHARGE, 4)})} = ${sci(Math.sqrt(2 * M_E * EVB.K * E_CHARGE), 4)}\\ \\text{kg}\\cdot\\text{m/s}$, so $\\lambda = h/p = ${sci(EVB.lamE * 1e-12, 4)}\\ \\text{m} = ${sig(EVB.lamE, 4)}\\ \\text{pm}$, about an atom's size.`,
        `Photon: $\\lambda = hc/E = 1240/${sig(EVB.K, 3)} = ${sig(EVB.lamP, 3)}\\ \\text{nm}$, about ${Math.round(EVB.lamP / (EVB.lamE / 1000))} times longer: at the same energy a massless photon has far less momentum ($p = E/c$) than the electron.`,
      ],
    },
    {
      id: 'wo-mass-spec',
      kind: 'workout',
      title: 'Problem: accelerate, then bend',
      ...massSpecItem({ V: 2000, B: 0.25 }),
      rubric: [
        'Energy conservation $K = qV$ in joules (1 point).',
        'Speed from $v = \\sqrt{2K/m}$ (1 point).',
        'Centripetal condition $qvB = mv^2/r$ solved for $r$ (2 points).',
        'Radius evaluated and converted to cm (1 point).',
      ],
      generate(rand) {
        return massSpecItem({ V: rand.int(5, 50) * 100, B: rand.int(10, 60) * 0.01 });
      },
    },
    {
      id: 'wo-plate-rc',
      kind: 'workout',
      title: 'Problem: a capacitor\'s energy and a resistor\'s heat',
      ...plateRcItem({ A: 200, d: 1, emf: 100, R: 2 }),
      rubric: [
        '$C = \\varepsilon_0 A/d$ in SI units (1 point).',
        'Battery work $Q\\mathcal{E} = C\\mathcal{E}^2$ (1 point).',
        'Stored energy $\\tfrac12 C\\mathcal{E}^2$ (1 point).',
        'Heat as the difference, in nJ (1 point), with the note that $R$ does not change it (1 point).',
      ],
      generate(rand) {
        return plateRcItem({ A: rand.int(2, 8) * 50, d: rand.int(1, 6) * 0.5, emf: rand.int(2, 12) * 25, R: rand.int(1, 9) });
      },
    },
    {
      id: 'wo-hydrogen-grating',
      kind: 'workout',
      title: 'Problem: a hydrogen line on a screen',
      ...hydrogenGratingItem({ n: 3, lines: 600, L: 1.5 }),
      rubric: [
        'Photon energy as the difference of the two levels (1 point).',
        '$\\lambda = hc/\\Delta E$ (1 point).',
        'Grating spacing from lines per mm and $\\sin\\theta = \\lambda/d$ (2 points).',
        '$y = L\\tan\\theta$ (not the small-angle form), in cm (1 point).',
      ],
      generate(rand) {
        return hydrogenGratingItem({ n: rand.int(3, 6), lines: rand.pick([300, 400, 500, 600]), L: rand.int(4, 10) * 0.25 });
      },
    },
    {
      id: 'wo-electron-crystal',
      kind: 'workout',
      title: 'Problem: electrons diffracted by a crystal',
      ...electronCrystalItem({ V: 54, d: 0.215 }),
      rubric: [
        '$K = eV$ in joules (1 point).',
        '$p = \\sqrt{2mK}$ (1 point).',
        '$\\lambda = h/p$ (1 point).',
        '$d\\sin\\theta = \\lambda$ solved for $\\theta$ in degrees (2 points).',
      ],
      generate(rand) {
        const d = rand.pick([0.2, 0.215, 0.25, 0.3]);
        for (;;) {
          const V = rand.int(40, 150);
          if (electronLambdaV(V) / (d * 1e-9) < 0.95) return electronCrystalItem({ V, d });
        }
      },
    },
    {
      id: 'wo-generator',
      kind: 'workout',
      title: 'Problem: a generator lighting a resistor',
      ...generatorItem({ N: 100, A: 50, B: 0.2, f: 60, R: 20 }),
      rubric: [
        '$\\omega = 2\\pi f$ (1 point).',
        'Peak emf $NBA\\omega$ with the area in m² (2 points).',
        'Average power $\\mathcal{E}_0^2/(2R)$, with the $\\tfrac12$ from averaging $\\sin^2$ (2 points).',
      ],
      generate(rand) {
        return generatorItem({ N: rand.int(2, 20) * 10, A: rand.int(2, 20) * 10, B: rand.int(5, 40) * 0.01, f: rand.pick([50, 60]), R: rand.int(2, 20) * 5 });
      },
    },
    {
      id: 'wo-selector-accel',
      kind: 'workout',
      title: 'Problem: tuning protons for crossed fields',
      ...selectorItem({ V: 100, d: 1, n: 1000, I: 4 }),
      rubric: [
        '$E = V/d$ with $d$ in meters (1 point).',
        '$B = \\mu_0 nI$ (1 point).',
        '$v = E/B$ from balancing the forces (1 point).',
        '$V_\\text{acc} = mv^2/(2e)$ from energy conservation, in kV (2 points).',
      ],
      generate(rand) {
        for (;;) {
          const p = { V: rand.int(2, 20) * 25, d: rand.int(2, 8) * 0.5, n: rand.int(5, 30) * 100, I: rand.int(4, 20) * 0.5 };
          const it = selectorItem(p);
          if (it.answer.value >= 1 && it.answer.value <= 500) return it;
        }
      },
    },
    {
      id: 'wo-photoelectron-circle',
      kind: 'workout',
      title: 'Problem: a photoelectron in a magnetic field',
      ...photoCircleItem({ nm: 250, metalId: 'sodium', B: 1 }),
      rubric: [
        'Photon energy $hc/\\lambda$ (1 point).',
        '$K_\\text{max} = E - \\phi$, converted to joules (1 point).',
        '$v = \\sqrt{2K/m_e}$ (1 point).',
        '$r = m_e v/(eB)$ with $B$ in tesla, in mm (2 points).',
      ],
      generate(rand) {
        for (;;) {
          const nm = rand.int(15, 35) * 10;
          const metalId = rand.pick(['sodium', 'calcium']);
          if (kMax(freqOf(nm), metal(metalId).phi) > 0.5) return photoCircleItem({ nm, metalId, B: rand.int(5, 30) * 0.1 });
        }
      },
    },
    {
      id: 'wo-derive-mass',
      kind: 'workout',
      title: 'Derivation: the mass spectrometer',
      prompt: 'An ion of charge $q$ and mass $m$ starts from rest, is accelerated through a potential difference $V$, and then enters a uniform magnetic field $B$ perpendicular to its velocity, where it moves on a circle of radius $r$. Derive $m = \\dfrac{qB^2r^2}{2V}$, and explain why the ion keeps the speed it had on entering the field.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'Write one equation from each unit: energy conservation in the electric field, Newton\'s second law for circular motion in the magnetic field.',
        'Show the magnetic force does no work (look at its direction relative to $\\vec v$), so the speed is constant on the circle.',
        'Eliminate $v$: from the circle, $v = qBr/m$; put that into $qV = \\tfrac12 mv^2$.',
      ],
      solution: [
        '**Electric step.** Starting from rest, the ion loses potential energy $qV$ and gains the same kinetic energy: $qV = \\tfrac12 mv^2$.',
        '**Magnetic step.** In the field the force $q\\vec v \\times \\vec B$ is perpendicular to $\\vec v$, so it does no work: the speed stays $v$ and the force has the constant size $qvB$, the centripetal force of a uniform circle: $qvB = \\dfrac{mv^2}{r}$, so $v = \\dfrac{qBr}{m}$.',
        '**Eliminate $v$.** $qV = \\tfrac12 m\\left(\\dfrac{qBr}{m}\\right)^2 = \\dfrac{q^2B^2r^2}{2m}$.',
        '**Solve for $m$.** $m = \\dfrac{q^2B^2r^2}{2qV} = \\dfrac{qB^2r^2}{2V}$.',
        '**Check.** Equivalently $r = \\dfrac{1}{B}\\sqrt{\\dfrac{2mV}{q}}$: heavier ions (same $q$, $V$, $B$) land on larger circles, $r \\propto \\sqrt m$, which is how the instrument separates isotopes.',
      ],
      rubric: [
        'Energy conservation $qV = \\tfrac12 mv^2$ (2 points).',
        'Magnetic force as centripetal force, $qvB = mv^2/r$ (2 points).',
        'No work by the magnetic force, so the speed is constant, with the reason (2 points).',
        '$v$ eliminated and solved correctly for $m$ (2 points).',
      ],
    },
    {
      id: 'explain-chain',
      kind: 'explain',
      title: 'Explain it back',
      prompt: 'Explain how you set up a problem that runs through several units (for example an electron accelerated through a voltage whose wavelength you then use in a diffraction formula): how you find the link between the steps, which units and conversions to watch, and how you check the answer.',
      points: [
        'Split the problem into one-unit steps and name the quantity that carries each answer forward: kinetic energy, speed, momentum, photon energy or wavelength, capacitance, emf.',
        'Each link is a standard formula: $K = q\\lvert\\Delta V\\rvert$, $v = \\sqrt{2K/m}$, $p = \\sqrt{2mK}$, $\\lambda = h/p$ or $hc/E$, $r = mv/(qB)$, $\\mathcal{E}_0 = NBA\\omega$.',
        'Watch the units at the links: eV versus J, nm versus m, cm² versus m²; a magnetic field changes direction, never speed.',
        'Check with proportions and sizes: $r \\propto \\sqrt V$, $\\lambda \\propto 1/\\sqrt V$, $P \\propto \\omega^2$; an electron wavelength of an atom\'s size, a visible line between 400 and 700 nm.',
      ],
    },
  ],
};
