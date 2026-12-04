/**
 * Lecture 30 · Block matrices (Lay 2.4). Design: matrix/PLAN.md § 30.
 * Every matrix, product, determinant, eigenvalue and answer below is computed with core/linalg.js.
 */
import { C } from '../../lectern/src/core/stage.js';
import { F } from '../../lectern/src/core/frac.js';
import { mat, mul, add, zeros, identity, inverse, det, eqMat, rationalEigen, texMat } from '../../lectern/src/core/linalg.js';

// ---------------------------------------------------------------- helpers

const t = (x) => F(x).tex({ inline: true });
const paren = (x) => (F(x).sign() < 0 ? `(${t(x)})` : t(x));

/** The matrix with blocks [a b; c d] (any conforming shapes). */
const blocks = (a, b, c, d) => mat([...a.map((r, i) => [...r, ...b[i]]), ...c.map((r, i) => [...r, ...d[i]])]);
/** Rows r0..r1, columns c0..c1 (inclusive) of M. */
const sub = (M, [r0, r1], [c0, c1]) => M.slice(r0, r1 + 1).map((r) => r.slice(c0, c1 + 1));
const Z2 = zeros(2, 2);

/** `2x_1 + x_2` from a row of coefficients. */
function lin(row, names) {
  const terms = row.map((k, j) => [F(k), names[j]]).filter(([k]) => !k.zero);
  if (!terms.length) return '0';
  return terms.map(([k, v], j) => {
    const mag = k.abs().eq(1) ? '' : t(k.abs());
    return `${k.sign() < 0 ? (j ? ' - ' : '-') : j ? ' + ' : ''}${mag}${v}`;
  }).join('');
}

/** Stage box of the cells in rows r0..r1, columns c0..c1 of a matrix mob. */
function blockBox(m, [r0, r1], [c0, c1]) {
  const top = m.rowBox(r0).y, bottom = m.rowBox(r1).y + m.rowBox(r1).h;
  const left = m.colBox(c0).x, right = m.colBox(c1).x + m.colBox(c1).w;
  return { x: left, y: top, w: right - left, h: bottom - top, cx: (left + right) / 2, cy: (top + bottom) / 2 };
}

/** One soft tint over a whole block of a matrix mob (cleared by clearHighlights). */
const tintBlock = (m, [r0, r1], [c0, c1], color, opts) => m.highlight(`${r0 + 1} / ${r1 + 2}`, `${m.gc(c0)} / ${m.gc(c1) + 1}`, color, opts);

/** Dashed partition lines of a matrix mob: a vertical line before each column in `cols`, a horizontal one before each row in `rows`. */
function partition(s, m, { rows = [], cols = [], pad = 10, visible = false } = {}) {
  const top = m.rowBox(0).y - pad;
  const last = m.rowBox(m.m - 1);
  const bottom = last.y + last.h + pad;
  const left = m.colBox(0).x - pad;
  const lastC = m.colBox(m.n - 1);
  const right = lastC.x + lastC.w + pad;
  const xAt = (j) => (m.colBox(j - 1).x + m.colBox(j - 1).w + m.colBox(j).x) / 2;
  const yAt = (i) => (m.rowBox(i - 1).y + m.rowBox(i - 1).h + m.rowBox(i).y) / 2;
  const opts = { color: C.muted, width: 3, dash: '9 7', visible };
  return {
    v: cols.map((j) => s.line(xAt(j), top, xAt(j), bottom, opts)),
    h: rows.map((i) => s.line(left, yAt(i), right, yAt(i), opts)),
    xAt,
    yAt,
    top,
    bottom,
    left,
    right,
  };
}

/** Recolors matrix cells immediately (zero blocks as ghosts). */
function colorCells(m, [r0, r1], [c0, c1], color) {
  for (let i = r0; i <= r1; i++) for (let j = c0; j <= c1; j++) m.cell(i, j).style.color = color;
}

// ---------------------------------------------------------------- data

/** Beats 1–2: A and B from 2×2 blocks. */
const A11 = mat([[1, 2], [0, 1]]);
const A12 = mat([[1, 0], [2, 1]]);
const A21 = mat([[0, 1], [1, 0]]);
const A22 = mat([[3, 0], [0, 1]]);
const B11 = mat([[1, 0], [1, 1]]);
const B12 = mat([[2, 1], [0, 1]]);
const B21 = mat([[0, 1], [1, 0]]);
const B22 = mat([[1, 0], [0, 2]]);
const A = blocks(A11, A12, A21, A22);
const B = blocks(B11, B12, B21, B22);
const AB = mul(A, B);
const P1 = mul(A11, B11);
const P2 = mul(A12, B21);
const TL = add(P1, P2);
if (!eqMat(TL, sub(AB, [0, 1], [0, 1]))) throw new Error('top-left block of AB');
for (const [bi, bj] of [[0, 1], [1, 0], [1, 1]]) {
  const Ab = [[A11, A12], [A21, A22]], Bb = [[B11, B12], [B21, B22]];
  const blk = add(mul(Ab[bi][0], Bb[0][bj]), mul(Ab[bi][1], Bb[1][bj]));
  if (!eqMat(blk, sub(AB, [2 * bi, 2 * bi + 1], [2 * bj, 2 * bj + 1]))) throw new Error('block product');
}
/** A12B21 ≠ B21A12: the order matters. */
if (eqMat(P2, mul(B21, A12))) throw new Error('A12 and B21 should not commute');

/** Beat 4: columns times rows. */
const CA = mat([[1, 3], [2, 1]]);
const CB = mat([[2, 0], [1, 4]]);
const colOf = (M, j) => M.map((r) => [r[j]]);
const OUTER = [0, 1].map((k) => mul(colOf(CA, k), [CB[k]]));
const CAB = mul(CA, CB);
if (!eqMat(add(OUTER[0], OUTER[1]), CAB)) throw new Error('column-row expansion');

/** Beat 5: block-diagonal M = diag(A1, A2). */
const D1 = mat([[2, 1], [0, 2]]);
const D2 = mat([[3]]);
const DM = blocks(D1, zeros(2, 1), zeros(1, 2), D2);
if (!eqMat(inverse(DM), blocks(inverse(D1), zeros(2, 1), zeros(1, 2), inverse(D2)))) throw new Error('block-diagonal inverse');
const DM_X = DM.map((r) => lin(r, ['x_1', 'x_2', 'x_3']));
{
  // A1^k = [2^k, k 2^(k-1); 0, 2^k] and M^k = diag(A1^k, A2^k), checked for k = 1..6.
  let Pk = D1, Mk = DM;
  for (let k = 1; k <= 6; k++) {
    const l = D1[0][0];
    const pow = (x, n) => Array.from({ length: n }, () => x).reduce((a, b) => a.mul(b), F(1));
    if (!eqMat(Pk, [[pow(l, k), F(k).mul(pow(l, k - 1))], [F(0), pow(l, k)]])) throw new Error('A1^k formula');
    if (!eqMat(Mk, blocks(Pk, zeros(2, 1), zeros(1, 2), [[pow(D2[0][0], k)]]))) throw new Error('M^k block by block');
    Pk = mul(Pk, D1);
    Mk = mul(Mk, DM);
  }
}

/** Beat 6: invert a block-diagonal 3×3. */
const FB1 = mat([[2, 1], [1, 1]]);
const FB2 = mat([[4]]);
const FM = blocks(FB1, zeros(2, 1), zeros(1, 2), FB2);
const FM_INV = inverse(FM);
const FB1_INV = inverse(FB1);
const FB2_INV = inverse(FB2);
if (!eqMat(FM_INV, blocks(FB1_INV, zeros(2, 1), zeros(1, 2), FB2_INV))) throw new Error('fill-block-inverse');

/** Beat 7: block upper triangular T. */
const T11 = mat([[2, 1], [1, 2]]);
const T12 = mat([[1, 5], [7, -2]]);
const T22 = mat([[4, 2], [1, 3]]);
const T = blocks(T11, T12, Z2, T22);
const T11_DET = det(T11);
const T22_DET = det(T22);
const T_DET = det(T);
if (!T_DET.eq(T11_DET.mul(T22_DET))) throw new Error('block triangular det');
const eigDesc = (M) => rationalEigen(M).flatMap((e) => Array(e.mult).fill(e.value)).sort((a, b) => b.cmp(a));
const T11_EIG = eigDesc(T11);
const T22_EIG = eigDesc(T22);
{
  const all = eigDesc(T).map(String).sort();
  if (all.join() !== [...T11_EIG, ...T22_EIG].map(String).sort().join()) throw new Error('block triangular eigenvalues');
}

/** Beat 8: the block-triangular inverse formula, checked on T. */
{
  const i11 = inverse(T11), i22 = inverse(T22);
  const Y = mul(mul(i11, T12), i22).map((r) => r.map((x) => x.neg()));
  if (!eqMat(inverse(T), blocks(i11, Y, Z2, i22))) throw new Error('block inverse formula');
}

/** Beat 9: block lower triangular determinant. */
const K11 = mat([[3, 1], [2, 4]]);
const K21 = mat([[9, -4], [6, 8]]);
const K22 = mat([[1, 2], [3, 1]]);
const K = blocks(K11, Z2, K21, K22);
const K_DET = det(K);
const K11_DET = det(K11);
const K22_DET = det(K22);
if (!K_DET.eq(K11_DET.mul(K22_DET))) throw new Error('try-det-block');

/** Beat 10: the trap det A det D − det B det C. */
const MA = mat([[1, 2], [0, 1]]);
const MB = identity(2);
const MC = mat([[0, 1], [1, 0]]);
const MD = mat([[2, 0], [1, 1]]);
const MM = blocks(MA, MB, MC, MD);
const [dA, dB, dC, dD] = [MA, MB, MC, MD].map(det);
const WRONG = dA.mul(dD).sub(dB.mul(dC));
const MM_DET = det(MM);
if (WRONG.eq(MM_DET)) throw new Error('the trap should fail');

// ---------------------------------------------------------------- workout

const blockDefs = (d) =>
  `$A_{11} = ${texMat(d.A11)}$, $A_{12} = ${texMat(d.A12)}$, $B_{11} = ${texMat(d.B11)}$, $B_{21} = ${texMat(d.B21)}$`;

function blockItem(d) {
  const p1 = mul(d.A11, d.B11), p2 = mul(d.A12, d.B21), tl = add(p1, p2);
  return {
    prompt: `$$A = \\begin{bmatrix}A_{11} & A_{12} \\\\ 0 & A_{22}\\end{bmatrix},\\qquad B = \\begin{bmatrix}B_{11} & 0 \\\\ B_{21} & B_{22}\\end{bmatrix}$$ with $2\\times 2$ blocks ${blockDefs(d)} (the other blocks don't matter here). Find the top-left $2\\times 2$ block of $AB$.`,
    answer: { type: 'matrix', value: tl.map((r) => r.map(String)) },
    hints: [
      'Block row 1 of $A$ times block column 1 of $B$, exactly like the row–column rule for entries.',
      `That is $A_{11}B_{11} + A_{12}B_{21}$, in that order: $A_{11}B_{11} = ${texMat(d.A11)}${texMat(d.B11)}$.`,
    ],
    solution: [
      'The partitions conform (both split $4 = 2 + 2$), so multiply block row 1 of $A$ by block column 1 of $B$: the top-left block is $A_{11}B_{11} + A_{12}B_{21}$. Keep each $A$ block on the left.',
      `$A_{11}B_{11} = ${texMat(d.A11)}${texMat(d.B11)} = ${texMat(p1)}$.`,
      `$A_{12}B_{21} = ${texMat(d.A12)}${texMat(d.B21)} = ${texMat(p2)}$.`,
      `Sum: $${texMat(p1)} + ${texMat(p2)} = ${texMat(tl)}$.`,
    ],
  };
}
const WO_ITEM = blockItem({ A11, A12, B11, B21 });

function generateBlock(rand) {
  const draw = () => {
    for (;;) {
      const M = mat([[rand.int(-3, 3), rand.int(-3, 3)], [rand.int(-3, 3), rand.int(-3, 3)]]);
      if (M.flat().filter((x) => !x.zero).length >= 2) return M;
    }
  };
  for (;;) {
    const d = { A11: draw(), A12: draw(), B11: draw(), B21: draw() };
    const tl = add(mul(d.A11, d.B11), mul(d.A12, d.B21));
    if (tl.flat().some((x) => x.abs().cmp(20) > 0)) continue;
    if (tl.flat().every((x) => x.zero)) continue;
    return blockItem(d);
  }
}

// ---------------------------------------------------------------- shared scene pieces

const BLOCK_COLORS = [C.blue, C.red, C.teal, C.orange];
const QUADS = [[[0, 1], [0, 1]], [[0, 1], [2, 3]], [[2, 3], [0, 1]], [[2, 3], [2, 3]]];
const QUAD_NAMES = ['11', '12', '21', '22'];

/** Block labels outside the brackets of a 2+2 / 2+2 partitioned 4×4: left of the left blocks, right of the right ones. */
function quadLabels(s, m, names, { size = 32, colors = BLOCK_COLORS, gap = 36, visible = false } = {}) {
  const b = m.box();
  return QUADS.map(([rows, cols], k) => {
    const bb = blockBox(m, rows, cols);
    const x = cols[0] === 0 ? b.x - gap : b.x + b.w + gap;
    return s.tex(names[k], { x, y: bb.cy, size, color: colors[k], visible });
  });
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'block-matrices',
  title: 'Block matrices',
  goals: [
    'Partition a matrix into blocks, and add and multiply partitioned matrices block by block when the partitions conform, keeping the order of every block product',
    'Use the column–row expansion $AB = \\operatorname{col}_1(A)\\operatorname{row}_1(B) + \\dots + \\operatorname{col}_n(A)\\operatorname{row}_n(B)$ (Theorem 10)',
    'Work with block-diagonal and block upper-triangular matrices: inverses, determinants ($\\det A_{11}\\det A_{22}$), eigenvalues and powers from the diagonal blocks',
  ],
  beats: [
    // 1
    {
      id: 'partition',
      title: 'Cutting a matrix into blocks',
      scene(s) {
        const m = s.matrix(A, { x: 300, y: 300, size: 40 });
        const part = partition(s, m, { rows: [2], cols: [2] });
        const labels = quadLabels(s, m, QUAD_NAMES.map((n) => `A_{${n}}`));
        const blk = s.tex(
          `A = \\begin{bmatrix}${QUAD_NAMES.map((n, k) => `\\part{b${n}}{\\col{${['blue', 'red', 'teal', 'orange'][k]}}{A_{${n}}}}`).reduce((acc, p, k) => acc + p + (k === 1 ? ' \\\\ ' : k === 3 ? '' : ' & '), '')}\\end{bmatrix}`,
          { x: 715, y: 300, size: 48, visible: false },
        );
        const flyers = QUAD_NAMES.map((n, k) => s.tex(`A_{${n}}`, { x: labels[k].x, y: labels[k].y, size: 32, color: BLOCK_COLORS[k], visible: false }));
        const alt = s.text('another cut: 1 + 3 columns, 3 + 1 rows', { x: 735, y: 300, size: 30, color: C.muted, width: 300, visible: false });
        return { m, part, labels, blk, flyers, alt };
      },
      steps: [
        {
          say: 'Draw a line all the way across between two rows, and another all the way down between two columns. Each piece is a block, or box: a matrix of its own.',
          do: async (s, o) => {
            await o.part.v[0].draw({ duration: 600 });
            await o.part.h[0].draw({ duration: 600 });
            await s.stagger(QUADS.map(([r, c], k) => () => s.all(tintBlock(o.m, r, c, BLOCK_COLORS[k]), o.labels[k].fadeIn())), 450);
          },
        },
        {
          say: 'Written with its blocks, $A${A} looks like a $2 \\times 2${two by two} matrix whose entries are the matrices $A_{11}${A one one}, $A_{12}${A one two}, $A_{21}${A two one} and $A_{22}${A two two}.',
          do: async (s, o) => {
            await s.all(o.flyers.map((f, k) => {
              const b = o.blk.partBox(`b${QUAD_NAMES[k]}`);
              f.show();
              return s.all(f.moveTo(b.cx, b.cy, { duration: 1000 }), f.scaleTo(1.5, { duration: 1000 }));
            }));
            await s.all(o.blk.fadeIn({ shift: [0, 0] }), o.flyers.map((f) => f.fadeOut({ duration: 300 })));
          },
        },
        {
          say: 'The lines must run the full width and the full height. Any such cut is allowed, like this one; the right one depends on the structure you want to see.',
          do: async (s, o) => {
            await s.all(o.m.clearHighlights(), o.blk.fadeOut(), o.labels.map((l) => l.fadeOut()));
            const p = o.part;
            await s.all(
              p.v[0].setEnds(p.xAt(1), p.top, p.xAt(1), p.bottom, { duration: 800 }),
              p.h[0].setEnds(p.left, p.yAt(3), p.right, p.yAt(3), { duration: 800 }),
            );
            await s.all(tintBlock(o.m, [0, 2], [0, 0], C.blue), tintBlock(o.m, [3, 3], [1, 3], C.orange), o.alt.fadeIn());
          },
        },
      ],
    },

    // 2
    {
      id: 'block-multiply',
      title: 'Multiply blocks like entries',
      scene(s) {
        const eq = s.tex(
          '\\begin{bmatrix}\\part{a11}{A_{11}} & \\part{a12}{A_{12}} \\\\ A_{21} & A_{22}\\end{bmatrix}' +
            '\\begin{bmatrix}\\part{b11}{B_{11}} & B_{12} \\\\ \\part{b21}{B_{21}} & B_{22}\\end{bmatrix}',
          { x: 290, y: 85, size: 34, visible: false },
        );
        const res = s.tex(
          '= \\begin{bmatrix}\\part{p1}{A_{11}B_{11}} \\part{plus}{+} \\part{tr}{A_{12}B_{21}} & A_{11}B_{12} + A_{12}B_{22} \\\\[8pt] A_{21}B_{11} + A_{22}B_{21} & A_{21}B_{12} + A_{22}B_{22}\\end{bmatrix}',
          { x: 480, y: 195, size: 32, visible: false },
        );
        const order = s.tex('A_{12}B_{21} \\neq B_{21}A_{12}', { x: 700, y: 85, size: 32, color: C.yellow, visible: false });
        const m = s.matrix(AB, { x: 290, y: 415, size: 34, visible: false });
        const mb = m.box();
        const lab = s.tex('AB =', { x: mb.x - 64, y: 415, size: 34, visible: false });
        const corner = s.surround(blockBox(m, [0, 1], [0, 1]), { color: C.green, pad: 8, visible: false });
        const s1 = s.tex('A_{11}B_{11} + A_{12}B_{21}', { x: 682, y: 345, size: 30, visible: false });
        const s2 = s.tex(`= ${texMat(P1)} + ${texMat(P2)} = \\col{green}{${texMat(TL)}}`, { x: 682, y: 445, size: 30, visible: false });
        return { eq, res, order, m, lab, corner, s1, s2 };
      },
      steps: [
        {
          say: "To multiply partitioned matrices, treat the blocks like entries: block row one of the first times block column one of the second gives the top left block. That's exactly the row column rule.",
          do: async (s, o) => {
            await o.eq.write({ duration: 900 });
            await o.res.write({ duration: 1100 });
            await s.all(o.eq.color('a11', C.blue), o.eq.color('a12', C.blue));
            await s.all(o.eq.color('b11', C.red), o.eq.color('b21', C.red));
            await s.all(['p1', 'plus', 'tr'].map((p) => o.res.color(p, C.green)));
          },
        },
        {
          say: "Here's the catch: keep the order. In $A_{12}B_{21}${A one two, B two one}, the block from $A${A} stays on the left, because matrices don't commute.",
          do: async (s, o) => {
            await s.ring([o.res, 'tr'], { color: 'yellow' });
            await o.order.write();
          },
        },
        {
          say: 'Check the top left block with numbers. The sum of $A_{11}B_{11}${A one one B one one} and $A_{12}B_{21}${A one two B two one} is exactly the corner of $AB${A B}.',
          do: async (s, o) => {
            await s.all(o.lab.fadeIn(), o.m.fadeIn({ shift: [0, 0] }));
            await o.corner.draw();
            await o.s1.write();
            await o.s2.write({ duration: 1200 });
          },
        },
      ],
    },

    // 3
    {
      id: 'try-conform',
      kind: 'try',
      title: 'Your turn',
      say: 'Which split makes the blocks fit?',
      prompt: '$A$ is $3\\times 5$, partitioned with its columns split $2 + 3$. $B$ is $5\\times 4$. For $AB$ to be computed block by block, how must the rows of $B$ be split?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: '$3 + 1$, like the columns of $B$', why: "The column split of $B$ is free; it's the row split that must match the column split of $A$." },
        { id: 'b', label: '$2 + 3$, matching the column split of $A$', why: 'Right: each product $A_{1k}B_{k1}$ needs as many columns in the $A$ block as rows in the $B$ block.' },
        { id: 'c', label: 'Any split works', why: "$A_{11}B_{11}$ needs $A_{11}$'s column count to equal $B_{11}$'s row count." },
        { id: 'd', label: '$3 + 2$', why: 'Reversed: $A_{11}$ has $2$ columns, so $B_{11}$ needs $2$ rows.' },
      ],
      hint: 'Every block product $A_{ik}B_{kj}$ must be defined.',
      solution: [
        'Block multiplication computes products like $A_{11}B_{11}$ and $A_{12}B_{21}$. Each one is defined only if the $A$ block has as many columns as the $B$ block has rows.',
        "$A$'s columns are split $2 + 3$, so $A_{11}$ has $2$ columns and $A_{12}$ has $3$. Then $B_{11}$ needs $2$ rows and $B_{21}$ needs $3$: the rows of $B$ are split $2 + 3$.",
        "The columns of $B$ can be split any way you like; that only decides the block columns of $AB$.",
      ],
    },

    // 4
    {
      id: 'column-row',
      title: 'Columns times rows (Theorem 10)',
      scene(s) {
        const ma = s.matrix(CA, { x: 300, y: 115, size: 36, visible: false });
        const mb = s.matrix(CB, { x: 680, y: 115, size: 36, visible: false });
        const la = s.tex('A =', { x: ma.box().x - 50, y: 115, size: 36, visible: false });
        const lb = s.tex('B =', { x: mb.box().x - 50, y: 115, size: 36, visible: false });
        const pa = partition(s, ma, { cols: [1] });
        const pb = partition(s, mb, { rows: [1] });
        const COLS = ['blue', 'red'];
        const outer = [0, 1].map((k) =>
          s.tex(`\\col{${COLS[k]}}{${texMat(colOf(CA, k))}${texMat([CB[k]])}} = ${texMat(OUTER[k])}`, { x: k ? 700 : 260, y: 275, size: 34, visible: false }),
        );
        const sum = s.tex(`AB = ${texMat(OUTER[0])} + ${texMat(OUTER[1])} = \\col{green}{${texMat(CAB)}}`, { x: 480, y: 410, size: 34, visible: false });
        const thm = s.tex('AB = \\operatorname{col}_1(A)\\operatorname{row}_1(B) + \\dots + \\operatorname{col}_n(A)\\operatorname{row}_n(B)', { x: 480, y: 520, size: 30, color: C.muted, visible: false });
        return { ma, mb, la, lb, pa, pb, outer, sum, thm };
      },
      steps: [
        {
          say: 'Now split $A${A} into its columns and $B${B} into its rows. The two columns of $A${A} match the two rows of $B${B}, so the partitions conform.',
          do: async (s, o) => {
            await s.all(o.la.fadeIn(), o.ma.fadeIn({ shift: [0, 0] }), o.lb.fadeIn(), o.mb.fadeIn({ shift: [0, 0] }));
            await s.all(o.pa.v[0].draw({ duration: 500 }), o.pb.h[0].draw({ duration: 500 }));
            await s.all(o.ma.highlightCol(0, C.blue), o.mb.highlightRow(0, C.blue));
            await s.all(o.ma.highlightCol(1, C.red), o.mb.highlightRow(1, C.red));
          },
        },
        {
          say: 'Each column times a row is a full $2 \\times 2${two by two} matrix: column one times row one, and column two times row two.',
          do: async (s, o) => {
            await o.outer[0].write();
            await o.outer[1].write();
          },
        },
        {
          say: "Their sum is $AB${A B}. That's Theorem 10, and this view comes back in the singular value decomposition and the spectral decomposition.",
          do: async (s, o) => {
            await o.sum.write({ duration: 1200 });
            await o.thm.fadeIn();
          },
        },
      ],
    },

    // 5
    {
      id: 'block-diagonal',
      title: 'Block-diagonal matrices',
      scene(s) {
        const m = s.matrix(DM, { x: 275, y: 185, size: 40, visible: false });
        colorCells(m, [0, 1], [2, 2], C.muted);
        colorCells(m, [2, 2], [0, 1], C.muted);
        const mb = m.box();
        const lab = s.tex('M =', { x: mb.x - 66, y: 185, size: 40, visible: false });
        const part = partition(s, m, { rows: [2], cols: [2] });
        const b1 = blockBox(m, [0, 1], [0, 1]);
        const b2 = blockBox(m, [2, 2], [2, 2]);
        const l1 = s.tex('A_1', { x: b1.cx, y: mb.y - 22, size: 32, color: C.blue, visible: false });
        const l2 = s.tex('A_2', { x: mb.x + mb.w + 38, y: b2.cy, size: 32, color: C.red, visible: false });
        const mx = s.tex(
          `M\\begin{bmatrix}\\col{blue}{x_1} \\\\ \\col{blue}{x_2} \\\\ \\col{red}{x_3}\\end{bmatrix} = \\begin{bmatrix}\\col{blue}{${DM_X[0]}} \\\\ \\col{blue}{${DM_X[1]}} \\\\ \\col{red}{${DM_X[2]}}\\end{bmatrix}`,
          { x: 700, y: 185, size: 38, visible: false },
        );
        const pk = s.tex('M^k = \\begin{bmatrix}A_1^k & 0 \\\\ 0 & A_2^k\\end{bmatrix}', { x: 260, y: 388, size: 38, visible: false });
        const inv = s.tex('M^{-1} = \\begin{bmatrix}A_1^{-1} & 0 \\\\ 0 & A_2^{-1}\\end{bmatrix}', { x: 690, y: 388, size: 38, visible: false });
        const a1k = s.tex(
          `A_1 = ${texMat(D1)},\\qquad A_1^k = \\begin{bmatrix}${t(D1[0][0])}^k & k\\,${t(D1[0][0])}^{k-1} \\\\ 0 & ${t(D1[0][0])}^k\\end{bmatrix}`,
          { x: 480, y: 515, size: 34, color: C.purple, visible: false },
        );
        return { m, lab, part, l1, l2, mx, pk, inv, a1k };
      },
      steps: [
        {
          say: 'Here the blocks off the diagonal are zero. So $x_1${x one} and $x_2${x two} only meet $A_1${A one}, $x_3${x three} only meets $A_2${A two}, and the two groups of coordinates never mix.',
          do: async (s, o) => {
            await s.all(o.lab.fadeIn(), o.m.fadeIn({ shift: [0, 0] }));
            await s.all(o.part.v[0].draw({ duration: 500 }), o.part.h[0].draw({ duration: 500 }));
            await s.all(tintBlock(o.m, [0, 1], [0, 1], C.blue), tintBlock(o.m, [2, 2], [2, 2], C.red), o.l1.fadeIn(), o.l2.fadeIn());
            await o.mx.write({ duration: 1300 });
          },
        },
        {
          say: 'So products, powers and inverses all go block by block: raise each diagonal block to the power, or invert each one.',
          do: async (s, o) => {
            await o.pk.write();
            await o.inv.write();
          },
        },
        {
          say: 'Keep $A_1${A one} in mind. Its powers carry the term $k\\,2^{k-1}${k times two to the k minus one} in the corner, and that pattern is the subject of the next lecture.',
          do: async (s, o) => {
            await o.l1.recolor(C.purple);
            await o.a1k.write({ duration: 1300 });
          },
        },
      ],
    },

    // 6
    {
      id: 'fill-block-inverse',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Invert this block-diagonal matrix one block at a time.',
      prompt: `$$M = ${texMat(FM)}$$ Fill in $M^{-1}$.`,
      lines: [
        [
          'M^{-1} = ',
          {
            matrix: FM_INV.map((r, i) =>
              r.map((x, j) => ({
                id: `m${i + 1}${j + 1}`,
                answer: { type: 'number', value: String(x) },
                ...(i === 2 && j === 2 ? { hint: `The $1\\times 1$ block $[${t(FB2[0][0])}]$ inverts to $[${t(FB2_INV[0][0])}]$.` } : {}),
              })),
            ),
          },
        ],
      ],
      solution: [
        `$M$ is block diagonal: a $2\\times 2$ block $${texMat(FB1)}$ and a $1\\times 1$ block $[${t(FB2[0][0])}]$. Invert each block separately; the zero blocks stay zero.`,
        `$${texMat(FB1)}^{-1} = ${texMat(FB1_INV)}$ (its determinant is $${t(det(FB1))}$: swap the diagonal, negate the off-diagonal), and $[${t(FB2[0][0])}]^{-1} = [${t(FB2_INV[0][0])}]$.`,
        `So $M^{-1} = ${texMat(FM_INV)}$.`,
      ],
    },

    // 7
    {
      id: 'block-triangular',
      title: 'Block triangular: determinants and eigenvalues',
      scene(s) {
        const m = s.matrix(T, { x: 270, y: 180, size: 34, visible: false });
        const mb = m.box();
        const lab = s.tex('T =', { x: mb.x - 62, y: 180, size: 36, visible: false });
        const part = partition(s, m, { rows: [2], cols: [2] });
        const form = s.tex('T = \\begin{bmatrix}\\col{blue}{A_{11}} & \\part{a12}{A_{12}} \\\\ \\col{muted}{0} & \\col{orange}{A_{22}}\\end{bmatrix}', { x: 700, y: 180, size: 40, visible: false });
        const dt = s.tex(`\\det T = \\det A_{11}\\cdot\\det A_{22} = ${t(T11_DET)}\\cdot ${t(T22_DET)} = \\col{green}{${t(T_DET)}}`, { x: 480, y: 370, size: 36, visible: false });
        const cp = s.tex('\\det(T - \\lambda I) = \\det(A_{11} - \\lambda I)\\,\\det(A_{22} - \\lambda I)', { x: 480, y: 450, size: 34, visible: false });
        const ev = s.tex(
          `\\lambda = \\col{purple}{${T11_EIG.map(t).join(',\\ ')}}\\ \\text{(from } A_{11}\\text{)},\\quad \\col{purple}{${T22_EIG.map(t).join(',\\ ')}}\\ \\text{(from } A_{22}\\text{)}`,
          { x: 480, y: 525, size: 34, visible: false },
        );
        return { m, lab, part, form, dt, cp, ev };
      },
      steps: [
        {
          say: 'Put a zero block below the diagonal, and $T${T} is block upper triangular.',
          do: async (s, o) => {
            await s.all(o.lab.fadeIn(), o.m.fadeIn({ shift: [0, 0] }));
            await s.all(o.part.v[0].draw({ duration: 500 }), o.part.h[0].draw({ duration: 500 }));
            colorCells(o.m, [2, 3], [0, 1], C.muted);
            await s.all(tintBlock(o.m, [2, 3], [0, 1], C.muted), o.form.write());
          },
        },
        {
          say: 'Its determinant is the product of the determinants of the diagonal blocks: $3${three} times $10${ten} is $30${thirty}. The corner block $A_{12}${A one two} never matters.',
          do: async (s, o) => {
            await s.all(tintBlock(o.m, [0, 1], [0, 1], C.blue), tintBlock(o.m, [2, 3], [2, 3], C.orange));
            await o.dt.write({ duration: 1300 });
            colorCells(o.m, [0, 1], [2, 3], C.muted);
            await s.strike([o.form, 'a12'], { color: 'yellow' });
          },
        },
        {
          say: 'Apply that to $T - \\lambda I${T minus lambda I}. Its determinant factors, so the eigenvalues of $T${T} are those of $A_{11}${A one one} together with those of $A_{22}${A two two}.',
          do: async (s, o) => {
            await o.cp.write({ duration: 1300 });
            await o.ev.write({ duration: 1200 });
          },
        },
      ],
    },

    // 8
    {
      id: 'block-inverse',
      title: 'Inverting a block triangular matrix',
      scene(s) {
        const top = s.tex(
          '\\begin{bmatrix}A_{11} & A_{12} \\\\ 0 & A_{22}\\end{bmatrix}\\begin{bmatrix}X & Y \\\\ Z & W\\end{bmatrix} = \\begin{bmatrix}I & 0 \\\\ 0 & I\\end{bmatrix}',
          { x: 480, y: 92, size: 40, visible: false },
        );
        const rows = [
          ['A_{22}Z = 0', 'Z = 0'],
          ['A_{22}W = I', 'W = A_{22}^{-1}'],
          ['A_{11}X + A_{12}Z = I', 'X = A_{11}^{-1}'],
          ['A_{11}Y + A_{12}W = 0', 'Y = -A_{11}^{-1}A_{12}A_{22}^{-1}'],
        ];
        const eqs = rows.map(([e], k) => s.tex(e, { x: 110, y: 188 + 58 * k, size: 34, anchor: [0, 0.5], visible: false }));
        const sols = rows.map(([, r], k) => s.tex(`\\Rightarrow\\ \\ ${r}`, { x: 470, y: 188 + 58 * k, size: 34, color: C.green, anchor: [0, 0.5], visible: false }));
        const fin = s.tex(
          '\\begin{bmatrix}A_{11} & A_{12} \\\\[6pt] 0 & A_{22}\\end{bmatrix}^{-1} = \\begin{bmatrix}A_{11}^{-1} & \\part{y}{-A_{11}^{-1}A_{12}A_{22}^{-1}} \\\\[10pt] 0 & A_{22}^{-1}\\end{bmatrix}',
          { x: 480, y: 485, size: 36, visible: false },
        );
        return { top, eqs, sols, fin };
      },
      steps: [
        {
          say: 'To invert a block triangular matrix, name the unknown blocks of the inverse and multiply. Matching blocks gives four equations.',
          do: async (s, o) => {
            await o.top.write({ duration: 1300 });
            await s.stagger(o.eqs.map((e) => () => e.write({ duration: 600 })), 500);
          },
        },
        {
          say: 'Start with the bottom row. The block $A_{22}${A two two} is invertible, so $Z = 0${Z equals zero} and $W = A_{22}^{-1}${W equals A two two inverse}.',
          do: async (s, o) => {
            await o.sols[0].write();
            await o.sols[1].write();
          },
        },
        {
          say: 'Then the top row. With $Z = 0${Z equals zero}, $X = A_{11}^{-1}${X equals A one one inverse}, and $Y = -A_{11}^{-1}A_{12}A_{22}^{-1}${Y equals minus A one one inverse, A one two, A two two inverse}.',
          do: async (s, o) => {
            await o.sols[2].write();
            await o.sols[3].write({ duration: 1000 });
          },
        },
        {
          say: "So solving with blocks is solving a $2 \\times 2${two by two} system whose entries don't commute. Notice the corner: it is not just $A_{12}${A one two} inverted in place.",
          do: async (s, o) => {
            await o.fin.write({ duration: 1400 });
            await s.ring([o.fin, 'y'], { color: 'yellow', shape: 'box', pad: 4 });
          },
        },
      ],
    },

    // 9
    {
      id: 'try-det-block',
      kind: 'try',
      title: 'Your turn',
      say: 'Look for the zero block before you compute anything.',
      prompt: `Find $$\\det${texMat(K)}.$$`,
      answer: { type: 'number', value: String(K_DET) },
      hint: 'The top-right $2\\times 2$ block is zero, so the matrix is block lower triangular.',
      solution: [
        `With the top-right block zero, the matrix is block lower triangular, so its determinant is the product of the determinants of the diagonal blocks.`,
        `$\\det${texMat(K11)} = ${t(K11_DET)}$ and $\\det${texMat(K22)} = ${t(K22_DET)}$.`,
        `So the determinant is $${t(K11_DET)}\\cdot ${paren(K22_DET)} = ${t(K_DET)}$. The lower-left block $${texMat(K21)}$ never enters.`,
      ],
    },

    // 10
    {
      id: 'mistake-det',
      title: 'The trap: blocks are not numbers',
      scene(s) {
        const m = s.matrix(MM, { x: 230, y: 222, size: 34 });
        const part = partition(s, m, { rows: [2], cols: [2], visible: true });
        const labels = quadLabels(s, m, ['A', 'B', 'C', 'D'], { size: 34, colors: [C.ink, C.ink, C.ink, C.ink], visible: true });
        const mb = m.box();
        const lab = s.tex('M', { x: mb.x + mb.w / 2, y: mb.y - 30, size: 34 });
        const dets = s.tex(
          `\\begin{aligned}\\det A &= ${t(dA)}, & \\det B &= ${t(dB)} \\\\ \\det C &= ${t(dC)}, & \\det D &= ${t(dD)}\\end{aligned}`,
          { x: 670, y: 222, size: 34, visible: false },
        );
        const wrong = s.tex(`\\det A\\det D - \\det B\\det C = ${t(dA)}\\cdot ${t(dD)} - ${t(dB)}\\cdot ${paren(dC)} = ${t(WRONG)}`, { x: 480, y: 404, size: 32, color: C.yellow, visible: false });
        const box = s.surround(wrong, { color: C.yellow, visible: false });
        const right = s.tex(`\\det M = \\col{green}{${t(MM_DET)}}`, { x: 480, y: 474, size: 40, visible: false });
        const rule = s.text('Zero block off the diagonal? Multiply. Otherwise, compute.', { x: 480, y: 542, size: 30, width: 860, visible: false });
        return { m, part, labels, lab, dets, wrong, box, right, rule };
      },
      steps: [
        {
          say: "Here's the trap. With four blocks, it's tempting to use the $2 \\times 2${two by two} determinant formula on the blocks: $\\det A \\det D - \\det B \\det C${det A det D minus det B det C}.",
          do: async (s, o) => {
            await o.dets.fadeIn();
            await o.wrong.write({ duration: 1300 });
            await o.box.draw();
          },
        },
        {
          say: 'That gives $3${three}. But the real determinant of $M${M} is $6${six}: blocks are not numbers.',
          do: async (s, o) => {
            await s.strike(o.wrong, { color: 'yellow' });
            await o.right.write();
            await o.right.flash({ color: C.green });
          },
        },
        {
          say: 'The safe rule: with a zero block above or below the diagonal, multiply the determinants of the diagonal blocks. Otherwise, compute.',
          do: (s, o) => o.rule.fadeIn(),
        },
      ],
    },

    // 11
    {
      id: 'wo-block-product',
      kind: 'workout',
      title: 'Work it out',
      say: 'Grab some paper and multiply these block by block, keeping the order.',
      prompt: WO_ITEM.prompt,
      answer: WO_ITEM.answer,
      hints: WO_ITEM.hints,
      solution: WO_ITEM.solution,
      generate: generateBlock,
    },

    // 12
    {
      id: 'cp-blocks',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before we wrap up, explain this in your own words.',
      prompt: 'Why can you compute the powers of a block-diagonal matrix $M = \\begin{bmatrix}A_1 & 0 \\\\ 0 & A_2\\end{bmatrix}$ one block at a time?',
      points: [
        'Block multiplication applies, because the partitions conform: the same square split on both sides',
        'Each off-diagonal block of $M\\cdot M$ is a sum of products that each contain a zero block, so it is $0$',
        'The diagonal blocks of $M^2$ are $A_1A_1$ and $A_2A_2$',
        'By induction, $M^k = \\begin{bmatrix}A_1^k & 0 \\\\ 0 & A_2^k\\end{bmatrix}$: the two groups of coordinates never interact',
      ],
    },

    // 13
    {
      id: 'summary-blocks',
      title: 'Summary',
      scene(s) {
        const xs = [170, 480, 790];
        const ms = [[A, 30], [DM, 34], [T, 30]].map(([rows, size], k) => s.matrix(rows, { x: xs[k], y: 200, size, visible: false }));
        colorCells(ms[1], [0, 1], [2, 2], C.muted);
        colorCells(ms[1], [2, 2], [0, 1], C.muted);
        colorCells(ms[2], [2, 3], [0, 1], C.muted);
        const parts = [
          partition(s, ms[0], { rows: [2], cols: [2] }),
          partition(s, ms[1], { rows: [2], cols: [2] }),
          partition(s, ms[2], { rows: [2], cols: [2] }),
        ];
        const caps = [
          'Multiply like entries, in order',
          'Block diagonal: block by block',
          'Triangular: det and λ from the diagonal',
        ].map((c, k) => s.text(c, { x: xs[k], y: 395, size: 30, width: 260, visible: false }));
        const next = s.text('Next: Jordan form', { x: 480, y: 520, size: 32, color: C.muted, visible: false });
        return { ms, parts, caps, next };
      },
      steps: [
        {
          say: 'Blocks multiply like entries when the partitions conform, always in order.',
          do: async (s, o) => {
            await s.all(o.ms[0].fadeIn({ shift: [0, 0] }), o.parts[0].v[0].draw({ duration: 500 }), o.parts[0].h[0].draw({ duration: 500 }));
            await s.all(QUADS.map(([r, c], k) => tintBlock(o.ms[0], r, c, BLOCK_COLORS[k])), o.caps[0].fadeIn());
          },
        },
        {
          say: 'A block-diagonal matrix does everything block by block: products, powers and inverses.',
          do: async (s, o) => {
            await s.all(o.ms[1].fadeIn({ shift: [0, 0] }), o.parts[1].v[0].draw({ duration: 500 }), o.parts[1].h[0].draw({ duration: 500 }));
            await s.all(tintBlock(o.ms[1], [0, 1], [0, 1], C.blue), tintBlock(o.ms[1], [2, 2], [2, 2], C.red), o.caps[1].fadeIn());
          },
        },
        {
          say: 'A block triangular matrix gets its determinant and eigenvalues from the diagonal blocks. Next: every square matrix is similar to a block-diagonal matrix of very simple blocks.',
          do: async (s, o) => {
            await s.all(o.ms[2].fadeIn({ shift: [0, 0] }), o.parts[2].v[0].draw({ duration: 500 }), o.parts[2].h[0].draw({ duration: 500 }));
            await s.all(tintBlock(o.ms[2], [0, 1], [0, 1], C.purple), tintBlock(o.ms[2], [2, 3], [2, 3], C.purple), o.caps[2].fadeIn());
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
