/**
 * Lecture 18 · Gradients, level sets, and normal vectors (Workbook 3.3). Design: calc3/PLAN.md § 18.
 * Every function is typed once as text and read with core/expr.js; gradients, normals, planes, lines and answer keys
 * are computed below with core/calc.js and checked (a mismatch throws when the module loads).
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { dot, gradient, linspace, norm, texNum, texVec } from '../../lectern/src/core/calc.js';
import { P } from '../../lectern/src/viz/surface.js';

// ---------------------------------------------------------------- helpers

const XY = ['x', 'y'];
const XYZ = ['x', 'y', 'z'];

/** A function from its typed form: callable positionally, with `.text` and `.tex` (as expr.js reads it). */
function fn(text, vars = XY) {
  const f = compile(text, vars);
  const g = (...a) => f(...a);
  g.text = text;
  g.tex = toTex(parse(text, { vars }));
  return g;
}
function assert(ok, what) {
  if (!ok) throw new Error(`gradient-geometry.js: ${what}`);
}
const close = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const closeV = (u, v) => u.length === v.length && u.every((x, i) => close(x, v[i]));
const snap = (x) => (Math.abs(x - Math.round(x)) < 1e-7 ? Math.round(x) : x);
const n = (x) => texNum(snap(x));
const vec = (v) => texVec(v.map(snap));
const pt = (p) => `(${p.map(n).join(', ')})`;
/** The gradient of a typed function, checked against hand-typed partials at sample points. */
function gradOf(f, partials, vars, samples) {
  const ps = partials.map((t) => fn(t, vars));
  for (const p of samples) assert(closeV(gradient(f, p), ps.map((g) => g(...p))), `partials of ${f.text} at ${p}`);
  return ps;
}
const SAMPLES2 = [[0.3, -0.7], [1.2, 0.4], [1, 2]];
const SAMPLES3 = [[0.3, -0.7, 1.1], [1.2, 0.4, 0.5], [1, 2, 3]];
/** Values written as a sum in TeX ('2 + 6 - 1'), checked against their total. */
function sumTex(vals, total) {
  assert(close(vals.reduce((a, b) => a + b, 0), total), `sum ${vals} = ${total}`);
  return vals.map((v, i) => (i === 0 ? n(v) : v < 0 ? ` - ${n(-v)}` : ` + ${n(v)}`)).join('');
}
/** ∇f = ⟨…⟩ as TeX from checked partials. */
const gradTex = (ps, name = 'f') => `\\nabla ${name} = \\langle ${ps.map((g) => g.tex).join(', ')}\\rangle`;
/** Point-normal form a(x − p) + … as TeX, and its expanded right side n·p. */
function pnTex(N, Pt) {
  return N.map((c, i) => {
    const v = XYZ[i];
    const term = Pt[i] === 0 ? v : `(${v} ${Pt[i] < 0 ? '+' : '-'} ${Math.abs(Pt[i])})`;
    const a = c === 1 ? '' : c === -1 ? '-' : String(c);
    return { c, s: `${a}${term}` };
  }).filter((t) => t.c !== 0).map((t, i) => (i === 0 || t.s.startsWith('-') ? (i && t.s.startsWith('-') ? ` - ${t.s.slice(1)}` : t.s) : ` + ${t.s}`)).join('') + ' = 0';
}
/** n·x = d as typed text and TeX ('5x + 4y + 3z = 22'). */
function planeText(N) {
  let out = '';
  N.forEach((c, i) => {
    if (c === 0) return;
    const a = Math.abs(c) === 1 ? '' : Math.abs(c);
    out += out ? ` ${c < 0 ? '-' : '+'} ${a}${XYZ[i]}` : `${c < 0 ? '-' : ''}${a}${XYZ[i]}`;
  });
  return out;
}

// ---------------------------------------------------------------- data

/** Beat 1: three contour maps. */
const BOWL = fn('x^2 + y^2');
const SAD = fn('x^2 - y^2');
const PROD = fn('xy');
const BOWL_LEVELS = [1, 2, 3, 4, 5, 6];
const SAD_LEVELS = [-3, -2, -1, 0, 1, 2, 3];
const PROD_LEVELS = [-2, -1, 0, 1, 2];
/** The walker of beat 1: on the level 2 circle at 60°; the tangent there is perpendicular to the gradient. */
const Q_ANG = Math.PI / 3;
const Q_R = Math.sqrt(2);
const Q = [Q_R * Math.cos(Q_ANG), Q_R * Math.sin(Q_ANG)];
const Q_T = [-Math.sin(Q_ANG), Math.cos(Q_ANG)];
const Q_G = gradient(BOWL, Q);
assert(close(BOWL(...Q), 2) && close(dot(Q_G, Q_T), 0), 'gradient ⟂ tangent on the circle');
/** The gradients written beside each map, and the bowl's length 2√(x² + y²). */
const GRAD1 = [
  gradOf(BOWL, ['2x', '2y'], XY, SAMPLES2),
  gradOf(SAD, ['2x', '-2y'], XY, SAMPLES2),
  gradOf(PROD, ['y', 'x'], XY, SAMPLES2),
].map((ps) => gradTex(ps));
assert(SAMPLES2.every((p) => close(norm(gradient(BOWL, p)), 2 * Math.hypot(...p))), '|∇f| = 2√(x² + y²)');

/** Beat 2: min, max, saddle. */
const MIN = fn('x^2 + y^2');
const MAX = fn('-x^2 - y^2');
assert(closeV(gradient(MIN, [1, 0.5]), [2, 1]) && closeV(gradient(MAX, [1, 0.5]), [-2, -1]), 'min out, max in');
const GRAD2 = {
  min: gradTex(gradOf(MIN, ['2x', '2y'], XY, SAMPLES2)),
  max: gradTex(gradOf(MAX, ['-2x', '-2y'], XY, SAMPLES2)),
  saddle: gradTex(gradOf(SAD, ['2x', '-2y'], XY, SAMPLES2)),
};

/** Beat 3: contours of r = √(x²+y²) at 1, 2, 3; P on the middle one, to the right. */
const RAD = fn('sqrt(x^2 + y^2)');
const P3 = [2, 0];
const G3 = gradient(RAD, P3);
const DIR3 = { right: [1, 0], left: [-1, 0], up: [0, 1], down: [0, -1] };
const ANS3 = Object.keys(DIR3).find((k) => close(dot(DIR3[k], G3), norm(G3)));
assert(ANS3 === 'right', 'try-gradient-dir points right');

/** Beat 4: ellipses x² + 4y² = c; A has a vertical tangent, B a horizontal one. */
const ELL = fn('x^2 + 4y^2');
const A4 = [2, 0];
const B4 = [0, 1];
const GA4 = gradient(ELL, A4).map(snap);
const GB4 = gradient(ELL, B4).map(snap);
const TRUE4 = { a: GA4[1] === 0, b: GB4[0] === 0, c: GA4.every((x) => x === 0), d: GA4[0] === 0, e: GA4[0] > 0, f: GB4[1] < 0 };
const ANS4 = Object.keys(TRUE4).filter((k) => TRUE4[k]);
assert(ANS4.join() === 'a,b,e', 'try-contour-partials is a, b, e');
const GELL = gradTex(gradOf(ELL, ['2x', '8y'], XY, SAMPLES2));

/** Beat 5: the ellipsoid x² + 2y² + 3z² = 6 at (1, 1, 1). */
const ELLIPSOID = fn('x^2 + 2y^2 + 3z^2', XYZ);
const E_C = 6;
const E_P = [1, 1, 1];
const DE = gradOf(ELLIPSOID, ['2x', '4y', '6z'], XYZ, SAMPLES3);
const E_G = gradient(ELLIPSOID, E_P).map(snap); // ⟨2, 4, 6⟩
const E_N = E_G.map((x) => x / 2); // ⟨1, 2, 3⟩
const E_D = dot(E_N, E_P); // 6
assert(close(ELLIPSOID(...E_P), E_C) && closeV(E_G, [2, 4, 6]) && E_D === 6, 'ellipsoid plane x + 2y + 3z = 6');
const E_AXES = [1, 2, 3].map((k) => Math.sqrt(E_C / k)); // √6, √3, √2
const E_PLANE2 = `${planeText(E_G)} = ${dot(E_G, E_P)}`; // 2x + 4y + 6z = 12

/** Beat 6: x²y + yz³ + xz = 5 at (1, 2, 1). */
const M = fn('x^2 y + y z^3 + x z', XYZ);
const M_C = 5;
const M_P = [1, 2, 1];
const DM = gradOf(M, ['2xy + z', 'x^2 + z^3', '3y z^2 + x'], XYZ, SAMPLES3);
const M_G = gradient(M, M_P).map(snap); // ⟨5, 2, 7⟩
const M_D = dot(M_G, M_P); // 16
assert(close(M(...M_P), M_C) && closeV(M_G, [5, 2, 7]), 'level-plane-2 gradient');
/** The surface solved for y: y = (5 − xz)/(x² + z³) (a graph over the xz-plane). */
const M_Y = (x, z) => (M_C - x * z) / (x * x + z ** 3);
assert(close(M_Y(1, 1), 2) && [[0.7, 1.2], [1.3, 0.8]].every(([x, z]) => close(M(x, M_Y(x, z), z), M_C)), 'solved for y');
/** The drawn patch (x in M_U, z in M_V) around P: y grows fast as x, z → 0, so it is kept inside the box's 0 ≤ y ≤ 3.6. */
const M_U = [0.85, 1.7];
const M_V = [0.85, 1.55];
const M_YMAX = 3.6;
assert(linspace(...M_U, 9).every((x) => linspace(...M_V, 9).every((z) => M_Y(x, z) > 0 && M_Y(x, z) < M_YMAX)), 'patch inside the box');
assert(M_U[0] < M_P[0] && M_P[0] < M_U[1] && M_V[0] < M_P[2] && M_P[2] < M_V[1], 'P on the patch');
/** The written work: P on the surface, ∇F(P) term by term, the plane's constant. */
const [MX, MY, MZ] = M_P;
const M_CHECK = sumTex([MX * MX * MY, MY * MZ ** 3, MX * MZ], M_C); // 2 + 2 + 1
const M_SUB = `\\langle ${[[2 * MX * MY, MZ], [MX * MX, MZ ** 3], [3 * MY * MZ * MZ, MX]].map((v, i) => sumTex(v, M_G[i])).join(',\\ ')}\\rangle`;
const M_DSUM = sumTex(M_G.map((g, i) => g * M_P[i]), M_D); // 5 + 4 + 7

/** Beat 7: two blanks. */
const B7F = fn('xy + yz + zx', XYZ);
const B7P = [1, 2, 3];
const B7N = gradient(B7F, B7P).map(snap); // ⟨5, 4, 3⟩
const B7_KEY = `${planeText(B7N)} = ${dot(B7N, B7P)}`;
assert(B7_KEY === '5x + 4y + 3z = 22', 'fill-level-plane plane');
const B7G = fn('x^2 + y - z^3', XYZ);
const B7Q = [1, 0, 1];
const B7GN = gradient(B7G, B7Q).map(snap); // ⟨2, 1, −3⟩
assert(close(B7G(...B7Q), 0) && closeV(B7GN, [2, 1, -3]), 'fill-level-plane line');
/** The partials the hints and solution show, checked against the functions. */
const B7DF = `\\langle ${gradOf(B7F, ['y + z', 'x + z', 'x + y'], XYZ, SAMPLES3).map((g) => g.tex).join(', ')}\\rangle`;
const B7DG = `\\langle ${gradOf(B7G, ['2x', '1', '-3z^2'], XYZ, SAMPLES3).map((g) => g.tex).join(', ')}\\rangle`;
/** The solution's checks and substitutions. */
const B7_CHECK = sumTex([B7P[0] * B7P[1], B7P[1] * B7P[2], B7P[2] * B7P[0]], B7F(...B7P)); // 2 + 6 + 3
const B7_SUB = `\\langle ${[[1, 2], [0, 2], [0, 1]].map((idx, i) => sumTex(idx.map((j) => B7P[j]), B7N[i])).join(',\\ ')}\\rangle`;
const B7_DSUM = sumTex(B7N.map((g, i) => g * B7P[i]), dot(B7N, B7P)); // 5 + 8 + 9
const B7G_CHECK = sumTex([B7Q[0] ** 2, B7Q[1], -(B7Q[2] ** 3)], 0); // 1 + 0 - 1

/** Beats 8, 9: the paraboloid z = x² + y² at (1, 2, 5), as the level F = x² + y² − z = 0. */
const PARA = fn('x^2 + y^2');
const PF = fn('x^2 + y^2 - z', XYZ);
const PP = [1, 2, PARA(1, 2)];
const PN = gradient(PF, PP).map(snap); // ⟨2, 4, −1⟩
const PG2 = gradient(PARA, PP.slice(0, 2)).map(snap); // ⟨2, 4⟩
assert(PP[2] === 5 && closeV(PN, [2, 4, -1]) && closeV(PG2, PN.slice(0, 2)), 'graph as a level set');
const PFG = gradTex(gradOf(PF, ['2x', '2y', '-1'], XYZ, SAMPLES3), 'F');
/** The tangent plane z = 5 + 2(x − 1) + 4(y − 2) and F's plane agree at sample points. */
assert(linspace(-1, 2, 5).every((x) => linspace(-1, 2, 5).every((y) => {
  const z = PP[2] + PG2[0] * (x - PP[0]) + PG2[1] * (y - PP[1]);
  return close(dot(PN, [x - PP[0], y - PP[1], z - PP[2]]), 0);
})), 'same plane');

// ---------------------------------------------------------------- workout: tangent plane and normal line

const POW = (v, p) => (p === 1 ? v : `${v}^${p}`);
function levelItem({ a, p, x0 }) {
  // F = a1 x^p1 + a2 y^p2 + a3 z^p3 = k through x0
  const terms = a.map((c, i) => ({ c, p: p[i], v: XYZ[i] }));
  let text = '';
  for (const { c, p: q, v } of terms) {
    const body = `${Math.abs(c) === 1 ? '' : Math.abs(c)}${POW(v, q)}`;
    text += text ? ` ${c < 0 ? '-' : '+'} ${body}` : `${c < 0 ? '-' : ''}${body}`;
  }
  const F = fn(text, XYZ);
  const k = snap(F(...x0));
  const G = terms.map(({ c, p: q }, i) => c * q * x0[i] ** (q - 1));
  assert(closeV(gradient(F, x0), G), `level gradient ${text}`);
  const partTex = terms.map(({ c, p: q, v }) => (q === 1 ? String(c) : toTex(parse(`${c * q}${POW(v, q - 1)}`, { vars: XYZ }))));
  const tex = `${F.tex} = ${k}`;
  const ptTex = `(${x0.join(', ')})`;
  const d = dot(G, x0);
  const par = (v) => (v < 0 ? `(${v})` : String(v));
  const subTex = terms.map(({ c, p: q }, i) => (q === 1 ? String(c) : `${c * q}\\cdot ${par(x0[i])}${q > 2 ? `^${q - 1}` : ''}`));
  const kSum = sumTex(terms.map(({ c, p: q }, i) => c * x0[i] ** q), k);
  const dSum = sumTex(G.map((g, i) => g * x0[i]), d);
  return {
    prompt: `Find the tangent plane and the normal line to the surface $$${tex}$$ at the point $${ptTex}$. Enter the **normal line** (any parametrization, like \`<1, 2, 3> + t<4, 5, 6>\`); write the plane on paper.`,
    answer: { type: 'line', point: x0.slice(), direction: G },
    hints: [
      `The surface is a level set of $F(x,y,z) = ${F.tex}$, so $\\nabla F = \\langle ${partTex.join(', ')}\\rangle$ is normal to it.`,
      `Check the point is on the surface: $F${ptTex} = ${kSum} = ${k}$. Then evaluate $\\nabla F${ptTex}$.`,
    ],
    solution: [
      `$F(x,y,z) = ${F.tex}$, and the surface is the level set $F = ${k}$. Check the point: $F${ptTex} = ${kSum} = ${k}$.`,
      `$\\nabla F = \\langle ${partTex.join(', ')}\\rangle$, so $$\\nabla F${ptTex} = \\langle ${subTex.join(',\\ ')}\\rangle = ${texVec(G)},$$ a normal vector.`,
      `Tangent plane: $${pnTex(G, x0)}$. Multiply out and move the constants to the right: $$${planeText(G)} = ${dSum} = ${d}.$$`,
      `Normal line: $\\vec r(t) = ${texVec(x0)} + t${texVec(G)}$. Check: at $t = 0$ it is the point, and its direction is the plane's normal.`,
    ],
  };
}
const WO = levelItem({ a: [1, 1, -1], p: [1, 3, 2], x0: [1, 2, 3] });
assert(WO.answer.direction.join() === '1,12,-6' && WO.prompt.includes('= 0'), 'wo-normal-line is PLAN\'s');

function generateLevel(rand) {
  for (;;) {
    const a = [0, 1, 2].map(() => rand.nonzero(-3, 3));
    const p = [0, 1, 2].map(() => rand.pick([1, 2, 2, 3]));
    const x0 = [0, 1, 2].map(() => rand.nonzero(-2, 3));
    const G = a.map((c, i) => c * p[i] * x0[i] ** (p[i] - 1));
    if (p.every((q) => q === 1) || G.some((g) => Math.abs(g) > 40)) continue;
    return levelItem({ a, p, x0 });
  }
}

// ---------------------------------------------------------------- scene helpers

const CAM = [-35, 20];

/** A contour map with its gradient field and walker (beat 1). */
function mapSet(p, f, levels, { field = true } = {}) {
  const map = p.contours(f, levels, { labels: true, visible: false });
  const g = field ? p.gradientField(f, { step: 0.7, maxLen: 0.6, colorBy: null, color: C.purple, visible: false }) : null;
  return { map, g };
}

/** Three panels of beat 2, each with its gradient written under the map. */
function panel(s, x, f, kind, title) {
  const p = s.plane({ x, y: 270, width: 260, range: [-2.2, 2.2, -2.2, 2.2], labels: false, visible: false });
  const map = p.contours(f, kind === 'saddle' ? [-3, -1.5, 0, 1.5, 3] : kind === 'min' ? [0.5, 1.5, 3] : [-3, -1.5, -0.5], { visible: false });
  const g = p.gradientField(f, { step: 0.8, maxLen: 0.55, colorBy: null, color: C.purple, visible: false });
  const crit = p.critical([0, 0], kind, { visible: false });
  const grad = s.tex(GRAD2[kind], { x, y: 432, size: 30, color: C.purple, visible: false });
  const cap = s.text(title, { x, y: 482, size: 30, visible: false });
  const eq = s.tex(`f = ${f.tex}`, { x, y: 95, size: 30, visible: false });
  return { p, map, g, crit, grad, cap, eq };
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'gradient-geometry',
  title: 'Gradients, level sets, and normal vectors',
  goals: [
    '$\\nabla f(\\vec a)$ is perpendicular to the level curve (level surface) of $f$ through $\\vec a$, points uphill, and is long where contours crowd',
    'Read gradient directions and partial-derivative signs from contour maps; match gradient fields to contour maps',
    'Tangent plane to a level surface $F(x,y,z) = c$: $\\nabla F(P)\\cdot(\\vec x - P) = 0$; normal line $P + t\\nabla F(P)$',
  ],
  beats: [
    // 1
    {
      id: 'perp-level',
      title: 'Gradients cross contours at right angles',
      scene(s) {
        const p = s.plane({ x: 690, y: 300, width: 420, range: [-2.6, 2.6, -2.6, 2.6], labels: false, names: ['x', 'y'], visible: false });
        const A = mapSet(p, BOWL, BOWL_LEVELS);
        const B = mapSet(p, SAD, SAD_LEVELS);
        const Cc = mapSet(p, PROD, PROD_LEVELS);
        const q = p.point(Q, { color: C.ink, visible: false });
        const t = p.vector(Q_T, { tail: Q, color: C.orange, label: '\\vec T', visible: false });
        const g = p.vector(Q_G.map((x) => 0.35 * x), { tail: Q, color: C.purple, label: '\\nabla f', visible: false });
        const L = { x: 45, anchor: [0, 0.5] };
        const hero = s.tex(`f = ${BOWL.tex}`, { ...L, y: 80, size: 40, visible: false });
        const r1 = s.tex('\\text{along a contour: } D_{\\vec T} f = 0', { ...L, y: 160, size: 30, visible: false });
        const r2 = s.tex('\\Rightarrow\\ \\nabla f \\perp \\text{contour}', { ...L, y: 225, size: 32, color: C.purple, visible: false });
        const r3 = s.text('points uphill, to higher labels', { ...L, y: 300, size: 30, visible: false });
        const r3m = s.tex(`${GRAD1[0]} = 2\\langle x, y\\rangle`, { ...L, y: 350, size: 30, color: C.purple, visible: false });
        const r4 = s.text('longer where contours crowd', { ...L, y: 415, size: 30, visible: false });
        const r4m = s.tex('|\\nabla f| = 2\\sqrt{x^2 + y^2}', { ...L, y: 465, size: 30, color: C.purple, visible: false });
        const note = s.text('$D_{\\vec T} f$: slope of $f$ along the unit vector $\\vec T$', { ...L, y: 535, size: 28, color: C.muted, visible: false });
        return { p, A, B, Cc, q, t, g, hero, r1, r2, r3, r3m, r4, r4m, note };
      },
      steps: [
        {
          say: 'Here is the contour map of $f = x^2 + y^2${f equals x squared plus y squared}. Walk along the level curve through this point, in the direction $\\vec T${T}: $f${f} stays the same, so the directional derivative $D_{\\vec T} f${D sub T of f} is zero.',
          do: async (s, o) => {
            await s.all(o.hero.write(), o.p.fadeIn({ shift: [0, 0] }), o.p.draw({ duration: 600 }));
            await o.A.map.draw({ duration: 1000 });
            await s.all(o.A.map.highlight(2, { color: C.blue }), o.q.draw());
            await s.all(o.t.grow(), o.r1.write(), o.note.fadeIn({ delay: 400 }));
          },
          hold: 2500,
        },
        {
          say: 'But that derivative is $\\nabla f\\cdot\\vec T${grad f dot T}. A zero dot product means perpendicular: the gradient crosses the contour at a right angle. The same holds at every point, so the whole gradient field crosses the circles squarely.',
          do: async (s, o) => {
            await s.all(o.g.grow(), o.r1.swap('\\text{along a contour: } \\nabla f\\cdot\\vec T = 0'), o.r2.write({ delay: 300 }));
            await o.A.map.unhighlight();
            await o.A.g.draw();
          },
        },
        {
          say: 'The arrows point toward higher labels, uphill. Here $\\nabla f = \\langle 2x, 2y\\rangle${grad f equals two x, two y}, twice the position vector, so every arrow points straight out from the origin, where the labels grow.',
          do: async (s, o) => {
            await s.all(o.r3.fadeIn(), o.t.fadeOut(), o.g.fadeOut(), o.q.fadeOut(), o.note.fadeOut());
            await o.r3m.write();
          },
        },
        {
          say: 'And the arrows are longer where the contours crowd together, where the surface is steep. Their length, $2\\sqrt{x^2 + y^2}${two root x squared plus y squared}, grows as you move out, just where the circles get closer together.',
          do: async (s, o) => {
            await o.r4.fadeIn();
            await o.r4m.write();
          },
        },
        {
          say: 'The same rule holds for any function. Here is the saddle $x^2 - y^2${x squared minus y squared}, and then $xy${x y}: every arrow crosses its contour at a right angle.',
          do: async (s, o) => {
            await s.all(o.A.map.fadeOut(), o.A.g.fadeOut(), o.r4m.fadeOut(), o.hero.swap(`f = ${SAD.tex}`), o.r3m.swap(GRAD1[1]));
            await o.B.map.draw({ duration: 900 });
            await o.B.g.draw({ duration: 900 });
            await s.wait(800);
            await s.all(o.B.map.fadeOut(), o.B.g.fadeOut(), o.hero.swap(`f = ${PROD.tex}`), o.r3m.swap(GRAD1[2]));
            await o.Cc.map.draw({ duration: 900 });
            await o.Cc.g.draw({ duration: 900 });
          },
          hold: 2500,
        },
      ],
    },

    // 2
    {
      id: 'match-rules',
      title: 'Matching gradient fields and contours',
      scene(s) {
        const ps = [
          panel(s, 175, MIN, 'min', 'arrows out: min'),
          panel(s, 480, MAX, 'max', 'arrows in: max'),
          panel(s, 785, SAD, 'saddle', 'mixed: saddle'),
        ];
        const rule = s.text('perpendicular · uphill · longer where steep', { x: 480, y: 542, size: 30, color: C.purple, visible: false });
        return { ps, rule };
      },
      steps: [
        {
          say: 'Three rules for drawing a gradient field on a contour map: perpendicular to the contours, pointing uphill, and longer where it\'s steep.',
          do: async (s, o) => {
            await s.all(...o.ps.map((q) => q.p.fadeIn({ shift: [0, 0] })), ...o.ps.map((q) => q.p.draw({ duration: 600 })), ...o.ps.map((q) => q.eq.fadeIn()));
            await s.all(...o.ps.map((q) => q.map.draw({ duration: 900 })));
            await o.rule.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'Arrows all pointing away from a point: you are at the bottom of a pit, a minimum. All pointing toward it: the top of a hill, a maximum.',
          do: async (s, o) => {
            for (const q of o.ps.slice(0, 2)) {
              await q.g.draw({ duration: 900 });
              await s.all(q.crit.draw(), q.grad.fadeIn(), q.cap.fadeIn());
            }
          },
          hold: 2500,
        },
        {
          say: 'A mix, out along one axis and in along the other: that\'s a saddle.',
          do: async (s, o) => {
            const q = o.ps[2];
            await q.g.draw({ duration: 900 });
            await s.all(q.crit.draw(), q.grad.fadeIn(), q.cap.fadeIn());
          },
        },
      ],
    },

    // 3
    {
      id: 'try-gradient-dir',
      kind: 'try',
      title: 'Your turn',
      say: 'Which way does the gradient point at P?',
      prompt: 'The level curves of $f$ are labelled $1, 2, 3$. Which way does $\\nabla f(P)$ point?',
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 540, height: 540, range: [-3.5, 3.5, -3.5, 3.5], labels: false, names: ['x', 'y'] });
        p.contours(RAD, [1, 2, 3], { labels: true, labelSize: 56, width: 5, ramp: false, color: C.blue });
        p.point(P3, { color: C.ink, r: 12 });
        p.label(P3, 'P', { size: 64, anchor: 'below right' });
      },
      answer: { type: 'choice', value: ANS3 },
      choices: [
        { id: 'right', label: 'To the right', why: 'Perpendicular to the circle at $P$, toward the larger labels, which grow outward.' },
        { id: 'left', label: 'To the left', why: 'Perpendicular, yes, but toward smaller labels: that\'s downhill, $-\\nabla f$.' },
        { id: 'up', label: 'Up', why: 'At $P$ the circle runs straight up and down: moving up keeps $f$ constant, so that is the zero-slope direction.' },
        { id: 'down', label: 'Down', why: 'Up and down run along the contour at $P$; the gradient is perpendicular to it.' },
      ],
      hint: 'Perpendicular to the contour through $P$, toward larger values.',
      solution: [
        'The gradient is perpendicular to the level curve through $P$. At $P$ the circle is vertical, so the gradient is horizontal.',
        'It points toward higher values: the labels increase outward ($1, 2, 3$), so at $P$ outward is **to the right**.',
      ],
    },

    // 4
    {
      id: 'try-contour-partials',
      kind: 'try',
      title: 'Select ALL',
      say: 'Exam style: select all the true statements.',
      prompt: 'Contour map of $f$. At $A$ the level curve has a vertical tangent, at $B$ a horizontal one. Select **ALL** true statements.',
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 816, height: 528, range: [-3.4, 3.4, -2.2, 2.2], labels: false, names: ['x', 'y'] });
        p.contours(ELL, [1, 4, 9], { labels: true, labelSize: 56, width: 5, ramp: false, color: C.blue });
        p.point(A4, { color: C.ink, r: 12 });
        p.point(B4, { color: C.ink, r: 12 });
        p.label(A4, 'A', { size: 64, anchor: 'below right' });
        p.label([-0.45, 1.24], 'B', { size: 56, anchor: 'center' });
      },
      answer: { type: 'multi', value: ANS4 },
      choices: [
        { id: 'a', label: '$f_y(A) = 0$', why: 'Vertical tangent ⇒ the gradient is horizontal ⇒ no y-component: $f_y(A) = 0$.' },
        { id: 'b', label: '$f_x(B) = 0$', why: 'Horizontal tangent ⇒ the gradient is vertical ⇒ $f_x(B) = 0$.' },
        { id: 'c', label: '$\\nabla f(A) = \\vec 0$', why: '$A$ is an ordinary point on a level curve: the gradient isn\'t zero there, it\'s horizontal.' },
        { id: 'd', label: '$f_x(A) = 0$', why: 'Walking east from $A$ crosses the level curves, so $f$ changes: $f_x(A) \\ne 0$.' },
        { id: 'e', label: '$f_x(A) > 0$', why: 'Moving right from $A$ goes toward larger labels ($4 \\to 9$), so $f$ increases: $f_x(A) > 0$.' },
        { id: 'f', label: '$f_y(B) < 0$', why: 'Moving up from $B$ goes from the level $4$ toward $9$: $f$ increases, so $f_y(B) > 0$.' },
      ],
      hint: 'The gradient is perpendicular to the tangent and points toward larger labels. Which component of a horizontal vector is zero, and which way does it point?',
      solution: [
        'At $A$ the tangent is vertical, so $\\nabla f(A)$ is horizontal: $f_y(A) = 0$. It points toward larger labels, to the right ($4 \\to 9$), so $f_x(A) > 0$.',
        'At $B$ the tangent is horizontal, so $\\nabla f(B)$ is vertical: $f_x(B) = 0$. Going up from $B$ the labels grow, so $f_y(B) > 0$.',
        `For instance $f = ${ELL.tex}$ has $${GELL}$, so $\\nabla f(A) = ${vec(GA4)}$ at $A = ${pt(A4)}$ and $\\nabla f(B) = ${vec(GB4)}$ at $B = ${pt(B4)}$.`,
      ],
    },

    // 5
    {
      id: 'level-surface-plane',
      title: 'Tangent planes to level surfaces',
      scene(s) {
        const sp = s.space3d({ x: 665, y: 300, size: 400, range: 2.8, yaw: CAM[0], pitch: CAM[1], visible: false });
        const E = sp.parametric(P.ellipsoid({ a: E_AXES[0], b: E_AXES[1], c: E_AXES[2] }), { color: C.blue, opacity: 0.55, mesh: 8, res: [32, 18], visible: false });
        const dotP = sp.point(E_P, { color: C.ink, visible: false });
        const nv = sp.vector(E_G.map((x) => 0.22 * x), { tail: E_P, color: C.purple, label: '\\nabla F', visible: false });
        const T = sp.plane({ normal: E_N, d: E_D }, { center: E_P, extent: 1.1, color: C.green, opacity: 0.4, visible: false });
        const L = { x: 45, anchor: [0, 0.5] };
        const hero = s.tex(`${ELLIPSOID.tex} = ${E_C}`, { ...L, y: 58, size: 36, visible: false });
        const at = s.tex(`F = ${ELLIPSOID.tex},\\ \\ P = ${pt(E_P)}`, { ...L, y: 104, size: 28, color: C.muted, visible: false });
        const r1 = s.tex(`\\nabla F = \\langle ${DE.map((g) => g.tex).join(', ')}\\rangle`, { ...L, y: 156, size: 32, visible: false });
        const r2 = s.tex(`\\nabla F(P) = ${vec(E_G)}`, { ...L, y: 206, size: 32, color: C.purple, visible: false });
        const card = s.defCard({ kind: 'theorem', x: 250, y: 312, width: 400, title: 'Tangent plane to $F = c$', body: '$\\nabla F(P)\\cdot(\\vec x - P) = 0$', visible: false });
        const xnote = s.tex('\\vec x = \\langle x, y, z\\rangle', { ...L, y: 401, size: 28, color: C.muted, visible: false });
        const pn = s.tex(pnTex(E_G, E_P), { ...L, y: 447, size: 30, visible: false });
        const mid = s.tex(E_PLANE2, { ...L, y: 493, size: 30, visible: false });
        const r3 = s.tex(`\\col{green}{${planeText(E_N)} = ${E_D}}`, { ...L, y: 541, size: 34, visible: false });
        return { sp, E, dotP, nv, T, hero, at, r1, r2, card, xnote, pn, mid, r3 };
      },
      steps: [
        {
          say: 'One dimension up, the same fact holds. The ellipsoid $x^2 + 2y^2 + 3z^2 = 6${x squared plus two y squared plus three z squared equals six} is a level surface of $F${F}, and at the point $(1,1,1)${one, one, one} the gradient of $F${F} is perpendicular to the surface.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write(), o.at.fadeIn({ delay: 400 }));
            await s.all(o.E.grow({ duration: 1400 }), o.dotP.draw({ delay: 900 }));
          },
        },
        {
          say: 'Its three partials give $\\nabla F = \\langle 2x, 4y, 6z\\rangle${grad F equals two x, four y, six z}. At $P${P} that is $\\langle 2, 4, 6\\rangle${two, four, six}: the purple arrow, sticking straight out of the ellipsoid.',
          do: async (s, o) => {
            await o.r1.write();
            await s.all(o.r2.write(), o.nv.grow());
          },
          hold: 2000,
        },
        {
          say: 'So $\\nabla F(P)${grad F at P} is a normal vector, and the tangent plane is $\\nabla F(P)\\cdot(\\vec x - P) = 0${grad F at P, dot x minus P, equals zero}.',
          do: async (s, o) => {
            await s.all(o.card.reveal(), o.xnote.fadeIn({ delay: 800 }));
            await o.T.fadeIn({ shift: [0, 0] });
          },
          hold: 2500,
        },
        {
          say: 'Here: two, four, six, dotted with $x - 1${x minus one}, $y - 1${y minus one}, $z - 1${z minus one}. Divide by two: $x + 2y + 3z = 6${x plus two y plus three z equals six}.',
          do: async (s, o) => {
            await o.pn.write();
            await o.mid.write();
            await o.r3.write();
            await o.sp.orbit(60, 5000);
          },
          hold: 3000,
        },
      ],
    },

    // 6
    {
      id: 'level-plane-2',
      title: 'A messier surface',
      scene(s) {
        const L = { x: 45, anchor: [0, 0.5] };
        const rows = [
          [`${M.tex} = ${M_C}`, 62, 36, C.ink],
          [`P = ${pt(M_P)}:\\ \\ ${M_CHECK} = ${M_C}\\ \\col{green}{\\checkmark}`, 114, 30, C.muted],
          [`\\nabla F = \\langle ${DM.map((g) => g.tex).join(',\\ ')}\\rangle`, 172, 30, C.ink],
          [`\\nabla F(P) = ${M_SUB}`, 226, 30, C.purple],
          [`= ${vec(M_G)}`, 274, 30, C.purple, 160],
          [pnTex(M_G, M_P), 340, 30, C.ink],
          [`${planeText(M_G)} = ${M_DSUM} = ${M_D}`, 395, 30, C.green],
          [`\\vec r(t) = ${texVec(M_P)} + t${texVec(M_G)}`, 465, 30, C.purple],
        ].map(([t, y, size, color, x = L.x]) => s.tex(t, { ...L, x, y, size, color, visible: false }));
        const sp = s.space3d({ x: 755, y: 300, size: 250, range: [[0, 2], [0, M_YMAX], [0, 2]], floor: true, yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = sp.parametric((u, v) => [u, M_Y(u, v), v], { u: M_U, v: M_V, color: C.blue, opacity: 0.55, mesh: 6, res: 24, visible: false });
        const dotP = sp.point(M_P, { color: C.ink, visible: false });
        const nv = sp.vector(M_G.map((x) => 0.12 * x), { tail: M_P, color: C.purple, label: '\\nabla F', visible: false });
        const T = sp.plane({ normal: M_G, d: M_D }, { center: M_P, extent: 0.55, color: C.green, opacity: 0.4, visible: false });
        const line = sp.line(M_P, M_G, { color: C.purple, width: 2.5, dash: true, visible: false });
        return { rows, sp, S, dotP, nv, T, line };
      },
      steps: [
        {
          say: 'A messier one: $x^2y + yz^3 + xz = 5${x squared y plus y z cubed plus x z equals five} at $(1,2,1)${one, two, one}. First check the point is on the surface: two plus two plus one is five.',
          do: async (s, o) => {
            await s.all(o.rows[0].write(), o.sp.draw());
            await s.all(o.rows[1].write(), o.S.grow({ duration: 1300 }), o.dotP.draw({ delay: 800 }));
          },
        },
        {
          say: 'Then the three partials, and plug in the point: five, two, seven.',
          do: async (s, o) => {
            await o.rows[2].write();
            await o.rows[3].write();
            await s.all(o.rows[4].write(), o.nv.grow());
          },
          hold: 3000,
        },
        {
          say: 'The point and the normal give the plane: $5(x-1) + 2(y-2) + 7(z-1) = 0${five times x minus one, plus two times y minus two, plus seven times z minus one, equals zero}.',
          do: async (s, o) => {
            await o.rows[5].write();
            await o.rows[6].write();
            await o.T.fadeIn({ shift: [0, 0] });
          },
          hold: 3000,
        },
        {
          say: 'And the normal line is the point plus $t${t} times the gradient: it pierces the surface straight through, at a right angle.',
          do: async (s, o) => {
            await o.rows[7].write();
            await o.line.draw();
            await o.sp.orbit(40, 4500);
          },
          hold: 2500,
        },
      ],
    },

    // 7
    {
      id: 'fill-level-plane',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Two quick ones: a tangent plane and a normal line.',
      prompt: `(a) The tangent plane to $${B7F.tex} = ${B7F(...B7P)}$ at $${pt(B7P)}$: type an equation (like \`2x - y + z = 3\`). (b) The normal line to $${B7G.tex} = 0$ at $${pt(B7Q)}$: type a line (like \`<1, 0, 2> + t<3, 1, -1>\`).`,
      lines: [
        ['\\text{(a)}', { id: 'plane', answer: { type: 'equation', value: B7_KEY, vars: XYZ }, hint: `With $F = ${B7F.tex}$, $\\nabla F = ${B7DF}$; evaluate it at the point.` }],
        ['\\text{(b)}', { id: 'line', answer: { type: 'line', point: B7Q, direction: B7GN }, hint: `With $G = ${B7G.tex}$, $\\nabla G = ${B7DG}$; at the point it is the line's direction.` }],
      ],
      solution: [
        `With $F = ${B7F.tex}$, first check the point: $F${pt(B7P)} = ${B7_CHECK} = ${B7F(...B7P)}$. Then $\\nabla F = ${B7DF}$, so $$\\nabla F${pt(B7P)} = ${B7_SUB} = ${vec(B7N)}.$$ The plane: $${pnTex(B7N, B7P)}$; multiplying out, $${planeText(B7N)} = ${B7_DSUM} = ${dot(B7N, B7P)}$.`,
        `With $G = ${B7G.tex}$, check: $G${pt(B7Q)} = ${B7G_CHECK} = 0$. Then $\\nabla G = ${B7DG}$, so $\\nabla G${pt(B7Q)} = ${vec(B7GN)}$, and the normal line is $\\vec r(t) = ${texVec(B7Q)} + t${texVec(B7GN)}$.`,
      ],
    },

    // 8
    {
      id: 'graph-as-level',
      title: 'A graph is a level surface',
      scene(s) {
        const sp = s.space3d({ x: 740, y: 305, size: 330, range: [[-2.6, 2.6], [-2.6, 2.6], [0, 6.6]], floor: true, yaw: -45, pitch: 20, visible: false });
        const S = sp.surface(PARA, { domain: { disk: 2.5 }, color: C.blue, opacity: 0.55, mesh: 8, visible: false });
        const T = sp.plane({ normal: PN, d: PN[0] * PP[0] + PN[1] * PP[1] + PN[2] * PP[2] }, { center: PP, extent: 0.9, color: C.green, opacity: 0.45, visible: false });
        const nv = sp.vector(PN.map((x) => 0.35 * x), { tail: PP, color: C.purple, label: '\\vec N', visible: false });
        const L = { x: 45, anchor: [0, 0.5] };
        const hero = s.tex(`z = f(x, y) = ${PARA.tex}`, { ...L, y: 62, size: 36, visible: false });
        const at = s.tex(`P = ${pt(PP)},\\ \\ ${PP[2]} = ${PP[0]}^2 + ${PP[1]}^2`, { ...L, y: 108, size: 28, color: C.muted, visible: false });
        const r1 = s.tex(`F = ${PF.tex} = 0`, { ...L, y: 162, size: 34, visible: false });
        const r2 = s.tex(`${PFG} = \\langle f_x, f_y, -1\\rangle`, { ...L, y: 217, size: 30, color: C.purple, visible: false });
        const r2b = s.tex(`\\nabla F(P) = ${vec(PN)}`, { ...L, y: 267, size: 32, color: C.purple, visible: false });
        const r3 = s.tex(`${pnTex(PN, PP)}`, { ...L, y: 327, size: 30, visible: false });
        const r4 = s.tex(`\\col{green}{z = ${PP[2]} + ${PG2[0]}(x - ${PP[0]}) + ${PG2[1]}(y - ${PP[1]})}`, { ...L, y: 387, size: 32, visible: false });
        const r5 = s.text('the linearization, as before:', { ...L, y: 445, size: 30, color: C.muted, visible: false });
        const r6 = s.tex(`f(${PP[0]}, ${PP[1]}) = ${PP[2]},\\ f_x(${PP[0]}, ${PP[1]}) = ${PG2[0]},\\ f_y(${PP[0]}, ${PP[1]}) = ${PG2[1]}`, { ...L, y: 492, size: 28, color: C.muted, visible: false });
        return { sp, S, T, nv, hero, at, r1, r2, r2b, r3, r4, r5, r6 };
      },
      steps: [
        {
          say: 'Here is a nice consequence. Take the graph $z = x^2 + y^2${z equals x squared plus y squared} and move everything to one side: it is the zero level of $F = x^2 + y^2 - z${F equals x squared plus y squared minus z}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write(), o.at.fadeIn({ delay: 400 }), o.S.grow({ delay: 300 }));
            await o.r1.write();
          },
        },
        {
          say: 'Its gradient is $\\langle f_x, f_y, -1\\rangle${f sub x, f sub y, minus one}: here $\\langle 2, 4, -1\\rangle${two, four, minus one}, sticking out of the surface.',
          do: async (s, o) => {
            await s.all(o.r2.write(), o.nv.grow());
            await o.r2b.write();
          },
          hold: 2500,
        },
        {
          say: 'Its plane, solved for $z${z}, is exactly the tangent plane you got from the linearization. One method covers both kinds of surface.',
          do: async (s, o) => {
            await o.r3.write();
            await s.all(o.r4.write(), o.T.fadeIn({ shift: [0, 0] }));
            await o.r5.fadeIn();
            await o.r6.write();
            await o.sp.orbit(20, 3500);
          },
          hold: 3000,
        },
      ],
    },

    // 9
    {
      id: 'mistake-graph-gradient',
      title: 'The trap: whose gradient?',
      scene(s) {
        const sp = s.space3d({ x: 690, y: 300, size: 330, range: [[-2.6, 2.6], [-2.6, 2.6], [0, 6.6]], floor: true, yaw: -38, pitch: 25, visible: false });
        const S = sp.surface(PARA, { domain: { disk: 2.5 }, color: C.blue, opacity: 0.5, mesh: 8 });
        const nvR = sp.vector(PN.map((x) => 0.35 * x), { tail: PP, color: C.purple, label: '\\vec N', visible: false });
        const wrong = sp.vector([...PG2.map((x) => 0.35 * x), 0], { tail: PP, color: C.yellow, label: '\\nabla f\\,?', visible: false });
        const ring = S.contours([PP[2]], { color: C.blue, visible: false });
        const ringFloor = S.contours([PP[2]], { color: C.blue, dropped: true, visible: false });
        const gFloor = sp.gradient(PARA, PP.slice(0, 2), { scale: 0.25, color: C.purple, label: null, visible: false });
        const gLab = sp.label3d([PP[0] + 0.25 * PG2[0], PP[1] + 0.25 * PG2[1], 0], '\\nabla f', { color: C.purple, size: 34, anchor: 'below', backing: true, visible: false });
        const drop = sp.path([[PP[0], PP[1], 0], PP], { color: C.muted, width: 2.5, dash: true, visible: false });
        const L = { x: 45, anchor: [0, 0.5] };
        const bad = s.tex(`\\nabla f = ${vec(PG2)} \\perp \\text{surface}`, { ...L, y: 110, size: 34, color: C.yellow, visible: false });
        const r1 = s.tex(`\\nabla f = ${vec(PG2)}\\ \\text{is in the } xy\\text{-plane,}`, { ...L, y: 230, size: 30, visible: false });
        const r1b = s.tex('\\perp \\text{ the contour } x^2 + y^2 = 5', { ...L, y: 285, size: 30, visible: false });
        const r2 = s.tex(`\\vec N = \\nabla F = ${vec(PN)} \\perp \\text{surface}`, { ...L, y: 380, size: 32, color: C.purple, visible: false });
        const r3 = s.text('$F$ has three variables; $f$ has two.', { ...L, y: 450, size: 30, color: C.muted, visible: false });
        return { sp, S, nvR, wrong, ring, ringFloor, gFloor, gLab, drop, bad, r1, r1b, r2, r3 };
      },
      steps: [
        {
          say: 'Here\'s the trap. For $f(x,y) = x^2 + y^2${f of x, y equals x squared plus y squared}, is $\\nabla f = \\langle 2, 4\\rangle${grad f equals two, four} perpendicular to the surface? Drawn at the point, it\'s a flat arrow with no $z${z}-component, and a graph is never vertical, so its normal always has one. No: it isn\'t the normal.',
          do: async (s, o) => {
            await o.sp.draw();
            await s.all(o.bad.write(), o.wrong.grow());
            await s.strike(o.bad, { color: 'red' });
          },
          hold: 2500,
        },
        {
          say: 'The gradient of a two-variable function is a two-dimensional vector. It lives on the map, under the surface, perpendicular to the contour $x^2 + y^2 = 5${x squared plus y squared equals five}.',
          do: async (s, o) => {
            await o.wrong.fadeOut();
            await o.ring.draw();
            await s.all(o.ringFloor.draw(), o.drop.draw(), o.r1.write());
            await s.all(o.gFloor.grow(), o.gLab.fadeIn({ delay: 400 }), o.r1b.write());
          },
        },
        {
          say: 'The surface\'s normal comes from $F${F} of three variables: $\\langle 2, 4, -1\\rangle${two, four, minus one}. Two variables: perpendicular to contours. Three variables: perpendicular to the surface.',
          do: async (s, o) => {
            await s.all(o.nvR.grow(), o.r2.write());
            await o.r3.fadeIn();
          },
        },
      ],
    },

    // 10
    {
      id: 'wo-normal-line',
      kind: 'workout',
      title: 'Work it out',
      say: 'Tangent plane and normal line, start to finish.',
      ...WO,
      generate: generateLevel,
    },

    // 11
    {
      id: 'cp-perp',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: why is the gradient perpendicular to the level curve?',
      prompt: 'Why is $\\nabla f(\\vec a)$ perpendicular to the level curve of $f$ through $\\vec a$?',
      points: [
        'Along the level curve $f$ is constant.',
        'Parametrize the curve by $\\vec r(t)$; by the chain rule $\\frac{d}{dt}f(\\vec r(t)) = \\nabla f\\cdot\\vec r\\,\'(t)$, and this is $0$ since $f$ is constant.',
        '$\\vec r\\,\'(t)$ is tangent to the curve.',
        'So $\\nabla f$ has zero dot product with the tangent: it is perpendicular to the curve.',
      ],
    },

    // 12
    {
      id: 'summary-gradient-geometry',
      title: 'What you have now',
      scene(s) {
        const p = s.plane({ x: 250, y: 260, width: 360, range: [-2.4, 2.4, -2.4, 2.4], labels: false, visible: false });
        const map = p.contours(BOWL, [1, 2, 3, 4, 5], { labels: [1, 2, 3, 5], visible: false });
        const g = p.gradientField(BOWL, { step: 0.8, maxLen: 0.6, colorBy: null, color: C.purple, visible: false });
        const sp = s.space3d({ x: 700, y: 260, size: 320, range: 2.8, yaw: CAM[0], pitch: CAM[1], visible: false });
        const E = sp.parametric(P.ellipsoid({ a: E_AXES[0], b: E_AXES[1], c: E_AXES[2] }), { color: C.blue, opacity: 0.55, mesh: 6, res: [28, 16], visible: false });
        const nv = sp.vector(E_G.map((x) => 0.22 * x), { tail: E_P, color: C.purple, visible: false });
        const T = sp.plane({ normal: E_N, d: E_D }, { center: E_P, extent: 1, color: C.green, opacity: 0.4, visible: false });
        const c1 = s.tex('\\nabla f \\perp \\text{level curves, uphill}', { x: 250, y: 475, size: 32, visible: false });
        const c2 = s.tex('\\nabla F(P)\\cdot(\\vec x - P) = 0', { x: 700, y: 475, size: 32, visible: false });
        const next = s.text('Next: where the gradient vanishes', { x: 480, y: 545, size: 30, color: C.muted, visible: false });
        return { p, map, g, sp, E, nv, T, c1, c2, next };
      },
      steps: [
        {
          say: 'The gradient is perpendicular to level sets, and it points uphill, longest where the contours crowd. That lets you read it straight off a contour map.',
          do: async (s, o) => {
            await s.all(o.p.fadeIn({ shift: [0, 0] }), o.p.draw({ duration: 600 }));
            await o.map.draw({ duration: 900 });
            await s.all(o.g.draw(), o.c1.fadeIn());
          },
        },
        {
          say: 'For a surface $F = c${F equals c}, the gradient is a normal vector: it gives the tangent plane and the normal line. Next: what happens where the gradient is zero.',
          do: async (s, o) => {
            await o.sp.draw();
            await s.all(o.E.grow({ duration: 1200 }), o.nv.grow({ delay: 900 }), o.T.fadeIn({ shift: [0, 0], delay: 1200 }), o.c2.write());
            await s.all(o.next.fadeIn(), o.sp.orbit(45, 4000));
          },
        },
      ],
    },
  ],
};
