/**
 * Lecture 7 · Determinants and the cross product (Workbook 1.6). Design: calc3/PLAN.md § 7.
 * Every determinant, minor, cross product, area and volume below is computed with core/calc.js vector helpers (and a
 * cofactor expansion written once here) and checked against PLAN's numbers when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { add, cross, dot, norm, scale, sub, unit, texNum } from '../../lectern/src/core/calc.js';

// ---------------------------------------------------------------- helpers

function assert(ok, what) {
  if (!ok) throw new Error(`cross-product.js: ${what}`);
}
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const same = (u, v) => u.length === v.length && u.every((x, i) => near(x, v[i]));
const isZero = (v) => v.every((x) => Math.abs(x) < 1e-12);
const vtex = (v) => `\\langle ${v.map(texNum).join(', ')} \\rangle`;
const ptex = (p) => `(${p.map(texNum).join(', ')})`;
const pr = (x) => `(${x})`;
const dotTex = (u, v) => u.map((x, i) => `${pr(x)}${pr(v[i])}`).join(' + ');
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
const det2 = ([[a, b], [c, d]]) => a * d - b * c;
/** The 2 × 2 minor of a 3 × 3 matrix left after covering row i and column j. */
const minor = (M, i, j) => M.filter((_, r) => r !== i).map((row) => row.filter((_, c) => c !== j));
const det3 = (M) => [0, 1, 2].reduce((s, j) => s + (j % 2 ? -1 : 1) * M[0][j] * det2(minor(M, 0, j)), 0);
const vm = (M) => `\\begin{vmatrix} ${M.map((r) => r.join(' & ')).join(' \\\\ ')} \\end{vmatrix}`;
/** The cross product's three 2 × 2 minors (i, j, k), before the middle sign. */
const crossMinors = (a, b) => [0, 1, 2].map((j) => det2(minor([[0, 0, 0], a, b], 0, j)));
/** The minor of component j as TeX: (a₁)(b₂) − (a₂)(b₁). */
function minorTex(a, b, j) {
  const [p, q] = [0, 1, 2].filter((c) => c !== j);
  return `${pr(a[p])}${pr(b[q])} - ${pr(a[q])}${pr(b[p])}`;
}
/** Arc of angle points between u and v (in their plane) from `at`, radius r. */
function arcPts(u, v, r, n = 40, at = [0, 0, 0]) {
  const uh = unit(u);
  const eh = unit(sub(v, scale(dot(v, uh), uh)));
  const th = Math.acos(dot(uh, unit(v)));
  return Array.from({ length: n + 1 }, (_, i) => add(at, scale(r, add(scale(Math.cos((th * i) / n), uh), scale(Math.sin((th * i) / n), eh)))));
}
const quadFn = (cs) => (u, v) => [0, 1, 2].map((k) => (1 - u) * (1 - v) * cs[0][k] + u * (1 - v) * cs[1][k] + u * v * cs[2][k] + (1 - u) * v * cs[3][k]);
const paraCorners = (u, v, at = [0, 0, 0]) => [at, add(at, u), add(add(at, u), v), add(at, v)];

const CAM = [-35, 20];
const L = { x: 50, anchor: [0, 0.5] };
const IJK = ['\\hat\\imath', '\\hat\\jmath', '\\hat k'];

// ---------------------------------------------------------------- data

/** Beat 1: determinants. */
const M2 = [[8, 1], [3, 8]];
const DET2 = det2(M2);
const M3 = [[5, 4, -1], [1, 2, 3], [7, 3, 2]];
const MIN3 = [0, 1, 2].map((j) => det2(minor(M3, 0, j)));
const DET3 = det3(M3);
assert(DET2 === 61 && same(MIN3, [-5, -19, -11]) && DET3 === 62, 'beat 1 determinants');

/** Beats 2, 3: a × b. */
const A2 = [2, -1, 3];
const B2 = [1, 4, -2];
const X2 = cross(A2, B2);
const MIN2 = crossMinors(A2, B2);
assert(same(X2, [-10, 7, 9]) && same(MIN2, [-10, -7, 9]) && same(X2, [MIN2[0], -MIN2[1], MIN2[2]]), 'beat 3 cross product');
assert(dot(A2, X2) === 0 && dot(B2, X2) === 0, 'beat 3 checks');
const N2 = dot(X2, X2);
assert(N2 === 230, 'area²');

/** Beat 4 (blanks). */
const A4 = [1, 2, 3];
const B4 = [7, 3, 2];
const X4 = cross(A4, B4);
assert(same(X4, [-5, 19, -11]), 'fill-cross');

/** Beat 5: properties, with vectors in the floor so a × b points straight up. */
const A5 = [2, 1, 0];
const B5 = [-1, 2, 0];
const X5 = cross(A5, B5);
assert(same(X5, [0, 0, 5]) && same(cross(B5, A5), scale(-1, X5)), 'anticommutative');
const TH5 = Math.acos(dot(A5, B5) / (norm(A5) * norm(B5)));
const b5At = (phi) => scale(norm(B5), add(scale(Math.cos(phi), unit(A5)), scale(Math.sin(phi), unit(sub(B5, scale(dot(B5, unit(A5)), unit(A5)))))));
assert(same(b5At(TH5), B5) && isZero(cross(A5, b5At(0))), 'swing');
assert(same(cross([1, 0, 0], [0, 1, 0]), [0, 0, 1]) && same(cross([0, 1, 0], [0, 0, 1]), [1, 0, 0]) && same(cross([0, 0, 1], [1, 0, 0]), [0, 1, 0]), 'basis cycle');

/** Beat 6 (try). */
assert(isZero(cross([1, 2, 3], [2, 4, 6])), 'try-cross-tf a');
assert(isZero(cross([0, 0, 1], cross([0, 1, 0], [1, 0, 0]))), 'try-cross-tf c');

/** Beat 7: a triangle. */
const TP = [1, 1, 0];
const TQ = [2, 3, 1];
const TR = [0, 2, 4];
const PQ = sub(TQ, TP);
const PR = sub(TR, TP);
const X7 = cross(PQ, PR);
const N7 = dot(X7, X7);
assert(same(PQ, [1, 2, 1]) && same(PR, [-1, 1, 4]) && same(X7, [7, -5, 3]) && N7 === 83, 'triangle');

/** Beat 8: the middle-sign trap. */
const A8 = [3, -2, 1];
const B8 = [1, 4, -2];
const X8 = cross(A8, B8);
const MIN8 = crossMinors(A8, B8);
const W8 = MIN8; // the minors without the middle minus: the wrong answer
assert(same(X8, [0, 7, 14]) && same(W8, [0, -7, 14]) && dot(A8, W8) === 28 && dot(A8, X8) === 0 && dot(B8, X8) === 0, 'mistake-middle');
assert(near(norm(W8), norm(X8)), 'same length, wrong direction');

/** Beat 9: a parallelepiped. */
const VA = [2, 1, 0];
const VB = [0, 1, 3];
const VC = [0, 2, 0];
const BXC = cross(VB, VC);
const TRIPLE = dot(VA, BXC);
const DET9 = det3([VA, VB, VC]);
const BASE9 = norm(BXC);
const H9 = Math.abs(TRIPLE) / BASE9;
assert(same(BXC, [-6, 0, 0]) && TRIPLE === -12 && DET9 === TRIPLE && near(BASE9, 6) && near(H9, 2), 'triple product');
const FOOT9 = sub(VA, scale(TRIPLE / dot(BXC, BXC), BXC)); // A dropped onto the base plane

/** Beat 10 (try). */
const N10a = [1, 2, 1];
const N10b = [2, -1, 3];
const X10 = cross(N10a, N10b);
const NN10 = dot(X10, X10);
assert(same(X10, [7, -1, -5]) && rootTex(NN10) === '5\\sqrt{3}', 'try-unit-normal');

/** Half of √n as inline math, simplified ('$\\frac{\\sqrt{1466}}{2}$', '$3\\sqrt{13}$', '$4$'). */
function halfRoot(n) {
  const [k, m] = sqrtParts(n);
  const r = m === 1 ? '' : `\\sqrt{${m}}`;
  if (k % 2 === 0) return `$${k / 2 === 1 && r ? '' : k / 2}${r}$`;
  return `$\\frac{${k === 1 && r ? '' : k}${r}}{2}$`;
}

// ---------------------------------------------------------------- workout: a cross product and an area

function crossItem(u, v) {
  const x = cross(u, v);
  const m = crossMinors(u, v);
  const n2 = dot(x, x);
  assert(n2 > 0 && dot(u, x) === 0 && dot(v, x) === 0, 'workout cross');
  return {
    prompt: `Compute $${vtex(u)} \\times ${vtex(v)}$, then find the area of the triangle with these two vectors as edges. Enter the cross product.`,
    answer: { type: 'vector', value: x.map(String) },
    hints: [
      `Expand $${vm([IJK, u, v])}$ along the top row; the $\\hat\\jmath$ term carries a minus: $-\\big(${minorTex(u, v, 1)}\\big)$.`,
      'Check your answer: it must have dot product zero with both vectors.',
    ],
    solution: [
      `$$${vm([IJK, u, v])} = \\hat\\imath\\big(${minorTex(u, v, 0)}\\big) - \\hat\\jmath\\big(${minorTex(u, v, 1)}\\big) + \\hat k\\big(${minorTex(u, v, 2)}\\big)$$`,
      `$= ${m[0]}\\,\\hat\\imath - (${m[1]})\\,\\hat\\jmath + (${m[2]})\\,\\hat k = ${vtex(x)}$.`,
      `Check: $${vtex(u)}\\cdot${vtex(x)} = ${dotTex(u, x)} = 0$ and $${vtex(v)}\\cdot${vtex(x)} = ${dotTex(v, x)} = 0$.`,
      `The parallelogram has area $|\\vec u\\times\\vec v| = \\sqrt{${x.map((c) => c * c).join(' + ')}} = ${rootTex(n2)}$, so the triangle has area ${halfRoot(n2)}.`,
    ],
  };
}
const WO = crossItem([3, -1, 9], [2, -3, -2]);
assert(WO.answer.value.join() === '29,24,-7' && WO.solution[3].includes('\\sqrt{1466}'), 'workout is PLAN\'s');

function drawCross(rand) {
  for (;;) {
    const u = [0, 1, 2].map(() => rand.int(-4, 4));
    const v = [0, 1, 2].map(() => rand.int(-4, 4));
    const x = cross(u, v);
    if (isZero(u) || isZero(v) || isZero(x)) continue;
    if (x.filter((c) => c === 0).length > 1) continue; // keep at least two nonzero components
    return [u, v];
  }
}

// ---------------------------------------------------------------- scene helpers

/** Beat 2's picture: a, b, their parallelogram and a × b at full length. */
function crossSpace(s, opts = {}) {
  const sp = s.space3d({ x: 690, y: 315, size: 380, range: [[-10.5, 3], [-1.5, 7.5], [-2.5, 9.5]], ticks: 0, yaw: 10, pitch: 15, visible: false, ...opts });
  const a = sp.vector(A2, { color: C.blue, label: '\\vec a', visible: false });
  const b = sp.vector(B2, { color: C.red, label: '\\vec b', visible: false });
  const par = sp.parallelogram(A2, B2, { color: C.muted, opacity: 0.35, visible: false });
  const n = sp.vector(X2, { color: C.purple, width: 6, visible: false });
  n.tag = sp.label3d(X2, '\\vec a\\times\\vec b', { color: C.purple, size: 32, away: [0, 0, 0], gap: 12, backing: true, visible: false });
  const r1 = sp.rightAngle([0, 0, 0], A2, X2, { size: 0.9, color: C.ink, visible: false });
  const r2 = sp.rightAngle([0, 0, 0], B2, X2, { size: 0.9, color: C.ink, visible: false });
  return { sp, a, b, par, n, r1, r2 };
}
/** Beat 5's picture: a and b in the floor, a × b straight up. */
function floorSpace(s, opts = {}) {
  const sp = s.space3d({ x: 705, y: 300, size: 350, range: [[-2, 3], [-3, 3], [-5.5, 5.5]], aspect: [1, 1, 0.5], floor: true, yaw: CAM[0], pitch: CAM[1], visible: false, ...opts });
  const a = sp.vector(A5, { tail: T5, color: C.blue, label: '\\vec a', visible: false });
  const b = sp.vector(B5, { tail: T5, color: C.red, label: '\\vec b', visible: false });
  const par = sp.parallelogram(A5, B5, { at: T5, color: C.muted, opacity: 0.35, visible: false });
  const n = sp.vector(X5, { tail: T5, color: C.purple, width: 6, visible: false });
  n.tag = sp.label3d(add(T5, [0, 0, 3.2]), '\\vec a\\times\\vec b', { color: C.purple, size: 32, anchor: 'left', backing: true, visible: false });
  return { sp, a, b, par, n };
}
/** Where beat 5's vectors start: off the z-axis (so a × b doesn't hide behind it) and clear of the x-axis name. */
const T5 = [0, -2.5, 0];

// ---------------------------------------------------------------- the lecture

export default {
  id: 'cross-product',
  title: 'Determinants and the cross product',
  goals: [
    'Compute $2\\times 2$ and $3\\times 3$ determinants by cofactor expansion along the top row',
    'Compute $\\vec A\\times\\vec B$ as a determinant; know it is perpendicular to both, right-handed, with length $|\\vec A|\\,|\\vec B|\\sin\\theta$, the parallelogram\'s area',
    'Find areas of parallelograms and triangles and the volume $|\\vec A\\cdot(\\vec B\\times\\vec C)|$ of a parallelepiped',
  ],
  beats: [
    // 1
    {
      id: 'determinants',
      title: 'Determinants by expansion',
      scene(s) {
        const m2 = s.matrix(M2, { x: 210, y: 190, size: 44, brackets: '||', visible: false });
        const b00 = m2.cellBox(0, 0);
        const b11 = m2.cellBox(1, 1);
        const b10 = m2.cellBox(1, 0);
        const b01 = m2.cellBox(0, 1);
        const down = s.line(b00.cx + 22, b00.cy + 22, b11.cx - 22, b11.cy - 22, { color: C.green, width: 4, visible: false });
        const up = s.line(b10.cx + 22, b10.cy - 22, b01.cx - 22, b01.cy + 22, { color: C.red, width: 4, visible: false });
        const v2 = s.tex(`= \\col{green}{${M2[0][0]}\\cdot${M2[1][1]}} - \\col{red}{${M2[0][1]}\\cdot${M2[1][0]}} = ${DET2}`, { x: 210, y: 340, size: 34, visible: false });
        const m3 = s.matrix(M3, { x: 640, y: 210, size: 40, brackets: '||', visible: false });
        const signs = ['+', '-', '+'].map((t, j) => {
          const b = m3.cellBox(0, j);
          return s.tex(t, { x: b.cx, y: b.y - 34, size: 36, color: C.yellow, visible: false });
        });
        const work = s.tex('\\phantom{0}', { x: 640, y: 400, size: 34, visible: false });
        const total = s.tex(`${M3[0].map((x, j) => `${j === 0 ? '' : j % 2 ? '-' : '+'}${x < 0 ? pr(x) : x}${pr(MIN3[j])}`).join(' ')} = \\col{green}{${DET3}}`, { x: 480, y: 515, size: 36, visible: false });
        return { m2, down, up, v2, m3, signs, work, total };
      },
      steps: [
        {
          say: 'A determinant is a number made from a square matrix. Two by two: the down-right product minus the up-right product. Eight times eight minus one times three: sixty-one.',
          do: async (s, o) => {
            await o.m2.fadeIn();
            await o.down.draw({ duration: 600 });
            await o.up.draw({ duration: 600 });
            await o.v2.write();
          },
        },
        {
          say: 'Three by three: walk along the top row with signs plus, minus, plus. Each entry multiplies the two by two left over when you cover its row and its column.',
          do: async (s, o) => {
            await o.m3.fadeIn();
            await s.stagger(o.signs.map((t) => () => t.fadeIn({ shift: [0, -10] })), 250);
            for (let j = 0; j < 3; j++) {
              await s.all(o.m3.highlightRow(0, C.muted), o.m3.highlightCol(j, C.muted), o.m3.highlightCell(0, j, C.yellow));
              const sign = j === 1 ? '-' : '+';
              await o.work.swap(`${sign}\\,${pr(M3[0][j])}${vm(minor(M3, 0, j))} = ${sign}\\,${pr(M3[0][j])}${pr(MIN3[j])}`, { duration: 400 });
              if (j === 0) o.work.show();
              await s.wait(600);
              await o.m3.clearHighlights();
            }
          },
        },
        {
          say: 'Add the three pieces: five times minus five, minus four times minus nineteen, plus minus one times minus eleven. The determinant is sixty-two.',
          do: async (s, o) => {
            await o.work.fadeOut();
            await o.total.write({ duration: 1400 });
          },
        },
      ],
    },

    // 2
    {
      id: 'cross-what',
      title: 'A vector perpendicular to both',
      scene(s) {
        const o = crossSpace(s);
        o.hand = o.sp.path(arcPts(A2, B2, 1.8), { color: C.yellow, width: 4, arrowAt: [1], visible: false });
        o.rows = [
          `\\vec a = \\col{blue}{${vtex(A2)}}`,
          `\\vec b = \\col{red}{${vtex(B2)}}`,
          '\\vec a\\times\\vec b \\perp \\vec a,\\ \\vec b',
          '\\text{right hand: curl } \\vec a \\to \\vec b',
          `|\\vec a\\times\\vec b| = \\text{area} = \\col{green}{${rootTex(N2)}}`,
        ].map((t, i) => s.tex(t, { ...L, y: [90, 150, 260, 340, 450][i], size: 34, visible: false }));
        return o;
      },
      steps: [
        {
          say: 'Take two vectors, a and b, and the parallelogram they span. The cross product is a third vector standing straight out of that parallelogram, at right angles to both.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write(), o.rows[1].write({ delay: 300 }));
            await s.all(o.a.grow(), o.b.grow({ delay: 250 }));
            await o.par.fadeIn({ shift: [0, 0] });
            await s.all(o.n.grow({ duration: 1300 }), o.n.tag.fadeIn({ shift: [0, 0], delay: 900 }), o.rows[2].write());
            await s.all(o.r1.fadeIn({ shift: [0, 0] }), o.r2.fadeIn({ shift: [0, 0] }));
          },
        },
        {
          say: 'There are two ways to stand straight out; the right hand picks one. Point your fingers along a, curl them toward b, and your thumb points along a cross b.',
          do: async (s, o) => {
            await s.all(o.hand.draw({ duration: 1200 }), o.rows[3].write());
            await o.n.indicate();
            await o.sp.orbit(50, 4000);
          },
        },
        {
          say: 'And its length is the area of the parallelogram: here root two hundred thirty, about fifteen.',
          do: async (s, o) => {
            await s.all(o.par.indicate(), o.rows[4].write());
            await o.sp.orbit(-50, 3500);
          },
        },
      ],
    },

    // 3
    {
      id: 'cross-compute',
      title: 'Computing it',
      scene(s) {
        const m = s.matrix([IJK, A2, B2], { x: 185, y: 175, size: 40, brackets: '||', visible: false });
        const rowsTex = [
          `+\\;\\hat\\imath\\,\\big(${minorTex(A2, B2, 0)}\\big) = ${MIN2[0]}\\,\\hat\\imath`,
          `\\part{minus}{-}\\;\\hat\\jmath\\,\\big(${minorTex(A2, B2, 1)}\\big) = ${X2[1] < 0 ? '' : '+'}${X2[1]}\\,\\hat\\jmath`,
          `+\\;\\hat k\\,\\big(${minorTex(A2, B2, 2)}\\big) = ${X2[2] < 0 ? '' : '+'}${X2[2]}\\,\\hat k`,
        ];
        const rows = rowsTex.map((t, i) => s.tex(t, { x: 360, y: 95 + 70 * i, size: 32, anchor: [0, 0.5], visible: false }));
        const res = s.tex(`\\vec a\\times\\vec b = \\col{green}{${vtex(X2)}}`, { x: 480, y: 340, size: 40, visible: false });
        const c1 = s.tex(`\\vec a\\cdot(\\vec a\\times\\vec b) = ${dotTex(A2, X2)} = 0\\ \\col{green}{\\checkmark}`, { x: 480, y: 440, size: 32, visible: false });
        const c2 = s.tex(`\\vec b\\cdot(\\vec a\\times\\vec b) = ${dotTex(B2, X2)} = 0\\ \\col{green}{\\checkmark}`, { x: 480, y: 510, size: 32, visible: false });
        return { m, rows, res, c1, c2 };
      },
      steps: [
        {
          say: 'To compute it, write a determinant: i, j, k across the top, then a, then b. Expand along the top row. The i term is minus one times minus two, minus three times four: minus ten.',
          do: async (s, o) => {
            await o.m.fadeIn();
            await s.all(o.m.highlightRow(0, C.muted), o.m.highlightCol(0, C.muted), o.m.highlightCell(0, 0, C.yellow));
            await o.rows[0].write();
            await o.m.clearHighlights();
          },
        },
        {
          say: 'The middle term carries a minus sign, so write the minus before you evaluate the minor. The minor is minus seven, so the j component is plus seven. The k term is nine.',
          do: async (s, o) => {
            await s.all(o.m.highlightRow(0, C.muted), o.m.highlightCol(1, C.muted), o.m.highlightCell(0, 1, C.yellow));
            await o.rows[1].write();
            await s.ring([o.rows[1], 'minus'], { color: 'yellow', pad: 3 });
            await o.m.clearHighlights();
            await s.all(o.m.highlightRow(0, C.muted), o.m.highlightCol(2, C.muted), o.m.highlightCell(0, 2, C.yellow));
            await o.rows[2].write();
            await o.m.clearHighlights();
            await o.res.write();
          },
        },
        {
          say: 'Always check by dotting with both inputs. Both come out zero, so the answer really is perpendicular to a and to b.',
          do: async (s, o) => {
            await o.c1.write();
            await o.c2.write();
          },
        },
      ],
    },

    // 4
    {
      id: 'fill-cross',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Your turn. Watch the middle sign.',
      prompt: 'Compute the cross product.',
      lines: [
        [`${vtex(A4)} \\times ${vtex(B4)}`],
        [
          {
            tex: '= \\left\\langle \\blank{x1}, \\blank{x2}, \\blank{x3} \\right\\rangle',
            blanks: Object.fromEntries(
              X4.map((x, j) => [
                `x${j + 1}`,
                { answer: { type: 'number', value: String(x) }, hint: j === 1 ? `The $\\hat\\jmath$ component is $-\\big(${minorTex(A4, B4, 1)}\\big)$.` : `Cover the column of $${IJK[j]}$: $${minorTex(A4, B4, j)}$.` },
              ]),
            ),
          },
        ],
      ],
      solution: [
        `$\\hat\\imath$: $${minorTex(A4, B4, 0)} = ${X4[0]}$. $\\hat\\jmath$: $-\\big(${minorTex(A4, B4, 1)}\\big) = ${X4[1]}$. $\\hat k$: $${minorTex(A4, B4, 2)} = ${X4[2]}$.`,
        `So the cross product is $${vtex(X4)}$. Check: $${dotTex(A4, X4)} = 0$ and $${dotTex(B4, X4)} = 0$.`,
      ],
    },

    // 5
    {
      id: 'cross-props',
      title: 'Properties',
      scene(s) {
        const o = floorSpace(s);
        o.card = s.defCard({
          kind: 'theorem',
          title: 'The cross product',
          x: 250,
          y: 172,
          width: 410,
          tex: '\\begin{aligned} |\\vec a\\times\\vec b| &= |\\vec a|\\,|\\vec b|\\sin\\theta \\\\[3pt] \\vec b\\times\\vec a &= -\\,\\vec a\\times\\vec b \\\\[3pt] \\vec a \\parallel \\vec b &\\Rightarrow \\vec a\\times\\vec b = \\vec 0 \\end{aligned}',
          visible: false,
        });
        const P = [[160, 410], [330, 410], [245, 530]];
        o.ijk = IJK.map((t, i) => s.tex(t, { x: P[i][0], y: P[i][1], size: 44, visible: false }));
        o.cyc = [[0, 1], [1, 2], [2, 0]].map(([i, j]) => {
          const [x1, y1] = P[i];
          const [x2, y2] = P[j];
          const k = 34 / Math.hypot(x2 - x1, y2 - y1);
          return s.arrow(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, x2 - (x2 - x1) * k, y2 - (y2 - y1) * k, { color: C.purple, width: 3, visible: false });
        });
        o.area = s.tex('|\\vec a\\times\\vec b| = 5', { x: 245, y: 340, size: 32, color: C.green, visible: false });
        return o;
      },
      steps: [
        {
          say: 'Swap the order and the arrow flips. With a and b lying in the floor, a cross b points straight up, and b cross a points straight down.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.card.reveal());
            await s.all(o.a.grow(), o.b.grow({ delay: 250 }), o.par.fadeIn({ shift: [0, 0], delay: 500 }));
            await s.all(o.n.grow(), o.n.tag.fadeIn({ shift: [0, 0], delay: 600 }));
            await s.wait(400);
            o.n.tag.label.setTex('\\vec b\\times\\vec a');
            await s.all(o.n.moveTo(scale(-1, X5), { duration: 1400 }), o.n.tag.moveTo(add(T5, [0, 0, -3.2]), { duration: 1400 }));
            await s.wait(500);
            o.n.tag.label.setTex('\\vec a\\times\\vec b');
            await s.all(o.n.moveTo(X5, { duration: 1000 }), o.n.tag.moveTo(add(T5, [0, 0, 3.2]), { duration: 1000 }));
          },
        },
        {
          say: 'Now close the angle. As b swings toward a, the parallelogram flattens and the cross product shrinks; when they are parallel it is the zero vector.',
          do: async (s, o) => {
            await s.all(o.area.fadeIn(), o.b.label.fadeOut(), o.n.tag.fadeOut());
            await s.clock.tween({
              duration: 3000,
              update: (k) => {
                const b = b5At(TH5 * (1 - k));
                const x = cross(A5, b);
                o.b.setCoords(b);
                o.n.setCoords(x);
                o.par.setFnNow(quadFn(paraCorners(A5, b, T5)));
                o.area.setTex(`|\\vec a\\times\\vec b| = ${norm(x).toFixed(1)}`);
              },
            });
            o.area.setTex('\\vec a\\times\\vec b = \\vec 0');
          },
        },
        {
          say: 'For the basis vectors, follow the cycle: i cross j is k, j cross k is i, and k cross i is j. Go against the cycle and you pick up a minus sign.',
          do: async (s, o) => {
            await s.all(...o.ijk.map((t) => t.fadeIn()));
            await s.stagger(o.cyc.map((a) => () => a.draw({ duration: 500 })), 450);
          },
        },
      ],
    },

    // 6
    {
      id: 'try-cross-tf',
      kind: 'try',
      title: 'Your turn',
      say: 'Select all the true statements.',
      prompt: 'Select **all** true statements.',
      answer: { type: 'multi', value: ['a', 'c'] },
      choices: [
        { id: 'a', label: '$\\langle 1,2,3\\rangle\\times\\langle 2,4,6\\rangle = \\vec 0$', why: 'True: $\\langle 2,4,6\\rangle = 2\\langle 1,2,3\\rangle$, and parallel vectors have zero cross product.' },
        { id: 'b', label: '$\\vec A\\times\\vec B = \\vec B\\times\\vec A$', why: 'False: they are negatives of each other (the right hand flips).' },
        { id: 'c', label: '$\\hat k\\times(\\hat\\jmath\\times\\hat\\imath) = \\vec 0$', why: 'True: $\\hat\\jmath\\times\\hat\\imath = -\\hat k$, and $\\hat k\\times(-\\hat k) = \\vec 0$.' },
        { id: 'd', label: 'There are unit vectors $\\vec U, \\vec V$ with $|\\vec U\\times\\vec V| = 2$', why: 'False: $|\\vec U\\times\\vec V| = 1\\cdot 1\\cdot|\\sin\\theta| \\le 1$.' },
      ],
      hint: 'Use three facts: parallel vectors have zero cross product, swapping the order flips the sign, and the basis cycle $\\hat\\imath\\to\\hat\\jmath\\to\\hat k$.',
      solution: [
        '**(a)** $\\langle 2,4,6\\rangle$ is twice $\\langle 1,2,3\\rangle$; parallel vectors span a flat parallelogram, so the cross product is $\\vec 0$.',
        '**(c)** Against the cycle, $\\hat\\jmath\\times\\hat\\imath = -\\hat k$, and a vector crossed with a multiple of itself is $\\vec 0$.',
        '(b) is false ($\\vec B\\times\\vec A = -\\vec A\\times\\vec B$) and (d) is false: for unit vectors the length is $|\\sin\\theta| \\le 1$.',
      ],
    },

    // 7
    {
      id: 'triangle-area',
      title: 'Area of a triangle',
      scene(s) {
        const sp = s.space3d({ x: 722, y: 295, size: 350, range: [[-0.5, 3], [-0.5, 4.5], [0, 5.5]], floor: true, yaw: CAM[0], pitch: CAM[1], visible: false });
        const pts = [[TP, 'P'], [TQ, 'Q'], [TR, 'R']].map(([p, n]) => sp.point(p, { color: C.ink, label: n, visible: false }));
        const tri = sp.quad([TP, TQ, TR, TR], { color: C.green, opacity: 0.55, visible: false });
        const e1 = sp.vector(PQ, { tail: TP, color: C.blue, visible: false });
        const e2 = sp.vector(PR, { tail: TP, color: C.red, visible: false });
        const par = sp.parallelogram(PQ, PR, { at: TP, color: C.muted, opacity: 0.25, visible: false });
        const diag = sp.segment(TQ, TR, { color: C.yellow, width: 4, dash: true, visible: false });
        const rows = [
          `\\overrightarrow{PQ} = Q - P = \\col{blue}{${vtex(PQ)}}`,
          `\\overrightarrow{PR} = R - P = \\col{red}{${vtex(PR)}}`,
          `\\overrightarrow{PQ}\\times\\overrightarrow{PR} = ${vtex(X7)}`,
          `|\\overrightarrow{PQ}\\times\\overrightarrow{PR}| = ${rootTex(N7)}`,
          `\\text{triangle} = \\frac{1}{2}\\cdot ${rootTex(N7)} = \\col{green}{\\frac{${rootTex(N7)}}{2}}`,
        ].map((t, i) => s.tex(t, { ...L, y: [80, 145, 250, 330, 450][i], size: 30, visible: false }));
        const pl = s.tex(`P${ptex(TP)},\\ Q${ptex(TQ)},\\ R${ptex(TR)}`, { ...L, y: 535, size: 30, color: C.muted, visible: false });
        return { sp, pts, tri, e1, e2, par, diag, rows, pl };
      },
      steps: [
        {
          say: 'Three points make a triangle. Turn them into edge vectors from one corner: Q minus P, and R minus P.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.pl.fadeIn());
            await s.all(...o.pts.map((p, i) => p.draw({ delay: 150 * i })));
            await o.tri.fadeIn({ shift: [0, 0] });
            await s.all(o.e1.grow(), o.rows[0].write());
            await s.all(o.e2.grow(), o.rows[1].write());
          },
        },
        {
          say: 'Cross them: seven, minus five, three, with length root eighty-three.',
          do: async (s, o) => {
            await o.rows[2].write();
            await o.rows[3].write();
          },
        },
        {
          say: 'That length is the area of the parallelogram on those edges. The diagonal cuts it into two copies of our triangle, so the triangle\'s area is half: root eighty-three over two.',
          do: async (s, o) => {
            await o.par.fadeIn({ shift: [0, 0] });
            await o.diag.draw({ duration: 800 });
            await o.rows[4].write();
            await o.sp.orbit(50, 4500);
          },
        },
      ],
    },

    // 8
    {
      id: 'mistake-middle',
      title: 'The trap: the middle sign',
      scene(s) {
        const sp = s.space3d({ x: 715, y: 300, size: 360, range: 3.4, yaw: -40, pitch: 30, visible: false });
        const k = 3 / norm(X8);
        const a = sp.vector(A8, { color: C.blue, label: '\\vec a', visible: false });
        const b = sp.vector(unit(B8).map((x) => x * 3), { color: C.red, label: '\\vec b', visible: false });
        const par = sp.parallelogram(A8, scale(3 / norm(B8), B8), { color: C.muted, opacity: 0.3, visible: false });
        const wrong = sp.vector(scale(k, W8), { color: C.yellow, width: 6, label: '\\text{wrong}', visible: false });
        const right = sp.vector(scale(k, X8), { color: C.green, width: 6, label: '\\text{right}', visible: false });
        const ra = sp.rightAngle([0, 0, 0], A8, X8, { size: 0.5, color: C.ink, visible: false });
        const rb = sp.rightAngle([0, 0, 0], B8, X8, { size: 0.5, color: C.ink, visible: false });
        const rows = [
          `\\vec a\\times\\vec b = ${vtex(A8)} \\times ${vtex(B8)}`,
          `\\col{yellow}{= ${vtex(W8)}\\ \\ ?}`,
          `\\vec a\\cdot${vtex(W8)} = ${dot(A8, W8)} \\ne 0`,
          `= \\col{green}{${vtex(X8)}}`,
          `\\vec a\\cdot${vtex(X8)} = ${dot(A8, X8)}\\ \\col{green}{\\checkmark}`,
        ].map((t, i) => s.tex(t, { ...L, y: [85, 160, 250, 370, 450][i], size: 32, visible: false }));
        const note = s.text('lengths not to scale', { x: 715, y: 545, size: 30, color: C.muted, visible: false });
        return { sp, a, b, par, wrong, right, ra, rb, rows, note };
      },
      steps: [
        {
          say: 'Here\'s the trap: forget the minus on the middle term. You get zero, minus seven, fourteen, and it looks perfectly reasonable.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write(), o.note.fadeIn());
            await s.all(o.a.grow(), o.b.grow({ delay: 200 }), o.par.fadeIn({ shift: [0, 0], delay: 500 }));
            await s.all(o.rows[1].write(), o.wrong.grow());
          },
        },
        {
          say: 'Its length is even right, so only the dot check catches it: dot it with a and you get twenty-eight, not zero. This arrow is not perpendicular to a.',
          do: async (s, o) => {
            await o.rows[2].write();
            await s.strike(o.rows[1], { color: 'red' });
          },
        },
        {
          say: 'With the minus in place the answer is zero, seven, fourteen. Now the check gives zero, and the arrow stands at right angles to both a and b.',
          do: async (s, o) => {
            await s.all(o.rows[3].write(), o.wrong.fadeOut());
            await s.all(o.right.grow(), o.rows[4].write());
            await s.all(o.ra.fadeIn({ shift: [0, 0] }), o.rb.fadeIn({ shift: [0, 0] }));
            await o.sp.orbit(-25, 3500);
          },
        },
      ],
    },

    // 9
    {
      id: 'triple-product',
      title: 'Volume of a parallelepiped',
      scene(s) {
        const sp = s.space3d({ x: 715, y: 300, size: 330, range: [[-0.5, 2.6], [-0.5, 4.3], [0, 3.6]], floor: true, yaw: -50, pitch: 25, visible: false });
        const box = sp.parallelepiped(VB, VC, VA, { color: C.blue, opacity: 0.3, visible: false });
        const base = sp.parallelogram(VB, VC, { color: C.yellow, opacity: 0.55, visible: false });
        const vs = [[VA, C.blue, '\\vec A'], [VB, C.red, '\\vec B'], [VC, C.orange, '\\vec C']].map(([v, c, l]) => sp.vector(v, { color: c, label: l, visible: false }));
        const h = sp.segment(VA, FOOT9, { color: C.purple, width: 4, dash: true, visible: false });
        const hl = sp.label3d(scale(0.5, add(VA, FOOT9)), `h = ${texNum(H9)}`, { color: C.purple, size: 30, anchor: 'above', backing: true, visible: false });
        const rows = [
          '\\text{volume} = \\text{base} \\times \\text{height}',
          `\\text{base} = |\\vec B\\times\\vec C| = ${texNum(BASE9)}`,
          `h = \\frac{|\\vec A\\cdot(\\vec B\\times\\vec C)|}{|\\vec B\\times\\vec C|}`,
          `\\vec A\\cdot(\\vec B\\times\\vec C) = ${vm([VA, VB, VC])}`,
          `= ${DET9},\\ \\ \\text{so}\\ \\ V = \\left|${DET9}\\right| = \\col{green}{${Math.abs(DET9)}}`,
        ].map((t, i) => s.tex(t, { ...L, y: [70, 150, 245, 370, 490][i], size: 30, visible: false }));
        return { sp, box, base, vs, h, hl, rows };
      },
      steps: [
        {
          say: 'Three vectors span a slanted box, a parallelepiped. Its volume is base area times height.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await s.stagger(o.vs.map((v) => () => v.grow()), 300);
            await o.box.fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'The base, spanned by B and C, has area the length of B cross C: six. The height is the size of the component of A along B cross C: two. Multiply, and the lengths of B cross C cancel: the volume is the absolute value of A dot B cross C.',
          do: async (s, o) => {
            await s.all(o.base.fadeIn({ shift: [0, 0] }), o.rows[1].write());
            await s.all(o.h.draw({ duration: 800 }), o.hl.fadeIn({ shift: [0, 0], delay: 500 }), o.rows[2].write());
          },
        },
        {
          say: 'And the triple product is just the determinant with the three vectors as rows. It is minus twelve; the sign only records orientation, so the volume is twelve.',
          do: async (s, o) => {
            await o.rows[3].write({ duration: 1200 });
            await o.rows[4].write();
            await s.all(o.hl.fadeOut(), o.sp.orbit(35, 4500));
          },
        },
      ],
    },

    // 10
    {
      id: 'try-unit-normal',
      kind: 'try',
      title: 'Your turn',
      say: 'Think about directions, not formulas.',
      prompt: `How many unit vectors are perpendicular to both $\\vec u = ${vtex(N10a)}$ and $\\vec v = ${vtex(N10b)}$?`,
      figure(s) {
        const sp = s.space3d({ x: 480, y: 310, size: 500, range: 3.3, yaw: CAM[0], pitch: CAM[1] });
        sp.parallelogram(N10a, N10b, { color: C.muted, opacity: 0.35 });
        sp.vector(N10a, { color: C.blue, label: '\\vec u', labelSize: 40 });
        sp.vector(N10b, { color: C.red, label: '\\vec v', labelSize: 40 });
      },
      answer: { type: 'choice', value: 'two' },
      choices: [
        { id: 'one', label: 'Exactly one', why: 'The negative of a perpendicular unit vector is perpendicular too.' },
        { id: 'two', label: 'Exactly two', why: `Right: perpendicular to two non-parallel vectors pins down a line, and a line has two unit directions, $\\pm\\frac{1}{${rootTex(NN10)}}${vtex(X10)}$.` },
        { id: 'many', label: 'Infinitely many', why: 'That would be true for one vector (a whole plane of directions). Two non-parallel vectors leave only a line.' },
      ],
      hint: 'The cross product gives one perpendicular direction. What else points along the same line?',
      solution: [
        `$${vtex(N10a)}\\times${vtex(N10b)} = ${vtex(X10)}$, with length $\\sqrt{${NN10}} = ${rootTex(NN10)}$.`,
        `Every vector perpendicular to both is a multiple of it, and exactly two of those have length one: $\\pm\\frac{1}{${rootTex(NN10)}}${vtex(X10)}$. So the answer is **two**.`,
      ],
    },

    // 11
    {
      id: 'wo-cross',
      kind: 'workout',
      title: 'Work it out',
      say: 'A cross product and an area, on paper. Check it with two dot products.',
      ...WO,
      generate(rand) {
        const [u, v] = drawCross(rand);
        return crossItem(u, v);
      },
    },

    // 12
    {
      id: 'cp-cross',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: why is the length of a cross product an area, and when is it zero?',
      prompt: 'Why is $|\\vec A\\times\\vec B|$ the area of the parallelogram spanned by $\\vec A$ and $\\vec B$, and when is it zero?',
      points: [
        'Take $\\vec A$ as the base: the height is $|\\vec B|\\sin\\theta$, so the area is $|\\vec A|\\,|\\vec B|\\sin\\theta$.',
        'That is exactly the length of the cross product, $|\\vec A\\times\\vec B| = |\\vec A|\\,|\\vec B|\\sin\\theta$.',
        'It is zero exactly when $\\sin\\theta = 0$ (the vectors are parallel) or one of them is $\\vec 0$: the parallelogram is flat.',
        'A triangle on the same two edges has half that area.',
      ],
    },

    // 13
    {
      id: 'summary-cross',
      title: 'What you have now',
      scene(s) {
        const m = s.matrix(M3, { x: 185, y: 250, size: 34, brackets: '||', visible: false });
        const o = floorSpace(s, { x: 465, y: 250, size: 240, ticks: 0 });
        o.a.label.set({ opacity: 0 });
        o.b.label.set({ opacity: 0 });
        o.m = m;
        o.c = s.space3d({ x: 778, y: 250, size: 230, range: [[-0.5, 2.6], [-0.5, 4.4], [0, 3.6]], ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        o.box = o.c.parallelepiped(VB, VC, VA, { color: C.blue, opacity: 0.4, visible: false });
        o.caps = ['\\text{determinants}', '\\vec a\\times\\vec b:\\ \\perp,\\ \\text{area}', '|\\vec A\\cdot(\\vec B\\times\\vec C)|'].map((t, i) => s.tex(t, { x: [185, 465, 778][i], y: 450, size: 30, visible: false }));
        o.next = s.text('Next: planes, where the cross product earns its keep', { x: 480, y: 535, size: 30, color: C.muted, visible: false });
        return o;
      },
      steps: [
        {
          say: 'Determinants: expand along the top row with signs plus, minus, plus.',
          do: async (s, o) => {
            await s.all(o.m.fadeIn(), o.caps[0].write());
          },
        },
        {
          say: 'The cross product: perpendicular to both vectors, pointing by the right hand, with the parallelogram\'s area for its length.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.caps[1].write());
            await s.all(o.a.grow(), o.b.grow(), o.par.fadeIn({ shift: [0, 0] }));
            await o.n.grow();
          },
        },
        {
          say: 'And the triple product gives the volume of a parallelepiped. Next: planes, where the cross product earns its keep.',
          do: async (s, o) => {
            await s.all(o.c.draw(), o.caps[2].write());
            await o.box.fadeIn({ shift: [0, 0] });
            await o.next.fadeIn();
            await s.all(o.sp.orbit(45, 4000), o.c.orbit(45, 4000));
          },
        },
      ],
    },
  ],
};
