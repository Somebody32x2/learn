/**
 * Lecture 15 · Tangent planes and the derivative (Workbook 3.1). Design: calc3/PLAN.md § 15.
 * Functions are typed once (core/expr.js); every partial, plane, estimate and answer key below is computed from them
 * with core/calc.js and checked against the closed forms the narration speaks. A wrong claim throws at import.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { partial, gradient, hessian, jacobian, linspace, texNum } from '../../lectern/src/core/calc.js';

// ---------------------------------------------------------------- helpers

const XY = ['x', 'y'];
function assert(ok, what) {
  if (!ok) throw new Error(`tangent-planes.js: ${what}`);
}
const close = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
function fn(text, vars = XY) {
  const f = compile(text, vars);
  const g = (...a) => f(...a);
  g.text = text;
  g.tex = toTex(parse(text, { vars }));
  return g;
}
const PTS = [[1, 2], [0.7, 1.3], [1.1, 0.4], [1.6, 0.9], [2.2, 1.1]];
/** Throws unless the typed derivative d equals ∂f/∂(var i) at the points. */
function checkPartial(f, d, i, what, pts = PTS) {
  for (const p of pts) assert(close(d(...p), partial(f, p, i), 1e-6), `${what} at (${p})`);
  return d;
}
/** p/q as typed text from a float (continued fractions, denominators up to 10⁵); throws when x isn't rational-looking. */
function ratText(x) {
  let [h0, h1, k0, k1] = [0, 1, 1, 0];
  let y = x;
  for (let i = 0; i < 30; i++) {
    const a = Math.floor(y);
    [h0, h1] = [h1, a * h1 + h0];
    [k0, k1] = [k1, a * k1 + k0];
    if (Math.abs(h1 / k1 - x) < 1e-9 * Math.max(1, Math.abs(x))) return k1 === 1 ? String(h1) : `${h1}/${k1}`;
    if (k1 > 1e5) break;
    y = 1 / (y - a);
  }
  throw new Error(`tangent-planes.js: ${x} is not a simple fraction`);
}
/** A rational as TeX: \frac{p}{q} with the sign in front. */
function fracTex(x) {
  const t = ratText(x);
  if (!t.includes('/')) return t;
  const [p, q] = t.split('/').map(Number);
  return `${p < 0 ? '-' : ''}\\frac{${Math.abs(p)}}{${q}}`;
}
const n = (x) => texNum(Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : x);
/** A decimal with up to `d` places, trailing zeros dropped. */
const dec = (x, d = 4) => String(Number(x.toFixed(d)));
/** Signed term "+ 4(y - 3)" for a linearization written out. */
const term = (c, v, a) => {
  if (Math.abs(c) < 1e-12) return '';
  const mag = Math.abs(c);
  const coef = Math.abs(mag - 1) < 1e-12 ? '' : n(mag);
  const inner = Math.abs(a) < 1e-12 ? v : `(${v} ${a < 0 ? '+' : '-'} ${n(Math.abs(a))})`;
  return ` ${c < 0 ? '-' : '+'} ${coef}${inner}`;
};
const dfrac = (tex) => tex.replaceAll('\\frac', '\\dfrac');
const dfr = (x) => fracTex(x).replace('\\frac', '\\dfrac');
/** "+ \frac{1}{6}" / "- \frac{1}{4}": a rational as a signed term. */
const signed = (x) => (x < -1e-12 ? `- ${fracTex(-x)}` : `+ ${fracTex(Math.abs(x))}`);
/** A number in parentheses when negative: "2 - (-1)". */
const par = (x) => (x < 0 ? `(${x})` : String(x));
/** A decimal as a signed term: "+ 0.6", "- 0.12". */
const sd = (x) => (x < 0 ? `- ${dec(-x)}` : `+ ${dec(x)}`);

const CAM = [-35, 20];
const L = { anchor: [0, 0.5] };
const XS = C.orange;
const YS = C.teal;

// ---------------------------------------------------------------- data

/** Beats 1–3: f = x²y at (2, 3). */
const F = fn('x^2y');
const A = [2, 3];
const F0 = F(...A); // 12
const FX = checkPartial(F, fn('2xy'), 0, 'x^2y f_x')(...A); // 12
const FY = checkPartial(F, fn('x^2'), 1, 'x^2y f_y')(...A); // 4
assert(F0 === 12 && close(FX, 12) && close(FY, 4), 'PLAN numbers for x^2y at (2, 3)');
const LIN = (x, y) => F0 + FX * (x - A[0]) + FY * (y - A[1]);
/** Beat 1: the zoom window. In window coordinates (u, v) ∈ [−1, 1]², height (f − f(a)) / w: as w → 0 it becomes the plane. */
const zoomFn = (w) => (u, v) => (F(A[0] + w * u, A[1] + w * v) - F0) / w;
const planeUV = (u, v) => FX * u + FY * v;
const WS = [1, 0.5, 0.25, 0.1, 0.03];
const GRID = linspace(-1, 1, 21);
const gap = (w) => Math.max(...GRID.flatMap((u) => GRID.map((v) => Math.abs(zoomFn(w)(u, v) - planeUV(u, v)))));
const GAPS = WS.map(gap);
/** Gap label: max|f − L| / w, the gap as seen in the rescaled window (the ratio the definition sends to 0). */
const gapTex = (g) => `\\max|f - L|/w \\approx ${dec(g, 2)}`;
assert(GAPS.every((g, i) => i === 0 || g < GAPS[i - 1]), 'the gap shrinks as the window shrinks');
const ZOOM_Z = [-17, 25];
assert(GRID.every((u) => GRID.every((v) => zoomFn(1)(u, v) >= ZOOM_Z[0] && zoomFn(1)(u, v) <= ZOOM_Z[1])), 'zoom window fits');

/** Beat 3: estimates. */
const E1 = [2.05, 2.97];
const E1_L = LIN(...E1);
const E1_F = F(...E1);
assert(close(E1_L, 12.48) && close(E1_F, 12.481425), 'estimate 1');
const DIR = [1, -0.6]; // the step (0.05, −0.03) is 0.05·DIR
const errAlong = (s) => F(A[0] + s * DIR[0], A[1] + s * DIR[1]) - LIN(A[0] + s * DIR[0], A[1] + s * DIR[1]);
const ERR_S = [0.1, 0.05];
const ERRS = ERR_S.map(errAlong);
assert(Math.abs(ERRS[0] / ERRS[1] - 4) < 0.4, 'halving the step about quarters the error');
/** Leading coefficient of the error along DIR: ½·DIRᵀ·Hf(a)·DIR (the s² term of Taylor). */
const ERR_K = (() => {
  const Hs = hessian(F, A);
  return 0.5 * (Hs[0][0] * DIR[0] ** 2 + 2 * Hs[0][1] * DIR[0] * DIR[1] + Hs[1][1] * DIR[1] ** 2);
})();
assert(close(ERR_K, 0.6, 1e-4) && close(errAlong(1e-3) / 1e-6, ERR_K, 1e-2), 'error ≈ 0.6 s²');
const R = fn('sqrt(x^2 + y^2)');
const RA = [3, 4];
const R0 = R(...RA); // 5
const RXF = checkPartial(R, fn('x/sqrt(x^2 + y^2)'), 0, 'sqrt f_x');
const RYF = checkPartial(R, fn('y/sqrt(x^2 + y^2)'), 1, 'sqrt f_y');
const RX = RXF(...RA); // 3/5
const RY = RYF(...RA); // 4/5
const E2 = [2.9, 4.2];
const E2_L = R0 + RX * (E2[0] - RA[0]) + RY * (E2[1] - RA[1]);
const E2_F = R(...E2);
assert(close(E2_L, 5.1) && Math.abs(E2_F - 5.1039) < 5e-5, 'estimate 2');

/** Beat 4 (try-linear). */
const TL = { f: 5, fx: 3, fy: -2, at: [1, 2], to: [1.1, 1.9] };
const TL_V = TL.f + TL.fx * (TL.to[0] - TL.at[0]) + TL.fy * (TL.to[1] - TL.at[1]); // 5.5

/** Beat 5: ln(x − 3y) at (7, 2). */
const G = fn('ln(x - 3y)');
const GA = [7, 2];
const G0 = G(...GA); // 0
const GX = checkPartial(G, fn('1/(x - 3y)'), 0, 'ln f_x', [[7, 2], [6.5, 1.7]])(...GA); // 1
const GY = checkPartial(G, fn('-3/(x - 3y)'), 1, 'ln f_y', [[7, 2], [6.5, 1.7]])(...GA); // −3
const G_PLANE = fn('x - 3y - 1');
assert([[7, 2], [6, 1], [8, 2.5]].every(([x, y]) => close(G_PLANE(x, y), G0 + GX * (x - 7) + GY * (y - 2))), 'ln plane z = x − 3y − 1');

/** Beat 6 (fill-tp): cos x cos y + sin x sin y at (π/4, π/2). */
const H = fn('cos(x)cos(y) + sin(x)sin(y)');
const HA = [Math.PI / 4, Math.PI / 2];
const H0 = H(...HA);
const [HX, HY] = gradient(H, HA);
const H0_TEXT = 'sqrt(2)/2';
const HX_TEXT = 'sqrt(2)/2';
const HY_TEXT = '-sqrt(2)/2';
assert(close(compile(H0_TEXT)(), H0) && close(compile(HX_TEXT)(), HX, 1e-6) && close(compile(HY_TEXT)(), HY, 1e-6), 'fill-tp keys');

/** Beat 7: differentials of A = xy for a 30 × 24 rectangle, ±0.1. */
const RECT = [30, 24];
const DX = 0.1;
const AREA = RECT[0] * RECT[1]; // 720
const DA = RECT[1] * DX + RECT[0] * DX; // 5.4
const DA_TRUE = (RECT[0] + DX) * (RECT[1] + DX) - AREA; // 5.41
const PCT = (100 * DA) / AREA; // 0.75
assert(close(DA, 5.4) && close(PCT, 0.75) && close(DA_TRUE, 5.41), 'differentials numbers');

/** Beat 8: the derivative matrix of ⟨x²y, x + y³⟩, and the two special cases. */
const VF = ['x^2y', 'x + y^3'];
const VF_D = [['2xy', 'x^2'], ['1', '3y^2']];
{
  const Fv = (x, y) => VF.map((t) => compile(t, XY)(x, y));
  for (const p of PTS) {
    const J = jacobian(Fv, p);
    VF_D.forEach((row, i) => row.forEach((t, j) => assert(close(compile(t, XY)(...p), J[i][j], 1e-6), `Df entry ${i},${j}`)));
  }
}
const CURVE = ['cos(t)', 'sin(t)', 't'];
const CURVE_D = ['-sin(t)', 'cos(t)', '1'];
{
  const rv = (t) => CURVE.map((c) => compile(c, ['t'])(t));
  for (const t of [0.3, 1.2, 2.5]) {
    const J = jacobian(rv, [t]);
    CURVE_D.forEach((c, i) => assert(close(compile(c, ['t'])(t), J[i][0], 1e-6), `r' entry ${i}`));
  }
}
const texOf = (t, vars = XY) => toTex(parse(t, { vars })).replace(/x y/g, 'xy');

/** Beat 10: xy/(x² + y²), zero on both axes, ½ on the diagonal. */
const Q = fn('xy/(x^2 + y^2)');
const QH = linspace(1e-4, 1, 9);
assert(QH.every((h) => Q(h, 0) === 0 && Q(0, h) === 0), 'both partials at the origin are 0');
const QDIAG = Q(1, 1); // ½
assert(QH.every((t) => close(Q(t, t), QDIAG)), 'the diagonal sits at ½');

/** Beat 11: e^(x + 2y) at the origin. */
const EX = fn('e^(x + 2y)');
const EX0 = EX(0, 0); // 1
const [EXX, EXY] = gradient(EX, [0, 0]); // 1, 2
assert(close(EX0, 1) && close(EXX, 1, 1e-6) && close(EXY, 2, 1e-6), 'e^(x + 2y) data');
const EX_GOOD = (x, y) => EX0 + EXX * x + EXY * y;
const EX_BAD = (x, y) => EXX * x + EXY * y;

// ---------------------------------------------------------------- workout: linearize and estimate

/** Templates: f, typed partials (checked), and integer base points. */
const WO_T = [
  { text: 'x + y + 1/(xy)', fx: '1 - 1/(x^2y)', fy: '1 - 1/(xy^2)', pts: [[1, 2], [2, 1], [1, 1], [2, 3], [3, 1]] },
  { text: 'x^2y - 2y^2', fx: '2xy', fy: 'x^2 - 4y', pts: [[1, 2], [2, 1], [3, 1], [1, 3], [2, -1]] },
  { text: 'sqrt(x^2 + y^2)', fx: 'x/sqrt(x^2 + y^2)', fy: 'y/sqrt(x^2 + y^2)', pts: [[3, 4], [4, 3], [6, 8], [5, 12], [12, 5]] },
  { text: '(x + 2)/y', fx: '1/y', fy: '-(x + 2)/y^2', pts: [[1, 2], [2, 1], [0, 2], [2, 4], [1, 3]] },
];
for (const T of WO_T) {
  T.f = fn(T.text);
  T.f.tex = toTex(parse(T.text, { vars: XY })).replace(/x y/g, 'xy');
  T.dx = fn(T.fx);
  T.dy = fn(T.fy);
  checkPartial(T.f, T.dx, 0, `wo ${T.text} f_x`, T.pts);
  checkPartial(T.f, T.dy, 1, `wo ${T.text} f_y`, T.pts);
}

function linItem(T, [a, b], [i, j, d]) {
  const f0 = T.f(a, b);
  const fx = T.dx(a, b);
  const fy = T.dy(a, b);
  const x1 = a + i / d;
  const y1 = b + j / d;
  const est = f0 + fx * (i / d) + fy * (j / d);
  const key = ratText(est);
  assert(close(compile(key)(), est), 'linearize key');
  const P1 = `\\left(${fracTex(x1)}, ${fracTex(y1)}\\right)`;
  const Ltex = `${fracTex(f0)}${term(fx, 'x', a)}${term(fy, 'y', b)}`.replace(/(\\frac\{\d+\}\{\d+\})\(/g, '$1\\,(');
  return {
    prompt: `Use the linearization of $f(x,y) = ${T.f.tex.replaceAll('\\frac', '\\dfrac')}$ at $(${a}, ${b})$ to estimate $f${P1.replaceAll('\\frac', '\\tfrac')}$. Give the exact fraction.`,
    answer: { type: 'number', value: key },
    hints: [
      `Start with the height: $f(${a}, ${b}) = ${fracTex(f0)}$.`,
      `The partials: $f_x = ${T.dx.tex}$ and $f_y = ${T.dy.tex}$; evaluate them at $(${a}, ${b})$.`,
      `Then $L = f(${a},${b}) + f_x\\,\\Delta x + f_y\\,\\Delta y$ with $\\Delta x = ${fracTex(i / d)}$, $\\Delta y = ${fracTex(j / d)}$.`,
    ],
    solution: [
      `Height: $f(${a}, ${b}) = ${fracTex(f0)}$. Partials: $f_x = ${T.dx.tex}$, so $f_x(${a}, ${b}) = ${fracTex(fx)}$; $f_y = ${T.dy.tex}$, so $f_y(${a}, ${b}) = ${fracTex(fy)}$.`,
      `The linearization $L(x,y) = f(${a},${b}) + f_x(${a},${b})(x - ${par(a)}) + f_y(${a},${b})(y - ${par(b)})$: $$L(x,y) = ${Ltex}.$$`,
      `At $${P1}$ the steps are $\\Delta x = ${fracTex(x1)} - ${par(a)} = ${fracTex(i / d)}$ and $\\Delta y = ${fracTex(y1)} - ${par(b)} = ${fracTex(j / d)}$: $$\\begin{aligned} L &= ${fracTex(f0)} + (${fracTex(fx)})(${fracTex(i / d)}) + (${fracTex(fy)})(${fracTex(j / d)}) \\\\ &= ${fracTex(f0)} ${signed(fx * (i / d))} ${signed(fy * (j / d))} \\\\ &= ${fracTex(est)}. \\end{aligned}$$`,
      `Check: the true value is $f \\approx ${dec(T.f(x1, y1), 5)}$, close to $${fracTex(est)} \\approx ${dec(est, 5)}$.`,
    ],
  };
}
const WO_FIXED = linItem(WO_T[0], [1, 2], [1, -1, 3]);
assert(close(compile(WO_FIXED.answer.value)(), 41 / 12), "wo-linearize is PLAN's 41/12");

// ---------------------------------------------------------------- scene helpers

/** The surface z = x²y around (2, 3) in real coordinates (beats 2 and the summary). */
function realSpace(s, opts, { domain = [1, 3, 2, 4], range = [[1, 3], [2, 4], [-2, 37]], aspect = 'cube' } = {}) {
  const sp = s.space3d({ range, aspect, ticks: 0, floor: true, yaw: CAM[0], pitch: CAM[1], visible: false, ...opts });
  const S = sp.surface(F, { domain, color: C.blue, opacity: 0.55, mesh: 8, res: 28, visible: false });
  return { sp, S };
}
const seg = (sp, p, d, e, opts) => sp.segment(p.map((c, k) => c - e * d[k]), p.map((c, k) => c + e * d[k]), { width: 5, ...opts });

// ---------------------------------------------------------------- the lecture

export default {
  id: 'tangent-planes',
  title: 'Tangent planes and the derivative',
  goals: [
    'Write the tangent plane / linearization $L(x,y) = f(a,b) + f_x(a,b)(x-a) + f_y(a,b)(y-b)$ and use it to estimate values; differentials',
    'Build the derivative matrix $Df$ (rows = outputs, columns = inputs), with $\\vec r\\,\'$ and $\\nabla f$ as special cases',
    'Know what differentiable means, that $C^1$ ⇒ differentiable ⇒ continuous, and that partials existing is not enough',
  ],
  beats: [
    // 1
    {
      id: 'zoom-flat',
      title: "Zoom in until it's flat",
      scene(s) {
        const sp = s.space3d({ x: 665, y: 300, size: 300, range: [[-1, 1], [-1, 1], ZOOM_Z], aspect: 'cube', axes: false, box: true, ticks: 0, yaw: 145, pitch: 32, visible: false });
        const S = sp.surface(zoomFn(WS[0]), { domain: [-1, 1, -1, 1], color: C.blue, opacity: 0.7, mesh: 8, res: 24, visible: false });
        const T = sp.surface(planeUV, { domain: [-1, 1, -1, 1], color: C.green, opacity: 0.4, mesh: false, res: 2, visible: false });
        const dot = sp.point([0, 0, 0], { color: C.ink, r: 9, visible: false });
        const tag = sp.label3d([0, 0, 0], `(2, 3, ${F0})`, { size: 32, anchor: 'right', offset: [16, -14], backing: true, visible: false });
        const hero = s.tex('z = x^2y', { ...L, x: 50, y: 85, size: 42, visible: false });
        const win = s.tex('|x - 2|,\\ |y - 3| \\le w', { ...L, x: 50, y: 165, size: 32, color: C.muted, visible: false });
        const wRow = s.tex(`w = ${WS[0]}`, { ...L, x: 50, y: 230, size: 36, visible: false });
        const gRow = s.tex(gapTex(GAPS[2]), { ...L, x: 50, y: 290, size: 32, color: C.green, visible: false });
        const gNote = s.text('$L$: the height of the tangent plane', { ...L, x: 50, y: 338, size: 28, color: C.muted, visible: false });
        const card = s.defCard({ kind: 'note', title: 'Differentiable', x: 250, y: 470, width: 400, body: 'Zoomed in, the surface becomes its **tangent plane**.', visible: false });
        return { sp, S, T, dot, tag, hero, win, wRow, gRow, gNote, card };
      },
      steps: [
        {
          say: 'Here is the surface $z = x^2y${z equals x squared y} near the point $(2, 3)${two, three}, inside a window of half-width $w${w}. Now zoom in. As the window shrinks, the surface looks flatter and flatter.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write(), o.win.fadeIn({ delay: 400 }));
            await s.all(o.S.grow({ duration: 1200 }), o.dot.draw({ delay: 800 }), o.tag.fadeIn({ delay: 900 }), o.wRow.fadeIn());
            for (const w of WS.slice(1, 3)) await s.all(o.S.setFn(zoomFn(w), { duration: 1400 }), o.wRow.swap(`w = ${w}`, { duration: 400 }));
          },
        },
        {
          say: 'The plane it turns into is the tangent plane. Watch the gap between them, measured in the zoomed window: every time the window shrinks, the gap shrinks with it, until you cannot tell them apart.',
          do: async (s, o) => {
            await s.all(o.T.grow({ duration: 1000 }), o.gRow.fadeIn(), o.gNote.fadeIn({ delay: 300 }));
            for (const i of [3, 4]) {
              await s.all(o.S.setFn(zoomFn(WS[i]), { duration: 1400 }), o.wRow.swap(`w = ${WS[i]}`, { duration: 400 }), o.gRow.swap(gapTex(GAPS[i]), { duration: 400 }));
            }
          },
        },
        {
          say: 'That is what differentiable means: zoom in far enough and the surface is, for all practical purposes, a plane.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.sp.orbit(60, 4500);
          },
        },
      ],
    },

    // 2
    {
      id: 'tp-formula',
      title: 'Building the tangent plane',
      scene(s) {
        const card = s.defCard({
          kind: 'definition',
          title: 'Tangent plane at (a, b)',
          x: 480,
          y: 95,
          width: 860,
          tex: 'z = \\part{h}{f(a,b)} + \\part{fx}{f_x(a,b)}\\part{dx}{(x - a)} + \\part{fy}{f_y(a,b)}\\part{dy}{(y - b)}',
          visible: false,
        });
        const { sp, S } = realSpace(s, { x: 715, y: 350, size: 250, yaw: 60, pitch: 30 }, { domain: [1.7, 2.3, 2.7, 3.3], range: [[1.7, 2.3], [2.7, 3.3], [7, 18]], aspect: [1, 1, 0.065] });
        S.show();
        const P0 = [...A, F0];
        const dot = sp.point(P0, { color: C.ink, r: 8, visible: false });
        const lx = seg(sp, P0, [1, 0, FX], 0.25, { color: XS, visible: false });
        const ly = seg(sp, P0, [0, 1, FY], 0.25, { color: YS, visible: false });
        const T = sp.tangentPlane(S, A, { extent: 0.25, color: C.green, opacity: 0.45, lines: false, point: false, visible: false });
        const rows = [
          `f(${A}) = ${A[0]}^2\\cdot ${A[1]} = ${n(F0)}`,
          `\\col{orange}{f_x = 2xy = 2(${A[0]})(${A[1]}) = ${n(FX)}}`,
          `\\col{teal}{f_y = x^2 = ${A[0]}^2 = ${n(FY)}}`,
        ].map((t, i) => s.tex(t, { ...L, x: 50, y: 210 + 62 * i, size: 34, visible: false }));
        const rhs = `${n(F0)}${term(FX, 'x', A[0])}${term(FY, 'y', A[1])}`;
        const res = s.tex(`z = ${rhs}`, { ...L, x: 50, y: 450, size: 30, color: C.green, visible: false });
        const linNote = s.text(`the linearization of $f$ at $(${A.join(', ')})$`, { ...L, x: 50, y: 505, size: 28, color: C.muted, visible: false });
        return { card, sp, S, dot, lx, ly, T, rows, rhs, res, linNote };
      },
      steps: [
        {
          say: 'The tangent plane has to contain both slice tangent lines: the one in the x-direction, with slope $f_x${f sub x}, and the one in the y-direction, with slope $f_y${f sub y}. Two lines through a point pin down a plane.',
          hold: 2500,
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.dot.draw(), o.rows[0].write());
            await s.all(o.lx.draw({ duration: 900 }), o.rows[1].write());
            await s.all(o.ly.draw({ duration: 900 }), o.rows[2].write());
            await o.T.draw({ duration: 1000 });
          },
        },
        {
          say: 'So here is its equation. Start at the height $f(a,b)${f of a, b}. Add the slope in x times the step in x, plus the slope in y times the step in y.',
          hold: 2500,
          do: async (s, o) => {
            await o.card.reveal();
            await o.card.color('h', 'yellow');
            await s.all(o.card.color('fx', 'orange'), o.card.color('dx', 'orange'));
            await s.all(o.card.color('fy', 'teal'), o.card.color('dy', 'teal'));
          },
        },
        {
          say: 'Here: twelve, plus twelve times $(x - 2)${x minus two}, plus four times $(y - 3)${y minus three}.',
          do: async (s, o) => {
            await o.res.write({ duration: 1300 });
          },
        },
        {
          say: 'Its right-hand side gets a name: the linearization $L(x,y)${L of x, y}. Near the point $(2, 3)${two, three}, $L${L} is a stand-in for f.',
          do: async (s, o) => {
            await s.all(o.res.swap(`L(x,y) = ${o.rhs}`, { duration: 600 }), o.linNote.fadeIn({ delay: 300 }));
            await o.sp.orbit(30, 4000);
          },
        },
      ],
    },

    // 3
    {
      id: 'estimate',
      title: 'Using it to estimate',
      scene(s) {
        const pad = s.scratch({ x: 40, y: 45, w: 500, h: 510, title: 'Estimate with $L$', visible: false });
        const ax = s.axes({ x: 755, y: 285, width: 280, height: 240, range: [-0.6, 0.6, -0.03, 0.4], names: ['s', '\\text{err}'], labels: false, visible: false });
        const g = ax.graph(errAlong, { domain: [-0.6, 0.6], color: C.yellow, visible: false });
        const step = s.tex(`\\text{step} = s\\,\\langle ${DIR.join(', ')}\\rangle`, { x: 755, y: 75, size: 30, visible: false });
        const cap = s.tex(`\\text{err} = f - L \\approx ${dec(ERR_K, 2)}\\,s^2`, { x: 755, y: 125, size: 30, color: C.yellow, visible: false });
        const r1 = s.tex(`\\text{err}(${ERR_S[0]}) \\approx ${dec(ERRS[0], 4)}`, { x: 755, y: 455, size: 30, visible: false });
        const r2 = s.tex(`\\text{err}(${ERR_S[1]}) \\approx ${dec(ERRS[1], 4)}`, { x: 755, y: 505, size: 30, visible: false });
        const pad2 = s.scratch({ x: 40, y: 45, w: 880, h: 510, title: `A second example: $f = ${R.tex}$ at $(${RA.join(', ')})$`, visible: false });
        return { pad, pad2, ax, g, step, cap, r1, r2, right: [ax, g, step, cap, r1, r2] };
      },
      steps: [
        {
          say: 'Near the base point the plane is a great stand-in for the surface. To estimate $f(2.05, 2.97)${f at two point oh five, two point nine seven}, the steps are point oh five in x and minus point oh three in y, so the plane gives twelve point four eight. The true value is twelve point four eight one four.',
          hold: 2500,
          do: async (s, o) => {
            await o.pad.reveal();
            await o.pad.add(`L = ${n(F0)} + ${n(FX)}\\,\\Delta x + ${n(FY)}\\,\\Delta y`, { color: 'muted', tex: true });
            await o.pad.add(`\\Delta x = ${dec(E1[0] - A[0])},\\ \\ \\Delta y = ${dec(E1[1] - A[1])}`, { tex: true });
            await o.pad.add(`L(${E1.join(',\\,')})`, { tex: true });
            await o.pad.add(`= ${n(F0)} + ${n(FX)}(${dec(E1[0] - A[0])}) + ${n(FY)}(${dec(E1[1] - A[1])})`, { tex: true });
            await o.pad.add(`= ${n(F0)} ${sd(FX * (E1[0] - A[0]))} ${sd(FY * (E1[1] - A[1]))} = ${dec(E1_L)}`, { color: 'blue', tex: true });
            await o.pad.add(`f(${E1.join(',\\,')}) = ${dec(E1_F, 6)}`, { color: 'green', tex: true });
          },
        },
        {
          say: 'Step away from the point by $s${s} times the vector one, minus point six; our estimate used $s = 0.05${s equals point oh five}. The error is tiny, and it shrinks like the square of the step: halve $s${s} and the error drops to about a quarter.',
          do: async (s, o) => {
            await s.all(o.ax.draw({ duration: 700 }), o.step.fadeIn());
            await s.all(o.g.draw({ duration: 1200 }), o.cap.fadeIn({ delay: 600 }));
            await o.r1.fadeIn();
            await o.r2.fadeIn();
          },
        },
        {
          say: 'A second one: $f = \\sqrt{x^2 + y^2}${f equals the root of x squared plus y squared} at $(3, 4)${three, four}, where it equals five. The partials are three fifths and four fifths.',
          hold: 2500,
          do: async (s, o) => {
            await s.all(o.pad.fadeOut(), ...o.right.map((m) => m.fadeOut()));
            await o.pad2.reveal();
            await o.pad2.add(`f(${RA.join(', ')}) = \\sqrt{${RA[0]}^2 + ${RA[1]}^2} = \\sqrt{${RA[0] ** 2 + RA[1] ** 2}} = ${n(R0)}`, { tex: true });
            await o.pad2.add(dfrac(`f_x = ${RXF.tex} = ${fracTex(RX)},\\qquad f_y = ${RYF.tex} = ${fracTex(RY)}`), { tex: true });
          },
        },
        {
          say: 'Step by minus point one in x and point two in y, and the plane predicts five point one. The true value is five point one oh four.',
          do: async (s, o) => {
            await o.pad2.add(`\\Delta x = ${dec(E2[0] - RA[0])},\\ \\ \\Delta y = ${dec(E2[1] - RA[1])}`, { tex: true });
            await o.pad2.add(`L(${E2.join(',\\,')}) = ${n(R0)} + ${dfr(RX)}(${dec(E2[0] - RA[0])}) + ${dfr(RY)}(${dec(E2[1] - RA[1])})`, { tex: true });
            await o.pad2.add(`= ${n(R0)} ${sd(RX * (E2[0] - RA[0]))} ${sd(RY * (E2[1] - RA[1]))} = ${dec(E2_L)}`, { color: 'blue', indent: 3, tex: true });
            await o.pad2.add(`f(${E2.join(',\\,')}) \\approx ${dec(E2_F)}`, { color: 'green', tex: true });
          },
        },
      ],
    },

    // lab
    {
      id: 'lab-tangent-plane',
      kind: 'lab',
      title: 'Tangent planes in the lab',
      say: 'Here is the surface explorer from the lab. It draws the tangent plane at any point you pick; zoom in and the surface flattens out to it.',
      prompt: 'The lab\u2019s **surface explorer** draws $z = f(x, y)$ with its tangent plane $z = f(a, b) + f_x(a, b)(x - a) + f_y(a, b)(y - b)$ at a point you slide around: the linearization from the board, live.',
      tool: 'surface',
      hide: ['presets', 'dir', 'theta', 'crit'],
      example: {
        values: { f: 'x^2 y', X: ['0', '4'], Y: ['1', '5'], x0: 2, y0: 3, view: '3d', tangent: true, dir: false, crit: false },
        steps: [
          { note: 'At $(2, 3)$: $f = 2^2\\cdot 3 = 12$, $f_x = 2xy = 2(2)(3) = 12$, $f_y = x^2 = 2^2 = 4$, so the plane is $z = 12 + 12(x - 2) + 4(y - 3)$. Read it in the tangent plane row.' },
          { note: 'Zoom the window in to $[1.8, 2.2] \\times [2.8, 3.2]$: the surface and the plane can hardly be told apart. That is why $L(2.05, 2.97) \\approx 12.48$ is so close.', values: { X: ['1.8', '2.2'], Y: ['2.8', '3.2'] } },
        ],
      },
      task: {
        prompt: 'On the same surface $f = x^2 y$, slide $(x_0, y_0)$ to the point whose tangent plane is $z = 4x + 4y - 8$.',
        start: { values: { X: ['0', '3'], Y: ['0', '3'], x0: 1.5, y0: 1.5 } },
        check(snap, h) {
          const r = snap.results;
          if (r.error) return r.error;
          if (typeof r.fx !== 'number') return false;
          if (!h.sameExpr(snap.values.f, 'x^2 y', ['x', 'y'])) return 'Keep $f = x^2 y$.';
          if (!h.near(r.fx, 4, 1e-3) || !h.near(r.fy, 4, 1e-3)) return `Here the slopes are $f_x = ${r.fx.toFixed(2)}$ and $f_y = ${r.fy.toFixed(2)}$; the plane $z = 4x + 4y - 8$ needs both to be $4$.`;
          const c = r.f - r.fx * r.x0 - r.fy * r.y0;
          return h.near(c, -8, 1e-3) ? true : `The slopes match, but this plane is $z = 4x + 4y ${c >= 0 ? '+' : '-'} ${Math.abs(c).toFixed(2)}$: try another point with the same slopes.`;
        },
        hint: 'The coefficients of $x$ and $y$ are $f_x$ and $f_y$: solve $2xy = 4$ and $x^2 = 4$.',
        solution: { values: { x0: 2, y0: 1 }, note: 'At $(2, 1)$: $f = 4$, $f_x = 4$, $f_y = 4$, so $z = 4 + 4(x - 2) + 4(y - 1) = 4x + 4y - 8$. (At $(-2, -1)$ the slopes match too, but the plane is $z = 4x + 4y + 8$.)' },
        success: '**$(2, 1)$.** The slopes of the tangent plane are the partial derivatives, and the constant term pins down which point it touches.',
      },
    },

    // 4
    {
      id: 'try-linear',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Estimate with the plane.',
      prompt: `You know $f(${TL.at.join(', ')}) = ${TL.f}$, $f_x(${TL.at.join(', ')}) = ${TL.fx}$ and $f_y(${TL.at.join(', ')}) = ${TL.fy}$. Use the linearization to estimate $f(${TL.to.join(', ')})$.`,
      answer: { type: 'number', value: ratText(TL_V) },
      hint: `$\\Delta x = ${dec(TL.to[0] - TL.at[0], 2)}$ and $\\Delta y = ${dec(TL.to[1] - TL.at[1], 2)}$; use $L = f + f_x\\,\\Delta x + f_y\\,\\Delta y$.`,
      solution: [
        `The steps are $\\Delta x = ${dec(TL.to[0] - TL.at[0], 2)}$ and $\\Delta y = ${dec(TL.to[1] - TL.at[1], 2)}$.`,
        `$L = f + f_x\\,\\Delta x + f_y\\,\\Delta y = ${TL.f} + ${TL.fx}(${dec(TL.to[0] - TL.at[0], 2)}) + (${TL.fy})(${dec(TL.to[1] - TL.at[1], 2)}) = ${TL.f} + ${dec(TL.fx * (TL.to[0] - TL.at[0]), 2)} + ${dec(TL.fy * (TL.to[1] - TL.at[1]), 2)} = ${dec(TL_V)}$.`,
        'Careful with the $y$-term: a negative slope times a negative step **raises** the estimate.',
      ],
    },

    // 5
    {
      id: 'tp-log',
      title: 'A second example',
      scene(s) {
        const pad = s.scratch({ x: 40, y: 45, w: 490, h: 510, title: `$z = \\ln(x - 3y)$ at $(${GA.join(', ')})$`, visible: false });
        const sp = s.space3d({ x: 728, y: 300, size: 270, range: [[6, 8], [1.5, 2.5], [-1.7, 1.5]], aspect: 'cube', ticks: 0, floor: { z: -1.7 }, yaw: 30, pitch: 25, visible: false });
        const S = sp.surface(G, { domain: { region: (x, y) => x - 3 * y > 0.22, bounds: [6, 8, 1.5, 2.5] }, color: C.blue, opacity: 0.6, mesh: 8, res: 30, visible: false });
        const T = sp.tangentPlane(S, GA, { extent: 0.35, color: C.green, opacity: 0.5, lineColors: [XS, YS], visible: false });
        const tag = sp.label3d([...GA, G0], `(${GA.join(', ')}, ${n(G0)})`, { size: 30, anchor: 'left', offset: [-16, -12], backing: true, visible: false });
        const rule = s.text('chain rule: $(\\ln u)_x = u_x / u$', { x: 728, y: 525, size: 28, color: C.muted, visible: false });
        return { pad, sp, S, T, tag, rule };
      },
      steps: [
        {
          say: 'Take $z = \\ln(x - 3y)${z equals the log of x minus three y} at $(7, 2)${seven, two}. The inside is seven minus six, which is one, so the height is zero: the log of one is zero.',
          do: async (s, o) => {
            await s.all(o.pad.reveal(), o.sp.draw());
            await o.S.grow({ duration: 1200 });
            await o.pad.add(`f = \\ln(${GA[0]} - ${3 * GA[1]}) = \\ln 1 = ${n(G0)}`, { tex: true });
          },
        },
        {
          say: 'The partials, by the chain rule: one over the inside, times one for x and times minus three for y. At the point they are one and minus three.',
          do: async (s, o) => {
            await o.rule.fadeIn();
            await o.pad.add(dfrac(`f_x = \\frac{1}{x - 3y} = \\frac{1}{${GA[0]} - ${3 * GA[1]}} = ${n(GX)}`), { color: 'blue', tex: true });
            await o.pad.add(dfrac(`f_y = \\frac{-3}{x - 3y} = \\frac{-3}{${GA[0]} - ${3 * GA[1]}} = ${n(GY)}`), { color: 'blue', tex: true });
          },
        },
        {
          say: 'So the plane is zero, plus $(x - 7)${x minus seven}, minus three times $(y - 2)${y minus two}. Multiply out and collect: $z = x - 3y - 1${z equals x minus three y minus one}.',
          do: async (s, o) => {
            await o.pad.add(`z = ${n(G0)}${term(GX, 'x', GA[0])}${term(GY, 'y', GA[1])}`, { tex: true });
            await o.pad.add(`\\phantom{z} = x - ${GA[0]} - ${n(-GY)}y + ${n(-GY * GA[1])}`, { tex: true });
            await o.pad.add(`\\phantom{z} = ${G_PLANE.tex}`, { color: 'green', tex: true });
          },
        },
        {
          say: 'And always check that the plane passes through the point. At $(7, 2)${seven, two}, seven minus six minus one is zero. It does, and there it is, touching the surface.',
          do: async (s, o) => {
            await o.pad.add(`7 - 6 - 1 = ${n(G_PLANE(...GA))}\\ \\checkmark`, { color: 'green', tex: true });
            await s.all(o.T.draw(), o.tag.fadeIn({ delay: 400 }));
            await o.sp.orbit(50, 4000);
          },
        },
      ],
    },

    // 6
    {
      id: 'fill-tp',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Fill in the two slopes of this tangent plane.',
      prompt: 'Find the linearization of $f(x,y) = \\cos x\\cos y + \\sin x\\sin y$ at $(\\pi/4, \\pi/2)$. Exact values (`sqrt(2)/2` works).',
      lines: [
        [
          {
            tex: 'L = \\frac{\\sqrt2}{2} + \\blank{a}\\left(x - \\frac{\\pi}{4}\\right)',
            blanks: { a: { answer: { type: 'number', value: HX_TEXT }, width: 3.4, hint: '$f_x = -\\sin x\\cos y + \\cos x\\sin y$. Evaluate at the point.' } },
          },
        ],
        [
          {
            tex: '\\phantom{L = \\frac{\\sqrt2}{2}} + \\blank{b}\\left(y - \\frac{\\pi}{2}\\right)',
            blanks: { b: { answer: { type: 'number', value: HY_TEXT }, width: 3.4, hint: '$f_y = -\\cos x\\sin y + \\sin x\\cos y$.' } },
          },
        ],
      ],
      solution: [
        'Simplify first with the angle-difference identity: $\\cos x\\cos y + \\sin x\\sin y = \\cos(x - y)$. At the point, $x - y = \\frac{\\pi}{4} - \\frac{\\pi}{2} = -\\frac{\\pi}{4}$, so $f\\left(\\frac{\\pi}{4}, \\frac{\\pi}{2}\\right) = \\cos\\left(-\\frac{\\pi}{4}\\right) = \\frac{\\sqrt2}{2}$.',
        'The partials, by the chain rule (the inside $x - y$ has $x$-derivative $1$ and $y$-derivative $-1$): $$f_x = -\\sin(x - y)\\cdot 1 = -\\sin\\left(-\\tfrac{\\pi}{4}\\right) = \\tfrac{\\sqrt2}{2},$$ $$f_y = -\\sin(x - y)\\cdot(-1) = \\sin\\left(-\\tfrac{\\pi}{4}\\right) = -\\tfrac{\\sqrt2}{2}.$$',
        'Put them into $L = f(a,b) + f_x(a,b)(x - a) + f_y(a,b)(y - b)$: $$L = \\frac{\\sqrt2}{2} + \\frac{\\sqrt2}{2}\\left(x - \\frac{\\pi}{4}\\right) - \\frac{\\sqrt2}{2}\\left(y - \\frac{\\pi}{2}\\right).$$',
      ],
    },

    // 7
    {
      id: 'differentials',
      title: 'Differentials and error',
      scene(s) {
        const k = 8; // px per cm
        const [W, Hh] = [RECT[0] * k, RECT[1] * k];
        const x0 = 600;
        const y0 = 200;
        const band = 26; // the ±0.1 cm bands, exaggerated
        const rect = s.rect(x0, y0, W, Hh, { color: C.blue, fill: FILL.blue, width: 3, visible: false });
        const right = s.rect(x0 + W, y0, band, Hh, { color: XS, fill: FILL.orange, width: 2, visible: false });
        const top = s.rect(x0, y0 - band, W, band, { color: YS, fill: FILL.teal, width: 2, visible: false });
        const corner = s.rect(x0 + W, y0 - band, band, band, { color: C.yellow, fill: FILL.yellow, width: 2, visible: false });
        const inA = s.tex(`xy = ${AREA}`, { x: x0 + W / 2, y: y0 + Hh / 2, size: 30, visible: false });
        const wL = s.tex(`x = ${RECT[0]}`, { x: x0 + W / 2, y: y0 + Hh + 30, size: 30, visible: false });
        const hL = s.tex(`y = ${RECT[1]}`, { anchor: [1, 0.5], x: x0 - 14, y: y0 + Hh / 2, size: 30, visible: false });
        const rL = s.tex('\\col{orange}{y\\,dx}', { x: x0 + W + band / 2 + 20, y: y0 + Hh + 30, size: 30, visible: false });
        const tL = s.tex('\\col{teal}{x\\,dy}', { x: x0 + W / 2, y: y0 - band - 28, size: 30, visible: false });
        const cornerTag = s.tex('\\col{yellow}{dx\\,dy}', { x: x0 + W + band / 2, y: y0 - band - 28, size: 30, visible: false });
        const dxNote = s.tex(`dx = dy = ${DX}`, { x: 720, y: 85, size: 28, color: C.muted, visible: false });
        const rows = [
          'df = f_x\\,dx + f_y\\,dy',
          'A = xy:\\ \\ A_x = y,\\ \\ A_y = x',
          'dA = \\col{orange}{y\\,dx} + \\col{teal}{x\\,dy}',
          `\\phantom{dA} = ${RECT[1]}(${DX}) + ${RECT[0]}(${DX})`,
          `\\phantom{dA} = ${dec(RECT[1] * DX)} + ${dec(RECT[0] * DX)} = ${dec(DA)}`,
          `\\frac{${dec(DA)}}{${AREA}} = ${dec(PCT)}\\%`,
        ].map((t, i) => s.tex(t, { ...L, x: 50, y: [90, 155, 220, 285, 345, 420][i], size: 30, visible: false }));
        const exact = s.tex(`\\text{exact: } ${RECT[0] + DX}\\cdot ${RECT[1] + DX} - ${AREA} = ${dec(DA_TRUE)}`, { ...L, x: 50, y: 490, size: 30, color: C.muted, visible: false });
        const exact2 = s.tex(`\\phantom{\\text{exact: }} = ${dec(DA)} + \\col{yellow}{(${DX})(${DX})}`, { ...L, x: 50, y: 540, size: 30, color: C.muted, visible: false });
        return { rect, right, top, corner, cornerTag, dxNote, inA, wL, hL, rL, tL, rows, exact, exact2 };
      },
      steps: [
        {
          say: 'The differential $df = f_x\\,dx + f_y\\,dy${d f equals f sub x d x plus f sub y d y} is the plane\'s prediction of the change in f: slope times step, in each direction.',
          do: async (s, o) => {
            await o.rows[0].write({ duration: 1200 });
          },
        },
        {
          say: 'Take the area of a rectangle, $A = xy${A equals x y}. Its differential is $y\\,dx + x\\,dy${y d x plus x d y}: the two strips you add when the sides grow.',
          do: async (s, o) => {
            await s.all(o.rect.fadeIn(), o.inA.fadeIn(), o.wL.fadeIn(), o.hL.fadeIn());
            await s.all(o.right.fadeIn({ shift: [-16, 0] }), o.rL.fadeIn());
            await s.all(o.top.fadeIn({ shift: [0, 16] }), o.tL.fadeIn());
            await o.rows[1].write();
            await o.rows[2].write();
          },
        },
        {
          say: 'A thirty by twenty-four centimeter rectangle, each side measured to within a tenth of a centimeter: the area can be off by about twenty-four times a tenth plus thirty times a tenth, five point four square centimeters. That is three quarters of a percent.',
          hold: 2500,
          do: async (s, o) => {
            await o.dxNote.fadeIn();
            await o.rows[3].write({ duration: 1000 });
            await o.rows[4].write({ duration: 1000 });
            await o.rows[5].write();
          },
        },
        {
          say: 'The exact change is five point four one; the tiny yellow corner square is the part the plane ignores.',
          do: async (s, o) => {
            await s.all(o.corner.fadeIn(), o.cornerTag.fadeIn(), o.exact.fadeIn());
            await o.exact2.fadeIn();
          },
        },
      ],
    },

    // 8
    {
      id: 'derivative-matrix',
      title: 'The derivative is a matrix',
      scene(s) {
        const hero = s.tex(`f(x,y) = \\left\\langle ${texOf(VF[0])},\\ ${texOf(VF[1])} \\right\\rangle`, { x: 480, y: 62, size: 38, visible: false });
        const m = s.matrix([['\\phantom{2xy}', '\\phantom{2xy}'], ['\\phantom{2xy}', '\\phantom{2xy}']], { x: 510, y: 215, size: 40, visible: false });
        const Df = s.tex('Df =', { x: m.box().x - 75, y: 215, size: 40, visible: false });
        const rowTags = [0, 1].map((i) => s.tex(`\\leftarrow f_${i + 1} = ${texOf(VF[i])}`, { ...L, x: m.box().x + m.box().w + 22, y: m.rowBox(i).cy, size: 30, color: C.muted, visible: false }));
        const colTags = ['\\partial/\\partial x', '\\partial/\\partial y'].map((t, j) => s.tex(t, { x: m.colBox(j).cx, y: m.box().y - 20, size: 30, color: [XS, YS][j], visible: false }));
        const rule = s.text('rows = outputs, columns = inputs', { x: 480, y: 340, size: 30, color: C.muted, visible: false });
        const cur = s.tex(`\\vec r(t) = \\langle ${CURVE.map((c) => texOf(c, ['t'])).join(', ')}\\rangle`, { x: 240, y: 392, size: 30, visible: false });
        const curD = s.tex(`D\\vec r = \\begin{bmatrix} ${CURVE_D.map((c) => texOf(c, ['t'])).join(' \\\\ ')} \\end{bmatrix} = \\vec r\\,'(t)`, { x: 240, y: 496, size: 30, visible: false });
        const scal = s.tex(`g(x,y) = ${texOf(VF[0])}`, { x: 700, y: 392, size: 30, visible: false });
        const scalD = s.tex(`Dg = \\begin{bmatrix} ${VF_D[0].map((c) => texOf(c)).join(' & ')} \\end{bmatrix} = \\nabla g`, { x: 700, y: 470, size: 30, visible: false });
        const gradNote = s.text('$\\nabla g$: the gradient of $g$', { x: 700, y: 540, size: 28, color: C.muted, visible: false });
        return { hero, m, Df, rowTags, colTags, rule, cur, curD, scal, scalD, gradNote };
      },
      steps: [
        {
          say: 'For a function with several inputs and several outputs, the derivative is a matrix of partials. Each output gets a row, and each input gets a column: the entry in row i, column j is the partial of output i with respect to input j.',
          hold: 2500,
          do: async (s, o) => {
            await s.all(o.hero.write(), o.m.fadeIn(), o.Df.fadeIn());
            await s.all(...o.rowTags.map((t) => t.fadeIn()), ...o.colTags.map((t) => t.fadeIn()));
            for (const i of [0, 1]) {
              await o.m.highlightRow(i, C.yellow);
              for (const j of [0, 1]) await o.m.setEntry(i, j, texOf(VF_D[i][j]), { duration: 350 });
            }
            await s.all(o.m.clearHighlights(), o.rule.fadeIn());
          },
        },
        {
          say: 'For a curve, one input and three outputs, the matrix is a single column: the velocity vector, $\\vec r\\,\'(t)${r prime of t}.',
          do: async (s, o) => {
            await o.cur.fadeIn();
            await o.curD.write({ duration: 1200 });
          },
        },
        {
          say: 'For a real-valued function like $g = x^2y${g equals x squared y}, two inputs and one output, it is a single row: the gradient, $\\nabla g${grad g}. Same rule every time.',
          do: async (s, o) => {
            await o.scal.fadeIn();
            await o.scalD.write({ duration: 1200 });
            await o.gradNote.fadeIn();
          },
        },
      ],
    },

    // 9
    {
      id: 'try-df-size',
      kind: 'try',
      title: 'Your turn',
      say: 'Quick check on the shape of the derivative.',
      prompt: 'If $f:\\mathbb{R}^2\\to\\mathbb{R}^3$, what size is the matrix $Df$?',
      answer: { type: 'choice', value: '3x2' },
      choices: [
        { id: '2x3', label: '$2\\times 3$', why: 'Rows are outputs: there are three of them, so three rows.' },
        { id: '3x2', label: '$3\\times 2$', why: 'Three outputs give three rows; two inputs give two columns.' },
        { id: '3x3', label: '$3\\times 3$', why: 'Columns count the inputs, and there are only two.' },
      ],
      hint: 'One row per output, one column per input.',
      solution: [
        'Each of the three output functions $f_1, f_2, f_3$ gets a row of partials.',
        'Each row has one partial per input, $x$ and $y$: two columns. So $Df$ is $3 \\times 2$.',
        'Check with matrix multiplication: $Df$ times a step $\\langle dx, dy\\rangle$ (a $2\\times1$ column) must give a change in the output, a $3\\times 1$ column.',
      ],
    },

    // 10
    {
      id: 'differentiable',
      title: 'What differentiable means',
      scene(s) {
        const card = s.defCard({
          kind: 'definition',
          title: 'Differentiable at $\\vec a$',
          x: 480,
          y: 118,
          width: 860,
          tex: '\\lim\\nolimits_{\\vec x\\to\\vec a}\\dfrac{|f(\\vec x) - f(\\vec a) - Df(\\vec a)(\\vec x - \\vec a)|}{|\\vec x - \\vec a|} = 0',
          visible: false,
        });
        const sp = s.space3d({ x: 725, y: 385, size: 260, range: [[-1.5, 1.5], [-1.5, 1.5], [-0.8, 0.8]], ticks: 0, yaw: CAM[0], pitch: 24, visible: false });
        const S = sp.surface(Q, { domain: { polar: { r: [0.03, 1.4] } }, color: C.blue, opacity: 0.55, mesh: [8, 12], res: 30, visible: false });
        const tx = S.sliceCurve('y', 0, { color: XS, visible: false });
        const ty = S.sliceCurve('x', 0, { color: YS, visible: false });
        const flat = sp.surface(() => 0, { domain: { disk: 1.4 }, color: C.green, opacity: 0.3, mesh: false, res: 12, visible: false });
        const diag = sp.path({ lines: [1, -1].map((sg) => linspace(0.03, 0.99, 16).map((t) => [sg * t, sg * t, QDIAG])) }, { color: C.yellow, width: 5, visible: false });
        const note = s.text('$|\\vec v|$: length;  $Df(\\vec a)(\\vec x - \\vec a)$: matrix times step', { x: 480, y: 237, size: 28, color: C.muted, visible: false });
        const f = s.tex('f(x,y) = \\dfrac{xy}{x^2+y^2},\\quad f(0,0) = 0', { ...L, x: 50, y: 305, size: 30, visible: false });
        const ax0 = s.tex('f(x, 0) = 0,\\ \\ f(0, y) = 0', { ...L, x: 50, y: 372, size: 30, visible: false });
        const r1 = s.tex('f_x(0,0) = f_y(0,0) = 0', { ...L, x: 50, y: 422, size: 30, visible: false });
        const r2 = s.tex(`\\col{yellow}{f(t, t) = \\dfrac{t\\cdot t}{t^2 + t^2} = ${fracTex(QDIAG).replace('\\frac', '\\dfrac')}\\ \\ (t \\ne 0)}`, { ...L, x: 50, y: 492, size: 30, visible: false });
        const thm = s.defCard({ kind: 'theorem', title: 'Theorem', x: 310, y: 420, width: 520, body: '$C^1$ ⇒ differentiable ⇒ continuous, where $C^1$ means the partials exist and are continuous.', visible: false });
        return { card, note, sp, S, tx, ty, flat, diag, f, ax0, r1, r2, thm };
      },
      steps: [
        {
          say: 'Differentiable at a point means the error of the linear approximation goes to zero faster than the step: divide the error by the distance, and that ratio must still go to zero.',
          hold: 3000,
          do: async (s, o) => {
            await o.card.reveal();
            await o.note.fadeIn();
          },
        },
        {
          say: 'Partials only look along the axes. This function is zero on both axes, so both partials exist and equal zero, and the only candidate tangent plane is the flat one, $z = 0${z equals zero}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.S.grow(), o.f.write());
            await s.all(o.tx.draw(), o.ty.draw(), o.ax0.write());
            await o.r1.write();
            await o.flat.grow({ duration: 800 });
          },
        },
        {
          say: 'But along the diagonal the surface sits at one half, arbitrarily close to the origin, where f is zero. It is not even continuous there, so it cannot be differentiable.',
          do: async (s, o) => {
            await s.all(o.diag.draw({ duration: 1000 }), o.r2.write());
          },
        },
        {
          say: 'The safe test: if the partials exist and are continuous near the point, the function is differentiable there. And differentiable functions are continuous.',
          do: async (s, o) => {
            await s.all(o.f.fadeOut(), o.ax0.fadeOut(), o.r1.fadeOut(), o.r2.fadeOut());
            await o.thm.reveal();
            await o.sp.orbit(45, 4000);
          },
        },
      ],
    },

    // 11
    {
      id: 'mistake-constant-term',
      title: 'The trap: dropping f(a, b)',
      scene(s) {
        const q = s.tex(`f = e^{x + 2y}\\ \\text{at}\\ (0, 0)`, { ...L, x: 50, y: 75, size: 38, visible: false });
        const d1 = s.tex('f_x = e^{x + 2y},\\ \\ f_y = 2e^{x + 2y}', { ...L, x: 50, y: 145, size: 30, visible: false });
        const d2 = s.tex(`f_x(0,0) = e^0 = ${n(EXX)},\\ \\ f_y(0,0) = 2e^0 = ${n(EXY)}`, { ...L, x: 50, y: 197, size: 30, visible: false });
        const bad = s.tex(`L = ${n(EXX)}x + ${n(EXY)}y`.replace('= 1x', '= x'), { ...L, x: 50, y: 268, size: 38, color: C.yellow, visible: false });
        const h = s.tex(`f(0,0) = e^0 = ${n(EX0)}`, { ...L, x: 50, y: 343, size: 30, visible: false });
        const good = s.tex(`L = ${n(EX0)} + ${n(EXX)}(x - 0) + ${n(EXY)}(y - 0)`, { ...L, x: 50, y: 405, size: 34, color: C.green, visible: false });
        const good2 = s.tex(`\\phantom{L} = ${n(EX0)} + x + ${n(EXY)}y`, { ...L, x: 50, y: 460, size: 34, color: C.green, visible: false });
        const note = s.tex(`L(0,0) \\text{ must be } f(0,0) = ${n(EX0)}`, { ...L, x: 50, y: 525, size: 30, color: C.muted, visible: false });
        const sp = s.space3d({ x: 690, y: 300, size: 330, range: [[-0.45, 0.45], [-0.45, 0.45], [-1.4, 3.4]], aspect: 'cube', ticks: 0, yaw: CAM[0], pitch: 18, visible: false });
        const S = sp.surface(EX, { domain: [-0.4, 0.4, -0.4, 0.4], color: C.blue, opacity: 0.6, mesh: 8, res: 24, visible: false });
        const good3 = sp.surface(EX_GOOD, { domain: [-0.3, 0.3, -0.3, 0.3], color: C.green, opacity: 0.5, mesh: false, res: 2, visible: false });
        const bad3 = sp.surface(EX_BAD, { domain: [-0.3, 0.3, -0.3, 0.3], color: C.yellow, opacity: 0.5, mesh: false, res: 2, visible: false });
        const pt = sp.point([0, 0, EX0], { color: C.ink, r: 8, visible: false });
        const gapSeg = sp.segment([0, 0, 0], [0, 0, EX0], { color: C.red, width: 5, visible: false });
        const gapTag = sp.label3d([0, 0, EX0 / 2], '\\text{off by } 1', { size: 30, color: C.red, anchor: 'right', offset: [14, 0], backing: true, visible: false });
        return { q, d1, d2, bad, h, good, good2, note, sp, S, good3, bad3, pt, gapSeg, gapTag };
      },
      steps: [
        {
          say: "Here's the trap: forgetting the height. For $e^{x + 2y}${e to the x plus two y} at the origin, the partials are one and two, and it's tempting to write just $x + 2y${x plus two y}. That plane passes through the origin, not through the surface.",
          do: async (s, o) => {
            await s.all(o.q.write(), o.sp.draw(), o.S.grow());
            await s.all(o.d1.write(), o.d2.fadeIn({ delay: 500 }));
            await s.all(o.bad.write(), o.pt.draw());
            await o.bad3.grow({ duration: 900 });
            await s.all(o.gapSeg.draw(), o.gapTag.fadeIn());
            await s.strike(o.bad, { color: 'red' });
          },
        },
        {
          say: 'The plane must pass through the point. Without the one, every prediction is off by exactly one. With it, the plane touches the surface.',
          do: async (s, o) => {
            await o.h.write();
            await s.all(o.good.write(), o.good2.fadeIn({ delay: 700 }), o.note.fadeIn({ delay: 1000 }));
            await s.all(o.bad3.fadeOut(), o.gapSeg.fadeOut(), o.gapTag.fadeOut(), o.good3.grow({ duration: 900 }));
            await o.sp.orbit(45, 3500);
          },
        },
      ],
    },

    // 12
    {
      id: 'wo-linearize',
      kind: 'workout',
      title: 'Work it out',
      say: 'Linearize, then estimate. Keep it exact.',
      prompt: WO_FIXED.prompt,
      answer: WO_FIXED.answer,
      hints: WO_FIXED.hints,
      solution: WO_FIXED.solution,
      generate(rand) {
        const T = rand.pick(WO_T);
        const p = rand.pick(T.pts);
        const d = rand.int(3, 10);
        const step = () => rand.pick([-2, -1, 1, 2].filter((k) => Math.abs(k) / d <= 0.4));
        return linItem(T, p, [step(), step(), d]);
      },
    },

    // 13
    {
      id: 'cp-differentiable',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: why are two partials not enough for a tangent plane?',
      prompt: "Why doesn't the existence of $f_x$ and $f_y$ at a point guarantee that $f$ has a tangent plane there?",
      points: [
        'The partials only use two directions, along the $x$- and $y$-axes.',
        'The function can misbehave along other directions: $\\frac{xy}{x^2+y^2}$ with $f(0,0) = 0$ has $f_x = f_y = 0$ at the origin but is $\\frac12$ on the diagonal.',
        'Differentiable needs the linear error to vanish faster than the step in every direction at once.',
        'Continuous partials ($C^1$) are enough to guarantee it.',
      ],
    },

    // 14
    {
      id: 'summary-tp',
      title: 'What you have now',
      scene(s) {
        const { sp, S } = realSpace(s, { x: 210, y: 250, size: 170 });
        const T = sp.tangentPlane(S, A, { extent: 0.8, color: C.green, opacity: 0.5, lineColors: [XS, YS], visible: false });
        const m = s.matrix([1, 2, 3].map((i) => ['x', 'y'].map((v) => `\\partial f_${i}/\\partial ${v}`)), { x: 520, y: 250, size: 30, visible: false });
        const chain = ['C^1', '\\Downarrow', '\\text{differentiable}', '\\Downarrow', '\\text{continuous}'].map((t, i) => s.tex(t, { x: 790, y: 150 + 50 * i, size: 30, visible: false }));
        const caps = [
          ['tangent plane $L$', 210],
          ['$Df$: rows = outputs', 520],
          ['implications', 790],
        ].map(([t, x]) => s.text(t, { x, y: 455, size: 30, visible: false }));
        const next = s.text('Next: the chain rule as matrix multiplication', { x: 480, y: 530, size: 30, color: C.muted, visible: false });
        return { sp, S, T, m, chain, caps, next };
      },
      steps: [
        {
          say: 'The tangent plane, or linearization: height plus slope times step, in each direction. Use it to estimate values near the point.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.S.grow(), o.caps[0].fadeIn());
            await o.T.draw();
          },
        },
        {
          say: 'The derivative matrix $Df${D f}: one row per output, one column per input. Three outputs and two inputs make it three by two.',
          do: async (s, o) => {
            await s.all(o.m.fadeIn(), o.caps[1].fadeIn());
            await o.m.highlightRow(0, C.yellow);
          },
        },
        {
          say: 'Continuous partials give differentiable, and differentiable gives continuous. Next: the chain rule, which turns out to be matrix multiplication.',
          do: async (s, o) => {
            await s.all(s.stagger(o.chain.map((c) => () => c.fadeIn()), 250), o.caps[2].fadeIn());
            await s.all(o.next.fadeIn(), o.sp.orbit(40, 3500));
          },
        },
      ],
    },
  ],
};
