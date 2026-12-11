/**
 * Lecture 5 · Vectors and lines (Workbook 1.4). Design: calc3/PLAN.md § 5.
 * Every vector, point, parameter and answer key below is computed with core/calc.js vector helpers and checked
 * against the numbers PLAN gives (a mismatch throws when the module loads); stage TeX is built from the same data.
 */
import { C } from '../../lectern/src/core/stage.js';
import { add, cross, dot, norm, scale, sub, texNum } from '../../lectern/src/core/calc.js';

// ---------------------------------------------------------------- helpers

function assert(ok, what) {
  if (!ok) throw new Error(`vectors-lines.js: ${what}`);
}
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const same = (u, v) => u.length === v.length && u.every((x, i) => near(x, v[i]));
const isZero = (v) => v.every((x) => Math.abs(x) < 1e-12);
/** A computed rational as typed text ('-4/5', '7'); throws when it is not p/q with q ≤ 64. */
function ratText(x) {
  for (let q = 1; q <= 64; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-9 * Math.max(1, Math.abs(x))) return q === 1 ? String(p) : `${p}/${q}`;
  }
  throw new Error(`vectors-lines.js: ${x} is not a simple fraction`);
}
const vtex = (v) => `\\langle ${v.map(texNum).join(', ')} \\rangle`;
const ptex = (p) => `(${p.map(texNum).join(', ')})`;
/** √n for a positive integer n, simplified: [k, m] with n = k²·m. */
function sqrtParts(n) {
  assert(Number.isInteger(n) && n > 0, `sqrt of ${n}`);
  let k = 1;
  let m = n;
  for (let d = 2; d * d <= m; d++) while (m % (d * d) === 0) [m, k] = [m / (d * d), k * d];
  return [k, m];
}
const rootTex = (n) => {
  const [k, m] = sqrtParts(n);
  return m === 1 ? `${k}` : `${k === 1 ? '' : k}\\sqrt{${m}}`;
};
const rootText = (n) => {
  const [k, m] = sqrtParts(n);
  return m === 1 ? `${k}` : `${k === 1 ? '' : k}sqrt(${m})`;
};
/** c + k·p as TeX ('5 + t', '1 - 3t', '3t', '8'). */
function lin(c, k, p) {
  const kp = k === 0 ? '' : `${Math.abs(k) === 1 ? '' : Math.abs(k)}${p}`;
  if (c === 0) return k === 0 ? '0' : `${k < 0 ? '-' : ''}${kp}`;
  return k === 0 ? `${c}` : `${c} ${k < 0 ? '-' : '+'} ${kp}`;
}
/** ⟨c₁ + k₁p, …⟩ for the line P + p·d. */
const lineTex = (L, p) => `\\langle ${L.P.map((c, i) => lin(c, L.d[i], p)).join(',\\ ')} \\rangle`;
const at = (L, t) => add(L.P, scale(t, L.d));

/**
 * Two lines L1 (parameter t) and L2 (parameter s): solve the first two coordinate equations
 * t·d1ᵢ − s·d2ᵢ = P2ᵢ − P1ᵢ (i = 0, 1) by Cramer's rule, then test the third.
 */
function meet(L1, L2) {
  const [a, b, c, d] = [L1.d[0], -L2.d[0], L1.d[1], -L2.d[1]];
  const det = a * d - b * c;
  assert(det !== 0, 'first two equations are dependent');
  const [e, f] = [L2.P[0] - L1.P[0], L2.P[1] - L1.P[1]];
  const t = (e * d - b * f) / det;
  const s = (a * f - e * c) / det;
  const z1 = L1.P[2] + t * L1.d[2];
  const z2 = L2.P[2] + s * L2.d[2];
  return { t, s, z1, z2, ok: near(z1, z2), X: at(L1, t) };
}
/** 'same' | 'parallel' | 'intersect' | 'skew'. */
function classify(L1, L2) {
  if (isZero(cross(L1.d, L2.d))) return isZero(cross(sub(L2.P, L1.P), L1.d)) ? 'same' : 'parallel';
  return meet(L1, L2).ok ? 'intersect' : 'skew';
}

/** Camera conventions (PLAN). */
const CAM = [-35, 20];

// ---------------------------------------------------------------- data

/** Beat 1: the vector from P to Q. */
const P1 = [-2, 3, 1];
const Q1 = [1, 2, 3];
const PQ = sub(Q1, P1);
assert(same(PQ, [3, -1, 2]), 'PQ');

/** Beat 2: operations in the plane. */
const A2 = [1, 4];
const B2 = [3, 1];
const SUM2 = add(A2, B2);
const TWO_A = scale(2, A2);
const NEG_A = scale(-1, A2);
const NEG_B = scale(-1, B2);
const DIFF2 = sub(A2, B2);
assert(same(SUM2, [4, 5]) && same(DIFF2, add(A2, NEG_B)), 'sum and difference');
assert(same(add(B2, DIFF2), A2), 'A − B runs from B\'s tip to A\'s tip');

/** Beat 3: length and unit vector. */
const V3 = [2, 3, 6];
const N3 = dot(V3, V3);
const L3 = norm(V3);
const U3 = scale(1 / L3, V3);
assert(N3 === 49 && near(L3, 7) && near(norm(U3), 1), 'length 7');

/** Beat 4 (blanks). */
const FV_A = [1, 2, 3];
const FV_K = 3;
const FV_B = [4, -2, 8];
const FV_R = sub(FV_A, scale(FV_K, FV_B));
assert(same(FV_R, [-11, 8, -21]), 'fill-vectors combination');
const FV_L = [4, -2, 7];
const FV_N = dot(FV_L, FV_L);
assert(FV_N === 69, 'fill-vectors length²');
const FV_CHIPS = [rootTex(FV_N), String(FV_N), String(FV_L.reduce((s, x) => s + Math.abs(x), 0))].map((d) => `\\frac{1}{${d}}`);

/** Beat 5: the line through P and Q. */
const P5 = [2, 1, -3];
const Q5 = [1, -3, 8];
const V5 = sub(Q5, P5);
assert(same(V5, [-1, -4, 11]), 'direction PQ');
const LINE5 = { P: P5, d: V5 };
const r5 = (t) => at(LINE5, t);
assert(same(r5(1), Q5), 'r(1) = Q');
const T5 = [0, 1, -0.5];
const ALT5 = { P: Q5, d: scale(-2, V5) }; // another parametrization of the same line
assert(classify(LINE5, ALT5) === 'same', 'alternate parametrization');

/** Beats 6, 7: the line through (1,2,3) and (4,6,8). */
const P6 = [1, 2, 3];
const Q6 = [4, 6, 8];
const LINE6 = { P: P6, d: sub(Q6, P6) };
assert(same(LINE6.d, [3, 4, 5]), 'beat 6 direction');
const T6 = -P6[2] / LINE6.d[2];
const X6 = at(LINE6, T6);
assert(near(T6, -3 / 5) && same(X6, [-4 / 5, -2 / 5, 0]), 'floor crossing');
const Z7 = 13;
const T7 = (Z7 - P6[2]) / LINE6.d[2];
const X7 = at(LINE6, T7);
assert(near(T7, 2) && same(X7, [7, 10, 13]), 'plane z = 13');

/** Beats 8, 10: lines that meet. */
const L8a = { P: [5, 1, 8], d: [1, -1, -3] };
const L8b = { P: [1, -4, 8], d: [2, 1, -2] };
const M8 = meet(L8a, L8b);
assert(near(M8.t, 2) && near(M8.s, 3) && M8.ok && same(M8.X, [7, -1, 2]), 'beat 8 intersection');
assert(same(at(L8b, M8.s), M8.X), 'beat 8 both lines reach X');
/** Beat 10: one parameter for both, coordinate by coordinate: t = (P2ᵢ − P1ᵢ)/(d1ᵢ − d2ᵢ). */
const ONE_T = [0, 1].map((i) => (L8b.P[i] - L8a.P[i]) / (L8a.d[i] - L8b.d[i]));
assert(near(ONE_T[0], 4) && near(ONE_T[1], 5 / 2), 'one-parameter trap');

/** Beat 9: skew lines. */
const L9a = { P: [0, -4, 8], d: [1, 1, -2] };
const L9b = { P: [2, -1, 3], d: [2, 1, -2] };
const M9 = meet(L9a, L9b);
assert(near(M9.t, 4) && near(M9.s, 1) && near(M9.z1, 0) && near(M9.z2, 1) && classify(L9a, L9b) === 'skew', 'beat 9 skew');
/** The common perpendicular: closest points (least squares in t, s). */
const GAP9 = (() => {
  const w = sub(L9a.P, L9b.P);
  const [a, b, c, d, e] = [dot(L9a.d, L9a.d), dot(L9a.d, L9b.d), dot(L9b.d, L9b.d), dot(L9a.d, w), dot(L9b.d, w)];
  const den = a * c - b * b;
  const t = (b * e - c * d) / den;
  const s = (a * e - b * d) / den;
  const p = at(L9a, t);
  const q = at(L9b, s);
  assert(near(dot(sub(p, q), L9a.d), 0) && near(dot(sub(p, q), L9b.d), 0), 'gap is perpendicular to both');
  return [p, q];
})();

/** Beat 9's view: a box ±1.8 around the gap's midpoint (zoomed so the 0.45-long gap reads), and each line's parameter interval inside it. */
const BOX9 = [0, 1, 2].map((i) => [-1, 1].map((k) => Math.round(((GAP9[0][i] + GAP9[1][i]) / 2 + 1.8 * k) * 100) / 100));
const inBox9 = (L) => {
  const ts = BOX9.map((r, i) => r.map((v) => (v - L.P[i]) / L.d[i]).sort((x, y) => x - y));
  return [Math.max(...ts.map((r) => r[0])), Math.min(...ts.map((r) => r[1]))];
};

/** Beat 11: same direction, different points. */
const L11a = { P: [1, 3, 4], d: [1, -1, 2] };
const L11b = { P: [2, 3, -1], d: [1, -1, 2] };
const CLASS11 = classify(L11a, L11b);
const OFF11 = sub(L11b.P, L11a.P);
assert(CLASS11 === 'parallel' && same(OFF11, [1, 0, -5]), 'try-classify');

// ---------------------------------------------------------------- workout: do two lines meet?

const NONE = ['none', 'no', 'skew', 'no intersection', 'they are skew', 'they do not intersect', 'do not intersect', "don't intersect", "they don't intersect", 'dont intersect', 'they dont intersect', 'dne', 'no point', 'they never meet', 'never meet', 'never'];

function intersectItem(L1, L2) {
  const kind = classify(L1, L2);
  assert(kind === 'intersect' || kind === 'skew', `workout lines are ${kind}`);
  const m = meet(L1, L2);
  const r1 = lineTex(L1, 't');
  const r2 = lineTex(L2, 's');
  const eqs = [0, 1, 2].map((i) => `${lin(L1.P[i], L1.d[i], 't')} &= ${lin(L2.P[i], L2.d[i], 's')}`).join(' \\\\ ');
  const z1 = `${lin(L1.P[2], L1.d[2], `(${texNum(m.t)})`)} = ${texNum(m.z1)}`;
  const z2 = `${lin(L2.P[2], L2.d[2], `(${texNum(m.s)})`)} = ${texNum(m.z2)}`;
  const solution = [
    `Give each line its own parameter and set the coordinates equal: $$\\begin{aligned} ${eqs} \\end{aligned}$$`,
    `Three equations, two unknowns. Solve the first two together: $t = ${texNum(m.t)}$ and $s = ${texNum(m.s)}$.`,
  ];
  if (kind === 'intersect') {
    solution.push(
      `Test the third equation: the left side is $${z1}$ and the right side is $${z2}$. They agree, so the lines meet, at $\\vec r_1(${texNum(m.t)}) = ${ptex(m.X)}$.`,
      `Check with the other line: $\\vec r_2(${texNum(m.s)}) = ${ptex(at(L2, m.s))}$, the same point.`,
    );
  } else {
    solution.push(
      `Test the third equation: the left side is $${z1}$ but the right side is $${z2}$. No values of $t$ and $s$ satisfy all three, so the lines never meet.`,
      `The directions $${vtex(L1.d)}$ and $${vtex(L2.d)}$ are not multiples of each other, so the lines are not parallel either: they are **skew**. Answer: none.`,
    );
  }
  return {
    prompt: `Do the lines $\\vec r_1(t) = ${r1}$ and $\\vec r_2(s) = ${r2}$ intersect? If they do, enter the point as \`(x, y, z)\`; if they don't, enter \`none\`.`,
    answer: kind === 'intersect' ? { type: 'point', value: m.X.map(ratText) } : { type: 'text', accept: NONE },
    hints: [
      'Use two different parameters, $t$ for the first line and $s$ for the second: the lines may pass the same point at different times.',
      'Set the $x$- and $y$-coordinates equal and solve those two equations for $t$ and $s$; then test the $z$-equation.',
    ],
    solution,
  };
}
const WO_A = { P: [1, 0, 2], d: [2, 3, -1] };
const WO_B = { P: [9, 5, 1], d: [2, -4, 2] };
const WO = intersectItem(WO_A, WO_B);
assert(WO.answer.type === 'point' && WO.answer.value.join() === '7,9,-1', 'workout is PLAN\'s (7, 9, -1)');

function drawLines(rand) {
  const pm = [-3, -2, -1, 1, 2, 3];
  for (;;) {
    const X = [0, 1, 2].map(() => rand.int(-4, 4));
    const d1 = [0, 1, 2].map(() => rand.int(-3, 3));
    const d2 = [0, 1, 2].map(() => rand.int(-3, 3));
    if (isZero(d1) || isZero(d2) || isZero(cross(d1, d2))) continue;
    if (d1[0] * d2[1] - d2[0] * d1[1] === 0) continue; // the first two equations must determine t and s
    const t0 = rand.pick(pm);
    const s0 = rand.pick(pm);
    const L1 = { P: sub(X, scale(t0, d1)), d: d1 };
    const L2 = { P: sub(X, scale(s0, d2)), d: d2 };
    if (rand.int(0, 2) === 0) L2.P = [L2.P[0], L2.P[1], L2.P[2] + rand.pick([-2, -1, 1, 2])];
    if ([...L1.P, ...L2.P].some((v) => Math.abs(v) > 12)) continue;
    return [L1, L2];
  }
}

// ---------------------------------------------------------------- scene helpers

/** The beat-8 picture: two lines that cross at X. */
function crossingSpace(s, opts = {}) {
  const sp = s.space3d({ x: 690, y: 320, size: 390, range: [[-1, 11.5], [-4.5, 2.5], [-4.5, 8.5]], ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false, ...opts });
  const c1 = sp.curve((t) => at(L8a, t), { t: [0, 4], color: C.blue, width: 4, visible: false });
  const c2 = sp.curve((u) => at(L8b, u), { t: [0, 5], color: C.red, width: 4, visible: false });
  const n1 = sp.label3d(at(L8a, 0), '\\vec r_1', { color: C.blue, size: 32, anchor: 'right', backing: true, visible: false });
  const n2 = sp.label3d(at(L8b, 0), '\\vec r_2', { color: C.red, size: 32, anchor: 'right', backing: true, visible: false });
  return { sp, c1, c2, n1, n2 };
}
const L = { x: 50, anchor: [0, 0.5] };

// ---------------------------------------------------------------- the lecture

export default {
  id: 'vectors-lines',
  title: 'Vectors and lines',
  goals: [
    'Add and scale vectors, algebraically and tip-to-tail; find $\\vec{PQ} = Q - P$, lengths and unit vectors',
    'Write a line as $\\vec r(t) = P + t\\vec v$ and find where it meets a coordinate plane',
    'Decide whether two lines intersect, are parallel, or are skew, using two different parameters',
  ],
  beats: [
    // 1
    {
      id: 'arrows',
      title: 'A vector is a displacement',
      scene(s) {
        const sp = s.space3d({ x: 640, y: 300, size: 400, range: [[-2.5, 3.5], [-1.5, 3.5], [0, 3.5]], floor: true, yaw: CAM[0], pitch: CAM[1], visible: false });
        const P = sp.point(P1, { color: C.ink, label: 'P', visible: false });
        const Q = sp.point(Q1, { color: C.ink, label: 'Q', visible: false });
        const v = sp.vector(PQ, { tail: P1, color: C.blue, visible: false });
        const copy = sp.vector(PQ, { tail: P1, color: C.blue, visible: false });
        const O = sp.point([0, 0, 0], { color: C.muted, r: 6, visible: false });
        const hero = s.tex(`\\overrightarrow{PQ} = Q - P`, { ...L, y: 90, size: 44, visible: false });
        const pts = s.tex(`P = ${ptex(P1)},\\ \\ Q = ${ptex(Q1)}`, { ...L, y: 170, size: 34, visible: false });
        const comp = s.tex(`\\overrightarrow{PQ} = \\langle ${Q1.map((q, i) => `${q} - ${P1[i] < 0 ? `(${P1[i]})` : P1[i]}`).join(', ')} \\rangle`, { ...L, y: 245, size: 32, visible: false });
        const res = s.tex(`\\overrightarrow{PQ} = \\col{blue}{${vtex(PQ)}}`, { ...L, y: 315, size: 38, visible: false });
        const n1 = s.tex(`\\text{point: } ${ptex(Q1)}`, { ...L, y: 420, size: 34, visible: false });
        const n2 = s.tex(`\\text{vector: } ${vtex(PQ)}`, { ...L, y: 480, size: 34, color: C.blue, visible: false });
        return { sp, P, Q, v, copy, O, hero, pts, comp, res, n1, n2 };
      },
      steps: [
        {
          say: 'A vector has a length and a direction, but no fixed home. Here it is the arrow that carries the point P to the point Q.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.pts.write());
            await s.all(o.P.draw(), o.Q.draw({ delay: 250 }));
            await o.v.grow({ duration: 1100 });
          },
        },
        {
          say: 'The arrow from P to Q is end minus start: $Q - P${Q minus P}, which is the vector three, minus one, two. Slide it so it starts at the origin: same length, same direction, so it is the same vector.',
          do: async (s, o) => {
            await o.hero.write();
            await o.comp.write();
            await o.res.write();
            o.copy.show();
            await o.O.draw();
            await o.copy.moveTail([0, 0, 0], { duration: 1500 });
          },
        },
        {
          say: 'Notation matters. Points get parentheses, vectors get angle brackets: a location versus a move.',
          do: async (s, o) => {
            await o.n1.fadeIn();
            await o.n2.fadeIn();
            await o.sp.orbit(-20, 4500);
          },
        },
      ],
    },

    // 2
    {
      id: 'operations',
      title: 'Adding and scaling',
      scene(s) {
        const p = s.plane({ x: 745, y: 300, width: 320, height: 518, range: [-3.2, 5.2, -4.8, 8.8], labels: false, names: ['x', 'y'], visible: false });
        const A = p.vector(A2, { color: C.blue, visible: false });
        const aLab = p.label(scale(0.5, A2), '\\vec A', { color: C.blue, size: 32, anchor: 'left', visible: false });
        const B = p.vector(B2, { color: C.red, label: '\\vec B', visible: false });
        const S = p.vector(SUM2, { color: C.green, visible: false });
        const sLab = p.label(scale(0.55, SUM2), '\\vec A + \\vec B', { color: C.green, size: 30, anchor: 'right', visible: false });
        const A2x = p.vector(TWO_A, { color: C.green, visible: false });
        const a2Lab = p.label(scale(0.75, TWO_A), '2\\vec A', { color: C.green, size: 32, anchor: 'right', visible: false });
        const An = p.vector(NEG_A, { color: C.green, visible: false });
        const anLab = p.label(scale(0.6, NEG_A), '-\\vec A', { color: C.green, size: 32, anchor: 'right', visible: false });
        const Bn = p.vector(NEG_B, { tail: A2, color: C.red, label: '-\\vec B', visible: false });
        const D0 = p.vector(DIFF2, { color: C.green, visible: false });
        const D1 = p.vector(DIFF2, { tail: B2, color: C.yellow, visible: false });
        const rows = [
          `\\vec A = ${vtex(A2)},\\ \\ \\vec B = ${vtex(B2)}`,
          `\\vec A + \\vec B = \\col{green}{${vtex(SUM2)}}`,
          `2\\vec A = \\col{green}{${vtex(TWO_A)}},\\ \\ -\\vec A = \\col{green}{${vtex(NEG_A)}}`,
          `\\vec A - \\vec B = \\vec A + (-\\vec B) = \\col{green}{${vtex(DIFF2)}}`,
        ].map((t, i) => s.tex(t, { ...L, y: 110 + 100 * i, size: 30, visible: false }));
        return { p, A, aLab, B, S, sLab, A2x, a2Lab, An, anLab, Bn, D0, D1, rows };
      },
      steps: [
        {
          say: 'Add vectors component by component. Geometrically, put the tail of B on the tip of A: the sum runs from the start of the first to the end of the second.',
          do: async (s, o) => {
            await s.all(o.p.fadeIn({ shift: [0, 0] }), o.p.draw(), o.rows[0].write());
            await s.all(o.A.grow(), o.aLab.fadeIn({ shift: [0, 0], delay: 500 }), o.B.grow({ delay: 300 }));
            await o.p.addTip(o.A, o.B);
            await s.all(o.S.grow(), o.rows[1].write(), o.sLab.fadeIn({ shift: [0, 0], delay: 600 }));
          },
        },
        {
          say: 'Scaling stretches a vector: two A is twice as long, same direction. A negative scalar flips it around, so minus A points the other way.',
          do: async (s, o) => {
            await s.all(o.S.fadeOut(), o.sLab.fadeOut(), o.B.fadeOut());
            await s.all(o.A2x.grow({ duration: 1100 }), o.a2Lab.fadeIn({ shift: [0, 0], delay: 700 }));
            await s.all(o.An.grow({ duration: 1000 }), o.anLab.fadeIn({ shift: [0, 0], delay: 600 }));
            await o.rows[2].write();
          },
        },
        {
          say: 'And $\\vec A - \\vec B${A minus B} is A plus minus B. Look where it lands: the arrow from the tip of B to the tip of A.',
          do: async (s, o) => {
            await s.all(o.A2x.fadeOut(), o.An.fadeOut(), o.a2Lab.fadeOut(), o.anLab.fadeOut());
            await o.Bn.grow();
            await s.all(o.D0.grow(), o.rows[3].write());
            o.B.setTail([0, 0]);
            await o.B.fadeIn({ shift: [0, 0] });
            o.D1.show();
            await o.D1.moveTail(B2, { duration: 1400 });
          },
        },
      ],
    },

    // 3
    {
      id: 'length-unit',
      title: 'Length and unit vectors',
      scene(s) {
        const sp = s.space3d({ x: 680, y: 300, size: 390, range: [[-0.5, 3], [-0.5, 3.5], [0, 6.6]], floor: true, yaw: CAM[0], pitch: CAM[1], visible: false });
        const v = sp.vector(V3, { color: C.blue, label: '\\vec v', visible: false });
        const legs = sp.coordBox(V3, { pointColor: C.blue, visible: false });
        const u = sp.vector(V3, { color: C.green, width: 7, visible: false });
        const uLab = sp.label3d(U3, '\\hat v', { color: C.green, size: 34, anchor: 'right', backing: true, visible: false });
        const basis = [[1, 0, 0, C.orange], [0, 1, 0, C.teal], [0, 0, 1, C.red]].map(([a, b, c, col]) =>
          sp.vector([a, b, c], { color: col, width: 6, visible: false }),
        );
        const rows = [
          `|\\vec v| = \\sqrt{${V3.map((x) => `${x}^2`).join(' + ')}}`,
          `= \\sqrt{${N3}} = \\col{green}{${rootTex(N3)}}`,
          `\\hat v = \\frac{\\vec v}{|\\vec v|} = \\col{green}{${vtex(U3)}}`,
          `\\vec v = ${V3[0]}\\col{orange}{\\hat\\imath} + ${V3[1]}\\col{teal}{\\hat\\jmath} + ${V3[2]}\\col{red}{\\hat k}`,
        ].map((t, i) => s.tex(t, { ...L, y: [110, 185, 300, 440][i], size: 36, visible: false }));
        return { sp, v, legs, u, uLab, basis, rows };
      },
      steps: [
        {
          say: 'The length of a vector is the distance formula. Walk two along x, three along y, six up: the length is the square root of four plus nine plus thirty-six, which is seven.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.v.grow({ delay: 300 }));
            await s.all(o.legs.draw({ duration: 1800 }), o.rows[0].write());
            await o.rows[1].write();
          },
        },
        {
          say: 'Divide by the length and you get a unit vector: length one, same direction. Here that is the vector two sevenths, three sevenths, six sevenths.',
          do: async (s, o) => {
            o.u.show();
            await s.all(o.u.moveTo(U3, { duration: 1600 }), o.rows[2].write());
            await o.uLab.fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'The basis vectors $\\hat\\imath${i hat}, $\\hat\\jmath${j hat} and $\\hat k${k hat} are the unit vectors along the axes, so our vector is two i hat plus three j hat plus six k hat.',
          do: async (s, o) => {
            await s.all(o.legs.fadeOut(), o.uLab.fadeOut());
            await s.stagger(o.basis.map((b) => () => b.grow()), 350);
            await o.rows[3].write();
            await o.sp.orbit(80, 5000);
          },
        },
      ],
    },

    // 4
    {
      id: 'fill-vectors',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Combine, then measure. Work component by component.',
      prompt: 'Compute the combination, the length, and the unit vector.',
      lines: [
        [`${vtex(FV_A)} - ${FV_K}${vtex(FV_B)}`],
        [
          {
            tex: '= \\left\\langle \\blank{c1}, \\blank{c2}, \\blank{c3} \\right\\rangle',
            blanks: Object.fromEntries(FV_R.map((x, i) => [`c${i + 1}`, { answer: { type: 'number', value: String(x) }, hint: `Component ${i + 1}: $${FV_A[i]} - ${FV_K}(${FV_B[i]})$.` }])),
          },
        ],
        [{ tex: `\\left|${vtex(FV_L)}\\right| = \\blank{len}`, blanks: { len: { answer: { type: 'number', value: rootText(FV_N), exact: true }, width: 3.4, hint: 'Square the components, add, take the square root (type `sqrt(…)`).' } } }],
        ['\\hat u = ', { id: 'u', chips: FV_CHIPS, answer: FV_CHIPS[0], hint: 'Divide by the length itself, not its square.' }, `\\,${vtex(FV_L)}`],
      ],
      solution: [
        `Componentwise: $${vtex(FV_A)} - ${vtex(scale(FV_K, FV_B))} = ${vtex(FV_R)}$.`,
        `$\\left|${vtex(FV_L)}\\right| = \\sqrt{${FV_L.map((x) => (x < 0 ? `(${x})^2` : `${x}^2`)).join(' + ')}} = \\sqrt{${FV_L.map((x) => x * x).join(' + ')}} = ${rootTex(FV_N)}$.`,
        `Dividing by the length gives length one: $\\hat u = \\frac{1}{${rootTex(FV_N)}}${vtex(FV_L)}$.`,
      ],
    },

    // 5
    {
      id: 'lines',
      title: 'A line is a point plus a direction',
      scene(s) {
        const sp = s.space3d({ x: 640, y: 315, size: 370, range: [[-0.5, 3.5], [-4.5, 4], [-10.5, 11]], aspect: 'cube', ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const line = sp.curve(r5, { t: [-0.6, 1.2], color: C.blue, width: 3.5, visible: false });
        const P = sp.point(P5, { color: C.ink, label: 'P', visible: false });
        const Q = sp.point(Q5, { color: C.ink, label: 'Q', visible: false });
        const v = sp.vector(V5, { tail: P5, color: C.red, visible: false });
        const m = line.marker(0, { color: C.yellow, r: 11, visible: false });
        const hero = s.tex('\\vec r(t) = P + t\\,\\vec v', { ...L, y: 85, size: 44, visible: false });
        const data = s.tex(`P = ${ptex(P5)},\\ \\ Q = ${ptex(Q5)}`, { ...L, y: 150, size: 30, visible: false });
        const data2 = s.tex(`\\vec v = \\overrightarrow{PQ} = \\col{red}{${vtex(V5)}}`, { ...L, y: 205, size: 30, visible: false });
        const full = s.tex(`\\vec r(t) = ${lineTex(LINE5, 't')}`, { ...L, y: 275, size: 32, visible: false });
        const read = s.tex('t = 0', { ...L, y: 355, size: 40, color: C.yellow, visible: false });
        const alt = s.tex(`\\vec r(s) = ${ptex(ALT5.P)} + s\\,${vtex(ALT5.d)}`, { ...L, y: 450, size: 30, visible: false });
        const altNote = s.text('the same line', { ...L, y: 505, size: 30, color: C.green, visible: false });
        return { sp, line, P, Q, v, m, hero, data, data2, full, read, alt, altNote };
      },
      steps: [
        {
          say: 'A line in space is a point plus a direction. Start at P and walk along the vector v: that is $\\vec r(t) = P + t\\vec v${r of t equals P plus t v}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write());
            await s.all(o.P.draw(), o.Q.draw({ delay: 200 }), o.data.write(), o.data2.write({ delay: 300 }));
            await o.v.grow();
            await o.full.write();
          },
        },
        {
          say: 'Think of t as a time stamp. At time zero you are at P, at time one you reach Q, and negative times run backwards, behind P.',
          do: async (s, o) => {
            await s.all(o.m.draw(), o.read.fadeIn());
            const go = (t0, t1, ms) =>
              s.clock.tween({
                duration: ms,
                update: (k) => {
                  const t = t0 + (t1 - t0) * k;
                  o.m.setT(t);
                  o.read.setTex(`t = ${t.toFixed(2)}`);
                },
              });
            await go(T5[0], T5[1], 1800);
            o.read.setTex(`t = ${texNum(T5[1])}`);
            await s.wait(400);
            await go(T5[1], T5[2], 2200);
            o.read.setTex(`t = ${texNum(T5[2])}`);
          },
        },
        {
          say: 'Let t run over every number and you get the whole line. The equation is not unique: start at Q instead and walk along minus two v, and you trace the very same line.',
          do: async (s, o) => {
            await o.line.draw({ duration: 1600 });
            await o.alt.write();
            await o.altNote.fadeIn();
            await o.sp.orbit(-15, 3500);
          },
        },
      ],
    },

    // 6
    {
      id: 'line-meets-plane',
      title: 'Where does a line cross the floor?',
      scene(s) {
        const sp = s.space3d({ x: 680, y: 315, size: 390, range: [[-3, 4.5], [-3, 6.5], [-3, 8.5]], ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const floor = sp.plane({ normal: [0, 0, 1], d: 0 }, { extent: 2.9, color: C.blue, opacity: 0.22, visible: false });
        const line = sp.curve((t) => at(LINE6, t), { t: [-1, 1.08], color: C.blue, width: 4, visible: false });
        const P = sp.point(P6, { color: C.ink, label: ptex(P6), visible: false });
        const m = line.marker(0, { color: C.yellow, r: 11, visible: false });
        const X = sp.point(X6, { color: C.green, r: 11, visible: false });
        const rows = [
          `\\vec r(t) = ${ptex(P6)} + t\\,${vtex(LINE6.d)}`,
          `\\text{xy-plane: } z = 0`,
          `${lin(P6[2], LINE6.d[2], 't')} = 0 \\;\\Rightarrow\\; t = \\col{yellow}{${texNum(T6)}}`,
          `x = ${lin(P6[0], LINE6.d[0], `(${texNum(T6)})`)} = ${texNum(X6[0])}`,
          `y = ${lin(P6[1], LINE6.d[1], `(${texNum(T6)})`)} = ${texNum(X6[1])}`,
          `\\col{green}{${ptex(X6)}}`,
        ].map((t, i) => s.tex(t, { ...L, y: 76 + 86 * i, size: 32, visible: false }));
        return { sp, floor, line, P, m, X, rows };
      },
      steps: [
        {
          say: 'Here is the line through the point one, two, three with direction vector three, four, five. The xy-plane is the floor, where z is zero.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await s.all(o.line.draw({ duration: 1400 }), o.P.draw());
            await s.all(o.floor.fadeIn({ shift: [0, 0] }), o.rows[1].write());
          },
        },
        {
          say: 'So set the z-coordinate to zero: $3 + 5t = 0${three plus five t equals zero}, and t is minus three fifths. A negative time: the line meets the floor behind its starting point.',
          do: async (s, o) => {
            await o.rows[2].write();
            await o.m.draw();
            await o.m.moveT(T6, { duration: 1600 });
          },
        },
        {
          say: 'Now plug that t into all three coordinates. The line crosses the floor at minus four fifths, minus two fifths, zero.',
          do: async (s, o) => {
            await o.rows[3].write({ duration: 700 });
            await o.rows[4].write({ duration: 700 });
            await s.all(o.X.draw(), o.rows[5].write());
            await o.sp.orbit(45, 4000);
          },
        },
      ],
    },

    // 7
    {
      id: 'try-line-plane',
      kind: 'try',
      title: 'Your turn',
      say: 'Same line, a different plane. Where does it cross?',
      prompt: `Where does $\\vec r(t) = ${ptex(P6)} + t\\langle ${LINE6.d.join(', ')} \\rangle$ meet the plane $z = ${Z7}$? Enter the point as \`(x, y, z)\`.`,
      figure(s) {
        const sp = s.space3d({ x: 480, y: 300, size: 420, range: [[-2, 9], [-2, 12], [0, 15]], aspect: 'cube', ticks: 0, yaw: CAM[0], pitch: CAM[1] });
        sp.curve((t) => at(LINE6, t), { t: [-0.5, 2.3], color: C.blue, width: 5 });
        sp.slicePlane({ axis: 'z', value: Z7, color: C.yellow, opacity: 0.22 });
        sp.label3d([3.5, 5, Z7], `z = ${Z7}`, { size: 40, color: C.yellow, anchor: 'above', backing: true });
      },
      answer: { type: 'point', value: X7.map(ratText) },
      hint: `Solve $${lin(P6[2], LINE6.d[2], 't')} = ${Z7}$ for $t$, then plug in.`,
      solution: [
        `On the plane $z = ${Z7}$: $${lin(P6[2], LINE6.d[2], 't')} = ${Z7}$, so $t = ${texNum(T7)}$.`,
        `Plug in: $\\vec r(${texNum(T7)}) = (${P6.map((c, i) => `${c} + ${LINE6.d[i] * T7}`).join(',\\ ')}) = ${ptex(X7)}$.`,
      ],
    },

    // 8
    {
      id: 'intersect-lines',
      title: 'Do two lines meet?',
      scene(s) {
        const o = crossingSpace(s);
        o.m1 = o.c1.marker(0, { color: C.blue, r: 10, visible: false });
        o.m2 = o.c2.marker(0, { color: C.red, r: 10, visible: false });
        o.X = o.sp.point(M8.X, { color: C.green, r: 12, visible: false });
        o.xl = o.sp.label3d(M8.X, ptex(M8.X), { color: C.green, size: 32, anchor: 'left', backing: true, visible: false });
        o.r1 = s.tex(`\\vec r_1(t) = ${lineTex(L8a, 't')}`, { ...L, y: 70, size: 30, color: C.blue, visible: false });
        o.r2 = s.tex(`\\vec r_2(s) = ${lineTex(L8b, 's')}`, { ...L, y: 120, size: 30, color: C.red, visible: false });
        o.pad = s.scratch({ x: 40, y: 165, w: 430, h: 400, title: 'Set them equal', visible: false });
        return o;
      },
      steps: [
        {
          say: 'Two lines. Give each its own parameter, t and s: they can pass through the same point at different times.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.r1.write(), o.r2.write({ delay: 300 }));
            await s.all(o.c1.draw({ duration: 1400 }), o.c2.draw({ duration: 1400, delay: 300 }), o.n1.fadeIn({ delay: 1000 }), o.n2.fadeIn({ delay: 1200 }));
          },
        },
        {
          say: 'Set the coordinates equal. That is three equations in two unknowns. Solve the first two: adding them gives s equals three, and then t equals two.',
          do: async (s, o) => {
            await o.pad.reveal();
            for (let i = 0; i < 3; i++) await o.pad.add(`${lin(L8a.P[i], L8a.d[i], 't')} = ${lin(L8b.P[i], L8b.d[i], 's')}`, { tex: true, color: i < 2 ? 'blue' : undefined });
            await o.pad.add(`\\Rightarrow\\ t = ${texNum(M8.t)},\\ \\ s = ${texNum(M8.s)}`, { tex: true, color: 'blue' });
          },
        },
        {
          say: 'The third equation is the test: eight minus six equals eight minus six. It holds, so the lines cross, at seven, minus one, two. Each one gets there at its own time.',
          do: async (s, o) => {
            await o.pad.add(`${lin(L8a.P[2], L8a.d[2], `(${texNum(M8.t)})`)} = ${lin(L8b.P[2], L8b.d[2], `(${texNum(M8.s)})`)}\\ \\col{green}{\\checkmark}`, { tex: true, color: 'green' });
            await s.all(o.m1.draw(), o.m2.draw());
            await s.all(o.m1.moveT(M8.t, { duration: 1500 }), o.m2.moveT(M8.s, { duration: 2600 }));
            await s.all(o.X.draw(), o.xl.fadeIn({ shift: [0, 0] }), o.pad.add(`\\text{meet at } ${ptex(M8.X)}`, { tex: true, color: 'green' }));
            await o.sp.orbit(40, 4000);
          },
        },
      ],
    },

    // 9
    {
      id: 'skew',
      title: 'Skew lines',
      scene(s) {
        const sp = s.space3d({ x: 615, y: 320, size: 370, range: BOX9, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const c1 = sp.curve((t) => at(L9a, t), { t: inBox9(L9a), color: C.blue, width: 4, visible: false });
        const c2 = sp.curve((u) => at(L9b, u), { t: inBox9(L9b), color: C.red, width: 4, visible: false });
        const gap = sp.segment(GAP9[0], GAP9[1], { color: C.yellow, width: 4, dash: [5, 4], visible: false });
        const ends = GAP9.map((p) => sp.point(p, { color: C.yellow, r: 5, visible: false }));
        const r1 = s.tex(`\\vec r_1(t) = ${lineTex(L9a, 't')}`, { ...L, y: 70, size: 30, color: C.blue, visible: false });
        const r2 = s.tex(`\\vec r_2(s) = ${lineTex(L9b, 's')}`, { ...L, y: 120, size: 30, color: C.red, visible: false });
        const pad = s.scratch({ x: 40, y: 155, w: 430, h: 410, title: 'Same recipe', visible: false });
        return { sp, c1, c2, gap, ends, r1, r2, pad };
      },
      steps: [
        {
          say: 'Same recipe for this pair. The first two equations give t equals four and s equals one.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.r1.write(), o.r2.write({ delay: 300 }));
            await s.all(o.c1.draw({ duration: 1300 }), o.c2.draw({ duration: 1300, delay: 300 }));
            await o.pad.reveal();
            for (let i = 0; i < 2; i++) await o.pad.add(`${lin(L9a.P[i], L9a.d[i], 't')} = ${lin(L9b.P[i], L9b.d[i], 's')}`, { tex: true, color: 'blue' });
            await o.pad.add(`\\Rightarrow\\ t = ${texNum(M9.t)},\\ \\ s = ${texNum(M9.s)}`, { tex: true, color: 'blue' });
          },
        },
        {
          say: 'Now the test. The third equation gives zero on the left and one on the right, and zero is not one. No solution: they never meet.',
          do: async (s, o) => {
            await o.pad.add(`${lin(L9a.P[2], L9a.d[2], `(${texNum(M9.t)})`)} = ${texNum(M9.z1)}`, { tex: true });
            await o.pad.add(`${lin(L9b.P[2], L9b.d[2], `(${texNum(M9.s)})`)} = ${texNum(M9.z2)} \\ne ${texNum(M9.z1)}\\ \\ \\col{red}{\\times}`, { tex: true, color: 'yellow' });
          },
        },
        {
          say: 'And the directions, $\\langle 1,1,-2\\rangle${the vector one, one, minus two} and $\\langle 2,1,-2\\rangle${the vector two, one, minus two}, are not multiples of each other. Not parallel and never meeting: the lines are skew. As the picture turns, one passes over the other with a yellow gap between them, which can\'t happen in the plane.',
          do: async (s, o) => {
            await o.pad.add('\\vec v_1 \\ne k\\,\\vec v_2 \\Rightarrow \\text{skew}', { tex: true, color: 'green' });
            await s.all(o.gap.draw({ duration: 900 }), ...o.ends.map((e) => e.draw()));
            await o.sp.orbit(-10, 6000);
          },
        },
      ],
    },

    // 10
    {
      id: 'mistake-one-param',
      title: 'The trap: one parameter for both',
      scene(s) {
        const o = crossingSpace(s, { visible: true });
        [o.c1, o.c2, o.n1, o.n2].forEach((m) => m.show());
        o.m1 = o.c1.marker(0, { color: C.blue, r: 10, visible: false });
        o.m2 = o.c2.marker(0, { color: C.red, r: 10, visible: false });
        o.X = o.sp.point(M8.X, { color: C.green, r: 12, visible: false });
        o.read = s.tex('t = 0', { x: 690, y: 545, size: 34, color: C.yellow, visible: false });
        o.bad = s.tex('\\vec r_1(\\col{yellow}{t}) = \\vec r_2(\\col{yellow}{t})', { ...L, y: 75, size: 38, visible: false });
        o.w = [0, 1].map((i) =>
          s.tex(`${lin(L8a.P[i], L8a.d[i], 't')} = ${lin(L8b.P[i], L8b.d[i], 't')}\\ \\Rightarrow\\ t = ${texNum(ONE_T[i])}`, { ...L, y: 150 + 60 * i, size: 32, visible: false }),
        );
        o.stamp = s.stamp('no intersection!', { x: 240, y: 300, color: 'yellow', size: 30, rotate: -5 });
        o.good = s.tex('\\vec r_1(t) = \\vec r_2(s)', { ...L, y: 400, size: 38, color: C.green, visible: false });
        o.goodRes = s.tex(`t = ${texNum(M8.t)},\\ s = ${texNum(M8.s)}:\\ \\ ${ptex(M8.X)}`, { ...L, y: 470, size: 32, color: C.green, visible: false });
        return o;
      },
      steps: [
        {
          say: 'Here\'s the trap: using the same t for both lines. That asks whether two particles collide, both at the same place at the same time, not whether their paths cross. Watch: the blue one passes the crossing at time two, the red one at time three.',
          do: async (s, o) => {
            await o.bad.write();
            await s.all(...o.w.map((m, i) => m.write({ delay: 400 * i })));
            await s.all(o.m1.draw(), o.m2.draw(), o.read.fadeIn(), o.X.draw());
            await s.clock.tween({
              duration: 4200,
              ease: (k) => k,
              update: (k) => {
                const t = 4 * k;
                o.m1.setT(t);
                o.m2.setT(t);
                o.read.setTex(`t = ${t.toFixed(1)}`);
              },
            });
          },
        },
        {
          say: 'So with one parameter you get t equals four from one equation and five halves from another, and you conclude no intersection. Wrong: with t and s the lines really do meet.',
          do: async (s, o) => {
            await o.stamp.slam();
            await s.strike(o.stamp, { color: 'red' });
            await o.good.write();
            await s.all(o.goodRes.write(), o.read.fadeOut());
            await s.all(o.m1.moveT(M8.t, { duration: 1200 }), o.m2.moveT(M8.s, { duration: 1200 }), o.X.flash({ color: C.green }));
          },
        },
      ],
    },

    // 11
    {
      id: 'try-classify',
      kind: 'try',
      title: 'Your turn',
      say: 'Look at the directions first, then the points.',
      prompt: `The lines $\\vec r_1(t) = ${ptex(L11a.P)} + t${vtex(L11a.d)}$ and $\\vec r_2(s) = ${ptex(L11b.P)} + s${vtex(L11b.d)}$ are:`,
      answer: { type: 'choice', value: CLASS11 },
      choices: [
        { id: 'same', label: 'the same line', why: `$${ptex(L11b.P)} - ${ptex(L11a.P)} = ${vtex(OFF11)}$ is not a multiple of the direction, so the second line's point isn't on the first.` },
        { id: 'parallel', label: 'parallel (and different)', why: 'Right: the directions are equal, and the second line\'s point is not on the first line.' },
        { id: 'intersect', label: 'intersecting', why: 'Lines with the same direction can only meet if they are the same line, and these are not.' },
        { id: 'skew', label: 'skew', why: 'Skew lines have non-parallel directions; these directions are equal.' },
      ],
      hint: 'Compare the direction vectors. If they are parallel, is a point of one line on the other?',
      solution: [
        `Both directions are $${vtex(L11a.d)}$: the lines are parallel or the same.`,
        `To be the same line, the vector between their points would have to be a multiple of the direction. It is $${vtex(OFF11)}$, and no multiple of $${vtex(L11a.d)}$ has a $0$ in the middle and a $1$ first. So the lines are **parallel** and different.`,
      ],
    },

    // 12
    {
      id: 'wo-intersect',
      kind: 'workout',
      title: 'Work it out',
      say: 'A full intersection problem. Two parameters, solve two equations, test the third.',
      ...WO,
      generate(rand) {
        const [L1, L2] = drawLines(rand);
        return intersectItem(L1, L2);
      },
    },

    // 13
    {
      id: 'cp-skew',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: what are skew lines, and how do you show two lines are skew?',
      prompt: 'What does it mean for two lines in $\\mathbb{R}^3$ to be skew, and how do you show it?',
      points: [
        'Skew lines are not parallel and do not intersect (only possible in three dimensions).',
        'Check that the direction vectors are not multiples of each other.',
        'Set $\\vec r_1(t) = \\vec r_2(s)$ with two different parameters.',
        'Solve two of the three equations for $t$ and $s$; the third fails, so the system has no solution.',
      ],
    },

    // 14
    {
      id: 'summary-vectors',
      title: 'What you have now',
      scene(s) {
        const mk = (x, range) => s.space3d({ x, y: 260, size: 240, range, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const a = mk(185, [[-2.5, 3.5], [-1.5, 3.5], [0, 3.5]]);
        const pq = a.vector(PQ, { tail: P1, color: C.blue, visible: false });
        const ab = [P1, Q1].map((p) => a.point(p, { color: C.ink, r: 7, visible: false }));
        const b = mk(480, [[-3, 4.5], [-3, 6.5], [-3, 8.5]]);
        const ln = b.curve((t) => at(LINE6, t), { t: [-1, 1.08], color: C.blue, width: 4, visible: false });
        const mk2 = ln.marker(0, { color: C.yellow, r: 9, visible: false });
        const c = mk(775, [[-1, 11.5], [-4.5, 2.5], [-4.5, 8.5]]);
        const k1 = c.curve((t) => at(L8a, t), { t: [0, 4], color: C.blue, width: 4, visible: false });
        const k2 = c.curve((u) => at(L8b, u), { t: [0, 5], color: C.red, width: 4, visible: false });
        const X = c.point(M8.X, { color: C.green, r: 9, visible: false });
        const caps = ['\\overrightarrow{PQ} = Q - P', '\\vec r(t) = P + t\\vec v', '\\vec r_1(t) = \\vec r_2(s)'].map((t, i) => s.tex(t, { x: [185, 480, 775][i], y: 470, size: 32, visible: false }));
        const next = s.text('Next: the dot product measures angles', { x: 480, y: 540, size: 30, color: C.muted, visible: false });
        return { a, pq, ab, b, ln, mk2, c, k1, k2, X, caps, next };
      },
      steps: [
        {
          say: 'A vector from P to Q is Q minus P; its length comes from the distance formula, and dividing by the length gives a unit vector.',
          do: async (s, o) => {
            await s.all(o.a.draw(), ...o.ab.map((p) => p.draw()), o.caps[0].write());
            await o.pq.grow();
          },
        },
        {
          say: 'A line is a point plus t times a direction.',
          do: async (s, o) => {
            await s.all(o.b.draw(), o.caps[1].write());
            await o.ln.draw({ duration: 1000 });
            await o.mk2.draw();
            await o.mk2.moveT(T6, { duration: 1200 });
          },
        },
        {
          say: 'And to intersect two lines, use two parameters and test the third equation. Next: the dot product, which measures angles.',
          do: async (s, o) => {
            await s.all(o.c.draw(), o.caps[2].write());
            await s.all(o.k1.draw({ duration: 1000 }), o.k2.draw({ duration: 1000 }));
            await s.all(o.X.draw(), o.next.fadeIn());
            await s.all(o.a.orbit(-40, 4000), o.c.orbit(-40, 4000));
          },
        },
      ],
    },
  ],
};
