/**
 * Lecture 50 · Distinguishable strings and smallest DFAs (ldm/PLAN.md). CSE 2400 schedule: Dec 3.
 *
 * Beat design:
 *   same-state       a DFA for "ends in ab": ba and aaa reach the same state, so every suffix gives them one verdict
 *   residual         L/x = { z : xz ∈ L }, listed for λ, a, b, ab: L/b = L/λ, L/a differs (z = b)
 *   distinguish      x, y distinguishable iff some z puts exactly one of xz, yz in L; then every DFA separates them
 *   try-suffix       which suffixes distinguish 01 from 10 for "contains 010" (multi)
 *   lower-bound      k pairwise distinguishable strings force k states; λ, a, ab make the 3-state DFA smallest
 *   blow-up          the 3rd symbol from the end: all 8 three-bit strings pairwise distinguishable, so 2^n states
 *   not-regular      0^k 1^k: λ, 0, 00, … pairwise distinguishable (z = 1^i), so no DFA; palindromes likewise
 *   wo-states        smallest number of states for a stated language (generate; witnesses and a DFA in the solution)
 *   nfa-to-regex     worked problem: an NFA for "contains 11", read off (0 ∪ 1)*11(0 ∪ 1)*, trace 0110
 *   smallest-dfa     subset construction gives 4 states; the two accept-everything states merge; extra: refinement
 *   minimal-proof    the template: one state fails, two states are forced into a contradiction; or λ, 1, 11
 *   blanks-mod3      the same template for "number of 1s is a multiple of 3" (chips and a number)
 *   explain-dist     why distinguishable strings separate states, lower bounds, non-regularity
 *   recap            the ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';
import { runDFA, edges, acceptingPath } from '../model/automata.js';
import { parse, tex as reTex } from '../model/regex.js';
import {
  minimalFromPredicate, suffixTable, distinguishingSuffix,
  ENDS_AB, END, SAME_X, SAME_Y, SAME_RUNS, SAME_Z, RES_XS, RES, LB_XS, LB_TABLE,
  HAS010, TRY_X, TRY_Y, TRY_ZS, TRY_OK,
  NTH, NTH_N, NTH_STRS, NTH_X, NTH_Y, NTH_Z,
  EQ_XS, EQ_TABLE,
  HAS11, NFA11, RE11_TEX, NFA11_X, SUB11, MIN11, MERGED, PROOF11, DIST11,
  MOD3, MOD3_PROOF, FAMILIES,
} from '../model/distinguish.js';

// ---------------------------------------------------------------- data (pure)

const AB = ['a', 'b'];
const tt = (x) => (x === '' ? '\\lambda' : `\\mathtt{${x}}`);
const say1 = (x) => (x === '' ? 'the empty string' : [...x].join(' '));
const texSet = (xs, more = true) => `\\{${xs.map(tt).join(', ')}${more ? ', \\dots' : ''}\\}`;
const check = (cond, msg) => {
  if (!cond) throw new Error(`distinguishable: ${msg}`);
};
const inL = (ok) => (ok ? '\\in' : '\\notin');

/** A suffix table as a KaTeX array: rows and columns are xs, entry = shortest distinguishing suffix. */
const tableTex = (xs, table) =>
  `\\begin{array}{c|${'c'.repeat(xs.length)}} & ${xs.map(tt).join(' & ')} \\\\ \\hline ${xs
    .map((x, i) => `${tt(x)} & ${table[i].map((z) => (z === null ? '\\cdot' : tt(z))).join(' & ')}`)
    .join(' \\\\ ')} \\end{array}`;

// same-state
const QL = { q0: 'q_0', q1: 'q_1', q2: 'q_2' };
const END_OPTS = { 'q0>q0': { loop: 'up' }, 'q1>q1': { loop: 'up' }, 'q2>q0': { bend: 150 } };
const graphEdges = (M, opts) => edges(M).map(([a, b, l]) => [a, b, l, opts[`${a}>${b}`] ?? {}]);
const END_EDGES = graphEdges(END, END_OPTS);
const runTex = (x, run) => `${tt(x)}: \\ ${run.map((q) => QL[q]).join(' \\to ')}`;
const SAME_END = SAME_RUNS[0].at(-1);

// residual
const RES_TEX = RES_XS.map((x, i) => `L/${tt(x)} = ${texSet(RES[i])}`);
check(RES[1].includes('b') && !RES[2].includes('b'), 'b is in L/a and not in L/b');

// distinguish: example pairs
const EX_PAIRS = [['a', 'b'], ['', 'ab']].map(([x, y]) => {
  const z = distinguishingSuffix(ENDS_AB, AB, x, y, 4);
  return { x, y, z, okx: ENDS_AB(x + z), oky: ENDS_AB(y + z) };
});
const exTex = ({ x, y, z, okx, oky }) => `${tt(x)}, ${tt(y)}: \\ z = ${tt(z)} \\text{ gives } ${tt(x + z)} ${inL(okx)} L, \\ ${tt(y + z)} ${inL(oky)} L`;

// lower-bound
const LB_STATE = LB_XS.map((x) => runDFA(END, x).at(-1));
check(new Set(LB_STATE).size === LB_XS.length, 'λ, a, ab land in three different states');

// try-suffix
const TRY_IDS = ['a', 'b', 'c', 'd'];
const TRY_ANSWER = TRY_IDS.filter((_, i) => TRY_OK[i]);
const trySay = (z) => `$${tt(TRY_X + z)}$ ${HAS010(TRY_X + z) ? 'contains' : 'avoids'} $\\mathtt{010}$ and $${tt(TRY_Y + z)}$ ${HAS010(TRY_Y + z) ? 'contains' : 'avoids'} it`;

// blow-up
const LN = NTH(NTH_N);
const NTH_I = NTH_Z.length + 1;
const underline = (w, i) => `\\mathtt{${w.slice(0, i - 1)}\\underline{${w[i - 1]}}${w.slice(i)}}`;
const NTH_LINES = [NTH_X, NTH_Y].map((x) => `${tt(x)} \\cdot ${tt(NTH_Z)} = ${underline(x + NTH_Z, NTH_I)} ${inL(LN(x + NTH_Z))} L_${NTH_N}`);
check(LN(NTH_X + NTH_Z) !== LN(NTH_Y + NTH_Z), 'the suffix separates the two highlighted strings');
const NTH_SIZE = minimalFromPredicate(LN, ['0', '1']).dfa.states.length;

// not-regular
const PAL_I = 2;
const PAL_J = 1;
const palA = `${'0'.repeat(PAL_I)}1${'0'.repeat(PAL_I)}`;
const palB = `${'0'.repeat(PAL_J)}1${'0'.repeat(PAL_I)}`;
const PAL_LINE = (i) => `${tt(`${'0'.repeat(i)}1`)} \\cdot ${tt('0'.repeat(PAL_I))}`;
check(palA === [...palA].reverse().join('') && palB !== [...palB].reverse().join(''), 'palindrome example');

// nfa-to-regex
const NFA_OPTS = { 'p>p': { loop: 'up' }, 'r>r': { loop: 'up' } };
const NFA_EDGES = graphEdges(NFA11, NFA_OPTS);
const RE_PARTS = ['(0∪1)*', '11', '(0∪1)*'].map((t) => reTex(parse(t)));
check(RE_PARTS.join('') === RE11_TEX, 'the coloured pieces spell the expression');
const RE_SHOW = `\\part{l}{${RE_PARTS[0]}}\\,\\part{m}{${RE_PARTS[1]}}\\,\\part{r}{${RE_PARTS[2]}}`;
const NFA_PATH = acceptingPath(NFA11, NFA11_X);
const NFA_RUN = NFA_PATH.map((q, i) => (i ? `\\xrightarrow{${NFA11_X[i - 1]}} ${q}` : q)).join(' ');

// smallest-dfa: name the subset states A, B, C, D
const LETTER = Object.fromEntries(SUB11.dfa.states.map((s, i) => [s, 'ABCD'[i]]));
const SUB_DFA = SUB11.dfa;
const SUB_EDGES = edges(SUB_DFA).map(([a, b, l]) => [LETTER[a], LETTER[b], l, a === b ? { loop: 'up' } : {}]);
const SUB_LEGEND = SUB_DFA.states.map((s) => `${LETTER[s]} = \\{${SUB11.sets[s].join(', ')}\\}`).join(', \\ ');
const [KEEP, DROP] = MERGED.map((s) => LETTER[s]);
const SUB_FINAL = SUB_DFA.finals.map((s) => LETTER[s]);
const blocksTex = (blocks) => blocks.map((b) => `\\{${b.map((s) => LETTER[s]).join(', ')}\\}`).join('\\ ');
const ROUNDS_TEX = MIN11.rounds.map((p, k) => `\\text{round } ${k}: \\ ${blocksTex(p)}`);
const MIN_LOOP = edges(MIN11.dfa).find(([a, b]) => a === b && LETTER[a] === KEEP)[2];
check(MIN11.dfa.states.length === 3, 'three states after the merge');

// smallest-dfa: the subset construction as a table, one row per reached subset
const setTex = (xs) => `\\{${xs.join(', ')}\\}`;
const SUB_HEAD = ['t', ...SUB_DFA.alphabet.map((a) => `f'(t, ${a})`)];
const SUB_ROWS = SUB_DFA.states.map((t) => [
  `${LETTER[t]} = ${setTex(SUB11.sets[t])}`,
  ...SUB_DFA.alphabet.map((a) => {
    const u = SUB_DFA.delta[t][a][0];
    return `${setTex(SUB11.sets[u])} = ${LETTER[u]}`;
  }),
]);
const SUB_COLS = [230, 480, 730];
const [SUB_A, SUB_B] = SUB_DFA.states;
const SUB_B1 = SUB_DFA.delta[SUB_B]['1'][0];
const SUB_DERIV = `f'(${setTex(SUB11.sets[SUB_B])}, 1) = ${SUB11.sets[SUB_B].map((q) => `f(${q}, 1)`).join(' \\cup ')} = ${SUB11.sets[SUB_B]
  .map((q) => setTex(NFA11.delta[q]['1']))
  .join(' \\cup ')} = ${setTex(SUB11.sets[SUB_B1])}`;
check(SUB11.sets[SUB_A].join() === 'p' && SUB11.sets[SUB_B].join() === 'p,q', 'A = {p}, B = {p, q}');
check(SUB_DFA.delta[SUB_A]['0'][0] === SUB_A && SUB_DFA.delta[SUB_A]['1'][0] === SUB_B, 'from {p}: 0 stays, 1 reaches {p, q}');
check(SUB11.sets[SUB_B1].join() === 'p,q,r' && NFA11.delta.q['1'].join() === 'r', '{p, q} on 1 reaches {p, q, r}');
check(SUB_DFA.finals.every((t) => SUB11.sets[t].includes('r')) && SUB_DFA.states.filter((t) => SUB11.sets[t].includes('r')).length === SUB_DFA.finals.length, 'final = contains r');

// minimal-proof
const [P_L, P_0, P_1, P_11] = PROOF11;
check(!P_L[1] && !P_0[1] && !P_1[1] && P_11[1], 'proof samples: λ, 0, 1 out, 11 in');
const DIST11_TABLE = suffixTable(HAS11, ['0', '1'], DIST11, 3);
check(DIST11_TABLE[0][1] === '1' && DIST11_TABLE[0][2] === '' && DIST11_TABLE[1][2] === '', 'z = 1 separates λ, 1; z = λ separates 11 from both');

// blanks-mod3: the forced answers
const M3 = MOD3_PROOF.map(([x]) => MOD3(x));
const M3_S0 = M3[0] ? '\\text{final}' : '\\text{not final}';
const forced = (ok) => (ok === M3[0] ? 's_0' : 's_1');
const M3_F01 = forced(M3[1]);
const M3_F11 = forced(M3[2]);
check(M3_F01 === 's_1' && M3_F11 === 's_1' && M3[3] === M3[0], 'the two-state attempt for mod 3 is forced to fail');
const M3_SIZE = minimalFromPredicate(MOD3, ['0', '1']).dfa.states.length;
const M3_TABLE = suffixTable(MOD3, ['0', '1'], ['', '1', '11'], 3);

// wo-states
function statesItem({ family, args }) {
  const L = FAMILIES[family](...args);
  const { dfa: M, access } = minimalFromPredicate(L.pred, L.alphabet);
  const m = M.states.length;
  const table = suffixTable(L.pred, L.alphabet, access, 6);
  const z01 = table[0][1];
  const sig = L.alphabet.map((a) => `\\mathtt{${a}}`).join(', ');
  const rows = M.states.map((q, i) => `q_${i} & ${tt(access[i])} & ${L.alphabet.map((a) => `q_${M.states.indexOf(M.delta[q][a][0])}`).join(' & ')}`);
  const dTable = `\\begin{array}{c|c|${'c'.repeat(L.alphabet.length)}} \\text{state} & \\text{reached by} & ${L.alphabet.map((a) => `f(\\cdot, \\mathtt{${a}})`).join(' & ')} \\\\ \\hline ${rows.join(' \\\\ ')} \\end{array}`;
  const finals = M.finals.map((q) => `q_${M.states.indexOf(q)}`);
  return {
    prompt: `Let $L$ be the set of strings over $\\{${sig}\\}$ that ${L.text}. What is the smallest number of states of a DFA that recognizes $L$?`,
    answer: { type: 'number', value: String(m) },
    hints: [
      'Collect short strings that must be kept apart: for each new string, look for a suffix that puts exactly one of the two in $L$ (the empty suffix $\\lambda$ counts too).',
      `Start with $\\lambda$ and $${tt(access[1])}$: the suffix $${tt(z01)}$ separates them. Keep adding strings until every new one behaves like an old one.`,
    ],
    solution: [
      `The ${m} strings $${access.map(tt).join(', ')}$ are pairwise distinguishable. For example, $z = ${tt(z01)}$ separates the first two: $${tt(access[0] + z01)} ${inL(L.pred(access[0] + z01))} L$ and $${tt(access[1] + z01)} ${inL(L.pred(access[1] + z01))} L$. Each entry of the table is such a suffix for the row string and the column string (a dot on the diagonal): $$${tableTex(access, table)}$$`,
      `So every DFA for $L$ has at least ${m} states: two of these strings in one state would get the same verdict on every suffix.`,
      `And ${m} states are enough. Start $q_0$, final ${finals.length ? finals.map((q) => `$${q}$`).join(', ') : 'none'}: $$${dTable}$$ The smallest number of states is **${m}**.`,
    ],
  };
}
const WO_FIXED = { family: 'contains', args: ['bab'] };

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 32, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const show = (m) => m.fadeIn({ shift: [0, 0] });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 31, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

const endGraph = (s, { x = 480, y = 190, dx = 250, nodeR = 40, visible = false } = {}) =>
  s.graph({ x, y, nodes: { q0: [-dx, 0], q1: [0, 0], q2: [dx, 0] }, labels: QL, edges: END_EDGES, directed: true, nodeR, start: 'q0', accept: END.finals, visible });

// ---------------------------------------------------------------- lecture

export default {
  id: 'distinguishable',
  title: 'Distinguishable strings and smallest DFAs',
  goals: [
    'Compute $L/x$ and decide whether two strings are distinguishable by finding a separating suffix',
    'Use $k$ pairwise distinguishable strings to show that every DFA for a language needs at least $k$ states',
    'Explain the $2^n$ lower bound and why $\\{0^k1^k\\}$ is not regular in terms of distinguishable strings',
    'Turn an NFA into a regular expression and a smallest DFA, and prove that no smaller DFA exists',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'same-state',
      title: 'Two strings, one state',
      scene(s) {
        const g = endGraph(s, { y: 215 });
        const cap = s.text('It accepts $L$, the strings over $\\{a, b\\}$ that end in $\\mathtt{ab}$.', { x: 480, y: 48, size: 30, color: C.muted, visible: false });
        const r1 = tl(s, runTex(SAME_X, SAME_RUNS[0]), 60, 395, { color: C.blue });
        const r2 = tl(s, runTex(SAME_Y, SAME_RUNS[1]), 60, 450, { color: C.purple });
        const zs = SAME_Z.map(({ z, ok }, i) => tl(s, `${tt(z)}: \\ ${tt(SAME_X + z)}, ${tt(SAME_Y + z)} ${inL(ok)} L`, 495, 395 + 60 * i, { size: 30, color: ok ? C.green : C.red }));
        return { g, cap, r1, r2, zs };
      },
      steps: [
        {
          say: 'This DFA reads strings of $a${a}s and $b${b}s and accepts exactly the ones that end in $\\mathtt{ab}${a b}. State $q_1${q one} means the last symbol was an $a${a}.',
          do: async (s, o) => {
            await o.g.build({ gap: 220 });
            await show(o.cap);
          },
        },
        {
          say: 'Feed it $\\mathtt{ba}${b a}, then $\\mathtt{aaa}${a a a}. Different strings, different lengths, but both runs stop in $q_1${q one}.',
          do: async (s, o) => {
            await s.all(o.g.walk(SAME_RUNS[0], { color: 'blue', gap: 80 }), o.r1.write());
            await o.g.clear();
            await s.all(o.g.walk(SAME_RUNS[1], { color: 'purple', gap: 80 }), o.r2.write());
          },
        },
        {
          say: 'From that point on, the machine has forgotten which string it read. Whatever suffix $z${z} comes next, the two strings get the same verdict: both in, or both out.',
          do: async (s, o) => {
            await s.ring(o.g.nodeBox(SAME_END), { color: 'yellow', pad: 10 });
            await s.stagger(o.zs.map((m) => () => m.write()), 500);
          },
          hold: 2500,
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'residual',
      title: 'What can still happen',
      scene(s) {
        const card = s.defCard({
          y: 125,
          width: 860,
          body: 'For a language $L$ and a string $x$, let $L/x = \\{\\, z : xz \\in L \\,\\}$: the suffixes that complete $x$ into a string of $L$.',
          visible: false,
        });
        const rows = RES_TEX.map((t, i) => tl(s, t.replace(/\\mathtt\{b\}/, i === 1 ? '\\part{b}{\\mathtt{b}}' : '\\mathtt{b}'), 110, 245 + 62 * i, { size: 34 }));
        const len = note(s, 'short members only', 600, 245, { color: C.muted });
        const rem = note(s, '$L$: the strings ending in $\\mathtt{ab}$; $\\lambda$: the empty string', 560, 515, { size: 28, width: 340, color: C.muted });
        const sep = tl(s, `${tt('a')} \\cdot ${tt('b')} ${inL(ENDS_AB('ab'))} L, \\quad ${tt('b')} \\cdot ${tt('b')} ${inL(ENDS_AB('bb'))} L`, 110, 515, { size: 34, color: C.red });
        return { card, rows, len, rem, sep };
      },
      steps: [
        {
          say: 'To capture what a state must remember, ask what can still happen. For a language $L${L} and a string $x${x}, the set $L/x${L after x} holds every suffix $z${z} that completes $x${x} into a string of $L${L}.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'For the strings ending in $\\mathtt{ab}${a b}, here are the sets after the empty string, after $a${a}, after $b${b} and after $\\mathtt{ab}${a b}, listing their short members.',
          do: async (s, o) => {
            await s.all(show(o.len), show(o.rem));
            await s.stagger(o.rows.map((r) => () => r.write()), 500);
          },
          hold: 3000,
        },
        {
          say: 'After $b${b}, exactly the same suffixes work as after the empty string. Reading $b${b} brought us no closer, and the machine indeed stays in $q_0${q zero}.',
          do: (s, o) => s.all(o.rows[0].recolor(C.blue), o.rows[2].recolor(C.blue)),
        },
        {
          say: 'After $a${a}, the single symbol $b${b} completes the string, but after $b${b} it does not. That one suffix shows the two sets differ.',
          do: async (s, o) => {
            await s.ring([o.rows[1], 'b'], { color: 'red' });
            await o.sep.write();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'distinguish',
      title: 'Distinguishable strings',
      scene(s) {
        const def = s.defCard({
          y: 125,
          width: 860,
          body: 'Strings $x$ and $y$ are **distinguishable** with respect to $L$ when $L/x \\ne L/y$: some suffix $z$ puts exactly one of $xz$ and $yz$ in $L$.',
          visible: false,
        });
        const ex = EX_PAIRS.map((p, i) => tl(s, exTex(p), 90, 250 + 70 * i, { size: 32 }));
        const exL = note(s, '$L$: the strings over $\\{a, b\\}$ ending in $\\mathtt{ab}$; $\\lambda$: the empty string', 90, 400, { size: 28, color: C.muted });
        const thm = s.defCard({
          kind: 'theorem',
          y: 125,
          width: 860,
          body: 'If $x$ and $y$ are distinguishable with respect to $L$, then every DFA for $L$ is in different states after reading $x$ and after reading $y$.',
          visible: false,
        });
        const g = s.graph({
          x: 290, y: 330, nodes: { s0: [-180, 0], q: [0, 0], r: [180, 0] }, labels: { s0: 's_0', q: 'q', r: '?' },
          edges: [['s0', 'q', 'x, y'], ['q', 'r', 'z']], directed: true, nodeR: 36, visible: false,
        });
        const why = note(s, 'If $x$ and $y$ both led to $q$, then $xz$ and $yz$ would both end wherever $z$ leads from $q$.', 540, 330, { width: 380 });
        const end = tc(s, '\\text{same state} \\implies L/x = L/y', 480, 490, { size: 36, color: C.green });
        const rem = s.text('$L/x$: the suffixes $z$ with $xz \\in L$', { x: 480, y: 545, size: 28, color: C.muted, visible: false });
        return { def, ex, exL, thm, g, why, end, rem };
      },
      steps: [
        {
          say: 'Call $x${x} and $y${y} distinguishable when their sets of good suffixes differ: some $z${z} puts exactly one of $xz${x z} and $yz${y z} in the language.',
          do: (s, o) => o.def.reveal(),
        },
        {
          say: 'So $a${a} and $b${b} are distinguishable by $z = b${z equals b}. The empty string and $\\mathtt{ab}${a b} are distinguishable by the empty suffix itself: one is in the language, the other is not.',
          do: async (s, o) => {
            await show(o.exL);
            await s.stagger(o.ex.map((m) => () => m.write()), 900);
          },
          hold: 2500,
        },
        {
          say: 'Here is why this matters. Suppose some DFA ended in the same state $q${q} after $x${x} and after $y${y}. Then $xz${x z} and $yz${y z} both finish wherever $z${z} leads from $q${q}, so they get the same verdict.',
          do: async (s, o) => {
            await s.all(o.def.fadeOut(), o.exL.fadeOut(), ...o.ex.map((m) => m.fadeOut()));
            await o.thm.reveal();
            await s.all(o.g.build({ gap: 150 }), show(o.why));
          },
          hold: 3000,
        },
        {
          say: 'Same state forces the same set of good suffixes. So distinguishable strings must land in different states, in every DFA for the language.',
          do: (s, o) => s.all(o.end.write(), show(o.rem)),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-suffix',
      kind: 'try',
      title: 'Find a separating suffix',
      say: 'Your turn. Append each candidate to both strings and compare the verdicts.',
      prompt: `Let $L$ be the set of bit strings that contain $\\mathtt{010}$. Which suffixes $z$ distinguish $x = ${tt(TRY_X)}$ from $y = ${tt(TRY_Y)}$? Select all that work. ($\\lambda$ is the empty string.)`,
      answer: { type: 'multi', value: TRY_ANSWER },
      choices: TRY_ZS.map((z, i) => ({
        id: TRY_IDS[i],
        label: `$z = ${tt(z)}$`,
        why: TRY_OK[i] ? `Works: ${trySay(z)}.` : `Fails: ${trySay(z)}, so both get the same verdict.`,
      })),
      hint: 'A suffix works only when exactly one of $xz$ and $yz$ contains $\\mathtt{010}$.',
      solution: [
        `Check each suffix: ${TRY_ZS.map((z) => `$z = ${tt(z)}$: ${trySay(z)}`).join('; ')}.`,
        `So $${TRY_ZS.filter((_, i) => TRY_OK[i]).map(tt).join('$ and $')}$ both distinguish the two strings. One working suffix is enough to prove they are distinguishable, so any DFA for $L$ keeps them in different states.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'lower-bound',
      title: 'k strings force k states',
      scene(s) {
        const thm = s.defCard({
          kind: 'theorem',
          y: 125,
          width: 860,
          body: 'If $x_1, \\dots, x_k$ are pairwise distinguishable with respect to $L$, then every DFA for $L$ has at least $k$ states.',
          visible: false,
        });
        const pf = s.text('With fewer than $k$ states, two of the strings end in the same state (pigeonhole). Distinguishable strings never do.', { x: 480, y: 262, size: 30, width: 840, visible: false });
        const tab = tc(s, tableTex(LB_XS, LB_TABLE), 230, 380, { size: 36 });
        const g = endGraph(s, { x: 690, y: 370, dx: 140, nodeR: 34 });
        const end = s.text('Three distinguishable strings, three states: no smaller DFA.', { x: 480, y: 545, size: 30, color: C.green, visible: false });
        const key = s.text('Each entry: a separating suffix ($\\lambda$: the empty string)', { x: 480, y: 222, size: 28, color: C.muted, visible: false });
        return { thm, pf, tab, g, end, key };
      },
      steps: [
        {
          say: 'Now count. If $k${k} strings are pairwise distinguishable, meaning every two of them are, then every DFA for the language has at least $k${k} states.',
          do: (s, o) => o.thm.reveal(),
          hold: 2500,
        },
        {
          say: 'The proof is the pigeonhole principle. With fewer than $k${k} states, two of the strings would end in the same state, and distinguishable strings never do.',
          do: (s, o) => show(o.pf),
        },
        {
          say: 'Back to the strings ending in $\\mathtt{ab}${a b}. The table gives a separating suffix for each pair among the empty string, $a${a} and $\\mathtt{ab}${a b}.',
          do: async (s, o) => {
            await o.thm.fadeOut();
            await o.pf.moveTo(480, 110);
            await s.all(o.tab.write({ duration: 1400 }), show(o.key));
            await o.g.build({ gap: 150 });
          },
          hold: 3000,
        },
        {
          say: 'So every DFA for this language needs at least three states. Ours has exactly three, one for each string, so it is as small as possible.',
          do: async (s, o) => {
            await s.all(...LB_XS.map((x, i) => o.g.note(LB_STATE[i], tt(x), { dir: [0, 1], color: 'green' })));
            await show(o.end);
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'blow-up',
      title: 'Where 2ⁿ states come from',
      scene(s) {
        const lang = tc(s, `L_${NTH_N} = \\{\\, x : \\text{the ${NTH_N}rd symbol from the end of } x \\text{ is } \\mathtt{1} \\,\\}`, 480, 65, { size: 32 });
        const strs = NTH_STRS.map((x, i) => tc(s, tt(x), 480 + (i - (NTH_STRS.length - 1) / 2) * 105, 150, { size: 34 }));
        const lines = NTH_LINES.map((t, i) => tl(s, t, 110, 255 + 60 * i, { size: 34, color: i ? C.purple : C.blue }));
        const rule = s.text(`First difference at position $i$: append $\\mathtt{0}^{i-1}$. Position $i$ is now ${NTH_N}rd from the end, a $\\mathtt{1}$ in one string and a $\\mathtt{0}$ in the other.`, { x: 480, y: 410, size: 30, width: 840, visible: false });
        const end = tc(s, `\\text{DFA: at least } 2^${NTH_N} = ${2 ** NTH_N} \\text{ states} \\qquad \\text{NFA: } ${NTH_N + 1} \\text{ states}`, 480, 515, { size: 34, color: C.green });
        return { lang, strs, lines, rule, end };
      },
      steps: [
        {
          say: 'Remember the language of strings whose third symbol from the end is a one. Take all eight bit strings of length three.',
          do: async (s, o) => {
            await o.lang.write();
            await s.stagger(o.strs.map((m) => () => show(m)), 120);
          },
          hold: 2000,
        },
        {
          say: 'Pick $\\mathtt{101}${one zero one} and $\\mathtt{111}${one one one}. They first differ in position two, so append one zero: now that position is third from the end, and only one of the results is in the language.',
          do: async (s, o) => {
            await s.all(...[NTH_X, NTH_Y].map((x, i) => o.strs[NTH_STRS.indexOf(x)].recolor(i ? C.purple : C.blue)));
            await s.stagger(o.lines.map((m) => () => m.write()), 800);
          },
          hold: 2500,
        },
        {
          say: 'The same trick works for any two of the strings: append zeros until their first difference sits third from the end. So all eight are pairwise distinguishable.',
          do: (s, o) => show(o.rule),
          hold: 2500,
        },
        {
          say: 'Every DFA therefore needs at least $2^3 = 8${two to the three, eight} states, and with $n${n} in place of three, at least $2^n${two to the n}, while an NFA gets by with $n + 1${n plus one}.',
          do: (s, o) => o.end.write(),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'not-regular',
      title: 'Infinitely many classes',
      scene(s) {
        const lang = tc(s, 'L = \\{\\, \\mathtt{0}^k \\mathtt{1}^k : k \\ge 0 \\,\\}', 480, 65, { size: 36 });
        const tab = tc(s, tableTex(EQ_XS, EQ_TABLE), 250, 270, { size: 34 });
        const why = note(s, 'For $i < j$, the suffix $\\mathtt{1}^i$ completes $\\mathtt{0}^i$ but not $\\mathtt{0}^j$.', 510, 220, { width: 410 });
        const inf = note(s, 'So $\\lambda, \\mathtt{0}, \\mathtt{00}, \\dots$ are pairwise distinguishable: infinitely many strings, no finite DFA.', 510, 340, { width: 410, color: C.red });
        const pal = s.text(`Palindromes: $\\mathtt{0}^i$ separates $\\mathtt{0}^i\\mathtt{1}$ from $\\mathtt{0}^j\\mathtt{1}$: $\\mathord{${PAL_LINE(PAL_I)} = ${tt(palA)}}$ is a palindrome, $\\mathord{${PAL_LINE(PAL_J)} = ${tt(palB)}}$ is not.`, { x: 480, y: 505, size: 30, width: 880, visible: false });
        return { lang, tab, why, inf, pal };
      },
      steps: [
        {
          say: 'The same idea proves a language is not regular. Take strings of zeros followed by the same number of ones, and compare the prefixes made of zeros only.',
          do: async (s, o) => {
            await o.lang.write();
            await o.tab.write({ duration: 1600 });
          },
          hold: 3000,
        },
        {
          say: 'For $i < j${i less than j}, appending $i${i} ones completes $\\mathtt{0}^i${i zeros} but not $\\mathtt{0}^j${j zeros}. The table shows the shortest separating suffix for each pair.',
          do: (s, o) => show(o.why),
        },
        {
          say: 'So the strings of zeros are pairwise distinguishable, and there are infinitely many of them. A DFA with $k${k} states fails on the first $k + 1${k plus one} of them, so no DFA works: the language is not regular.',
          do: (s, o) => show(o.inf),
        },
        {
          say: 'This is the pigeonhole argument from before, in a reusable form. Palindromes fall the same way: a block of zeros and a one, with different block lengths, is separated by repeating the first block.',
          do: (s, o) => show(o.pal),
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-states',
      kind: 'workout',
      title: 'How many states?',
      say: 'Grab paper. Collect strings that must stay apart, then build a machine with that many states.',
      ...statesItem(WO_FIXED),
      generate(rand) {
        const p = (n) => Array.from({ length: n }, () => rand.pick(AB)).join('');
        const family = rand.pick(['ends', 'contains', 'starts', 'count', 'length', 'nth']);
        const args = { ends: () => [p(rand.int(2, 3))], contains: () => [p(rand.int(2, 3))], starts: () => [p(2)], count: () => [rand.int(2, 4), rand.pick(AB)], length: () => [rand.int(2, 4)], nth: () => [2] }[family]();
        return statesItem({ family, args });
      },
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'nfa-to-regex',
      title: 'Worked problem: read the NFA',
      scene(s) {
        const task = s.text('For this NFA over $\\{0, 1\\}$: find a regular expression, a smallest DFA, and prove that no DFA is smaller.', { x: 480, y: 75, size: 30, width: 860, visible: false });
        const g = s.graph({ x: 480, y: 262, nodes: { p: [-260, 0], q: [0, 0], r: [260, 0] }, edges: NFA_EDGES, directed: true, nodeR: 40, start: 'p', accept: NFA11.finals, visible: false });
        const re = tc(s, RE_SHOW, 480, 410, { size: 44 });
        const run = tc(s, `${tt(NFA11_X)}: \\ ${NFA_RUN}`, 480, 478, { size: 34, color: C.green });
        const alt = note(s, 'Also written with $\\mid$ for $\\cup$, and $\\varepsilon$ for $\\lambda$.', 250, 540, { color: C.muted });
        return { task, g, re, run, alt };
      },
      steps: [
        {
          say: 'A full worked problem. This NFA can wait in $p${p}, guess that two ones are coming, and then wait in $r${r} forever.',
          do: async (s, o) => {
            await show(o.task);
            await o.g.build({ gap: 220 });
          },
        },
        {
          say: 'Read the expression along the only route to the final state: anything while looping at $p${p}, then $\\mathtt{11}${one one}, then anything at $r${r}. The language is the bit strings that contain two ones in a row.',
          do: async (s, o) => {
            await o.re.write();
            await s.all(o.g.highlightEdges([['p', 'p']], 'blue'), o.re.color('l', C.blue));
            await s.all(o.g.highlightEdges([['p', 'q'], ['q', 'r']], 'yellow'), o.re.color('m', C.yellow));
            await s.all(o.g.highlightEdges([['r', 'r']], 'green'), o.re.color('r', C.green));
          },
        },
        {
          say: 'Check with $\\mathtt{0110}${zero one one zero}: one accepting path is $p, p, q, r, r${p, p, q, r, r}. You may also see a vertical bar for union and epsilon for the empty string; they mean the same.',
          do: async (s, o) => {
            await o.g.clear();
            await s.all(o.g.walk(NFA_PATH, { color: 'green', gap: 80 }), o.run.write());
            await show(o.alt);
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'smallest-dfa',
      title: 'Subsets, then merge',
      scene(s) {
        const g = s.graph({
          x: 480, y: 170, nodes: { A: [-300, 0], B: [-100, 0], C: [100, 0], D: [300, 0] }, edges: SUB_EDGES,
          directed: true, nodeR: 36, start: 'A', accept: SUB_FINAL, visible: false,
        });
        const head = SUB_HEAD.map((t, j) => tc(s, t, SUB_COLS[j], 288, { size: 30, color: C.muted }));
        const rows = SUB_ROWS.map((row, i) => row.map((t, j) => tc(s, t, SUB_COLS[j], 336 + 48 * i, { size: 30 })));
        const deriv = tc(s, SUB_DERIV, 480, 538, { size: 30, color: C.blue });
        const legend = tc(s, SUB_LEGEND, 480, 320, { size: 32 });
        const merge = s.text(`$${KEEP}, ${DROP}$: final, and every move stays in $\\{${KEEP}, ${DROP}\\}$.`, { x: 480, y: 538, size: 30, color: C.green, visible: false });
        const extra = note(s, 'Extra: split by final or not, then split again until stable.', 80, 405, { width: 800, color: C.purple });
        const rounds = ROUNDS_TEX.map((t, i) => tl(s, t, 110, 470 + 55 * i, { size: 32, color: C.purple }));
        return { g, head, rows, deriv, legend, merge, extra, rounds };
      },
      steps: [
        {
          say: 'Next, a DFA. Track the set of NFA states we could be in, starting from $\\{p\\}${the set p}. On a zero, $p${p} can only stay at $p${p}; on a one, it may stay or move to $q${q}, so we reach $\\{p, q\\}${the set p q}.',
          do: async (s, o) => {
            await s.all(...o.head.map((m) => m.write()));
            await s.all(...o.rows[0].map((m) => m.write()));
          },
        },
        {
          say: 'From a set, take the union of the moves of its states. On a one, $p${p} gives $p${p} or $q${q}, and $q${q} gives $r${r}, so $\\{p, q\\}${the set p q} leads to $\\{p, q, r\\}${the set p q r}.',
          do: async (s, o) => {
            await o.deriv.write({ duration: 1400 });
            await s.all(...o.rows[1].map((m) => m.write()));
          },
          hold: 2500,
        },
        {
          say: 'Keep going until no new subset appears. Only four subsets are ever reached, and they become the states of the DFA; a subset is final when it contains $r${r}.',
          do: async (s, o) => {
            await s.stagger(o.rows.slice(2).map((row) => () => s.all(...row.map((m) => m.write()))), 700);
            await o.g.build({ gap: 200 });
          },
          hold: 2500,
        },
        {
          say: 'The two final subsets, $C${C} and $D${D}, never lead anywhere else, so from either one every suffix is accepted. They have the same good suffixes and can be merged.',
          do: async (s, o) => {
            await s.all(o.deriv.fadeOut(), o.g.highlightNodes([KEEP, DROP], 'green'), ...[KEEP, DROP].flatMap((t) => o.rows['ABCD'.indexOf(t)].map((m) => m.recolor(C.green))));
            await show(o.merge);
          },
        },
        {
          say: 'Merge them into one final state that loops on both symbols. Three states remain: no recent one, just read a one, and seen two ones in a row.',
          do: async (s, o) => {
            await s.all(o.g.removeNode(DROP), ...o.rows['ABCD'.indexOf(DROP)].map((m) => m.recolor(C.muted)));
            await o.g.edgeLabel(KEEP, KEEP, MIN_LOOP);
          },
        },
        {
          say: 'An extra, if you want a systematic method. Split the states into final and not final, then keep splitting a group whenever two of its states move to different groups on some symbol; when nothing splits, merge each group.',
          do: async (s, o) => {
            await s.all(o.merge.fadeOut(), ...o.head.map((m) => m.fadeOut()), ...o.rows.flat().map((m) => m.fadeOut()));
            await o.legend.write();
            await show(o.extra);
            await s.stagger(o.rounds.map((m) => () => m.write()), 700);
          },
          hold: 2500,
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'minimal-proof',
      title: 'Proving three is the minimum',
      scene(s) {
        const lines = [
          `**One state** accepts both $${tt(P_L[0])}$ and $${tt(P_11[0])}$ or neither, but $${tt(P_L[0])} \\notin L$ and $${tt(P_11[0])} \\in L$.`,
          `**Two states** $s_0, s_1$: $${tt(P_L[0])} \\notin L$, so $s_0$ is not final; $${tt(P_11[0])} \\in L$, so $s_1$ is final.`,
          `$${tt(P_0[0])} \\notin L$ and $${tt(P_1[0])} \\notin L$, and $s_1$ is final, so $f(s_0, 0) = f(s_0, 1) = s_0$.`,
          `Then $${tt(P_11[0])}$ runs $s_0 \\to s_0 \\to s_0$: rejected, but $${tt(P_11[0])} \\in L$. Contradiction.`,
        ].map((t, i) => note(s, t, 60, 85 + 105 * i, { width: 500 }));
        const alt = note(s, `Or: $${DIST11.map(tt).join(', ')}$ are pairwise distinguishable ($z = ${tt(DIST11_TABLE[0][1])}$ for $${tt(DIST11[0])}, ${tt(DIST11[1])}$; $z = ${tt(DIST11_TABLE[1][2])}$ for the other two pairs).`, 60, 515, { width: 840, color: C.green });
        const g = s.graph({ x: 745, y: 300, nodes: { s0: [-110, 0], s1: [110, 0] }, labels: { s0: 's_0', s1: 's_1' }, directed: true, nodeR: 36, start: 's0', accept: ['s1'], visible: false });
        const stamp = s.stamp('impossible', { x: 745, y: 420, color: 'red', size: 30 });
        const rem = s.text('$L$: the bit strings that contain $\\mathtt{11}$', { x: 745, y: 95, size: 28, width: 320, color: C.muted, visible: false });
        return { lines, alt, g, stamp, rem };
      },
      steps: [
        {
          say: 'Finally, prove that no DFA with fewer than three states works. One state is out: it accepts every string or none, but the empty string is out of the language and $\\mathtt{11}${one one} is in.',
          do: (s, o) => s.all(show(o.lines[0]), show(o.rem)),
        },
        {
          say: 'Try two states. The empty string is rejected, so the start state $s_0${s zero} is not final; something is accepted, so $s_1${s one} is final.',
          do: async (s, o) => {
            await show(o.lines[1]);
            await show(o.g);
          },
        },
        {
          say: 'Now force the arrows with short strings. A single zero and a single one are both rejected, so both arrows out of $s_0${s zero} must stay at $s_0${s zero}.',
          do: async (s, o) => {
            await show(o.lines[2]);
            await o.g.addEdge('s0', 's0', { label: '0, 1', loop: 'up' });
          },
          hold: 2500,
        },
        {
          say: 'But then $\\mathtt{11}${one one} never leaves $s_0${s zero} and is rejected, a contradiction. Another route: the empty string, $1${one} and $\\mathtt{11}${one one} are pairwise distinguishable, which also gives three.',
          do: async (s, o) => {
            await show(o.lines[3]);
            await o.g.walk(['s0', 's0', 's0'], { color: 'red', gap: 80 });
            await o.stamp.slam();
            await show(o.alt);
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'blanks-mod3',
      kind: 'blanks',
      title: 'Force the arrows',
      say: 'Your turn. Run the same template on a new language.',
      prompt: 'Let $L$ be the bit strings whose number of $\\mathtt{1}$s is a multiple of $3$ ($\\lambda$, the empty string, has none). Suppose a DFA with states $s_0$ (start) and $s_1$ recognizes $L$. Follow the forced choices, then give the smallest number of states.',
      lines: [
        [`${tt(MOD3_PROOF[0][0])} ${inL(M3[0])} L, \\text{ so } s_0 \\text{ is}`, { id: 'b1', chips: ['\\text{final}', '\\text{not final}'], answer: M3_S0 }],
        [`${tt(MOD3_PROOF[1][0])} ${inL(M3[1])} L, \\text{ so } f(s_0, \\mathtt{1}) =`, { id: 'b2', chips: ['s_0', 's_1'], answer: M3_F01 }],
        [`${tt(MOD3_PROOF[2][0])} ${inL(M3[2])} L, \\text{ so } f(s_1, \\mathtt{1}) =`, { id: 'b3', chips: ['s_0', 's_1'], answer: M3_F11 }],
        [`\\text{then } ${tt(MOD3_PROOF[3][0])} \\text{ ends in}`, { id: 'b4', chips: ['s_0', 's_1'], answer: M3_F11 }],
        ['\\text{smallest number of states} =', { id: 'b5', answer: { type: 'number', value: M3_SIZE } }],
      ],
      solution: [
        `$\\lambda$ has no $\\mathtt{1}$s, and $0$ is a multiple of $3$, so the start state $s_0$ is final. Then $\\mathtt{1}$ is rejected, so its state is not final: $f(s_0, \\mathtt{1}) = s_1$, and $s_1$ is not final.`,
        `$\\mathtt{11}$ is rejected too, so $f(s_1, \\mathtt{1})$ is the non-final state $s_1$. Then $\\mathtt{111}$ also ends in $s_1$ and is rejected, but it has three $\\mathtt{1}$s, so it is in $L$. No two-state DFA works, and one state fails because $\\lambda \\in L$ and $\\mathtt{1} \\notin L$.`,
        `Three states suffice: count the $\\mathtt{1}$s mod $3$. Equivalently, $\\lambda, \\mathtt{1}, \\mathtt{11}$ are pairwise distinguishable: $$${tableTex(['', '1', '11'], M3_TABLE)}$$`,
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-dist',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the main argument into your own words.',
      prompt: 'Explain why two distinguishable strings can never lead a DFA to the same state, how that gives a lower bound on the number of states, and how it shows that a language like $\\{0^k1^k : k \\ge 0\\}$ is not regular.',
      points: [
        '$L/x$ is the set of suffixes $z$ with $xz \\in L$; $x$ and $y$ are distinguishable when some $z$ puts exactly one of $xz$, $yz$ in $L$.',
        'If $x$ and $y$ end in the same state $q$, then for every $z$ both $xz$ and $yz$ end where $z$ leads from $q$, so they get the same verdict: same state means $L/x = L/y$.',
        'With $k$ pairwise distinguishable strings and fewer than $k$ states, two strings would share a state (pigeonhole), so every DFA needs at least $k$ states.',
        'For $\\{0^k1^k\\}$, the strings $0^i$ are pairwise distinguishable (the suffix $1^i$ accepts $0^i$ and rejects $0^j$), so no finite number of states suffices.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• $L/x = \\{ z : xz \\in L \\}$; $x$ and $y$ are distinguishable when some $z$ puts exactly one of $xz$, $yz$ in $L$.', 85),
          recapItem(s, '• Distinguishable strings end in different states, so $k$ pairwise distinguishable strings force $k$ states.', 185),
          recapItem(s, '• Infinitely many pairwise distinguishable strings: not regular. $2^n$ of them: the subset blow-up is real.', 285),
          recapItem(s, '• Smallest DFA: build one, merge states with the same suffixes, then rule out one state fewer.', 385),
          recapItem(s, 'Next: machines with more memory than a finite set of states.', 490, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'The set $L/x${L after x} collects the suffixes that complete $x${x}, and two strings are distinguishable when some suffix completes exactly one of them.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Distinguishable strings must reach different states, so $k${k} of them force at least $k${k} states.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Infinitely many of them means the language is not regular, and two to the $n${n} of them is why the subset construction can blow up.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'To find a smallest DFA, build one, merge states that accept the same suffixes, and prove that one state fewer cannot work.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: what happens when a machine gets more memory than a finite set of states.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
