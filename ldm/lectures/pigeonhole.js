/**
 * Lecture 34 · The pigeonhole principle (ldm/PLAN.md). CSE 2400 schedule: Nov 10.
 *
 * Beat design:
 *   hash-collision      six keys, five hash buckets: the first five may spread out, the sixth must collide
 *   principle           n + 1 objects in n boxes; the function form (|X| > |Y| ⇒ not one-to-one) and its short proof
 *   remainders          any eight integers: two share a remainder mod 7, so their difference is a multiple of 7
 *   try-applies         which statements does pigeonhole guarantee? (compare pigeons with holes)
 *   generalized         25 jobs on 4 servers, round robin: some server gets ⌈25/4⌉ = 7; why the ceiling
 *   how-many            how many songs guarantee 4 of one genre among 5: the worst case 3 each, so k(b − 1) + 1 = 16
 *   pair-holes          six numbers from 1 to 10 contain two that sum to 11: the holes are the pairs
 *   wo-guarantee        the smallest guaranteeing number, or the guaranteed ⌈N/k⌉ (generate)
 *   trap                what pigeonhole does not promise: which box, every box, exactly ⌈N/k⌉ (counterexamples)
 *   same-degree         in any network two machines have the same degree: 0 and n − 1 can't both occur
 *   try-generalized     45 servers in 7 racks: what is guaranteed?
 *   explain-ph          pigeons, holes, and why the count k(b − 1) + 1 is the smallest that works
 *   recap               the principle, its general form, the minimum count, and what comes next
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const ceilDiv = (a, b) => Math.ceil(a / b);
const check = (ok, what) => {
  if (!ok) throw new Error(`pigeonhole: ${what}`);
};
/** Every way to put n identical objects into k labelled boxes (counts per box). */
const compositions = (n, k) => (k === 1 ? [[n]] : range(0, n).flatMap((first) => compositions(n - first, k - 1).map((rest) => [first, ...rest])));
/** k-element subsets of a list. */
const subsetsOf = (xs, k) => (k === 0 ? [[]] : xs.length < k ? [] : [...subsetsOf(xs.slice(1), k - 1).map((s) => [xs[0], ...s]), ...subsetsOf(xs.slice(1), k)]);

// hash-collision: five buckets, h(key) = (sum of character codes) mod 5
const BUCKETS = 5;
const hash = (w) => [...w].reduce((a, c) => a + c.charCodeAt(0), 0) % BUCKETS;
const CANDIDATES = ['ada', 'bob', 'cy', 'sue', 'eve', 'fay', 'gus', 'hal', 'ivy', 'jo', 'kim', 'lou', 'max', 'ned'];
const KEYS = (() => {
  const picked = [];
  for (const w of CANDIDATES) if (picked.length < BUCKETS && !picked.some((p) => hash(p) === hash(w))) picked.push(w);
  picked.push(CANDIDATES.find((w) => !picked.includes(w)));
  return picked;
})();
const KEY_H = KEYS.map(hash);
check(new Set(KEY_H.slice(0, BUCKETS)).size === BUCKETS && KEYS.length === BUCKETS + 1, 'hash keys');
const COLLIDE = KEY_H[BUCKETS];

// principle: a 4 → 3 function
const P_DOM = ['x_1', 'x_2', 'x_3', 'x_4'];
const P_COD = ['y_1', 'y_2', 'y_3'];
const P_MAP = [0, 2, 1, 2];
// brute force: every function from a 4-set to a 3-set has a collision
const allMaps = (n, m) => (n === 0 ? [[]] : allMaps(n - 1, m).flatMap((f) => range(0, m - 1).map((j) => [...f, j])));
check(allMaps(4, 3).every((f) => new Set(f).size < f.length), 'no injection 4 → 3');

// remainders: eight integers, holes = remainders mod 7
const MOD = 7;
const NUMS = [22, 37, 45, 18, 61, 13, 70, 99];
const RES = NUMS.map((n) => n % MOD);
const PAIR = (() => {
  for (let i = 0; i < NUMS.length; i++) for (let j = i + 1; j < NUMS.length; j++) if (RES[i] === RES[j]) return [i, j];
  return null;
})();
check(PAIR && (NUMS[PAIR[1]] - NUMS[PAIR[0]]) % MOD === 0, 'remainder pair');
const [PA, PB] = [NUMS[PAIR[0]], NUMS[PAIR[1]]].sort((a, b) => a - b);
const P_DIFF = PB - PA;

// try-applies
const APPLIES = [
  { id: 'a', label: 'Among $27$ usernames that each begin with a letter a–z, two begin with the same letter.', pigeons: 27, holes: 26, what: 'usernames into $26$ first letters' },
  { id: 'b', label: 'Among $9$ integers, two have the same last digit.', pigeons: 9, holes: 10, what: 'integers into $10$ last digits' },
  { id: 'c', label: 'If $8$ processes each run on one of $7$ cores, some core runs at least two.', pigeons: 8, holes: 7, what: 'processes into $7$ cores' },
  { id: 'd', label: 'Among $100$ people, two share a birthday (February 29 counts).', pigeons: 100, holes: 366, what: 'people into $366$ birthdays' },
].map((x) => ({ ...x, yes: x.pigeons > x.holes }));
const APPLIES_ANSWER = APPLIES.filter((x) => x.yes).map((x) => x.id);

// generalized: 25 jobs on 4 servers
const GJ = 25;
const GK = 4;
const G_CEIL = ceilDiv(GJ, GK);
const G_COMPS = compositions(GJ, GK);
check(G_COMPS.every((c) => Math.max(...c) >= G_CEIL) && G_COMPS.some((c) => Math.max(...c) === G_CEIL), 'generalized 25/4');
const G_EVEN = GK * (G_CEIL - 1);

// how-many: 5 genres, want 4 of one genre
const HK = 5;
const HB = 4;
const H_MIN = HK * (HB - 1) + 1;
check(compositions(H_MIN - 1, HK).some((c) => Math.max(...c) < HB) && compositions(H_MIN, HK).every((c) => Math.max(...c) >= HB), 'how-many');
const GENRES = ['rock', 'jazz', 'pop', 'folk', 'soul'];

// pair-holes: six numbers from 1..10, two sum to 11
const PH_N = 10;
const PH_PAIRS = range(1, PH_N / 2).map((a) => [a, PH_N + 1 - a]);
const PH_PICK = [1, 4, 6, 9, 3, 7];
const holeOf = (x) => PH_PAIRS.findIndex((p) => p.includes(x));
const PH_HIT = PH_PAIRS.findIndex((p) => p.every((x) => PH_PICK.includes(x)));
const sumsTo = (S) => S.some((a) => S.includes(PH_N + 1 - a) && a !== PH_N + 1 - a);
check(subsetsOf(range(1, PH_N), PH_PAIRS.length + 1).every(sumsTo) && !sumsTo(range(1, PH_PAIRS.length)) && PH_HIT >= 0, 'pair holes');

// wo-guarantee
const MIN_CTX = [
  { setup: (k) => `Every file in a repository has one of $${k}$ file types.`, obj: 'files', same: 'have the same type' },
  { setup: (k) => `Every network packet is tagged with one of $${k}$ priority classes.`, obj: 'packets', same: 'are in the same class' },
  { setup: (k) => `A bin of USB cables holds cables in $${k}$ colors (plenty of each).`, obj: 'cables', same: 'have the same color' },
];
const CEIL_CTX = [
  { obj: 'jobs', box: 'workers' },
  { obj: 'support tickets', box: 'engineers' },
  { obj: 'requests', box: 'servers' },
];
function guaranteeItem(d) {
  if (d.mode === 'min') {
    const { k, b } = d;
    const ctx = MIN_CTX[d.ctx];
    const N = k * (b - 1) + 1;
    check(ceilDiv(N, k) >= b && ceilDiv(N - 1, k) < b, `min ${k} ${b}`);
    return {
      prompt: `${ctx.setup(k)} How many ${ctx.obj} must you pick to be **sure** that at least $${b}$ of them ${ctx.same}?`,
      answer: { type: 'number', value: String(N) },
      hints: [
        `Think of the worst case: how many ${ctx.obj} can you pick while every one of the $${k}$ kinds has at most $${b - 1}$?`,
        `That worst case has $${k} \\cdot ${b - 1} = ${k * (b - 1)}$ ${ctx.obj}. One more forces a kind to reach $${b}$.`,
      ],
      solution: [
        `With $${k * (b - 1)}$ ${ctx.obj} you could have exactly $${b - 1}$ of each of the $${k}$ kinds, so $${k * (b - 1)}$ is not enough.`,
        `With $${N}$, the generalized pigeonhole principle gives a kind with at least $\\lceil ${N}/${k} \\rceil = ${ceilDiv(N, k)}$.`,
        `So the answer is $k(b - 1) + 1 = ${k} \\cdot ${b - 1} + 1 = ${N}$.`,
      ],
    };
  }
  const { N, k } = d;
  const ctx = CEIL_CTX[d.ctx];
  const m = ceilDiv(N, k);
  const spread = range(0, k - 1).map((i) => Math.floor(N / k) + (i < N % k ? 1 : 0));
  check(spread.reduce((a, x) => a + x, 0) === N && Math.max(...spread) === m, `ceil ${N} ${k}`);
  return {
    prompt: `$${N}$ ${ctx.obj} are each assigned to one of $${k}$ ${ctx.box}. What is the **largest** number $m$ for which you can be sure that some one of the ${ctx.box} gets at least $m$ ${ctx.obj}?`,
    answer: { type: 'number', value: String(m) },
    hints: [`The generalized pigeonhole principle: with $N$ objects in $k$ boxes, some box gets at least $\\lceil N/k \\rceil$.`, `Compute $${N}/${k}$ and round **up**.`],
    solution: [
      `By the generalized pigeonhole principle, some of the ${ctx.box} gets at least $\\lceil ${N}/${k} \\rceil = ${m}$ ${ctx.obj}.`,
      `You can't promise more: spreading them as evenly as possible gives $${spread.join(', ')}$, where no one gets more than $${m}$.`,
    ],
  };
}
const WO_FIXED = { mode: 'min', k: 6, b: 5, ctx: 0 };

// trap: 25 jobs on 4 servers, what is (not) guaranteed
const TRAP = [
  { claim: `some server gets at least ${G_CEIL} jobs`, holds: (c) => Math.max(...c) >= G_CEIL, ce: null },
  { claim: `every server gets at least ${G_CEIL - 1} jobs`, holds: (c) => Math.min(...c) >= G_CEIL - 1, ce: [GJ, 0, 0, 0] },
  { claim: `some server gets exactly ${G_CEIL} jobs`, holds: (c) => c.includes(G_CEIL), ce: [10, 5, 5, 5] },
  { claim: `some server gets at least ${G_CEIL + 1} jobs`, holds: (c) => Math.max(...c) >= G_CEIL + 1, ce: [G_CEIL, G_CEIL - 1, G_CEIL - 1, G_CEIL - 1] },
].map((t) => ({ ...t, always: G_COMPS.every(t.holds) }));
check(TRAP.every((t) => (t.ce ? t.ce.length === GK && t.ce.reduce((a, x) => a + x, 0) === GJ && !t.holds(t.ce) && !t.always : t.always)), 'trap');

// same-degree: a 5-machine network, and every graph on 5 vertices
const SD_IDS = ['a', 'b', 'c', 'd', 'e'];
const SD_EDGES = [['a', 'b'], ['a', 'c'], ['a', 'd'], ['b', 'c'], ['d', 'e']];
const SD_DEG = Object.fromEntries(SD_IDS.map((v) => [v, SD_EDGES.filter((e) => e.includes(v)).length]));
const SD_DUP = SD_IDS.filter((v) => SD_IDS.some((w) => w !== v && SD_DEG[w] === SD_DEG[v]));
const ALL_PAIRS = subsetsOf(range(0, 4), 2);
const GRAPHS = range(0, 2 ** ALL_PAIRS.length - 1).map((mask) => ALL_PAIRS.filter((_, i) => (mask >> i) & 1));
const degreesOf = (E) => range(0, 4).map((v) => E.filter((e) => e.includes(v)).length);
check(GRAPHS.every((E) => new Set(degreesOf(E)).size < 5), 'same degree');
const N_GRAPHS = GRAPHS.length;
const SD_POS = Object.fromEntries(SD_IDS.map((v, i) => {
  const t = (-90 + 72 * i) * (Math.PI / 180);
  return [v, [Math.round(135 * Math.cos(t)), Math.round(135 * Math.sin(t))]];
}));

// try-generalized: 45 servers in 7 racks
const RN = 45;
const RK = 7;
const R_CEIL = ceilDiv(RN, RK);
/** Every placement up to the order of the racks: k counts, largest first, summing to n. */
const sortedSplits = (n, k, cap = n) => (k === 0 ? (n === 0 ? [[]] : []) : range(Math.ceil(n / k), Math.min(n, cap)).flatMap((first) => sortedSplits(n - first, k - 1, first).map((rest) => [first, ...rest])));
const R_COMPS = sortedSplits(RN, RK); // every claim below ignores the order of the racks
const R_CHOICES = [
  { id: 'a', label: `Some rack holds at least $${R_CEIL}$ servers.`, holds: (c) => Math.max(...c) >= R_CEIL },
  { id: 'b', label: `Some rack holds at least $${R_CEIL + 1}$ servers.`, holds: (c) => Math.max(...c) >= R_CEIL + 1 },
  { id: 'c', label: `Every rack holds at least $${R_CEIL - 1}$ servers.`, holds: (c) => Math.min(...c) >= R_CEIL - 1 },
  { id: 'd', label: `Some rack holds exactly $${R_CEIL}$ servers.`, holds: (c) => c.includes(R_CEIL) },
].map((c) => ({ ...c, always: R_COMPS.every(c.holds) }));
const R_ANSWER = R_CHOICES.filter((c) => c.always).map((c) => c.id);
check(R_ANSWER.length === 1, 'racks: one right choice');
/** A readable counterexample: prefer an even spread, then everything in one rack, then one big rack. */
const R_CE = {
  b: range(0, RK - 1).map((i) => Math.floor(RN / RK) + (i < RN % RK ? 1 : 0)),
  c: [RN, ...range(1, RK - 1).map(() => 0)],
  d: [RN - (RK - 1) * (R_CEIL - 1), ...range(1, RK - 1).map(() => R_CEIL - 1)],
};
check(Object.entries(R_CE).every(([id, ce]) => ce.reduce((a, x) => a + x, 0) === RN && !R_CHOICES.find((c) => c.id === id).holds(ce)), 'rack counterexamples');

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const showAll = (s, mobs, opts = { shift: [0, 0] }) => s.all(...mobs.map((m) => m.fadeIn(opts)));
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const tuple = (xs) => `(${xs.join(', ')})`;

/** Boxes in a row (bins), with labels under them; slot(i, j) is where the j-th object in box i sits. */
function bins(s, { k, x0, dx, w, top, bottom, labels, size = 30, label = (t) => s.text(t, { x: 0, y: 0, size, color: C.muted, visible: false }) }) {
  const rects = range(0, k - 1).map((i) => s.rect(x0 + dx * i - w / 2, top, w, bottom - top, { radius: 10, color: C.muted, width: 3, visible: false }));
  const labs = labels.map((t, i) => {
    const m = label(t);
    m.set({ x: x0 + dx * i, y: bottom + 28 });
    return m;
  });
  return { rects, labs, cx: (i) => x0 + dx * i };
}
/** Round-robin dots for a stack picture: dot n goes to box n mod k. */
const stackDots = (s, n, k, cx, bottom, color = C.blue, r = 11, gap = 28) =>
  range(0, n - 1).map((t) => s.dot(cx(t % k), bottom - 20 - gap * Math.floor(t / k), { r, color, visible: false }));

// ---------------------------------------------------------------- lecture

export default {
  id: 'pigeonhole',
  title: 'The pigeonhole principle',
  goals: [
    'State the pigeonhole principle, also as "a function from a bigger set to a smaller one is not one-to-one"',
    'Decide whether the principle applies by naming the pigeons and the holes',
    'Use the generalized form: $N$ objects in $k$ boxes put at least $\\lceil N/k \\rceil$ in some box',
    'Find the smallest number of objects that guarantees $b$ in one box: $k(b - 1) + 1$',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'hash-collision',
      title: 'Six keys, five buckets',
      scene(s) {
        const keyX = (i) => 180 + 120 * i;
        const keys = KEYS.map((w, i) => s.text(w, { x: keyX(i), y: 95, size: 32, font: 'mono', color: i === BUCKETS ? C.orange : C.blue, visible: false }));
        const bx = (b) => 160 + 150 * b;
        const rects = range(0, BUCKETS - 1).map((b) => s.rect(bx(b) - 60, 205, 120, 175, { radius: 10, color: C.muted, width: 3, visible: false }));
        const labs = range(0, BUCKETS - 1).map((b) => tc(s, String(b), bx(b), 410, { size: 30, color: C.muted }));
        const slot = (b, j) => [bx(b), 255 + 70 * j];
        const stamp = s.stamp('collision', { x: 480, y: 470, color: 'red', size: 32 });
        const moral = s.text('6 keys, 5 buckets: some bucket gets 2, whatever the hash function', { x: 480, y: 538, size: 30, color: C.ink, visible: false });
        return { keys, rects, labs, slot, stamp, moral };
      },
      steps: [
        {
          say: 'A hash table has five buckets, and six keys arrive. Each key is hashed to one bucket.',
          do: async (s, o) => {
            await showAll(s, [...o.rects, ...o.labs]);
            await s.stagger(o.keys.map((k) => () => k.fadeIn({ shift: [0, -10] })), 150);
          },
        },
        {
          say: 'In the best case for the table, the first five keys all land in different buckets.',
          do: (s, o) => s.stagger(o.keys.slice(0, BUCKETS).map((k, i) => () => k.moveTo(...o.slot(KEY_H[i], 0), { duration: 600 })), 250),
        },
        {
          say: 'But the sixth key has nowhere new to go. Every bucket is taken, so it lands on top of another key.',
          do: async (s, o) => {
            await o.keys[BUCKETS].moveTo(...o.slot(COLLIDE, 1), { duration: 700 });
            await s.all(o.rects[COLLIDE].recolor(C.red), o.stamp.slam());
          },
        },
        {
          say: 'No hash function can avoid this. Six keys and five buckets guarantee a collision.',
          do: (s, o) => o.moral.fadeIn(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'principle',
      title: 'The principle, and the function view',
      scene(s) {
        const card = s.defCard({
          kind: 'theorem',
          title: 'Pigeonhole principle',
          y: 122,
          width: 860,
          body: 'If $n + 1$ or more objects are placed into $n$ boxes, then some box holds at least two of them.',
          visible: false,
        });
        const map = s.mapDiagram({ x: 240, y: 410, domain: P_DOM, codomain: P_COD, arrows: [], labels: ['X', 'Y'], name: 'f', gap: 240, spacing: 52, visible: false });
        const fn = tl(s, 'f: X \\to Y, \\quad |X| > |Y|', 470, 250, { size: 34 });
        const not = note(s, '$\\Rightarrow$ $f$ is not one-to-one: two inputs share an output', 470, 315, { width: 440, color: C.blue });
        const proof = note(s, 'Why: if $f$ were one-to-one, its $|X|$ outputs would be different elements of $Y$, so $|X| \\le |Y|$. Contradiction.', 470, 450, { width: 440, color: C.ink });
        return { card, map, fn, not, proof };
      },
      steps: [
        {
          say: 'The pigeonhole principle: put $n + 1${n plus one} or more objects into $n${n} boxes, and some box gets at least two.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Read it as a function. Each object maps to its box; with four inputs and three outputs, two arrows must meet.',
          do: async (s, o) => {
            await o.map.fadeIn({ shift: [0, 0] });
            await s.stagger(P_MAP.map((j, i) => () => o.map.addArrow(i, j)), 300);
            await o.map.showCollision();
          },
        },
        {
          say: 'In general: a function from $X${X} to $Y${Y} with more inputs than outputs cannot be one-to-one.',
          do: async (s, o) => {
            await o.fn.write();
            await o.not.fadeIn();
          },
        },
        {
          say: 'The proof is one line by contradiction. A one-to-one function sends different inputs to different outputs, so $Y${Y} would need at least as many elements as $X${X}.',
          do: (s, o) => o.proof.fadeIn(),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'remainders',
      title: 'Choosing the holes: remainders',
      scene(s) {
        const nums = NUMS.map((n, i) => tc(s, String(n), 130 + 100 * i, 95, { size: 34, color: C.blue }));
        const roles = s.text('pigeons: the 8 integers   ·   holes: the remainders mod 7', { x: 480, y: 160, size: 30, color: C.muted, visible: false });
        const hx = (r) => 150 + 110 * r;
        const rects = range(0, MOD - 1).map((r) => s.rect(hx(r) - 45, 210, 90, 160, { radius: 10, color: C.muted, width: 3, visible: false }));
        const labs = range(0, MOD - 1).map((r) => tc(s, String(r), hx(r), 400, { size: 30, color: C.muted }));
        const slot = (r, j) => [hx(r), 255 + 70 * j];
        const res = tc(s, `${PB} - ${PA} = ${P_DIFF} = ${P_DIFF / MOD} \\cdot ${MOD}`, 480, 455, { size: 36, color: C.green });
        const tight = s.text('Seven integers are not enough: 0, 1, …, 6 all have different remainders.', { x: 480, y: 528, size: 30, width: 860, color: C.muted, visible: false });
        return { nums, roles, rects, labs, slot, res, tight };
      },
      steps: [
        {
          say: 'A claim: among any eight integers, two differ by a multiple of seven. The trick is choosing the holes: use the seven possible remainders on division by seven.',
          do: async (s, o) => {
            await s.stagger(o.nums.map((m) => () => m.fadeIn({ shift: [0, -10] })), 120);
            await o.roles.fadeIn();
            await showAll(s, [...o.rects, ...o.labs]);
          },
        },
        {
          say: 'Drop each integer into the box of its remainder, exactly like hashing with $n \\bmod 7${n mod seven}.',
          do: (s, o) => {
            const seen = {};
            return s.stagger(o.nums.map((m, i) => () => {
              const j = seen[RES[i]] ?? 0;
              seen[RES[i]] = j + 1;
              return m.moveTo(...o.slot(RES[i], j), { duration: 500 });
            }), 220);
          },
        },
        {
          say: 'Eight integers, seven remainders: two share a box. Same remainder means their difference is divisible by seven.',
          do: async (s, o) => {
            await s.all(o.rects[RES[PAIR[0]]].recolor(C.green), ...PAIR.map((i) => o.nums[i].recolor(C.green)));
            await o.res.write();
          },
        },
        {
          say: 'And eight is the least that works: zero through six are seven integers with all different remainders.',
          do: (s, o) => o.tight.fadeIn(),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-applies',
      kind: 'try',
      title: 'Does pigeonhole apply?',
      say: 'Your turn. For each statement, name the pigeons and the holes, then compare the counts.',
      prompt: 'Select every statement that the pigeonhole principle **guarantees**.',
      answer: { type: 'multi', value: APPLIES_ANSWER },
      choices: APPLIES.map((x) => ({
        id: x.id,
        label: x.label,
        why: x.yes
          ? `Guaranteed: $${x.pigeons}$ ${x.what}, and $${x.pigeons} > ${x.holes}$.`
          : `Not guaranteed: $${x.pigeons}$ ${x.what}, and $${x.pigeons} \\le ${x.holes}$, so all of them can be different.`,
      })),
      hint: 'The principle applies only when there are strictly more pigeons than holes.',
      solution: [
        ...APPLIES.map((x) => `${x.yes ? 'Yes' : 'No'}: $${x.pigeons}$ ${x.what}; $${x.pigeons} ${x.yes ? '>' : '\\le'} ${x.holes}$.`),
        'When pigeons do not outnumber holes, the principle says nothing; the statement might still happen to be true for a particular group, but it is not guaranteed.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'generalized',
      title: 'More objects, bigger piles',
      scene(s) {
        const head = s.text(`${GJ} jobs, ${GK} servers`, { x: 285, y: 95, size: 32, color: C.ink, visible: false });
        const b = bins(s, { k: GK, x0: 120, dx: 110, w: 84, top: 270, bottom: 490, labels: range(1, GK).map((i) => `s_${i}`), label: (t) => s.tex(t, { x: 0, y: 0, size: 30, color: C.muted, visible: false }) });
        const dots = stackDots(s, GJ - 1, GK, b.cx, 490);
        const last = s.dot(b.cx(0), 490 - 20 - 28 * (G_CEIL - 1), { r: 11, color: C.yellow, visible: false });
        const card = s.defCard({
          kind: 'theorem',
          title: 'Generalized pigeonhole',
          x: 725,
          y: 165,
          width: 370,
          body: 'If $N$ objects go into $k$ boxes, some box holds at least $\\lceil N/k \\rceil$ of them.',
          visible: false,
        });
        const val = tl(s, `\\lceil ${GJ}/${GK} \\rceil = ${G_CEIL}`, 545, 335, { size: 38, color: C.green });
        const why = note(s, 'If every box held at most $\\lceil N/k \\rceil - 1$:', 545, 405, { width: 370, color: C.ink });
        const ineq = tl(s, 'k\\,(\\lceil N/k \\rceil - 1) < N', 545, 478, { size: 32 });
        const nums = tl(s, `${GK} \\cdot ${G_CEIL - 1} = ${G_EVEN} < ${GJ}`, 545, 532, { size: 32, color: C.red });
        return { head, b, dots, last, card, val, why, ineq, nums };
      },
      steps: [
        {
          say: 'Twenty five jobs go to four servers, handed out as evenly as possible, round robin. After twenty four jobs, every server has six.',
          do: async (s, o) => {
            await showAll(s, [o.head, ...o.b.rects, ...o.b.labs]);
            await s.stagger(o.dots.map((d) => () => d.draw()), 60);
          },
        },
        {
          say: 'The twenty fifth job lands somewhere, and that server now has seven. Spreading them any other way only makes some pile taller.',
          do: async (s, o) => {
            await o.last.draw();
            await s.ring(o.b.rects[0], { color: 'yellow', shape: 'box', pad: 8 });
          },
        },
        {
          say: 'That is the generalized principle: $N${N} objects in $k${k} boxes put at least $\\lceil N/k \\rceil${N over k, rounded up} in some box. Here that is seven.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.val.write();
          },
        },
        {
          say: 'Why the ceiling? If every box held one less than that, the boxes would hold fewer than $N${N} objects in total. Here, four times six is only twenty four.',
          do: async (s, o) => {
            await o.why.fadeIn();
            await o.ineq.write();
            await o.nums.write();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'how-many',
      title: 'How many guarantee it?',
      scene(s) {
        const q = s.text(`A shuffle picks songs from ${HK} genres. How many picks guarantee ${HB} of one genre?`, { x: 480, y: 80, size: 30, width: 860, color: C.ink, visible: false });
        const b = bins(s, { k: HK, x0: 110, dx: 100, w: 80, top: 250, bottom: 470, labels: GENRES });
        const dots = stackDots(s, H_MIN - 1, HK, b.cx, 470, C.blue, 13, 34);
        const last = s.dot(b.cx(2), 470 - 20 - 34 * (HB - 1), { r: 13, color: C.yellow, visible: false });
        const worst = tl(s, `${H_MIN - 1} = ${HK} \\cdot ${HB - 1}`, 600, 190, { size: 34 });
        const worstNote = note(s, `no genre has ${HB} yet`, 600, 240, { color: C.red });
        const next = tl(s, `\\lceil ${H_MIN}/${HK} \\rceil = ${HB}`, 600, 320, { size: 34, color: C.green });
        const formula = tl(s, 'N = k(b - 1) + 1', 565, 410, { size: 38 });
        const fnum = tl(s, `= ${HK} \\cdot ${HB - 1} + 1 = ${H_MIN}`, 640, 470, { size: 34, color: C.green });
        return { q, b, dots, last, worst, worstNote, next, formula, fnum };
      },
      steps: [
        {
          say: 'Now turn it around. Songs come in five genres: how many picks guarantee four songs of one genre? Think of the worst case, where the picks dodge four as long as they can.',
          do: async (s, o) => {
            await o.q.fadeIn();
            await showAll(s, [...o.b.rects, ...o.b.labs]);
          },
        },
        {
          say: 'The worst case is three of each genre: fifteen songs, and still no genre has four. So fifteen picks are not enough.',
          do: async (s, o) => {
            await s.stagger(o.dots.map((d) => () => d.draw()), 70);
            await s.all(o.worst.write(), o.worstNote.fadeIn());
          },
        },
        {
          say: 'The sixteenth song makes four in whichever genre it joins. Sixteen picks are enough, every time.',
          do: async (s, o) => {
            await o.last.draw();
            await s.all(s.ring(o.b.rects[2], { color: 'yellow', shape: 'box', pad: 8 }), o.next.write());
          },
        },
        {
          say: 'With $k${k} kinds and a target of $b${b}, the worst case holds $b - 1${b minus one} of each kind, so you need $k(b - 1) + 1${k times b minus one, plus one} objects.',
          do: async (s, o) => {
            await o.formula.write();
            await o.fnum.write();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'pair-holes',
      title: 'Choosing the holes: pairs',
      scene(s) {
        const nx = (v) => 165 + 70 * (v - 1);
        const row = range(1, PH_N).map((v) => tc(s, String(v), nx(v), 95, { size: 34 }));
        const rings = PH_PICK.map((v) => s.circle(nx(v), 95, 26, { color: C.blue, width: 3, visible: false }));
        const hx = (h) => 160 + 160 * h;
        const rects = PH_PAIRS.map((_, h) => s.rect(hx(h) - 65, 200, 130, 150, { radius: 10, color: C.muted, width: 3, visible: false }));
        const labs = PH_PAIRS.map((p, h) => tc(s, `\\{${p[0]}, ${p[1]}\\}`, hx(h), 380, { size: 30, color: C.muted }));
        const chips = PH_PICK.map((v) => tc(s, String(v), nx(v), 95, { size: 34, color: C.blue }));
        const slot = (h, j) => [hx(h) - 28 + 56 * j, 275];
        const res = tc(s, `${PH_PAIRS[PH_HIT][0]} + ${PH_PAIRS[PH_HIT][1]} = ${PH_N + 1}`, 480, 460, { size: 38, color: C.green });
        const tight = s.text(`Five numbers can avoid it: ${range(1, PH_PAIRS.length).join(', ')}.`, { x: 480, y: 530, size: 30, color: C.muted, visible: false });
        return { row, rings, rects, labs, chips, slot, res, tight };
      },
      steps: [
        {
          say: 'Pick any six numbers from one to ten. Then two of them add up to eleven. Here is one choice of six.',
          do: async (s, o) => {
            await showAll(s, o.row);
            await s.stagger(o.rings.map((r) => () => r.draw({ duration: 400 })), 150);
          },
        },
        {
          say: 'The holes are not numbers this time but pairs that add up to eleven: one and ten, two and nine, and so on. Five pairs cover every number once.',
          do: async (s, o) => {
            await s.stagger(o.rects.map((r, h) => () => s.all(r.fadeIn({ shift: [0, 0] }), o.labs[h].fadeIn({ shift: [0, 0] }))), 200);
          },
        },
        {
          say: 'Each chosen number goes into the box of its pair. Six numbers, five boxes: some box gets both of its numbers, and those two add to eleven.',
          do: async (s, o) => {
            const seen = {};
            await s.stagger(o.chips.map((m, i) => () => {
              const h = holeOf(PH_PICK[i]);
              const j = seen[h] ?? 0;
              seen[h] = j + 1;
              m.show();
              return m.moveTo(...o.slot(h, j), { duration: 500 });
            }), 220);
            await s.all(o.rects[PH_HIT].recolor(C.green), o.res.write());
          },
        },
        {
          say: 'Five numbers are not enough: one through five has no such pair. Picking good holes is the creative step in every pigeonhole proof.',
          do: (s, o) => o.tight.fadeIn(),
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-guarantee',
      kind: 'workout',
      title: 'How many to be sure?',
      say: 'Grab paper. Picture the worst case first, then count.',
      ...guaranteeItem(WO_FIXED),
      generate(rand) {
        const mode = rand.pick(['min', 'ceil']);
        if (mode === 'min') return guaranteeItem({ mode, k: rand.int(3, 12), b: rand.int(3, 8), ctx: rand.int(0, MIN_CTX.length - 1) });
        const k = rand.int(3, 12);
        let N = rand.int(2 * k + 1, 15 * k);
        if (N % k === 0) N += 1;
        return guaranteeItem({ mode, N, k, ctx: rand.int(0, CEIL_CTX.length - 1) });
      },
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'trap',
      title: 'The trap: what is not promised',
      scene(s) {
        const head = s.text(`${GJ} jobs on ${GK} servers. Which claims are guaranteed?`, { x: 480, y: 70, size: 32, color: C.ink, visible: false });
        const rows = TRAP.map((t, i) => {
          const y = 150 + 80 * i;
          return {
            claim: note(s, t.claim, 60, y, { color: C.ink, size: 32 }),
            mark: tc(s, t.always ? '\\checkmark' : '\\times', 590, y, { size: 38, color: t.always ? C.green : C.red }),
            ce: t.ce ? tl(s, tuple(t.ce), 640, y, { size: 32, color: C.red }) : note(s, 'always', 640, y, { color: C.green }),
          };
        });
        const moral = s.text('Pigeonhole promises one box with at least $\\lceil N/k \\rceil$. It says nothing about which box, or about the others.', { x: 480, y: 485, size: 30, width: 840, color: C.yellow, visible: false });
        return { head, rows, moral };
      },
      steps: [
        {
          say: 'Here’s the trap: reading more into the principle than it says. With twenty five jobs on four servers, some server gets at least seven. That one is guaranteed.',
          do: async (s, o) => {
            await o.head.fadeIn();
            const r = o.rows[0];
            await r.claim.fadeIn();
            await s.all(r.mark.fadeIn({ shift: [0, 0] }), r.ce.fadeIn());
          },
        },
        {
          say: 'Every server getting at least six is not: one server could take all twenty five. Next to each claim that fails is a split that breaks it.',
          do: async (s, o) => {
            const r = o.rows[1];
            await r.claim.fadeIn();
            await s.all(r.mark.fadeIn({ shift: [0, 0] }), r.ce.write());
          },
        },
        {
          say: 'Some server with exactly seven is not promised either, and neither is a server with eight: an even split stops at seven.',
          do: (s, o) => s.stagger(o.rows.slice(2).map((r) => () => s.all(r.claim.fadeIn(), r.mark.fadeIn({ shift: [0, 0] }), r.ce.write())), 700),
        },
        {
          say: 'The principle promises one box with at least the ceiling of $N/k${N over k}, and nothing about which box or about the others.',
          do: (s, o) => o.moral.fadeIn(),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'same-degree',
      title: 'A pigeonhole proof about networks',
      scene(s) {
        const claim = s.text('In every network of $n \\ge 2$ machines, two machines have the same number of links.', { x: 480, y: 75, size: 30, width: 860, color: C.ink, visible: false });
        const g = s.graph({ x: 200, y: 350, nodes: SD_POS, edges: SD_EDGES, nodeR: 26, size: 30, visible: false });
        const lines = [
          note(s, 'Holes: the possible degrees $0, 1, \\dots, n - 1$. That is $n$ holes for $n$ machines, not enough yet.', 385, 192, { width: 525, color: C.ink }),
          note(s, 'But $0$ and $n - 1$ never both occur: a machine linked to all the others leaves no machine isolated.', 385, 326, { width: 525, color: C.ink }),
          note(s, 'So the $n$ machines use at most $n - 1$ degrees, and two of them share one.', 385, 446, { width: 525, color: C.green }),
          note(s, `Checked by brute force: all ${N_GRAPHS} networks on 5 machines.`, 385, 530, { width: 525 }),
        ];
        return { claim, g, lines };
      },
      steps: [
        {
          say: 'A pigeonhole proof about networks. Claim: in any network of two or more machines, two machines have the same number of direct links, the same degree.',
          do: async (s, o) => {
            await o.claim.fadeIn();
            await o.g.build();
            await s.all(...SD_IDS.map((v) => o.g.note(v, String(SD_DEG[v]), { color: SD_DUP.includes(v) ? 'yellow' : 'muted' })));
            await o.g.highlightNodes(SD_DUP, 'yellow');
          },
        },
        {
          say: 'The pigeons are the $n${n} machines and the holes are the degrees, zero to $n - 1${n minus one}. That is $n${n} holes for $n${n} pigeons, not enough yet.',
          do: (s, o) => o.lines[0].fadeIn(),
        },
        {
          say: 'But degree zero and degree $n - 1${n minus one} can’t both happen. A machine linked to every other machine means no machine is isolated.',
          do: (s, o) => o.lines[1].fadeIn(),
        },
        {
          say: 'So $n${n} machines fit into at most $n - 1${n minus one} holes, and two share a degree. For five machines, a computer can confirm it on every possible network.',
          do: async (s, o) => {
            await o.lines[2].fadeIn();
            await o.lines[3].fadeIn();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'try-generalized',
      kind: 'try',
      title: 'Servers in racks',
      say: 'Your turn. Decide what the generalized principle really promises.',
      prompt: `A data center installs $${RN}$ servers in $${RK}$ racks. Which statement is **guaranteed**, however the servers are placed?`,
      answer: { type: 'choice', value: R_ANSWER[0] },
      choices: R_CHOICES.map((c) => ({
        id: c.id,
        label: c.label,
        why: c.always
          ? `Yes: $\\lceil ${RN}/${RK} \\rceil = ${R_CEIL}$, so some rack holds at least $${R_CEIL}$.`
          : `Not guaranteed: the placement $${tuple(R_CE[c.id])}$ uses all $${RN}$ servers and breaks it.`,
      })),
      hint: `Compute $\\lceil ${RN}/${RK} \\rceil$, and for every other claim look for one placement that breaks it.`,
      solution: [
        `By the generalized pigeonhole principle some rack holds at least $\\lceil ${RN}/${RK} \\rceil = ${R_CEIL}$ servers.`,
        ...['b', 'c', 'd'].map((id) => `"${R_CHOICES.find((c) => c.id === id).label}" fails for the placement $${tuple(R_CE[id])}$.`),
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-ph',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain the principle in your own words.',
      prompt: 'Explain how you set up a pigeonhole argument: what the pigeons and holes are, what the principle lets you conclude, and why $k(b - 1) + 1$ objects are needed to guarantee $b$ of one kind among $k$ kinds, but $k(b - 1)$ are not enough.',
      points: [
        'Pigeons are the objects, holes are the categories; each object goes to exactly one hole, like a function from pigeons to holes.',
        'More pigeons than holes forces two pigeons into one hole: the function is not one-to-one.',
        'With $N$ objects in $k$ holes, some hole gets at least $\\lceil N/k \\rceil$; nothing is promised about which hole or the others.',
        'With $k(b - 1)$ objects you can have exactly $b - 1$ in every hole, so $b$ is not guaranteed.',
        'One more object, $k(b - 1) + 1$, gives $\\lceil N/k \\rceil = b$, so some hole reaches $b$.',
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• More objects than boxes: some box gets two. A function into a smaller set is not one-to-one.', 95),
          recapItem(s, '• The skill is choosing the holes: remainders, pairs, possible degrees.', 190),
          recapItem(s, '• $N$ objects in $k$ boxes: some box gets at least $\\lceil N/k \\rceil$.', 275),
          recapItem(s, '• To guarantee $b$ of one kind among $k$ kinds, take $k(b - 1) + 1$.', 360),
          recapItem(s, 'Next: relations, and how to draw and test them.', 465, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'With more objects than boxes, some box gets two. As a function, a map into a smaller set cannot be one-to-one.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The real work is choosing the holes: remainders, pairs that sum to a target, possible degrees.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The general form: $N${N} objects in $k${k} boxes put at least $\\lceil N/k \\rceil${N over k, rounded up} in one box.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'And to guarantee $b${b} of one kind among $k${k} kinds, take the worst case plus one: $k(b - 1) + 1${k times b minus one, plus one}.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: relations, and how to draw them and test their properties.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
