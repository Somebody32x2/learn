/**
 * Lecture 15 · Sets, subsets and power sets (ldm/PLAN.md). CSE 2400 schedule: Sep 22.
 *
 * Beat design:
 *   what-is-a-set      roster notation; order and repeats don't change a set (the ports a web server listens on)
 *   membership         ∈ / ∉ on a one-set Venn diagram inside the universal set U of port numbers
 *   number-sets        ℕ (from 0), ℤ, ℤ⁺, ℚ, ℝ as nested regions; sample numbers land in the smallest one
 *   try-number-sets    which membership statement about ℤ⁺, ℕ, ℚ, ℤ is true
 *   set-builder        {n ∈ ℕ : …} as a filter run on 0..15, roster with an ellipsis, a comprehension, infinite sets
 *   cardinality        |A| counts distinct elements; ∅ and |∅| = 0; counting a pattern; finite vs infinite
 *   blanks-builder     set-builder → roster (chips) and cardinality (typed)
 *   subsets            A ⊆ B element by element, one witness refutes it, ∅ ⊆ A ⊆ U (app permissions)
 *   proper-equal       A = B iff ⊆ both ways; proper subset ⊂; ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ
 *   in-vs-subset       the trap: sets of sets as folders; ∈ looks one level down, ⊆ checks every element; ∅ ≠ {∅}
 *   try-in-or-subset   select every true ∈ / ⊆ / |·| statement about a set of sets
 *   power-set          P({r, w, x}) listed by size
 *   power-count        subsets ↔ bit strings ↔ chmod digits; |P(A)| = 2^n
 *   wo-power-set       |P(A)| for a roster with repeats, nested sets and ∅ (generate)
 *   explain-in-subset  element versus subset, in your own words
 *   recap              the five ideas, and what comes next
 */
import { C, FILL } from '../../lectern/src/core/stage.js';
import { set, has, subset, proper, equal, minus, powerset, texEl, texSet, range } from './_sets-lib.js';

// ---------------------------------------------------------------- data (pure)

const relIn = (S, x) => (has(S, x) ? '\\in' : '\\notin');
const relSub = (X, Y) => (subset(X, Y) ? '\\subseteq' : '\\not\\subseteq');
const relEq = (X, Y) => (equal(X, Y) ? '=' : '\\neq');

// what-is-a-set, membership
const PORTS = set([22, 80, 443]);
const SHUFFLED = [443, 22, 80];
const REPEATED = [80, 22, 443, 80, 22];
const DUPS = REPEATED.map((x, i) => (REPEATED.indexOf(x) < i ? i : -1)).filter((i) => i >= 0);
const PORT_IN = 443;
const PORT_OUT = 8080;
const OUTSIDE = [PORT_OUT, 21];

// number-sets: a number is p/q, or irrational
const isInt = (x) => !x.irr && x.p % x.q === 0;
const IN = {
  N: (x) => isInt(x) && x.p / x.q >= 0,
  Zp: (x) => isInt(x) && x.p / x.q > 0,
  Z: isInt,
  Q: (x) => !x.irr,
  R: () => true,
};
const smallest = (x) => ['N', 'Z', 'Q', 'R'].find((k) => IN[k](x));
const SAMPLES = [
  { tex: '0', p: 0, q: 1 },
  { tex: '1', p: 1, q: 1 },
  { tex: '42', p: 42, q: 1 },
  { tex: '-7', p: -7, q: 1 },
  { tex: '-1', p: -1, q: 1 },
  { tex: '3/4', p: 3, q: 4 },
  { tex: '-0.5', p: -1, q: 2 },
  { tex: '\\sqrt{2}', irr: true },
  { tex: '\\pi', irr: true },
];
/** Nested regions [x, y, w, h], labels and the row where their own samples sit. */
const NEST = {
  R: { rect: [40, 60, 440, 490], label: [72, 100], row: { y: 102, x0: 250, dx: 120 }, color: C.red, tex: '\\mathbb{R}' },
  Q: { rect: [65, 140, 390, 395], label: [97, 180], row: { y: 182, x0: 250, dx: 120 }, color: C.orange, tex: '\\mathbb{Q}' },
  Z: { rect: [90, 220, 340, 300], label: [122, 260], row: { y: 262, x0: 250, dx: 110 }, color: C.teal, tex: '\\mathbb{Z}' },
  N: { rect: [115, 300, 290, 205], label: [147, 340], row: { y: 425, x0: 190, dx: 85 }, color: C.blue, tex: '\\mathbb{N}' },
};
const PLACED = SAMPLES.map((x) => {
  const k = smallest(x);
  const i = SAMPLES.filter((y) => smallest(y) === k).indexOf(x);
  const { y, x0, dx } = NEST[k].row;
  return { ...x, kind: k, at: [x0 + i * dx, y] };
});

// try-number-sets
const NUM_CHOICES = [
  { id: 'a', x: { p: 0, q: 1 }, S: 'Zp', label: '$0 \\in \\mathbb{Z}^+$' },
  { id: 'b', x: { p: -4, q: 1 }, S: 'N', label: '$-4 \\in \\mathbb{N}$' },
  { id: 'c', x: { p: 7, q: 4 }, S: 'Q', label: '$\\tfrac{7}{4} \\in \\mathbb{Q}$' },
  { id: 'd', x: { p: 5, q: 2 }, S: 'Z', label: '$2.5 \\in \\mathbb{Z}$' },
].map((c) => ({ ...c, truth: IN[c.S](c.x) }));
const NUM_ANSWER = NUM_CHOICES.find((c) => c.truth).id;

// set-builder, cardinality
const CAND = range(0, 15);
const keepT = (n) => n < 16 && n % 2 === 1;
const T_SET = CAND.filter(keepT);
/** {first three, …, last} for an arithmetic run. */
const texRun = (xs) => `\\{${xs.slice(0, 3).join(', ')}, \\dots, ${xs.at(-1)}\\}`;
const TWICE = [80, 22, 80];

// blanks-builder: set-builder → roster, with the slips students make as the other chips
const ZW = range(-12, 12);
const BUILD = [
  {
    name: 'A',
    tex: '\\{x \\in \\mathbb{Z} : -2 \\le x < 3\\}',
    els: ZW.filter((x) => -2 <= x && x < 3),
    wrong: [ZW.filter((x) => -2 < x && x < 3), ZW.filter((x) => -2 <= x && x <= 3), ZW.filter((x) => -2 < x && x <= 3)],
    hint: 'Include $-2$ (the $\\le$), stop before $3$ (the $<$).',
    why: 'The $\\le$ lets $-2$ in and the $<$ keeps $3$ out.',
  },
  {
    name: 'B',
    tex: '\\{n \\in \\mathbb{N} : n^2 < 10\\}',
    els: range(0, 12).filter((n) => n * n < 10),
    wrong: [range(1, 12).filter((n) => n * n < 10), ZW.filter((n) => n * n < 10), range(0, 12).filter((n) => n * n < 10).map((n) => n * n)],
    hint: 'In this course $\\mathbb{N}$ starts at $0$, and the elements are the values of $n$, not of $n^2$.',
    why: `The squares ${range(0, 12).filter((n) => n * n < 10).map((n) => `$${n}^2 = ${n * n}$`).join(', ')} are below $10$; the next one is too big, and $\\mathbb{N}$ starts at $0$.`,
  },
  {
    name: 'C',
    tex: '\\{x \\in \\mathbb{Z}^+ : x \\le 0\\}',
    els: range(1, 12).filter((x) => x <= 0),
    wrong: [[0], [1]],
    hint: 'Can a positive integer be at most $0$?',
    why: 'No positive integer is at most $0$, so nothing passes the filter.',
  },
].map((b, i) => {
  const chips = [b.els, ...b.wrong].map(texSet);
  const k = (i + 1) % chips.length; // rotate so the answer is not always first
  return { ...b, answer: texSet(b.els), chips: [...chips.slice(k), ...chips.slice(0, k)] };
});

// subsets, proper-equal
const EDITOR = set(['read', 'write', 'share']);
const VIEWER = set(['read', 'share']);
const CLAIM = set(['read', 'delete']);
const WITNESS = minus(CLAIM, EDITOR)[0];
const POS = { read: [215, 318], share: [215, 378], write: [325, 195], delete: [392, 488] };
const ROOTS = ZW.filter((x) => x * x === 9);
const PROPER = proper(VIEWER, EDITOR);
const PERM_U = set([...EDITOR, ...CLAIM]); // the universe of the picture: every permission that comes up

// in-vs-subset: S = {3, ∅, {3, 4}}
const S3 = set([3, [3, 4], []]);
const IN_LINES = [
  { key: 'card', tex: `|S| = ${S3.length}`, y: 80 },
  { key: 'in34', tex: `${texSet([3, 4])} ${relIn(S3, [3, 4])} S`, y: 155 },
  { key: 'in4', tex: `4 ${relIn(S3, 4)} S`, y: 215 },
  { key: 'sub3', tex: `\\{3\\} ${relSub([3], S3)} S`, y: 295 },
  { key: 'sub34', tex: `${texSet([3, 4])} ${relSub([3, 4], S3)} S`, y: 355 },
  { key: 'empty', tex: `\\emptyset ${relIn(S3, [])} S \\ \\text{ and } \\ \\emptyset ${relSub([], S3)} S`, y: 435 },
  { key: 'neq', tex: `\\emptyset ${relEq([], set([[]]))} \\{\\emptyset\\}`, y: 515 },
];

// try-in-or-subset: D = {0, {0}, {1, 2}}
const D = set([0, [0], [1, 2]]);
const D_CHOICES = [
  { id: 'a', label: '$\\{0\\} \\in D$', truth: has(D, [0]) },
  { id: 'b', label: '$\\{0\\} \\subseteq D$', truth: subset([0], D) },
  { id: 'c', label: '$\\{1, 2\\} \\subseteq D$', truth: subset([1, 2], D) },
  { id: 'd', label: '$|D| = 4$', truth: D.length === 4 },
];
const D_ANSWER = D_CHOICES.filter((c) => c.truth).map((c) => c.id);

// power-set, power-count
const PERMS = set(['r', 'w', 'x']);
const PA = powerset(PERMS);
const BY_SIZE = range(0, PERMS.length).map((k) => PA.filter((S) => S.length === k));
const PA_TEX = `P(A) = \\{${PA.map((S, i) => (i === 0 ? `\\part{e}{${texSet(S)}}` : i === PA.length - 1 ? `\\part{a}{${texSet(S)}}` : texSet(S))).join(', ')}\\}`;
const BITS = range(0, 2 ** PERMS.length - 1).map((i) => {
  const bits = PERMS.map((_, j) => (i >> (PERMS.length - 1 - j)) & 1);
  return { i, bits, sub: PERMS.filter((_, j) => bits[j]) };
});
const SHOW_FIRST = 5; // the row shown alone first: 101 → {r, x}

// wo-power-set
/** A roster as written (repeats and all). */
const texWritten = (xs) => `\\{${xs.map(texEl).join(', ')}\\}`;
function powerItem(elems) {
  const A = set(elems);
  const n = A.length;
  const nested = elems.filter((x) => Array.isArray(x));
  const repeats = elems.length - n;
  return {
    prompt: `Let $A = ${texWritten(elems)}$, written exactly as shown. How many elements does the power set $P(A)$ have?`,
    answer: { type: 'number', value: String(2 ** n) },
    hints: [
      'First find $|A|$: count **distinct** elements. A set listed inside $A$ (even $\\emptyset$) is one element.',
      `$A$ has $${n}$ distinct elements, and a set with $n$ elements has $2^n$ subsets.`,
    ],
    solution: [
      `Remove the repeats: $A = ${texSet(A)}$.${repeats ? ` (${repeats} repeated ${repeats === 1 ? 'entry adds' : 'entries add'} nothing.)` : ''}`,
      nested.length
        ? `${nested.length === 1 ? '' : 'Each of '}${nested.map((x) => `$${texEl(x)}$`).join(' and ')} is a single element of $A$; what is inside ${nested.length === 1 ? 'it' : 'them'} does not count separately.`
        : 'Every element listed is a plain element, counted once.',
      `So $|A| = ${n}$ and $|P(A)| = 2^{${n}} = ${2 ** n}$.`,
    ],
  };
}
const POWER_FIXED = [1, [1, 2], 2, 1, []];

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const showAll = (s, mobs, opts = { shift: [0, 0] }) => s.all(...mobs.map((m) => m.fadeIn(opts)));

/** A roster as separate symbols (head, braces, elements, commas): `.items` are the element mobs, `.frame` the rest. */
function roster(s, head, items, { x = 480, y = 300, size = 44, visible = false, color } = {}) {
  const pieces = [...(head ? [head] : []), '\\{', ...items.flatMap((t, i) => (i ? [',', t] : [t])), '\\}'];
  const row = s.symbols(pieces, { x, y, size, gap: 7, visible, color });
  const off = head ? 2 : 1;
  row.items = items.map((_, i) => row[off + 2 * i]);
  row.frame = row.filter((m) => !row.items.includes(m));
  return row;
}

/** A folder drawn as a rounded box. */
const folder = (s, x, y, w, h, color, { fill = 'ink', ...o } = {}) => s.rect(x, y, w, h, { radius: 14, color, width: 3, fill: FILL[fill], visible: false, ...o });

/** A recap line, hidden. */
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

// ---------------------------------------------------------------- lecture

export default {
  id: 'sets',
  title: 'Sets, subsets and power sets',
  goals: [
    'Describe a set in roster and set-builder notation, and read $\\in$, $\\notin$ and $|A|$',
    'Use $\\mathbb{N}$ (starting at $0$), $\\mathbb{Z}$, $\\mathbb{Q}$, $\\mathbb{R}$, the empty set and the universal set',
    'Decide $A \\subseteq B$, $A \\subset B$ and $A = B$, and tell elements from subsets in a set of sets',
    'List a power set and use $|P(A)| = 2^n$',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'what-is-a-set',
      title: 'What is a set?',
      scene(s) {
        const cap = s.text('the ports a web server listens on', { x: 330, y: 80, size: 30, color: C.muted, visible: false });
        const r1 = roster(s, 'P =', PORTS.map(texEl), { x: 330, y: 160, color: C.blue });
        const r2 = roster(s, relEq(set(SHUFFLED), PORTS), SHUFFLED.map(texEl), { x: 330, y: 260 });
        const r3 = roster(s, relEq(set(REPEATED), PORTS), REPEATED.map(texEl), { x: 330, y: 360 });
        const n2 = note(s, 'any order', 650, 260);
        const n3 = note(s, 'repeats ignored', 650, 360);
        const def = s.defCard({
          y: 482,
          width: 840,
          title: false,
          body: 'A **set** is an unordered collection of distinct objects, its **elements**. A list in curly braces is **roster notation**.',
          visible: false,
        });
        return { cap, r1, r2, r3, n2, n3, def };
      },
      steps: [
        {
          say: 'A set is a collection of objects, called its elements. The ports a web server listens on form one: $P = \\{22, 80, 443\\}${P is the set twenty-two, eighty, four forty-three}.',
          do: async (s, o) => {
            await o.cap.fadeIn();
            await s.stagger(o.r1.map((m) => () => m.fadeIn({ shift: [0, 10] })), 90);
          },
        },
        {
          say: 'Order does not matter. List four forty-three first, and you have described the very same set.',
          do: async (s, o) => {
            await showAll(s, o.r2.frame);
            await s.all(
              ...o.r2.items.map((dst, i) => {
                const src = o.r1.items[PORTS.indexOf(SHUFFLED[i])];
                const c = s.tex(src.latex, { x: src.x, y: src.y, size: 44, anchor: [0, 0.5], color: C.blue });
                return c.moveTo(dst.x, dst.y, { duration: 900 }).then(() => {
                  dst.show();
                  c.remove();
                });
              }),
            );
            await o.n2.fadeIn();
          },
        },
        {
          say: 'Repeats do not matter either. Writing eighty twice adds nothing, because an object is either in the set or it is not.',
          do: async (s, o) => {
            await s.stagger(o.r3.map((m) => () => m.fadeIn({ shift: [0, 10] })), 70);
            await s.all(...DUPS.map((i) => s.ring(o.r3.items[i], { color: 'yellow' })));
            await o.n3.fadeIn();
          },
        },
        {
          say: 'So a set is an unordered collection of distinct objects, and a list inside curly braces is called roster notation.',
          do: (s, o) => o.def.reveal(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'membership',
      title: 'Elements and the universal set',
      scene(s) {
        const v = s.venn({ x: 270, y: 320, sets: ['P'], r: 120, visible: false });
        const uTex = tl(s, 'U = \\{0, 1, 2, \\dots, 65535\\}', 500, 130, { size: 32 });
        const inTex = tl(s, `${PORT_IN} ${relIn(PORTS, PORT_IN)} P`, 500, 240, { size: 38, color: C.blue });
        const outTex = tl(s, `${PORT_OUT} ${relIn(PORTS, PORT_OUT)} P`, 500, 330, { size: 38, color: C.red });
        const vennNote = note(s, 'Venn diagram: a box for $U$, a region for each set, a dot for each element', 500, 450, { width: 400, color: C.ink });
        return { v, uTex, inTex, outTex, vennNote };
      },
      steps: [
        {
          say: 'The same set can be drawn as a region. The rectangle around it is the universal set $U${U}, everything under discussion: here, every port number from zero to $65535${sixty-five thousand five hundred thirty-five}.',
          do: async (s, o) => {
            await o.v.fadeIn({ shift: [0, 0] });
            await s.all(o.v.outline('U', 'yellow'), o.uTex.write());
          },
        },
        {
          say: 'Each port inside the circle is an element of $P${P}. We write $443 \\in P${four forty-three is in P}, read “is an element of”.',
          do: async (s, o) => {
            await o.v.outline('U', null);
            await s.stagger(PORTS.map((p) => () => o.v.element('P', String(p), { color: 'blue' })), 200);
            await o.inTex.write();
          },
        },
        {
          say: 'Port $8080${eighty-eighty} is in the universe but outside the circle, so $8080 \\notin P${eighty-eighty is not in P}.',
          do: async (s, o) => {
            await s.stagger(OUTSIDE.map((p) => () => o.v.element('!P', String(p), { color: p === PORT_OUT ? 'red' : 'muted' })), 250);
            await o.outTex.write();
          },
        },
        {
          say: 'A picture like this is a Venn diagram: a rectangle for the universe, a region for each set, and a dot for each element.',
          do: (s, o) => o.vennNote.fadeIn(),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'number-sets',
      title: 'Sets of numbers',
      scene(s) {
        const boxes = {};
        const labels = {};
        for (const [k, n] of Object.entries(NEST)) {
          boxes[k] = s.rect(...n.rect, { radius: 26, color: n.color, width: 3, visible: false });
          labels[k] = tc(s, n.tex, ...n.label, { size: 36, color: n.color });
        }
        const nums = Object.fromEntries(['N', 'Z', 'Q', 'R'].map((k) => [k, PLACED.filter((x) => x.kind === k).map((x) => tc(s, x.tex, ...x.at, { size: 32 }))]));
        const zeroAt = PLACED.findIndex((x) => x.tex === '0');
        const defs = {
          N: tl(s, '\\mathbb{N} = \\{\\part{z}{0}, 1, 2, 3, \\dots\\}', 515, 110, { color: C.blue }),
          Z: tl(s, '\\mathbb{Z} = \\{\\dots, -1, 0, 1, \\dots\\}', 515, 200, { size: 32, color: C.teal }),
          Zp: tl(s, '\\mathbb{Z}^+ = \\{1, 2, 3, \\dots\\}', 515, 258, { size: 30, color: C.muted }),
          Q: tl(s, '\\mathbb{Q} = \\{a/b : a, b \\in \\mathbb{Z},\\ b \\neq 0\\}', 495, 350, { size: 30, color: C.orange }),
          R: note(s, '$\\mathbb{R}$: every point of the number line', 515, 440, { color: C.red, width: 400 }),
        };
        return { boxes, labels, nums, zero: nums.N[zeroAt], defs };
      },
      steps: [
        {
          say: 'Some sets are used so often they get their own letters. The natural numbers $\\mathbb{N}${N} are zero, one, two, and so on, and in this course they start at zero.',
          do: async (s, o) => {
            await showAll(s, [o.boxes.N, o.labels.N]);
            await s.all(o.defs.N.write(), s.stagger(o.nums.N.map((m) => () => m.fadeIn({ shift: [0, -16] })), 150));
            await s.all(s.ring([o.defs.N, 'z'], { color: 'yellow' }), s.ring(o.zero, { color: 'yellow' }));
          },
        },
        {
          say: 'The integers $\\mathbb{Z}${Z} add the negatives. A plus sign keeps only the positive ones: $\\mathbb{Z}^+${Z plus} starts at one.',
          do: async (s, o) => {
            await showAll(s, [o.boxes.Z, o.labels.Z]);
            await s.all(o.defs.Z.write(), s.stagger(o.nums.Z.map((m) => () => m.fadeIn({ shift: [0, -16] })), 150));
            await o.defs.Zp.fadeIn();
          },
        },
        {
          say: 'The rationals $\\mathbb{Q}${Q} are the fractions $a/b${a over b} of integers with $b \\neq 0${b not zero}, like three quarters or minus one half.',
          do: async (s, o) => {
            await showAll(s, [o.boxes.Q, o.labels.Q]);
            await s.all(o.defs.Q.write(), s.stagger(o.nums.Q.map((m) => () => m.fadeIn({ shift: [0, -16] })), 150));
          },
        },
        {
          say: 'The reals $\\mathbb{R}${R} fill the whole number line, including numbers like the square root of two and pi that are not fractions.',
          do: async (s, o) => {
            await showAll(s, [o.boxes.R, o.labels.R]);
            await s.all(o.defs.R.fadeIn(), s.stagger(o.nums.R.map((m) => () => m.fadeIn({ shift: [0, -16] })), 150));
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-number-sets',
      kind: 'try',
      title: 'Which one belongs?',
      say: 'Your turn. Check each number against the definition of its set.',
      prompt: 'Which statement is true?',
      answer: { type: 'choice', value: NUM_ANSWER },
      choices: NUM_CHOICES.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: '$\\mathbb{Z}^+$ holds the positive integers, and $0$ is not positive. ($0$ is in $\\mathbb{N}$, though.)',
          b: '$\\mathbb{N}$ starts at $0$ and goes up; negative numbers are integers but not natural numbers.',
          c: 'Yes: $\\tfrac{7}{4}$ is a ratio of integers with a nonzero denominator, which is exactly what $\\mathbb{Q}$ holds.',
          d: '$2.5$ lies between $2$ and $3$, so it is not an integer. It is rational: $2.5 = \\tfrac{5}{2}$.',
        }[c.id],
      })),
      hint: 'Write each number as a fraction of integers and ask: is it whole? positive? at least $0$?',
      solution: [
        '$0$ is not positive, so $0 \\notin \\mathbb{Z}^+$. $-4$ is negative, so $-4 \\notin \\mathbb{N}$. $2.5$ is not whole, so $2.5 \\notin \\mathbb{Z}$.',
        '$\\tfrac{7}{4}$ has integer top and bottom and the bottom is not $0$, so $\\tfrac{7}{4} \\in \\mathbb{Q}$.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'set-builder',
      title: 'Set-builder notation',
      scene(s) {
        const hero = s.tex('T = \\{\\, \\part{x}{n \\in \\mathbb{N}} \\;\\part{c}{:}\\; \\part{p}{n < 16 \\text{ and } n \\text{ is odd}} \\,\\}', { y: 95, size: 40, visible: false });
        const bx = hero.partBox('x');
        const bp = hero.partBox('p');
        const lx = s.text('take from', { x: bx.cx, y: 152, size: 30, color: C.blue, visible: false });
        const lp = s.text('keep if', { x: bp.cx, y: 152, size: 30, color: C.green, visible: false });
        const chips = CAND.map((n, i) => tc(s, String(n), 82 + 53 * i, 250, { size: 32 }));
        const target = roster(s, 'T =', T_SET.map(String), { y: 345, size: 38 });
        const short = tc(s, `T = ${texRun(T_SET)}`, 480, 420, { size: 38, color: C.green });
        const code = s.code('{n for n in range(16) if n % 2 == 1}', { lang: 'plain', x: 480, y: 250, size: 30, visible: false });
        const inf = tc(s, '\\{n \\in \\mathbb{N} : n \\text{ is odd}\\} = \\{1, 3, 5, \\dots\\}', 480, 510, { size: 38 });
        return { hero, lx, lp, chips, target, short, code, inf };
      },
      steps: [
        {
          say: 'Listing every element gets tiring. Set-builder notation names a set by a rule instead: take $n${n} from $\\mathbb{N}${N}, and read the colon as “such that”.',
          do: async (s, o) => {
            await o.hero.write();
            await s.all(o.hero.color('x', C.blue), o.lx.fadeIn());
          },
        },
        {
          say: 'After the colon comes the filter: keep $n${n} only when $n < 16${n is less than sixteen} and $n${n} is odd.',
          do: (s, o) => s.all(o.hero.color('p', C.green), o.lp.fadeIn()),
        },
        {
          say: 'Run the filter on zero through fifteen. The odd numbers pass, and the rest are thrown away.',
          do: async (s, o) => {
            await s.stagger(o.chips.map((m) => () => m.fadeIn({ shift: [0, 10] })), 50);
            await s.stagger(CAND.map((n, i) => () => o.chips[i].recolor(keepT(n) ? C.green : C.muted)), 90);
          },
        },
        {
          say: 'The survivors, in roster notation, are one, three, five, up to fifteen. When the pattern is clear you may write three dots and the last element.',
          do: async (s, o) => {
            await showAll(s, o.target.frame);
            const pass = CAND.map((n, i) => [n, o.chips[i]]).filter(([n]) => keepT(n));
            await s.all(
              ...pass.map(([, chip], k) => {
                const dst = o.target.items[k];
                const b = dst.box();
                return chip.animate({ x: b.cx, y: b.cy, scale: 38 / 32 }, { duration: 900 }).then(() => {
                  dst.show();
                  chip.hide();
                });
              }),
            );
            await o.short.fadeIn();
          },
        },
        {
          say: 'Programmers know this shape as a comprehension. And the notation works for infinite sets too: the odd naturals have no last element.',
          do: async (s, o) => {
            await s.all(...CAND.filter((n) => !keepT(n)).map((n) => o.chips[n].fadeOut()));
            await o.code.fadeIn();
            await o.inf.write();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'cardinality',
      title: 'Cardinality: how many elements',
      scene(s) {
        const rows = [
          tl(s, `|${texSet(PORTS)}| = ${PORTS.length}`, 110, 100, { size: 38 }),
          tl(s, `|\\{80, 22, \\part{dup}{80}\\}| = ${set(TWICE).length}`, 110, 190, { size: 38 }),
          tl(s, `|\\emptyset| = |\\{\\,\\}| = ${set([]).length}`, 110, 280, { size: 38 }),
          tl(s, `|${texRun(T_SET)}| = ${T_SET.length}`, 110, 370, { size: 38 }),
          tl(s, '\\{1, 3, 5, \\dots\\}', 110, 465, { size: 38 }),
        ];
        const notes = [
          note(s, 'three distinct ports', 570, 100),
          note(s, 'a repeat counts once', 570, 190),
          note(s, 'the empty set', 570, 280),
          note(s, `$(${T_SET.at(-1)} - ${T_SET[0]})/2 + 1$ of them`, 570, 370),
        ];
        const stamp = s.stamp('infinite', { x: 620, y: 465, color: 'purple', size: 34 });
        return { rows, notes, stamp };
      },
      steps: [
        {
          say: 'The cardinality of a finite set, written with vertical bars, is the number of distinct elements in it. Three ports, so cardinality three.',
          do: async (s, o) => {
            await o.rows[0].write();
            await o.notes[0].fadeIn();
          },
        },
        {
          say: 'Count distinct elements only. Eighty written twice still counts once, so this set has two elements.',
          do: async (s, o) => {
            await o.rows[1].write();
            await s.all(s.ring([o.rows[1], 'dup'], { color: 'yellow' }), o.notes[1].fadeIn());
          },
        },
        {
          say: 'The set with no elements at all is the empty set, written $\\emptyset${the empty set} or as empty braces. Its cardinality is zero.',
          do: async (s, o) => {
            await o.rows[2].write();
            await o.notes[2].fadeIn();
          },
        },
        {
          say: 'A set is finite when counting its elements comes to an end. With an ellipsis, count by the pattern: one to fifteen in steps of two is eight elements.',
          do: async (s, o) => {
            await o.rows[3].write();
            await o.notes[3].fadeIn();
          },
        },
        {
          say: 'The odd naturals never run out, so that set is infinite: no natural number is its size.',
          do: async (s, o) => {
            await o.rows[4].write();
            await o.stamp.slam();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-builder',
      kind: 'blanks',
      title: 'From rule to roster',
      say: 'Turn each rule into a list, then count it. Watch the endpoints.',
      prompt: 'Pick the roster form of each set, then type its cardinality.',
      lines: BUILD.flatMap((b) => [
        [`${b.name} = ${b.tex} = `, { id: `r${b.name}`, chips: b.chips, answer: b.answer, hint: b.hint }],
        [`|${b.name}| = `, { id: `n${b.name}`, answer: { type: 'number', value: String(b.els.length) } }],
      ]),
      solution: BUILD.map((b) => `$${b.name} = ${b.answer}$, so $|${b.name}| = ${b.els.length}$. ${b.why}`),
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'subsets',
      title: 'Subsets',
      scene(s) {
        const u = s.rect(50, 80, 420, 450, { radius: 16, color: C.muted, width: 3, visible: false });
        const b = s.circle(250, 300, 165, { color: C.blue, width: 4, visible: false });
        const a = s.circle(215, 345, 80, { color: C.teal, width: 4, visible: false });
        const lu = tc(s, 'U', 445, 108, { size: 32, color: C.muted });
        const lb = tc(s, 'B', 112, 160, { size: 36, color: C.blue });
        const la = tc(s, 'A', 150, 276, { size: 36, color: C.teal });
        const els = Object.fromEntries(Object.entries(POS).map(([w, at]) => [w, tc(s, texEl(w), ...at, { size: 30, color: w === WITNESS ? C.red : C.ink })]));
        const def = note(s, '$A \\subseteq B$ when every element of $A$ is also an element of $B$.', 505, 115, { width: 400, color: C.ink });
        const bDef = tl(s, `B = ${texSet(EDITOR)}`, 505, 205, { size: 30, color: C.blue });
        const aRel = tl(s, `A = ${texSet(VIEWER)} ${relSub(VIEWER, EDITOR)} B`, 505, 258, { size: 30, color: C.teal });
        const cRel = tl(s, `C = ${texSet(CLAIM)} ${relSub(CLAIM, EDITOR)} B`, 505, 335, { size: 30 });
        const wit = tl(s, `${texEl(WITNESS)} ${relIn(CLAIM, WITNESS)} C,\\ \\ ${texEl(WITNESS)} ${relIn(EDITOR, WITNESS)} B`, 505, 385, { size: 30, color: C.red });
        const base = tl(s, `\\emptyset ${relSub([], VIEWER)} A ${relSub(VIEWER, PERM_U)} U`, 505, 465, { size: 38, color: C.green });
        const baseNote = note(s, 'true for every set $A$', 505, 518);
        return { u, b, a, lu, lb, la, els, def, bDef, aRel, cRel, wit, base, baseNote };
      },
      steps: [
        {
          say: 'One set sits inside another when every element of the first is also in the second. That is a subset, written $A \\subseteq B${A is a subset of B}.',
          do: async (s, o) => {
            await showAll(s, [o.u, o.lu, o.b, o.lb, o.a, o.la, o.els.read, o.els.share, o.els.write]);
            await s.all(o.def.fadeIn(), o.bDef.fadeIn());
          },
        },
        {
          say: 'In an app, viewers may read and share, and editors may also write. Check each viewer permission: both are editor permissions, so viewer is a subset of editor.',
          do: async (s, o) => {
            await s.stagger(VIEWER.map((w) => () => s.ring(o.els[w], { color: 'green' })), 400);
            await o.aRel.write();
          },
        },
        {
          say: 'To show a set is not a subset, one element is enough. $C${C} contains delete, which editors do not have, so $C \\not\\subseteq B${C is not a subset of B}.',
          do: async (s, o) => {
            await o.els[WITNESS].fadeIn();
            await o.cRel.write();
            await s.all(o.wit.fadeIn(), s.ring(o.els[WITNESS], { color: 'red' }));
          },
        },
        {
          say: 'Two subsets come free with every set. The empty set has no element that could fail the test, and every set in the picture lies inside the universe.',
          do: async (s, o) => {
            await o.base.write();
            await s.all(o.u.flash({ color: C.green }), o.baseNote.fadeIn());
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'proper-equal',
      title: 'Equal sets and proper subsets',
      scene(s) {
        const def = tc(s, 'A = B \\iff A \\subseteq B \\text{ and } B \\subseteq A', 480, 95, { size: 38 });
        const left = tc(s, '\\{x \\in \\mathbb{Z} : x^2 = 9\\}', 245, 230, { size: 38, color: C.blue });
        const right = tc(s, texSet(ROOTS), 735, 230, { size: 38, color: C.red });
        const stamp = s.stamp('equal sets', { x: 735, y: 305, color: 'green', size: 30 });
        const pDef = note(s, '$A \\subset B$ (proper subset): $A \\subseteq B$ and $A \\neq B$', 480, 400, { anchor: [0.5, 0.5], align: 'center', color: C.ink, size: 32 });
        const pEx = tc(s, `${texSet(VIEWER)} ${PROPER ? '\\subset' : '\\not\\subset'} ${texSet(EDITOR)}`, 480, 460, { size: 34, color: C.teal });
        const chain = tc(s, '\\mathbb{N} \\subset \\mathbb{Z} \\subset \\mathbb{Q} \\subset \\mathbb{R}', 480, 530, { size: 40, color: C.purple });
        return { def, left, right, stamp, pDef, pEx, chain };
      },
      steps: [
        {
          say: 'Two sets are equal when they have exactly the same elements. Put another way, each one is a subset of the other.',
          do: (s, o) => o.def.write(),
        },
        {
          say: 'The integers whose square is nine are exactly minus three and three. Every element on the left is on the right, and every element on the right is on the left.',
          do: async (s, o) => {
            await showAll(s, [o.left, o.right]);
            const L = o.left.box();
            const R = o.right.box();
            const x1 = L.x + L.w + 22;
            const x2 = R.x - 22;
            const mid = (x1 + x2) / 2;
            o.a1 = s.arrow(x1, 214, x2, 214, { color: C.blue, visible: false });
            o.a2 = s.arrow(x2, 248, x1, 248, { color: C.red, visible: false });
            o.l1 = tc(s, '\\subseteq', mid, 186, { size: 32, color: C.blue });
            o.l2 = tc(s, '\\supseteq', mid, 278, { size: 32, color: C.red });
            await s.all(o.a1.draw({ duration: 700 }), o.l1.fadeIn());
            await s.all(o.a2.draw({ duration: 700 }), o.l2.fadeIn());
            await o.stamp.slam();
          },
        },
        {
          say: 'A proper subset sits inside without being the whole set. Viewer permissions lie inside editor permissions, and editors have one more, so the inclusion is proper.',
          do: async (s, o) => {
            await o.pDef.fadeIn();
            await o.pEx.write();
          },
        },
        {
          say: 'The number sets nest the same way: $\\mathbb{N} \\subset \\mathbb{Z} \\subset \\mathbb{Q} \\subset \\mathbb{R}${N inside Z, inside Q, inside R}, each strictly bigger than the last.',
          do: (s, o) => o.chain.write(),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'in-vs-subset',
      title: 'The trap: element or subset?',
      scene(s) {
        const head = tc(s, `S = ${texSet(S3)}`, 250, 62, { size: 38 });
        const outer = folder(s, 50, 105, 400, 250, C.blue);
        const three = tc(s, '3', 105, 230, { size: 40 });
        const empty = folder(s, 150, 190, 90, 80, C.teal, { fill: 'teal' });
        const box34 = folder(s, 280, 175, 150, 110, C.orange, { fill: 'orange' });
        const in34 = [tc(s, '3', 325, 230, { size: 36 }), tc(s, '4', 385, 230, { size: 36 })];
        const lines = Object.fromEntries(IN_LINES.map((l) => [l.key, tl(s, l.tex, 500, l.y)]));
        const mini = [
          folder(s, 80, 420, 100, 80, C.teal, { fill: 'teal' }),
          tc(s, `|\\emptyset| = ${set([]).length}`, 130, 540, { size: 30 }),
          folder(s, 270, 410, 140, 100, C.purple),
          folder(s, 305, 435, 70, 50, C.teal, { fill: 'teal' }),
          tc(s, `|\\{\\emptyset\\}| = ${set([[]]).length}`, 340, 540, { size: 30 }),
        ];
        return { head, outer, three, empty, box34, in34, lines, mini };
      },
      steps: [
        {
          say: 'Elements can be sets themselves. Picture folders: $S${S} holds the number three, an empty folder, and a folder containing three and four. That is three things, so $|S| = 3${the size of S is three}.',
          do: async (s, o) => {
            await o.head.write();
            await showAll(s, [o.outer, o.three, o.empty, o.box34, ...o.in34]);
            await o.lines.card.fadeIn();
          },
        },
        {
          say: 'Membership looks exactly one level down. The folder $\\{3, 4\\}${three, four} is an element of $S${S}, but four is not: it is buried inside that folder.',
          do: async (s, o) => {
            await s.all(o.box34.flash({ color: C.orange }), o.lines.in34.write());
            await s.all(s.ring(o.in34[1], { color: 'red' }), o.lines.in4.write());
          },
        },
        {
          say: 'Here is the trap. The set containing three is a subset of $S${S}, since three is in $S${S}. But $\\{3, 4\\}${three, four} is an element of $S${S} and not a subset, because four is not in $S${S}.',
          do: async (s, o) => {
            await o.lines.sub3.write();
            await o.lines.sub34.write();
            await s.ring(o.lines.sub34, { color: 'yellow', shape: 'box' });
          },
        },
        {
          say: 'The empty set plays both roles here. That empty folder is an element of $S${S}, and like every set, the empty set is also a subset of $S${S}.',
          do: async (s, o) => {
            await o.empty.flash({ color: C.teal });
            await o.lines.empty.write();
          },
        },
        {
          say: 'And $\\emptyset${the empty set} is not $\\{\\emptyset\\}${the set containing the empty set}. An empty folder holds nothing; a folder holding an empty folder holds one thing.',
          do: async (s, o) => {
            await s.stagger(o.mini.map((m) => () => m.fadeIn({ shift: [0, 0] })), 200);
            await o.lines.neq.write();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'try-in-or-subset',
      kind: 'try',
      title: 'Element or subset?',
      say: 'Your turn with a set of sets. Look one level down for membership, and check every element for a subset.',
      prompt: `Let $D = ${texSet(D)}$. Select **every** true statement.`,
      answer: { type: 'multi', value: D_ANSWER },
      choices: D_CHOICES.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: 'True: the set $\\{0\\}$ is listed as one of the elements of $D$.',
          b: 'True: the only element of $\\{0\\}$ is $0$, and $0 \\in D$. So $\\{0\\}$ is both an element and a subset of $D$.',
          c: 'False: $\\{1, 2\\} \\in D$, but $1 \\notin D$ (it sits inside the inner set), so $\\{1, 2\\} \\not\\subseteq D$.',
          d: `False: $D$ has ${D.length} elements: $0$, $\\{0\\}$ and $\\{1, 2\\}$. The inner sets count as one element each.`,
        }[c.id],
      })),
      hint: 'For $X \\subseteq D$, every element of $X$ must appear in the top-level list of $D$.',
      solution: [
        `The top-level elements of $D$ are $0$, $\\{0\\}$ and $\\{1, 2\\}$, so $|D| = ${D.length}$.`,
        '$\\{0\\} \\in D$ because it is listed. $\\{0\\} \\subseteq D$ because its one element, $0$, is listed too.',
        '$\\{1, 2\\} \\in D$, but $\\{1, 2\\} \\not\\subseteq D$: neither $1$ nor $2$ is a top-level element.',
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'power-set',
      title: 'Power sets',
      scene(s) {
        const head = tc(s, `A = ${texSet(PERMS)}`, 480, 75, { size: 40, color: C.blue });
        const ys = [150, 225, 300, 375];
        const sizeLabels = ys.map((y, k) => note(s, `size ${k}`, 70, y));
        const rows = BY_SIZE.map((subs, k) => subs.map((S, i) => tc(s, texSet(S), 480 + (i - (subs.length - 1) / 2) * 190, ys[k], { size: 38 })));
        const pa = tc(s, PA_TEX, 480, 470, { size: 30, color: C.green });
        const count = tc(s, `|P(A)| = ${PA.length}`, 480, 530, { size: 36 });
        return { head, sizeLabels, rows, pa, count };
      },
      steps: [
        {
          say: 'Unix file permissions use three letters: read, write and execute. Any combination of them is a subset of $A${A}, starting with no permissions at all, the empty set.',
          do: async (s, o) => {
            await o.head.write();
            await s.all(o.sizeLabels[0].fadeIn(), o.rows[0][0].fadeIn());
          },
        },
        {
          say: 'One permission at a time gives three subsets, and two at a time gives three more.',
          do: async (s, o) => {
            await o.sizeLabels[1].fadeIn();
            await s.stagger(o.rows[1].map((m) => () => m.fadeIn()), 250);
            await o.sizeLabels[2].fadeIn();
            await s.stagger(o.rows[2].map((m) => () => m.fadeIn()), 250);
          },
        },
        {
          say: 'All three together is $A${A} itself. Collect every subset into one set, and you get the power set, $P(A)${P of A}.',
          do: async (s, o) => {
            await s.all(o.sizeLabels[3].fadeIn(), o.rows[3][0].fadeIn());
            await o.pa.write({ duration: 1400 });
          },
        },
        {
          say: 'It has eight elements, and two of them are always there: the empty set and $A${A} itself.',
          do: async (s, o) => {
            await o.count.fadeIn();
            await s.all(s.ring([o.pa, 'e'], { color: 'yellow' }), s.ring([o.pa, 'a'], { color: 'yellow' }));
          },
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'power-count',
      title: 'Why there are $2^n$ subsets',
      scene(s) {
        const bitX = [150, 210, 270];
        const head = PERMS.map((p, j) => tc(s, p, bitX[j], 60, { size: 36, color: C.blue }));
        const subHead = s.text('subset', { x: 500, y: 60, size: 30, color: C.muted, visible: false });
        const digHead = s.text('digit', { x: 770, y: 60, size: 30, color: C.muted, visible: false });
        const rows = BITS.map(({ bits, sub, i }) => {
          const y = 120 + 49 * i;
          return {
            bits: bits.map((b, j) => tc(s, String(b), bitX[j], y, { size: 32, color: b ? C.green : C.muted })),
            arrow: tc(s, '\\to', 360, y, { size: 30, color: C.muted }),
            sub: tc(s, texSet(sub), 500, y, { size: 32 }),
            digit: tc(s, String(i), 770, y, { size: 32, color: C.orange }),
          };
        });
        const thm = s.defCard({ kind: 'theorem', title: false, y: 530, width: 700, body: 'If $|A| = n$, then $|P(A)| = 2^n$.', visible: false });
        return { head, subHead, digHead, rows, thm };
      },
      steps: [
        {
          say: 'Why eight? To build a subset, walk through the elements and make one decision for each: in, or out. Write one for in and zero for out.',
          do: async (s, o) => {
            await showAll(s, [...o.head, o.subHead]);
            const r = o.rows[SHOW_FIRST];
            await s.stagger([...r.bits, r.arrow, r.sub].map((m) => () => m.fadeIn()), 220);
          },
        },
        {
          say: 'Three independent choices with two options each give $2 \\cdot 2 \\cdot 2 = 8${two times two times two, which is eight} subsets: one for each string of three bits.',
          do: (s, o) =>
            s.stagger(
              o.rows.filter((_, i) => i !== SHOW_FIRST).map((r) => () => showAll(s, [...r.bits, r.arrow, r.sub])),
              180,
            ),
        },
        {
          say: 'Read each bit string as a binary number and you get zero to seven: the very digit `chmod`{change mode} uses for one group of permissions.',
          do: async (s, o) => {
            await o.digHead.fadeIn();
            await s.stagger(o.rows.map((r) => () => r.digit.fadeIn()), 120);
          },
        },
        {
          say: 'In general, a set with $n${n} elements has $2^n${two to the n} subsets. Each new element doubles the count, since every old subset appears once without it and once with it.',
          do: (s, o) => o.thm.reveal(),
        },
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-power-set',
      kind: 'workout',
      title: 'Count the power set',
      say: 'Grab paper. Count the elements of the set carefully before you raise two to anything.',
      ...powerItem(POWER_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 200; tries++) {
          const pool = rand.shuffle(range(0, 9));
          const k = rand.int(2, 4);
          const base = pool.slice(0, k);
          const elems = [...base];
          if (rand() < 0.7) elems.push(rand.pick(base));
          if (rand() < 0.6) elems.push(set([rand.pick(base), pool[k]]));
          if (rand() < 0.4) elems.push([]);
          const n = set(elems).length;
          if (elems.length > base.length && n >= 3 && n <= 6) return powerItem(rand.shuffle(elems));
        }
        return powerItem(POWER_FIXED);
      },
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-in-subset',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain the difference between an element and a subset in your own words.',
      prompt: 'What is the difference between $x \\in A$ and $X \\subseteq A$? Give a set $A$ and a set $X$ with $X \\in A$ but $X \\not\\subseteq A$.',
      points: [
        '$x \\in A$ says $x$ is one of the objects listed in $A$ (one level down only).',
        '$X \\subseteq A$ says every element of $X$ is an element of $A$; one element of $X$ outside $A$ breaks it.',
        'Example: $A = \\{\\{1\\}\\}$ and $X = \\{1\\}$: $X \\in A$, but $1 \\notin A$, so $X \\not\\subseteq A$.',
        '$\\emptyset \\subseteq A$ for every $A$, but $\\emptyset \\in A$ only when $\\emptyset$ is listed in $A$.',
      ],
    },

    // 16 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• A set is an unordered collection of distinct elements: roster $\\{\\dots\\}$ or set-builder $\\{x \\in U : \\dots\\}$.', 100),
          recapItem(s, '• $\\mathbb{N} = \\{0, 1, 2, \\dots\\}$, $\\mathbb{Z}$, $\\mathbb{Q}$, $\\mathbb{R}$; $|A|$ counts distinct elements; $|\\emptyset| = 0$.', 195),
          recapItem(s, '• $A \\subseteq B$: every element of $A$ is in $B$. $\\in$ looks one level down.', 290),
          recapItem(s, '• $P(A)$ is the set of all subsets of $A$, and $|P(A)| = 2^{|A|}$.', 385),
          recapItem(s, 'Next: building new sets from old ones with union, intersection and difference.', 490, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A set is an unordered collection of distinct elements, given by a list in braces or by a rule in set-builder notation.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The natural numbers start at zero, and cardinality counts distinct elements, so the empty set has size zero.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A subset needs every one of its elements inside the bigger set, while membership looks only one level down.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The power set collects every subset, and a set with $n${n} elements has $2^n${two to the n} of them.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: building new sets out of old ones with union, intersection and difference.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
