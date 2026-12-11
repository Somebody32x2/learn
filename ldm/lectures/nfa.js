/**
 * Lecture 46 · Nondeterminism and the subset construction (ldm/PLAN.md). CSE 2400 schedule: Dec 3.
 *
 * Beat design:
 *   guess         an NFA for "ends in 01": two moves on one symbol, none from r; trace 1001 by sets of states
 *   define        the 5-tuple with f : S × Σ → P(S), the table of sets (∅ allowed); every DFA is an NFA
 *   accept        every path for 1001 (one accepts, one stops in p, one gets stuck); rejection; sets t^(i) by union
 *   try-trace     the set of states an NFA for "contains 10" can be in after 1101
 *   design        recipes: wait loop + chain spelling 110, with or without a loop at the end (contains / ends with)
 *   finite        the commands {cd, cp, cat}: one path per word, missing moves reject; cpa dies completely
 *   subset        the construction (T = P(S), f' as a union, t0 = {s0}, F'); reachable subsets of the 01 NFA only
 *   wo-subset     count the reachable subsets of a random three-state NFA (generate)
 *   correct       the trellis of t^(i) for 1001: paths stay inside the columns; an accepting path built backwards
 *   nth-end       n-th symbol from the end is 1: n + 1 NFA states, 2^n reachable subsets (one per tail of n bits)
 *   lower-bound   any DFA needs 2^n states: two n-bit strings share a state, differ at position i, append 1^(n−i)
 *   wo-suffix     the shortest run of 1s that separates two n-bit strings (generate)
 *   explain-subset   why the construction is correct both ways, and why its size cannot always be avoided
 *   recap         the ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';
import { machine, reach, accepts, edges, isDFA, strings, step } from '../model/automata.js';
import {
  subsetConstruction, setTex, trellis, paths, nthFromEnd, nthPred, lastBitsSubset, separate, shortestOnes,
  E01, N2, CONTAINS, ENDS, PATTERN, WORDS, WORD_SET, E01_SUB,
} from '../model/subset.js';

// ---------------------------------------------------------------- data (pure)

const tt = (w) => (w === '' ? '\\lambda' : `\\mathtt{${w}}`);
const arrowRun = (states, x, label = (q) => q) => states.map((q, i) => (i === 0 ? label(q) : `\\xrightarrow{${x[i - 1]}} ${label(q)}`)).join(' ');
const setRun = (sets, x) => sets.map((t, i) => (i === 0 ? setTex(t) : `\\xrightarrow{${x[i - 1]}} ${setTex(t)}`)).join(' ');
const gEdges = (M, opts = {}) => edges(M).map(([a, b, l]) => [a, b, l, { ...(a === b ? { loop: 'up' } : {}), ...(opts[`${a}>${b}`] ?? {}) }]);
/** One line of work: the move of a whole set on symbol a, as the union of its members' moves. */
const unionTex = (M, set, a, lhs, labels = {}, wrap = (r) => r) => {
  const res = wrap(setTex(step(M, set, a), labels));
  if (!set.length) return `${lhs} = ${res}`;
  const fs = set.map((q) => `f(${labels[q] ?? q}, ${a})`).join(' \\cup ');
  if (set.length === 1) return `${lhs} = ${fs} = ${res}`;
  return `${lhs} = ${fs} = ${set.map((q) => setTex(M.delta[q][a], labels)).join(' \\cup ')} = ${res}`;
};
/** The lines t^(i+1) = … for a run on x. */
const runWork = (M, x, labels = {}) => reach(M, x).slice(0, -1).map((set, i) => unionTex(M, set, x[i], `t^{(${i + 1})}`, labels));
/** The subset construction's work, row by row: [[line for 0, line for 1], …]; mark(set) dresses each new set. */
const subsetWork = (M, sub, mark) => {
  const seen = new Set(['t0']);
  return sub.T.map((t) => M.alphabet.map((a) => {
    const to = sub.D.delta[t][a][0];
    const fresh = !seen.has(to);
    seen.add(to);
    return unionTex(M, sub.sets[t], a, `f'(${setTex(sub.sets[t])}, ${a})`, {}, fresh ? mark : undefined);
  }));
};

// guess, define, accept: E01 = strings ending in 01
const G_X = '1001';
const G_SETS = reach(E01, G_X);
const G_OK = accepts(E01, G_X);
const E01_TABLE = (() => {
  const cell = (s, a) => `\\part{${s}${a}}{${setTex(E01.delta[s][a])}}`;
  const rows = E01.states.map((s) => `${s} & ${E01.alphabet.map((a) => cell(s, a)).join(' & ')}`);
  return `\\begin{array}{c|cc} f & 0 & 1 \\\\ \\hline ${rows.join(' \\\\ ')} \\end{array}`;
})();
const P0 = E01.delta.p['0'];
const R0 = E01.delta.r['0'];
if (P0.length !== 2 || R0.length !== 0) throw new Error('nfa: the table claims');
const ACC_PATHS = paths(E01, G_X);
const ACC_GOOD = ACC_PATHS.findIndex((p) => !p.dead && E01.finals.includes(p.states.at(-1)));
const pathTex = ({ states, dead }) => {
  const body = arrowRun(states, G_X);
  if (dead) return `${body} \\xrightarrow{${G_X[states.length - 1]}} \\col{red}{\\text{stuck}}`;
  return `${body} \\quad ${E01.finals.includes(states.at(-1)) ? '\\col{green}{\\text{final}}' : '\\col{muted}{\\text{not final}}'}`;
};
if (ACC_PATHS.length !== 3 || ACC_GOOD < 0 || ACC_PATHS.filter((p) => p.dead).length !== 1) throw new Error('nfa: path list for 1001');
const REJ_X = '0110';
const REJ_SETS = reach(E01, REJ_X);
if (accepts(E01, REJ_X)) throw new Error('nfa: 0110 should be rejected');
const REJ_WORK = runWork(E01, REJ_X);

// try-trace: N2 = strings containing 10
const T_X = '1101';
const T_SET = reach(N2, T_X).at(-1);
const T_CHOICES = [
  { id: 'a', set: ['w'], why: 'That is only the lucky path. The NFA can also still be in $u$ and $v$: they stay in the set as well.' },
  { id: 'b', set: ['u', 'v'], why: 'This drops $w$, but once a path reaches $w$ it loops there on every symbol, so $w$ stays in the set.' },
  { id: 'c', set: ['u', 'v', 'w'], why: 'Right: $u$ always survives, the last 1 lets $u$ guess $v$ again, and $w$ loops.' },
  { id: 'd', set: ['v', 'w'], why: 'State $u$ has a move on both symbols, including a loop, so it is never dropped.' },
];
const T_ANSWER = T_CHOICES.find((c) => c.set.join() === T_SET.join()).id;
if (T_CHOICES.filter((c) => c.set.join() === T_SET.join()).length !== 1) throw new Error('nfa: try-trace choices');
const T_STEPS = reach(N2, T_X);
const T_WORK = runWork(N2, T_X);

// design: contains / ends with 110, tested on 1101
const D_X = '1101';
const D_C = reach(CONTAINS, D_X).at(-1);
const D_E = reach(ENDS, D_X).at(-1);
const D_C_OK = accepts(CONTAINS, D_X);
const D_E_OK = accepts(ENDS, D_X);
if (!D_C_OK || D_E_OK) throw new Error('nfa: design verdicts');
const cLabels = Object.fromEntries(CONTAINS.states.map((s, i) => [s, `c_${i}`]));
const C_POS = { c0: [-270, 0], c1: [-90, 0], c2: [90, 0], c3: [270, 0] };
const D_RUN = reach(CONTAINS, D_X);
const D_RUN_E = reach(ENDS, D_X);
if (D_RUN.slice(0, -1).some((t, i) => t.join() !== D_RUN_E[i].join())) throw new Error('nfa: design runs share their prefix');
const runTail = (sets) => `\\dots ${sets.slice(-3).map((t, i) => `\\xrightarrow{${D_X.at(i - 3)}} ${setTex(t, cLabels)}`).join(' ')}`;
const D_RUN_C_TEX = runTail(D_RUN);
const D_RUN_E_TEX = runTail(D_RUN_E);

// finite: {cd, cp, cat}
const F_YES = 'cat';
const F_NO = 'cpa';
const F_YES_SETS = reach(WORDS, F_YES);
const F_NO_SETS = reach(WORDS, F_NO);
if (!accepts(WORDS, F_YES) || F_NO_SETS.at(-1).length !== 0 || F_NO_SETS.at(-2).length === 0) throw new Error('nfa: finite traces');
const W_POS = { s: [-310, 0], x: [-80, -100], y: [-80, 100], z: [130, 100], f: [320, 0] };

// subset: the reachable part of P({p, q, r})
const SUB = E01_SUB;
const SUB_FULL = 2 ** E01.states.length;
const SUB_LABEL = Object.fromEntries(SUB.T.map((t) => [t, setTex(SUB.sets[t]).replace(/\\/g, '')]));
const subTable = (k) => {
  const rows = SUB.T.slice(0, k).map((t) => `${setTex(SUB.sets[t])} & ${E01.alphabet.map((a) => setTex(SUB.sets[SUB.D.delta[t][a][0]])).join(' & ')}`);
  return `\\begin{array}{c|cc} f' & 0 & 1 \\\\ \\hline ${rows.join(' \\\\ ')} \\end{array}`;
};
const SUB_WORK = subsetWork(E01, SUB, (r) => `\\col{yellow}{${r}}`);
// the narration names these: {p} →0 {p, q} (new), {p, q} →1 {p, r} (new), {p, r} adds nothing
if (SUB.sets.t1.join() !== 'p,q' || SUB.sets.t2.join() !== 'p,r' || SUB.D.delta.t0['0'][0] !== 't1' || SUB.D.delta.t1['1'][0] !== 't2') throw new Error('nfa: subset discovery order');
const SUB_FINAL = SUB.D.finals;
if (SUB_FINAL.length !== 1) throw new Error('nfa: one final subset');
const SUB_EDGE_OPTS = { 't0>t0': { loop: 'down' } };

// correct: the trellis for 1001
const TR = trellis(E01, G_X);
const TR_DX = 170;
const TR_ROW = { p: -90, q: 0, r: 90 };
const trId = (s, i) => `${s}${i}`;
const TR_NODES = Object.fromEntries(TR.cols.flatMap((col, i) => col.map((s) => [trId(s, i), [(i - 2) * TR_DX, TR_ROW[s]]])));
const TR_LABELS = Object.fromEntries(TR.cols.flatMap((col, i) => col.map((s) => [trId(s, i), s])));
const TR_EDGES = TR.moves.map(([i, s, t]) => [trId(s, i), trId(t, i + 1)]);
const TR_STAY = G_X.split('').map((_, i) => [trId('p', i), trId('p', i + 1)]);
const TR_BACK = (() => {
  const path = ACC_PATHS[ACC_GOOD].states;
  const out = [];
  for (let i = path.length - 1; i > 0; i--) out.push([trId(path[i - 1], i - 1), trId(path[i], i)]);
  return out;
})();
const TR_BACK_TEX = arrowRun(ACC_PATHS[ACC_GOOD].states, G_X);
if (!TR_STAY.every(([a, b]) => TR_EDGES.some(([c, d]) => a === c && b === d))) throw new Error('nfa: trellis stay path');

// nth-end: third from the end
const NTH = 3;
const NM = nthFromEnd(NTH);
const N_LABELS = Object.fromEntries(NM.states.map((s, i) => [s, `q_${i}`]));
const N_TAILS = strings(['0', '1'], NTH).filter((w) => w.length === NTH);
const N_SUB = subsetConstruction(NM);
const tailRow = (w) => `\\mathtt{${w}} \\mapsto ${setTex(lastBitsSubset(NTH, w), N_LABELS)}`;
const N_SIZES = [3, 10].map((n) => ({ n, nfa: nthFromEnd(n).states.length, dfa: subsetConstruction(nthFromEnd(n)).T.length }));
if (N_SUB.T.length !== 2 ** NTH || N_SIZES.some((r) => r.nfa !== r.n + 1 || r.dfa !== 2 ** r.n)) throw new Error('nfa: blow-up sizes');
if (new Set(N_TAILS.map((w) => reach(NM, w).at(-1).join())).size !== N_TAILS.length) throw new Error('nfa: tails give distinct sets');
const N_TRACE_X = '101';
const N_TRACE = reach(NM, N_TRACE_X);
const N_TRACE_TEX = `\\mathtt{${N_TRACE_X}}: \\ ${N_TRACE.map((t, i) => (i === 0 ? setTex(t, N_LABELS) : `\\xrightarrow{${N_TRACE_X[i - 1]}} ${setTex(t, N_LABELS)}`)).join(' ')}`;
if (N_TRACE.at(-1).join() !== 'q0,q1,q3') throw new Error('nfa: trace of 101');

// lower-bound: 101 and 111
const LB_X = '101';
const LB_Y = '111';
const LB = separate(NTH, LB_X, LB_Y);
if (LB.inX === LB.inY || shortestOnes(NTH, LB_X, LB_Y) !== LB.k) throw new Error('nfa: lower-bound example');
const markAt = (w, j, col) => [...w].map((c, idx) => (idx === j ? `\\col{${col}}{${c}}` : c)).join('');
const LB_J = NTH - LB.i; // index from the left of the differing symbol

// wo-subset: a random three-state NFA over {0, 1}, start p, final r
const SUBS3 = [[], ['p'], ['q'], ['r'], ['p', 'q'], ['p', 'r'], ['q', 'r']];
const nfa3 = (delta) => machine({ states: ['p', 'q', 'r'], alphabet: ['0', '1'], start: 'p', finals: ['r'], delta });
const goodWorkout = (M) => {
  const sub = subsetConstruction(M);
  return !isDFA(M) && sub.T.length >= 4 && sub.T.length <= 6 && sub.D.finals.length > 0 && sub.D.finals.length < sub.T.length;
};
function subsetItem(M) {
  const sub = subsetConstruction(M);
  const nfaTable = `\\begin{array}{c|cc} f & 0 & 1 \\\\ \\hline ${M.states.map((s) => `${s} & ${setTex(M.delta[s]['0'])} & ${setTex(M.delta[s]['1'])}`).join(' \\\\ ')} \\end{array}`;
  const rows = sub.T.map((t) => `${setTex(sub.sets[t])}${sub.D.finals.includes(t) ? '^{\\star}' : ''} & ${M.alphabet.map((a) => setTex(sub.sets[sub.D.delta[t][a][0]])).join(' & ')}`);
  const dfaTable = `\\begin{array}{c|cc} f' & 0 & 1 \\\\ \\hline ${rows.join(' \\\\ ')} \\end{array}`;
  const first = sub.sets.t0;
  const n = sub.T.length;
  const hasEmpty = sub.T.some((t) => sub.sets[t].length === 0);
  const work = subsetWork(M, sub, (r) => `${r} \\ \\text{(new)}`).flat().map((line) => `- $${line}$`).join('\n');
  return {
    prompt: `An NFA has states $p, q, r$, alphabet $\\{0, 1\\}$, start state $p$ and final state $r$, with this transition table: $$${nfaTable}$$ Apply the subset construction, building only the subsets reachable from $\\{p\\}$ (count $\\varnothing$ too if it shows up). How many states does the resulting DFA have?`,
    answer: { type: 'number', value: n },
    hints: [
      `Start with $t_0 = \\{p\\}$. Its moves are $f'(t_0, 0) = ${setTex(sub.sets[sub.D.delta.t0['0'][0]])}$ and $f'(t_0, 1) = ${setTex(sub.sets[sub.D.delta.t0['1'][0]])}$.`,
      'For each new set, take the union of the rows of its members, once for 0 and once for 1. Stop when no new set appears.',
    ],
    solution: [
      `Begin with $t_0 = ${setTex(first)}$ and take every new set in turn; the move on $\\sigma$ is the union of $f(s, \\sigma)$ over the members $s$:\n\n${work}`,
      `Collect one row per set. Starred rows meet $F = \\{r\\}$ (they contain $r$): $$${dfaTable}$$`,
      `No new sets appear, so the DFA has $${n}$ states${hasEmpty ? ', one of them $\\varnothing$, a trap state the NFA never needed' : ''}, out of the $2^3 = 8$ subsets of $\\{p, q, r\\}$. Its final states are the ${sub.D.finals.length} starred sets.`,
    ],
  };
}
const WS_FIXED = nfa3({ p: { 0: ['p', 'q'], 1: ['p'] }, q: { 0: ['r'], 1: ['r'] }, r: { 1: ['p'] } });
if (!goodWorkout(WS_FIXED)) throw new Error('nfa: fixed subset workout');

// wo-suffix: two n-bit strings, the shortest separating run of 1s
function suffixItem({ n, x, y }) {
  const r = separate(n, x, y);
  if (shortestOnes(n, x, y) !== r.k) throw new Error('nfa: shortest suffix');
  const j = n - r.i;
  const ones = r.k === 0 ? '\\lambda' : `1^{${r.k}}`;
  return {
    prompt: `Let $L_{${n}}$ be the bit strings whose ${n}th symbol from the end is $1$. A DFA for $L_{${n}}$ reads $x = ${tt(x)}$ and $y = ${tt(y)}$ and ends in the same state for both. Find the smallest $k \\ge 0$ such that exactly one of $x1^k$ and $y1^k$ is in $L_{${n}}$; this shows the two strings cannot share a state. ($x1^k$ is $x$ followed by $k$ ones; $1^0 = \\lambda$, the empty string.)`,
    answer: { type: 'number', value: r.k },
    hints: [
      `Appending $k$ symbols moves every symbol $k$ places further from the end. You need a position where $x$ and $y$ differ to land exactly ${n}th from the end.`,
      `Count positions from the end. The differing position farthest from the end is position $${r.i}$.`,
    ],
    solution: [
      `Compare from the left: $x = ${tt(markAt(x, j, 'red'))}$ and $y = ${tt(markAt(y, j, 'red'))}$ first differ at position $i = ${r.i}$ from the end.`,
      `Append $1^{n - i} = 1^{${n} - ${r.i}} = ${r.k === 0 ? '1^0 = \\lambda' : ones}$. The marked symbol is now the ${n}th from the end: $${tt(markAt(r.xz, j, 'red'))}$ is ${r.inX ? '' : 'not '}in $L_{${n}}$ and $${tt(markAt(r.yz, j, 'red'))}$ is ${r.inY ? '' : 'not '}in $L_{${n}}$. So $k = ${r.k}$.`,
      r.k === 0
        ? 'Here no suffix is needed: $x$ and $y$ already get different answers.'
        : `A smaller $k$ puts a position farther from the end into the ${n}th slot, and there $x$ and $y$ agree, so both get the same answer.`,
    ],
  };
}
const WX_FIXED = { n: 4, x: '0110', y: '0011' };

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 32, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 60, y, size: 30, anchor: [0, 0.5], width: 850, align: 'left', color, visible: false });

const e01Graph = (s, { x = 480, y = 190, r = 44, size = 34, edgeSize = 30, dx = 260, visible = false } = {}) =>
  s.graph({ x, y, nodes: { p: [-dx, 0], q: [0, 0], r: [dx, 0] }, edges: gEdges(E01), directed: true, nodeR: r, size, edgeSize, start: 'p', accept: E01.finals, visible });

/** Reads x on a tape while the graph lights the set of states the NFA can be in. */
async function traceSets(s, g, t, sets, { color = 'yellow', duration = 600, labels = {} } = {}) {
  await g.highlightNodes(sets[0], color);
  for (let k = 1; k < sets.length; k++) {
    await g.clear();
    await s.all(t.moveHead(k, { duration }), t.dim(k), t.setState(setTex(sets[k], labels)), sets[k].length ? g.highlightNodes(sets[k], color) : s.wait(duration));
  }
}
/** Lights the reachable sets one after another (no tape), writing a line alongside. */
async function lightSets(s, g, sets, line, { color = 'yellow', gap = 650 } = {}) {
  await s.all(g.highlightNodes(sets[0], color), line.write({ duration: gap * sets.length }));
  for (let k = 1; k < sets.length; k++) {
    await g.clear();
    if (sets[k].length) await g.highlightNodes(sets[k], color);
    else await s.wait(gap);
  }
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'nfa',
  title: 'Nondeterminism and the subset construction',
  goals: [
    'Read an NFA as a 5-tuple whose transition function returns a set of states, possibly empty',
    'Decide acceptance by tracking the set of reachable states, and design NFAs for patterns and finite sets',
    'Convert an NFA to a DFA with the subset construction, building only the reachable subsets, and explain why it is correct',
    'Show that the n-th symbol from the end needs only n + 1 NFA states but at least 2^n DFA states',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'guess',
      title: 'A machine that may guess',
      scene(s) {
        const g = e01Graph(s);
        const t = s.tape({ x: 290, y: 420, cells: [...G_X], cell: 80, size: 34, head: 0, state: setTex(G_SETS[0]), ends: false, visible: false });
        const stamp = s.stamp(G_OK ? 'accepted' : 'rejected', { x: 700, y: 420, color: G_OK ? 'green' : 'red' });
        const two = note(s, 'two moves on $0$', 220, 300, { color: C.yellow });
        const none = note(s, 'no moves at all', 740, 300, { color: C.red });
        return { g, t, stamp, two, none };
      },
      steps: [
        {
          say: 'This machine is meant to accept the bit strings that end in zero one. But look closely: from p, a zero has two arrows, and from r there are no arrows at all.',
          do: async (s, o) => {
            await o.g.build({ gap: 250 });
            await s.all(o.g.highlightEdges([['p', 'p'], ['p', 'q']], 'yellow'), o.two.fadeIn());
            await s.all(o.g.highlightNodes('r', 'red'), o.none.fadeIn());
          },
        },
        {
          say: 'Read it as a guesser. State p just waits; on a zero it may guess that this zero starts the final zero one and jump to q, and then a one takes it to r.',
          do: async (s, o) => {
            await s.all(o.g.clear(), o.two.fadeOut(), o.none.fadeOut());
            await o.g.walk(['p', 'q', 'r'], { color: 'green' });
          },
        },
        {
          say: 'Instead of guessing, keep every option alive. Reading $1001${one zero zero one}, the set of possible states goes p, then p, then p and q, again p and q, and finally p and r.',
          do: async (s, o) => {
            await o.g.clear();
            await o.t.fadeIn({ shift: [0, 0] });
            await traceSets(s, o.g, o.t, G_SETS);
          },
          hold: 2500,
        },
        {
          say: 'The last set contains r, a final state. So some sequence of guesses works, and the string is accepted.',
          do: (s, o) => o.stamp.slam(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'define',
      title: 'Nondeterministic finite automata',
      scene(s) {
        const card = s.defCard({
          y: 140,
          width: 860,
          body: 'An **NFA** is a 5-tuple $(S, \\Sigma, f, s_0, F)$ as for a DFA, except that $f : S \\times \\Sigma \\to \\mathcal{P}(S)$: each move gives a *set* of next states, possibly empty.',
          visible: false,
        });
        const table = tc(s, E01_TABLE, 240, 402, { size: 36 });
        const parts = note(s, '$\\mathcal{P}(S)$: the power set of $S$, all its subsets', 480, 268, { size: 28 });
        const two = tl(s, `f(p, 0) = ${setTex(P0)} \\ \\text{ two moves}`, 470, 322, { color: C.yellow });
        const none = tl(s, `f(r, 0) = ${setTex(R0)} \\ \\text{ no move}`, 470, 402, { color: C.red });
        const dfa = tl(s, '\\text{DFA: every } f(s, \\sigma) = \\{t\\}', 470, 482, { color: C.blue });
        const every = note(s, 'So every DFA is also an NFA.', 470, 545, { anchor: [0, 0.5], color: C.ink });
        return { card, table, parts, two, none, dfa, every };
      },
      steps: [
        {
          say: 'An NFA has the same five parts as a DFA: states, an alphabet, a transition function, a start state and final states. Only the type of f changes: it returns a set of states, a member of the power set of S.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.parts.fadeIn();
          },
          hold: 3000,
        },
        {
          say: 'As a table, every cell holds a set. The cell for p and zero holds p and q: two possible moves.',
          do: async (s, o) => {
            await o.table.write({ duration: 1400 });
            await s.all(s.ring([o.table, 'p0'], { color: 'yellow' }), o.two.write());
          },
          hold: 2500,
        },
        {
          say: 'A cell may also be empty. In state r nothing is allowed, so $f(r, 0)${f of r and zero} is the empty set.',
          do: async (s, o) => {
            await s.all(s.ring([o.table, 'r0'], { color: 'red' }), o.none.write());
          },
        },
        {
          say: 'A DFA is the special case where every cell holds exactly one state. So every DFA is already an NFA, and whatever a DFA recognizes, an NFA can too.',
          do: async (s, o) => {
            await o.dfa.write();
            await o.every.fadeIn();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'accept',
      title: 'Accepted when some path works',
      scene(s) {
        const rows = ACC_PATHS.map((p, i) => tc(s, pathTex(p), 480, 62 + 66 * i, { size: 36 }));
        const rule = s.text('**Accepted**: some legal path ends in $F$. **Rejected**: none does, even if every path gets stuck.', { x: 480, y: 292, size: 30, width: 840, visible: false });
        const rej = tc(s, setRun(REJ_SETS, REJ_X), 450, 100, { size: 36 });
        const stamp = s.stamp('rejected', { x: 480, y: 190, color: 'red' });
        const formula = tc(s, 't^{(0)} = \\{s_0\\}, \\qquad t^{(i+1)} = \\bigcup_{s \\in t^{(i)}} f(s, x_{i+1})', 480, 190, { size: 36 });
        const work = REJ_WORK.map((w, i) => tl(s, w, 150, 270 + 52 * i, { size: 32 }));
        const end = s.text('Accept when $t^{(n)}$ meets $F$ (shares a state with it). So $\\lambda$, the empty string, is accepted when $s_0 \\in F$.', { x: 480, y: 510, size: 30, width: 840, color: C.muted, visible: false });
        return { rows, rule, rej, stamp, formula, work, end };
      },
      steps: [
        {
          say: 'List every way to read $1001${one zero zero one}. One path stays in p the whole time. Another jumps to q too early: the next zero has no move from q, so that path is stuck.',
          do: (s, o) => s.stagger(o.rows.map((r) => () => r.write()), 700),
          hold: 2500,
        },
        {
          say: 'The remaining path ends in r, a final state, so the NFA accepts. One good path is enough; the failed ones do not count against the string.',
          do: async (s, o) => {
            o.goodRing = await s.ring(o.rows[ACC_GOOD], { color: 'green' });
            await o.rule.fadeIn();
          },
        },
        {
          say: 'Rejection needs every path to fail. Rather than list paths, track sets: for $0110${zero one one zero} the sets never contain r at the end, so the string is rejected.',
          do: async (s, o) => {
            await s.all(...o.rows.map((r) => r.fadeOut()), o.goodRing.fadeOut());
            await o.rej.write({ duration: 1800 });
            await o.stamp.slam();
          },
        },
        {
          say: 'Each set is the union of the moves out of the previous set. That is one set per symbol, no matter how many paths branch underneath.',
          do: async (s, o) => {
            await s.all(o.stamp.fadeOut(), o.rule.fadeOut());
            await o.formula.write();
          },
          hold: 2500,
        },
        {
          say: 'Here is that rule at work on $0110${zero one one zero}. From p alone, a zero gives p and q. Then one takes the union: p goes to p and q goes to r. From p and r, a one leaves only p, and the last zero gives p and q again.',
          do: (s, o) => s.stagger(o.work.map((w) => () => w.write()), 1500),
          hold: 3000,
        },
        {
          say: 'After the last symbol, accept when the set holds a final state. With no symbols at all the set is just the start state, so the empty string is accepted exactly when s zero is final.',
          do: (s, o) => o.end.fadeIn(),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-trace',
      kind: 'try',
      title: 'Your turn',
      say: 'Pause and try this. Keep the whole set of states, not one path.',
      prompt: `The NFA in the figure accepts the bit strings that contain $10$. It starts in $u$ and $w$ is final. Which set of states can it be in after reading $${tt(T_X)}$?`,
      figure(s) {
        s.graph({ x: 480, y: 330, nodes: { u: [-300, 0], v: [0, 0], w: [300, 0] }, edges: gEdges(N2), directed: true, nodeR: 52, size: 56, edgeSize: 54, start: 'u', accept: N2.finals, visible: true });
      },
      answer: { type: 'choice', value: T_ANSWER },
      choices: T_CHOICES.map((c) => ({ id: c.id, label: `$${setTex(c.set)}$`, why: c.why })),
      hint: 'Start from $\\{u\\}$ and apply each symbol to every state in the current set.',
      solution: [
        `Start with $t^{(0)} = \\{u\\}$ and take the union of the moves of every state in the set:\n\n${T_WORK.map((w) => `- $${w}$`).join('\n')}`,
        `So the sets go $${setRun(T_STEPS, T_X)}$.`,
        `The second $1$ kills the path in $v$ (no move on $1$), but $u$ guesses $v$ again. The last set contains the final state $w$, so $${tt(T_X)}$ is accepted.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'design',
      title: 'Recipes: contains and ends with',
      scene(s) {
        const mk = (M, y) => s.graph({ x: 560, y, nodes: C_POS, labels: cLabels, edges: gEdges(M), directed: true, nodeR: 34, size: 30, start: 'c0', accept: M.finals, visible: false });
        const gc = mk(CONTAINS, 170);
        const ge = mk(ENDS, 400);
        const lc = s.text(`contains $${PATTERN}$`, { x: 110, y: 170, size: 30, width: 150, visible: false });
        const le = s.text(`ends with $${PATTERN}$`, { x: 110, y: 400, size: 30, width: 150, visible: false });
        const vc = s.text(D_C_OK ? 'accepts' : 'rejects', { x: 110, y: 242, size: 30, color: D_C_OK ? C.green : C.red, visible: false });
        const ve = s.text(D_E_OK ? 'accepts' : 'rejects', { x: 110, y: 472, size: 30, color: D_E_OK ? C.green : C.red, visible: false });
        const runC = tl(s, D_RUN_C_TEX, 190, 245, { size: 30, color: C.green });
        const runE = tl(s, D_RUN_E_TEX, 190, 490, { size: 30, color: C.red });
        const end = s.text('Wrong guesses just die: no fallback arrows, no trap state.', { x: 480, y: 545, size: 30, width: 840, color: C.muted, visible: false });
        return { gc, ge, lc, le, vc, ve, runC, runE, end };
      },
      steps: [
        {
          say: 'To accept strings that contain one one zero: wait in a loop at the start, guess where the pattern begins, spell it out along a chain, and loop at the end, since anything may follow.',
          do: async (s, o) => {
            await o.lc.fadeIn();
            await o.gc.build({ gap: 200 });
          },
        },
        {
          say: 'Ends with one one zero is the same chain without the final loop. If any symbol arrives after the pattern, that guess has nowhere to go.',
          do: async (s, o) => {
            await o.le.fadeIn();
            await o.ge.build({ gap: 200 });
          },
        },
        {
          say: 'Feed both $1101${one one zero one}. The contains machine keeps its guess in the last state and accepts; the ends-with machine loses that guess on the final one, and rejects.',
          do: async (s, o) => {
            await lightSets(s, o.gc, D_RUN, o.runC, { color: 'green' });
            await o.vc.fadeIn();
            await lightSets(s, o.ge, D_RUN_E, o.runE, { color: 'red' });
            await o.ve.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'A DFA for these languages has to work out where to fall back after a mismatch. The NFA never does: missing moves simply end a path.',
          do: (s, o) => o.end.fadeIn(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'finite',
      title: 'A finite set of strings',
      scene(s) {
        const g = s.graph({ x: 480, y: 190, nodes: W_POS, edges: gEdges(WORDS), directed: true, nodeR: 34, size: 30, start: 's', accept: WORDS.finals, visible: false });
        const set = tc(s, `L = \\{${WORD_SET.map(tt).join(', ')}\\}`, 700, 50, { size: 32 });
        const yes = tl(s, `${tt(F_YES)}: \\ ${setRun(F_YES_SETS, F_YES)}`, 70, 375, { color: C.green, size: 36 });
        const no = tl(s, `${tt(F_NO)}: \\ ${setRun(F_NO_SETS, F_NO)}`, 70, 450, { color: C.red, size: 36 });
        const end = s.text('A DFA would also need a trap state, "hell", for every other string.', { x: 480, y: 535, size: 30, width: 840, color: C.muted, visible: false });
        return { g, set, yes, no, end };
      },
      steps: [
        {
          say: 'A shell accepts exactly three commands: c d, c p and cat. Give each word its own path from the start. The paths for c d and cat both begin with c, so the start has two moves on c.',
          do: async (s, o) => {
            await o.set.write();
            await o.g.build({ gap: 220 });
          },
        },
        {
          say: 'Reading cat, the set goes from s, to x and y, to z, to f. It ends in the final state: accepted.',
          do: (s, o) => lightSets(s, o.g, F_YES_SETS, o.yes, { color: 'green' }),
        },
        {
          say: 'Reading c p a: after c p the set is just f, and f has no moves at all. The set becomes empty. No path survives, so the string is rejected.',
          do: async (s, o) => {
            await o.g.clear();
            await lightSets(s, o.g, F_NO_SETS, o.no, { color: 'red' });
          },
        },
        {
          say: 'Every finite set works this way: one path per word, no loops. A DFA for the same set would need a trap state, often called hell, to catch everything else.',
          do: async (s, o) => {
            await o.g.clear();
            await o.end.fadeIn();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'subset',
      title: 'From an NFA to a DFA',
      scene(s) {
        const card = s.defCard({
          y: 152,
          width: 860,
          kind: 'theorem',
          title: 'Subset construction',
          body: "From an NFA $(S, \\Sigma, f, s_0, F)$ build the DFA $(T, \\Sigma, f', t_0, F')$: $T = \\mathcal{P}(S)$, $f'(t, \\sigma) = \\bigcup_{s \\in t} f(s, \\sigma)$, $t_0 = \\{s_0\\}$, and $F'$ = the sets $t$ that meet $F$.",
          visible: false,
        });
        const parts = note(s, '$\\mathcal{P}(S)$: all subsets of $S$; $\\ t$ meets $F$: $t \\cap F \\ne \\varnothing$', 480, 305, { size: 28 });
        const table = tc(s, subTable(1), 262, 205, { size: 34, anchor: [0.5, 0] });
        const work = SUB_WORK.map((pair) => pair.map((w, j) => tl(s, w, 70, 440 + 55 * j, { size: 30 })));
        const g = s.graph({
          x: 700, y: 300, nodes: { t0: [-150, 60], t1: [0, -90], t2: [150, 60] }, labels: SUB_LABEL, edges: gEdges(SUB.D, SUB_EDGE_OPTS),
          directed: true, nodeR: 46, size: 30, start: 't0', visible: false,
        });
        const count = note(s, `$${SUB.T.length}$ of the $2^3 = ${SUB_FULL}$ subsets are reachable.`, 262, 480, { color: C.ink, width: 400 });
        return { card, parts, table, work, g, count };
      },
      steps: [
        {
          say: 'The sets we have been tracking can themselves be the states of a DFA. Its states are subsets of S, a move takes the union of the NFA moves, it starts at the set holding s zero, and a set is final when it meets F.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.parts.fadeIn();
          },
          hold: 3500,
        },
        {
          say: 'Build it for the zero one machine, starting from the set holding p. From p, a zero leads to p and q, a new set, and a one leads back to p.',
          do: async (s, o) => {
            await s.all(o.card.fadeOut(), o.parts.fadeOut());
            await o.table.write({ duration: 1000 });
            await s.stagger(o.work[0].map((w) => () => w.write()), 900);
          },
          hold: 2500,
        },
        {
          say: 'The new set p and q gets its own row, and each of its moves is a union. On zero, p gives p and q while q gives nothing: p and q again. On one, p gives p and q gives r: p and r, another new set.',
          do: async (s, o) => {
            await s.all(...o.work[0].map((w) => w.fadeOut()), o.table.swap(subTable(2)));
            await s.stagger(o.work[1].map((w) => () => w.write()), 1200);
          },
          hold: 3000,
        },
        {
          say: 'Last, the row for p and r. A zero gives p and q, and a one gives p: both are sets we already have.',
          do: async (s, o) => {
            await s.all(...o.work[1].map((w) => w.fadeOut()), o.table.swap(subTable(3)));
            await s.stagger(o.work[2].map((w) => () => w.write()), 1200);
          },
          hold: 2500,
        },
        {
          say: 'Stop when no new set appears. Drawn as a diagram, this is an ordinary DFA: exactly one arrow per symbol out of every state.',
          do: async (s, o) => {
            await s.all(...o.work[2].map((w) => w.fadeOut()));
            await o.g.build({ gap: 250 });
          },
        },
        {
          say: 'Only three of the eight subsets ever show up, so build only those. The set p and r contains the final state r, which makes it the only final state.',
          do: async (s, o) => {
            await s.all(o.g.setAccept(SUB_FINAL[0], true), o.g.highlightNodes(SUB_FINAL[0], 'green'));
            await o.count.fadeIn();
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-subset',
      kind: 'workout',
      title: 'Run the construction',
      say: 'Grab paper. Start from the set holding p, and give each new set its own row.',
      ...subsetItem(WS_FIXED),
      generate(rand) {
        for (;;) {
          const delta = Object.fromEntries(['p', 'q', 'r'].map((st) => [st, { 0: rand.pick(SUBS3), 1: rand.pick(SUBS3) }]));
          const M = nfa3(delta);
          if (goodWorkout(M)) return subsetItem(M);
        }
      },
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'correct',
      title: 'Why the DFA gives the same answers',
      scene(s) {
        const claim = tc(s, '\\text{NFA accepts } x \\iff \\text{DFA accepts } x', 480, 50, { size: 34 });
        const heads = TR.cols.map((_, i) => tc(s, `t^{(${i})}`, 480 + (i - 2) * TR_DX, 120, { size: 30 }));
        const syms = [...G_X].map((c, i) => tc(s, c, 480 + (i - 1.5) * TR_DX, 120, { size: 30, color: C.muted }));
        const g = s.graph({ x: 480, y: 285, nodes: TR_NODES, labels: TR_LABELS, edges: TR_EDGES, directed: true, nodeR: 28, size: 30, visible: false });
        const fwd = s.text('($\\Rightarrow$) A path\'s state after $i$ symbols, $s^{(i)}$, stays in column $t^{(i)}$:', { x: 480, y: 425, size: 30, width: 860, color: C.blue, visible: false });
        const ind = [
          tc(s, 's^{(0)} = s_0 \\in t^{(0)}', 480, 475, { size: 30, color: C.blue }),
          tc(s, 's^{(i)} \\in t^{(i)} \\ \\Rightarrow\\ s^{(i+1)} \\in f(s^{(i)}, x_{i+1}) \\subseteq t^{(i+1)}', 480, 528, { size: 30, color: C.blue }),
        ];
        const back = s.text('($\\Leftarrow$) Step back from a final state in $t^{(n)}$, one column at a time:', { x: 480, y: 430, size: 30, width: 860, color: C.green, visible: false });
        const path = tc(s, `${TR_BACK_TEX} \\quad \\text{accepting path}`, 480, 490, { size: 30, color: C.green });
        return { claim, heads, syms, g, fwd, ind, back, path };
      },
      steps: [
        {
          say: 'Why do the two machines agree? Lay out the sets for $1001${one zero zero one} as columns: column i is the DFA state after i symbols. Every arrow drawn is a legal NFA move.',
          do: async (s, o) => {
            await o.claim.write();
            await s.all(...o.heads.map((h) => h.fadeIn()), ...o.syms.map((h) => h.fadeIn()));
            await o.g.build({ gap: 120, edgeGap: 80 });
          },
          hold: 2500,
        },
        {
          say: 'Forward: take any NFA path. It starts in the first column, and if its state at step i is in column i, its next state is one of the moves the union collects. So by induction the path never leaves the columns, and an accepting path ends in a final state of the last column.',
          do: async (s, o) => {
            await o.g.highlightEdges(TR_STAY, 'blue');
            await o.fwd.fadeIn();
            await s.stagger(o.ind.map((l) => () => l.write()), 1000);
          },
          hold: 3000,
        },
        {
          say: 'Backward: if the last column contains a final state, here r, that state came from some state in the previous column. Pick one, and repeat until you reach s zero. Read forwards, that is an accepting NFA path.',
          do: async (s, o) => {
            await s.all(o.g.clear(), o.fwd.fadeOut(), ...o.ind.map((l) => l.fadeOut()));
            await o.g.highlightNodes(trId(E01.finals[0], G_X.length), 'green');
            await s.stagger(TR_BACK.map(([a, b]) => () => s.all(o.g.highlightEdges([[a, b]], 'green'), o.g.highlightNodes(a, 'green'))), 650);
            await o.back.fadeIn();
            await o.path.write();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'nth-end',
      title: 'The third symbol from the end',
      scene(s) {
        const g = s.graph({
          x: 500, y: 160, nodes: { q0: [-300, 0], q1: [-100, 0], q2: [100, 0], q3: [300, 0] }, labels: N_LABELS, edges: gEdges(NM),
          directed: true, nodeR: 36, size: 30, start: 'q0', accept: NM.finals, visible: false,
        });
        const trace = tc(s, N_TRACE_TEX, 480, 250, { size: 30 });
        const rows = N_TAILS.map((w, i) => tc(s, tailRow(w), i < 4 ? 250 : 700, 320 + 55 * (i % 4), { size: 30 }));
        const key = note(s, '$q_j$ is in the set exactly when the $j$th symbol from the end is $1$', 480, 545, { size: 28, width: 860 });
        const sizes = tc(s, `\\begin{array}{c|c|c} n & \\text{NFA states} & \\text{DFA states} \\\\ \\hline ${N_SIZES.map((r) => `${r.n} & ${r.nfa} & ${r.dfa}`).join(' \\\\ ')} \\\\ 20 & 21 & ${2 ** 20} \\end{array}`, 480, 400, { size: 34 });
        return { g, trace, rows, key, sizes };
      },
      steps: [
        {
          say: 'Now the strings whose third symbol from the end is a one. The NFA waits in q zero, guesses that the current one is third from the end, then checks that exactly two more symbols follow. For the n-th symbol, that is n plus one states.',
          do: (s, o) => o.g.build({ gap: 220 }),
        },
        {
          say: 'Trace $101${one zero one}. Every one read in q zero starts a new guess in q one, and each guess moves one state right per symbol. The set ends as q zero, q one and q three: the ones are first and third from the end.',
          do: (s, o) => o.trace.write({ duration: 1800 }),
          hold: 2500,
        },
        {
          say: 'Run the subset construction. After any input, the set holds q zero, plus q j whenever the j-th symbol from the end is a one. The eight possible endings give eight different sets.',
          do: async (s, o) => {
            await s.stagger(o.rows.map((r) => () => r.fadeIn()), 260);
            await o.key.fadeIn();
          },
          hold: 3000,
        },
        {
          say: 'So the NFA has n plus one states, while the subset DFA has two to the n. For n equal to twenty, that is twenty one against more than a million.',
          do: async (s, o) => {
            await s.all(...o.rows.map((r) => r.fadeOut()), o.trace.fadeOut(), o.key.fadeOut());
            await o.sizes.write({ duration: 1600 });
          },
          hold: 3000,
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'lower-bound',
      title: 'No DFA can do better',
      scene(s) {
        const all = tc(s, `${N_TAILS.map((w) => `\\mathtt{${w}}`).join(', \\ ')}`, 480, 70, { size: 32 });
        const pig = tc(s, `${2 ** NTH} \\text{ strings}, \\ \\text{at most } ${2 ** NTH - 1} \\text{ states}`, 480, 135, { size: 32, color: C.muted });
        const xRow = tl(s, `x = \\mathtt{${markAt(LB_X, LB_J, 'red')}}`, 120, 235, { size: 36 });
        const yRow = tl(s, `x' = \\mathtt{${markAt(LB_Y, LB_J, 'red')}}`, 120, 305, { size: 36 });
        const xz = tl(s, `xz = \\mathtt{${markAt(LB_X, LB_J, 'red')}\\col{blue}{${LB.z}}} \\ ${LB.inX ? '\\in' : '\\notin'} L`, 120, 235, { size: 36 });
        const yz = tl(s, `x'z = \\mathtt{${markAt(LB_Y, LB_J, 'red')}\\col{blue}{${LB.z}}} \\ ${LB.inY ? '\\in' : '\\notin'} L`, 120, 305, { size: 36 });
        const same = s.text('same state', { x: 600, y: 270, size: 30, color: C.yellow, visible: false });
        const lDef = note(s, `$L$: bit strings whose $n$th symbol from the end is $1$, here $n = ${NTH}$`, 480, 185, { size: 28, width: 860 });
        const pos = tl(s, `i = ${LB.i}, \\quad z = 1^{n - i} = 1^{${LB.k}} = ${LB.z}`, 120, 390, { size: 34, color: C.blue });
        const kDef = note(s, '$1^k$: $k$ ones in a row', 640, 390, { size: 28, anchor: [0, 0.5] });
        const thm = s.text(`Same state, same suffix, same verdict: a contradiction. Every DFA for $L$ needs at least $2^{${NTH}} = ${2 ** NTH}$ states, and in general $2^n$.`, { x: 480, y: 495, size: 30, width: 840, visible: false });
        return { all, pig, lDef, xRow, yRow, xz, yz, same, pos, kDef, thm };
      },
      steps: [
        {
          say: 'Could a cleverer DFA be smaller? Suppose one has fewer than eight states. Feed it all eight strings of length three: by the pigeonhole principle, two different strings end in the same state.',
          do: async (s, o) => {
            await o.all.write({ duration: 1400 });
            await s.all(o.pig.fadeIn(), o.lDef.fadeIn());
          },
          hold: 2500,
        },
        {
          say: 'Say they are $101${one zero one} and $111${one one one}. They differ at position two, counting from the end.',
          do: async (s, o) => {
            await s.all(o.xRow.write(), o.yRow.write());
            await o.same.fadeIn();
          },
        },
        {
          say: 'Append n minus i ones, here a single one. Now the differing symbol is third from the end: one string is rejected, the other accepted.',
          do: async (s, o) => {
            await s.all(o.pos.write(), o.kDef.fadeIn());
            await s.all(o.xRow.fadeOut(), o.yRow.fadeOut(), o.xz.fadeIn({ shift: [0, 0] }), o.yz.fadeIn({ shift: [0, 0] }));
          },
        },
        {
          say: 'But both strings left the same state and then read the same suffix, so the DFA ends in the same state and gives the same verdict. That contradiction means every DFA needs two to the n states: the blow-up cannot be avoided.',
          do: (s, o) => o.thm.fadeIn(),
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-suffix',
      kind: 'workout',
      title: 'Separate two strings',
      say: 'Work it out. Count positions from the end, and look for the difference farthest from the end.',
      ...suffixItem(WX_FIXED),
      generate(rand) {
        const n = rand.int(3, 6);
        const bits = () => Array.from({ length: n }, () => rand.pick(['0', '1'])).join('');
        for (;;) {
          const x = bits();
          const y = bits();
          if (x !== y) return suffixItem({ n, x, y });
        }
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-subset',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the main argument into your own words.',
      prompt: 'Explain why the DFA built by the subset construction accepts exactly the strings the NFA accepts (both directions), and why its size cannot always be kept small.',
      points: [
        "The DFA's state after reading $i$ symbols is the set $t^{(i)}$ of all states the NFA can be in; $t^{(0)} = \\{s_0\\}$ and $t^{(i+1)}$ is the union of the moves out of $t^{(i)}$.",
        'If the NFA has an accepting path, induction shows its $i$-th state lies in $t^{(i)}$, so the last set meets $F$ and the DFA accepts.',
        'If the last set contains a final state, each state of $t^{(i+1)}$ has a predecessor in $t^{(i)}$; stepping back from the final state builds an accepting NFA path.',
        'For the $n$-th symbol from the end, $n + 1$ NFA states suffice, but two $n$-bit strings in the same DFA state can be separated by appending $1^{n-i}$, so every DFA needs $2^n$ states.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• NFA: $f : S \\times \\Sigma \\to \\mathcal{P}(S)$, several moves or none.', 85),
          recapItem(s, '• Accepted when some path ends in $F$: track reachable sets.', 170),
          recapItem(s, '• Design by guessing: loop and chain, one path per word.', 255),
          recapItem(s, '• Subset construction: sets as states, only the reachable ones.', 340),
          recapItem(s, '• $n$-th from the end: $n + 1$ NFA states, $2^n$ DFA states.', 425),
          recapItem(s, 'Next: regular expressions, a third way to describe a set of strings.', 515, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'An NFA may have several moves on a symbol, or none, and every DFA is a special NFA.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'It accepts a string when some path ends in a final state, and you trace it by keeping the whole set of reachable states.',
          do: (s, o) => s.all(o.items[1].fadeIn({ shift: [-16, 0] }), o.items[2].fadeIn({ shift: [-16, 0], delay: 400 })),
        },
        {
          say: 'The subset construction turns those sets into the states of a DFA with the same language.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Sometimes the DFA really must be exponentially larger. Next time: regular expressions, a third way to describe a set of strings, besides DFAs and NFAs.',
          do: (s, o) => s.all(o.items[4].fadeIn({ shift: [-16, 0] }), o.items[5].fadeIn({ shift: [-16, 0], delay: 500 })),
        },
      ],
    },
  ],
};
