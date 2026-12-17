import { C } from '../../lectern/src/core/stage.js';
import { EPS0, MU0, C as CL, lightSpeed, frequency, wavelength, bFromE, intensity, peakField, radiationPressure, BANDS, band, polarizerChain, toRad } from '../model/optics.js';
import { wave, lambdaBrace } from '../lib/waves.js';
import { bandColor } from '../lib/quantum.js';

// ---------------------------------------------------------------- data (every number from the model)

const num = (x, d = 3) => Number(x.toPrecision(d)).toString();
const sci = (x, d = 3) => {
  const e = Math.floor(Math.log10(Math.abs(x)));
  return `${num(x / 10 ** e, d)}\\times 10^{${e}}`;
};

const C_PRED = lightSpeed(MU0, EPS0);

// carried quizzes
const F_GREEN = frequency(500e-9, 3e8) / 1e14;
const MALUS_60 = polarizerChain(1, [0, toRad(60)])[1];
const THREE = polarizerChain(1, [0, toRad(45), toRad(90)]);
const THREE_DEN = Math.round(1 / THREE[2]);

// B direction: E up (+y), travel +x; E × B must point along +x
const CANDS = [
  { id: 'zplus', v: [0, 0, 1], label: 'Arrow 1: out of the screen, toward you' },
  { id: 'zminus', v: [0, 0, -1], label: 'Arrow 2: into the screen' },
  { id: 'ydown', v: [0, -1, 0], label: 'Arrow 3: down' },
  { id: 'xminus', v: [-1, 0, 0], label: 'Arrow 4: left' },
];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const B_ANS = CANDS.find((c) => cross([0, 1, 0], c.v)[0] > 0.99).id;

// radio wave in the 3D picture: 2 m
const RADIO_F = frequency(2) / 1e6;
// "a wavelength about your size"
const YOU = 1.7;
const YOU_BAND = band(YOU).name;

// sunlight
const SUN_I = 1000;
const SUN_E0 = peakField(SUN_I);
const SUN_B0 = bFromE(SUN_E0);
const SUN_P = radiationPressure(SUN_I);
const SUN_P2 = radiationPressure(SUN_I, true);

// two-polarizer demo at 30°, crossed + 45°
const DEMO30 = polarizerChain(1, [0, toRad(30)])[1];

// first polarizer at any angle
const FIRST_70 = polarizerChain(1, [toRad(70)])[0];

// FM station wavelength
const FM = { f: 100e6 };
const FM_L = wavelength(FM.f);

// ---------------------------------------------------------------- interlude items

/** Intensity from a peak field E0 (V/m), answered in W/m². */
function intensityItem({ E0 }) {
  const I = intensity(E0);
  const B0 = bFromE(E0);
  return {
    prompt: `A laser beam has a peak electric field $E_0 = ${E0}\\ \\text{V/m}$. What is its intensity, **in W/m²**? ($c = ${sci(CL, 4)}\\ \\text{m/s}$, $\\varepsilon_0 = ${sci(EPS0, 4)}\\ \\text{F/m}$.)`,
    answer: { type: 'number', value: I, tol: I * 0.015 },
    hints: [
      'Intensity is power per area, and for a wave it goes as the **square** of the field amplitude.',
      'Use $I = \\tfrac12 c\\,\\varepsilon_0 E_0^2$ with $E_0$ in V/m and SI values of $c$ and $\\varepsilon_0$.',
      `$\\tfrac12 c\\,\\varepsilon_0 = ${sci(0.5 * CL * EPS0, 4)}\\ \\text{F/s}$; multiply by $E_0^2 = ${num(E0 * E0, 5)}\\ \\text{V}^2/\\text{m}^2$.`,
    ],
    solution: [
      `Asked: the time-averaged intensity (power per square meter) of a beam whose electric field swings between $\\pm ${E0}\\ \\text{V/m}$.`,
      'The fields carry energy density $\\varepsilon_0 E^2$ (half electric, half magnetic), averaged over a cycle to $\\tfrac12\\varepsilon_0 E_0^2$ (the average of $\\sin^2$ is $\\tfrac12$), and it moves at $c$. So $I = \\tfrac12 c\\,\\varepsilon_0 E_0^2$.',
      `Substitute: $I = \\tfrac12(${sci(CL, 4)}\\ \\text{m/s})(${sci(EPS0, 4)}\\ \\text{F/m})(${E0}\\ \\text{V/m})^2$.`,
      `$\\tfrac12 c\\,\\varepsilon_0 = ${sci(0.5 * CL * EPS0, 4)}\\ \\text{F/s}$ and $E_0^2 = ${num(E0 * E0, 5)}\\ \\text{V}^2/\\text{m}^2$, so $I = ${num(I, 4)}\\ \\text{W/m}^2$.`,
      `Check: units $\\text{F}\\cdot\\text{V}^2 = \\text{J}$, so $\\text{F/s}\\cdot\\text{V}^2/\\text{m}^2 = \\text{W/m}^2$. The magnetic amplitude, $B_0 = E_0/c = ${sci(B0)}\\ \\text{T}$, looks tiny but carries the other half of the energy.`,
    ],
    data: { E0 },
  };
}
const INT_BASE = { E0: 500 };

/** Solar sail: force on a reflecting sail of area A (m²) at intensity I (W/m²), in mN. */
function sailItem({ A, I }) {
  const P = radiationPressure(I, true);
  const F = P * A;
  return {
    prompt: `A perfectly reflecting solar sail of area $${A}\\ \\text{m}^2$ faces sunlight of intensity $${I}\\ \\text{W/m}^2$ head-on. What force does the light exert on it, **in mN**?`,
    answer: { type: 'number', value: F * 1e3, tol: F * 1e3 * 0.015 },
    hints: [
      'Light carries momentum $U/c$ for energy $U$. Does a mirror stop that momentum, or reverse it?',
      'A reflecting surface feels pressure $P = 2I/c$; the force is $F = PA$.',
      `$P = 2(${I})/(${sci(CL, 4)}) = ${sci(P)}\\ \\text{Pa}$; multiply by the area and convert N to mN.`,
    ],
    solution: [
      `Asked: the push of sunlight on a flat mirror of area $${A}\\ \\text{m}^2$ facing the light, so the light bounces straight back.`,
      'Light of energy $U$ carries momentum $U/c$. Absorbed, that momentum is stopped ($P = I/c$); reflected, it is reversed, a change of $2U/c$, so the pressure doubles: $P = 2I/c$.',
      `Substitute: $P = \\dfrac{2(${I}\\ \\text{W/m}^2)}{${sci(CL, 4)}\\ \\text{m/s}} = ${sci(P)}\\ \\text{Pa}$, and $F = PA = (${sci(P)}\\ \\text{Pa})(${A}\\ \\text{m}^2)$.`,
      `$F = ${sci(F)}\\ \\text{N} = ${num(F * 1e3, 4)}\\ \\text{mN}$.`,
      'Check: $\\text{W/m}^2 \\div \\text{m/s} = \\text{N/m}^2$, a pressure. A few millinewtons is about the weight of a paper clip, but it never stops pushing, so over months it builds real speed.',
    ],
    data: { A, I },
  };
}
const SAIL_BASE = { A: 800, I: 1360 };

// ---------------------------------------------------------------- figure helpers

/** A 3D-ish axis triad: travel to the right, E up, and the four B candidates. */
function bPick(s) {
  const o = [330, 330];
  const P = (x, y, z, L) => [o[0] + L * (x - z * 0.55), o[1] - L * (y - z * 0.45)];
  s.arrow(...o, ...P(1, 0, 0, 260), { color: C.muted, width: 3 });
  s.tex('\\text{travel}', { x: P(1, 0, 0, 260)[0] + 12, y: o[1], size: 30, color: C.muted, anchor: [0, 0.5] });
  s.arrow(...o, ...P(0, 1, 0, 170), { color: C.orange, width: 5 });
  s.tex('\\vec E', { x: o[0] + 26, y: o[1] - 170, size: 34, color: C.orange });
  CANDS.forEach((c, i) => {
    const end = P(...c.v, 170);
    s.arrow(...o, ...end, { color: C.ink, width: 4 });
    const lab = P(...c.v, 205);
    s.tex(String(i + 1), { x: lab[0], y: lab[1], size: 32 });
  });
}

/** Polarizer disk with a transmission axis at angle deg (from vertical). */
function polarizer(s, x, y, deg, { visible = false } = {}) {
  const r = 70;
  const rim = s.circle(x, y, r, { color: C.ink, width: 3, visible });
  const a = toRad(deg);
  const dx = Math.sin(a) * (r - 8);
  const dy = Math.cos(a) * (r - 8);
  const axis = s.line(x - dx, y + dy, x + dx, y - dy, { color: C.teal, width: 5, visible });
  return s.group(rim, axis);
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'em-waves',
  title: 'Electromagnetic waves',
  goals: [
    'State Maxwell’s four equations in words and see why changing E and B fields can sustain each other.',
    'Get the speed of light from μ₀ and ε₀, and use c = fλ and E = cB.',
    'Describe a light wave: transverse, E ⊥ B ⊥ travel, in phase, with E × B along the travel.',
    'Place wavelengths on the electromagnetic spectrum.',
    'Compute intensity I = ½cε₀E₀² and radiation pressure I/c or 2I/c.',
    'Use the half rule and Malus’s law I = I₀cos²θ for chains of polarizers.',
  ],
  beats: [
    // ------------------------------------------------ Maxwell
    {
      id: 'maxwell',
      title: 'Maxwell’s equations',
      scene(s) {
        const rows = [
          ['\\text{Gauss:}', '\\text{charge makes } \\vec E', C.orange],
          ['\\text{Gauss (B):}', '\\text{no monopoles}', C.purple],
          ['\\text{Faraday:}', '\\text{changing } \\vec B \\text{ makes } \\vec E', C.orange],
          ['\\text{Amp\\`ere–Maxwell:}', '\\text{current and changing } \\vec E \\text{ make } \\vec B', C.purple],
        ].map(([a, b, col], i) => [
          s.tex(a, { x: 360, y: 120 + i * 100, size: 30, anchor: [1, 0.5], visible: false }),
          s.tex(b, { x: 380, y: 120 + i * 100, size: 30, color: col, anchor: [0, 0.5], visible: false }),
        ]);
        const box = s.rect(45, 310, 870, 200, { color: C.yellow, width: 3, visible: false });
        return { rows, box };
      },
      steps: [
        {
          say: "Everything so far comes down to four statements about what makes electric and magnetic fields. Together, they're Maxwell's equations, and you've already met all four.",
          do: async (s, o) => {
            for (const r of o.rows.slice(0, 2)) await s.all(...r.map((m) => m.write()));
          },
        },
        {
          say: 'Gauss\'s law: charge makes E. Gauss\'s law for magnetism: B field lines never start or stop, because there are no magnetic monopoles. Faraday\'s law: a changing B makes an E. And the Ampere-Maxwell law: currents make B, and so does a changing E.',
          do: async (s, o) => {
            for (const r of o.rows.slice(2)) await s.all(...r.map((m) => m.write()));
          },
        },
        {
          say: 'Read those last two together. A changing B makes an E, and a changing E makes a B. So once you shake a charge, the fields it disturbs can keep regenerating each other, with no charges or wires needed, and the disturbance travels.',
          do: (s, o) => o.box.draw({ duration: 1200 }),
        },
      ],
    },
    {
      id: 'light-speed',
      title: 'The speed of light from two constants',
      scene(s) {
        const eq = s.tex('c = \\dfrac{1}{\\sqrt{\\mu_0\\varepsilon_0}}', { x: 480, y: 130, size: 60, color: C.yellow, visible: false });
        const nums = s.tex(`= \\dfrac{1}{\\sqrt{(${sci(MU0)})(${sci(EPS0)})}}`, { x: 480, y: 290, size: 40, visible: false });
        const res = s.tex(`= ${sci(C_PRED, 4)}\\ \\text{m/s}`, { x: 480, y: 420, size: 48, color: C.green, visible: false });
        const note = s.tex('\\text{light is an electromagnetic wave}', { x: 480, y: 520, size: 34, color: C.muted, visible: false });
        return { eq, nums, res, note };
      },
      steps: [
        {
          say: 'Maxwell worked out the speed of that travel from two constants you already know: $\\varepsilon_0${epsilon naught} from electrostatics, and $\\mu_0${mu naught} from magnetism.',
          do: (s, o) => o.eq.write(),
        },
        {
          say: 'The speed is one over the square root of mu naught times epsilon naught. Plug in the numbers, and you get about three times ten to the eight meters per second: exactly the measured speed of light.',
          do: async (s, o) => {
            await o.nums.write();
            await o.res.write();
          },
        },
        {
          say: 'Two constants from experiments with charges and coils predict the speed of light. So light is an electromagnetic wave.',
          do: (s, o) => o.note.fadeIn(),
        },
      ],
    },
    // ------------------------------------------------ antenna
    {
      id: 'antenna',
      title: 'An antenna launches a wave',
      scene(s) {
        const ax = 110;
        const wire = s.line(ax, 180, ax, 420, { color: C.ink, width: 5, visible: false });
        const top = s.circle(ax, 180, 22, { color: C.red, fill: C.red, visible: false });
        const bot = s.circle(ax, 420, 22, { color: C.blue, fill: C.blue, visible: false });
        const plus = s.tex('+', { x: ax - 50, y: 180, size: 36, color: C.red, visible: false });
        const minus = s.tex('-', { x: ax - 50, y: 420, size: 36, color: C.blue, visible: false });
        const stat = [0.6, 0.35, 0.2].map((k, i) => s.arrow(170 + i * 90, 300 - 60 * k, 170 + i * 90, 300 + 60 * k, { color: C.orange, width: 4, visible: false }));
        // orange is E, purple dashed is B
        const E = wave(s, { x: 160, y: 300, w: 740 }, { amp: 90, lambda: 240, color: C.orange, width: 5, visible: false });
        const B = wave(s, { x: 160, y: 300, w: 740 }, { amp: 40, lambda: 240, color: C.purple, width: 4, dash: true, visible: false });
        const front = s.line(900, 120, 900, 480, { color: C.muted, width: 2, dash: true, visible: false });
        const eLab = s.tex('\\vec E', { x: 200, y: 160, size: 34, color: C.orange, visible: false });
        const bLab = s.tex('\\vec B', { x: 200, y: 440, size: 34, color: C.purple, visible: false });
        return { wire, top, bot, plus, minus, stat, E, B, front, eLab, bLab };
      },
      steps: [
        {
          say: "Start with two charges at rest on the ends of a wire: an antenna. Their field is the static E from the first chapters. It points from plus to minus, and fades fast with distance. Nothing moves, and nothing travels.",
          do: async (s, o) => {
            await s.all(o.wire.draw(), o.top.fadeIn(), o.bot.fadeIn(), o.plus.fadeIn(), o.minus.fadeIn());
            await s.all(...o.stat.map((a) => a.draw()));
          },
        },
        {
          say: "Now an A C source sloshes the charges up and down. The field next to the antenna flips with them. But each flip doesn't show up everywhere at once: the news spreads outward at a finite speed. Behind the dashed front, there's a ripple of E.",
          do: async (s, o) => {
            await s.all(...o.stat.map((a) => a.fadeOut()));
            await s.all(o.E.draw({ duration: 1800 }), o.front.fadeIn(), o.eLab.fadeIn());
            await o.E.run(2400);
          },
        },
        {
          say: "The ripple isn't E alone. A changing E makes B, and a changing B makes E. Each one regenerates the other a little farther along, so the pair carries itself away from the antenna. That self-sustaining pair is an electromagnetic wave.",
          do: async (s, o) => {
            o.B.setPhase(o.E.phase);
            await s.all(o.B.draw({ duration: 1500 }), o.bLab.fadeIn());
            await s.all(o.E.run(2400), o.B.run(2400));
          },
        },
      ],
    },
    {
      id: 'wave-picture',
      title: 'E, B and the direction of travel',
      scene(s) {
        const E = wave(s, { x: 80, y: 260, w: 800 }, { amp: 100, lambda: 260, color: C.orange, width: 5, visible: false });
        const B = wave(s, { x: 80, y: 260, w: 800 }, { amp: 45, lambda: 260, color: C.purple, width: 4, dash: true, visible: false });
        const br = lambdaBrace(s, E, { i: 0, side: 'above', visible: false });
        const travel = s.arrow(700, 470, 880, 470, { color: C.muted, width: 4, visible: false });
        const tl = s.tex('\\text{travel}', { x: 600, y: 470, size: 30, color: C.muted, visible: false });
        const ecb = s.tex('E = cB', { x: 220, y: 470, size: 44, color: C.green, visible: false });
        const cfl = s.tex('c = f\\lambda', { x: 220, y: 540, size: 44, color: C.yellow, visible: false });
        const eLab = s.tex('\\vec E', { x: 640, y: 90, size: 34, color: C.orange, visible: false });
        const bLab = s.tex('\\vec B\\ (\\odot\\,\\otimes)', { x: 760, y: 90, size: 34, color: C.purple, visible: false });
        return { E, B, br, travel, tl, ecb, cfl, eLab, bLab };
      },
      steps: [
        {
          say: "Far out, E points up and down in the page, and B points into and out of it. They're perpendicular to each other and to the direction of travel.",
          do: (s, o) => s.all(o.E.draw({ duration: 1400 }), o.B.draw({ duration: 1400 }), o.travel.draw(), o.tl.fadeIn(), o.eLab.fadeIn(), o.bLab.fadeIn()),
        },
        {
          say: 'They peak at the same places, and $E = cB${E equals c times B} everywhere. Crest to crest is one wavelength, $\\lambda${lambda}.',
          do: async (s, o) => {
            await o.ecb.write();
            await o.br.fadeIn();
          },
        },
        {
          say: 'Now wiggle the charges twice as fast. The frequency doubles, so the wavelength halves, and the front moves at exactly the same speed.',
          do: async (s, o) => {
            await o.br.fadeOut();
            const shrink = s.clock.tween({
              duration: 2000,
              update: (t) => {
                for (const w of [o.E, o.B]) w.lambda = 260 - 130 * t;
              },
            });
            await s.all(shrink, o.E.run(2000, { speed: 2 }), o.B.run(2000, { speed: 2 }));
          },
        },
        {
          say: 'The speed is fixed by the vacuum, so $c = f\\lambda${c equals f lambda} ties frequency and wavelength together.',
          do: (s, o) => o.cfl.write(),
        },
      ],
    },
    {
      id: 'b-direction',
      kind: 'try',
      title: 'Which way is B?',
      say: 'Use the right-handed set of E, B and travel.',
      prompt: 'A light wave travels to the right. At this instant its $\\vec E$ points up. Which arrow is $\\vec B$ at the same point? (Arrow 1 points out of the screen toward you, arrow 2 into the screen.)',
      figure: (s) => bPick(s),
      answer: { type: 'choice', value: B_ANS },
      choices: CANDS.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          zplus: 'Right: up (E) crossed with out of the screen (B) points to the right, along the travel.',
          zminus: 'Perpendicular to both, but $\\vec E\\times\\vec B$ would then point left, against the travel.',
          ydown: 'B is never antiparallel to E: the fields are perpendicular.',
          xminus: 'Light is transverse: B is perpendicular to the travel, not along it.',
        }[c.id],
      })),
      hint: '$\\vec E\\times\\vec B$ points the way the wave moves.',
      solution: [
        'The picture: travel to the right ($+x$), $\\vec E$ up ($+y$). $\\vec B$ must be perpendicular to both (light is transverse), so it points out of or into the screen: only arrows 1 and 2 qualify.',
        'Rule: $\\vec E\\times\\vec B$ points along the travel, because that is the direction the wave carries its energy.',
        'Right hand: fingers up along $\\vec E$, curl toward arrow 1 (out of the screen): the thumb points right, along the travel. In symbols $\\hat y\\times\\hat z = \\hat x$. Arrow 2 gives $\\hat y\\times(-\\hat z) = -\\hat x$, a wave going left.',
        'Check: arrows 3 and 4 fail before any cross product, since B is never along E or along the travel.',
      ],
    },
    {
      id: 'wave-relations',
      title: 'Two wave relations',
      scene(s) {
        const a = s.tex('c = f\\lambda', { x: 480, y: 140, size: 60, color: C.yellow, visible: false });
        const a2 = s.tex('f\\uparrow\\ \\Rightarrow\\ \\lambda\\downarrow', { x: 480, y: 240, size: 40, color: C.muted, visible: false });
        const b = s.tex('E = cB', { x: 480, y: 360, size: 60, color: C.green, visible: false });
        const r = s.tex(`\\lambda = 2\\ \\text{m}\\ \\Rightarrow\\ f = ${num(RADIO_F)}\\ \\text{MHz}`, { x: 480, y: 480, size: 40, visible: false });
        return { a, a2, b, r };
      },
      steps: [
        {
          say: 'So, two wave relations. First, $c = f\\lambda${c equals f lambda}: speed equals frequency times wavelength, true of any wave. In vacuum the speed is fixed, so a higher frequency means a shorter wavelength.',
          do: async (s, o) => {
            await o.a.write();
            await o.a2.fadeIn();
          },
        },
        {
          say: "Second, $E = cB${E equals c B}: the two fields' sizes are locked together, at every point and every instant.",
          do: (s, o) => o.b.write(),
        },
        {
          say: "At a two meter wavelength, that's a radio wave at a hundred fifty megahertz.",
          do: (s, o) => o.r.write(),
        },
      ],
    },
    {
      id: 'frequency',
      kind: 'try',
      title: 'Frequency of green light',
      say: 'Put numbers into c equals f lambda.',
      prompt: 'Green light has $\\lambda = 500\\ \\text{nm}$. Its frequency is how many times $10^{14}\\ \\text{Hz}$? (Use $c = 3.0\\times 10^{8}\\ \\text{m/s}$.)',
      answer: { type: 'number', value: F_GREEN, tol: 0.05 },
      hint: '$f = c/\\lambda$, with $\\lambda$ in meters: $500\\ \\text{nm} = 500\\times 10^{-9}\\ \\text{m}$.',
      solution: [
        'Asked: how many times per second the field of green light oscillates, given its wavelength in vacuum.',
        'Every wave obeys speed = frequency × wavelength, and in vacuum the speed is $c$: $c = f\\lambda$, so $f = c/\\lambda$.',
        'Convert first: $500\\ \\text{nm} = 500\\times 10^{-9}\\ \\text{m} = 5.0\\times 10^{-7}\\ \\text{m}$.',
        `$f = \\dfrac{3.0\\times 10^{8}\\ \\text{m/s}}{5.0\\times 10^{-7}\\ \\text{m}} = ${num(F_GREEN, 2)}\\times 10^{14}\\ \\text{Hz}$, so the answer is $${num(F_GREEN, 2)}$.`,
        'Check: visible light sits near $10^{14}$–$10^{15}$ Hz, about 600 trillion oscillations a second here, far too fast for any circuit to follow.',
      ],
    },
    {
      id: 'double-f',
      kind: 'try',
      title: 'Twice the frequency',
      say: 'What changes when the source wiggles faster?',
      prompt: 'A radio transmitter doubles its frequency. In vacuum, what happens to the wave?',
      answer: { type: 'choice', value: 'half-lambda' },
      choices: [
        { id: 'half-lambda', label: 'Its wavelength halves; its speed stays $c$', why: 'Right: $c = f\\lambda$ with $c$ fixed, so $\\lambda$ goes as $1/f$.' },
        { id: 'double-speed', label: 'It travels twice as fast', why: 'Every frequency travels at the same $c$ in vacuum; the speed is set by $\\mu_0$ and $\\varepsilon_0$.' },
        { id: 'double-lambda', label: 'Its wavelength doubles', why: 'That would make $f\\lambda$ four times larger than $c$.' },
        { id: 'nothing', label: 'Nothing about the wave changes', why: 'Frequency is a property of the wave: at fixed speed, the wavelength must change with it.' },
      ],
      hint: 'In vacuum, which of $c$, $f$, $\\lambda$ cannot change?',
      solution: [
        'The speed in vacuum is $c = 1/\\sqrt{\\mu_0\\varepsilon_0}$, set by the two constants, not by the source: it cannot change.',
        'So in $c = f\\lambda$, $\\lambda = c/f$: doubling $f$ halves $\\lambda$. Check: $(2f)(\\lambda/2) = f\\lambda = c$.',
      ],
    },
    // ------------------------------------------------ spectrum
    {
      id: 'spectrum',
      title: 'The electromagnetic spectrum',
      scene(s) {
        // log scale from 1e-12 m to 1e3 m along x 60..900
        const lo = -12;
        const hi = 3;
        const X = (lam) => 60 + ((Math.log10(lam) - lo) / (hi - lo)) * 840;
        const cols = [C.purple, C.blue, C.teal, C.yellow, C.red, C.orange, C.green];
        const bars = BANDS.map((b, i) => {
          const x0 = X(Math.max(b.min, 1e-12));
          const x1 = X(Math.min(b.max, 1e3));
          return s.rect(x0, 160, x1 - x0, 70, { color: cols[i], fill: cols[i], width: 1, visible: false });
        });
        const names = [['\\gamma', 1e-12 * 3], ['\\text{X}', 1e-9], ['\\text{UV}', 6e-8], ['\\text{IR}', 1e-5], ['\\mu\\text{w}', 2e-2], ['\\text{radio}', 30]].map(([t, l]) => s.tex(t, { x: X(l), y: 110, size: 30, visible: false }));
        const vis = [400, 450, 500, 550, 600, 650, 700].map((nm, i, a) => (i < a.length - 1 ? s.rect(60 + i * 95, 380, 95, 70, { color: bandColor(nm + 25), fill: bandColor(nm + 25), width: 1, visible: false }) : null)).filter(Boolean);
        const zoom = s.group(...vis);
        const v1 = s.tex('400\\ \\text{nm}', { x: 60, y: 490, size: 30, anchor: [0, 0.5], visible: false });
        const v2 = s.tex('700\\ \\text{nm}', { x: 630, y: 490, size: 30, anchor: [1, 0.5], visible: false });
        const guide = s.group(s.line(X(4e-7), 230, 60, 380, { color: C.muted, width: 2, dash: true, visible: false }), s.line(X(7e-7), 230, 630, 380, { color: C.muted, width: 2, dash: true, visible: false }));
        const you = s.arrow(X(YOU), 70, X(YOU), 152, { color: C.ink, width: 4, visible: false });
        const youL = s.tex(`${YOU}\\ \\text{m}`, { x: X(YOU) + 14, y: 70, size: 30, anchor: [0, 0.5], visible: false });
        const ticks = s.group(
          ...[['1\\ \\text{nm}', 1e-9], ['1\\ \\mu\\text{m}', 1e-6], ['1\\ \\text{mm}', 1e-3], ['1\\ \\text{m}', 1]].flatMap(([t, l]) => [
            s.line(X(l), 230, X(l), 244, { color: C.muted, width: 3, visible: false }),
            s.tex(t, { x: X(l), y: 268, size: 30, color: C.muted, visible: false }),
          ]),
        );
        return { bars, names, zoom, v1, v2, guide, you, youL, ticks };
      },
      steps: [
        {
          say: "Nothing in Maxwell's equations picks a wavelength, so every wavelength is allowed. Radio, microwaves, infrared, visible light, ultraviolet, X-rays, and gamma rays are one phenomenon, sorted by wavelength.",
          do: async (s, o) => {
            await s.all(...o.bars.map((b) => b.fadeIn()));
            await s.all(...o.names.map((n) => n.fadeIn()), o.ticks.fadeIn());
          },
        },
        {
          say: 'Your eyes respond to a thin slice, from about four hundred nanometers, violet, to seven hundred, red.',
          do: async (s, o) => {
            await o.guide.fadeIn();
            await s.all(o.zoom.fadeIn(), o.v1.fadeIn(), o.v2.fadeIn());
          },
        },
        {
          say: `A wavelength about your size lands in the ${YOU_BAND.toLowerCase()} band. Same speed $c$\{c\} for all of it.`,
          do: (s, o) => s.all(o.you.draw(), o.youL.fadeIn()),
        },
      ],
    },
    {
      id: 'fm-band',
      kind: 'try',
      title: 'Where is FM radio?',
      say: 'Find a wavelength and place it on the spectrum.',
      prompt: 'An FM station broadcasts at $100\\ \\text{MHz}$. What is its wavelength, and which band is it in?',
      answer: { type: 'choice', value: 'radio' },
      choices: [
        { id: 'radio', label: `$${num(FM_L)}\\ \\text{m}$, radio`, why: `Right: $\\lambda = c/f = ${num(FM_L)}\\ \\text{m}$, longer than $0.3\\ \\text{m}$.` },
        { id: 'micro', label: `$${num(FM_L)}\\ \\text{cm}$, microwaves`, why: 'Right digits, wrong unit: $3\\times10^{8}/10^{8} = 3$, and $c$ is in meters per second, so the answer is in meters.' },
        { id: 'visible', label: '$3\\ \\mu\\text{m}$, visible light', why: 'Visible light is near $10^{14}\\ \\text{Hz}$, a million times higher than FM, and $3\\ \\mu\\text{m}$ is not even visible (that is infrared).' },
        { id: 'gamma', label: '$3\\times 10^{16}\\ \\text{m}$, gamma rays', why: 'That multiplies $c$ by $f$; the wavelength is $c$ divided by $f$. And gamma rays are the shortest waves.' },
      ],
      hint: '$\\lambda = c/f$; mega is $10^{6}$.',
      solution: [
        'Asked: the wavelength of a $100\\ \\text{MHz}$ wave, then where that wavelength falls on the spectrum.',
        '$c = f\\lambda$ holds for every electromagnetic wave in vacuum, so $\\lambda = c/f$, with $f = 100\\times 10^{6}\\ \\text{Hz} = 10^{8}\\ \\text{Hz}$.',
        `$\\lambda = \\dfrac{${sci(CL, 4)}\\ \\text{m/s}}{10^{8}\\ \\text{Hz}} = ${num(FM_L)}\\ \\text{m}$.`,
        'A few meters is far longer than microwaves (mm to about 0.3 m): radio. Check: an FM antenna is about a meter long, a fraction of the wavelength.',
      ],
    },
    // ------------------------------------------------ energy and momentum
    {
      id: 'intensity',
      title: 'A wave carries energy',
      scene(s) {
        const eq = s.tex('I = \\tfrac12\\,c\\,\\varepsilon_0 E_0^2', { x: 480, y: 120, size: 60, color: C.yellow, visible: false });
        const sq = s.tex('E_0 \\times 2\\ \\Rightarrow\\ I \\times 4', { x: 480, y: 240, size: 40, color: C.muted, visible: false });
        const sun = s.tex(`I_{\\odot} \\approx ${SUN_I}\\ \\text{W/m}^2`, { x: 480, y: 360, size: 44, visible: false });
        const e0 = s.tex(`E_0 = \\sqrt{\\dfrac{2I}{c\\,\\varepsilon_0}} = \\sqrt{\\dfrac{2(${SUN_I})}{(${sci(CL)})(${sci(EPS0)})}} \\approx ${num(SUN_E0)}\\ \\text{V/m}`, { x: 480, y: 480, size: 30, color: C.orange, visible: false });
        return { eq, sq, sun, e0 };
      },
      steps: [
        {
          say: 'A wave carries energy. The power per unit area it delivers is its intensity, and it goes as the square of the field amplitude: $\\tfrac12 c\\varepsilon_0 E_0^2${one half, c, epsilon naught, E naught squared}.',
          do: (s, o) => o.eq.write(),
        },
        { say: 'Double the field, and the intensity quadruples.', do: (s, o) => o.sq.fadeIn() },
        {
          say: 'Sunlight at Earth is about a thousand watts per square meter, which works out to a peak field of roughly eight hundred seventy volts per meter.',
          do: async (s, o) => {
            await o.sun.write();
            await o.e0.write();
          },
        },
      ],
    },
    {
      id: 'pressure',
      title: 'Radiation pressure',
      scene(s) {
        const abs = s.rect(300, 120, 30, 160, { color: C.ink, fill: C.ink, visible: false });
        const ref = s.rect(300, 340, 30, 160, { color: C.muted, fill: C.muted, visible: false });
        const in1 = s.arrow(80, 200, 290, 200, { color: C.yellow, width: 5, visible: false });
        const in2 = s.arrow(80, 400, 290, 400, { color: C.yellow, width: 5, visible: false });
        const back = s.arrow(290, 440, 80, 440, { color: C.yellow, width: 5, visible: false });
        const pa = s.tex('P = \\dfrac{I}{c}\\ \\ \\text{absorbed}', { x: 400, y: 200, size: 40, anchor: [0, 0.5], visible: false });
        const pr = s.tex('P = \\dfrac{2I}{c}\\ \\ \\text{reflected}', { x: 400, y: 420, size: 40, anchor: [0, 0.5], visible: false });
        const sun = s.tex(`\\text{sunlight: } ${num(SUN_P * 1e6)}\\ \\mu\\text{Pa}`, { x: 480, y: 545, size: 34, color: C.green, visible: false });
        return { abs, ref, in1, in2, back, pa, pr, sun };
      },
      steps: [
        {
          say: 'A wave also carries momentum, so it pushes on whatever absorbs or reflects it. That radiation pressure is $I/c${I over c} when the light is absorbed,',
          do: async (s, o) => {
            await s.all(o.abs.fadeIn(), o.in1.draw());
            await o.pa.write();
          },
        },
        {
          say: "and $2I/c${two I over c} when it's reflected, because the light bounces back like a ball.",
          do: async (s, o) => {
            await s.all(o.ref.fadeIn(), o.in2.draw());
            await o.back.draw();
            await o.pr.write();
          },
        },
        {
          say: "For sunlight, that's only a few micropascals, but it's enough to steer solar sails.",
          do: (s, o) => o.sun.fadeIn(),
        },
      ],
    },
    {
      id: 'double-field',
      kind: 'try',
      title: 'Double the field',
      say: 'How does intensity scale with the field?',
      prompt: 'The peak electric field of a light beam is doubled. By what factor does its intensity change?',
      answer: { type: 'choice', value: 'x4' },
      choices: [
        { id: 'x4', label: '$\\times 4$', why: 'Right: $I \\propto E_0^2$, and $2^2 = 4$.' },
        { id: 'x2', label: '$\\times 2$', why: 'Intensity goes as the square of the field, not the field itself.' },
        { id: 'x1', label: 'Unchanged', why: 'The energy in the fields grows with their size: $I = \\tfrac12 c\\varepsilon_0 E_0^2$.' },
        { id: 'xsqrt2', label: '$\\times\\sqrt2$', why: 'That is backwards: doubling the intensity would raise $E_0$ by $\\sqrt2$.' },
      ],
      hint: '$I = \\tfrac12 c\\,\\varepsilon_0 E_0^2$.',
      solution: [
        '$I = \\tfrac12 c\\,\\varepsilon_0 E_0^2$: $c$ and $\\varepsilon_0$ are constants, so $I \\propto E_0^2$. The square comes from the energy density of a field, $\\tfrac12\\varepsilon_0 E^2$.',
        'Ratio: $\\dfrac{I_{\\text{new}}}{I_{\\text{old}}} = \\left(\\dfrac{2E_0}{E_0}\\right)^2 = 4$. The magnetic field doubles too ($B_0 = E_0/c$), and its energy also quadruples.',
      ],
    },
    {
      id: 'sunlight-blanks',
      kind: 'blanks',
      title: 'Sunlight by the numbers',
      say: 'Fill in the numbers for sunlight at Earth.',
      prompt: `Sunlight at Earth has $I = ${SUN_I}\\ \\text{W/m}^2$. Fill in the blanks.`,
      lines: [
        [{ tex: `E_0 = \\sqrt{2I/(c\\,\\varepsilon_0)} = \\blank{e}\\ \\text{V/m}`, blanks: { e: { answer: { type: 'number', value: SUN_E0, tol: SUN_E0 * 0.01 }, hint: 'Solve $I = \\tfrac12 c\\,\\varepsilon_0 E_0^2$ for $E_0$, all in SI units.' } } }],
        [{ tex: `B_0 = E_0/c = \\blank{b}\\ \\mu\\text{T}`, blanks: { b: { answer: { type: 'number', value: SUN_B0 * 1e6, tol: SUN_B0 * 1e6 * 0.015 }, hint: 'Divide by $3\\times10^{8}$, then express in microtesla.' } } }],
        [{ tex: `P_{\\text{absorbed}} = I/c = \\blank{p}\\ \\mu\\text{Pa}`, blanks: { p: { answer: { type: 'number', value: SUN_P * 1e6, tol: SUN_P * 1e6 * 0.015 }, hint: 'The answer comes out in pascals; $1\\ \\mu\\text{Pa} = 10^{-6}\\ \\text{Pa}$.' } } }],
      ],
      solution: [
        `Peak field: solve $I = \\tfrac12 c\\,\\varepsilon_0 E_0^2$ for $E_0$: $E_0 = \\sqrt{\\dfrac{2I}{c\\,\\varepsilon_0}} = \\sqrt{\\dfrac{2(${SUN_I}\\ \\text{W/m}^2)}{(${sci(CL, 4)}\\ \\text{m/s})(${sci(EPS0, 4)}\\ \\text{F/m})}} = ${num(SUN_E0, 4)}\\ \\text{V/m}$.`,
        `Magnetic amplitude: the fields are locked by $E = cB$, so $B_0 = \\dfrac{E_0}{c} = \\dfrac{${num(SUN_E0, 4)}\\ \\text{V/m}}{${sci(CL, 4)}\\ \\text{m/s}} = ${sci(SUN_B0, 4)}\\ \\text{T} = ${num(SUN_B0 * 1e6, 4)}\\ \\mu\\text{T}$.`,
        `Pressure on an absorber: the light's momentum is stopped, $P = \\dfrac{I}{c} = \\dfrac{${SUN_I}\\ \\text{W/m}^2}{${sci(CL, 4)}\\ \\text{m/s}} = ${sci(SUN_P, 4)}\\ \\text{Pa} = ${num(SUN_P * 1e6, 4)}\\ \\mu\\text{Pa}$ (twice that, $${num(SUN_P2 * 1e6, 4)}\\ \\mu\\text{Pa}$, on a mirror).`,
        'Check: $B_0$ is about a twentieth of Earth\'s field ($\\approx 50\\ \\mu\\text{T}$), and the pressure is a few times $10^{-11}$ of an atmosphere: sunlight carries a lot of energy but very little push.',
      ],
    },
    // ------------------------------------------------ polarization
    {
      id: 'polarization',
      title: 'Polarization',
      scene(s) {
        const rays = [0, 30, 60, 90, 120, 150].map((d) => {
          const a = toRad(d);
          return s.line(150 - 60 * Math.sin(a), 300 + 60 * Math.cos(a), 150 + 60 * Math.sin(a), 300 - 60 * Math.cos(a), { color: C.orange, width: 4, visible: false });
        });
        const un = s.tex('\\text{unpolarized } I_0', { x: 150, y: 410, size: 30, visible: false });
        const p1 = polarizer(s, 420, 300, 0);
        const after = s.line(680, 240, 680, 360, { color: C.orange, width: 5, visible: false });
        const half = s.tex('I_0/2', { x: 680, y: 410, size: 36, color: C.green, visible: false });
        const pl = s.tex('\\text{polarizer}', { x: 420, y: 410, size: 30, color: C.muted, visible: false });
        const beam = s.arrow(60, 520, 900, 520, { color: C.yellow, width: 4, visible: false });
        return { rays, un, p1, pl, after, half, beam };
      },
      steps: [
        {
          say: 'Because E is transverse, it has a direction across the beam, called the polarization. Light from a bulb or the Sun is unpolarized: its E direction jumps around randomly.',
          do: async (s, o) => {
            await o.beam.draw();
            await s.all(...o.rays.map((r) => r.draw()), o.un.fadeIn());
          },
        },
        {
          say: 'A polarizer passes only the part of E along its axis. The first one passes half the intensity of unpolarized light.',
          do: async (s, o) => {
            await s.all(o.p1.fadeIn(), o.pl.fadeIn());
            await s.all(o.after.draw(), o.half.write());
          },
        },
        {
          say: "After that, the light is polarized, and every later polarizer obeys Malus's law.",
          do: (s, o) => o.after.indicate(),
        },
      ],
    },
    {
      id: 'malus-law',
      title: 'Malus’s law',
      scene(s) {
        const eq = s.tex('I = I_0\\cos^2\\theta', { x: 480, y: 110, size: 60, color: C.yellow, visible: false });
        const p1 = polarizer(s, 220, 330, 0);
        const p2 = polarizer(s, 520, 330, 30);
        const th = s.tex('\\theta = 30^\\circ', { x: 520, y: 440, size: 32, visible: false });
        const why = s.tex('E \\to E\\cos\\theta,\\quad I \\propto E^2', { x: 480, y: 210, size: 36, color: C.muted, visible: false });
        const out = s.tex(`I = \\tfrac12 I_0\\cos^2 30^\\circ = ${num(DEMO30)}\\,I_0 = \\tfrac38 I_0`, { x: 480, y: 530, size: 36, color: C.green, visible: false });
        return { eq, p1, p2, th, why, out };
      },
      steps: [
        {
          say: "Malus's law: the intensity through is $I_0\\cos^2\\theta${I naught times cosine squared theta}, where theta is the angle between the light's polarization and the polarizer's axis.",
          do: (s, o) => o.eq.write(),
        },
        {
          say: 'Squared, because the polarizer passes $E\\cos\\theta${E cosine theta}, and intensity goes as E squared. Aligned, everything passes. Crossed at ninety degrees, nothing does.',
          do: (s, o) => o.why.fadeIn(),
        },
        {
          say: 'Unpolarized light hits the first polarizer, which passes half. With the second at thirty degrees, three eighths of the original gets through.',
          do: async (s, o) => {
            await s.all(o.p1.fadeIn(), o.p2.fadeIn(), o.th.fadeIn());
            await o.out.write();
          },
        },
      ],
    },
    {
      id: 'malus',
      kind: 'try',
      title: 'Two polarizers at 60°',
      say: 'Half first, then Malus.',
      prompt: 'Unpolarized light of intensity $I_0$ passes through two polarizers whose axes are $60^\\circ$ apart. What fraction of $I_0$ comes out? (decimal)',
      answer: { type: 'number', value: MALUS_60, tol: 0.002 },
      hint: 'The first polarizer passes half of unpolarized light; the second applies $\\cos^2 60^\\circ$.',
      solution: [
        'Picture: unpolarized light → polarizer 1 → polarizer 2, axes $60^\\circ$ apart.',
        'First polarizer: unpolarized light has no single direction to measure $\\theta$ from, and the average of $\\cos^2\\theta$ over all directions is $\\tfrac12$, so it passes $I_0/2$, now polarized along axis 1.',
        `Second polarizer: now the light **is** polarized, $60^\\circ$ from the axis, so Malus applies: $(I_0/2)\\cos^2 60^\\circ = (I_0/2)(0.5)^2 = (I_0/2)(1/4) = ${num(MALUS_60)}\\,I_0$.`,
        'Check: between $I_0/2$ (aligned) and $0$ (crossed). The classic slips are $\\cos 60^\\circ$ instead of $\\cos^2$ (gives 0.25) or forgetting the first $\\tfrac12$.',
      ],
    },
    {
      id: 'three-polarizers',
      kind: 'try',
      title: 'A third polarizer between crossed ones',
      say: 'Crossed polarizers alone pass nothing. Now slip a third one between them.',
      prompt: 'Two crossed polarizers ($0^\\circ$ and $90^\\circ$) block all light. You slide a third polarizer at $45^\\circ$ **between** them. What comes out, starting from unpolarized $I_0$?',
      answer: { type: 'choice', value: 'eighth' },
      choices: [
        { id: 'nothing', label: 'Still nothing: adding a filter can only remove light', why: 'Each polarizer re-polarizes the light along its own axis, so the last one no longer sees light at $90^\\circ$.' },
        { id: 'eighth', label: `$I_0/${THREE_DEN}$`, why: 'Right: $I_0/2$, then $\\cos^2 45^\\circ$ twice: $I_0/8$.' },
        { id: 'quarter', label: '$I_0/4$', why: 'That is the intensity after the middle polarizer; the last one takes another $\\cos^2 45^\\circ$.' },
        { id: 'half', label: '$I_0/2$', why: 'Only the first polarizer gives a flat half; the next two each apply $\\cos^2 45^\\circ = 1/2$.' },
      ],
      hint: 'Measure each angle from the previous polarizer.',
      solution: [
        'Rule: light leaving a polarizer is polarized along **that** polarizer\'s axis, so each Malus angle is measured from the previous polarizer, not from the first.',
        'First ($0^\\circ$): unpolarized in, so $I_0/2$ out.',
        `Middle ($45^\\circ$ from the first): $(I_0/2)\\cos^2 45^\\circ = (I_0/2)(\\tfrac12) = I_0/4$. Last ($90^\\circ$, so $45^\\circ$ from the middle): $(I_0/4)\\cos^2 45^\\circ = I_0/${THREE_DEN}$.`,
        'Why it is not zero: the middle filter turns the polarization halfway, so the last one is no longer at $90^\\circ$ to the light. Remove it and the last one sees light at $90^\\circ$: $\\cos^2 90^\\circ = 0$.',
      ],
    },
    {
      id: 'mistakes',
      title: 'Classic mistakes, and where polarizers show up',
      scene(s) {
        const m = [
          '\\text{unpolarized in: first polarizer} \\to I_0/2',
          '\\cos\\theta \\text{ for } E,\\ \\cos^2\\theta \\text{ for } I',
          '\\theta \\text{ from the previous polarizer}',
        ].map((t, i) => s.tex(t, { x: 480, y: 110 + i * 100, size: 36, color: C.red, visible: false }));
        const use = s.tex('\\text{sunglasses: vertical axis cuts horizontal glare}', { x: 480, y: 450, size: 32, color: C.teal, visible: false });
        const lcd = s.tex('\\text{LCD: liquid crystal between crossed polarizers}', { x: 480, y: 530, size: 32, color: C.teal, visible: false });
        return { m, use, lcd };
      },
      steps: [
        {
          say: "Three classic mistakes. Using Malus's law on unpolarized light: the first polarizer always gives exactly half, whatever its angle.",
          do: (s, o) => o.m[0].write(),
        },
        {
          say: 'Writing cosine theta instead of cosine squared theta: cosine is for the field, cosine squared for the intensity. And measuring theta from the original light, instead of from the previous polarizer.',
          do: async (s, o) => {
            await o.m[1].write();
            await o.m[2].write();
          },
        },
        {
          say: 'Polarized sunglasses use this. Glare reflected off water and roads is partly polarized horizontally, so lenses with a vertical axis cut it, while passing the rest.',
          do: (s, o) => o.use.fadeIn(),
        },
        {
          say: "And L C D screens put a liquid crystal between crossed polarizers, twisting the light's polarization pixel by pixel.",
          do: (s, o) => o.lcd.fadeIn(),
        },
      ],
    },
    {
      id: 'first-polarizer',
      kind: 'try',
      title: 'The first polarizer’s angle',
      say: 'Does the angle of the first polarizer matter?',
      prompt: 'Unpolarized light of intensity $I_0$ meets a single polarizer whose axis is $70^\\circ$ from vertical. What gets through?',
      answer: { type: 'choice', value: 'half' },
      choices: [
        { id: 'half', label: `$I_0/2$`, why: `Right: unpolarized light has no preferred direction, so any axis passes half: $${num(FIRST_70)}\\,I_0$.` },
        { id: 'cos2', label: `$I_0\\cos^2 70^\\circ$`, why: 'Malus’s law needs a polarization to measure $\\theta$ from; unpolarized light has none.' },
        { id: 'cos', label: `$I_0\\cos 70^\\circ$`, why: 'Cosine applies to the field, and even then only for polarized light.' },
        { id: 'zero', label: 'Nothing', why: 'A single polarizer never blocks unpolarized light completely.' },
      ],
      hint: 'Averaged over random directions, $\\cos^2\\theta$ is one half.',
      solution: [
        'Malus\'s $\\cos^2\\theta$ needs a polarization direction to measure $\\theta$ from. Unpolarized light has none: its $\\vec E$ points every way across the beam equally often.',
        'Averaging $\\cos^2\\theta$ over all directions gives $\\tfrac12$, so a lone polarizer passes $I_0/2$ at **any** angle; the $70^\\circ$ is a distractor.',
      ],
    },
    // ------------------------------------------------ practice
    {
      id: 'intensity-workout',
      kind: 'workout',
      title: 'Intensity from the field',
      say: 'An intensity problem, every line.',
      ...intensityItem(INT_BASE),
      rubric: ['Used $I = \\tfrac12 c\\,\\varepsilon_0 E_0^2$ with the field squared.', 'Kept SI units and gave W/m².'],
      generate(rand) {
        return intensityItem({ E0: rand.pick([100, 200, 300, 400, 600, 800, 1200]) });
      },
    },
    {
      id: 'sail-workout',
      kind: 'workout',
      title: 'Pushing a solar sail',
      say: 'Now the momentum of light, on a sail.',
      ...sailItem(SAIL_BASE),
      rubric: ['Used $2I/c$ for a reflecting sail.', 'Multiplied by the area and converted to mN.'],
      generate(rand) {
        return sailItem({ A: rand.pick([100, 400, 800, 1000, 2500]), I: rand.pick([500, 1000, 1360]) });
      },
    },
    {
      id: 'malus-derivation',
      kind: 'workout',
      title: 'Why cos squared?',
      say: "Derive Malus's law, and the half rule.",
      prompt: 'Starting from $I = \\tfrac12 c\\,\\varepsilon_0 E_0^2$ and the fact that a polarizer passes only the component of $\\vec E$ along its axis, derive $I = I_0\\cos^2\\theta$. Then show why unpolarized light loses half at the first polarizer.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'Split $\\vec E_0$ into components along and across the axis; only one gets through.',
        'Put the passed amplitude into $I = \\tfrac12 c\\,\\varepsilon_0 E_0^2$ and compare with $I_0$.',
        'For unpolarized light, average $\\cos^2\\theta$ over all angles: $\\cos^2\\theta = \\tfrac12(1 + \\cos 2\\theta)$, and $\\cos 2\\theta$ averages to zero.',
      ],
      solution: [
        'Polarized light with amplitude $E_0$ at angle $\\theta$ to the axis: the passed component is $E_0\\cos\\theta$.',
        'Intensity goes as amplitude squared: $I = \\tfrac12 c\\varepsilon_0 (E_0\\cos\\theta)^2 = I_0\\cos^2\\theta$.',
        'Unpolarized light has all $\\theta$ equally often. $\\cos^2\\theta = \\tfrac12(1 + \\cos 2\\theta)$ and $\\cos 2\\theta$ averages to zero over a full turn, so $\\langle\\cos^2\\theta\\rangle = \\tfrac12$ and $I = I_0/2$.',
        `Check: $\\tfrac12\\cos^2 60^\\circ = ${num(MALUS_60)}$, and $\\tfrac12\\cos^2 30^\\circ = ${num(DEMO30)}$.`,
      ],
      rubric: ['Took the field component $E_0\\cos\\theta$.', 'Squared it for intensity.', 'Averaged $\\cos^2$ to $\\tfrac12$ for unpolarized light.'],
    },
    {
      id: 'explain-em-waves',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, explain the whole picture in your own words.',
      prompt: 'Explain how a shaken charge produces a wave that travels without any medium, what fixes its speed, how E, B and the travel are arranged, and why a polarizer cuts intensity by $\\cos^2\\theta$.',
      points: [
        'A changing E makes B and a changing B makes E, so the fields regenerate each other and travel.',
        '$c = 1/\\sqrt{\\mu_0\\varepsilon_0}$, the same for every wavelength in vacuum; $c = f\\lambda$.',
        'E, B and travel are mutually perpendicular, in phase, with $E = cB$ and $\\vec E\\times\\vec B$ along the travel.',
        'A polarizer passes $E\\cos\\theta$, and intensity goes as $E^2$, so $I = I_0\\cos^2\\theta$; unpolarized light loses half.',
      ],
    },
  ],
};
