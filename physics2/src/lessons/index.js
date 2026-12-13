import { heroFrames } from './hero.js';
import { PhysView } from '../core/phys-view.js';

/**
 * Chapters in reading order: what the contents pages need, with the lesson module loaded only when its chapter
 * is opened (`load`). A lesson module exports default { id, quiz: [questions], render(root) }.
 * `group` clusters chapters in the sidebar; `quizIds` (the ids of the lesson's `quiz`) drive the progress counters.
 * tests/menu.test.js checks the ids and quiz ids against the lesson modules.
 */
export const chapters = [
  {
    id: 'overview',
    title: 'The big picture',
    group: 'Start here',
    blurb: 'A map of the whole semester: how charge, fields, circuits, magnetism, light and quanta connect.',
    quizIds: ['overview.b-source', 'overview.light', 'overview.induction-pick'],
    load: () => import('./overview.js'),
  },
  {
    id: 'charge',
    title: "Charge & Coulomb's law",
    group: 'Electric fields',
    blurb: 'Two kinds of charge, and the inverse-square force between them. Where the whole course starts.',
    quizIds: ['charge.triple-r', 'charge.third-law', 'charge.biggest-net'],
    load: () => import('./charge.js'),
  },
  {
    id: 'field',
    title: 'The electric field',
    group: 'Electric fields',
    blurb: 'The field as the force per coulomb at every point: point charges, superposition, field lines and charges flying through uniform fields.',
    quizIds: ['field.dipole-direction', 'field.triple-distance', 'field.zero-point', 'field.electron-plates'],
    load: () => import('./field.js'),
  },
  {
    id: 'gauss',
    title: "Gauss's law",
    group: 'Electric fields',
    blurb: 'Flux counts how much field pokes through a surface; the net flux out of any closed surface is the charge inside over epsilon zero.',
    quizIds: ['gauss.double-radius', 'gauss.zero-flux', 'gauss.conductor-charge', 'gauss.line-charge'],
    load: () => import('./gauss.js'),
  },
  {
    id: 'potential',
    title: 'Electric potential',
    group: 'Electric fields',
    blurb: 'Potential as a height map for charges: volts, equipotentials, E as the downhill slope, and energy conservation with qV.',
    quizIds: ['potential.dipole-midpoint', 'potential.electron-drift', 'potential.electron-1000v', 'potential.strongest-field'],
    load: () => import('./potential.js'),
  },
  {
    id: 'capacitance',
    title: 'Capacitors',
    group: 'Circuits',
    blurb: 'Two plates, equal and opposite charge: how much charge per volt, where the energy sits, and what dielectrics do.',
    quizIds: ['capacitance.double-v', 'capacitance.isolated-pull', 'capacitance.plate-c', 'capacitance.most-charge'],
    load: () => import('./capacitance.js'),
  },
  {
    id: 'current',
    title: 'Current & resistance',
    group: 'Circuits',
    blurb: 'What flows in a wire, how fast, what resists it, and where the energy goes.',
    quizIds: ['current.drift-direction', 'current.wire-factor', 'current.bulb-r', 'current.highest-v'],
    load: () => import('./current.js'),
  },
  {
    id: 'dc-circuits',
    title: 'DC circuits',
    group: 'Circuits',
    blurb: 'Series and parallel, Kirchhoff\u2019s two rules, and the bulb-brightness questions every exam asks.',
    quizIds: ['dc-circuits.brightest', 'dc-circuits.close-switch', 'dc-circuits.i3', 'dc-circuits.meters'],
    load: () => import('./dc-circuits.js'),
  },
  {
    id: 'rc',
    title: 'RC circuits',
    group: 'Circuits',
    blurb: 'A resistor and a capacitor together: exponential charging, the time constant RC, and the t = 0 and long-time shortcuts.',
    quizIds: ['rc.tau', 'rc.t0', 'rc.two-tau', 'rc.no-current'],
    load: () => import('./rc.js'),
  },
  {
    id: 'magnetic-force',
    title: 'Magnetic force',
    group: 'Magnetism',
    blurb: 'A magnetic field pushes sideways on moving charges and currents: circles, helices, and motors.',
    quizIds: ['magnetic-force.electron-dir', 'magnetic-force.radius-double-v', 'magnetic-force.period-double-v', 'magnetic-force.no-work'],
    load: () => import('./magnetic-force.js'),
  },
  {
    id: 'magnetic-sources',
    title: 'Where magnetic fields come from',
    group: 'Magnetism',
    blurb: 'Currents make magnetic fields: circles around a wire, a dipole from a loop, a uniform field inside a solenoid.',
    quizIds: ['magnetic-sources.twice-distance', 'magnetic-sources.wire-dir', 'magnetic-sources.parallel', 'magnetic-sources.stretch'],
    load: () => import('./magnetic-sources.js'),
  },
  {
    id: 'induction',
    title: 'Induction',
    group: 'Magnetism',
    blurb: 'A changing magnetic flux makes an emf: Faraday and Lenz, generators, and transformers.',
    quizIds: ['induction.gen-peak', 'induction.lenz-dir', 'induction.bar-emf', 'induction.magnet-still'],
    load: () => import('./induction.js'),
  },
  {
    id: 'inductance',
    title: 'Inductance & oscillations',
    group: 'Magnetism',
    blurb: 'Inductors resist changes in current: electrical inertia, RL rise times, and LC circuits that ring like springs.',
    quizIds: ['inductance.lc-quad-c', 'inductance.rl-instant', 'inductance.lc-zero-charge', 'inductance.analogy-L'],
    load: () => import('./inductance.js'),
  },
  {
    id: 'em-waves',
    title: 'Electromagnetic waves',
    group: 'Light & optics',
    blurb: "Maxwell's four equations predict waves of E and B that travel at c: light, radio and X-rays are all the same thing.",
    quizIds: ['em-waves.b-direction', 'em-waves.frequency', 'em-waves.malus', 'em-waves.three-polarizers'],
    load: () => import('./em-waves.js'),
  },
  {
    id: 'rays',
    title: 'Reflection, refraction & lenses',
    group: 'Light & optics',
    blurb: "Light as rays: Snell's law, total internal reflection, and the thin-lens equation with its sign conventions.",
    quizIds: ['rays.critical-water', 'rays.glass-to-water', 'rays.wrong-ray', 'rays.inside-f'],
    load: () => import('./rays.js'),
  },
  {
    id: 'interference',
    title: 'Interference',
    group: 'Light & optics',
    blurb: 'Two waves add crest by crest: path differences of whole wavelengths give bright fringes, half wavelengths give dark ones.',
    quizIds: ['interference.longer-lambda', 'interference.spacing', 'interference.dark-point', 'interference.thin-soap'],
    load: () => import('./interference.js'),
  },
  {
    id: 'diffraction',
    title: 'Diffraction',
    group: 'Light & optics',
    blurb: 'Waves spread through openings; the single-slit pattern, gratings, and why every lens has a resolution limit.',
    quizIds: ['diffraction.trap', 'diffraction.central-width', 'diffraction.narrower', 'diffraction.missing-order'],
    load: () => import('./diffraction.js'),
  },
  {
    id: 'photons',
    title: 'Photons',
    group: 'Quantum & nuclear',
    blurb: 'Light comes in packets of energy hf: blackbody glow, the photoelectric effect, and why brighter is not the same as bluer.',
    quizIds: ['photons.brighter-red', 'photons.kemax', 'photons.stopping-intensity', 'photons.which-lamps'],
    load: () => import('./photons.js'),
  },
  {
    id: 'atoms',
    title: 'Atoms & matter waves',
    group: 'Quantum & nuclear',
    blurb: 'Why atoms emit sharp spectral lines, the Bohr model of hydrogen, and the wavelength of an electron.',
    quizIds: ['atoms.balmer-red', 'atoms.ionize-n2', 'atoms.debroglie-mass', 'atoms.shortest-lambda'],
    load: () => import('./atoms.js'),
  },
  {
    id: 'nuclear',
    title: 'Nuclear physics',
    group: 'Quantum & nuclear',
    blurb: 'What holds the nucleus together, why fusion and fission both release energy, and how radioactive decay works.',
    quizIds: ['nuclear.alpha-daughter', 'nuclear.three-half-lives', 'nuclear.why-energy', 'nuclear.beta-daughter'],
    load: () => import('./nuclear.js'),
  },
  {
    id: 'equations',
    title: 'Equation sheet in words',
    group: 'Reference',
    blurb: 'Every major equation of the course, what it relates, how it scales, its units, and where it is explained.',
    quizIds: ['equations.gauss', 'equations.faraday', 'equations.e-vs-v', 'equations.wire-scale'],
    load: () => import('./equations.js'),
  },
];

/** Looping figure on the home page. */
export const hero = () => ({ title: 'Charges, field lines and equipotentials', frames: heroFrames(), View: PhysView, view: { height: 380 } });

/** "How to read the diagrams": the color meanings used in every figure (styles.css, "physics figures"). */
const arrow = (c) => `<span class="lg-arrow" style="--c: var(${c})"></span>`;
export const legend = [
  { sym: '<span class="lg-charge ph-pos">+</span> <span class="lg-charge ph-neg">\u2212</span>', text: 'positive charge (red) and negative charge (blue)' },
  { sym: arrow('--t3'), text: 'electric field <b>E</b>: field lines and field vectors' },
  { sym: arrow('--t1'), text: 'magnetic field <b>B</b>; \u00d7 into the page, \u2022 out of the page' },
  { sym: arrow('--ink-strong'), text: 'force <b>F</b>' },
  { sym: arrow('--t4'), text: 'velocity <b>v</b>' },
  { sym: arrow('--t2'), text: 'current <b>I</b> (conventional: the way + charge would flow)' },
  { sym: arrow('--yellow'), text: 'light rays and photons' },
  { sym: '<span class="legend-line" style="background: none; border-top: 2px dashed var(--faint); height: 0"></span>', text: 'equipotential (a line of constant voltage)' },
];
