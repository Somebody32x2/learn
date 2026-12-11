/**
 * Lecture 47 · Regular expressions (ldm/PLAN.md). CSE 2400 schedule: Dec 3.
 *
 * Beat design:
 *   describe         one set three ways: in words, by a machine (drawn), by the expression (0 ∪ 1)*1
 *   syntax           the recursive definition: ∅, λ, symbols; A ∪ B, AB, A*; the syntax tree; A+ = AA*; ε and |
 *   meaning          L(E) rule by rule; computed bottom-up on the tree of (0 ∪ 1)(λ ∪ 1); L((01)*)
 *   blanks-meaning   count a finite language, λ in L(0*1*)?, strings of length 3 in L((0 ∪ 10)*)
 *   precedence       * before concatenation before ∪: 01* vs (01)*, 0 ∪ 10 vs (0 ∪ 1)0, full parentheses
 *   regular          regular languages; ∅, {λ} and finite sets; two expressions for Σ*, why (0*1*)* works
 *   even-ones        0*(10*10*)* read in words; membership by cutting into pieces, checked on the parity machine
 *   try-read         say 1*(011*)* in words (wrong readings each fail on a short string, one of them on λ)
 *   writing          described set → expression: a finite set, exactly one 1, odd length; check both directions
 *   lambda-trap      λ wrongly in (1 ∪ 01 ∪ 001)* for "ends in 1, no 000" and wrongly out (even length with +)
 *   wo-member        workout: list the strings of a given length in L(E) over {a, b}
 *   wo-write         workout: write an expression for a described set, with the λ check
 *   explain-regex    explain it back
 *   recap            recap, then Kleene's theorem next
 */
import { C } from '../../lectern/src/core/stage.js';
import { tex, parse, matches, lang } from '../model/regex.js';
import {
  tt, texSet, texOf, exactLang, explicitTex, BITS, WRITE_FAMILIES,
  ENDS1, ENDS1_EDGES, ENDS1_SAMPLE,
  SYNTAX_TREE, PLUS_SRC,
  MEANING_SRC, MEANING_TREE, MEANING_SETS, MEANING_LANG, STAR_SRC, STAR_PREVIEW,
  BL_FIN_SRC, BL_FIN, BL_NULL_SRC, BL_NULL, BL_LEN_SRC, BL_LEN_N, BL_LEN,
  PREC_PAIRS, PREC_FULL_SRC, PREC_FULL,
  FIN_SRC, FIN, SIGMA_SRCS, SIGMA_SPLIT_WORD, SIGMA_SPLIT,
  EVEN, EVEN_EDGES, EVEN_YES, EVEN_NO, EVEN_YES_SPLIT, EVEN_NO_SPLIT, EVEN_YES_RUN, EVEN_NO_RUN,
  READ, READ_CHOICES, READ_ANSWER, readVerdict,
  WRITE_ROWS, TRAP_IN, TRAP_OUT,
  MEMBER_ITEMS, MEMBER_FIXED, memberItem,
  WRITE_FIXED, writeItem, writeParams,
} from '../model/regex-examples.js';

// ---------------------------------------------------------------- pure helpers
/** Narration math: $tex${spoken words}. */
const sp = (t, words) => `$${t}$` + `{${words}}`;

/** Machine edges for s.graph: self-loops drawn above the state. */
const dfaEdges = (es, loop = 'up') => es.map(([a, b, l]) => (a === b ? [a, b, l, { loop }] : [a, b, l]));
const assert = (ok, msg) => {
  if (!ok) throw new Error(`regex lecture: ${msg}`);
};
/** Concatenation of two sets of strings, duplicates dropped. */
const catSets = (A, B) => [...new Set(A.flatMap((x) => B.map((y) => x + y)))];

// even-ones: each piece of the cut labelled with the part of 0*(10*10*)* it matches
const brace = (w, label, c) => `\\col{${c}}{\\underbrace{${tt(w)}}_{${label}}}`;
const LEAD_T = tex(EVEN.a);
const BLOCK_T = tex(EVEN.b.a);
const EVEN_YES_TEX = [brace(EVEN_YES_SPLIT.lead, LEAD_T, 'blue'), ...EVEN_YES_SPLIT.blocks.map((b, i) => brace(b, BLOCK_T, i % 2 ? 'orange' : 'green'))].join('\\;\\,');
const EVEN_NO_TEX = [brace(EVEN_NO_SPLIT.lead, LEAD_T, 'blue'), ...EVEN_NO_SPLIT.blocks.map((b) => brace(b, BLOCK_T, 'green')), brace(EVEN_NO_SPLIT.left, '\\text{left over}', 'red')].join('\\;\\,');
const SIGMA_SPLIT_TEX = `\\mathtt{${SIGMA_SPLIT_WORD}} = ${SIGMA_SPLIT.map(({ b, i, j }) => `\\underbrace{\\mathtt{${b}}}_{0^{${i}}1^{${j}}}`).join('\\,')}`;

// meaning: the root concatenation done by hand, and (01)* as a union of powers
const glue = (x, y) => `${x ? `\\mathtt{${x}}` : '\\lambda'}${y ? `\\mathtt{${y}}` : '\\lambda'}`;
const M_RA = MEANING_SETS.ra;
const M_RB = MEANING_SETS.rb;
assert(JSON.stringify(catSets(M_RA, M_RB).sort()) === JSON.stringify([...MEANING_LANG].sort()), 'meaning: concatenation by hand');
const MEANING_L1 = `L(E) = L(${tex(MEANING_TREE.sub.ra)})\\,L(${tex(MEANING_TREE.sub.rb)}) = ${texSet(M_RA)}\\,${texSet(M_RB)}`;
const MEANING_L2 = `\\phantom{L(E)} = \\{${M_RA.flatMap((x) => M_RB.map((y) => glue(x, y))).join(', ')}\\} = \\col{green}{${texSet(MEANING_LANG)}}`;
const STAR_AST = parse(STAR_SRC);
const STAR_BASE = exactLang(STAR_AST.a, BITS);
const STAR_POW = [0, 1, 2].reduce((acc, k) => [...acc, k ? catSets(acc[k - 1], STAR_BASE) : ['']], []);
assert(STAR_POW.flat().every((w, i) => STAR_PREVIEW.ws[i] === w) && STAR_PREVIEW.more, 'meaning: powers of {01}');
const STAR_LINES = [
  `L(${texOf(STAR_SRC)}) = L(${tex(STAR_AST.a)})^{*} = ${texSet(STAR_BASE)}^{*}`,
  `= ${STAR_POW.map((_, k) => `${texSet(STAR_BASE)}^{${k}}`).join(' \\cup ')} \\cup \\cdots`,
  `= ${STAR_POW.map(texSet).join(' \\cup ')} \\cup \\cdots`,
  `= \\{${STAR_PREVIEW.ws.map(tt).join(', ')}, \\dots\\}`,
];

// precedence: parentheses added one operator level at a time (star, then concatenation)
function parenTex(ast, wrap) {
  const go = (a, top) => {
    let s;
    switch (a.t) {
      case 'empty': return '\\varnothing';
      case 'lambda': return '\\lambda';
      case 'sym': return a.c;
      case 'star': s = `${go(a.a)}^{*}`; break;
      case 'plus': s = `${go(a.a)}^{+}`; break;
      case 'cat': s = `${go(a.a)}${go(a.b)}`; break;
      case 'union': s = `${go(a.a)} \\cup ${go(a.b)}`; break;
    }
    return top || !wrap.includes(a.t) ? s : `(${s})`;
  };
  return go(ast, true);
}
const PREC_STEPS = [texOf(PREC_FULL_SRC), parenTex(parse(PREC_FULL_SRC), ['star', 'plus']), parenTex(parse(PREC_FULL_SRC), ['star', 'plus', 'cat'])];
assert(PREC_STEPS[2] === PREC_FULL, 'precedence: stepwise parentheses');
const PREC_CHAIN = `${PREC_STEPS[0]} \\;\\xrightarrow{\\text{star}}\\; ${PREC_STEPS[1]} \\;\\xrightarrow{\\text{concat.}}\\; \\col{green}{${PREC_STEPS[2]}}`;
const PREC_READ = PREC_PAIRS.map(([p]) => explicitTex(parse(p.src)));

// regular: a finite set as the union of its strings
const FIN_AST = parse(FIN_SRC);
assert(FIN_AST.t === 'union', 'FIN_SRC is a union of two strings');
const FIN_PARTS = [FIN_AST.a, FIN_AST.b].map((a) => texSet(exactLang(a, BITS)));

// lambda-trap: a member of (1 ∪ 01 ∪ 001)+ cut after each 1
const TRAP_CUT_WORD = '1001011';
const TRAP_CUT = TRAP_CUT_WORD.match(/0{0,2}1/g);
assert(matches(parse(TRAP_IN.right), TRAP_CUT_WORD) && TRAP_CUT.join('') === TRAP_CUT_WORD, 'lambda-trap cut');
const TRAP_CUT_TEX = `${tt(TRAP_CUT_WORD)} = ${TRAP_CUT.map(tt).join('\\cdot')}`;

// workouts: the model's items with the cut of every listed string, and a short-string check of the written answer
const factors = (a) => (a.t === 'cat' ? [...factors(a.a), ...factors(a.b)] : [a]);
/** w as one substring per factor of a concatenation (shortest first), or null. */
function assign(fs, w) {
  if (!fs.length) return w === '' ? [] : null;
  for (let j = 0; j <= w.length; j++) {
    if (!matches(fs[0], w.slice(0, j))) continue;
    const rest = assign(fs.slice(1), w.slice(j));
    if (rest) return [w.slice(0, j), ...rest];
  }
  return null;
}
/** w cut into nonempty pieces of L(a), or null. */
function iterations(a, w) {
  if (w === '') return [];
  for (let j = 1; j <= w.length; j++) {
    if (!matches(a, w.slice(0, j))) continue;
    const rest = iterations(a, w.slice(j));
    if (rest) return [w.slice(0, j), ...rest];
  }
  return null;
}
/** TeX of w cut into the pieces of ast: one per factor, a starred factor split into its copies. */
function cutTex(ast, w) {
  if (ast.t === 'union') return cutTex(matches(ast.a, w) ? ast.a : ast.b, w);
  const fs = factors(ast);
  const parts = assign(fs, w);
  assert(parts, `no cut of ${w}`);
  return parts.map((x, i) => ((fs[i].t === 'star' || fs[i].t === 'plus') && fs[i].a.t !== 'sym' && x ? iterations(fs[i].a, x).map(tt).join('\\cdot') : tt(x))).join('\\cdot');
}
function memberWithCuts(p) {
  const item = memberItem(p);
  const ast = parse(p.src);
  const key = lang(ast, ['a', 'b'], p.n).filter((w) => w.length === p.n);
  const cuts = ['Each one, cut into the pieces $E$ asks for ($\\lambda$ where a star takes zero copies):', key.map((w) => `- $${tt(w)} = ${cutTex(ast, w)}$`).join('\n')];
  return { ...item, solution: [item.solution[0], item.solution[1], ...cuts, ...item.solution.slice(2)] };
}
/** w cut into one piece per factor of a concatenation, stars kept whole. */
const factorCut = (ast, w) => assign(factors(ast), w).map(tt).join('\\cdot');

// blanks-meaning: the setup lines of the solution
const BL_FIN_AST = parse(BL_FIN_SRC);
const BL_FIN_A = exactLang(BL_FIN_AST.a, BITS);
const BL_FIN_B = exactLang(BL_FIN_AST.b, BITS);
assert(JSON.stringify(catSets(BL_FIN_A, BL_FIN_B).sort()) === JSON.stringify([...BL_FIN].sort()), 'blanks: concatenation by hand');
const BL_LEN_AST = parse(BL_LEN_SRC);
assert(!matches(BL_LEN_AST, '110'), 'blanks: 110 is out');

// try-read: one member cut into its pieces; writing: a member of 0*10* cut around its 1
const READ_CUT_WORD = '1101011';
const READ_CUT = cutTex(READ, READ_CUT_WORD);
const ONE1_WORD = '00100';
const ONE1_CUT = factorCut(WRITE_ROWS[1].ast, ONE1_WORD);
assert(ONE1_CUT === '\\mathtt{00}\\cdot\\mathtt{1}\\cdot\\mathtt{00}', 'writing: cut of 00100');
function writeWithCheck(family, params) {
  const item = writeItem(family, params);
  const d = WRITE_FAMILIES[family](params);
  const short = lang(parse(d.src), BITS, 3);
  const check = `Check both directions on short strings: up to length $3$ the expression makes exactly $${short.map(tt).join(',\\ ')}$, and these are exactly the strings of length at most $3$ that ${d.text}.`;
  return { ...item, solution: [item.solution[0], check, ...item.solution.slice(1)] };
}
const ruleTex = [
  'L(\\varnothing) = \\varnothing',
  'L(\\lambda) = \\{\\lambda\\}',
  'L(a) = \\{a\\}',
  'L(A \\cup B) = L(A) \\cup L(B)',
  'L(AB) = L(A)\\,L(B)',
  'L(A^{*}) = L(A)^{*}',
];
const READ_TEX = tex(READ);
const EVEN_TEX = `\\part{lead}{${tex(EVEN.a)}}\\part{blocks}{${tex(EVEN.b)}}`;

// ---------------------------------------------------------------- scene helpers

const tc = (s, t, x, y, o = {}) => s.tex(t, { x, y, size: 36, visible: false, ...o });
const tl = (s, t, x, y, o = {}) => s.tex(t, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const remind = (s, str, x, y, o = {}) => note(s, str, x, y, { size: 28, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 31, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const tree = (s, T, x, y, o = {}) => s.graph({ x, y, nodes: T.nodes, labels: T.labels, edges: T.edges, nodeR: 28, size: 30, visible: false, ...o });
const evenGraph = (s, y, o = {}) =>
  s.graph({ x: 480, y, nodes: { e: [-150, 0], o: [150, 0] }, edges: dfaEdges(EVEN_EDGES), directed: true, nodeR: 36, size: 32, start: 'e', accept: ['e'], visible: false, ...o });

// ---------------------------------------------------------------- lecture

export default {
  id: 'regex',
  title: 'Regular expressions',
  goals: [
    'Build regular expressions from $\\varnothing$, $\\lambda$ and symbols with $\\cup$, concatenation and $^{*}$, and read them with the right precedence',
    'Compute the language $L(E)$ of an expression and decide whether a given string belongs to it',
    'Say what makes a language regular, and give different expressions for the same language',
    'Write an expression for a described set of strings, checking both directions and the empty string',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'describe',
      title: 'One set, three descriptions',
      scene(s) {
        const words = s.text('Bit strings that end in $1$', { x: 480, y: 70, size: 34, visible: false });
        const g = s.graph({ x: 250, y: 280, nodes: { p: [-120, 0], q: [120, 0] }, labels: { p: 's_0', q: 's_1' }, edges: dfaEdges(ENDS1_EDGES), directed: true, nodeR: 36, size: 32, start: 'p', accept: ['q'], visible: false });
        const gNote = note(s, 'a machine recognizes it', 110, 400);
        const ex = tc(s, `\\part{any}{${tex(ENDS1.a)}}\\part{one}{${tex(ENDS1.b)}}`, 700, 280, { size: 56 });
        const exNote = note(s, 'an expression describes it', 700, 400, { anchor: [0.5, 0.5], align: 'center' });
        const sample = tc(s, `L = \\{${ENDS1_SAMPLE.map(tt).join(', ')}, \\dots\\}`, 480, 500, { size: 34, color: C.green });
        return { words, g, gNote, ex, exNote, sample };
      },
      steps: [
        {
          say: 'Here is a set of strings: the bit strings that end in one. Earlier in this unit, a machine recognized such a set by reading a string one symbol at a time.',
          do: async (s, o) => {
            await o.words.fadeIn();
            await o.g.build({ gap: 250 });
            await o.gNote.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'A regular expression describes the same set as a formula: any bits at all, then a one. Search tools use patterns like this to find lines in logs and source code.',
          do: async (s, o) => {
            await o.ex.write();
            await o.ex.color('any', C.blue);
            await o.ex.color('one', C.orange);
            await o.exNote.fadeIn();
          },
        },
        {
          say: 'Both describe the same strings: one, zero one, one one, and so on. Today: how expressions are built, what they mean, and how to write your own.',
          do: (s, o) => o.sample.write(),
          hold: 2500,
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'syntax',
      title: 'Building expressions',
      scene(s) {
        const base = tl(s, '\\text{Base: } \\varnothing, \\ \\ \\lambda, \\ \\ a \\text{ for each } a \\in \\Sigma', 50, 90, { size: 32 });
        const baseNote = remind(s, '$\\lambda$: the empty string, $\\Sigma$: the alphabet', 50, 140);
        const ifAB = tl(s, '\\text{If } A, B \\text{ are expressions, so are}', 50, 190, { size: 32 });
        const rules = tl(s, 'A \\cup B, \\qquad AB, \\qquad A^{*}', 90, 252, { size: 40, color: C.blue });
        const g = tree(s, SYNTAX_TREE, 765, 110);
        const gTex = tc(s, tex(ENDS1), 765, 500, { size: 36, color: C.blue });
        const catNote = remind(s, '$\\cdot$ in the tree: concatenation', 765, 548, { anchor: [0.5, 0.5], align: 'center' });
        const plus = tl(s, `A^{+} = AA^{*}: \\ \\ ${texOf(PLUS_SRC)} = 01(01)^{*}`, 50, 330, { size: 32 });
        const alt = note(s, 'You may also write $\\varepsilon$ for $\\lambda$, and $A \\mid B$ for $A \\cup B$.', 50, 440, { width: 520, color: C.ink });
        return { base, baseNote, ifAB, rules, g, gTex, catNote, plus, alt };
      },
      steps: [
        {
          say: 'Regular expressions are defined recursively, like the formulas of logic. The base cases: the empty set symbol, $\\lambda${lambda} for the empty string, and each single symbol of the alphabet.',
          do: async (s, o) => {
            await o.base.write();
            await o.baseNote.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'From expressions $A${A} and $B${B}, three rules build new ones: the union $A \\cup B${A union B}, the concatenation $AB${A B}, and the star $A^{*}${A star}.',
          do: async (s, o) => {
            await o.ifAB.fadeIn();
            await o.rules.write();
          },
          hold: 2000,
        },
        {
          say: 'Every expression is built this way, and the build is a tree. Here zero union one is starred and then followed by a one: the leaves are base cases, and each inner node applies one rule.',
          do: async (s, o) => {
            await o.g.build({ gap: 220 });
            await o.gTex.write();
            await o.catNote.fadeIn();
          },
          hold: 3000,
        },
        {
          say: 'Two conveniences. $A^{+}${A plus} is shorthand for $AA^{*}${A A star}, one or more copies. And you may meet epsilon instead of lambda, or a vertical bar instead of union: both are accepted here.',
          do: async (s, o) => {
            await o.plus.write();
            await o.alt.fadeIn();
          },
          hold: 3000,
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'meaning',
      title: 'What an expression means',
      scene(s) {
        const rules = ruleTex.map((t, i) => tl(s, t, 50, 95 + 62 * i, { size: 32 }));
        const g = tree(s, MEANING_TREE, 660, 120);
        const res1 = tl(s, MEANING_L1, 200, 460, { size: 32 });
        const res2 = tl(s, MEANING_L2, 200, 508, { size: 32 });
        const lamNote = remind(s, '$\\lambda$ is the empty string, so $\\mathtt{0}\\lambda = \\mathtt{0}$ and $\\mathtt{1}\\lambda = \\mathtt{1}$', 480, 552, { anchor: [0.5, 0.5], align: 'center' });
        const starLines = STAR_LINES.map((t, i) => tl(s, t, i ? 110 : 60, 110 + 70 * i, { size: 32, color: i === STAR_LINES.length - 1 ? C.green : C.ink }));
        const closeNote = remind(s, 'Kleene closure: $A^{*} = A^0 \\cup A^1 \\cup A^2 \\cup \\cdots$, where $A^0 = \\{\\lambda\\}$ and $A^{n+1} = A^nA$', 60, 430, { width: 840 });
        return { rules, g, res1, res2, lamNote, starLines, closeNote };
      },
      steps: [
        {
          say: 'An expression $E${E} names a set of strings, its language $L(E)${L of E}. The base cases are fixed: the empty set, the set holding only the empty string, and a single one-symbol string.',
          do: (s, o) => s.stagger(o.rules.slice(0, 3).map((m) => () => m.write()), 500),
          hold: 2500,
        },
        {
          say: 'The rules reuse the operations on sets of strings: union of sets, concatenation of sets, and the Kleene closure for the star.',
          do: (s, o) => s.stagger(o.rules.slice(3).map((m) => () => m.write()), 600),
          hold: 2500,
        },
        {
          say: `Work bottom up on ${sp(tex(MEANING_TREE.sub.r), 'zero union one, then lambda union one')}. The left branch gives zero and one; the right branch gives the empty string and one.`,
          do: async (s, o) => {
            await o.g.build({ gap: 180 });
            await s.all(...['raa', 'rab', 'rba', 'rbb'].map((id) => o.g.note(id, texSet(MEANING_SETS[id]), { dir: [0, 1], size: 28, color: 'muted' })));
            await o.g.note('ra', texSet(MEANING_SETS.ra), { dir: [-1, -1], color: 'blue' });
            await o.g.note('rb', texSet(MEANING_SETS.rb), { dir: [1, -1], color: 'blue' });
          },
          hold: 3000,
        },
        {
          say: 'Now the root, a concatenation: glue every left string to every right string. Zero followed by lambda is just zero, so the language is zero, one, zero one, one one.',
          do: async (s, o) => {
            await o.g.highlightNodes('r', 'green');
            await o.res1.write();
            await o.res2.write({ duration: 1400 });
            await o.lamNote.fadeIn();
          },
          hold: 3000,
        },
        {
          say: `The star works the same way. ${sp(`L(${texOf(STAR_SRC)})`, 'L of zero one star')} is the union of the powers of the set holding zero one: lambda, zero one, zero one zero one, and on forever.`,
          do: async (s, o) => {
            await s.all(o.g.fadeOut(), o.lamNote.fadeOut(), o.res1.fadeOut(), o.res2.fadeOut(), ...o.rules.map((m) => m.fadeOut()));
            await s.stagger(o.starLines.map((m) => () => m.write()), 900);
            await o.closeNote.fadeIn();
          },
          hold: 3500,
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-meaning',
      kind: 'blanks',
      title: 'Compute the language',
      say: 'Your turn. Work from the leaves up, one rule at a time.',
      prompt: 'Use the rules for $L(E)$ ($\\lambda$: the empty string). Count the strings, decide whether $\\lambda$ is in, and count the strings of length 3.',
      lines: [
        [`\\text{number of strings in } L(${texOf(BL_FIN_SRC)}) =`, { id: 'n1', answer: { type: 'number', value: BL_FIN.length }, hint: 'The left factor has two strings and so does the right one.' }],
        [`\\lambda \\in L(${texOf(BL_NULL_SRC)})?`, { id: 'c1', chips: ['\\text{yes}', '\\text{no}'], answer: BL_NULL ? '\\text{yes}' : '\\text{no}' }],
        [`\\text{strings of length ${BL_LEN_N} in } L(${texOf(BL_LEN_SRC)}):`, { id: 'n2', answer: { type: 'number', value: BL_LEN.length }, hint: 'Build each string from the blocks 0 and 10.' }],
      ],
      solution: [
        `$$L(${texOf(BL_FIN_SRC)}) = L(${tex(BL_FIN_AST.a)})\\,L(${tex(BL_FIN_AST.b)}) = ${texSet(BL_FIN_A)}\\,${texSet(BL_FIN_B)}$$`,
        `Glue every left string to every right string: $$\\{${BL_FIN_A.flatMap((x) => BL_FIN_B.map((y) => glue(x, y))).join(',\\ ')}\\} = ${texSet(BL_FIN)}$$ so ${BL_FIN.length} strings.`,
        `$\\lambda \\in L(0^{*})$ and $\\lambda \\in L(1^{*})$, since each star may take zero copies. So $\\lambda\\lambda = \\lambda$ is in $L(${texOf(BL_NULL_SRC)})$.`,
        `Strings of length ${BL_LEN_N} made from the blocks $\\mathtt{0}$ and $\\mathtt{10}$, each cut into its blocks:`,
        BL_LEN.map((w) => `- $${tt(w)} = ${cutTex(BL_LEN_AST, w)}$`).join('\n'),
        `So ${BL_LEN.length} strings. (A string such as $\\mathtt{110}$ fails: every $\\mathtt{1}$ must be followed by a $\\mathtt{0}$.)`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'precedence',
      title: 'Which operator binds first',
      scene(s) {
        const rule = tc(s, '{}^{*} \\ \\text{first, then concatenation, then } \\cup', 480, 70, { size: 34 });
        const like = s.text('like $2 \\cdot 3^2 + 1$: powers, then products, then sums', { x: 480, y: 128, size: 30, color: C.muted, visible: false });
        const rows = PREC_PAIRS.flatMap((pair, k) =>
          pair.map((e, i) => [tc(s, e.tex, 165, 210 + 150 * k + 60 * i, { size: 36, color: i ? C.blue : C.ink }), tl(s, e.preview, 320, 210 + 150 * k + 60 * i, { size: 32 })]),
        );
        const reads = PREC_READ.map((t, k) => remind(s, `reads as $${t}$`, [735, 600][k], 210 + 150 * k)); // right of each row's preview
        const full = tc(s, PREC_CHAIN, 480, 525, { size: 34 });
        return { rule, like, rows, reads, full };
      },
      steps: [
        {
          say: 'Without parentheses, star binds tightest, then concatenation, then union, just as powers come before products and products before sums.',
          do: async (s, o) => {
            await o.rule.write();
            await o.like.fadeIn();
          },
          hold: 2000,
        },
        {
          say: `So ${sp(PREC_PAIRS[0][0].tex, 'zero one star')} stars only the one: a zero, then any number of ones. To repeat the pair, put it in parentheses; that version also contains lambda.`,
          do: async (s, o) => {
            await s.stagger(o.rows.slice(0, 2).map(([e, l]) => () => s.all(e.write(), l.write())), 900);
            await o.reads[0].fadeIn();
          },
          hold: 2500,
        },
        {
          say: `Concatenation beats union: ${sp(PREC_PAIRS[1][0].tex, 'zero union one zero')} is just the strings zero and one zero. Parenthesize the union and you get zero zero and one zero instead.`,
          do: async (s, o) => {
            await s.stagger(o.rows.slice(2).map(([e, l]) => () => s.all(e.write(), l.write())), 900);
            await o.reads[1].fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'In a longer expression, add parentheses from the strongest operator outward. The outermost parentheses can always be dropped.',
          do: (s, o) => o.full.write({ duration: 1400 }),
          hold: 3000,
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'regular',
      title: 'Regular languages',
      scene(s) {
        const card = s.defCard({ y: 115, width: 880, body: '$L \\subseteq \\Sigma^{*}$ is **regular** if $L = L(E)$ for some regular expression $E$.', visible: false });
        const b1 = tl(s, '\\varnothing = L(\\varnothing), \\quad \\{\\lambda\\} = L(\\lambda)', 50, 235, { size: 32 });
        const sigNote = remind(s, '$\\Sigma^{*}$: all strings over $\\Sigma$', 560, 235);
        const b2a = tl(s, `${texSet(FIN)} = ${FIN_PARTS.join(' \\cup ')}`, 50, 290, { size: 32 });
        const b2b = tl(s, `= L(${tex(FIN_AST.a)}) \\cup L(${tex(FIN_AST.b)}) = L(${texOf(FIN_SRC)})`, 90, 342, { size: 32 });
        const fin = note(s, 'every finite language is regular: one string at a time, then $\\cup$', 50, 392);
        const s1 = tl(s, `\\Sigma^{*} = L(${texOf(SIGMA_SRCS[0])})`, 50, 450, { size: 32, color: C.blue });
        const s2 = tl(s, `\\phantom{\\Sigma^{*}} = L(${texOf(SIGMA_SRCS[1])})`, 50, 505, { size: 32, color: C.blue });
        const split = tc(s, SIGMA_SPLIT_TEX, 700, 478, { size: 34 });
        const same = s.text('one language, two different expressions', { x: 480, y: 550, size: 30, color: C.green, visible: false });
        return { card, sigNote, b1, b2a, b2b, fin, s1, s2, split, same };
      },
      steps: [
        {
          say: 'A language is regular when some regular expression describes it. Being regular is a property of the set, not of any one formula for it.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.sigNote.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'The empty set and the set holding only lambda are regular, straight from the base cases. Any finite set is regular too: take the union of its strings.',
          do: async (s, o) => {
            await o.b1.write();
            await o.b2a.write();
            await o.b2b.write();
            await o.fin.fadeIn();
          },
          hold: 3000,
        },
        {
          say: 'All strings, $\\Sigma^{*}${sigma star}, has many expressions. Zero union one, starred, picks one symbol at a time. Zero star one star, all starred, also gives every string.',
          do: async (s, o) => {
            await o.s1.write();
            await o.s2.write();
          },
          hold: 2000,
        },
        {
          say: 'Why the second one? Every string cuts into blocks of zeros followed by ones: zero one one zero is the block zero one one, then the block zero. One language, two different expressions.',
          do: async (s, o) => {
            await o.split.write({ duration: 1400 });
            await o.same.fadeIn();
          },
          hold: 3000,
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'even-ones',
      title: 'An even number of 1s',
      scene(s) {
        const ex = tc(s, EVEN_TEX, 480, 70, { size: 44 });
        const words = s.text('leading $0$s, then blocks with exactly two $1$s each', { x: 480, y: 135, size: 30, color: C.muted, visible: false });
        const w = tc(s, `\\mathtt{${EVEN_YES}}`, 480, 215, { size: 40 });
        const g = evenGraph(s, 410);
        const yes = s.stamp('in', { x: 800, y: 300, color: 'green' });
        const no = s.stamp('out', { x: 800, y: 300, color: 'red' });
        return { ex, words, w, g, yes, no };
      },
      steps: [
        {
          say: `The classic example: bit strings with an even number of ones. One expression is ${sp(tex(EVEN), 'zero star, then the block one zero star one zero star, all starred')}.`,
          do: async (s, o) => {
            await o.ex.write();
            await s.all(o.ex.color('lead', C.blue), o.ex.color('blocks', C.green));
            await o.words.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'To decide whether a string belongs, cut it into the pieces the expression asks for. Zero zero one zero one one zero one: two leading zeros, then two blocks with two ones each. It fits, so it is in.',
          do: async (s, o) => {
            await o.w.write();
            await o.w.swap(EVEN_YES_TEX);
            await o.yes.slam();
          },
          hold: 2500,
        },
        {
          say: 'The parity machine agrees. It switches between even and odd on every one, and this string ends in even, the accepting state.',
          do: async (s, o) => {
            await o.g.build({ gap: 200 });
            await o.g.note('e', '\\text{even}', { dir: [0, 1] });
            await o.g.note('o', '\\text{odd}', { dir: [0, 1] });
            await o.g.walk(EVEN_YES_RUN, { color: 'green', gap: 80 });
          },
          hold: 2000,
        },
        {
          say: 'Now zero one one one. After the leading zero and the block one one, a single one is left with no partner, so no cut works. The machine ends in odd.',
          do: async (s, o) => {
            await s.all(o.yes.fadeOut(), o.g.clear());
            await o.w.swap(EVEN_NO_TEX);
            await o.g.walk(EVEN_NO_RUN, { color: 'red', gap: 80 });
            await o.no.slam();
          },
          hold: 2500,
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'try-read',
      kind: 'try',
      title: 'Say it in words',
      say: 'Your turn. Test a few short strings, including the empty one, before you choose.',
      prompt: `Over $\\{0, 1\\}$, which description matches $L(${READ_TEX})$ exactly?`,
      figure(s) {
        s.tex(READ_TEX, { x: 480, y: 300, size: 64 });
      },
      answer: { type: 'choice', value: READ_ANSWER },
      choices: READ_CHOICES.map((d) => ({
        id: d.id,
        label: d.label,
        why:
          d.witness === null
            ? 'Right: after the leading $1$s, every $0$ comes inside a block $011^{*}$, so a $1$ follows it at once; and any such string cuts into those blocks.'
            : `Try $${tt(d.witness)}$: it ${readVerdict(d.witness)} in $L(E)$, but this description ${d.pred(d.witness) ? 'includes' : 'excludes'} it.`,
      })),
      hint: 'Is $\\lambda$ in $L(E)$? Is $\\mathtt{10}$?',
      solution: [
        `$1^{*}$ gives any leading $1$s, and each block $011^{*}$ is a $0$ followed by at least one $1$. So every $0$ is immediately followed by a $1$. For example $$${tt(READ_CUT_WORD)} = ${READ_CUT}$$ (leading $1$s, then one block per $0$).`,
        'Conversely, a string with that property cuts into its leading $1$s, then one block starting at each $0$: that block is the $0$, the $1$ right after it, and any further $1$s before the next $0$.',
        `The other descriptions fail on short strings: ${READ_CHOICES.filter((d) => d.witness !== null).map((d) => `$${tt(d.witness)}$ against “${d.label}”`).join('; ')}. In particular $\\lambda$ is in $L(E)$ (both stars take zero copies), but $\\lambda$ does not end in $1$.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'writing',
      title: 'Writing an expression',
      scene(s) {
        const aim = s.text('Check both ways: everything it makes is in the set, and everything in the set can be made.', { x: 480, y: 70, size: 30, width: 860, visible: false });
        const rows = WRITE_ROWS.map((r, i) => [note(s, r.words, 50, 165 + 105 * i, { color: C.ink, size: 32, width: 380 }), tl(s, r.tex, 450, 165 + 105 * i, { size: 36, color: C.blue })]);
        const odd = note(s, 'one symbol, then pairs: lengths $1, 3, 5, \\dots$', 450, 480, { width: 460 });
        const check1 = remind(s, `$${tt(ONE1_WORD)} = ${ONE1_CUT}$: zeros, the one $1$, zeros`, 50, 312);
        return { aim, rows, odd, check1 };
      },
      steps: [
        {
          say: 'Writing goes the other way: start from a description and find an expression. Then check both directions: everything it makes is in the set, and everything in the set can be made.',
          do: (s, o) => o.aim.fadeIn(),
          hold: 2000,
        },
        {
          say: 'A finite set is easy: the union of its strings. For exactly one one: any zeros, a single one, then any zeros.',
          do: (s, o) => s.stagger(o.rows.slice(0, 2).map(([w, e]) => () => s.all(w.fadeIn(), e.write())), 1000),
          hold: 2500,
        },
        {
          say: `Check both ways for ${sp(WRITE_ROWS[1].tex, 'zero star one zero star')}. Everything it makes has exactly one one. And any string with exactly one one cuts into the zeros before it, the one, and the zeros after it.`,
          do: (s, o) => o.check1.fadeIn(),
          hold: 2500,
        },
        {
          say: 'Odd length: one symbol, then any number of pairs of symbols. That gives lengths one, three, five and so on, exactly the odd ones.',
          do: async (s, o) => {
            await s.all(o.rows[2][0].fadeIn(), o.rows[2][1].write());
            await o.odd.fadeIn();
          },
          hold: 2500,
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'lambda-trap',
      title: 'Is the empty string in?',
      scene(s) {
        const task1 = note(s, 'Ends in $1$ and has no $000$:', 50, 70, { color: C.ink, size: 32 });
        const wrong1 = tl(s, texOf(TRAP_IN.wrong), 120, 140, { size: 38 });
        const why1 = tl(s, '\\lambda \\in L, \\text{ but } \\lambda \\text{ does not end in } 1', 120, 205, { size: 32, color: C.red });
        const right1 = tl(s, texOf(TRAP_IN.right), 120, 275, { size: 38, color: C.green });
        const cut = note(s, `$${TRAP_CUT_TEX}$`, 470, 140, { color: C.ink });
        const plusNote = remind(s, '$A^{+} = AA^{*}$: one or more copies', 500, 275);
        const task2 = note(s, 'Even length:', 50, 370, { color: C.ink, size: 32 });
        const wrong2 = tl(s, texOf(TRAP_OUT.wrong), 120, 435, { size: 38 });
        const right2 = tl(s, texOf(TRAP_OUT.right), 540, 435, { size: 38, color: C.green });
        const why2 = tl(s, '\\lambda \\text{ has length } 0, \\text{ which is even}', 120, 510, { size: 32, color: C.red });
        return { task1, wrong1, why1, right1, cut, plusNote, task2, wrong2, right2, why2 };
      },
      steps: [
        {
          say: 'Strings that end in one and never have three zeros in a row. Cut after each one: every block is a one with at most two zeros before it. So try the star of one, zero one, and zero zero one.',
          do: async (s, o) => {
            await o.task1.fadeIn();
            await o.wrong1.write();
            await o.cut.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'Now check lambda. A star always contains the empty string, but lambda does not end in one. Use plus instead: at least one block.',
          do: async (s, o) => {
            await s.strike(o.wrong1, { color: 'red' });
            await o.why1.write();
            await o.right1.write();
            await o.plusNote.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'The mistake also runs the other way. For even length, pairs of symbols with a plus leave lambda out, yet its length zero is even.',
          do: async (s, o) => {
            await o.task2.fadeIn();
            await o.wrong2.write();
            await s.strike(o.wrong2, { color: 'red' });
            await o.why2.write();
          },
          hold: 2000,
        },
        {
          say: 'Here the star is right. Always ask: should lambda be in, and is it?',
          do: (s, o) => o.right2.write(),
          hold: 2500,
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-member',
      kind: 'workout',
      title: 'Which strings are in?',
      say: 'Grab paper. Read the expression in words first, then test the strings of that length.',
      ...memberWithCuts(MEMBER_FIXED),
      generate(rand) {
        return memberWithCuts(rand.pick(MEMBER_ITEMS));
      },
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-write',
      kind: 'workout',
      title: 'Write an expression',
      say: 'Now write one yourself. When you are done, check the empty string and a few short strings.',
      ...writeWithCheck(...WRITE_FIXED),
      generate(rand) {
        return writeWithCheck(...writeParams(rand));
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-regex',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the main ideas into your own words.',
      prompt: 'Explain how the language of a regular expression is found from its parts, why one language can have several expressions, and how you would check an expression you wrote for a described set, including the empty string.',
      points: [
        'An expression is built from $\\varnothing$, $\\lambda$ and single symbols with $\\cup$, concatenation and $^{*}$; $L(E)$ follows the build: union of sets, concatenation of sets, Kleene closure.',
        'Without parentheses, $^{*}$ applies first, then concatenation, then $\\cup$.',
        'A language is regular when some expression describes it; different expressions such as $(0 \\cup 1)^{*}$ and $(0^{*}1^{*})^{*}$ can describe the same language.',
        'A written expression must produce only strings with the property and must be able to produce every one of them.',
        'Check $\\lambda$ separately: a star always includes it, a plus may leave it out.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Expressions: $\\varnothing$, $\\lambda$, symbols, then $A \\cup B$, $AB$, $A^{*}$; $A^{+} = AA^{*}$.', 85),
          recapItem(s, '• $L(E)$: union, concatenation and Kleene closure of the parts.', 170),
          recapItem(s, '• Precedence: $^{*}$, then concatenation, then $\\cup$.', 255),
          recapItem(s, '• Regular: $L = L(E)$ for some $E$; one language, many expressions.', 340),
          recapItem(s, '• Writing one: check both directions, and check $\\lambda$.', 425),
          recapItem(s, 'Next: Kleene\'s theorem, expressions and automata describe the same languages.', 515, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Regular expressions are built from the empty set, lambda and single symbols, with union, concatenation and star; plus means one or more.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Their meaning follows the build, using the set operations on strings, and star binds tightest, then concatenation, then union.',
          do: (s, o) => s.stagger([1, 2].map((i) => () => o.items[i].fadeIn({ shift: [-16, 0] })), 500),
        },
        {
          say: 'A language is regular when some expression describes it, and the same language can have many expressions.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'When you write one, check both directions, and check the empty string on its own.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: Kleene\'s theorem, which says regular expressions and finite automata describe exactly the same languages.',
          do: (s, o) => o.items[5].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
