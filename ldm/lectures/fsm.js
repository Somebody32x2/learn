/**
 * Lecture 44 · Deterministic finite automata (ldm/PLAN.md). CSE 2400 schedule: Dec 1.
 *
 * Beat design:
 *   memory           a parity checker on a bit stream: two states, start arrow, double circle; trace a byte
 *   five-tuple       M = (S, Σ, f, s0, F); the parity checker as a tuple and as a table; f is total
 *   runs             s^(0) = s0, s^(i) = f(s^(i-1), x_i); accept iff s^(n) ∈ F; the run on λ
 *   blanks-run       a machine given only as a table: fill in the run on a string and the verdict (chips)
 *   language         every string up to length 3: L(M) = strings ending in 1; recognizes means ⇔ for every x
 *   parity           two parities in four states; same arrows with a new F recognize odd length
 *   hell             binary numerals without leading zeros, built state by state, with a trap state "hell"
 *   try-language     which description matches a three-state machine over {a, b} (witnesses computed)
 *   small-languages  machines for ∅, {λ} and {a}; λ ∈ L(M) ⇔ s0 ∈ F
 *   design-mod3      state = remainder: binary numerals divisible by 3, f(r, b) = (2r + b) mod 3; two traces
 *   wo-design        design a DFA over {a, b} for a described language (generate; written answer, rubric)
 *   explain-dfa      what a DFA is, how it decides, what "recognizes" demands, how to design one
 *   recap            the ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';
import { edges, runDFA, accepts } from '../model/automata.js';
import {
  PARITY, PARITY_X, PARITY_RUN, RUN_X, RUN_STATES,
  TABLE, TABLE_X, TABLE_RUN,
  ENDS1, ENDS1_ROWS, NEAR_MISS,
  TWO, TWO_X, TWO_RUN, TWO_ODD,
  NUMERALS, NUMERALS_BAD, NUMERALS_BAD_RUN,
  ABM, AB_DESCS, AB_ANSWER,
  TINY, M3, M3_YES, M3_NO, prefixValues,
  design, designParams,
} from '../model/dfa-examples.js';

// ---------------------------------------------------------------- display helpers (pure)

const WORDS = { e: 'even', o: 'odd', hell: 'hell', ee: 'ee', eo: 'eo', oe: 'oe', oo: 'oo' };
const word = (q) => (WORDS[q] ? `\\text{${WORDS[q]}}` : q);
const sub = (q) => q.replace(/^([a-z])(\d)$/, '$1_$2');
const label = (q) => (q === 'hell' ? '\\text{hell}' : sub(q));
const tt = (w) => (w === '' ? '\\lambda' : `\\mathtt{${w}}`);
const texSet = (xs) => (xs.length ? `\\{${xs.join(', ')}\\}` : '\\varnothing');
const next = (M, q, a) => M.delta[q][a][0];
const verdict = (M, x) => (accepts(M, x) ? 'accepted' : 'rejected');
/** Graph edges [a, b, label, opts]: parallel symbols merged, self-loops up unless opts say otherwise. */
const edgesOf = (M, opts = {}) => edges(M).map(([a, b, l]) => [a, b, l, { ...(a === b ? { loop: 'up' } : {}), ...(opts[`${a}>${b}`] ?? {}) }]);
/** The transition table as a KaTeX array; cell (i, j) marked \part{d<i><j>}. */
function fTable(M, lab = label) {
  const head = `f & ${M.alphabet.join(' & ')}`;
  const rows = M.states.map((q, i) => `${lab(q)} & ${M.alphabet.map((a, j) => `\\part{d${i}${j}}{${lab(next(M, q, a))}}`).join(' & ')}`);
  return `\\begin{array}{c|${'c'.repeat(M.alphabet.length)}} ${head} \\\\ \\hline ${rows.join(' \\\\ ')} \\end{array}`;
}
const chain = (states, x, lab = label) => states.map((q, i) => (i === 0 ? lab(q) : `\\xrightarrow{${x[i - 1]}} ${lab(q)}`)).join(' ');

// five-tuple
const F_ROW = PARITY.states.indexOf('o');
const F_COL = PARITY.alphabet.indexOf('1');
const F_CELL = next(PARITY, 'o', '1');
const F_LINE = `f(${word('o')}, ${PARITY.alphabet[F_COL]}) = ${word(F_CELL)}`;
// runs
const RUN_N = RUN_X.length;
const RUN_LAST = RUN_STATES.at(-1);
const RUN_OK = accepts(PARITY, RUN_X);
const LAMBDA_OK = accepts(PARITY, '');
/** One lookup per symbol: s^(0) = s0, then s^(i) = f(s^(i-1), x_i) with the values filled in. */
const RUN_LOOK = [
  `s^{(0)} = s_0 = ${word(PARITY.start)}`,
  ...RUN_STATES.slice(1).map((q, i) => `s^{(${i + 1})} = f(${word(RUN_STATES[i])}, ${RUN_X[i]}) = ${word(q)}`),
];
// language
const LANG_OK = ENDS1_ROWS.flat().map((r) => r.ok);
const MISS = NEAR_MISS.witness;
// parity
const TWO_ZERO = edges(TWO).filter((e) => e[2] === '0').map(([a, b]) => [a, b]);
const TWO_ONE = edges(TWO).filter((e) => e[2] === '1').map(([a, b]) => [a, b]);
const TWO_NEW = TWO_ODD.finals.filter((q) => !TWO.finals.includes(q));
// hell
const NUM_POS = { s: [-320, 0], z: [-60, -110], n: [-60, 110], hell: [220, -110] };
const NUM_EDGES = edgesOf(NUMERALS, { 'n>n': { loop: 'right' }, 'hell>hell': { loop: 'right' } });
const numEdge = (a, b) => {
  const e = NUM_EDGES.find(([x, y]) => x === a && y === b);
  return { label: e[2], ...e[3] };
};
// try-language
const abVerdict = (w) => (accepts(ABM, w) ? 'accepts' : 'rejects');
// design-mod3
const M3_RUN_YES = runDFA(M3, M3_YES);
const M3_RUN_NO = runDFA(M3, M3_NO);
const valLine = (w) => `\\text{value: } ${prefixValues(w).join(', ')}`;
const remLine = (w) => `\\text{state: } ${runDFA(M3, w).slice(1).join(', ')}`;
// the update rule on the last bit of M3_YES: 100 → 1001 is 4 ↦ 2·4 + 1 = 9
const [M3_EXV, M3_EXW] = prefixValues(M3_YES).slice(-2);
const M3_EXB = Number(M3_YES.at(-1));
if (2 * M3_EXV + M3_EXB !== M3_EXW) throw new Error('fsm: the doubling example is wrong');
const M3_EX = `${tt(M3_YES.slice(0, -1))} \\to ${tt(M3_YES)}: \\ ${M3_EXV} \\mapsto 2 \\cdot ${M3_EXV} + ${M3_EXB} = ${M3_EXW}`;
/** f(r, b) = (2r + b) mod 3, worked out cell by cell and checked against the machine. */
const m3Cell = (r, b) => {
  const v = 2 * Number(r) + Number(b);
  const q = next(M3, r, b);
  if (String(v % 3) !== q) throw new Error(`fsm: f(${r}, ${b}) is not (2r + b) mod 3`);
  return v < 3 ? `${v}` : `${v} \\bmod 3 = ${q}`;
};
const M3_TAB = `\\begin{array}{c|cc} f(r, b) & b = 0 & b = 1 \\\\ \\hline ${M3.states.map((r) => `r = ${r} & ${M3.alphabet.map((b) => m3Cell(r, b)).join(' & ')}`).join(' \\\\ ')} \\end{array}`;

// wo-design
const DESIGN_RUBRIC = [
  'The start state is marked, and it is accepting exactly when $\\lambda$ is in the language.',
  'Every state has exactly one outgoing transition for $a$ and exactly one for $b$, so $f$ is total (a trap state may collect hopeless inputs).',
  'Each state has a stated meaning: what it remembers about the input read so far.',
  'The accepting states are exactly the states whose meaning puts the string in the language.',
  'At least one string in the language and one outside it are traced.',
];

function designItem({ family, params }) {
  const d = design(family, params);
  const { M } = d;
  const hasHell = M.states.includes('hell');
  return {
    prompt: `Design a deterministic finite automaton $M = (S, \\Sigma, f, s_0, F)$ with $\\Sigma = \\{a, b\\}$ that accepts a string exactly when ${d.text}. Give $S$, $s_0$, $F$ and every transition (a diagram or a table), and say what each state remembers.`,
    answer: { type: 'proof', noun: 'design' },
    hints: [
      'Ask what the machine must remember about the input read so far to decide membership. Each possible answer becomes a state.',
      `This language needs ${M.states.length} states${hasHell ? ', one of them a trap' : ''}. Decide first what happens to $\\lambda$: it ${d.nullable ? 'is' : 'is not'} in the language, so $s_0$ ${d.nullable ? 'is' : 'is not'} accepting.`,
    ],
    solution: [
      `Use ${M.states.length} states, each recording one fact about the input read so far:\n${M.states.map((q, i) => `- $${label(q)}$: ${d.meaning[i]}`).join('\n')}`,
      `Start in $q_0$. Accepting: $F = ${texSet(M.finals.map(label))}$. The transitions:$$${fTable(M)}$$`,
      `Tests, one run each:\n${d.tests.map((x) => `- $${tt(x)}$: $${chain(runDFA(M, x), x)}$, and $${label(runDFA(M, x).at(-1))} ${accepts(M, x) ? '\\in' : '\\notin'} F$, so ${verdict(M, x)}.`).join('\n')}`,
    ],
    rubric: DESIGN_RUBRIC,
  };
}
const DESIGN_FIXED = { family: 'follow', params: { x: 'a' } };

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const fadeAll = (s, mobs) => s.all(...mobs.map((m) => m.fadeIn({ shift: [0, 0] })));

const parityGraph = (s, visible, y = 190, nodeR = 44) =>
  s.graph({ x: 480, y, nodes: { e: [-170, 0], o: [170, 0] }, labels: { e: word('e'), o: word('o') }, edges: edgesOf(PARITY), directed: true, nodeR, size: 30, start: 'e', accept: PARITY.finals, visible });
const ends1Graph = (s, visible, y = 170) =>
  s.graph({ x: 480, y, nodes: { q0: [-170, 0], q1: [170, 0] }, labels: { q0: 'q_0', q1: 'q_1' }, edges: edgesOf(ENDS1), directed: true, nodeR: 40, start: 'q0', accept: ENDS1.finals, visible });
const m3Graph = (s, visible) =>
  s.graph({ x: 480, y: 200, nodes: { 0: [-260, 0], 1: [0, 0], 2: [260, 0] }, edges: edgesOf(M3), directed: true, nodeR: 44, start: '0', accept: M3.finals, visible });

/** Runs a machine on its tape: the token travels, the head moves, the state under the head changes. */
async function trace(s, g, t, states, { color = 'yellow', lab = (q) => q, duration = 650 } = {}) {
  await g.highlightNodes(states[0], color);
  for (let k = 1; k < states.length; k++) {
    await s.all(g.travel(states[k - 1], states[k], { color, duration }), t.moveHead(k, { duration }), t.dim(k), t.setState(lab(states[k])));
  }
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'fsm',
  title: 'Deterministic finite automata',
  goals: [
    'Read a deterministic finite automaton as a 5-tuple $(S, \\Sigma, f, s_0, F)$, as a diagram and as a table',
    'Trace the run $s^{(0)}, s^{(1)}, \\dots$ of a machine on a string and decide whether it is accepted',
    'State what it means for a machine to recognize a language, and name the language of a small machine',
    'Design machines for described languages, using parity states, remainders and a trap state',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'memory',
      title: 'A machine with one bit of memory',
      scene(s) {
        const g = parityGraph(s, false);
        const t = s.tape({ x: 360, y: 400, cells: [...PARITY_X], cell: 64, size: 34, head: 0, state: word(PARITY.start), ends: false, visible: false });
        const ok = s.stamp(verdict(PARITY, PARITY_X), { x: 720, y: 400, color: accepts(PARITY, PARITY_X) ? 'green' : 'red' });
        const run = tc(s, `\\text{run: } ${PARITY_RUN.map(word).join(', ')}`, 480, 545, { size: 30 });
        const mem = note(s, 'Even or odd so far: that is all it remembers.', 635, 400, { width: 280, color: C.ink });
        return { g, t, ok, run, mem };
      },
      steps: [
        {
          say: 'Before a byte goes over a wire, a parity bit is added so that the number of ones is even. The receiver checks this as the bits stream past, with a machine that has just two states: even and odd.',
          do: (s, o) => o.g.build({ gap: 250 }),
        },
        {
          say: 'The arrow from nowhere marks the start state, even: no ones read yet. A one flips the state and a zero leaves it alone. The double circle marks even as the accepting state.',
          do: async (s, o) => {
            await o.g.highlightEdges([['e', 'o'], ['o', 'e']], 'blue');
            await s.ring(o.g.nodeBox('e'), { color: 'green', pad: 14 });
          },
        },
        {
          say: 'Feed it one one zero one zero one, following one arrow per bit. It ends in even: four ones, so the byte is accepted.',
          do: async (s, o) => {
            await o.g.clear();
            await o.t.fadeIn({ shift: [0, 0] });
            await trace(s, o.g, o.t, PARITY_RUN, { lab: word, duration: 600 });
            await o.run.write({ duration: 900 });
            await o.ok.slam();
          },
          hold: 2000,
        },
        {
          say: 'The machine never counts the ones; its state is its whole memory. Some machines also write an output at every step, but ours only give a verdict at the end: accept or reject.',
          do: async (s, o) => {
            await o.ok.fadeOut();
            await o.mem.fadeIn();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'five-tuple',
      title: 'Five ingredients',
      scene(s) {
        const card = s.defCard({
          y: 143,
          width: 860,
          body: 'A **deterministic finite automaton** is a five-tuple $M = (S, \\Sigma, f, s_0, F)$: finite sets $S$ and $\\Sigma$, a total function $f : S \\times \\Sigma \\to S$, a start $s_0 \\in S$ and $F \\subseteq S$.',
          visible: false,
        });
        const parts = [
          tl(s, `S = ${texSet(PARITY.states.map(word))} \\ \\ \\text{states}`, 70, 290, { size: 32 }),
          tl(s, `\\Sigma = ${texSet(PARITY.alphabet)} \\ \\ \\text{alphabet}`, 70, 345, { size: 32 }),
          tl(s, `s_0 = ${word(PARITY.start)} \\ \\ \\text{start}`, 70, 400, { size: 32 }),
          tl(s, `F = ${texSet(PARITY.finals.map(word))} \\ \\ \\text{accepting}`, 70, 455, { size: 32 }),
        ];
        const table = tc(s, fTable(PARITY, word), 700, 370, { size: 36 });
        const pairs = note(s, '$S \\times \\Sigma$: all pairs (state, symbol)', 70, 500, { size: 28 });
        const cell = tc(s, F_LINE, 700, 500, { size: 32, color: C.yellow });
        const rule = s.text('Every cell holds exactly one state: $f$ is total.', { x: 480, y: 548, size: 30, color: C.muted, visible: false });
        return { card, parts, table, pairs, cell, rule };
      },
      steps: [
        {
          say: 'Formally, a deterministic finite automaton is a five-tuple: a set of states, an alphabet, a transition function, a start state, and a set of accepting states. Everything is finite.',
          do: (s, o) => s.all(o.card.reveal(), o.pairs.fadeIn({ delay: 900 })),
          hold: 3000,
        },
        {
          say: 'For the parity checker: two states, the alphabet zero and one, start state even, and even is the only accepting state.',
          do: (s, o) => s.stagger(o.parts.map((m) => () => m.write()), 600),
          hold: 2500,
        },
        {
          say: 'The transition function fits in a table: one row per state, one column per symbol. Row odd, column one: $f(\\text{odd}, 1) = \\text{even}${f of odd and one is even}.',
          do: async (s, o) => {
            await o.table.write({ duration: 1200 });
            await s.all(s.ring([o.table, `d${F_ROW}${F_COL}`], { color: 'yellow' }), o.table.color(`d${F_ROW}${F_COL}`, C.yellow));
            await o.cell.write();
          },
          hold: 2500,
        },
        {
          say: 'Deterministic means every cell holds exactly one state, never none and never two: $f${f} is total. From any state, on any symbol, the next move is already decided.',
          do: (s, o) => o.rule.fadeIn(),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'runs',
      title: 'Runs and acceptance',
      scene(s) {
        const g = s.graph({ x: 690, y: 165, nodes: { e: [-130, 0], o: [130, 0] }, labels: { e: word('e'), o: word('o') }, edges: edgesOf(PARITY), directed: true, nodeR: 40, size: 30, start: 'e', accept: PARITY.finals, visible: true });
        const t = s.tape({ x: 200, y: 165, cells: [...RUN_X], cell: 64, size: 34, head: 0, state: word(PARITY.start), ends: false, visible: false });
        const rule = tl(s, 's^{(0)} = s_0, \\ \\ s^{(i)} = f(s^{(i-1)}, x_i)', 50, 300, { size: 30 });
        const look = RUN_LOOK.map((tex, i) => tl(s, tex, 560, 296 + 48 * i, { size: 30 }));
        const ver = tl(s, `s^{(${RUN_N})} = ${word(RUN_LAST)} ${RUN_OK ? '\\in' : '\\notin'} F \\ \\Rightarrow\\ \\text{${RUN_OK ? 'accepted' : 'rejected'}}`, 60, 390, { size: 32, color: RUN_OK ? C.green : C.red });
        const lamNote = note(s, '$\\lambda$: the empty string', 60, 470, { size: 28 });
        const lam = tl(s, `x = \\lambda: \\ s^{(0)} = ${word(PARITY.start)} ${LAMBDA_OK ? '\\in' : '\\notin'} F \\ \\Rightarrow\\ \\text{${LAMBDA_OK ? 'accepted' : 'rejected'}}`, 60, 543, { size: 32, color: LAMBDA_OK ? C.green : C.red });
        return { g, t, rule, look, ver, lam, lamNote };
      },
      steps: [
        {
          say: 'Running a machine on a string $x = x_1 x_2 \\dots x_n${x equals x one through x n} produces a sequence of states. It starts at $s^{(0)} = s_0${s zero equals the start state}, and each symbol gives the next state from the one before.',
          do: async (s, o) => {
            await o.t.fadeIn({ shift: [0, 0] });
            await o.rule.write();
          },
        },
        {
          say: 'Run one zero one one. The states are even, odd, odd, even, odd: five states for four symbols, one more than the length.',
          do: async (s, o) => {
            const d = 550;
            await s.all(o.g.highlightNodes(RUN_STATES[0], 'yellow'), o.look[0].write({ duration: d }));
            for (let k = 1; k < RUN_STATES.length; k++) {
              await s.all(o.g.travel(RUN_STATES[k - 1], RUN_STATES[k], { duration: d }), o.t.moveHead(k, { duration: d }), o.t.dim(k), o.t.setState(word(RUN_STATES[k])), o.look[k].write({ duration: d + 150 }));
            }
          },
          hold: 2500,
        },
        {
          say: 'The machine accepts exactly when the last state, $s^{(n)}${s n}, is in F. Here it is odd, so one zero one one is rejected.',
          do: (s, o) => o.ver.write(),
        },
        {
          say: 'The empty string, written $\\lambda${lambda}, has a run of one state, the start state. So lambda is accepted exactly when the start state is accepting. You may also see epsilon for the empty string; the answer boxes take either.',
          do: (s, o) => s.all(o.lam.write(), o.lamNote.fadeIn({ delay: 400 })),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-run',
      kind: 'blanks',
      title: 'Run a machine from its table',
      say: 'Your turn. Look up one row and one column for each symbol.',
      prompt: `The DFA $M$ has $S = ${texSet(TABLE.states)}$, $\\Sigma = ${texSet(TABLE.alphabet)}$, start state $${TABLE.start}$, $F = ${texSet(TABLE.finals)}$ and the transition table below. Fill in its run on $x = ${tt(TABLE_X)}$, then the verdict.`,
      figure(s) {
        s.tex(fTable(TABLE), { x: 480, y: 330, size: 60 });
      },
      lines: [
        ...TABLE_RUN.slice(1).map((q, i) => [`s^{(${i + 1})} = f(s^{(${i})}, ${TABLE_X[i]}) =`, { id: `s${i + 1}`, chips: TABLE.states, answer: q }]),
        [`${tt(TABLE_X)} \\text{ is}`, { id: 'v', chips: ['\\text{accepted}', '\\text{rejected}'], answer: `\\text{${verdict(TABLE, TABLE_X)}}` }],
      ],
      solution: [
        `Start in $s^{(0)} = ${TABLE.start}$ and look up row (current state), column (next symbol), once per symbol:\n${TABLE_RUN.slice(1).map((q, i) => `- $s^{(${i + 1})} = f(${TABLE_RUN[i]}, ${TABLE_X[i]}) = ${q}$`).join('\n')}`,
        `So the run is $$${chain(TABLE_RUN, TABLE_X)}$$`,
        `The last state is $s^{(${TABLE_X.length})} = ${TABLE_RUN.at(-1)}$, which ${accepts(TABLE, TABLE_X) ? 'is' : 'is not'} in $F = ${texSet(TABLE.finals)}$, so $${tt(TABLE_X)}$ is ${verdict(TABLE, TABLE_X)}.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'language',
      title: 'The language a machine recognizes',
      scene(s) {
        const g = ends1Graph(s, true);
        const rows = ENDS1_ROWS.map((row, r) =>
          row.map((x, i) => tc(s, tt(x.x), 480 + (i - (row.length - 1) / 2) * 105, 285 + 55 * r, { size: 34, color: x.ok ? C.green : C.muted })),
        );
        const lang = tc(s, 'L(M) = \\{\\, x \\in \\Sigma^* : x \\text{ ends in } 1 \\,\\}', 480, 525, { size: 36, color: C.green });
        const star = note(s, '$\\Sigma^*$: all strings over $\\Sigma$', 50, 260, { size: 28, width: 210 });
        const last = note(s, '$q_1$: the last symbol read was a $1$', 718, 170, { size: 28, width: 190 });
        const head = note(s, '$M$ recognizes $L$ when', 480, 270, { anchor: [0.5, 0.5], align: 'center', color: C.ink });
        const def = tc(s, 'M \\text{ accepts } x \\iff x \\in L \\quad \\text{for every } x \\in \\Sigma^*', 480, 325, { size: 34 });
        const two = note(s, 'No string outside $L$ is accepted, and no string in $L$ is rejected.', 480, 390, { width: 820, anchor: [0.5, 0.5], align: 'center', color: C.ink });
        const miss = tc(s, `${tt(MISS)} \\text{ contains a } 1, \\text{ but } M \\text{ ${accepts(ENDS1, MISS) ? 'accepts' : 'rejects'} it}`, 480, 470, { size: 32, color: C.red });
        const missRun = tc(s, `${chain(runDFA(ENDS1, MISS), MISS)} \\notin F`, 480, 530, { size: 32, color: C.red });
        return { g, rows, lang, star, last, head, def, two, miss, missRun };
      },
      steps: [
        {
          say: 'Which strings does this machine accept? Run it on every string of length at most three, starting with lambda; the accepted ones turn green.',
          do: (s, o) => s.stagger(o.rows.flat().map((m) => () => m.fadeIn({ shift: [0, 0] })), 110),
          hold: 2500,
        },
        {
          say: 'Every green string ends in a one, and every string that ends in a one is green. The set of accepted strings is the language of the machine, $L(M)${L of M}.',
          do: async (s, o) => {
            await s.all(...o.rows.flat().filter((_, k) => LANG_OK[k]).map((m) => m.indicate({ color: C.green })), o.last.fadeIn());
            await s.all(o.lang.write(), o.star.fadeIn({ delay: 500 }));
          },
          hold: 2500,
        },
        {
          say: 'In general, M recognizes a language L when, for every string x, M accepts x if and only if x is in L. Both directions matter: nothing outside L may be accepted, and nothing in L may be rejected.',
          do: async (s, o) => {
            await s.all(...o.rows.flat().map((m) => m.fadeOut()), o.lang.fadeOut());
            await o.head.fadeIn();
            await o.def.write();
            await o.two.fadeIn();
          },
          hold: 3000,
        },
        {
          say: 'So "strings that contain a one" is the wrong description: one zero contains a one, yet the machine rejects it. A single string is enough to refute a description.',
          do: async (s, o) => {
            await o.miss.write();
            await o.missRun.write();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'parity',
      title: 'Tracking two parities',
      scene(s) {
        const spec = s.text('Accept: an even number of $0$s and an odd number of $1$s.', { x: 480, y: 62, size: 32, visible: false });
        const g = s.graph({
          x: 290, y: 335,
          nodes: { ee: [-150, -110], eo: [150, -110], oe: [-150, 110], oo: [150, 110] },
          labels: Object.fromEntries(TWO.states.map((q) => [q, word(q)])),
          edges: edgesOf(TWO), directed: true, nodeR: 40, size: 30, start: 'ee', accept: TWO.finals, visible: false,
        });
        const legend = note(s, 'First letter: parity of the zeros. Second letter: parity of the ones.', 560, 190, { width: 360, color: C.ink });
        const t = s.tape({ x: 700, y: 330, cells: [...TWO_X], cell: 60, size: 32, head: 0, state: word(TWO.start), ends: false, visible: false });
        const sum = tc(s, '\\text{length} = \\text{zeros} + \\text{ones}', 700, 320, { size: 30 });
        const differ = tc(s, '\\text{odd} \\iff \\text{parities differ}', 700, 370, { size: 30 });
        const odd = note(s, `With $F = ${texSet(TWO_ODD.finals.map(word))}$: exactly the strings of odd length.`, 545, 470, { width: 370, color: C.blue });
        return { spec, g, legend, t, sum, differ, odd };
      },
      steps: [
        {
          say: 'Parity machines can track more than one count. Accept the bit strings with an even number of zeros and an odd number of ones. The machine needs both parities at once, so it gets four states.',
          do: async (s, o) => {
            await o.spec.fadeIn();
            await o.g.build({ gap: 200 });
          },
          hold: 2500,
        },
        {
          say: 'Name each state by two letters: the parity of the zeros, then the parity of the ones. A zero flips the first letter and moves up or down; a one flips the second and moves across.',
          do: async (s, o) => {
            await o.legend.fadeIn();
            await o.g.highlightEdges(TWO_ZERO, 'blue');
            await o.g.highlightEdges(TWO_ONE, 'green');
          },
          hold: 2500,
        },
        {
          say: 'Run zero one one zero one: two zeros and three ones. The run ends in e o, the accepting state, so the string is accepted.',
          do: async (s, o) => {
            await o.g.clear();
            await o.t.fadeIn({ shift: [0, 0] });
            await trace(s, o.g, o.t, TWO_RUN, { lab: word, color: 'green', duration: 500 });
          },
        },
        {
          say: 'Keep every arrow and change only F. If both e o and o e accept, the two parities differ, which happens exactly when the length is odd. The same four states recognize a different language.',
          do: async (s, o) => {
            await s.all(o.g.clear(), o.t.fadeOut());
            for (const q of TWO_NEW) await o.g.setAccept(q, true);
            await o.sum.write();
            await o.differ.write();
            await o.odd.fadeIn();
          },
          hold: 3000,
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'hell',
      title: 'A state with no way out',
      scene(s) {
        const spec = s.text('Accept $0$ itself, or any string that starts with $1$.', { x: 480, y: 62, size: 32, visible: false });
        const g = s.graph({ x: 470, y: 270, nodes: { s: NUM_POS.s }, labels: { hell: label('hell') }, directed: true, nodeR: 40, size: 30, start: 's', visible: false });
        const mean = [
          note(s, '$s$: nothing read yet', 620, 330, { color: C.ink }),
          note(s, '$z$: exactly $0$', 620, 380, { color: C.green }),
          note(s, '$n$: starts with $1$', 620, 430, { color: C.green }),
          note(s, '$\\text{hell}$: lost for good', 620, 480, { color: C.red }),
        ];
        const bad = tc(s, `${chain(NUMERALS_BAD_RUN, NUMERALS_BAD)} \\notin F: \\ \\text{${verdict(NUMERALS, NUMERALS_BAD)}}`, 470, 540, { size: 32, color: C.red });
        return { spec, g, mean, bad };
      },
      steps: [
        {
          say: 'Design a machine for binary numerals without leading zeros: the string zero on its own, or any string that starts with a one. First ask what the machine needs to remember.',
          do: async (s, o) => {
            await o.spec.fadeIn();
            await o.g.fadeIn({ shift: [0, 0] });
            await o.mean[0].fadeIn();
          },
        },
        {
          say: 'The first symbol decides a lot. A zero leads to a state $z${z}: so far, exactly the numeral zero. A one leads to $n${n}: a real number has started. Both are accepting.',
          do: async (s, o) => {
            await o.g.addNode('z', NUM_POS.z, { accept: true });
            await s.all(o.g.addEdge('s', 'z', numEdge('s', 'z')), o.mean[1].fadeIn());
            await o.g.addNode('n', NUM_POS.n, { accept: true });
            await s.all(o.g.addEdge('s', 'n', numEdge('s', 'n')), o.mean[2].fadeIn());
          },
        },
        {
          say: 'After a lone zero, any further bit makes a leading zero, and nothing can repair that. Such strings go to a trap state, often called hell: it is not accepting, and every arrow out of it loops back.',
          do: async (s, o) => {
            await o.g.addNode('hell', NUM_POS.hell, { label: label('hell') });
            await s.all(o.g.addEdge('z', 'hell', numEdge('z', 'hell')), o.mean[3].fadeIn());
            await o.g.addEdge('hell', 'hell', numEdge('hell', 'hell'));
          },
        },
        {
          say: 'Once a number has started, any bits may follow, so $n${n} loops on both. Now every state has one arrow per symbol, and $f${f} is total.',
          do: (s, o) => o.g.addEdge('n', 'n', numEdge('n', 'n')),
        },
        {
          say: 'Test zero one zero: it goes to $z${z}, then to hell, and stays there. Rejected.',
          do: async (s, o) => {
            await o.g.walk(NUMERALS_BAD_RUN, { color: 'red', gap: 100 });
            await o.bad.write();
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'try-language',
      kind: 'try',
      title: 'Name the language',
      say: 'Your turn. Trace a few short strings before you choose.',
      prompt: `The machine below has alphabet $\\Sigma = \\{a, b\\}$, start state $${ABM.start}$ and $F = ${texSet(ABM.finals)}$. Which language does it recognize?`,
      figure(s) {
        s.graph({ x: 480, y: 340, nodes: { p: [-300, 0], q: [0, 0], r: [300, 0] }, edges: edgesOf(ABM), directed: true, nodeR: 50, size: 52, edgeSize: 50, start: 'p', accept: ABM.finals });
      },
      answer: { type: 'choice', value: AB_ANSWER },
      choices: AB_DESCS.map((d) => ({
        id: d.id,
        label: d.label,
        why:
          d.witness === null
            ? 'Right: $q$ means "just read an $a$", and a $b$ from there reaches $r$, which never leaves. So the machine accepts once $ab$ has appeared, anywhere.'
            : `Try $${tt(d.witness)}$: the run is $${chain(runDFA(ABM, d.witness), d.witness)}$ and $${runDFA(ABM, d.witness).at(-1)} ${accepts(ABM, d.witness) ? '\\in' : '\\notin'} F$, so the machine ${abVerdict(d.witness)} it, but this description ${d.pred(d.witness) ? 'includes' : 'excludes'} it.`,
      })),
      hint: 'What does each state remember? Notice that $r$ has no way out.',
      solution: [
        'State $p$: no $a$ is waiting. State $q$: the last symbol was an $a$. From $q$, a $b$ completes the pattern $ab$ and leads to $r$.',
        'Every arrow out of $r$ loops back to $r$, so once $ab$ has appeared the string is accepted whatever follows. ($r$ is a trap too, but an accepting one.)',
        `So the machine recognizes the strings containing $ab$. The other descriptions fail on short strings:\n${AB_DESCS.filter((d) => d.witness !== null).map((d) => `- ${d.label}: $${chain(runDFA(ABM, d.witness), d.witness)}$, so the machine ${abVerdict(d.witness)} $${tt(d.witness)}$, but the description ${d.pred(d.witness) ? 'includes' : 'excludes'} it.`).join('\n')}`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'small-languages',
      title: 'The smallest languages',
      scene(s) {
        const head = (tex, x) => tc(s, tex, x, 75, { size: 38 });
        const heads = [head('L = \\varnothing', 140), head('L = \\{\\lambda\\}', 400), head('L = \\{a\\}', 720)];
        const opts = { directed: true, nodeR: 36, size: 30, visible: false };
        const labs = { hell: label('hell'), s0: 's_0', s1: 's_1' };
        const gE = s.graph({ x: 150, y: 270, nodes: { q: [0, 0] }, edges: edgesOf(TINY.empty), start: 'q', accept: TINY.empty.finals, ...opts });
        const gL = s.graph({ x: 400, y: 0, nodes: { s0: [0, 200], hell: [0, 400] }, labels: labs, edges: edgesOf(TINY.lambda, { 'hell>hell': { loop: 'right' } }), start: 's0', accept: TINY.lambda.finals, ...opts });
        const gA = s.graph({ x: 0, y: 0, nodes: { s0: [610, 200], s1: [840, 200], hell: [725, 400] }, labels: labs, edges: edgesOf(TINY.a, { 'hell>hell': { loop: 'right' } }), start: 's0', startFrom: 'up', accept: TINY.a.finals, ...opts });
        const rule = tc(s, '\\lambda \\in L(M) \\iff s_0 \\in F', 480, 535, { size: 36, color: C.blue });
        const subNote = (str, x) => note(s, str, x, 122, { size: 28, anchor: [0.5, 0.5], align: 'center' });
        const notes = [subNote('$\\varnothing$: no strings', 150), subNote('$\\lambda$: the empty string', 400)];
        return { heads, notes, gE, gL, gA, rule };
      },
      steps: [
        {
          say: 'Now the smallest languages over the alphabet a, b. For the empty language: one state, not accepting, with both symbols looping back. No run ever reaches an accepting state, so nothing is accepted.',
          do: async (s, o) => {
            await s.all(o.heads[0].write(), o.notes[0].fadeIn({ delay: 400 }));
            await o.gE.build();
          },
        },
        {
          say: 'For the language holding only the empty string: make the start state accepting, and send every symbol to hell. Lambda is accepted with no moves at all; every longer string falls into the trap.',
          do: async (s, o) => {
            await s.all(o.heads[1].write(), o.notes[1].fadeIn({ delay: 400 }));
            await o.gL.build({ gap: 200 });
          },
        },
        {
          say: 'For the language holding just the string a: an a takes the start state to an accepting state. A b first, or any symbol after the a, goes to hell.',
          do: async (s, o) => {
            await o.heads[2].write();
            await o.gA.build({ gap: 200 });
          },
        },
        {
          say: 'The empty language and the language containing lambda are different: the first has no strings, the second has one. The test is the start state: lambda is in the language exactly when the start state is accepting.',
          do: (s, o) => o.rule.write(),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'design-mod3',
      title: 'Remember only the remainder',
      scene(s) {
        const g = m3Graph(s, false);
        const v = tc(s, 'v \\mapsto 2v + b', 270, 335, { size: 36 });
        const ex = tl(s, M3_EX, 50, 395, { size: 30, color: C.muted });
        const r = tc(s, 'f(r, b) = (2r + b) \\bmod 3', 660, 335, { size: 36, color: C.blue });
        const mod = note(s, '$x \\bmod 3$: the remainder of $x \\div 3$', 660, 395, { size: 28, anchor: [0.5, 0.5], align: 'center' });
        const deriv = tc(s, 'v = 3q + r \\ \\Rightarrow\\ 2v + b = 3 \\cdot 2q + (2r + b)', 480, 460, { size: 32 });
        const same = note(s, 'so $2v + b$ and $2r + b$ leave the same remainder', 480, 515, { anchor: [0.5, 0.5], align: 'center', color: C.ink });
        const tab = tc(s, M3_TAB, 480, 460, { size: 30 });
        const tY = s.tape({ x: 300, y: 450, cells: [...M3_YES], cell: 64, size: 34, head: 0, state: M3.start, ends: false, visible: false });
        const tN = s.tape({ x: 300, y: 450, cells: [...M3_NO], cell: 64, size: 34, head: 0, state: M3.start, ends: false, visible: false });
        const valY = tl(s, valLine(M3_YES), 500, 430, { size: 32 });
        const remY = tl(s, remLine(M3_YES), 500, 480, { size: 32, color: C.blue });
        const valN = tl(s, valLine(M3_NO), 500, 430, { size: 32 });
        const remN = tl(s, remLine(M3_NO), 500, 480, { size: 32, color: C.blue });
        return { g, v, ex, r, mod, deriv, same, tab, tY, tN, valY, remY, valN, remN };
      },
      steps: [
        {
          say: 'Design a machine that accepts the binary numerals divisible by three. Reading left to right, each new bit $b${b} doubles the value so far and adds $b${b}.',
          do: async (s, o) => {
            await o.v.write();
            await o.ex.fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'The value can grow without bound, but divisibility needs only the remainder mod three, and the remainder follows the same rule: if $v = 3q + r${v is three q plus r}, then $2v + b${two v plus b} is a multiple of three plus $2r + b${two r plus b}.',
          do: async (s, o) => {
            await s.all(o.ex.fadeOut(), o.r.write(), o.mod.fadeIn({ delay: 600 }));
            await o.deriv.write();
            await o.same.fadeIn();
          },
          hold: 3000,
        },
        {
          say: 'So use three states, one per remainder, with zero as start and accepting state. Each arrow is one cell of this table: from state two, a one gives five, which leaves remainder two.',
          do: async (s, o) => {
            await s.all(o.mod.fadeOut(), o.deriv.fadeOut(), o.same.fadeOut());
            await s.all(o.g.build({ gap: 250 }), o.tab.write({ duration: 1500 }));
          },
          hold: 3000,
        },
        {
          say: 'Run one zero zero one. The values so far are one, two, four, nine, and the states are their remainders. It ends in zero: nine is divisible by three, accepted.',
          do: async (s, o) => {
            await s.all(o.v.fadeOut(), o.r.fadeOut(), o.tab.fadeOut());
            await o.tY.fadeIn({ shift: [0, 0] });
            await s.all(trace(s, o.g, o.tY, M3_RUN_YES, { color: 'green', duration: 550 }), o.valY.write({ duration: 2400 }), o.remY.write({ duration: 2400, delay: 300 }));
          },
          hold: 2500,
        },
        {
          say: 'And one one one zero, fourteen, ends in state two: rejected. The same idea gives a machine with $m${m} states for divisibility by any $m${m}.',
          do: async (s, o) => {
            await s.all(o.tY.fadeOut(), o.valY.fadeOut(), o.remY.fadeOut(), o.g.clear());
            await o.tN.fadeIn({ shift: [0, 0] });
            await s.all(trace(s, o.g, o.tN, M3_RUN_NO, { color: 'red', duration: 550 }), o.valN.write({ duration: 2400 }), o.remN.write({ duration: 2400, delay: 300 }));
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-design',
      kind: 'workout',
      title: 'Design a recognizer',
      say: 'Now design one yourself. Decide what each state must remember before you draw any arrows.',
      ...designItem(DESIGN_FIXED),
      generate(rand) {
        return designItem(designParams(rand));
      },
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-dfa',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the main ideas into your own words.',
      prompt: 'Explain what a deterministic finite automaton is and how it decides whether to accept a string, what it means for a machine to recognize a language, and how you would go about designing one for a described language.',
      points: [
        'A DFA is $(S, \\Sigma, f, s_0, F)$ with finitely many states and a total transition function $f : S \\times \\Sigma \\to S$: exactly one next state for every state and symbol.',
        'On $x = x_1 \\dots x_n$ the run is $s^{(0)} = s_0$, $s^{(i)} = f(s^{(i-1)}, x_i)$; the machine accepts $x$ exactly when $s^{(n)} \\in F$, so $\\lambda$ is accepted exactly when $s_0 \\in F$.',
        'M recognizes L when for every string $x$, M accepts $x$ if and only if $x \\in L$: no false accepts and no false rejects.',
        'To design one, decide what each state must remember about the input so far (a parity, a remainder, a prefix read), choose $F$ from those meanings, and send hopeless inputs to a trap state.',
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• A DFA $(S, \\Sigma, f, s_0, F)$ has a total $f : S \\times \\Sigma \\to S$.', 95),
          recapItem(s, '• Its run $s^{(0)}, \\dots, s^{(n)}$ follows one arrow per symbol; accept iff $s^{(n)} \\in F$.', 195),
          recapItem(s, '• $M$ recognizes $L$: it accepts $x \\iff x \\in L$, for all $x$.', 295),
          recapItem(s, '• Design: each state records what matters so far: a parity, a remainder, or hell.', 395),
          recapItem(s, 'Next: languages that no finite automaton can recognize.', 495, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A deterministic finite automaton has states, an alphabet, a total transition function, a start state, and accepting states.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Its run follows one arrow per symbol, and it accepts when the last state is accepting.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A machine recognizes a language when it accepts exactly the strings of that language, no more and no fewer.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'To design one, decide what each state must remember, and send hopeless inputs to a trap state.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: what finite memory cannot do, and languages that no finite automaton recognizes.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
