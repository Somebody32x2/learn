import { C } from '../../lectern/src/core/stage.js';
import { scaleFactor, wireResistance, coulombForce, plateCapacitance, photonEnergy, HC_EVNM, EV, K, EPS0 } from '../model/overview.js';

// ---------------------------------------------------------------- data (every number from the model)

const num = (x, d = 3) => Number(x.toPrecision(d)).toString();
/** x in TeX scientific notation with d significant figures: 8.01\times 10^{-19}. */
const sciT = (x, d = 3) => {
  const e = Math.floor(Math.log10(Math.abs(x)));
  return `${(x / 10 ** e).toFixed(d - 1)}\\times 10^{${e}}`;
};
/** Factor as text: 4, 1/4, 1.41 ... */
const factorText = (f) => {
  const r = (v) => (Math.abs(v - Math.round(v)) < 0.005 ? String(Math.round(v)) : v.toFixed(2));
  return f >= 0.995 ? r(f) : `1/${r(1 / f)}`;
};

// carried quizzes
const E_FACTOR = scaleFactor('coulomb', 2);
const V_FACTOR = scaleFactor('potential', 2);
const R_FACTOR = wireResistance(1.7e-8, 20, 2e-3) / wireResistance(1.7e-8, 10, 1e-3);

// new tries
const WIRE_B_FACTOR = scaleFactor('wire', 3); // B at three times the distance
const CAP_FACTOR = scaleFactor('capacitor', 0.5); // gap halved
const PHOTON_FACTOR = photonEnergy(300e-9) / photonEnergy(600e-9); // half the wavelength
const DECAY_4 = scaleFactor('decay', 4);

// blanks
const BL_COUL = coulombForce(2, 3, 1) / coulombForce(1, 1, 1); // both charges ×2 and ×3
const BL_COUL_R = coulombForce(1, 1, 3) / coulombForce(1, 1, 1);
const BL_PHOTON = photonEnergy(200e-9) / photonEnergy(600e-9);

// ---------------------------------------------------------------- figure helpers

/**
 * One equation family per slide: name on top, the equation large, then lines that say it in words.
 * Returns { name, eq, lines } with every item hidden.
 */
function eqSlide(s, { name, eq, color = C.ink, lines }) {
  return {
    name: s.tex(`\\text{${name}}`, { x: 480, y: 70, size: 36, color: C.muted, visible: false }),
    eq: s.tex(eq, { x: 480, y: 190, size: 48, color, visible: false }),
    lines: lines.map(([tex, c], i) => s.tex(tex, { x: 480, y: 330 + i * 75, size: 32, color: c ?? C.ink, visible: false })),
  };
}

/** A compact sheet slide: one row per equation family, label (muted, left) and equation (right). Every item hidden. */
function sheetSlide(s, rows) {
  const gap = Math.min(78, 440 / (rows.length - 1)); // seven rows still end above the bottom margin
  return rows.map(([label, eq, color], i) => {
    const y = 110 + i * gap;
    return s.group(
      s.tex(`\\text{${label}}`, { x: 250, y, size: 30, color: C.muted, anchor: [1, 0.5], visible: false }),
      s.tex(eq, { x: 280, y, size: 32, color: color ?? C.ink, anchor: [0, 0.5], visible: false }),
    );
  });
}

// ---------------------------------------------------------------- interlude items

/** Coulomb force in newtons between q1, q2 (μC) at r (cm). */
function coulombItem({ q1, q2, rcm }) {
  const F = coulombForce(q1 * 1e-6, q2 * 1e-6, rcm / 100);
  return {
    prompt: `Two point charges, $${q1}\\ \\mu\\text{C}$ and $${q2}\\ \\mu\\text{C}$, sit $${rcm}\\ \\text{cm}$ apart. What is the size of the force on each, **in newtons**?`,
    answer: { type: 'number', value: F, tol: F * 0.015 },
    hints: [
      'Two point charges: Coulomb\'s law, $F = k|q_1q_2|/r^2$ with $k = 8.99\\times 10^{9}\\ \\text{N m}^2/\\text{C}^2$.',
      'Convert to SI first: micro is $10^{-6}$, and centimeters divide by 100.',
      `$F = (8.99\\times 10^{9})(${q1}\\times 10^{-6})(${q2}\\times 10^{-6})/(${rcm / 100})^2$ N.`,
    ],
    solution: [
      'Asked: the size of the force each charge exerts on the other (Newton\'s third law: equal sizes, opposite directions).',
      `Coulomb's law for point charges, in SI units: $q_1 = ${q1}\\times 10^{-6}\\ \\text{C}$, $q_2 = ${q2}\\times 10^{-6}\\ \\text{C}$, $r = ${rcm}\\ \\text{cm} = ${rcm / 100}\\ \\text{m}$.`,
      `$F = \\dfrac{k|q_1q_2|}{r^2} = \\dfrac{(${sciT(K)}\\ \\text{N·m}^2/\\text{C}^2)(${q1}\\times 10^{-6}\\ \\text{C})(${q2}\\times 10^{-6}\\ \\text{C})}{(${rcm / 100}\\ \\text{m})^2} = ${num(F, 3)}\\ \\text{N}$.`,
      `Check: microcoulombs a few cm apart give newtons, a noticeable push; forgetting to square $r$ would give $${num(F * (rcm / 100), 3)}$ N instead.`,
    ],
    rubric: ['Used $F = k|q_1q_2|/r^2$.', 'Converted μC to C and cm to m.', 'Squared the distance.'],
    data: { q1, q2, rcm },
  };
}
const COUL_BASE = { q1: 2, q2: 5, rcm: 10 };

/** Parallel-plate capacitance in picofarads: area (cm²), gap (mm). */
function capItem({ Acm2, dmm }) {
  const A = Acm2 * 1e-4;
  const d = dmm * 1e-3;
  const Cpf = plateCapacitance(A, d) * 1e12;
  return {
    prompt: `Two parallel plates, each $${Acm2}\\ \\text{cm}^2$, are $${dmm}\\ \\text{mm}$ apart in air. What is the capacitance, **in picofarads**?`,
    answer: { type: 'number', value: Cpf, tol: Cpf * 0.015 },
    hints: [
      'Parallel plates in air: $C = \\varepsilon_0 A/d$ with $\\varepsilon_0 = 8.85\\times 10^{-12}\\ \\text{F/m}$.',
      'Square centimeters convert with $10^{-4}$ (since $1\\ \\text{cm} = 10^{-2}$ m, squared), not $10^{-2}$; mm with $10^{-3}$.',
      `$C = (8.85\\times 10^{-12})(${num(A, 4)})/(${num(d, 4)})$ F; multiply by $10^{12}$ for pF.`,
    ],
    solution: [
      'Asked: the capacitance of two parallel plates separated by air (treated as vacuum).',
      `Parallel-plate capacitor: $C = \\varepsilon_0 A/d$. SI units: $A = ${Acm2}\\ \\text{cm}^2 = ${Acm2}\\times 10^{-4}\\ \\text{m}^2$, $d = ${dmm}\\ \\text{mm} = ${dmm}\\times 10^{-3}\\ \\text{m}$.`,
      `$C = \\dfrac{\\varepsilon_0 A}{d} = \\dfrac{(${sciT(EPS0)}\\ \\text{F/m})(${num(A, 4)}\\ \\text{m}^2)}{${num(d, 4)}\\ \\text{m}} = ${sciT(Cpf * 1e-12)}\\ \\text{F} = ${num(Cpf, 3)}\\ \\text{pF}$.`,
      `Check: tens of picofarads is typical for hand-sized plates in air. The $10^{-2}$ area trap would give $${num(Cpf * 100, 3)}$ pF, 100 times too big.`,
    ],
    rubric: ['Used $C = \\varepsilon_0 A/d$.', 'Converted cm² with $10^{-4}$ and mm with $10^{-3}$.', 'Gave the answer in pF.'],
    data: { Acm2, dmm },
  };
}
const CAP_BASE = { Acm2: 100, dmm: 2 };

// ---------------------------------------------------------------- lecture

export default {
  id: 'equations',
  title: 'Equation sheet in words',
  goals: [
    'Say each core equation as a sentence: what it relates, and which way each input pushes the output.',
    'Answer ratio questions by reading exponents: output ∝ input^n means a factor s becomes s^n.',
    'Recognize the exponentials (RC, RL, decay): equal time steps give equal factors.',
    'Attach SI units to each quantity and avoid the prefix and area-conversion traps.',
  ],
  beats: [
    {
      id: 'sentences',
      title: 'Read equations as sentences',
      scene(s) {
        const sym = s.tex('F = k\\dfrac{|q_1||q_2|}{r^2}', { x: 480, y: 150, size: 52, visible: false });
        const words = s.tex('\\text{grows with each charge, falls as the square of distance}', { x: 480, y: 290, size: 32, color: C.green, visible: false });
        const rows = s.tex('\\text{relates} \\cdot \\text{scales} \\cdot \\text{units}', { x: 480, y: 430, size: 38, color: C.muted, visible: false });
        return { sym, words, rows };
      },
      steps: [
        { say: 'Every equation of the course can be read with what it relates, how the result scales when you change an input, and its units.', do: (s, o) => s.all(o.sym.write(), o.rows.fadeIn()) },
        {
          say: 'Read each equation as a sentence. "The force between two charges grows with each charge, and falls with the square of the distance" is more useful on an exam than the symbols alone.',
          do: (s, o) => o.words.fadeIn(),
        },
      ],
    },
    {
      id: 'ratio-habit',
      title: 'Ratio questions',
      scene(s) {
        const rule = s.tex('\\text{output} \\propto \\text{input}^n \\Rightarrow \\text{input} \\times s \\;\\to\\; \\text{output} \\times s^n', { x: 480, y: 130, size: 36, visible: false });
        const ex = [
          ['n = -2:\\ r \\times 2 \\Rightarrow F \\times \\tfrac14', C.red],
          ['n = -1:\\ r \\times 2 \\Rightarrow V, B \\times \\tfrac12', C.purple],
          ['\\text{exponential: } N = N_0(\\tfrac12)^{t/T}', C.teal],
        ].map(([t, c], i) => s.tex(t, { x: 480, y: 260 + i * 95, size: 36, color: c, visible: false }));
        return { rule, ex };
      },
      steps: [
        {
          say: 'Most of these equations are products and quotients of powers, so most questions about them are ratio questions: multiply one input by some factor, and ask what happens to the output.',
          do: (s, o) => o.rule.write(),
        },
        {
          say: 'The trick: read the exponent, not the formula. If the output goes as the input to the power $n${n}, multiplying the input by $s${s} multiplies the output by $s^n${s to the n}.',
          do: (s, o) => o.rule.indicate(),
        },
        {
          say: 'Inverse square: double $r${r}, quarter the force. Inverse: double $r${r}, halve $V${V} or $B${B}. And if several inputs change at once, multiply their factors.',
          do: (s, o) => s.stagger([() => o.ex[0].fadeIn(), () => o.ex[1].fadeIn()], 800),
        },
        {
          say: 'The rest are exponentials, like $RC${R C} circuits, $RL${R L} circuits, and radioactive decay, where equal time steps multiply the decaying quantity by equal factors.',
          do: (s, o) => o.ex[2].fadeIn(),
        },
      ],
    },
    // ------------------------------------------------ the core eight
    {
      id: 'coulomb',
      title: "Coulomb's law",
      scene(s) {
        return eqSlide(s, {
          name: "Coulomb's law",
          eq: 'F = k\\dfrac{|q_1||q_2|}{r^2}',
          lines: [
            ['F \\propto q_1,\\ q_2 \\qquad F \\propto 1/r^2', C.red],
            ['\\text{like repel, unlike attract}'],
            ['F\\ [\\text{N}],\\ q\\ [\\text{C}],\\ k = 8.99\\times 10^{9}\\ \\text{N m}^2/\\text{C}^2', C.muted],
          ],
        });
      },
      steps: [
        { say: "First, the core eight. If you know these cold, with their words, most of the semester's problems have a starting point.", do: (s, o) => o.name.fadeIn() },
        {
          say: "Coulomb's law: $F = kq_1q_2/r^2${F equals k, q one, q two, over r squared}. The force between two point charges grows with each charge, and falls with the square of the distance.",
          do: async (s, o) => {
            await o.eq.write();
            await o.lines[0].fadeIn();
          },
        },
        { say: 'Like charges repel; unlike charges attract. Force is in newtons, charge in coulombs.', do: (s, o) => s.all(o.lines[1].fadeIn(), o.lines[2].fadeIn()) },
      ],
    },
    {
      id: 'gauss-law',
      title: "Gauss's law",
      scene(s) {
        const t = eqSlide(s, {
          name: "Gauss's law",
          eq: '\\Phi_E = \\oint \\vec E\\cdot d\\vec A = \\dfrac{Q_{\\text{enc}}}{\\varepsilon_0}',
          color: C.orange,
          lines: [
            ['\\text{only charge inside the closed surface counts}', C.red],
            ['\\Phi_E\\ [\\text{N m}^2/\\text{C}],\\ \\varepsilon_0 = 8.85\\times 10^{-12}\\ \\text{C}^2/(\\text{N m}^2)', C.muted],
          ],
        });
        const surf = s.circle(400, 505, 50, { color: C.muted, dash: true, width: 3, visible: false });
        const q = s.group(s.dot(400, 505, { r: 10, color: C.red, visible: false }), s.tex('Q_{\\text{enc}}', { x: 400, y: 475, size: 30, color: C.red, visible: false }));
        const out = s.group(s.dot(520, 505, { r: 10, color: C.blue, visible: false }), s.tex('\\text{outside: no net flux}', { x: 540, y: 505, size: 30, color: C.muted, anchor: [0, 0.5], visible: false }));
        return { ...t, surf, q, out };
      },
      steps: [
        {
          say: "Gauss's law: the net flux of field out of any closed surface depends only on the charge inside, divided by $\\varepsilon_0${epsilon naught}.",
          do: async (s, o) => {
            await s.all(o.name.fadeIn(), o.eq.write());
            await o.lines[0].fadeIn();
          },
        },
        { say: 'With symmetry, it gives you the field in one line.', do: (s, o) => s.all(o.surf.draw(), o.q.fadeIn(), o.out.fadeIn(), o.lines[1].fadeIn()) },
      ],
    },
    {
      id: 'gauss',
      kind: 'try',
      title: 'What does Gauss relate?',
      say: 'Check the words behind Gauss.',
      prompt: "What does Gauss's law, $\\Phi_E = Q_{\\text{enc}}/\\varepsilon_0$, relate?",
      answer: { type: 'choice', value: 'flux' },
      choices: [
        { id: 'flux', label: 'The net electric flux out of a closed surface and the charge enclosed by it', why: 'Right: only charge inside matters; a charge outside sends as much flux in as out.' },
        { id: 'force', label: 'The force between two charges and their separation', why: "That is Coulomb's law." },
        { id: 'emf', label: 'The induced emf and the rate of change of magnetic flux', why: "That is Faraday's law, the magnetic one with flux changing in time." },
        { id: 'outside', label: 'The electric field at a point and the charges outside the surface', why: 'Charges outside contribute zero net flux; Gauss counts only enclosed charge.' },
      ],
      hint: 'Which charges change the net flux through a closed surface?',
      solution: [
        'Read the symbols: $\\Phi_E = \\oint \\vec E\\cdot d\\vec A$ is the net electric flux, the field "flowing out" through a **closed** surface; $Q_{\\text{enc}}$ is the charge inside it.',
        'Why only inside charge counts: field lines from a charge outside enter the surface and leave it again, so their net flux is zero.',
        'Check against the look-alikes: force versus separation is Coulomb; flux changing in time is Faraday.',
      ],
    },
    {
      id: 'field-potential',
      title: 'Field and potential',
      scene(s) {
        const t = eqSlide(s, {
          name: 'Field and potential',
          eq: 'E = -\\dfrac{dV}{dx} \\qquad |\\Delta V| = Ed',
          lines: [
            ['\\text{E points downhill, toward lower } V', C.orange],
            ['E = \\dfrac{kq}{r^2} \\quad\\text{but}\\quad V = \\dfrac{kq}{r}'],
            ['E\\ [\\text{V/m} = \\text{N/C}],\\ V\\ [\\text{V} = \\text{J/C}]', C.muted],
          ],
        });
        return t;
      },
      steps: [
        {
          say: 'Field and potential: $E = -dV/dx${E equals minus the slope of V}. The field is the downhill slope of the potential.',
          do: (s, o) => s.all(o.name.fadeIn(), o.eq.write()),
        },
        { say: 'So closely spaced equipotentials mean a strong field, and $E${E} points toward lower $V${V}.', do: (s, o) => o.lines[0].fadeIn() },
        {
          say: 'For a point charge, $E${E} falls as one over $r^2${r squared}, but $V${V} only as one over $r${r}: one power gentler, because $E${E} is its slope. Volts per meter and newtons per coulomb are the same unit.',
          do: (s, o) => s.all(o.lines[1].fadeIn(), o.lines[2].fadeIn()),
        },
      ],
    },
    {
      id: 'e-vs-v',
      kind: 'try',
      title: 'Twice as far',
      say: 'Use the exponents.',
      prompt: 'You move twice as far from a point charge. What happens to the field $E$ and the potential $V$?',
      answer: { type: 'choice', value: 'ev' },
      choices: [
        { id: 'ev', label: `$E \\times ${factorText(E_FACTOR)}$, $V \\times ${factorText(V_FACTOR)}$`, why: 'Right: $E \\propto 1/r^2$ and $V \\propto 1/r$.' },
        { id: 'both-e', label: `Both $\\times ${factorText(E_FACTOR)}$`, why: '$V = kq/r$ has only one power of $r$, so it halves.' },
        { id: 'both-v', label: `Both $\\times ${factorText(V_FACTOR)}$`, why: '$E = kq/r^2$ has $r$ squared, so it quarters.' },
        { id: 'swap', label: `$E \\times ${factorText(V_FACTOR)}$, $V \\times ${factorText(E_FACTOR)}$`, why: 'Swapped: $V$ is the gentler one, since $E$ is its slope.' },
      ],
      hint: 'Which has $r^2$ in the denominator?',
      solution: [
        'Point charge: $E = kq/r^2$ (exponent $-2$) but $V = kq/r$ (exponent $-1$).',
        `Doubling $r$ multiplies $E$ by $2^{-2} = ${factorText(E_FACTOR)}$ and $V$ by only $2^{-1} = ${factorText(V_FACTOR)}$.`,
        'Check: $E$ is minus the slope of $V$, and the slope of $1/r$ is $-1/r^2$, one power steeper.',
      ],
    },
    {
      id: 'ohm-kirchhoff',
      title: 'Ohm and Kirchhoff',
      scene(s) {
        return eqSlide(s, {
          name: 'Ohm and Kirchhoff',
          eq: 'V = IR \\quad \\Sigma I_{\\text{in}} = \\Sigma I_{\\text{out}} \\quad \\Sigma\\Delta V = 0',
          color: C.teal,
          lines: [
            ['\\text{junctions: charge conserved}'],
            ['\\text{loops: energy conserved}'],
            ['R = \\rho L/A:\\ \\text{longer} \\uparrow,\\ \\text{thicker} \\downarrow \\quad [\\Omega = \\text{V/A}]', C.muted],
          ],
        });
      },
      steps: [
        {
          say: 'Ohm and Kirchhoff: $V = IR${V equals I R}, the currents into a junction equal the currents out, and the voltage changes around any loop add to zero.',
          do: (s, o) => s.all(o.name.fadeIn(), o.eq.write()),
        },
        { say: 'Charge is conserved at junctions, and energy around loops. Those three lines solve any DC circuit.', do: (s, o) => s.stagger([() => o.lines[0].fadeIn(), () => o.lines[1].fadeIn()], 600) },
        { say: 'And a wire\'s resistance is $\\rho L/A${rho L over A}: longer means more, thicker means less.', do: (s, o) => o.lines[2].fadeIn() },
      ],
    },
    {
      id: 'wire-scale',
      kind: 'try',
      title: 'Longer and thicker',
      say: 'Two inputs change at once: multiply their factors.',
      prompt: 'A copper wire is replaced by one twice as **long** and twice the **diameter**. Its resistance is multiplied by what number?',
      answer: { type: 'number', value: R_FACTOR, tol: 0.01 },
      hint: 'Area goes as diameter squared: $A = \\pi D^2/4$.',
      solution: [
        'Same material, so $\\rho$ is unchanged: $R = \\rho L/A$ with $A = \\pi D^2/4$, i.e. $R \\propto L/D^2$.',
        'Doubling $L$ doubles $R$ (factor $2$); doubling $D$ makes $A$ $2^2 = 4$ times bigger, dividing $R$ by 4 (factor $1/4$).',
        `Several inputs change at once, so multiply the factors: $2 \\times \\tfrac14 = ${R_FACTOR}$.`,
        'Check: a fatter wire is the bigger effect because diameter enters squared.',
      ],
    },
    {
      id: 'magnetic-force',
      title: 'Magnetic force',
      scene(s) {
        const t = eqSlide(s, {
          name: 'Magnetic force',
          eq: '\\vec F = q\\vec v\\times\\vec B \\qquad F = |q|vB\\sin\\theta',
          color: C.purple,
          lines: [
            ['\\text{only moving charges; } \\vec F \\perp \\vec v,\\ \\vec B'],
            ['\\text{turns, never speeds up}', C.green],
            ['B\\ [\\text{T}],\\ \\text{wire: } B = \\mu_0 I/(2\\pi r) \\propto 1/r', C.muted],
          ],
        });
        return t;
      },
      steps: [
        {
          say: 'The magnetic force: $\\vec F = q\\vec v\\times\\vec B${F equals q, v cross B}. Only moving charges feel it, and the force is perpendicular to both $v${v} and $B${B}, by the right-hand rule, flipped for negative charges.',
          do: async (s, o) => {
            await s.all(o.name.fadeIn(), o.eq.write());
            await o.lines[0].fadeIn();
          },
        },
        { say: "It changes a particle's direction, never its speed.", do: (s, o) => o.lines[1].fadeIn() },
        { say: "And the field a long wire makes falls as one over $r${r}, not one over $r^2${r squared}. Magnetic field is measured in tesla.", do: (s, o) => o.lines[2].fadeIn() },
      ],
    },
    {
      id: 'faraday-lenz',
      title: 'Faraday and Lenz',
      scene(s) {
        return eqSlide(s, {
          name: 'Faraday and Lenz',
          eq: '\\mathcal{E} = -N\\dfrac{d\\Phi_B}{dt} \\qquad \\Phi_B = BA\\cos\\theta',
          lines: [
            ['\\text{changing flux} \\Rightarrow \\text{emf}', C.purple],
            ['-\\ \\text{sign: opposes the change (Lenz)}'],
            ['\\mathcal{E}\\ [\\text{V}],\\ \\Phi_B\\ [\\text{Wb} = \\text{T m}^2]', C.muted],
          ],
        });
      },
      steps: [
        {
          say: 'Faraday and Lenz: a changing magnetic flux through a loop induces an emf, proportional to how fast it changes, times the number of turns.',
          do: async (s, o) => {
            await s.all(o.name.fadeIn(), o.eq.write());
            await o.lines[0].fadeIn();
          },
        },
        { say: 'And the minus sign means the induced current opposes the change.', do: (s, o) => s.all(o.lines[1].fadeIn(), o.lines[2].fadeIn()) },
      ],
    },
    {
      id: 'faraday',
      kind: 'try',
      title: 'Which equation induces?',
      say: 'Pick the induction law.',
      prompt: 'Which equation says that a **changing magnetic flux** produces a voltage?',
      answer: { type: 'choice', value: 'faraday' },
      choices: [
        { id: 'faraday', label: '$\\mathcal{E} = -N\\,d\\Phi_B/dt$', why: "Right: Faraday's law. The $d/dt$ is the point: a steady flux, however large, induces nothing." },
        { id: 'lorentz', label: '$\\vec F = q\\vec v\\times\\vec B$', why: 'That is the force a field exerts on a moving charge; nothing changes in time.' },
        { id: 'wire', label: '$B = \\mu_0 I/(2\\pi r)$', why: 'That is the field a current makes; no change in time.' },
        { id: 'gauss', label: '$\\Phi_E = Q_{\\text{enc}}/\\varepsilon_0$', why: "That is Gauss's law for electric flux from enclosed charge." },
      ],
      hint: 'Look for a derivative with respect to time.',
      solution: [
        '"Changing" means a rate of change in time, so look for $d/dt$ of the magnetic flux.',
        "Faraday's law, $\\mathcal{E} = -N\\,d\\Phi_B/dt$: the emf (a voltage) equals minus the turns times the rate of change of flux. A steady flux, however large, induces nothing.",
        '$q\\vec v\\times\\vec B$ is the force on a moving charge, $\\mu_0 I/(2\\pi r)$ the field a current makes, and $\\Phi_E = Q_{\\text{enc}}/\\varepsilon_0$ is Gauss; none involves change in time.',
      ],
    },
    {
      id: 'waves',
      title: 'Waves',
      scene(s) {
        return eqSlide(s, {
          name: 'Waves',
          eq: 'c = f\\lambda \\qquad c = \\dfrac{1}{\\sqrt{\\varepsilon_0\\mu_0}}',
          color: C.yellow,
          lines: [
            ['f \\propto 1/\\lambda'],
            ['E = cB \\text{ in the wave}', C.orange],
            ['c = 3.00\\times 10^{8}\\ \\text{m/s},\\ f\\ [\\text{Hz}],\\ \\lambda\\ [\\text{m}]', C.muted],
          ],
        });
      },
      steps: [
        {
          say: 'Waves: $c = f\\lambda${c equals f lambda}. All light travels at $c${c} in vacuum, so frequency and wavelength are inversely proportional.',
          do: async (s, o) => {
            await s.all(o.name.fadeIn(), o.eq.write());
            await o.lines[0].fadeIn();
          },
        },
        { say: 'And the value of $c${c} is set by the electric and magnetic constants.', do: (s, o) => s.all(o.lines[1].fadeIn(), o.lines[2].fadeIn()) },
      ],
    },
    {
      id: 'photon-energy',
      title: 'Photon energy',
      scene(s) {
        return eqSlide(s, {
          name: 'Photon energy',
          eq: 'E = hf = \\dfrac{hc}{\\lambda}',
          color: C.yellow,
          lines: [
            ['\\text{blue photon} > \\text{red photon, whatever the brightness}', C.blue],
            [`hc = ${num(HC_EVNM, 4)}\\ \\text{eV nm}`, C.muted],
          ],
        });
      },
      steps: [
        {
          say: 'And photon energy: $E = hf${E equals h f}, or $hc/\\lambda${h c over lambda}. Light comes in photons whose energy is proportional to frequency.',
          do: (s, o) => s.all(o.name.fadeIn(), o.eq.write()),
        },
        { say: 'Blue photons carry more energy than red ones, regardless of brightness.', do: (s, o) => o.lines[0].fadeIn() },
        { say: 'A handy shortcut: $hc${h c} is about twelve hundred forty electron-volt nanometers.', do: (s, o) => o.lines[1].fadeIn() },
      ],
    },
    // ------------------------------------------------ the rest of the sheet
    {
      id: 'sheet-circuits',
      title: 'The rest of the sheet: storing energy and time',
      scene(s) {
        const rows = sheetSlide(s, [
          ['capacitor', 'C = Q/V = \\varepsilon_0 A/d \\qquad U = CV^2/2'],
          ['power', 'P = IV = I^2 R = V^2/R'],
          ['RC circuit', 'q = Q_0\\,e^{-t/\\tau},\\quad \\tau = RC', C.teal],
          ['sources of B', '\\oint \\vec B\\cdot d\\vec l = \\mu_0 I_{\\text{enc}} \\qquad B_{\\text{sol}} = \\mu_0 n I', C.purple],
          ['inductor', '\\mathcal{E} = -L\\,dI/dt \\qquad U = LI^2/2'],
          ['RL circuit', '\\tau = L/R', C.teal],
          ['LC circuit', '\\omega_0 = 1/\\sqrt{LC}', C.teal],
        ]);
        return { rows };
      },
      steps: [
        {
          say: 'The core eight are the skeleton; a full sheet needs a few more. A capacitor stores charge in proportion to voltage, $C = Q/V${C equals Q over V}, and stores energy one half $CV^2${C V squared}. Circuit power is current times voltage.',
          do: (s, o) => s.stagger([() => o.rows[0].fadeIn(), () => o.rows[1].fadeIn()], 900),
          hold: 2500,
        },
        {
          say: "Then the equations with time in them. Charging or discharging through a resistor is exponential, with time constant $RC${R C}. Magnetic fields come from currents through Ampere's law; inside a solenoid, $B = \\mu_0 nI${B equals mu naught n I}.",
          do: (s, o) => s.stagger([() => o.rows[2].fadeIn(), () => o.rows[3].fadeIn()], 900),
          hold: 2500,
        },
        {
          say: 'An inductor opposes changes in current, stores one half $LI^2${L I squared}, and gives an exponential with time constant $L/R${L over R}. Put an inductor with a capacitor, and the charge oscillates at one over the square root of $LC${L C}.',
          do: (s, o) => s.stagger([() => o.rows[4].fadeIn(), () => o.rows[5].fadeIn(), () => o.rows[6].fadeIn()], 900),
          hold: 2500,
        },
      ],
    },
    {
      id: 'sheet-light-quantum',
      title: 'The rest of the sheet: optics and the quantum',
      scene(s) {
        const rows = sheetSlide(s, [
          ['refraction', 'n_1\\sin\\theta_1 = n_2\\sin\\theta_2 \\qquad v = c/n', C.yellow],
          ['thin lens', '1/f = 1/d_o + 1/d_i \\qquad m = -d_i/d_o'],
          ['two slits', 'd\\sin\\theta = m\\lambda\\ \\ (\\text{bright})', C.yellow],
          ['one slit', 'a\\sin\\theta = m\\lambda\\ \\ (\\text{dark})', C.yellow],
          ['photoelectric', 'K_{\\max} = hf - \\phi = eV_0', C.green],
          ['hydrogen', 'E_n = -13.6\\ \\text{eV}/n^2'],
          ['matter waves', '\\lambda = h/p \\qquad \\Delta x\\,\\Delta p \\ge \\hbar/2'],
          ['nuclei', 'E_B = (\\Delta m)c^2 \\qquad N = N_0\\, 2^{-t/T_{1/2}}', C.red],
        ]);
        return { rows };
      },
      steps: [
        {
          say: 'Optics adds three. Snell\'s law for refraction, the thin-lens equation for images, and the slit conditions: bright fringes for two slits, dark ones for a single slit, both written with $\\sin\\theta${sine theta}.',
          do: (s, o) => s.stagger([() => o.rows[0].fadeIn(), () => o.rows[1].fadeIn(), () => s.all(o.rows[2].fadeIn(), o.rows[3].fadeIn())], 900),
          hold: 3000,
        },
        {
          say: "The quantum chapters add the photoelectric equation, hydrogen's levels with de Broglie's wavelength and the uncertainty principle, and for nuclei, binding energy from the mass defect and the half-life law.",
          do: (s, o) => s.stagger([() => o.rows[4].fadeIn(), () => s.all(o.rows[5].fadeIn(), o.rows[6].fadeIn()), () => o.rows[7].fadeIn()], 900),
          hold: 3000,
        },
        {
          say: 'Every one of these reads the same way as the core eight: what it relates, how it scales, and its units.',
          do: (s, o) => s.all(...o.rows.map((r) => r.indicate())),
        },
      ],
    },
    // ------------------------------------------------ scaling tries
    {
      id: 'wire-distance',
      kind: 'try',
      title: 'Three times farther from a wire',
      say: 'A magnetic ratio question.',
      prompt: 'You move from $r$ to $3r$ away from a long straight current. The magnetic field is multiplied by:',
      answer: { type: 'choice', value: 'third' },
      choices: [
        { id: 'third', label: `$${factorText(WIRE_B_FACTOR)}$`, why: 'Right: $B = \\mu_0 I/(2\\pi r) \\propto 1/r$.' },
        { id: 'ninth', label: '$1/9$', why: 'That is inverse square, like a point charge. A long wire falls only as $1/r$.' },
        { id: 'same', label: '$1$', why: 'The field of a wire does fall off; only the sheet and solenoid fields are uniform.' },
        { id: 'three', label: '$3$', why: 'The field gets weaker farther away, not stronger.' },
      ],
      hint: 'What power of $r$ is in $B = \\mu_0 I/(2\\pi r)$?',
      solution: [
        'Long straight wire: $B = \\mu_0 I/(2\\pi r)$, so $B \\propto r^{-1}$ with $I$ fixed.',
        `Distance $\\times 3$ gives $B \\times 3^{-1} = ${factorText(WIRE_B_FACTOR)}$.`,
        'Check: a line of current spreads its field over circles of circumference $2\\pi r$, so it falls more gently than a point charge\'s $1/r^2$.',
      ],
    },
    {
      id: 'cap-gap',
      kind: 'try',
      title: 'Halve the gap',
      say: 'Capacitor scaling.',
      prompt: 'The gap between the plates of a parallel-plate capacitor is halved, area unchanged. Its capacitance:',
      answer: { type: 'choice', value: 'double' },
      choices: [
        { id: 'double', label: `is multiplied by ${factorText(CAP_FACTOR)}`, why: 'Right: $C = \\varepsilon_0 A/d$, so a smaller gap stores more charge per volt.' },
        { id: 'half', label: 'is halved', why: '$d$ is in the denominator: smaller $d$, larger $C$.' },
        { id: 'four', label: 'is multiplied by 4', why: '$d$ appears to the first power, not squared.' },
        { id: 'same', label: 'is unchanged; only the area matters', why: 'Both $A$ and $d$ set $C$.' },
      ],
      hint: '$C = \\varepsilon_0 A/d$.',
      solution: [
        'Parallel plates: $C = \\varepsilon_0 A/d$, so with $A$ fixed, $C \\propto d^{-1}$.',
        `Gap $\\times \\tfrac12$ gives $C \\times (1/2)^{-1} = ${factorText(CAP_FACTOR)}$.`,
        'Check: at a given voltage the field $V/d$ doubles in the smaller gap, so the plates hold twice the charge per volt.',
      ],
    },
    {
      id: 'photon-half',
      kind: 'try',
      title: 'Half the wavelength',
      say: 'Photon scaling.',
      prompt: 'Light of $600\\ \\text{nm}$ is replaced by light of $300\\ \\text{nm}$. The energy of each photon is multiplied by:',
      answer: { type: 'choice', value: 'two' },
      choices: [
        { id: 'two', label: `$${factorText(PHOTON_FACTOR)}$`, why: 'Right: $E = hc/\\lambda$, so half the wavelength means twice the energy.' },
        { id: 'half', label: '$1/2$', why: 'Shorter wavelength means more energy per photon, not less.' },
        { id: 'four', label: '$4$', why: '$\\lambda$ appears to the first power.' },
        { id: 'bright', label: 'It depends on the brightness', why: 'Brightness changes how many photons, not the energy of each.' },
      ],
      hint: '$E = hc/\\lambda$.',
      solution: [
        'One photon: $E = hc/\\lambda$, so $E \\propto \\lambda^{-1}$; brightness does not enter.',
        `Wavelength $\\times \\tfrac12$ gives $E \\times (1/2)^{-1} = ${factorText(PHOTON_FACTOR)}$.`,
        `Check with $hc \\approx 1240$ eV·nm: $1240/600 = ${num(photonEnergy(600e-9) / EV, 3)}$ eV and $1240/300 = ${num(photonEnergy(300e-9) / EV, 3)}$ eV.`,
      ],
    },
    {
      id: 'decay-four',
      kind: 'try',
      title: 'Four half-lives',
      say: 'An exponential, not a power.',
      prompt: 'After four half-lives, what fraction of a radioactive sample remains?',
      answer: { type: 'choice', value: 'sixteenth' },
      choices: [
        { id: 'sixteenth', label: `$${factorText(DECAY_4)}$`, why: 'Right: each half-life multiplies $N$ by $1/2$: $(1/2)^4$.' },
        { id: 'eighth', label: '$1/8$', why: 'That is three half-lives.' },
        { id: 'quarter', label: '$1/4$', why: 'That is two half-lives, or dividing by the number of half-lives instead of halving that many times.' },
        { id: 'zero', label: '$0$: four half-lives is two full lives', why: 'Halving never reaches zero; each step halves what is left.' },
      ],
      hint: 'Halve four times.',
      solution: [
        'Decay law: $N/N_0 = (1/2)^{t/T_{1/2}}$, an exponential: each half-life multiplies what is left by $1/2$.',
        `With $t/T_{1/2} = 4$: $(1/2)^4 = ${factorText(DECAY_4)} = ${DECAY_4}$.`,
        'Check: $1 \\to \\tfrac12 \\to \\tfrac14 \\to \\tfrac18 \\to \\tfrac1{16}$; it never reaches zero.',
      ],
    },
    {
      id: 'units-ev',
      kind: 'try',
      title: 'Volts or electron-volts?',
      say: 'A unit trap.',
      prompt: 'An electron is accelerated across $5\\ \\text{V}$. Which statement about units is right?',
      answer: { type: 'choice', value: 'ev' },
      choices: [
        { id: 'ev', label: `It gains $5\\ \\text{eV} = ${sciT(5 * EV)}\\ \\text{J}$ of kinetic energy`, why: 'Right: $\\Delta K = |q|\\Delta V = e \\times 5\\ \\text{V} = 5\\ \\text{eV}$.' },
        { id: 'v', label: 'It gains $5\\ \\text{V}$ of energy', why: 'Volts are energy per charge, not energy.' },
        { id: 'j', label: 'It gains $5\\ \\text{J}$', why: `That treats the charge as 1 C. One elementary charge across 5 V gains only $5e = ${sciT(5 * EV)}$ J.` },
        { id: 'none', label: 'It gains nothing; potential is not energy', why: '$\\Delta U = q\\Delta V$ turns potential into energy.' },
      ],
      hint: '$\\Delta U = q\\Delta V$, with $q = e$.',
      solution: [
        'Volts measure energy per charge (J/C); the electron-volt is a unit of energy: the energy one elementary charge gains across 1 V.',
        'Energy conservation: the potential energy lost becomes kinetic, $\\Delta K = |q|\\,\\Delta V$ with $|q| = e$.',
        `$\\Delta K = e(5\\ \\text{V}) = 5\\ \\text{eV} = 5 \\times 1.602\\times 10^{-19}\\ \\text{J} = ${sciT(5 * EV)}\\ \\text{J}$.`,
      ],
    },
    {
      id: 'units-traps',
      title: 'Unit traps that cost points',
      scene(s) {
        const rows = [
          ['\\mu = 10^{-6},\\ \\text{n} = 10^{-9},\\ \\text{p} = 10^{-12}', C.ink],
          ['1\\ \\text{cm}^2 = 10^{-4}\\ \\text{m}^2 \\ (\\text{not } 10^{-2})', C.red],
          ['\\text{eV is energy; V is energy per charge}', C.teal],
        ].map(([t, c], i) => s.tex(t, { x: 480, y: 150 + i * 140, size: 36, color: c, visible: false }));
        return { rows };
      },
      steps: [
        { say: 'And the unit traps that cost points. Mind the prefixes: micro is ten to the minus six, nano ten to the minus nine, pico ten to the minus twelve.', do: (s, o) => o.rows[0].fadeIn() },
        { say: 'Square centimeters convert with ten to the minus four, not minus two.', do: (s, o) => o.rows[1].fadeIn() },
        { say: 'And electron-volts are energy, while volts are energy per charge: an electron crossing five volts gains five electron-volts.', do: (s, o) => o.rows[2].fadeIn() },
      ],
    },
    {
      id: 'scaling-blanks',
      kind: 'blanks',
      title: 'Multiply the factors',
      say: 'Fill in each factor.',
      prompt: 'Fill in the factor by which each output changes.',
      lines: [
        [{ tex: 'F = \\dfrac{kq_1q_2}{r^2}:\\ q_1 \\times 2,\\ q_2 \\times 3 \\Rightarrow F \\times \\blank{a}', blanks: { a: { answer: { type: 'number', value: BL_COUL, tol: 0.01 } } } }],
        [{ tex: 'F = \\dfrac{kq_1q_2}{r^2}:\\ r \\times 3 \\Rightarrow F \\times \\blank{b}', blanks: { b: { answer: { type: 'number', value: BL_COUL_R, tol: 0.002 }, hint: 'Inverse square.' } } }],
        [{ tex: 'E = \\dfrac{hc}{\\lambda}:\\ \\lambda \\times \\tfrac13 \\Rightarrow E \\times \\blank{c}', blanks: { c: { answer: { type: 'number', value: BL_PHOTON, tol: 0.01 } } } }],
      ],
      solution: [
        'Method: read each input\'s exponent; an input multiplied by $s$ multiplies the output by $s^n$, and several changes multiply together.',
        `$F \\propto q_1 q_2$ (each to the first power): $2 \\times 3 = ${num(BL_COUL, 3)}$.`,
        `$F \\propto r^{-2}$: $3^{-2} = 1/9 \\approx ${num(BL_COUL_R, 3)}$.`,
        `$E \\propto \\lambda^{-1}$: $(1/3)^{-1} = ${num(BL_PHOTON, 3)}$, a shorter wavelength means a more energetic photon.`,
      ],
    },
    {
      id: 'coulomb-workout',
      kind: 'workout',
      title: 'Force between two charges',
      say: 'Put units to work on Coulomb.',
      ...coulombItem(COUL_BASE),
      generate(rand) {
        const pick = (a) => a[Math.floor(rand() * a.length)];
        return coulombItem({ q1: pick([1, 2, 3, 4]), q2: pick([2, 5, 6, 8]), rcm: pick([5, 10, 15, 20]) });
      },
    },
    {
      id: 'cap-workout',
      kind: 'workout',
      title: 'Capacitance of two plates',
      say: 'And the square-centimeter trap.',
      ...capItem(CAP_BASE),
      generate(rand) {
        const pick = (a) => a[Math.floor(rand() * a.length)];
        return capItem({ Acm2: pick([25, 50, 100, 200]), dmm: pick([0.5, 1, 2, 4]) });
      },
    },
    {
      id: 'explain-equations',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, say the sheet in your own words.',
      prompt: 'Pick three equations from the sheet (one power law, one with a cross product or derivative, one exponential). For each, say in words what it relates, how the output scales with one input, and its units.',
      points: [
        'A power law such as $F = kq_1q_2/r^2$: force grows with each charge and falls as $1/r^2$; doubling $r$ quarters $F$; newtons.',
        "Faraday's law: emf comes from a changing flux, proportional to the rate and the turns, opposing the change; volts. Or $q\\vec v\\times\\vec B$: perpendicular, only moving charges.",
        'An exponential such as decay or $RC$: equal time steps multiply by equal factors (half per half-life).',
        'Units are stated correctly and prefixes or areas converted properly.',
      ],
    },
  ],
};
