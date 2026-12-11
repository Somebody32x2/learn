/**
 * Lecture 24 · Double integrals over general regions (Workbook 4.2). Design: calc3/PLAN.md § 24.
 * Every value on stage and every answer key is computed below with core/calc.js (integrate, integrate2, bisect) and
 * checked against the closed forms the narration speaks; a mismatch throws when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { integrate, integrate2, bisect, texNum } from '../../lectern/src/core/calc.js';
import { compile } from '../../lectern/src/core/expr.js';

// ---------------------------------------------------------------- checks

const close = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
/** Throws unless the two functions agree at the sample points (a closed form against a computed integral). */
function agree(f, g, pts, what) {
  for (const x of pts) if (!close(f(x), g(x))) throw new Error(`double-general: ${what} disagrees at ${x}: ${f(x)} vs ${g(x)}`);
}
/** An exact answer string (what a learner types), checked against the computed value. */
function keyed(text, value, what) {
  const v = compile(text)();
  if (!close(v, value)) throw new Error(`double-general: ${what}: ${text} = ${v}, computed ${value}`);
  return text;
}
const PTS = [0.13, 0.37, 0.5, 0.71, 0.94];
const sq = (x) => Math.sqrt(Math.max(0, x));
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** A computed rational as typed text ('4/3', '2'); throws when x is not p/q with q ≤ 64. */
function ratText(x) {
  for (let q = 1; q <= 64; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-9 * Math.max(1, Math.abs(x))) return q === 1 ? String(p) : `${p}/${q}`;
  }
  throw new Error(`double-general: ${x} is not a simple fraction`);
}
/** The coefficient p/q in TeX, empty for 1. */
function coef(p, q) {
  const g = gcd(p, q);
  [p, q] = [p / g, q / g];
  return p === q ? '' : q === 1 ? String(p) : `\\frac{${p}}{${q}}`;
}
/** Inline TeX (scratch lines render in text style) with full-size fractions: \frac → \dfrac. */
const dfrac = (tex) => tex.replaceAll('\\frac', '\\dfrac');

// ---------------------------------------------------------------- data

/** Beats 1, 2, 15: between y = x² and y = x on [0, 1]. */
const lens = (pos) => ({ x: [0, 1], y: [(x) => x * x, (x) => x], tex: { a: '0', b: '1', lo: 'y = x^2', hi: 'y = x', ...pos } });
const lensII = { y: [0, 1], x: [(y) => y, sq], tex: { a: '0', b: '1', lo: 'x = y', hi: 'x = \\sqrt{y}' } };
const XY = (x, y) => x * y;
const LENS_I = integrate2(XY, 0, 1, (x) => x * x, (x) => x);
const LENS_II = integrate2((y, x) => XY(x, y), 0, 1, (y) => y, sq);
agree((x) => integrate((y) => XY(x, y), x * x, x), (x) => (x ** 3 - x ** 5) / 2, PTS, 'inner dy');
agree((y) => integrate((x) => XY(x, y), y, sq(y)), (y) => (y ** 2 - y ** 3) / 2, PTS, 'inner dx');
const P3 = integrate((x) => x ** 3, 0, 1);
const P5 = integrate((x) => x ** 5, 0, 1);
if (!close(LENS_I, (P3 - P5) / 2) || !close(LENS_I, LENS_II)) throw new Error('double-general: lens orders differ');
/** Beat 2, horizontal strips: [y³/6 − y⁴/8] from 0 to 1 = 1/6 − 1/8. */
const LENS_II_PARTS = [integrate((y) => (y * y) / 2, 0, 1), integrate((y) => y ** 3 / 2, 0, 1)];
if (!close(LENS_II_PARTS[0] - LENS_II_PARTS[1], LENS_II)) throw new Error('double-general: lens type II parts');

/** Beat 3: the triangle under y = 1 − x, f = x + y. */
const TRI = { x: [0, 1], y: [0, (x) => 1 - x], tex: { a: '0', b: '1', hi: 'y = 1 - x' } };
const TRI_V = integrate2((x, y) => x + y, 0, 1, 0, (x) => 1 - x);
agree((x) => integrate((y) => x + y, 0, 1 - x), (x) => (1 - x * x) / 2, PTS, 'triangle inner');
agree((x) => x * (1 - x) + (1 - x) ** 2 / 2, (x) => (1 - x * x) / 2, PTS, 'triangle plug-in');
/** [x/2 − x³/6] from 0 to 1 = 1/2 − 1/6. */
const TRI_PARTS = [integrate(() => 0.5, 0, 1), integrate((x) => (x * x) / 2, 0, 1)];
if (!close(TRI_PARTS[0] - TRI_PARTS[1], TRI_V)) throw new Error('double-general: triangle parts');

/** Beat 4: triangle (0,0), (2,0), (2,4); volume under z = x²y. */
const TB_F = (x, y) => x * x * y;
const TB = {
  a: integrate2(TB_F, 0, 2, 0, (x) => 2 * x),
  b: integrate2(TB_F, 0, 2, (x) => 2 * x, 4),
  ii: integrate2((y, x) => TB_F(x, y), 0, 4, (y) => y / 2, 2), // the same triangle with horizontal strips
};
agree((x) => integrate((y) => TB_F(x, y), 0, 2 * x), (x) => 2 * x ** 4, PTS, 'try-bounds inner');
if (!close(TB.a, TB.ii, 1e-6)) throw new Error('double-general: try-bounds orders differ');
/** Other order: inner ∫_{y/2}^2 x²y dx = 8y/3 − y⁴/24; outer [4y²/3 − y⁵/120] from 0 to 4. */
agree((y) => integrate((x) => TB_F(x, y), y / 2, 2), (y) => (8 * y) / 3 - y ** 4 / 24, PTS, 'try-bounds inner dx');
const TB_II_PARTS = [(4 * 4 ** 2) / 3, 4 ** 5 / 120];
if (!close(TB_II_PARTS[0] - TB_II_PARTS[1], TB.ii, 1e-6)) throw new Error('double-general: try-bounds parts');

/** Beat 5: between x = y² and x = y + 2. */
const PY = [bisect((y) => y * y - y - 2, -2, 0), bisect((y) => y * y - y - 2, 0, 3)]; // −1, 2
const PARA_II = { y: PY, x: [(y) => y * y, (y) => y + 2], tex: { a: texNum(PY[0]), b: texNum(PY[1]), lo: 'x = y^2', hi: 'x = y + 2' } };
const PARA_I = [
  { x: [0, 1], y: [(x) => -sq(x), sq], tex: { a: '0', lo: 'y = -\\sqrt{x}', hi: 'y = \\sqrt{x}' } },
  { x: [1, 4], y: [(x) => x - 2, sq], tex: { b: '4', lo: 'y = x - 2', hi: 'y = \\sqrt{x}' } },
];
const PARA_A = integrate2((y) => 1, PY[0], PY[1], (y) => y * y, (y) => y + 2);
const PARA_A_I = integrate2(() => 1, 0, 1, (x) => -sq(x), sq) + integrate2(() => 1, 1, 4, (x) => x - 2, sq);
if (!close(PARA_A, PARA_A_I, 1e-6)) throw new Error('double-general: parabola areas differ');
/** Antiderivative of y + 2 − y² at the two ends: 10/3 and −7/6. */
const PARA_F = (y) => (y * y) / 2 + 2 * y - y ** 3 / 3;
const PARA_ENDS = [PARA_F(PY[1]), PARA_F(PY[0])];
if (!close(PARA_ENDS[0] - PARA_ENDS[1], PARA_A, 1e-6)) throw new Error('double-general: parabola antiderivative');

/** Beat 6: between y = x² and y = 2x. */
const FA_B = bisect((x) => x * x - 2 * x, 1, 3); // 2
const FA_A = integrate2(() => 1, 0, FA_B, (x) => x * x, (x) => 2 * x);

/** Beat 7: the disk of radius 2. */
const DISK_R = 2;
const half = (x) => sq(DISK_R * DISK_R - x * x);
const DISK = { x: [-DISK_R, DISK_R], y: [(x) => -half(x), half], tex: { lo: 'y = -\\sqrt{4 - x^2}', hi: 'y = \\sqrt{4 - x^2}' } };
const DISK_A = integrate2(() => 1, -DISK_R, DISK_R, (x) => -half(x), half);

/** Beat 8: ∫_0^1 ∫_x^1 sin(y²) dy dx, reversed. */
const SW_I = { x: [0, 1], y: [(x) => x, 1], tex: { a: '0', b: '1', lo: 'y = x', hi: 'y = 1' } };
const SW_II = { y: [0, 1], x: [0, (y) => y], tex: { a: '0', b: '1', lo: 'x = 0', hi: 'x = y' } };
const SW_V = integrate2((y, x) => Math.sin(y * y), 0, 1, 0, (y) => y);
keyed('(1 - cos(1))/2', SW_V, 'switch'); // the value spoken and shown in beat 8
agree((y) => integrate(() => Math.sin(y * y), 0, y), (y) => y * Math.sin(y * y), PTS, 'switch inner');

/** Beat 9: ∫_0^16 ∫_0^{x^{1/4}} f dy dx. */
const RS_TOP = 16 ** 0.25; // 2
const RS_F = (x, y) => 1 + x * y; // any test integrand: the right reversal gives the same number
const RS_AREA = [integrate2(() => 1, 0, 16, 0, (x) => x ** 0.25), integrate2(() => 1, 0, RS_TOP, (y) => y ** 4, 16)];
if (!close(RS_AREA[0], RS_AREA[1], 1e-6)) throw new Error('double-general: reversal areas differ');
const RS = {
  given: integrate2(RS_F, 0, 16, 0, (x) => x ** 0.25),
  a: integrate2((y, x) => RS_F(x, y), 0, RS_TOP, (y) => y ** 4, 16),
  c: integrate2((y, x) => RS_F(x, y), 0, RS_TOP, 0, (y) => y ** 4),
};
if (!close(RS.given, RS.a, 1e-5) || close(RS.given, RS.c, 1e-3)) throw new Error('double-general: reversal check');

/** Beat 10: ∫_0^1 ∫_y^{2−y} f dx dy, split in the other order. */
const SPLIT_II = { y: [0, 1], x: [(y) => y, (y) => 2 - y], tex: { a: '0', b: '1', lo: 'x = y', hi: 'x = 2 - y' } };
const SPLIT_I = [
  { x: [0, 1], y: [0, (x) => x], tex: { a: '0', hi: 'y = x' } },
  { x: [1, 2], y: [0, (x) => 2 - x], tex: { b: '2', hi: 'y = 2 - x' } },
];
{
  const g = (x, y) => Math.exp(x) * (1 + y * y);
  const one = integrate2((y, x) => g(x, y), 0, 1, (y) => y, (y) => 2 - y);
  const two = integrate2(g, 0, 1, 0, (x) => x) + integrate2(g, 1, 2, 0, (x) => 2 - x);
  if (!close(one, two, 1e-6)) throw new Error('double-general: split orders differ');
}

/** Beat 13: under y = √x, 0 ≤ x ≤ 4. */
const SU_TOP = Math.sqrt(4);
const SU_I = integrate2(() => 1, 0, 4, 0, sq);
const SU_II = integrate2(() => 1, 0, SU_TOP, (y) => y * y, 4);
if (!close(SU_I, SU_II, 1e-6)) throw new Error('double-general: setup orders differ');
if (!close((2 / 3) * 4 ** 1.5, SU_I, 1e-6) || !close(4 * SU_TOP - SU_TOP ** 3 / 3, SU_II, 1e-6)) throw new Error('double-general: setup antiderivatives');

// ---------------------------------------------------------------- workout: reverse to integrate

/**
 * ∫_0^{m B^k} ∫_{(y/m)^{1/k}}^{B} g(x) dx dy: the region 0 ≤ x ≤ B, 0 ≤ y ≤ m x^k. Reversed, the inner integral is
 * m x^k g(x), and u = x^{k+1} turns the outer one into m/(k+1) ∫_0^U G(u) du. `answer(m, U)` is that value as typed
 * text and as TeX; switchItem checks the text against the given integral computed numerically.
 */
/** p/q · body as typed text, reduced: scaled(4, 2, '(1 - cos(1))') → '2(1 - cos(1))', scaled(1, 3, 'sin(1)') → 'sin(1)/3'. */
function scaled(p, q, body) {
  const g = gcd(p, q);
  [p, q] = [p / g, q / g];
  return `${p === 1 ? '' : p}${body}${q === 1 ? '' : `/${q}`}`;
}
/** coef(p, q) times a sum in TeX, parenthesized only when there is a coefficient. */
const times = (p, q, sum) => (coef(p, q) ? `${coef(p, q)}\\left(${sum}\\right)` : sum);
const TEMPLATES = [
  { k: 1, g: (x) => Math.exp(x * x), gTex: 'e^{x^2}', uTex: 'e^{u}', anti: 'e^{u}', Bs: [1, 2], ms: [1, 2, 3],
    answer: (m, U) => ({ text: scaled(m, 2, `(${U === 1 ? 'e' : `e^${U}`} - 1)`), tex: times(m, 2, `${U === 1 ? 'e' : `e^{${U}}`} - 1`) }) },
  { k: 1, g: (x) => Math.sin(x * x), gTex: '\\sin(x^2)', uTex: '\\sin u', anti: '-\\cos u', Bs: [1], ms: [1, 2, 4],
    answer: (m, U) => ({ text: scaled(m, 2, `(1 - cos(${U}))`), tex: times(m, 2, `1 - \\cos ${U}`) }) },
  { k: 2, g: (x) => Math.cos(x ** 3), gTex: '\\cos(x^3)', uTex: '\\cos u', anti: '\\sin u', Bs: [1], ms: [1, 3],
    answer: (m, U) => ({ text: scaled(m, 3, `sin(${U})`), tex: `${coef(m, 3)}\\sin ${U}` }) },
  { k: 2, g: (x) => Math.sqrt(1 + x ** 3), gTex: '\\sqrt{1 + x^3}', uTex: '\\sqrt{1 + u}', anti: '\\tfrac{2}{3}(1 + u)^{3/2}', Bs: [1, 2], ms: [1, 3],
    answer: (m, U) => {
      const top = (1 + U) ** 1.5;
      const v = ((2 * m) / 9) * (top - 1);
      return Number.isInteger(Math.round(top * 1e9) / 1e9)
        ? { text: ratText(v), tex: texNum(v) }
        : { text: scaled(2 * m, 9, `(${ratText(top / Math.SQRT2)}sqrt(2) - 1)`), tex: times(2 * m, 9, `${texNum(top)} - 1`) };
    } },
];

function switchItem({ t, m, B }) {
  const T = TEMPLATES[t];
  const { k } = T;
  const Y = m * B ** k; // outer upper limit
  const U = B ** (k + 1); // u-limit
  const lowTex = k === 1 ? (m === 1 ? 'y' : `\\frac{y}{${m}}`) : m === 1 ? '\\sqrt{y}' : `\\sqrt{y/${m}}`;
  const low = k === 1 ? (y) => y / m : (y) => Math.sqrt(y / m);
  const xk = `${m === 1 ? '' : m}${k === 1 ? 'x' : `x^${k}`}`; // the new inner upper limit m x^k
  const value = integrate2((y, x) => T.g(x), 0, Y, low, B); // the given order, numerically
  const ans = T.answer(m, U);
  const text = keyed(ans.text, value, `wo-switch ${t} ${m} ${B}`);
  const c = coef(m, k + 1);
  const given = `\\int_0^{${Y}}\\!\\int_{${lowTex}}^{${B}} ${T.gTex}\\,dx\\,dy`;
  const du = `du = ${k + 1}${k === 1 ? 'x' : `x^${k}`}\\,dx`;
  return {
    prompt: `Evaluate $$${given}.$$ Give the exact value (\`e\`, \`sin\`, \`cos\`, \`sqrt\` and fractions all work).`,
    answer: { type: 'number', value: text },
    hints: [
      `Draw the region: for each $y$ between $0$ and $${Y}$, $x$ runs from $${lowTex}$ to $${B}$. The left edge is the curve $y = ${xk}$.`,
      `In the other order $0 \\le x \\le ${B}$ and $0 \\le y \\le ${xk}$, so the inner integral is $\\int_0^{${xk}} ${T.gTex}\\,dy = ${xk}\\,${T.gTex}$.`,
      `Substitute $u = x^${k + 1}$, $${du}$.`,
    ],
    solution: [
      `$${T.gTex}$ has no elementary antiderivative in $x$, so reverse the order. The limits say $0 \\le y \\le ${Y}$ and $${lowTex} \\le x \\le ${B}$: the region between the curve $y = ${xk}$, the $x$-axis and the line $x = ${B}$.`,
      `With vertical strips: $0 \\le x \\le ${B}$, $0 \\le y \\le ${xk}$. So $$${given} = \\int_0^{${B}}\\!\\int_0^{${xk}} ${T.gTex}\\,dy\\,dx = \\int_0^{${B}} ${xk}\\,${T.gTex}\\,dx.$$`,
      `With $u = x^${k + 1}$, $${du}$, and $u$ from $0$ to $${U}$: $$\\int_0^{${B}} ${xk}\\,${T.gTex}\\,dx = ${c}\\int_0^{${U}} ${T.uTex}\\,du = ${c}\\Big[${T.anti}\\Big]_0^{${U}} = ${ans.tex}.$$`,
      `Check: computed numerically, the original integral is $\\approx ${value.toPrecision(5)}$, the same as $${ans.tex}$.`,
    ],
  };
}
const WO_SWITCH = switchItem({ t: 0, m: 1, B: 1 });
if (!close(compile(WO_SWITCH.answer.value)(), (Math.E - 1) / 2)) throw new Error('double-general: wo-switch is not PLAN\'s (e − 1)/2');

// ---------------------------------------------------------------- scene helpers

/**
 * The unit-square plane of beats 1, 2, 8, 11, 15 (range padded past 1 so strip labels fit). No tick labels: the
 * strip's limit labels name the numbers that matter, and tick labels would sit on top of them.
 */
const unitPlane = (s, o) => s.plane({ range: [-0.25, 1.3, -0.25, 1.3], step: 0.5, labels: false, names: ['x', 'y'], ...o });

// ---------------------------------------------------------------- the lecture

export default {
  id: 'double-general',
  title: 'Double integrals over general regions',
  goals: [
    'Describe a region with inequalities from its picture: type I ($a \\le x \\le b$, $g_1(x) \\le y \\le g_2(x)$) and type II ($c \\le y \\le d$, $h_1(y) \\le x \\le h_2(y)$)',
    'Set up and evaluate $\\iint_R f\\,dA$ over such regions; areas as $\\iint_R 1\\,dA$, volumes under surfaces',
    'Switch the order of integration by redrawing the region, splitting it when a boundary formula changes',
  ],
  beats: [
    // 1
    {
      id: 'type-i',
      title: 'Vertical strips',
      scene(s) {
        const p = unitPlane(s, { x: 680, y: 300, width: 460, visible: false });
        const R = p.region(lens(), { visible: false });
        const st = R.strip(0.6, { visible: false });
        const enter = s.tex('\\text{enters on } \\col{green}{y = x^2}', { x: 225, y: 120, size: 34, visible: false });
        const leave = s.tex('\\text{leaves on } \\col{red}{y = x}', { x: 225, y: 180, size: 34, visible: false });
        const int = s.tex('\\int_{\\part{a}{0}}^{\\part{b}{1}}\\!\\int_{\\part{lo}{\\col{green}{x^2}}}^{\\part{hi}{\\col{red}{x}}} f\\,dy\\,dx', { x: 225, y: 320, size: 40, visible: false });
        const inner = s.tex('\\text{inner limits: depend on } x', { x: 232, y: 440, size: 30, visible: false });
        const outer = s.tex('\\text{outer limits: numbers}', { x: 232, y: 490, size: 30, visible: false });
        return { p, R, st, enter, leave, int, inner, outer };
      },
      steps: [
        {
          say: 'Here is a region that isn\'t a rectangle: everything between the parabola $y = x^2${y equals x squared} and the line $y = x${y equals x}. Draw one vertical strip through it. It enters the region on the bottom curve, and it leaves on the top curve.',
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            await o.R.draw();
            await o.st.draw();
            await o.enter.fadeIn();
            await o.leave.fadeIn();
          },
        },
        {
          say: 'Those two curves are the inner limits. They\'re functions of $x${x}, because where the strip enters and leaves depends on where you put it.',
          do: async (s, o) => {
            await o.int.write({ duration: 1300 });
            await s.all(s.ring([o.int, 'lo'], { color: 'green' }), s.ring([o.int, 'hi'], { color: 'red' }));
            await o.st.slideTo(0.3, { duration: 900 });
            await o.st.slideTo(0.6, { duration: 1100 });
            await o.inner.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'Now sweep the strip across the region. It starts at $x = 0${x equals zero} and stops at $x = 1${x equals one}: the outer limits are plain numbers. That\'s a type one region.',
          do: async (s, o) => {
            await o.st.sweep(0.02, { duration: 1000 });
            await o.st.sweep(0.98, { duration: 2600 });
            await o.st.slideTo(0.6, { duration: 900 });
            await s.all(s.ring([o.int, 'a'], { color: 'yellow' }), s.ring([o.int, 'b'], { color: 'yellow' }), o.outer.fadeIn());
          },
        },
      ],
    },

    // 2
    {
      id: 'type-i-eval',
      title: 'Evaluating it',
      scene(s) {
        const p = unitPlane(s, { x: 730, y: 300, width: 360, range: [-0.2, 1.75, -0.25, 1.3], step: 0.6 });
        const R = p.region(lens(), {});
        const st = R.strip(0.35, { labelSize: 30 });
        const pad = s.scratch({ x: 40, y: 40, w: 480, h: 525, title: '', visible: false });
        return { p, R, st, pad };
      },
      steps: [
        {
          say: 'Take $f = xy${f equals x y}. The inner integral is in $y${y}, so $x${x} is a constant while you do it. Antidifferentiate, then plug in the strip\'s ends: $x${x} on top, $x^2${x squared} on the bottom.',
          do: async (s, o) => {
            await o.pad.reveal();
            await o.pad.add('\\int_0^1\\!\\int_{x^2}^{x} xy\\,dy\\,dx', { tex: true });
            await o.pad.add(dfrac('= \\int_0^1 \\Big[\\frac{x y^2}{2}\\Big]_{y = x^2}^{y = x} dx'), { color: 'blue', tex: true });
            await o.pad.add(dfrac('= \\int_0^1 \\frac{x\\cdot x^2 - x\\,(x^2)^2}{2}\\,dx'), { color: 'blue', tex: true });
            await o.pad.add(dfrac('= \\int_0^1 \\frac{x^3 - x^5}{2}\\,dx'), { color: 'blue', tex: true });
          },
          hold: 3000,
        },
        {
          say: 'What\'s left is an ordinary integral in $x${x}, from zero to one. It comes out to one twenty-fourth.',
          do: async (s, o) => {
            await o.pad.add(dfrac('= \\Big[\\frac{x^4}{8} - \\frac{x^6}{12}\\Big]_0^1'), { tex: true });
            await o.pad.add(dfrac(`= ${texNum(P3 / 2)} - ${texNum(P5 / 2)} = \\col{green}{${texNum(LENS_I)}}`), { tex: true });
          },
          hold: 2500,
        },
        {
          say: 'Now describe the same region with horizontal strips. Each one runs from the line $x = y${x equals y} on the left to the parabola $x = \\sqrt y${x equals root y} on the right, for $y${y} from zero to one. Same region, so the same answer.',
          do: async (s, o) => {
            await o.R.switchTo(lensII);
            await o.R.activeStrip.sweep(0.75, { duration: 1400 });
            await o.pad.clear();
            await o.pad.add('\\int_0^1\\!\\int_{y}^{\\sqrt{y}} xy\\,dx\\,dy', { tex: true });
          },
        },
        {
          say: 'Check it. Now the inner integral is in $x${x}: plug $x = \\sqrt y${x equals root y} and $x = y${x equals y} into $\\frac{x^2 y}{2}${x squared y, over two}, and you get $\\frac{y^2 - y^3}{2}${y squared minus y cubed, over two}. Integrate from zero to one: one sixth minus one eighth, one twenty-fourth again.',
          do: async (s, o) => {
            await o.pad.add(dfrac('= \\int_0^1 \\Big[\\frac{x^2 y}{2}\\Big]_{x = y}^{x = \\sqrt{y}} dy'), { color: 'blue', tex: true });
            await o.pad.add(dfrac('= \\int_0^1 \\frac{(\\sqrt{y})^2\\, y - y^2\\cdot y}{2}\\,dy'), { color: 'blue', tex: true });
            await o.pad.add(dfrac('= \\int_0^1 \\frac{y^2 - y^3}{2}\\,dy'), { color: 'blue', tex: true });
            await o.pad.add(dfrac('= \\Big[\\frac{y^3}{6} - \\frac{y^4}{8}\\Big]_0^1'), { tex: true });
            await o.pad.add(dfrac(`= ${texNum(LENS_II_PARTS[0])} - ${texNum(LENS_II_PARTS[1])} = \\col{green}{${texNum(LENS_II)}}\\ \\checkmark`), { tex: true });
          },
        },
      ],
    },

    // 3
    {
      id: 'triangle',
      title: 'A triangle',
      scene(s) {
        const p = unitPlane(s, { x: 245, y: 270, width: 380, step: 1, visible: false });
        const R = p.region(TRI, { visible: false });
        const st = R.strip(0.6, { visible: false });
        const e1 = s.tex('\\int_0^1\\!\\int_0^{\\col{red}{1 - x}} (x + y)\\,dy\\,dx', { x: 690, y: 105, size: 34, visible: false });
        const e2 = s.tex('= \\int_0^1 \\Big[xy + \\frac{y^2}{2}\\Big]_{y = 0}^{y = 1 - x}\\,dx', { x: 690, y: 205, size: 30, visible: false });
        const e3 = s.tex('= \\int_0^1 \\Big(x(1 - x) + \\frac{(1 - x)^2}{2}\\Big)\\,dx', { x: 690, y: 300, size: 30, visible: false });
        const e4 = s.tex('= \\int_0^1 \\frac{1 - x^2}{2}\\,dx', { x: 690, y: 395, size: 30, visible: false });
        const e5 = s.tex(`= \\Big[\\frac{x}{2} - \\frac{x^3}{6}\\Big]_0^1 = ${texNum(TRI_PARTS[0])} - ${texNum(TRI_PARTS[1])} = \\col{green}{${texNum(TRI_V)}}`, { x: 690, y: 490, size: 30, visible: false });
        const sp = s.space3d({ x: 680, y: 300, size: 290, range: [[0, 1.15], [0, 1.15], [0, 1.15]], ticks: 0.5, floor: true, yaw: 60, pitch: 22, visible: false });
        const shadow = sp.region({ x: [0, 1], y: [0, (x) => 1 - x] }, { color: C.blue, visible: false });
        const wedge = sp.solid({ domain: { x: [0, 1], y: [0, (x) => 1 - x] }, top: (x, y) => x + y, color: C.blue, opacity: 0.55, visible: false });
        const slab = wedge.slab('x', 0.8, 0.08, { visible: false });
        const zlab = sp.label3d([0, 1, 1.15], 'z = x + y', { color: C.blue, size: 32, visible: false });
        const vol = s.tex(`V = ${texNum(TRI_V)}`, { x: 245, y: 515, size: 36, color: C.green, visible: false });
        return { p, R, st, e1, e2, e3, e4, e5, sp, shadow, wedge, slab, zlab, vol };
      },
      steps: [
        {
          say: 'A triangle with corners at the origin, $(1, 0)${one, zero}, and $(0, 1)${zero, one}. A vertical strip starts on the $x${x}-axis and stops on the hypotenuse, the line $y = 1 - x${y equals one minus x}.',
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            await o.R.draw();
            await o.st.draw();
            await o.st.slideTo(0.2, { duration: 1100 });
          },
        },
        {
          say: 'Integrate $x + y${x plus y} up the strip first, holding $x${x} fixed. Plug the strip\'s ends into the antiderivative, and it simplifies to $\\frac{1 - x^2}{2}${one minus x squared, over two}.',
          do: async (s, o) => {
            await o.e1.write({ duration: 1200 });
            await o.e2.write({ duration: 1000 });
            await o.e3.write({ duration: 1000 });
            await o.e4.write({ duration: 900 });
          },
          hold: 3000,
        },
        {
          say: 'Then integrate across, from $x = 0${x equals zero} to $x = 1${x equals one}: one half minus one sixth, which is one third.',
          do: async (s, o) => {
            await o.e5.write({ duration: 1100 });
          },
          hold: 2500,
        },
        {
          say: 'That one third is a volume: the wedge under the plane $z = x + y${z equals x plus y}, standing on the triangle. Every strip becomes a slice of the wedge, and the inner integral is that slice\'s area.',
          do: async (s, o) => {
            await s.all(o.e1.fadeOut(), o.e2.fadeOut(), o.e3.fadeOut(), o.e4.fadeOut(), o.e5.fadeOut());
            await o.sp.fadeIn({ shift: [0, 0] });
            await s.all(o.shadow.fadeIn(), o.wedge.draw({ duration: 1400 }), o.zlab.fadeIn({ delay: 900 }));
            await s.all(o.slab.fadeIn(), o.st.slideTo(0.84, { duration: 500 }));
            await s.all(o.slab.moveTo(0.16, { duration: 2400 }), o.st.slideTo(0.2, { duration: 2400 }));
          },
        },
        {
          say: 'Add up all the slices from $x = 0${x equals zero} to $x = 1${x equals one}, and you get the volume of the wedge: one third.',
          do: async (s, o) => {
            await s.all(o.slab.fadeOut(), o.vol.fadeIn());
            await o.sp.orbit(-40, 3200);
          },
        },
      ],
    },

    // 4
    {
      id: 'try-bounds',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Picture a vertical strip in this triangle, and read off where it starts and stops.',
      prompt: 'The triangle $T$ has corners $(0,0)$, $(2,0)$ and $(2,4)$. Which iterated integral is the volume under $z = x^2y$ above $T$?',
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 520, height: 540, range: [-0.5, 3, -0.5, 4.6], labels: false, names: ['x', 'y'] });
        p.region({ x: [0, 2], y: [0, (x) => 2 * x] }, {});
        p.label([0.95, 2.4], 'y = 2x', { size: 54, color: C.blue, anchor: 'left' });
        p.label([2, 4], '(2, 4)', { size: 50, anchor: 'right' });
        p.label([2, 0], '(2, 0)', { size: 50, anchor: 'above left' });
      },
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: '$\\displaystyle\\int_0^2\\!\\int_0^{2x} x^2y\\,dy\\,dx$', why: 'Right: each vertical strip runs from the $x$-axis up to the line $y = 2x$, for $0 \\le x \\le 2$.' },
        { id: 'b', label: '$\\displaystyle\\int_0^2\\!\\int_{2x}^{4} x^2y\\,dy\\,dx$', why: 'That\'s the triangle above the line: $(0,0)$, $(0,4)$, $(2,4)$.' },
        { id: 'c', label: '$\\displaystyle\\int_0^{2x}\\!\\int_0^2 x^2y\\,dx\\,dy$', why: 'Outer limits must be constants: after both integrals no variable may be left.' },
        { id: 'd', label: '$\\displaystyle\\int_0^4\\!\\int_0^{y/2} x^2y\\,dx\\,dy$', why: 'For fixed $y$ the horizontal strip runs from the line $x = y/2$ to $x = 2$, not from $0$.' },
      ],
      hint: 'A vertical strip at $x$ starts on the $x$-axis. Where does it stop?',
      solution: [
        'The slanted side runs from $(0,0)$ to $(2,4)$: the line $y = 2x$. A vertical strip at $x$ goes from $y = 0$ up to $y = 2x$, and $x$ runs from $0$ to $2$.',
        `So $$\\begin{aligned} V &= \\int_0^2\\!\\int_0^{2x} x^2y\\,dy\\,dx = \\int_0^2 \\Big[\\frac{x^2y^2}{2}\\Big]_{y = 0}^{y = 2x} dx \\\\ &= \\int_0^2 x^2\\cdot\\frac{(2x)^2}{2}\\,dx = \\int_0^2 2x^4\\,dx = \\Big[\\frac{2x^5}{5}\\Big]_0^2 = ${texNum(TB.a)}. \\end{aligned}$$`,
        `Check in the other order: horizontal strips run from $x = y/2$ to $x = 2$, for $0 \\le y \\le 4$: $$\\begin{aligned} \\int_0^4\\!\\int_{y/2}^{2} x^2y\\,dx\\,dy &= \\int_0^4 \\Big[\\frac{x^3y}{3}\\Big]_{x = y/2}^{x = 2} dy = \\int_0^4 \\Big(\\frac{8y}{3} - \\frac{y^4}{24}\\Big)\\,dy \\\\ &= \\Big[\\frac{4y^2}{3} - \\frac{y^5}{120}\\Big]_0^4 = ${texNum(TB_II_PARTS[0])} - ${texNum(TB_II_PARTS[1])} = ${texNum(TB.ii)}. \\end{aligned}$$ (Choice b, the other triangle, would give $${texNum(TB.b)}$.)`,
      ],
    },

    // 5
    {
      id: 'type-ii',
      title: 'When horizontal is easier',
      scene(s) {
        const p = s.plane({ x: 690, y: 300, width: 440, range: [-0.7, 4.6, -1.7, 2.7], step: 1.5, labels: false, names: ['x', 'y'], visible: false });
        const R = p.region(PARA_I, { visible: false });
        const st = R.strip(0.5, { visible: false });
        const cut = p.line({ through: [PARA_I[1].x[0], 0], dir: [0, 1] }, { color: C.yellow, width: 3, dash: true, visible: false });
        const two = s.tex('\\text{vertical: two bottoms}', { x: 225, y: 110, size: 30, color: C.yellow, visible: false });
        const bottoms = PARA_I.map((pc, i) => s.tex(`\\col{green}{${pc.tex.lo}}\\ \\ \\text{for } ${pc.x[0]} \\le x \\le ${pc.x[1]}`, { x: 225, y: 175 + 55 * i, size: 30, visible: false }));
        const meet = s.tex(`(y + ${texNum(-PY[0])})(y - ${texNum(PY[1])}) = 0`, { x: 225, y: 135, size: 30, visible: false });
        const desc = s.tex(`${texNum(PY[0])} \\le y \\le ${texNum(PY[1])}`, { x: 225, y: 190, size: 32, visible: false });
        const desc2 = s.tex('\\col{green}{y^2} \\le x \\le \\col{red}{y + 2}', { x: 225, y: 80, size: 32, visible: false });
        const area = s.tex(`A = \\int_{${texNum(PY[0])}}^{${texNum(PY[1])}}\\!\\int_{y^2}^{y + 2} dx\\,dy`, { x: 225, y: 280, size: 32, visible: false });
        const val = s.tex(`= \\int_{${texNum(PY[0])}}^{${texNum(PY[1])}} (y + 2 - y^2)\\,dy`, { x: 225, y: 390, size: 30, visible: false });
        const anti = s.tex(`= \\Big[\\frac{y^2}{2} + 2y - \\frac{y^3}{3}\\Big]_{${texNum(PY[0])}}^{${texNum(PY[1])}}`, { x: 225, y: 345, size: 30, visible: false });
        const val2 = s.tex(`= ${texNum(PARA_ENDS[0])} - \\left(${texNum(PARA_ENDS[1])}\\right) = \\col{green}{${texNum(PARA_A)}}`, { x: 225, y: 450, size: 30, visible: false });
        return { p, R, st, cut, two, bottoms, meet, desc, desc2, area, val, anti, val2 };
      },
      steps: [
        {
          say: 'Now the region between the parabola $x = y^2${x equals y squared} and the line $x = y + 2${x equals y plus two}. Try vertical strips. On the left the strip starts on the lower half of the parabola, but past $x = 1${x equals one} it starts on the line. Two different formulas: you\'d have to split.',
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            await o.R.draw();
            await o.st.draw();
            await o.st.sweep(2.6, { duration: 2400 });
            await s.all(o.cut.draw(), o.two.fadeIn());
            await o.bottoms[0].fadeIn();
            await o.bottoms[1].fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'Turn the strips sideways. Every horizontal strip enters on the parabola and leaves on the line, all the way up. One formula each: a type two region.',
          do: async (s, o) => {
            await s.all(o.cut.fadeOut(), o.two.fadeOut(), ...o.bottoms.map((b) => b.fadeOut()));
            await o.R.switchTo(PARA_II);
            await o.R.activeStrip.sweep(1.6, { duration: 1500 });
            await o.R.activeStrip.sweep(-0.6, { duration: 1500 });
            await o.desc2.write();
          },
        },
        {
          say: 'The outer limits are where the curves meet: $y^2 = y + 2${y squared equals y plus two}, so $y = -1${y equals minus one} and $y = 2${y equals two}. Integrate one over the region: the inner integral is just the strip\'s length, $y + 2 - y^2${y plus two minus y squared}.',
          do: async (s, o) => {
            await o.meet.write();
            await o.desc.write();
            await o.area.write();
            await o.val.write({ duration: 1000 });
          },
          hold: 3000,
        },
        {
          say: 'Antidifferentiate and plug in both ends: ten thirds, minus minus seven sixths. The area is nine halves.',
          do: async (s, o) => {
            await s.all(o.desc2.fadeOut(), o.meet.fadeOut(), o.desc.fadeOut(), o.area.shift(0, -150, { duration: 700 }), o.val.shift(0, -150, { duration: 700 }));
            await o.anti.write({ duration: 1000 });
            await o.val2.write();
          },
        },
      ],
    },

    // 6
    {
      id: 'fill-area',
      kind: 'blanks',
      title: 'Fill in the limits',
      say: 'Set this one up yourself. Vertical strips, and the inner limits are functions of x.',
      prompt: 'The area between $y = x^2$ and $y = 2x$, with vertical strips. Fill in the limits (expressions in $x$, typed like `3x^2`) and the area as an exact number.',
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 520, height: 540, range: [-0.5, 3, -0.5, 4.6], labels: false, names: ['x', 'y'] });
        p.region({ x: [0, FA_B], y: [(x) => x * x, (x) => 2 * x] }, {});
        p.label([1.15, 2.8], 'y = 2x', { size: 54, color: C.blue, anchor: 'left' });
        p.label([1.5, 2.25], 'y = x^2', { size: 54, color: C.blue, anchor: 'below right' });
      },
      lines: [
        [
          'A = ',
          {
            tex: '\\int_0^{\\blank{b}}\\!\\int_{\\blank{lo}}^{\\blank{hi}} dy\\,dx = \\blank{A}',
            blanks: {
              b: { answer: { type: 'number', value: ratText(FA_B) }, hint: 'Where do $y = x^2$ and $y = 2x$ meet?' },
              lo: { answer: { type: 'expr', value: 'x^2', vars: ['x'] }, width: 2.6, hint: 'Where does a vertical strip enter? Between the crossings, which curve is lower?' },
              hi: { answer: { type: 'expr', value: '2x', vars: ['x'] }, width: 2.6, hint: 'Where does a vertical strip leave?' },
              A: { answer: { type: 'number', value: ratText(FA_A) }, width: 2.6, hint: '$\\int_0^2 (2x - x^2)\\,dx$.' },
            },
          },
        ],
      ],
      solution: [
        `The curves meet where $x^2 = 2x$: $x = 0$ and $x = ${texNum(FA_B)}$. In between the line is on top ($2x \\ge x^2$), so each vertical strip runs from $y = x^2$ up to $y = 2x$.`,
        `$$\\begin{aligned} A &= \\int_0^{${texNum(FA_B)}}\\!\\int_{x^2}^{2x} dy\\,dx = \\int_0^{${texNum(FA_B)}} \\Big[y\\Big]_{y = x^2}^{y = 2x} dx = \\int_0^{${texNum(FA_B)}} (2x - x^2)\\,dx \\\\ &= \\Big[x^2 - \\frac{x^3}{3}\\Big]_0^{${texNum(FA_B)}} = ${texNum(FA_B ** 2)} - ${texNum(FA_B ** 3 / 3)} = ${texNum(FA_A)}. \\end{aligned}$$`,
        `Swapped limits ($2x$ at the bottom, $x^2$ on top) give $${texNum(-FA_A)}$: a negative area is the tell that the lower curve went on top.`,
      ],
    },

    // 7
    {
      id: 'circle-region',
      title: 'Circles: two halves',
      scene(s) {
        const p = s.plane({ x: 690, y: 300, width: 440, range: [-2.9, 2.9, -2.9, 2.9], labels: false, names: ['x', 'y'], visible: false });
        const R = p.region(DISK, { visible: false });
        const st = R.strip(0.6, { visible: false, labels: false });
        const int = s.tex('\\int_{-2}^{2}\\!\\int_{\\col{green}{-\\sqrt{4 - x^2}}}^{\\col{red}{\\sqrt{4 - x^2}}} f\\,dy\\,dx', { x: 245, y: 120, size: 34, visible: false });
        const area = s.tex('A = \\int_{-2}^{2} 2\\sqrt{4 - x^2}\\,dx', { x: 245, y: 225, size: 30, visible: false });
        const area2 = s.tex(`= ${texNum(DISK_A)}`, { x: 245, y: 297, size: 32, color: C.green, visible: false });
        const card = s.defCard({ kind: 'note', title: 'Coming soon: polar', x: 250, y: 455, width: 410, body: 'In polar coordinates the disk is just $0 \\le r \\le 2$, $0 \\le \\theta \\le 2\\pi$.', visible: false });
        return { p, R, st, int, area, area2, card };
      },
      steps: [
        {
          say: 'A disk of radius two. Its boundary circle isn\'t the graph of one function. But each vertical strip runs from the bottom half, $y = -\\sqrt{4 - x^2}${y equals minus root four minus x squared}, up to the top half, $y = \\sqrt{4 - x^2}${y equals root four minus x squared}.',
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            await o.R.draw();
            await o.st.draw();
            await o.st.sweep(-1.4, { duration: 2000 });
            await o.int.write({ duration: 1200 });
          },
          hold: 2500,
        },
        {
          say: 'Put in $f = 1${f equals one} and you get the area, four pi, but only after a trig substitution.',
          do: async (s, o) => {
            await o.area.write();
            await o.area2.write({ duration: 600 });
            await o.st.sweep(-0.6, { duration: 1800 });
          },
        },
        {
          say: 'Those square roots are the sign that rectangular coordinates are fighting the shape. In polar coordinates the same disk is just $r${r} from zero to two, all the way around. That\'s coming in a few lectures.',
          do: async (s, o) => {
            await o.card.reveal();
          },
        },
      ],
    },

    // 8
    {
      id: 'switch',
      title: 'Switching the order',
      scene(s) {
        const given = s.tex('\\int_0^1\\!\\int_x^1 \\part{g}{\\sin(y^2)}\\,dy\\,dx', { x: 280, y: 90, size: 36, visible: false });
        const stamp = s.stamp('no antiderivative', { x: 280, y: 190, size: 30, rotate: -5 });
        const r = s.tex('0 \\le x \\le 1,\\ \\ \\col{green}{x} \\le y \\le \\col{red}{1}', { x: 280, y: 255, size: 32, visible: false });
        const i1 = s.tex('= \\int_0^1\\!\\int_0^{y} \\sin(y^2)\\,dx\\,dy', { x: 280, y: 340, size: 32, visible: false });
        const i2 = s.tex('= \\int_0^1 \\part{y}{y}\\,\\sin(y^2)\\,dy', { x: 280, y: 440, size: 30, visible: false });
        const usub = s.tex('u = y^2,\\ \\ du = 2y\\,dy', { x: 280, y: 290, size: 30, color: C.muted, visible: false });
        const i3 = s.tex('= \\frac12\\int_0^1 \\sin u\\,du', { x: 280, y: 375, size: 30, visible: false });
        const i4 = s.tex('= \\frac12\\Big[-\\cos u\\Big]_0^1 = \\col{green}{\\frac{1 - \\cos 1}{2}}', { x: 280, y: 475, size: 30, visible: false });
        const p = unitPlane(s, { x: 730, y: 300, width: 360, range: [-0.6, 1.3, -0.25, 1.6], step: 1, visible: false });
        const R = p.region(SW_I, { visible: false });
        const st = R.strip(0.35, { visible: false, labelSize: 30 });
        return { given, stamp, r, i1, i2, usub, i3, i4, p, R, st };
      },
      steps: [
        {
          say: 'Here\'s an integral you can\'t do as written. The inner integral is in $y${y}, and $\\sin(y^2)${sine of y squared} has no elementary antiderivative.',
          do: async (s, o) => {
            await o.given.write({ duration: 1200 });
            o.ringG = await s.ring([o.given, 'g'], { color: 'yellow' });
            await o.stamp.slam();
          },
        },
        {
          say: 'So read the region off the limits. Outside, $x${x} runs from zero to one. Inside, $y${y} runs from the line $y = x${y equals x} up to $y = 1${y equals one}. That\'s the triangle above the diagonal.',
          do: async (s, o) => {
            await o.r.write();
            await o.p.draw({ duration: 700 });
            await o.R.draw();
            await o.st.draw();
          },
          hold: 2500,
        },
        {
          say: 'Describe the same triangle with horizontal strips. Each one starts at $x = 0${x equals zero} and stops on the diagonal, at $x = y${x equals y}. And $y${y} runs from zero to one.',
          do: async (s, o) => {
            await o.R.switchTo(SW_II);
            await o.r.swap('0 \\le y \\le 1,\\ \\ \\col{green}{0} \\le x \\le \\col{red}{y}');
            await o.R.activeStrip.sweep(0.55, { duration: 1200 });
          },
        },
        {
          say: 'Now the inner integral is in $x${x}, and $\\sin(y^2)${sine of y squared} is a constant there: integrating it just multiplies by the strip\'s length, $y${y}.',
          do: async (s, o) => {
            await o.i1.write();
            await o.i2.write({ duration: 1000 });
            o.ringY = await s.ring([o.i2, 'y'], { color: 'yellow' });
          },
        },
        {
          say: 'That extra $y${y} is exactly what the substitution $u = y^2${u equals y squared} needs: $du = 2y\\,dy${d u equals two y d y}, and $u${u} runs from zero to one. The answer: one minus cosine one, over two.',
          do: async (s, o) => {
            await s.all(o.given.fadeOut(), o.ringG.fadeOut(), o.stamp.fadeOut(), o.r.fadeOut(), o.ringY.fadeOut());
            await s.all(o.i1.shift(0, -240, { duration: 700 }), o.i2.shift(0, -240, { duration: 700 }));
            await o.i1.swap('\\int_0^1\\!\\int_0^{y} \\sin(y^2)\\,dx\\,dy', { duration: 400 });
            await o.usub.write({ duration: 800 });
            await o.i3.write({ duration: 900 });
            await o.i4.write({ duration: 1100 });
          },
          hold: 2500,
        },
      ],
    },

    // lab
    {
      id: 'lab-switch',
      kind: 'lab',
      title: 'Switching the order in the lab',
      say: 'Here is the same move in the integrals calculator. Watch it redraw the triangle both ways, then switch the order of a new integral yourself.',
      prompt: 'The lab\u2019s **integrals calculator** draws the region your bounds describe and evaluates the iterated integral. Switching the order is right exactly when the picture and the value stay the same.',
      tool: 'integrals',
      hide: ['presets', 'notes', 'sys', 'riemann', 'n'],
      example: {
        values: { sys: 'rect2', order: 'yx', f: 'sin(y^2)', yx_o: ['0', '1'], yx_m: ['x', '1'], strip: true },
        steps: [
          { note: 'The integral from the slide, $dy\\,dx$: each vertical strip runs from $y = x$ up to $y = 1$, so the region is the triangle above the diagonal. The value is $\\frac{1 - \\cos 1}{2} \\approx 0.2298$, even though nobody could do the inner integral by hand.' },
          { note: 'Now $dx\\,dy$: horizontal strips from $x = 0$ to $x = y$, for $0 \\le y \\le 1$. Same triangle, same value; look at the worked steps for the inner integral, which is now easy.', values: { order: 'xy', xy_o: ['0', '1'], xy_m: ['0', 'y'] } },
        ],
      },
      task: {
        prompt: 'The calculator now shows $\\displaystyle\\int_0^4\\!\\int_{\\sqrt x}^{2} xy\\,dy\\,dx = \\frac{16}{3}$. Switch the order to $dx\\,dy$ and type bounds for the **same region**: the value should stay $\\frac{16}{3} \\approx 5.3333$.',
        start: { values: { order: 'yx', f: 'x y', yx_o: ['0', '4'], yx_m: ['sqrt(x)', '2'] } },
        check(snap, h) {
          const r = snap.results;
          if (r.error) return r.error;
          if (typeof r.value !== 'number') return false;
          if (!h.sameExpr(snap.values.f, 'x y', ['x', 'y'])) return 'Keep the integrand $f = xy$; only the bounds change.';
          if (r.coords !== 'xy') return 'Switch the order of integration to $dx\\,dy$ ($x$ first).';
          if (!h.near(r.regionMeasure, 8 / 3, 1e-4)) return `Not the same region yet: yours has area $${r.regionMeasure.toFixed(4)}$, the original has area $\\frac83 \\approx 2.6667$. For a fixed $y$, where does a horizontal strip start and stop?`;
          if (!h.near(r.value, 16 / 3, 1e-4)) return `The area is right but the value is $${r.value.toFixed(4)}$, not $\\frac{16}{3}$: the region is a different shape with the same area.`;
          return true;
        },
        hint: 'Sketch it: the region lies between the $y$-axis and the curve $y = \\sqrt x$, below the line $y = 2$. Solve the curve for $x$.',
        solution: { values: { order: 'xy', xy_o: ['0', '2'], xy_m: ['0', 'y^2'] }, note: 'The curve $y = \\sqrt x$ is $x = y^2$. A horizontal strip at height $y$ starts on the $y$-axis and stops on the curve, and $y$ runs from $0$ to $2$: $\\int_0^2\\!\\int_0^{y^2} xy\\,dx\\,dy = \\frac{16}{3}$.' },
        success: '**Same region, same $\\frac{16}{3}$.** Switching the order never changes the integral, only how you slice the region, so read the region off the old bounds first.',
      },
    },

    // 9
    {
      id: 'try-switch',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn to reverse one. Draw it first.',
      prompt: 'Reverse the order of integration: $$\\int_0^{16}\\!\\int_0^{x^{1/4}} f(x, y)\\,dy\\,dx = \\;?$$',
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 860, height: 460, range: [-1, 17.5, -0.6, 2.9], step: 2, labels: false, names: ['x', 'y'] });
        p.region({ x: [0, 16], y: [0, (x) => x ** 0.25] }, {});
        p.label([9, 1.75], 'y = x^{1/4}', { size: 56, color: C.blue, anchor: 'above' });
        p.label([16, 0], '16', { size: 50, anchor: 'below' });
      },
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: '$\\displaystyle\\int_0^2\\!\\int_{y^4}^{16} f\\,dx\\,dy$', why: 'Right: for fixed $y$ the strip starts on the curve $x = y^4$ and runs to $x = 16$; $y$ goes up to $16^{1/4} = 2$.' },
        { id: 'b', label: '$\\displaystyle\\int_0^{x^{1/4}}\\!\\int_0^{16} f\\,dx\\,dy$', why: 'Swapping the d\'s without redrawing leaves a variable in the outer limits.' },
        { id: 'c', label: '$\\displaystyle\\int_0^2\\!\\int_0^{y^4} f\\,dx\\,dy$', why: 'The region is to the right of the curve $x = y^4$, up to $x = 16$, not to its left.' },
        { id: 'd', label: '$\\displaystyle\\int_0^{16}\\!\\int_{y^4}^{16} f\\,dx\\,dy$', why: `$y$ only goes up to $16^{1/4} = ${texNum(RS_TOP)}$.` },
      ],
      hint: 'Solve $y = x^{1/4}$ for $x$, and find the highest $y$ in the region.',
      solution: [
        'The limits say $0 \\le x \\le 16$ and $0 \\le y \\le x^{1/4}$: the region under the curve $y = x^{1/4}$, above the $x$-axis.',
        `Solved for $x$, the curve is $x = y^4$. The top of the region is $y = 16^{1/4} = ${texNum(RS_TOP)}$. A horizontal strip at height $y$ enters on the curve and leaves on the line $x = 16$.`,
        `So the integral is $\\int_0^{${texNum(RS_TOP)}}\\!\\int_{y^4}^{16} f\\,dx\\,dy$. (Check with $f = 1$: both orders give $${texNum(RS_AREA[0])}$.)`,
      ],
    },

    // 10
    {
      id: 'switch-split',
      title: 'A switch that needs two pieces',
      scene(s) {
        const p = s.plane({ x: 480, y: 195, width: 520, range: [-0.3, 2.3, -0.25, 1.35], step: 1, labels: false, names: ['x', 'y'], visible: false });
        const R = p.region(SPLIT_II, { visible: false });
        const st = R.strip(0.85, { visible: false, labelSize: 30 });
        const cut = p.line({ through: [SPLIT_I[1].x[0], 0], dir: [0, 1] }, { color: C.yellow, width: 3, dash: true, visible: false });
        const e0 = s.tex('\\int_0^1\\!\\int_y^{2 - y} f\\,dx\\,dy', { x: 480, y: 425, size: 32, visible: false });
        const e1 = s.tex('= \\int_0^1\\!\\int_0^{\\col{red}{x}} f\\,dy\\,dx + \\int_1^2\\!\\int_0^{\\col{red}{2 - x}} f\\,dy\\,dx', { x: 480, y: 520, size: 30, visible: false });
        return { p, R, st, cut, e0, e1 };
      },
      steps: [
        {
          say: 'Reverse $\\int_0^1\\!\\int_y^{2-y} f\\,dx\\,dy${the integral from zero to one, of the integral from y to two minus y, of f d x d y}. Draw it first: horizontal strips from the line $x = y${x equals y} to the line $x = 2 - y${x equals two minus y}. A triangle with its peak at $(1, 1)${one, one}.',
          do: async (s, o) => {
            await o.e0.write();
            await o.p.draw({ duration: 700 });
            await o.R.draw();
            await o.st.draw();
          },
          hold: 2500,
        },
        {
          say: 'Now stand the strips up. Every vertical strip starts on the $x${x}-axis. On the right half it stops on $y = 2 - x${y equals two minus x}, but on the left half it stops on $y = x${y equals x}.',
          do: async (s, o) => {
            await o.R.switchTo(SPLIT_I);
            await o.R.activeStrip.slideTo(1.6, { duration: 1200 });
            await o.R.activeStrip.sweep(0.6, { duration: 2400 });
            await o.cut.draw();
          },
        },
        {
          say: 'The top changes formula at $x = 1${x equals one}, so the other order needs two integrals: one for each piece.',
          do: async (s, o) => {
            await o.e1.write({ duration: 1500 });
          },
          hold: 3000,
        },
      ],
    },

    // 11
    {
      id: 'mistake-swap',
      title: 'The trap: swapping without drawing',
      scene(s) {
        const good = s.tex('\\int_0^1\\!\\int_x^1 f\\,dy\\,dx', { x: 230, y: 130, size: 44, visible: false });
        const arrow = s.arrow(420, 130, 510, 130, { color: C.muted, visible: false });
        const bad = s.tex('\\int_{\\part{x}{x}}^{1}\\!\\int_0^1 f\\,dx\\,dy', { x: 705, y: 130, size: 44, color: C.yellow, visible: false });
        const why = s.text('The outer integral is the last one done. Its limits may not depend on any variable: here an x is left over after x was integrated away.', { x: 480, y: 285, size: 30, width: 800, visible: false });
        const p = unitPlane(s, { x: 180, y: 455, width: 200, names: null, visible: false });
        const R = p.region(SW_II, { visible: false });
        const st = R.strip(0.55, { labels: false, limits: false, visible: false });
        const right = s.tex('\\int_0^1\\!\\int_x^1 f\\,dy\\,dx = \\int_0^1\\!\\int_0^{y} f\\,dx\\,dy\\ \\col{green}{\\checkmark}', { x: 620, y: 450, size: 32, visible: false });
        return { good, arrow, bad, why, p, R, st, right };
      },
      steps: [
        {
          say: 'Here\'s the trap: trading $dy\\,dx${d y d x} for $dx\\,dy${d x d y} and just carrying each pair of limits along with its variable.',
          do: async (s, o) => {
            await o.good.write();
            await o.arrow.draw();
            await o.bad.write();
          },
        },
        {
          say: 'Look at the outer limit. It still says $x${x}, but the outer integral is in $y${y}, and the $x${x} was already integrated away. The answer would come out depending on a variable that isn\'t there.',
          do: async (s, o) => {
            await s.ring([o.bad, 'x'], { color: 'red' });
            await o.why.fadeIn();
            await s.strike(o.bad, { color: 'red' });
          },
          hold: 3500,
        },
        {
          say: 'Always redraw the region. It\'s the triangle above the diagonal, and with horizontal strips $x${x} goes from zero to $y${y}.',
          do: async (s, o) => {
            await o.p.draw({ duration: 600 });
            await o.R.draw({ duration: 800 });
            await o.st.draw({ duration: 700 });
            await o.right.write({ duration: 1200 });
          },
        },
      ],
    },

    // 12
    {
      id: 'wo-switch',
      kind: 'workout',
      title: 'Work it out',
      say: 'This one can\'t be done in the order it\'s written. Draw the region, reverse it, then integrate.',
      ...WO_SWITCH,
      generate(rand) {
        const t = rand.int(0, TEMPLATES.length - 1);
        const T = TEMPLATES[t];
        return switchItem({ t, m: rand.pick(T.ms), B: rand.pick(T.Bs) });
      },
    },

    // 13
    {
      id: 'wo-setup',
      kind: 'workout',
      title: 'Set it up both ways',
      say: 'No evaluating this time: just the setup, both ways. Sketch the region first.',
      prompt: 'Let $R$ be the region bounded by $y = \\sqrt{x}$, $y = 0$ and $x = 4$. Write $\\iint_R f\\,dA$ as an iterated integral in both orders (don\'t evaluate).',
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 760, height: 500, range: [-0.6, 4.8, -0.5, 2.9], labels: false, names: ['x', 'y'] });
        p.region({ x: [0, 4], y: [0, sq] }, {});
        p.label([2.25, 1.5], 'y = \\sqrt{x}', { size: 56, color: C.blue, anchor: 'above left' });
        p.label([4, 0], '4', { size: 50, anchor: 'below' });
      },
      answer: { type: 'proof', noun: 'setup' },
      hints: ['$y = \\sqrt{x}$ meets $x = 4$ at $y = 2$.', 'Solved for $x$, the curve is $x = y^2$: a horizontal strip starts there and ends at $x = 4$.'],
      rubric: [
        'Type I: $\\int_0^4\\!\\int_0^{\\sqrt{x}} f\\,dy\\,dx$',
        'Type II: $\\int_0^2\\!\\int_{y^2}^{4} f\\,dx\\,dy$',
        'A sketch with a vertical and a horizontal strip, each labelled with where it enters and leaves',
      ],
      solution: [
        'Vertical strips: each starts on $y = 0$ and stops on $y = \\sqrt{x}$, for $0 \\le x \\le 4$. So $\\iint_R f\\,dA = \\int_0^4\\!\\int_0^{\\sqrt{x}} f\\,dy\\,dx$.',
        `Horizontal strips: the curve is $x = y^2$; a strip at height $y$ starts there and stops at $x = 4$. The highest point is $(4, ${texNum(SU_TOP)})$, so $\\iint_R f\\,dA = \\int_0^{${texNum(SU_TOP)}}\\!\\int_{y^2}^{4} f\\,dx\\,dy$.`,
        `Check with $f = 1$: $$\\int_0^4\\!\\int_0^{\\sqrt{x}} dy\\,dx = \\int_0^4 \\sqrt{x}\\,dx = \\Big[\\frac{2}{3}x^{3/2}\\Big]_0^4 = ${texNum(SU_I)},$$ $$\\int_0^{${texNum(SU_TOP)}}\\!\\int_{y^2}^{4} dx\\,dy = \\int_0^{${texNum(SU_TOP)}} (4 - y^2)\\,dy = \\Big[4y - \\frac{y^3}{3}\\Big]_0^{${texNum(SU_TOP)}} = ${texNum(4 * SU_TOP)} - ${texNum(SU_TOP ** 3 / 3)} = ${texNum(SU_II)}.$$ Same area.`,
      ],
    },

    // 14
    {
      id: 'cp-switch',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before we wrap up, explain the method in your own words.',
      prompt: 'How do you reverse the order of integration of an iterated integral? Say what you do with the limits and why.',
      points: [
        'Read the inequalities off the limits: outer variable between constants, inner variable between functions of it',
        'Draw the region those inequalities describe',
        'Describe it with strips in the other direction: new constant outer limits, inner limits as functions of the new outer variable',
        'Split the region into pieces if the entering or leaving curve changes formula',
      ],
    },

    // 15
    {
      id: 'summary-general',
      title: 'What you have now',
      scene(s) {
        const mk = (x) => unitPlane(s, { x, y: 250, width: 250, labels: false, visible: false });
        const ps = [170, 480, 790].map(mk);
        const R1 = ps[0].region(lens(), { visible: false });
        const s1 = R1.strip(0.5, { labels: false, limits: false, visible: false });
        const R2 = ps[1].region(lensII, { visible: false });
        const s2 = R2.strip(0.5, { labels: false, limits: false, visible: false });
        const R3 = ps[2].region(SW_I, { visible: false });
        const s3 = R3.strip(0.5, { labels: false, limits: false, visible: false });
        const caps = [
          'strips give the limits',
          'type I and type II',
          'switch by redrawing',
        ].map((t, i) => s.text(t, { x: [170, 480, 790][i], y: 430, size: 28, visible: false }));
        const next = s.text('Next: triple integrals over solids', { x: 480, y: 520, size: 32, color: C.muted, visible: false });
        return { ps, R1, s1, R2, s2, R3, s3, caps, next };
      },
      steps: [
        {
          say: 'Strips give you the limits. Where a strip enters and leaves are the inner limits, and how far it sweeps gives the outer ones.',
          do: async (s, o) => {
            await o.ps[0].draw({ duration: 500 });
            await s.all(o.R1.draw({ duration: 800 }), o.caps[0].fadeIn());
            await o.s1.draw({ duration: 700 });
            await o.s1.sweep(0.85, { duration: 1300 });
          },
        },
        {
          say: 'Vertical strips make a type one description; horizontal strips make a type two. Pick whichever needs fewer pieces, or gives an integral you can do.',
          do: async (s, o) => {
            await o.ps[1].draw({ duration: 500 });
            await s.all(o.R2.draw({ duration: 800 }), o.caps[1].fadeIn());
            await o.s2.draw({ duration: 700 });
            await o.s2.sweep(0.85, { duration: 1300 });
          },
        },
        {
          say: 'And to switch the order, redraw the region and describe it the other way. Next time: the same idea one dimension up, triple integrals over solids.',
          do: async (s, o) => {
            await o.ps[2].draw({ duration: 500 });
            await s.all(o.R3.draw({ duration: 800 }), o.caps[2].fadeIn());
            await o.s3.draw({ duration: 600 });
            await o.R3.switchTo(SW_II, { duration: 1400 });
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
