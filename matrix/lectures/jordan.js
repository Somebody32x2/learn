/**
 * Lecture 31 · Jordan canonical form (beyond Lay 5.4). Design: matrix/PLAN.md § 31.
 * Every matrix, chain, power and answer below is computed with core/linalg.js.
 */
import { C } from '../../lectern/src/core/stage.js';
import { F } from '../../lectern/src/core/frac.js';
import {
  mat, mul, mulVec, identity, inverse, fromCols, rref, rank, det, nullspace, eigenspace, rationalEigen, sub, scale, zeros, texMat, eqMat,
} from '../../lectern/src/core/linalg.js';

// ---------------------------------------------------------------- helpers

const t = (x) => F(x).tex({ inline: true });
const num = (A) => A.map((r) => r.map(Number));
const tup = (v) => `(${v.map(t).join(', ')})`;
const gcd = (a, b) => (b ? gcd(b, a % b) : a < 0n ? -a : a);
const minusLI = (A, l) => sub(mat(A), scale(F(l), identity(A.length)));
const isZeroVec = (v) => v.every((x) => x.zero);
const isZeroMat = (M) => M.every(isZeroVec);
const power = (A, k) => Array.from({ length: k }).reduce((P) => mul(P, A), identity(A.length));
const dimNul = (A) => A.length - rank(A);
/** A TeX label whose right edge sits `gap` px left of a mob (an `A =` before a matrix). */
function labelLeft(s, tex, mob, { gap = 12, size = 34, color, visible = false } = {}) {
  const b = mob.box();
  return s.tex(tex, { x: b.x - gap, y: b.y + b.h / 2, size, color, anchor: [1, 0.5], visible });
}
/** `A - 3I`, `A + 2I`, `A - I`, `A` (the shifted matrix, as TeX). */
const aMinus = (l, name = 'A') => {
  const v = F(l);
  if (v.zero) return name;
  const a = v.abs();
  return `${name} ${v.sign() < 0 ? '+' : '-'} ${a.eq(1) ? '' : t(a)}I`;
};
/** `3 - \lambda`, `-\lambda` (a diagonal entry of A − λI). */
const dl = (x) => (F(x).zero ? '-\\lambda' : `${t(x)} - \\lambda`);

/** v scaled to integers with no common factor, first nonzero entry positive. */
function intVec(v) {
  const l = v.reduce((a, x) => (a * x.d) / gcd(a, x.d), 1n);
  let w = v.map((x) => x.mul(F(l)).n);
  const g = w.reduce((a, x) => gcd(a, x), 0n) || 1n;
  w = w.map((x) => x / g);
  if (w.find((x) => x !== 0n) < 0n) w = w.map((x) => -x);
  return w.map((x) => F(x));
}

/** The block-diagonal matrix of Jordan blocks `[[size, λ], …]`, in that order. */
function jordan(blocks) {
  const n = blocks.reduce((s0, [k]) => s0 + k, 0);
  const J = zeros(n, n);
  let o = 0;
  for (const [k, l] of blocks) {
    for (let i = 0; i < k; i++) {
      J[o + i][o + i] = F(l);
      if (i < k - 1) J[o + i][o + i + 1] = F(1);
    }
    o += k;
  }
  return J;
}
/** `[start, size]` of every block. */
const spans = (blocks) => {
  let o = 0;
  return blocks.map(([k]) => {
    const r = [o, k];
    o += k;
    return r;
  });
};
/** `\operatorname{diag}(J_2(3), J_1(3))` */
const diagTex = (blocks) => `\\operatorname{diag}(${blocks.map(([k, l]) => `J_{${k}}(${t(l)})`).join(', ')})`;

// ---------------------------------------------------------------- stage helpers

/** Fades matrix cells on the stage clock. */
function cellsTo(s, m, cells, to, { duration = 400, delay = 0 } = {}) {
  const els = cells.map(([i, j]) => m.cell(i, j));
  let from = null;
  return s.clock.tween({
    duration,
    delay,
    start: () => (from = els.map((e) => Number(e.style.opacity || 1))),
    update: (k) => {
      from ??= els.map((e) => Number(e.style.opacity || 1));
      els.forEach((e, n) => (e.style.opacity = String(from[n] + (to - from[n]) * k)));
    },
  });
}
/** Fades a Tex part on the stage clock. */
function partOpacity(s, tex, name, to, { duration = 450, delay = 0 } = {}) {
  const els = tex.part(name);
  let from = null;
  return s.clock.tween({
    duration,
    delay,
    start: () => (from = els.map((e) => Number(e.style.opacity || 1))),
    update: (k) => {
      from ??= els.map((e) => Number(e.style.opacity || 1));
      els.forEach((e, n) => (e.style.opacity = String(from[n] + (to - from[n]) * k)));
    },
  });
}
const blockCells = ([o, k]) => {
  const out = [];
  for (let i = o; i < o + k; i++) for (let j = o; j < o + k; j++) out.push([i, j]);
  return out;
};

/**
 * Stage box of the block `[o, k]`. Cells are content-width and centered in their tracks, so the edges are taken
 * halfway between neighbouring cell centers (half a pitch past the outer ones), pulled in by `inset` px (`outer` px
 * at the brackets).
 */
function blockBox(m, [o, k], { inset = 3, outer = 9 } = {}) {
  const n = m.n;
  const hi = o + k - 1;
  const cx = (j) => m.cellBox(0, j).cx;
  const cy = (i) => m.cellBox(i, 0).cy;
  const edges = (c, out) => [
    o > 0 ? (c(o - 1) + c(o)) / 2 + inset : c(o) - (c(1) - c(0)) / 2 + out,
    hi < n - 1 ? (c(hi) + c(hi + 1)) / 2 - inset : c(hi) + (c(n - 1) - c(n - 2)) / 2 - out,
  ];
  const [x0, x1] = edges(cx, outer);
  const [y0, y1] = edges(cy, inset);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/**
 * A Jordan matrix drawn as boxes: zeros outside the blocks muted, the diagonal purple, and one `s.surround` per block
 * (hidden unless `boxed`; `boxes[b].draw()` traces it). `top` places the matrix's top edge instead of its center.
 */
function jordanMatrix(s, blocks, { x, y, top, size = 32, rowHeight, visible = false, boxed = visible, color = C.purple } = {}) {
  const J = jordan(blocks);
  const m = s.matrix(J, { x, y: y ?? 300, size, rowHeight, colGap: Math.round(size * 0.85), visible });
  if (top !== undefined) m.set({ y: top + m.box().h / 2 });
  const sp = spans(blocks);
  const blockOf = (i) => sp.findIndex(([o, k]) => i >= o && i < o + k);
  for (let i = 0; i < J.length; i++) {
    for (let j = 0; j < J.length; j++) {
      if (blockOf(i) !== blockOf(j)) m.cell(i, j).style.color = C.muted;
      else if (i === j) m.cell(i, j).style.color = C.purple;
    }
  }
  const boxes = sp.map((r) => s.surround(blockBox(m, r), { color, pad: 0, radius: 8, visible: boxed }));
  // KaTeX fonts may still be loading on a cold start (a slide link replays the beat at once): refit then.
  document.fonts?.ready.then(() => {
    if (!m.node.isConnected) return;
    sp.forEach((r, b) => {
      const bx = blockBox(m, r);
      boxes[b].setRectNow(bx.x, bx.y, bx.w, bx.h);
    });
  });
  return { m, boxes, sp };
}

// ---------------------------------------------------------------- data

/** Beat 1: the shear-like 2×2 block. */
const SH = mat([[2, 1], [0, 2]]);
const SH_EIG = rationalEigen(SH);
const SH_L = SH_EIG[0].value; // 2, twice
const SH_E = eigenspace(SH, SH_L); // (1, 0) only
if (SH_EIG.length !== 1 || SH_EIG[0].mult !== 2 || SH_E.length !== 1) throw new Error('shear eigen data');

/** Beat 2: J_3(λ) = λI + N. */
const N3 = jordan([[3, 0]]);
const N3_2 = mul(N3, N3);
const N3_3 = mul(N3_2, N3);
if (!isZeroMat(N3_3) || isZeroMat(N3_2)) throw new Error('N^3 should be the first zero power');
const N3_RANK = rank(N3); // 2
const N3_NUL = nullspace(N3); // e1
if (N3_RANK !== 2 || N3_NUL.length !== 1) throw new Error('rank N');
const J3_SYM = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? '\\lambda' : N3[i][j])));

/** Beat 4: J_4(5). */
const J45 = jordan([[4, 5]]);
const J45_EIGS = dimNul(minusLI(J45, 5)); // 1
const J45_RANK = rank(minusLI(J45, 5));

/** Beats 5 and 16: the 6×6 example. */
const B6 = [[2, 3], [1, 3], [3, -1]];

/** Beat 6: diag(J_3(2), J_1(2)) and its null space dimensions. */
const B4 = [[3, 2], [1, 2]];
const J4 = jordan(B4);
const J4_L = 2;
const J4_DIMS = [1, 2, 3].map((k) => dimNul(power(minusLI(J4, J4_L), k))); // 2, 3, 4
const J4_ROWS = [1, 2, 3].map((k) => B4.filter(([s0]) => s0 >= k).length); // dots per row: 2, 1, 1
J4_ROWS.forEach((r, k) => {
  if (J4_DIMS[k] - (k ? J4_DIMS[k - 1] : 0) !== r) throw new Error('dot diagram');
});

/** Beat 7: diag(J_2(4), J_2(4), J_1(4), J_1(7)). */
const FC_B = [[2, 4], [2, 4], [1, 4], [1, 7]];
const FC = jordan(FC_B);
const FC_L = 4;
const FC_ALG = FC.filter((r, i) => r[i].eq(FC_L)).length; // 5
const FC_GEO = dimNul(minusLI(FC, FC_L)); // 3
const FC_RANK = rank(minusLI(FC, FC_L)); // 3
const FC_MAX = Math.max(...FC_B.filter(([, l]) => l === FC_L).map(([k]) => k)); // 2

/** Beats 8–10: the worked example. */
const W = mat([[1, 1, 1], [0, 2, 0], [0, 1, 2]]);
const W_EIG = rationalEigen(W);
const W_HI = W_EIG.find((e) => e.mult === 2).value; // 2
const W_LO = W_EIG.find((e) => e.mult === 1).value; // 1
const W_ROW = 1; // row 2: two zeros
if (![0, 2].every((j) => W[W_ROW][j].zero)) throw new Error('row 2 should have two zeros');
const W_MINOR = [0, 2].map((i) => [0, 2].map((j) => (i === j ? dl(W[i][j]) : t(W[i][j]))));
const W_M = minusLI(W, W_HI);
const W_M_RED = rref(W_M);
const W_M_FWD = W_M_RED.steps.filter((st) => st.phase === 'forward');
const W_M_RANK = W_M_RED.rank; // 2
const W_BLOCKS = [[2, W_HI], [1, W_LO]];
const WJ = jordan(W_BLOCKS);
if (W_M_RANK !== 2) throw new Error('rank(A - 2I)');
const W_M2 = mul(W_M, W_M);
const W_N2 = nullspace(W_M2); // (0,1,0), (1,0,1)
const W_V2 = W_N2.find((v) => !isZeroVec(mulVec(W_M, v))); // (0, 1, 0)
const W_V1 = mulVec(W_M, W_V2); // (1, 0, 1)
const W_V3 = intVec(eigenspace(W, W_LO)[0]); // (1, 0, 0)
if (!isZeroVec(mulVec(W_M, W_V1))) throw new Error('v1 must be an eigenvector');
const WP = fromCols([W_V1, W_V2, W_V3]);
const WAP = mul(W, WP);
if (!eqMat(WAP, mul(WP, WJ))) throw new Error('AP = PJ failed');
const VCOL = [C.purple, C.purple, C.teal];
/** Beat 10: the chain in the wrong order. */
const WP_BAD = fromCols([W_V2, W_V1, W_V3]);
const WJ_BAD = mul(mul(inverse(WP_BAD), W), WP_BAD);
const BAD_CELLS = [];
WJ_BAD.forEach((r, i) => r.forEach((x, j) => i > j && !x.zero && BAD_CELLS.push([i, j])));
if (BAD_CELLS.length !== 1) throw new Error('the wrong order should put one 1 below the diagonal');

/** Beat 11: which J has rank(A − 3I) = 2 and (A − 3I)^2 = 0? */
const WJ_CANDS = { a: [[2, 3], [2, 3]], b: [[3, 3], [1, 3]], c: [[2, 3], [1, 3], [1, 3]], d: [[4, 3]] };
const WJ_INFO = Object.fromEntries(Object.entries(WJ_CANDS).map(([k, b]) => {
  const M = minusLI(jordan(b), 3);
  return [k, { rank: rank(M), sq0: isZeroMat(mul(M, M)) }];
}));
const WJ_ANS = Object.keys(WJ_INFO).filter((k) => WJ_INFO[k].rank === 2 && WJ_INFO[k].sq0);
if (WJ_ANS.length !== 1) throw new Error('try-which-j needs one answer');

/** Beat 12: J_2(2)^m. */
const J22 = jordan([[2, 2]]);
const J22_3 = power(J22, 3);
if (!J22_3[0][1].eq(3 * 2 ** 2) || !J22_3[0][0].eq(2 ** 3)) throw new Error('J^m formula');

/** Beat 13: (1, 2) entry of J_2(3)^4. */
const J23_4 = power(jordan([[2, 3]]), 4);
if (!J23_4[0][1].eq(4 * 3 ** 3)) throw new Error('m λ^(m-1)');

// ---------------------------------------------------------------- workout

/** Everything about A = PJP⁻¹ for an integer P and two blocks [[k, a], [k, b]] (a > b, sizes 2 + 1), or null. */
function woData(Pr, blocks, maxEntry) {
  const P = mat(Pr);
  if (!det(P).abs().eq(1)) return null;
  const J = jordan(blocks);
  const A = mul(mul(P, J), inverse(P));
  if (A.flat().some((x) => x.abs().cmp(F(maxEntry)) > 0)) return null;
  if (A.flat().filter((x) => x.zero).length > 4) return null;
  let exp = null;
  for (let i = 0; i < 3 && !exp; i++) {
    const others = [0, 1, 2].filter((j) => j !== i);
    if (others.every((j) => A[i][j].zero)) exp = { kind: 'row', i, others };
    else if (others.every((j) => A[j][i].zero)) exp = { kind: 'column', i, others };
  }
  if (!exp) return null;
  const big = F(blocks.find(([k]) => k === 2)[1]);
  const small = F(blocks.find(([k]) => k === 1)[1]);
  const M = minusLI(A, big);
  const M2 = mul(M, M);
  const N2 = nullspace(M2);
  const top = N2.find((v) => !isZeroVec(mulVec(M, v)));
  if (!top || top.some((x) => x.d !== 1n)) return null;
  const bottom = mulVec(M, top);
  const eig = intVec(eigenspace(A, small)[0]);
  const Q = fromCols(blocks[0][0] === 2 ? [bottom, top, eig] : [eig, bottom, top]);
  const AQ = mul(A, Q);
  if (!eqMat(AQ, mul(Q, J)) || rank(M) !== 2 || !isZeroVec(mulVec(M, bottom))) throw new Error('workout self-check');
  const ev = rationalEigen(A);
  if (!ev.find((e) => e.value.eq(big) && e.mult === 2) || !ev.find((e) => e.value.eq(small) && e.mult === 1)) throw new Error('workout eigenvalues');
  return { A, J, big, small, M, M2, N2, top, bottom, eig, Q, AQ, exp };
}

function woItem(d) {
  const { A, J, big, small, M, M2, N2, top, bottom, eig, Q, AQ, exp } = d;
  const { kind, i, others } = exp;
  const minor = others.map((r) => others.map((c) => (r === c ? dl(A[r][c]) : t(A[r][c]))));
  const minorTex = `\\begin{bmatrix}${minor.map((r) => r.join(' & ')).join(' \\\\ ')}\\end{bmatrix}`;
  const where = `${kind === 'row' ? 'Row' : 'Column'} ${i + 1}`;
  const AmB = aMinus(big);
  return {
    prompt: `Find the Jordan form $J$ of $$A = ${texMat(A)}.$$ Order the blocks by decreasing eigenvalue.`,
    answer: { type: 'matrix', value: J.map((r) => r.map(String)) },
    hints: [
      `${where} of $A - \\lambda I$ has zeros in both off-diagonal places, so expand the characteristic polynomial along it.`,
      `For the double eigenvalue $\\lambda = ${t(big)}$, find the rank of $${AmB}$: it tells you how many eigenvectors, and so how many blocks, there are.`,
    ],
    solution: [
      `${where} of $A - \\lambda I$ has two zeros, so expand along it: $$\\det(A - \\lambda I) = (${dl(A[i][i])})\\det${minorTex} = (${dl(big)})^2(${dl(small)}).$$ So $\\lambda = ${t(big)}$ is a double eigenvalue and $\\lambda = ${t(small)}$ a simple one.`,
      `$${AmB} = ${texMat(M)}$ has rank $2$, so $\\dim\\operatorname{Nul}(${AmB}) = 1$: one eigenvector for $${t(big)}$, hence one $2\\times 2$ block. The simple eigenvalue $${t(small)}$ gets a $1\\times 1$ block: $$J = ${texMat(J)}.$$`,
      `A chain for $${t(big)}$: $(${AmB})^2 = ${texMat(M2)}$ has null space spanned by ${N2.map((v) => `$${tup(v)}$`).join(' and ')}. Take $\\mathbf v = ${tup(top)}$, which is not an eigenvector: $(${AmB})\\mathbf v = ${tup(bottom)} \\neq \\mathbf 0$, and that image is the eigenvector at the bottom of the chain. For $\\lambda = ${t(small)}$, $\\operatorname{Nul}(${aMinus(small)})$ is spanned by $${tup(eig)}$.`,
      `Put the chain in bottom first, the columns in the order of the blocks of $J$: $P = ${texMat(Q)}$. Check: $AP = PJ = ${texMat(AQ)}$.`,
    ],
  };
}

const WO_DATA = woData([[1, 1, 0], [1, 0, 0], [2, 2, 1]], [[1, 3], [2, 1]], 4);
if (!WO_DATA) throw new Error('fixed workout data');
const WO_ITEM = woItem(WO_DATA);

function generateJordan(rand) {
  for (let tries = 0; tries < 5000; tries++) {
    const a = rand.int(-2, 4);
    const b = rand.int(-3, a - 1);
    const blocks = rand.int(0, 1) ? [[2, a], [1, b]] : [[1, a], [2, b]];
    if (blocks[0][0] === 2 && a === Number(W_HI) && b === Number(W_LO)) continue;
    const Pr = [0, 1, 2].map(() => [0, 1, 2].map(() => rand.int(-2, 2)));
    const d = woData(Pr, blocks, 6);
    if (d) return woItem(d);
  }
  return WO_ITEM;
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'jordan',
  title: 'Jordan canonical form',
  goals: [
    'Recognize a Jordan block $J_k(\\lambda) = \\lambda I + N$ and see why it has only one independent eigenvector',
    'Use generalized eigenvectors and Jordan chains to build $P$ with $A = PJP^{-1}$',
    'Read the Jordan form off ranks: the number of blocks for $\\lambda$ is $\\dim\\operatorname{Nul}(A - \\lambda I)$, and the jumps in $\\dim\\operatorname{Nul}(A - \\lambda I)^k$ give their sizes',
    'Compute powers of a Jordan block with the binomial theorem',
  ],
  beats: [
    // 1
    {
      id: 'shear-again',
      title: 'What diagonalization can\'t do',
      scene(s) {
        const At = s.tex(`A = ${texMat(SH)}`, { x: 210, y: 115, size: 40, visible: false });
        const ev = s.tex(`\\lambda = \\col{purple}{${t(SH_L)}},\\ \\col{purple}{${t(SH_L)}}`, { x: 210, y: 225, size: 36, visible: false });
        const es = s.tex(`E_{${t(SH_L)}} = \\operatorname{Span}\\{${SH_E.map(tup).join(', ')}\\}`, { x: 210, y: 290, size: 34, color: C.purple, visible: false });
        const noP = s.tex('A = PDP^{-1}', { x: 210, y: 375, size: 38, visible: false });
        const form = s.tex('\\begin{bmatrix}\\col{purple}{\\lambda} & \\col{yellow}{1} \\\\ 0 & \\col{purple}{\\lambda}\\end{bmatrix}', { x: 210, y: 485, size: 40, visible: false });
        const p = s.plane({ x: 665, y: 300, width: 440, range: [-1.5, 4, -1.5, 3.5], labels: false, names: ['x_1', 'x_2'], visible: false });
        const axis = p.span(SH_E[0].map(Number), { color: C.purple, width: 4, visible: false });
        const e1 = p.vector(SH_E[0].map(Number), { color: C.purple, visible: false });
        const others = [[0, 1], [1, 1]].map((v, i) => ({
          line: p.span(v, { color: C.muted, width: 2, dash: '8 6', transform: false, visible: false }),
          v: p.vector(v, { color: i ? C.red : C.blue, visible: false }),
        }));
        return { At, ev, es, noP, form, p, axis, e1, others };
      },
      steps: [
        {
          say: 'This matrix has one eigenvalue, $2${two}, counted twice. Apply it: the $x_1${x one} axis stays on its line, stretched by $2${two}, and every other direction tilts toward it.',
          do: async (s, o) => {
            await s.all(o.At.write(), o.p.draw({ duration: 900 }));
            await s.all(o.axis.draw(), o.e1.grow(), o.others.map((x) => s.all(x.line.draw(), x.v.grow())));
            await o.ev.write();
            await o.p.applyMatrix(num(SH), { duration: 1700 });
            await o.es.write();
          },
        },
        {
          say: 'So there is only one line of eigenvectors, not a basis of them. Without an eigenvector basis, no $PDP^{-1}${P D P inverse} can work.',
          do: async (s, o) => {
            await o.noP.write();
            await s.strike(o.noP, { color: 'yellow' });
          },
        },
        {
          say: 'So what is the simplest matrix similar to it? Almost diagonal: $\\lambda${lambda} on the diagonal, and a $1${one} just above it.',
          do: async (s, o) => {
            await o.form.write();
            await o.form.flash({ color: C.purple });
          },
        },
      ],
    },

    // 2
    {
      id: 'jordan-block',
      title: 'A Jordan block',
      scene(s) {
        const Jm = s.matrix(J3_SYM, { x: 330, y: 145, size: 38, visible: false });
        const Jlab = labelLeft(s, 'J_3(\\lambda) =', Jm, { size: 38 });
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            if (i === j) Jm.cell(i, j).style.color = C.purple;
            else if (j === i + 1) Jm.cell(i, j).style.color = C.yellow;
          }
        }
        const box = s.surround(Jm.rectsBox(Jm.cells.flat()), { color: C.purple, pad: 6, radius: 10, visible: false });
        const split = s.tex('= \\col{purple}{\\lambda I} + \\col{yellow}{N}', { x: 620, y: 145, size: 42, visible: false });
        const Nm = s.matrix(N3, { x: 235, y: 390, size: 34, visible: false });
        const Nlab = labelLeft(s, 'N =', Nm, { size: 36 });
        for (let i = 0; i < 2; i++) Nm.cell(i, i + 1).style.color = C.yellow;
        const chain = s.tex('\\mathbf e_3 \\xrightarrow{\\;N\\;} \\mathbf e_2 \\xrightarrow{\\;N\\;} \\col{purple}{\\mathbf e_1} \\xrightarrow{\\;N\\;} \\mathbf 0', { x: 650, y: 330, size: 42, visible: false });
        const pows = s.tex(`N^2 = ${texMat(N3_2)},\\quad N^3 = 0`, { x: 650, y: 445, size: 32, visible: false });
        const nil = s.text('nilpotent', { x: 650, y: 535, size: 30, color: C.yellow, visible: false });
        const rk = s.tex(`\\operatorname{rank}(J - \\lambda I) = ${N3_RANK}\\ \\Rightarrow\\ E_\\lambda = \\operatorname{Span}\\{\\mathbf e_1\\}`, { x: 480, y: 540, size: 32, color: C.purple, visible: false });
        return { Jlab, Jm, box, split, Nlab, Nm, chain, pows, nil, rk };
      },
      steps: [
        {
          say: 'Put $\\lambda${lambda} down the diagonal, ones just above it, and zeros everywhere else. That\'s a Jordan block, also called a Jordan box.',
          do: async (s, o) => {
            await s.all(o.Jlab.fadeIn(), o.Jm.fadeIn({ shift: [0, 0] }));
            await s.all([0, 1, 2].map((i) => o.Jm.highlightCell(i, i, C.purple, { delay: 150 * i })));
            await s.all([0, 1].map((i) => o.Jm.highlightCell(i, i + 1, C.yellow, { delay: 150 * i })));
            await o.box.draw();
          },
        },
        {
          say: 'Split it: the block is $\\lambda I${lambda I} plus a matrix $N${N} that holds only the ones. $N${N} is a shift.',
          do: async (s, o) => {
            await o.Jm.clearHighlights();
            await o.split.write();
            await s.all(o.Nlab.fadeIn(), o.Nm.fadeIn({ shift: [0, 0] }));
          },
        },
        {
          say: 'Watch what $N${N} does to the standard basis: $\\mathbf e_3${e three} goes to $\\mathbf e_2${e two}, $\\mathbf e_2${e two} goes to $\\mathbf e_1${e one}, and $\\mathbf e_1${e one} goes to zero. Each power slides the ones up a diagonal, so $N^3 = 0${N cubed equals zero}: $N${N} is nilpotent.',
          do: async (s, o) => {
            await o.chain.write({ duration: 1500 });
            await o.pows.write({ duration: 1200 });
            await o.nil.fadeIn();
          },
        },
        {
          say: 'And $J - \\lambda I${J minus lambda I} is just $N${N}. It has two pivots, so rank $2${two}, and the eigenspace is one dimensional: only the multiples of $\\mathbf e_1${e one}.',
          do: async (s, o) => {
            await s.all(o.nil.fadeOut(), o.Nm.pivot(0, 1, { color: C.yellow }), o.Nm.pivot(1, 2, { color: C.yellow, delay: 250 }));
            await o.rk.write();
          },
        },
      ],
    },

    // 3
    {
      id: 'chain',
      title: 'Generalized eigenvectors and chains',
      scene(s) {
        const card = s.defCard({
          y: 126,
          width: 880,
          kind: 'definition',
          title: 'Generalized eigenvector',
          body: 'A nonzero $\\mathbf v$ is a **generalized eigenvector** of $A$ for $\\lambda$ if $\\part{k}{(A - \\lambda I)^k\\mathbf{v} = \\mathbf{0}}$ for some $k \\ge 1$.',
          visible: false,
        });
        const chain = s.tex('\\mathbf v_3 \\xrightarrow{A - \\lambda I} \\mathbf v_2 \\xrightarrow{A - \\lambda I} \\part{v1}{\\col{purple}{\\mathbf v_1}} \\xrightarrow{A - \\lambda I} \\mathbf 0', { x: 480, y: 275, size: 42, visible: false });
        const eqs = s.tex('A\\mathbf v_1 = \\col{purple}{\\lambda}\\mathbf v_1,\\quad A\\mathbf v_2 = \\mathbf v_1 + \\col{purple}{\\lambda}\\mathbf v_2,\\quad A\\mathbf v_3 = \\mathbf v_2 + \\col{purple}{\\lambda}\\mathbf v_3', { x: 480, y: 370, size: 34, visible: false });
        const block = s.tex('A\\begin{bmatrix}\\mathbf v_1 & \\mathbf v_2 & \\mathbf v_3\\end{bmatrix} = \\begin{bmatrix}\\mathbf v_1 & \\mathbf v_2 & \\mathbf v_3\\end{bmatrix}\\begin{bmatrix}\\col{purple}{\\lambda} & 1 & 0 \\\\ 0 & \\col{purple}{\\lambda} & 1 \\\\ 0 & 0 & \\col{purple}{\\lambda}\\end{bmatrix}', { x: 480, y: 485, size: 34, visible: false });
        return { card, chain, eqs, block };
      },
      steps: [
        {
          say: 'An eigenvector dies after one application of $A - \\lambda I${A minus lambda I}. A generalized eigenvector may take a few: some power of $A - \\lambda I${A minus lambda I} kills it.',
          do: async (s, o) => {
            await o.card.reveal();
            await s.ring([o.card, 'k'], { color: 'purple', shape: 'box' });
          },
        },
        {
          say: 'Line them up in a chain. Each vector maps to the one before it, and the chain ends at a true eigenvector, $\\mathbf v_1${v one}, which goes to zero.',
          do: async (s, o) => {
            await o.chain.write({ duration: 1600 });
            await s.underline(o.chain.partBox('v1'), { color: C.purple }).draw();
          },
        },
        {
          say: 'Now rewrite each arrow as $A\\mathbf v_j = \\mathbf v_{j-1} + \\lambda\\mathbf v_j${A v j equals v j minus one, plus lambda v j}. Put the chain in the columns of a matrix, and these equations are exactly the columns of a Jordan block.',
          do: async (s, o) => {
            await o.eqs.write({ duration: 1500 });
            await o.block.write({ duration: 1500 });
            await o.block.flash({ color: C.purple });
          },
        },
      ],
    },

    // 4
    {
      id: 'try-block-eigen',
      kind: 'try',
      title: 'Your turn',
      say: 'How many independent eigenvectors does a four by four Jordan block have?',
      prompt: 'How many linearly independent eigenvectors does $J_4(5)$ (the $4\\times 4$ Jordan block with eigenvalue $5$) have?',
      answer: { type: 'number', value: String(J45_EIGS) },
      hint: 'Find the rank of $J - 5I$.',
      solution: [
        `$J - 5I = N = ${texMat(minusLI(J45, 5))}$: the shift, with nothing on the diagonal.`,
        `Its ones sit in ${J45_RANK} different rows and columns, so it has ${J45_RANK} pivots and rank $${J45_RANK}$. Then $\\dim\\operatorname{Nul}(J - 5I) = 4 - ${J45_RANK} = ${J45_EIGS}$.`,
        'So there is only one independent eigenvector: the eigenvectors are the nonzero multiples of $\\mathbf e_1$. However big the block, it holds exactly one.',
      ],
    },

    // 5
    {
      id: 'jcf-theorem',
      title: 'The Jordan canonical form',
      scene(s) {
        const card = s.defCard({
          y: 230,
          width: 880,
          kind: 'theorem',
          title: 'Jordan canonical form',
          body: 'Every $n\\times n$ matrix $A$ whose characteristic polynomial factors into linear factors (always true over $\\mathbb{C}$) is similar to a block-diagonal matrix $J = \\operatorname{diag}(J_{k_1}(\\lambda_1), \\dots, J_{k_r}(\\lambda_r))$: $A = PJP^{-1}$. $J$ is unique up to the order of the blocks.',
          visible: false,
        });
        const short = s.tex(`A = PJP^{-1},\\quad J = ${diagTex(B6)}`, { x: 480, y: 60, size: 32, visible: false });
        const g = jordanMatrix(s, B6, { x: 250, top: 110, size: 28, rowHeight: 34 });
        const labs = g.sp.map(([o, k], b) => {
          const top = g.m.cellBox(o, 0);
          const bot = g.m.cellBox(o + k - 1, 0);
          return s.tex(`J_{${B6[b][0]}}(${t(B6[b][1])})`, { x: g.m.box().x + g.m.box().w + 70, y: (top.y + bot.y + bot.h) / 2, size: 30, color: C.purple, visible: false });
        });
        const diagNote = s.tex('\\begin{gathered}\\text{diagonal } D\\text{:} \\\\ \\text{every block } 1\\times 1\\end{gathered}', { x: 730, y: 220, size: 30, visible: false });
        const cNote = s.tex('\\begin{gathered}\\lambda = a \\pm bi\\text{:} \\\\ \\text{work over } \\mathbb{C}\\end{gathered}', { x: 730, y: 400, size: 30, color: C.yellow, visible: false });
        return { card, short, ...g, labs, diagNote, cNote };
      },
      steps: [
        {
          say: 'Here is the theorem that finishes the eigenvalue story. Every square matrix whose characteristic polynomial splits into linear factors is similar to a matrix $J${J} built from Jordan blocks, and $J${J} is unique up to the order of the blocks.',
          do: (s, o) => o.card.reveal({ duration: 2200 }),
        },
        {
          say: 'Picture it: blocks down the diagonal, one eigenvalue per block, and ones only inside a block. Here two blocks share the eigenvalue $3${three}, and a three by three block holds $-1${minus one}.',
          do: async (s, o) => {
            await s.all(o.card.fadeOut(), o.short.write({ delay: 200 }));
            await o.m.fadeIn({ shift: [0, 0] });
            await s.stagger(o.boxes.map((b, i) => () => s.all(b.draw({ duration: 600 }), o.labs[i].fadeIn())), 500);
          },
        },
        {
          say: 'A diagonal matrix is the special case where every block is one by one. So diagonalizable matrices are the easy corner of this theorem.',
          do: (s, o) => o.diagNote.write({ duration: 1200 }),
        },
        {
          say: 'Real matrices with complex eigenvalues need complex numbers here. Over the reals, Lay\'s rotation scaling blocks play the same role.',
          do: (s, o) => o.cNote.write(),
        },
      ],
    },

    // 6
    {
      id: 'counting',
      title: 'Reading J from ranks',
      scene(s) {
        const g = jordanMatrix(s, B4, { x: 180, y: 260, size: 30, rowHeight: 42 });
        const mb = g.m.box();
        const lab = s.tex('J', { x: mb.x + mb.w / 2, y: mb.y - 30, size: 34, visible: false });
        const dx = [450, 515];
        const dy = [160, 225, 290];
        const dots = dy.map((y, k) => dx.slice(0, J4_ROWS[k]).map((x) => s.dot(x, y, { r: 11, color: C.muted, visible: false })));
        const rowLabs = dy.map((y, k) => s.tex(`k = ${k + 1}`, { x: 375, y, size: 30, color: C.muted, visible: false }));
        const colLabs = B4.map(([k], b) => s.tex(`J_{${k}}`, { x: dx[b], y: 355, size: 30, color: C.purple, visible: false }));
        const table = s.tex(`\\begin{array}{c|c} k & \\dim\\operatorname{Nul}(J - ${J4_L}I)^k \\\\ \\hline ${J4_DIMS.map((d, k) => `${k + 1} & \\part{d${k}}{${d}}`).join(' \\\\ ')}\\end{array}`, { x: 735, y: 230, size: 30, visible: false });
        for (let k = 0; k < 3; k++) table.part(`d${k}`).forEach((e) => (e.style.opacity = '0'));
        const rules = [
          '\\#\\{\\text{blocks for } \\lambda\\} = \\dim\\operatorname{Nul}(A - \\lambda I)',
          `\\text{sizes: } ${B4.map(([k]) => k).join(' + ')} = ${J4.length} = \\text{algebraic multiplicity}`,
          '\\begin{gathered}\\dim\\operatorname{Nul}(A - \\lambda I)^k - \\dim\\operatorname{Nul}(A - \\lambda I)^{k-1} \\\\ = \\#\\{\\text{blocks of size} \\ge k\\}\\end{gathered}',
          'A - \\lambda I = P(J - \\lambda I)P^{-1}',
        ];
        const rule = s.tex(rules[0], { x: 480, y: 470, size: 32, visible: false });
        return { lab, ...g, dots, rowLabs, colLabs, table, rules, rule };
      },
      steps: [
        {
          say: 'How do you read $J${J} off a matrix? The number of blocks for $\\lambda${lambda} is $\\dim\\operatorname{Nul}(A - \\lambda I)${the dimension of the null space of A minus lambda I}, the geometric multiplicity. Here that\'s $2${two}: two blocks, two dots in the first row.',
          do: async (s, o) => {
            await s.all(o.lab.fadeIn(), o.m.fadeIn({ shift: [0, 0] }));
            await s.all(o.boxes.map((b) => b.draw({ duration: 600 })), o.colLabs.map((l) => l.fadeIn()));
            await s.all(o.dots.flat().map((d, i) => d.draw({ delay: 60 * i })), o.rowLabs.map((l) => l.fadeIn()), o.table.fadeIn({ shift: [0, 0] }));
            await s.all(o.dots[0].map((d) => d.recolor(C.purple)), o.rowLabs[0].recolor(C.ink), partOpacity(s, o.table, 'd0', 1));
            await o.rule.write();
          },
        },
        {
          say: 'Their sizes add up to the algebraic multiplicity: $3 + 1 = 4${three plus one equals four}.',
          do: async (s, o) => {
            await o.rule.swap(o.rules[1]);
            await s.all(o.boxes.map((b) => b.indicate({ color: C.purple })));
          },
        },
        {
          say: 'Each power of $A - \\lambda I${A minus lambda I} kills one more layer. The jump in null space dimension from power $k - 1${k minus one} to power $k${k} counts the blocks of size at least $k${k}.',
          do: async (s, o) => {
            await o.rule.swap(o.rules[2]);
            for (const k of [1, 2]) {
              await s.all(o.dots[k].map((d) => d.recolor(C.purple)), o.rowLabs[k].recolor(C.ink), partOpacity(s, o.table, `d${k}`, 1));
              await s.wait(400);
            }
          },
        },
        {
          say: 'And these dimensions are the same for $A${A} and $J${J}, because $A - \\lambda I = P(J - \\lambda I)P^{-1}${A minus lambda I equals P, times J minus lambda I, times P inverse}. So you can count without knowing $P${P}.',
          do: async (s, o) => {
            await o.rule.swap(o.rules[3]);
            await o.table.flash({ color: C.green });
          },
        },
      ],
    },

    // 7
    {
      id: 'fill-counts',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Read the counts straight off this $J${J}.',
      prompt: `$J = ${diagTex(FC_B)}$, a $${FC.length}\\times ${FC.length}$ matrix.`,
      lines: [
        [`\\text{algebraic multiplicity of } ${FC_L} = `, { id: 'alg', answer: { type: 'number', value: String(FC_ALG) }, hint: 'Add the sizes of the blocks for $4$.' }],
        [`\\text{geometric multiplicity of } ${FC_L} = `, { id: 'geo', answer: { type: 'number', value: String(FC_GEO) }, hint: 'One eigenvector per block.' }],
        [`\\operatorname{rank}(J - ${FC_L}I) = `, { id: 'rank', answer: { type: 'number', value: String(FC_RANK) }, hint: `$J - ${FC_L}I$ has ${FC_ALG} zeros on its diagonal; count its pivots.` }],
        [`\\text{size of the largest block for } ${FC_L} = `, { id: 'max', answer: { type: 'number', value: String(FC_MAX) } }],
      ],
      solution: [
        `The blocks for $${FC_L}$ have sizes ${FC_B.filter(([, l]) => l === FC_L).map(([k]) => k).join(' + ')} $= ${FC_ALG}$: the algebraic multiplicity.`,
        `There are ${FC_GEO} blocks for $${FC_L}$, and each holds exactly one eigenvector, so the geometric multiplicity is $${FC_GEO}$.`,
        `$J - ${FC_L}I = ${texMat(minusLI(FC, FC_L))}$ has a $1$ in each $2\\times 2$ block and the nonzero $${t(7 - FC_L)}$ in the last position: rank $${FC_RANK}$ (and $6 - ${FC_RANK} = ${FC_GEO}$, as it should).`,
        `The largest block for $${FC_L}$ is $${FC_MAX}\\times ${FC_MAX}$.`,
      ],
    },

    // 8
    {
      id: 'worked-find-j',
      title: 'Worked example: find J',
      scene(s) {
        const Am = s.matrix(W, { x: 225, y: 165, size: 32, visible: false });
        const lab = labelLeft(s, 'A =', Am);
        const d0 = s.tex('\\det(A - \\lambda I)', { x: 625, y: 70, size: 32, visible: false });
        const d1 = s.tex(`= (${dl(W[W_ROW][W_ROW])})\\det\\begin{bmatrix}${W_MINOR.map((r) => r.join(' & ')).join(' \\\\ ')}\\end{bmatrix}`, { x: 625, y: 150, size: 32, visible: false });
        const d2 = s.tex(`= (${dl(W_HI)})^2(${dl(W_LO)})`, { x: 625, y: 230, size: 32, visible: false });
        const ev = s.tex(`\\lambda = \\col{purple}{${t(W_HI)}},\\ \\col{purple}{${t(W_HI)}},\\ \\col{teal}{${t(W_LO)}}`, { x: 625, y: 292, size: 32, visible: false });
        const Mm = s.matrix(W_M, { x: 345, y: 450, size: 34, visible: false });
        const mlab = labelLeft(s, `${aMinus(W_HI)} =`, Mm);
        const rk = s.tex(`\\begin{gathered}\\operatorname{rank} = ${W_M_RANK} \\\\ \\dim E_{${t(W_HI)}} = ${3 - W_M_RANK}\\end{gathered}`, { x: 720, y: 450, size: 32, color: C.purple, visible: false });
        const g = jordanMatrix(s, W_BLOCKS, { x: 480, y: 450, size: 36 });
        const Jlab = labelLeft(s, 'J =', g.m, { size: 36 });
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.m.cell(i, j).style.opacity = '0';
        const blabs = g.sp.map(([o, k], b) => {
          const top = g.m.cellBox(o, 0);
          const bot = g.m.cellBox(o + k - 1, 0);
          return s.tex(`J_{${W_BLOCKS[b][0]}}(${t(W_BLOCKS[b][1])})`, { x: g.m.box().x + g.m.box().w + 80, y: (top.y + bot.y + bot.h) / 2, size: 32, color: b ? C.teal : C.purple, visible: false });
        });
        return { lab, Am, d0, d1, d2, ev, mlab, Mm, rk, Jlab, ...g, blabs };
      },
      steps: [
        {
          say: 'Let\'s find $J${J} for this matrix. Row two has two zeros, so expand along it: the characteristic polynomial is $(2-\\lambda)^2(1-\\lambda)${two minus lambda, squared, times one minus lambda}.',
          do: async (s, o) => {
            await s.all(o.lab.fadeIn(), o.Am.fadeIn({ shift: [0, 0] }));
            await o.Am.highlightRow(W_ROW, C.yellow);
            await s.all(o.d0.write({ duration: 600 }), o.d1.write({ duration: 1300, delay: 300 }));
            await o.d2.write();
          },
        },
        {
          say: 'So $\\lambda = 2${lambda equals two} is a double eigenvalue. Row reduce $A - 2I${A minus two I}: two pivots, rank $2${two}, so there is only one independent eigenvector for $2${two}.',
          do: async (s, o) => {
            await s.all(o.ev.write(), o.Am.clearHighlights());
            await s.all(o.mlab.fadeIn(), o.Mm.fadeIn({ shift: [0, 0] }));
            for (const st of W_M_FWD) await o.Mm.rowOp(st);
            await o.Mm.note();
            await s.all(W_M_RED.pivots.map(([i, j], k) => o.Mm.pivot(i, j, { delay: 200 * k })));
            await o.rk.write();
          },
        },
        {
          say: 'One eigenvector for a double eigenvalue means one two by two block. The simple eigenvalue $1${one} gets a one by one block.',
          do: async (s, o) => {
            await s.all([o.mlab, o.Mm, o.rk].map((m) => m.fadeOut()));
            await s.all(o.Jlab.fadeIn(), o.m.fadeIn({ shift: [0, 0] }));
            for (let b = 0; b < o.sp.length; b++) {
              await s.all(cellsTo(s, o.m, blockCells(o.sp[b]), 1), o.boxes[b].draw({ duration: 600 }), o.blabs[b].fadeIn());
            }
            await cellsTo(s, o.m, [[0, 2], [1, 2], [2, 0], [2, 1]], 1);
          },
        },
      ],
    },

    // 9
    {
      id: 'worked-chain',
      title: 'Build P from a chain',
      scene(s) {
        const sq = s.tex(`(${aMinus(W_HI)})^2 = ${texMat(W_M2)}`, { x: 230, y: 95, size: 28, visible: false });
        const nul = s.tex(`\\operatorname{Nul} = \\operatorname{Span}\\{${W_N2.map(tup).join(', ')}\\}`, { x: 680, y: 95, size: 28, visible: false });
        const l2 = s.tex(`\\mathbf v_2 = ${tup(W_V2)}:\\quad (${aMinus(W_HI)})\\mathbf v_2 = ${tup(W_V1)} \\neq \\mathbf 0\\ \\col{yellow}{\\checkmark}`, { x: 480, y: 205, size: 32, visible: false });
        const l1 = s.tex(`\\col{purple}{\\mathbf v_1 = (${aMinus(W_HI)})\\mathbf v_2 = ${tup(W_V1)}}`, { x: 480, y: 262, size: 32, visible: false });
        const l3 = s.tex(`\\col{teal}{\\mathbf v_3 = ${tup(W_V3)}}\\ \\text{spans } \\operatorname{Nul}(${aMinus(W_LO)})`, { x: 480, y: 319, size: 32, visible: false });
        const Pm = s.matrix(WP, { x: 300, y: 460, size: 32, visible: false });
        const Plab = labelLeft(s, 'P =', Pm);
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) Pm.cell(i, j).style.opacity = '0';
        const g = jordanMatrix(s, W_BLOCKS, { x: 640, y: 460, size: 32, visible: false, boxed: false });
        const Jlab = labelLeft(s, 'J =', g.m);
        const check = s.tex(`AP = ${texMat(WAP)} = PJ\\ \\col{green}{\\checkmark}`, { x: 480, y: 262, size: 32, visible: false });
        return { sq, nul, l2, l1, l3, Plab, Pm, Jlab, J: g, check };
      },
      steps: [
        {
          say: 'Now build $P${P}. Start the chain at the top: a vector killed by $(A-2I)^2${A minus two I, squared} but not by $A - 2I${A minus two I}. $\\mathbf v_2 = (0, 1, 0)${v two equals zero, one, zero} works.',
          do: async (s, o) => {
            await o.sq.write();
            await o.nul.write();
            await o.l2.write({ duration: 1300 });
          },
        },
        {
          say: 'Apply $A - 2I${A minus two I} once, and you land on the eigenvector at the bottom of the chain: $\\mathbf v_1 = (1, 0, 1)${v one equals one, zero, one}.',
          do: (s, o) => o.l1.write({ duration: 1200 }),
        },
        {
          say: 'Add an eigenvector for $\\lambda = 1${lambda equals one}, and put the chain into $P${P} bottom first: $\\mathbf v_1${v one}, then $\\mathbf v_2${v two}, then $\\mathbf v_3${v three}.',
          do: async (s, o) => {
            await o.l3.write();
            await s.all(o.Plab.fadeIn(), o.Pm.fadeIn({ shift: [0, 0] }), o.Jlab.fadeIn(), o.J.m.fadeIn({ shift: [0, 0] }));
            for (let k = 0; k < 3; k++) {
              await s.all(cellsTo(s, o.Pm, [0, 1, 2].map((i) => [i, k]), 1), o.Pm.highlightCol(k, VCOL[k]));
              await s.wait(250);
            }
            await s.all(o.J.boxes.map((b) => b.draw({ duration: 600 })));
          },
        },
        {
          say: 'Check $AP = PJ${A P equals P J} instead of inverting $P${P}. Both sides give the same matrix.',
          do: async (s, o) => {
            await s.all([o.l1, o.l2, o.l3].map((m) => m.fadeOut()));
            await o.check.write({ duration: 1300 });
            await o.check.flash({ color: C.green });
          },
        },
      ],
    },

    // 10
    {
      id: 'mistake-chain-order',
      title: 'The trap: the chain in the wrong order',
      scene(s) {
        const Pm = s.matrix(WP_BAD, { x: 255, y: 200, size: 36 });
        const Plab = labelLeft(s, "P' =", Pm, { size: 36, visible: true });
        const Rm = s.matrix(WJ_BAD, { x: 765, y: 200, size: 36 });
        const Rlab = labelLeft(s, "P'^{-1}AP' =", Rm, { size: 36, visible: true });
        const order = s.tex('[\\,\\mathbf v_2\\ \\ \\mathbf v_1\\ \\ \\mathbf v_3\\,]', { x: 255, y: 355, size: 34, color: C.yellow });
        const orderOk = s.tex('[\\,\\mathbf v_1\\ \\ \\mathbf v_2\\ \\ \\mathbf v_3\\,]', { x: 255, y: 355, size: 34, color: C.green, visible: false });
        const start = s.tex(`\\text{start at } \\mathbf v_1\\text{:}\\quad (${aMinus(W_HI)})\\mathbf v_1 = \\mathbf 0`, { x: 480, y: 470, size: 34, visible: false });
        const fix = s.text('start outside the eigenspace', { x: 480, y: 535, size: 30, color: C.green, visible: false });
        return { Plab, Pm, Rlab, Rm, order, orderOk, start, fix };
      },
      steps: [
        {
          say: 'Here\'s the trap: put the chain in the other order, $\\mathbf v_2${v two} first. Then $P^{-1}AP${P inverse A P} has its $1${one} below the diagonal. That\'s not Jordan form.',
          do: async (s, o) => {
            await s.all(o.Pm.highlightCol(0, C.yellow), o.Pm.highlightCol(1, C.yellow));
            const [i, j] = BAD_CELLS[0];
            o.ringBad = await s.ring(o.Rm.cellBox(i, j), { color: 'yellow' });
          },
        },
        {
          say: 'The eigenvector goes first, then the vector that maps onto it. Swap them back and the $1${one} returns above the diagonal.',
          do: async (s, o) => {
            await s.all(o.ringBad.fadeOut(), o.Pm.clearHighlights(), o.order.fadeOut());
            await s.all(o.Pm.setRows(WP), o.Plab.swap('P ='), o.Rlab.swap('P^{-1}AP ='), o.orderOk.fadeIn());
            await o.Rm.setRows(WJ);
            await o.Rm.highlightCell(0, 1, C.green);
          },
        },
        {
          say: 'And the chain must start outside the eigenspace. Start at $\\mathbf v_1${v one} itself and $A - 2I${A minus two I} sends it straight to zero: no chain at all.',
          do: async (s, o) => {
            await o.start.write();
            await s.strike(o.start, { color: 'yellow' });
            await o.fix.fadeIn();
          },
        },
      ],
    },

    // 11
    {
      id: 'try-which-j',
      kind: 'try',
      title: 'Your turn',
      say: 'Use the rank and the square to pin down the blocks.',
      prompt: 'A is $4\\times 4$ with the single eigenvalue $3$, $\\operatorname{rank}(A - 3I) = 2$ and $(A - 3I)^2 = 0$. Which is its Jordan form?',
      answer: { type: 'choice', value: WJ_ANS[0] },
      choices: [
        { id: 'a', label: `$${diagTex(WJ_CANDS.a)}$`, why: `Right: two blocks give $\\operatorname{rank}(J - 3I) = ${WJ_INFO.a.rank}$, and a $2\\times 2$ shift squares to zero.` },
        { id: 'b', label: `$${diagTex(WJ_CANDS.b)}$`, why: 'A $3\\times 3$ block would make $(A - 3I)^2 \\neq 0$: $N^2$ of a $3\\times 3$ shift isn\'t zero.' },
        { id: 'c', label: `$${diagTex(WJ_CANDS.c)}$`, why: `Three blocks means three eigenvectors, so $\\operatorname{rank}(A - 3I) = ${WJ_INFO.c.rank}$, not 2.` },
        { id: 'd', label: `$${diagTex(WJ_CANDS.d)}$`, why: `One block means $\\operatorname{rank}(A - 3I) = ${WJ_INFO.d.rank}$.` },
      ],
      hint: 'The number of blocks is $4 - \\operatorname{rank}(A - 3I)$. Then ask which block sizes make the square of the shift zero.',
      solution: [
        `$\\dim\\operatorname{Nul}(A - 3I) = 4 - 2 = 2$, so there are exactly two blocks, with sizes adding to $4$: either $2 + 2$ or $3 + 1$.`,
        '$(A - 3I)^2 = 0$ means $(J - 3I)^2 = 0$. A $k\\times k$ shift has $N^2 = 0$ only when $k \\le 2$, so no block is bigger than $2\\times 2$.',
        'That leaves two $2\\times 2$ blocks: $J = \\operatorname{diag}(J_2(3), J_2(3))$.',
      ],
    },

    // 12
    {
      id: 'powers',
      title: 'Powers of a Jordan block',
      scene(s) {
        const bin = s.tex('\\begin{aligned} J^m &= (\\lambda I + N)^m \\\\ &= \\lambda^m I + m\\lambda^{m-1}N \\part{tail}{{} + \\tbinom{m}{2}\\lambda^{m-2}N^2 + \\cdots}\\end{aligned}', { x: 430, y: 105, size: 34, visible: false });
        const stop = s.tex('N^k = 0', { x: 600, y: 200, size: 32, color: C.yellow, visible: false });
        const jm = s.tex(`J_2(2)^m = \\begin{bmatrix}2^m & \\part{c}{m2^{m-1}} \\\\ 0 & 2^m\\end{bmatrix}`, { x: 255, y: 305, size: 34, visible: false });
        const j3 = s.tex(`J_2(2)^3 = ${texMat(J22_3)}\\ \\col{green}{\\checkmark}`, { x: 715, y: 305, size: 34, visible: false });
        const am = s.tex('A^m = PJ^mP^{-1}', { x: 255, y: 465, size: 36, visible: false });
        const ex = s.tex('e^{tJ} = e^{\\lambda t}\\begin{bmatrix}1 & \\part{t}{t} \\\\ 0 & 1\\end{bmatrix}', { x: 715, y: 465, size: 36, visible: false });
        return { bin, stop, jm, j3, am, ex };
      },
      steps: [
        {
          say: '$\\lambda I${Lambda I} and $N${N} commute, so the binomial theorem applies to $(\\lambda I + N)^m${lambda I plus N, to the m}.',
          do: (s, o) => o.bin.write({ duration: 1600 }),
        },
        {
          say: 'But $N${N} is nilpotent, so the sum stops: for a $k \\times k${k by k} block, every term from $N^k${N to the k} on is zero. For a two by two block, only two terms survive.',
          do: async (s, o) => {
            await o.stop.fadeIn();
            await s.strike([o.bin, 'tail'], { color: 'yellow', pad: 2 });
          },
        },
        {
          say: 'For $J_2(2)${J two of two}, the power has $2^m${two to the m} on the diagonal and $m2^{m-1}${m times two to the m minus one} in the corner. That corner grows like $m${m} times $2^m${two to the m}: the polynomial factor a missing eigenvector costs.',
          do: async (s, o) => {
            await o.jm.write({ duration: 1300 });
            await o.jm.color('c', C.yellow);
            await o.j3.write();
          },
        },
        {
          say: 'Then $A^m = PJ^mP^{-1}${A to the m equals P, J to the m, P inverse}. The same thing happens in differential equations: $te^{\\lambda t}${t e to the lambda t} solutions appear exactly when a block is bigger than one by one.',
          do: async (s, o) => {
            await o.am.write();
            await o.ex.write();
            await o.ex.color('t', C.yellow);
          },
        },
      ],
    },

    // 13
    {
      id: 'try-power',
      kind: 'try',
      title: 'Your turn',
      say: 'Use the corner formula for a power of a block.',
      prompt: 'Find the $(1, 2)$ entry of $\\begin{bmatrix}3&1\\\\0&3\\end{bmatrix}^4$.',
      answer: { type: 'number', value: String(J23_4[0][1]) },
      hint: 'The corner of $J_2(\\lambda)^m$ is $m\\lambda^{m-1}$.',
      solution: [
        `The matrix is $J_2(3) = 3I + N$. By the binomial theorem, $(3I + N)^4 = 3^4 I + 4\\cdot 3^3 N$, since $N^2 = 0$.`,
        `So the $(1, 2)$ entry is $4\\cdot 3^3 = ${t(J23_4[0][1])}$, and the full power is $${texMat(J23_4)}$.`,
        'The corner $1$ does not stay $1$: the cross terms of $(3I + N)^4$ pile up there.',
      ],
    },

    // 14
    {
      id: 'wo-jordan',
      kind: 'workout',
      title: 'Work it out',
      say: 'Grab some paper and find the Jordan form of this matrix.',
      prompt: WO_ITEM.prompt,
      answer: WO_ITEM.answer,
      hints: WO_ITEM.hints,
      solution: WO_ITEM.solution,
      generate: generateJordan,
    },

    // 15
    {
      id: 'cp-jordan',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before we wrap up, explain this in your own words.',
      prompt: 'Why does the number of Jordan blocks for $\\lambda$ equal $\\dim\\operatorname{Nul}(A - \\lambda I)$?',
      points: [
        '$A - \\lambda I = P(J - \\lambda I)P^{-1}$, so the two null spaces have the same dimension',
        '$J - \\lambda I$ is block diagonal, so its null space dimension is the sum over its blocks',
        'A block for $\\lambda$ becomes a shift $N$, whose null space is one-dimensional',
        'A block for $\\mu \\neq \\lambda$ has $\\mu - \\lambda \\neq 0$ on its diagonal, so it is invertible and contributes nothing',
        'So $\\dim\\operatorname{Nul}(A - \\lambda I)$ counts the blocks for $\\lambda$',
      ],
    },

    // 16
    {
      id: 'summary-jordan',
      title: 'Summary',
      scene(s) {
        const g = jordanMatrix(s, B6, { x: 250, y: 300, size: 28, rowHeight: 34, visible: true });
        const apj = s.tex('A = PJP^{-1}', { x: 690, y: 110, size: 44, visible: false });
        const chain = s.tex('\\mathbf v_k \\to \\cdots \\to \\mathbf v_2 \\to \\col{purple}{\\mathbf v_1} \\to \\mathbf 0', { x: 690, y: 330, size: 32, visible: false });
        const ranks = s.tex('\\dim\\operatorname{Nul}(A - \\lambda I)^k', { x: 690, y: 250, size: 34, visible: false });
        const diag = s.text('diagonalizable: all blocks 1 × 1', { x: 690, y: 410, size: 30, color: C.purple, visible: false });
        const pw = s.tex('J_2(\\lambda)^m = \\begin{bmatrix}\\lambda^m & \\col{yellow}{m\\lambda^{m-1}} \\\\ 0 & \\lambda^m\\end{bmatrix}', { x: 690, y: 505, size: 30, visible: false });
        return { ...g, apj, chain, ranks, diag, pw };
      },
      steps: [
        {
          say: 'Every square matrix, over the complex numbers, is similar to a block diagonal matrix of Jordan blocks.',
          do: async (s, o) => {
            await o.apj.write();
            await s.all(o.boxes.map((b, i) => b.indicate({ color: C.purple, delay: 150 * i })));
          },
        },
        {
          say: 'The number and sizes of the blocks come from ranks of powers of $A - \\lambda I${A minus lambda I}, and the columns of $P${P} come from chains.',
          do: async (s, o) => {
            await o.ranks.write();
            await o.chain.write({ duration: 1200 });
          },
        },
        {
          say: 'Diagonalizable is the special case of all one by one blocks. A bigger block means a missing eigenvector, and its powers pick up a factor of $m${m}.',
          do: async (s, o) => {
            await o.diag.fadeIn();
            await o.pw.write();
          },
        },
      ],
    },
  ],
};
