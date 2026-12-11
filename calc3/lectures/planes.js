/**
 * Lecture 8 · Planes (Workbook 1.6). Design: calc3/PLAN.md § 8.
 * Every normal, constant, intersection point, angle and distance is computed below from the given points and
 * vectors with core/calc.js (dot, cross, norm) and checked when the module loads; the TeX on stage, the prompts and
 * the answer keys are built from the same numbers.
 */
import { C } from '../../lectern/src/core/stage.js';
import { add, cross, dot, norm, scale, sub, texNum, unit } from '../../lectern/src/core/calc.js';

// ---------------------------------------------------------------- helpers

function assert(ok, what) {
  if (!ok) throw new Error(`planes.js: ${what}`);
}
const near = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const sameVec = (a, b) => a.every((x, i) => near(x, b[i]));
const V = ['x', 'y', 'z'];
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

/** k₁x + k₂y + k₃z as TeX and as typed text ('8x + 2y - 7z'); zero terms dropped. */
function linTex(n, vars = V) {
  let out = '';
  n.forEach((k, i) => {
    if (!k) return;
    const mag = Math.abs(k) === 1 ? '' : texNum(Math.abs(k));
    const sign = k < 0 ? (out ? ' - ' : '-') : out ? ' + ' : '';
    out += `${sign}${mag}${vars[i]}`;
  });
  return out || '0';
}
/** The plane n · X = d as TeX (also valid typed text for integer coefficients). */
const eqTex = (n, d) => `${linTex(n)} = ${texNum(d)}`;
/** Point-normal form A(x − x₀) + B(y − y₀) + C(z − z₀) = 0. */
function pnTex(n, p) {
  let out = '';
  n.forEach((k, i) => {
    if (!k) return;
    const inner = p[i] === 0 ? V[i] : `(${V[i]} ${p[i] < 0 ? '+' : '-'} ${texNum(Math.abs(p[i]))})`;
    const mag = Math.abs(k) === 1 ? '' : texNum(Math.abs(k));
    const sign = k < 0 ? (out ? ' - ' : '-') : out ? ' + ' : '';
    out += `${sign}${mag}${inner}`;
  });
  return `${out} = 0`;
}
const ptTex = (p) => `(${p.map(texNum).join(', ')})`;
const vTex = (v) => `\\langle ${v.map(texNum).join(', ')} \\rangle`;
/** a·t + b as TeX ('2t + 2', 't + 1', '3'). */
function affTex(b, a, t = 't') {
  const head = a === 0 ? '' : `${a === 1 ? '' : a === -1 ? '-' : texNum(a)}${t}`;
  if (!head) return texNum(b);
  return b === 0 ? head : `${head} ${b < 0 ? '-' : '+'} ${texNum(Math.abs(b))}`;
}
/** A parenthesized number for products in a worked line. */
const par = (x) => (x < 0 ? `(${texNum(x)})` : texNum(x));
/** The determinant expansion of a × b, component by component, as TeX. */
function crossTex(a, b) {
  const c = cross(a, b);
  const m = (x, y) => `${par(x)}\\cdot ${par(y)}`;
  return [
    `\\vec N = \\begin{vmatrix} \\hat\\imath & \\hat\\jmath & \\hat k \\\\ ${a.map(texNum).join(' & ')} \\\\ ${b.map(texNum).join(' & ')} \\end{vmatrix}`,
    `= \\big\\langle ${m(a[1], b[2])} - ${m(a[2], b[1])},\\ ${m(a[2], b[0])} - ${m(a[0], b[2])},\\ ${m(a[0], b[1])} - ${m(a[1], b[0])} \\big\\rangle = ${vTex(c)}`,
  ];
}
/** The three points of a right-angle mark at `at` between directions u and v (size in model units). */
const rightPts = (at, u, v, size = 0.32) => {
  const a = scale(size, unit(u));
  const b = scale(size, unit(v));
  return [add(at, a), add(add(at, a), b), add(at, b)];
};
/** Corners of the square patch of n · X = d centred at c (the same construction as sp.plane). */
function patchCorners(n, d, c, ext) {
  const nh = unit(n);
  const p0 = sub(c, scale(dot(c, nh) - d / norm(n), nh));
  const axis = [0, 1, 2].reduce((best, k) => (Math.abs(nh[k]) < Math.abs(nh[best]) ? k : best), 0);
  const e = [0, 0, 0];
  e[axis] = 1;
  const a = unit(cross(nh, e));
  const b = cross(nh, a);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => add(add(p0, scale(s * ext, a)), scale(t * ext, b)));
}

const CAM = [-35, 20];
const L = { x: 46, anchor: [0, 0.5] };
const space = (s, range, o = {}) => s.space3d({ x: 690, y: 300, size: 300, range, floor: true, yaw: CAM[0], pitch: CAM[1], visible: false, ...o });
/** A dot with a TeX label beside it (anchor = which side of the point the label sits on). `.dot` is the point. */
function pin(sp, p, tex, { color = C.ink, anchor = 'right', r = 8, labelColor, size = 32, visible = false } = {}) {
  const g = sp.group3d({ visible });
  g.dot = sp.point(p, { color, r, parent: g });
  g.lab = sp.label3d(p, tex, { color: labelColor ?? color, anchor, size, parent: g, backing: true });
  return g;
}

// ---------------------------------------------------------------- data

/** Beat 1: the point P and the normal N. */
const PN_P = [1, 1, 2];
const PN_N = [-1, 1, 1];
const PN_D = dot(PN_N, PN_P); // 2
/** Q wanders on a circle of radius 1.1 around P inside the plane. */
const PN_U = unit([1, 1, 0]);
const PN_W = unit(cross(PN_N, PN_U));
assert(near(dot(PN_U, PN_N), 0) && near(dot(PN_W, PN_N), 0), 'wander directions lie in the plane');
const pnQ = (th) => add(PN_P, add(scale(1.1 * Math.cos(th), PN_U), scale(1.1 * Math.sin(th), PN_W)));
const PN_TH0 = -0.5;
assert([0, 1, 2, 3].every((k) => near(dot(PN_N, pnQ(k)), PN_D)), 'Q stays on the plane');

/** Beat 2: reading a normal. */
const RN_N = [1, 2, 1];
const RN_D = 1;
const RN_P = [1, 0, 0];
assert(near(dot(RN_N, RN_P), RN_D), '(1, 0, 0) is on x + 2y + z = 1');
const RN_V = [-2, 1, 0]; // −2x + y = −2: no z, a vertical plane through (1, 0, 0)
const RN_VD = dot(RN_V, RN_P); // −2
const RN_H = [0, 0, 1]; // z = 1: a horizontal plane, drawn around (0, 1, 1)
const RN_HP = [0, 1, 1];
const RN_HD = dot(RN_H, RN_HP); // 1

/** Beat 3 (try): y − z = 1. */
const TN_N = [0, 1, -1];

/** Beat 4: the plane through three points. */
const TP = { P: [1, 0, 0], Q: [0, 4, 0], R: [2, 3, 2] };
const TP_PQ = sub(TP.Q, TP.P);
const TP_PR = sub(TP.R, TP.P);
const TP_N = cross(TP_PQ, TP_PR); // ⟨8, 2, −7⟩
const TP_D = dot(TP_N, TP.P); // 8
assert(sameVec(TP_N, [8, 2, -7]) && TP_D === 8, 'three-points normal is PLAN\'s ⟨8, 2, −7⟩, D = 8');
assert(near(dot(TP_N, TP.Q), TP_D) && near(dot(TP_N, TP.R), TP_D), 'Q and R satisfy the plane');
assert(near(dot(TP_N, TP_PQ), 0) && near(dot(TP_N, TP_PR), 0), 'N is perpendicular to both edges');

/** Beat 6: a line through a plane. */
const LP_N = [1, 2, 4];
const LP_D = 18;
const LP_0 = [2, 2, 1]; // r(t) = LP_0 + t LP_V
const LP_V = [2, 1, 1];
const LP_A = dot(LP_N, LP_V); // 8: the coefficient of t
const LP_B = dot(LP_N, LP_0); // 10
const LP_T = (LP_D - LP_B) / LP_A; // 1
const LP_X = add(LP_0, scale(LP_T, LP_V)); // (4, 3, 2)
assert(LP_A === 8 && LP_B === 10 && LP_T === 1 && sameVec(LP_X, [4, 3, 2]), 'line-plane: 8t + 10 = 18 at (4, 3, 2)');
const lineAt = (t) => add(LP_0, scale(t, LP_V));

/** Beats 7, 10: two planes. */
const N1 = [1, 1, 1];
const N2 = [1, 1, -1];
const D12 = 1;
const TL_V = cross(N1, N2); // ⟨−2, 2, 0⟩
const TL_P = [1, 0, 0];
assert(sameVec(TL_V, [-2, 2, 0]), 'line of intersection direction');
assert(near(dot(N1, TL_P), D12) && near(dot(N2, TL_P), D12), '(1, 0, 0) lies on both planes');
const TL_COS = dot(N1, N2) / (norm(N1) * norm(N2)); // 1/3
assert(near(TL_COS, 1 / 3), 'cos θ = 1/3');
const TL_DEG = (Math.acos(TL_COS) * 180) / Math.PI; // ≈ 70.5°
/** Where the normals are drawn from: a point of the line, nearer the middle of the box. */
const TL_AT = add(TL_P, scale(0.5, TL_V)); // (0, 1, 0)
/** The wrong line (beat 10): through (1, 0, 0) along N₁; one unit of t later it is off both planes. */
const WR_X = add(TL_P, N1);
const WR_1 = dot(N1, WR_X);
const WR_2 = dot(N2, WR_X);
assert(!near(WR_1, D12) && !near(WR_2, D12), 'the wrong line leaves both planes');
const OK_X = add(TL_P, scale(0.5, TL_V));
assert(near(dot(N1, OK_X), D12) && near(dot(N2, OK_X), D12), 'the cross-product line stays in both');

/** Beat 8 (try): parallel planes. */
const PP = { n1: [2, 2, -1], d1: 4, n2: [-4, -4, 2], d2: 3 };
const PP_K = PP.n2[0] / PP.n1[0]; // −2
assert(sameVec(scale(PP_K, PP.n1), PP.n2), 'the normals are parallel');
const PP_KIND = near(PP_K * PP.d1, PP.d2) ? 'same' : 'parallel';

/** Beat 9: distance from a point to a plane. */
const DI_Q = [3, 1, 4];
const DI_N = [2, -1, 2];
const DI_D = 1;
const DI_NUM = dot(DI_N, DI_Q) - DI_D; // 12
const DI_LEN = norm(DI_N); // 3
const DI = Math.abs(DI_NUM) / DI_LEN; // 4
assert(DI_NUM === 12 && near(DI_LEN, 3) && near(DI, 4), 'distance 12/3 = 4');
const DI_FOOT = sub(DI_Q, scale(DI_NUM / DI_LEN ** 2, DI_N)); // (1/3, 7/3, 4/3)
assert(near(dot(DI_N, DI_FOOT), DI_D) && near(norm(sub(DI_Q, DI_FOOT)), DI), 'foot of the perpendicular');
const DI_P0 = [0, -1, 0]; // a point of the plane, for the projection picture
/** The patch is centred halfway between P₀ and the foot, so both sit on the drawn piece. */
const DI_MID = scale(0.5, add(DI_P0, DI_FOOT));
assert(near(dot(DI_N, DI_P0), DI_D), 'P0 on the plane');
assert(near(dot(sub(DI_Q, DI_P0), DI_N) / DI_LEN, DI), 'comp of P0Q along N is the distance');

/** Beat 11 (blanks). */
const FB_P = [1, 0, 6];
const FB_N = [1, 3, 1];
const FB_N2 = [2, -1, 3];
const FB_D2 = 0; // through the origin

// ---------------------------------------------------------------- workout: the plane through three points

/** The plane through A, B, C: edges, cross product, reduced normal (first nonzero entry positive), constant. */
function threePoints(A, B, Cp) {
  const ab = sub(B, A);
  const ac = sub(Cp, A);
  const raw = cross(ab, ac);
  const g = raw.reduce((m, x) => gcd(m, x), 0);
  if (!g) return null; // collinear
  const sign = Math.sign(raw.find((x) => x !== 0));
  const n = raw.map((x) => (sign * x) / g || 0);
  return { ab, ac, raw, g: sign * g, n, d: dot(n, A) };
}
function threeItem({ A, B, C: Cp }) {
  const T = threePoints(A, B, Cp);
  const [r1, r2] = crossTex(T.ab, T.ac);
  const simplify = T.g === 1 ? '' : ` Divide by $${texNum(T.g)}$: $\\vec N = ${vTex(T.n)}$ is also normal.`;
  const checks = [['A', A], ['B', B], ['C', Cp]].map(([name, p]) => `${name}: $${p.map((x, i) => `${texNum(T.n[i])}\\cdot ${par(x)}`).join(' + ').replaceAll('+ -', '- ')} = ${texNum(dot(T.n, p))}$`);
  return {
    prompt: `Find an equation of the plane through $A${ptTex(A)}$, $B${ptTex(B)}$ and $C${ptTex(Cp)}$. Type it like \`2x - y + 3z = 5\`.`,
    answer: { type: 'equation', value: eqTex(T.n, T.d), vars: V },
    hints: [
      `Two edges from $A$: $\\vec{AB} = ${vTex(T.ab)}$ and $\\vec{AC} = ${vTex(T.ac)}$.`,
      `Their cross product is $${vTex(T.raw)}$${Math.abs(T.g) === 1 ? '' : `; you may divide out the common factor $${texNum(Math.abs(T.g))}$`}. Then plug $A$ in to find the right side.`,
    ],
    solution: [
      `Both edges $\\vec{AB} = ${vTex(T.ab)}$ and $\\vec{AC} = ${vTex(T.ac)}$ lie in the plane, so their cross product is normal to it: $$${r1}$$ $$${r2}.$$${simplify}`,
      `Point-normal form with $A$: $${pnTex(T.n, A)}$, which simplifies to $$${eqTex(T.n, T.d)}.$$`,
      `Check all three points: ${checks.join(', ')}. Every one gives $${texNum(T.d)}$, and $\\vec N\\cdot\\vec{AB} = \\vec N\\cdot\\vec{AC} = 0$.`,
    ],
  };
}
const WO_DATA = { A: [1, 0, 2], B: [3, 1, 0], C: [2, -1, 1] };
const WO = threeItem(WO_DATA);
{
  const T = threePoints(WO_DATA.A, WO_DATA.B, WO_DATA.C);
  assert(sameVec(T.ab, [2, 1, -2]) && sameVec(T.ac, [1, -1, -1]) && sameVec(T.raw, [-3, 0, -3]), 'workout edges and cross product');
  assert(WO.answer.value === 'x + z = 3', `workout plane is PLAN's x + z = 3 (got ${WO.answer.value})`);
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'planes',
  title: 'Planes',
  goals: [
    'Write the plane through a point with a given normal, $A(x-x_0)+B(y-y_0)+C(z-z_0) = 0$, and read the normal off $Ax+By+Cz=D$',
    'Find the plane through three points with $\\vec N = \\vec{PQ}\\times\\vec{PR}$',
    'Intersect a line with a plane, find the line where two planes meet and the angle between them, and the distance from a point to a plane',
  ],
  beats: [
    // 1
    {
      id: 'point-normal',
      title: 'A point and a direction it faces',
      scene(s) {
        const sp = space(s, [[-0.5, 2.5], [-0.5, 2.5], [0, 3.5]], { x: 730, yaw: 25 });
        const plane = sp.plane({ normal: PN_N, d: PN_D }, { center: PN_P, extent: 1.3, color: C.blue, opacity: 0.3, visible: false });
        const P = pin(sp, PN_P, 'P', { color: C.blue, anchor: 'below left' });
        const N = sp.vector(PN_N, { tail: PN_P, color: C.purple, label: '\\vec N', visible: false });
        const q0 = pnQ(PN_TH0);
        const Q = sp.point(q0, { color: C.yellow, label: 'Q', visible: false });
        const PQ = sp.vector(sub(q0, PN_P), { tail: PN_P, color: C.yellow, width: 4, visible: false });
        const mark = sp.path(rightPts(PN_P, PN_N, sub(q0, PN_P)), { color: C.ink, width: 2.5, visible: false });
        const given = s.tex(`P${ptTex(PN_P)},\\ \\ \\col{purple}{\\vec N = ${vTex(PN_N)}}`, { ...L, y: 70, size: 32, visible: false });
        const rows = [
          ['\\vec{PQ}\\cdot\\vec N = 0', 38],
          [`\\vec{PQ} = \\langle x - ${PN_P[0]},\\ y - ${PN_P[1]},\\ z - ${PN_P[2]} \\rangle`, 30],
          [pnTex(PN_N, PN_P), 30],
          [`\\col{green}{${eqTex(PN_N, PN_D)}}`, 38],
        ].map(([t, size], i) => s.tex(t, { ...L, y: 132 + 55 * i, size, visible: false }));
        const card = s.defCard({
          x: 250,
          y: 440,
          width: 410,
          title: 'Point-normal form',
          tex: '\\begin{aligned}&A(x - x_0) + B(y - y_0)\\\\ &\\qquad + C(z - z_0) = 0\\end{aligned}',
          visible: false,
        });
        return { sp, plane, P, N, Q, PQ, mark, given, rows, card };
      },
      steps: [
        {
          say: 'A plane is pinned down by one point and one direction it faces. Take the point $P = (1,1,2)${P equals one, one, two} and the normal vector $\\vec N = \\langle -1,1,1\\rangle${N, the vector minus one, one, one}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.given.write());
            await o.P.draw();
            await o.N.grow();
          },
        },
        {
          say: 'The plane is every point Q for which the arrow from P to Q is perpendicular to N. Let Q wander, keeping that right angle, and it sweeps out the plane.',
          do: async (s, o) => {
            await s.all(o.Q.draw(), o.PQ.grow(), o.mark.draw({ delay: 400 }));
            const P0 = PN_P;
            await s.clock.tween({
              duration: 4200,
              update: (k) => {
                const q = pnQ(PN_TH0 + k * 2 * Math.PI);
                o.Q.coords = q;
                o.Q.redraw();
                o.PQ.setCoords(sub(q, P0));
                o.mark.setPoints(rightPts(P0, PN_N, sub(q, P0)));
              },
            });
            await o.plane.fadeIn({ shift: [0, 0], duration: 900 });
          },
        },
        {
          say: 'In symbols, $\\vec{PQ}\\cdot\\vec N = 0${P Q dot N equals zero}. With $Q = (x,y,z)${Q equals x, y, z}, that reads $-(x-1) + (y-1) + (z-2) = 0${minus the quantity x minus one, plus y minus one, plus z minus two, equals zero}, which simplifies to $-x + y + z = 2${minus x plus y plus z equals two}.',
          do: async (s, o) => {
            await o.rows[0].write();
            await o.rows[1].write();
            await o.rows[2].write({ duration: 1200 });
            await o.rows[3].write();
          },
        },
        {
          say: 'That is the point-normal form, and it works for any point and any normal: $A, B, C${A, B, C} are the entries of the normal, and $(x_0, y_0, z_0)${x naught, y naught, z naught} is the point.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.sp.orbit(-30, 4500);
          },
        },
      ],
    },

    // 2
    {
      id: 'read-normal',
      title: 'Reading a normal off an equation',
      scene(s) {
        const sp = space(s, [[-1, 2.5], [-1, 2.5], [-1.5, 2]], { x: 720, size: 270 });
        const pl = sp.plane({ normal: RN_N, d: RN_D }, { center: RN_P, extent: 1.2, color: C.blue, opacity: 0.3, visible: false });
        const pv = sp.quad(patchCorners(RN_V, RN_VD, RN_P, 1.1), { color: C.blue, opacity: 0.3, visible: false });
        const ph = sp.quad(patchCorners(RN_H, RN_HD, RN_HP, 1.0), { color: C.blue, opacity: 0.3, visible: false });
        const pt = pin(sp, RN_P, ptTex(RN_P), { color: C.blue, anchor: 'below right' });
        const N = sp.vector(RN_N, { tail: RN_P, color: C.purple, label: '\\vec N', visible: false });
        const k = RN_N.map((c) => (c === 1 ? '\\col{purple}{1}' : `\\col{purple}{${c}}`));
        const hero = s.tex(`${k[0]}x + ${k[1]}y + ${k[2]}z = ${RN_D}`, { ...L, y: 80, size: 44, visible: false });
        const nRow = s.tex(`\\col{purple}{\\vec N = ${vTex(RN_N)}}`, { ...L, y: 155, size: 38, visible: false });
        const pRow = s.tex(`y = z = 0:\\ \\ x = ${RN_D}\\ \\Rightarrow\\ ${ptTex(RN_P)}`, { ...L, y: 225, size: 30, visible: false });
        const ex1 = s.tex(`${eqTex(RN_V, RN_VD)}\\ \\Rightarrow\\ \\col{purple}{${vTex(RN_V)}}`, { ...L, y: 330, size: 32, visible: false });
        const ex1b = s.text('no z: a vertical plane', { ...L, y: 382, size: 30, color: C.muted, visible: false });
        const ex2 = s.tex(`${eqTex(RN_H, RN_HD)}\\ \\Rightarrow\\ \\col{purple}{\\hat k}`, { ...L, y: 460, size: 32, visible: false });
        const ex2b = s.text('only z: a horizontal plane', { ...L, y: 512, size: 30, color: C.muted, visible: false });
        return { sp, pl, pv, ph, pt, N, hero, nRow, pRow, ex1, ex1b, ex2, ex2b };
      },
      steps: [
        {
          say: 'Run the last computation backwards. In $x + 2y + z = 1${x plus two y plus z equals one}, the coefficients of x, y and z are a normal vector: one, two, one.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write());
            await o.nRow.write();
            await o.pl.fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'For a point, choose any values that satisfy the equation. Set y and z to zero, and x must be one: the point one, zero, zero. The normal stands up from there.',
          do: async (s, o) => {
            await o.pRow.write();
            await o.pt.draw();
            await o.N.grow();
          },
        },
        {
          say: 'A missing variable means a zero coefficient. $-2x + y = -2${minus two x plus y equals minus two} has normal $\\langle -2,1,0\\rangle${the vector minus two, one, zero}, with no z-part. That normal lies flat, so the plane stands vertical.',
          do: async (s, o) => {
            await s.all(o.ex1.write(), o.pl.fadeOut(), o.pv.fadeIn({ shift: [0, 0] }), o.N.moveTo(RN_V, { duration: 1100 }));
            await o.ex1b.fadeIn();
          },
        },
        {
          say: 'And $z = 1${z equals one} has only a z-term. Its normal is $\\hat k${k hat}, straight up, so the plane is horizontal.',
          do: async (s, o) => {
            await s.all(o.ex2.write(), o.pv.fadeOut(), o.pt.fadeOut(), o.ph.fadeIn({ shift: [0, 0] }), o.N.moveTail(RN_HP, { duration: 1100 }), o.N.moveTo(RN_H, { duration: 1100 }));
            await o.ex2b.fadeIn();
            await o.sp.orbit(50, 4000);
          },
        },
      ],
    },

    // 3
    {
      id: 'try-normal',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Read the normal off this one.',
      prompt: 'Which vector is normal to the plane $y - z = 1$?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: '$\\langle 1, -1, 1\\rangle$', why: 'Every entry is off: $x$ does not appear, so the first entry is $0$; then $y$ has $1$ and $z$ has $-1$.' },
        { id: 'b', label: `$${vTex(TN_N)}$`, why: 'Right: the coefficients of $x$, $y$, $z$ in $0x + 1y - 1z = 1$.' },
        { id: 'c', label: '$\\langle 0, 1, 1\\rangle$', why: 'The coefficient of $z$ is $-1$: the sign belongs to the normal.' },
        { id: 'd', label: '$\\langle 1, 1, 0\\rangle$', why: 'That drops the sign and shifts the entries; $x$ has coefficient $0$, $z$ has $-1$.' },
      ],
      hint: 'Write it as $0x + 1y + (-1)z = 1$.',
      solution: [
        'Write every variable: $0x + 1y - 1z = 1$.',
        `The coefficients in order are a normal: $${vTex(TN_N)}$ (any nonzero multiple works too). There is no $x$, so the plane contains lines parallel to the $x$-axis.`,
      ],
    },

    // 4
    {
      id: 'three-points',
      title: 'The plane through three points',
      scene(s) {
        const sp = space(s, [[-0.5, 3], [-0.5, 4.2], [-2, 2.2]], { x: 685, size: 295, yaw: -15, pitch: 25 });
        const pts = [['P', 'left'], ['Q', 'below left'], ['R', 'above']].map(([k, anchor]) => pin(sp, TP[k], `${k}${ptTex(TP[k])}`, { anchor, size: 30 }));
        const pq = sp.vector(TP_PQ, { tail: TP.P, color: C.blue, visible: false });
        const pr = sp.vector(TP_PR, { tail: TP.P, color: C.red, visible: false });
        const nv = sp.vector(scale(0.25, TP_N), { tail: TP.P, color: C.purple, visible: false });
        const nLab = sp.label3d(add(TP.P, scale(0.25, TP_N)), '\\vec N/4', { color: C.purple, anchor: 'right', size: 32, backing: true, visible: false });
        const mark1 = sp.path(rightPts(TP.P, TP_N, TP_PQ, 0.28), { color: C.ink, width: 2.5, visible: false });
        const mark2 = sp.path(rightPts(TP.P, TP_N, TP_PR, 0.28), { color: C.ink, width: 2.5, visible: false });
        const pl = sp.plane({ normal: TP_N, d: TP_D }, { center: [1, 2.3, 0.7], extent: 2.45, color: C.green, opacity: 0.28, visible: false });
        const rows = [
          [`\\col{blue}{\\vec{PQ} = ${vTex(TP_PQ)}}`, 30],
          [`\\col{red}{\\vec{PR} = ${vTex(TP_PR)}}`, 30],
          [`\\col{purple}{\\vec N = \\vec{PQ}\\times\\vec{PR} = ${vTex(TP_N)}}`, 30],
          [pnTex(TP_N, TP.P), 30],
          [`\\col{green}{${eqTex(TP_N, TP_D)}}`, 38],
          ...['Q', 'R'].map((k) => [`${k}:\\ ${TP_N.map((c, i) => `${texNum(c)}\\cdot ${TP[k][i]}`).join(' + ').replaceAll('+ -', '- ')} = ${texNum(dot(TP_N, TP[k]))}\\ \\col{green}{\\checkmark}`, 30]),
        ].map(([t, size], i) => s.tex(t, { ...L, y: 75 + 64 * i, size, visible: false }));
        return { sp, pts, pq, pr, nv, nLab, mark1, mark2, pl, rows };
      },
      steps: [
        {
          say: 'Three points that are not on one line determine a plane. Take P, Q and R. The arrows from P to Q and from P to R both lie in the plane.',
          do: async (s, o) => {
            await o.sp.draw();
            await s.stagger(o.pts.map((p) => () => p.draw()), 300);
            await s.all(o.pq.grow(), o.rows[0].write(), o.pr.grow({ delay: 300 }), o.rows[1].write({ delay: 300 }));
          },
        },
        {
          say: 'Their cross product is perpendicular to both of them, so it is perpendicular to the plane: a normal. It comes out eight, two, minus seven; the arrow shows a quarter of it, to fit.',
          do: async (s, o) => {
            await o.rows[2].write({ duration: 1200 });
            await o.nv.grow();
            await s.all(o.mark1.draw(), o.mark2.draw(), o.nLab.draw());
          },
        },
        {
          say: 'Now use the point-normal form with P. The constant on the right side is eight.',
          do: async (s, o) => {
            await o.rows[3].write();
            await o.rows[4].write();
            await o.pl.fadeIn({ shift: [0, 0], duration: 900 });
          },
        },
        {
          say: 'Check the other two points. Q gives eight, and R gives sixteen plus six minus fourteen, eight again. All three lie on the plane.',
          do: async (s, o) => {
            await s.all(o.rows[5].write(), o.pts[1].dot.recolor(C.green));
            await s.all(o.rows[6].write(), o.pts[2].dot.recolor(C.green));
            await o.sp.orbit(-30, 4500);
          },
        },
      ],
    },

    // 5
    {
      id: 'wo-three-points',
      kind: 'workout',
      title: 'Work it out',
      say: 'Now you find one. Two edges, a cross product, then the point.',
      ...WO,
      generate(rand) {
        for (;;) {
          const pt = () => [rand.int(-3, 3), rand.int(-3, 3), rand.int(-3, 3)];
          const data = { A: pt(), B: pt(), C: pt() };
          const T = threePoints(data.A, data.B, data.C);
          if (!T || T.n.some((x) => Math.abs(x) > 9) || T.n.filter((x) => x !== 0).length < 2 || Math.abs(T.d) > 20) continue;
          return threeItem(data);
        }
      },
    },

    // 6
    {
      id: 'line-plane',
      title: 'Where a line pierces a plane',
      scene(s) {
        // Looking from yaw 10 the line crosses the view; from the default −35 it points almost straight at the camera.
        const sp = space(s, [[-0.5, 6.5], [-0.5, 5], [-0.5, 4]], { x: 740, size: 280, yaw: 10 });
        const pl = sp.plane({ normal: LP_N, d: LP_D }, { center: LP_X, extent: 2.3, color: C.blue, opacity: 0.3, visible: false });
        const ln = sp.line(LP_0, LP_V, { color: C.red, width: 4, visible: false });
        const dotT = sp.point(lineAt(0), { color: C.red, visible: false });
        const hit = pin(sp, LP_X, ptTex(LP_X), { color: C.green, r: 10, anchor: 'above left' });
        const r = LP_0.map((b, i) => affTex(b, LP_V[i]));
        const rows = [
          [`\\col{blue}{${eqTex(LP_N, LP_D)}}`, 34],
          [`\\col{red}{\\vec r(t) = \\langle ${r.join(',\\ ')} \\rangle}`, 32],
          [`${LP_N.map((k, i) => `${k === 1 ? '' : k}(${r[i]})`).join(' + ')} = ${LP_D}`, 30],
          [`${affTex(LP_B, LP_A)} = ${LP_D}\\ \\Rightarrow\\ t = ${texNum(LP_T)}`, 34],
          [`\\vec r(${texNum(LP_T)}) = \\col{green}{${ptTex(LP_X)}}`, 36],
        ].map(([t, size], i) => s.tex(t, { ...L, y: 80 + 72 * i, size, visible: false }));
        const val = s.tex(`t = 0:\\ \\ ${affTex(LP_B, LP_A).replace('t', '(0)')} = ${LP_B}`, { ...L, y: 470, size: 32, color: C.muted, visible: false });
        return { sp, pl, ln, dotT, hit, rows, val };
      },
      steps: [
        {
          say: 'A line and a plane. The line gives x, y and z in terms of t. The plane is one condition on x, y and z. So substitute the line into the plane.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await o.pl.fadeIn({ shift: [0, 0] });
            await s.all(o.ln.draw({ duration: 1100 }), o.rows[1].write());
            await o.rows[2].write({ duration: 1300 });
          },
        },
        {
          say: 'That leaves one equation in t: $8t + 10 = 18${eight t plus ten equals eighteen}. At t zero the left side is only ten, so the point is not there yet. It reaches eighteen at t equals one.',
          do: async (s, o) => {
            await o.rows[3].write();
            await s.all(o.dotT.draw(), o.val.fadeIn());
            await o.dotT.moveTo(LP_X, { duration: 1600 });
            await o.val.swap(`t = ${texNum(LP_T)}:\\ \\ ${affTex(LP_B, LP_A).replace('t', `(${texNum(LP_T)})`)} = ${LP_D}\\ \\col{green}{\\checkmark}`);
          },
        },
        {
          say: 'Plug t equals one back into the line: the line pierces the plane at the point four, three, two.',
          do: async (s, o) => {
            await s.all(o.rows[4].write(), o.hit.draw(), o.dotT.fadeOut());
            await o.sp.orbit(15, 4500);
          },
        },
      ],
    },

    // 7
    {
      id: 'two-planes',
      title: 'Two planes meet in a line',
      scene(s) {
        const sp = space(s, [[-1.5, 2.5], [-1.5, 2.5], [-1.8, 1.8]]);
        const p1 = sp.plane({ normal: N1, d: D12 }, { center: TL_AT, extent: 1.7, color: C.blue, opacity: 0.3, clip: true, visible: false });
        const p2 = sp.plane({ normal: N2, d: D12 }, { center: TL_AT, extent: 1.7, color: C.red, opacity: 0.3, clip: true, visible: false });
        const n1 = sp.vector(N1, { tail: TL_AT, color: C.blue, label: '\\vec N_1', visible: false });
        const n2 = sp.vector(N2, { tail: TL_AT, color: C.red, label: '\\vec N_2', visible: false });
        const ln = sp.line(TL_P, TL_V, { color: C.green, width: 5, visible: false });
        const p0 = pin(sp, TL_P, ptTex(TL_P), { color: C.green, anchor: 'above' });
        const arc = sp.angleArc(N1, N2, { at: TL_AT, r: 0.55, label: '\\theta', visible: false });
        const rows = [
          [`\\col{blue}{${eqTex(N1, D12)}}`, 34],
          [`\\col{red}{${eqTex(N2, D12)}}`, 34],
          [`\\vec N_1\\times\\vec N_2 = \\col{green}{${vTex(TL_V)}}`, 32],
          [`\\col{green}{\\vec r(t) = ${ptTex(TL_P)} + t${vTex(TL_V)}}`, 32],
          ['\\cos\\theta = \\dfrac{|\\vec N_1\\cdot\\vec N_2|}{|\\vec N_1||\\vec N_2|}', 32],
          [`= \\dfrac{${texNum(dot(N1, N2))}}{${texNum(norm(N1))}\\cdot${texNum(norm(N2))}} = ${texNum(TL_COS)},\\ \\ \\theta \\approx ${TL_DEG.toFixed(1)}^\\circ`, 32],
        ].map(([t, size], i) => s.tex(t, { ...L, y: [75, 140, 215, 285, 385, 485][i], size, visible: false }));
        return { sp, p1, p2, n1, n2, ln, p0, arc, rows };
      },
      steps: [
        {
          say: 'Two planes that are not parallel cross in a line. The line lies in both planes, so it is perpendicular to both normals.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write(), o.rows[1].write({ delay: 300 }));
            await s.all(o.p1.fadeIn({ shift: [0, 0] }), o.p2.fadeIn({ shift: [0, 0], delay: 300 }));
            await s.all(o.n1.grow(), o.n2.grow({ delay: 250 }));
          },
        },
        {
          say: 'Perpendicular to two vectors is a cross product: $\\vec N_1\\times\\vec N_2 = \\langle -2,2,0\\rangle${N one cross N two equals minus two, two, zero}.',
          do: async (s, o) => {
            await o.rows[2].write({ duration: 1100 });
            await o.ln.draw({ duration: 1300 });
          },
        },
        {
          say: 'For a point, find one that satisfies both equations. Setting z to zero, both say $x + y = 1${x plus y equals one}; the point one, zero, zero works. Point plus t times direction gives the line.',
          do: async (s, o) => {
            await o.p0.draw();
            await o.rows[3].write({ duration: 1100 });
          },
        },
        {
          say: 'The angle between the planes is the angle between their normals; take the acute one, which is why the dot product sits inside an absolute value. Here the cosine is one third, about seventy and a half degrees.',
          do: async (s, o) => {
            await o.arc.draw();
            await o.rows[4].write({ duration: 1300 });
            await o.rows[5].write();
            await o.p0.lab.fadeOut();
            await o.sp.orbit(60, 4500);
          },
        },
      ],
    },

    // 8
    {
      id: 'try-parallel-planes',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Do these two planes cross?',
      prompt: `How do the planes $${eqTex(PP.n1, PP.d1)}$ and $${eqTex(PP.n2, PP.d2)}$ meet?`,
      answer: { type: 'choice', value: PP_KIND },
      choices: [
        { id: 'line', label: 'In a line', why: `The normals $${vTex(PP.n1)}$ and $${vTex(PP.n2)}$ are parallel ($${vTex(PP.n2)} = ${PP_K}${vTex(PP.n1)}$), so the planes are parallel or the same plane: they cannot cross in a line.` },
        { id: 'parallel', label: 'They are parallel and never meet', why: `Right: parallel normals, and the equations are not multiples of each other.` },
        { id: 'same', label: 'They are the same plane', why: `Multiplying the first equation by $${PP_K}$ gives $${eqTex(PP.n2, PP_K * PP.d1)}$: right side $${PP_K * PP.d1}$, not $${PP.d2}$.` },
      ],
      hint: 'Compare the normals, then compare the equations.',
      solution: [
        `The normals are $${vTex(PP.n1)}$ and $${vTex(PP.n2)} = ${PP_K}${vTex(PP.n1)}$: parallel. So the planes are parallel or identical.`,
        `Multiply the first equation by $${PP_K}$: $${eqTex(PP.n2, PP_K * PP.d1)}$. The second plane has right side $${PP.d2}$ instead, so no point satisfies both: **parallel, distinct** planes.`,
      ],
    },

    // 9
    {
      id: 'distance',
      title: 'Distance from a point to a plane',
      scene(s) {
        const sp = space(s, [[-1, 4], [-1.5, 3.5], [-0.5, 4.5]], { x: 680 });
        const pl = sp.plane({ normal: DI_N, d: DI_D }, { center: DI_MID, extent: 2, color: C.blue, opacity: 0.3, visible: false });
        const Q = pin(sp, DI_Q, `Q${ptTex(DI_Q)}`, { color: C.yellow, labelColor: C.ink, anchor: 'above left' });
        const P0 = pin(sp, DI_P0, 'P_0', { color: C.blue, anchor: 'below left' });
        const pq = sp.vector(sub(DI_Q, DI_P0), { tail: DI_P0, color: C.yellow, width: 4, visible: false });
        const nv = sp.vector(scale(1 / DI_LEN, DI_N), { tail: DI_P0, color: C.purple, label: '\\hat N', visible: false });
        const drop = sp.segment(DI_Q, DI_FOOT, { color: C.green, width: 5, dash: true, visible: false });
        const foot = sp.point(DI_FOOT, { color: C.green, r: 7, visible: false });
        const mark = sp.path(rightPts(DI_FOOT, DI_N, sub(DI_P0, DI_FOOT), 0.3), { color: C.ink, width: 2.5, visible: false });
        const rows = [
          [`\\col{blue}{${eqTex(DI_N, DI_D)}}`, 36],
          ['\\text{dist} = \\dfrac{|\\vec N\\cdot\\col{yellow}{\\vec{P_0Q}}|}{|\\vec N|}', 32],
          ['= \\dfrac{|Ax_0 + By_0 + Cz_0 - D|}{\\sqrt{A^2 + B^2 + C^2}}', 32],
          [`= \\dfrac{|${DI_N.map((k, i) => `${texNum(k)}\\cdot${DI_Q[i]}`).join(' + ').replaceAll('+ -', '- ')} - ${DI_D}|}{\\sqrt{${DI_N.map((k) => k * k).join(' + ')}}}`, 32],
          [`= \\dfrac{${DI_NUM}}{${texNum(DI_LEN)}} = \\col{green}{${texNum(DI)}}`, 34],
        ].map(([t, size], i) => s.tex(t, { ...L, y: [75, 170, 275, 380, 480][i], size, visible: false }));
        return { sp, pl, Q, P0, pq, nv, drop, foot, mark, rows };
      },
      steps: [
        {
          say: 'How far is the point three, one, four from this plane? The shortest path to a plane runs straight along the normal, meeting the plane at a right angle.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await s.all(o.pl.fadeIn({ shift: [0, 0] }), o.Q.draw());
            await s.all(o.drop.draw({ duration: 1000 }), o.foot.draw({ delay: 800 }), o.mark.draw({ delay: 900 }));
          },
        },
        {
          say: 'To measure it, take any point $P_0${P naught} on the plane. The distance is the length of the shadow of $\\vec{P_0Q}${the vector from P naught to Q} on the normal: the absolute value of its component along $\\vec N${N}.',
          do: async (s, o) => {
            await o.P0.draw();
            await s.all(o.pq.grow(), o.nv.grow({ delay: 300 }));
            await o.rows[1].write({ duration: 1200 });
          },
        },
        {
          say: 'Written out, plug the point into $Ax + By + Cz - D${A x plus B y plus C z minus D} and divide by the length of the normal. Here that is twelve over three: four.',
          do: async (s, o) => {
            await o.rows[2].write({ duration: 1200 });
            await o.rows[3].write({ duration: 1300 });
            await o.rows[4].write();
            await s.all(o.pq.fadeOut(), o.nv.fadeOut(), o.P0.fadeOut());
            await o.sp.orbit(50, 4000);
          },
        },
      ],
    },

    // 10
    {
      id: 'mistake-direction',
      title: 'The trap: using a normal as the line\'s direction',
      scene(s) {
        const sp = space(s, [[-1.5, 2.5], [-1.5, 2.5], [-1.8, 1.8]], { yaw: 25 });
        const p1 = sp.plane({ normal: N1, d: D12 }, { center: TL_AT, extent: 1.7, color: C.blue, opacity: 0.3, clip: true });
        const p2 = sp.plane({ normal: N2, d: D12 }, { center: TL_AT, extent: 1.7, color: C.red, opacity: 0.3, clip: true });
        const p0 = sp.point(TL_P, { color: C.ink });
        const bad = sp.line(TL_P, N1, { color: C.yellow, width: 5, visible: false });
        const walker = sp.point(TL_P, { color: C.yellow, visible: false });
        const good = sp.line(TL_P, TL_V, { color: C.green, width: 5, visible: false });
        const gWalker = sp.point(TL_P, { color: C.green, visible: false });
        const wrong = s.tex(`\\vec r(t) = ${ptTex(TL_P)} + t${vTex(N1)}`, { ...L, y: 80, size: 32, color: C.yellow, visible: false });
        const at1 = s.tex(`t = 1:\\ ${ptTex(WR_X)}`, { ...L, y: 145, size: 30, visible: false });
        const chk = [[N1, WR_1, 'blue'], [N2, WR_2, 'red']].map(([n, v, c], i) => s.tex(`\\col{${c}}{${linTex(n)} = ${texNum(v)} \\ne ${D12}}`, { ...L, y: 200 + 52 * i, size: 30, visible: false }));
        const right = s.tex(`\\vec r(t) = ${ptTex(TL_P)} + t\\,\\vec N_1\\times\\vec N_2`, { ...L, y: 345, size: 32, color: C.green, visible: false });
        const rightB = s.tex(`= ${ptTex(TL_P)} + t${vTex(TL_V)}\\ \\col{green}{\\checkmark}`, { ...L, y: 405, size: 32, visible: false });
        const note = s.text('A normal points out of its plane; the line of intersection lies inside both.', { ...L, y: 500, size: 30, width: 400, color: C.muted, visible: false });
        return { sp, p1, p2, p0, bad, walker, good, gWalker, wrong, at1, chk, right, rightB, note };
      },
      steps: [
        {
          say: 'Here\'s the trap. Asked for the line where two planes meet, it\'s tempting to use one of the normals as its direction.',
          do: async (s, o) => {
            await s.all(o.sp.draw({ duration: 500 }), o.wrong.write());
            await o.bad.draw({ duration: 1200 });
          },
        },
        {
          say: 'Walk along it. At t equals one you are at two, one, one, and that point is on neither plane. A normal points out of its plane, so a line along it leaves immediately.',
          do: async (s, o) => {
            await o.walker.draw();
            await o.walker.moveTo(WR_X, { duration: 1400 });
            await o.at1.write();
            await s.all(o.chk[0].write({ duration: 900 }), o.chk[1].write({ duration: 900, delay: 400 }));
            await s.strike(o.wrong, { color: 'red' });
          },
        },
        {
          say: 'The line lies in both planes only along $\\vec N_1\\times\\vec N_2${N one cross N two}, perpendicular to both normals.',
          do: async (s, o) => {
            await s.all(o.bad.fadeOut(), o.walker.fadeOut());
            await s.all(o.good.draw({ duration: 1200 }), o.right.write());
            await o.gWalker.draw();
            await s.all(o.gWalker.moveTo(OK_X, { duration: 1400 }), o.rightB.write());
            await o.note.fadeIn();
          },
        },
      ],
    },

    // 11
    {
      id: 'fill-planes',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Two quick constructions. Think about which vector each one needs.',
      prompt: `(1) The line through $${ptTex(FB_P)}$ perpendicular to the plane $${eqTex(FB_N, 5)}$: fill in its direction vector (any nonzero multiple works). (2) The plane through the origin parallel to $${eqTex(FB_N2, 14)}$: type its equation.`,
      lines: [
        [`(1)\\ \\ \\vec r(t) = ${ptTex(FB_P)} + t`, { id: 'dir', answer: { type: 'vector', value: FB_N.map(String), parallel: true }, hint: 'A line perpendicular to a plane runs along the plane\'s normal.' }],
        ['(2)\\ \\ ', { id: 'eq', answer: { type: 'equation', value: eqTex(FB_N2, FB_D2), vars: V }, hint: 'Parallel planes share a normal; only the constant changes.' }],
      ],
      solution: [
        `Perpendicular to the plane means along its normal: $\\vec r(t) = ${ptTex(FB_P)} + t${vTex(FB_N)}$.`,
        `A parallel plane has the same normal $${vTex(FB_N2)}$, so it is $${linTex(FB_N2)} = D$. Through the origin: $D = 0$, so $${eqTex(FB_N2, FB_D2)}$.`,
      ],
    },

    // 12
    {
      id: 'cp-plane',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: why does the cross product give a normal, and when does it fail?',
      prompt: 'Why does $\\vec{PQ}\\times\\vec{PR}$ give a normal vector to the plane through $P$, $Q$, $R$? When does the method fail?',
      points: [
        'Both edges $\\vec{PQ}$ and $\\vec{PR}$ lie in the plane.',
        'Their cross product is perpendicular to both, hence to every direction in the plane: a normal.',
        'With a normal and the point $P$, the point-normal form gives the equation.',
        'If the three points are collinear the edges are parallel and the cross product is $\\vec 0$: there is no unique plane.',
      ],
    },

    // 13
    {
      id: 'summary-planes',
      title: 'What you have now',
      scene(s) {
        const X = [250, 710, 250, 710];
        const Y = [140, 140, 375, 375];
        const mk = (i, range, yaw = CAM[0], pitch = CAM[1]) => s.space3d({ x: X[i], y: Y[i], size: 150, range, ticks: 0, names: null, floor: true, yaw, pitch, visible: false });
        // Each thumbnail repeats its beat's opening camera.
        const a = mk(0, [[-0.5, 2.5], [-0.5, 2.5], [0, 3.5]], 25);
        const aP = a.plane({ normal: PN_N, d: PN_D }, { center: PN_P, extent: 1.4, color: C.blue, opacity: 0.3, clip: true, visible: false });
        const aN = a.vector(PN_N, { tail: PN_P, color: C.purple, visible: false });
        const aPt = a.point(PN_P, { color: C.blue, r: 7, visible: false });
        const b = mk(1, [[-0.5, 3.5], [-0.5, 4.5], [-2, 2.5]], -15, 25);
        const bPts = ['P', 'Q', 'R'].map((k) => b.point(TP[k], { color: C.ink, r: 7, visible: false }));
        const bE = [b.vector(TP_PQ, { tail: TP.P, color: C.blue, width: 4, visible: false }), b.vector(TP_PR, { tail: TP.P, color: C.red, width: 4, visible: false })];
        const bN = b.vector(scale(0.25, TP_N), { tail: TP.P, color: C.purple, width: 4, visible: false });
        const bPl = b.plane({ normal: TP_N, d: TP_D }, { center: [1, 2.3, 0.7], extent: 2.45, color: C.green, opacity: 0.25, clip: true, visible: false });
        const c = mk(2, [[-0.5, 6.5], [-0.5, 5], [-0.5, 4]], 10);
        const cP = c.plane({ normal: LP_N, d: LP_D }, { center: LP_X, extent: 2.3, color: C.blue, opacity: 0.3, clip: true, visible: false });
        const cL = c.line(LP_0, LP_V, { color: C.red, width: 4, visible: false });
        const cX = c.point(LP_X, { color: C.green, r: 8, visible: false });
        const d = mk(3, [[-1.5, 2.5], [-1.5, 2.5], [-1.8, 1.8]]);
        const dP = [N1, N2].map((n, i) => d.plane({ normal: n, d: D12 }, { center: TL_AT, extent: 1.7, color: [C.blue, C.red][i], opacity: 0.3, clip: true, visible: false }));
        const dL = d.line(TL_P, TL_V, { color: C.green, width: 5, visible: false });
        const caps = ['point + normal', 'three points', 'line meets plane', 'planes meet'].map((t, i) => s.text(t, { x: X[i], y: [262, 262, 487, 487][i], size: 30, visible: false }));
        const next = s.text('Next: curves that move', { x: 480, y: 540, size: 30, color: C.muted, visible: false });
        return { a, aP, aN, aPt, b, bPts, bE, bN, bPl, c, cP, cL, cX, d, dP, dL, caps, next };
      },
      steps: [
        {
          say: 'A point and a normal give a plane, and the coefficients of its equation are the normal.',
          do: async (s, o) => {
            await s.all(o.a.draw(), o.caps[0].fadeIn());
            await s.all(o.aP.fadeIn({ shift: [0, 0] }), o.aPt.draw(), o.aN.grow({ delay: 300 }));
          },
        },
        {
          say: 'Three points give two edges, and their cross product is the normal.',
          do: async (s, o) => {
            await s.all(o.b.draw(), o.caps[1].fadeIn(), s.stagger(o.bPts.map((p) => () => p.draw()), 200));
            await s.all(...o.bE.map((e) => e.grow()));
            await s.all(o.bN.grow(), o.bPl.fadeIn({ shift: [0, 0] }));
          },
        },
        {
          say: 'Substitute a line into a plane, and one equation in t tells you where the line pierces it.',
          do: async (s, o) => {
            await s.all(o.c.draw(), o.caps[2].fadeIn(), o.cP.fadeIn({ shift: [0, 0] }));
            await o.cL.draw({ duration: 900 });
            await o.cX.draw();
          },
        },
        {
          say: 'Cross two normals to get the direction of the line where two planes meet. That finishes chapter one. Next: curves that move.',
          do: async (s, o) => {
            await s.all(o.d.draw(), o.caps[3].fadeIn(), ...o.dP.map((p) => p.fadeIn({ shift: [0, 0] })));
            await o.dL.draw({ duration: 900 });
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
