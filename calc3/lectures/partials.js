/**
 * Lecture 14 · Limits, continuity, and partial derivatives (Workbook 3.1). Design: calc3/PLAN.md § 14.
 * Every function is typed once as text and read with core/expr.js; every derivative shown or keyed is a typed formula
 * checked here against core/calc.js's numeric partials, and every value on stage is computed from those formulas.
 * A wrong claim throws when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { partial, linspace, texNum } from '../../lectern/src/core/calc.js';

// ---------------------------------------------------------------- helpers

const XY = ['x', 'y'];
function assert(ok, what) {
  if (!ok) throw new Error(`partials.js: ${what}`);
}
const close = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
/** A function from its typed form: callable positionally, with `.text` and `.tex` (as expr.js reads it). */
function fn(text, vars = XY) {
  const f = compile(text, vars);
  const g = (...a) => f(...a);
  g.text = text;
  g.tex = toTex(parse(text, { vars }));
  return g;
}
/** Sample points of the plane away from the axes (where quotients and logs are defined). */
const PTS = [[1, 2], [0.7, -1.3], [-1.1, 0.4], [1.6, 0.9], [-0.8, -1.7], [2.2, 1.1]];
/** Throws unless the typed derivative `d` equals ∂f/∂(vars[i]) at the sample points. */
function checkPartial(f, d, i, what, pts = PTS) {
  for (const p of pts) {
    const want = partial(f, p, i);
    assert(close(d(...p), want, 1e-6), `${what} at (${p}): ${d(...p)} vs ${want}`);
  }
  return d;
}
/** A computed rational as typed text ('3/25', '-4'); throws when x is not p/q with a small q. */
function ratText(x) {
  for (let q = 1; q <= 400; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-9 * Math.max(1, Math.abs(x))) return q === 1 ? String(p) : `${p}/${q}`;
  }
  throw new Error(`partials.js: ${x} is not a simple fraction`);
}
/** A number as TeX: integers and simple fractions exactly. */
const n = (x) => texNum(Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : x);
/** A decimal readout (secant slopes): at most two decimals, a real minus sign. */
const dec = (x) => String(Number(x.toFixed(2)));
/** Signed reading of a partial for the contour beat. */
const sgn = (v) => (v > 1e-9 ? '> 0' : v < -1e-9 ? '< 0' : '= 0');
/** Inline TeX with full-size fractions (scratch lines render in text style). */
const dfrac = (tex) => tex.replaceAll('\\frac', '\\dfrac');

const CAM = [-35, 20];
const ALONG_Y = [90, 0]; // looking along the y-axis: a y-slice seen flat (the xz-plane)
const ALONG_X = [0, 4]; // looking along the x-axis: an x-slice seen flat
const XS = C.orange; // a slice y = b (the curve runs in x): f_x
const YS = C.teal; // a slice x = a (the curve runs in y): f_y
const L = { anchor: [0, 0.5] };

// ---------------------------------------------------------------- data

/** Beat 1: limits of continuous functions by substitution. */
const POLY = fn('x^2 - y^2 + xy - 1');
const POLY_AT = [1, 2];
const POLY_L = POLY(...POLY_AT); // −2
const RAT = fn('(x + y)^3/(x - y)^2');
const RAT_AT = [-2, 3];
const RAT_L = RAT(...RAT_AT); // 1/25
assert(close(POLY_L, -2) && close(RAT_L, 1 / 25), 'beat 1 limits');
/** The 0/0 example that opens beat 2. */
const SQ = fn('(x^2 - y^2)/(x^2 + y^2)');

/** Beat 2: two paths into the origin. */
const SAMPLES = linspace(0.01, 1.4, 12);
const ALONG_XAXIS = SQ(1, 0); // 1
const ALONG_YAXIS = SQ(0, 1); // −1
assert(SAMPLES.every((t) => close(SQ(t, 0), ALONG_XAXIS) && close(SQ(0, t), ALONG_YAXIS)), 'paths: constant along the axes');
const R2 = 1.4; // the disk drawn

/** Beat 3: lines y = mx, then polar. */
const XYQ = fn('xy/(x^2 + y^2)');
const lineVal = (m) => XYQ(1, m); // f(t, mt) = m/(1 + m²) for every t ≠ 0
assert([0, 0.5, 1, 2, -1].every((m) => SAMPLES.every((t) => close(XYQ(t, m * t), m / (1 + m * m)))), 'y = mx gives m/(1 + m^2)');
const MS = [0, 1];
const CUBE = fn('x^3/(x^2 + y^2)');
assert(SAMPLES.every((r) => [0.3, 1.2, 2.5, 4].every((th) => close(CUBE(r * Math.cos(th), r * Math.sin(th)), r * Math.cos(th) ** 3))), 'polar form r cos^3');

/** Beat 4: 3x²/(x² + y²). */
const TRY = fn('3x^2/(x^2 + y^2)');
const TRY_X = TRY(1, 0); // 3 along the x-axis
const TRY_Y = TRY(0, 1); // 0 along the y-axis
assert(SAMPLES.every((t) => close(TRY(t, 0), TRY_X) && close(TRY(0, t), TRY_Y)) && TRY_X !== TRY_Y, 'try-limit paths');

/** Beat 5: the hill. */
const HILL = fn('100 - x^2 - 3y^2');
const HA = [2, 1];
const H0 = HILL(...HA); // 93
const HX = checkPartial(HILL, fn('-2x'), 0, 'hill f_x')(...HA); // −4
const HY = checkPartial(HILL, fn('-6y'), 1, 'hill f_y')(...HA); // −6
const HILL_YS = HILL(0, HA[1]); // 97: the slice y = 1 is z = 97 − x²
const HILL_XS = HILL(HA[0], 0); // 96: the slice x = 2 is z = 96 − 3y²
const HS = [1.5, 1, 0.5, 0.1]; // secant steps h
const secant = (h) => (HILL(HA[0] + h, HA[1]) - H0) / h;
assert(HS.every((h) => close(secant(h), HX - h)), 'hill secant slopes −4 − h');
const HILL_Z = [30, 104];

/** Beat 6: computing partials. */
const P6A = fn('x^2y + sin(y)');
const P6A_X = checkPartial(P6A, fn('2xy'), 0, 'x^2y + sin y, f_x');
const P6A_Y = checkPartial(P6A, fn('x^2 + cos(y)'), 1, 'x^2y + sin y, f_y');
const P6B = fn('sin(xy)');
checkPartial(P6B, fn('y cos(xy)'), 0, 'sin(xy) f_x');
checkPartial(P6B, fn('x cos(xy)'), 1, 'sin(xy) f_y');
const LOG = fn('ln(x^2 + y^2)');
const LOG_X = checkPartial(LOG, fn('2x/(x^2 + y^2)'), 0, 'ln f_x');
const LOG_AT = [1, 2];
const LOG_X_AT = LOG_X(...LOG_AT); // 2/5
/** Beat 11: the trap's wrong derivative and its slope at (1, 2). */
const LOG_WRONG = fn('(2x + 2y)/(x^2 + y^2)');
const LOG_WRONG_AT = LOG_WRONG(...LOG_AT); // 6/5
assert(close(LOG_X_AT, 2 / 5) && close(LOG_WRONG_AT, 6 / 5), 'log trap values');
void P6A_X;
void P6A_Y;

/** Beat 7 (fill-partials). */
const F7 = fn('x^3y^2 - 4x + y');
const F7X = '3x^2y^2 - 4';
const F7Y = '2x^3y + 1';
checkPartial(F7, fn(F7X), 0, 'fill f_x');
checkPartial(F7, fn(F7Y), 1, 'fill f_y');
const F7_AT = [1, 2];
const F7X_AT = fn(F7X)(...F7_AT); // 8

/** Beat 8: second partials and Clairaut. */
const F8 = fn('x^3y^2 + e^(xy)');
const D8 = {
  x: checkPartial(F8, fn('3x^2y^2 + y e^(xy)'), 0, 'f_x'),
  y: checkPartial(F8, fn('2x^3y + x e^(xy)'), 1, 'f_y'),
};
const D8XX = fn('6xy^2 + y^2 e^(xy)');
const D8XY = fn('6x^2y + e^(xy) + xy e^(xy)');
const D8YY = fn('2x^3 + x^2 e^(xy)');
checkPartial(D8.x, D8XX, 0, 'f_xx');
checkPartial(D8.x, D8XY, 1, 'f_xy');
checkPartial(D8.y, D8XY, 0, 'f_yx'); // Clairaut: the same formula
checkPartial(D8.y, D8YY, 1, 'f_yy');

/** Beat 9: reading signs off the contour map of x² − y². */
const SAD = fn('x^2 - y^2');
const SAD_LEVELS = [-3, -2, -1, 0, 1, 2, 3];
const SAD_PTS = { A: [1, 0], B: [0, 1], C: [-1.5, 0.5], D: [1.6, -1.2] };
const SAD_D = Object.fromEntries(Object.entries(SAD_PTS).map(([k, p]) => [k, [partial(SAD, p, 0), partial(SAD, p, 1)]]));
assert(sgn(SAD_D.B[0]) === '= 0' && sgn(SAD_D.A[1]) === '= 0', 'B has f_x = 0, A has f_y = 0');
assert(sgn(SAD_D.A[0]) === '> 0' && sgn(SAD_D.D[0]) === '> 0' && sgn(SAD_D.C[0]) === '< 0', 'narration: f_x > 0 at A, D; < 0 at C');

/** Beat 10 (try-contour): x² + y² with four points. */
const BOWL = fn('x^2 + y^2');
const BOWL_FX = checkPartial(BOWL, fn('2x'), 0, 'bowl f_x');
const BOWL_LEVELS = [1, 4, 9];
const TC_PTS = { P: [2, 0], Q: [0, 2], R: [-2, 0], S: [Math.SQRT2, Math.SQRT2] };
const TC_PTS_TEX = { P: '(2, 0)', Q: '(0, 2)', R: '(-2, 0)', S: '(\\sqrt2, \\sqrt2)' };
const TC_FX = Object.fromEntries(Object.entries(TC_PTS).map(([k, p]) => [k, BOWL_FX(...p)]));
const TC_ANSWER = Object.keys(TC_PTS).filter((k) => Math.abs(TC_FX[k]) < 1e-9);
assert(TC_ANSWER.join() === 'Q', 'try-contour answer is Q');
assert(close(TC_FX.S, 2 * Math.SQRT2), 'f_x at S is 2 sqrt 2');
/** Where the level labels of the try-contour map sit: inside each circle, on the empty lower-left diagonal. */
const TC_LABEL_AT = (c) => [Math.cos((5 * Math.PI) / 4) * (Math.sqrt(c) - 0.4), Math.sin((5 * Math.PI) / 4) * (Math.sqrt(c) - 0.4)];

// ---------------------------------------------------------------- workout: partials at a point

/**
 * Templates: f, its typed partials (checked numerically), TeX, and the allowed points. `item` evaluates the partials
 * at the point and writes the answer as exact text.
 */
const WO_TEMPLATES = [
  {
    name: 'quotient',
    make: () => {
      const f = fn('x/(x^2 + y^2)');
      return {
        f,
        fx: fn('(y^2 - x^2)/(x^2 + y^2)^2'),
        fy: fn('-2xy/(x^2 + y^2)^2'),
        fxTex: '\\frac{(x^2 + y^2) - x\\cdot 2x}{(x^2+y^2)^2} = \\frac{y^2 - x^2}{(x^2+y^2)^2}',
        fyTex: 'x\\cdot\\left(-(x^2+y^2)^{-2}\\right)\\cdot 2y = \\frac{-2xy}{(x^2+y^2)^2}',
        hints: ['Use the quotient rule for $f_x$: the top is $x$, the bottom is $x^2 + y^2$.', 'For $f_y$ the numerator $x$ is a constant: write $f = x\\,(x^2+y^2)^{-1}$ and use the power rule.'],
      };
    },
    points: [[1, 2], [2, 1], [1, -2], [-1, 2], [1, 3], [3, 1], [2, -1]],
  },
  {
    name: 'monomial',
    make: (r) => {
      const a = r.pick([2, 3]);
      const b = r.pick([1, 2, 3]);
      const c = r.pick([-4, -3, -2, 2, 3, 4]);
      const yb = b === 1 ? 'y' : `y^${b}`;
      const sc = `${c < 0 ? '-' : '+'} ${Math.abs(c)}`;
      const f = fn(`x^${a}${yb} ${sc}x`);
      const fx = fn(`${a}${a === 2 ? 'x' : `x^${a - 1}`}${yb} ${sc}`);
      const fy = fn(`${b === 1 ? '' : b}x^${a}${b === 1 ? '' : b === 2 ? 'y' : `y^${b - 1}`}`);
      return {
        f,
        fx,
        fy,
        fxTex: fx.tex,
        fyTex: fy.tex,
        hints: ['For $f_x$, $y$ is a constant: $x^a y^b$ differentiates like $x^a$ times a number.', 'For $f_y$ the term $' + `${c}x` + '$ is a constant, so it disappears.'],
      };
    },
    points: [[1, 2], [2, 1], [-1, 2], [1, -1], [2, -1], [-2, 1]],
  },
  {
    name: 'exp',
    make: (r) => {
      const k = r.pick([1, 2]);
      const f = fn(`e^(${k}xy)`);
      f.tex = `e^{${k === 1 ? '' : k}xy}`;
      return {
        f,
        fx: fn(`${k}y e^(${k}xy)`),
        fy: fn(`${k}x e^(${k}xy)`),
        fxTex: `${k === 1 ? '' : k}y\\,e^{${k === 1 ? '' : k}xy}`,
        fyTex: `${k === 1 ? '' : k}x\\,e^{${k === 1 ? '' : k}xy}`,
        k,
        hints: ['Chain rule: the derivative of $e^{u}$ is $e^{u}$ times the derivative of the exponent.', 'With respect to $x$, the exponent\'s derivative is the coefficient of $x$ in it (everything else is constant).'],
      };
    },
    points: [[1, 0], [0, 1], [1, 1], [1, -1], [2, 0], [-1, 1]],
  },
  {
    name: 'log',
    make: (r) => {
      const a = r.pick([1, 2, 3]);
      const b = r.pick([1, 2, 3, -1, -2]);
      const inner = `${a === 1 ? '' : a}x ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}y`;
      const f = fn(`ln(${inner})`);
      return {
        f,
        fx: fn(`${a}/(${inner})`),
        fy: fn(`${b}/(${inner})`),
        fxTex: `\\frac{${a}}{${toTex(parse(inner, { vars: XY }))}}`,
        fyTex: `\\frac{${b}}{${toTex(parse(inner, { vars: XY }))}}`,
        a,
        b,
        hints: ['Chain rule: the derivative of $\\ln u$ is $\\frac{1}{u}$ times the derivative of $u$.', 'With respect to $x$, the inside differentiates to its coefficient of $x$.'],
      };
    },
    points: [[1, 1], [2, 1], [1, 2], [3, 1], [2, 3], [1, 0]],
  },
];

/** Exact text of a value: a fraction, or c·e^m for the exponential template. */
function valText(v, T, p) {
  if (T.name === 'exp') {
    const m = T.k * p[0] * p[1];
    const c = Math.round(v / Math.exp(m));
    assert(close(c * Math.exp(m), v), 'exp value');
    if (m === 0 || c === 0) return { text: String(c), tex: String(c) };
    const ce = c === 1 ? '' : c === -1 ? '-' : String(c);
    return { text: `${ce}e^(${m})`, tex: `${ce}e${m === 1 ? '' : `^{${m}}`}` };
  }
  const t = ratText(v);
  return { text: t, tex: n(v) };
}

function woItem(T, p) {
  const [a, b] = p;
  const fxv = T.fx(a, b);
  const fyv = T.fy(a, b);
  checkPartial(T.f, T.fx, 0, `wo ${T.name} f_x`, [p, [a + 0.3, b + 0.2]]);
  checkPartial(T.f, T.fy, 1, `wo ${T.name} f_y`, [p, [a + 0.3, b + 0.2]]);
  const X = valText(fxv, T, p);
  const Y = valText(fyv, T, p);
  const pt = `(${a}, ${b})`;
  return {
    prompt: `For $f(x,y) = ${T.f.tex.replaceAll('\\frac', '\\dfrac')}$, find $f_x$ and $f_y$ at $${pt}$. Enter the pair $\\langle f_x${pt}, f_y${pt}\\rangle$ exactly (fractions and \`e^2\` work).`,
    answer: { type: 'vector', value: [X.text, Y.text] },
    hints: T.hints,
    solution: [
      `Hold $y$ constant: $$f_x = ${T.fxTex}.$$ At $${pt}$: $f_x${pt} = ${X.tex}$.`,
      `Hold $x$ constant: $$f_y = ${T.fyTex}.$$ At $${pt}$: $f_y${pt} = ${Y.tex}$.`,
      `So the answer is $\\langle ${X.tex}, ${Y.tex}\\rangle$. Check: a difference quotient with $h = 0.001$ gives $f_x \\approx ${((T.f(a + 1e-3, b) - T.f(a, b)) / 1e-3).toFixed(3)}$, close to $${X.tex}$.`,
    ],
    data: { X, Y },
  };
}
const WO_FIXED = woItem(WO_TEMPLATES[0].make(), [1, 2]);
assert(close(compile(WO_FIXED.answer.value[0])(), 3 / 25) && close(compile(WO_FIXED.answer.value[1])(), -4 / 25), "wo-partials is PLAN's 3/25, −4/25");

// ---------------------------------------------------------------- scene helpers

/** The hill of beat 5 (and the summary): surface over [−4, 4]², tall z range drawn as a cube. */
function hillSpace(s, opts) {
  const sp = s.space3d({ range: [[-4, 4], [-4, 4], HILL_Z], aspect: 'cube', ticks: 0, floor: true, yaw: CAM[0], pitch: CAM[1], visible: false, ...opts });
  const S = sp.surface(HILL, { domain: [-4, 4, -4, 4], color: C.blue, opacity: 0.5, mesh: 8, res: 30, visible: false });
  return { sp, S };
}
/** A segment through (a, b, f) along the direction (dx, dy, slope) on both sides, half-length `e` in the run. */
function tangentSeg(sp, at, dir, e, opts) {
  const [x, y, z] = at;
  const [dx, dy, m] = dir;
  return sp.segment([x - e * dx, y - e * dy, z - e * m], [x + e * dx, y + e * dy, z + e * m], { width: 4, ...opts });
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'partials',
  title: 'Limits, continuity, and partial derivatives',
  goals: [
    'Evaluate limits of continuous functions by substitution; show a limit does not exist with two paths; prove one exists with polar coordinates',
    'Define $f_x(a,b) = \\lim_{h\\to0}\\frac{f(a+h,b) - f(a,b)}{h}$ and read it as the slope of the slice $y = b$',
    'Compute partials by holding the other variables constant, second partials, and use Clairaut ($f_{xy} = f_{yx}$)',
    'Read the signs of $f_x$ and $f_y$ off a contour map',
  ],
  beats: [
    // 1
    {
      id: 'limits-continuity',
      title: 'Most limits: just plug in',
      scene(s) {
        const head = s.text('continuous wherever defined:', { ...L, x: 50, y: 75, size: 30, color: C.muted, visible: false });
        const rows = [
          '\\text{polynomials}',
          '\\text{rational functions}',
          '\\sqrt{u},\\ e^{u},\\ \\ln u',
          '\\sin u,\\ \\cos u,\\ \\ldots',
          '\\text{sums, products, compositions}',
        ].map((t, i) => s.tex(t, { ...L, x: 50, y: 130 + 46 * i, size: 30, visible: false }));
        const ex1 = s.tex(`\\lim\\nolimits_{(x,y)\\to(${POLY_AT})}\\ ${POLY.tex} = \\col{green}{${n(POLY_L)}}`, { ...L, x: 50, y: 400, size: 32, visible: false });
        const ex2 = s.tex(`\\lim\\nolimits_{(x,y)\\to(${RAT_AT})} \\frac{(x+y)^3}{(x-y)^2} = \\col{green}{${n(RAT_L)}}`, { ...L, x: 50, y: 490, size: 32, visible: false });
        const zz = s.tex(`\\lim\\nolimits_{(x,y)\\to(0,0)} \\frac{x^2 - y^2}{x^2 + y^2}`, { ...L, x: 50, y: 190, size: 36, visible: false });
        const stamp = s.stamp('$\\dfrac{0}{0}$: think!', { x: 230, y: 290, color: 'yellow', size: 32 });
        const sp = s.space3d({ x: 730, y: 300, size: 290, range: [[0, 2], [1, 3], [-10.5, 4.5]], aspect: [1, 1, 0.16], ticks: 0, floor: true, yaw: CAM[0], pitch: 25, visible: false });
        const S = sp.surface(POLY, { domain: [0, 2, 1, 3], colorBy: 'height', opacity: 0.6, mesh: 8, res: 24, visible: false });
        const dot = S.point(0.2, 2.8, { color: C.yellow, r: 11, visible: false });
        const goal = sp.label3d([...POLY_AT, POLY_L], `(${POLY_AT}, ${n(POLY_L)})`, { size: 32, anchor: 'right', offset: [18, -26], backing: true, visible: false });
        return { head, rows, ex1, ex2, zz, stamp, sp, S, dot, goal };
      },
      steps: [
        {
          say: 'Continuous at a point means the limit there equals the value there. On the surface: no tear, no jump, so walking toward the point, the height heads to the height of the point.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.S.grow({ delay: 300 }));
            await o.dot.draw();
            await s.all(o.dot.slide(POLY_AT, { duration: 2200 }), o.goal.fadeIn({ delay: 1600 }));
          },
        },
        {
          say: 'And everything built from the usual functions is continuous wherever it is defined. So to find the limit, substitute. The polynomial at $(1, 2)${one, two} gives minus two, and the fraction at $(-2, 3)${minus two, three} gives one over twenty-five.',
          do: async (s, o) => {
            await o.head.fadeIn();
            await s.stagger(o.rows.map((r) => () => r.fadeIn({ shift: [12, 0] })), 260);
            await o.ex1.write({ duration: 1100 });
            await o.ex2.write({ duration: 1200 });
          },
        },
        {
          say: 'Only when substitution gives zero over zero is there anything to think about. That is where the interesting limits live.',
          do: async (s, o) => {
            await s.all(o.head.fadeOut(), ...o.rows.map((r) => r.fadeOut()));
            await o.zz.write();
            await o.stamp.slam();
          },
        },
      ],
    },

    // 2
    {
      id: 'paths',
      title: 'Two roads, two answers',
      scene(s) {
        const p = s.plane({ x: 190, y: 240, width: 240, height: 240, range: [-1.5, 1.5, -1.5, 1.5], labels: false, names: ['x', 'y'], visible: false });
        const pathX = p.parametric((t) => [R2 - t, 0], { t: [0, R2 - 0.04], color: XS, width: 5, arrows: 1, visible: false });
        const pathY = p.parametric((t) => [0, R2 - t], { t: [0, R2 - 0.04], color: YS, width: 5, arrows: 1, visible: false });
        const mX = p.mover(pathX, { t: 0, velocity: false, color: XS, visible: false });
        const mY = p.mover(pathY, { t: 0, velocity: false, color: YS, visible: false });
        const ax = s.axes({ x: 190, y: 445, width: 280, height: 100, range: [0, R2, -1.4, 1.4], labels: false, visible: false });
        ax.cap = s.text('f along each path', { x: 190, y: 380, size: 30, color: C.muted, visible: false });
        const gX = ax.graph(() => ALONG_XAXIS, { domain: [0.04, R2], color: XS, visible: false });
        const gY = ax.graph(() => ALONG_YAXIS, { domain: [0.04, R2], color: YS, visible: false });
        const kX = ax.marker(R2, { graph: gX, color: XS, visible: false });
        const kY = ax.marker(R2, { graph: gY, color: YS, visible: false });
        const sp = s.space3d({ x: 690, y: 265, size: 380, range: [[-1.9, 1.9], [-1.9, 1.9], [-1.3, 1.3]], ticks: 0, yaw: CAM[0], pitch: 28, visible: false });
        const S = sp.surface(SQ, { domain: { polar: { r: [0.03, R2] } }, color: C.blue, opacity: 0.55, mesh: [8, 12], res: 32, visible: false });
        const tX = S.sliceCurve('y', 0, { color: XS, visible: false });
        const tY = S.sliceCurve('x', 0, { color: YS, visible: false });
        const dX = S.point(R2, 0, { color: XS, visible: false });
        const dY = S.point(0, R2, { color: YS, visible: false });
        const hero = s.tex(`f = ${toTex(parse(SQ.text, { vars: XY }))}`, { ...L, x: 50, y: 72, size: 32, visible: false });
        const rowX = s.tex(`\\col{orange}{y = 0}:\\ f = ${n(ALONG_XAXIS)}`, { ...L, x: 50, y: 535, size: 30, visible: false });
        const rowY = s.tex(`\\col{teal}{x = 0}:\\ f = ${n(ALONG_YAXIS)}`, { ...L, x: 300, y: 535, size: 30, visible: false });
        const stamp = s.stamp('limit DNE', { x: 690, y: 535, size: 30 });
        return { p, pathX, pathY, mX, mY, ax, gX, gY, kX, kY, sp, S, tX, tY, dX, dY, hero, rowX, rowY, stamp };
      },
      steps: [
        {
          say: 'Here is a zero over zero: $\\frac{x^2 - y^2}{x^2 + y^2}${x squared minus y squared, over x squared plus y squared} at the origin. Walk in along the x-axis. There $y${y} is zero, so the function is $x^2${x squared} over $x^2${x squared}: always one.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.ax.draw({ duration: 700 }), o.ax.cap.fadeIn(), o.sp.draw(), o.hero.write());
            await s.all(o.S.grow({ duration: 1200 }), o.pathX.draw({ duration: 900 }), o.gX.draw({ duration: 900 }), o.tX.draw({ duration: 1100 }));
            await s.all(o.mX.draw(), o.kX.draw(), o.dX.draw(), o.rowX.write());
            await s.all(o.mX.moveT(R2 - 0.04, { duration: 2400 }), o.kX.slideTo(0.04, { duration: 2400 }), o.dX.slide([0.04, 0], { duration: 2400 }));
          },
        },
        {
          say: 'Now walk in along the y-axis. There $x${x} is zero, and the function is $-y^2${minus y squared} over $y^2${y squared}: always minus one.',
          do: async (s, o) => {
            await s.all(o.pathY.draw({ duration: 900 }), o.gY.draw({ duration: 900 }), o.tY.draw({ duration: 1100 }));
            await s.all(o.mY.draw(), o.kY.draw(), o.dY.draw(), o.rowY.write());
            await s.all(o.mY.moveT(R2 - 0.04, { duration: 2400 }), o.kY.slideTo(0.04, { duration: 2400 }), o.dY.slide([0, 0.04], { duration: 2400 }));
          },
        },
        {
          say: "A limit has to be the same number along every path into the point. Two paths, two different answers: this limit doesn't exist. The surface is torn right at the origin.",
          do: async (s, o) => {
            await o.stamp.slam();
            await o.sp.orbit(60, 4500);
          },
        },
      ],
    },

    // 3
    {
      id: 'paths-lines',
      title: "Lines aren't enough to prove anything",
      scene(s) {
        const hero = s.tex(`f = \\frac{xy}{x^2 + y^2}`, { ...L, x: 50, y: 80, size: 40, visible: false });
        const row1 = s.tex('y = mx:\\ \\ f = \\frac{m x^2}{x^2 + m^2x^2}', { ...L, x: 50, y: 175, size: 32, visible: false });
        const row1b = s.tex('= \\frac{m}{1 + m^2}', { ...L, x: 120, y: 260, size: 32, visible: false });
        const row2 = s.tex(MS.map((m) => `m = ${m} \\to ${n(lineVal(m))}`).join(',\\quad '), { ...L, x: 50, y: 345, size: 32, visible: false });
        const dne = s.stamp('DNE', { x: 130, y: 430, size: 32 });
        const hero2 = s.tex(`f = \\frac{x^3}{x^2 + y^2}`, { ...L, x: 50, y: 80, size: 40, visible: false });
        const pol1 = s.tex('= \\frac{r^3\\cos^3\\theta}{r^2} = r\\cos^3\\theta', { ...L, x: 50, y: 205, size: 34, visible: false });
        const pol2 = s.tex('|f| \\le r \\to 0', { ...L, x: 50, y: 295, size: 34, visible: false });
        const pol3 = s.tex('\\lim\\nolimits_{(x,y)\\to(0,0)} f = \\col{green}{0}', { ...L, x: 50, y: 385, size: 36, visible: false });
        const sp = s.space3d({ x: 705, y: 300, size: 360, range: [[-1.5, 1.5], [-1.5, 1.5], [-1.5, 1.5]], ticks: 0, yaw: CAM[0], pitch: 25, visible: false });
        const S = sp.surface(XYQ, { domain: { polar: { r: [0.03, R2] } }, color: C.blue, opacity: 0.55, mesh: [8, 12], res: 32, visible: false });
        const rays = MS.map((m, i) => {
          const T = R2 / Math.hypot(1, m);
          const side = (sg) => linspace(0.03, T, 20).map((t) => [sg * t, sg * m * t, lineVal(m)]);
          return sp.path({ lines: [side(1), side(-1)] }, { color: [XS, C.yellow][i], width: 5, visible: false });
        });
        const tags = MS.map((m, i) => sp.label3d([-R2 / Math.hypot(1, m), (-m * R2) / Math.hypot(1, m), lineVal(m)], `m = ${m}`, { size: 30, color: [XS, C.yellow][i], anchor: 'right', offset: [-10, 0], backing: true, visible: false }));
        const dot = S.point(1.2, 0.6, { color: C.green, visible: false });
        const note = s.tex('\\text{tried paths agree} \\Rightarrow \\text{only a guess}', { ...L, x: 50, y: 520, size: 30, color: C.muted, visible: false });
        return { hero, row1, row1b, row2, dne, note, hero2, pol1, pol2, pol3, sp, S, rays, tags, dot };
      },
      steps: [
        {
          say: 'Try $\\frac{xy}{x^2 + y^2}${x y over x squared plus y squared}. Come in along the line of slope $m${m}: the $x^2${x squared} cancels and you get $\\frac{m}{1 + m^2}${m over one plus m squared}. Slope zero gives zero, slope one gives one half: different slopes, different limits.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write(), o.S.grow({ delay: 300 }));
            await o.row1.write({ duration: 1200 });
            await o.row1b.write({ duration: 700 });
            for (const i of [0, 1]) await s.all(o.rays[i].draw({ duration: 1000 }), o.tags[i].fadeIn({ delay: 600 }));
            await s.all(o.row2.write(), o.dne.slam({ delay: 500 }));
          },
        },
        {
          say: 'But be careful with the other direction. If every path you try agrees, that only makes you suspect the limit exists. There are infinitely many paths, and some functions agree on every line and still fail along a parabola.',
          do: async (s, o) => {
            await s.all(o.note.fadeIn(), ...o.tags.map((t) => t.fadeOut()), o.sp.orbit(50, 4500));
          },
        },
        {
          say: 'Polar coordinates can prove it. Here $\\frac{x^3}{x^2 + y^2}${x cubed over x squared plus y squared} becomes $r\\cos^3\\theta${r cosine cubed theta}. Whatever the angle, its size is at most $r${r}, so it is squeezed to zero as $r${r} shrinks.',
          do: async (s, o) => {
            await s.all(o.hero.fadeOut(), o.row1.fadeOut(), o.row1b.fadeOut(), o.row2.fadeOut(), o.dne.fadeOut(), o.note.fadeOut(), ...o.rays.map((r) => r.fadeOut()), ...o.tags.map((t) => t.fadeOut()));
            await s.all(o.hero2.write(), o.S.setFn(CUBE, { duration: 1600 }));
            await o.pol1.write({ duration: 1200 });
            await o.pol2.write();
            await o.dot.draw();
            await s.all(o.dot.slide([0.04, 0.02], { duration: 2000 }), o.pol3.write({ delay: 1000 }));
          },
        },
      ],
    },

    // 4
    {
      id: 'try-limit',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Is there a limit at the origin?',
      prompt: 'Find $\\displaystyle\\lim_{(x,y)\\to(0,0)}\\frac{3x^2}{x^2+y^2}$.',
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 520, height: 520, range: [-1.6, 1.6, -1.6, 1.6], labels: false, names: ['x', 'y'] });
        p.vector([-1.15, 0], { tail: [1.4, 0], color: XS, width: 6 });
        p.vector([0, -1.15], { tail: [0, 1.4], color: YS, width: 6 });
        p.label([0.9, 0], 'y = 0', { size: 46, color: XS, anchor: 'below' });
        p.label([0.12, 0.9], 'x = 0', { size: 46, color: YS, anchor: 'right' });
      },
      answer: { type: 'choice', value: 'dne' },
      choices: [
        { id: '0', label: '$0$', why: `Along the $y$-axis it's $${n(TRY_Y)}$, but along the $x$-axis it's $\\frac{3x^2}{x^2} = ${n(TRY_X)}$.` },
        { id: '3', label: '$3$', why: `Along the $x$-axis it's $${n(TRY_X)}$, but along the $y$-axis the numerator is $0$: the value is $${n(TRY_Y)}$.` },
        { id: 'dne', label: 'Does not exist', why: `Two paths, two values: $${n(TRY_X)}$ along the $x$-axis and $${n(TRY_Y)}$ along the $y$-axis.` },
      ],
      hint: 'Try both axes: set $y = 0$, then $x = 0$.',
      solution: [
        `Along the $x$-axis ($y = 0$): $f = \\frac{3x^2}{x^2} = ${n(TRY_X)}$ for every $x \\ne 0$.`,
        `Along the $y$-axis ($x = 0$): $f = \\frac{0}{y^2} = ${n(TRY_Y)}$.`,
        'Two paths into the origin give two different values, so the limit **does not exist**.',
      ],
    },

    // 5
    {
      id: 'partial-def',
      title: 'Freeze y, slice, take the slope',
      scene(s) {
        const { sp, S } = hillSpace(s, { x: 690, y: 290, size: 330 });
        S.show();
        const P0 = [...HA, H0];
        const yP = sp.slicePlane({ axis: 'y', value: HA[1], color: XS, visible: false });
        const yT = S.sliceCurve('y', HA[1], { color: XS, visible: false });
        const xP = sp.slicePlane({ axis: 'x', value: HA[0], color: YS, visible: false });
        const xT = S.sliceCurve('x', HA[0], { color: YS, visible: false });
        const dot = sp.point(P0, { color: C.ink, r: 8, visible: false });
        const tX = tangentSeg(sp, P0, [1, 0, HX], 2, { color: C.yellow, width: 6, visible: false });
        const tY = tangentSeg(sp, P0, [0, 1, HY], 1.1, { color: C.yellow, visible: false });
        const h0 = HS[0];
        /** The secant line through (a, b, f(a, b)) and (a + h, b, f(a + h, b)), drawn a little past both points. */
        const secEnds = (h) => {
          const m = secant(h);
          const e = 0.5;
          return [[HA[0] - e, HA[1], H0 - e * m], [HA[0] + h + e, HA[1], H0 + (h + e) * m]];
        };
        const sec = sp.segment(...secEnds(h0), { color: C.green, width: 4, visible: false });
        const secQ = S.point(HA[0] + h0, HA[1], { color: C.green, visible: false });
        const hero = s.tex(`f = ${HILL.tex}`, { ...L, x: 50, y: 72, size: 38, visible: false });
        const rowX = s.tex(`\\begin{aligned}&\\col{orange}{y = ${HA[1]}}:\\ z = ${n(HILL_YS)} - x^2\\\\ &f_x(${HA}) = ${n(HX)}\\end{aligned}`, { ...L, x: 50, y: 172, size: 30, visible: false });
        const rowY = s.tex(`\\begin{aligned}&\\col{teal}{x = ${HA[0]}}:\\ z = ${n(HILL_XS)} - 3y^2\\\\ &f_y(${HA}) = ${n(HY)}\\end{aligned}`, { ...L, x: 50, y: 292, size: 30, visible: false });
        const card = s.defCard({
          x: 265,
          y: 270,
          width: 440,
          size: 28,
          title: 'Partial derivative',
          tex: '\\begin{aligned}&f_x(a,b) = \\lim\\nolimits_{h\\to0} Q,\\\\ &Q = \\dfrac{f(a+h,\\,b)-f(a,b)}{h}\\end{aligned}',
          visible: false,
        });
        const slTex = (h) => `\\text{secant slope: } {${dec(secant(h))}}`;
        const sl = s.tex(slTex(h0), { ...L, x: 50, y: 440, size: 32, color: C.green, visible: false });
        return { sp, S, yP, yT, xP, xT, dot, tX, tY, sec, secEnds, secQ, hero, rowX, rowY, card, sl, slTex };
      },
      steps: [
        {
          say: 'Here is a hill, $f = 100 - x^2 - 3y^2${f equals a hundred minus x squared minus three y squared}. Hold $y${y} fixed at one. The plane $y = 1${y equals one} cuts the surface in a curve, and that curve is an ordinary graph: $z = 97 - x^2${z equals ninety-seven minus x squared}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write());
            await o.yP.fadeIn({ shift: [0, 0] });
            await s.all(o.yT.draw({ duration: 1200 }), o.dot.draw({ delay: 800 }));
          },
        },
        {
          say: 'Its slope at $x = 2${x equals two} is the partial derivative $f_x${f sub x}. Turn to look straight along the slice: the curve falls, and its tangent has slope minus four.',
          do: async (s, o) => {
            await s.all(o.sp.rotate(...ALONG_Y, { duration: 1400 }), o.S.setOpacity(0.25, { duration: 1400 }));
            await s.all(o.tX.draw({ duration: 900 }), o.rowX.write());
          },
        },
        {
          say: 'Hold $x${x} fixed instead and you get the other partial, $f_y${f sub y}: the slope of the slice $x = 2${x equals two}, in the y-direction. Here it is minus six.',
          do: async (s, o) => {
            await s.all(o.sp.rotate(...CAM, { duration: 1400 }), o.S.setOpacity(0.5, { duration: 1400 }), o.yP.fadeOut(), o.xP.fadeIn({ shift: [0, 0] }));
            await o.xT.draw({ duration: 1000 });
            await s.all(o.sp.rotate(...ALONG_X, { duration: 1400 }), o.S.setOpacity(0.25, { duration: 1400 }), o.yT.fadeOut(), o.tX.fadeOut());
            await s.all(o.tY.draw({ duration: 900 }), o.rowY.write());
          },
        },
        {
          say: 'Formally, $f_x${f sub x} is the one-variable derivative with $y${y} frozen: a limit of secant slopes along the slice. As $h${h} shrinks, the secant swings into the tangent, and its slope heads to minus four.',
          do: async (s, o) => {
            await s.all(o.xP.fadeOut(), o.xT.fadeOut(), o.tY.fadeOut(), o.rowX.fadeOut(), o.rowY.fadeOut(), o.yT.fadeIn(), o.tX.fadeIn(), o.sp.rotate(...ALONG_Y, { duration: 1400 }));
            await o.card.reveal();
            await s.all(o.sec.draw(), o.secQ.draw(), o.sl.fadeIn());
            for (const h of HS.slice(1)) {
              await s.all(o.sec.moveTo(o.secEnds(h), { duration: 900 }), o.secQ.slide([HA[0] + h, HA[1]], { duration: 900 }), o.sl.swap(o.slTex(h), { duration: 400 }));
            }
          },
        },
      ],
    },

    // 6
    {
      id: 'partial-compute',
      title: 'Computing partials',
      scene(s) {
        const pad = s.scratch({ x: 40, y: 45, w: 560, h: 510, title: 'freeze the others', visible: false });
        const card = s.defCard({
          kind: 'note',
          title: 'Rule',
          x: 785,
          y: 190,
          width: 270,
          body: 'For $f_x$: treat $y$ as a **constant** (a number like 7) and differentiate in $x$ as usual.',
          visible: false,
        });
        const lnRow = s.tex('\\frac{\\partial}{\\partial x}(x^2+y^2) = \\col{yellow}{2x}', { x: 785, y: 430, size: 30, visible: false });
        return { pad, card, lnRow };
      },
      steps: [
        {
          say: 'To compute $f_x${f sub x}, treat every other variable as a constant and differentiate as usual. In $x^2y + \\sin y${x squared y plus sine y}, the $y${y} is just a coefficient, and $\\sin y${sine y} is a constant, so its derivative is zero: $f_x = 2xy${f sub x equals two x y}.',
          do: async (s, o) => {
            await s.all(o.pad.reveal(), o.card.reveal());
            await o.pad.add(`f = x^2y + \\col{muted}{\\sin y}`, { tex: true });
            await o.pad.add('f_x = 2xy + \\col{muted}{0}', { color: 'blue', tex: true });
          },
        },
        {
          say: 'For $f_y${f sub y}, freeze x instead: $x^2${x squared} is now the coefficient, and $f_y = x^2 + \\cos y${f sub y equals x squared plus cosine y}.',
          do: async (s, o) => {
            await o.pad.add('f_y = x^2 + \\cos y', { color: 'blue', tex: true });
          },
        },
        {
          say: 'The chain rule works exactly the same; only the inner derivative changes. For $\\sin(xy)${sine of x y}, the inside differentiates to $y${y} in x, and to $x${x} in y.',
          do: async (s, o) => {
            await o.pad.add('f = \\sin(xy)', { tex: true });
            await o.pad.add('f_x = \\col{yellow}{y}\\cos(xy),\\quad f_y = \\col{yellow}{x}\\cos(xy)', { color: 'blue', tex: true });
          },
        },
        {
          say: 'In $\\ln(x^2 + y^2)${the log of x squared plus y squared}, the inner derivative with respect to $x${x} is two x and nothing else. At $(1, 2)${one, two}, $f_x${f sub x} is two fifths.',
          do: async (s, o) => {
            await o.pad.add(`f = ${LOG.tex}`, { tex: true });
            await o.pad.add(dfrac(`f_x = \\frac{\\col{yellow}{2x}}{x^2+y^2},\\quad f_x(${LOG_AT}) = \\col{green}{${n(LOG_X_AT)}}`), { color: 'blue', tex: true });
            await o.lnRow.fadeIn();
          },
        },
      ],
    },

    // 7
    {
      id: 'fill-partials',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Your turn: both partials, then one value.',
      prompt: `For $f(x,y) = ${F7.tex}$, fill in the partial derivatives (typed like \`3x^2y\`) and the value $f_x(${F7_AT})$.`,
      lines: [
        ['f_x =', { id: 'fx', answer: { type: 'expr', value: F7X, vars: XY }, hint: 'Hold $y$ constant: $y^2$ is a coefficient and $y$ alone is a constant.' }],
        ['f_y =', { id: 'fy', answer: { type: 'expr', value: F7Y, vars: XY }, hint: 'Hold $x$ constant: $-4x$ is a constant, so it disappears.' }],
        [`f_x(${F7_AT}) =`, { id: 'v', answer: { type: 'number', value: ratText(F7X_AT) }, hint: `Substitute $x = ${F7_AT[0]}$, $y = ${F7_AT[1]}$ into your $f_x$.` }],
      ],
      solution: [
        `Hold $y$ constant: $f_x = ${fn(F7X).tex}$ (the $y$ term is a constant, its derivative is $0$).`,
        `Hold $x$ constant: $f_y = ${fn(F7Y).tex}$ (now $-4x$ is the constant).`,
        `At $(${F7_AT})$: $f_x = 3\\cdot ${F7_AT[0] ** 2}\\cdot ${F7_AT[1] ** 2} - 4 = ${n(F7X_AT)}$.`,
      ],
    },

    // 8
    {
      id: 'second-partials',
      title: 'Second partials and Clairaut',
      scene(s) {
        const node = (tex, x, y, size = 30) => s.tex(tex, { x, y, size, visible: false });
        const root = node('f = x^3y^2 + e^{xy}', 480, 55, 34);
        const fx = node(`f_x = 3x^2y^2 + y\\,e^{xy}`, 240, 160);
        const fy = node(`f_y = 2x^3y + x\\,e^{xy}`, 720, 160);
        const fxx = node('f_{xx} = 6xy^2 + y^2e^{xy}', 185, 275, 28);
        const fyy = node('f_{yy} = 2x^3 + x^2e^{xy}', 775, 275, 28);
        // The mixed pair is staggered so the arrow from f_y can pass right of f_xy on its way to f_yx's right end.
        const fxy = node('f_{xy} = 6x^2y + e^{xy} + xy\\,e^{xy}', 450, 385, 28);
        const fyx = node('f_{yx} = 6x^2y + e^{xy} + xy\\,e^{xy}', 510, 470, 28);
        /**
         * An arrow from a's bottom (at fraction `from` of its width) to b's top (at fraction `toAt`) or to b's right side.
         * The ∂ tag sits 30 px off the line at fraction `at` of the way, on the left of the direction of travel
         * (`side: 1`) or its right (`side: -1`).
         */
        const edge = (a, b, color, label, { from = 0.5, to = 'top', toAt = 0.5, at = 0.5, side = 1 } = {}) => {
          const A = a.box();
          const B = b.box();
          const x1 = A.x + A.w * from;
          const y1 = A.y + A.h + 4;
          const [x2, y2] = to === 'right' ? [B.x + B.w + 22, B.y + B.h / 2] : [B.x + B.w * toAt, B.y - 4];
          const line = s.arrow(x1, y1, x2, y2, { color, width: 3, head: 12, visible: false });
          const len = Math.hypot(x2 - x1, y2 - y1);
          const nx = (side * (y1 - y2)) / len;
          const ny = (side * (x2 - x1)) / len;
          const tag = s.tex(label, { x: x1 + (x2 - x1) * at + 30 * nx, y: y1 + (y2 - y1) * at + 30 * ny, size: 30, color, visible: false });
          return { line, tag };
        };
        const edges = {
          x: edge(root, fx, XS, '\\partial_x', { from: 0.3 }),
          y: edge(root, fy, YS, '\\partial_y', { from: 0.7, toAt: 0.3, side: -1 }),
          xx: edge(fx, fxx, XS, '\\partial_x', { from: 0.2 }),
          xy: edge(fx, fxy, YS, '\\partial_y', { from: 0.9, toAt: 0.25, side: -1 }),
          yx: edge(fy, fyx, XS, '\\partial_x', { from: 0, to: 'right', at: 0.65, side: -1 }),
          yy: edge(fy, fyy, YS, '\\partial_y', { from: 0.8, side: -1 }),
        };
        const card = s.text('Clairaut: equal when continuous', { x: 480, y: 545, size: 30, color: C.green, visible: false });
        return { root, fx, fy, fxx, fyy, fxy, fyx, edges, card };
      },
      steps: [
        {
          say: 'A partial derivative is a function again, so you can differentiate it again. Two first partials, and each one has two partials of its own: four second partials.',
          do: async (s, o) => {
            const E = o.edges;
            await o.root.write();
            await s.all(E.x.line.draw(), E.x.tag.fadeIn(), E.y.line.draw(), E.y.tag.fadeIn());
            await s.all(o.fx.write(), o.fy.write());
            await s.all(E.xx.line.draw(), E.xx.tag.fadeIn(), E.yy.line.draw(), E.yy.tag.fadeIn());
            await s.all(o.fxx.write(), o.fyy.write());
          },
        },
        {
          say: 'The mixed one $f_{xy}${f sub x y} means x first, then y: read the subscript left to right. And $f_{yx}${f sub y x} is y first, then x.',
          do: async (s, o) => {
            const E = o.edges;
            await s.all(E.xy.line.draw(), E.xy.tag.fadeIn());
            await o.fxy.write({ duration: 1200 });
            await s.all(E.yx.line.draw(), E.yx.tag.fadeIn());
            await o.fyx.write({ duration: 1200 });
          },
        },
        {
          say: "Look: the two mixed partials agree. That's no accident. Clairaut's theorem says they're always equal when they're continuous, which covers every function you'll meet in practice.",
          do: async (s, o) => {
            await s.all(o.fxy.recolor(C.green), o.fyx.recolor(C.green));
            await o.card.fadeIn();
          },
        },
      ],
    },

    // 9
    {
      id: 'contour-signs',
      title: 'Reading partials from a contour map',
      scene(s) {
        const p = s.plane({ x: 660, y: 300, width: 470, range: [-2.4, 2.4, -2.4, 2.4], labels: false, names: ['x', 'y'], visible: false });
        const map = p.contours(SAD, SAD_LEVELS, { labels: true, visible: false });
        const keys = Object.keys(SAD_PTS);
        const dots = Object.fromEntries(keys.map((k) => [k, p.point(SAD_PTS[k], { color: C.ink, r: 8, visible: false })]));
        const tags = Object.fromEntries(keys.map((k) => [k, p.label(SAD_PTS[k], k, { size: 34, anchor: k === 'D' ? 'below right' : 'below left', visible: false })]));
        const east = Object.fromEntries(keys.map((k) => [k, p.vector([0.6, 0], { tail: SAD_PTS[k], color: XS, width: 5, visible: false })]));
        const north = Object.fromEntries(keys.map((k) => [k, p.vector([0, 0.6], { tail: SAD_PTS[k], color: YS, width: 5, visible: false })]));
        const hero = s.tex(`f = ${SAD.tex}`, { ...L, x: 50, y: 80, size: 38, visible: false });
        const rows = Object.fromEntries(
          keys.map((k, i) => [
            k,
            {
              name: s.tex(`${k}:`, { ...L, x: 50, y: 175 + 75 * i, size: 32, visible: false }),
              fx: s.tex(`\\col{orange}{f_x ${sgn(SAD_D[k][0])}}`, { ...L, x: 130, y: 175 + 75 * i, size: 32, visible: false }),
              fy: s.tex(`\\col{teal}{f_y ${sgn(SAD_D[k][1])}}`, { ...L, x: 300, y: 175 + 75 * i, size: 32, visible: false }),
            },
          ]),
        );
        return { p, map, dots, tags, east, north, hero, rows, keys };
      },
      steps: [
        {
          say: '$f_x${f sub x} asks: walking east, do the labels go up or down? At points A and D, walking east climbs to higher labels, so $f_x${f sub x} is positive. At C it drops: negative.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.hero.write());
            await o.map.draw();
            await s.all(...o.keys.map((k) => o.dots[k].draw()), ...o.keys.map((k) => o.tags[k].draw()), ...o.keys.map((k) => o.rows[k].name.fadeIn()));
            for (const k of ['A', 'D', 'C']) await s.all(o.east[k].grow(), o.rows[k].fx.fadeIn());
          },
        },
        {
          say: 'At B the contour is horizontal. Walking east keeps you on the same level curve, so for an instant the height does not change: $f_x = 0${f sub x equals zero}.',
          do: async (s, o) => {
            await o.map.highlight(SAD(...SAD_PTS.B));
            await s.all(o.east.B.grow(), o.rows.B.fx.fadeIn());
            await s.ring(o.rows.B.fx, { color: 'yellow' });
          },
        },
        {
          say: 'The same for $f_y${f sub y}, walking north. Where the contour is vertical, like at A, walking north follows it: $f_y = 0${f sub y equals zero}.',
          do: async (s, o) => {
            await o.map.unhighlight();
            for (const k of o.keys) await s.all(o.north[k].grow({ duration: 500 }), o.rows[k].fy.fadeIn());
            await o.map.highlight(SAD(...SAD_PTS.A));
            await s.ring(o.rows.A.fy, { color: 'yellow' });
          },
        },
      ],
    },

    // 10
    {
      id: 'try-contour',
      kind: 'try',
      title: 'Your turn',
      say: 'Read this map. Where is the partial in x equal to zero?',
      prompt: `The contour map of $f(x,y) = ${BOWL.tex}$ is drawn with levels ${BOWL_LEVELS.join(', ')}. Select **all** the points where $f_x = 0$.`,
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 540, height: 540, range: [-3.3, 3.3, -3.3, 3.3], labels: false, names: ['x', 'y'] });
        const map = p.contours(BOWL, BOWL_LEVELS, { width: 4 });
        for (const c of BOWL_LEVELS) p.label(TC_LABEL_AT(c), String(c), { size: 44, color: map.level(c).color, anchor: [0.5, 0.5] });
        const anchors = { P: 'below right', Q: 'above left', R: 'below left', S: 'above right' };
        for (const [k, pt] of Object.entries(TC_PTS)) {
          p.point(pt, { color: C.ink, r: 12 });
          p.label(pt, k, { size: 48, anchor: anchors[k] });
        }
      },
      answer: { type: 'multi', value: TC_ANSWER },
      choices: Object.keys(TC_PTS).map((k) => ({
        id: k,
        label: `$${k} = ${TC_PTS_TEX[k]}$`,
        why: {
          P: `At $(2,0)$ the circle is vertical: walking east crosses levels, so $f_x = ${n(TC_FX.P)}$. (There $f_y = 0$.)`,
          Q: 'Right: at the top of the circle it is horizontal, so walking east stays on the level: $f_x = 0$.',
          R: `At $(-2,0)$ the circle is vertical too: walking east goes **down** the levels, $f_x = ${n(TC_FX.R)}$.`,
          S: 'At $(\\sqrt2, \\sqrt2)$ the circle is slanted: walking east climbs, $f_x = 2\\sqrt2$.',
        }[k],
      })),
      hint: 'At which points is the circle horizontal (so walking east stays on it)?',
      solution: [
        '$f_x = 0$ where walking east keeps you on the same level curve: where the contour is horizontal.',
        'The circles are horizontal only at their tops and bottoms, on the $y$-axis. Of the four points that is **Q** $= (0, 2)$ only.',
        'Check with the formula: $f_x = 2x$, which is zero exactly when $x = 0$.',
      ],
    },

    // 11
    {
      id: 'mistake-constant',
      title: 'The trap: the frozen variable',
      scene(s) {
        const q = s.tex('\\frac{\\partial}{\\partial x}\\ln(x^2+y^2)', { ...L, x: 50, y: 90, size: 40, visible: false });
        const bad = s.tex(`= \\frac{2x + \\col{yellow}{2y}}{x^2+y^2}\\ \\to\\ ${n(LOG_WRONG_AT)}`, { ...L, x: 50, y: 215, size: 38, visible: false });
        const good = s.tex(`= \\frac{2x}{x^2+y^2}\\ \\to\\ \\col{green}{${n(LOG_X_AT)}}`, { ...L, x: 50, y: 335, size: 38, visible: false });
        const note = s.tex('y^2 \\text{ is a constant, like } 7', { ...L, x: 50, y: 430, size: 32, color: C.muted, visible: false });
        const at = s.tex(`\\text{at } (${LOG_AT})`, { ...L, x: 50, y: 500, size: 30, color: C.muted, visible: false });
        const ax = s.axes({ x: 700, y: 320, width: 400, height: 340, range: [-1, 3, 0, 3.2], names: ['x', 'z'], labels: false, visible: false });
        const slice = (x) => LOG(x, LOG_AT[1]);
        const g = ax.graph(slice, { domain: [-1, 3], color: XS, visible: false });
        g.name = s.tex(`\\col{orange}{y = ${LOG_AT[1]}:\\ z = \\ln(x^2 + ${LOG_AT[1] ** 2})}`, { x: 700, y: 95, size: 32, visible: false });
        const tan = g.tangent(LOG_AT[0], { length: 2.6, color: C.green, visible: false });
        const x0 = LOG_AT[0];
        const y0 = slice(x0);
        const wrong = ax.graph((x) => y0 + LOG_WRONG_AT * (x - x0), { domain: [x0 - 0.9, x0 + 0.9], color: C.yellow, width: 4, dash: true, visible: false });
        return { q, bad, good, note, at, ax, g, tan, wrong };
      },
      steps: [
        {
          say: "Here's the trap: differentiating the $y^2${y squared} when $y${y} is frozen. That gives an extra two y on top, and at $(1, 2)${one, two} a slope of six fifths. Draw that line on the slice: it isn't tangent to anything.",
          do: async (s, o) => {
            await s.all(o.q.write(), o.at.fadeIn(), o.ax.draw({ duration: 700 }));
            await s.all(o.g.draw({ duration: 900 }), o.g.name.fadeIn());
            await o.bad.write({ duration: 1200 });
            await o.wrong.draw({ duration: 900 });
            await s.strike(o.bad, { color: 'red' });
          },
        },
        {
          say: 'With respect to $x${x}, $y^2${y squared} is a constant, just like seven, and its derivative is zero. The right slope is two fifths, and that line touches the slice.',
          do: async (s, o) => {
            await o.good.write({ duration: 1100 });
            await s.all(o.note.fadeIn(), o.tan.draw());
          },
        },
      ],
    },

    // 12
    {
      id: 'wo-partials',
      kind: 'workout',
      title: 'Work it out',
      say: 'Two partials at a point, on paper. Then type the pair.',
      prompt: WO_FIXED.prompt,
      answer: WO_FIXED.answer,
      hints: WO_FIXED.hints,
      solution: WO_FIXED.solution,
      generate(rand) {
        const T = rand.pick(WO_TEMPLATES);
        const made = { ...T.make(rand), name: T.name };
        const ok = T.points.filter((q) => Number.isFinite(made.f(...q)) && Number.isFinite(made.fx(...q)));
        const p = rand.pick(ok);
        const it = woItem(made, p);
        return { prompt: it.prompt, answer: it.answer, hints: it.hints, solution: it.solution };
      },
    },

    // 13
    {
      id: 'cp-partial',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: what does a partial derivative measure, and what does it miss?',
      prompt: "What does $f_x(a,b)$ mean geometrically, and why isn't it the whole story about the slope of the surface at $(a,b)$?",
      points: [
        'It is the slope of the slice $y = b$ (the curve $z = f(x, b)$) at $x = a$.',
        'It is the rate of change of $f$ walking in the $x$-direction only, with $y$ frozen.',
        'A surface has a slope in every direction at a point, not just two.',
        '$f_x$ and $f_y$ are two of those slopes; the others (directional derivatives) come later.',
      ],
    },

    // 14
    {
      id: 'summary-partials',
      title: 'What you have now',
      scene(s) {
        const p = s.plane({ x: 175, y: 255, width: 250, height: 250, range: [-1.5, 1.5, -1.5, 1.5], labels: false, visible: false });
        const a = p.parametric((t) => [R2 - t, 0], { t: [0, R2 - 0.05], color: XS, width: 5, arrows: 1, visible: false });
        const b = p.parametric((t) => [0, R2 - t], { t: [0, R2 - 0.05], color: YS, width: 5, arrows: 1, visible: false });
        const { sp, S } = hillSpace(s, { x: 480, y: 240, size: 230 });
        const yT = S.sliceCurve('y', HA[1], { color: XS, width: 4, visible: false });
        const tX = tangentSeg(sp, [...HA, H0], [1, 0, HX], 1.6, { color: C.yellow, visible: false });
        const q = s.plane({ x: 785, y: 255, width: 250, height: 250, range: [-2.4, 2.4, -2.4, 2.4], labels: false, visible: false });
        const map = q.contours(SAD, SAD_LEVELS, { visible: false });
        const e = q.vector([0.8, 0], { tail: SAD_PTS.A, color: XS, width: 5, visible: false });
        const caps = [
          ['limits along paths', 175],
          ['slopes of slices', 480],
          ['signs from contours', 785],
        ].map(([t, x]) => s.text(t, { x, y: 465, size: 30, visible: false }));
        const next = s.text('Next: the tangent plane', { x: 480, y: 535, size: 32, color: C.muted, visible: false });
        return { p, a, b, sp, S, yT, tX, q, map, e, caps, next };
      },
      steps: [
        {
          say: 'Limits of continuous functions: substitute. And two paths with different values prove a limit does not exist.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 600 }), o.caps[0].fadeIn());
            await s.all(o.a.draw(), o.b.draw());
          },
        },
        {
          say: 'Partial derivatives are slopes of slices: freeze one variable, differentiate in the other.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.S.grow(), o.caps[1].fadeIn());
            await o.yT.draw({ duration: 800 });
            await o.tX.draw({ duration: 700 });
          },
        },
        {
          say: "Second partials, with Clairaut's theorem for the mixed ones, and reading signs off a contour map. Next: put the two slopes together into a tangent plane.",
          do: async (s, o) => {
            await s.all(o.q.draw({ duration: 600 }), o.caps[2].fadeIn());
            await o.map.draw();
            await o.e.grow();
            await s.all(o.next.fadeIn(), o.sp.orbit(40, 3500));
          },
        },
      ],
    },
  ],
};
