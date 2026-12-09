/**
 * Lecture 38 · Equivalence relations (ldm/PLAN.md). CSE 2400 schedule: Nov 17.
 *
 * Beat design:
 *   bucket             keys of a 3-bucket hash table, related when they share a bucket: reflexive, symmetric, transitive
 *   checks             four relations checked by brute force: same length passes; ≤, "one bit apart" and xy > 0 each
 *                      fail one property (computed witnesses)
 *   classes            [a] = {x : x ~ a} on the bucket keys; any member names its class; the classes regroup as blobs
 *   try-equiv          select every equivalence relation (same first letter and mod 5 pass; distance ≤ 2 and divides fail)
 *   mod-classes        congruence mod 4 on a number line: four infinite classes, [7] = [3] = [−1], last two bits
 *   equal-or-disjoint  theorem: two classes are equal or disjoint, proved line by line
 *   partition          a network, "messages can get from x to y": classes are the connected pieces; partition defined
 *   blanks-classes     count classes and class sizes for "same number of 1s" on 3-bit strings and mod 5 on {0, …, 11}
 *   from-partition     six jobs in three queues: "same queue" is an equivalence relation, with 9 + 4 + 1 pairs
 *   traps              "within 1" is not transitive and its would-be classes overlap; symmetric + transitive ≠ reflexive
 *   wo-classes         list one equivalence class of a "same f(x)" relation on a finite set (generate)
 *   explain-partition  why the classes of an equivalence relation partition the set
 *   recap              the ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';
import { grid } from './_predicate-lib.js';

// ---------------------------------------------------------------- data (pure)

const expect = (cond, msg) => {
  if (!cond) throw new Error(`equivalence-relations: ${msg}`);
};
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const texList = (xs) => `\\{${xs.join(', ')}\\}`;
const tt = (w) => (w ? `\\mathtt{${w}}` : '\\lambda');
const mod = (x, n) => ((x % n) + n) % n;

// Property checks by brute force on a finite domain: each returns a witness of failure, or null.
function reflFail(A, R) {
  for (const x of A) if (!R(x, x)) return [x];
  return null;
}
function symFail(A, R) {
  for (const x of A) for (const y of A) if (R(x, y) && !R(y, x)) return [x, y];
  return null;
}
function transFail(A, R) {
  for (const x of A) for (const y of A) for (const z of A) if (R(x, y) && R(y, z) && !R(x, z)) return [x, y, z];
  return null;
}
const isEquiv = (A, R) => !reflFail(A, R) && !symFail(A, R) && !transFail(A, R);
/** Classes of R on A, in order of first element. */
function classesOf(A, R) {
  const out = [];
  for (const x of A) if (!out.some((c) => c.includes(x))) out.push(A.filter((y) => R(x, y)));
  return out;
}

// bucket, classes: keys of a hash table with three buckets
const KEYS = [5, 6, 9, 11, 13, 14];
const BUCKETS = 3;
const h = (k) => k % BUCKETS;
const sameBucket = (x, y) => h(x) === h(y);
expect(isEquiv(KEYS, sameBucket), 'same bucket is an equivalence relation');
const KI = (k) => KEYS.indexOf(k);
const BUCKET_EDGES = KEYS.flatMap((x, i) => KEYS.flatMap((y, j) => (i !== j && sameBucket(x, y) ? [[i, j]] : [])));
const KEY_CLASSES = classesOf(KEYS, sameBucket);
const CLS5 = KEY_CLASSES.find((c) => c.includes(5));
const CLS13 = KEY_CLASSES.find((c) => c.includes(13));
expect(CLS5.join() === '5,11,14' && CLS13.join() === '13' && KEY_CLASSES.length === 3, 'classes {5, 11, 14}, {6, 9}, {13}');
const BUCKET_TABLE = `\\begin{array}{c|${'c'.repeat(KEYS.length)}} k & ${KEYS.join(' & ')} \\\\ \\hline h(k) & ${KEYS.map(h).join(' & ')} \\end{array}`;

// checks: four relations, three properties
const BITS2 = ['', '0', '1', '00', '01', '10', '11'];
const TWO_BITS = ['00', '01', '10', '11'];
const hamming = (x, y) => [...x].filter((c, i) => c !== y[i]).length;
const OK_TEX = '\\col{green}{\\checkmark}';
const NO_TEX = '\\col{red}{\\times}';
const EX = [
  { tex: '|x| = |y|', dom: BITS2, R: (x, y) => x.length === y.length, on: 'on bit strings of length at most 2' },
  { tex: 'x \\le y', dom: range(0, 5), R: (x, y) => x <= y, on: 'on $\\{0, 1, \\ldots, 5\\}$' },
  { tex: '\\text{differ in} \\le 1 \\text{ bit}', dom: TWO_BITS, R: (x, y) => hamming(x, y) <= 1, on: 'on bit strings of length 2' },
  { tex: 'xy > 0', dom: range(-2, 2), R: (x, y) => x * y > 0, on: 'on $\\{-2, -1, 0, 1, 2\\}$' },
].map((r) => {
  const fails = [reflFail(r.dom, r.R), symFail(r.dom, r.R), transFail(r.dom, r.R)];
  return { ...r, fails, ok: fails.map((f) => !f) };
});
expect(EX[0].ok.every(Boolean), 'same length passes');
expect(EX[1].ok[0] && !EX[1].ok[1] && EX[1].ok[2] && EX[1].fails[1].join() === '0,1', '≤ fails symmetry at 0, 1');
expect(EX[2].ok[0] && EX[2].ok[1] && !EX[2].ok[2] && EX[2].fails[2].join() === '00,01,11', 'one bit apart fails transitivity at 00, 01, 11');
expect(!EX[3].ok[0] && EX[3].ok[1] && EX[3].ok[2] && EX[3].fails[0][0] === 0, 'xy > 0 fails reflexivity at 0');
const EX_VERDICT = [
  'All three hold: an equivalence relation.',
  (() => {
    const [x, y] = EX[1].fails[1];
    return `$${x} \\le ${y}$ but $${y} \\not\\le ${x}$: not symmetric.`;
  })(),
  (() => {
    const [x, y, z] = EX[2].fails[2];
    return `$${tt(x)}, ${tt(y)}$ and $${tt(y)}, ${tt(z)}$ differ in one bit, but $${tt(x)}, ${tt(z)}$ in two: not transitive.`;
  })(),
  `$${EX[3].fails[0][0]} \\cdot ${EX[3].fails[0][0]} = 0$: not reflexive.`,
];

// try-equiv
const USERS = ['ana', 'alex', 'bo', 'bea', 'cy'];
const TE = [
  { id: 'a', label: `the usernames ${USERS.join(', ')}, with $x \\sim y$ when they start with the same letter`, dom: USERS, R: (x, y) => x[0] === y[0] },
  { id: 'b', label: '$x \\sim y$ when $|x - y| \\le 2$, on $\\{0, 1, \\ldots, 6\\}$', dom: range(0, 6), R: (x, y) => Math.abs(x - y) <= 2 },
  { id: 'c', label: '$x \\sim y$ when $x \\bmod 5 = y \\bmod 5$, on $\\{0, 1, \\ldots, 15\\}$', dom: range(0, 15), R: (x, y) => x % 5 === y % 5 },
  { id: 'd', label: '$x \\sim y$ when $x$ divides $y$, on $\\{1, 2, \\ldots, 8\\}$', dom: range(1, 8), R: (x, y) => y % x === 0 },
].map((c) => ({ ...c, eq: isEquiv(c.dom, c.R), trans: transFail(c.dom, c.R), sym: symFail(c.dom, c.R) }));
const TE_ANSWER = TE.filter((c) => c.eq).map((c) => c.id);
expect(TE_ANSWER.join() === 'a,c' && TE[1].trans && TE[3].sym, 'try-equiv: a and c');

// mod-classes: congruence mod 4
const M = 4;
const NL_RANGE = [-4, 11];
const NL_PTS = range(NL_RANGE[0], NL_RANGE[1]);
const CLASS_COLORS = ['blue', 'green', 'orange', 'purple'];
const modRow = (r) => `[${r}] = \\{\\ldots, ${[-M + r, r, r + M, r + 2 * M].join(', ')}, \\ldots\\}`;
const SAME3 = [7, 3, -1];
expect(SAME3.every((x) => mod(x, M) === mod(SAME3[0], M)), '[7] = [3] = [−1]');
const BIT_EX = [6, 10];
const bin = (n) => n.toString(2);
expect(mod(BIT_EX[0], M) === mod(BIT_EX[1], M) && bin(BIT_EX[0]).slice(-2) === bin(BIT_EX[1]).slice(-2), 'same last two bits');

// partition: a network; related when connected by a path
const HOSTS = ['p', 'q', 'r', 's', 't', 'u', 'v'];
const LINKS = [['p', 'q'], ['q', 'r'], ['r', 's'], ['t', 'u']];
const HOST_POS = { p: [-340, -60], q: [-200, -60], r: [-270, 60], s: [-130, 60], t: [30, -60], u: [140, 60], v: [320, 0] };
const reach = (x) => {
  const seen = new Set([x]);
  const stack = [x];
  while (stack.length) {
    const u = stack.pop();
    for (const [a, b] of LINKS) for (const [m, n] of [[a, b], [b, a]]) if (m === u && !seen.has(n)) seen.add(n), stack.push(n);
  }
  return seen;
};
const connected = (x, y) => reach(x).has(y);
expect(isEquiv(HOSTS, connected), 'connectivity is an equivalence relation');
const COMPS = classesOf(HOSTS, connected);
expect(COMPS.map((c) => c.join('')).join() === 'pqrs,tu,v', 'components pqrs, tu, v');
const COMP_TEX = COMPS.map(texList).join(',\\ \\ ');

// blanks-classes
const BITS3 = range(0, 7).map((n) => n.toString(2).padStart(3, '0'));
const ones = (w) => [...w].filter((c) => c === '1').length;
const sameOnes = (x, y) => ones(x) === ones(y);
const B_CLASSES = classesOf(BITS3, sameOnes);
const B_Q = '011';
const B_R = '100';
const B_QCLS = B_CLASSES.find((c) => c.includes(B_Q));
const B_RCLS = B_CLASSES.find((c) => c.includes(B_R));
const ttSet = (ws) => texList(ws.map(tt));
const B_CHIPS = [ttSet(B_RCLS), ttSet([B_R]), ttSet([B_R, B_Q]), ttSet(['000', B_R])];
expect(new Set(B_CHIPS).size === B_CHIPS.length, 'distinct chips');
const M5 = 5;
const M_DOM = range(0, 11);
const M_CLASSES = classesOf(M_DOM, (x, y) => x % M5 === y % M5);
const M_A = 3;
const M_B = 6;
const M_ACLS = M_CLASSES.find((c) => c.includes(M_A));
const M_BCLS = M_CLASSES.find((c) => c.includes(M_B));
expect(M_ACLS.length !== M_BCLS.length, 'class sizes differ');

// from-partition: six jobs in three queues
const JOBS = ['1', '2', '3', '4', '5', '6'];
const QUEUES = [['1', '4', '5'], ['2', '6'], ['3']];
const QI = QUEUES.map((q) => q.map((j) => JOBS.indexOf(j)));
const sameQueue = (x, y) => QUEUES.some((q) => q.includes(x) && q.includes(y));
expect(isEquiv(JOBS, sameQueue), 'same queue is an equivalence relation');
const Q_PAIRS = QI.flatMap((q) => q.flatMap((i) => q.map((j) => [i, j])));
const Q_COUNT = JOBS.flatMap((x) => JOBS.filter((y) => sameQueue(x, y))).length;
expect(Q_COUNT === Q_PAIRS.length && Q_COUNT === 14, '9 + 4 + 1 = 14 pairs');
const Q_SUM = `${QUEUES.map((q) => `${q.length}^2`).join(' + ')} = ${Q_COUNT}`;

// traps
const near = (x, y) => Math.abs(x - y) <= 1;
const NEAR_W = transFail(range(0, 4), near);
expect(NEAR_W.join() === '0,1,2', 'within 1 fails at 0, 1, 2');
const TRAP_DOM = [1, 2, 3];
const TRAP_R = [[1, 1], [1, 2], [2, 1], [2, 2]];
const trapRel = (x, y) => TRAP_R.some(([a, b]) => a === x && b === y);
const TRAP_LONELY = reflFail(TRAP_DOM, trapRel);
expect(!symFail(TRAP_DOM, trapRel) && !transFail(TRAP_DOM, trapRel) && TRAP_LONELY[0] === 3, 'symmetric, transitive, 3 not reflexive');

// wo-classes
const popcount = (n) => ones(bin(n));
const KINDS = {
  mod: (n) => ({ f: (x) => x % n, desc: `$x \\bmod ${n} = y \\bmod ${n}$`, fx: (x) => `${x} \\bmod ${n} = ${x % n}`, word: `the remainder mod ${n}` }),
  ones: () => ({ f: popcount, desc: '$x$ and $y$ have the same number of 1s in binary', fx: (x) => `${x} = ${bin(x)}_2 \\to ${popcount(x)}`, word: 'the number of 1s in binary' }),
  last: () => ({ f: (x) => x % 10, desc: '$x$ and $y$ have the same last decimal digit', fx: (x) => `${x} \\to ${x % 10}`, word: 'the last digit' }),
};
function classItem({ A, kind, n, a }) {
  const K = KINDS[kind](n);
  const cls = A.filter((x) => K.f(x) === K.f(a));
  const all = classesOf(A, (x, y) => K.f(x) === K.f(y));
  return {
    prompt: `On $A = ${texList(A)}$, let $x \\sim y$ when ${K.desc}. List the equivalence class $[${a}]$, separated by commas.`,
    answer: { type: 'set', value: cls.map(String) },
    hints: [
      `Compute ${K.word} of every element of $A$.`,
      `$[${a}]$ holds the elements of $A$ with the same value as $${a}$, including $${a}$ itself.`,
    ],
    solution: [
      `Compute ${K.word} of each element: ${A.map((x) => `$${K.fx(x)}$`).join(', ')}.`,
      `The elements that match $${a}$ form $[${a}] = ${texList(cls)}$.`,
      `All ${all.length} classes: ${all.map((c) => `$${texList(c)}$`).join(', ')}. They partition $A$: every element is in exactly one.`,
    ],
  };
}
const CLASS_FIXED = { A: [3, 7, 10, 12, 18, 21, 25, 30], kind: 'mod', n: 4, a: 10 };
expect(classItem(CLASS_FIXED).answer.value.join() === '10,18,30', 'fixed class [10]');

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const centered = (s, str, y, o = {}) => s.text(str, { x: 480, y, size: 30, width: 860, color: C.ink, visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const show = (m) => m.fadeIn({ shift: [0, 0] });

/** The bucket relation as an arrow diagram (loops optional). */
const bucketGraph = (s, { loops, visible }) =>
  s.relationGraph({
    x: 240,
    y: 320,
    nodes: KEYS.map(String),
    edges: loops ? [...BUCKET_EDGES, ...KEYS.map((_, i) => [i, i])] : BUCKET_EDGES,
    radius: 160,
    nodeR: 30,
    size: 30,
    visible,
  });

// ---------------------------------------------------------------- lecture

export default {
  id: 'equivalence-relations',
  title: 'Equivalence relations',
  goals: [
    'Decide whether a relation is an equivalence relation by checking reflexive, symmetric and transitive',
    'Compute equivalence classes $[a]$ and describe the partition they form',
    'Prove that two equivalence classes are equal or disjoint',
    'Turn a partition into an equivalence relation, and spot relations that only look like one',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'bucket',
      title: 'Related by sharing a bucket',
      scene(s) {
        const g = bucketGraph(s, { loops: false, visible: false });
        const table = s.tex(BUCKET_TABLE, { x: 690, y: 95, size: 30, visible: false });
        const w = { width: 440 };
        const refl = note(s, 'reflexive: $x \\sim x$', 480, 200, { ...w, color: C.ink });
        const sym = note(s, 'symmetric: $x \\sim y$ gives $y \\sim x$', 480, 270, { ...w, color: C.ink });
        const trans = note(s, 'transitive: $x \\sim y$ and $y \\sim z$ give $x \\sim z$', 480, 355, { ...w, color: C.ink });
        const eq = note(s, 'All three: an equivalence relation, written $x \\sim y$.', 480, 460, { ...w, color: C.green });
        return { g, table, refl, sym, trans, eq };
      },
      steps: [
        {
          say: 'A hash table with three buckets stores key $k${k} in bucket $k \\bmod 3${k mod three}. Call two keys related when they land in the same bucket.',
          do: async (s, o) => {
            await o.table.write();
            await show(o.g);
          },
        },
        {
          say: 'Every key shares a bucket with itself, so every key gets a loop: the relation is reflexive.',
          do: async (s, o) => {
            await s.stagger(KEYS.map((_, i) => () => o.g.addEdge(i, i, { color: 'green' })), 180);
            await o.refl.fadeIn();
          },
        },
        {
          say: 'If $x${x} shares a bucket with $y${y}, then $y${y} shares one with $x${x}: every arrow has a partner coming back. The relation is symmetric.',
          do: async (s, o) => {
            await o.g.highlightEdges([[KI(6), KI(9)], [KI(9), KI(6)]], 'blue');
            await o.sym.fadeIn();
          },
        },
        {
          say: 'And sharing chains: five with eleven and eleven with fourteen give five with fourteen. Reflexive, symmetric and transitive together make an equivalence relation.',
          do: async (s, o) => {
            await o.g.highlightEdges([[KI(5), KI(11)], [KI(11), KI(14)]], 'orange');
            await o.g.highlightEdges([[KI(5), KI(14)]], 'green');
            await o.trans.fadeIn();
            await o.eq.fadeIn();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'checks',
      title: 'Check all three properties',
      scene(s) {
        const t = grid(s, {
          x: 480,
          y: 215,
          rows: EX.map((r) => r.tex),
          cols: ['\\text{reflexive}', '\\text{symmetric}', '\\text{transitive}'],
          cell: (i, j) => (EX[i].ok[j] ? OK_TEX : NO_TEX),
          colW: [180, 200, 180],
          headW: 290,
          rowH: 58,
          size: 30,
        });
        const on = EX.map((r) => centered(s, r.on, 410, { color: C.muted }));
        const verdict = EX.map((r, i) => centered(s, EX_VERDICT[i], 475, { color: i === 0 ? C.green : C.red }));
        return { t, on, verdict };
      },
      steps: [
        {
          say: 'Having the same length passes all three tests: every string matches itself, matching goes both ways, and it chains.',
          do: async (s, o) => {
            await o.t.fadeIn();
            await s.all(o.t.fillRow(0), show(o.on[0]));
            await s.all(o.t.hlRow(0, 'green'), show(o.verdict[0]));
          },
        },
        {
          say: 'Less than or equal is reflexive and transitive, but not symmetric: zero is at most one, and one is not at most zero.',
          do: async (s, o) => {
            await s.all(o.on[0].fadeOut(), o.verdict[0].fadeOut());
            await s.all(o.t.fillRow(1), show(o.on[1]));
            await s.all(o.t.hl(1, 1, 'red'), show(o.verdict[1]));
          },
        },
        {
          say: 'Being at most one bit apart is reflexive and symmetric, but zero zero is one flip from zero one, and zero one is one flip from one one, while zero zero and one one differ in two bits.',
          do: async (s, o) => {
            await s.all(o.on[1].fadeOut(), o.verdict[1].fadeOut());
            await s.all(o.t.fillRow(2), show(o.on[2]));
            await s.all(o.t.hl(2, 2, 'red'), show(o.verdict[2]));
          },
        },
        {
          say: 'Having a positive product is symmetric and transitive, but zero times zero is not positive. One element is enough to break reflexivity.',
          do: async (s, o) => {
            await s.all(o.on[2].fadeOut(), o.verdict[2].fadeOut());
            await s.all(o.t.fillRow(3), show(o.on[3]));
            await s.all(o.t.hl(3, 0, 'red'), show(o.verdict[3]));
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'classes',
      title: 'Equivalence classes',
      scene(s) {
        const g = bucketGraph(s, { loops: true, visible: true });
        const card = s.defCard({
          x: 690,
          y: 125,
          width: 430,
          body: 'The **equivalence class** of $a$ is $[a] = \\{x \\in A : x \\sim a\\}$.',
          visible: false,
        });
        const c5 = tl(s, `[5] = ${texList(CLS5)}`, 490, 265, { color: C.blue });
        const same = tl(s, `[${CLS5[1]}] = [${CLS5[2]}] = [5]`, 490, 330);
        const c13 = tl(s, `[13] = ${texList(CLS13)}`, 490, 395, { color: C.orange });
        const buckets = note(s, `${KEY_CLASSES.length} classes: one per bucket.`, 490, 480, { color: C.green, width: 430 });
        return { g, card, c5, same, c13, buckets };
      },
      steps: [
        {
          say: 'Collect everything related to an element $a${a}: that set is the equivalence class of $a${a}, written $[a]${the class of a}.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Five shares a bucket with eleven and fourteen, so the class of five is five, eleven and fourteen.',
          do: async (s, o) => {
            await o.g.highlightNodes(CLS5.map(KI), 'blue');
            await o.c5.write();
          },
        },
        {
          say: 'Start from eleven or fourteen and you collect the same set: any member can name its class. Thirteen is alone, so its class has one element.',
          do: async (s, o) => {
            await o.same.write();
            await s.all(o.g.highlightNodes([KI(13)], 'orange'), o.c13.write());
          },
        },
        {
          say: 'Regroup the picture by class. The three classes are exactly the three buckets, and every key sits in exactly one of them.',
          do: async (s, o) => {
            await o.g.partition(KEY_CLASSES.map((c) => c.map(KI)), ['blue', 'green', 'orange']);
            await o.buckets.fadeIn();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-equiv',
      kind: 'try',
      title: 'Which are equivalence relations?',
      say: 'Check reflexive, symmetric and transitive for each. A rule of the form "same something" is usually a safe bet.',
      prompt: 'Select every relation that is an equivalence relation on its domain.',
      answer: { type: 'multi', value: TE_ANSWER },
      choices: TE.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: 'Yes: "same first letter" compares one feature of each name, so it is reflexive, symmetric and transitive. The classes are the names grouped by first letter.',
          b: `No: $${TE[1].trans[0]} \\sim ${TE[1].trans[1]}$ and $${TE[1].trans[1]} \\sim ${TE[1].trans[2]}$, but $|${TE[1].trans[0]} - ${TE[1].trans[2]}| > 2$. Closeness does not chain, so it is not transitive.`,
          c: 'Yes: equal remainders is a "same something" relation. Its five classes are the remainders $0$ to $4$.',
          d: `No: $${TE[3].sym[0]}$ divides $${TE[3].sym[1]}$, but $${TE[3].sym[1]}$ does not divide $${TE[3].sym[0]}$, so it is not symmetric. Divisibility is a partial order instead.`,
        }[c.id],
      })),
      hint: 'Any relation "$x \\sim y$ when $f(x) = f(y)$" is an equivalence relation. Watch for closeness and for one-way relations.',
      solution: [
        'Same first letter and same remainder mod $5$ both say "$f(x) = f(y)$" for some function $f$, so they are equivalence relations.',
        `"Within $2$" fails transitivity: $${TE[1].trans.join(', ')}$ is a chain of close pairs whose ends are far apart.`,
        'Divisibility is not symmetric.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'mod-classes',
      title: 'Congruence mod 4',
      scene(s) {
        const def = tc(s, `x \\equiv y \\pmod{${M}} \\iff ${M} \\mid x - y`, 480, 65, { size: 34 });
        const nl = s.numberLine({ x: 480, y: 150, width: 820, range: NL_RANGE, ticks: 1, labels: true, size: 30, visible: false });
        const rows = range(0, M - 1).map((r) => tl(s, modRow(r), 110, 260 + 58 * r, { size: 32, color: C[CLASS_COLORS[r]] }));
        const same = tl(s, `[${SAME3.join('] = [')}]`, 600, 290, { size: 32, color: C[CLASS_COLORS[mod(SAME3[0], M)]] });
        const each = note(s, 'Every integer lies in exactly one class.', 600, 360, { width: 320, color: C.ink });
        const bits = centered(s, `For $x \\ge 0$: same class means same last two bits, as in $${BIT_EX[0]} = ${bin(BIT_EX[0])}_2$ and $${BIT_EX[1]} = ${bin(BIT_EX[1])}_2$.`, 520, { color: C.muted });
        return { def, nl, rows, same, each, bits };
      },
      steps: [
        {
          say: 'Two integers are congruent mod four when four divides their difference, that is, when they leave the same remainder.',
          do: async (s, o) => {
            await o.def.write();
            await show(o.nl);
          },
        },
        {
          say: 'Colour each integer by its remainder. Four colours, so four classes, and each class runs forever in both directions.',
          do: async (s, o) => {
            await s.stagger(NL_PTS.map((v) => () => o.nl.point(v, { color: CLASS_COLORS[mod(v, M)] })), 60);
            await s.stagger(o.rows.map((r) => () => r.write()), 300);
          },
        },
        {
          say: 'Seven, three and minus one all name the same class. The classes never overlap, and together they cover every integer.',
          do: async (s, o) => {
            await o.same.write();
            await o.each.fadeIn();
          },
        },
        {
          say: 'For programmers: for a nonnegative number, the remainder mod four is its last two bits. Six and ten both end in one zero.',
          do: (s, o) => o.bits.fadeIn(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'equal-or-disjoint',
      title: 'Equal or disjoint',
      scene(s) {
        const card = s.defCard({
          kind: 'theorem',
          y: 122,
          width: 880,
          title: 'Theorem',
          body: 'For an equivalence relation on $A$ and any $a, b \\in A$: either $[a] = [b]$ or $[a] \\cap [b] = \\emptyset$.',
          visible: false,
        });
        const p = s.proof({ x: 480, y: 218, width: 880, height: 345, size: 30 });
        return { card, p };
      },
      steps: [
        {
          say: 'In the pictures so far, classes never partly overlapped. That always holds: two classes are either equal or disjoint.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Suppose two classes share an element $c${c}. By definition, $c${c} is related to $a${a} and to $b${b}.',
          do: async (s, o) => {
            await o.p.add('Suppose $c \\in [a] \\cap [b]$.', { kind: 'assume', why: 'they overlap' });
            await o.p.add('c \\sim a \\text{ and } c \\sim b', { why: 'definition of a class' });
          },
        },
        {
          say: 'Symmetry turns $c \\sim a${c related to a} around, and transitivity then links $a${a} to $b${b} through $c${c}.',
          do: async (s, o) => {
            await o.p.add('a \\sim c', { why: 'symmetric' });
            await o.p.add('a \\sim b', { why: 'transitive' });
          },
        },
        {
          say: 'Now anything related to $a${a} is related to $b${b}, so the class of $a${a} sits inside the class of $b${b}. The same argument the other way gives equality.',
          do: async (s, o) => {
            await o.p.add('x \\in [a] \\Rightarrow x \\sim a \\sim b \\Rightarrow x \\in [b]', { why: 'transitive' });
            await o.p.add('So $[a] \\subseteq [b]$; swapping $a$ and $b$, $[a] = [b]$.', { kind: 'conclude' });
            await o.p.qed();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'partition',
      title: 'Classes partition the set',
      scene(s) {
        const story = centered(s, '$x \\sim y$: a message can travel from $x$ to $y$ along links.', 53, { color: C.blue });
        const g = s.graph({ x: 480, y: 180, nodes: HOST_POS, edges: LINKS, nodeR: 30, size: 32, visible: false });
        const comps = tc(s, COMP_TEX, 480, 299, { size: 34 });
        const card = s.defCard({
          y: 452,
          width: 880,
          body: 'A **partition** of $A$ is a collection of nonempty, pairwise disjoint subsets of $A$ whose union is $A$. The classes of an equivalence relation on $A$ always form one.',
          visible: false,
        });
        return { story, g, comps, card };
      },
      steps: [
        {
          say: 'Seven computers and their direct links. Relate two computers when a message can travel from one to the other along links.',
          do: async (s, o) => {
            await o.g.build();
            await o.story.fadeIn();
          },
        },
        {
          say: 'A computer reaches itself, links run both ways, and two routes join into one: an equivalence relation. Its classes are the connected pieces of the network.',
          do: async (s, o) => {
            await s.all(...COMPS.map((c, k) => o.g.highlightNodes(c, ['blue', 'green', 'orange'][k])));
            await o.comps.write();
          },
        },
        {
          say: 'The classes are nonempty, they do not overlap, and together they cover every computer. A collection like that is a partition, and the classes of any equivalence relation form one.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-classes',
      kind: 'blanks',
      title: 'Count the classes',
      say: 'Sort each set into classes first, then count.',
      prompt: `Two equivalence relations. $S$: on all bit strings of length $3$, $x \\mathrel{S} y$ when $x$ and $y$ have the same number of 1s. $M$: on $\\{0, 1, \\ldots, 11\\}$, $x \\mathrel{M} y$ when $x \\bmod ${M5} = y \\bmod ${M5}$. A subscript says which relation a class belongs to.`,
      lines: [
        ['\\text{number of classes of } S = ', { id: 'ns', answer: { type: 'number', value: String(B_CLASSES.length) }, hint: 'A 3-bit string has between zero and three 1s.' }],
        [`|[${tt(B_Q)}]_S| = `, { id: 'sq', answer: { type: 'number', value: String(B_QCLS.length) }, hint: `Count the 3-bit strings with ${ones(B_Q)} ones.` }],
        [`[${tt(B_R)}]_S = `, { id: 'sr', chips: B_CHIPS, answer: B_CHIPS[0], hint: 'The class contains every string with the same number of 1s, itself included.' }],
        ['\\text{number of classes of } M = ', { id: 'nm', answer: { type: 'number', value: String(M_CLASSES.length) }, hint: `One class per possible remainder mod ${M5}.` }],
        [`|[${M_A}]_M| = `, { id: 'ma', answer: { type: 'number', value: String(M_ACLS.length) }, hint: `List the numbers up to $11$ that leave remainder ${M_A % M5}.` }],
        [`|[${M_B}]_M| = `, { id: 'mb', answer: { type: 'number', value: String(M_BCLS.length) }, hint: `List the numbers up to $11$ that leave remainder ${M_B % M5}. Classes can have different sizes.` }],
      ],
      solution: [
        `$S$ sorts the eight strings by their number of 1s: ${B_CLASSES.map((c) => `$${ttSet(c)}$`).join(', ')}. That is ${B_CLASSES.length} classes, and $[${tt(B_Q)}]_S$ has ${B_QCLS.length} elements.`,
        `$[${tt(B_R)}]_S = ${ttSet(B_RCLS)}$: every string with one 1.`,
        `$M$ has ${M_CLASSES.length} classes: ${M_CLASSES.map((c) => `$${texList(c)}$`).join(', ')}. So $|[${M_A}]_M| = ${M_ACLS.length}$ and $|[${M_B}]_M| = ${M_BCLS.length}$.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'from-partition',
      title: 'From a partition back to a relation',
      scene(s) {
        const g = s.relationGraph({ x: 240, y: 320, nodes: JOBS, edges: [], radius: 160, nodeR: 30, size: 30, visible: false });
        const w = { width: 440 };
        const qs = tl(s, QUEUES.map(texList).join(',\\ '), 490, 110, { size: 32 });
        const rule = note(s, '$x \\sim y$: same queue', 490, 180, { ...w, color: C.blue });
        const props = note(s, 'reflexive, symmetric, transitive', 490, 260, { ...w, color: C.ink });
        const count = tl(s, `|{\\sim}| = ${Q_SUM}`, 490, 330, { size: 32, color: C.green });
        const match = note(s, 'Equivalence relations on $A$ and partitions of $A$ are the same thing, described two ways.', 490, 450, { ...w, color: C.purple });
        return { g, qs, rule, props, count, match };
      },
      steps: [
        {
          say: 'Now go the other way. A scheduler splits six jobs among three worker queues: a partition of the jobs.',
          do: async (s, o) => {
            await show(o.g);
            await o.qs.write();
            await o.g.partition(QI, ['blue', 'green', 'orange']);
          },
        },
        {
          say: 'Relate two jobs when they wait in the same queue. Inside each block, every job is related to every job, itself included.',
          do: async (s, o) => {
            await o.rule.fadeIn();
            await s.stagger(Q_PAIRS.map(([i, j]) => () => o.g.addEdge(i, j)), 90);
          },
        },
        {
          say: 'That relation is reflexive, symmetric and transitive, so it is an equivalence relation, and its classes are the queues. It has three squared plus two squared plus one squared, fourteen pairs.',
          do: async (s, o) => {
            await o.props.fadeIn();
            await o.count.write();
          },
        },
        {
          say: 'So every equivalence relation gives a partition, and every partition gives an equivalence relation: two descriptions of the same thing.',
          do: (s, o) => o.match.fadeIn(),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'traps',
      title: 'Relations that only look like grouping',
      scene(s) {
        const nl = s.numberLine({ x: 480, y: 150, width: 640, range: [-1, 4], ticks: 1, labels: true, size: 30, visible: false });
        const pts = NEAR_W.map((v, k) => ({ v, color: ['blue', 'orange', 'red'][k] }));
        const chain = tc(s, `${NEAR_W[0]} \\sim ${NEAR_W[1]},\\ \\ ${NEAR_W[1]} \\sim ${NEAR_W[2]},\\ \\ \\text{but } ${NEAR_W[0]} \\not\\sim ${NEAR_W[2]}`, 480, 255, { size: 34, color: C.red });
        const over = tc(s, '[1] = [0, 2],\\ \\ [2] = [1, 3]: \\text{ overlapping, not equal}', 480, 330, { size: 32 });
        const nope = s.stamp('not an equivalence relation', { x: 480, y: 410, color: 'red', size: 30 });
        const near = tl(s, 'x \\sim y \\iff |x - y| \\le 1', 70, 65, { size: 32, color: C.blue });
        // trap 2
        const bogus = tl(s, 'x \\sim y \\Rightarrow y \\sim x \\Rightarrow x \\sim x \\ \\ ?', 70, 120, { size: 34 });
        const needs = note(s, 'This needs some $y$ with $x \\sim y$. An element related to nothing breaks it.', 70, 215, { width: 440, color: C.yellow });
        const rel = tl(s, `R = \\{${TRAP_R.map(([a, b]) => `(${a}, ${b})`).join(', ')}\\}`, 70, 330, { size: 30 });
        const verdict = note(s, `Symmetric and transitive, but $(${TRAP_LONELY[0]}, ${TRAP_LONELY[0]}) \\notin R$: not reflexive.`, 70, 430, { width: 440, color: C.red });
        const g = s.relationGraph({ x: 740, y: 330, nodes: TRAP_DOM.map(String), edges: TRAP_R.map(([a, b]) => [a - 1, b - 1]), layout: 'row', width: 260, nodeR: 30, size: 30, visible: false });
        return { nl, pts, chain, over, nope, near, bogus, needs, rel, verdict, g };
      },
      steps: [
        {
          say: 'Here is a trap: call two readings close when they differ by at most one. Zero is close to one and one to two, but zero is not close to two.',
          do: async (s, o) => {
            await s.all(show(o.nl), o.near.write());
            await s.stagger(o.pts.map((p) => () => o.nl.point(p.v, { color: p.color })), 250);
            await o.chain.write();
          },
        },
        {
          say: 'Closeness is not transitive, so the would-be classes overlap without being equal. There is no partition here.',
          do: async (s, o) => {
            await s.all(o.nl.interval(0, 2, { color: 'blue' }), o.nl.interval(1, 3, { color: 'orange' }));
            await o.over.write();
            await o.nope.slam();
          },
        },
        {
          say: 'A second trap is an argument that symmetric plus transitive gives reflexive: from $x \\sim y${x related to y} get $y \\sim x${y related to x}, then $x \\sim x${x related to x}. It needs some $y${y} to start from.',
          do: async (s, o) => {
            await s.all(o.nl.fadeOut(), o.chain.fadeOut(), o.over.fadeOut(), o.nope.fadeOut(), o.near.fadeOut());
            await o.bogus.write();
            await o.needs.fadeIn();
          },
        },
        {
          say: 'Here three is related to nothing at all. The relation is symmetric and transitive, yet three is not related to itself, so it is not reflexive.',
          do: async (s, o) => {
            await s.all(show(o.g), o.rel.write());
            await o.g.highlightNodes([TRAP_LONELY[0] - 1], 'red');
            await o.verdict.fadeIn();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-classes',
      kind: 'workout',
      title: 'Find a class',
      say: 'Grab paper. Compute the feature that decides the relation for every element, then collect the matches.',
      ...classItem(CLASS_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 300; tries++) {
          const kind = rand.pick(['mod', 'ones', 'last']);
          const n = rand.int(3, 6);
          const A = rand.shuffle(range(1, 40)).slice(0, 8).sort((x, y) => x - y);
          const a = rand.pick(A);
          const K = KINDS[kind](n);
          const cls = A.filter((x) => K.f(x) === K.f(a));
          const count = new Set(A.map(K.f)).size;
          if (cls.length >= 2 && cls.length <= 4 && count >= 3) return classItem({ A, kind, n, a });
        }
        return classItem(CLASS_FIXED);
      },
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-partition',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the main theorem into your own words.',
      prompt: 'Explain why the equivalence classes of an equivalence relation on a set $A$ form a partition of $A$. Say which of the three properties each part of your argument uses.',
      points: [
        'Reflexivity puts every $a$ in its own class $[a]$, so every class is nonempty and every element of $A$ is in some class: the union is $A$.',
        'Two classes that share an element are equal: symmetry and transitivity link $a$ to $b$ through the shared element, and then every element of one class is in the other.',
        'So distinct classes are disjoint, which is exactly what a partition needs.',
        'Conversely, "in the same block" turns any partition back into an equivalence relation.',
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Equivalence relation: reflexive, symmetric and transitive, written $x \\sim y$.', 100),
          recapItem(s, '• $[a] = \\{x : x \\sim a\\}$; any member names its class. Two classes are equal or disjoint.', 200),
          recapItem(s, '• The classes partition $A$, and a partition gives back the relation "same block".', 300),
          recapItem(s, '• "Same $f(x)$" always works; closeness and one-way relations do not.', 400),
          recapItem(s, 'Next: graphs, their vocabulary, and the handshake theorem.', 500, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'An equivalence relation is reflexive, symmetric and transitive.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The class of $a${a} collects everything related to $a${a}, any member can name it, and two classes are either equal or disjoint.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'So the classes partition the set, and a partition gives the relation back. Relations of the form same feature always qualify; closeness and one-way relations do not.',
          do: (s, o) => s.all(o.items[2].fadeIn({ shift: [-16, 0] }), o.items[3].fadeIn({ shift: [-16, 0], delay: 500 })),
        },
        {
          say: 'Next time: graphs, their vocabulary, and the handshake theorem.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
