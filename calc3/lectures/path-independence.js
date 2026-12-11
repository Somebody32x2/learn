/**
 * Lecture 33 · The fundamental theorem for line integrals (Workbook 5.3). Design: calc3/PLAN.md § 33.
 * Every field and potential is typed once as text and read with core/expr.js, so the formulas on stage, the
 * arrows and the answer keys come from one source. Gradients, cross partials, curls and line integrals are
 * computed with core/calc.js and checked against the values the narration speaks; a mismatch throws at import.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { gradient, jacobian, lineIntegral, linspace, partial, texNum } from '../../lectern/src/core/calc.js';

// ---------------------------------------------------------------- helpers

const XY = ['x', 'y'];
const XYZ = ['x', 'y', 'z'];
const TAU = 2 * Math.PI;

/** A function from its typed form: callable positionally, with `.text` and `.tex` (as expr.js reads it). */
function fn(text, vars = XY) {
  const f = compile(text, vars);
  const g = (...a) => f(...a);
  g.text = text;
  g.tex = toTex(parse(text, { vars }));
  return g;
}
function assert(ok, what) {
  if (!ok) throw new Error(`path-independence.js: ${what}`);
}
const close = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const GRID2 = linspace(-1.7, 1.9, 5).flatMap((x) => linspace(-1.3, 2.1, 5).map((y) => [x, y]));
const GRID3 = GRID2.flatMap(([x, y], i) => [[x, y, 0.4 + 0.3 * (i % 5)], [x, y, -1.1]]);
/** A vector field from typed components: F(x, y[, z]) → array, with `.texts` and `.tex` (⟨P, Q⟩). */
function field(texts, vars = XY) {
  const cs = texts.map((t) => fn(t, vars));
  const F = (...p) => cs.map((c) => c(...p));
  F.cs = cs;
  F.tex = `\\langle ${cs.map((c) => c.tex).join(',\\ ')}\\rangle`;
  return F;
}
/** ∇f = F at every grid point. */
const isGradient = (f, F, grid) => grid.every((p) => gradient(f, p).every((g, i) => close(g, F(...p)[i], 1e-6)));
/** Scalar curl Q_x − P_y at p. */
const curl2 = (F, p) => partial((...q) => F(...q)[1], p, 0) - partial((...q) => F(...q)[0], p, 1);
/** curl F at p from the derivative matrix. */
function curl3(F, p) {
  const J = jacobian(F, p);
  return [J[2][1] - J[1][2], J[0][2] - J[2][0], J[1][0] - J[0][1]];
}
const pt = (p) => `(${p.join(', ')})`;

// ---------------------------------------------------------------- data

/** Beats 1, 5, 13: f = 3x + x²y − y³ and its gradient field, from A = (0, 0) to B = (1, 1). */
const POT1 = fn('3x + x^2y - y^3');
const F1 = field(['3 + 2xy', 'x^2 - 3y^2']);
assert(isGradient(POT1, F1, GRID2), 'F1 = grad f');
const A1 = [0, 0];
const B1 = [1, 1];
const FTC1 = POT1(...B1) - POT1(...A1); // 3
/** Three routes from A to B (all t ∈ [0, 1]) and a loop through both (t ∈ [0, 2π]). */
const ROUTES = [
  { r: (t) => [t, t], color: C.teal },
  { r: (t) => [t, t * t], color: C.orange },
  { r: (t) => [t * t, t], color: C.purple },
];
const LOOP_R = Math.SQRT1_2;
const LOOP = (t) => [0.5 + LOOP_R * Math.cos((5 * Math.PI) / 4 + t), 0.5 + LOOP_R * Math.sin((5 * Math.PI) / 4 + t)];
for (const { r } of ROUTES) assert(close(lineIntegral(F1, r, 0, 1), FTC1, 1e-7), 'every route gives f(B) − f(A)');
assert(close(LOOP(0)[0], 0, 1e-12) && close(LOOP(Math.PI)[0], 1, 1e-12), 'the loop passes through A and B');
const LOOP_W = lineIntegral(F1, LOOP, 0, TAU);
assert(Math.abs(LOOP_W) < 1e-7, 'the loop gives 0');
const LEVELS1 = [-1, 0, 1, 2, 3];
/** x on the level curve f = c at height y (f is quadratic in x): the B label sits midway between levels 2 and 3. */
const xOn = (c, y) => (-3 + Math.sqrt(9 + 4 * y * (y ** 3 + c))) / (2 * y);
const B_LABEL = [xOn(2.5, 1.18), 1.18];
assert(close(POT1(...B_LABEL), 2.5, 1e-9), 'B label midway between the contours 2 and 3');
assert(Math.hypot(B_LABEL[0] - 0.5, B_LABEL[1] - 0.5) - LOOP_R > 0.1, 'B label clear of the loop');

/** Beat 2: the cross-partial test on a gradient and on a field that isn't one. */
const F2 = field(['x^2y', 'xy']);
const NOT_TEST = GRID2.some(([x, y]) => !close(partial((...p) => F2(...p)[0], [x, y], 1), partial((...p) => F2(...p)[1], [x, y], 0), 1e-6));
assert(NOT_TEST, 'x²y, xy fails the test');
/** The cross partials written on stage in beat 2: F1 gives 2x and 2x, F2 gives x² and y. */
const crossOk = (F, py, qx) => GRID2.every(([x, y]) => close(partial(F.cs[0], [x, y], 1), py(x, y), 1e-6) && close(partial(F.cs[1], [x, y], 0), qx(x, y), 1e-6));
assert(crossOk(F1, (x) => 2 * x, (x) => 2 * x), 'F1 cross partials 2x, 2x');
assert(crossOk(F2, (x) => x * x, (x, y) => y), 'F2 cross partials x², y');
assert(GRID2.every((p) => Math.abs(curl2(F1, p)) < 1e-6), 'F1 passes the test');
/** Paddle spots where F2's curl y − x² is clearly positive and negative. */
const SPOTS2 = [[0.7, 1.1], [1.1, -0.6]];
assert(curl2(F2, SPOTS2[0]) > 0.5 && curl2(F2, SPOTS2[1]) < -0.5, 'paddles spin both ways');

/** Beat 3: which field is conservative. */
const TRY_FIELDS = {
  a: field(['x^2y', 'xy']),
  b: field(['2xy + 3', 'x^2 + 4y']),
  c: field(['y', '-x']),
  d: field(['x', 'x + y']),
};
const TRY_ANSWER = Object.keys(TRY_FIELDS).filter((k) => GRID2.every((p) => Math.abs(curl2(TRY_FIELDS[k], p)) < 1e-6));
assert(TRY_ANSWER.length === 1 && TRY_ANSWER[0] === 'b', 'exactly choice b is conservative');

/** Beats 4, 10, 11: F = ⟨2xy + 3, x² + 4y⟩, f = x²y + 3x + 2y², from (0, 0) to (1, 2). */
const F4 = TRY_FIELDS.b;
const POT4 = fn('x^2y + 3x + 2y^2');
const XPART4 = fn('x^2y + 3x'); // ∫P dx
const G4 = fn('2y^2', ['y']);
const WRONG4 = field(['2xy + 3', 'x^2']); // the gradient of x²y + 3x + C
assert(isGradient(POT4, F4, GRID2), 'F4 = grad f');
assert(isGradient(XPART4, WRONG4, GRID2), 'the +C mistake loses the 4y');
assert(GRID2.every(([x, y]) => close(POT4(x, y), XPART4(x, y) + G4(y))), 'f = ∫P dx + g(y)');
const A4 = [0, 0];
const B4 = [1, 2];
const W4 = POT4(...B4) - POT4(...A4); // 13
assert(close(lineIntegral(F4, (t) => [t, 2 * t], 0, 1), W4, 1e-8), 'the segment gives 13');

/** Beat 6: F = ⟨yz, xz + 2y, xy⟩ = ∇(xyz + y²), from the origin to (1, 2, 3). */
const F6 = field(['yz', 'xz + 2y', 'xy'], XYZ);
const POT6 = fn('xyz + y^2', XYZ);
assert(GRID3.every((p) => curl3(F6, p).every((c) => Math.abs(c) < 1e-6)), 'curl F6 = 0');
assert(isGradient(POT6, F6, GRID3), 'F6 = grad f');
const B6 = [1, 2, 3];
const W6 = POT6(...B6) - POT6(0, 0, 0); // 10
const PATHS6 = [(t) => B6.map((b) => b * t), (t) => [t, 2 * t * t, 3 * t ** 3]];
for (const r of PATHS6) assert(close(lineIntegral(F6, r, 0, 1), W6, 1e-8), '3D routes give 10');
const XYZ6 = POT6(...B6) - POT6(0, 2, 3); // the xyz part at B: 6
const Y6 = POT6(0, 2, 3); // the y² part: 4

/** Beats 7, 8: the vortex field. */
const VORTEX = (x, y) => [-y / (x * x + y * y), x / (x * x + y * y)];
assert(GRID2.filter(([x, y]) => Math.hypot(x, y) > 0.3).every((p) => Math.abs(curl2(VORTEX, p)) < 1e-5), 'vortex scalar curl 0');
const UNIT = (t) => [Math.cos(t), Math.sin(t)];
const VORTEX_W = lineIntegral(VORTEX, UNIT, 0, TAU);
assert(close(VORTEX_W, TAU, 1e-9), 'vortex circulation 2π');
/** Both cross partials of the vortex field are (y² − x²)/(x² + y²)², as beat 7 writes them out. */
const VPART = (x, y) => (y * y - x * x) / (x * x + y * y) ** 2;
assert(
  GRID2.filter(([x, y]) => Math.hypot(x, y) > 0.3).every(([x, y]) => close(partial((...q) => VORTEX(...q)[1], [x, y], 0), VPART(x, y), 1e-5) && close(partial((...q) => VORTEX(...q)[0], [x, y], 1), VPART(x, y), 1e-5)),
  'vortex Q_x = P_y = (y² − x²)/(x² + y²)²',
);
/** A circle that misses the hole (try-vortex) and the spots where the paddles sit. */
const AWAY_C = [1.3, 0.8];
const AWAY_R = 0.55;
const AWAY = (t) => [AWAY_C[0] + AWAY_R * Math.cos(t), AWAY_C[1] + AWAY_R * Math.sin(t)];
assert(Math.abs(lineIntegral(VORTEX, AWAY, 0, TAU)) < 1e-8 && Math.hypot(...AWAY_C) > AWAY_R, 'away circle gives 0');
const VORTEX_TEX = '\\vec F = \\dfrac{\\langle -y,\\ x\\rangle}{x^2 + y^2}';
const SPOTS7 = [[1.3, 0.9], [-1.1, -1.2]];

// ---------------------------------------------------------------- workout: polynomial potentials

/**
 * A polynomial in x, y, z as monomials { c, e: [a, b, k] } (c x^a y^b z^k), in display order. The fields of the
 * workout are gradients of such polynomials, differentiated exactly here; the keys are checked against a numeric
 * line integral along the segment from A to B.
 */
const VN = ['x', 'y', 'z'];
function tidy(terms) {
  const out = [];
  for (const t of terms) {
    const same = out.find((u) => u.e.every((v, i) => v === t.e[i]));
    if (same) same.c += t.c;
    else out.push({ c: t.c, e: t.e.slice() });
  }
  return out.filter((t) => t.c !== 0);
}
const dPoly = (terms, i) => tidy(terms.filter((t) => t.e[i] > 0).map((t) => ({ c: t.c * t.e[i], e: t.e.map((v, j) => (j === i ? v - 1 : v)) })));
const evalPoly = (terms, p) => terms.reduce((s, t) => s + t.c * t.e.reduce((m, a, i) => m * (p[i] ?? 0) ** a, 1), 0);
function polyStr(terms, tex) {
  if (!terms.length) return '0';
  return terms
    .map((t, i) => {
      const parts = t.e.map((a, j) => (a === 0 ? '' : a === 1 ? VN[j] : tex ? `${VN[j]}^{${a}}` : `${VN[j]}^${a}`)).filter(Boolean);
      const body = parts.join(tex ? '' : '*');
      const abs = Math.abs(t.c);
      const coef = abs === 1 && body ? '' : String(abs);
      const sign = i === 0 ? (t.c < 0 ? '-' : '') : t.c < 0 ? ' - ' : ' + ';
      return `${sign}${coef}${coef && body && !tex ? '*' : ''}${body}`;
    })
    .join('');
}
const polyTex = (terms) => polyStr(terms, true);
const polyText = (terms) => polyStr(terms, false);
/** The polynomial with the point's coordinates substituted, term by term: 1^{2}\cdot 2 + 3\cdot 1 + 2\cdot 2^{2}. */
function substTex(terms, p) {
  return terms
    .map((t, i) => {
      const fs = t.e.map((a, j) => (a === 0 ? '' : `${p[j] < 0 ? `(${p[j]})` : p[j]}${a === 1 ? '' : `^{${a}}`}`)).filter(Boolean);
      const abs = Math.abs(t.c);
      const body = [...(abs === 1 && fs.length ? [] : [String(abs)]), ...fs].join('\\cdot ');
      const sign = i === 0 ? (t.c < 0 ? '-' : '') : t.c < 0 ? ' - ' : ' + ';
      return `${sign}${body}`;
    })
    .join('');
}
/** "a + g'(y)" without a leading "0 +". */
const plusG = (terms, g) => (terms.length ? `${polyTex(terms)} + ${g}` : g);
const paren = (n) => (n < 0 ? `(${n})` : String(n));

function potItem({ terms, A, B }) {
  const dim = terms.some((t) => t.e[2] > 0) ? 3 : 2;
  const vars = VN.slice(0, dim);
  const F = vars.map((_, i) => dPoly(terms, i));
  const Fn = (...p) => F.map((c) => evalPoly(c, p));
  const fA = evalPoly(terms, A);
  const fB = evalPoly(terms, B);
  const val = fB - fA;
  const seg = (t) => A.map((a, i) => a + t * (B[i] - a));
  assert(close(lineIntegral(Fn, seg, 0, 1), val, 1e-7), `workout key ${polyText(terms)}`);
  const X = terms.filter((t) => t.e[0] > 0);
  const G = terms.filter((t) => t.e[0] === 0);
  const Ftex = `\\langle ${F.map(polyTex).join(',\\ ')}\\rangle`;
  const names = dim === 2 ? ['P', 'Q'] : ['P', 'Q', 'R'];
  const gArgs = dim === 2 ? 'y' : 'y, z';
  const pTex = polyTex(F[0]);
  const test =
    dim === 2
      ? `$P_y = ${polyTex(dPoly(F[0], 1))}$ and $Q_x = ${polyTex(dPoly(F[1], 0))}$. They match on all of $\\mathbb{R}^2$, which has no holes, so $\\vec F$ is conservative.`
      : `$\\operatorname{curl}\\vec F = \\langle R_y - Q_z,\\ P_z - R_x,\\ Q_x - P_y\\rangle = \\langle ${[[2, 1, 1, 2], [0, 2, 2, 0], [1, 0, 0, 1]].map(([a, i, b, j]) => `${polyTex(dPoly(F[a], i))} - ${polyTex(dPoly(F[b], j))}`).join(',\\ ')}\\rangle = \\vec 0$ on all of $\\mathbb{R}^3$, so $\\vec F$ is conservative.`;
  const match =
    dim === 2
      ? [`Differentiate in $y$ and match $Q$: $f_y = ${plusG(dPoly(X, 1), "g'(y)")} = ${polyTex(F[1])}$, so $g'(y) = ${polyTex(dPoly(G, 1))}$ and $g(y) = ${polyTex(G)}$.`]
      : [
          `Match $Q$: $f_y = ${plusG(dPoly(X, 1), 'g_y')} = ${polyTex(F[1])}$, so $g_y = ${polyTex(dPoly(G, 1))}$.`,
          `Match $R$: $f_z = ${plusG(dPoly(X, 2), 'g_z')} = ${polyTex(F[2])}$, so $g_z = ${polyTex(dPoly(G, 2))}$. Together: $g(y, z) = ${polyTex(G)}$.`,
        ];
  const origin = dim === 2 ? '(0,0)' : '(0,0,0)';
  return {
    prompt: `Show that $$\\vec F = ${Ftex}$$ is conservative, find a potential $f$ with $f${origin} = 0$, and evaluate $\\int_C \\vec F\\cdot d\\vec r$ along any path $C$ from $${pt(A)}$ to $${pt(B)}$. Enter the value of the integral.`,
    answer: { type: 'number', value: String(val) },
    hints: [
      dim === 2 ? `$P_y = Q_x = ${polyTex(dPoly(F[0], 1))}$.` : 'Check all three pairs: $R_y = Q_z$, $P_z = R_x$, $Q_x = P_y$.',
      `$f = \\int P\\,dx = ${polyTex(X)} + g(${gArgs})$: the "constant" may depend on the other variables.`,
      `Then $\\int_C \\vec F\\cdot d\\vec r = f${pt(B)} - f${pt(A)}$.`,
    ],
    solution: [
      `Write $\\vec F = \\langle ${names.join(', ')}\\rangle$. Test: ${test}`,
      `Integrate $P$ in $x$, holding the other variables fixed: $$f = \\int (${pTex})\\,dx = ${polyTex(X)} + g(${gArgs}).$$`,
      ...match,
      `So $f = ${polyTex(terms)}$. Check: $\\nabla f = ${Ftex} = \\vec F$.`,
      `Evaluate $f$ at the endpoints: $f${pt(B)} = ${substTex(terms, B)} = ${fB}$ and $f${pt(A)} = ${A.every((a) => a === 0) ? '' : `${substTex(terms, A)} = `}${fA}$.`,
      `By the fundamental theorem, for every path from $${pt(A)}$ to $${pt(B)}$: $$\\int_C \\vec F\\cdot d\\vec r = f${pt(B)} - f${pt(A)} = ${fB} - ${paren(fA)} = ${val}.$$`,
    ],
  };
}

const WO_TERMS = [{ c: 1, e: [2, 1, 0] }, { c: 3, e: [1, 0, 0] }, { c: 2, e: [0, 2, 0] }];
const WO_POT = potItem({ terms: WO_TERMS, A: [0, 0], B: [1, 2] });
/** Beat 6's potential xyz + y² as monomials, for the substitution line on stage. */
const POT6_TERMS = [{ c: 1, e: [1, 1, 1] }, { c: 1, e: [0, 2, 0] }];
assert(GRID3.every((p) => close(evalPoly(POT6_TERMS, p), POT6(...p))), 'POT6_TERMS is xyz + y²');
assert(WO_POT.answer.value === String(W4) && W4 === 13, "wo-potential is PLAN's 13");
assert(GRID2.every(([x, y]) => close(evalPoly(WO_TERMS, [x, y]), POT4(x, y))), 'workout f is beat 4\'s f');

function potGenerate(rand) {
  for (;;) {
    const three = rand.int(0, 2) === 0;
    const c = () => rand.pick([-3, -2, -1, 1, 2, 3]);
    const terms = three
      ? [
          { c: c(), e: [rand.int(1, 2), 1, 1] },
          { c: c(), e: [rand.int(1, 3), 0, 0] },
          rand.int(0, 1) ? { c: c(), e: [0, rand.int(1, 2), 0] } : { c: c(), e: [0, 0, rand.int(1, 2)] },
        ]
      : [
          { c: c(), e: [rand.int(1, 2), rand.int(1, 2), 0] },
          { c: c(), e: [rand.int(1, 3), 0, 0] },
          { c: c(), e: [0, rand.int(2, 3), 0] },
        ];
    const dim = three ? 3 : 2;
    const A = Array.from({ length: dim }, () => rand.int(-1, 1));
    const B = Array.from({ length: dim }, () => rand.int(-1, 2));
    if (A.every((a, i) => a === B[i])) continue;
    const val = evalPoly(terms, B) - evalPoly(terms, A);
    if (val === 0 || Math.abs(val) > 60) continue;
    return potItem({ terms, A, B });
  }
}

// ---------------------------------------------------------------- scene helpers

/** The square plane of beats 1 and 13 around A = (0, 0) and B = (1, 1). */
const ftcPlane = (s, o) => s.plane({ range: [-0.35, 1.45, -0.35, 1.45], step: 0.5, labels: false, names: ['x', 'y'], ...o });
/** The vortex plane: unit arrows (the field blows up at the hole) and the hole itself. */
function vortexPlane(s, { x, y, width, names = ['x', 'y'], visible = false }) {
  const p = s.plane({ x, y, width, range: [-2.2, 2.2, -2.2, 2.2], labels: false, names, visible });
  const arrows = p.vectorField(VORTEX, { step: 0.55, normalize: true, maxLen: 0.4, center: true, colorBy: null, color: C.blue, width: 2.5, visible });
  const hole = p.disk([0, 0], 0.14, { open: true, color: C.red, visible });
  return { p, arrows, hole };
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'path-independence',
  title: 'The fundamental theorem for line integrals',
  goals: [
    'Use the fundamental theorem $\\int_C \\nabla f\\cdot d\\vec r = f(B) - f(A)$; closed loops give $0$',
    'Test a field: conservative ⇔ path independent ⇔ zero circulation; on a domain without holes, $P_y = Q_x$ (or $\\operatorname{curl}\\vec F = \\vec 0$) is enough',
    'Find potentials by partial integration, with $+\\,g(y)$ instead of $+\\,C$, in two and three dimensions',
    'Explain the vortex field: zero curl, circulation $2\\pi$, because its domain has a hole',
  ],
  beats: [
    // 1
    {
      id: 'ftc-line',
      title: 'Only the endpoints matter',
      scene(s) {
        const p = ftcPlane(s, { x: 240, y: 315, width: 380, visible: false });
        const map = p.contours(POT1, LEVELS1, { labels: true, visible: false });
        const pA = p.point(A1, { color: C.ink, visible: false });
        const pB = p.point(B1, { color: C.ink, visible: false });
        // A below-left, clear of the routes and the loop; B in the gap between the contours 2 and 3 above it
        const lA = p.label(A1, 'A', { size: 34, anchor: 'below left', visible: false });
        const lB = p.label(B_LABEL, 'B', { size: 34, visible: false });
        const card = s.defCard({ kind: 'theorem', title: 'Fundamental theorem', x: 692, y: 100, tex: '\\int_C \\nabla f\\cdot d\\vec r = f(B) - f(A)', visible: false });
        const hyp = s.text('C piecewise smooth, ∇f continuous near C', { x: 700, y: 212, size: 30, width: 420, color: C.muted, visible: false });
        // only the first walker names its arrows: the others end on top of it at B
        const walk = (r, color, [x, y], t = [0, 1], labels = false) =>
          p.walker(F1, r, { t, Fscale: 0.08, tlen: 0.3, color, curveColor: color, fColor: C.blue, tColor: C.green, fLabel: labels ? '\\vec F' : null, tLabel: labels ? '\\vec T' : null, readout: { x, y }, readoutSize: 30, plot: false, arrows: 2, visible: false });
        const spots = [[600, 335], [815, 335], [600, 465]];
        const walkers = ROUTES.map(({ r, color }, i) => walk(r, color, spots[i], [0, 1], i === 0));
        const loop = walk(LOOP, C.yellow, [815, 465], [0, TAU]);
        const fx = s.tex(`f = ${POT1.tex}`, { x: 700, y: 282, size: 30, color: C.muted, visible: false });
        // why the theorem holds: the chain rule along r(t), then the one-variable fundamental theorem
        const drow = (t, y) => s.tex(t, { x: 470, y, size: 30, anchor: [0, 0.5], visible: false });
        const deriv = [
          drow('\\textstyle\\int_C \\nabla f\\cdot d\\vec r', 338),
          drow("\\textstyle = \\int_a^b \\nabla f(\\vec r(t))\\cdot\\vec r\\,'(t)\\,dt", 392),
          drow('\\textstyle = \\int_a^b \\dfrac{d}{dt}\\, f(\\vec r(t))\\,dt\\quad\\col{muted}{\\text{chain rule}}', 458),
          drow('= f(\\vec r(b)) - f(\\vec r(a))', 526),
        ];
        const fab = s.tex(`f${pt(B1)} - f${pt(A1)} = ${texNum(POT1(...B1))} - ${texNum(POT1(...A1))} = \\col{green}{${texNum(FTC1)}}`, { x: 700, y: 282, size: 30, visible: false });
        return { p, map, pA, pB, lA, lB, card, hyp, walkers, loop, fx, deriv, fab };
      },
      steps: [
        {
          say: 'Here is the contour map of $f = 3x + x^2y - y^3${f equals three x plus x squared y minus y cubed}, with two points $A${A} and $B${B}. If $\\vec F${F} is the gradient of $f${f}, the work along a path is just how much $f${f} changes. It\'s the fundamental theorem of calculus, along a path.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.fx.fadeIn());
            await o.map.draw();
            await s.all(o.pA.draw(), o.pB.draw(), o.lA.draw(), o.lB.draw());
            await o.card.reveal();
            await o.hyp.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'Why is it true? Parametrize $C${C} by $\\vec r(t)${r of t}, from $t = a${t equals a} to $t = b${t equals b}. By the chain rule, $\\nabla f(\\vec r(t))\\cdot\\vec r\\,\'(t)${grad f at r of t, dot r prime of t} is the derivative of $f(\\vec r(t))${f of r of t}, so the ordinary fundamental theorem of calculus gives $f${f} at the end minus $f${f} at the start.',
          do: async (s, o) => {
            for (const d of o.deriv) await d.write({ duration: 900 });
          },
          hold: 3000,
        },
        {
          say: 'Walk from $A${A} to $B${B} along three different routes. The running totals wander differently, but every one of them ends at the same number: three, which is $f(B) - f(A)${f of B minus f of A}.',
          do: async (s, o) => {
            await s.all(...o.deriv.map((d) => d.fadeOut()), o.hyp.fadeOut());
            await o.fx.moveTo(700, 225);
            for (const w of o.walkers) {
              await w.draw({ duration: 900 });
              await w.go(1, { duration: 2200 });
            }
            await o.fab.write();
          },
          hold: 2500,
        },
        {
          say: 'And a closed loop starts and ends at the same point, so its total is $f(A) - f(A)${f of A minus f of A}: zero.',
          do: async (s, o) => {
            await o.loop.draw({ duration: 1000 });
            await o.loop.go(TAU, { duration: 3600 });
          },
        },
      ],
    },

    // 2
    {
      id: 'test',
      title: 'Is it a gradient?',
      scene(s) {
        const card = s.defCard({ kind: 'theorem', title: 'The test ($f$ with continuous second partials)', x: 480, y: 100, width: 880, tex: '\\vec F = \\langle P, Q\\rangle = \\nabla f \\;\\Rightarrow\\; P_y = f_{xy} = f_{yx} = Q_x', visible: false });
        const row = (t, y) => s.tex(t, { x: 50, y, size: 32, anchor: [0, 0.5], visible: false });
        const r1 = row(`\\vec F = ${F1.tex}`, 222);
        const r1b = row(`P_y = (${F1.cs[0].tex})_y = 2x`, 274);
        const r1c = row(`Q_x = (${F1.cs[1].tex})_x = 2x\\ \\ \\col{green}{\\checkmark}`, 326);
        const r2 = row(`\\vec F = ${F2.tex}`, 392);
        const r2b = row(`P_y = (${F2.cs[0].tex})_y = x^2`, 444);
        const r2c = row(`Q_x = (${F2.cs[1].tex})_x = y \\ne x^2\\ \\ \\col{red}{\\times}`, 496);
        const r3 = s.tex('\\text{match, open, no holes} \\;\\Rightarrow\\; \\text{conservative}', { x: 50, y: 550, size: 30, anchor: [0, 0.5], color: C.green, visible: false });
        const p = s.plane({ x: 745, y: 360, width: 310, range: [-1.6, 1.6, -1.6, 1.6], labels: false, names: ['x', 'y'], visible: false });
        const arrows = p.vectorField(F1, { step: 0.4, maxLen: 0.34, visible: false });
        const wheels1 = SPOTS2.map((q) => p.paddle(q, F1, { size: 0.3, visible: false }));
        const wheels2 = SPOTS2.map((q) => p.paddle(q, F2, { size: 0.3, visible: false }));
        return { card, r1, r1b, r1c, r2, r2b, r2c, r3, p, arrows, wheels1, wheels2 };
      },
      steps: [
        {
          say: 'How can you tell if a field is a gradient? If $\\vec F = \\nabla f${F equals grad f}, then $P${P} is $f_x${f sub x} and $Q${Q} is $f_y${f sub y}, and Clairaut says the mixed partials agree. So $P_y${P sub y} must equal $Q_x${Q sub x}.',
          do: async (s, o) => {
            await o.card.reveal();
            await s.all(o.p.draw({ duration: 700 }), o.r1.write());
            await o.arrows.draw();
            await o.r1b.write();
            await o.r1c.write();
            await s.all(...o.wheels1.map((w) => w.fadeIn()));
            await s.all(...o.wheels1.map((w) => w.spin(1800)));
          },
          hold: 2500,
        },
        {
          say: 'Now $\\langle x^2y, xy\\rangle${the field x squared y, x y}: $P_y${P sub y} is $x^2${x squared}, but $Q_x${Q sub x} is $y${y}. They don\'t match, so it\'s not a gradient. Stop there. Paddle wheels in this field turn: it circulates.',
          do: async (s, o) => {
            await s.all(...o.wheels1.map((w) => w.fadeOut()));
            await s.all(o.r2.write(), o.arrows.setField(F2, { duration: 1400 }));
            await o.r2b.write();
            await o.r2c.write();
            await s.all(...o.wheels2.map((w) => w.fadeIn()));
            await s.all(...o.wheels2.map((w) => w.spin(3600)));
          },
          hold: 2500,
        },
        {
          say: 'If $P${P} and $Q${Q} have continuous partials and they match on an open domain without holes, like the whole plane, the field is conservative. We\'ll see in a moment why the holes matter.',
          do: async (s, o) => {
            await o.r3.write();
            const b1 = o.r1b.box();
            const b2 = o.r1c.box();
            const x0 = Math.min(b1.x, b2.x);
            await s.ring({ x: x0, y: b1.y, w: Math.max(b1.x + b1.w, b2.x + b2.w) - x0, h: b2.y + b2.h - b1.y }, { color: 'green', shape: 'box' });
          },
        },
      ],
    },

    // lab
    {
      id: 'lab-conservative',
      kind: 'lab',
      title: 'Testing a field in the lab',
      say: 'The line integral calculator runs the curl test and looks for a potential. See it pass on one field, then prove that another one fails.',
      prompt: 'The lab\u2019s **line integral calculator** tests $P_y = Q_x$, finds a potential $\\varphi$ when there is one and then uses $\\varphi(B) - \\varphi(A)$; without one it has to integrate along the curve.',
      tool: 'line-integral',
      hide: ['presets', 'notes', 'dim', 'r3', 'F3', 'Fmode', 'phi2', 'phi3', 'f2', 'f3'],
      example: {
        values: { dim: '2', Fmode: 'field', F2: ['3 + 2x y', 'x^2 - 3y^2'], r2: ['t', 't^2'], T: ['0', '1'], segment: true, levels: true },
        steps: [
          { note: '$\\vec F = \\langle 3 + 2xy, x^2 - 3y^2\\rangle$: $P_y = 2x = Q_x$, and the calculator finds $\\varphi = 3x + x^2y - y^3$. Along the parabola the work is $\\varphi(1, 1) - \\varphi(0, 0) = 3 - 0 = 3$, the same as along the straight segment.' },
          { note: 'A wilder path between the same points: still $3$.', values: { r2: ['sin(pi t/2)', 't^3'] } },
        ],
      },
      task: {
        prompt: 'The field is now $\\vec F = \\langle x^2y, xy\\rangle$, which fails the test. Show directly that it is **not conservative**: find a **closed** curve around which the work is not $0$.',
        start: { values: { F2: ['x^2 y', 'x y'] } },
        check(snap, h) {
          const r = snap.results;
          const v = snap.values;
          if (r.error) return r.error;
          if (typeof r.work !== 'number') return false;
          if (!h.sameExpr(v.F2?.[0], 'x^2 y', ['x', 'y']) || !h.sameExpr(v.F2?.[1], 'x y', ['x', 'y'])) return 'Keep the field $\\vec F = \\langle x^2y, xy\\rangle$ and change the curve.';
          if (!r.closed) return 'Make the curve closed: it has to end where it starts (a circle with $t$ from $0$ to $2\\pi$, say).';
          if (Math.abs(r.work) > 0.05) return true;
          return `The work around this loop is $${r.work.toFixed(4)}$, about $0$. Try a different loop.`;
        },
        hint: 'Try the unit circle: $\\vec r(t) = \\langle \\cos t, \\sin t\\rangle$, $0 \\le t \\le 2\\pi$.',
        solution: { values: { r2: ['cos t', 'sin t'], T: ['0', '2pi'] }, note: 'Around the unit circle the work is $-\\frac{\\pi}{4} \\approx -0.785$. A gradient field would give $0$ around every closed curve.' },
        success: '**Nonzero work around a loop.** For a gradient, $\\oint \\nabla\\varphi\\cdot d\\vec r = \\varphi(A) - \\varphi(A) = 0$, so one loop with work $\\ne 0$ proves the field is not conservative.',
      },
    },

    // 3
    {
      id: 'try-conservative',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Run the test on each field.',
      prompt: 'Which field is conservative on $\\mathbb{R}^2$?',
      answer: { type: 'choice', value: TRY_ANSWER[0] },
      choices: [
        { id: 'a', label: `$${TRY_FIELDS.a.tex}$`, why: '$P_y = x^2$ but $Q_x = y$: they differ, so it is not a gradient.' },
        { id: 'b', label: `$${TRY_FIELDS.b.tex}$`, why: 'Right: $P_y = 2x = Q_x$ on the whole plane, which has no holes. A potential is $x^2y + 3x + 2y^2$.' },
        { id: 'c', label: `$${TRY_FIELDS.c.tex}$`, why: '$P_y = 1$ but $Q_x = -1$: it rotates, and its circulation around a circle is not zero.' },
        { id: 'd', label: `$${TRY_FIELDS.d.tex}$`, why: '$P_x = 1 = Q_y$, but that is the wrong pair. The test compares $P_y = 0$ with $Q_x = 1$, and they differ.' },
      ],
      hint: 'Compute $P_y$ (differentiate the first component in $y$) and $Q_x$ (the second in $x$) for each.',
      solution: [
        'Conservative on the whole plane means $P_y = Q_x$ everywhere (the plane has no holes, so the test is enough).',
        '(a) $P_y = x^2$, $Q_x = y$. (b) $P_y = 2x$, $Q_x = 2x$. (c) $P_y = 1$, $Q_x = -1$. (d) $P_y = 0$, $Q_x = 1$ (the matching $P_x = Q_y$ is not the test).',
        'Only **(b)** passes. Indeed $\\nabla(x^2y + 3x + 2y^2) = \\langle 2xy + 3, x^2 + 4y\\rangle$.',
      ],
    },

    // 4
    {
      id: 'find-potential',
      title: 'Finding f',
      scene(s) {
        const pad = s.scratch({ x: 40, y: 40, w: 520, h: 525, title: `$P = ${F4.cs[0].tex},\\ \\ Q = ${F4.cs[1].tex}$`, visible: false });
        const p = s.plane({ x: 755, y: 285, width: 290, range: [-0.5, 2.2, -0.5, 3.0], labels: false, names: ['x', 'y'], visible: false });
        // no arrows on the y-axis column: they would sit on the axis and run into its name
        const arrows = p.vectorField(F4, { step: 0.45, maxLen: 0.36, domain: [0.2, 2.2, -0.5, 3.0], visible: false });
        // f = 13 meets x = 0 at y ≈ 2.55, below the y name; 18 would bend into that corner
        const map = p.contours(POT4, [2, 5, 9, 13], { labels: true, visible: false });
        const w = p.walker(F4, (t) => [B4[0] * t, B4[1] * t], { t: [0, 1], Fscale: 0.05, tlen: 0.35, color: C.ink, curveColor: C.yellow, tColor: C.green, fLabel: null, tLabel: null, readout: { x: 755, y: 500 }, readoutSize: 30, plot: false, arrows: 1, visible: false });
        return { pad, p, arrows, map, w };
      },
      steps: [
        {
          say: 'This field passed the test, so let\'s find its potential. Integrate $P${P} with respect to $x${x}. The constant of integration can depend on $y${y}, because $y${y} was held fixed: call it $g(y)${g of y}.',
          do: async (s, o) => {
            await s.all(o.pad.reveal(), o.p.draw({ duration: 700 }));
            await o.arrows.draw({ duration: 900 });
            await o.pad.add(`f = \\int (${F4.cs[0].tex})\\,dx`, { tex: true });
            await o.pad.add(`= ${XPART4.tex} + \\col{yellow}{g(y)}`, { tex: true, color: 'blue' });
          },
          hold: 2000,
        },
        {
          say: 'Now differentiate in $y${y} and match the second component, $Q${Q}. The $x^2${x squared} terms agree, which leaves $g\'(y) = 4y${g prime of y equals four y}, so $g = 2y^2${g equals two y squared}.',
          do: async (s, o) => {
            await o.pad.add(`f_y = x^{2} + g'(y) = ${F4.cs[1].tex}`, { tex: true, color: 'blue' });
            await o.pad.add(`g'(y) = 4 y \\;\\Rightarrow\\; g(y) = ${G4.tex}`, { tex: true, color: 'blue' });
            await o.pad.add(`f = ${POT4.tex}`, { tex: true, color: 'green' });
          },
          hold: 2500,
        },
        {
          say: 'Check by taking the gradient: you get $\\vec F${F} back. And the contours of $f${f} cross the arrows at right angles, as level curves of a potential must.',
          do: async (s, o) => {
            await o.pad.add(`\\nabla f = ${F4.tex}\\ \\checkmark`, { tex: true, color: 'green' });
            await o.map.draw();
          },
        },
        {
          say: 'So the work from $(0, 0)${zero, zero} to $(1, 2)${one, two}, along any path at all, is $f(1, 2) - f(0, 0)${f of one, two, minus f of zero, zero}: thirteen.',
          do: async (s, o) => {
            await o.w.draw({ duration: 900 });
            await o.w.go(1, { duration: 2200 });
            await o.pad.add(`f${pt(B4)} = ${WO_TERMS.map((t) => texNum(evalPoly([t], B4))).join(' + ')} = ${texNum(POT4(...B4))}`, { tex: true });
            await o.pad.add(`f${pt(B4)} - f${pt(A4)} = \\col{green}{${texNum(W4)}}`, { tex: true });
          },
          hold: 2500,
        },
      ],
    },

    // 5
    {
      id: 'fill-potential',
      kind: 'blanks',
      title: 'Find the potential',
      say: 'Now you find one. It\'s the field from the start of the lecture.',
      prompt: `Find a potential for $$\\vec F = ${F1.tex} = \\nabla f$$ (any one: constants don't matter; type it like \`x^2y - 3y\`), then use it for the line integral.`,
      lines: [
        ['f = ', { id: 'f', answer: { type: 'expr', value: POT1.text, vars: XY, upToConstant: true }, hint: 'Integrate $3 + 2xy$ in $x$, then fix the $g(y)$ with the second component.' }],
        [`\\int_C \\vec F\\cdot d\\vec r \\text{ from } ${pt(A1)} \\text{ to } ${pt(B1)} = `, { id: 'w', answer: { type: 'number', value: String(FTC1) }, hint: '$f(1,1) - f(0,0)$.' }],
      ],
      solution: [
        `$f = \\int (3 + 2xy)\\,dx = 3x + x^2y + g(y)$. Then $f_y = x^2 + g'(y)$ must equal $x^2 - 3y^2$, so $g'(y) = -3y^2$ and $g = -y^3$: $f = ${POT1.tex}$ (plus any constant).`,
        `$\\int_C \\vec F\\cdot d\\vec r = f(1,1) - f(0,0) = ${texNum(POT1(...B1))} - ${texNum(POT1(...A1))} = ${texNum(FTC1)}$, for every path from $(0,0)$ to $(1,1)$.`,
      ],
    },

    // 6
    {
      id: 'potential-3d',
      title: 'Three dimensions',
      scene(s) {
        const row = (t, y, color) => s.tex(t, { x: 45, y, size: 30, anchor: [0, 0.5], color, visible: false });
        const rows = [
          row(`\\vec F = \\langle P, Q, R\\rangle = ${F6.tex}`, 60),
          row('\\nabla\\times\\vec F = \\langle R_y - Q_z,\\ P_z - R_x,\\ Q_x - P_y\\rangle', 112, C.muted),
          row('\\phantom{\\nabla\\times\\vec F} = \\langle x - x,\\ y - y,\\ z - z\\rangle = \\vec 0', 162),
          row(`f = \\int ${F6.cs[0].tex}\\,dx = xyz + \\col{yellow}{g(y, z)}`, 230),
          row(`f_y = xz + g_y = ${F6.cs[1].tex} \\Rightarrow g_y = 2y`, 294),
          row(`f_z = xy + g_z = ${F6.cs[2].tex} \\Rightarrow g_z = 0`, 349),
          row(`g(y, z) = y^{2} \\;\\Rightarrow\\; f = ${POT6.tex}`, 404, C.green),
          row(`f${pt(B6)} = ${substTex(POT6_TERMS, B6)} = ${XYZ6} + ${Y6}`, 464),
          row(`f${pt(B6)} - f(0,0,0) = ${texNum(POT6(...B6))} - 0 = \\col{green}{${texNum(W6)}}`, 522),
        ];
        const sp = s.space3d({ x: 745, y: 320, size: 340, range: [[0, 1.4], [0, 2.4], [0, 3.4]], ticks: 1, floor: true, yaw: -35, pitch: 20, visible: false });
        const arrows = sp.field(F6, { grid: [3, 3, 3], bounds: [[0.1, 1.3], [0.2, 2.2], [0.3, 3.1]], scale: 0.09, visible: false });
        const paths = PATHS6.map((r, i) => sp.curve(r, { t: [0, 1], color: [C.teal, C.orange][i], width: 4.5, arrows: 1, visible: false }));
        const end = sp.point(B6, { color: C.ink, r: 7, visible: false });
        const endL = sp.label3d(B6, `${pt(B6)}`, { size: 30, anchor: 'left', offset: [12, 0], backing: true, visible: false });
        return { rows, sp, arrows, paths, end, endL };
      },
      steps: [
        {
          say: 'The same idea works in space. Take $\\vec F = \\langle yz, xz + 2y, xy\\rangle${F equals the field y z, x z plus two y, x y}. Its curl is zero on all of space, which has no holes, so it\'s conservative. In space, by the way, a missing point is not a hole in this sense; a missing line, like the z-axis, is.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await o.arrows.grow();
            await o.rows[1].write({ duration: 1200 });
            await o.rows[2].write({ duration: 1200 });
          },
          hold: 2500,
        },
        {
          say: 'Integrate the first component in $x${x}. Now the leftover can depend on both $y${y} and $z${z}: call it $g(y, z)${g of y and z}.',
          do: async (s, o) => {
            await o.rows[3].write();
          },
        },
        {
          say: 'Differentiate in $y${y} and match the second component: the $xz${x z} terms agree, so $g_y = 2y${g sub y equals two y}.',
          do: async (s, o) => {
            await o.rows[4].write();
          },
        },
        {
          say: 'Differentiate in $z${z} and match the third: $g_z = 0${g sub z equals zero}. So $g = y^2${g equals y squared}, and $f = xyz + y^2${f equals x y z plus y squared}.',
          do: async (s, o) => {
            await o.rows[5].write();
            await o.rows[6].write();
          },
          hold: 2000,
        },
        {
          say: 'From the origin to $(1, 2, 3)${one, two, three} the work is $6 + 4${six plus four}: ten, along the straight path, the curved one, or any other.',
          do: async (s, o) => {
            await s.all(o.end.fadeIn(), o.endL.fadeIn(), o.arrows.fadeOut());
            await o.paths[0].trace({ duration: 1300 });
            await o.paths[1].trace({ duration: 1600 });
            await o.rows[7].write();
            await o.rows[8].write();
            await o.sp.orbit(-25, 4200);
          },
        },
      ],
    },

    // 7
    {
      id: 'vortex',
      title: 'The field that breaks the rule',
      scene(s) {
        const { p, arrows, hole } = vortexPlane(s, { x: 275, y: 290, width: 450 });
        const wheels = SPOTS7.map((q) => p.paddle(q, VORTEX, { size: 0.32, visible: false }));
        // no name on the plot's vertical axis: it would sit on the graph at height 1; the readout above names F·r'
        const w = p.walker(VORTEX, UNIT, { t: [0, TAU], Fscale: 0.45, tlen: 0.45, color: C.ink, curveColor: C.orange, tColor: C.green, fLabel: null, against: 't', readout: { x: 745, y: 160 }, readoutSize: 30, plot: { x: 745, y: 445, width: 320, height: 180, names: ['t', null] }, arrows: 3, visible: false });
        const def = s.tex(VORTEX_TEX, { x: 745, y: 75, size: 30, visible: false });
        // the cross partials, worked (quotient rule): both equal (y² − x²)/(x² + y²)²
        const crow = (t, y, color) => s.tex(t, { x: 540, y, size: 30, anchor: [0, 0.5], color, visible: false });
        const parts = [
          crow('Q_x = \\frac{(x^2 + y^2) - 2x^2}{(x^2 + y^2)^2}', 165),
          crow('\\phantom{Q_x} = \\frac{y^2 - x^2}{(x^2 + y^2)^2}', 255),
          crow('P_y = \\frac{-(x^2 + y^2) + 2y^2}{(x^2 + y^2)^2}', 345),
          crow('\\phantom{P_y} = \\frac{y^2 - x^2}{(x^2 + y^2)^2}', 435),
        ];
        const curl = s.tex('Q_x - P_y = 0', { x: 745, y: 522, size: 32, visible: false });
        const total = s.tex(`\\oint_C \\vec F\\cdot d\\vec r = ${texNum(VORTEX_W)} \\ne 0`, { x: 745, y: 285, size: 32, color: C.yellow, visible: false });
        // the same 2π on paper, below the total once the walker's plot and readouts are gone
        const circRow = (t, y, color) => s.tex(t, { x: 512, y, size: 30, anchor: [0, 0.5], color, visible: false });
        const circ = [
          circRow('\\vec r = \\langle \\cos t, \\sin t\\rangle', 240),
          circRow("\\vec r\\,' = \\langle -\\sin t, \\cos t\\rangle", 290),
          circRow('x^2 + y^2 = \\cos^2 t + \\sin^2 t', 340, C.muted),
          circRow('\\vec F(\\vec r(t)) = \\langle -\\sin t, \\cos t\\rangle', 390),
          circRow("\\vec F\\cdot\\vec r\\,' = \\sin^2 t + \\cos^2 t = 1", 440),
          circRow(`\\textstyle\\oint_C \\vec F\\cdot d\\vec r = \\int_0^{2\\pi} 1\\,dt = \\col{green}{${texNum(VORTEX_W)}}`, 500),
        ];
        const why = s.text('a hole: not simply connected', { x: 275, y: 548, size: 30, color: C.red, visible: false });
        return { p, arrows, hole, wheels, w, def, parts, curl, total, circ, why };
      },
      steps: [
        {
          say: 'This is the vortex field: it swirls around the origin, where it isn\'t defined. Work out $Q_x - P_y${Q sub x minus P sub y} and you get zero, at every point where the field exists. Paddle wheels here don\'t turn.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.def.fadeIn());
            await s.all(o.arrows.draw(), o.hole.draw());
            for (const r of o.parts) await r.write({ duration: 700 });
            await o.curl.write();
            await s.all(...o.wheels.map((w) => w.fadeIn()));
            await s.all(...o.wheels.map((w) => w.spin(2400)));
          },
          hold: 3000,
        },
        {
          say: 'So it should be conservative. But walk once around the unit circle: the field pushes you along the whole way, $\\vec F\\cdot\\vec r\\,\'${F dot r prime} is one at every instant, and the work is two pi, not zero.',
          do: async (s, o) => {
            await s.all(...o.wheels.map((w) => w.fadeOut()), ...o.parts.map((r) => r.fadeOut()));
            await o.curl.moveTo(745, 285);
            await o.w.draw({ duration: 1200 });
            await o.w.go(TAU, { duration: 4200 });
            await s.all(o.curl.fadeOut(), o.total.write());
          },
        },
        {
          say: 'On paper: on the unit circle $x^2 + y^2 = 1${x squared plus y squared is one}, so $\\vec F(\\vec r(t))${F of r of t} is $\\langle -\\sin t, \\cos t\\rangle${the vector minus sine t, cosine t}, exactly $\\vec r\\,\'(t)${r prime of t}. Their dot product is $\\sin^2 t + \\cos^2 t = 1${sine squared t plus cosine squared t, which is one}, and integrating one from $0${zero} to $2\\pi${two pi} gives $2\\pi${two pi}.',
          do: async (s, o) => {
            await s.all(o.w.plot.fadeOut(), o.w.rd1.mob.fadeOut(), o.w.rd2.mob.fadeOut(), o.total.moveTo(745, 170));
            for (const r of o.circ) await r.write({ duration: 800 });
          },
          hold: 3000,
        },
        {
          say: 'The catch is the hole at the origin. The test only works on a domain without holes, a simply connected one. A loop around this hole can\'t be shrunk to a point without leaving the domain.',
          do: async (s, o) => {
            await o.hole.indicate();
            await s.ring(o.hole, { color: 'red', pad: 14 });
            await o.why.fadeIn();
          },
        },
      ],
    },

    // 8
    {
      id: 'try-vortex',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. This circle stays away from the hole.',
      prompt: 'Around a circle that does **not** enclose the origin (like the orange one), the vortex field\'s circulation $\\oint_C \\vec F\\cdot d\\vec r$ is:',
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 640, range: [-0.8, 2.4, -0.8, 2.0], labels: false, names: null });
        // no arrows below the x-axis, so the hole's label has room there
        p.vectorField(VORTEX, { step: 0.4, domain: [-0.8, 2.4, -0.2, 2.0], normalize: true, maxLen: 0.3, colorBy: null, color: C.blue, width: 4, head: 16 });
        p.disk([0, 0], 0.1, { open: true, color: C.red, width: 4 });
        p.parametric(AWAY, { t: [0, TAU], color: C.orange, width: 8, arrows: 2 });
        p.label([0.06, -0.1], '\\text{hole}', { size: 56, color: C.red, anchor: 'below right' });
      },
      answer: { type: 'choice', value: '0' },
      choices: [
        { id: '0', label: '$0$', why: 'Right: a disk around that circle misses the hole, so it is a domain with no holes where $Q_x = P_y$. There the field is conservative, and every loop gives $0$.' },
        { id: '2pi', label: '$2\\pi$', why: 'Only loops that go around the hole pick up $2\\pi$.' },
        { id: 'depends', label: 'It depends on the radius of the circle', why: 'Inside a hole-free region every closed loop gives the same answer: $0$, whatever its size.' },
      ],
      hint: 'Can you find a region without holes that contains the circle?',
      solution: [
        'The circle lies inside a disk that does not contain the origin. That disk has no holes and the field is defined on all of it, with $Q_x - P_y = 0$.',
        'So on that disk the field is conservative (there it is the gradient of the polar angle $\\theta$, measured on a branch that does not jump), and every closed loop inside gives $0$.',
        `Checked numerically for the orange circle (center $${pt(AWAY_C)}$, radius $${AWAY_R}$): the circulation is $0$. Only loops around the origin give $2\\pi$.`,
      ],
    },

    // 9
    {
      id: 'equivalences',
      title: 'Four ways to say conservative',
      scene(s) {
        const box = (tex, x, y, w, color = C.blue) => {
          const t = s.tex(tex, { x, y, size: 30, visible: false });
          const r = s.rect(x - w / 2, y - 42, w, 84, { radius: 12, color, width: 3, visible: false });
          return s.group(r, t);
        };
        // box widths fit their text with ≥ 12 px padding; 85 px gaps hold the ⟺ arrows; the row is centered
        const W = [160, 300, 235], GAP = 85;
        const x0 = (960 - W[0] - W[1] - W[2] - 2 * GAP) / 2;
        const cx = [x0 + W[0] / 2, x0 + W[0] + GAP + W[1] / 2, x0 + W[0] + W[1] + 2 * GAP + W[2] / 2];
        const A = box('\\vec F = \\nabla f', cx[0], 120, W[0]);
        const B = box('\\text{path independent}', cx[1], 120, W[1]);
        const Cb = s.group(box('\\textstyle\\oint_C \\vec F\\cdot d\\vec r = 0', cx[2], 120, W[2]), s.text('for every loop C', { x: cx[2], y: 185, size: 30, color: C.muted, visible: false }));
        const eq = [x0 + W[0] + GAP / 2, x0 + W[0] + W[1] + 1.5 * GAP].map((x) => s.tex('\\Longleftrightarrow', { x, y: 120, size: 32, visible: false }));
        const D = box('\\operatorname{curl}\\vec F = \\vec 0', cx[1], 330, 260, C.purple);
        const down = s.arrow(cx[1] - 40, 168, cx[1] - 40, 284, { color: C.ink, width: 3.5, visible: false });
        const up = s.arrow(cx[1] + 40, 284, cx[1] + 40, 168, { color: C.ink, width: 3.5, dash: true, visible: false });
        const always = s.text('always', { x: cx[1] - 55, y: 208, size: 30, anchor: [1, 0.5], color: C.muted, visible: false });
        const ident = s.tex('\\nabla\\times(\\nabla f) = \\vec 0', { x: cx[1] - 55, y: 250, size: 28, anchor: [1, 0.5], color: C.muted, visible: false });
        const holes = s.text('if the domain has no holes', { x: cx[1] + 55, y: 226, size: 30, anchor: [0, 0.5], color: C.yellow, visible: false });
        const card = s.defCard({ kind: 'note', title: 'Strategy for $\\int_C \\vec F\\cdot d\\vec r$', x: 480, y: 480, width: 880, body: '**Test first** ($P_y = Q_x$, or curl). **Conservative:** find $f$, answer $f(B) - f(A)$. **Not conservative:** parametrize and integrate.', visible: false });
        return { A, B, Cb, eq, D, down, up, always, ident, holes, card };
      },
      steps: [
        {
          say: 'Three statements that mean the same thing. $\\vec F${F} is a gradient. Its line integrals depend only on the endpoints. And every closed loop gives zero. Each one implies the others.',
          do: async (s, o) => {
            await o.A.fadeIn();
            await s.all(o.eq[0].fadeIn(), o.B.fadeIn({ delay: 200 }));
            await s.all(o.eq[1].fadeIn(), o.Cb.fadeIn({ delay: 200 }));
          },
        },
        {
          say: 'The fourth way, zero curl, always follows from the others: a gradient has zero curl, since its mixed partials agree. Going back up needs more: zero curl is guaranteed to give a gradient only when the domain has no holes.',
          do: async (s, o) => {
            await o.down.draw();
            await s.all(o.always.fadeIn(), o.ident.fadeIn(), o.D.fadeIn());
            await o.up.draw();
            await o.holes.fadeIn();
          },
        },
        {
          say: 'That gives a strategy. Test first. If the field is conservative, find $f${f} and subtract. If not, parametrize and integrate.',
          do: async (s, o) => {
            await o.card.reveal();
          },
        },
      ],
    },

    // 10
    {
      id: 'mistake-g',
      title: 'The trap: + C instead of + g(y)',
      scene(s) {
        const row = (t, y, o = {}) => s.tex(t, { x: 60, y, size: 36, anchor: [0, 0.5], visible: false, ...o });
        const given = row(`\\vec F = ${F4.tex}`, 80);
        const bad = row(`f = ${XPART4.tex} + \\;\\part{c}{C}`, 160, { color: C.yellow });
        const grad = row(`\\nabla f = \\langle f_x, f_y\\rangle = ${WRONG4.tex}`, 240);
        const miss = row(`\\ne ${'\\langle 2 x y + 3,\\ x^{2} + \\;\\part{m}{4 y}\\;\\rangle'}`, 310);
        const good = row(`f = ${XPART4.tex} + \\col{yellow}{g(y)}`, 395);
        const fy = row(`f_y = x^{2} + g'(y) = ${F4.cs[1].tex} \\;\\Rightarrow\\; g'(y) = 4y`, 460);
        const fix = row(`g(y) = ${G4.tex} \\;\\Rightarrow\\; f = ${POT4.tex}\\ \\ \\col{green}{\\checkmark}`, 525);
        return { given, bad, grad, miss, good, fy, fix };
      },
      steps: [
        {
          say: 'Here\'s the trap: integrate $P${P} in $x${x}, then write plus $C${C}, as in single-variable calculus.',
          do: async (s, o) => {
            await o.given.write();
            await o.bad.write();
            await s.ring([o.bad, 'c'], { color: 'yellow' });
          },
        },
        {
          say: 'The gradient check catches it. This $f${f} gives back $x^2${x squared} in the second slot, not $x^2 + 4y${x squared plus four y}: the pure $y${y} term is lost, because a constant can\'t depend on $y${y}.',
          do: async (s, o) => {
            await o.grad.write();
            await o.miss.write();
            await s.ring([o.miss, 'm'], { color: 'red' });
            await s.strike(o.bad, { color: 'red' });
          },
        },
        {
          say: 'Write plus $g(y)${g of y}, a function of the variables you held fixed, and let the second component tell you what it is.',
          do: async (s, o) => {
            await o.good.write();
            await o.fy.write();
            await o.fix.write();
          },
          hold: 2500,
        },
      ],
    },

    // 11
    {
      id: 'wo-potential',
      kind: 'workout',
      title: 'Work it out',
      say: 'Do the whole routine on paper: test, find the potential, then use it.',
      ...WO_POT,
      generate: potGenerate,
    },

    // 12
    {
      id: 'cp-conservative',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before we wrap up, explain this in your own words.',
      prompt: 'Why is $\\oint_C \\nabla f\\cdot d\\vec r = 0$ for every closed curve $C$, and why doesn\'t the vortex field (zero curl, circulation $2\\pi$) contradict the curl test?',
      points: [
        'The fundamental theorem gives $\\int_C \\nabla f\\cdot d\\vec r = f(B) - f(A)$, and on a closed loop $B = A$, so the result is $0$',
        'The curl test (or $P_y = Q_x$) only guarantees a conservative field on a simply connected domain: one without holes',
        'The vortex field is undefined at the origin, so its domain has a hole; loops around the hole can have nonzero circulation',
        'Loops that do not go around the hole still give $0$',
      ],
    },

    // 13
    {
      id: 'summary-conservative',
      title: 'What you have now',
      scene(s) {
        const p1 = ftcPlane(s, { x: 175, y: 255, width: 250, visible: false });
        const map = p1.contours(POT1, LEVELS1, { visible: false });
        const routes = ROUTES.map(({ r, color }) => p1.parametric(r, { t: [0, 1], color, width: 4, arrows: 1, visible: false }));
        const mid = [
          s.tex('P_y = Q_x\\ ?', { x: 480, y: 165, size: 36, visible: false }),
          s.tex('f = \\int P\\,dx + \\col{yellow}{g(y)}', { x: 480, y: 260, size: 32, visible: false }),
          s.tex('f(B) - f(A)', { x: 480, y: 355, size: 36, color: C.green, visible: false }),
        ];
        const v = vortexPlane(s, { x: 785, y: 255, width: 250, names: null });
        const caps = ['only endpoints matter', 'test, then find f', 'holes matter'].map((t, i) => s.text(t, { x: [175, 480, 785][i], y: 430, size: 30, visible: false }));
        const next = s.text('Next: flux through surfaces', { x: 480, y: 520, size: 32, color: C.muted, visible: false });
        return { p1, map, routes, mid, v, caps, next };
      },
      steps: [
        {
          say: 'For a gradient field, only the endpoints matter: the work is $f(B) - f(A)${f of B minus f of A}, and every closed loop gives zero.',
          do: async (s, o) => {
            await o.p1.draw({ duration: 500 });
            await s.all(o.map.draw({ duration: 900 }), o.caps[0].fadeIn());
            await s.stagger(o.routes.map((r) => () => r.draw({ duration: 700 })), 300);
          },
        },
        {
          say: 'To use it, test the cross partials, then find $f${f} by integrating, with plus $g(y)${g of y}, not plus $C${C}.',
          do: async (s, o) => {
            await s.stagger(o.mid.map((m) => () => m.write({ duration: 700 })), 600);
            await o.caps[1].fadeIn();
          },
        },
        {
          say: 'And holes matter: zero curl guarantees a conservative field only on a domain without holes. Next, we leave curves behind and measure flow through surfaces: flux.',
          do: async (s, o) => {
            await o.v.p.draw({ duration: 500 });
            await s.all(o.v.arrows.draw({ duration: 900 }), o.v.hole.draw(), o.caps[2].fadeIn());
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
