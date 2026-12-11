/**
 * Lecture 6 · Dot products, angles, and projections (Workbook 1.5). Design: calc3/PLAN.md § 6.
 * Every dot product, length, angle, projection and matrix entry below is computed with core/calc.js vector helpers
 * and checked against PLAN's numbers when the module loads; stage TeX and answer keys come from the same data.
 */
import { C } from '../../lectern/src/core/stage.js';
import { add, dot, norm, scale, sub, unit, texNum } from '../../lectern/src/core/calc.js';

// ---------------------------------------------------------------- helpers

function assert(ok, what) {
  if (!ok) throw new Error(`dot-product.js: ${what}`);
}
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const same = (u, v) => u.length === v.length && u.every((x, i) => near(x, v[i]));
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
function ratText(x) {
  for (let q = 1; q <= 64; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-9 * Math.max(1, Math.abs(x))) return q === 1 ? String(p) : `${p}/${q}`;
  }
  throw new Error(`dot-product.js: ${x} is not a simple fraction`);
}
const vtex = (v) => `\\langle ${v.map(texNum).join(', ')} \\rangle`;
/** (a)(b), every factor parenthesized: '(1)(-2)'. */
const prod = (a, b) => `(${a})(${b})`;
/** The projection beats' camera: looking nearly along −A×B at the plane of A and B, so proj and orth separate. */
const PROJ_CAM = [130, 20];
const dotTex = (u, v) => u.map((x, i) => prod(x, v[i])).join(' + ');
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
/** p / √n in TeX, simplified (p integer, n positive integer). */
function overRoot(p, n) {
  const [k, m] = sqrtParts(n);
  if (m === 1) return texNum(p / k);
  const g = gcd(p, k);
  const [pp, kk] = [p / g, k / g];
  const sign = pp < 0 ? '-' : '';
  return `${sign}\\frac{${Math.abs(pp)}}{${kk === 1 ? '' : kk}\\sqrt{${m}}}`;
}
const deg = (rad) => (rad * 180) / Math.PI;
/** Exact angles whose cosine is ±1/2, ±√2/2, ±√3/2 (TeX), else null. */
function niceAngle(c) {
  const table = [[1 / 2, '\\frac{\\pi}{3}'], [Math.SQRT1_2, '\\frac{\\pi}{4}'], [Math.sqrt(3) / 2, '\\frac{\\pi}{6}'], [-1 / 2, '\\frac{2\\pi}{3}'], [-Math.SQRT1_2, '\\frac{3\\pi}{4}'], [-Math.sqrt(3) / 2, '\\frac{5\\pi}{6}']];
  return table.find(([v]) => near(v, c))?.[1] ?? null;
}
const matMul = (X, Y) => X.map((row) => Y[0].map((_, j) => dot(row, Y.map((r) => r[j]))));
const col = (Y, j) => Y.map((r) => r[j]);
const bmat = (M) => `\\begin{bmatrix} ${M.map((r) => r.join(' & ')).join(' \\\\ ')} \\end{bmatrix}`;
const dfrac = (t) => t.replaceAll('\\frac', '\\dfrac');

const CAM = [-35, 20];
/** Beats 2 and 15: looking nearly straight down A×B, so the angle between A and B shows at its true size. */
const ANGLE_CAM = [115, 40];
const L = { x: 50, anchor: [0, 0.5] };

// ---------------------------------------------------------------- data

/** Beats 1, 2: the pair A, B. */
const A1 = [1, 4, 2];
const B1 = [-2, 3, 1];
const D1 = dot(A1, B1);
const PRODS1 = A1.map((a, i) => a * B1[i]);
const NA1 = dot(A1, A1);
const NB1 = dot(B1, B1);
assert(D1 === 12 && same(PRODS1, [-2, 12, 2]) && NA1 === 21 && NB1 === 14, 'beat 1 dot product');
const COS1 = D1 / Math.sqrt(NA1 * NB1);
const TH1 = Math.acos(COS1);
assert(rootTex(NA1 * NB1) === '7\\sqrt{6}' && near(Number(deg(TH1).toFixed(1)), 45.6), 'beat 2 angle');
/** B swings in the plane of A and B: B(φ) = |B|(cos φ Â + sin φ Ê). */
const AH = unit(A1);
const EH = unit(sub(B1, scale(dot(B1, AH), AH)));
const bAt = (phi) => scale(norm(B1), add(scale(Math.cos(phi), AH), scale(Math.sin(phi), EH)));
assert(same(bAt(TH1), B1), 'swing passes through B');
const arcAt = (phi, r = 1.1, n = 40) => Array.from({ length: n + 1 }, (_, i) => scale(r, add(scale(Math.cos((phi * i) / n), AH), scale(Math.sin((phi * i) / n), EH))));
const SWING = [TH1, Math.PI / 2, (5 * Math.PI) / 6, TH1];

/** Beat 3: an exact angle. */
const U3 = [1, 1, 0];
const W3 = [0, 1, 1];
const D3 = dot(U3, W3);
const COS3 = D3 / (norm(U3) * norm(W3));
assert(D3 === 1 && near(COS3, 1 / 2) && niceAngle(COS3) === '\\frac{\\pi}{3}' && near(deg(Math.acos(COS3)), 60), 'beat 3 angle');

/** Beat 4: orthogonality. */
const O4 = [1, 2, 3];
const O4B = [1, 2];
const A4 = -(O4[0] * O4B[0] + O4[1] * O4B[1]) / O4[2];
assert(near(dot(O4, [...O4B, A4]), 0) && near(A4, -5 / 3), 'try-orthogonal');

/** Beat 5: the 2D picture. */
const A5 = [1, 0];
const B5 = [2, 3];
const B5neg = [-1.2, 3];
const proj2 = (a, b) => scale(dot(a, b) / dot(a, a), a);
const P5 = proj2(A5, B5);
const O5 = sub(B5, P5);
assert(same(P5, [2, 0]) && near(dot(O5, A5), 0), 'beat 5 shadow');

/** Beats 6, 8: projection in space. */
const A6 = [-2, 2, 1];
const B6 = [3, 1, 7];
const D6 = dot(A6, B6);
const NA6 = dot(A6, A6);
const NB6 = dot(B6, B6);
const COMP6 = D6 / Math.sqrt(NA6);
const P6 = scale(D6 / NA6, A6);
const O6 = sub(B6, P6);
assert(D6 === 3 && NA6 === 9 && near(COMP6, 1) && same(P6, scale(1 / 3, A6)) && same(O6, [11 / 3, 1 / 3, 20 / 3]) && near(dot(O6, A6), 0), 'beat 6 projection');
/** orth · A over the common denominator 3: −22 + 2 + 20. */
const ORTH_NUM6 = O6.map((x, i) => Math.round(3 * x * A6[i]));
assert(same(ORTH_NUM6, O6.map((x, i) => 3 * x * A6[i])) && ORTH_NUM6.reduce((a, b) => a + b) === 0, 'beat 6 check');
const Q8 = scale(D6 / NB6, B6); // proj_B A
const WRONG8 = scale(D6 / Math.sqrt(NA6), A6); // divided by |A| once
assert(NB6 === 59 && same(WRONG8, A6) && near(norm(WRONG8), 3) && near(norm(P6), 1), 'beat 8 traps');

/** Beat 7 (blanks). */
const A7 = [2, -1, 5];
const B7 = [-1, 2, 1];
const D7 = dot(A7, B7);
const NA7 = dot(A7, A7);
const P7 = scale(D7 / NA7, A7);
assert(D7 === 1 && NA7 === 30 && same(P7, [1 / 15, -1 / 30, 1 / 6]), 'fill-proj');

/** Beat 10: work. */
const F10 = [2, 1, 3];
const D10 = [4, 2, 1];
const W10 = dot(F10, D10);
const PF10 = scale(W10 / dot(D10, D10), D10);
assert(W10 === 13, 'work 13');

/** Beat 11: a matrix product. */
const M11 = [[1, 2, 0], [0, -1, 3]];
const N11 = [[0, -2], [3, -1], [1, 0]];
const R11 = matMul(M11, N11);
assert(JSON.stringify(R11) === JSON.stringify([[6, -4], [0, 1]]), 'matrix product');

/** Beat 12 (blanks). */
const M12 = [[1, 4], [2, -3]];
const N12 = [[3, 2], [1, -1]];
const R12 = matMul(M12, N12);
assert(JSON.stringify(R12) === JSON.stringify([[7, -2], [3, 7]]), 'fill-matmul');

// ---------------------------------------------------------------- workout: angle and projection

function angleItem(v, w) {
  const d = dot(v, w);
  const nv = dot(v, v);
  const nw = dot(w, w);
  const c = d / Math.sqrt(nv * nw);
  const nice = niceAngle(c);
  const P = scale(d / nw, w);
  const rest = sub(v, P);
  assert(near(dot(rest, w), 0), 'orth part is perpendicular');
  const angle = nice ? `\\theta = ${nice}` : `\\theta = \\arccos\\left(${overRoot(d, nv * nw)}\\right) \\approx ${deg(Math.acos(c)).toFixed(1)}^\\circ`;
  return {
    prompt: `Let $\\vec v = ${vtex(v)}$ and $\\vec w = ${vtex(w)}$. Find the angle between them, then enter $\\operatorname{proj}_{\\vec w}\\vec v$ (fractions are fine).`,
    answer: { type: 'vector', value: P.map(ratText) },
    hints: [
      'The angle: $\\cos\\theta = \\dfrac{\\vec v\\cdot\\vec w}{|\\vec v|\\,|\\vec w|}$.',
      'The projection onto $\\vec w$ scales $\\vec w$: $\\operatorname{proj}_{\\vec w}\\vec v = \\dfrac{\\vec v\\cdot\\vec w}{|\\vec w|^2}\\,\\vec w$. Divide by the length **squared**.',
    ],
    solution: [
      `$\\vec v\\cdot\\vec w = ${dotTex(v, w)} = ${d}$, $|\\vec v| = \\sqrt{${nv}}$, $|\\vec w| = \\sqrt{${nw}}$.`,
      `$\\cos\\theta = \\dfrac{${d}}{\\sqrt{${nv}}\\sqrt{${nw}}} = ${overRoot(d, nv * nw)}$, so $${angle}$.`,
      `$\\operatorname{proj}_{\\vec w}\\vec v = \\dfrac{${d}}{${nw}}${vtex(w)} = ${vtex(P)}$.`,
      `Check: $\\vec v - \\operatorname{proj}_{\\vec w}\\vec v = ${vtex(rest)}$, and its dot product with $\\vec w$ is $0$: it is perpendicular to $\\vec w$, as the leftover part must be.`,
    ],
  };
}
const WO = angleItem([1, 0, 1], [1, 1, 0]);
assert(WO.answer.value.join() === '1/2,1/2,0' && WO.solution[1].includes('\\frac{\\pi}{3}'), 'workout is PLAN\'s');

function drawPair(rand) {
  for (;;) {
    const v = [0, 1, 2].map(() => rand.int(-2, 2));
    const w = [0, 1, 2].map(() => rand.int(-2, 2));
    if (!dot(v, v) || !dot(w, w) || !dot(v, w)) continue;
    const c = dot(v, w) / Math.sqrt(dot(v, v) * dot(w, w));
    if (near(Math.abs(c), 1)) continue; // parallel: no angle to find
    return [v, w];
  }
}

// ---------------------------------------------------------------- scene helpers

/** Beat 2's space with A, B, the arc and its label. */
function angleSpace(s, opts = {}) {
  const sp = s.space3d({ x: 690, y: 300, size: 420, range: 4.2, yaw: ANGLE_CAM[0], pitch: ANGLE_CAM[1], visible: false, ...opts });
  const A = sp.vector(A1, { color: C.blue, label: '\\vec A', visible: false });
  const B = sp.vector(B1, { color: C.red, label: '\\vec B', visible: false });
  const arc = sp.path(arcAt(TH1), { color: C.yellow, width: 4, visible: false });
  const th = sp.label3d(arcAt(TH1 / 2, 1.5, 1)[1], '\\theta', { color: C.yellow, size: 34, backing: true, visible: false });
  return { sp, A, B, arc, th };
}
/** Beat 6's space. */
function projSpace(s, opts = {}) {
  const sp = s.space3d({ x: 715, y: 290, size: 380, range: [[-2.5, 4], [-1, 3], [0, 7.5]], floor: true, yaw: CAM[0], pitch: CAM[1], visible: false, ...opts });
  const A = sp.vector(A6, { color: C.blue, label: '\\vec A', visible: false });
  const B = sp.vector(B6, { color: C.red, label: '\\vec B', visible: false });
  const line = sp.line([0, 0, 0], A6, { color: C.blue, width: 2, dash: true, visible: false });
  const P = sp.vector(P6, { color: C.green, width: 7, visible: false });
  const O = sp.vector(O6, { tail: P6, color: C.purple, visible: false });
  O.tag = sp.label3d(add(P6, scale(0.3, O6)), '\\operatorname{orth}', { color: C.purple, size: 30, anchor: 'left', backing: true, visible: false });
  const ra = sp.rightAngle(P6, scale(-1, A6), O6, { size: 0.35, color: C.ink, visible: false });
  return { sp, A, B, line, P, O, ra };
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'dot-product',
  title: 'Dot products, angles, and projections',
  goals: [
    'Compute $\\vec A\\cdot\\vec B$ and use $\\vec A\\cdot\\vec B = |\\vec A|\\,|\\vec B|\\cos\\theta$ to find angles and test orthogonality',
    'Compute $\\operatorname{comp}_{\\vec A}\\vec B$, $\\operatorname{proj}_{\\vec A}\\vec B$ and $\\operatorname{orth}_{\\vec A}\\vec B$',
    'Multiply matrices: each entry is a row dotted with a column',
  ],
  beats: [
    // 1
    {
      id: 'dot-def',
      title: 'Multiply matching parts, add',
      scene(s) {
        const X = [330, 470, 610];
        const lab = (t, y) => s.tex(t, { x: 120, y, size: 44, visible: false });
        const nameA = lab('\\vec A', 100);
        const nameB = lab('\\vec B', 180);
        const a = A1.map((v, i) => s.tex(String(v), { x: X[i], y: 100, size: 44, color: C.blue, visible: false }));
        const b = B1.map((v, i) => s.tex(String(v), { x: X[i], y: 180, size: 44, color: C.red, visible: false }));
        const p = PRODS1.map((v, i) => s.tex(String(v), { x: X[i], y: 275, size: 44, color: C.yellow, visible: false }));
        const plus = [400, 540].map((x) => s.tex('+', { x, y: 275, size: 44, visible: false }));
        const bar = s.line(250, 228, 680, 228, { color: C.muted, width: 2, visible: false });
        const sum = s.tex(`= \\col{green}{${D1}}`, { x: 740, y: 275, size: 48, visible: false });
        const hero = s.tex(`\\vec A\\cdot\\vec B = ${dotTex(A1, B1)} = ${D1}`, { x: 480, y: 345, size: 36, visible: false });
        const self = s.tex(`\\vec A\\cdot\\vec A = ${A1.map((x) => `${x}^2`).join(' + ')} = ${NA1} = |\\vec A|^2`, { x: 480, y: 345, size: 36, visible: false });
        const card = s.defCard({
          kind: 'note',
          title: 'Properties',
          x: 480,
          y: 462,
          width: 820,
          tex: '\\vec A\\cdot\\vec B = \\vec B\\cdot\\vec A \\qquad \\vec A\\cdot(\\vec B + \\vec C) = \\vec A\\cdot\\vec B + \\vec A\\cdot\\vec C',
          visible: false,
        });
        return { nameA, nameB, a, b, p, plus, bar, sum, hero, self, card };
      },
      steps: [
        {
          say: 'To dot two vectors, multiply matching components and add. One times minus two, four times three, two times one. One number comes out: twelve.',
          do: async (s, o) => {
            await s.all(o.nameA.fadeIn(), o.nameB.fadeIn(), ...o.a.map((m) => m.fadeIn()), ...o.b.map((m) => m.fadeIn({ delay: 200 })));
            await o.bar.draw({ duration: 400 });
            for (let i = 0; i < 3; i++) {
              await s.all(o.a[i].indicate(), o.b[i].indicate());
              await s.all(o.p[i].fadeIn(), i > 0 ? o.plus[i - 1].fadeIn() : null);
            }
            await o.sum.write();
            await o.hero.write();
          },
        },
        {
          say: 'The result is a number, not a vector. A vector dotted with itself is its length squared, here twenty-one, and the dot product commutes and distributes like ordinary multiplication.',
          do: async (s, o) => {
            await o.hero.fadeOut();
            await o.self.write();
            await o.card.reveal();
          },
        },
      ],
    },

    // 2
    {
      id: 'angle',
      title: 'The dot product knows the angle',
      scene(s) {
        const o = angleSpace(s);
        o.card = s.defCard({ kind: 'theorem', title: 'The angle formula', x: 250, y: 110, width: 420, body: '$\\vec A\\cdot\\vec B = |\\vec A|\\,|\\vec B|\\cos\\theta$', visible: false });
        o.read = s.tex(`\\vec A\\cdot\\vec B = ${D1}`, { ...L, y: 240, size: 38, color: C.green, visible: false });
        o.mood = s.text('acute', { ...L, y: 300, size: 32, color: C.green, visible: false });
        o.cos = s.tex(`\\cos\\theta = \\frac{${D1}}{\\sqrt{${NA1}}\\sqrt{${NB1}}} = ${overRoot(D1, NA1 * NB1)}`, { ...L, y: 400, size: 36, visible: false });
        o.deg = s.tex(`\\theta \\approx ${deg(TH1).toFixed(1)}^\\circ`, { ...L, y: 490, size: 38, color: C.green, visible: false });
        return o;
      },
      steps: [
        {
          say: 'Here are the two vectors from one tail, with the angle theta between them. The law of cosines turns into this formula: A dot B equals the two lengths times the cosine of theta.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.card.reveal());
            await s.all(o.A.grow(), o.B.grow({ delay: 250 }));
            await s.all(o.arc.draw(), o.th.fadeIn({ shift: [0, 0] }), o.read.write());
          },
        },
        {
          say: 'Lengths are positive, so the sign comes from the cosine. Swing B: the dot product is positive while the angle is acute, zero when it is a right angle, and negative once it is obtuse.',
          do: async (s, o) => {
            await o.mood.fadeIn();
            const swing = (p0, p1, ms) =>
              s.clock.tween({
                duration: ms,
                update: (k) => {
                  const phi = p0 + (p1 - p0) * k;
                  const val = Math.sqrt(NA1 * NB1) * Math.cos(phi);
                  o.B.setCoords(bAt(phi));
                  o.arc.setPoints(arcAt(phi));
                  o.th.coords = arcAt(phi / 2, 1.5, 1)[1];
                  o.th.redraw();
                  const sign = Math.abs(val) < 0.05 ? 0 : Math.sign(val);
                  const colr = sign > 0 ? 'green' : sign < 0 ? 'red' : 'yellow';
                  o.read.setTex(`\\vec A\\cdot\\vec B = \\col{${colr}}{${sign === 0 ? '0' : val.toFixed(1)}}`);
                  o.mood.setText(sign > 0 ? 'acute' : sign < 0 ? 'obtuse' : 'perpendicular');
                },
              });
            await swing(SWING[0], SWING[1], 1600);
            await s.wait(700);
            await swing(SWING[1], SWING[2], 1600);
            await s.wait(500);
            await swing(SWING[2], SWING[3], 1800);
            o.read.setTex(`\\vec A\\cdot\\vec B = \\col{green}{${D1}}`);
          },
        },
        {
          say: 'For our pair, the cosine of theta is twelve over root twenty-one root fourteen, which is twelve over seven root six. That makes theta about forty-six degrees.',
          do: async (s, o) => {
            await s.all(o.mood.fadeOut(), o.cos.write());
            await s.all(o.deg.write(), o.arc.indicate());
            await o.sp.orbit(20, 4000);
          },
        },
      ],
    },

    // 3
    {
      id: 'clean-angle',
      title: 'An exact angle',
      scene(s) {
        // Looking down u×w = ⟨1, −1, 1⟩, so the 60° angle shows at its true size.
        const sp = s.space3d({ x: 670, y: 300, size: 400, range: 1.6, yaw: 35, pitch: 30, visible: false });
        const u = sp.vector(U3, { color: C.blue, label: '\\vec u', visible: false });
        const w = sp.vector(W3, { color: C.red, label: '\\vec w', visible: false });
        const arc = sp.angleArc(U3, W3, { r: 0.6, label: `${Math.round(deg(Math.acos(COS3)))}^\\circ`, color: C.green, size: 34, visible: false });
        const rows = [
          `\\vec u = ${vtex(U3)},\\ \\ \\vec w = ${vtex(W3)}`,
          `\\vec u\\cdot\\vec w = ${D3},\\ \\ |\\vec u| = |\\vec w| = ${rootTex(dot(U3, U3))}`,
          `\\cos\\theta = \\frac{${D3}}{${rootTex(dot(U3, U3))}\\cdot${rootTex(dot(W3, W3))}} = ${texNum(COS3)}`,
          `\\theta = \\col{green}{${niceAngle(COS3)}}`,
        ].map((t, i) => s.tex(t, { ...L, y: [100, 190, 300, 420][i], size: 36, visible: false }));
        return { sp, u, w, arc, rows };
      },
      steps: [
        {
          say: 'Now a pair with a clean answer: the vectors one, one, zero and zero, one, one. Their dot product is one, and each has length root two.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await s.all(o.u.grow(), o.w.grow({ delay: 250 }));
            await o.rows[1].write();
          },
        },
        {
          say: 'So the cosine is one over root two times root two: one half. The angle is pi over three, sixty degrees.',
          do: async (s, o) => {
            await o.rows[2].write();
            await s.all(o.arc.draw(), o.rows[3].write());
            await o.sp.orbit(20, 3000);
          },
        },
      ],
    },

    // 4
    {
      id: 'try-orthogonal',
      kind: 'try',
      title: 'Your turn',
      say: 'Perpendicular means the dot product is zero. Find the missing entry.',
      prompt: `For which value of $a$ are $${vtex(O4)}$ and $\\langle ${O4B.join(', ')}, a \\rangle$ orthogonal?`,
      answer: { type: 'number', value: ratText(A4) },
      hint: 'Set the dot product equal to zero and solve for $a$.',
      solution: [
        `Orthogonal means the dot product is $0$: $${O4[0]}\\cdot${O4B[0]} + ${O4[1]}\\cdot${O4B[1]} + ${O4[2]}a = ${O4[0] * O4B[0] + O4[1] * O4B[1]} + ${O4[2]}a = 0$.`,
        `So $a = ${texNum(A4)}$. Check: $${O4[0] * O4B[0] + O4[1] * O4B[1]} + ${O4[2]}\\left(${texNum(A4)}\\right) = 0$.`,
      ],
    },

    // 5
    {
      id: 'projection',
      title: 'How much of B points along A?',
      scene(s) {
        const p = s.plane({ x: 735, y: 300, width: 370, range: [-1.7, 3.3, -1, 4], labels: false, names: ['x', 'y'], visible: false });
        const q = (pt) => p.toStage(pt);
        // Rays skip x = 2, where the dashed drop from B's tip will fall, and stay clear of B's label.
        const rays = [-1.2, -0.4, 0.4, 1.2, 2.8].map((x) => {
          const [x1, y1] = q([x, 3.9]);
          const [, y2] = q([x, 0]);
          return s.line(x1, y1, x1, y2, { color: C.yellow, width: 2, dash: '4 8', opacity: 0.55, visible: false });
        });
        const A = p.vector(A5, { color: C.blue, visible: false });
        // A's label sits under its shaft: at the tip it would land on the green projection, which runs past A.
        A.tag = p.label(scale(0.5, A5), '\\vec A', { color: C.blue, size: 36, anchor: 'below', visible: false });
        const B = p.vector(B5, { color: C.red, label: '\\vec B', visible: false });
        const [bx, by] = q(B5);
        const [sx, sy] = q(P5);
        const drop = s.line(bx, by, sx, sy, { color: C.ink, width: 2.5, dash: true, visible: false });
        const k = 0.22;
        const [c1x, c1y] = q([P5[0] - k, 0]);
        const [c2x, c2y] = q([P5[0] - k, k]);
        const [c3x, c3y] = q([P5[0], k]);
        const mark = s.path(`M ${c1x} ${c1y} L ${c2x} ${c2y} L ${c3x} ${c3y}`, { color: C.ink, width: 2.5, visible: false });
        const P = p.vector(P5, { color: C.green, width: 7, visible: false });
        P.tag = p.label([1.4, 0], '\\operatorname{proj}', { color: C.green, size: 30, anchor: 'below', visible: false });
        const O = p.vector(O5, { tail: P5, color: C.purple, visible: false });
        O.tag = p.label(add(P5, scale(0.5, O5)), '\\operatorname{orth}', { color: C.purple, size: 30, anchor: 'right', visible: false });
        const card = s.defCard({
          kind: 'definition',
          title: 'Projections',
          x: 277,
          y: 300,
          width: 470,
          tex: '\\begin{aligned} \\operatorname{comp}_{\\vec A}\\vec B &= \\frac{\\vec A\\cdot\\vec B}{|\\vec A|} \\\\[4pt] \\operatorname{proj}_{\\vec A}\\vec B &= \\frac{\\vec A\\cdot\\vec B}{|\\vec A|^2}\\,\\vec A \\\\[4pt] \\part{orth}{\\operatorname{orth}_{\\vec A}\\vec B} &= \\vec B - \\operatorname{proj}_{\\vec A}\\vec B \\end{aligned}',
          visible: false,
        });
        return { p, rays, A, B, drop, mark, P, O, card, q };
      },
      steps: [
        {
          say: 'How much of B points along A? Shine a light straight down onto the line of A, and drop a perpendicular from the tip of B. The shadow of B on that line is the projection.',
          do: async (s, o) => {
            await s.all(o.p.fadeIn({ shift: [0, 0] }), o.p.draw());
            await s.all(o.A.grow(), o.A.tag.fadeIn({ shift: [0, 0], delay: 300 }), o.B.grow({ delay: 250 }));
            await s.stagger(o.rays.map((r) => () => r.fadeIn({ shift: [0, 0] })), 120);
            await o.drop.draw({ duration: 700 });
            await s.all(o.mark.fadeIn({ shift: [0, 0] }), o.P.grow({ duration: 1000 }), o.P.tag.fadeIn({ shift: [0, 0], delay: 700 }));
          },
        },
        {
          say: 'The component is the signed length of that shadow; the projection is the shadow as a vector. If B leaned back past a right angle, the shadow would point backwards and the component would be negative.',
          do: async (s, o) => {
            await s.all(...o.rays.map((r) => r.fadeOut()), o.card.reveal());
            const [bx, by] = o.q(B5neg);
            const [sx, sy] = o.q([B5neg[0], 0]);
            await s.all(o.mark.fadeOut({ duration: 200 }), o.P.tag.fadeOut({ duration: 200 }));
            await s.all(o.B.moveTo(B5neg, { duration: 1300 }), o.P.moveTo([B5neg[0], 0], { duration: 1300 }), o.drop.setEnds(bx, by, sx, sy, { duration: 1300 }));
            await s.wait(700);
            const [ax, ay] = o.q(B5);
            const [tx, ty] = o.q(P5);
            await s.all(o.B.moveTo(B5, { duration: 1300 }), o.P.moveTo(P5, { duration: 1300 }), o.drop.setEnds(ax, ay, tx, ty, { duration: 1300 }));
            await s.all(o.mark.fadeIn({ shift: [0, 0] }), o.P.tag.fadeIn({ shift: [0, 0] }));
          },
        },
        {
          say: 'What is left over, B minus its projection, is perpendicular to A. So B splits into a part along A plus a part across it.',
          do: async (s, o) => {
            await o.drop.fadeOut();
            await s.all(o.O.grow({ duration: 1000 }), o.O.tag.fadeIn({ shift: [0, 0], delay: 600 }));
            await s.ring([o.card, 'orth'], { color: 'purple' });
          },
        },
      ],
    },

    // 6
    {
      id: 'projection-3d',
      title: 'A projection in space',
      scene(s) {
        const o = projSpace(s);
        const uni = (v) => `⟨${v.map((x) => String(x).replace('-', '−')).join(', ')}⟩`;
        o.pad = s.scratch({ x: 40, y: 40, w: 460, h: 520, title: `A = ${uni(A6)},  B = ${uni(B6)}`, visible: false });
        return o;
      },
      steps: [
        {
          say: 'Now in space. The dot product of A and B is three, and the length of A squared is nine.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.pad.reveal());
            await s.all(o.A.grow(), o.B.grow({ delay: 250 }), o.line.fadeIn({ shift: [0, 0], delay: 600 }));
            await o.pad.add(`\\vec A\\cdot\\vec B = ${A6.map((x, i) => x * B6[i]).join(' + ').replaceAll('+ -', '- ')} = ${D6}`, { tex: true, color: 'blue' });
            await o.pad.add(`|\\vec A|^2 = ${NA6},\\ \\ \\operatorname{comp}_{\\vec A}\\vec B = ${texNum(COMP6)}`, { tex: true, color: 'blue' });
          },
        },
        {
          say: 'So the projection is three ninths of A: one third of A, a short arrow along A.',
          do: async (s, o) => {
            await o.pad.add(dfrac(`\\operatorname{proj} = \\frac{${D6}}{${NA6}}\\vec A = ${vtex(P6)}`), { tex: true, color: 'green' });
            await o.sp.rotate(...PROJ_CAM, { duration: 1400 });
            await o.P.grow({ duration: 1000 });
          },
        },
        {
          say: 'Subtract to get the orthogonal part, and check it: its dot product with A is zero. B is the projection plus the orthogonal part, meeting at a right angle.',
          do: async (s, o) => {
            await o.pad.add(dfrac(`\\operatorname{orth} = \\vec B - \\operatorname{proj} = ${vtex(O6)}`), { tex: true });
            await s.all(o.O.grow({ duration: 1000 }), o.O.tag.fadeIn({ shift: [0, 0], delay: 600 }));
            await s.all(o.ra.fadeIn({ shift: [0, 0] }), o.pad.add(`\\operatorname{orth}\\cdot\\vec A = \\dfrac{${ORTH_NUM6.join(' + ').replaceAll('+ -', '- ')}}{3} = 0\\ \\col{green}{\\checkmark}`, { tex: true, color: 'green' }));
            await o.sp.orbit(-20, 3500);
          },
        },
      ],
    },

    // 7
    {
      id: 'fill-proj',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Dot product first, then the projection. Remember the square.',
      prompt: `For $\\vec A = ${vtex(A7)}$ and $\\vec B = ${vtex(B7)}$, compute the dot product and the projection of $\\vec B$ onto $\\vec A$ (fractions like \`1/2\` are fine).`,
      lines: [
        [{ tex: '\\vec A\\cdot\\vec B = \\blank{d}', blanks: { d: { answer: { type: 'number', value: String(D7) }, hint: 'Multiply matching components and add.' } } }],
        [
          {
            tex: '\\operatorname{proj}_{\\vec A}\\vec B = \\left\\langle \\blank{p1}, \\blank{p2}, \\blank{p3} \\right\\rangle',
            blanks: Object.fromEntries(P7.map((x, i) => [`p${i + 1}`, { answer: { type: 'number', value: ratText(x) }, hint: `$\\frac{\\vec A\\cdot\\vec B}{|\\vec A|^2}$ times component ${i + 1} of $\\vec A$; here $|\\vec A|^2 = ${NA7}$.` }])),
          },
        ],
      ],
      solution: [
        `$\\vec A\\cdot\\vec B = ${dotTex(A7, B7)} = ${D7}$.`,
        `$|\\vec A|^2 = ${A7.map((x) => x * x).join(' + ')} = ${NA7}$, so $\\operatorname{proj}_{\\vec A}\\vec B = \\frac{${D7}}{${NA7}}${vtex(A7)} = ${vtex(P7)}$.`,
      ],
    },

    // 8
    {
      id: 'mistake-proj',
      title: 'The traps: order and the square',
      scene(s) {
        const o = projSpace(s, { visible: true, yaw: PROJ_CAM[0] - 20, pitch: PROJ_CAM[1] });
        [o.A, o.B, o.line, o.P].forEach((m) => m.show());
        o.Plab = o.sp.label3d(scale(1.7, P6), '\\operatorname{proj}_{\\vec A}\\vec B', { color: C.green, size: 30, anchor: 'below left', backing: true, visible: false });
        o.Q = o.sp.vector(Q8, { color: C.yellow, width: 8, visible: false });
        o.Qdot = o.sp.point(Q8, { color: C.yellow, r: 8, visible: false });
        o.Qlab = o.sp.label3d(scale(0.18, B6), '\\operatorname{proj}_{\\vec B}\\vec A', { color: C.yellow, size: 30, anchor: 'right', backing: true, visible: false });
        o.W = o.sp.vector(WRONG8, { color: C.yellow, width: 8, visible: false });
        o.rows = [
          `\\operatorname{proj}_{\\vec A}\\vec B = \\frac{${D6}}{${NA6}}\\vec A = \\col{green}{${vtex(P6)}}`,
          `\\operatorname{proj}_{\\vec B}\\vec A = \\frac{${D6}}{${NB6}}\\vec B = \\col{yellow}{${vtex(Q8)}}`,
          `\\frac{\\vec A\\cdot\\vec B}{|\\vec A|}\\,\\vec A = \\frac{${D6}}{${rootTex(NA6)}}\\vec A = \\vec A`,
          `\\text{length } |\\vec A| = ${texNum(norm(WRONG8))},\\ \\text{not } ${texNum(norm(P6))}`,
        ].map((t, i) => s.tex(t, { ...L, y: [90, 190, 330, 420][i], size: 30, visible: false }));
        return o;
      },
      steps: [
        {
          say: 'Here\'s the first trap: order. Projecting A onto B lands on the line of B, so it is a different arrow: a tiny arrow, three fifty-ninths of B, not a third of A.',
          do: async (s, o) => {
            await s.all(o.rows[0].write(), o.Plab.fadeIn({ shift: [0, 0] }));
            await o.rows[1].write();
            await s.all(o.Q.grow(), o.Qdot.fadeIn(), o.Qlab.fadeIn({ shift: [0, 0], delay: 500 }));
            await o.Qdot.indicate();
          },
        },
        {
          say: 'The second trap: the vector projection divides by the length squared. Divide by the length only once and you get all of A, three times too long.',
          do: async (s, o) => {
            await s.all(o.Q.fadeOut(), o.Qlab.fadeOut());
            await o.rows[2].write();
            await o.W.grow({ duration: 1000 });
            await o.rows[3].fadeIn();
            await s.strike(o.rows[2], { color: 'red' });
            await o.W.fadeOut();
          },
        },
      ],
    },

    // 9
    {
      id: 'try-proj-tf',
      kind: 'try',
      title: 'Your turn',
      say: 'Select all the true statements.',
      prompt: 'Select **all** true statements.',
      answer: { type: 'multi', value: ['b', 'd'] },
      choices: [
        { id: 'a', label: '$\\operatorname{proj}_{\\vec A}\\vec B = \\operatorname{proj}_{\\vec B}\\vec A$ for all $\\vec A, \\vec B$', why: `False: they lie on different lines. For $\\vec A = ${vtex(A6)}$, $\\vec B = ${vtex(B6)}$ they are $${vtex(P6)}$ and $${vtex(Q8)}$.` },
        { id: 'b', label: '$|\\operatorname{proj}_{\\vec V}\\vec W| \\le |\\vec W|$', why: 'True: the projection has length $|\\vec W|\\,|\\cos\\theta| \\le |\\vec W|$. A shadow is never longer than the stick.' },
        { id: 'c', label: '$\\operatorname{comp}_{\\vec A}\\vec B$ is never negative', why: 'False: for an obtuse angle the shadow points backwards and the component is negative.' },
        { id: 'd', label: 'If $\\vec A\\cdot\\vec B < 0$, the angle between them is obtuse', why: 'True: the lengths are positive, so $\\cos\\theta < 0$.' },
      ],
      hint: 'Use $\\vec A\\cdot\\vec B = |\\vec A|\\,|\\vec B|\\cos\\theta$ and picture the shadow.',
      solution: [
        '**(b)** The projection of $\\vec W$ has length $|\\vec W|\\,|\\cos\\theta|$, at most $|\\vec W|$.',
        '**(d)** Lengths are positive, so the sign of $\\vec A\\cdot\\vec B$ is the sign of $\\cos\\theta$: negative means $\\theta > 90^\\circ$.',
        `(a) is false (the two projections lie on different lines: $${vtex(P6)}$ vs $${vtex(Q8)}$), and (c) is false: an obtuse angle gives a negative component.`,
      ],
    },

    // 10
    {
      id: 'work',
      title: 'Work: force along the motion',
      scene(s) {
        // Looking across the plane of F and d (its normal F×d is horizontal), so d runs long and the angle shows.
        const sp = s.space3d({ x: 690, y: 320, size: 380, range: [[-0.5, 6.5], [-0.5, 3.5], [0, 4.5]], floor: true, yaw: 40, pitch: 25, visible: false });
        const h = 0.3;
        const c0 = [0, 0, h];
        const crateAt = (k) => {
          const c = add(c0, scale(k, D10));
          return (u, v, w) => [c[0] - h + 2 * h * u, c[1] - h + 2 * h * v, c[2] - h + 2 * h * w];
        };
        const crate = sp.block(crateAt(0), { res: 2, color: C.orange, opacity: 0.95, visible: false });
        const path = sp.segment(c0, add(c0, D10), { color: C.muted, width: 3, dash: true, visible: false });
        const d = sp.vector(D10, { tail: c0, color: C.blue, label: '\\vec d', visible: false });
        const F = sp.vector(F10, { tail: c0, color: C.red, label: '\\vec F', visible: false });
        const P = sp.vector(PF10, { tail: c0, color: C.green, width: 8, visible: false });
        const drop = sp.segment(add(c0, F10), add(c0, PF10), { color: C.ink, width: 2.5, dash: true, visible: false });
        const rows = [
          `\\vec F = ${vtex(F10)},\\ \\ \\vec d = ${vtex(D10)}`,
          `W = \\vec F\\cdot\\vec d`,
          `= ${dotTex(F10, D10)}`,
          `= \\col{green}{${W10}}`,
        ].map((t, i) => s.tex(t, { ...L, y: [150, 260, 340, 420][i], size: 30, visible: false }));
        return { sp, crate, crateAt, path, d, F, P, drop, rows };
      },
      steps: [
        {
          say: 'A force F drags a crate along a displacement d. Only the part of the force along the motion does work; the part across it just pulls sideways.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await s.all(o.crate.fadeIn({ shift: [0, 0] }), o.path.draw(), o.d.grow({ delay: 300 }), o.F.grow({ delay: 600 }));
            const slide = (k0, k1, ms) =>
              s.clock.tween({
                duration: ms,
                update: (t) => {
                  const k = k0 + (k1 - k0) * t;
                  o.crate.setF(o.crateAt(k));
                  o.F.setTail(add([0, 0, 0.3], scale(k, D10)));
                },
              });
            await slide(0, 1, 2200);
            await slide(1, 0, 900);
            await s.all(o.drop.draw({ duration: 700 }), o.P.grow({ duration: 900, delay: 400 }));
          },
        },
        {
          say: 'That part is the projection of F onto d, and multiplying its length by the length of d is exactly the dot product. Eight plus two plus three: the work is thirteen.',
          do: async (s, o) => {
            await o.rows[1].write();
            await o.rows[2].write();
            await o.rows[3].write();
            await o.sp.orbit(45, 4000);
          },
        },
      ],
    },

    // 11
    {
      id: 'matrices',
      title: 'Matrix multiplication is dot products',
      scene(s) {
        const m = s.matrix(M11, { x: 195, y: 200, size: 40 });
        const n = s.matrix(N11, { x: 450, y: 200, size: 40 });
        const eq = s.tex('=', { x: 590, y: 200, size: 44 });
        const r = s.matrix([['?', '?'], ['?', '?']], { x: 740, y: 200, size: 40 });
        const work = s.tex('\\phantom{0}', { x: 480, y: 440, size: 36, visible: false });
        const sizes = ['2\\times\\part{in}{3}', '\\part{in}{3}\\times 2', '2\\times 2'].map((t, i) => s.tex(t, { x: [195, 450, 740][i], y: 355, size: 32, color: C.muted, visible: false }));
        const note = s.text('Coming up: derivative matrices and the chain rule.', { x: 480, y: 520, size: 30, color: C.muted, visible: false });
        return { m, n, eq, r, work, sizes, note };
      },
      steps: [
        {
          say: 'Matrix multiplication is a table of dot products. The entry in row one, column one is row one of the first matrix dotted with column one of the second: zero plus six plus zero, six.',
          do: async (s, o) => {
            await s.all(o.m.highlightRow(0), o.n.highlightCol(0));
            o.work.setTex(`${dotTex(M11[0], col(N11, 0))} = ${R11[0][0]}`);
            await o.work.write();
            await o.r.setEntry(0, 0, R11[0][0]);
            await s.all(o.m.clearHighlights(), o.n.clearHighlights());
          },
        },
        {
          say: 'The inner sizes must match: a row of three against a column of three. The outer sizes give the shape of the answer, two by two. Fill in the rest the same way.',
          do: async (s, o) => {
            await s.all(...o.sizes.map((t) => t.fadeIn()));
            await s.all(s.ring([o.sizes[0], 'in'], { color: 'yellow' }), s.ring([o.sizes[1], 'in'], { color: 'yellow' }));
            for (const [i, j] of [[0, 1], [1, 0], [1, 1]]) {
              await s.all(o.m.highlightRow(i), o.n.highlightCol(j));
              await o.work.swap(`${dotTex(M11[i], col(N11, j))} = ${R11[i][j]}`, { duration: 300 });
              await o.r.setEntry(i, j, R11[i][j]);
              await s.all(o.m.clearHighlights(), o.n.clearHighlights());
            }
          },
        },
        {
          say: 'We will use this all the time: derivative matrices, and the chain rule, are products like this one.',
          do: async (s, o) => {
            await o.work.fadeOut();
            await o.note.fadeIn();
          },
        },
      ],
    },

    // 12
    {
      id: 'fill-matmul',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Rows dot columns. Fill in the product.',
      prompt: 'Multiply the matrices.',
      lines: [
        [
          `${bmat(M12)}${bmat(N12)} = `,
          { matrix: R12.map((row, i) => row.map((x, j) => ({ id: `e${i}${j}`, answer: { type: 'number', value: String(x) }, hint: `Row ${i + 1} dotted with column ${j + 1}: $${dotTex(M12[i], col(N12, j))}$.` }))) },
        ],
      ],
      solution: [
        `Each entry is a row of the first matrix dotted with a column of the second: ${R12.flatMap((row, i) => row.map((x, j) => `$${dotTex(M12[i], col(N12, j))} = ${x}$`)).join(', ')}.`,
        `So the product is $${bmat(R12)}$.`,
      ],
    },

    // 13
    {
      id: 'wo-angle',
      kind: 'workout',
      title: 'Work it out',
      say: 'An angle and a projection, on paper.',
      ...WO,
      generate(rand) {
        const [v, w] = drawPair(rand);
        return angleItem(v, w);
      },
    },

    // 14
    {
      id: 'cp-dot',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: what does the sign of a dot product tell you, and why?',
      prompt: 'What does the sign of $\\vec A\\cdot\\vec B$ tell you about $\\vec A$ and $\\vec B$, and why?',
      points: [
        '$\\vec A\\cdot\\vec B = |\\vec A|\\,|\\vec B|\\cos\\theta$, and lengths are positive, so the sign is the sign of $\\cos\\theta$.',
        'Positive exactly when $\\theta < 90^\\circ$ (acute).',
        'Zero exactly when the vectors are perpendicular (for nonzero vectors).',
        'Negative exactly when the angle is obtuse; the component of $\\vec B$ along $\\vec A$ has the same sign.',
      ],
    },

    // 15
    {
      id: 'summary-dot',
      title: 'What you have now',
      scene(s) {
        const o = angleSpace(s, { x: 185, y: 250, size: 260 });
        o.A.label.set({ opacity: 0 });
        o.B.label.set({ opacity: 0 });
        o.th.set({ opacity: 0 });
        o.p = s.plane({ x: 480, y: 250, width: 250, range: [-0.8, 3.2, -0.8, 3.2], labels: false, visible: false });
        o.pA = o.p.vector(A5, { color: C.blue, visible: false });
        o.pB = o.p.vector(B5, { color: C.red, visible: false });
        o.pP = o.p.vector(P5, { color: C.green, width: 7, visible: false });
        o.pO = o.p.vector(O5, { tail: P5, color: C.purple, visible: false });
        o.mm = s.matrix(R11, { x: 775, y: 250, size: 40, visible: false });
        o.caps = ['\\vec A\\cdot\\vec B\\ \\text{and}\\ \\theta', '\\operatorname{comp},\\ \\operatorname{proj},\\ \\operatorname{orth}', '\\text{rows}\\cdot\\text{columns}'].map((t, i) => s.tex(t, { x: [185, 470, 790][i], y: 450, size: 30, visible: false }));
        o.next = s.text('Next: the cross product builds perpendicular vectors', { x: 480, y: 535, size: 30, color: C.muted, visible: false });
        return o;
      },
      steps: [
        {
          say: 'The dot product multiplies matching components and adds. It knows the angle, and zero means perpendicular.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.caps[0].write());
            await s.all(o.A.grow(), o.B.grow());
            await o.arc.draw();
          },
        },
        {
          say: 'It splits a vector into a part along another vector and a part across it: the component, the projection, and the orthogonal part.',
          do: async (s, o) => {
            await s.all(o.p.fadeIn({ shift: [0, 0] }), o.p.draw(), o.caps[1].write());
            await s.all(o.pA.grow(), o.pB.grow());
            await o.pP.grow();
            await o.pO.grow();
          },
        },
        {
          say: 'And matrix products are dot products of rows and columns. Next: the cross product, which builds a vector perpendicular to two others.',
          do: async (s, o) => {
            await s.all(o.mm.fadeIn(), o.caps[2].write());
            await o.next.fadeIn();
            await o.sp.orbit(30, 4000);
          },
        },
      ],
    },
  ],
};
