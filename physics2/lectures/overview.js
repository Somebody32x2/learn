import { C } from '../../lectern/src/core/stage.js';
import { protonForces, electricArrowLength, HC_EVNM, coulombFactor, scaleFactor, wireField, C as LIGHT_SPEED } from '../model/overview.js';

// ---------------------------------------------------------------- data (every number from the model)

const num = (x, d = 3) => Number(x.toPrecision(d)).toString();
const sci = (x, d = 2) => {
  const e = Math.floor(Math.log10(Math.abs(x)));
  return `${(x / 10 ** e).toFixed(d - 1)}\\times 10^{${e}}`;
};

const PP_FM = protonForces(1e-15); // two protons 1 fm apart
const RATIO = PP_FM.ratio;
const ARROW = electricArrowLength(1e-10); // gravity arrow one atom wide

// blanks: scaling
const BL_COUL = coulombFactor({ r: 2 });
const BL_POT = scaleFactor('potential', 2);
const BL_DECAY = scaleFactor('decay', 3);

// workout: wire field in microtesla
const WIRE = { I: 15, rcm: 3 };
const WIRE_B = wireField(WIRE.I, WIRE.rcm / 100) * 1e6;

// ---------------------------------------------------------------- the semester map

const NODES = [
  ['charge', '\\text{Charge}', 170, 110, C.red],
  ['efield', '\\text{E field}', 480, 110, C.orange],
  ['potential', '\\text{Potential } V', 790, 110, C.ink],
  ['current', '\\text{Current}', 170, 300, C.teal],
  ['bfield', '\\text{B field}', 480, 300, C.purple],
  ['induction', '\\text{Induction}', 790, 300, C.ink],
  ['light', '\\text{Light}', 170, 490, C.yellow],
  ['photons', '\\text{Photons}', 480, 490, C.yellow],
  ['nucleus', '\\text{Nucleus}', 790, 490, C.ink],
];
const POS = Object.fromEntries(NODES.map(([id, , x, y]) => [id, [x, y]]));
const LINKS = [
  ['charge', 'efield'],
  ['efield', 'potential'],
  ['charge', 'current'],
  ['current', 'bfield'],
  ['bfield', 'induction'],
  ['induction', 'light'],
  ['light', 'photons'],
  ['photons', 'nucleus'],
];
const W = 230;
const H = 76;

function edge([a, b]) {
  const [x1, y1] = POS[a];
  const [x2, y2] = POS[b];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const L = Math.hypot(dx, dy);
  // trim to the box borders
  const t = Math.min(dx ? (W / 2 + 8) / Math.abs(dx) : Infinity, dy ? (H / 2 + 8) / Math.abs(dy) : Infinity);
  const ux = dx * t;
  const uy = dy * t;
  return L ? [x1 + ux, y1 + uy, x2 - ux, y2 - uy] : [x1, y1, x2, y2];
}

/** The nine-box semester map; `visible` shows everything at once (for checks). */
function semesterMap(s, { visible = false } = {}) {
  const nodes = Object.fromEntries(
    NODES.map(([id, tex, x, y, color]) => [
      id,
      s.group(
        s.rect(x - W / 2, y - H / 2, W, H, { color, width: 3, radius: 14, visible }),
        s.tex(tex, { x, y, size: 32, color: color === C.yellow ? C.ink : color, visible }),
      ),
    ]),
  );
  const links = LINKS.map((l) => s.arrow(...edge(l), { color: C.muted, width: 3, visible }));
  return { nodes, links };
}

const showNode = (o, id) => o.nodes[id].fadeIn();

// ---------------------------------------------------------------- interlude items

/** Electric force between two protons r fm apart, in N. */
function protonItem({ r }) {
  const F = protonForces(r * 1e-15).electric;
  const g = protonForces(r * 1e-15).gravity;
  return {
    prompt: `Two protons sit $${r}\\ \\text{fm}$ apart ($1\\ \\text{fm} = 10^{-15}\\ \\text{m}$). What is the electric force between them, **in newtons**?`,
    answer: { type: 'number', value: F, tol: F * 0.015 },
    hints: [
      'Two point charges: Coulomb\'s law, $F = k q_1 q_2 / r^2$.',
      'Each proton carries $q = e = 1.602\\times 10^{-19}\\ \\text{C}$; convert femtometers to meters before squaring.',
      `$F = (8.99\\times 10^{9})(1.602\\times 10^{-19})^2 / (${sci(r * r * 1e-30, 3)})$ N.`,
    ],
    solution: [
      'Asked: the size of the electric (Coulomb) force between two protons. Both are positive, so the force is repulsive.',
      `Coulomb's law for point charges: $F = \\dfrac{k q_1 q_2}{r^2}$, with $q_1 = q_2 = e$ and $r = ${r}\\times 10^{-15}\\ \\text{m}$, so $r^2 = ${sci(r * r * 1e-30, 3)}\\ \\text{m}^2$.`,
      `$F = \\dfrac{(8.99\\times 10^{9}\\ \\text{N·m}^2/\\text{C}^2)(1.602\\times 10^{-19}\\ \\text{C})^2}{${sci(r * r * 1e-30, 3)}\\ \\text{m}^2} = \\dfrac{${sci(8.99e9 * 1.602e-19 ** 2, 3)}}{${sci(r * r * 1e-30, 3)}} = ${num(F, 3)}\\ \\text{N}$.`,
      `Check: tens to hundreds of newtons on a single particle, enormous at that scale, which is why nuclei need the strong force. Gravity between them is only $${sci(g, 3)}\\ \\text{N}$: a ratio of $${sci(F / g, 3)}$, the same at any distance.`,
    ],
    rubric: ['Used Coulomb\'s law with $q = e$.', 'Converted fm to m and squared correctly.', 'Gave the force in N.'],
    data: { r },
  };
}
const PROTON_BASE = { r: 2 };

// ---------------------------------------------------------------- lecture

export default {
  id: 'overview',
  title: 'The big picture',
  goals: [
    'See Physics II as one story about one force: the electromagnetic force.',
    'Follow the chain: charge, E field, potential, current, B field, induction, light, photons, nucleus.',
    'Explain why forces act through fields, and why that news travels at the speed of light.',
    'Compare electric and gravitational forces, and see why electromagnetism runs everyday life.',
    'Before picking an equation, identify which link of the chain a problem is about.',
  ],
  beats: [
    // ------------------------------------------------ one force
    {
      id: 'one-force',
      title: 'One force, one story',
      scene(s) {
        const p1 = s.tex('\\text{Physics I: motion,}\\ \\vec F = m\\vec a', { x: 480, y: 120, size: 36, visible: false });
        const p2 = s.tex('\\text{Physics II: the electromagnetic force}', { x: 480, y: 220, size: 38, color: C.orange, visible: false });
        const chain = s.tex('\\text{fields} \\to \\text{circuits} \\to \\text{magnets} \\to \\text{light} \\to \\text{atoms}', { x: 480, y: 340, size: 34, visible: false });
        const tools = s.tex('\\text{same tools: } \\vec F = m\\vec a,\\ \\text{energy},\\ \\text{circular motion}', { x: 480, y: 470, size: 32, color: C.muted, visible: false });
        return { p1, p2, chain, tools };
      },
      steps: [
        {
          say: 'Physics One was about motion, and the forces that cause it. Gravity was the main named force.',
          do: (s, o) => o.p1.write(),
        },
        {
          say: "Physics Two is about one force: the electromagnetic force. And it's about the long chain of things that force builds. Fields, circuits, magnets, light, and finally the quantum rules that govern atoms and nuclei.",
          do: async (s, o) => {
            await o.p2.write();
            await o.chain.fadeIn();
          },
        },
        {
          say: "The ideas are new, but the tools are not. You'll use $F = ma${F equals m a}, energy conservation, and circular motion constantly. What changes is where the force comes from.",
          do: (s, o) => o.tools.fadeIn(),
        },
      ],
    },
    // ------------------------------------------------ the map
    {
      id: 'map-fields',
      title: 'The semester on one page: fields',
      scene(s) {
        return semesterMap(s);
      },
      steps: [
        {
          say: "This map is the semester on one page. Start with charge. A charge makes an electric field in the space around it, and that field pushes on any other charge sitting there.",
          do: async (s, o) => {
            await showNode(o, 'charge');
            await o.links[0].draw();
            await showNode(o, 'efield');
          },
        },
        {
          say: 'Now the same field, told with energy. The potential, $V${V}, is energy per unit charge. It\'s a single number at each point, instead of an arrow.',
          do: async (s, o) => {
            await o.links[1].draw();
            await showNode(o, 'potential');
          },
        },
        {
          say: 'Give charges a closed conducting path and a push, like a battery, and they flow. That flow is current. Circuits are really just bookkeeping: charge is conserved at every junction, and energy is conserved around every loop.',
          do: async (s, o) => {
            await o.links[2].draw();
            await showNode(o, 'current');
          },
        },
      ],
    },
    {
      id: 'map-magnetism',
      title: 'The semester on one page: magnetism and light',
      scene(s) {
        const m = semesterMap(s);
        return m;
      },
      steps: [
        {
          say: 'Next, magnetism. Moving charge makes a magnetic field, and a magnetic field pushes only on moving charge, sideways to its motion. A charge sitting still neither makes nor feels $B${B}.',
          do: async (s, o) => {
            await s.all(...['charge', 'efield', 'potential', 'current'].map((id) => showNode(o, id)), ...o.links.slice(0, 3).map((l) => l.fadeIn()));
            await o.links[3].draw();
            await showNode(o, 'bfield');
          },
        },
        {
          say: "A changing magnetic field makes an electric field. And that field can drive current around a loop with no battery at all. That's how generators, transformers, and inductors work.",
          do: async (s, o) => {
            await o.links[4].draw();
            await showNode(o, 'induction');
          },
        },
        {
          say: 'The last link: a changing electric field also makes a magnetic field. So $E${E} and $B${B} can keep regenerating each other, far from any charge, and the pattern travels at $c${c}. That traveling pattern is light.',
          do: async (s, o) => {
            await o.links[5].draw();
            await showNode(o, 'light');
          },
        },
      ],
    },
    {
      id: 'map-quantum',
      title: 'The semester on one page: photons and nuclei',
      scene(s) {
        const m = semesterMap(s);
        const ehf = s.tex('E = hf', { x: 480, y: 552, size: 30, color: C.muted, visible: false });
        const mc2 = s.tex('E = mc^2', { x: 790, y: 552, size: 30, color: C.muted, visible: false });
        return { ...m, ehf, mc2 };
      },
      steps: [
        {
          say: 'Light also arrives in lumps: photons, each with energy $E = hf${E equals h f}. The same lumpiness explains why atoms give off sharp colors, and why electrons can behave like waves.',
          do: async (s, o) => {
            await s.all(...NODES.slice(0, 7).map(([id]) => showNode(o, id)), ...o.links.slice(0, 6).map((l) => l.fadeIn()));
            await o.links[6].draw();
            await s.all(showNode(o, 'photons'), o.ehf.fadeIn());
          },
        },
        {
          say: 'Finally, zoom into the atom, to the nucleus. Two protons one femtometer apart repel with about two hundred thirty newtons. Yet nuclei hold together, so there must be an even stronger force.',
          do: async (s, o) => {
            await o.links[7].draw();
            await showNode(o, 'nucleus');
          },
        },
        {
          say: 'And in nuclear reactions, mass turns into energy, through $E = mc^2${E equals m c squared}.',
          do: (s, o) => o.mc2.fadeIn(),
        },
      ],
    },
    {
      id: 'b-source',
      kind: 'try',
      title: 'What makes a magnetic field?',
      say: 'Check the magnetism link on the map.',
      prompt: 'In the storyline of this course, what creates a magnetic field?',
      answer: { type: 'choice', value: 'moving' },
      choices: [
        { id: 'any', label: 'Any charge, whether it moves or not', why: 'A charge at rest makes only an electric field. It takes motion to make $B$.' },
        { id: 'moving', label: 'Moving charge (current), and also a changing electric field', why: 'Right: currents make $B$, and Maxwell added that a changing $E$ does too.' },
        { id: 'iron', label: 'Only iron and other magnetic materials', why: 'Iron is magnetic because of the spinning and orbiting electrons inside it: moving charge again. A plain current in copper makes $B$ too.' },
        { id: 'battery', label: 'Only a battery connected in a closed circuit', why: 'A battery matters only because it makes current flow. Any moving charge, a beam of electrons in vacuum included, makes $B$.' },
      ],
      hint: 'Does a charge sitting still make a magnetic field?',
      solution: [
        'A charge at rest makes only an electric field: with nothing moving, there is no $B$.',
        '**Moving** charge makes a magnetic field: a current in a wire, a beam of electrons, or the spinning and orbiting electrons inside iron (which is why iron can be a magnet at all).',
        'Maxwell added that a **changing electric field** does too, the piece that makes light possible. A battery matters only because it makes current flow.',
      ],
    },
    {
      id: 'light',
      kind: 'try',
      title: 'What is light?',
      say: 'Now the light link.',
      prompt: 'What is light, in the language of this course?',
      answer: { type: 'choice', value: 'fields' },
      choices: [
        { id: 'particles', label: 'A stream of tiny charged particles thrown off by hot objects', why: 'Photons are not charged: they carry energy $E = hf$ but no charge.' },
        { id: 'fields', label: 'Electric and magnetic fields regenerating each other, launched by accelerating charges and traveling at $c$', why: 'Right: changing $B$ makes $E$, changing $E$ makes $B$, and the pattern travels at $c$.' },
        { id: 'static', label: 'The static electric field of a charge, spreading outward', why: 'A charge at rest has a field, but nothing travels. The charge has to accelerate.' },
        { id: 'bonly', label: 'A magnetic field on its own, moving at $c$', why: 'A changing $B$ always makes an $E$: the two travel together, never alone.' },
      ],
      hint: 'Which two links of the map feed each other?',
      solution: [
        'Two links feed each other: a changing $B$ makes $E$ (induction) and a changing $E$ makes $B$ (Maxwell).',
        `Once a charge shakes, the two fields keep regenerating each other and the pattern travels at $c = ${sci(LIGHT_SPEED, 3)}\\ \\text{m/s}$.`,
        'A charge at rest has a field, but nothing travels. Photons carry energy $E = hf$ but no charge.',
      ],
    },
    {
      id: 'induction-pick',
      kind: 'try',
      title: 'Find the generator link',
      say: 'Find the generator principle on the map.',
      prompt: 'Which box on the map says a **changing magnetic field makes an electric field**, the principle behind every generator?',
      figure(s) {
        semesterMap(s, { visible: true });
      },
      answer: { type: 'choice', value: 'induction' },
      choices: [
        { id: 'induction', label: 'Induction', why: 'Right: Faraday\'s law. The changing $B$ through a coil makes an electric field that pushes current around it.' },
        { id: 'bfield', label: 'B field', why: 'That box is where moving charge makes $B$. The question asks what a *changing* $B$ makes.' },
        { id: 'current', label: 'Current', why: 'Current is the flow of charge; it can be the result of induction, but it is not the principle.' },
        { id: 'light', label: 'Light', why: 'Light needs induction plus Maxwell\'s changing-$E$ piece; the single link asked for comes before it.' },
      ],
      hint: 'Spin a magnet near a coil, with no battery. What is that called?',
      solution: [
        'Asked for the link whose input is a **changing** $B$ and whose output is an $E$. The B-field box makes $B$ from current; it does not say what a changing $B$ does.',
        'That is **induction** (Faraday\'s law). Spin a magnet near a coil and the changing $B$ through the coil makes an electric field that pushes current around it.',
        'Its mirror image, the changing-$E$ piece Maxwell added, completes the pair, and together the two give light.',
      ],
    },
    // ------------------------------------------------ fields
    {
      id: 'fields',
      title: 'Forces act through fields',
      scene(s) {
        const src = s.dot(200, 300, { color: C.red, visible: false });
        const srcL = s.tex('\\text{source}', { x: 200, y: 150, size: 30, color: C.red, visible: false });
        const field = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
          const a = (k * Math.PI) / 4;
          return s.arrow(200 + 30 * Math.cos(a), 300 + 30 * Math.sin(a), 200 + 110 * Math.cos(a), 300 + 110 * Math.sin(a), { color: C.orange, width: 3, visible: false });
        });
        const test = s.dot(560, 300, { color: C.red, visible: false });
        const F = s.arrow(560, 300, 700, 300, { color: C.ink, width: 6, visible: false });
        const rules = s.tex('q \\to \\vec E,\\quad \\text{moving } q \\to \\vec B,\\quad \\dot{\\vec B} \\to \\vec E,\\quad \\dot{\\vec E} \\to \\vec B', { x: 480, y: 500, size: 32, visible: false });
        return { src, srcL, field, test, F, rules };
      },
      steps: [
        {
          say: 'If you remember one idea from this course, make it this. Forces act through fields. A source makes a field everywhere around it.',
          do: async (s, o) => {
            await s.all(o.src.draw(), o.srcL.fadeIn());
            await s.stagger(o.field.map((a) => () => a.draw()), 100);
          },
        },
        {
          say: 'And anything that responds to that field feels a force right where it sits.',
          do: async (s, o) => {
            await o.test.draw();
            await o.F.draw();
          },
        },
        {
          say: 'Charges make $E${E}. Moving charges make $B${B}. Changing $B${B} makes $E${E}, and changing $E${E} makes $B${B}. Most problems come down to one of two questions: find the field from these sources, or find the force or motion this field causes.',
          do: (s, o) => o.rules.write(),
        },
      ],
    },
    {
      id: 'messenger',
      title: 'The field is the messenger',
      scene(s) {
        const q = s.dot(190, 300, { color: C.red, visible: false });
        const ring = s.circle(190, 300, 20, { color: C.muted, dash: true, width: 3, visible: false });
        const cL = s.tex('\\text{news spreads at } c', { x: 660, y: 220, size: 32, color: C.muted, visible: false });
        const kink = s.tex('\\text{kink} \\Rightarrow \\text{energy carried away}', { x: 660, y: 390, size: 32, color: C.yellow, visible: false });
        return { q, ring, cL, kink };
      },
      steps: [
        {
          say: "So why bother with a middleman? Coulomb's law looks like instant action at a distance: move one charge, and the other feels it at once. But that's not how it works.",
          do: (s, o) => o.q.draw(),
        },
        {
          say: 'If you shake a charge, the far-away field only finds out after a delay, because the news travels outward at the speed of light.',
          do: async (s, o) => {
            await o.q.moveTo(220, 300, { duration: 300 });
            await s.all(o.ring.fadeIn(), o.cL.fadeIn());
            await o.ring.resize(220, 300, 170, { duration: 2200 });
          },
        },
        {
          say: "Between the old field and the new one there's a kink, and that kink carries energy away. A charge that keeps wiggling sends out a whole train of kinks: a wave. And it's why the field is a real physical thing, not just bookkeeping.",
          do: (s, o) => o.kink.fadeIn(),
        },
      ],
    },
    {
      id: 'shake-news',
      kind: 'try',
      title: 'Shake a charge',
      say: 'Test the messenger idea.',
      prompt: 'A charge on Earth is suddenly shoved. A detector of its electric field sits on the Moon, about 1.3 light-seconds away. When does the detector notice?',
      answer: { type: 'choice', value: 'delay' },
      choices: [
        { id: 'instant', label: 'Instantly: Coulomb\'s law has no time in it', why: 'Coulomb\'s law is the static answer. The change in the field spreads out at the speed of light.' },
        { id: 'delay', label: 'About 1.3 s later, when the change in the field arrives at $c$', why: 'Right: the news of the shove travels outward at $c$, as a kink in the field.' },
        { id: 'never', label: 'Never: the field of one charge is too weak to change', why: 'Weak or not, the field everywhere eventually updates; the update moves at $c$.' },
        { id: 'sound', label: 'Much later, at the speed of sound in the field', why: 'Fields need no medium; there is no sound speed. The news moves at $c$.' },
      ],
      hint: 'How fast does news travel through a field?',
      solution: [
        'Coulomb\'s law describes the field of a charge that has been sitting still; it says nothing about how fast a **change** spreads.',
        'A change in the field travels outward at the speed of light, $c$, as a kink in the field lines.',
        'A light-second is the distance light covers in one second, so at 1.3 light-seconds the detector notices $t = d/c \\approx 1.3$ s after the shove.',
        'Check: that is the same delay as for a radio message to the Moon, because a radio wave is exactly such a moving kink.',
      ],
    },
    // ------------------------------------------------ electric vs gravity
    {
      id: 'vs-gravity',
      title: 'Why electromagnetism runs everyday life',
      scene(s) {
        const fe = s.tex('F_E = \\dfrac{k e^2}{r^2}', { x: 240, y: 130, size: 40, color: C.red, visible: false });
        const fg = s.tex('F_G = \\dfrac{G m_p^2}{r^2}', { x: 720, y: 130, size: 40, color: C.muted, visible: false });
        const ratio = s.tex(`\\dfrac{F_E}{F_G} = \\dfrac{k e^2}{G m_p^2} = ${sci(RATIO, 3)}`, { x: 480, y: 290, size: 42, visible: false });
        const arrow = s.tex(`\\text{gravity arrow } 10^{-10}\\ \\text{m} \\Rightarrow \\text{electric arrow } ${sci(ARROW, 2)}\\ \\text{m}`, { x: 480, y: 430, size: 30, visible: false });
        const neutral = s.tex('\\text{matter is neutral: charges cancel, mass adds}', { x: 480, y: 520, size: 30, color: C.muted, visible: false });
        return { fe, fg, ratio, arrow, neutral };
      },
      steps: [
        {
          say: "Gravity was the star of Physics One, so it's worth seeing just how weak it is. Take two protons. They repel electrically, and they attract gravitationally.",
          do: (s, o) => s.all(o.fe.write(), o.fg.write()),
        },
        {
          say: "Both forces fall off as one over $r^2${r squared}, so their ratio doesn't depend on distance at all. The electric force wins by a factor of about ten to the thirty-six.",
          do: (s, o) => o.ratio.write(),
        },
        {
          say: 'To picture that: if you drew the gravity arrow one atom wide, the electric arrow would be about ten to the twenty-six meters long. That\'s roughly the size of the observable universe.',
          do: (s, o) => o.arrow.fadeIn(),
        },
        {
          say: 'Gravity only wins for planets because matter is almost perfectly neutral. Positive and negative charges cancel, while mass only adds up. And every contact force from Physics One is really electric force between the outer electrons of atoms.',
          do: (s, o) => o.neutral.fadeIn(),
        },
      ],
    },
    {
      id: 'ratio-distance',
      kind: 'try',
      title: 'Does the ratio change?',
      say: 'A question about that famous ratio.',
      prompt: 'Two protons are moved from $1\\ \\text{fm}$ apart to $1\\ \\text{m}$ apart. The ratio of electric to gravitational force between them:',
      answer: { type: 'choice', value: 'same' },
      choices: [
        { id: 'same', label: `stays $${sci(RATIO, 2)}$`, why: 'Right: both forces fall as $1/r^2$, so $r$ cancels from the ratio.' },
        { id: 'bigger', label: 'grows, since electric force has longer reach', why: 'Both have the same $1/r^2$ reach; neither outlasts the other.' },
        { id: 'smaller', label: 'shrinks, since gravity wins at large distances', why: 'Gravity wins for planets only because they are neutral, not because of distance.' },
        { id: 'one', label: 'approaches 1', why: 'The ratio $ke^2/(Gm_p^2)$ has no $r$ in it at all.' },
      ],
      hint: 'How does each force depend on $r$?',
      solution: [
        'Coulomb: $F_E = ke^2/r^2$. Newton\'s gravity: $F_G = Gm_p^2/r^2$. Both are inverse-square laws.',
        `Divide: $\\dfrac{F_E}{F_G} = \\dfrac{ke^2/r^2}{Gm_p^2/r^2} = \\dfrac{ke^2}{Gm_p^2} = ${sci(RATIO, 3)}$: the $r^2$ cancels.`,
        'So the ratio is the same at 1 fm and at 1 m. Check: gravity wins for planets only because their charges cancel, not because of distance.',
      ],
    },
    {
      id: 'contact-force',
      kind: 'try',
      title: 'What is a normal force?',
      say: 'Look back at Physics One with new eyes.',
      prompt: 'A book rests on a table. At the level of atoms, the normal force pushing up on the book is:',
      answer: { type: 'choice', value: 'electric' },
      choices: [
        { id: 'electric', label: 'electric repulsion between the outer electrons of the atoms', why: 'Right: every contact force from Physics One is electric force between atoms.' },
        { id: 'gravity', label: 'the table\'s gravity pulling up on the book', why: 'Gravity is far too weak (between two protons it is $10^{36}$ times weaker than the electric force), and the table\'s gravity pulls the book down toward it, not up.' },
        { id: 'nuclear', label: 'the strong nuclear force', why: 'The nuclear force reaches only a few femtometers; atoms in contact are far farther apart.' },
        { id: 'magnetic', label: 'magnetism of the table', why: 'Wooden tables are not magnets; the push comes from electrons repelling.' },
      ],
      hint: 'Which force acts between atoms that do not merge?',
      solution: [
        'When the book\'s atoms are pressed against the table\'s, their outer electron clouds overlap slightly and repel electrically; that repulsion, summed over countless atoms, is the normal force.',
        'The same is true of friction, tension and the push of your hand: all electric forces between atoms.',
        'Check the alternatives: gravity is far too weak, nuclear forces reach only femtometers (atoms are $10^{-10}$ m apart), and a wooden table is not a magnet.',
      ],
    },
    {
      id: 'proton-workout',
      kind: 'workout',
      title: 'Two protons in a nucleus',
      say: 'Put a number on the nucleus link.',
      ...protonItem(PROTON_BASE),
      generate(rand) {
        return protonItem({ r: [1, 2, 3, 4, 5][Math.floor(rand() * 5)] });
      },
    },
    // ------------------------------------------------ carries over
    {
      id: 'carries-over',
      title: 'What carries over, and what is new',
      scene(s) {
        const rows = [
          ['\\vec F = m\\vec a', '\\text{plus E and B forces}'],
          ['\\text{work, } U', '\\text{voltage, circuit power}'],
          ['\\text{circular motion}', '\\text{charge in a } \\vec B'],
          ['\\text{mass on a spring}', 'LC\\ \\text{circuit}'],
          ['\\text{waves}', '\\text{light, matter waves}'],
        ].map(([a, b], i) => s.group(
          s.tex(a, { x: 60, y: 90 + i * 80, size: 32, anchor: [0, 0.5], visible: false }),
          s.tex(`\\to\\ ${b}`, { x: 400, y: 90 + i * 80, size: 32, color: C.muted, anchor: [0, 0.5], visible: false }),
        ));
        const fresh = s.tex('\\text{new: } \\times\\ \\text{cross product, flux, integrals, } e^{-t/\\tau}', { x: 480, y: 520, size: 30, color: C.green, visible: false });
        return { rows, fresh };
      },
      steps: [
        {
          say: 'A lot carries over from Physics One. Free-body diagrams and $F = ma${F equals m a} work unchanged; electric and magnetic forces are just new entries. Work and potential energy become voltage and circuit power.',
          do: (s, o) => s.stagger([() => o.rows[0].fadeIn(), () => o.rows[1].fadeIn()], 900),
        },
        {
          say: 'A charge moving across a magnetic field goes in a circle, so circular motion is back. An $LC${L C} circuit is a mass on a spring, with charge sloshing instead of position. And waves return as light, and as matter waves.',
          do: (s, o) => s.stagger([() => o.rows[2].fadeIn(), () => o.rows[3].fadeIn(), () => o.rows[4].fadeIn()], 900),
        },
        {
          say: 'There are a few new tools, too. The cross product, which gives the magnetic force. Flux: how much field passes through a surface. Integrals, which just mean adding up every little piece. And exponentials: equal time steps, equal fractions.',
          do: (s, o) => o.fresh.fadeIn(),
        },
      ],
    },
    {
      id: 'lc-analog',
      kind: 'try',
      title: 'Which Physics I system?',
      say: 'Match a new circuit to an old friend.',
      prompt: 'An $LC$ circuit, where charge sloshes back and forth between a capacitor and an inductor, behaves like which Physics I system?',
      answer: { type: 'choice', value: 'spring' },
      choices: [
        { id: 'spring', label: 'A mass on a spring', why: 'Right: charge plays the role of position, and the energy swaps between two stores, just as it does between kinetic and spring energy.' },
        { id: 'fall', label: 'A ball in free fall', why: 'Free fall goes one way and never returns. The $LC$ charge oscillates.' },
        { id: 'friction', label: 'A block sliding to a stop on a rough floor', why: 'That is losing energy, like a resistor. An ideal $LC$ circuit keeps its energy and oscillates.' },
        { id: 'orbit', label: 'A planet in a circular orbit at constant speed', why: 'Close in spirit (it repeats), but nothing swaps back and forth; the spring is the match.' },
      ],
      hint: 'What oscillates, swapping energy between two stores?',
      solution: [
        'In an $LC$ circuit, charge sloshes between the capacitor and the inductor, and energy swaps between the capacitor\'s electric store and the inductor\'s magnetic store, with no loss in the ideal case.',
        'A mass on a spring does the same: energy swaps between spring potential energy and kinetic energy. Charge plays position, current plays velocity.',
        'Check: both are simple harmonic oscillators, so both repeat at a fixed frequency, which a falling ball or a sliding block never does.',
      ],
    },
    {
      id: 'scaling-blanks',
      kind: 'blanks',
      title: 'Equal steps, equal factors',
      say: 'Recognize how the big equations scale.',
      prompt: 'Fill in the factor by which each quantity changes.',
      lines: [
        [{ tex: 'F = \\dfrac{kq_1q_2}{r^2}:\\ r \\to 2r \\Rightarrow F \\times \\blank{a}', blanks: { a: { answer: { type: 'number', value: BL_COUL, tol: 0.005 } } } }],
        [{ tex: 'V = \\dfrac{kq}{r}:\\ r \\to 2r \\Rightarrow V \\times \\blank{b}', blanks: { b: { answer: { type: 'number', value: BL_POT, tol: 0.005 } } } }],
        [{ tex: 'N = N_0 (1/2)^{t/T}:\\ t = 3T \\Rightarrow N/N_0 = \\blank{c}', blanks: { c: { answer: { type: 'number', value: BL_DECAY, tol: 0.003 }, hint: 'Halve three times.' } } }],
      ],
      solution: [
        'Method: a power law $y \\propto x^n$ multiplies $y$ by $2^n$ when $x$ doubles; everything else in the formula is held fixed.',
        `Coulomb force goes as $1/r^2$ ($n = -2$): doubling $r$ gives $2^{-2} = 1/4 = ${BL_COUL}$.`,
        `Point-charge potential goes as $1/r$ ($n = -1$): $2^{-1} = 1/2 = ${BL_POT}$.`,
        `Decay is exponential: each half-life multiplies by $1/2$, so three give $(1/2)^3 = ${BL_DECAY}$ (equal time steps, equal factors).`,
      ],
    },
    // ------------------------------------------------ sizes and equations
    {
      id: 'scales',
      title: 'The sizes involved',
      scene(s) {
        const ticks = [
          ['10^{-15}', '\\text{nucleus}'],
          ['10^{-10}', '\\text{atom}'],
          ['5\\times 10^{-7}', '\\text{visible light}'],
          ['10^{-1}', '\\text{circuit}'],
          ['10^{2}', '\\text{radio}'],
        ].map(([v, n], i) => s.group(
          s.tex(`${v}\\ \\text{m}`, { x: 120 + i * 180, y: 260, size: 30, visible: false }),
          s.tex(n, { x: 120 + i * 180, y: 340, size: 30, color: i === 2 ? C.yellow : C.muted, visible: false }),
        ));
        const axis = s.arrow(60, 300, 920, 300, { color: C.ink, width: 3, visible: false });
        const hc = s.tex(`E_{\\text{photon}}\\,[\\text{eV}] = \\dfrac{${num(HC_EVNM, 4)}}{\\lambda\\,[\\text{nm}]}`, { x: 480, y: 480, size: 36, color: C.yellow, visible: false });
        return { ticks, axis, hc };
      },
      steps: [
        {
          say: 'This course covers a huge range of sizes: from circuits you can hold, down to nuclei a hundred thousand times smaller than an atom.',
          do: async (s, o) => {
            await o.axis.draw();
            await s.stagger(o.ticks.map((t) => () => t.fadeIn()), 300);
          },
        },
        {
          say: 'Light ties those scales together. Its wavelength sets which details a wave can resolve, and its photon energy sets which atomic jumps it can drive.',
          do: (s, o) => s.all(o.ticks[2].indicate(), o.hc.write()),
        },
      ],
    },
    {
      id: 'photon-workout',
      kind: 'workout',
      title: 'Energy of a visible photon',
      say: 'Use the light-to-atom link with numbers.',
      ...photonItem({ nm: 500 }),
      generate(rand) {
        return photonItem({ nm: 400 + 10 * Math.floor(rand() * 31) });
      },
    },
    {
      id: 'wire-workout',
      kind: 'workout',
      title: 'The field of a wire',
      say: 'One more link with numbers: current makes a magnetic field.',
      prompt: `A long straight wire carries $${WIRE.I}\\ \\text{A}$. What is the magnetic field $${WIRE.rcm}\\ \\text{cm}$ from it, **in microtesla**?`,
      answer: { type: 'number', value: WIRE_B, tol: WIRE_B * 0.015 },
      hints: [
        'A long straight wire: its field circles the wire and falls off as $1/r$.',
        '$B = \\mu_0 I / (2\\pi r)$ with $\\mu_0 = 4\\pi\\times 10^{-7}\\ \\text{T m/A}$ and $r$ in meters.',
        `The $\\pi$ cancels: $B = 2\\times 10^{-7} \\times ${WIRE.I} / ${WIRE.rcm / 100}$ T; then multiply by $10^6$ for μT.`,
      ],
      solution: [
        'Asked: the size of the magnetic field a distance $r$ from a long straight current.',
        `Field of a long straight wire (from Ampère's law): $B = \\dfrac{\\mu_0 I}{2\\pi r}$, with $r = ${WIRE.rcm}\\ \\text{cm} = ${WIRE.rcm / 100}\\ \\text{m}$.`,
        `$B = \\dfrac{(4\\pi\\times 10^{-7}\\ \\text{T·m/A})(${WIRE.I}\\ \\text{A})}{2\\pi (${WIRE.rcm / 100}\\ \\text{m})} = \\dfrac{(2\\times 10^{-7})(${WIRE.I})}{${WIRE.rcm / 100}} = ${sci(WIRE_B * 1e-6, 3)}\\ \\text{T}$.`,
        `In microtesla: $${sci(WIRE_B * 1e-6, 3)}\\ \\text{T} \\times 10^{6} = ${num(WIRE_B, 3)}\\ \\mu\\text{T}$.`,
        `Check: about ${Math.round(WIRE_B / 50)} times Earth's field (about $50\\ \\mu$T), plausible for a heavy current a few cm away; it would deflect a compass.`,
      ],
      rubric: ['Used $B = \\mu_0 I/(2\\pi r)$.', 'Converted cm to m.', 'Gave the answer in μT.'],
    },
    {
      id: 'trap',
      title: 'The trap at the start of the semester',
      scene(s) {
        const q = s.tex('\\text{Which link?}', { x: 480, y: 110, size: 42, color: C.yellow, visible: false });
        const opts = [
          ['\\text{charge at rest}', '\\vec E\\ \\text{only}', C.red],
          ['\\text{current}', '\\vec B', C.purple],
          ['\\text{changing flux}', '\\text{induction}', C.ink],
        ].map(([a, b, c], i) => s.tex(`${a} \\Rightarrow ${b}`, { x: 480, y: 230 + i * 90, size: 34, color: c, visible: false }));
        const then = s.tex('\\text{then pick the equation}', { x: 480, y: 520, size: 32, color: C.muted, visible: false });
        return { q, opts, then };
      },
      steps: [
        {
          say: 'One trap to avoid at the start of the semester: treating Physics Two as a list of formulas. The chapters are links in one chain.',
          do: (s, o) => o.q.write(),
        },
        {
          say: 'Most exam questions really test whether you know which link applies. Is this the field from a charge at rest? From a current? From a changing flux?',
          do: (s, o) => s.stagger(o.opts.map((t) => () => t.fadeIn()), 700),
        },
        { say: 'Find the link on the map first. Then pick the equation.', do: (s, o) => o.then.fadeIn() },
      ],
    },
    {
      id: 'which-link',
      kind: 'try',
      title: 'Which link applies?',
      say: 'Practice finding the link first.',
      prompt: 'A bar magnet is pushed into a coil of wire that is not connected to any battery. A meter on the coil jumps. Which link of the map explains it?',
      answer: { type: 'choice', value: 'induction' },
      choices: [
        { id: 'induction', label: 'Induction: the changing $B$ makes an $E$ that drives current', why: 'Right: the flux through the coil changes, and that alone drives current with no battery.' },
        { id: 'coulomb', label: 'Coulomb\'s law: the magnet\'s charge pushes the electrons', why: 'A magnet is not charged; a static charge would not drive a steady loop current anyway.' },
        { id: 'bforce', label: 'Magnetic force from the coil\'s current making $B$', why: 'That is backwards: there is no current until the changing flux makes one.' },
        { id: 'photon', label: 'Photons from the magnet knock electrons loose', why: 'No light is involved; the effect is a changing magnetic flux.' },
      ],
      hint: 'What is changing, and is there a battery?',
      solution: [
        'Read the situation first: no battery, no charged object, no light, but the magnetic field through the coil grows as the magnet moves in.',
        'A changing magnetic flux through a loop makes an electric field around it (Faraday\'s law of induction), and that field drives current through the meter.',
        'Check: stop the magnet and the meter returns to zero, even though the magnet is still inside: only a **change** in flux induces current.',
      ],
    },
    {
      id: 'explain-overview',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, tell the whole story in your own words.',
      prompt: 'Tell the story of Physics II as one chain: from charge to light to the nucleus. Say what each link does, and why fields are more than bookkeeping.',
      points: [
        'Charges make electric fields, and fields push on charges; potential is the same field told as energy per charge.',
        'Moving charge (current) makes a magnetic field, which pushes sideways on moving charge.',
        'A changing $B$ makes $E$ (induction) and a changing $E$ makes $B$; together they regenerate each other and travel at $c$ as light.',
        'Light comes in photons with $E = hf$, which leads to atoms and nuclei and $E = mc^2$.',
        'Changes in a field spread at $c$ and carry energy, so the field is physically real.',
      ],
    },
  ],
};

/** Photon energy in eV for wavelength nm. */
function photonItem({ nm }) {
  const E = HC_EVNM / nm;
  return {
    prompt: `What is the energy of one photon of $${nm}\\ \\text{nm}$ light, **in electron-volts**?`,
    answer: { type: 'number', value: E, tol: E * 0.015 },
    hints: [
      'One photon carries $E = hf$, and $f = c/\\lambda$.',
      '$E = hc/\\lambda$; to get eV directly, use $hc$ in eV·nm with $\\lambda$ in nm.',
      `Shortcut: $hc = ${num(HC_EVNM, 4)}\\ \\text{eV nm}$, so $E = ${num(HC_EVNM, 4)}/${nm}$ eV.`,
    ],
    solution: [
      'Asked: the energy of a single photon, in eV.',
      'Planck–Einstein: $E = hf$, and for light $f = c/\\lambda$, so $E = hc/\\lambda$. With $hc$ in eV·nm and $\\lambda$ in nm the answer comes out in eV.',
      `$E = \\dfrac{hc}{\\lambda} = \\dfrac{${num(HC_EVNM, 4)}\\ \\text{eV nm}}{${nm}\\ \\text{nm}} = ${num(E, 3)}\\ \\text{eV}$ (in joules, $\\times 1.602\\times 10^{-19}$: $${sci(E * 1.602177e-19, 3)}$ J).`,
      'Check: visible photons carry roughly 1.6 to 3.3 eV, just the size of an atomic jump, which is why visible light drives chemistry and vision.',
    ],
    rubric: ['Used $E = hc/\\lambda$.', 'Used consistent units (eV nm, or J and m).', 'Gave the answer in eV.'],
    data: { nm },
  };
}
