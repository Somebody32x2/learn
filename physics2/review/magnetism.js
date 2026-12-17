/**
 * Final review, section `magnetism` · Magnetic force, sources of magnetic field, induction and inductance. Every number
 * comes from physics2/model/magnetism.js (or the review's _lib.js); physics2/tests/review.test.js re-derives each key.
 *
 * Items, in section order:
 *   q-rhr … q-rl-tau          thirteen quick questions (every option explained)
 *   blanks-scaling            how fields and radii scale
 *   wo-cyclotron     radius of a charged particle's circle (generated)
 *   wo-wires         force between parallel wires (generated)
 *   wo-sliding-bar   current and drag on a sliding bar (generated)
 *   wo-coil          average emf in a coil when the field changes (generated)
 *   wo-generator     peak emf of a rotating coil (generated)
 *   wo-rl            current in an RL circuit partway through rising
 *   wo-solenoid      derivation: the field inside a solenoid from Ampère's law
 *   explain-lenz     Faraday's and Lenz's laws
 */
import { E_CHARGE, M_PROTON, lorentz, cyclotronRadius, cyclotronPeriod, wireB, loopCenterB, solenoidB, parallelForcePerLength, flux, slidingBar, transformer, inducedSense, inductorEnergy, rlTau, rlCurrent, lcFrequency, generatorPeak } from '../model/magnetism.js';
import { fx, sig, sci, num, quick, rad, faradayEmf } from './_lib.js';

// q-rhr: proton along +x, B along +y
const RHR = lorentz(1, [1, 0, 0], [0, 1, 0]); // [0, 0, +1]
const RHR_DIR = RHR[2] > 0 ? '+z' : '-z';
// q-radius-scale: speed doubled
const RS = { r: cyclotronRadius(1, 2, 1, 1) / cyclotronRadius(1, 1, 1, 1), T: cyclotronPeriod(1, 1, 1) / cyclotronPeriod(1, 1, 1) };
// q-wire-b: 10 A at 5.0 cm
const WB = wireB(10, 0.05);
// q-flux: 0.50 T, 0.020 m^2, normal at 60 degrees
const FL = flux(0.5, 0.02, rad(60));
// q-transformer: 120 V, 200 primary turns, 50 secondary
const TR = transformer(120, 200, 50, 2);
// q-inductor-energy: 0.20 H at 3.0 A
const IE = inductorEnergy(0.2, 3);
// q-lc: C doubled
const LC = lcFrequency(1, 2) / lcFrequency(1, 1);
// q-lenz: flux out of the page growing
const LZ = inducedSense(+1) === 'cw' ? 'clockwise' : 'counterclockwise';
// q-rl-tau: 50 mH, 10 Ω
const RLT = rlTau(0.05, 10);
// blanks-scaling
const SC = { wire: wireB(1, 2) / wireB(1, 1), loop: loopCenterB(1, 2) / loopCenterB(1, 1), sol: solenoidB(2, 1) / solenoidB(1, 1), r: cyclotronRadius(1, 1, 1, 2) / cyclotronRadius(1, 1, 1, 1) };

// ---------------------------------------------------------------- generated workouts

/** A proton accelerated through dV (V) enters a uniform B (T) at right angles: radius (cm). */
function cyclotronItem({ dV, B }) {
  const v = Math.sqrt((2 * E_CHARGE * dV) / M_PROTON);
  const r = cyclotronRadius(M_PROTON, v, E_CHARGE, B);
  return {
    prompt: `A proton ($m = 1.673 \\times 10^{-27}\\ \\text{kg}$) is accelerated from rest through $${dV}\\ \\text{V}$, then enters a uniform magnetic field of $${fx(B, 2)}\\ \\text{T}$ moving perpendicular to it. What is the radius of its circle, **in cm**?`,
    answer: num(r * 100),
    hints: [
      'Two stages: the electric field speeds the proton up, then the magnetic field bends it. You need the speed before you can find the radius.',
      'Speed from energy conservation: $\\tfrac12 mv^2 = e\\,\\Delta V$.',
      'In the field the magnetic force is the centripetal force: $evB = mv^2/r$, so $r = mv/(eB)$; convert meters to cm.',
    ],
    solution: [
      '**Picture.** Stage 1: the accelerating voltage turns electric potential energy into kinetic energy. Stage 2: in the magnetic field the force is perpendicular to $\\vec v$, so the speed stays the same and the proton moves on a circle.',
      `**Speed.** $\\tfrac12 mv^2 = e\\,\\Delta V$, so $v = \\sqrt{\\dfrac{2e\\Delta V}{m}} = \\sqrt{\\dfrac{2(1.602 \\times 10^{-19}\\ \\text{C})(${dV}\\ \\text{V})}{1.673 \\times 10^{-27}\\ \\text{kg}}} = ${sci(v, 4)}\\ \\text{m/s}$.`,
      '**Radius law.** The magnetic force supplies the centripetal force: $evB = \\dfrac{mv^2}{r}$, so $r = \\dfrac{mv}{eB}$.',
      `**Substitute.** $r = \\dfrac{(1.673 \\times 10^{-27}\\ \\text{kg})(${sci(v, 4)}\\ \\text{m/s})}{(1.602 \\times 10^{-19}\\ \\text{C})(${fx(B, 2)}\\ \\text{T})} = ${sci(r, 4)}\\ \\text{m} \\approx ${sig(r * 100, 3)}\\ \\text{cm}$.`,
      `**Check.** Combining the two steps, $r = \\dfrac{1}{B}\\sqrt{\\dfrac{2m\\Delta V}{e}}$, which gives the same number; $v \\ll c$ (about ${sig((v / 3e8) * 100, 2)}% of $c$), so the non-relativistic energy is fine.`,
    ],
    data: { dV, B },
  };
}

/** Two long parallel wires I1, I2 (A), d (cm) apart: force on 1 m of either (μN/m... asked per meter in μN). */
function wiresItem({ I1, I2, d, same }) {
  const F = parallelForcePerLength(I1, I2, d / 100);
  const B1 = wireB(I1, d / 100);
  return {
    prompt: `Two long parallel wires $${d}\\ \\text{cm}$ apart carry $${I1}\\ \\text{A}$ and $${I2}\\ \\text{A}$ in ${same ? 'the same direction' : 'opposite directions'}. What force acts on each meter of either wire, **in μN** (enter the magnitude)? Do the wires attract or repel?`,
    answer: num(F * 1e6),
    hints: [
      'Each wire sits in the field of the other. Start with the field of wire 1 at the position of wire 2.',
      `$B_1 = \\mu_0 I_1/(2\\pi d)$ with $d = ${fx(d / 100, 2)}$ m, perpendicular to wire 2.`,
      'Then the force on a length $\\ell$ of wire 2 is $I_2\\ell B_1$, so $F/\\ell = I_2B_1$; convert N to μN. For the direction: parallel currents attract, antiparallel repel.',
    ],
    solution: [
      '**Picture.** Wire 1\'s field circles it, so at wire 2 it is perpendicular to wire 2; wire 2\'s current then feels $\\vec F = I_2\\vec\\ell \\times \\vec B_1$, directed along the line joining the wires. By Newton\'s third law wire 1 feels the same size of force.',
      `**Field of wire 1 at wire 2.** $B_1 = \\dfrac{\\mu_0 I_1}{2\\pi d} = \\dfrac{(4\\pi \\times 10^{-7}\\ \\text{T·m/A})(${I1}\\ \\text{A})}{2\\pi(${fx(d / 100, 2)}\\ \\text{m})} = ${sci(B1, 4)}\\ \\text{T}$.`,
      `**Force per meter.** $F/\\ell = I_2B_1 = (${I2}\\ \\text{A})(${sci(B1, 4)}\\ \\text{T}) = ${sci(F, 4)}\\ \\text{N/m} \\approx ${sig(F * 1e6, 3)}\\ \\mu\\text{N}$ per meter.`,
      `**Direction.** Grip rule and $I\\vec\\ell\\times\\vec B$: ${same ? 'currents in the same direction pull together, so the wires **attract**' : 'opposite currents push apart, so the wires **repel**'}.`,
      `**Check.** $F/\\ell = \\dfrac{\\mu_0 I_1I_2}{2\\pi d} = \\dfrac{(2\\times10^{-7})(${I1})(${I2})}{${fx(d / 100, 2)}}$ N/m gives the same; it is symmetric in $I_1$ and $I_2$, as Newton's third law requires.`,
    ],
    data: { I1, I2, d, same },
  };
}

/** Sliding bar: B (T), L (m), v (m/s), R (Ω); current (mA). */
function barItem({ B, L, v, R }) {
  const s = slidingBar({ B, L, v, R });
  return {
    prompt: `A metal bar of length $${fx(L, 2)}\\ \\text{m}$ slides at $${v}\\ \\text{m/s}$ along two rails joined by a $${R}\\ \\Omega$ resistor, in a uniform $${fx(B, 2)}\\ \\text{T}$ field perpendicular to the rails' plane. What current flows, **in mA**?`,
    answer: num(s.I * 1e3),
    hints: [
      'The bar, rails and resistor make a loop whose area grows as the bar moves. What emf does that changing flux give?',
      'Motional emf: $\\mathcal{E} = BLv$ (the area of the loop grows at $Lv$ per second).',
      'Then Ohm\'s law for the loop, $I = \\mathcal{E}/R$; multiply A by 1000 for mA.',
    ],
    solution: [
      '**Picture.** The bar and rails close a circuit through the resistor. As the bar slides the enclosed area grows by $Lv$ each second, so the flux grows by $BLv$ each second: the bar acts as a battery.',
      `**Law.** Faraday's law (or $q\\vec v\\times\\vec B$ on the bar's charges) gives $\\mathcal{E} = BLv = (${fx(B, 2)}\\ \\text{T})(${fx(L, 2)}\\ \\text{m})(${v}\\ \\text{m/s}) = ${sig(s.emf, 4)}\\ \\text{V}$.`,
      `**Current.** $I = \\dfrac{\\mathcal{E}}{R} = \\dfrac{${sig(s.emf, 4)}\\ \\text{V}}{${R}\\ \\Omega} = ${sig(s.I, 4)}\\ \\text{A} \\approx ${sig(s.I * 1e3, 3)}\\ \\text{mA}$.`,
      `**Check.** The field pushes back on this current with $F = ILB = ${sci(s.F, 3)}\\ \\text{N}$, opposing the motion (Lenz). Keeping the bar moving takes power $Fv = ${sci(s.Pmech, 3)}\\ \\text{W}$, equal to the heat $I^2R = ${sci(s.Pheat, 3)}\\ \\text{W}$: energy is conserved.`,
    ],
    data: { B, L, v, R },
  };
}

/** N-turn coil of area A (cm^2) whose perpendicular field goes from B1 to B2 (T) in dt (ms): average emf (V). */
function coilItem({ N, A, B1, B2, dt }) {
  const dPhi = (B2 - B1) * (A * 1e-4);
  const emf = faradayEmf(N, dPhi, dt / 1e3);
  return {
    prompt: `A coil of $${N}$ turns, each of area $${A}\\ \\text{cm}^2$, sits with its plane perpendicular to a magnetic field. The field changes uniformly from $${fx(B1, 2)}\\ \\text{T}$ to $${fx(B2, 2)}\\ \\text{T}$ in $${dt}\\ \\text{ms}$. What is the magnitude of the average induced emf, **in V**?`,
    answer: num(emf),
    hints: [
      'The coil does not move; only $B$ changes. Faraday\'s law turns a changing flux into an emf.',
      'With the plane perpendicular to $\\vec B$, the normal is along $\\vec B$ and the flux through one turn is $\\Phi = BA$, with $A$ in m².',
      'Faraday: $|\\mathcal{E}| = N\\,|\\Delta\\Phi|/\\Delta t$, with $\\Delta t$ in seconds.',
    ],
    solution: [
      '**Picture.** The plane of the coil is perpendicular to $\\vec B$, so its normal is along $\\vec B$ ($\\theta = 0$) and the flux per turn is $\\Phi = BA$. Only $B$ changes, at a steady rate, so the emf is constant while it changes; all $N$ turns add.',
      `**Flux change.** $A = ${A}\\ \\text{cm}^2 = ${sci(A * 1e-4, 3)}\\ \\text{m}^2$, so $\\Delta\\Phi = \\Delta B\\,A = (${fx(B2, 2)} - ${fx(B1, 2)})\\ \\text{T} \\times ${sci(A * 1e-4, 3)}\\ \\text{m}^2 = ${sci(dPhi, 4)}\\ \\text{Wb}$ per turn.`,
      `**Faraday.** $|\\mathcal{E}| = N\\dfrac{|\\Delta\\Phi|}{\\Delta t} = ${N} \\times \\dfrac{${sci(Math.abs(dPhi), 4)}\\ \\text{Wb}}{${sci(dt / 1e3, 3)}\\ \\text{s}} \\approx ${sig(emf, 3)}\\ \\text{V}$.`,
      '**Check.** Units: Wb/s = T·m²/s = V. The emf depends on how fast the field changes, not on its size: the same change spread over twice the time would give half the emf.',
    ],
    data: { N, A, B1, B2, dt },
  };
}

/** Generator: N turns, area A (m^2), B (T), f (Hz): peak emf (V). */
function generatorItem({ N, A, B, f }) {
  const w = 2 * Math.PI * f;
  const E = generatorPeak({ N, B, A, omega: w });
  return {
    prompt: `A generator coil of $${N}$ turns, each of area $${fx(A, 3)}\\ \\text{m}^2$, spins at $${f}\\ \\text{Hz}$ in a uniform $${fx(B, 2)}\\ \\text{T}$ field. What is its peak emf, **in V**?`,
    answer: num(E),
    hints: [
      'As the coil turns, the angle between its normal and $\\vec B$ grows as $\\omega t$. Write the flux through one turn.',
      '$\\Phi = BA\\cos\\omega t$ per turn, so Faraday gives $\\mathcal{E} = NBA\\omega\\sin\\omega t$.',
      'The peak is $\\mathcal{E}_0 = NBA\\omega$, with $\\omega = 2\\pi f$ in rad/s.',
    ],
    solution: [
      '**Picture.** The coil turns at a steady rate, so the angle between its normal and $\\vec B$ is $\\theta = \\omega t$ and the flux per turn is $\\Phi = BA\\cos\\omega t$.',
      '**Law.** Faraday: $\\mathcal{E} = -N\\dfrac{d\\Phi}{dt} = NBA\\omega\\sin\\omega t$, whose peak is $\\mathcal{E}_0 = NBA\\omega$, reached when the coil is edge-on to the field (flux zero, changing fastest).',
      `**Angular frequency.** $\\omega = 2\\pi f = 2\\pi(${f}\\ \\text{Hz}) = ${sig(w, 4)}\\ \\text{rad/s}$.`,
      `**Substitute.** $\\mathcal{E}_0 = (${N})(${fx(B, 2)}\\ \\text{T})(${fx(A, 3)}\\ \\text{m}^2)(${sig(w, 4)}\\ \\text{rad/s}) \\approx ${sig(E, 3)}\\ \\text{V}$.`,
      '**Check.** Units: T·m²/s = Wb/s = V. Using $f$ instead of $\\omega$ (forgetting the $2\\pi$) is the usual slip; it would make the answer about 6 times too small.',
    ],
    data: { N, A, B, f },
  };
}

// wo-rl: 12 V, 6 Ω, 0.30 H, at t = 40 ms
const RL_IN = { emf: 12, R: 6, L: 0.3, t: 0.04 };
const RL_TAU = rlTau(RL_IN.L, RL_IN.R);
const RL_I = rlCurrent(RL_IN.emf, RL_IN.R, RL_IN.L, RL_IN.t);

export default {
  id: 'magnetism',
  title: 'Magnetism and induction',
  guide: [
    '#### What the exam asks\n- Magnetic force on moving charges and currents: direction by the right-hand rule, circles of radius $mv/(|q|B)$, velocity selectors and mass spectrometers, torque on loops.\n- Sources: the field of a long wire, a loop\'s center, a solenoid; forces between parallel wires; Ampère\'s law for symmetric currents.\n- Induction: flux, Faraday\'s law, Lenz\'s law for the direction, motional emf, generators and transformers.\n- Inductance: $\\mathcal{E} = -L\\,dI/dt$, energy $\\tfrac12 LI^2$, RL rise and decay, LC oscillations.',
    '#### Key equations (SI units)\n| Equation | Meaning | Units |\n| --- | --- | --- |\n| $\\vec F = q\\vec v \\times \\vec B$, $\\vec F = I\\vec L \\times \\vec B$ | magnetic force | N |\n| $r = \\dfrac{mv}{\\lvert q\\rvert B}$, $T = \\dfrac{2\\pi m}{\\lvert q\\rvert B}$ | circular motion | m, s |\n| $B = \\dfrac{\\mu_0 I}{2\\pi r}$, $B = \\dfrac{\\mu_0 I}{2R}$, $B = \\mu_0 nI$ | wire, loop center, solenoid | T |\n| $\\dfrac{F}{L} = \\dfrac{\\mu_0 I_1I_2}{2\\pi d}$ | parallel wires | N/m |\n| $\\Phi_B = BA\\cos\\theta$, $\\mathcal{E} = -N\\dfrac{d\\Phi_B}{dt}$ | Faraday | Wb, V |\n| $\\mathcal{E} = BLv$, $\\mathcal{E}_0 = NBA\\omega$ | motional, generator | V |\n| $\\dfrac{V_s}{V_p} = \\dfrac{N_s}{N_p}$ | transformer | — |\n| $U = \\tfrac12 LI^2$, $\\tau = L/R$, $\\omega = 1/\\sqrt{LC}$ | inductors | J, s, rad/s |\n\n$\\mu_0 = 4\\pi \\times 10^{-7}\\ \\text{T}\\cdot\\text{m/A}$.',
    '#### Templates\n**Direction.** Fingers along $\\vec v$ (or $I$), curl toward $\\vec B$, thumb gives $\\vec F$ for a positive charge; flip for a negative one.\n\n**Lenz.** Which way does the flux point, and is it growing or shrinking? The induced current makes a field that opposes the change; then the right-hand grip rule gives its sense.\n\n**Ampère.** Pick a loop along which $B$ is constant and tangent (circle around a wire, rectangle through a solenoid); $B\\cdot\\ell = \\mu_0 I_\\text{enc}$.',
    '#### Traps\n- Magnetic forces are perpendicular to $\\vec v$: they never change a particle\'s speed or kinetic energy.\n- The period of circular motion does not depend on speed.\n- Parallel currents attract (opposite to like charges).\n- A changing flux, not a large one, induces emf; a uniform field moving with the loop induces nothing.\n- An inductor resists changes in current: at a switch it acts like a gap, long after like a wire (opposite to a capacitor).',
  ],
  items: [
    quick('q-rhr', 'the right-hand rule', 'A proton moves along $+x$ through a magnetic field that points along $+y$. Which way is the magnetic force on it?', [
      { label: `$${RHR_DIR}$`, why: 'Right: $\\hat x \\times \\hat y = +\\hat z$, and the charge is positive.' },
      { label: '$-z$', why: 'That would be the force on an electron, or $\\hat y \\times \\hat x$: the order in $\\vec v \\times \\vec B$ matters.' },
      { label: '$+y$', why: 'The magnetic force is perpendicular to $\\vec B$, never along it.' },
      { label: '$-x$', why: 'A force along $-x$ would slow the proton down; the magnetic force is always perpendicular to $\\vec v$ and never changes its speed.' },
    ], '$\\vec F = q\\,\\vec v \\times \\vec B$.', [
      '$\\vec F = q\\,\\vec v \\times \\vec B$ is perpendicular to both $\\vec v$ ($+x$) and $\\vec B$ ($+y$), so it must lie along $\\pm z$.',
      `Right hand: fingers along $+x$, curl toward $+y$, thumb along $+z$; in components, $\\vec F = e\\,(v\\hat x) \\times (B\\hat y) = evB\\,(\\hat x\\times\\hat y) = evB\\,\\hat z$: toward $${RHR_DIR}$.`,
      'The proton is positive, so no flip; an electron would feel the force toward $-z$.',
    ]),
    quick('q-no-work', 'work by a magnetic force', 'A charged particle moves through a region with only a uniform magnetic field. What happens to its kinetic energy?', [
      { label: 'It stays constant', why: 'Right: the force is always perpendicular to the velocity, so it does no work; it only turns the particle.' },
      { label: 'It grows if the charge is positive', why: 'Sign changes the direction of the turn, not the speed.' },
      { label: 'It grows in proportion to $B$', why: 'A larger $B$ bends the path more tightly but still does no work.' },
      { label: 'It falls as the particle spirals inward', why: 'In a uniform field the circle keeps its radius; spirals need a loss mechanism or a changing field.' },
    ], 'What is $\\vec F \\cdot \\vec v$ for $\\vec F = q\\vec v \\times \\vec B$?', [
      'The rate at which a force does work is the power $P = \\vec F\\cdot\\vec v$.',
      'Here $\\vec F\\cdot\\vec v = q(\\vec v \\times \\vec B)\\cdot\\vec v = 0$, because a cross product is perpendicular to each of its factors. So the work is zero at every instant and the kinetic energy (and speed) stays constant; only the direction of motion changes.',
    ]),
    quick('q-radius-scale', 'faster in the same field', 'A charged particle circles in a uniform magnetic field. Its speed is doubled. What happens to the radius and the period?', [
      { label: `Radius $\\times ${sig(RS.r, 2)}$, period unchanged`, why: 'Right: $r = mv/(qB)$ grows with $v$, but $T = 2\\pi m/(qB)$ has no $v$: the longer path is covered faster.' },
      { label: 'Radius $\\times 2$, period $\\times 2$', why: 'The particle is also twice as fast, so the doubled circumference takes the same time.' },
      { label: 'Radius $\\times 4$, period unchanged', why: 'The radius is linear in $v$ (momentum), not in $v^2$.' },
      { label: 'Radius unchanged, period halved', why: 'A faster particle needs more force to turn at the same radius; $qvB$ grows only linearly while $mv^2/r$ grows as $v^2$.' },
    ], '$r = mv/(|q|B)$ and $T = 2\\pi r/v$.', [
      'The magnetic force is the centripetal force: $|q|vB = mv^2/r$, so $r = mv/(|q|B)$. With $m$, $q$, $B$ fixed, $r \\propto v$: doubling $v$ doubles $r$.',
      '$T = 2\\pi r/v = 2\\pi m/(|q|B)$: the $v$ cancels, so the period is unchanged. Twice the circumference at twice the speed takes the same time.',
    ]),
    quick('q-wire-b', 'field near a wire', 'A long straight wire carries $10\\ \\text{A}$. What is the magnetic field $5.0\\ \\text{cm}$ from it?', [
      { label: `$${sci(WB, 3)}\\ \\text{T}$`, why: `Right: $B = \\mu_0 I/(2\\pi r) = (2 \\times 10^{-7})(10)/0.050 = ${sci(WB, 3)}\\ \\text{T}$.` },
      { label: `$${sci(WB * 2 * Math.PI, 3)}\\ \\text{T}$`, why: 'This leaves out the $2\\pi$ in the denominator.' },
      { label: `$${sci(wireB(10, 5), 3)}\\ \\text{T}$`, why: 'The distance must be in meters, not centimeters.' },
      { label: `$${sci(WB / 0.05, 3)}\\ \\text{T}$`, why: 'The field of a long wire falls as $1/r$, not $1/r^2$.' },
    ], '$B = \\dfrac{\\mu_0 I}{2\\pi r}$, $\\mu_0 = 4\\pi \\times 10^{-7}$.', [
      'A long straight wire: Ampère\'s law on a circle of radius $r$ gives $B(2\\pi r) = \\mu_0 I$, so $B = \\dfrac{\\mu_0 I}{2\\pi r}$, with $r = 5.0\\ \\text{cm} = 0.050\\ \\text{m}$.',
      `$B = \\dfrac{(4\\pi \\times 10^{-7}\\ \\text{T·m/A})(10\\ \\text{A})}{2\\pi(0.050\\ \\text{m})} = ${sci(WB, 3)}\\ \\text{T}$, circling the wire (grip rule).`,
      `Check: that is $${sig(WB * 1e6, 2)}\\ \\mu\\text{T}$, close to Earth's field ($\\approx 50\\ \\mu\\text{T}$), a sensible size for 10 A at a few cm.`,
    ]),
    quick('q-parallel-wires', 'two currents', 'Two long parallel wires carry currents in the same direction. What do they do?', [
      { label: 'Attract each other', why: 'Right: each sits in the other\'s field, and $I\\vec L \\times \\vec B$ points toward the other wire.' },
      { label: 'Repel each other', why: 'Repulsion is for antiparallel currents; magnetism reverses the "likes repel" intuition from charges.' },
      { label: 'Exert no force: wires are neutral', why: 'Neutral wires feel no electric force, but moving charges in a magnetic field do feel a force.' },
      { label: 'Twist to become perpendicular', why: 'The forces are along the line joining them, with no torque for straight parallel wires.' },
    ], 'Find the field of one wire at the other, then $\\vec F = I\\vec L \\times \\vec B$.', [
      'Draw both wires vertical with current up, wire 1 on the left. Grip rule: wire 1\'s field at wire 2 (to its right) points into the page.',
      'Force on wire 2: $\\vec F = I_2\\vec L \\times \\vec B_1$, fingers up, curl into the page, thumb **left**: toward wire 1. By Newton\'s third law wire 1 is pulled toward wire 2.',
      'So parallel currents attract and antiparallel currents repel, with $F/L = \\mu_0I_1I_2/(2\\pi d)$: the opposite of the rule for like charges.',
    ]),
    quick('q-flux', 'flux through a tilted loop', 'A $0.50\\ \\text{T}$ field passes through a flat loop of area $0.020\\ \\text{m}^2$ whose normal makes $60^\\circ$ with the field. What is the flux?', [
      { label: `$${sci(FL, 3)}\\ \\text{Wb}$`, why: `Right: $\\Phi = BA\\cos 60^\\circ = (0.50)(0.020)(0.5) = ${sci(FL, 3)}\\ \\text{Wb}$.` },
      { label: `$${sci(0.5 * 0.02 * Math.sin(rad(60)), 3)}\\ \\text{Wb}$`, why: 'The angle is from the normal, so use $\\cos\\theta$.' },
      { label: `$${sci(0.5 * 0.02, 3)}\\ \\text{Wb}$`, why: 'That is the flux with the field along the normal.' },
      { label: '$0$', why: 'Zero flux needs the field in the loop\'s plane ($90^\\circ$ from the normal).' },
    ], '$\\Phi_B = BA\\cos\\theta$, $\\theta$ from the normal.', [
      'Flux counts the part of $\\vec B$ that goes **through** the loop, the component along the normal: $\\Phi_B = BA\\cos\\theta$ with $\\theta = 60^\\circ$ measured from the normal.',
      `$\\Phi_B = (0.50\\ \\text{T})(0.020\\ \\text{m}^2)\\cos 60^\\circ = (0.010\\ \\text{T·m}^2)(0.5) = ${sci(FL, 3)}\\ \\text{Wb}$.`,
      'Check: between the full $BA = 0.010$ Wb (field along the normal) and $0$ (field in the plane), as it should be.',
    ]),
    quick('q-lenz', 'Lenz\'s law', 'A loop lies in the plane of the page. A magnetic field pointing out of the page through it is growing. Seen from the front, which way does the induced current flow?', [
      { label: LZ, why: 'Right: the induced field must point into the page to oppose the growing outward flux, and a clockwise current makes an inward field inside the loop.' },
      { label: LZ === 'clockwise' ? 'counterclockwise' : 'clockwise', why: 'That current would add outward field, helping the change instead of opposing it.' },
      { label: 'No current: the field is perpendicular to the loop', why: 'Perpendicular is exactly when the flux is largest; it is changing, so there is an emf.' },
      { label: 'It alternates direction', why: 'The flux grows steadily one way, so the emf has one sign.' },
    ], 'The induced current opposes the change in flux.', [
      'Lenz: the induced current makes its own field to oppose the **change** in flux. The outward flux is growing, so the induced field inside the loop must point **into** the page.',
      `Grip rule: a current whose field points into the page inside the loop runs **${LZ}** as seen from the front.`,
      'Check: if the outward field were shrinking instead, the induced field would point out of the page to prop it up, and the current would reverse.',
    ]),
    quick('q-transformer', 'a step-down transformer', 'A transformer has $200$ turns on its primary and $50$ on its secondary. The primary is at $120\\ \\text{V}$ (AC) and carries $2.0\\ \\text{A}$. What are the secondary voltage and current?', [
      { label: `$${sig(TR.Vs, 3)}\\ \\text{V}$, $${sig(TR.Is, 3)}\\ \\text{A}$`, why: 'Right: $V_s = V_pN_s/N_p$, and power in equals power out, so the current goes up by the same factor.' },
      { label: `$${sig(TR.Vs, 3)}\\ \\text{V}$, $${sig(2 * 50 / 200, 3)}\\ \\text{A}$`, why: 'If voltage and current both dropped, power would vanish; an ideal transformer conserves power.' },
      { label: `$${sig(120 * 200 / 50, 3)}\\ \\text{V}$, $${sig(2 * 50 / 200, 3)}\\ \\text{A}$`, why: 'That is a step-up: fewer secondary turns means a lower voltage.' },
      { label: '$120\\ \\text{V}$, $2.0\\ \\text{A}$', why: 'The turns ratio changes both; each turn picks up the same emf.' },
    ], '$V_s/V_p = N_s/N_p$ and $V_pI_p = V_sI_s$.', [
      'Both coils share one changing flux in the core, so every turn has the same emf and each coil\'s voltage is proportional to its turns: $V_s/V_p = N_s/N_p$.',
      `$V_s = (120\\ \\text{V})\\dfrac{50}{200} = ${sig(TR.Vs, 3)}\\ \\text{V}$.`,
      `An ideal transformer loses no energy, so $V_pI_p = V_sI_s$: $I_s = I_p\\dfrac{N_p}{N_s} = (2.0\\ \\text{A})\\dfrac{200}{50} = ${sig(TR.Is, 3)}\\ \\text{A}$. Check: $240\\ \\text{W}$ on both sides.`,
    ]),
    quick('q-dc-transformer', 'a transformer on DC', 'A transformer\'s primary is connected to a steady $12\\ \\text{V}$ battery. What is the secondary voltage once the current has settled?', [
      { label: '$0$', why: 'Right: a steady current makes a steady flux, and only a changing flux induces an emf.' },
      { label: '$12\\ \\text{V}$ times the turns ratio', why: 'That holds for AC; with DC the flux stops changing.' },
      { label: '$12\\ \\text{V}$', why: 'The coils are not connected by wire; energy crosses only through a changing flux.' },
      { label: 'It oscillates at the battery\'s frequency', why: 'A battery has no frequency: it gives a constant voltage.' },
    ], 'Faraday\'s law needs $d\\Phi/dt \\ne 0$.', [
      'The secondary is not wired to the primary; its only drive is the emf $\\mathcal{E}_s = -N_s\\,d\\Phi/dt$ from the flux they share.',
      'A steady current makes a steady flux, so $d\\Phi/dt = 0$ and $\\mathcal{E}_s = 0$. Only the moment of connecting, while the current builds up, gives a brief pulse.',
    ]),
    quick('q-inductor-energy', 'energy in an inductor', 'A $0.20\\ \\text{H}$ inductor carries $3.0\\ \\text{A}$. How much energy is stored in its magnetic field?', [
      { label: `$${sig(IE, 3)}\\ \\text{J}$`, why: `Right: $U = \\tfrac12 LI^2 = \\tfrac12(0.20)(9.0) = ${sig(IE, 3)}\\ \\text{J}$.` },
      { label: `$${sig(2 * IE, 3)}\\ \\text{J}$`, why: 'This drops the factor $\\tfrac12$.' },
      { label: `$${sig(0.5 * 0.2 * 3, 3)}\\ \\text{J}$`, why: 'The current must be squared.' },
      { label: `$${sig(0.2 * 3, 3)}\\ \\text{J}$`, why: '$LI$ is the flux linkage (Wb), not the energy.' },
    ], '$U = \\tfrac12 LI^2$.', [
      'Building up the current against the back emf $L\\,dI/dt$ takes work $\\int L I\\,dI = \\tfrac12 LI^2$, stored in the magnetic field.',
      `$U = \\tfrac12(0.20\\ \\text{H})(3.0\\ \\text{A})^2 = \\tfrac12(0.20)(9.0) = ${sig(IE, 3)}\\ \\text{J}$.`,
      'Check: units $\\text{H·A}^2 = \\text{J}$; like $\\tfrac12 mv^2$, tripling the current would give nine times the energy.',
    ]),
    quick('q-lc', 'tuning an LC circuit', 'In an LC circuit the capacitance is doubled while $L$ stays the same. What happens to the oscillation frequency?', [
      { label: `It is multiplied by $${fx(LC, 3)}$`, why: 'Right: $f = 1/(2\\pi\\sqrt{LC})$, so doubling $C$ divides $f$ by $\\sqrt2$.' },
      { label: 'It is halved', why: 'The frequency depends on the square root of $C$.' },
      { label: `It is multiplied by $${fx(1 / LC, 3)}$`, why: 'More capacitance slows the oscillation, like more mass on a spring.' },
      { label: 'It does not change', why: '$f$ depends on both $L$ and $C$.' },
    ], '$f = \\dfrac{1}{2\\pi\\sqrt{LC}}$.', [
      'The LC circuit is a spring–mass oscillator with $m \\to L$ and $k \\to 1/C$, so $f = \\dfrac{1}{2\\pi\\sqrt{LC}}$.',
      `With $L$ fixed, $f \\propto 1/\\sqrt C$: doubling $C$ gives $f'/f = 1/\\sqrt2 = ${fx(LC, 3)}$.`,
      'Check: a bigger $C$ is a softer spring, so the oscillation slows, but only by the square root.',
    ]),
    quick('q-rl-tau', 'an RL time constant', 'A $50\\ \\text{mH}$ inductor is in series with a $10\\ \\Omega$ resistor and a battery. How long after the switch closes does the current reach $63\\%$ of its final value?', [
      { label: `$${sig(RLT * 1e3, 3)}\\ \\text{ms}$`, why: `Right: $\\tau = L/R = 0.050/10 = ${sig(RLT * 1e3, 3)}\\ \\text{ms}$; $1 - e^{-1} = 63\\%$.` },
      { label: '$500\\ \\text{ms}$', why: 'That is $LR$; the RL time constant is $L/R$.' },
      { label: '$200\\ \\text{ms}$', why: '$R/L = 200$ is a rate in $\\text{s}^{-1}$, not a time; the time constant is its inverse, $L/R$.' },
      { label: `$${sig(RLT * 1e3 * Math.LN2, 3)}\\ \\text{ms}$`, why: 'That is when the current reaches $50\\%$, at $\\tau\\ln 2$.' },
    ], 'For an RL circuit $\\tau = L/R$.', [
      'After closing, $I = \\dfrac{\\mathcal{E}}{R}(1 - e^{-t/\\tau})$, and $1 - e^{-1} = 0.632$: the current reaches $63\\%$ of its final value at $t = \\tau$.',
      `For an RL circuit $\\tau = L/R = (0.050\\ \\text{H})/(10\\ \\Omega) = ${sig(RLT, 3)}\\ \\text{s} = ${sig(RLT * 1e3, 3)}\\ \\text{ms}$.`,
      'Check: H/Ω = (V·s/A)/(V/A) = s. A bigger $R$ makes RL faster (opposite to RC).',
    ]),
    quick('q-selector', 'a velocity selector', 'In a velocity selector, crossed fields $E$ and $B$ let particles of one speed pass straight through. Which speed, and does it depend on the charge?', [
      { label: '$v = E/B$, for any charge and mass', why: 'Right: $qE = qvB$; the charge cancels, and mass does not enter because the forces balance.' },
      { label: '$v = E/B$, only for positive charges', why: 'For a negative charge both forces flip, so they still balance.' },
      { label: '$v = B/E$', why: 'Check units: $E/B$ is $(\\text{V/m})/\\text{T} = \\text{m/s}$.' },
      { label: '$v = \\sqrt{2qE/m}$', why: 'That looks like an acceleration result; a selector passes particles whose forces balance.' },
    ], 'Set the electric and magnetic forces equal and opposite.', [
      'A particle goes straight when the net force is zero: the electric force $qE$ and the magnetic force $qvB$ must be equal and opposite.',
      '$qE = qvB \\Rightarrow v = E/B$. The charge cancels (a negative charge has both forces reversed, still balanced), and mass never enters because there is no acceleration.',
      'Check: $(\\text{V/m})/\\text{T} = \\text{m/s}$. Faster particles feel a bigger magnetic force and bend one way; slower ones bend the other.',
    ]),
    {
      id: 'blanks-scaling',
      kind: 'blanks',
      title: 'Fill in: how magnetic quantities scale',
      prompt: 'Enter the factor by which each quantity is multiplied (decimals are fine).',
      lines: [
        [{ tex: `\\text{Twice as far from a long wire: } B \\times \\blank{w}`, blanks: { w: { answer: { type: 'number', value: SC.wire } } } }],
        [{ tex: `\\text{A loop of twice the radius, same } I\\text{: } B_\\text{center} \\times \\blank{l}`, blanks: { l: { answer: { type: 'number', value: SC.loop } } } }],
        [{ tex: `\\text{A solenoid with twice the turns per meter: } B \\times \\blank{s}`, blanks: { s: { answer: { type: 'number', value: SC.sol } } } }],
        [{ tex: `\\text{A charge in twice the field, same } v\\text{: } r \\times \\blank{r}`, blanks: { r: { answer: { type: 'number', value: SC.r } } } }],
      ],
      solution: [
        `Long wire: $B = \\mu_0I/(2\\pi r) \\propto 1/r$ (Ampère's circle of circumference $2\\pi r$), so twice as far gives $\\times ${sig(SC.wire, 2)}$. Not $1/r^2$: that is a point charge.`,
        `Loop center: $B = \\mu_0I/(2R) \\propto 1/R$ (each piece of wire is farther away, and the extra length does not make up for the $1/R^2$ of each piece), so $\\times ${sig(SC.loop, 2)}$.`,
        `Solenoid: $B = \\mu_0nI \\propto n$ (turns per meter), so $\\times ${sig(SC.sol, 2)}$.`,
        `Circle radius: $r = mv/(|q|B) \\propto 1/B$ (a stronger field turns the charge more sharply at the same speed), so $\\times ${sig(SC.r, 2)}$.`,
      ],
    },
    {
      id: 'wo-cyclotron',
      kind: 'workout',
      title: 'Problem: a proton in a magnetic field',
      ...cyclotronItem({ dV: 2000, B: 0.25 }),
      rubric: ['Speed from $\\tfrac12 mv^2 = e\\Delta V$ (2 points).', '$qvB = mv^2/r$ solved for $r$ (2 points).', 'Answer in cm (1 point).'],
      generate(rand) {
        return cyclotronItem({ dV: rand.int(5, 50) * 100, B: rand.int(5, 40) * 0.02 });
      },
    },
    {
      id: 'wo-wires',
      kind: 'workout',
      title: 'Problem: force between two wires',
      ...wiresItem({ I1: 15, I2: 8, d: 4, same: true }),
      rubric: ['Field of one wire at the other (2 points).', '$F/L = I_2B$ in μN per meter (2 points).', 'Attraction or repulsion stated (1 point).'],
      generate(rand) {
        return wiresItem({ I1: rand.int(2, 30), I2: rand.int(2, 30), d: rand.int(1, 20), same: rand.pick([true, false]) });
      },
    },
    {
      id: 'wo-sliding-bar',
      kind: 'workout',
      title: 'Problem: a bar sliding on rails',
      ...barItem({ B: 0.6, L: 0.5, v: 4, R: 2 }),
      rubric: ['Motional emf $BLv$ (2 points).', 'Ohm\'s law for $I$ (2 points).', 'Answer in mA (1 point).'],
      generate(rand) {
        return barItem({ B: rand.int(1, 20) * 0.05, L: rand.int(2, 20) * 0.05, v: rand.int(1, 10), R: rand.int(1, 20) });
      },
    },
    {
      id: 'wo-coil',
      kind: 'workout',
      title: 'Problem: emf in a coil',
      ...coilItem({ N: 200, A: 25, B1: 0.1, B2: 0.5, dt: 80 }),
      rubric: ['Area in m² and change in flux per turn (2 points).', 'Faraday\'s law with $N$ turns (2 points).', 'Answer in V (1 point).'],
      generate(rand) {
        const B1 = rand.int(0, 10) * 0.05;
        return coilItem({ N: rand.int(1, 50) * 10, A: rand.int(5, 100), B1, B2: B1 + rand.int(1, 10) * 0.05, dt: rand.int(1, 20) * 10 });
      },
    },
    {
      id: 'wo-generator',
      kind: 'workout',
      title: 'Problem: a generator\'s peak emf',
      ...generatorItem({ N: 100, A: 0.012, B: 0.3, f: 60 }),
      rubric: ['$\\omega = 2\\pi f$ (1 point).', 'Peak emf $NBA\\omega$ from $\\mathcal{E} = -d\\Phi/dt$ (3 points).', 'Answer in V (1 point).'],
      generate(rand) {
        return generatorItem({ N: rand.int(1, 30) * 10, A: rand.int(2, 40) * 0.001, B: rand.int(2, 20) * 0.05, f: rand.pick([50, 60, 30, 10]) });
      },
    },
    {
      id: 'wo-rl',
      kind: 'workout',
      title: 'Problem: a current rising in an RL circuit',
      prompt: `A $${RL_IN.emf}\\ \\text{V}$ battery is switched on across a $${RL_IN.R}\\ \\Omega$ resistor in series with a $${fx(RL_IN.L, 2)}\\ \\text{H}$ inductor. What is the current $${fx(RL_IN.t * 1e3, 0)}\\ \\text{ms}$ later, **in A**?`,
      answer: num(RL_I),
      hints: [
        'The current starts at zero (an inductor\'s current cannot jump) and rises toward a final value. Which two numbers set that rise?',
        'The time constant is $\\tau = L/R$ and the final current is $I_f = \\mathcal{E}/R$ (the inductor acts as a plain wire by then).',
        '$I(t) = I_f\\,(1 - e^{-t/\\tau})$: compute $t/\\tau$ first, with both in the same units.',
      ],
      solution: [
        '**Picture.** At $t = 0$ the current is zero and the whole battery voltage is across the inductor; long after, $dI/dt = 0$ and $I = \\mathcal{E}/R$. In between, $I(t) = \\dfrac{\\mathcal{E}}{R}\\left(1 - e^{-t/\\tau}\\right)$ with $\\tau = L/R$.',
        `**Time constant.** $\\tau = \\dfrac{L}{R} = \\dfrac{${fx(RL_IN.L, 2)}\\ \\text{H}}{${RL_IN.R}\\ \\Omega} = ${sig(RL_TAU, 3)}\\ \\text{s} = ${sig(RL_TAU * 1e3, 3)}\\ \\text{ms}$.`,
        `**Final current.** $I_f = \\dfrac{\\mathcal{E}}{R} = \\dfrac{${RL_IN.emf}\\ \\text{V}}{${RL_IN.R}\\ \\Omega} = ${sig(RL_IN.emf / RL_IN.R, 3)}\\ \\text{A}$.`,
        `**Substitute.** $t/\\tau = ${fx(RL_IN.t * 1e3, 0)}/${sig(RL_TAU * 1e3, 3)} = ${sig(RL_IN.t / RL_TAU, 3)}$, so $I = (${sig(RL_IN.emf / RL_IN.R, 3)}\\ \\text{A})(1 - e^{-${sig(RL_IN.t / RL_TAU, 3)}}) = (${sig(RL_IN.emf / RL_IN.R, 3)}\\ \\text{A})(1 - ${fx(Math.exp(-RL_IN.t / RL_TAU), 4)}) \\approx ${sig(RL_I, 3)}\\ \\text{A}$.`,
        `**Check.** $t$ is less than one time constant, so the current should be under 63% of $I_f$: it is ${sig((RL_I / (RL_IN.emf / RL_IN.R)) * 100, 2)}%.`,
      ],
      rubric: ['Time constant $L/R$ (2 points).', 'Final current $\\mathcal{E}/R$ (1 point).', 'Rising exponential evaluated in A (2 points).'],
    },
    {
      id: 'wo-solenoid',
      kind: 'workout',
      title: 'Derivation: the field inside a solenoid',
      prompt: 'A long solenoid has $n$ turns per meter and carries current $I$. Use Ampère\'s law with a rectangular loop to derive $B = \\mu_0 nI$ inside. State what you assume about the field inside and outside.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'Ampère\'s law is useful only on a path where $B$ is constant and tangent, or zero, or perpendicular. What is the field like inside and outside a long solenoid?',
        'Take a rectangle with one side of length $\\ell$ inside along the axis and the opposite side outside; evaluate $\\oint\\vec B\\cdot d\\vec\\ell$ side by side.',
        'Count the turns that pierce the rectangle: $n\\ell$ of them, each carrying $I$.',
      ],
      solution: [
        '**Assumptions.** For a long, tightly wound solenoid, $\\vec B$ inside is uniform and parallel to the axis; outside, the fields of opposite sides cancel and $B \\approx 0$.',
        '**Loop.** A rectangle with a side of length $\\ell$ inside, parallel to the axis, the opposite side outside, and two sides crossing the winding.',
        '**Line integral.** Inside side: $B\\ell$. Outside side: $0$. The crossing sides are perpendicular to $\\vec B$ inside and in zero field outside: $0$. So $\\oint \\vec B \\cdot d\\vec\\ell = B\\ell$.',
        '**Enclosed current.** The rectangle is pierced by $n\\ell$ turns, each carrying $I$: $I_\\text{enc} = n\\ell I$.',
        '**Ampère.** $B\\ell = \\mu_0 n\\ell I$, so $B = \\mu_0 nI$, independent of the loop\'s position inside: the field is uniform.',
      ],
      rubric: ['Field assumptions inside and outside (2 points).', 'Rectangle chosen; each side\'s contribution argued (2 points).', 'Enclosed current $n\\ell I$ (2 points).', '$B = \\mu_0nI$ (2 points).'],
    },
    {
      id: 'explain-lenz',
      kind: 'explain',
      title: 'Explain it back',
      prompt: 'Explain Faraday\'s law and Lenz\'s law: what produces an induced emf, what sets its size, and how you find the direction of the induced current. Why must the minus sign be there?',
      points: [
        'An emf is induced whenever the magnetic flux $\\Phi_B = BA\\cos\\theta$ through a circuit changes, by changing $B$, the area or the angle.',
        'Its size is $N|d\\Phi_B/dt|$: the rate of change matters, not the flux itself.',
        'Lenz: the induced current makes a field that opposes the change in flux (the minus sign); the right-hand grip rule then gives its sense.',
        'Otherwise the induced current would reinforce the change and run away, creating energy from nothing: Lenz\'s law is energy conservation (e.g. the drag on a sliding bar).',
      ],
    },
  ],
};
