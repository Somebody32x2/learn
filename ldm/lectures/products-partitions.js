/**
 * Lecture 18 · Cartesian products and partitions (ldm/PLAN.md). CSE 2400 schedule: Sep 29.
 *
 * Beat design:
 *   ordered-pairs       scene    pixels (1, 4) and (4, 1) on a screen grid: sets forget order, ordered pairs keep it; equality entry by entry; repeats
 *   product-grid        scene    deployments: environments × regions as a grid of pairs; A × B, |A × B| = |A|·|B|; R × E ≠ E × R
 *   try-product         try      (multi) element of, subset of, and not-a-subset-of a product K × M
 *   tuples              scene    a build matrix O × H × M of ordered triples, 3·2·2 = 12; n-tuples and the general size
 *   powers              scene    A^n; {0, 1}^3 as eight bit triples that lose their punctuation and become strings; |A^n| = |A|^n; Z², R²
 *   wo-count            workout  size of B × O × {0, 1}^k for a test matrix (generate: sizes and k)
 *   strings             scene    tuple → string on a tape; alphabet Σ; length; n-bit strings and the 256 bytes
 *   empty-concat        scene    the empty string λ and {0, 1}^0 = {λ}; concatenation as tapes sliding together; ts ≠ st; tλ = t
 *   blanks-strings      blanks   concatenate, measure, count Σ², and {0, 1}^0
 *   disjoint            scene    jobs handed to workers: disjoint, pairwise disjoint; the trap {1,2}, {2,3}, {1,3}
 *   partitions          scene    eight print jobs sorted by status; the four conditions; a job that falls through the cracks
 *   partition-strings   scene    {0, 1}^3 partitioned by number of 1s, then by first bit; Z = evens ∪ odds
 *   try-partition       try      which collection partitions {1, …, 8} (each wrong one breaks a different condition)
 *   wo-partition        workout  is it a partition, and if not which condition fails (fixed: blocks of 3-bit strings; generate: numbers)
 *   explain-products    explain  {0, 1}^n as a product, its size, order, a partition of it
 *   recap               scene    summary
 *
 * Every product, count, string, intersection and partition verdict comes from `_sets-lib.js` (product, inter,
 * partitionCheck) and the small helpers below; the narration's numbers are asserted against them on load.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';
import { set, has, subset, inter, union, minus, product, texSet, texTuple, texEl, partitionCheck, range } from './_sets-lib.js';

// ---------------------------------------------------------------- data (computed, no DOM)

function assert(ok, msg) {
  if (!ok) throw new Error(`products-partitions: ${msg}`);
}
const tup = (...xs) => ({ tuple: xs });
const str = (t) => (t.tuple ?? t).join('');
const tt = (w) => `\\mathtt{${w}}`;

// beat `ordered-pairs`
const PIX = [
  [1, 4],
  [4, 1],
];
const GRID = { x0: 560, y0: 120, cell: 60, n: 5 };

// beat `product-grid`: deployments
const ENV = ['dev', 'test', 'prod'];
const REG = ['us', 'eu'];
const ER = product(ENV, REG);
const RE = product(REG, ENV);
assert(ER.length === 6 && ER.length === ENV.length * REG.length, 'narration says six deployments');
assert(has(RE, tup('us', 'dev')) && !has(ER, tup('us', 'dev')), 'order example');
const ENV_TEX = texSet(ENV);
const REG_TEX = texSet(REG);

// try `try-product`
const TK = [1, 2, 3];
const TM = ['get', 'put'];
const TKM = product(TK, TM);
const TP_SUB = [tup(1, 'put'), tup(3, 'get')];
const TP_CHOICES = [
  { id: 'a', label: `$${texTuple(tup(2, 'get'))} \\in K \\times M$`, ok: has(TKM, tup(2, 'get')) },
  { id: 'b', label: `$${texTuple(tup('get', 2))} \\in K \\times M$`, ok: has(TKM, tup('get', 2)) },
  { id: 'c', label: `$\\{${TP_SUB.map(texTuple).join(', ')}\\} \\subseteq K \\times M$`, ok: subset(TP_SUB, TKM) },
  { id: 'd', label: '$K \\subseteq K \\times M$', ok: subset(TK, TKM) },
];
const TP_ANSWER = TP_CHOICES.filter((c) => c.ok).map((c) => c.id);
assert(TP_ANSWER.join() === 'a,c', 'try-product answer');

// beat `tuples`: a build matrix
const OS = ['lin', 'mac', 'win'];
const HW = ['x86', 'arm'];
const MODE = ['dbg', 'rel'];
const BUILDS = product(OS, HW, MODE);
const PER_OS = HW.length * MODE.length;
assert(BUILDS.length === 12, 'narration says twelve builds');
assert(!has(BUILDS, tup('arm', 'lin', 'rel')) && has(BUILDS, tup('lin', 'arm', 'rel')), 'tuple order example');

// beat `powers`
const BITS3 = product([0, 1], [0, 1], [0, 1]);
const BITS3_STR = BITS3.map(str);
assert(BITS3.length === 8 && BITS3_STR.includes('101'), 'narration says eight triples and names 101');

// workout `wo-count`
function countItem({ m, o, k }) {
  const flags = 2 ** k;
  const n = m * o * flags;
  return {
    prompt: `A browser test matrix runs every browser in a set $B$ with $|B| = ${m}$ on every operating system in a set $O$ with $|O| = ${o}$, and for each pair it tries every on/off setting of $${k}$ feature flags. A run is an element of $B \\times O \\times \\{0, 1\\}^{${k}}$. How many runs are there?`,
    answer: { type: 'number', value: String(n) },
    hints: ['The size of a Cartesian product is the product of the sizes of its factors.', `The flag settings are the ${k}-bit strings: there are $2^{${k}}$ of them.`],
    solution: [
      `A run is an ordered triple: a browser, an operating system and a ${k}-bit string of flag settings.`,
      `$|B \\times O \\times \\{0, 1\\}^{${k}}| = |B| \\cdot |O| \\cdot 2^{${k}} = ${m} \\cdot ${o} \\cdot ${flags} = ${n}$.`,
    ],
  };
}
const WO_COUNT = countItem({ m: 3, o: 2, k: 4 });

// beat `strings`
const CAT = ['c', 'a', 't'];
const S5 = '10110';
const BYTES = 2 ** 8;
assert(S5.length === 5 && BYTES === 256, 'narration says length five and 256 bytes');

// beat `empty-concat`
const CS = '110';
const CT = '01';
const CST = CS + CT;
const CTS = CT + CS;
assert(CST === '11001' && CTS === '01110' && CST !== CTS, 'narration spells st and ts');

// blanks `blanks-strings`
const BU = 'ba';
const BV = 'cab';
const BSIG = ['a', 'b', 'c'];
const B_UV = BU + BV;
const B_VLU = BV + '' + BU;
const B_SIG2 = product(BSIG, BSIG).length;

// beat `disjoint`: jobs on workers
const WORK = [
  [1, 4, 7],
  [2, 5],
  [3, 6, 8],
];
const TRAP = [
  [1, 2],
  [2, 3],
  [1, 3],
];
const PAIRS = [
  [0, 1],
  [0, 2],
  [1, 2],
];
const WORK_CAP = PAIRS.map(([i, j]) => inter(WORK[i], WORK[j]));
const TRAP_CAP = PAIRS.map(([i, j]) => inter(TRAP[i], TRAP[j]));
const TRAP_ALL = inter(...TRAP);
assert(WORK_CAP.every((S) => !S.length) && union(...WORK).length === 8, 'disjoint: eight jobs, pairwise disjoint');
assert(TRAP_CAP.every((S) => S.length) && !TRAP_ALL.length, 'disjoint: the trap shares a job in every pair but none in all three');
const pairTex = ([i, j], S) => `W_{${i + 1}} \\cap W_{${j + 1}} = ${texSet(S)}`;
const boxTex = (S) => S.join('\\quad ');

// beat `partitions`: print jobs by status
const JOBS = range(1, 8);
const STATUS = [
  { label: 'queued', cx: 180, jobs: [1, 4, 7] },
  { label: 'printing', cx: 430, jobs: [2] },
  { label: 'done', cx: 700, jobs: [3, 5, 6, 8] },
];
const LOST = 8;
assert(partitionCheck(STATUS.map((b) => b.jobs), JOBS).ok, 'partitions: statuses partition the jobs');
assert(
  partitionCheck(
    STATUS.map((b) => minus(b.jobs, [LOST])),
    JOBS,
  ).missing.join() === String(LOST),
  'partitions: dropping job 8 breaks only the cover',
);
const SLOT4 = [
  [-40, -40],
  [40, -40],
  [-40, 40],
  [40, 40],
];
/** Stage position of the k-th element of a block centered at (cx, cy). */
const slot = (cx, cy, k, size, offs = SLOT4) => (size === 1 ? [cx, cy] : [cx + offs[k][0], cy + offs[k][1]]);
const rowPos = (i, y) => [130 + 100 * i, y];
const JOB_HOME = Object.fromEntries(STATUS.flatMap((b) => b.jobs.map((j, k) => [`j${j}`, slot(b.cx, 250, k, b.jobs.length)])));

// beat `partition-strings`
const ones = (w) => [...w].filter((c) => c === '1').length;
const BY_ONES = [0, 1, 2, 3].map((w) => BITS3_STR.filter((x) => ones(x) === w));
const BY_FIRST = ['0', '1'].map((b) => BITS3_STR.filter((x) => x[0] === b));
assert(BY_ONES.map((b) => b.length).join() === '1,3,3,1' && BY_FIRST.every((b) => b.length === 4), 'narration gives the block sizes');
assert(partitionCheck(BY_ONES, BITS3_STR).ok && partitionCheck(BY_FIRST, BITS3_STR).ok, 'string partitions');
const ONES_CX = [170, 383, 597, 810];
const FIRST_CX = [290, 670];
const ONES_POS = Object.fromEntries(BY_ONES.flatMap((b, w) => b.map((x, k) => [`s${x}`, b.length === 1 ? [ONES_CX[w], 290] : [ONES_CX[w], 210 + 80 * k]])));
const SLOT_FB = [
  [-50, -45],
  [50, -45],
  [-50, 45],
  [50, 45],
];
const FIRST_POS = Object.fromEntries(BY_FIRST.flatMap((b, i) => b.map((x, k) => [`s${x}`, slot(FIRST_CX[i], 290, k, 4, SLOT_FB)])));

// try `try-partition`
const A8 = range(1, 8);
const blocksTex = (blocks, fmt = texEl) => blocks.map((B) => (B.length ? `\\{${B.map(fmt).join(', ')}\\}` : '\\emptyset')).join(',\\; ');
/** What a partition check says, in words (markdown with math). `name(i)` names block i. */
const ORD = ['first', 'second', 'third', 'fourth', 'fifth'];
const subName = (i) => `$A_{${i + 1}}$`;
const ordName = (i) => `the ${ORD[i]} block`;
function verdictWhy(chk, fmt = texEl, name = subName) {
  if (chk.ok) return 'every block is a nonempty subset, no two blocks share an element, and together they cover the set';
  const bits = [];
  if (chk.empty.length) bits.push(`${name(chk.empty[0])} is empty`);
  if (chk.overlaps.length) {
    const [i, j, common] = chk.overlaps[0];
    bits.push(`${name(i)} and ${name(j)} share $${common.map(fmt).join(', ')}$`);
  }
  if (chk.missing.length) bits.push(`$${chk.missing.map(fmt).join(', ')}$ ${chk.missing.length === 1 ? 'is' : 'are'} in no block`);
  if (chk.inside.length) bits.push(`${name(chk.inside[0])} is not a subset of the set`);
  return bits.join(', and ');
}
const TPART = [
  { id: 'a', blocks: [[1, 2, 3], [3, 4, 5], [6, 7, 8]] },
  { id: 'b', blocks: [[1, 2, 3], [4, 5], [6, 7, 8]] },
  { id: 'c', blocks: [[1, 2], [4, 5, 6], [7, 8]] },
  { id: 'd', blocks: [[1, 2, 3, 4], [], [5, 6, 7, 8]] },
].map((c) => ({ ...c, chk: partitionCheck(c.blocks, A8) }));
const TPART_ANSWER = TPART.filter((c) => c.chk.ok).map((c) => c.id);
assert(TPART_ANSWER.length === 1, 'try-partition needs exactly one partition');

// workout `wo-partition`
const VERDICTS = ['ok', 'overlap', 'missing', 'empty'];
function verdictOf(chk) {
  const failing = [chk.overlaps.length && 'overlap', chk.missing.length && 'missing', chk.empty.length && 'empty', chk.inside.length && 'inside'].filter(Boolean);
  assert(failing.length <= 1 && !failing.includes('inside'), 'wo-partition: exactly one condition may fail');
  return failing[0] ?? 'ok';
}
function partitionItem({ A, Atex, blocks, blockDesc, fmt = texEl }) {
  const chk = partitionCheck(blocks, A);
  const v = verdictOf(chk);
  const named = blocks.map((B, i) => `$A_{${i + 1}} = ${blocksTex([B], fmt)}$${blockDesc ? ` (${blockDesc[i]})` : ''}`);
  const cond = [
    `**Subsets:** every block is a subset of $A$.`,
    chk.empty.length ? `**Nonempty:** fails, $A_{${chk.empty[0] + 1}} = \\emptyset$.` : '**Nonempty:** no block is empty.',
    chk.overlaps.length
      ? `**Pairwise disjoint:** fails, $A_{${chk.overlaps[0][0] + 1}} \\cap A_{${chk.overlaps[0][1] + 1}} = ${blocksTex([chk.overlaps[0][2]], fmt)}$.`
      : '**Pairwise disjoint:** no two blocks share an element.',
    chk.missing.length ? `**Cover:** fails, $${chk.missing.map(fmt).join(', ')}$ ${chk.missing.length === 1 ? 'is' : 'are'} in no block.` : '**Cover:** the union of the blocks is all of $A$.',
  ];
  return {
    prompt: `Let $A = ${Atex}$. Do the sets ${named.join(', ')} form a partition of $A$? If not, which condition fails?`,
    answer: { type: 'choice', value: v },
    hints: ['Check the four conditions one at a time: subsets of $A$, nonempty, pairwise disjoint (every pair), and together they cover $A$.', 'For the cover, go through $A$ element by element and find the block each one is in.'],
    solution: [...cond, v === 'ok' ? 'All four conditions hold, so this is a partition of $A$.' : `So this is not a partition: ${verdictWhy(chk, fmt)}.`],
  };
}
const WP_FIXED = partitionItem({
  A: BITS3_STR,
  Atex: '\\{0, 1\\}^3',
  blocks: [BITS3_STR.filter((x) => x[0] === '0'), BITS3_STR.filter((x) => x.at(-1) === '1'), ['100', '110']],
  blockDesc: ['the strings that start with 0', 'the strings that end with 1', 'two more strings'],
  fmt: tt,
});
assert(WP_FIXED.answer.value === 'overlap', 'wo-partition: the fixed problem has overlapping blocks');

function partitionDraw(rand) {
  const n = rand.int(6, 9);
  const A = range(1, n);
  const kind = rand.pick(VERDICTS);
  const k = rand.int(3, 4);
  const cuts = rand
    .shuffle(range(1, n - 1))
    .slice(0, k - 1)
    .sort((a, b) => a - b);
  const order = rand.shuffle(A);
  let blocks = [0, ...cuts].map((c, i) => set(order.slice(c, i + 1 < k ? cuts[i] : n))).sort((P, Q) => P[0] - Q[0]);
  if (kind === 'overlap') {
    const i = rand.int(0, k - 1);
    const j = (i + rand.int(1, k - 1)) % k;
    blocks[i] = set([...blocks[i], rand.pick(blocks[j])]);
  } else if (kind === 'missing') {
    const i = rand.pick(blocks.map((B, idx) => (B.length > 1 ? idx : -1)).filter((idx) => idx >= 0));
    blocks[i] = minus(blocks[i], [rand.pick(blocks[i])]);
  } else if (kind === 'empty') {
    blocks = [...blocks];
    blocks.splice(rand.int(1, k), 0, []);
  }
  const item = partitionItem({ A, Atex: texSet(A), blocks });
  assert(item.answer.value === kind, 'wo-partition: draw does not match its verdict');
  return item;
}

// ---------------------------------------------------------------- scene helpers

const recapItem = (s, str0, y, color = C.ink) => s.text(str0, { x: 80, y, size: 32, anchor: [0, 0.5], width: 820, align: 'left', color, visible: false });

// ---------------------------------------------------------------- lecture

export default {
  id: 'products-partitions',
  title: 'Cartesian products and partitions',
  goals: [
    'Tell ordered pairs and tuples from sets, and decide when two tuples are equal.',
    'List and count Cartesian products of two or more sets, including powers $A^n$.',
    'Use strings over an alphabet: length, $\\{0, 1\\}^n$, the empty string $\\lambda$ and concatenation.',
    'Decide whether sets are pairwise disjoint and whether a collection is a partition, and build partitions, including of sets of strings.',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'ordered-pairs',
      title: 'Order matters',
      scene(s) {
        const { x0, y0, cell, n } = GRID;
        const cells = [];
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) cells.push(s.rect(x0 + c * cell, y0 + r * cell, cell, cell, { color: C.muted, width: 2, visible: false }));
        const colLab = range(0, n - 1).map((c) => s.text(String(c), { x: x0 + (c + 0.5) * cell, y: y0 - 24, size: 30, color: C.muted, visible: false }));
        const rowLab = range(0, n - 1).map((r) => s.text(String(r), { x: x0 - 24, y: y0 + (r + 0.5) * cell, size: 30, color: C.muted, visible: false }));
        const grid = s.group(...cells, ...colLab, ...rowLab);
        const [p1, p2] = PIX.map(([c, r], i) => s.rect(x0 + c * cell, y0 + r * cell, cell, cell, { color: i ? C.red : C.blue, fill: i ? FILL.red : FILL.blue, width: 4, visible: false }));
        const axes = s.tex('(x, y) = (\\text{column}, \\text{row})', { x: x0 + (n * cell) / 2, y: y0 + n * cell + 36, size: 30, color: C.muted, visible: false });
        const setEq = s.tex(`${texSet(PIX[0])} = ${texSet(PIX[1])}`, { x: 280, y: 110, size: 36, visible: false });
        const pairNe = s.tex(`\\col{blue}{${texTuple(PIX[0])}} \\ne \\col{red}{${texTuple(PIX[1])}}`, { x: 280, y: 175, size: 36, visible: false });
        const card = s.defCard({ x: 280, y: 300, width: 420, title: false, body: 'An **ordered pair** $(x, y)$ has a first entry $x$ and a second entry $y$.', visible: false });
        const rule = s.tex('(a, b) = (c, d) \\iff a = c \\land b = d', { x: 280, y: 425, size: 30, visible: false });
        const rep = s.tex('(2, 2) \\text{ is a pair};\\;\\; \\{2, 2\\} = \\{2\\}', { x: 280, y: 495, size: 30, visible: false });
        return { grid, p1, p2, axes, setEq, pairNe, card, rule, rep };
      },
      steps: [
        {
          say: 'A set forgets order: $\\{1, 4\\}${the set one, four} and $\\{4, 1\\}${the set four, one} are the same set. But on a screen, the pixel in column one, row four is not the pixel in column four, row one.',
          do: async (s, o) => {
            await s.all(o.setEq.write(), o.grid.fadeIn({ shift: [0, 0] }));
            await o.p1.fadeIn({ shift: [0, 0] });
            await o.p2.fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'So we need an object that remembers order: the ordered pair, written with parentheses. In $(x, y)${x, y}, $x${x} is the first entry and $y${y} is the second.',
          do: async (s, o) => {
            await o.pairNe.write();
            await s.all(o.card.reveal(), o.axes.fadeIn());
          },
        },
        {
          say: 'Two ordered pairs are equal only when they match entry by entry: first with first, and second with second.',
          do: (s, o) => o.rule.write(),
        },
        {
          say: 'A pair may also repeat an entry. $(2, 2)${two, two} is a perfectly good pair, while the set $\\{2, 2\\}${two, two} is just the set containing two.',
          do: (s, o) => o.rep.write(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'product-grid',
      title: 'The Cartesian product',
      scene(s) {
        const sets = s.tex(`E = ${ENV_TEX} \\qquad R = ${REG_TEX}`, { x: 480, y: 55, size: 32, visible: false });
        const colX = [420, 660];
        const rowY = [195, 260, 325];
        const corner = s.tex('\\times', { x: 170, y: 125, size: 32, color: C.muted, visible: false });
        const rowHead = ENV.map((e, i) => s.tex(texEl(e), { x: 170, y: rowY[i], size: 32, color: C.blue, visible: false }));
        const colHead = REG.map((r, j) => s.tex(texEl(r), { x: colX[j], y: 125, size: 32, color: C.red, visible: false }));
        const hLine = s.line(90, 158, 780, 158, { color: C.muted, width: 2, visible: false });
        const vLine = s.line(250, 100, 250, 360, { color: C.muted, width: 2, visible: false });
        const cells = ER.map((t, k) => s.tex(texTuple(t), { x: colX[k % REG.length], y: rowY[Math.floor(k / REG.length)], size: 32, visible: false }));
        const def = s.tex('E \\times R = \\{(e, r) : e \\in E,\\ r \\in R\\}', { x: 480, y: 430, size: 34, visible: false });
        const count = s.tex(`|E \\times R| = |E| \\cdot |R| = ${ENV.length} \\cdot ${REG.length} = ${ER.length}`, { x: 480, y: 505, size: 34, visible: false });
        return { sets, corner, rowHead, colHead, hLine, vLine, cells, def, count };
      },
      steps: [
        {
          say: 'Now pair up two whole sets. A deployment picks an environment from $E${E}, dev, test or prod, and a region from $R${R}, U S or E U.',
          do: async (s, o) => {
            await o.sets.write();
            await s.all(o.hLine.fadeIn({ shift: [0, 0] }), o.vLine.fadeIn({ shift: [0, 0] }), o.corner.fadeIn({ shift: [0, 0] }));
            await s.stagger([...o.rowHead, ...o.colHead].map((m) => () => m.fadeIn()), 160);
          },
        },
        {
          say: 'Fill the grid: the row gives the first entry, and the column gives the second. Each cell is one ordered pair.',
          do: (s, o) => s.stagger(o.cells.map((c) => () => c.fadeIn({ shift: [0, 8] })), 300),
        },
        {
          say: 'The whole grid is the Cartesian product $E \\times R${E cross R}: every ordered pair whose first entry comes from $E${E} and whose second entry comes from $R${R}.',
          do: (s, o) => o.def.write(),
        },
        {
          say: 'Counting is the area of the grid: three rows times two columns is six pairs. In general, the size of $A \\times B${A cross B} is the size of $A${A} times the size of $B${B}.',
          do: async (s, o) => {
            await o.count.write();
            await o.count.indicate({ color: C.green });
          },
        },
        {
          say: 'Flip the order and you get $R \\times E${R cross E}, whose pairs start with a region. Same size, different set: $(\\text{us}, \\text{dev})${U S, dev} belongs to $R \\times E${R cross E}, but not to $E \\times R${E cross R}.',
          do: async (s, o) => {
            await o.def.swap(`${texTuple(tup('us', 'dev'))} \\in R \\times E, \\text{ but } ${texTuple(tup('us', 'dev'))} \\notin E \\times R`);
            await o.count.swap(`|R \\times E| = ${RE.length}, \\text{ yet } R \\times E \\ne E \\times R`);
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'try-product',
      kind: 'try',
      title: 'Elements of a product',
      say: 'Select every true statement. Check the order of each pair, and check what kind of thing each side is.',
      prompt: `Let $K = ${texSet(TK)}$ (keys) and $M = ${texSet(TM)}$ (methods). Which statements are true?`,
      answer: { type: 'multi', value: TP_ANSWER },
      choices: TP_CHOICES.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: 'True: the first entry $2$ is in $K$ and the second entry is in $M$.',
          b: 'False: the first entry of a pair in $K \\times M$ must come from $K$. This pair is in $M \\times K$ instead.',
          c: 'True: both pairs have first entry in $K$ and second entry in $M$, so the set of them is a subset of $K \\times M$.',
          d: 'False: the elements of $K$ are numbers, and the elements of $K \\times M$ are ordered pairs. A set is never automatically a subset of its product.',
        }[c.id],
      })),
      hint: 'An element of $K \\times M$ is an ordered pair: first entry from $K$, second from $M$.',
      solution: [
        `$K \\times M$ has $${TK.length} \\cdot ${TM.length} = ${TKM.length}$ elements, all ordered pairs $(k, m)$ with $k \\in K$ and $m \\in M$.`,
        '$(2, \\text{get})$ is one of them, and so are both pairs in the set of statement (c), which makes that set a subset.',
        '$(\\text{get}, 2)$ has its entries in the wrong order, and $K$ is not a subset because its elements are not pairs at all.',
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'tuples',
      title: 'Triples and n-tuples',
      scene(s) {
        const sets = [
          s.tex(`O = ${texSet(OS)}`, { x: 200, y: 60, size: 30, visible: false }),
          s.tex(`H = ${texSet(HW)}`, { x: 525, y: 60, size: 30, visible: false }),
          s.tex(`M = ${texSet(MODE)}`, { x: 800, y: 60, size: 30, visible: false }),
        ];
        const def = s.tex('O \\times H \\times M = \\{(o, h, m) : o \\in O,\\ h \\in H,\\ m \\in M\\}', { x: 480, y: 140, size: 30, visible: false });
        const colX = [190, 480, 770];
        const triples = BUILDS.map((t, k) => s.tex(texTuple(t), { x: colX[Math.floor(k / PER_OS)], y: 225 + 58 * (k % PER_OS), size: 30, visible: false }));
        const count = s.tex(`|O \\times H \\times M| = ${OS.length} \\cdot ${HW.length} \\cdot ${MODE.length} = ${BUILDS.length}`, { x: 480, y: 495, size: 34, visible: false });
        return { sets, def, triples, count };
      },
      steps: [
        {
          say: 'Products work for more than two sets. A build server compiles every combination of operating system, hardware architecture and build mode.',
          do: (s, o) => s.stagger(o.sets.map((m) => () => m.fadeIn()), 350),
        },
        {
          say: 'Each build is an ordered triple, like $(\\text{lin}, \\text{arm}, \\text{rel})${Linux, arm, release}. All of them together form $O \\times H \\times M${O cross H cross M}.',
          do: async (s, o) => {
            await o.def.write();
            await s.stagger(o.triples.map((m) => () => m.fadeIn({ shift: [0, 8] })), 140);
          },
        },
        {
          say: 'Three choices, then two, then two: three times two times two is twelve builds.',
          do: async (s, o) => {
            await o.count.write();
            await o.count.indicate({ color: C.green });
          },
        },
        {
          say: 'In general, a product of $n${n} sets holds ordered n-tuples, and its size is the product of the sizes. Order still matters: arm, Linux, release is not a build here at all.',
          do: async (s, o) => {
            await o.count.swap('|A_1 \\times A_2 \\times \\cdots \\times A_n| = |A_1| \\cdot |A_2| \\cdots |A_n|');
            await o.def.swap(`${texTuple(tup('arm', 'lin', 'rel'))} \\notin O \\times H \\times M`);
            await o.def.indicate({ color: C.yellow });
          },
        },
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'powers',
      title: 'Powers of a set',
      scene(s) {
        const def = s.tex('A^n = \\underbrace{A \\times A \\times \\cdots \\times A}_{n \\text{ copies}}', { x: 480, y: 85, size: 36, visible: false });
        const xs = [165, 375, 585, 795];
        const trip = BITS3.map((t, k) => s.tex(texTuple(t), { x: xs[k % 4], y: 200 + 62 * Math.floor(k / 4), size: 34, visible: false }));
        const count = s.tex(`|\\{0, 1\\}^3| = 2 \\cdot 2 \\cdot 2 = ${BITS3.length}`, { x: 480, y: 340, size: 34, visible: false });
        const gen = s.tex('|A^n| = |A|^n', { x: 480, y: 415, size: 34, color: C.green, visible: false });
        const inf = s.tex('\\mathbb{Z}^2 = \\mathbb{Z} \\times \\mathbb{Z}: \\text{integer grid points}, \\quad \\mathbb{R}^2: \\text{the plane}', { x: 480, y: 495, size: 30, visible: false });
        return { def, trip, count, gen, inf };
      },
      steps: [
        {
          say: 'Multiply a set by itself and you get powers. $A^n${A to the n} means $n${n} copies of $A${A}, so its elements are ordered n-tuples with every entry taken from $A${A}.',
          do: (s, o) => o.def.write(),
        },
        {
          say: 'Take the two bits, zero and one. $\\{0, 1\\}^3${zero one, cubed} holds every triple of bits: two choices, three times, so eight triples.',
          do: async (s, o) => {
            await s.stagger(o.trip.map((m) => () => m.fadeIn({ shift: [0, 8] })), 180);
            await o.count.write();
          },
        },
        {
          say: 'Now drop the parentheses and commas. Each triple becomes a three-bit string, like one zero one: a string is just a tuple written compactly.',
          do: (s, o) => s.stagger(o.trip.map((m, k) => () => m.swap(tt(BITS3_STR[k]))), 160),
        },
        {
          say: 'In general, $|A^n| = |A|^n${the size of A to the n is the size of A, to the n}. Powers of infinite sets work too: $\\mathbb{Z}^2${Z squared} is the grid of integer points, and $\\mathbb{R}^2${R squared} is the whole plane.',
          do: async (s, o) => {
            await o.gen.write();
            await o.inf.write();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-count',
      kind: 'workout',
      title: 'Count the test runs',
      say: 'Write each run as a tuple first, then count with the product rule.',
      prompt: WO_COUNT.prompt,
      answer: WO_COUNT.answer,
      hints: WO_COUNT.hints,
      solution: WO_COUNT.solution,
      generate(rand) {
        return countItem({ m: rand.int(2, 5), o: rand.int(2, 4), k: rand.int(2, 5) });
      },
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'strings',
      title: 'Strings',
      scene(s) {
        const tuple = s.tex(texTuple(CAT.map(tt)), { x: 480, y: 80, size: 40, visible: false });
        const word = s.tex(`\\text{the string } ${tt(CAT.join(''))}`, { x: 480, y: 80, size: 40, visible: false });
        const cat = s.tape({ x: 480, y: 200, cells: CAT, ends: false, size: 36, visible: false });
        const bin = s.tape({ x: 480, y: 200, cells: [...S5], ends: false, size: 36, visible: false });
        const half = (S5.length * 64) / 2;
        const brace = s.brace(480 - half, 245, 480 + half, 245, { label: `|s| = ${S5.length}`, side: 'below', size: 30, visible: false });
        const sigma = s.tex('\\Sigma = \\{\\mathtt{a}, \\mathtt{b}, \\ldots, \\mathtt{z}\\} \\quad \\text{or} \\quad \\Sigma = \\{0, 1\\}', { x: 480, y: 360, size: 32, visible: false });
        const mem = s.tex(`s = ${tt(S5)} \\in \\{0, 1\\}^{${S5.length}}`, { x: 480, y: 430, size: 32, visible: false });
        const bytes = s.tex(`|\\{0, 1\\}^8| = 2^8 = ${BYTES} \\text{ bytes}`, { x: 480, y: 505, size: 32, color: C.green, visible: false });
        return { tuple, word, cat, bin, brace, sigma, mem, bytes };
      },
      steps: [
        {
          say: 'When every entry is a symbol, we drop the punctuation. The tuple c, a, t is written as the string cat: a sequence of symbols, one per cell.',
          do: async (s, o) => {
            await o.tuple.write();
            await o.cat.fadeIn({ shift: [0, 0] });
            await s.all(o.tuple.fadeOut(), o.word.fadeIn({ shift: [0, 0] }));
          },
        },
        {
          say: 'The set of allowed symbols is the alphabet, usually called $\\Sigma${sigma}. For text it might be the lowercase letters, and for binary strings it is $\\{0, 1\\}${zero and one}.',
          do: (s, o) => o.sigma.write(),
        },
        {
          say: 'The length of a string counts its symbols. The binary string one zero one one zero has length five, so it belongs to $\\{0, 1\\}^5${zero one, to the fifth}.',
          do: async (s, o) => {
            await s.all(o.cat.fadeOut(), o.word.fadeOut());
            await o.bin.fadeIn({ shift: [0, 0] });
            await o.brace.draw();
            await o.mem.write();
          },
        },
        {
          say: 'Binary strings of length $n${n} are called n-bit strings, and there are $2^n${two to the n} of them. A byte is an 8-bit string, so there are 256 different bytes.',
          do: async (s, o) => {
            await o.bytes.write();
            await o.bytes.indicate({ color: C.green });
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'empty-concat',
      title: 'The empty string and concatenation',
      scene(s) {
        const lam = s.tex('|\\lambda| = 0, \\qquad \\{0, 1\\}^0 = \\{\\lambda\\}', { x: 480, y: 70, size: 36, visible: false });
        const sT = s.tape({ x: 300, y: 225, cells: [...CS], ends: false, size: 36, visible: false });
        const tT = s.tape({ x: 620, y: 225, cells: [...CT], ends: false, size: 36, visible: false });
        const sL = s.tex('s', { x: 300, y: 160, size: 34, color: C.blue, visible: false });
        const tL = s.tex('t', { x: 620, y: 160, size: 34, color: C.red, visible: false });
        const st = s.tex(`st = ${tt(CST)}, \\qquad |st| = |s| + |t| = ${CS.length} + ${CT.length} = ${CST.length}`, { x: 480, y: 320, size: 32, visible: false });
        const ts = s.tex(`ts = ${tt(CTS)} \\ne st`, { x: 480, y: 400, size: 32, visible: false });
        const id = s.tex('t\\lambda = \\lambda t = t', { x: 480, y: 480, size: 32, color: C.green, visible: false });
        return { lam, sT, tT, sL, tL, st, ts, id };
      },
      steps: [
        {
          say: 'Exactly one string has length zero: the empty string, written $\\lambda${lambda}. So $\\{0, 1\\}^0${zero one, to the zero} is not empty: it is the set containing $\\lambda${lambda}.',
          do: (s, o) => o.lam.write(),
        },
        {
          say: 'Concatenation glues two strings end to end. With $s${s} equal to one one zero and $t${t} equal to zero one, $st${s t} is one one zero zero one, and the lengths add.',
          do: async (s, o) => {
            await s.all(o.sT.fadeIn({ shift: [0, 0] }), o.tT.fadeIn({ shift: [0, 0] }), o.sL.fadeIn(), o.tL.fadeIn());
            const half = 64 * (CS.length + CT.length) / 2;
            const sx = 480 - half + (64 * CS.length) / 2;
            const tx = 480 + half - (64 * CT.length) / 2;
            await s.all(o.sT.moveTo(sx, 225), o.sL.moveTo(sx, 160), o.tT.moveTo(tx, 225), o.tL.moveTo(tx, 160));
            await o.st.write();
          },
        },
        {
          say: 'Order matters again: $ts${t s} is zero one one one zero, a different string.',
          do: (s, o) => o.ts.write(),
        },
        {
          say: 'Gluing on the empty string changes nothing: $t\\lambda = \\lambda t = t${t lambda equals lambda t equals t}. It plays the part that zero plays in addition.',
          do: async (s, o) => {
            await o.id.write();
            await o.lam.indicate({ color: C.green });
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-strings',
      kind: 'blanks',
      title: 'Work with strings',
      say: 'Fill in each blank. Type strings without spaces.',
      prompt: `Let $\\Sigma = ${texSet(BSIG.map(tt))}$, $u = ${tt(BU)}$ and $v = ${tt(BV)}$. Fill in the blanks (type strings as plain letters, like \`abc\`).`,
      lines: [
        ['uv = ', { id: 'uv', answer: { type: 'text', accept: [B_UV] }, hint: 'Write $u$, then $v$ right after it.' }],
        ['|uv| = ', { id: 'len', answer: { type: 'number', value: String(B_UV.length) }, hint: 'Lengths add: $|uv| = |u| + |v|$.' }],
        ['v\\lambda u = ', { id: 'vlu', answer: { type: 'text', accept: [B_VLU] }, hint: 'The empty string $\\lambda$ adds nothing.' }],
        ['|\\Sigma^2| = ', { id: 'sq', answer: { type: 'number', value: String(B_SIG2) }, hint: 'A string of length 2 picks a symbol for each of two positions.' }],
        [
          '\\{0, 1\\}^0 = ',
          { id: 'zero', chips: ['\\{\\lambda\\}', '\\emptyset', '\\lambda', '\\{0\\}'], answer: '\\{\\lambda\\}', hint: 'How many strings have length $0$? The answer is a set of strings.' },
        ],
      ],
      solution: [
        `$uv = ${tt(B_UV)}$, and $|uv| = ${BU.length} + ${BV.length} = ${B_UV.length}$.`,
        `$v\\lambda u = vu = ${tt(B_VLU)}$: the empty string disappears in a concatenation.`,
        `$|\\Sigma^2| = |\\Sigma|^2 = ${BSIG.length}^2 = ${B_SIG2}$.`,
        '$\\{0, 1\\}^0 = \\{\\lambda\\}$: exactly one string has length $0$. It is a set with one element, not the empty set.',
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'disjoint',
      title: 'Disjoint and pairwise disjoint',
      scene(s) {
        const xs = [170, 480, 790];
        const boxes = xs.map((x) => s.rect(x - 120, 170, 240, 110, { color: C.muted, radius: 14, width: 3, visible: false }));
        const labels = xs.map((x, i) => s.tex(`W_{${i + 1}}`, { x, y: 140, size: 32, color: C.blue, visible: false }));
        const jobs = xs.map((x, i) => s.tex(boxTex(WORK[i]), { x, y: 225, size: 36, visible: false }));
        const trapJobs = xs.map((x, i) => s.tex(boxTex(TRAP[i]), { x, y: 225, size: 36, color: C.yellow, visible: false }));
        const checks = xs.map((x, k) => s.tex(pairTex(PAIRS[k], WORK_CAP[k]), { x, y: 350, size: 30, visible: false }));
        const all3 = s.tex(`W_1 \\cap W_2 \\cap W_3 = ${texSet(TRAP_ALL)}`, { x: 480, y: 430, size: 32, visible: false });
        const stamp = s.stamp('not pairwise disjoint', { x: 480, y: 510, color: 'red', size: 30 });
        return { boxes, labels, jobs, trapJobs, checks, all3, stamp };
      },
      steps: [
        {
          say: 'Two sets are disjoint when they share nothing: their intersection is empty. A scheduler hands eight jobs to three workers, and no job may go to two workers.',
          do: async (s, o) => {
            await s.all(...o.boxes.map((b, i) => b.fadeIn({ shift: [0, 0], delay: i * 150 })), ...o.labels.map((l, i) => l.fadeIn({ delay: i * 150 })));
            await s.stagger(o.jobs.map((m) => () => m.fadeIn()), 250);
          },
        },
        {
          say: 'For a whole list of sets, the condition is pairwise disjoint: every two different sets in the list are disjoint. Three workers make three pairs, and all three intersections are empty.',
          do: async (s, o) => {
            await s.stagger(o.checks.map((m) => () => m.write()), 500);
            await s.all(o.checks.map((m) => m.recolor(C.green)));
          },
        },
        {
          say: 'Here is the trap. Give the workers jobs one and two, two and three, and three and one. No job belongs to all three workers, yet every pair of workers shares a job.',
          do: async (s, o) => {
            await s.all(...o.jobs.map((m) => m.fadeOut()), ...o.trapJobs.map((m) => m.fadeIn({ shift: [0, 0] })));
            await s.all(o.checks.map((m, k) => m.swap(`\\col{red}{${pairTex(PAIRS[k], TRAP_CAP[k])}}`)));
            await o.all3.write();
          },
        },
        {
          say: 'An empty intersection of all the sets at once is a much weaker condition. Pairwise disjoint means checking every pair.',
          do: (s, o) => o.stamp.slam(),
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'partitions',
      title: 'Partitions',
      scene(s) {
        const g = s.graph({
          x: 0,
          y: 0,
          nodes: JOBS.map((j, i) => [`j${j}`, ...rowPos(i, 250)]),
          labels: Object.fromEntries(JOBS.map((j) => [`j${j}`, String(j)])),
          nodeR: 28,
          size: 30,
          visible: false,
        });
        const boxes = STATUS.map((b) => s.rect(b.cx - 95, 165, 190, 170, { color: C.muted, radius: 16, width: 3, visible: false }));
        const labels = STATUS.map((b) => s.text(b.label, { x: b.cx, y: 135, size: 30, color: C.blue, visible: false }));
        const card = s.defCard({
          y: 470,
          width: 880,
          title: 'Partition',
          body: '$A_1, \\ldots, A_k$ **partition** $A$ when every $A_i \\subseteq A$, no $A_i$ is empty, the $A_i$ are pairwise disjoint, and $\\part{cover}{A_1 \\cup \\cdots \\cup A_k = A}$.',
          visible: false,
        });
        return { g, boxes, labels, card };
      },
      steps: [
        {
          say: 'A partition cuts a set into pieces so that every element lands in exactly one piece. Here are eight print jobs, sorted by status.',
          do: async (s, o) => {
            await o.g.build({ gap: 90 });
            await s.all(o.g.moveNodes(JOB_HOME, { duration: 1100 }), ...o.boxes.map((b) => b.fadeIn({ shift: [0, 0] })), ...o.labels.map((l) => l.fadeIn()));
          },
        },
        {
          say: 'Four conditions make it a partition: every block is a subset of the set, no block is empty, the blocks are pairwise disjoint, and together they cover the whole set.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Break the last condition and a job falls through the cracks: if job eight is in no block at all, this is no longer a partition.',
          do: async (s, o) => {
            await s.all(o.g.moveNodes({ [`j${LOST}`]: [870, 250] }, { duration: 900 }), o.g.highlightNodes([`j${LOST}`], 'red'));
            o.ring = s.ring([o.card, 'cover'], { color: 'red', shape: 'box' });
            await o.ring;
          },
        },
        {
          say: 'Put it back, and each job again has exactly one status. A block with no jobs in it, say “cancelled”, would not be allowed either.',
          do: async (s, o) => {
            await s.all(o.g.moveNodes({ [`j${LOST}`]: JOB_HOME[`j${LOST}`] }, { duration: 900 }), o.ring.fadeOut());
            await o.g.clear();
            await o.g.highlightNodes(
              JOBS.map((j) => `j${j}`),
              'green',
            );
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'partition-strings',
      title: 'Partitioning strings',
      scene(s) {
        const g = s.graph({
          x: 0,
          y: 0,
          nodes: BITS3_STR.map((x, i) => [`s${x}`, ...rowPos(i, 270)]),
          labels: Object.fromEntries(BITS3_STR.map((x) => [`s${x}`, x])),
          nodeR: 30,
          size: 30,
          visible: false,
        });
        const boxes = ONES_CX.map((cx) => s.rect(cx - 80, 165, 160, 250, { color: C.muted, radius: 16, width: 3, visible: false }));
        const labels = ONES_CX.map((cx, w) => s.text(w === 1 ? '1 one' : `${w} ones`, { x: cx, y: 135, size: 30, color: C.blue, visible: false }));
        const fbLabels = FIRST_CX.map((cx, i) => s.text(`starts with ${i}`, { x: cx, y: 170, size: 30, color: C.blue, visible: false }));
        const sum = s.tex(`${BY_ONES.map((b) => b.length).join(' + ')} = ${BITS3_STR.length} = |\\{0, 1\\}^3|`, { x: 480, y: 470, size: 34, visible: false });
        const ints = s.tex('\\mathbb{Z} = \\{\\ldots, -2, 0, 2, \\ldots\\} \\cup \\{\\ldots, -1, 1, 3, \\ldots\\}', { x: 480, y: 535, size: 30, visible: false });
        return { g, boxes, labels, fbLabels, sum, ints };
      },
      steps: [
        {
          say: 'Partitions come up constantly with strings. Sort the eight 3-bit strings by how many ones each one contains.',
          do: async (s, o) => {
            await o.g.build({ gap: 90 });
            await s.all(o.g.moveNodes(ONES_POS, { duration: 1100 }), ...o.boxes.map((b) => b.fadeIn({ shift: [0, 0] })), ...o.labels.map((l) => l.fadeIn()));
          },
        },
        {
          say: 'Four blocks, of sizes one, three, three and one. Each string has exactly one count of ones, so it lands in exactly one block, and the sizes add back up to eight.',
          do: async (s, o) => {
            await o.sum.write();
            await o.sum.indicate({ color: C.green });
          },
        },
        {
          say: 'A different rule gives a different partition. Sort by the first bit instead, and you get two blocks of four.',
          do: async (s, o) => {
            await s.all(...o.labels.map((l) => l.fadeOut()), o.boxes[2].fadeOut(), o.boxes[3].fadeOut());
            await s.all(
              o.g.moveNodes(FIRST_POS, { duration: 1100 }),
              ...FIRST_CX.map((cx, i) => o.boxes[i].resize(cx - 115, 205, 230, 170, { duration: 1100 })),
              ...o.fbLabels.map((l) => l.fadeIn()),
            );
            await o.sum.swap(`${BY_FIRST.map((b) => b.length).join(' + ')} = ${BITS3_STR.length}`);
          },
        },
        {
          say: 'Infinite sets can be partitioned too: the integers split into the evens and the odds, two infinite blocks.',
          do: (s, o) => o.ints.write(),
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'try-partition',
      kind: 'try',
      title: 'Spot the partition',
      say: 'Only one of these is a partition. For each of the others, find the condition it breaks.',
      prompt: `Which collection is a partition of $A = ${texSet(A8)}$?`,
      answer: { type: 'choice', value: TPART_ANSWER[0] },
      choices: TPART.map((c) => ({
        id: c.id,
        label: `$${blocksTex(c.blocks)}$`,
        why: c.chk.ok ? `Right: ${verdictWhy(c.chk, texEl, ordName)}.` : `Not a partition: ${verdictWhy(c.chk, texEl, ordName)}.`,
      })),
      hint: 'Check every element of $A$: is it in exactly one block? Then check that no block is empty.',
      solution: [
        'A partition of $A$ needs nonempty blocks inside $A$ that are pairwise disjoint and together cover $A$.',
        ...TPART.map((c) => `$${blocksTex(c.blocks)}$: ${c.chk.ok ? 'a partition' : 'not a partition'}, because ${verdictWhy(c.chk, texEl, ordName)}.`),
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-partition',
      kind: 'workout',
      title: 'Partition or not?',
      say: 'Check all four conditions, one at a time, before you decide.',
      prompt: WP_FIXED.prompt,
      answer: WP_FIXED.answer,
      choices: [
        { id: 'ok', label: 'Yes, it is a partition of $A$.', why: 'All four conditions hold.' },
        { id: 'overlap', label: 'No: two of the blocks share an element.', why: 'The blocks are not pairwise disjoint.' },
        { id: 'missing', label: 'No: some element of $A$ is in no block.', why: 'The union of the blocks is not all of $A$.' },
        { id: 'empty', label: 'No: one of the blocks is empty.', why: 'Blocks of a partition must be nonempty.' },
      ],
      hints: WP_FIXED.hints,
      solution: WP_FIXED.solution,
      generate: partitionDraw,
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-products',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Pull the lecture together in your own words: bit strings are a Cartesian product, and they can be partitioned.',
      prompt: 'Explain how $\\{0, 1\\}^n$ is a Cartesian product, why it has $2^n$ elements, and why order matters in it. Then describe one partition of it and say why it is a partition.',
      points: [
        '$\\{0, 1\\}^n$ is the product of $n$ copies of $\\{0, 1\\}$: its elements are ordered n-tuples of bits, written as n-bit strings.',
        'Its size is $2 \\cdot 2 \\cdots 2 = 2^n$, because the size of a product is the product of the sizes.',
        'Order matters: $01$ and $10$ are different strings, just as $(0, 1) \\ne (1, 0)$.',
        'A partition, for example by the number of 1s ($n + 1$ blocks) or by the first bit (two blocks): every block is nonempty, no string is in two blocks, and every string is in some block.',
      ],
    },

    // 16 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Ordered pairs and tuples keep order; equal means equal entry by entry.', 100),
          recapItem(s, '• $A \\times B$ is all pairs $(a, b)$; $|A \\times B| = |A| \\cdot |B|$, and $|A^n| = |A|^n$.', 190),
          recapItem(s, '• Strings are tuples of symbols: length, $\\{0, 1\\}^n$, $\\lambda$, concatenation.', 280),
          recapItem(s, '• A partition: nonempty, pairwise disjoint blocks that cover the set.', 370),
          recapItem(s, 'Next: functions, which pair every input with exactly one output.', 480, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Ordered pairs and tuples keep track of order, and two of them are equal only when they agree entry by entry.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A Cartesian product collects every tuple you can build from its factors, and its size is the product of their sizes.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Strings are tuples of symbols, with a length, an empty string, and concatenation to glue them.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A partition splits a set into nonempty, pairwise disjoint blocks that cover everything. Next time: functions, which pair every input with exactly one output.',
          do: async (s, o) => {
            await o.items[3].fadeIn({ shift: [-16, 0] });
            await o.items[4].fadeIn({ shift: [-16, 0] });
          },
        },
      ],
    },
  ],
};
