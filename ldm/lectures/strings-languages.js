/**
 * Lecture 43 · Sets of strings (ldm/PLAN.md). CSE 2400 schedule: Dec 1.
 *
 * Beat design:
 *   languages        Σ = {0, 1}, Σ* by length, λ; a language is any subset of Σ* (numerals without leading zeros); ∅, {λ}
 *   concat           concatenation of strings, then of sets: AB = {xy : x ∈ A, y ∈ B}, a grid of prefixes × stems
 *   commute          BA beside AB (no string in common); P = {a, ab}, Q = {b, bb}: |PQ| = 3, |QP| = 4
 *   try-concat       which set is TS (choices: ST, first-with-first, union)
 *   powers           A^0 = {λ}, A^{n+1} = A^n A, drawn as a tree for A = {a, ba}; A^3 has 8 strings
 *   powers-trap      A^2 is not {xx}; A^0 must be {λ}, not ∅ ({λ}A = A, ∅A = ∅)
 *   star             A* = ∪ A^k: strings that cut into blocks of A; baaba in, abb out; λ ∈ A* always
 *   wo-powers        list A^3 for a two-block set A (generate)
 *   star-cases       {a}*, {a, b}* = Σ*, {ab}* drawn as loops; even length is not enough for {ab}*
 *   describe         {a, ab}* in set-builder form: every b comes right after an a; both directions
 *   try-star         which description is {a, bb}* (witnesses computed)
 *   wo-star          list the strings of length n in A* (generate)
 *   explain-closure  why A^0 = {λ}, why AB ≠ BA, why λ ∈ A*, how to show a description is right
 *   recap            the ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';
import { EX, POWER_SETS, STAR_SETS, power, cut, starLayer, shortlex, texStr, texSet, say } from '../model/strings.js';

// ---------------------------------------------------------------- data (all from the model)

const tt = texStr;
/** Narration for one string: its TeX and how to say it. */
const ms = (x) => '$' + tt(x) + '$' + '{' + say(x) + '}';
const setSay = (xs) => xs.map(say).join(', ');
/** Narration for any math: its TeX and the spoken words. */
const m = (tex, spoken) => '$' + tex + '$' + '{' + spoken + '}';

// languages
const LAYERS = EX.layers;
const pid = (x) => `s${x === '' ? 'L' : x}`;
const layerTex = (row) => row.map((x) => `\\part{${pid(x)}}{${tt(x)}}`).join(', ');
const NUMERALS_3 = EX.numerals;

// concat, commute
const wordTex = (x) => `\\mathtt{${x}}`;
const grid = (rows, cols) =>
  `\\begin{array}{c|${'c'.repeat(cols.length)}} & ${cols.map(wordTex).join(' & ')} \\\\ \\hline ${rows.map((r) => `${wordTex(r)} & ${cols.map((c) => wordTex(r + c)).join(' & ')}`).join(' \\\\ ')} \\end{array}`;
const wordSet = (xs) => `\\{${xs.map(wordTex).join(', ')}\\}`;
const PQ_TEX = `PQ = \\{${EX.PQ.map((x) => (x === 'abb' ? `\\part{c}{${tt(x)}}` : tt(x))).join(', ')}\\}`;
/** Every product x·y of a string of X with a string of Y: the joined string and its TeX line. */
const prodRows = (X, Y) => X.flatMap((x) => Y.map((y) => ({ str: x + y, tex: `${tt(x)}\\cdot${tt(y)} = ${tt(x + y)}` })));

// try-concat
const zip = (X, Y) => shortlex(X.map((x, i) => x + Y[i]));
const TRY_TS = EX.TS;
const TRY_CHOICES = [
  { id: 'a', set: EX.ST, why: 'This is $ST$: each string of $S$ comes first. In $TS$ the string from $T$ comes first.' },
  { id: 'b', set: zip(EX.T, EX.S), why: 'This only joins the first string of $T$ with the first of $S$, and the second with the second. Every pair counts, so there are four products.' },
  { id: 'c', set: TRY_TS, why: 'Right: each string of $T$ followed by each string of $S$.' },
  { id: 'd', set: shortlex([...EX.S, ...EX.T]), why: 'This is the union $S \\cup T$, which collects strings but never glues them together.' },
];
if (TRY_CHOICES.filter((c) => c.set.join() === TRY_TS.join()).length !== 1) throw new Error('strings-languages: try-concat key');

// powers
const A = EX.A;
const POW = EX.pow;
const TREE_Y = [150, 270, 390];
const TREE_X = { '': 520, a: 330, ba: 710, aa: 230, aba: 430, baa: 610, baba: 810 };
const BLOCK_COLOR = { a: 'blue', ba: 'orange' };
/** A child string with the block it got appended in color. */
const childTex = (parent, b) => `${parent ? `\\mathtt{${parent}}` : ''}\\col{${BLOCK_COLOR[b]}}{\\mathtt{${b}}}`;
/** A^3 = A^2 A, one row per appended block: every string of A^2 with that block in its color. */
const A3_ROWS = A.map((b) => POW[2].map((p) => childTex(p, b)));
if (shortlex(A.flatMap((b) => POW[2].map((p) => p + b))).join() !== POW[3].join()) throw new Error('strings-languages: A^3 rows');

// powers-trap
const A2_TEX = `A^2 = \\{${POW[2].map((x) => (EX.mixed.includes(x) ? `\\part{m${x}}{${tt(x)}}` : tt(x))).join(', ')}\\}`;

// star
const cutTex = (blocks, colors = ['blue', 'orange']) => blocks.map((b, i) => `\\col{${colors[i % 2]}}{\\mathtt{${b}}}`).join('\\,\\cdot\\,');
const UPTO = EX.upto4.slice(0, 7);

// star-cases
const listTex = (xs) => `\\{${xs.map(tt).join(', ')}, \\dots\\}`;
const loopGraph = (s, y, label) =>
  s.graph({ x: 760, y, nodes: { p: [0, 0] }, labels: { p: '' }, edges: [['p', 'p', label, { loop: 'right' }]], directed: true, nodeR: 28, size: 30, start: 'p', accept: ['p'], visible: false });

// describe
const D = EX.D;
const byLen = (xs, lens) => xs.filter((x) => lens.includes(x.length));

// try-star
const STAR_CHOICES = EX.starChoices;
const STAR_KEY = STAR_CHOICES.find((c) => c.witness === undefined).id;
const starWhy = (c) =>
  c.witness === undefined
    ? 'Right. A $\\mathtt{b}$ only arrives inside a $\\mathtt{bb}$ block, and the $\\mathtt{a}$s split the $\\mathtt{b}$s into runs of whole pairs; conversely such a string cuts into $\\mathtt{a}$s and $\\mathtt{bb}$s.'
    : c.pred(c.witness)
      ? `Try $${tt(c.witness)}$: it fits this description, but it does not cut into blocks $\\mathtt{a}$ and $\\mathtt{bb}$.`
      : `Try $${tt(c.witness)}$: it is in $E^*$, but it does not fit this description.`;

// ---------------------------------------------------------------- workouts

/** One markdown list line per string x of X: x·y = xy for each y of Y; a string produced before is marked "again". */
function productRows(X, Y) {
  const seen = new Set();
  return X.map(
    (x) =>
      '- ' +
      Y.map((y) => {
        const again = seen.has(x + y);
        seen.add(x + y);
        return `$${tt(x)}\\cdot${tt(y)} = ${tt(x + y)}$${again ? ' (again)' : ''}`;
      }).join(', '),
  ).join('\n');
}

function powersItem({ A: S }) {
  const P = [0, 1, 2, 3].map((n) => power(S, n));
  const products = power(S, 2).length * S.length;
  const lost = products - P[3].length;
  return {
    prompt: `Let $A = ${texSet(S)}$, a set of strings over $\\Sigma = \\{\\mathtt{a}, \\mathtt{b}\\}$. List every string in $A^3$, separated by commas.`,
    answer: { type: 'set', value: P[3] },
    hints: [
      `Go up one power at a time: $A^0 = \\{\\lambda\\}$, then $A^{n+1} = A^n A$ appends one string of $A$ to every string of $A^n$.`,
      `$A^2 = ${texSet(P[2])}$. Now append $${tt(S[0])}$ and $${tt(S[1])}$ to each of these.`,
    ],
    solution: [
      `Start from $A^0 = \\{\\lambda\\}$ and append one string of $A$ in each round.`,
      `$A^1 = A^0 A$: ${productRows(P[0], S).slice(2)}, so $A^1 = ${texSet(P[1])}$.`,
      `$A^2 = A^1 A$, each string of $A^1$ followed by each string of $A$:`,
      productRows(P[1], S),
      `So $A^2 = ${texSet(P[2])}$.`,
      `$A^3 = A^2 A$, each string of $A^2$ followed by each string of $A$:`,
      productRows(P[2], S),
      `So $A^3 = ${texSet(P[3])}$.`,
      lost
        ? `The list has ${products} products but only ${P[3].length} different strings: the ones marked "again" were already there, and a set lists each string once.`
        : `All ${products} products are different strings, so $|A^3| = ${products}$.`,
    ],
  };
}
const POWERS_FIXED = { A: ['b', 'ab'] };

function starItem({ A: S, n }) {
  const ans = starLayer(S, n);
  const lens = S.map((x) => x.length);
  return {
    prompt: `Let $A = ${texSet(S)}$. List every string of length $${n}$ in $A^*$ (every concatenation of finitely many strings of $A$), separated by commas.`,
    answer: { type: 'set', value: ans },
    hints: [
      `A string is in $A^*$ when it cuts into blocks from $A$. The blocks have lengths $${lens.join('$ and $')}$, so look for ways to add those lengths up to $${n}$.`,
      `There are $${ans.length}$ such strings.`,
    ],
    solution: [
      `Every string of length $${n}$ in $A^*$ is a sequence of blocks $${tt(S[0])}$ and $${tt(S[1])}$ whose lengths add up to $${n}$. Each one, with its cut:`,
      ans.map((x) => `- $${tt(x)} = ${cut(S, x).map(tt).join('\\cdot')}$`).join('\n'),
      `So the strings of length $${n}$ in $A^*$ are $${texSet(ans)}$.`,
    ],
  };
}
const STAR_FIXED = { A: ['ab', 'b'], n: 4 };

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const show = (m) => m.fadeIn({ shift: [0, 0] });

// ---------------------------------------------------------------- lecture

export default {
  id: 'strings-languages',
  title: 'Sets of strings',
  goals: [
    'Treat a language as a set of strings: any subset of $\\Sigma^*$',
    'Concatenate sets of strings, and show with an example that $AB \\ne BA$',
    'Compute the powers $A^0 = \\{\\lambda\\}, A^1, A^2, A^3$ of a set of strings',
    'Find the Kleene closure $A^*$ and describe it in set-builder form',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'languages',
      title: 'Strings over an alphabet',
      scene(s) {
        const sig = tc(s, '\\Sigma = \\{\\mathtt{0}, \\mathtt{1}\\}', 480, 65, { size: 40 });
        const lens = LAYERS.map((_, n) => tl(s, `|x| = ${n}`, 50, 140 + 62 * n, { size: 30, color: C.muted }));
        const rows = LAYERS.map((row, n) => tl(s, layerTex(row), 170, 140 + 62 * n, { size: 30 }));
        const star = tl(s, '\\Sigma^* = \\{\\lambda, \\mathtt{0}, \\mathtt{1}, \\mathtt{00}, \\mathtt{01}, \\dots\\}', 50, 400, { size: 32, color: C.blue });
        const starNote = note(s, 'every finite string over $\\Sigma$', 500, 400, { color: C.blue });
        const card = s.defCard({ y: 500, width: 820, body: 'A **language** over $\\Sigma$ is any subset of $\\Sigma^*$.', visible: false });
        const others = [
          tl(s, '\\{\\mathtt{0}, \\mathtt{1}, \\mathtt{10}, \\mathtt{11}, \\mathtt{100}, \\dots\\}', 50, 110, { size: 32, color: C.green }),
          note(s, 'binary numerals, no leading zero (infinite)', 50, 165, { color: C.green }),
          tl(s, '\\varnothing', 50, 245, { size: 34 }),
          note(s, 'no strings at all', 170, 245, { color: C.ink }),
          tl(s, '\\{\\lambda\\}', 50, 315, { size: 34 }),
          note(s, 'exactly one string, of length 0', 170, 315, { color: C.ink }),
          tl(s, '\\Sigma^*', 50, 385, { size: 34 }),
          note(s, 'every string over $\\Sigma$', 170, 385, { color: C.ink }),
        ];
        return { sig, lens, rows, star, starNote, card, others };
      },
      steps: [
        {
          say: 'An alphabet $\\Sigma${sigma} is a finite set of symbols; here just $0${zero} and $1${one}. A string is a finite sequence of symbols, its length is written between bars, and the empty string $\\lambda${lambda} has length zero. Some people write it as epsilon instead.',
          do: async (s, o) => {
            await o.sig.write();
            await s.stagger(o.rows.map((r, n) => () => s.all(show(o.lens[n]), r.write())), 450);
          },
          hold: 3000,
        },
        {
          say: 'Collect every string of every finite length and you get $\\Sigma^*${sigma star}: infinitely many strings, but each one is finite.',
          do: async (s, o) => {
            await o.star.write();
            await o.starNote.fadeIn();
          },
        },
        {
          say: 'A language over $\\Sigma${sigma} is simply any set of these strings, any subset of $\\Sigma^*${sigma star}. The binary numerals without a leading zero are one: in green, up to length three.',
          do: async (s, o) => {
            await o.card.reveal();
            await s.all(NUMERALS_3.map((x) => o.rows[x.length].color(pid(x), C.green)));
          },
          hold: 2500,
        },
        {
          say: 'Languages can be infinite like that one, or tiny. The empty set has no strings; the set holding only $\\lambda${lambda} has exactly one, so the two are different. And $\\Sigma^*${sigma star} itself is a language too.',
          do: async (s, o) => {
            await s.all(o.rows.map((r) => r.fadeOut()), o.lens.map((r) => r.fadeOut()), o.star.fadeOut(), o.starNote.fadeOut(), o.sig.fadeOut());
            await s.stagger(o.others.map((m) => () => (m.write ? m.write() : show(m))), 350);
          },
          hold: 3000,
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'concat',
      title: 'Gluing sets of strings',
      scene(s) {
        const str = tc(s, 'x = \\mathtt{un},\\ y = \\mathtt{do}: \\quad xy = \\mathtt{undo}, \\quad x\\lambda = \\lambda x = x', 480, 60, { size: 34 });
        const card = s.defCard({ y: 200, width: 860, body: 'The **concatenation** of sets $A$ and $B$ is $AB = \\{\\, xy : x \\in A,\\ y \\in B \\,\\}$: a string of $A$ followed by a string of $B$.', visible: false });
        const sets = [tc(s, `A = ${wordSet(EX.pre)}`, 230, 350, { size: 34 }), tc(s, `B = ${wordSet(EX.stem)}`, 230, 415, { size: 34 })];
        const g = tc(s, grid(EX.pre, EX.stem), 650, 385, { size: 34 });
        const res = tc(s, `AB = ${wordSet(EX.AB)}`, 480, 525, { size: 34, color: C.blue });
        return { str, card, sets, g, res };
      },
      steps: [
        {
          say: 'Concatenating two strings writes one after the other: un followed by do is undo. Gluing on the empty string changes nothing.',
          do: (s, o) => o.str.write(),
        },
        {
          say: 'For two sets of strings, the concatenation $AB${A B} takes every string of $A${A} and follows it with every string of $B${B}.',
          do: (s, o) => o.card.reveal(),
          hold: 2500,
        },
        {
          say: 'Take the prefixes re and un, and the stems do and set. A grid lists every pair: the row gives the first piece, the column the second.',
          do: async (s, o) => {
            await s.stagger(o.sets.map((x) => () => x.write()), 400);
            await o.g.write({ duration: 1400 });
          },
          hold: 3000,
        },
        {
          say: 'So $AB${A B} has four strings: redo, undo, reset and unset. Two choices times two choices gives at most four products.',
          do: (s, o) => o.res.write(),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'commute',
      title: 'Order matters',
      scene(s) {
        const rem = tc(s, `A = ${wordSet(EX.pre)}, \\quad B = ${wordSet(EX.stem)}`, 480, 55, { size: 28, color: C.muted });
        const g = tc(s, grid(EX.stem, EX.pre), 480, 165, { size: 34 });
        const ab = tc(s, `AB = ${wordSet(EX.AB)}`, 480, 285, { size: 32, color: C.blue });
        const ba = tc(s, `BA = ${wordSet(EX.BA)}`, 480, 345, { size: 32, color: C.orange });
        const ne = tc(s, 'AB \\ne BA', 480, 420, { size: 38, color: C.red });
        const pq = tc(s, `P = ${texSet(EX.P)}, \\quad Q = ${texSet(EX.Q)}`, 480, 70, { size: 34 });
        const pqRows = prodRows(EX.P, EX.Q);
        const pqProd = pqRows.map((r, i) => tl(s, r.tex, 90, 135 + 50 * i, { size: 32 }));
        const pqHit = pqRows.flatMap((r, i) => (r.str === 'abb' ? [i] : []));
        const pqs = tl(s, PQ_TEX, 90, 355, { size: 32, color: C.blue });
        const why = note(s, '$\\mathtt{a}\\cdot\\mathtt{bb}$ and $\\mathtt{ab}\\cdot\\mathtt{b}$ are the same string', 90, 410, { color: C.ink, width: 800 });
        const qpProd = prodRows(EX.Q, EX.P).map((r, i) => tl(s, r.tex, 500, 135 + 50 * i, { size: 32 }));
        const qps = tl(s, `QP = ${texSet(EX.QP)}`, 90, 470, { size: 32, color: C.orange });
        const cnt = note(s, `${EX.PQ.length} strings in one order, ${EX.QP.length} in the other`, 90, 528, { color: C.ink, width: 800 });
        return { rem, g, ab, ba, ne, pq, pqProd, pqHit, pqs, why, qpProd, qps, cnt };
      },
      steps: [
        {
          say: 'Now swap the order: $BA${B A} puts the stem first. The grid gives dore, doun, setre and setun.',
          do: async (s, o) => {
            await show(o.rem);
            await o.g.write({ duration: 1400 });
          },
          hold: 2500,
        },
        {
          say: 'Not one of these is in $AB${A B}, so $AB \\ne BA${A B is not equal to B A}. Concatenation of sets is not commutative, just like concatenation of strings.',
          do: async (s, o) => {
            await s.stagger([() => o.ab.write(), () => o.ba.write()], 500);
            await o.ne.write();
          },
        },
        {
          say: `A second pair: ${m('P', 'P')} is ${m(texSet(EX.P), setSay(EX.P))} and ${m('Q', 'Q')} is ${m(texSet(EX.Q), setSay(EX.Q))}. Four products, but ${m('PQ', 'P Q')} has only three strings, because ${ms('abb')} comes out twice.`,
          do: async (s, o) => {
            await s.all(o.rem.fadeOut(), o.g.fadeOut(), o.ab.fadeOut(), o.ba.fadeOut(), o.ne.fadeOut());
            await o.pq.write();
            await s.stagger(o.pqProd.map((r) => () => r.write()), 350);
            await s.all(o.pqHit.map((i) => s.ring(o.pqProd[i], { color: 'yellow' })));
            await o.pqs.write();
            await s.ring([o.pqs, 'c'], { color: 'yellow' });
            await o.why.fadeIn();
          },
          hold: 3000,
        },
        {
          say: 'In the other order nothing collides: $QP${Q P} has four strings. The two sets differ even in size.',
          do: async (s, o) => {
            await s.stagger(o.qpProd.map((r) => () => r.write()), 350);
            await o.qps.write();
            await o.cnt.fadeIn();
          },
          hold: 2500,
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-concat',
      kind: 'try',
      title: 'Your turn',
      say: 'Pause and try this. Watch which set comes first.',
      prompt: `Let $S = ${texSet(EX.S)}$ and $T = ${texSet(EX.T)}$. Which set is $TS$?`,
      answer: { type: 'choice', value: 'c' },
      choices: TRY_CHOICES.map((c) => ({ id: c.id, label: `$${texSet(c.set)}$`, why: c.why })),
      hint: 'In $TS$ the first piece comes from $T$ and the second from $S$; there are $2 \\cdot 2$ pairs.',
      solution: [
        `List the four pairs, a string of $T$ first: ${EX.T.flatMap((x) => EX.S.map((y) => `$${tt(x)}\\cdot${tt(y)} = ${tt(x + y)}$`)).join(', ')}.`,
        `So $TS = ${texSet(TRY_TS)}$, while $ST = ${texSet(EX.ST)}$. The two have no string in common.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'powers',
      title: 'Powers of a set',
      scene(s) {
        const card = s.defCard({ y: 78, width: 700, title: false, body: '$A^0 = \\{\\lambda\\}$ and $A^{n+1} = A^n A$ for $n \\ge 0$.', visible: false });
        const aset = tc(s, `A = ${texSet(A)}`, 800, 150, { size: 34 });
        const lab = [0, 1, 2].map((n) => tc(s, `A^${n}`, 75, TREE_Y[n], { size: 36, color: C.muted }));
        const node = { '': tc(s, '\\lambda', TREE_X[''], TREE_Y[0], { size: 38 }) };
        const arrows = [];
        for (const [parent, level] of [['', 0], ...POW[1].map((x) => [x, 1])]) {
          for (const b of A) {
            const x = parent + b;
            node[x] = tc(s, childTex(parent, b), TREE_X[x], TREE_Y[level + 1], { size: 38 });
            arrows.push({ level, a: s.arrow(TREE_X[parent], TREE_Y[level] + 24, TREE_X[x], TREE_Y[level + 1] - 26, { color: C[BLOCK_COLOR[b]], width: 3, visible: false }) });
          }
        }
        const a3 = [
          tl(s, `A^3 = A^2 A = \\{${A3_ROWS[0].join(', ')},`, 60, 480, { size: 32 }),
          tl(s, `${A3_ROWS[1].join(', ')}\\}`, 225, 535, { size: 32 }),
        ];
        const lam = note(s, '$\\lambda$: the empty string', 60, 210, { size: 28 });
        return { card, aset, lab, node, arrows, a3, lam };
      },
      steps: [
        {
          say: 'Concatenating a set with itself again and again gives its powers. The zeroth power is the set holding only $\\lambda${lambda}, and each next power appends one more string of $A${A}.',
          do: async (s, o) => {
            await o.card.reveal();
            await s.all(show(o.aset), show(o.lab[0]), show(o.lam), o.node[''].write());
          },
          hold: 2500,
        },
        {
          say: `With ${m('A', 'A')} equal to ${m(texSet(A), setSay(A))}, append each block to ${m('\\lambda', 'lambda')}: the first power is ${m('A', 'A')} itself.`,
          do: async (s, o) => {
            await s.all(o.arrows.filter((r) => r.level === 0).map((r) => r.a.draw()));
            await s.all(show(o.lab[1]), ...POW[1].map((x) => o.node[x].write()));
          },
        },
        {
          say: 'For the second power, append each block to each string of the first power: blue adds $\\mathtt{a}${a}, orange adds $\\mathtt{ba}${b a}. Four strings.',
          do: async (s, o) => {
            await s.all(o.arrows.filter((r) => r.level === 1).map((r) => r.a.draw()));
            await s.all(show(o.lab[2]), ...POW[2].map((x) => o.node[x].write()));
          },
          hold: 2500,
        },
        {
          say: 'One more round gives the third power, with eight strings. Here every choice of blocks spells a different string, so the sizes double each time.',
          do: async (s, o) => {
            await o.a3[0].write();
            await o.a3[1].write();
          },
          hold: 3000,
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'powers-trap',
      title: 'Two traps with powers',
      scene(s) {
        const def = tl(s, 'A^2 = AA = \\{\\, xy : x \\in A,\\ y \\in A \\,\\}', 90, 60, { size: 34 });
        const a2 = tl(s, A2_TEX, 90, 118, { size: 34 });
        const sq = tl(s, `\\{\\, xx : x \\in A \\,\\} = ${texSet(EX.squares)}`, 90, 176, { size: 34, color: C.red });
        const sqNote = note(s, 'too small', 640, 176, { color: C.red });
        const one = [
          tl(s, '\\{\\lambda\\}\\, A = \\{\\, \\lambda y : y \\in A \\,\\} = A', 90, 238, { size: 34 }),
          tl(s, '\\varnothing\\, A = \\{\\, xy : x \\in \\varnothing,\\ y \\in A \\,\\} = \\varnothing', 90, 292, { size: 34 }),
        ];
        const oneNote = note(s, '(no $x$ in $\\varnothing$)', 700, 292);
        const bad = [
          tl(s, '\\text{if } A^0 = \\varnothing: \\quad A^1 = A^0 A = \\varnothing A = \\varnothing,', 90, 350, { size: 32, color: C.red }),
          tl(s, 'A^2 = A^1 A = \\varnothing A = \\varnothing, \\ \\dots', 200, 396, { size: 32, color: C.red }),
        ];
        const card = s.defCard({ y: 502, width: 860, kind: 'warning', body: '$\\varnothing$ has no strings, $\\{\\lambda\\}$ has one: $A^0 = \\{\\lambda\\}$ for every $A$.', visible: false });
        return { def, a2, sq, sqNote, one, oneNote, bad, card };
      },
      steps: [
        {
          say: `First trap: the square ${m('A^2', 'A squared')} is not the set of strings doubled. The two blocks are chosen separately, so ${ms('aba')} and ${ms('baa')} belong to it too.`,
          do: async (s, o) => {
            await o.def.write();
            await o.a2.write();
            await s.all(EX.mixed.map((x) => s.ring([o.a2, `m${x}`], { color: 'yellow' })));
          },
          hold: 2500,
        },
        {
          say: 'Doubling each string gives only two of the four. That set is a real thing, but it is not $A^2${A squared}.',
          do: async (s, o) => {
            await o.sq.write();
            await o.sqNote.fadeIn();
          },
        },
        {
          say: 'Second trap: why start the powers at $\\{\\lambda\\}${the set holding lambda} and not at the empty set? Gluing on $\\lambda${lambda} changes nothing, but gluing on the empty set leaves nothing, because there is no string to pick from it.',
          do: async (s, o) => {
            await o.one[0].write();
            await o.one[1].write();
            await o.oneNote.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'With the empty set as the zeroth power, every power would be empty. So $A^0${A to the zero} is $\\{\\lambda\\}${the set holding lambda}, for every $A${A}, even the empty one.',
          do: async (s, o) => {
            await o.bad[0].write();
            await o.bad[1].write();
            await o.card.reveal();
          },
          hold: 3000,
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'star',
      title: 'The Kleene closure',
      scene(s) {
        const card = s.defCard({
          y: 120,
          width: 880,
          body: 'The **Kleene closure** of $A$ is $A^* = A^0 \\cup A^1 \\cup A^2 \\cup \\cdots$: every concatenation of finitely many strings of $A$.',
          visible: false,
        });
        const layers = tc(s, `A^* = ${POW.slice(0, 3).map(texSet).join(' \\cup ')} \\cup \\cdots`, 480, 245, { size: 32 });
        const list = tc(s, `A^* = ${listTex(UPTO)}`, 480, 300, { size: 32 });
        const yes = tl(s, `${tt(EX.yes)} = ${cutTex(EX.yesCut)} \\in A^*`, 90, 365, { size: 38, color: C.green });
        const no = tl(s, `${tt(EX.no)} \\notin A^*`, 90, 435, { size: 38, color: C.red });
        const noWhy = note(s, 'after $\\mathtt{a}$, the rest $\\mathtt{bb}$ begins no block', 330, 435, { color: C.ink, width: 560 });
        const facts = tc(s, '\\lambda \\in A^* \\ \\text{(zero blocks)} \\qquad A \\subseteq A^* \\ \\text{(one block)}', 480, 510, { size: 34, color: C.blue });
        return { card, layers, list, yes, no, noWhy, facts };
      },
      steps: [
        {
          say: 'Now take all the powers at once. The Kleene closure, $A^*${A star}, is the union of every power of $A${A}: any number of blocks from $A${A}, glued in any order.',
          do: (s, o) => o.card.reveal(),
          hold: 3000,
        },
        {
          say: `Our set ${m('A', 'A')} is still ${m(texSet(A), setSay(A))}. Its powers are the layers: ${m('\\{\\lambda\\}', 'the set holding lambda')}, then ${m('A', 'A')} itself, then the four strings of ${m('A^2', 'A squared')}, and so on; the closure pours them all into one set.`,
          do: (s, o) => o.layers.write({ duration: 1400 }),
          hold: 2500,
        },
        {
          say: `For our set ${m('A', 'A')}, list its closure shortest first: ${m('\\lambda', 'lambda')}, then ${ms('a')}, then ${ms('aa')} and ${ms('ba')}, and on forever.`,
          do: (s, o) => o.list.write({ duration: 1400 }),
        },
        {
          say: `To test a string, try to cut it into blocks. ${ms(EX.yes)} cuts as ${m(cutTex(EX.yesCut), EX.yesCut.map(say).join(', then '))}, so it is in. But ${ms(EX.no)} is not: after the first ${ms('a')}, the rest is two ${ms('b')}s, and no block of ${m('A', 'A')} begins that way.`,
          do: async (s, o) => {
            await o.yes.write();
            await o.no.write();
            await o.noWhy.fadeIn();
          },
          hold: 3000,
        },
        {
          say: 'Two facts hold for every set: zero blocks spell $\\lambda${lambda}, so $\\lambda${lambda} is always in the closure, and one block at a time gives back $A${A} itself.',
          do: (s, o) => o.facts.write(),
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-powers',
      kind: 'workout',
      title: 'Work it out: powers',
      say: 'Grab paper. Build the powers one at a time, and list each string once.',
      ...powersItem(POWERS_FIXED),
      generate(rand) {
        return powersItem({ A: rand.pick(POWER_SETS) });
      },
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'star-cases',
      title: 'Three closures to know',
      scene(s) {
        const r1 = tl(s, '\\{\\mathtt{a}\\}^* = \\{\\, \\mathtt{a}^n : n \\ge 0 \\,\\}', 60, 85, { size: 34 });
        const r1b = tl(s, `= ${listTex(EX.one)}`, 100, 140, { size: 32, color: C.muted });
        const g1 = loopGraph(s, 115, '\\mathtt{a}');
        const r2 = tl(s, '\\{\\mathtt{a}, \\mathtt{b}\\}^* = \\Sigma^*', 60, 235, { size: 34 });
        const r2b = tl(s, '\\text{every string over } \\Sigma = \\{\\mathtt{a}, \\mathtt{b}\\}', 100, 290, { size: 32, color: C.muted });
        const g2 = loopGraph(s, 265, '\\mathtt{a}, \\mathtt{b}');
        const r3 = tl(s, '\\{\\mathtt{ab}\\}^* = \\{\\, (\\mathtt{ab})^n : n \\ge 0 \\,\\}', 60, 385, { size: 34 });
        const r3b = tl(s, `= ${listTex(EX.two)}`, 100, 440, { size: 32, color: C.muted });
        const g3 = s.graph({
          x: 750, y: 425, nodes: { p: [-70, 0], q: [90, 0] }, labels: { p: '', q: '' },
          edges: [['p', 'q', '\\mathtt{a}'], ['q', 'p', '\\mathtt{b}']], directed: true, nodeR: 28, size: 30, start: 'p', accept: ['p'], visible: false,
        });
        // the two strings the narration names (the model checks both are missing from {ab}*)
        const r3c = tl(s, `${EX.evenMissing.filter((x) => x === 'ba' || x === 'aabb').map(tt).join(', ')} \\notin \\{\\mathtt{ab}\\}^* \\ \\text{though their length is even}`, 60, 525, { size: 32, color: C.red });
        return { r1, r1b, g1, r2, r2b, g2, r3, r3b, g3, r3c };
      },
      steps: [
        {
          say: 'Closing a single one-symbol string gives all its repetitions, including none at all. Picture it as a loop: start at the arrow, go around as often as you like, and stop at the double circle.',
          do: async (s, o) => {
            await s.all(o.r1.write(), o.g1.build());
            await o.r1b.write();
          },
          hold: 2500,
        },
        {
          say: 'Close the whole alphabet and every symbol is a block on its own, so every string can be cut up: the closure of $\\Sigma${sigma} is $\\Sigma^*${sigma star}, which is where that star came from.',
          do: async (s, o) => {
            await s.all(o.r2.write(), o.g2.build());
            await o.r2b.write();
          },
          hold: 2500,
        },
        {
          say: `Close the two-symbol string ${ms('ab')} and the blocks must stay whole: ${ms('a')} then ${ms('b')}, repeated. The loop now goes out and back.`,
          do: async (s, o) => {
            await s.all(o.r3.write(), o.g3.build());
            await o.r3b.write();
            await o.g3.walk(['p', 'q', 'p', 'q', 'p'], { color: 'yellow' });
          },
          hold: 2500,
        },
        {
          say: `Every string in it has even length, but even length is not enough: ${ms('ba')} and ${ms('aabb')} are not made of whole ${ms('ab')} blocks.`,
          do: (s, o) => o.r3c.write(),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'describe',
      title: 'Describing a closure in words',
      scene(s) {
        const head = tl(s, `D = ${texSet(D)}: \\quad D^* \\text{ up to length } 4`, 70, 60, { size: 34 });
        const lines = [[0, 1, 2], [3], [4]].map((lens, i) => tl(s, byLen(EX.dList, lens).map(tt).join(',\\ '), 110, 120 + 52 * i, { size: 32, color: C.blue }));
        const out = tl(s, `${EX.dOut.map(tt).join(',\\ ')} \\notin D^*`, 110, 290, { size: 32, color: C.red });
        const card = s.defCard({
          y: 385,
          width: 880,
          kind: 'example',
          title: false,
          body: '$D^* = \\{\\, x \\in \\{\\mathtt{a}, \\mathtt{b}\\}^* :$ every $\\mathtt{b}$ in $x$ comes right after an $\\mathtt{a}$ $\\}$',
          visible: false,
        });
        const fwd = note(s, 'In $D^*$ ⇒ pattern: each $\\mathtt{b}$ arrives inside a block $\\mathtt{ab}$.', 70, 465, { color: C.ink, width: 840 });
        const back = note(s, 'Pattern ⇒ in $D^*$: cut before every $\\mathtt{a}$.', 70, 525, { color: C.ink, width: 520 });
        const backCut = tl(s, `${tt('aabab')} = ${cutTex(EX.dCut)}`, 575, 525, { size: 30 });
        const rem = note(s, '$\\{\\mathtt{a}, \\mathtt{b}\\}^*$: all strings of $\\mathtt{a}$s and $\\mathtt{b}$s', 450, 290, { size: 28 });
        return { head, lines, out, card, fwd, back, backCut, rem };
      },
      steps: [
        {
          say: `A list never ends, so describe the closure by a property instead. Take ${m('D', 'D')} equal to ${m(texSet(D), setSay(D))} and list its closure up to length four.`,
          do: async (s, o) => {
            await o.head.write();
            await s.stagger(o.lines.map((l) => () => l.write()), 600);
          },
          hold: 3000,
        },
        {
          say: `Look at where the ${ms('b')}s sit, and at strings that are missing: ${EX.dOut.map(ms).join(', ')}. Each has a ${ms('b')} with no ${ms('a')} right before it.`,
          do: (s, o) => o.out.write(),
        },
        {
          say: 'That is the description, in set-builder form: the strings over $\\mathtt{a}${a} and $\\mathtt{b}${b} in which every $\\mathtt{b}${b} comes right after an $\\mathtt{a}${a}.',
          do: (s, o) => s.all(o.card.reveal(), show(o.rem)),
          hold: 2500,
        },
        {
          say: `Check both directions. A ${ms('b')} only arrives inside the block ${ms('ab')}, so it follows an ${ms('a')}. Conversely, cut such a string just before every ${ms('a')}: each piece is ${ms('a')} or ${ms('ab')}.`,
          do: async (s, o) => {
            await o.fwd.fadeIn();
            await o.back.write();
            await o.backCut.write();
          },
          hold: 3000,
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'try-star',
      kind: 'try',
      title: 'Your turn',
      say: 'Pause and try this. Hunt for a short string where a description goes wrong.',
      prompt: `Let $E = ${texSet(EX.E)}$. Which description is exactly $E^*$, among strings over $\\{\\mathtt{a}, \\mathtt{b}\\}$?`,
      answer: { type: 'choice', value: STAR_KEY },
      choices: STAR_CHOICES.map((c) => ({ id: c.id, label: c.label, why: starWhy(c) })),
      hint: 'The blocks are $\\mathtt{a}$ and $\\mathtt{bb}$: a $\\mathtt{b}$ can only appear as half of a $\\mathtt{bb}$ block. Test $\\lambda$, $\\mathtt{a}$, $\\mathtt{b}$ and $\\mathtt{bab}$ against each description.',
      solution: [
        'Cutting a string of $E^*$ into blocks, every $\\mathtt{b}$ sits in a $\\mathtt{bb}$ block, and the $\\mathtt{a}$ blocks split the $\\mathtt{b}$s into runs made of whole $\\mathtt{bb}$ pairs. So every run of consecutive $\\mathtt{b}$s has even length.',
        'Conversely, if every run of $\\mathtt{b}$s has even length, cut each run into $\\mathtt{bb}$ pairs and each $\\mathtt{a}$ on its own: the string is in $E^*$.',
        `The other descriptions fail: ${STAR_CHOICES.filter((c) => c.witness !== undefined).map((c) => `"${c.label}" ${c.pred(c.witness) ? 'includes' : 'misses'} $${tt(c.witness)}$`).join('; ')}.`,
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-star',
      kind: 'workout',
      title: 'Work it out: a layer of the closure',
      say: 'Grab paper. Think in blocks: their lengths must add up to the target.',
      ...starItem(STAR_FIXED),
      generate(rand) {
        const S = rand.pick(STAR_SETS);
        const n = starLayer(S, 5).length >= 1 && starLayer(S, 5).length <= 5 ? rand.pick([4, 5]) : 4;
        return starItem({ A: S, n });
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-closure',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the main ideas into your own words.',
      prompt: 'Explain why $A^0$ is defined as $\\{\\lambda\\}$ and not $\\varnothing$, why $AB$ and $BA$ can be different sets, why $\\lambda \\in A^*$ for every set $A$, and how you would show that a set-builder description of $A^*$ is correct.',
      points: [
        '$\\{\\lambda\\}$ is the identity for concatenation: $\\{\\lambda\\}A = A$. With $A^0 = \\varnothing$ every power $A^n = A^{n-1}A$ would be $\\varnothing$.',
        '$AB$ puts the string from $A$ first; reversing the order changes the strings, as with $\\{\\mathtt{re}, \\mathtt{un}\\}$ and $\\{\\mathtt{do}, \\mathtt{set}\\}$.',
        '$A^*$ is the union of all powers, and $A^0 = \\{\\lambda\\}$ is one of them: zero blocks spell the empty string.',
        'A description is correct when both directions hold: every string built from blocks has the property, and every string with the property can be cut into blocks of $A$.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• A language over $\\Sigma$ is any subset of $\\Sigma^*$; $\\varnothing \\ne \\{\\lambda\\}$.', 90),
          recapItem(s, '• $AB = \\{xy : x \\in A, y \\in B\\}$; in general $AB \\ne BA$.', 175),
          recapItem(s, '• $A^0 = \\{\\lambda\\}$, $A^{n+1} = A^n A$: one more block each time.', 260),
          recapItem(s, '• $A^* = \\bigcup_{k \\ge 0} A^k$: strings made of blocks of $A$; always $\\lambda \\in A^*$.', 345),
          recapItem(s, 'Next: machines that read a string symbol by symbol and decide whether it belongs to a language.', 460, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A language is just a set of strings over an alphabet, and the empty language is not the same as the set holding only the empty string.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Concatenating sets glues every string of the first to every string of the second, and the order matters.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Powers start from the set holding only $\\lambda${lambda} and add one block at a time.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The Kleene closure collects every power: all strings that cut into blocks, the empty string included.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: finite automata, machines that read a string one symbol at a time and decide whether it is in a language.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
