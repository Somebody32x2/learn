/**
 * Lecture 23 · Double and triple integrals over rectangles (Workbook 4.1). Design: calc3/PLAN.md § 23.
 * Every value on stage and every answer key is computed below with core/calc.js (integrate, integrate2, integrate3)
 * and exact fractions (core/frac.js), and checked against the closed forms the narration speaks; a mismatch throws
 * when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { F } from '../../lectern/src/core/frac.js';
import { integrate, integrate2, integrate3, texNum } from '../../lectern/src/core/calc.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';

// ---------------------------------------------------------------- checks

const close = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
function assert(ok, what) {
  if (!ok) throw new Error(`double-rect: ${what}`);
}
/** Throws unless the two functions agree at the sample points (a closed form against a computed integral). */
function agree(f, g, pts, what) {
  for (const x of pts) assert(close(f(x), g(x)), `${what} disagrees at ${x}: ${f(x)} vs ${g(x)}`);
}
/** An exact answer string (what a learner types), checked against the computed value. */
function keyed(text, value, what) {
  const v = compile(text)();
  assert(close(v, value), `${what}: ${text} = ${v}, computed ${value}`);
  return text;
}
/** A function from its typed form: callable positionally, with `.text` and `.tex` (as expr.js reads it). */
function fn(text, vars = ['x', 'y']) {
  const f = compile(text, vars);
  const g = (...a) => f(...a);
  g.text = text;
  g.tex = toTex(parse(text, { vars }));
  return g;
}
const PTS = [0.13, 0.37, 0.5, 0.71, 0.94, 1.6];
/** A decimal for a running readout (Riemann sums): trailing zeros dropped. */
const dec = (x, d = 3) => String(+x.toFixed(d));
/** Inline TeX (scratch lines render in text style) with full-size fractions. */
const dfrac = (tex) => tex.replaceAll('\\frac', '\\dfrac');
/** Midpoint Riemann sum of f over the rectangle [x0, x1] × [y0, y1] with an n × n grid. */
function midSum(f, [x0, x1, y0, y1], n) {
  const dx = (x1 - x0) / n, dy = (y1 - y0) / n;
  let s = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) s += f(x0 + (i + 0.5) * dx, y0 + (j + 0.5) * dy) * dx * dy;
  return s;
}

const CAM = [-35, 20];

// ---------------------------------------------------------------- data

/** Beats 1, 2, 12: f = x² + y² over [0, 2]². */
const BOWL = fn('x^2 + y^2');
const SQ = [0, 2, 0, 2];
const COL_N = [2, 4, 16];
const COL_SUM = COL_N.map((n) => midSum(BOWL, SQ, n));
assert(close(COL_SUM[0], 10) && close(COL_SUM[1], 10.5), 'column sums 10 and 10.5');
const VOL = integrate2(BOWL, 0, 2, 0, 2);
keyed('32/3', VOL, 'volume under x^2 + y^2');
/** The 2 × 2 sum by hand: ΔA and the heights above the four centers. */
const COL2_DA = ((SQ[1] - SQ[0]) / 2) * ((SQ[3] - SQ[2]) / 2); // 1
const COL2_F = [];
for (const i of [0, 1]) for (const j of [0, 1]) COL2_F.push(BOWL(SQ[0] + (i + 0.5) * (SQ[1] - SQ[0]) / 2, SQ[2] + (j + 0.5) * (SQ[3] - SQ[2]) / 2));
assert(close(COL2_F.reduce((a, b) => a + b, 0) * COL2_DA, COL_SUM[0]), '2 x 2 sum by hand');
/** The slice area A(x) = ∫_0^2 f(x, y) dy and its closed form 2x² + 8/3. */
const AREA = (x) => integrate((y) => BOWL(x, y), 0, 2);
const A_K = integrate((y) => y * y, 0, 2); // 8/3
agree(AREA, (x) => 2 * x * x + A_K, PTS, 'slice area A(x)');
assert(close(integrate(AREA, 0, 2), VOL), 'integral of A(x) is the volume');
assert(close(integrate((y) => integrate((x) => BOWL(x, y), 0, 2), 0, 2), VOL), 'Fubini, other order');
// ∫_0^2 (2x² + 8/3) dx = [2x³/3 + (8/3) x]_0^2 = 16/3 + 16/3
assert(close((2 * 2 ** 3) / 3 + A_K * 2, VOL), 'outer antiderivative of A(x)');

/** Beats 3, 6: x²y on [0, 2] × [1, 3], both orders. */
const X2Y = fn('x^2 y');
const IT = { x: [0, 2], y: [1, 3] };
const IT_V = integrate2(X2Y, ...IT.x, ...IT.y);
keyed('32/3', IT_V, 'iterated example');
const IT_INNER_X = integrate((x) => x * x, ...IT.x); // 8/3: ∫ x² y dx = (8/3) y
const IT_INNER_Y = integrate((y) => y, ...IT.y); // 4:   ∫ x² y dy = 4x²
agree((y) => integrate((x) => X2Y(x, y), ...IT.x), (y) => IT_INNER_X * y, PTS, 'inner dx');
agree((x) => integrate((y) => X2Y(x, y), ...IT.y), (x) => IT_INNER_Y * x * x, PTS, 'inner dy');
assert(close(integrate((x) => IT_INNER_Y * x * x, ...IT.x), IT_V), 'outer dx');
const IT_AREA = (IT.x[1] - IT.x[0]) * (IT.y[1] - IT.y[0]); // 4
const IT_AVG = IT_V / IT_AREA;
keyed('8/3', IT_AVG, 'average value');

/** Beats 4, 9: ∫_0^1 ∫_4^5 xy dy dx. */
const TRY = { x: [0, 1], y: [4, 5] };
const TRY_V = integrate2((x, y) => x * y, ...TRY.x, ...TRY.y);
keyed('9/4', TRY_V, 'try-iterated');
const TRY_K = (TRY.y[1] ** 2 - TRY.y[0] ** 2) / 2; // 9/2: the inner integral is (9/2) x
agree((x) => integrate((y) => x * y, ...TRY.y), (x) => TRY_K * x, PTS, 'try inner');
/** The trap: integrating x instead of y inside, [x²y/2]_4^5 = x²/2, then ∫_0^1 x²/2 dx. */
const WRONG_K = TRY.y[1] - TRY.y[0]; // 1
const WRONG_V = integrate((x) => (x * x * WRONG_K) / 2, ...TRY.x);
keyed('1/6', WRONG_V, 'the wrong-variable answer');

/** Beat 5: x sin(xy) over [0, π] × [1, 2]: signed volume 0. */
const SIGNED = fn('x sin(x y)');
const SG = { x: [0, Math.PI], y: [1, 2] };
agree((x) => integrate((y) => SIGNED(x, y), ...SG.y), (x) => Math.cos(x) - Math.cos(2 * x), PTS, 'inner of x sin(xy)');
const SG_V = integrate2(SIGNED, ...SG.x, ...SG.y);
assert(Math.abs(SG_V) < 1e-7, 'signed integral is 0');
const SG_POS = integrate2((x, y) => Math.max(0, SIGNED(x, y)), ...SG.x, ...SG.y, { tol: 1e-6 });
const SG_NEG = integrate2((x, y) => Math.max(0, -SIGNED(x, y)), ...SG.x, ...SG.y, { tol: 1e-6 });
assert(close(SG_POS, SG_NEG, 1e-4), 'positive and negative parts cancel');

/** Beat 7: x e^{xy} on [0, 1]²; the dy-first route. */
const XEXY = fn('x e^(x y)');
agree((x) => integrate((y) => XEXY(x, y), 0, 1), (x) => Math.exp(x) - 1, PTS, 'inner dy of x e^(xy)');
const OC_V = integrate2(XEXY, 0, 1, 0, 1);
keyed('e - 2', OC_V, 'order-choice');

/** Beat 8: xyz² on [0, 1] × [0, 2] × [0, 3]. */
const BOX = [[0, 1], [0, 2], [0, 3]];
const DENS = (x, y, z) => x * y * z * z;
const BOX_V = integrate3(DENS, ...BOX[0], ...BOX[1], ...BOX[2]);
const BOX_F = [integrate((x) => x, ...BOX[0]), integrate((y) => y, ...BOX[1]), integrate((z) => z * z, ...BOX[2])];
assert(close(BOX_V, BOX_F[0] * BOX_F[1] * BOX_F[2], 1e-6) && close(BOX_V, 9, 1e-6), 'box integral factors to 9');
// Inside out: ∫_0^1 xyz² dx = (1/2) yz², then ∫_0^2 (1/2) yz² dy = z², then ∫_0^3 z² dz = 9.
assert(close(BOX_F[0], 0.5) && close(BOX_F[0] * BOX_F[1], 1) && close(BOX_F[2], 9), 'box integral inside out');
/** The 2 × 2 × 3 grid of little boxes, each coloured by f at its centre. */
const CELLS = [];
{
  const n = [2, 2, 3];
  const d = BOX.map(([a, b], i) => (b - a) / n[i]);
  for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) {
    const lo = [i * d[0], j * d[1], k * d[2]];
    const c = lo.map((v, m) => v + d[m] / 2);
    CELLS.push({ lo, hi: lo.map((v, m) => v + d[m]), f: DENS(...c), dV: d[0] * d[1] * d[2] });
  }
}
const CELL_SUM = CELLS.reduce((s, c) => s + c.f * c.dV, 0);
const CELL_MAX = Math.max(...CELLS.map((c) => c.f));
const RAMP = [C.blue, C.teal, C.green, C.yellow, C.orange];
const cellColor = (f) => RAMP[Math.min(RAMP.length - 1, Math.floor(Math.sqrt(f / CELL_MAX) * RAMP.length))];

// ---------------------------------------------------------------- workout: monomials on rectangles

const pow = (q, k) => {
  let r = F(1);
  for (let i = 0; i < k; i++) r = r.mul(q);
  return r;
};
/** ∫_a^b t^k dt as an exact Frac. */
const monoInt = (k, a, b) => pow(F(b), k + 1).sub(pow(F(a), k + 1)).div(k + 1);
const mono = (v, k) => (k === 0 ? '' : k === 1 ? v : `${v}^{${k}}`);
const monoText = (v, k) => (k === 0 ? '1' : k === 1 ? v : `${v}^${k}`);
const frTex = (q) => q.tex();

/** A number inside TeX arithmetic: negatives in parentheses. */
const par = (n) => (n < 0 ? `(${n})` : `${n}`);
const parQ = (q) => (q.sign() < 0 ? `\\left(${q.tex()}\\right)` : q.tex());
/** q times a TeX factor, dropping a factor of 1. */
const times = (q, m) => (q.eq(1) ? m : `${q.tex()}\\cdot ${m}`);
const coefTex = (q, m) => (!m ? q.tex() : q.eq(1) ? m : q.eq(-1) ? `-${m}` : `${q.tex()}\\,${m}`);

function rectItem({ a, b, x0, x1, y0, y1 }) {
  const X = monoInt(a, x0, x1), Y = monoInt(b, y0, y1), V = X.mul(Y);
  const num = integrate2((x, y) => x ** a * y ** b, x0, x1, y0, y1);
  assert(close(Number(V.n) / Number(V.d), num), `wo-rect ${a} ${b}`);
  const f = `${mono('x', a)}${mono('y', b)}` || '1';
  const xm = mono('x', a), ym = mono('y', b);
  const R = `[${x0}, ${x1}]\\times[${y0}, ${y1}]`;
  const xi = `\\int_{${x0}}^{${x1}} ${xm || '1'}\\,dx`;
  const yi = `\\int_{${y0}}^{${y1}} ${ym || '1'}\\,dy`;
  const xa = `\\Big[\\frac{x^{${a + 1}}}{${a + 1}}\\Big]_{${x0}}^{${x1}}`;
  const ya = `\\Big[\\frac{y^{${b + 1}}}{${b + 1}}\\Big]_{${y0}}^{${y1}}`;
  const xe = `\\frac{${par(x1)}^{${a + 1}} - ${par(x0)}^{${a + 1}}}{${a + 1}}`;
  const ye = `\\frac{${par(y1)}^{${b + 1}} - ${par(y0)}^{${b + 1}}}{${b + 1}}`;
  return {
    prompt: `Evaluate $\\iint_R ${f}\\,dA$ over $R = ${R}$ (that is, $${x0} \\le x \\le ${x1}$ and $${y0} \\le y \\le ${y1}$). Give the exact value (a fraction is fine).`,
    answer: { type: 'number', value: V.toString() },
    hints: [
      `The rectangle has constant limits and the integrand is a function of $x$ times a function of $y$, so the integral factors: $\\left(${xi}\\right)\\left(${yi}\\right)$.`,
      `$${xi} = ${xa} = ${xe} = ${frTex(X)}$. Now the $y$ integral.`,
    ],
    solution: [
      `Set up: $R = ${R}$ means $${x0} \\le x \\le ${x1}$ and $${y0} \\le y \\le ${y1}$. The limits are constants, so either order works; take $y$ inside: $$\\iint_R ${f}\\,dA = \\int_{${x0}}^{${x1}}\\!\\int_{${y0}}^{${y1}} ${f}\\,dy\\,dx.$$`,
      `Inner integral, in $y$ with $x$ held constant: $$\\int_{${y0}}^{${y1}} ${f}\\,dy = ${xm}${ya} = ${xm}\\cdot ${ye} = ${coefTex(Y, xm)}.$$`,
      `Outer integral: $$\\int_{${x0}}^{${x1}} ${coefTex(Y, xm)}\\,dx = ${coefTex(Y, xa)} = ${times(Y, xe)} = ${times(Y, parQ(X))} = ${frTex(V)}.$$`,
      `Check: the integral factors on a rectangle, $\\left(${xi}\\right)\\left(${yi}\\right) = ${frTex(X)}\\cdot${parQ(Y)} = ${frTex(V)}$.`,
    ],
  };
}
const WO_RECT = rectItem({ a: 2, b: 1, x0: -1, x1: 4, y0: 1, y1: 3 });
assert(WO_RECT.answer.value === '260/3', 'wo-rect is PLAN\'s 260/3');

// ---------------------------------------------------------------- scene helpers

const L = { x: 48, anchor: [0, 0.5] };
const bowlSpace = (s, o = {}) => s.space3d({ x: 712, y: 300, size: 280, range: [[0, 2.2], [0, 2.2], [0, 8.4]], aspect: 'cube', ticks: 1, floor: true, ...o });

// ---------------------------------------------------------------- the lecture

export default {
  id: 'double-rect',
  title: 'Double and triple integrals over rectangles',
  goals: [
    '$\\iint_R f\\,dA$ as a limit of Riemann sums of columns: the volume under a positive surface, signed volume in general, and the average value $\\frac{1}{\\text{Area}(R)}\\iint_R f\\,dA$',
    'Iterated integrals: integrate the inside variable holding the outside one constant; Fubini on rectangles (either order)',
    'Triple integrals over boxes',
  ],
  beats: [
    // 1
    {
      id: 'columns',
      title: 'Volume as a sum of columns',
      scene(s) {
        const sp = bowlSpace(s, { visible: false });
        const S = sp.surface(BOWL, { domain: SQ, colorBy: 'height', opacity: 0.35, mesh: 6, visible: false });
        const base = sp.region(SQ, { color: C.blue, opacity: 0.25, visible: false });
        const cols = sp.columns(BOWL, { domain: SQ, n: COL_N[0], sample: 'center', colorBy: 'height', gap: 0.02, visible: false });
        const f = s.tex(`f(x, y) = ${BOWL.tex}`, { ...L, y: 80, size: 38, visible: false });
        const R = s.tex('R = [0, 2]\\times[0, 2]', { ...L, y: 140, size: 34, visible: false });
        const Rn = s.tex('0\\le x\\le 2,\\ \\ 0\\le y\\le 2', { ...L, y: 184, size: 28, color: C.muted, visible: false });
        const rows = COL_N.map((n, i) => s.tex(`${n}\\times ${n}:\\ \\ \\textstyle\\sum f\\,\\Delta A ${i === 0 ? '' : `${i < 2 ? '=' : '\\approx'} ${dec(COL_SUM[i])}`}`, { ...L, y: [228, 380, 430][i], size: 30, visible: false }));
        const by2 = s.tex(`= \\left(${COL2_F.map(texNum).join(' + ')}\\right)\\cdot ${texNum(COL2_DA)} = ${dec(COL_SUM[0])}`, { ...L, y: 298, size: 30, visible: false });
        const lim = s.tex(`\\iint_R f\\,dA = \\col{green}{${texNum(VOL)}} \\approx ${dec(VOL)}`, { ...L, y: 250, size: 34, visible: false });
        const card = s.defCard({ kind: 'definition', title: 'Double integral', x: 270, y: 450, width: 460, size: 28, body: '${\\iint_R f\\,dA = \\lim \\textstyle\\sum f(P_{ij})\\,\\Delta A}$ as the squares shrink, with $P_{ij}$ any point of square $ij$.', visible: false });
        return { sp, S, base, cols, f, R, Rn, rows, by2, lim, card };
      },
      steps: [
        {
          say: 'Here\'s the surface $z = x^2 + y^2${z equals x squared plus y squared} over the square from zero to two in both directions. How much volume sits under it? Chop the square into little squares, and stand a column on each one, as tall as the surface above its center.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.f.write(), o.R.write({ delay: 400 }), o.Rn.fadeIn({ delay: 900 }));
            await s.all(o.base.fadeIn(), o.S.grow({ duration: 1400 }));
            await s.all(o.S.setOpacity(0.15), o.cols.grow({ duration: 1600 }));
          },
        },
        {
          say: 'Two by two, each little square has area one. Above the four centers the surface has heights one half, five halves, five halves and nine halves, so the columns hold ten.',
          do: async (s, o) => {
            await o.rows[0].write();
            await o.by2.write({ duration: 1400 });
          },
          hold: 2200,
        },
        {
          say: 'Four by four, ten and a half. Make the squares smaller and the tops hug the surface better.',
          do: async (s, o) => {
            await o.cols.refine(COL_N[1], { duration: 1400 });
            await o.rows[1].write();
            await o.cols.refine(COL_N[2], { duration: 1600 });
            await o.rows[2].write();
          },
        },
        {
          say: 'The limit of those sums is the double integral of $f${f} over $R${R}. Here it\'s thirty-two thirds, the volume under the surface.',
          do: async (s, o) => {
            await s.all(o.by2.fadeOut(), ...o.rows.map((r) => r.fadeOut()));
            await o.lim.write({ duration: 1200 });
            await o.card.reveal();
            await o.sp.orbit(40, 5000);
          },
        },
      ],
    },

    // 2
    {
      id: 'fubini-blade',
      title: 'Slice, then add the slices',
      scene(s) {
        const sp = bowlSpace(s);
        const E = sp.solid({ domain: SQ, top: BOWL, color: C.blue, opacity: 0.3, res: 20 });
        const slabX = E.slab('x', 0.8, 0.07, { visible: false });
        const slabY = E.slab('y', 0.1, 0.07, { color: C.teal, visible: false });
        const Atex = s.tex(`A(x) = \\int_0^2 (${BOWL.tex})\\,dy`, { ...L, x: 40, y: 80, size: 30, visible: false });
        const Atex2 = s.tex(`= \\Big[x^2y + \\frac{y^3}{3}\\Big]_{y=0}^{y=2} = 2x^2 + ${texNum(A_K)}`, { ...L, x: 40, y: 172, size: 30, visible: false });
        const ax = s.axes({ x: 235, y: 320, width: 340, height: 150, range: [0, 2.5, 0, 12.5], names: ['x', 'A(x)'], step: 1, visible: false });
        const g = ax.graph(AREA, { domain: [0, 2], color: C.orange, visible: false });
        const area = g.area(0, 2, { color: C.yellow, visible: false });
        const mk = ax.marker(0.8, { graph: g, color: C.yellow, visible: false });
        const total = s.tex(`\\int_0^2 A(x)\\,dx = \\int_0^2 \\Big(2x^2 + ${texNum(A_K)}\\Big)\\,dx`, { ...L, x: 40, y: 80, size: 30, visible: false });
        const total2 = s.tex(`= \\Big[\\frac{2x^3}{3} + ${texNum(A_K)}\\,x\\Big]_0^2 = \\col{green}{${texNum(VOL)}}`, { ...L, x: 40, y: 172, size: 30, visible: false });
        const card = s.defCard({ kind: 'theorem', title: 'Fubini on a rectangle', x: 255, y: 300, width: 440, size: 28,
          body: 'If $f$ is continuous on $R = [a,b]\\times[c,d]$, then ${\\iint_R f\\,dA = \\int_a^b\\,\\int_c^d f\\,dy\\,dx}$ ${= \\int_c^d\\,\\int_a^b f\\,dx\\,dy}$.', visible: false });
        return { sp, E, slabX, slabY, Atex, Atex2, ax, g, area, mk, total, total2, card };
      },
      steps: [
        {
          say: 'Now slice the solid instead. Freeze $x${x}: the slice is the region under the curve $z = x^2 + y^2${z equals x squared plus y squared}, with $y${y} from zero to two. Its area is an ordinary integral in $y${y}.',
          do: async (s, o) => {
            await o.slabX.fadeIn({ shift: [0, 0] });
            await o.Atex.write({ duration: 1200 });
            await o.Atex2.write({ duration: 1400 });
            await o.ax.draw({ duration: 700 });
            await o.mk.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'Sweep the slice across. Its area $A(x)${A of x} grows as it moves: two $x^2${x squared} plus eight thirds.',
          do: async (s, o) => {
            await s.all(o.slabX.moveTo(0, { duration: 700 }), o.mk.slideTo(0, { duration: 700 }));
            o.g.setShown(0, 0);
            o.g.show();
            o.area.setSpan(0, 0);
            o.area.show();
            const d = 3200;
            await s.all(o.slabX.moveTo(1.93, { duration: d }), o.mk.slideTo(2, { duration: d }), o.g.traceTo(2, { duration: d }), o.area.growTo(2, { duration: d }));
          },
          hold: 600,
        },
        {
          say: 'Then integrate those areas in $x${x}, the shaded region under the graph. Put in $A(x)${A of x}, take the antiderivative, and the total is thirty-two thirds again.',
          do: async (s, o) => {
            await s.all(o.Atex.fadeOut(), o.Atex2.fadeOut(), o.slabX.fadeOut());
            await o.total.write({ duration: 1300 });
            await o.total2.write({ duration: 1300 });
          },
          hold: 2500,
        },
        {
          say: 'That\'s Fubini\'s theorem. On a rectangle you can also slice the other way, holding $y${y} fixed first, and you get the same number.',
          do: async (s, o) => {
            await s.all(o.slabX.fadeOut(), o.ax.fadeOut(), o.total.fadeOut(), o.total2.fadeOut());
            await o.card.reveal();
            await o.slabY.fadeIn({ shift: [0, 0] });
            await o.slabY.moveTo(1.3, { duration: 2800 });
          },
          hold: 3000,
        },
      ],
    },

    // 3
    {
      id: 'iterated-example',
      title: 'Both orders',
      scene(s) {
        const Rl = s.tex(`R = [0,2]\\times[1,3]:\\ \\ \\col{orange}{${IT.x[0]}\\le x\\le ${IT.x[1]}},\\ \\ \\col{teal}{${IT.y[0]}\\le y\\le ${IT.y[1]}}`, { x: 480, y: 55, size: 30, visible: false });
        const left = s.scratch({ x: 40, y: 85, w: 430, h: 475, title: '$dx$ first', visible: false });
        const right = s.scratch({ x: 490, y: 85, w: 430, h: 475, title: '$dy$ first', visible: false });
        return { Rl, left, right };
      },
      steps: [
        {
          say: 'Take $x^2y${x squared y} on the rectangle from zero to two in $x${x}, one to three in $y${y}. Inside first: integrating in $x${x}, the $y${y} is a constant. It just rides along.',
          do: async (s, o) => {
            await s.all(o.Rl.write(), o.left.reveal());
            await o.left.add('\\int_1^3\\,\\int_0^2 x^2y\\,dx\\,dy', { tex: true });
            await o.left.add(dfrac('= \\int_1^3 \\Big[\\frac{x^3}{3}\\Big]_0^2\\,y\\,dy'), { tex: true, color: 'blue' });
            await o.left.add(dfrac(`= \\int_1^3 ${texNum(IT_INNER_X)}\\,y\\,dy`), { tex: true, color: 'blue' });
            await o.left.add(dfrac(`= ${texNum(IT_INNER_X)}\\Big[\\frac{y^2}{2}\\Big]_1^3`), { tex: true });
            o.lastL = o.left.add(dfrac(`= ${texNum(IT_INNER_X)}\\cdot\\frac{${IT.y[1] ** 2} - ${IT.y[0] ** 2}}{2} = \\col{green}{${texNum(IT_V)}}`), { tex: true });
            await o.lastL;
          },
          hold: 2500,
        },
        {
          say: 'Now the other order. Integrating in $y${y}, the $x^2${x squared} is the constant. Four $x^2${x squared}, then thirty-two thirds. Same answer either way: a free check on your arithmetic.',
          do: async (s, o) => {
            await o.right.reveal();
            await o.right.add('\\int_0^2\\,\\int_1^3 x^2y\\,dy\\,dx', { tex: true });
            await o.right.add(dfrac('= \\int_0^2 x^2\\Big[\\frac{y^2}{2}\\Big]_1^3\\,dx'), { tex: true, color: 'blue' });
            await o.right.add(dfrac(`= \\int_0^2 ${texNum(IT_INNER_Y)}x^2\\,dx`), { tex: true, color: 'blue' });
            const lastR = o.right.add(dfrac(`= ${texNum(IT_INNER_Y)}\\Big[\\frac{x^3}{3}\\Big]_0^2 = ${texNum(IT_INNER_Y)}\\cdot ${texNum(IT_INNER_X)} = \\col{green}{${texNum(IT_V)}}`), { tex: true });
            await lastR;
            await s.all(s.ring(o.lastL, { color: 'green', shape: 'box' }), s.ring(lastR, { color: 'green', shape: 'box' }));
          },
          hold: 3000,
        },
      ],
    },

    // 4
    {
      id: 'try-iterated',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Inside first, and keep track of which letter is the constant.',
      prompt: 'Evaluate $$\\int_0^1\\!\\int_4^5 xy\\,dy\\,dx.$$ Give the exact value.',
      figure(s) {
        const p = s.plane({ x: 480, y: 310, width: 520, height: 500, range: [-0.6, 1.9, 3.2, 5.7], labels: false, names: ['x', 'y'] });
        p.region({ x: [0, 1], y: [4, 5] }, {});
        p.line({ through: [0.55, 0], dir: [0, 1] }, { color: C.yellow, width: 4, dash: true });
        p.label([1, 5], '(1, 5)', { size: 50, anchor: 'above right' });
        p.label([0, 4], '(0, 4)', { size: 50, anchor: 'below left' });
      },
      answer: { type: 'number', value: keyed('9/4', TRY_V, 'try key') },
      hint: 'The inner integral is in $y$, so $x$ is a constant: $\\int_4^5 xy\\,dy = x\\cdot\\frac{5^2 - 4^2}{2}$.',
      solution: [
        `Set up: the inner integral is $dy$, so its limits $4$ to $5$ belong to $y$; the outer $dx$ runs over $0 \\le x \\le 1$.`,
        `Inner, in $y$ with $x$ held constant: $$\\int_4^5 xy\\,dy = x\\Big[\\frac{y^2}{2}\\Big]_4^5 = x\\cdot\\frac{25 - 16}{2} = ${texNum(TRY_K)}\\,x.$$`,
        `Outer: $$\\int_0^1 ${texNum(TRY_K)}\\,x\\,dx = ${texNum(TRY_K)}\\Big[\\frac{x^2}{2}\\Big]_0^1 = ${texNum(TRY_K)}\\cdot\\frac12 = ${texNum(TRY_V)}.$$`,
        `Check in the other order: $$\\int_4^5\\!\\int_0^1 xy\\,dx\\,dy = \\int_4^5 y\\Big[\\frac{x^2}{2}\\Big]_0^1\\,dy = \\int_4^5 \\frac{y}{2}\\,dy = \\Big[\\frac{y^2}{4}\\Big]_4^5 = \\frac{25 - 16}{4} = ${texNum(TRY_V)}.$$`,
      ],
    },

    // 5
    {
      id: 'signed',
      title: 'Not always a volume',
      scene(s) {
        const sp = s.space3d({ x: 715, y: 320, size: 325, range: [[0, 3.4], [0, 2.3], [-3.3, 3.3]], aspect: [1, 1, 0.55], ticks: 1, floor: true, yaw: -25, pitch: 22, visible: false });
        const S = sp.surface(SIGNED, { domain: [SG.x[0], SG.x[1], SG.y[0], SG.y[1]], res: 32, colorBy: (x, y, z) => (z > 0 ? 1 : 0), colors: [C.red, C.blue], opacity: 0.8, mesh: 6, visible: false });
        const base = sp.region([SG.x[0], SG.x[1], SG.y[0], SG.y[1]], { color: C.muted, opacity: 0.25, visible: false });
        const pad = s.scratch({ x: 30, y: 40, w: 460, h: 395, title: '$x\\sin(xy)$ on $[0, \\pi]\\times[1, 2]$', visible: false });
        const pos = s.tex(`\\col{blue}{\\text{above}} \\approx ${dec(SG_POS)},\\ \\ \\col{red}{\\text{below}} \\approx ${dec(SG_NEG)}`, { ...L, y: 470, size: 32, visible: false });
        const net = s.tex(`\\text{signed: } ${dec(SG_POS)} - ${dec(SG_NEG)} = \\col{green}{0}`, { ...L, y: 530, size: 32, visible: false });
        return { sp, S, base, pad, pos, net };
      },
      steps: [
        {
          say: 'Integrate $x\\sin(xy)${x sine of x y} over the rectangle from zero to $\\pi${pi} in $x${x} and one to two in $y${y}, $y${y} first. Holding $x${x} fixed, the antiderivative of $x\\sin(xy)${x sine of x y} in $y${y} is $-\\cos(xy)${minus cosine of x y}: the chain rule supplies the $x${x}.',
          do: async (s, o) => {
            await o.pad.reveal();
            await o.pad.add('\\int_0^\\pi\\,\\int_1^2 x\\sin(xy)\\,dy\\,dx', { tex: true });
            await o.pad.add('= \\int_0^\\pi \\big[-\\cos(xy)\\big]_{y=1}^{y=2}\\,dx', { tex: true, color: 'blue' });
            await o.pad.add('= \\int_0^\\pi (-\\cos 2x + \\cos x)\\,dx', { tex: true, color: 'blue' });
          },
          hold: 2500,
        },
        {
          say: 'The outer integral is zero: sine of $\\pi${pi} and sine of two $\\pi${pi} both vanish. Zero, for a surface that\'s clearly not flat.',
          do: async (s, o) => {
            await o.pad.add(dfrac('= \\Big[-\\frac{\\sin 2x}{2} + \\sin x\\Big]_0^\\pi'), { tex: true });
            await o.pad.add('= (0 + 0) - (0 + 0) = \\col{green}{0}', { tex: true });
          },
          hold: 2000,
        },
        {
          say: 'Look at it. Part of the surface is above the floor, in blue, and part is below, in red. Volume below the floor counts as negative, and here the two cancel exactly. A double integral is a signed volume.',
          do: async (s, o) => {
            await o.sp.draw();
            await s.all(o.base.fadeIn(), o.S.grow({ duration: 1600 }));
            await o.pos.write();
            await o.net.write();
            await o.sp.orbit(-35, 4500);
          },
        },
      ],
    },

    // 6
    {
      id: 'fill-average',
      kind: 'blanks',
      title: 'Average value',
      say: 'The average value of a function is its integral divided by the area. You already have the integral.',
      prompt: `The **average value** of $f$ on $R$ is $\\frac{1}{\\text{Area}(R)}\\iint_R f\\,dA$: the height of the box over $R$ with the same volume. Find the average of $x^2y$ on $R = [0,2]\\times[1,3]$, where $\\iint_R x^2y\\,dA = ${texNum(IT_V)}$.`,
      lines: [
        [
          {
            tex: `f_{\\text{avg}} = \\dfrac{1}{\\blank{area}}\\cdot ${texNum(IT_V)} = \\blank{avg}`,
            blanks: {
              area: { answer: { type: 'number', value: String(IT_AREA) }, width: 2, hint: 'Width times height of $[0,2]\\times[1,3]$.' },
              avg: { answer: { type: 'number', value: keyed('8/3', IT_AVG, 'avg key') }, width: 2.6, hint: `$${texNum(IT_V)}$ divided by the area.` },
            },
          },
        ],
      ],
      solution: [
        `$R = [0,2]\\times[1,3]$ is $2 - 0 = 2$ wide and $3 - 1 = 2$ tall, so $\\text{Area}(R) = 2\\cdot 2 = ${IT_AREA}$.`,
        `The integral $\\iint_R x^2y\\,dA = ${texNum(IT_V)}$ was computed in both orders earlier.`,
        `$f_{\\text{avg}} = \\frac{1}{${IT_AREA}}\\cdot${texNum(IT_V)} = ${texNum(IT_AVG)}$. A box of height $${texNum(IT_AVG)}$ over $R$ holds the same volume as the region under $z = x^2y$.`,
      ],
    },

    // 7
    {
      id: 'order-choice',
      title: 'Choosing the order',
      scene(s) {
        const hard = s.tex('\\int_0^1\\!\\int_0^1 x e^{xy}\\,\\col{yellow}{dx}\\,dy', { ...L, y: 72, size: 32, visible: false });
        const parts = s.stamp('by parts', { x: 425, y: 72, size: 28, color: 'yellow', rotate: -6 });
        const easy = s.tex('\\int_0^1\\!\\int_0^1 x e^{xy}\\,\\col{green}{dy}\\,dx', { ...L, y: 165, size: 32, visible: false });
        const e1 = s.tex(dfrac('\\textstyle = \\int_0^1 \\Big[e^{xy}\\Big]_{y=0}^{y=1}\\,dx'), { ...L, y: 255, size: 30, visible: false });
        const e2 = s.tex(dfrac('\\textstyle = \\int_0^1 (e^x - 1)\\,dx'), { ...L, y: 340, size: 30, visible: false });
        const e3 = s.tex('\\textstyle = \\Big[e^x - x\\Big]_0^1 = (e - 1) - 1', { ...L, y: 425, size: 30, visible: false });
        const e4 = s.tex(`= \\col{green}{e - 2}\\approx ${dec(OC_V)}`, { ...L, y: 510, size: 32, visible: false });
        const sp = s.space3d({ x: 715, y: 318, size: 275, range: [[0, 1.15], [0, 1.15], [0, 2.9]], aspect: 'cube', ticks: 0.5, floor: true, visible: false });
        const E = sp.solid({ domain: [0, 1, 0, 1], top: XEXY, color: C.blue, opacity: 0.3, res: 18, visible: false });
        const slab = E.slab('x', 0.05, 0.045, { visible: false });
        const lab = s.tex('z = x e^{xy}', { x: 815, y: 90, size: 32, color: C.blue, visible: false });
        return { hard, parts, easy, e1, e2, e3, e4, sp, E, slab, lab };
      },
      steps: [
        {
          say: 'Fubini lets you pick the order, so pick the easy one. Integrate $x e^{xy}${x e to the x y} in $x${x} first and you need integration by parts.',
          do: async (s, o) => {
            await o.hard.write();
            await o.parts.slam();
            await o.sp.draw();
            await s.all(o.E.draw({ duration: 1400 }), o.lab.fadeIn({ delay: 900 }));
          },
        },
        {
          say: 'Integrate in $y${y} first and the $x${x} in front is exactly the chain-rule factor: the antiderivative is just $e^{xy}${e to the x y}. Each slice at fixed $x${x} has area $e^x - 1${e to the x, minus one}.',
          do: async (s, o) => {
            await o.easy.write();
            await o.e1.write();
            await o.e2.write();
            await o.slab.fadeIn({ shift: [0, 0] });
            await o.slab.moveTo(0.9, { duration: 2600 });
          },
          hold: 2500,
        },
        {
          say: 'Add up the slices: the answer is $e - 2${e minus two}. Same integral, one line of work instead of a page.',
          do: async (s, o) => {
            await o.e3.write();
            await o.e4.write();
            await o.slab.fadeOut();
            await o.sp.orbit(65, 4500);
          },
        },
      ],
    },

    // 8
    {
      id: 'triple-box',
      title: 'Triple integrals over a box',
      scene(s) {
        const sp = s.space3d({ x: 690, y: 315, size: 330, range: [[0, 1.3], [0, 2.3], [0, 3.3]], ticks: 1, floor: true, yaw: -40, pitch: 18, visible: false });
        const shell = sp.cuboid([0, 0, 0], [BOX[0][1], BOX[1][1], BOX[2][1]], { color: C.blue, opacity: 0.18, visible: false });
        const g = 0.03;
        const cells = CELLS.map((c) => sp.cuboid(c.lo.map((v) => v + g), c.hi.map((v) => v - g), { color: cellColor(c.f), opacity: 0.85, visible: false }));
        const E = s.tex('\\iiint_E xyz^2\\,dV', { ...L, y: 80, size: 40, visible: false });
        const Eb = s.tex('E = [0,1]\\times[0,2]\\times[0,3]', { ...L, y: 160, size: 30, visible: false });
        const Ebn = s.tex(`${BOX[0][0]}\\le x\\le ${BOX[0][1]},\\ \\ ${BOX[1][0]}\\le y\\le ${BOX[1][1]},\\ \\ ${BOX[2][0]}\\le z\\le ${BOX[2][1]}`, { ...L, y: 205, size: 30, color: C.muted, visible: false });
        const sum = s.tex(`\\sum f\\,\\Delta V \\approx ${dec(CELL_SUM)}`, { ...L, y: 265, size: 34, visible: false });
        const setup = s.tex('= \\int_0^3\\!\\int_0^2\\!\\int_0^1 xyz^2\\,dx\\,dy\\,dz', { ...L, y: 275, size: 32, visible: false });
        const SETUP_UP = 85; // step 3 lifts the setup under the title to make room for the inside-out route
        const route = [
          `\\int_0^1 xyz^2\\,dx = yz^2\\Big[\\frac{x^2}{2}\\Big]_0^1 = ${texNum(BOX_F[0])}\\,yz^2`,
          `\\int_0^2 ${texNum(BOX_F[0])}\\,yz^2\\,dy = ${texNum(BOX_F[0])}\\,z^2\\Big[\\frac{y^2}{2}\\Big]_0^2 = z^2`,
          `\\int_0^3 z^2\\,dz = \\Big[\\frac{z^3}{3}\\Big]_0^3 = \\col{green}{${texNum(BOX_F[2])}}`,
        ].map((t, i) => s.tex(t, { ...L, y: [288, 384, 476][i], size: 30, visible: false }));
        const fac = s.tex('= \\int_0^1 x\\,dx\\cdot\\int_0^2 y\\,dy\\cdot\\int_0^3 z^2\\,dz', { ...L, x: 40, y: 290, size: 30, visible: false });
        const val = s.tex(`= ${texNum(BOX_F[0])}\\cdot ${texNum(BOX_F[1])}\\cdot ${texNum(BOX_F[2])} = \\col{green}{${texNum(BOX_V)}}`, { ...L, y: 385, size: 36, visible: false });
        const note = s.text('This shortcut needs a box and a product integrand.', { x: 48, y: 480, size: 30, width: 400, anchor: [0, 0.5], color: C.muted, visible: false });
        return { sp, shell, cells, E, Eb, Ebn, sum, setup, SETUP_UP, route, fac, val, note };
      },
      steps: [
        {
          say: 'Same idea one dimension up. Now the region is a box, and the function is a density, $xyz^2${x y z squared}, shown by color. Chop the box into tiny boxes, multiply each one\'s density by its volume, and add.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.E.write(), o.Eb.write({ delay: 500 }), o.Ebn.fadeIn({ delay: 1100 }));
            await o.shell.fadeIn({ shift: [0, 0] });
            await s.stagger(o.cells.map((c) => () => c.fadeIn({ shift: [0, 0] })), 120);
            await o.sum.write();
          },
        },
        {
          say: 'In the limit that\'s the triple integral. On a box every limit is a constant, read straight off the box: $x${x} from zero to one, $y${y} from zero to two, $z${z} from zero to three.',
          do: async (s, o) => {
            await o.sum.fadeOut();
            const ring = s.ring(o.Ebn, { color: 'yellow', shape: 'box' });
            await s.all(o.setup.write({ duration: 1400 }), ring);
            await ring.fadeOut({ delay: 800 });
          },
          hold: 2200,
        },
        {
          say: 'Work from the inside out, holding the other letters constant. In $x${x} you get one half $yz^2${y z squared}; in $y${y} that becomes $z^2${z squared}; and in $z${z}, nine.',
          do: async (s, o) => {
            await s.all(o.Eb.fadeOut(), o.Ebn.fadeOut(), o.setup.shift(0, -o.SETUP_UP, { duration: 700 }));
            await s.stagger(o.route.map((r) => () => r.write({ duration: 1200 })), 1700);
          },
          hold: 3000,
        },
        {
          say: 'There\'s a shortcut. When the integrand is a product like this, the triple integral factors into three single integrals: one half, times two, times nine. Nine again.',
          do: async (s, o) => {
            await s.all(...o.route.map((r) => r.fadeOut()));
            await o.fac.write({ duration: 1400 });
            await o.val.write();
            await o.note.fadeIn();
            await o.sp.orbit(70, 4500);
          },
        },
      ],
    },

    // 9
    {
      id: 'mistake-variable',
      title: 'The trap: integrating the wrong letter',
      scene(s) {
        const given = s.tex('\\int_0^1\\!\\int_4^5 xy\\,\\part{d}{dy}\\,dx', { x: 480, y: 95, size: 40, visible: false });
        const bad = s.tex(dfrac('\\int_4^5 xy\\,dy = \\Big[\\frac{x^2}{2}\\,y\\Big]_4^5 = \\frac{x^2}{2}'), { x: 255, y: 220, size: 30, color: C.yellow, visible: false });
        const badEnd = s.tex(dfrac(`\\int_0^1 \\frac{x^2}{2}\\,dx = ${texNum(WRONG_V)}`), { x: 255, y: 330, size: 30, color: C.yellow, visible: false });
        const stamp = s.stamp('wrong', { x: 255, y: 420, size: 30 });
        const good = s.tex(dfrac('\\int_4^5 xy\\,dy = x\\Big[\\frac{y^2}{2}\\Big]_4^5'), { x: 715, y: 205, size: 30, visible: false });
        const good2 = s.tex(dfrac(`= x\\cdot\\frac{25 - 16}{2} = ${texNum(TRY_K)}\\,x`), { x: 715, y: 285, size: 30, visible: false });
        const goodEnd = s.tex(dfrac(`\\int_0^1 ${texNum(TRY_K)}\\,x\\,dx = ${texNum(TRY_K)}\\cdot\\frac12 = \\col{green}{${texNum(TRY_V)}}`), { x: 715, y: 375, size: 30, visible: false });
        const rule = s.text('dy means x is a constant.', { x: 480, y: 520, size: 32, color: C.muted, visible: false });
        return { given, bad, badEnd, stamp, good, good2, goodEnd, rule };
      },
      steps: [
        {
          say: 'Here\'s the trap: integrating $x${x} when the $dy${d y} says $y${y}. The power rule gets applied to the wrong letter, and the answer comes out as one sixth.',
          do: async (s, o) => {
            await o.given.write();
            await s.ring([o.given, 'd'], { color: 'yellow' });
            await o.bad.write({ duration: 1300 });
            await o.badEnd.write();
            await o.stamp.slam();
            await s.strike(o.bad, { color: 'red' });
          },
        },
        {
          say: 'The $dy${d y} means $x${x} is a constant: it comes out front, and $y${y} becomes $\\frac{y^2}{2}${y squared over two}. That gives nine halves $x${x}, and then nine fourths. The wrong version was off by more than a factor of thirteen.',
          do: async (s, o) => {
            await o.good.write({ duration: 1100 });
            await o.good2.write();
            await o.goodEnd.write();
            await o.rule.fadeIn();
          },
          hold: 3000,
        },
      ],
    },

    // 10
    {
      id: 'wo-rect',
      kind: 'workout',
      title: 'Work it out',
      say: 'Your turn for a full one. Watch for the shortcut: on a rectangle, this kind of integrand factors.',
      ...WO_RECT,
      generate(rand) {
        for (;;) {
          const a = rand.int(1, 3), b = rand.int(1, 3);
          const x0 = rand.int(-2, 1), x1 = x0 + rand.int(1, 3);
          const y0 = rand.int(-1, 2), y1 = y0 + rand.int(1, 3);
          const it = rectItem({ a, b, x0, x1, y0, y1 });
          const v = F(it.answer.value);
          if (v.n === 0n || v.d > 12n || (v.n < 0n ? -v.n : v.n) > 400n) continue;
          return it;
        }
      },
    },

    // 11
    {
      id: 'cp-fubini',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before we wrap up, explain Fubini in your own words.',
      prompt: 'Why can you integrate in either order over a rectangle? Use the slices and the limits of integration in your answer.',
      points: [
        'Slicing by $x$ (areas $A(x)$, then integrate in $x$) and slicing by $y$ both add up the same volume: the same Riemann columns, grouped into rows at fixed $x$ or rows at fixed $y$',
        'On a rectangle every limit is a constant: the range of $x$ doesn\'t depend on $y$ and the range of $y$ doesn\'t depend on $x$, so swapping the order just swaps the integral signs with their limits',
        'Fubini needs $f$ continuous (or at least integrable) on the rectangle',
        'Both orders give the same number, so the second order is a free check on your arithmetic',
      ],
    },

    // 12
    {
      id: 'summary-rect',
      title: 'What you have now',
      scene(s) {
        const mk = (x) => s.space3d({ x, y: 250, size: 145, range: [[0, 2.2], [0, 2.2], [0, 8.4]], aspect: 'cube', ticks: 0, floor: true, visible: false });
        const [a, b, c] = [190, 480, 770].map(mk);
        const cols = a.columns(BOWL, { domain: SQ, n: 4, colorBy: 'height', gap: 0.02, visible: false });
        const E = b.solid({ domain: SQ, top: BOWL, color: C.blue, opacity: 0.3, res: 16, visible: false });
        const slab = E.slab('x', 0.2, 0.08, { visible: false });
        const cub = c.cuboid([0, 0, 0], [1.6, 1.8, 6], { color: C.teal, opacity: 0.4, visible: false });
        const dv = c.boxElement([0.5, 0.6, 2.4], [0.5, 0.5, 1.6], { labels: false, visible: false });
        const caps = ['columns', 'iterated integrals', 'boxes'].map((t, i) => s.text(t, { x: [190, 480, 770][i], y: 430, size: 30, visible: false }));
        const next = s.text('Next: regions that aren\'t rectangles', { x: 480, y: 520, size: 32, color: C.muted, visible: false });
        return { a, b, c, cols, E, slab, cub, dv, caps, next };
      },
      steps: [
        {
          say: 'A double integral is a limit of Riemann sums: columns standing on little squares. When $f${f} is positive it\'s a volume; in general, a signed one.',
          do: async (s, o) => {
            await o.a.draw();
            await s.all(o.cols.grow(), o.caps[0].fadeIn());
          },
        },
        {
          say: 'You compute it as an iterated integral: inside first, holding the other variable constant. On a rectangle, either order works.',
          do: async (s, o) => {
            await o.b.draw();
            await s.all(o.E.draw(), o.caps[1].fadeIn());
            await o.slab.fadeIn({ shift: [0, 0] });
            await o.slab.moveTo(1.7, { duration: 2000 });
          },
        },
        {
          say: 'Boxes work the same way with three integrals. Next time: regions that aren\'t rectangles, where the limits start to depend on each other.',
          do: async (s, o) => {
            await o.c.draw();
            await s.all(o.cub.fadeIn({ shift: [0, 0] }), o.caps[2].fadeIn());
            await o.dv.draw();
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
