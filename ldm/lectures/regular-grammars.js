/**
 * Lecture 49 · Regular grammars (ldm/PLAN.md). CSE 2400 schedule: Dec 3.
 *
 * Beat design:
 *   recall           phrase-structure grammars G = (V, T, S, P); S → 0S1 | λ, a derivation, it generates 0ⁿ1ⁿ
 *   regular-def      the three allowed shapes A → a, A → aB, S → λ (S on no right side); shapes that fail; the theorem
 *   derive           a derivation of abab step by step: terminals read so far, then one nonterminal; L(G)
 *   try-shape        which productions may appear in a regular grammar (multi)
 *   grammar-to-nfa   one state per nonterminal plus a final s_F; A → aB, A → a and S → λ drawn one rule at a time
 *   paths            the derivation of abab is the path s_S, s_A, s_A, s_A, s_F; A ⇒* wB iff a path reads w
 *   wo-to-nfa        convert a grammar to an NFA and list the strings of length 3 it generates (generate)
 *   reenter          automaton → grammar needs a start that is never re-entered; the parity machine and its fix
 *   nfa-to-grammar   reading productions off the arrows: A_s → aA_t, A_s → a into final states, S → λ; derive 0110
 *   blanks-grammar   productions of a three-state machine (chips and a count)
 *   wo-to-grammar    count the productions of the grammar of a machine, fixing the start first if needed (generate)
 *   explain-theorem  both conversions, derivations as paths, why the start must not be re-entered
 *   recap            the ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';
import { edges, language, machine } from '../model/automata.js';
import { parse as parseRegex, tex as regexTex } from '../model/regex.js';
import {
  BL,
  derivation,
  derive,
  G1,
  G1_DERIVATION,
  G1_PATH,
  G1_REGEX,
  G1_SHORT,
  G1_WORD,
  G_BL,
  G_PAR,
  G_PAR_DERIVATION,
  G_PAR_WORD,
  grammarToNFA,
  hasIncoming,
  makeStartUnreentered,
  N1,
  nfaToGrammar,
  PAR,
  PAR_FIX,
  PAR_NAIVE,
  parseGrammar,
  pathOf,
  RECALL,
  RECALL_DERIVATION,
  shapeOK,
  texGrammar,
  texProduction,
  texRhs,
} from '../model/grammar.js';

// ---------------------------------------------------------------- data (pure)

const lam = (w) => (w === '' ? '\\lambda' : w);
const texSet = (xs) => (xs.length ? `\\{${xs.join(', ')}\\}` : '\\varnothing');
const derivTex = (forms, part = '') => forms.map((f, i) => (part ? `\\part{${part}${i}}{${lam(f)}}` : lam(f))).join(' \\Rightarrow ');

/** The grammar as TeX lines; the right side of production i is \part{<prefix><i>}. */
function texGrammarParts(G, prefix) {
  return G.nonterminals
    .filter((X) => G.productions.some((p) => p.lhs === X))
    .map((X) => {
      const alts = G.productions.map((p, i) => [p, i]).filter(([p]) => p.lhs === X);
      return `${X} \\to ${alts.map(([p, i]) => `\\part{${prefix}${i}}{${texRhs(p.rhs)}}`).join(' \\mid ')}`;
    });
}
const isNT = (c) => /^[A-Z]$/.test(c);
const prodIds = (G, prefix, pred) => G.productions.map((p, i) => [p, i]).filter(([p]) => pred(p)).map(([, i]) => `${prefix}${i}`);

/** An automaton's table: rows are states, cells are sets of states. */
function nfaTable(M) {
  const head = `f & ${M.alphabet.join(' & ')}`;
  const rows = M.states.map((s) => `${s} & ${M.alphabet.map((a) => texSet(M.delta[s][a])).join(' & ')}`);
  return `\\begin{array}{c|${'c'.repeat(M.alphabet.length)}} ${head} \\\\ \\hline ${rows.join(' \\\\ ')} \\end{array}`;
}
const aligned = (lines) => `$$\\begin{aligned} ${lines.map((l) => l.replace(' \\to ', ' &\\to ')).join(' \\\\ ')} \\end{aligned}$$`;

/** Arrow by arrow: each arrow u -x-> t of M and the productions it gives (start → S, other states capitalized). */
function arrowLines(M) {
  const N = (q) => (q === M.start ? 'S' : q.toUpperCase());
  const out = [];
  for (const q of M.states) {
    for (const a of M.alphabet) {
      for (const t of M.delta[q][a]) {
        const fin = M.finals.includes(t) ? `, and $${N(q)} \\to ${a}$ since $${t}$ is final` : '';
        out.push(`- $${q} \\xrightarrow{${a}} ${t}$: $${N(q)} \\to ${a}${N(t)}$${fin}`);
      }
    }
  }
  return out.join('\n');
}

// recall
const RECALL_LINES = texGrammar(RECALL);
// the derivation with the production used above each arrow
const RECALL_DER_TEX = RECALL_DERIVATION.forms
  .map((f, k) => (k === 0 ? lam(f) : `\\xRightarrow{\\col{muted}{${texProduction(RECALL_DERIVATION.used[k - 1])}}} ${lam(f)}`))
  .join(' ');

// regular-def: shapes that pass and fail (judged by the model)
const SHAPES_OK = [['A', 'b'], ['A', 'bB'], ['S', '']];
const SHAPES_BAD = [['A', 'ab'], ['A', 'Ba'], ['A', '']];
if (!SHAPES_OK.every(([l, r]) => shapeOK(l, r)) || SHAPES_BAD.some(([l, r]) => shapeOK(l, r))) throw new Error('regular-grammars: shape list is wrong');

// try-shape: each verdict comes from the model; the explanation must agree with it
const TRY_SHAPES = [
  { id: 'a', lhs: 'B', rhs: '1A', ok: true, why: 'Allowed: one terminal followed by one nonterminal, the shape $A \\to aB$.' },
  { id: 'b', lhs: 'A', rhs: '10B', ok: false, why: 'Not allowed: it writes two terminals in one step, and a regular production writes exactly one.' },
  { id: 'c', lhs: 'A', rhs: 'B1', ok: false, why: 'Not allowed: the nonterminal must come after the terminal, at the right end.' },
  { id: 'd', lhs: 'A', rhs: '1', ok: true, why: 'Allowed: a single terminal, the shape $A \\to a$, which ends a derivation.' },
];
if (TRY_SHAPES.some((c) => shapeOK(c.lhs, c.rhs) !== c.ok)) throw new Error('regular-grammars: try-shape verdicts');

// derive, grammar-to-nfa, paths: G1
const G1_TEX = texGrammarParts(G1, 'p');
const G1_STEPS = G1_DERIVATION.forms.map((f, k) => ({ form: lam(f), rule: k === 0 ? null : texProduction(G1_DERIVATION.used[k - 1]) }));
const G1_LAST = G1_DERIVATION.used.at(-1);
const G1_LANG = `L(G) = \\{${G1_SHORT.map(lam).join(', ')}, \\dots\\} = ${regexTex(parseRegex(G1_REGEX))}`;
// derivations of the short strings, shortest first
const G1_SHORT_DERIVS = G1_SHORT.map((w) => derivTex(derivation(G1, w).forms));
const N1_A_TO_F = edges(N1).filter(([a, b]) => b === 's_F' && a !== 's_F').map(([a, b]) => [a, b]);
const N1_EDGES = edges(N1).map(([a, b, l]) => [a, b, l, a === b ? { loop: 'up' } : {}]);
const N1_TO_NT = N1_EDGES.filter(([, b]) => b !== 's_F');
const N1_TO_F = N1_EDGES.filter(([, b]) => b === 's_F');
const G1_ARROW_PARTS = prodIds(G1, 'p', (p) => p.rhs.length === 2);
const G1_FINAL_PARTS = prodIds(G1, 'p', (p) => p.rhs.length === 1);
const G1_LAMBDA_PARTS = prodIds(G1, 'p', (p) => p.rhs === '');
const PATH_TEX = G1_PATH.map((q, i) => `\\part{q${i}}{${q}}`).reduce((acc, q, i) => (i === 0 ? q : `${acc} \\xrightarrow{${G1_WORD[i - 1]}} ${q}`), '');
const N1_POS = { s_S: [-260, 0], s_A: [0, 0], s_F: [260, 0] };

// reenter, nfa-to-grammar: parity
const PAR_POS = { e: [-150, 0], o: [150, 0] };
const PAR_EDGES = edges(PAR).map(([a, b, l]) => [a, b, l, a === b ? { loop: 'up' } : {}]);
const FIX_POS = { s: [-310, 0], e: [-20, 0], o: [290, 0] };
const FIX_EDGES = edges(PAR_FIX).map(([a, b, l]) => [a, b, l, a === b ? { loop: 'up' } : a === 's' && b === 'o' ? { bend: -150 } : {}]);
const NAIVE_TEX = texGrammarParts(PAR_NAIVE, 'n');
const NAIVE_BAD = prodIds(PAR_NAIVE, 'n', (p) => p.rhs.includes('S'));
const NAIVE_BAD_PROD = PAR_NAIVE.productions.find((p) => p.rhs.includes('S') && p.lhs !== 'S');
const INTO_E = edges(PAR).filter(([, b]) => b === 'e').map(([a, b]) => [a, b]);
const GP_TEX = texGrammarParts(G_PAR, 'g');
const GP_ARROW = prodIds(G_PAR, 'g', (p) => p.rhs.length === 2);
const GP_FINAL = prodIds(G_PAR, 'g', (p) => p.rhs.length === 1);
const GP_LAMBDA = prodIds(G_PAR, 'g', (p) => p.rhs === '');
const GP_STATE = Object.fromEntries(PAR_FIX.states.map((q) => [q === PAR_FIX.start ? 'S' : q.toUpperCase(), q]));
// the state behind each line of GP_TEX (same order as texGrammarParts)
const GP_LINE_STATE = G_PAR.nonterminals.filter((X) => G_PAR.productions.some((p) => p.lhs === X)).map((X) => GP_STATE[X]);
// the forms end in the nonterminals of the states passed; the last production Q → x is the final arrow into a final state
const GP_PATH = G_PAR_DERIVATION.forms.slice(0, -1).map((f) => GP_STATE[f.at(-1)]);
const GP_WALK = [...GP_PATH, PAR_FIX.delta[GP_PATH.at(-1)][G_PAR_WORD.at(-1)].find((t) => PAR_FIX.finals.includes(t))];
const GP_COUNT = G_PAR.productions.length;
if (GP_WALK.length !== G_PAR_WORD.length + 1 || !PAR_FIX.finals.includes(GP_WALK.at(-1))) throw new Error('regular-grammars: parity walk');

// blanks-grammar
const BL_PROD = (lhs, rhs) => {
  const p = G_BL.productions.find((x) => x.lhs === lhs && x.rhs === rhs);
  if (!p) throw new Error(`regular-grammars: missing ${lhs} → ${rhs}`);
  return texProduction(p);
};
const BL_START = BL_PROD('S', 'aQ');
const BL_TO_FINAL = BL_PROD('Q', 'a');
const BL_COUNT = G_BL.productions.length;
const BL_LAMBDA = G_BL.productions.some((p) => p.rhs === '') ? '\\text{yes}' : '\\text{no}';
const BL_ARROWS = BL.states.reduce((k, q) => k + BL.alphabet.reduce((j, a) => j + BL.delta[q][a].length, 0), 0);
const BL_INTO_FINAL = BL.states.reduce((k, q) => k + BL.alphabet.reduce((j, a) => j + BL.delta[q][a].filter((t) => BL.finals.includes(t)).length, 0), 0);
if (BL_ARROWS + BL_INTO_FINAL !== BL_COUNT) throw new Error('regular-grammars: blanks count');
const BL_EDGES = edges(BL).map(([a, b, l]) => [a, b, l, a === b ? { loop: 'up' } : {}]);

// wo-to-nfa: a grammar → its NFA → the strings of length 3
function toNfaItem({ text }) {
  const G = parseGrammar(text, { terminals: ['a', 'b'] });
  const N = grammarToNFA(G);
  const w3 = derive(G, 3).filter((w) => w.length === 3);
  const viaNfa = language(N, 3).filter((w) => w.length === 3);
  if (w3.join() !== viaNfa.join()) throw new Error('regular-grammars: NFA and grammar disagree');
  const lamS = G.productions.some((p) => p.rhs === '');
  const F = N.states.at(-1);
  const prodArrows = G.productions
    .map((p) => (p.rhs === '' ? `- $${texProduction(p)}$: $s_${p.lhs}$ is final` : `- $${texProduction(p)}$: $s_${p.lhs} \\xrightarrow{${p.rhs[0]}} ${p.rhs.length === 2 ? `s_${p.rhs[1]}` : F}$`))
    .join('\n');
  const paths = w3
    .map((w) => {
      const d = derivation(G, w);
      return `- $${w}$: $${derivTex(d.forms)}$, the path $${pathOf(G, d.forms).join(' \\to ')}$`;
    })
    .join('\n');
  return {
    prompt: `A regular grammar has start symbol $S$, terminals $\\{a, b\\}$ and these productions:${aligned(texGrammar(G))}Convert it to an NFA, with one state per nonterminal and an extra final state $s_F$. Then list **every** string of length exactly $3$ that the grammar generates, separated by commas.`,
    answer: { type: 'set', value: w3 },
    hints: [
      `The NFA has states $${N.states.join(', ')}$. Each $A \\to xB$ is an arrow from $s_A$ to $s_B$ labelled $x$, and each $A \\to x$ is an arrow from $s_A$ to $s_F$.`,
      'A string of length $3$ is generated exactly when three arrows, read from $s_S$, spell it and end in a final state. Try each first symbol in turn.',
    ],
    solution: [
      'One state per nonterminal plus the final state, and one arrow per production:',
      prodArrows,
      `As a table, with start $s_S$ and final states $${texSet(N.finals)}$${lamS ? ' ($s_S$ is final because of $S \\to \\lambda$)' : ''}:$$${nfaTable(N)}$$`,
      'The paths of three arrows from $s_S$ that end in a final state, each with its derivation:',
      paths,
      `So the answer is $${texSet(w3)}$.`,
    ],
  };
}
const NFA_FIXED = { text: 'S → aA | bB\nA → aB | bA | a\nB → bB | a' };
const NT_SHAPES = ['aA', 'aB', 'bA', 'bB', 'a', 'b'];
function randomGrammarText(rand) {
  for (let tries = 0; tries < 300; tries++) {
    const S = rand.shuffle(['aA', 'aB', 'bA', 'bB']).slice(0, rand.int(1, 2));
    if (rand.int(0, 2) === 0) S.push('λ');
    const A = rand.shuffle(NT_SHAPES).slice(0, rand.int(2, 3));
    const B = rand.shuffle(NT_SHAPES).slice(0, rand.int(2, 3));
    const text = `S → ${S.join(' | ')}\nA → ${A.join(' | ')}\nB → ${B.join(' | ')}`;
    const G = parseGrammar(text, { terminals: ['a', 'b'] });
    const n = derive(G, 3).filter((w) => w.length === 3).length;
    const usesBoth = ['A', 'B'].every((X) => G.productions.some((p) => p.rhs.includes(X)));
    if (usesBoth && n >= 2 && n <= 5) return text;
  }
  return NFA_FIXED.text;
}

// wo-to-grammar: an automaton → (fix the start) → a grammar; count the productions
function toGrammarItem({ M }) {
  const fix = hasIncoming(M, M.start);
  const M2 = makeStartUnreentered(M, 's');
  const G = nfaToGrammar(M2);
  const n = G.productions.length;
  if (derive(G, 6).join() !== language(M, 6).join()) throw new Error('regular-grammars: grammar and machine disagree');
  const into = M.states.filter((q) => M.delta[q][M.alphabet[0]].includes(M.start) || M.delta[q][M.alphabet[1]].includes(M.start));
  const arrows = M2.states.reduce((k, q) => k + M2.alphabet.reduce((j, a) => j + M2.delta[q][a].length, 0), 0);
  const toFinal = G.productions.filter((p) => p.rhs.length === 1).length;
  const arrowsToFinal = M2.states.reduce((k, q) => k + M2.alphabet.reduce((j, a) => j + M2.delta[q][a].filter((t) => M2.finals.includes(t)).length, 0), 0);
  const lamS = G.productions.some((p) => p.rhs === '');
  if (arrows + toFinal + (lamS ? 1 : 0) !== n) throw new Error('regular-grammars: production count');
  return {
    prompt: `An automaton over $\\{0, 1\\}$ has start state $${M.start}$, final states $${texSet(M.finals)}$ and this transition table (each cell is the set of next states):$$${nfaTable(M)}$$Convert it to a regular grammar with the construction from the lecture, first making sure the start state is never re-entered. How many productions does the grammar have? (Each alternative after $\\to$ counts as one production.)`,
    answer: { type: 'number', value: n },
    hints: [
      fix
        ? `The start state $${M.start}$ is re-entered (from $${into.join(', ')}$), so first add a new start state $s$ that copies the moves of $${M.start}$${M.finals.includes(M.start) ? ' and is final, since $' + M.start + '$ is' : ''}.`
        : `No arrow enters $${M.start}$, so it can be used as it is: its nonterminal is $S$.`,
      'Each arrow $u \\xrightarrow{x} t$ gives $U \\to xT$, and also $U \\to x$ when $t$ is final. Add $S \\to \\lambda$ exactly when the start state is final.',
    ],
    solution: [
      fix
        ? `Arrows enter $${M.start}$, so add a new start $s$ with the same moves as $${M.start}$${M.finals.includes(M.start) ? ', final like $' + M.start + '$' : ''}. The old $${M.start}$ stays as an ordinary state with nonterminal $${M.start.toUpperCase()}$; $s$ gets $S$.`
        : `Nothing enters $${M.start}$, so $${M.start}$ gets the nonterminal $S$ and the other states their capital letters.`,
      `Arrow by arrow:\n\n${arrowLines(M2)}`,
      `That is ${arrows} productions of the form $U \\to xT$, one per arrow. ${arrowsToFinal} arrows enter a final state, giving ${toFinal} production${toFinal === 1 ? '' : 's'} $U \\to x$${arrowsToFinal !== toFinal ? ' (two arrows from the same state on the same symbol into final states give the same $U \\to x$, counted once)' : ''}. ${lamS ? 'The start is final, so add $S \\to \\lambda$.' : 'The start is not final, so there is no $S \\to \\lambda$.'}`,
      `The grammar:${aligned(texGrammar(G))}That is $${arrows} + ${toFinal}${lamS ? ' + 1' : ''} = ${n}$ productions.`,
    ],
  };
}
const GR_FIXED = {
  M: machine({ states: ['p', 'q', 'r'], alphabet: ['0', '1'], start: 'p', finals: ['p', 'r'], delta: { p: { 0: 'q', 1: 'p' }, q: { 0: 'r', 1: 'q' }, r: { 1: 'r' } } }),
};
function randomMachine(rand) {
  const S = ['p', 'q', 'r'];
  for (let tries = 0; tries < 300; tries++) {
    const delta = Object.fromEntries(S.map((q) => [q, Object.fromEntries(['0', '1'].map((a) => [a, rand.shuffle(S).slice(0, rand.pick([0, 1, 1, 1, 2]))]))]));
    const finals = S.filter(() => rand.int(0, 2) === 0);
    if (!finals.length) continue;
    const M = machine({ states: S, alphabet: ['0', '1'], start: 'p', finals, delta });
    const G = nfaToGrammar(makeStartUnreentered(M, 's'));
    const n = G.productions.length;
    if (n >= 5 && n <= 12 && language(M, 4).length >= 2) return { M };
  }
  return GR_FIXED;
}

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const colorParts = (s, t, ids, color) => s.all(...ids.map((id) => t.color(id, color)));

const n1Graph = (s, y, withEdges, visible) =>
  s.graph({ x: 480, y, nodes: N1_POS, edges: withEdges ? N1_EDGES : [], directed: true, nodeR: 34, start: 's_S', accept: withEdges ? N1.finals : ['s_F'], visible });
const parGraph = (s, visible) => s.graph({ x: 480, y: 190, nodes: PAR_POS, edges: PAR_EDGES, directed: true, nodeR: 34, start: 'e', accept: PAR.finals, visible });
const fixGraph = (s, y, visible) => s.graph({ x: 480, y, nodes: FIX_POS, edges: FIX_EDGES, directed: true, nodeR: 34, start: 's', accept: PAR_FIX.finals, visible });

// ---------------------------------------------------------------- lecture

export default {
  id: 'regular-grammars',
  title: 'Regular grammars',
  goals: [
    'Recall phrase-structure grammars and derivations, and recognize the three shapes of a regular production',
    'Derive strings from a regular grammar step by step and read each step as one move of an automaton',
    'Convert a regular grammar into an NFA, and an automaton into a regular grammar',
    'Explain why a set is generated by a regular grammar exactly when it is regular',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'recall',
      title: 'Grammars, briefly',
      scene(s) {
        const card = s.defCard({
          y: 140,
          width: 880,
          body: 'A **phrase-structure grammar** $G = (V, T, S, P)$: vocabulary $V$, terminals $T \\subseteq V$, **nonterminals** $V - T$, start symbol $S \\in V - T$, productions $P$.',
          visible: false,
        });
        const prods = tc(s, RECALL_LINES[0], 480, 290, { size: 40 });
        const lamNote = note(s, '$\\lambda$: the empty string', 640, 290, { size: 28 });
        const der = tc(s, RECALL_DER_TEX, 480, 372, { size: 38, color: C.blue });
        const lang = tc(s, 'L(G) = \\{0^n 1^n : n \\ge 0\\}', 480, 445, { size: 36 });
        const langNote = s.text('$L(G)$: every string of terminals that $S$ derives', { x: 480, y: 495, size: 28, color: C.muted, visible: false });
        const end = s.text('No finite automaton accepts this set.', { x: 480, y: 542, size: 30, color: C.muted, visible: false });
        return { card, prods, lamNote, der, lang, langNote, end };
      },
      steps: [
        {
          say: 'A grammar describes a language by rewriting. It has a vocabulary, a set of terminals, which are the symbols that end up in strings, a start symbol $S${S}, and a set of productions.',
          do: (s, o) => o.card.reveal(),
          hold: 3000,
        },
        {
          say: 'This grammar has two productions: $S${S} may become $0S1${zero S one}, or the empty string, lambda, which some write as epsilon.',
          do: async (s, o) => {
            await o.prods.write();
            await o.lamNote.fadeIn();
          },
        },
        {
          say: 'A derivation starts at $S${S} and applies one production per step, written with a double arrow, until only terminals remain. Here $S \\to 0S1${S goes to zero S one} twice, then $S \\to \\lambda${S goes to lambda}, gives $0011${zero zero one one}.',
          do: (s, o) => o.der.write({ duration: 2400 }),
          hold: 2500,
        },
        {
          say: 'The strings it generates are $n${n} zeros followed by $n${n} ones. No finite automaton accepts that set, so general grammars can do more. Today we restrict the productions until grammars match automata exactly.',
          do: async (s, o) => {
            await o.lang.write();
            await o.langNote.fadeIn();
            await o.end.fadeIn();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'regular-def',
      title: 'Regular grammars',
      scene(s) {
        const card = s.defCard({
          y: 150,
          width: 860,
          body: '$G = (V, T, S, P)$ is **regular** if every production is $A \\to a$, $A \\to aB$ or $S \\to \\lambda$ (with $a \\in T$), and with $S \\to \\lambda$, $S$ is on no right side.',
          visible: false,
        });
        const okH = s.text('allowed', { x: 300, y: 300, size: 30, color: C.green, visible: false });
        const badH = s.text('not allowed', { x: 660, y: 300, size: 30, color: C.red, visible: false });
        const ok = SHAPES_OK.map(([l, r], i) => tc(s, texProduction({ lhs: l, rhs: r }), 300, 355 + 58 * i, { color: C.green }));
        const bad = SHAPES_BAD.map(([l, r], i) => tc(s, texProduction({ lhs: l, rhs: r }), 660, 355 + 58 * i, { color: C.red }));
        const thm = s.defCard({
          y: 410,
          width: 820,
          kind: 'theorem',
          body: 'A set of strings is generated by a regular grammar **if and only if** it is regular, that is, accepted by some finite automaton.',
          visible: false,
        });
        const legend = s.text('$A, B$: nonterminals · $a$: a terminal · $\\lambda$: the empty string', { x: 480, y: 545, size: 28, color: C.muted, visible: false });
        return { card, okH, badH, ok, bad, thm, legend };
      },
      steps: [
        {
          say: 'A regular grammar allows only three shapes: $A \\to a${A goes to a}, $A \\to aB${A goes to a B}, and $S \\to \\lambda${S goes to lambda}. If the start symbol can vanish, it may not appear on any right side.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.legend.fadeIn();
          },
          hold: 3000,
        },
        {
          say: 'So each step writes exactly one terminal, followed by at most one nonterminal. Two terminals at once, a nonterminal in front, or a nonterminal other than $S${S} vanishing are all ruled out.',
          do: async (s, o) => {
            await s.all(o.okH.fadeIn(), o.badH.fadeIn());
            await s.stagger([...o.ok, ...o.bad].map((m) => () => m.write({ duration: 600 })), 250);
          },
          hold: 2500,
        },
        {
          say: 'Why these shapes? Because then grammars and automata describe exactly the same sets: a set is generated by a regular grammar if and only if it is regular.',
          do: async (s, o) => {
            await s.all(o.okH.fadeOut(), o.badH.fadeOut(), ...o.ok.map((m) => m.fadeOut()), ...o.bad.map((m) => m.fadeOut()));
            await o.thm.reveal();
          },
          hold: 2500,
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'derive',
      title: 'Derivations, one symbol at a time',
      scene(s) {
        const gr = G1_TEX.map((l, i) => tl(s, l.replace(/\\part\{p\d+\}/g, ''), 70, 110 + 58 * i, { size: 36 }));
        const forms = G1_STEPS.map((st, k) => tl(s, k === 0 ? st.form : `\\Rightarrow ${st.form}`, k === 0 ? 520 : 482, 100 + 60 * k, { size: 36 }));
        const rules = G1_STEPS.map((st, k) => (st.rule ? tl(s, `(${st.rule})`, 725, 100 + 60 * k, { size: 30, color: C.muted }) : null)).filter(Boolean);
        const shorts = G1_SHORT_DERIVS.map((t, i) => tl(s, t, 70, 245 + 46 * i, { size: 30, color: C.blue }));
        const obs = s.text('Every form is the terminals so far, then one nonterminal. The last step ends with $' + texProduction(G1_LAST) + '$.', { x: 480, y: 455, size: 30, width: 840, visible: false });
        const lang = tc(s, G1_LANG, 480, 535, { size: 34, color: C.green });
        return { gr, forms, rules, shorts, obs, lang };
      },
      steps: [
        {
          say: 'Here is a regular grammar with two nonterminals. $S${S} becomes $aA${a A} or lambda, and $A${A} becomes $aA${a A}, $bA${b A}, or just $b${b}.',
          do: (s, o) => s.stagger(o.gr.map((m) => () => m.write()), 500),
        },
        {
          say: 'Derive $abab${a b a b}. Start with $S${S}, apply $S \\to aA${S goes to a A}, then $A \\to bA${A goes to b A}, then $A \\to aA${A goes to a A}, and finish with $A \\to b${A goes to b}.',
          do: async (s, o) => {
            await o.forms[0].write({ duration: 400 });
            for (let k = 1; k < o.forms.length; k++) await s.all(o.forms[k].write({ duration: 600 }), o.rules[k - 1].fadeIn());
          },
          hold: 2500,
        },
        {
          say: 'Look at the shape of every line: the terminals written so far, then exactly one nonterminal at the end. Only the last step drops the nonterminal.',
          do: (s, o) => o.obs.fadeIn(),
        },
        {
          say: 'Which short strings come out? $S \\to \\lambda${S goes to lambda} gives lambda at once. Every other derivation starts with $S \\to aA${S goes to a A} and must end with $A \\to b${A goes to b}.',
          do: (s, o) => s.stagger(o.shorts.map((m) => () => m.write({ duration: 700 })), 900),
          hold: 2500,
        },
        {
          say: 'The short strings it generates are lambda, $ab${a b}, $aab${a a b} and $abb${a b b}. In general: the empty string, or an $a${a}, anything, and a final $b${b}.',
          do: (s, o) => o.lang.write({ duration: 1400 }),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-shape',
      kind: 'try',
      title: 'Which shapes are allowed?',
      say: 'Your turn. Check each production against the three allowed shapes.',
      prompt: 'A grammar has start symbol $S$, nonterminals $S, A, B$ and terminals $0, 1$. Which of these productions may appear in it if the grammar is to be **regular**? Select all that apply.',
      answer: { type: 'multi', value: TRY_SHAPES.filter((c) => c.ok).map((c) => c.id) },
      choices: TRY_SHAPES.map((c) => ({ id: c.id, label: `$${texProduction(c)}$`, why: c.why })),
      hint: 'Every right side must be one terminal, or one terminal followed by one nonterminal; only $S$ may go to $\\lambda$.',
      solution: [
        'The three allowed shapes: one terminal ($A \\to a$), one terminal then one nonterminal ($A \\to aB$), or $S \\to \\lambda$.',
        '$B \\to 1A$ has the shape $A \\to aB$, and $A \\to 1$ has the shape $A \\to a$: both are allowed.',
        '$A \\to 10B$ writes two terminals in one step, and $A \\to B1$ puts the nonterminal first. Neither fits a regular grammar.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'grammar-to-nfa',
      title: 'From grammar to automaton',
      scene(s) {
        const gr = tc(s, G1_TEX.join(' \\qquad '), 480, 62, { size: 36 });
        const g = n1Graph(s, 270, false, false);
        const rules = [
          note(s, 'From $A \\to aB$: an arrow from $s_A$ to $s_B$ labelled $a$.', 90, 430, { color: C.blue }),
          note(s, 'From $A \\to a$: an arrow from $s_A$ to the final state $s_F$.', 90, 482, { color: C.green }),
          note(s, 'From $S \\to \\lambda$: the start state $s_S$ is final too.', 90, 534, { color: C.yellow }),
        ];
        const nfaNote = s.text('NFA: a state may have several arrows on one symbol, or none.', { x: 480, y: 365, size: 28, color: C.muted, visible: false });
        return { gr, g, rules, nfaNote };
      },
      steps: [
        {
          say: 'Turn the grammar into an automaton. Make one state for each nonterminal, $s_S${s sub S} and $s_A${s sub A}, plus one extra state $s_F${s sub F}, which is final. The start state belongs to $S${S}.',
          do: async (s, o) => {
            await o.gr.write();
            await o.g.build({ gap: 250 });
          },
        },
        {
          say: 'A production $A \\to aB${A goes to a B} becomes an arrow from $s_A${s sub A} to $s_B${s sub B} labelled $a${a}. So $S \\to aA${S goes to a A} is an arrow to $s_A${s sub A}, and $A \\to aA${A goes to a A} and $A \\to bA${A goes to b A} are loops.',
          do: async (s, o) => {
            await s.all(colorParts(s, o.gr, G1_ARROW_PARTS, C.blue), o.rules[0].fadeIn());
            for (const [a, b, label, opts] of N1_TO_NT) await o.g.addEdge(a, b, { label, ...opts, color: 'blue' });
          },
        },
        {
          say: 'A production $A \\to b${A goes to b} ends a derivation, so it becomes an arrow on $b${b} into the final state $s_F${s sub F}. Now $s_A${s sub A} has two arrows on $b${b}: this is an NFA.',
          do: async (s, o) => {
            await s.all(colorParts(s, o.gr, G1_FINAL_PARTS, C.green), o.rules[1].fadeIn());
            for (const [a, b, label, opts] of N1_TO_F) await o.g.addEdge(a, b, { label, ...opts, color: 'green' });
            await o.nfaNote.fadeIn();
          },
        },
        {
          say: 'Last, $S \\to \\lambda${S goes to lambda} means the empty string is in the language, so the start state is made final as well.',
          do: async (s, o) => {
            await s.all(colorParts(s, o.gr, G1_LAMBDA_PARTS, C.yellow), o.rules[2].fadeIn());
            await s.all(o.g.setAccept('s_S', true), o.g.highlightNodes('s_S', 'yellow'));
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'paths',
      title: 'Derivations are paths',
      scene(s) {
        const g = n1Graph(s, 185, true, true);
        const der = tc(s, derivTex(G1_DERIVATION.forms, 'f'), 480, 345, { size: 36 });
        const path = tc(s, PATH_TEX, 480, 415, { size: 34, color: C.blue });
        const inv = tc(s, 'A \\Rightarrow^{*} wB \\iff \\text{a path from } s_A \\text{ to } s_B \\text{ reads } w', 480, 475, { size: 32, color: C.green });
        const star = note(s, '$\\Rightarrow^{*}$: in zero or more steps', 50, 50, { size: 28 });
        const proof = [
          '\\text{length } 0\\text{: } A \\Rightarrow^{*} A \\text{, the empty path at } s_A',
          '\\text{length } n + 1\\text{: } A \\Rightarrow^{*} vC \\Rightarrow vxB \\text{ by } C \\to xB',
          '\\text{hypothesis: } A \\Rightarrow^{*} vC \\iff \\text{a path } s_A \\text{ to } s_C \\text{ reads } v',
          'C \\to xB \\text{ is the arrow } s_C \\xrightarrow{x} s_B \\text{: it reads } vx',
        ].map((t, i) => tc(s, t, 480, 390 + 48 * i, { size: 30, color: i === 2 ? C.muted : C.ink }));
        const end = s.text('So the NFA accepts exactly $L(G)$.', { x: 480, y: 420, size: 30, width: 840, color: C.muted, visible: false });
        return { g, der, path, inv, star, proof, end };
      },
      steps: [
        {
          say: 'Put the derivation of $abab${a b a b} next to the NFA. Each step writes one terminal and changes the nonterminal, and the NFA reads that terminal and moves to the matching state.',
          do: async (s, o) => {
            await o.der.write({ duration: 1200 });
            await o.path.write({ duration: 1200 });
            await o.g.walk(G1_PATH, { color: 'blue', gap: 120 });
          },
          hold: 2500,
        },
        {
          say: 'In general, $A${A} derives $w${w} followed by $B${B} exactly when some path from $s_A${s sub A} to $s_B${s sub B} reads $w${w}. That follows by induction on the length of $w${w}, one production per arrow.',
          do: async (s, o) => {
            await o.inv.write({ duration: 1400 });
            await o.star.fadeIn();
          },
        },
        {
          say: 'The induction: with no symbols, $A${A} derives itself and the empty path stays at $s_A${s sub A}. For one more symbol, the derivation first reaches $vC${v C}, which by the hypothesis is a path reading $v${v}, and then uses $C \\to xB${C goes to x B}, exactly the arrow from $s_C${s sub C} to $s_B${s sub B} labelled $x${x}.',
          do: async (s, o) => {
            await s.all(o.der.fadeOut(), o.path.fadeOut(), o.inv.shift(0, -145));
            await s.stagger(o.proof.map((m) => () => m.write({ duration: 1000 })), 1400);
          },
          hold: 3000,
        },
        {
          say: 'A derivation ends with a production like $A \\to b${A goes to b}, which is an arrow into $s_F${s sub F}, and the empty string comes from the final start state. So every regular grammar generates a regular set.',
          do: async (s, o) => {
            await s.all(...o.proof.map((m) => m.fadeOut()), o.g.clear());
            await s.all(o.g.highlightEdges(N1_A_TO_F, 'green'), o.g.highlightNodes(['s_S', 's_F'], 'green'));
            await o.end.fadeIn();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-to-nfa',
      kind: 'workout',
      title: 'Grammar to NFA',
      say: 'Grab paper. Draw the NFA first, then read the strings off its paths.',
      ...toNfaItem(NFA_FIXED),
      generate(rand) {
        return toNfaItem({ text: randomGrammarText(rand) });
      },
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'reenter',
      title: 'The start state must not be re-entered',
      scene(s) {
        const g = parGraph(s, false);
        const naive = NAIVE_TEX.map((l, i) => tc(s, l, 480, 360 + 58 * i, { size: 36 }));
        const rule = s.text('arrow $q \\xrightarrow{x} t$: $Q \\to xT$, plus $Q \\to x$ if $t$ is final', { x: 480, y: 295, size: 28, color: C.muted, visible: false });
        const why = s.text(`$S$ appears on a right side, in $${texProduction(NAIVE_BAD_PROD)}$, while $S \\to \\lambda$ is a production: not regular.`, { x: 480, y: 500, size: 30, width: 840, color: C.red, visible: false });
        const g2 = fixGraph(s, 210, false);
        const fix = s.text('New start $s$: the same moves as $e$, final because $e$ is final, and no arrow enters it.', { x: 480, y: 420, size: 30, width: 840, visible: false });
        const same = s.text('Every run is unchanged after its first step, so the language is the same.', { x: 480, y: 500, size: 30, width: 840, color: C.muted, visible: false });
        return { g, naive, rule, why, g2, fix, same };
      },
      steps: [
        {
          say: 'Now the other direction, from automaton to grammar. Take the machine for strings with an even number of ones. Its start state $e${e} is entered again by arrows, its own loop and the arrow from $o${o}.',
          do: async (s, o) => {
            await o.g.build({ gap: 250 });
            await o.g.highlightEdges(INTO_E, 'red');
          },
        },
        {
          say: 'Translate it directly, with $S${S} for $e${e}, and $S${S} lands on a right side. Since $e${e} is final we also need $S \\to \\lambda${S goes to lambda}, and that combination is not allowed in a regular grammar.',
          do: async (s, o) => {
            await o.rule.fadeIn();
            await s.stagger(o.naive.map((m) => () => m.write()), 400);
            await s.all(...o.naive.map((m) => colorParts(s, m, NAIVE_BAD, C.red)), o.why.fadeIn());
          },
          hold: 2500,
        },
        {
          say: 'The fix: add a new start state $s${s} with copies of the arrows leaving $e${e}, final because $e${e} is. Nothing enters $s${s}, and after the first step every run is the same as before.',
          do: async (s, o) => {
            await s.all(o.g.fadeOut(), o.rule.fadeOut(), o.why.fadeOut(), ...o.naive.map((m) => m.fadeOut()));
            await o.g2.build({ gap: 250 });
            await o.g2.highlightNodes('s', 'yellow');
            await o.fix.fadeIn();
            await o.same.fadeIn();
          },
          hold: 3000,
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'nfa-to-grammar',
      title: 'From automaton to grammar',
      scene(s) {
        const g = fixGraph(s, 175, true);
        const gr = GP_TEX.map((l, i) => tc(s, l, 480, 370 + 55 * i, { size: 34 }));
        const der = tc(s, derivTex(G_PAR_DERIVATION.forms), 480, 545, { size: 32, color: C.blue });
        return { g, gr, der };
      },
      steps: [
        {
          say: 'Give each state a nonterminal: $S${S} for the new start, $E${E} and $O${O} for the others. Each arrow from state $q${q} to state $t${t} on symbol $x${x} gives the production $Q \\to xT${Q goes to x T}.',
          do: async (s, o) => {
            await s.stagger(o.gr.map((m) => () => m.write()), 400);
            // state by state: its arrows light up with the productions they give
            for (let i = 0; i < o.gr.length; i++) {
              await s.all(colorParts(s, o.gr[i], GP_ARROW, C.blue), o.g.highlightEdges((a) => a === GP_LINE_STATE[i], 'blue'));
              await s.wait(500);
            }
          },
          hold: 2500,
        },
        {
          say: 'When the arrow enters a final state, the string may stop there, so also add $Q \\to x${Q goes to x}. Here $s${s} and $e${e} are final, so every arrow into them adds one.',
          do: async (s, o) => {
            await s.all(...o.gr.map((m) => colorParts(s, m, GP_FINAL, C.green)), o.g.highlightNodes(['s', 'e'], 'green'));
          },
        },
        {
          say: 'The start state is final, so the empty string is accepted: add $S \\to \\lambda${S goes to lambda}. That makes ' + GP_COUNT + ' productions, and $S${S} appears on no right side.',
          do: (s, o) => s.all(...o.gr.map((m) => colorParts(s, m, GP_LAMBDA, C.yellow))),
        },
        {
          say: 'Check with $0110${zero one one zero}. The derivation uses one production per arrow of the path, and the last step, $E \\to 0${E goes to zero}, stands for the final arrow into $e${e}.',
          do: async (s, o) => {
            await o.g.clear();
            await s.all(o.der.write({ duration: 1400 }), o.g.walk(GP_WALK, { color: 'yellow', gap: 120 }));
          },
          hold: 3000,
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'blanks-grammar',
      kind: 'blanks',
      title: 'Read off the productions',
      say: 'Your turn. Go arrow by arrow, and watch which arrows enter the final state.',
      prompt: 'Convert this automaton over $\\{a, b\\}$ to a regular grammar. Its start state $p$ is never re-entered, so $p$ gets the nonterminal $S$, while $q$ and $r$ get $Q$ and $R$.',
      figure(s) {
        s.graph({ x: 480, y: 360, nodes: { p: [-320, 0], q: [0, 0], r: [320, 0] }, edges: BL_EDGES, directed: true, nodeR: 50, size: 54, edgeSize: 52, start: 'p', accept: BL.finals });
      },
      lines: [
        ['\\text{the arrow } p \\xrightarrow{a} q \\text{ gives}', { id: 'b1', chips: [BL_START, 'P \\to aQ', 'S \\to a'], answer: BL_START }],
        ['\\text{the arrow } q \\xrightarrow{a} r \\text{ gives } Q \\to aR \\text{ and}', { id: 'b2', chips: ['R \\to a', BL_TO_FINAL, 'Q \\to \\lambda'], answer: BL_TO_FINAL }],
        ['\\text{number of productions}', { id: 'b3', answer: { type: 'number', value: BL_COUNT }, hint: 'Count the arrows, then add one for each arrow into the final state.' }],
        ['S \\to \\lambda \\text{ is a production:}', { id: 'b4', chips: ['\\text{yes}', '\\text{no}'], answer: BL_LAMBDA }],
      ],
      solution: [
        `Arrow by arrow:\n\n${arrowLines(BL)}`,
        `The grammar is${aligned(texGrammar(G_BL))}`,
        `There are ${BL_ARROWS} arrows, and ${BL_INTO_FINAL} of them enter the final state $r$, so there are $${BL_ARROWS} + ${BL_INTO_FINAL} = ${BL_COUNT}$ productions. The start $p$ is not final, so $\\lambda$ is not accepted and there is no $S \\to \\lambda$.`,
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-to-grammar',
      kind: 'workout',
      title: 'Automaton to grammar',
      say: 'Grab paper. Check the start state first, then go arrow by arrow.',
      ...toGrammarItem(GR_FIXED),
      generate(rand) {
        return toGrammarItem(randomMachine(rand));
      },
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-theorem',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the theorem and both constructions into your own words.',
      prompt: 'Explain why a set of strings is generated by a regular grammar exactly when it is accepted by a finite automaton. Describe both conversions, what one derivation step corresponds to, and why the start state must not be re-entered.',
      points: [
        'Grammar to NFA: one state $s_A$ per nonterminal plus a final state $s_F$; $A \\to aB$ is an arrow from $s_A$ to $s_B$ on $a$, $A \\to a$ an arrow to $s_F$, and the start state is final exactly when $S \\to \\lambda$ is present.',
        'Each derivation step writes one terminal and moves to a new nonterminal, just as the NFA reads one symbol and follows one arrow; so $A \\Rightarrow^* wB$ exactly when a path from $s_A$ to $s_B$ reads $w$.',
        'Automaton to grammar: one nonterminal per state; an arrow from $q$ to $t$ on $x$ gives $Q \\to xT$, plus $Q \\to x$ when $t$ is final; $S \\to \\lambda$ exactly when the start state is final.',
        'If the start state is re-entered, its nonterminal $S$ lands on a right side next to $S \\to \\lambda$, which a regular grammar forbids; a new start state copying the old one\'s moves fixes this without changing the language.',
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• A regular grammar has only $A \\to a$, $A \\to aB$ and $S \\to \\lambda$.', 95),
          recapItem(s, '• A derivation writes one terminal per step: it is a path through an automaton.', 185),
          recapItem(s, '• Grammar to NFA: a state per nonterminal plus a final $s_F$.', 275),
          recapItem(s, '• Automaton to grammar: a nonterminal per state, a production per arrow; the start must not be re-entered.', 365),
          recapItem(s, 'Next: which strings must reach different states, and how small a DFA can be.', 480, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A regular grammar writes exactly one terminal per step, and only the start symbol may produce the empty string.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Each derivation step is one arrow of an automaton, so derivations and accepting paths match one for one.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'From a grammar we build an NFA with a state per nonterminal plus one final state.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'From an automaton whose start is never re-entered, we read one production per arrow, and one more for each arrow into a final state.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: strings that an automaton must keep apart, and how to prove that a DFA is as small as possible.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
