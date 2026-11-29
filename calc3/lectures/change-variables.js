/**
 * Lecture 26 · Change of variables and the Jacobian (Workbook 4.4). Design: calc3/PLAN.md § 26.
 * Every value on stage and every answer key is computed below with core/calc.js (integrate, integrate2, jacobian,
 * bisect) and exact fractions (core/frac.js), and checked against the closed forms the narration speaks; a mismatch
 * throws when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { F } from '../../lectern/src/core/frac.js';
import { integrate2, jacobian, bisect, texNum } from '../../lectern/src/core/calc.js';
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
    prompt: `For $T(u,v) = \\left(${xTex},\\ ${yTex}\\right)$, compute the derivative matrix $DT$ and the Jacobian determinant $\\det DT = \\dfrac{\\partial(x,y)}{\\partial(u,v)}$. Enter the determinant, an expression in $u$ and $v$.`,
    answer: { type: 'expr', value: key, vars: ['u', 'v'] },
    hints: [
      `The rows of $DT$ are the gradients of $x$ and $y$: $DT = \\begin{bmatrix} x_u & x_v \\\\ y_u & y_v \\end{bmatrix} = \\begin{bmatrix} ${m11} & ${m12} \\\\ ${m21} & ${m22} \\end{bmatrix}$.`,
      `$\\det DT = x_u y_v - x_v y_u = (${m11})(${m22}) - (${m12})(${m21})$.`,
    ],
    solution: [
      `With $x = ${xTex}$ and $y = ${yTex}$: $x_u = ${m11}$, $x_v = ${m12}$, $y_u = ${m21}$, $y_v = ${m22}$.`,
      `$$DT = \\begin{bmatrix} ${m11} & ${m12} \\\\ ${m21} & ${m22} \\end{bmatrix},\\qquad \\det DT = (${m11})(${m22}) - (${m12})(${m21}) = ${detTex}.$$`,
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
        const xy = s.plane({ x: 250, y: 280, width: 380, range: [-0.6, 2.6, -1.5, 1.6], labels: false, names: ['x', 'y'], visible: false });
        const R = xy.tile([0, 0], [2, 2], { map: T1, color: C.blue, n: 4, visible: false });
        const sides = [
          ['x + y = 0', [0.5, -0.5], 'below left', C.orange],
          ['x + y = 2', [1.5, 0.5], 'above right', C.orange],
          ['x - y = 0', [0.5, 0.5], 'above left', C.teal],
          ['x - y = 2', [1.5, -0.5], 'below right', C.teal],
        ].map(([t, at, anchor, color]) => xy.label(at, t, { size: 30, color, anchor, visible: false }));
        const uv = s.plane({ x: 720, y: 280, width: 330, range: [-0.5, 2.6, -1.4, 2.6], labels: false, names: ['u', 'v'], visible: false });
        const Rc = uv.tile([0, 0], [2, 2], { map: T1, color: C.blue, n: 4, visible: false });
        const lines = gridLines(uv, T1, [0, 2], [0, 2]);
        const capL = s.tex('R\\ \\text{in the } xy\\text{-plane}', { x: 250, y: 545, size: 30, visible: false });
        const capR = s.tex('S = [0,2]\\times[0,2]', { x: 720, y: 545, size: 30, visible: false });
        const uvDef = s.tex('\\col{orange}{u = x + y},\\ \\ \\col{teal}{v = x - y}', { x: 390, y: 55, size: 30, visible: false });
        return { xy, R, sides, uv, Rc, lines, capL, capR, uvDef };
      },
      steps: [
        {
          say: 'Here\'s a parallelogram. In $x${x} and $y${y} it\'s awkward: its corners would split it into two pieces for either order of integration. But look at its sides. Two of them are lines where $x + y${x plus y} is constant, and two are lines where $x - y${x minus y} is constant.',
          do: async (s, o) => {
            await o.xy.draw({ duration: 700 });
            await o.R.draw();
            await s.stagger(o.sides.map((l) => () => l.fadeIn()), 350);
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
        const xy = s.plane({ x: 735, y: 290, width: 330, range: [-0.2, 2.4, -0.2, 3.1], labels: false, names: ['x', 'y'], visible: false });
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
        const jv = s.tex(`|\\det DT| = \\frac{1}{2v} = ${texNum(+J_AT.toFixed(3))}`, { x: 735, y: 540, size: 30, color: C.purple, visible: false });
        return { uv, S, uvLines, t0, t1, xy, R, xyLines, i0, i1, par, map, r0, r1, card, jv };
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
          say: 'Up close, the patch is nearly a parallelogram. Its sides are the partial derivatives times the step sizes: $T_u\\,du${T sub u d u} and $T_v\\,dv${T sub v d v}. Its area is the size of a two by two determinant, times $du\\,dv${d u d v}.',
          do: async (s, o) => {
            await o.par.draw();
            await o.r0.write();
            await s.all(o.t0.animate({ opacity: 0.35 }), o.i0.animate({ opacity: 0.35 }), o.t1.draw(), o.i1.draw());
            await o.r1.write();
            await o.jv.write();
          },
        },
        {
          say: 'That determinant is the Jacobian of $x${x} and $y${y} with respect to $u${u} and $v${v}. Its absolute value is the area-stretch factor: how much a tiny bit of area grows or shrinks under the map.',
          do: async (s, o) => {
            await s.all(o.r0.fadeOut(), o.r1.fadeOut(), o.map.fadeOut());
            await o.card.reveal();
          },
        },
      ],
    },

    // 3
    {
      id: 'cov-formula',
      title: 'The formula and the example',
      scene(s) {
        const card = s.defCard({ kind: 'theorem', title: 'Change of variables', x: 480, y: 92, width: 880, size: 30,
          tex: '\\iint_R f(x,y)\\,dA = \\iint_S f\\big(T(u,v)\\big)\\,|\\det DT|\\,du\\,dv', visible: false });
        const pad = s.scratch({ x: 40, y: 165, w: 570, h: 405, title: '$u = x + y$, $v = x - y$', visible: false });
        const uv = s.plane({ x: 790, y: 360, width: 250, range: [-0.4, 2.5, -0.4, 2.5], labels: false, names: ['u', 'v'], visible: false });
        const S = uv.region({ x: [0, 2], y: [0, 2] }, { color: C.blue, visible: false });
        const lab = s.tex('S:\\ 0 \\le u, v \\le 2', { x: 790, y: 530, size: 30, visible: false });
        return { card, pad, uv, S, lab };
      },
      steps: [
        {
          say: 'Here\'s the theorem. To change variables you translate three things: the integrand, written in $u${u} and $v${v}; the region, which becomes $S${S}; and $dA${d A}, which becomes the Jacobian factor times $du\\,dv${d u d v}.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.pad.reveal();
            await o.pad.add('(x + y)^2 = u^2', { tex: true, color: 'blue' });
            await o.uv.draw({ duration: 600 });
            await s.all(o.S.draw(), o.lab.fadeIn());
          },
        },
        {
          say: 'Here we\'re given $u${u} and $v${v} in terms of $x${x} and $y${y}, not the other way round. So take the Jacobian of the inverse map, minus two, and flip it: one half.',
          do: async (s, o) => {
            await o.pad.add(dfrac(`\\frac{\\partial(u,v)}{\\partial(x,y)} = \\det\\begin{bmatrix}1&1\\\\1&-1\\end{bmatrix} = ${J_INV1}`), { tex: true });
            await o.pad.add(dfrac(`\\Rightarrow\\ \\left|\\frac{\\partial(x,y)}{\\partial(u,v)}\\right| = \\frac{1}{|${J_INV1}|} = ${texNum(J1)}`), { tex: true, color: 'yellow' });
          },
        },
        {
          say: 'Now the integral is over a square: $u^2${u squared} times one half, $u${u} and $v${v} from zero to two. Eight thirds.',
          do: async (s, o) => {
            await o.pad.add(dfrac(`\\int_0^2\\!\\!\\int_0^2 u^2\\cdot ${texNum(J1)}\\,du\\,dv = \\col{green}{${texNum(EX1_UV)}}`), { tex: true });
          },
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
        const uv = s.plane({ x: 230, y: 300, width: 330, range: [-0.6, 1.8, -1.4, 1.8], labels: false, names: ['u', 'v'] });
        uv.tile([0, 0], [1, 1], { color: C.orange });
        uv.label([0.5, 0.5], '1', { size: 54, color: C.orange });
        const xy = s.plane({ x: 690, y: 300, width: 420, range: [-0.6, 2.6, -1.4, 1.8], labels: false, names: ['x', 'y'] });
        xy.tile([0, 0], [1, 1], { map: T4, color: C.blue, n: 4 });
        xy.label([1, 0], '?', { size: 60, color: C.blue });
        s.tex('\\longrightarrow', { x: 445, y: 300, size: 60 });
      },
      answer: { type: 'number', value: keyed('2', J4, 'try key') },
      hint: '$DT = \\begin{bmatrix}x_u & x_v\\\\ y_u & y_v\\end{bmatrix} = \\begin{bmatrix}1&1\\\\1&-1\\end{bmatrix}$.',
      solution: [
        '$\\dfrac{\\partial(x,y)}{\\partial(u,v)} = \\det\\begin{bmatrix}1&1\\\\1&-1\\end{bmatrix} = (1)(-1) - (1)(1) = -2$.',
        `The area factor is its absolute value: $${texNum(J4)}$. The unit square goes to the parallelogram with corners $(0,0)$, $(1,1)$, $(2,0)$, $(1,-1)$, whose area is $${texNum(J4)}$.`,
        'Compare beat 3: there $u = x + y$, $v = x - y$, the inverse map, and the factor was $\\frac12$, the reciprocal.',
      ],
    },

    // 5
    {
      id: 'ellipse',
      title: 'The area of an ellipse',
      scene(s) {
        const p = s.plane({ x: 705, y: 300, width: 420, range: [-3.6, 3.6, -2.7, 2.7], labels: false, names: null, visible: false });
        const D = p.region({ theta: [0, 2 * Math.PI], r: [1] }, { color: C.blue, visible: false });
        const r0 = s.tex('u^2 + v^2 \\le 1:\\ \\text{area } \\pi', { ...L, y: 90, size: 32, visible: false });
        const r1 = s.tex(`x = au,\\ \\ y = bv`, { ...L, y: 175, size: 30, visible: false });
        const r2 = s.tex('\\frac{\\partial(x,y)}{\\partial(u,v)} = \\det\\begin{bmatrix}a&0\\\\0&b\\end{bmatrix} = ab', { ...L, y: 290, size: 30, visible: false });
        const r3 = s.tex(`\\text{Area} = \\iint_D ab\\,du\\,dv = \\col{green}{\\pi ab}`, { ...L, y: 410, size: 30, visible: false });
        const r4 = s.tex(`a = ${EA},\\ b = ${EB}:\\ \\ ${texNum(ELL)}`, { ...L, y: 505, size: 30, visible: false });
        const cap = s.tex(`a = ${EA},\\ \\ b = ${EB}`, { x: 705, y: 520, size: 30, color: C.muted, visible: false });
        return { p, D, r0, r1, r2, r3, r4, cap };
      },
      steps: [
        {
          say: 'Start with the unit disk in the $uv${u v}-plane, area $\\pi${pi}. Stretch it: $x = au${x equals a u}, $y = bv${y equals b v}, here by three and by two.',
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            await s.all(o.D.draw(), o.r0.write());
            await s.all(o.r1.write(), o.cap.fadeIn());
            await o.p.applyMap(TE, { duration: 2600 });
          },
        },
        {
          say: 'The disk becomes the ellipse, and every grid square becomes an $a${a} by $b${b} rectangle. The Jacobian is $ab${a b} everywhere, so areas get multiplied by $ab${a b}.',
          do: async (s, o) => {
            await o.r2.write({ duration: 1300 });
          },
        },
        {
          say: 'So the area of the ellipse is $\\pi ab${pi a b}. With three and two, six $\\pi${pi}.',
          do: async (s, o) => {
            await o.r3.write();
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
        const p = s.plane({ x: 480, y: 300, width: 500, range: [-0.6, 2.6, -0.6, 2.6], labels: false, names: ['x', 'y'] });
        p.tile([1, -1], [2, 2], { map: T1, color: C.blue, n: 4 });
        p.label([0.5, 0.5], 'x + y = 1', { size: 48, color: C.orange, anchor: 'below left' });
        p.label([1.5, 1.5], 'x + y = 3', { size: 48, color: C.orange, anchor: 'above right' });
      },
      lines: [
        [{ tex: 'dA = \\blank{J}\\,du\\,dv', blanks: { J: { answer: { type: 'number', value: '1/2' }, width: 2.4, hint: '$\\frac{\\partial(u,v)}{\\partial(x,y)} = -2$. Which way round does the formula need it?' } } }],
        [{ tex: '\\iint_R (x + y)\\,dA = \\blank{val}', blanks: { val: { answer: { type: 'number', value: keyed('4', FC, 'fill key') }, width: 2.2, hint: 'The integral is $\\int_{-1}^{1}\\!\\int_1^3 u\\cdot(\\text{factor})\\,du\\,dv$; $\\int_1^3 u\\,du = 4$, and $v$ runs over an interval of length $2$.' } } }],
      ],
      solution: [
        `$\\frac{\\partial(u,v)}{\\partial(x,y)} = \\det\\begin{bmatrix}1&1\\\\1&-1\\end{bmatrix} = -2$, so $\\left|\\frac{\\partial(x,y)}{\\partial(u,v)}\\right| = \\frac{1}{2}$.`,
        `$\\int_{-1}^{1}\\!\\int_1^3 \\frac{u}{2}\\,du\\,dv = \\frac12\\cdot 4\\cdot 2 = ${texNum(FC)}$.`,
      ],
    },

    // 7
    {
      id: 'nonlinear',
      title: 'A curved region',
      scene(s) {
        const xy = s.plane({ x: 225, y: 215, width: 250, range: [-0.2, 2.4, -0.2, 3.1], labels: false, names: ['x', 'y'], visible: false });
        const R = xy.tile([U2[0], V2[0]], [U2[1] - U2[0], V2[1] - V2[0]], { map: T2, color: C.blue, n: 40, visible: false });
        const labs = [
          ['xy = 1', [0.85, 1.2], 'left', C.orange],
          ['xy = 4', [1.65, 2.4], 'right', C.orange],
          ['y = x', [1.6, 1.6], 'below right', C.teal],
          ['y = 2x', [0.95, 1.9], 'above left', C.teal],
        ].map(([t, at, anchor, color]) => xy.label(at, t, { size: 30, color, anchor, visible: false }));
        const uv = s.plane({ x: 690, y: 215, width: 400, range: [-0.3, 4.6, -0.3, 3.1], labels: false, names: ['u', 'v'], visible: false });
        const Rc = uv.tile([U2[0], V2[0]], [U2[1] - U2[0], V2[1] - V2[0]], { map: T2, color: C.blue, n: 40, visible: false });
        const lines = gridLines(uv, T2, U2, V2, { nu: 2, nv: 1 });
        const def = s.tex('\\col{orange}{u = xy},\\ \\ \\col{teal}{v = y/x}:\\ \\ 1 \\le u \\le 4,\\ 1 \\le v \\le 2', { x: 480, y: 420, size: 30, visible: false });
        const ja = s.tex(dfrac('\\frac{\\partial(u,v)}{\\partial(x,y)} = \\det\\begin{bmatrix} y & x\\\\ -y/x^2 & 1/x\\end{bmatrix} = \\frac{2y}{x} = 2v'), { x: 480, y: 420, size: 30, visible: false });
        const area = s.tex(`\\text{Area} = \\int_1^4\\!\\!\\int_1^2 \\frac{1}{2v}\\,dv\\,du = \\col{green}{\\frac{3}{2}\\ln 2}`, { x: 480, y: 518, size: 30, visible: false });
        return { xy, R, labs, uv, Rc, lines, def, ja, area };
      },
      steps: [
        {
          say: 'A region bounded by two hyperbolas, $xy = 1${x y equals one} and $xy = 4${x y equals four}, and two lines, $y = x${y equals x} and $y = 2x${y equals two x}. The boundaries tell you what to call $u${u} and $v${v}: $u = xy${u equals x y}, and $v = \\frac{y}{x}${v equals y over x}.',
          do: async (s, o) => {
            await o.xy.draw({ duration: 600 });
            await o.R.draw();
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
          },
        },
        {
          say: 'The area is the integral of one over two $v${v} over the rectangle: three halves times the log of two.',
          do: async (s, o) => {
            await o.area.write({ duration: 1300 });
          },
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
        const factor = s.tex(`\\text{off by a factor of } ${texNum(EX1_WRONG / EX1_UV)}`, { x: 250, y: 360, size: 30, color: C.muted, visible: false });
        const rule = s.tex(dfrac('\\left|\\frac{\\partial(x,y)}{\\partial(u,v)}\\right| = \\frac{1}{\\left|\\frac{\\partial(u,v)}{\\partial(x,y)}\\right|}'), { x: 250, y: 475, size: 32, visible: false });
        const uv = s.plane({ x: 605, y: 300, width: 220, range: [-0.4, 2.5, -1.3, 2.5], labels: false, names: ['u', 'v'], visible: false });
        const Sq = uv.region({ x: [0, 2], y: [0, 2] }, { color: C.blue, visible: false });
        const xy = s.plane({ x: 822, y: 300, width: 190, range: [-0.4, 2.4, -1.3, 2.5], labels: false, names: ['x', 'y'], visible: false });
        const R = xy.tile([0, 0], [2, 2], { map: T1, color: C.blue, n: 4, visible: false });
        const aS = s.tex(`\\text{area } ${AREA_S1}`, { x: 605, y: 535, size: 30, visible: false });
        const aR = s.tex(`\\text{area } ${texNum(AREA_R1)}`, { x: 822, y: 535, size: 30, visible: false });
        return { wrong, right, factor, rule, uv, Sq, xy, R, aS, aR };
      },
      steps: [
        {
          say: 'Here\'s the trap: using the Jacobian of $u${u} and $v${v} with respect to $x${x} and $y${y}, the minus two you computed first, and putting its absolute value, two, straight into the formula. You get thirty-two thirds.',
          do: async (s, o) => {
            await o.wrong.write({ duration: 1400 });
            await s.ring([o.wrong, 'j'], { color: 'red' });
            await s.strike(o.wrong, { color: 'red' });
          },
        },
        {
          say: 'Check it with areas. The square $S${S} has area four, the parallelogram $R${R} has area two: the map halves areas. So the factor must be one half, the reciprocal. The wrong version is four times too big.',
          do: async (s, o) => {
            await s.all(o.uv.draw({ duration: 600 }), o.xy.draw({ duration: 600 }));
            await s.all(o.Sq.draw(), o.R.draw(), o.aS.fadeIn(), o.aR.fadeIn());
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
        const p = s.plane({ x: 480, y: 300, width: 560, height: 520, range: [-0.6, 6.2, -0.6, 5.6], labels: false, names: ['x', 'y'] });
        p.region({ x: [0, 4], y: [0, (x) => 4 - x] }, { color: C.blue });
        p.label([4, 0], '(4, 0)', { size: 48, anchor: 'above right' });
        p.label([0, 4], '(0, 4)', { size: 48, anchor: 'right', offset: [10, 0] });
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
        `Then, with $|\\det DT| = ${texNum(J4)}$: $$\\iint_R (x + y)\\,dA = \\int_0^2\\!\\!\\int_{-u}^{u} 2u\\cdot ${texNum(J4)}\\,dv\\,du = \\int_0^2 8u^2\\,du = ${texNum(TRI9_UV)},$$ the same as the direct computation $\\int_0^4\\!\\int_0^{4-x} (x+y)\\,dy\\,dx = ${texNum(TRI9)}$.`,
      ],
    },

    // 10
    {
      id: 'jacobian-3d',
      title: 'Three dimensions',
      scene(s) {
        const card = s.defCard({ kind: 'theorem', title: 'In three dimensions', x: 480, y: 115, width: 860, size: 30,
          body: 'For $T(u,v,w) = (x,y,z)$: ${dV = |\\det DT|\\,du\\,dv\\,dw}$, with $DT$ the $3\\times 3$ matrix of partial derivatives.', visible: false });
        const mk = (x) => s.space3d({ x, y: 370, size: 240, range: [[0, 2.4], [0, 2.4], [0, 2.4]], axes: false });
        const a = mk(250), b = mk(710);
        const cyl = a.cylWedge({ r: 0.9, theta: 0.25, z: 0.5, dr: 0.9, dtheta: 0.8, dz: 1.1, visible: false });
        const sph = b.sphWedge({ rho: 1.2, theta: 0.2, phi: 0.5, drho: 0.9, dtheta: 0.9, dphi: 0.6, visible: false });
        const c1 = s.tex('\\text{cylindrical: } \\col{green}{r}', { x: 250, y: 540, size: 32, visible: false });
        const c2 = s.tex('\\text{spherical: } \\col{green}{\\rho^2\\sin\\varphi}', { x: 710, y: 540, size: 32, visible: false });
        return { card, cyl, sph, c1, c2 };
      },
      steps: [
        {
          say: 'In three dimensions it\'s the same story, with a three by three determinant. A tiny box in $u${u}, $v${v}, $w${w} becomes a tiny parallelepiped, and its volume is the absolute determinant times $du\\,dv\\,dw${d u d v d w}.',
          do: async (s, o) => {
            await o.card.reveal();
          },
        },
        {
          say: 'You\'ve already met two of these. The extra $r${r} in cylindrical coordinates, and the $\\rho^2\\sin\\varphi${rho squared sine phi} in spherical coordinates, are just Jacobians. We\'ll compute them in the next two lectures.',
          do: async (s, o) => {
            await s.all(o.cyl.draw(), o.c1.fadeIn({ delay: 600 }));
            await s.all(o.sph.draw(), o.c2.fadeIn({ delay: 600 }));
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
        const caps = ['pick u and v', 'translate all three', 'flip the Jacobian'].map((t, i) => s.text(t, { x: [175, 480, 770][i], y: 430, size: 30, visible: false }));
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
