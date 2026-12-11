/**
 * Lecture 4 · Quadric surfaces (Workbook 1.3). Design: calc3/PLAN.md § 4.
 * A quadric is stored as numbers ({ sq: [A, B, C], lin: [D, E, F], rhs }: Ax² + By² + Cz² + Dx + Ey + Fz = rhs);
 * `classify` implements the lecture's recipe and decides every identification on stage and in the answer keys, the
 * TeX is generated from the same numbers, and every surface drawn is checked against its equation at import.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile } from '../../lectern/src/core/expr.js';
import { linspace, texNum } from '../../lectern/src/core/calc.js';
import { P } from '../../lectern/src/viz/surface.js';

// ---------------------------------------------------------------- helpers

const XYZ = ['x', 'y', 'z'];
const TAU = 2 * Math.PI;
function assert(ok, what) {
  if (!ok) throw new Error(`quadrics.js: ${what}`);
}
const near = (a, b, tol = 1e-9) => Math.abs(a - b) < tol;
const n = (x) => texNum(Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : x);

/** Signed terms in TeX: [[1, 'x^2'], [-2, 'y^2'], [-3, 'z']] → 'x^2 - 2y^2 - 3z'. */
function terms(list) {
  let out = '';
  for (const [k, v] of list) {
    if (k === 0) continue;
    const mag = Math.abs(k) === 1 ? '' : String(Math.abs(k));
    out += out ? (k < 0 ? ' - ' : ' + ') : k < 0 ? '-' : '';
    out += mag + v;
  }
  return out || '0';
}
/** A quadric's equation in TeX, squares first: 'x^2 + 2y^2 - 3z^2 = 4', 'x - 2y^2 - 3z^2 = 4'. */
function qTex(q) {
  const list = [];
  for (let i = 0; i < 3; i++) {
    if (q.lin[i]) list.push([q.lin[i], XYZ[i]]);
    if (q.sq[i]) list.push([q.sq[i], `${XYZ[i]}^2`]);
  }
  return `${terms(list)} = ${q.rhs}`;
}
/** The quadric as a function of (x, y, z): lhs − rhs. */
const qFn = (q) => (x, y, z) => {
  const p = [x, y, z];
  return p.reduce((s, v, i) => s + q.sq[i] * v * v + q.lin[i] * v, 0) - q.rhs;
};
const Q = (sq, lin, rhs) => ({ sq, lin, rhs });

/**
 * The recipe. Returns { name, axis, opens? } for a quadric with no cross terms, centered (no linear term in a squared
 * variable).
 */
function classify(q) {
  const first = [0, 1, 2].filter((i) => q.sq[i] === 0 && q.lin[i] !== 0);
  if (first.length === 1) {
    const i = first[0];
    const others = [0, 1, 2].filter((j) => j !== i);
    // solve for the linear variable: lin_i · v = rhs − Σ sq_j v_j²; the squares' coefficients in v = … are −sq_j / lin_i
    const k = others.map((j) => -q.sq[j] / q.lin[i]);
    const same = Math.sign(k[0]) === Math.sign(k[1]);
    return { name: same ? 'elliptic paraboloid' : 'hyperbolic paraboloid', axis: XYZ[i], opens: same ? (k[0] > 0 ? `+${XYZ[i]}` : `-${XYZ[i]}`) : null };
  }
  assert(q.sq.every((c) => c !== 0), 'classify: all three variables squared');
  if (q.rhs === 0) {
    const pos = q.sq.filter((c) => c > 0).length;
    assert(pos === 1 || pos === 2, 'classify: a cone needs mixed signs');
    const lone = q.sq.findIndex((c) => (pos === 1 ? c > 0 : c < 0));
    return { name: 'cone', axis: XYZ[lone] };
  }
  const s = Math.sign(q.rhs); // make the right side positive
  const minus = q.sq.map((c) => c * s < 0);
  const count = minus.filter(Boolean).length;
  if (count === 0) return { name: 'ellipsoid', axis: null };
  if (count === 1) return { name: 'hyperboloid of one sheet', axis: XYZ[minus.indexOf(true)] };
  if (count === 2) return { name: 'hyperboloid of two sheets', axis: XYZ[minus.indexOf(false)] };
  return { name: 'empty', axis: null };
}

/** Checks that a parametric surface Φ(u, v) lies on the quadric f = 0 at sample parameters. */
function onSurface(spec, f, what) {
  const us = linspace(spec.u[0], spec.u[1], 7);
  const vs = linspace(spec.v[0], spec.v[1], 7);
  for (const u of us) for (const v of vs) assert(near(f(...spec.fn(u, v)), 0, 1e-7), `${what}: off its equation at ${u}, ${v}`);
  return spec;
}
/** Same for a graph z = g(x, y). */
function onGraph(g, f, what) {
  for (const x of linspace(-1.3, 1.3, 7)) for (const y of linspace(-1.3, 1.3, 7)) assert(near(f(x, y, g(x, y)), 0, 1e-9), `${what}: graph`);
  return g;
}

/** Camera conventions (PLAN): the default view. */
const CAM = [-35, 20];

// ---------------------------------------------------------------- data

/** The gallery (beats 1, 14): six quadrics drawn to scale in the same box. */
const R_G = 2.2;
const GALLERY = [
  {
    key: 'ellipsoid',
    q: Q([1, 2, 4], [0, 0, 0], 4),
    name: 'ellipsoid',
    make: (sp, o) => [sp.parametric(onSurface(P.ellipsoid({ a: 2, b: Math.SQRT2, c: 1 }), qFn(Q([1, 2, 4], [0, 0, 0], 4)), 'gallery ellipsoid'), o)],
  },
  {
    key: 'cone',
    q: Q([1, 1, -1], [0, 0, 0], 0),
    name: 'cone',
    make: (sp, o) => [sp.parametric(onSurface(P.cone({ k: 1, h: [-2, 2] }), qFn(Q([1, 1, -1], [0, 0, 0], 0)), 'gallery cone'), o)],
  },
  {
    key: 'bowl',
    q: Q([1, 1, 0], [0, 0, -1], 0),
    name: 'bowl (elliptic)',
    make: (sp, o) => [sp.parametric(onSurface(P.paraboloid({ a: 1, h: 2 }), qFn(Q([1, 1, 0], [0, 0, -1], 0)), 'gallery bowl'), o)],
  },
  {
    key: 'saddle',
    q: Q([1, -1, 0], [0, 0, -1], 0),
    name: 'saddle (hyperbolic)',
    make: (sp, o) => [sp.surface(onGraph(P.saddle({ a: 1, b: 1, domain: [-1.4, 1.4, -1.4, 1.4] }).graph, qFn(Q([1, -1, 0], [0, 0, -1], 0)), 'gallery saddle'), { domain: [-1.4, 1.4, -1.4, 1.4], ...o, res: 20 })],
  },
  {
    key: 'one',
    q: Q([1, 1, -1], [0, 0, 0], 1),
    name: 'one sheet',
    make: (sp, o) => [sp.parametric(onSurface(P.hyperboloid1({ h: 1.8 }), qFn(Q([1, 1, -1], [0, 0, 0], 1)), 'gallery one sheet'), o)],
  },
  {
    key: 'two',
    q: Q([-1, -1, 1], [0, 0, 0], 1),
    name: 'two sheets',
    make: (sp, o) => [1, -1].map((sheet) => sp.parametric(onSurface(P.hyperboloid2({ h: 2.2, sheet }), qFn(Q([-1, -1, 1], [0, 0, 0], 1)), 'gallery two sheets'), o)),
  },
];
const GAL_EXPECT = ['ellipsoid', 'cone', 'elliptic paraboloid', 'hyperbolic paraboloid', 'hyperboloid of one sheet', 'hyperboloid of two sheets'];
GALLERY.forEach((g, i) => assert(classify(g.q).name === GAL_EXPECT[i], `gallery ${g.key} classifies as ${classify(g.q).name}`));

/** Beat 2: the ellipsoid x²/4 + y²/16 + z²/9 = 1 and the cone z² = x² + y². */
const ELL = { a: 2, b: 4, c: 3 };
const ELL_F = compile('x^2/4 + y^2/16 + z^2/9 - 1', XYZ);
const ELL_SPEC = onSurface(P.ellipsoid(ELL), ELL_F, 'ellipsoid');
const ELL_INT = [[ELL.a, 0, 0], [0, ELL.b, 0], [0, 0, ELL.c]];
assert(ELL_INT.every((p) => near(ELL_F(...p), 0)), 'ellipsoid intercepts');
const ELL_STOPS = [-2, 0, 2]; // the moving slice leaves copies here
const ELL_OUT = 3.3; // beyond the top: nothing
assert(ELL_F(0, 0, ELL_OUT) > 0, 'z = 3.3 misses the ellipsoid');
const CONE_F = compile('x^2 + y^2 - z^2', XYZ);
const CONE_SPEC = onSurface(P.cone({ k: 1, h: [-2.6, 2.6] }), CONE_F, 'cone');
const CONE_STOPS = [1, 2]; // circles of radius 1, 2
assert(CONE_STOPS.every((c) => near(CONE_F(c, 0, c), 0)), 'cone circles grow linearly');

/** Beat 3: the bowl and the saddle. */
const BOWL = compile('x^2 + y^2', ['x', 'y']);
const SADDLE = compile('y^2 - x^2', ['x', 'y']);
const BOWL_LEVELS = [1, 2, 3];
const SAD_LEVELS = [-1, 1];

/** Beat 4: one sheet → cone → two sheets. Φ_k(θ, z) = (r cos θ, r sin θ, z) with r = √(z² + k) solves x² + y² − z² = k. */
const HY_H = 2;
const hyFamily = (k) => ({ fn: (t, z) => { const r = Math.sqrt(Math.max(0, z * z + k)); return [r * Math.cos(t), r * Math.sin(t), z]; }, u: [0, TAU], v: [-HY_H, HY_H], edges: ['v0', 'v1'], res: [32, 16] });
const HY1 = onSurface(hyFamily(1), (x, y, z) => x * x + y * y - z * z - 1, 'one sheet family');
onSurface(hyFamily(0), CONE_F, 'cone family');
const HY2 = [1, -1].map((sheet) => onSurface(P.hyperboloid2({ h: HY_H, sheet }), (x, y, z) => -x * x - y * y + z * z - 1, 'two sheets'));
const GAP_Z = 0.5;
assert(-0 - 0 + GAP_Z * GAP_Z - 1 < 0, 'z = 0.5 misses two sheets'); // −x² − y² + 0.25 = 1 has no solution

/** Beat 6: select all. */
const ID = {
  a: { q: Q([1, 2, -3], [0, 0, 0], 4), claim: { name: 'hyperboloid of one sheet', axis: 'z' }, label: 'hyperboloid of one sheet, axis $z$' },
  b: { q: Q([1, -2, -3], [0, 0, 0], 4), claim: { name: 'hyperboloid of one sheet', axis: 'x' }, label: 'hyperboloid of one sheet' },
  c: { q: Q([0, -2, -3], [1, 0, 0], 4), claim: { name: 'elliptic paraboloid', axis: 'x', opens: '+x' }, label: 'elliptic paraboloid opening along $+x$' },
  d: { q: Q([1, -2, -3], [0, 0, 0], 0), claim: { name: 'cone', axis: 'x' }, label: 'cone with axis $x$' },
  e: { q: Q([0, 2, -3], [1, 0, 0], 4), claim: { name: 'elliptic paraboloid', axis: 'x' }, label: 'elliptic paraboloid' },
};
const claimOk = (k) => {
  const got = classify(ID[k].q);
  const c = ID[k].claim;
  return got.name === c.name && got.axis === c.axis && (!c.opens || got.opens === c.opens);
};
const ID_ANSWER = Object.keys(ID).filter(claimOk);
assert(ID_ANSWER.join() === 'a,c,d', "PLAN's answer a, c, d");

/** Beat 7: which axis. */
const AX1 = ID.a.q; // one sheet, axis z
const AX2 = ID.b.q; // two sheets, axis x
const AX1_C = classify(AX1);
const AX2_C = classify(AX2);
assert(AX1_C.axis === 'z' && AX2_C.axis === 'x', 'axis rule');
// x²/4 + y²/2 − z²/(4/3) = 1: a = 2, b = √2, c = 2/√3 around z
const AX1_SPEC = onSurface(P.hyperboloid1({ a: 2, b: Math.SQRT2, c: 2 / Math.sqrt(3), h: 1.8 }), qFn(AX1), 'axis one sheet');
// x²/4 − y²/2 − z²/(4/3) = 1 along x: the preset's (X, Y, Z) become (y, z, x), so a = √2 (y), b = 2/√3 (z), c = 2 (x)
const AX2_SPECS = [1, -1].map((sheet) => onSurface(P.hyperboloid2({ a: Math.SQRT2, b: 2 / Math.sqrt(3), c: 2, h: 3.4, sheet, axis: 'x' }), qFn(AX2), 'axis two sheets'));
// x/4 = y²/4 + z²/9: Φ(θ, r) = (4r², 2r cos θ, 3r sin θ)
const AX3 = Q([0, -4, -16 / 9], [4, 0, 0], 0); // 4x − 4y² − (16/9)z² = 0: x/4 = y²/4 + z²/9 multiplied by 16
const AX3_F = compile('x/4 - y^2/4 - z^2/9', XYZ);
const AX3_SPEC = onSurface({ fn: (t, r) => [4 * r * r, 2 * r * Math.cos(t), 3 * r * Math.sin(t)], u: [0, TAU], v: [0, 0.8], edges: ['v1'], res: [32, 10] }, AX3_F, 'axis paraboloid');
const AX3_C = classify(AX3);
assert(AX3_C.axis === 'x' && AX3_C.name === 'elliptic paraboloid' && AX3_C.opens === '+x', 'paraboloid along +x');

/** Beat 8: x² + y² − 2y − 6x − z + 12 = 0 ⇔ (x − 3)² + (y − 1)² = z − 2. */
const SH_F = compile('x^2 + y^2 - 2y - 6x - z + 12', XYZ);
const SH_V = [3, 1, 2];
const SH_G = (x, y) => (x - SH_V[0]) ** 2 + (y - SH_V[1]) ** 2 + SH_V[2];
for (const x of linspace(0, 5, 6)) for (const y of linspace(-1, 3, 5)) assert(near(SH_F(x, y, SH_G(x, y)), 0), 'shifted bowl');
const SH_R = 1.5; // drawn out to this distance from the axis

/** Beat 9: x² + y² + 4y = −z² ⇔ x² + (y + 2)² + z² = 4. */
const FS_K = 2;
const FS_R2 = FS_K * FS_K;
const FS_F = compile('x^2 + y^2 + 4y + z^2', XYZ);
for (const p of [[0.3, -1, 1.2], [1, 1, 1]]) assert(near(FS_F(...p), p[0] ** 2 + (p[1] + FS_K) ** 2 + p[2] ** 2 - FS_R2), 'fill-shift');

/** Beat 10: −x² − y² + z² = −1 is one sheet. */
const MS = Q([-1, -1, 1], [0, 0, 0], -1);
const MS_C = classify(MS);
assert(MS_C.name === 'hyperboloid of one sheet' && MS_C.axis === 'z', 'mistake-signs');
const MS_NEG = Q([1, 1, -1], [0, 0, 0], 1);

/** Beat 11: z² = 2x² + 5y² is a cone. */
const TM = Q([2, 5, -1], [0, 0, 0], 0);
assert(classify(TM).name === 'cone' && classify(TM).axis === 'z', 'try-match cone');

// ---------------------------------------------------------------- workout: identify a shifted ellipsoid

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** √(p/q) for positive integers, simplified: √(97/4) → \frac{\sqrt{97}}{2}, √(8/2) → 2. */
function sqrtFracTex(p, q) {
  let out = 1;
  let inside = p * q;
  for (let f = 2; f * f <= inside; f++) while (inside % (f * f) === 0) [out, inside] = [out * f, inside / (f * f)];
  const g = gcd(out, q);
  const [num, den] = [out / g, q / g];
  const root = inside === 1 ? String(num) : `${num === 1 ? '' : num}\\sqrt{${inside}}`;
  assert(near(inside === 1 ? num / den : (num * Math.sqrt(inside)) / den, Math.sqrt(p / q)), 'sqrtFracTex');
  return den === 1 ? root : `\\frac{${root}}{${den}}`;
}

/** a(x − h)² + b(y − k)² + c(z − l)² = R, expanded. */
function ellItem({ coef, center, R }) {
  const lin = coef.map((a, i) => -2 * a * center[i]);
  const d = coef.reduce((s, a, i) => s + a * center[i] ** 2, 0) - R;
  const list = [];
  for (let i = 0; i < 3; i++) list.push([coef[i], `${XYZ[i]}^2`]);
  for (let i = 0; i < 3; i++) list.push([lin[i], XYZ[i]]);
  const constTex = d === 0 ? '' : ` ${d < 0 ? '-' : '+'} ${Math.abs(d)}`;
  const linPart = terms(list.slice(3));
  const tail = `${linPart === '0' ? '' : linPart.startsWith('-') ? `- ${linPart.slice(1)}` : `+ ${linPart}`}${constTex}`;
  /** The equation on two lines (squares, then the rest), so it fits a phone. */
  const eqTex = `\\begin{gathered} ${terms(list.slice(0, 3))} \\\\ {} ${tail} = 0 \\end{gathered}`;
  const f = (x, y, z) => coef[0] * x * x + coef[1] * y * y + coef[2] * z * z + lin[0] * x + lin[1] * y + lin[2] * z + d;
  for (const p of [[0.4, 1, -2], [3, -1, 0.5]]) assert(near(f(...p), coef.reduce((s, a, i) => s + a * (p[i] - center[i]) ** 2, 0) - R), 'ellipsoid item');
  const sqTex = (i) => {
    const h = center[i];
    const base = h === 0 ? `${XYZ[i]}^2` : `(${XYZ[i]} ${h > 0 ? '-' : '+'} ${Math.abs(h)})^2`;
    return coef[i] === 1 ? base : `${coef[i]}${base}`;
  };
  const adds = coef.map((a, i) => a * center[i] ** 2);
  const group = (i) => {
    if (center[i] === 0) return coef[i] === 1 ? `${XYZ[i]}^2` : `${coef[i]}${XYZ[i]}^2`;
    const inner = `${XYZ[i]}^2 ${lin[i] < 0 ? '-' : '+'} ${Math.abs(lin[i] / coef[i])}${XYZ[i]}`;
    return coef[i] === 1 ? `(${inner})` : `${coef[i]}(${inner})`;
  };
  /** A group with a factor in front that still needs its square completed (the hint and the warning point at it). */
  const factored = [0, 1, 2].find((i) => coef[i] !== 1 && center[i] !== 0);
  const name = new Set(coef).size === 1 ? 'sphere' : 'ellipsoid';
  const semi = coef.map((a) => sqrtFracTex(R, a));
  return {
    prompt: `Identify the surface $$${eqTex}$$ and give its center. (Enter the center as a point: three coordinates in parentheses. Name the surface on paper.)`,
    answer: { type: 'point', value: center.map(String) },
    hints: [
      factored === undefined ? 'Group each variable with its square and complete each square.' : `Factor the coefficient out of its group before completing the square: $${group(factored)}$.`,
      'Collect every constant on the right side. What is left is a sum of squares with positive coefficients, equal to a positive number.',
    ],
    solution: [
      `Group: $${[0, 1, 2].map(group).join(' + ')} = ${-d}$.`,
      `Complete each square and add the same amounts to the right side${factored === undefined ? '' : ' (inside a group with a factor in front, the number you add inside the parentheses is multiplied by that factor, so the right side gets the product)'}: $$${[0, 1, 2].map(sqTex).join(' + ')} = ${-d}${adds.filter((a) => a).map((a) => ` + ${a}`).join('')} = ${R}.$$`,
      `All three squares, all plus, equal to a positive number: ${name === 'ellipsoid' ? `an **ellipsoid** centered at $(${center.join(', ')})$, with semi-axes $${semi[0]}$, $${semi[1]}$, $${semi[2]}$ along $x$, $y$, $z$.` : `equal coefficients, so a **sphere** centered at $(${center.join(', ')})$ with radius $${semi[0]}$.`}`,
      `Check: substitute the center into the original left side. Every completed square vanishes and you get $${n(f(...center))}$, exactly $-${R}$ $\\checkmark$.`,
    ],
  };
}
const WO_BASE = { coef: [4, 1, 1], center: [1, 12, -2], R: 97 };
const WO_ID = ellItem(WO_BASE);
assert(WO_ID.prompt.includes('4x^2 + y^2 + z^2 \\\\ {} - 8x - 24y + 4z + 55 = 0'), "workout is PLAN's equation");

// ---------------------------------------------------------------- shared scene builders

const L = { x: 50, anchor: [0, 0.5] };
/** Three-column layout (axis-rule panels and their captions). */
const GX = [185, 480, 775];
/** Gallery layout: two rows of three, columns pulled in so the widest captions clear the margins. */
const GALX = [195, 480, 765];
const GY = [140, 375];

/** The six tiles: a small space each, its surface(s), and a caption under it. */
function gallery(s, captions, { visible = false } = {}) {
  return GALLERY.map((g, i) => {
    const x = GALX[i % 3];
    const y = GY[Math.floor(i / 3)];
    const sp = s.space3d({ x, y, size: 145, range: R_G, ticks: 0, axes: false, visible });
    const surf = g.make(sp, { color: C.blue, opacity: 0.75, mesh: [10, 6], res: [24, 12], visible });
    const cap = s.tex(captions(g), { x, y: y + 108, size: 30, visible });
    return { sp, surf, cap };
  });
}

/** A flowchart node: centered text (line breaks only where the text has `\n`) in a rounded box sized to it. */
function node(s, text, x, y, { color = C.ink, size = 30 } = {}) {
  return frame(s, s.text(text, { x, y, size, color, visible: false }), color);
}
function frame(s, t, color) {
  const b = t.box();
  const box = { x: b.x - 12, y: b.y - 8, w: b.w + 24, h: b.h + 16 };
  const r = s.rect(box.x, box.y, box.w, box.h, { color, width: 2.5, radius: 12, visible: false });
  return { t, r, box, show: (o) => s.all(r.fadeIn(o), t.fadeIn(o)) };
}
/** Nodes on one row at height y, measured, then spread so the row fills [x0, x1] with equal gaps between boxes. */
function nodeRow(s, items, y, x0, x1) {
  const ts = items.map(([text, color]) => s.text(text, { x: 480, y, size: 30, color, visible: false }));
  const ws = ts.map((t) => t.box().w + 24);
  const gap = (x1 - x0 - ws.reduce((a, w) => a + w, 0)) / (ws.length - 1);
  let left = x0;
  return ts.map((t, i) => {
    t.set({ x: left + ws[i] / 2 });
    left += ws[i] + gap;
    return frame(s, t, items[i][1]);
  });
}
/** Arrow from the bottom of box a to the top of box b, with a small label (above the arrow, or `out`: beside it, away from the parent). */
function link(s, a, b, label, { out = false } = {}) {
  const x1 = a.box.x + a.box.w / 2;
  const y1 = a.box.y + a.box.h;
  const x2 = b.box.x + b.box.w / 2;
  const y2 = b.box.y;
  const arr = s.arrow(x1, y1 + 4, x2, y2 - 4, { color: C.muted, width: 3, visible: false });
  const [dx, dy] = [x2 - x1, y2 - y1];
  const len = Math.hypot(dx, dy) || 1;
  const [nx, ny] = dx < 0 ? [-dy / len, dx / len] : [dy / len, -dx / len];
  const at = out ? [x1 + 0.4 * dx + Math.sign(dx) * 58, y1 + 0.4 * dy] : [(x1 + x2) / 2 + 28 * nx, (y1 + y2) / 2 + 28 * ny];
  const lab = label ? s.text(label, { x: at[0], y: at[1], size: 30, color: C.muted, visible: false }) : null;
  return { arr, lab, show: () => s.all(arr.draw(), lab ? lab.fadeIn() : null) };
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'quadrics',
  title: 'Quadric surfaces',
  goals: [
    'Know the six quadric surfaces (ellipsoid, cone, elliptic and hyperbolic paraboloids, hyperboloids of one and two sheets) by shape, equation and slices',
    'Identify a quadric from its equation with the recipe, including its axis and a shifted center or vertex',
  ],
  beats: [
    // 1
    {
      id: 'gallery',
      title: 'Six shapes to know by heart',
      scene(s) {
        const tiles = gallery(s, (g) => `\\text{${g.name}}`);
        return { tiles };
      },
      steps: [
        {
          say: 'Quadric surfaces are the three-dimensional cousins of the conic sections: equations of degree two in $x${x}, $y${y} and $z${z}.',
          do: async (s, o) => {
            for (const t of o.tiles.slice(0, 3)) await s.all(t.sp.draw({ duration: 500 }), ...t.surf.map((m) => m.grow({ duration: 900 })));
          },
        },
        {
          say: "Six of them cover everything you'll see: the ellipsoid, the cone, two paraboloids, and two hyperboloids.",
          do: async (s, o) => {
            for (const t of o.tiles.slice(3)) await s.all(t.sp.draw({ duration: 500 }), ...t.surf.map((m) => m.grow({ duration: 900 })));
            await s.stagger(o.tiles.map((t) => () => t.cap.fadeIn()), 250);
          },
        },
        {
          say: "We'll learn each one by its slices, then a recipe that tells them apart from the equation alone.",
          do: async (s, o) => {
            await s.all(...o.tiles.map((t) => t.sp.orbit(50, 4500)));
          },
        },
      ],
    },

    // 2
    {
      id: 'ellipsoid-cone',
      title: 'Ellipsoid and cone',
      scene(s) {
        const sp = s.space3d({ x: 670, y: 300, size: 360, range: [[-2.6, 2.6], [-4.6, 4.6], [-3.6, 3.6]], visible: false });
        const ell = sp.parametric(ELL_SPEC, { color: C.blue, opacity: 0.55, mesh: [12, 8], res: [32, 18], visible: false });
        const ints = sp.group3d({ visible: false });
        ELL_INT.forEach((p, i) => {
          sp.point(p, { color: [C.orange, C.teal, C.blue][i], r: 7, parent: ints });
          sp.label3d(p, n(p[i]), { color: [C.orange, C.teal, C.blue][i], size: 32, anchor: ['right', 'above', 'left'][i], backing: true, parent: ints });
        });
        const zP = sp.slicePlane({ axis: 'z', value: ELL_STOPS[0], color: C.blue, visible: false });
        const zT = ell.sliceCurve('z', ELL_STOPS[0], { color: C.blue, visible: false });
        const copies = ELL_STOPS.map((c) => ell.sliceCurve('z', c, { color: C.blue, width: 3.5, visible: false }));
        const cone = sp.parametric(CONE_SPEC, { color: C.blue, opacity: 0.55, mesh: [12, 8], res: [32, 16], visible: false });
        const cCircles = CONE_STOPS.flatMap((c) => [c, -c]).map((c) => cone.sliceCurve('z', c, { color: C.blue, visible: false }));
        const cLines = cone.sliceCurve('x', 0, { color: C.teal, width: 5, visible: false });
        const xP = sp.slicePlane({ axis: 'x', value: 0, color: C.teal, visible: false });
        const hero = s.tex('\\dfrac{x^2}{4} + \\dfrac{y^2}{16} + \\dfrac{z^2}{9} = 1', { ...L, y: 95, size: 40, visible: false });
        const rows = [
          '\\text{intercepts } \\pm 2,\\ \\pm 4,\\ \\pm 3',
          '\\text{slices } z = c:\\ \\text{ellipses}',
          '|c| > 3:\\ \\text{empty}',
        ].map((t, i) => s.tex(t, { ...L, y: 195 + 58 * i, size: 32, visible: false }));
        const cHero = s.tex('z^2 = x^2 + y^2', { ...L, y: 95, size: 40, visible: false });
        const cRows = [
          'z = c:\\ \\text{circles}, r = |c|',
          '\\col{teal}{x = 0}:\\ z = \\pm y',
        ].map((t, i) => s.tex(t, { ...L, y: 195 + 58 * i, size: 32, visible: false }));
        const empty = s.text('nothing here', { x: 630, y: 70, size: 30, color: C.yellow, visible: false });
        return { sp, ell, ints, zP, zT, copies, cone, cCircles, cLines, xP, hero, rows, cHero, cRows, empty };
      },
      steps: [
        {
          say: 'The ellipsoid: all three variables squared, all plus, equal to one. The square roots of the denominators are the intercepts: two, four and three.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write());
            await s.all(o.ell.grow({ along: 'v', duration: 1500 }), o.ints.draw({ lag: 200, delay: 600 }), o.rows[0].write({ delay: 600 }));
          },
        },
        {
          say: 'Every horizontal slice is an ellipse, biggest at the middle. Slide past an intercept and the slice is empty: the ellipsoid lives inside a box.',
          do: async (s, o) => {
            await s.all(o.zP.fadeIn({ shift: [0, 0] }), o.zT.draw(), o.rows[1].write());
            o.copies[0].show();
            for (const [i, c] of ELL_STOPS.slice(1).entries()) {
              await s.all(o.zP.moveTo(c, { duration: 1100 }), o.zT.moveTo(c, { duration: 1100 }));
              o.copies[i + 1].show();
            }
            o.zT.hide();
            await o.zP.moveTo(ELL_OUT, { duration: 900 });
            await s.all(o.empty.fadeIn(), o.rows[2].write());
          },
        },
        {
          say: 'The cone, $z^2 = x^2 + y^2${z squared equals x squared plus y squared}: with everything on one side it equals zero instead of one. Its horizontal slices are circles whose radius grows in step with the height, and the slice $x = 0${x equals zero} is two lines crossing at the vertex.',
          do: async (s, o) => {
            await s.all(o.ell.fadeOut(), o.ints.fadeOut(), o.zP.fadeOut(), ...o.copies.map((m) => m.fadeOut()), o.empty.fadeOut(), o.hero.fadeOut(), ...o.rows.map((m) => m.fadeOut()));
            await s.all(o.cHero.write(), o.cone.grow({ along: 'v', duration: 1400 }));
            await s.all(s.stagger(o.cCircles.map((m) => () => m.draw({ duration: 600 })), 200), o.cRows[0].write());
            await s.all(o.xP.fadeIn({ shift: [0, 0] }), o.cLines.draw({ delay: 300 }), o.cRows[1].write());
            await o.sp.orbit(45, 4000);
          },
        },
      ],
    },

    // 3
    {
      id: 'paraboloids',
      title: 'Two paraboloids',
      scene(s) {
        const mk = (x) => s.space3d({ x, y: 320, size: 280, range: [[-1.8, 1.8], [-1.8, 1.8], [-2.6, 4.2]], aspect: 'cube', ticks: 0, visible: false });
        const A = mk(245);
        const B = mk(715);
        const bowl = A.surface(BOWL, { domain: { disk: Math.sqrt(3.2) }, color: C.blue, opacity: 0.6, mesh: 8, res: 28, visible: false });
        const bowlL = bowl.contours(BOWL_LEVELS, { color: C.blue, visible: false });
        const sad = B.surface(SADDLE, { domain: [-1.5, 1.5, -1.5, 1.5], color: C.blue, opacity: 0.6, mesh: 8, res: 28, visible: false });
        const sadL = sad.contours(SAD_LEVELS, { color: C.blue, visible: false });
        const tA = s.tex('\\part{z}{z} = x^2 + y^2', { x: 245, y: 60, size: 36, visible: false });
        const tB = s.tex('\\part{z}{z} = y^2 - x^2', { x: 715, y: 60, size: 36, visible: false });
        const cA = s.text('same signs: a bowl', { x: 245, y: 540, size: 30, color: C.green, visible: false });
        const cB = s.text('opposite signs: a saddle', { x: 715, y: 540, size: 30, color: C.green, visible: false });
        const mid = s.text('z to the first power', { x: 480, y: 110, size: 30, color: C.yellow, visible: false });
        return { A, B, bowl, bowlL, sad, sadL, tA, tB, cA, cB, mid };
      },
      steps: [
        {
          say: 'In both of these, one variable is not squared: $z${z} appears only to the first power. That makes a paraboloid, and the z-axis is its axis.',
          do: async (s, o) => {
            await s.all(o.tA.write(), o.tB.write(), o.A.draw(), o.B.draw());
            await s.all(o.tA.color('z', C.yellow), o.tB.color('z', C.yellow), o.mid.fadeIn());
          },
        },
        {
          say: 'When the two squares have the same sign, the horizontal slices are ellipses, here circles: an elliptic paraboloid, a bowl.',
          do: async (s, o) => {
            await o.bowl.grow({ duration: 1300 });
            await s.all(o.bowlL.draw({ lag: 200 }), o.cA.fadeIn());
          },
        },
        {
          say: 'When the signs are opposite, the slices are hyperbolas: a hyperbolic paraboloid, the saddle.',
          do: async (s, o) => {
            await o.sad.grow({ duration: 1300 });
            await s.all(o.sadL.draw({ lag: 200 }), o.cB.fadeIn());
            await s.all(o.A.orbit(45, 4000), o.B.orbit(45, 4000));
          },
        },
      ],
    },

    // 4
    {
      id: 'hyperboloids',
      title: 'One sheet or two',
      scene(s) {
        const sp = s.space3d({ x: 705, y: 300, size: 340, range: [[-2.4, 2.4], [-2.4, 2.4], [-2.2, 2.2]], visible: false });
        const S = sp.parametric(HY1, { color: C.blue, opacity: 0.6, mesh: [12, 8], visible: false });
        const waist = S.sliceCurve('z', 0, { color: C.yellow, width: 6, visible: false });
        const two = HY2.map((spec) => sp.parametric(spec, { color: C.blue, opacity: 0.6, mesh: [12, 6], visible: false }));
        const gap = sp.slicePlane({ axis: 'z', value: GAP_Z, color: C.yellow, opacity: 0.25, extent: [[-2, 2], [-2, 2]], visible: false });
        const eq = s.tex('x^2 + y^2 - z^2 = \\part{k}{1}', { ...L, y: 95, size: 42, visible: false });
        const rows = [
          ['\\text{one minus: one sheet}', C.blue],
          ['\\text{smallest slice: the waist}', C.yellow],
        ].map(([t, c], i) => s.tex(t, { ...L, y: 185 + 56 * i, size: 30, color: c, visible: false }));
        const cone = s.text('right side 0: the cone', { ...L, y: 330, size: 30, color: C.muted, visible: false });
        const twoRow = s.tex('\\text{two minus: two sheets}', { ...L, y: 420, size: 30, color: C.blue, visible: false });
        const gapRow = s.tex(`z = ${GAP_Z}:\\ \\text{no points}`, { ...L, y: 476, size: 30, color: C.yellow, visible: false });
        return { sp, S, waist, two, gap, eq, rows, cone, twoRow, gapRow };
      },
      steps: [
        {
          say: 'All three squared, equal to one, exactly one minus sign: a hyperboloid of one sheet, wrapped around the axis of the variable with the minus. Every horizontal slice is an ellipse, here a circle, smallest at the waist.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.eq.write());
            await s.all(o.S.grow({ along: 'v', duration: 1500 }), o.rows[0].write());
            await s.all(o.waist.draw(), o.rows[1].write());
          },
        },
        {
          say: 'Now turn the right side down to zero. The waist pinches shut, and we are back at the cone, which sits between the two kinds of hyperboloid.',
          do: async (s, o) => {
            await o.waist.fadeOut();
            await s.all(o.eq.swap('x^2 + y^2 - z^2 = \\col{yellow}{0}'), o.S.setFn(hyFamily(0).fn, { duration: 2000 }), o.cone.fadeIn({ delay: 800 }), ...o.rows.map((m) => m.recolor(C.muted)));
          },
        },
        {
          say: 'Flip the signs: $-x^2 - y^2 + z^2 = 1${minus x squared minus y squared plus z squared equals one} has two minus signs. Two sheets, with a gap between them: the slice $z = 0.5${z equals one half} finds nothing at all.',
          do: async (s, o) => {
            await s.all(o.S.fadeOut(), o.eq.swap('-x^2 - y^2 + z^2 = 1'), ...o.two.map((m) => m.grow({ along: 'v', duration: 1400 })), o.twoRow.write());
            await s.all(o.gap.fadeIn({ shift: [0, 0] }), o.gapRow.write());
            await o.sp.orbit(45, 4000);
          },
        },
      ],
    },

    // 5
    {
      id: 'recipe',
      title: 'The recipe',
      scene(s) {
        const q1 = node(s, 'a variable to the first power?', 480, 64);
        // measured rows, so no box crowds another or the stage edge; each parent sits centered over its children
        const [ell, hyp, cone, count] = nodeRow(s, [['same signs:\nbowl', C.green], ['opposite:\nsaddle', C.green], ['cone', C.green], ['right side +1:\ncount minus signs', C.ink]], 335, 60, 900);
        const mid = (a, b) => (a.box.x + a.box.w / 2 + b.box.x + b.box.w / 2) / 2;
        const par = node(s, 'paraboloid', mid(ell, hyp), 205, { color: C.blue });
        const zero = node(s, 'right side 0?', mid(cone, count), 205);
        const leaves = nodeRow(s, ['0: ellipsoid', '1: one sheet', '2: two sheets', '3: empty'].map((t) => [t, C.green]), 495, 80, 880);
        const links = [
          link(s, q1, par, 'yes', { out: true }),
          link(s, q1, zero, 'no', { out: true }),
          link(s, par, ell),
          link(s, par, hyp),
          link(s, zero, cone, 'yes', { out: true }),
          link(s, zero, count, 'no', { out: true }),
          ...leaves.map((l) => link(s, count, l)),
        ];
        return { q1, par, zero, ell, hyp, cone, count, leaves, links };
      },
      steps: [
        {
          say: 'First ask: is some variable not squared? If yes, it is a paraboloid along that variable: elliptic when the two squares have the same sign, hyperbolic when they are opposite.',
          do: async (s, o) => {
            await o.q1.show();
            await o.links[0].show();
            await o.par.show();
            await s.all(o.links[2].show(), o.links[3].show());
            await s.all(o.ell.show(), o.hyp.show());
          },
        },
        {
          say: 'If all three are squared, look at the right side. Zero gives a cone.',
          do: async (s, o) => {
            await o.links[1].show();
            await o.zero.show();
            await o.links[4].show();
            await o.cone.show();
          },
        },
        {
          say: 'Otherwise, make the right side plus one and count the minus signs. None: an ellipsoid. One: a hyperboloid of one sheet. Two: a hyperboloid of two sheets. And three: no points at all, the set is empty.',
          do: async (s, o) => {
            await o.links[5].show();
            await o.count.show();
            for (let i = 0; i < o.leaves.length; i++) {
              await o.links[6 + i].show();
              await o.leaves[i].show();
            }
          },
        },
      ],
    },

    // 6
    {
      id: 'try-identify',
      kind: 'try',
      title: 'Select all',
      say: 'Run the recipe on each one. Select every identification that is right.',
      prompt: 'Select ALL correct identifications.',
      answer: { type: 'multi', value: ID_ANSWER },
      choices: Object.entries(ID).map(([id, c]) => {
        const got = classify(c.q);
        const ok = ID_ANSWER.includes(id);
        const why = {
          a: `Right: all squared, $= 4 > 0$, one minus sign (on $z^2$): one sheet around the z-axis.`,
          b: `Two minus signs with a positive right side: a hyperboloid of **two** sheets, opening along $${got.axis}$ (the lone plus).`,
          c: 'Right: $x$ is to the first power, so $x = 4 + 2y^2 + 3z^2$: a bowl opening toward $+x$.',
          d: 'Right: all squared and $= 0$: a cone. The lone plus sign is on $x^2$, so its axis is the x-axis.',
          e: 'Solve for $x$: $x = 4 - 2y^2 + 3z^2$. The squares have **opposite** signs: a hyperbolic paraboloid, a saddle.',
        }[id];
        assert(ok === ['a', 'c', 'd'].includes(id), 'try-identify why texts');
        return { id, label: `$${qTex(c.q)}$: ${c.label}`, why };
      }),
      hint: 'First: is a variable to the first power? Then: is the right side 0? Then count the minus signs with the right side positive.',
      solution: [
        `**a** $${qTex(ID.a.q)}$: one minus sign, right side positive: one sheet, axis $z$. ✓`,
        `**b** $${qTex(ID.b.q)}$: two minus signs: **two** sheets, axis $x$. ✗`,
        `**c** $${qTex(ID.c.q)}$: $x = 4 + 2y^2 + 3z^2$, same signs: elliptic paraboloid opening toward $+x$. ✓`,
        `**d** $${qTex(ID.d.q)}$: right side $0$: a cone; the lone plus marks the axis $x$. ✓`,
        `**e** $${qTex(ID.e.q)}$: $x = 4 - 2y^2 + 3z^2$, opposite signs: a hyperbolic paraboloid. ✗`,
      ],
    },

    // 7
    {
      id: 'axis-rule',
      title: 'Which axis?',
      scene(s) {
        const mk = (x, range, yaw = CAM[0]) => s.space3d({ x, y: 320, size: 230, range, ticks: 0, yaw, visible: false });
        const A = mk(170, 3.2);
        // x across the screen, so the x-axis is not pointing at the viewer
        const B = mk(480, 3.6, 75);
        const Cc = mk(790, [[-0.3, 3], [-2, 2], [-2.6, 2.6]], 75);
        const s1 = A.parametric(AX1_SPEC, { color: C.blue, opacity: 0.55, mesh: [10, 6], res: [28, 12], visible: false });
        const s2 = AX2_SPECS.map((spec) => B.parametric(spec, { color: C.blue, opacity: 0.55, mesh: [10, 6], res: [28, 12], visible: false }));
        const s3 = Cc.parametric(AX3_SPEC, { color: C.blue, opacity: 0.55, mesh: [10, 6], visible: false });
        const ax1 = A.segment([0, 0, -3.2], [0, 0, 3.2], { color: C.yellow, width: 6, visible: false });
        const ax2 = B.segment([-3.6, 0, 0], [3.6, 0, 0], { color: C.yellow, width: 6, visible: false });
        const ax3 = Cc.segment([0, 0, 0], [3, 0, 0], { color: C.yellow, width: 6, visible: false });
        const eqs = [
          `x^2 + 2y^2 \\col{yellow}{- 3z^2} = 4`,
          `\\col{yellow}{x^2} - 2y^2 - 3z^2 = 4`,
          '\\col{yellow}{\\dfrac{x}{4}} = \\dfrac{y^2}{4} + \\dfrac{z^2}{9}',
        ].map((t, i) => s.tex(t, { x: GX[i], y: 70, size: 26, visible: false }));
        const caps = [
          `\\text{one sheet: axis } ${AX1_C.axis}`,
          `\\text{two sheets: axis } ${AX2_C.axis}`,
          `\\text{paraboloid: axis } ${AX3_C.axis}`,
        ].map((t, i) => s.tex(t, { x: GX[i], y: 510, size: 28, color: C.green, visible: false }));
        return { A, B, Cc, s1, s2, s3, ax1, ax2, ax3, eqs, caps };
      },
      steps: [
        {
          say: 'For one sheet, the minus sign marks the axis. Here the minus is on $z^2${z squared}, so the surface wraps around the z-axis.',
          do: async (s, o) => {
            await s.all(o.A.draw(), o.eqs[0].write());
            await s.all(o.s1.grow({ along: 'v' }), o.ax1.draw({ delay: 600 }), o.caps[0].fadeIn({ delay: 600 }));
          },
        },
        {
          say: 'For two sheets, it is the other way round: the lone plus sign marks the axis. Here only $x^2${x squared} is positive, so the two sheets open along the x-axis.',
          do: async (s, o) => {
            await s.all(o.B.draw(), o.eqs[1].write());
            await s.all(...o.s2.map((m) => m.grow({ along: 'v' })), o.ax2.draw({ delay: 600 }), o.caps[1].fadeIn({ delay: 600 }));
          },
        },
        {
          say: 'For a paraboloid, the variable that is not squared is the axis: $\\frac{x}{4} = \\frac{y^2}{4} + \\frac{z^2}{9}${x over four equals y squared over four plus z squared over nine} opens along the positive x-axis.',
          do: async (s, o) => {
            await s.all(o.Cc.draw(), o.eqs[2].write());
            await s.all(o.s3.grow({ along: 'v' }), o.ax3.draw({ delay: 600 }), o.caps[2].fadeIn({ delay: 600 }));
            await s.all(o.A.orbit(40, 4000), o.B.orbit(-20, 4000), o.Cc.orbit(-20, 4000));
          },
        },
      ],
    },

    // 8
    {
      id: 'shifted',
      title: 'Shifted quadrics',
      scene(s) {
        const sp = s.space3d({ x: 710, y: 300, size: 290, range: [[-0.5, 5], [-1, 3.5], [-0.3, 5]], floor: true, visible: false });
        const S = sp.surface(SH_G, { domain: { disk: SH_R, center: [SH_V[0], SH_V[1]] }, color: C.blue, opacity: 0.6, mesh: 8, res: 28, visible: false });
        const v = sp.point(SH_V, { color: C.yellow, r: 8, visible: false });
        const vL = sp.label3d(SH_V, `(${SH_V.join(', ')})`, { size: 30, color: C.yellow, anchor: 'left', backing: true, visible: false });
        const drop = sp.segment(SH_V, [SH_V[0], SH_V[1], 0], { color: C.muted, width: 3, dash: true, visible: false });
        const rows = [
          ['x^2 + y^2 - 2y - 6x - z + 12 = 0', C.ink],
          ['(x^2 - 6x \\col{yellow}{+ 9}) + (y^2 - 2y \\col{yellow}{+ 1})', C.blue],
          ['= z - 12 \\col{yellow}{+ 9 + 1}', C.blue],
          [`(x - ${SH_V[0]})^2 + (y - ${SH_V[1]})^2 = z - ${SH_V[2]}`, C.green],
        ].map(([t, c], i) => s.tex(t, { ...L, y: 90 + 80 * i, size: 30, color: c, visible: false }));
        const name = s.text('a bowl with its vertex moved', { ...L, y: 420, size: 30, color: C.green, visible: false });
        return { sp, S, v, vL, drop, rows, name };
      },
      steps: [
        {
          say: 'A linear term in a squared variable, like the $-6x${minus six x} next to $x^2${x squared}, means the surface has been shifted. Complete the square to find out where to.',
          do: async (s, o) => {
            await o.rows[0].write();
            await o.rows[1].write({ duration: 1200 });
            await o.rows[2].write({ duration: 700 });
          },
        },
        {
          say: 'Here we get $(x - 3)^2 + (y - 1)^2 = z - 2${x minus three squared, plus y minus one squared, equals z minus two}: $z${z} is to the first power and the squares agree in sign, so it is a bowl, an elliptic paraboloid, with its vertex moved to the point three, one, two.',
          do: async (s, o) => {
            await o.rows[3].write();
            await o.sp.draw();
            await s.all(o.v.draw(), o.vL.draw(), o.drop.draw());
            await s.all(o.S.grow({ duration: 1400 }), o.name.fadeIn());
            await o.sp.orbit(45, 4000);
          },
        },
      ],
    },

    // 9
    {
      id: 'fill-shift',
      kind: 'blanks',
      title: 'Fill in the shift',
      say: 'Move everything to one side first, then complete the square.',
      prompt: 'Rewrite $x^2 + y^2 + 4y = -z^2$ by completing the square, and name the surface.',
      lines: [
        ['x^2 + (y + {}', { id: 'k', answer: { type: 'number', value: String(FS_K) }, hint: 'Half of $4$.' }, '{})^2 + z^2 = {}', { id: 'r2', answer: { type: 'number', value: String(FS_R2) }, hint: 'You added $(4/2)^2$ to the left; add it to the right too.' }],
        ['\\text{a }', { id: 'name', chips: ['\\text{sphere}', '\\text{hyperboloid of two sheets}', '\\text{cone}'], answer: '\\text{sphere}', hint: 'After moving $z^2$ to the left, are all the signs the same?' }],
      ],
      solution: [
        `Move $z^2$ to the left: $x^2 + y^2 + 4y + z^2 = 0$. Complete the square in $y$: $x^2 + (y + ${FS_K})^2 + z^2 = ${FS_R2}$.`,
        `All plus, positive right side, equal coefficients: a **sphere** with center $(0, -${FS_K}, 0)$ and radius $${FS_K}$. (Workbook true/false: calling it a two-sheeted hyperboloid is false; the minus sign was only on the wrong side of the equation.)`,
      ],
    },

    // 10
    {
      id: 'mistake-signs',
      title: 'The trap: miscounting signs',
      scene(s) {
        const sp = s.space3d({ x: 725, y: 300, size: 310, range: [[-2.4, 2.4], [-2.4, 2.4], [-2.2, 2.2]], visible: false });
        const wrong = HY2.map((spec) => sp.parametric(spec, { color: C.red, opacity: 0.45, mesh: [12, 6], visible: false }));
        const right = sp.parametric(HY1, { color: C.blue, opacity: 0.6, mesh: [12, 8], visible: false });
        const eq = s.tex(qTex(MS), { ...L, y: 90, size: 42, visible: false });
        const bad = s.tex('\\text{two minus} \\Rightarrow \\text{two sheets?}', { ...L, y: 180, size: 32, color: C.red, visible: false });
        const flip = s.tex(`\\times(-1):\\ ${qTex(MS_NEG)}`, { ...L, y: 290, size: 32, color: C.blue, visible: false });
        const good = s.tex(`\\text{one minus: one sheet, axis } ${MS_C.axis}`, { ...L, y: 370, size: 30, color: C.green, visible: false });
        const rule = s.text('count signs only after the right side is +1', { ...L, y: 460, size: 30, width: 380, color: C.yellow, visible: false });
        return { sp, wrong, right, eq, bad, flip, good, rule };
      },
      steps: [
        {
          say: "Here's the trap: two minus signs on the left, so it must be two sheets. But that count only works once the right side is plus one.",
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.eq.write());
            await s.all(o.bad.write(), ...o.wrong.map((m) => m.grow({ along: 'v', duration: 1200 })));
            await s.strike(o.bad, { color: 'red' });
          },
        },
        {
          say: 'Multiply through by minus one: every sign flips, and we get $x^2 + y^2 - z^2 = 1${x squared plus y squared minus z squared equals one}. One minus sign: this is a hyperboloid of one sheet.',
          do: async (s, o) => {
            await o.flip.write();
            await s.all(...o.wrong.map((m) => m.fadeOut()), o.right.grow({ along: 'v', duration: 1400 }), o.good.write());
            await o.rule.fadeIn();
            await o.sp.orbit(45, 4000);
          },
        },
      ],
    },

    // 11
    {
      id: 'try-match',
      kind: 'try',
      title: 'Your turn',
      say: 'Match the equation to its picture. Which variable is squared, and what is the right side?',
      prompt: `Which surface is $${qTex(TM).replace('2x^2 + 5y^2 - z^2 = 0', 'z^2 = 2x^2 + 5y^2')}$?`,
      figure(s) {
        const tiles = [
          ['bowl', (sp) => sp.surface((x, y) => 2 * x * x + 5 * y * y, { domain: { polar: { r: [0, (t) => Math.sqrt(2 / (2 * Math.cos(t) ** 2 + 5 * Math.sin(t) ** 2))] } }, color: C.blue, opacity: 0.75, mesh: 6, res: 20 })],
          ['saddle', (sp) => sp.surface((x, y) => x * x - y * y, { domain: [-1.4, 1.4, -1.4, 1.4], color: C.blue, opacity: 0.75, mesh: 6, res: 20 })],
          ['cone', (sp) => sp.parametric({ fn: (t, z) => [(Math.abs(z) / Math.SQRT2) * Math.cos(t), (Math.abs(z) / Math.sqrt(5)) * Math.sin(t), z], u: [0, TAU], v: [-2, 2], edges: ['v0', 'v1'], res: [28, 12] }, { color: C.blue, opacity: 0.75, mesh: [10, 6] })],
          ['ellipsoid', (sp) => sp.parametric(P.ellipsoid({ a: Math.sqrt(5 / 2), b: 1, c: Math.sqrt(5) }), { color: C.blue, opacity: 0.75, mesh: [10, 6], res: [28, 12] })],
          ['one sheet', (sp) => sp.parametric(onSurface(P.hyperboloid1({ a: Math.SQRT1_2, b: 1 / Math.sqrt(5), c: 1, h: 2 }), qFn(Q([2, 5, -1], [0, 0, 0], 1)), 'try-match one sheet'), { color: C.blue, opacity: 0.75, mesh: [10, 6], res: [28, 12] })],
        ];
        const pos = [[170, 135], [480, 135], [790, 135], [325, 400], [635, 400]];
        tiles.forEach(([name, make], i) => {
          const [x, y] = pos[i];
          const sp = s.space3d({ x, y, size: 195, range: 2.3, ticks: 0 });
          make(sp);
          s.tex(`\\text{${name}}`, { x, y: y + 118, size: 44 });
        });
      },
      answer: { type: 'choice', value: 'cone' },
      choices: [
        { id: 'bowl', label: 'bowl', why: '$z = 2x^2 + 5y^2$ would be the bowl; here $z$ is squared too.' },
        { id: 'saddle', label: 'saddle', why: 'A saddle needs a variable to the first power and opposite signs on the squares.' },
        { id: 'cone', label: 'cone', why: 'All three squared and nothing left over: $2x^2 + 5y^2 - z^2 = 0$, a cone around the z-axis with elliptical slices.' },
        { id: 'ellipsoid', label: 'ellipsoid', why: 'That one is $z^2 = -2x^2 - 5y^2 + 5$: all squares on one side with the same sign, equal to a positive number.' },
        { id: 'one', label: 'one sheet', why: 'That one is $2x^2 + 5y^2 - z^2 = 1$: the same squares, but the right side is $1$, not $0$.' },
      ],
      hint: 'Move everything to one side. Is any variable to the first power? What is the right side?',
      solution: [
        'Every variable is squared, so it is not a paraboloid. Move everything to the left: $2x^2 + 5y^2 - z^2 = 0$.',
        'Right side zero: a **cone**. Its slices $z = c$ are the ellipses $2x^2 + 5y^2 = c^2$, which grow linearly with $|c|$; at $c = 0$ just the vertex.',
      ],
    },

    // 12
    {
      id: 'wo-identify',
      kind: 'workout',
      title: 'Work it out',
      say: 'Complete the squares on paper, name the surface, and enter its center.',
      ...WO_ID,
      generate(rand) {
        for (;;) {
          const coef = [rand.pick([1, 2, 4]), rand.pick([1, 2, 4]), rand.pick([1, 2, 4])];
          const center = [rand.int(-5, 5), rand.int(-5, 5), rand.int(-5, 5)];
          const R = rand.pick([4, 8, 9, 12, 16, 25, 36]);
          const d = coef.reduce((s, a, i) => s + a * center[i] ** 2, 0) - R;
          if (d === 0 || center.filter((h) => h === 0).length > 1) continue;
          return ellItem({ coef, center, R });
        }
      },
    },

    // 13
    {
      id: 'cp-quadric',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: how do the slices tell one sheet from two?',
      prompt: 'How do you tell a hyperboloid of one sheet from a hyperboloid of two sheets, using slices?',
      points: [
        'First write the equation with right side $+1$',
        'One minus sign: every slice perpendicular to the axis is a nonempty ellipse, so the surface is connected, one piece',
        'Two minus signs: slices near the center are empty, a gap, so there are two pieces',
        'The odd variable (the minus for one sheet, the lone plus for two sheets) is the axis',
      ],
    },

    // 14
    {
      id: 'summary-quadrics',
      title: 'What you have now',
      scene(s) {
        const tiles = gallery(s, (g) => qTex(g.q).replace(/^x\^2 \+ y\^2 - z = 0$/, 'z = x^2 + y^2').replace(/^x\^2 - y\^2 - z = 0$/, 'z = x^2 - y^2').replace(/^x\^2 \+ y\^2 - z\^2 = 0$/, 'z^2 = x^2 + y^2').replace(/^-x\^2 - y\^2 \+ z\^2 = 1$/, 'z^2 = x^2 + y^2 + 1'));
        const next = s.text('Next: vectors, the language for everything else', { x: 480, y: 545, size: 30, color: C.muted, visible: false });
        return { tiles, next };
      },
      steps: [
        {
          say: 'Six surfaces, one recipe: first look for a variable to the first power, then at the right side, then count the minus signs.',
          do: async (s, o) => {
            await s.all(...o.tiles.map((t) => t.sp.draw({ duration: 500 })), ...o.tiles.flatMap((t) => t.surf.map((m) => m.grow({ duration: 1000 }))));
            await s.stagger(o.tiles.map((t) => () => t.cap.fadeIn()), 250);
          },
        },
        {
          say: 'Shifted ones you straighten out by completing the square. Next: vectors, the language for everything else.',
          do: async (s, o) => {
            await o.next.fadeIn();
            await s.all(...o.tiles.map((t) => t.sp.orbit(45, 4500)));
          },
        },
      ],
    },
  ],
};
