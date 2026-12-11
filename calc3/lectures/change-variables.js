/**
 * Lecture 26 · Change of variables and the Jacobian (Workbook 4.4). Design: calc3/PLAN.md § 26.
 * Every value on stage and every answer key is computed below with core/calc.js (integrate, integrate2, jacobian,
 * bisect) and exact fractions (core/frac.js), and checked against the closed forms the narration speaks; a mismatch
 * throws when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { F } from '../../lectern/src/core/frac.js';
import { integrate, integrate2, jacobian, bisect, texNum } from '../../lectern/src/core/calc.js';
import { compile } from '../../lectern/src/core/expr.js';

// ---------------------------------------------------------------- checks

const close = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
function assert(ok, what) {
  if (!ok) throw new Error(`change-variables: ${what}`);
}
/** An exact answer string (what a learner types), checked against the computed value. */
function keyed(text, value, what) {
  const v = compile(text)();
  assert(close(v, value), `${what}: ${text} = ${v}, computed ${value}`);
  return text;
}
const det2 = ([[a, b], [c, d]]) => a * d - b * c;
const det3 = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
/** |det DT| at a point, numerically. */
const absJ = (T, p) => Math.abs(det2(jacobian(T, p)));
/** Shoelace area of a closed polygon [[x, y], …]. */
const polyArea = (pts) => Math.abs(pts.reduce((s, [x, y], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; return s + x * y2 - x2 * y; }, 0)) / 2;
/** The image of the rectangle [u0, u0 + du] × [v0, v0 + dv] under T, as a polygon (n points per side). */
function tileImage(T, [u0, v0], [du, dv], n = 40) {
  const pts = [];
  for (let i = 0; i < n; i++) pts.push(T(u0 + (du * i) / n, v0));
  for (let i = 0; i < n; i++) pts.push(T(u0 + du, v0 + (dv * i) / n));
  for (let i = 0; i < n; i++) pts.push(T(u0 + du - (du * i) / n, v0 + dv));
  for (let i = 0; i < n; i++) pts.push(T(u0, v0 + dv - (dv * i) / n));
  return pts;
}
const UV = [[0.3, 0.4], [1.1, 1.7], [1.9, 0.6], [0.7, 1.2]];
const dfrac = (tex) => tex.replaceAll('\\frac', '\\dfrac');

// ---------------------------------------------------------------- data

/** Beats 1, 3, 8, 13: u = x + y, v = x − y on the parallelogram 0 ≤ x + y ≤ 2, 0 ≤ x − y ≤ 2. */
const T1 = (u, v) => [(u + v) / 2, (u - v) / 2];
const S1 = (x, y) => [x + y, x - y];
for (const [u, v] of UV) assert(S1(...T1(u, v)).every((c, i) => close(c, [u, v][i])), 'T1 inverts S1');
const J_INV1_NUM = det2(jacobian(S1, [0.4, 0.7])); // ∂(u,v)/∂(x,y)
assert(close(J_INV1_NUM, -2), 'inverse Jacobian −2');
const J_INV1 = Math.round(J_INV1_NUM); // −2, exact for the TeX
const J1 = 1 / Math.abs(J_INV1); // 1/2
assert(UV.every((p) => close(absJ(T1, p), J1)), 'the reciprocal: |det DT| = 1/2');
const PAR = [{ x: [0, 1], y: [(x) => -x, (x) => x] }, { x: [1, 2], y: [(x) => x - 2, (x) => 2 - x] }];
const sumOver = (f, pieces) => pieces.reduce((s, p) => s + integrate2(f, ...p.x, ...p.y), 0);
const EX1 = sumOver((x, y) => (x + y) ** 2, PAR); // the given integral, in x and y
const EX1_UV = integrate2((u, v) => u * u * J1, 0, 2, 0, 2);
assert(close(EX1, EX1_UV), 'change of variables gives the xy value');
keyed('8/3', EX1_UV, 'cov example');
const EX1_WRONG = integrate2((u, v) => u * u * Math.abs(J_INV1), 0, 2, 0, 2);
keyed('32/3', EX1_WRONG, 'the upside-down Jacobian');
assert(close(EX1_WRONG / EX1, 4), 'off by a factor of four');
const AREA_R1 = sumOver(() => 1, PAR); // 2
const AREA_S1 = 4;
assert(jacobian(S1, [0.4, 0.7]).flat().every((x, i) => close(x, [1, 1, 1, -1][i])), 'the entries of D(u, v)');
// beat 3, evaluated: inner ∫ u²/2 du = 4/3 (the antiderivative u³/6), then v over [0, 2] doubles it
const EX1_INNER = integrate((u) => u * u * J1, 0, 2);
assert(close(2 ** 3 / (3 * Math.abs(J_INV1)), EX1_INNER) && close(2 * EX1_INNER, EX1_UV), 'cov example, inner then outer');
const EX1_WRONG_INNER = integrate((u) => u * u * Math.abs(J_INV1), 0, 2); // 16/3
assert(close(2 * EX1_WRONG_INNER, EX1_WRONG), 'the upside-down Jacobian, inner then outer');

/** Beat 4: x = u + v, y = u − v. */
const T4 = (u, v) => [u + v, u - v];
const J4 = absJ(T4, [0.3, 0.8]);
keyed('2', J4, 'try-jacobian');

/** Beat 5: the unit disk stretched to an ellipse, x = a u, y = b v. */
const EA = 3, EB = 2;
const TE = (u, v) => [EA * u, EB * v];
const JE = absJ(TE, [0.2, 0.5]);
assert(close(JE, EA * EB), 'ellipse Jacobian ab');
const ELL = integrate2(() => 1, -EA, EA, (x) => -EB * Math.sqrt(Math.max(0, 1 - (x / EA) ** 2)), (x) => EB * Math.sqrt(Math.max(0, 1 - (x / EA) ** 2)));
keyed('6pi', ELL, 'ellipse area');

/** Beat 6: 1 ≤ x + y ≤ 3, −1 ≤ x − y ≤ 1; ∬ (x + y) dA. */
const SQ6 = [{ x: [0, 1], y: [(x) => 1 - x, (x) => x + 1] }, { x: [1, 2], y: [(x) => x - 1, (x) => 3 - x] }];
const FC = sumOver((x, y) => x + y, SQ6);
assert(close(integrate2((u) => u * J1, 1, 3, -1, 1), FC), 'fill-cov by both routes');
keyed('4', FC, 'fill-cov');
const FC_U = integrate((u) => u, 1, 3); // 4
const FC_INNER = FC_U * J1; // 2, then v over [−1, 1] doubles it
assert(close(FC_U, 4) && close(2 * FC_INNER, FC), 'fill-cov, inner then outer');

/** Beats 2, 7: u = xy, v = y/x on 1 ≤ xy ≤ 4, 1 ≤ y/x ≤ 2; T2 is its inverse. */
const T2 = (u, v) => [Math.sqrt(u / v), Math.sqrt(u * v)];
const S2 = (x, y) => [x * y, y / x];
const U2 = [1, 4], V2 = [1, 2];
for (const [u, v] of [[1.5, 1.2], [3.1, 1.8]]) assert(S2(...T2(u, v)).every((c, i) => close(c, [u, v][i])), 'T2 inverts S2');
const J_INV2 = (x, y) => det2(jacobian(S2, [x, y])); // 2y/x = 2v
for (const [x, y] of [[1.2, 1.5], [1.5, 2.6]]) assert(close(J_INV2(x, y), (2 * y) / x), 'inverse Jacobian 2y/x');
for (const [u, v] of [[1.5, 1.2], [3.1, 1.8]]) assert(close(absJ(T2, [u, v]), 1 / (2 * v)), '|det DT| = 1/(2v)');
const AREA2 = integrate2((u, v) => 1 / (2 * v), ...U2, ...V2);
keyed('(3/2)ln(2)', AREA2, 'hyperbola region area');
const AREA2_INNER = integrate((v) => 1 / (2 * v), ...V2); // (ln 2)/2
assert(close(AREA2_INNER, Math.LN2 / 2) && close((U2[1] - U2[0]) * AREA2_INNER, AREA2), 'hyperbola area, inner then outer');
/** DT for T2 by hand (beat 2): x_u = 1/(2√(uv)), x_v = −√u/(2v√v), y_u = √v/(2√u), y_v = √u/(2√v). */
const DT2 = (u, v) => [[1 / (2 * Math.sqrt(u * v)), -Math.sqrt(u) / (2 * v * Math.sqrt(v))], [Math.sqrt(v) / (2 * Math.sqrt(u)), Math.sqrt(u) / (2 * Math.sqrt(v))]];
for (const [u, v] of [[1.5, 1.2], [3.1, 1.8], [2.2, 1.3]]) {
  const D = DT2(u, v);
  assert(jacobian(T2, [u, v]).every((row, i) => row.every((x, j) => close(x, D[i][j], 1e-5))), 'T2 partials by hand');
  assert(close(D[0][0] * D[1][1], 1 / (4 * v)) && close(D[0][1] * D[1][0], -1 / (4 * v)), 'x_u y_v = 1/(4v), x_v y_u = −1/(4v)');
}
{
  // the region directly in x and y: corners where the lines meet the hyperbolas
  const xa = bisect((x) => x * 2 * x - 1, 0.1, 1), xb = bisect((x) => x * x - 1, 0.5, 2), xc = bisect((x) => x * 2 * x - 4, 1, 2), xd = bisect((x) => x * x - 4, 1, 3);
  const direct = integrate2(() => 1, xa, xb, (x) => 1 / x, (x) => 2 * x) + integrate2(() => 1, xb, xc, (x) => x, (x) => 2 * x) + integrate2(() => 1, xc, xd, (x) => x, (x) => 4 / x);
  assert(close(direct, AREA2), 'hyperbola region area, directly');
}
/** The tile of beat 2 and its image: area ratio → |det DT(u0, v0)|. */
const TILE0 = [2.2, 1.3];
const TILES = [[0.6, 0.3], [0.15, 0.075]];
const RATIO = TILES.map((d) => polyArea(tileImage(T2, TILE0, d)) / (d[0] * d[1]));
const J_AT = absJ(T2, TILE0);
assert(close(J_AT, 1 / (2 * TILE0[1])), 'J at the tile');
assert(Math.abs(RATIO[1] - J_AT) < Math.abs(RATIO[0] - J_AT) / 2 && Math.abs(RATIO[1] - J_AT) < 0.015, 'smaller tiles approach |J|');

/** Beat 9: the triangle x, y ≥ 0, x + y ≤ 4 under x = u + v, y = u − v. */
const TRI9 = integrate2((x, y) => x + y, 0, 4, 0, (x) => 4 - x);
const TRI9_UV = integrate2((u, v) => 2 * u * J4, 0, 2, (u) => -u, (u) => u);
assert(close(TRI9, TRI9_UV), 'try-cov-region both ways');
keyed('64/3', TRI9, 'try-cov-region value');
for (const u of [0.4, 1.3]) assert(close(integrate(() => 2 * u * J4, -u, u), 8 * u * u), 'try-cov-region inner 8u²');
assert(close(integrate((u) => 8 * u * u, 0, 2), TRI9), 'try-cov-region outer');
for (const x of [0.5, 1.7, 3.2]) assert(close(integrate((y) => x + y, 0, 4 - x), (16 - x * x) / 2), 'try-cov-region direct inner');
assert(close(integrate((x) => (16 - x * x) / 2, 0, 4), TRI9), 'try-cov-region direct outer');

/** Beat 10: the cylindrical and spherical Jacobians. */
const CYL = (r, t, z) => [r * Math.cos(t), r * Math.sin(t), z];
const SPH = (rho, t, phi) => [rho * Math.sin(phi) * Math.cos(t), rho * Math.sin(phi) * Math.sin(t), rho * Math.cos(phi)];
for (const [a, b, c] of [[1.3, 0.7, 0.4], [0.6, 2.2, 1.1]]) {
  assert(close(det3(jacobian(CYL, [a, b, c])), a), 'cylindrical Jacobian r');
  assert(close(Math.abs(det3(jacobian(SPH, [a, b, c]))), a * a * Math.sin(c)), 'spherical Jacobian rho^2 sin phi');
}

// ---------------------------------------------------------------- workout: a Jacobian determinant

/** p/q as a coefficient in typed text and TeX, for a monomial `m` (empty m = a constant). */
const fr = (q) => F(q);
function termText(q, m, first) {
  const neg = q.n < 0n;
  const a = neg ? q.neg() : q;
  const num = a.n === 1n && m ? '' : String(a.n);
  const body = a.d === 1n ? `${num}${m}` : `${num}${m}/${a.d}`;
  return first ? `${neg ? '-' : ''}${body}` : ` ${neg ? '-' : '+'} ${body}`;
}
function termTex(q, m, first) {
  const neg = q.n < 0n;
  const a = neg ? q.neg() : q;
  const c = a.d === 1n ? (a.n === 1n && m ? '' : String(a.n)) : `\\frac{${a.n}}{${a.d}}`;
  return first ? `${neg ? '-' : ''}${c}${m}` : ` ${neg ? '-' : '+'} ${c}${m}`;
}
const polyText = (terms) => terms.filter(([q]) => q.n !== 0n).map(([q, m], i) => termText(q, m, i === 0)).join('') || '0';
const polyTex = (terms) => terms.filter(([q]) => q.n !== 0n).map(([q, m], i) => termTex(q, m, i === 0)).join('') || '0';

/** x = a u² + b v², y = c u + d v²: DT = [[2au, 2bv], [c, 2dv]], det DT = 4ad uv − 2bc v. */
function jacItem({ a, b, c, d }) {
  [a, b, c, d] = [a, b, c, d].map(fr);
  const A = a.mul(d).mul(4), B = b.mul(c).mul(-2);
  const xTex = polyTex([[a, 'u^2'], [b, 'v^2']]), yTex = polyTex([[c, 'u'], [d, 'v^2']]);
  const key = polyText([[A, 'uv'], [B, 'v']]);
  const T = (u, v) => [Number(a.n) / Number(a.d) * u * u + Number(b.n) / Number(b.d) * v * v, Number(c.n) / Number(c.d) * u + Number(d.n) / Number(d.d) * v * v];
  const k = compile(key, ['u', 'v']);
  for (const [u, v] of UV) assert(close(det2(jacobian(T, [u, v])), k(u, v)), `wo-cov ${key}`);
  const m11 = polyTex([[a.mul(2), 'u']]), m12 = polyTex([[b.mul(2), 'v']]), m21 = polyTex([[c, '']]), m22 = polyTex([[d.mul(2), 'v']]);
  const detTex = polyTex([[A, 'uv'], [B, 'v']]);
  return {
    prompt: `For $T(u,v) = \\left(${xTex},\\ ${yTex}\\right)$, compute the derivative matrix $DT$ and the Jacobian determinant $\\det DT = \\partial(x,y)/\\partial(u,v)$. Enter the determinant, an expression in $u$ and $v$.`,
    answer: { type: 'expr', value: key, vars: ['u', 'v'] },
    hints: [
      `The rows of $DT$ are the gradients of $x$ and $y$: $DT = \\begin{bmatrix} x_u & x_v \\\\ y_u & y_v \\end{bmatrix} = \\begin{bmatrix} ${m11} & ${m12} \\\\ ${m21} & ${m22} \\end{bmatrix}$.`,
      `$\\det DT = x_u y_v - x_v y_u = (${m11})(${m22}) - (${m12})(${m21})$.`,
    ],
    solution: [
      `With $x = ${xTex}$ and $y = ${yTex}$: $x_u = ${m11}$, $x_v = ${m12}$, $y_u = ${m21}$, $y_v = ${m22}$.`,
      `$$DT = \\begin{bmatrix} ${m11} & ${m12} \\\\ ${m21} & ${m22} \\end{bmatrix}$$`,
      `$$\\det DT = x_u y_v - x_v y_u = (${m11})(${m22}) - (${m12})(${m21}) = ${polyTex([[a.mul(d).mul(4), 'uv']])} - \\left(${polyTex([[b.mul(c).mul(2), 'v']])}\\right) = ${detTex}.$$`,
      `In a change of variables the area factor is the absolute value $\\left|${detTex}\\right|$.`,
    ],
  };
}
const WO_COV = jacItem({ a: '1/2', b: '-1/2', c: '1/2', d: '1/2' });
assert(close(compile(WO_COV.answer.value, ['u', 'v'])(1.3, 0.7), 1.3 * 0.7 + 0.7 / 2), 'wo-cov is PLAN\'s uv + v/2');

// ---------------------------------------------------------------- scene helpers

const L = { x: 46, anchor: [0, 0.5] };
/** Grid lines of a (u, v) rectangle as parametric curves in a plane, optionally carried by a map T. */
function gridLines(p, T, [u0, u1], [v0, v1], { nu = 3, nv = 3, visible = false } = {}) {
  const id = T ?? ((u, v) => [u, v]);
  const us = Array.from({ length: nu }, (_, i) => u0 + ((u1 - u0) * (i + 1)) / (nu + 1));
  const vs = Array.from({ length: nv }, (_, i) => v0 + ((v1 - v0) * (i + 1)) / (nv + 1));
  return [
    ...us.map((u) => p.parametric((t) => id(u, t), { t: [v0, v1], color: C.orange, width: 2.5, visible })),
    ...vs.map((v) => p.parametric((t) => id(t, v), { t: [u0, u1], color: C.teal, width: 2.5, visible })),
  ];
}
/** The four sides of T([u0, u1] × [v0, v1]): u = const in orange, v = const in teal (the region's boundary, coloured). */
function sideLines(p, T, [u0, u1], [v0, v1], { visible = false } = {}) {
  return [
    ...[u0, u1].map((u) => p.parametric((t) => T(u, t), { t: [v0, v1], color: C.orange, width: 4, visible })),
    ...[v0, v1].map((v) => p.parametric((t) => T(t, v), { t: [u0, u1], color: C.teal, width: 4, visible })),
  ];
}
const drawAll = (s, objs, opts) => s.all(...objs.map((o) => o.draw(opts)));

// ---------------------------------------------------------------- the lecture

export default {
  id: 'change-variables',
  title: 'Change of variables and the Jacobian',
  goals: [
    'A map $T(u,v) = (x(u,v), y(u,v))$ sends a simple region $S$ onto $R$; a small $du\\,dv$ rectangle becomes (nearly) a parallelogram of area $\\left|\\frac{\\partial(x,y)}{\\partial(u,v)}\\right|du\\,dv$',
    '$\\iint_R f\\,dA = \\iint_S f(T(u,v))\\,|\\det DT|\\,du\\,dv$; choosing $u, v$ from the boundary of $R$',
    'The reciprocal shortcut $\\frac{\\partial(x,y)}{\\partial(u,v)} = 1\\big/\\frac{\\partial(u,v)}{\\partial(x,y)}$, and the 3D version',
  ],
  beats: [
    // 1
    {
      id: 'warp',
      title: 'Straightening a region',
      scene(s) {
        const xy = s.plane({ x: 250, y: 262, width: 360, range: [-0.6, 2.6, -1.5, 1.6], labels: false, names: ['x', 'y'], visible: false });
        const R = xy.tile([0, 0], [2, 2], { map: T1, color: C.blue, n: 4, visible: false });
        const sides = sideLines(xy, T1, [0, 2], [0, 2]);
        const uv = s.plane({ x: 720, y: 255, width: 300, range: [-0.5, 2.6, -1.4, 2.6], labels: false, names: ['u', 'v'], visible: false });
        const Rc = uv.tile([0, 0], [2, 2], { map: T1, color: C.blue, n: 4, visible: false });
        const lines = gridLines(uv, T1, [0, 2], [0, 2]);
        const capL = s.tex('\\begin{aligned} R:\\ &\\col{orange}{0 \\le x + y \\le 2}\\\\ &\\col{teal}{0 \\le x - y \\le 2}\\end{aligned}', { x: 250, y: 505, size: 30, visible: false });
        const capR = s.tex('\\begin{aligned} S:\\ &\\col{orange}{0 \\le u \\le 2}\\\\ &\\col{teal}{0 \\le v \\le 2}\\end{aligned}', { x: 720, y: 505, size: 30, visible: false });
        const uvDef = s.tex('\\col{orange}{u = x + y},\\ \\ \\col{teal}{v = x - y}', { x: 250, y: 52, size: 30, visible: false });
        return { xy, R, sides, uv, Rc, lines, capL, capR, uvDef };
      },
      steps: [
        {
          say: 'Here\'s a parallelogram. In $x${x} and $y${y} it\'s awkward: its corners would split it into two pieces for either order of integration. But look at its sides. The two orange ones are lines where $x + y${x plus y} is constant, and the two teal ones are lines where $x - y${x minus y} is constant.',
          do: async (s, o) => {
            await o.xy.draw({ duration: 700 });
            await o.R.draw();
            await drawAll(s, o.sides, { duration: 700 });
            await o.capL.fadeIn();
          },
        },
        {
          say: 'So name those quantities. Call $x + y${x plus y} $u${u}, and $x - y${x minus y} $v${v}. Copy the region into a second plane, the $uv${u v}-plane, along with the lines where $u${u} is constant, in orange, and where $v${v} is constant, in teal.',
          do: async (s, o) => {
            await o.uvDef.write();
            await o.uv.draw({ duration: 700 });
            await o.Rc.draw();
            await drawAll(s, o.lines, { duration: 900 });
          },
        },
        {
          say: 'Now watch it straighten. Lines of constant $u${u} turn vertical, lines of constant $v${v} turn horizontal, and the four sides land on $u = 0${u equals zero}, $u = 2${u equals two}, $v = 0${v equals zero} and $v = 2${v equals two}: a square.',
          do: async (s, o) => {
            await o.uv.applyMap(S1, { duration: 2600, grid: false });
            await o.capR.fadeIn();
          },
        },
      ],
    },

    // 2
    {
      id: 'jacobian-tile',
      title: 'How area stretches',
      scene(s) {
        const uv = s.plane({ x: 250, y: 190, width: 400, range: [-0.3, 4.5, -0.3, 2.5], labels: false, names: ['u', 'v'], visible: false });
        const S = uv.region({ x: U2, y: V2 }, { color: C.blue, visible: false });
        const uvLines = gridLines(uv, null, U2, V2, { nu: 2, nv: 1 });
        const t0 = uv.tile(TILE0, TILES[0], { color: C.yellow, visible: false });
        const t1 = uv.tile(TILE0, TILES[1], { color: C.yellow, visible: false });
        const xy = s.plane({ x: 735, y: 270, width: 300, range: [-0.2, 2.4, -0.2, 3.1], labels: false, names: ['x', 'y'], visible: false });
        const R = xy.tile([U2[0], V2[0]], [U2[1] - U2[0], V2[1] - V2[0]], { map: T2, color: C.blue, n: 40, visible: false });
        const xyLines = gridLines(xy, T2, U2, V2, { nu: 2, nv: 1 });
        const i0 = xy.tile(TILE0, TILES[0], { map: T2, color: C.yellow, visible: false });
        const i1 = xy.tile(TILE0, TILES[1], { map: T2, color: C.yellow, visible: false });
        const par = i0.jacobian({ map: T2, labels: ['T_u\\,du', 'T_v\\,dv'], color: C.purple, visible: false });
        const map = s.tex('T(u, v) = \\left(\\sqrt{u/v},\\ \\sqrt{uv}\\right)', { x: 250, y: 365, size: 30, visible: false });
        const r0 = s.tex(`\\frac{\\text{area of image}}{du\\,dv} \\approx ${texNum(+RATIO[0].toFixed(3))}`, { x: 250, y: 440, size: 30, visible: false });
        const r1 = s.tex(`\\text{smaller tile: } \\approx ${texNum(+RATIO[1].toFixed(3))}`, { x: 250, y: 520, size: 30, visible: false });
        const card = s.defCard({ kind: 'definition', title: 'The Jacobian', x: 250, y: 450, width: 440, size: 30,
          tex: '\\dfrac{\\partial(x,y)}{\\partial(u,v)} = \\det\\begin{bmatrix} x_u & x_v \\\\ y_u & y_v \\end{bmatrix}', visible: false });
        const jv = s.tex(`|\\det DT| = \\frac{1}{2v} \\approx ${texNum(+J_AT.toFixed(3))}`, { x: 720, y: 515, size: 30, color: C.purple, visible: false });
        const pw = s.tex('x = u^{1/2}v^{-1/2},\\ \\ y = u^{1/2}v^{1/2}', { x: 480, y: 275, size: 30, visible: false });
        const dt = s.tex('DT = \\frac12\\begin{bmatrix} u^{-1/2}v^{-1/2} & -u^{1/2}v^{-3/2} \\\\ u^{-1/2}v^{1/2} & u^{1/2}v^{-1/2} \\end{bmatrix}', { x: 480, y: 370, size: 30, visible: false });
        const det = s.tex('\\det DT = x_u y_v - x_v y_u = \\frac{1}{4v} - \\left(-\\frac{1}{4v}\\right) = \\col{purple}{\\frac{1}{2v}}', { x: 480, y: 485, size: 30, visible: false });
        return { uv, S, uvLines, t0, t1, xy, R, xyLines, i0, i1, par, map, r0, r1, card, jv, pw, dt, det };
      },
      steps: [
        {
          say: 'Take a map $T${T} from the $uv${u v}-plane to the $xy${x y}-plane. This one bends some grid lines into curves. Mark a small rectangle in the $uv${u v}-plane and follow it across. Its image is a small curved patch.',
          do: async (s, o) => {
            await s.all(o.uv.draw({ duration: 700 }), o.xy.draw({ duration: 700 }), o.map.fadeIn());
            await s.all(o.S.draw(), o.R.draw());
            await s.all(drawAll(s, o.uvLines), drawAll(s, o.xyLines));
            await o.t0.draw();
            await o.i0.draw();
          },
        },
        {
          say: 'Up close, the patch is nearly a parallelogram, with sides $T_u\\,du${T sub u d u} and $T_v\\,dv${T sub v d v}: the partial derivatives times the step sizes.',
          do: async (s, o) => {
            await o.par.draw();
          },
        },
        {
          say: 'Divide the patch\'s area by $du\\,dv${d u d v}, then shrink the rectangle: the ratio closes in on the size of a two by two determinant, here $\\frac{1}{2v}${one over two v}.',
          do: async (s, o) => {
            await o.r0.write();
            await s.all(o.t0.animate({ opacity: 0.35 }), o.i0.animate({ opacity: 0.35 }), o.t1.draw(), o.i1.draw());
            await o.r1.write();
            await o.jv.write();
          },
          hold: 2500,
        },
        {
          say: 'That determinant is the Jacobian of $x${x} and $y${y} with respect to $u${u} and $v${v}. Its absolute value is the area-stretch factor: how much a tiny bit of area grows or shrinks under the map.',
          do: async (s, o) => {
            await s.all(o.r0.fadeOut(), o.r1.fadeOut(), o.map.fadeOut());
            await o.card.reveal();
          },
          hold: 2500,
        },
        {
          say: 'Let\'s compute it for this map. Write $x${x} as $u^{1/2}v^{-1/2}${u to the one half times v to the minus one half} and $y${y} as $u^{1/2}v^{1/2}${u to the one half times v to the one half}, then take the four partial derivatives. They fill $DT${D T}, the derivative matrix: one row for $x${x}, one for $y${y}.',
          do: async (s, o) => {
            await s.all(o.uv.fadeOut(), o.xy.fadeOut(), o.jv.fadeOut(), o.card.moveTo(480, 140));
            await o.pw.write();
            await o.dt.write({ duration: 1600 });
          },
          hold: 3000,
        },
        {
          say: 'Diagonal product minus off-diagonal product: $\\frac{1}{4v}${one over four v}, minus negative $\\frac{1}{4v}${one over four v}. That\'s $\\frac{1}{2v}${one over two v}, exactly what the shrinking tiles were closing in on.',
          do: async (s, o) => {
            await o.det.write({ duration: 1300 });
          },
        },
      ],
    },

    // 3
    {
      id: 'cov-formula',
      title: 'The formula and the example',
      scene(s) {
        const card = s.defCard({ kind: 'theorem', title: 'Change of variables', x: 480, y: 100, width: 880, size: 30,
          tex: '\\iint_R f(x,y)\\,dA = \\iint_S f\\big(T(u,v)\\big)\\,|\\det DT|\\,du\\,dv', visible: false });
        const pad = s.scratch({ x: 40, y: 175, w: 610, h: 395, title: 'Example: $\\iint_R (x+y)^2\\,dA$', visible: false });
        const uv = s.plane({ x: 790, y: 345, width: 230, range: [-0.4, 2.5, -0.4, 2.5], labels: false, names: ['u', 'v'], visible: false });
        const S = uv.region({ x: [0, 2], y: [0, 2] }, { color: C.blue, visible: false });
        const lab = s.tex('S:\\ 0 \\le u, v \\le 2', { x: 790, y: 512, size: 30, visible: false });
        return { card, pad, uv, S, lab };
      },
      steps: [
        {
          say: 'Here\'s the theorem. To change variables you translate three things: the integrand, written in $u${u} and $v${v}; the region, which becomes $S${S}; and $dA${d A}, which becomes the Jacobian factor times $du\\,dv${d u d v}.',
          do: async (s, o) => {
            await o.card.reveal();
          },
          hold: 2500,
        },
        {
          say: 'Try it on the parallelogram from the start, with the integrand $(x + y)^2${x plus y, squared}. The integrand becomes $u^2${u squared}. The region\'s inequalities become $u${u} and $v${v} each from zero to two: the square $S${S}.',
          do: async (s, o) => {
            await o.pad.reveal();
            await o.pad.add('u = x + y,\\ \\ v = x - y', { tex: true });
            await o.pad.add('(x + y)^2 = u^2', { tex: true, color: 'blue' });
            await o.pad.add('0 \\le x + y \\le 2\\ \\Rightarrow\\ 0 \\le u \\le 2', { tex: true, color: 'blue' });
            await o.pad.add('0 \\le x - y \\le 2\\ \\Rightarrow\\ 0 \\le v \\le 2', { tex: true, color: 'blue' });
            await o.uv.draw({ duration: 600 });
            await s.all(o.S.draw(), o.lab.fadeIn());
          },
          hold: 2500,
        },
        {
          say: 'Here we\'re given $u${u} and $v${v} in terms of $x${x} and $y${y}, not the other way round. So take the Jacobian of the inverse map, minus two, and flip it: one half.',
          do: async (s, o) => {
            await s.all(o.pad.clear(), o.pad.retitle('$u = x + y$, $v = x - y$; want $|\\det DT| = |\\partial(x,y)/\\partial(u,v)|$'));
            await o.pad.add(dfrac('\\frac{\\partial(u,v)}{\\partial(x,y)} = \\det\\begin{bmatrix}1&1\\\\1&-1\\end{bmatrix}'), { tex: true });
            await o.pad.add(`= (1)(-1) - (1)(1) = ${J_INV1}`, { tex: true, indent: 1 });
            await o.pad.add(dfrac(`\\Rightarrow\\ \\left|\\frac{\\partial(x,y)}{\\partial(u,v)}\\right| = \\frac{1}{|${J_INV1}|} = ${texNum(J1)}`), { tex: true, color: 'yellow' });
          },
          hold: 2500,
        },
        {
          say: 'Now set up the integral over the square: $u^2${u squared} times one half, with $u${u} and $v${v} each from zero to two.',
          do: async (s, o) => {
            await s.all(o.pad.clear(), o.pad.retitle('$|\\det DT| = 1/2$, $S$: $0 \\le u, v \\le 2$'));
            await o.pad.add('\\iint_R (x+y)^2\\,dA', { tex: true });
            await o.pad.add(dfrac(`= \\int_0^2\\!\\!\\int_0^2 u^2\\cdot ${texNum(J1)}\\,du\\,dv`), { tex: true, indent: 1 });
          },
          hold: 2000,
        },
        {
          say: 'Inside, $\\frac{u^2}{2}${u squared over two} integrates to $\\frac{u^3}{6}${u cubed over six}: four thirds from zero to two. Outside, $v${v} runs over an interval of length two, so the answer is eight thirds.',
          do: async (s, o) => {
            await o.pad.add(dfrac(`\\int_0^2 \\frac{u^2}{2}\\,du = \\Big[\\frac{u^3}{6}\\Big]_0^2 = ${texNum(EX1_INNER)}`), { tex: true });
            await o.pad.add(dfrac(`\\int_0^2 ${texNum(EX1_INNER)}\\,dv = \\col{green}{${texNum(EX1_UV)}}`), { tex: true });
          },
          hold: 3000,
        },
      ],
    },

    // 4
    {
      id: 'try-jacobian',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn: one determinant, then its absolute value.',
      prompt: 'For $x = u + v$, $y = u - v$, find the area factor $\\left|\\dfrac{\\partial(x,y)}{\\partial(u,v)}\\right|$.',
      figure(s) {
        const uv = s.plane({ x: 215, y: 300, width: 300, range: [-0.6, 1.8, -1.4, 1.8], labels: false, names: ['u', 'v'] });
        uv.tile([0, 0], [1, 1], { color: C.orange });
        uv.label([0.5, 0.5], '1', { size: 54, color: C.orange });
        const xy = s.plane({ x: 700, y: 300, width: 400, range: [-0.6, 2.6, -1.4, 1.8], labels: false, names: ['x', 'y'] });
        xy.tile([0, 0], [1, 1], { map: T4, color: C.blue, n: 4 });
        xy.label(T4(0.5, 0.5), '?', { size: 60, color: C.blue });
        s.tex('\\longrightarrow', { x: 432, y: uv.toStage([0, 0.5])[1], size: 60 });
      },
      answer: { type: 'number', value: keyed('2', J4, 'try key') },
      hint: '$DT = \\begin{bmatrix}x_u & x_v\\\\ y_u & y_v\\end{bmatrix} = \\begin{bmatrix}1&1\\\\1&-1\\end{bmatrix}$.',
      solution: [
        '$\\dfrac{\\partial(x,y)}{\\partial(u,v)} = \\det\\begin{bmatrix}1&1\\\\1&-1\\end{bmatrix} = (1)(-1) - (1)(1) = -2$.',
        `The area factor is its absolute value: $${texNum(J4)}$. The unit square goes to the parallelogram with corners ${[[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => `$(${T4(u, v).join(', ')})$`).join(', ')}, whose area is $${texNum(J4)}$.`,
        'Compare the worked example: there $u = x + y$, $v = x - y$ was the inverse of this map, and the factor was $\\frac12$, the reciprocal.',
      ],
    },

    // 5
    {
      id: 'ellipse',
      title: 'The area of an ellipse',
      scene(s) {
        const p = s.plane({ x: 705, y: 300, width: 420, range: [-3.6, 3.6, -2.7, 2.7], labels: false, names: null, visible: false });
        const D = p.region({ theta: [0, 2 * Math.PI], r: [1] }, { color: C.blue, visible: false });
        const r0 = s.tex('D:\\ u^2 + v^2 \\le 1,\\ \\ \\text{area } \\pi', { ...L, y: 90, size: 32, visible: false });
        const r1 = s.tex(`x = au,\\ \\ y = bv`, { ...L, y: 165, size: 30, visible: false });
        const r2 = s.tex('\\frac{\\partial(x,y)}{\\partial(u,v)} = \\det\\begin{bmatrix}a&0\\\\0&b\\end{bmatrix} = ab', { ...L, y: 260, size: 30, visible: false });
        const r3 = s.tex('\\text{Area} = \\iint_D ab\\,du\\,dv', { ...L, y: 365, size: 30, visible: false });
        const r3b = s.tex('= ab\\cdot(\\text{area of } D) = \\col{green}{\\pi ab}', { ...L, y: 435, size: 30, visible: false });
        const r4 = s.tex(`a = ${EA},\\ b = ${EB}:\\ \\ \\pi\\cdot ${EA}\\cdot ${EB} = ${texNum(ELL)}`, { ...L, y: 505, size: 30, visible: false });
        const cap = s.tex(`a = ${EA},\\ \\ b = ${EB}`, { x: 705, y: 520, size: 30, color: C.muted, visible: false });
        return { p, D, r0, r1, r2, r3, r3b, r4, cap };
      },
      steps: [
        {
          say: 'Start with the unit disk in the $uv${u v}-plane, area $\\pi${pi}. Stretch it: $x = au${x equals a u}, $y = bv${y equals b v}, here by three and by two.',
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            await s.all(o.D.draw(), o.r0.write());
            await s.all(o.r1.write(), o.cap.fadeIn());
          },
        },
        {
          say: 'The disk becomes the ellipse, and every grid square becomes an $a${a} by $b${b} rectangle. The Jacobian is $ab${a b} everywhere, so areas get multiplied by $ab${a b}.',
          do: async (s, o) => {
            await o.p.applyMap(TE, { duration: 2600 });
            await o.r2.write({ duration: 1300 });
          },
        },
        {
          say: 'So the area of the ellipse is $\\pi ab${pi a b}. With three and two, six $\\pi${pi}.',
          do: async (s, o) => {
            await o.r3.write();
            await o.r3b.write();
            await o.r4.write();
          },
        },
      ],
    },

    // 6
    {
      id: 'fill-cov',
      kind: 'blanks',
      title: 'Fill in the factor',
      say: 'Same substitution as before. What\'s the factor, and what\'s the integral?',
      prompt: 'Let $R$ be the region $1 \\le x + y \\le 3$, $-1 \\le x - y \\le 1$. With $u = x + y$, $v = x - y$, finish the change of variables.',
      figure(s) {
        const p = s.plane({ x: 250, y: 300, width: 400, range: [-0.6, 2.6, -0.6, 2.6], labels: false, names: ['x', 'y'] });
        p.tile([1, -1], [2, 2], { map: T1, color: C.blue, n: 4 });
        sideLines(p, T1, [1, 3], [-1, 1], { visible: true });
        s.tex('\\col{orange}{1 \\le x + y \\le 3}', { x: 690, y: 250, size: 48 });
        s.tex('\\col{teal}{-1 \\le x - y \\le 1}', { x: 690, y: 350, size: 48 });
      },
      lines: [
        [{ tex: 'dA = \\blank{J}\\,du\\,dv', blanks: { J: { answer: { type: 'number', value: keyed('1/2', J1, 'fill factor key') }, width: 2.4, hint: '$\\frac{\\partial(u,v)}{\\partial(x,y)} = -2$. Which way round does the formula need it?' } } }],
        [{ tex: '\\iint_R (x + y)\\,dA = \\blank{val}', blanks: { val: { answer: { type: 'number', value: keyed('4', FC, 'fill key') }, width: 2.2, hint: 'The integral is $\\int_{-1}^{1}\\!\\int_1^3 u\\cdot(\\text{factor})\\,du\\,dv$; $\\int_1^3 u\\,du = 4$, and $v$ runs over an interval of length $2$.' } } }],
      ],
      solution: [
        `The integrand is $x + y = u$. The region: $1 \\le x + y \\le 3$ is $1 \\le u \\le 3$, and $-1 \\le x - y \\le 1$ is $-1 \\le v \\le 1$.`,
        `$\\frac{\\partial(u,v)}{\\partial(x,y)} = \\det\\begin{bmatrix}1&1\\\\1&-1\\end{bmatrix} = (1)(-1) - (1)(1) = -2$, so $\\left|\\frac{\\partial(x,y)}{\\partial(u,v)}\\right| = \\frac{1}{|-2|} = \\frac{1}{2}$ and $dA = \\frac12\\,du\\,dv$.`,
        `$$\\iint_R (x + y)\\,dA = \\int_{-1}^{1}\\!\\int_1^3 u\\cdot\\frac12\\,du\\,dv.$$`,
        `Inner: $\\int_1^3 \\frac{u}{2}\\,du = \\Big[\\frac{u^2}{4}\\Big]_1^3 = \\frac94 - \\frac14 = ${texNum(FC_INNER)}$. Outer: $\\int_{-1}^{1} ${texNum(FC_INNER)}\\,dv = ${texNum(FC)}$.`,
      ],
    },

    // 7
    {
      id: 'nonlinear',
      title: 'A curved region',
      scene(s) {
        const xy = s.plane({ x: 232, y: 214, width: 300, range: [-0.15, 2.85, -0.1, 3.3], grid: false, labels: false, names: ['x', 'y'], visible: false });
        const R = xy.tile([U2[0], V2[0]], [U2[1] - U2[0], V2[1] - V2[0]], { map: T2, color: C.blue, n: 40, visible: false });
        const sides = sideLines(xy, T2, U2, V2);
        // Each label sits beside its own side, clear of the region, the other sides and the axes.
        const labs = [
          ['xy = 1', T2(U2[0], V2[0]), [0.8, 0], C.orange, [0, 10]],
          ['xy = 4', T2(U2[1], 1.35), 'above right', C.orange],
          ['y = x', T2(2.25, V2[0]), 'below right', C.teal],
          ['y = 2x', T2(U2[1], V2[1]), 'above', C.teal, [-30, 0]],
        ].map(([t, at, anchor, color, offset]) => xy.label(at, t, { size: 30, color, anchor, offset, visible: false }));
        const uv = s.plane({ x: 690, y: 205, width: 400, range: [-0.3, 4.6, -0.3, 3.1], labels: false, names: ['u', 'v'], visible: false });
        const Rc = uv.tile([U2[0], V2[0]], [U2[1] - U2[0], V2[1] - V2[0]], { map: T2, color: C.blue, n: 40, visible: false });
        const lines = gridLines(uv, T2, U2, V2, { nu: 2, nv: 1 });
        const def = s.tex('\\col{orange}{u = xy},\\ \\ \\col{teal}{v = y/x}:\\ \\ 1 \\le u \\le 4,\\ 1 \\le v \\le 2', { x: 480, y: 436, size: 30, visible: false });
        const ja = s.tex(dfrac('\\frac{\\partial(u,v)}{\\partial(x,y)} = \\det\\begin{bmatrix} y & x\\\\ -y/x^2 & 1/x\\end{bmatrix} = \\frac{y}{x} + \\frac{y}{x} = \\frac{2y}{x} = 2v'), { x: 480, y: 436, size: 30, visible: false });
        const flip = s.tex('\\Rightarrow\\ dA = \\frac{1}{2v}\\,du\\,dv', { x: 480, y: 527, size: 30, color: C.yellow, visible: false });
        const area = s.tex('\\text{Area} = \\iint_R 1\\,dA = \\int_1^4\\!\\!\\int_1^2 \\frac{1}{2v}\\,dv\\,du', { x: 480, y: 527, size: 30, visible: false });
        const evalA = s.tex('\\int_1^2 \\frac{dv}{2v} = \\frac{\\ln 2}{2},\\quad \\text{Area} = 3\\cdot\\frac{\\ln 2}{2} = \\col{green}{\\frac{3}{2}\\ln 2}', { x: 480, y: 527, size: 30, visible: false });
        return { xy, R, sides, labs, uv, Rc, lines, def, ja, flip, area, evalA };
      },
      steps: [
        {
          say: 'A region bounded by two hyperbolas, $xy = 1${x y equals one} and $xy = 4${x y equals four}, and two lines, $y = x${y equals x} and $y = 2x${y equals two x}. The boundaries tell you what to call $u${u} and $v${v}: $u = xy${u equals x y}, and $v = \\frac{y}{x}${v equals y over x}.',
          do: async (s, o) => {
            await o.xy.draw({ duration: 600 });
            await o.R.draw();
            await drawAll(s, o.sides, { duration: 700 });
            await s.stagger(o.labs.map((l) => () => l.fadeIn()), 300);
            await o.def.write();
          },
        },
        {
          say: 'In the $uv${u v}-plane it\'s the rectangle from one to four by one to two. The curved sides straighten out.',
          do: async (s, o) => {
            await o.uv.draw({ duration: 600 });
            await o.Rc.draw();
            await drawAll(s, o.lines, { duration: 800 });
            await o.uv.applyMap(S2, { duration: 2600, grid: false });
          },
        },
        {
          say: 'Again $u${u} and $v${v} are given in terms of $x${x} and $y${y}, so compute that Jacobian: it\'s $\\frac{2y}{x}${two y over x}, which is two $v${v}. Flip it, so $dA${d A} is $du\\,dv${d u d v} over two $v${v}.',
          do: async (s, o) => {
            await o.def.fadeOut();
            await o.ja.write({ duration: 1500 });
            await o.flip.write();
          },
          hold: 2500,
        },
        {
          say: 'Set up the area over the rectangle: integrate one over two $v${v}, with $v${v} from one to two inside and $u${u} from one to four outside.',
          do: async (s, o) => {
            await s.all(o.ja.fadeOut(), o.flip.moveTo(480, 436));
            await o.area.write({ duration: 1300 });
          },
          hold: 2000,
        },
        {
          say: 'Inside, one over two $v${v} integrates to half the log of $v${v}: half of log two. Outside, $u${u} runs over an interval of length three, so the area is three halves times the log of two.',
          do: async (s, o) => {
            await s.all(o.flip.fadeOut(), o.area.moveTo(480, 436));
            await o.evalA.write({ duration: 1600 });
          },
          hold: 3000,
        },
      ],
    },

    // 8
    {
      id: 'mistake-reciprocal',
      title: 'The trap: the Jacobian upside down',
      scene(s) {
        const wrong = s.tex(dfrac(`\\int_0^2\\!\\!\\int_0^2 u^2\\cdot \\part{j}{${Math.abs(J_INV1)}}\\,du\\,dv = ${texNum(EX1_WRONG)}`), { x: 255, y: 110, size: 32, color: C.yellow, visible: false });
        const right = s.tex(dfrac(`\\int_0^2\\!\\!\\int_0^2 u^2\\cdot ${texNum(J1)}\\,du\\,dv = \\col{green}{${texNum(EX1_UV)}}`), { x: 255, y: 260, size: 32, visible: false });
        const was = s.tex(dfrac(`\\text{from before: } \\frac{\\partial(u,v)}{\\partial(x,y)} = ${J_INV1}`), { x: 740, y: 110, size: 28, color: C.muted, visible: false });
        const factor = s.tex(`\\text{off by a factor of } ${texNum(EX1_WRONG / EX1_UV)}`, { x: 250, y: 360, size: 30, color: C.muted, visible: false });
        const rule = s.tex(dfrac('\\left|\\frac{\\partial(x,y)}{\\partial(u,v)}\\right| = \\frac{1}{\\left|\\frac{\\partial(u,v)}{\\partial(x,y)}\\right|}'), { x: 250, y: 475, size: 32, visible: false });
        const uv = s.plane({ x: 590, y: 290, width: 190, range: [-0.4, 2.5, -0.4, 2.8], labels: false, names: ['u', 'v'], visible: false });
        const Sq = uv.region({ x: [0, 2], y: [0, 2] }, { color: C.blue, visible: false });
        const xy = s.plane({ x: 810, y: 290, width: 190, range: [-0.4, 2.4, -1.3, 1.3], labels: false, names: ['x', 'y'], visible: false });
        const R = xy.tile([0, 0], [2, 2], { map: T1, color: C.blue, n: 4, visible: false });
        const aS = s.tex(`S:\\ \\text{area } ${AREA_S1}`, { x: 590, y: 440, size: 30, visible: false });
        const aR = s.tex(`R:\\ \\text{area } ${texNum(AREA_R1)}`, { x: 810, y: 440, size: 30, visible: false });
        return { wrong, right, was, factor, rule, uv, Sq, xy, R, aS, aR };
      },
      steps: [
        {
          say: 'Here\'s the trap: using the Jacobian of $u${u} and $v${v} with respect to $x${x} and $y${y}, the minus two you computed first, and putting its absolute value, two, straight into the formula. You get thirty-two thirds.',
          do: async (s, o) => {
            await o.was.fadeIn();
            await o.wrong.write({ duration: 1400 });
            await s.ring([o.wrong, 'j'], { color: 'red' });
            await s.strike(o.wrong, { color: 'red' });
          },
          hold: 2000,
        },
        {
          say: 'Check it with areas. The square $S${S} has area four, the parallelogram $R${R} has area two: the map halves areas.',
          do: async (s, o) => {
            await s.all(o.uv.draw({ duration: 600 }), o.xy.draw({ duration: 600 }));
            await s.all(o.Sq.draw(), o.R.draw(), o.aS.fadeIn(), o.aR.fadeIn());
          },
        },
        {
          say: 'So the factor must be one half, the reciprocal, and the integral is eight thirds. The wrong version is four times too big.',
          do: async (s, o) => {
            await o.right.write({ duration: 1300 });
            await o.factor.fadeIn();
            await o.rule.write();
          },
        },
      ],
    },

    // 9
    {
      id: 'try-cov-region',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn: translate the region. Each side of the triangle becomes one inequality.',
      prompt: 'With $x = u + v$, $y = u - v$, what does the triangle $x \\ge 0$, $y \\ge 0$, $x + y \\le 4$ become in the $uv$-plane?',
      figure(s) {
        const p = s.plane({ x: 320, y: 300, width: 540, range: [-0.8, 6.0, -1.1, 5.4], grid: false, labels: false, names: ['x', 'y'] });
        p.region({ x: [0, 4], y: [0, (x) => 4 - x] }, { color: C.blue });
        p.label([4, 0], '(4, 0)', { size: 48, anchor: 'below' });
        p.label([0, 4], '(0, 4)', { size: 48, anchor: 'right', offset: [14, -6] });
      },
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: '$0 \\le u \\le 2$, $-u \\le v \\le u$', why: 'Right: $x + y = 2u \\le 4$ gives $u \\le 2$; $x \\ge 0$ is $v \\ge -u$ and $y \\ge 0$ is $v \\le u$.' },
        { id: 'b', label: '$0 \\le u \\le 4$, $0 \\le v \\le 4$', why: 'That keeps the old numbers: $u = \\frac{x + y}{2}$ only goes up to $2$, and $x \\ge 0$, $y \\ge 0$ become $v \\ge -u$, $v \\le u$, not $v \\ge 0$.' },
        { id: 'c', label: '$0 \\le u \\le 1$, $0 \\le v \\le 1$', why: 'A map doesn\'t always send a region to the unit square: translate each boundary with $x = u + v$, $y = u - v$.' },
        { id: 'd', label: '$0 \\le u \\le 2$, $0 \\le v \\le u$', why: 'That is only the half with $x \\ge y$: $y \\ge 0$ gives $v \\le u$, but $x \\ge 0$ gives $v \\ge -u$, not $v \\ge 0$.' },
      ],
      hint: 'Substitute: $x + y = 2u$, $x = u + v$, $y = u - v$.',
      solution: [
        'Each boundary in turn: $x + y \\le 4$ becomes $2u \\le 4$, so $u \\le 2$. $x \\ge 0$ becomes $u + v \\ge 0$, so $v \\ge -u$. $y \\ge 0$ becomes $u - v \\ge 0$, so $v \\le u$. Together: $0 \\le u \\le 2$, $-u \\le v \\le u$, a triangle in the $uv$-plane.',
        'The integrand: $x + y = (u + v) + (u - v) = 2u$. The area factor is the one from the first Your turn: $\\det\\begin{bmatrix}1&1\\\\1&-1\\end{bmatrix} = -2$, so $|\\det DT| = ' + texNum(J4) + '$.',
        `$$\\iint_R (x + y)\\,dA = \\int_0^2\\!\\!\\int_{-u}^{u} 2u\\cdot ${texNum(J4)}\\,dv\\,du.$$`,
        'Inner: $\\int_{-u}^{u} 4u\\,dv = 4u\\big(u - (-u)\\big) = 8u^2$. Outer: $\\int_0^2 8u^2\\,du = \\Big[\\frac{8u^3}{3}\\Big]_0^2 = ' + texNum(TRI9_UV) + '$.',
        `Check directly in $x$ and $y$: $\\int_0^{4-x} (x + y)\\,dy = x(4 - x) + \\frac{(4-x)^2}{2} = \\frac{16 - x^2}{2}$, and $\\int_0^4 \\frac{16 - x^2}{2}\\,dx = \\frac12\\Big(64 - \\frac{64}{3}\\Big) = ${texNum(TRI9)}$, the same.`,
      ],
    },

    // 10
    {
      id: 'jacobian-3d',
      title: 'Three dimensions',
      scene(s) {
        const card = s.defCard({ kind: 'theorem', title: 'In three dimensions', x: 480, y: 125, width: 860, size: 30,
          body: 'For $T(u,v,w) = (x,y,z)$: ${dV = |\\det DT|\\,du\\,dv\\,dw}$, with $DT$ the $3\\times 3$ matrix of partial derivatives.', visible: false });
        const mk = (x) => s.space3d({ x, y: 395, size: 220, range: [[0, 2.4], [0, 2.4], [0, 2.4]], axes: false });
        // The spherical space sits right of its caption so the wedge with its three edge labels centres on x = 710.
        const a = mk(250), b = mk(802);
        const cyl = a.cylWedge({ r: 0.9, theta: 0.25, z: 0.5, dr: 0.9, dtheta: 0.8, dz: 1.1, visible: false });
        const sph = b.sphWedge({ rho: 1.2, theta: 0.2, phi: 0.6, drho: 0.9, dtheta: 0.8, dphi: 0.6, visible: false });
        const c1 = s.tex('\\text{cylindrical: } \\col{green}{r}', { x: 250, y: 540, size: 32, visible: false });
        const c2 = s.tex('\\text{spherical: } \\col{green}{\\rho^2\\sin\\varphi}', { x: 710, y: 540, size: 32, visible: false });
        const n1 = s.tex('x = r\\cos\\theta,\\ y = r\\sin\\theta', { x: 250, y: 250, size: 28, color: C.muted, visible: false });
        const n2 = s.tex('z = \\rho\\cos\\varphi,\\ r = \\rho\\sin\\varphi', { x: 710, y: 250, size: 28, color: C.muted, visible: false });
        return { card, cyl, sph, c1, c2, n1, n2 };
      },
      steps: [
        {
          say: 'In three dimensions it\'s the same story, with a three by three determinant. A tiny box in $u${u}, $v${v}, $w${w} becomes a tiny parallelepiped, and its volume is the absolute determinant times $du\\,dv\\,dw${d u d v d w}.',
          do: async (s, o) => {
            await o.card.reveal();
          },
          hold: 2500,
        },
        {
          say: 'Two of these are coming up. Changing to cylindrical coordinates, the factor will turn out to be $r${r}; changing to spherical coordinates, $\\rho^2\\sin\\varphi${rho squared sine phi}. We\'ll compute both in the next two lectures.',
          do: async (s, o) => {
            await s.all(o.cyl.draw(), o.n1.fadeIn(), o.c1.fadeIn({ delay: 600 }));
            await s.all(o.sph.draw(), o.n2.fadeIn(), o.c2.fadeIn({ delay: 600 }));
          },
        },
      ],
    },

    // 11
    {
      id: 'wo-cov',
      kind: 'workout',
      title: 'Work it out',
      say: 'Partial derivatives first, then the determinant.',
      ...WO_COV,
      generate(rand) {
        return jacItem({
          a: rand.pick(['1/2', '1', '2', '-1']),
          b: rand.pick(['-1/2', '-1', '1/2', '1', '3']),
          c: rand.pick(['1/2', '1', '2', '3']),
          d: rand.pick(['1/2', '1', '-1', '2']),
        });
      },
    },

    // 12
    {
      id: 'cp-jacobian',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before we wrap up, explain where the Jacobian comes from.',
      prompt: 'Why does the change of variables formula include $\\left|\\det DT\\right|$?',
      points: [
        'A small rectangle $du$ by $dv$ in the $uv$-plane maps to (approximately) a parallelogram spanned by $T_u\\,du$ and $T_v\\,dv$',
        'That parallelogram has area $|T_u \\times T_v|\\,du\\,dv = |\\det DT|\\,du\\,dv$',
        'The integral adds up $f$ times area over all the little pieces, so each $du\\,dv$ must be weighted by $|\\det DT|$',
        'The absolute value is there because area is positive, whatever the orientation of the map',
      ],
    },

    // 13
    {
      id: 'summary-cov',
      title: 'What you have now',
      scene(s) {
        const uv = s.plane({ x: 175, y: 230, width: 230, range: [-0.5, 2.6, -1.4, 2.6], labels: false, names: null, visible: false });
        const Rc = uv.tile([0, 0], [2, 2], { map: T1, color: C.blue, n: 4, visible: false });
        const xy = s.plane({ x: 480, y: 230, width: 230, range: [-0.2, 2.4, -0.2, 3.1], labels: false, names: null, visible: false });
        const R = xy.tile([U2[0], V2[0]], [U2[1] - U2[0], V2[1] - V2[0]], { map: T2, color: C.blue, n: 30, visible: false });
        const tile = xy.tile(TILE0, TILES[0], { map: T2, color: C.yellow, visible: false });
        const par = tile.jacobian({ map: T2, color: C.purple, visible: false });
        const recip = s.tex('\\begin{aligned}&\\frac{\\partial(x,y)}{\\partial(u,v)}\\\\ &= 1\\Big/\\frac{\\partial(u,v)}{\\partial(x,y)}\\end{aligned}', { x: 770, y: 230, size: 30, visible: false });
        const caps = ['pick $u$ and $v$', 'translate all three', 'flip the Jacobian'].map((t, i) => s.text(t, { x: [175, 480, 770][i], y: 430, size: 30, visible: false }));
        const next = s.text('Next: polar coordinates, the most useful change of variables', { x: 480, y: 520, size: 30, color: C.muted, visible: false });
        return { uv, Rc, xy, R, tile, par, recip, caps, next };
      },
      steps: [
        {
          say: 'Pick $u${u} and $v${v} from the boundary of the region, so that it becomes a rectangle.',
          do: async (s, o) => {
            await o.uv.draw({ duration: 500 });
            await s.all(o.Rc.draw(), o.caps[0].fadeIn());
            await o.uv.applyMap(S1, { duration: 1800, grid: false });
          },
        },
        {
          say: 'Then translate three things: the integrand, the region, and $dA${d A}, which picks up the absolute Jacobian.',
          do: async (s, o) => {
            await o.xy.draw({ duration: 500 });
            await s.all(o.R.draw(), o.caps[1].fadeIn());
            await o.tile.draw();
            await o.par.draw();
          },
        },
        {
          say: 'And when $u${u} and $v${v} are given in terms of $x${x} and $y${y}, flip the Jacobian. Next time: the most useful change of variables of all, polar coordinates.',
          do: async (s, o) => {
            await s.all(o.recip.write(), o.caps[2].fadeIn());
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
