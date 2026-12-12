/**
 * Final review 4 · Finite automata, regular languages and Turing machines (exam guide: sections 10.4–10.7;
 * assignment 13, which this lecture covers problem by problem). Every machine, run, witness and key comes from
 * ldm/model/final-review.js (AUT), built on automata.js, regex.js, subset.js, strings.js and discrete.js (Turing
 * machines); each machine is checked against its language there, and again by brute force in the tests.
 *
 * Beat design:
 *   scope              what the guide and assignment 13 ask for chapter 10
 *   q-trace … q-kleene-member   fourteen quick questions: runs, languages of DFAs (diagram and table), reading and
 *                      writing regular expressions, NFA acceptance, the subset construction, why swapping final states
 *                      fails for an NFA, Turing machine steps and runs, Kleene closure
 *   toolkit            designing a DFA (what each state remembers, a dead state, every row complete), Kleene's
 *                      constructions, writing out a Turing machine run
 *   wo-design          A13 #2: begins with 00 and has an odd number of 1s
 *   wo-complement      A13 #4: complementing a DFA; no 00 and no 11, then 00 or 11
 *   wo-regex-read      A13 #6: describe four regular sets
 *   wo-regex-write     A13 #7: regular expressions for four sets
 *   wo-nfa             A13 #8: NFAs for (10)* ∪ 0 and 1(10 ∪ 00)*
 *   wo-subset          an NFA to a DFA by the subset construction
 *   wo-tm              simulating a Turing machine: a configuration, a full run, its language
 *   explain-nfa        DFA versus NFA, and what the subset construction does
 *   recap              before the exam
 */
import { C } from '../../lectern/src/core/stage.js';
import { AUT } from '../model/final-review.js';
import { accepts, runDFA } from '../model/automata.js';
import { parse as parseRe, tex as reTex } from '../model/regex.js';
import { BLANK } from '../model/discrete.js';
import { tt, texSet, sub, autEdges, deltaTable, nfaTable, runTex, tmTable, confTex, line, scope, fadeRow } from './_final-lib.js';

const {
  NO11, NO11_X, NO11_RUN, NO11_DESCS, NO11_ANSWER, AAB, AAB_DESCS, AAB_ANSWER, READ, WRITE, N1, N1_STRINGS, N1_ACC, N1_SUB, N1_SWAP_W,
  TM_PAR, TM_PAR_X, TM_PAR_RUN, TM_PAR_K, TM_PAL, TM_PAL_AB, TM_PAL_X, TM_PAL_RUN, TM_PAL_K, TM_PAL_Y, TM_PAL_YRUN,
  KL_SET, KL_CANDS, KL_IN, D00, ALT, ALT_C, RE7, RE7B_STAR, NFA8, N5, N5_SUB, RE6,
} = AUT;

const re = (text) => reTex(parseRe(text));
const verdict = (M, x) => (accepts(M, x) ? 'accepted' : 'rejected');
const fig = (s, M, nodes, o = {}) =>
  s.graph({ x: 480, y: 340, nodes, edges: autEdges(M, o.edgeOpts), labels: Object.fromEntries(M.states.map((q) => [q, sub(q)])), directed: true, nodeR: 48, size: 50, edgeSize: 46, start: M.start, accept: M.finals, ...o.graph });

/** Why a description is wrong, from its witnesses (accepted but outside: extra; inside but rejected: missing). */
const descWhy = (d, right) =>
  d.witness === null
    ? `Right: ${right}`
    : d.extra !== null
      ? `The machine accepts $${tt(d.extra)}$, which is not one of ${d.text.replace(/^strings /, 'the strings ')}.`
      : `$${tt(d.missing)}$ is one of ${d.text.replace(/^strings /, 'the strings ')}, but the machine rejects it.`;
const reDescWhy = (r, d, right) =>
  d.witness === null
    ? `Right: ${right}`
    : d.extra !== null
      ? `$${tt(d.extra)} \\in L(${re(r.re)})$, but it does not satisfy "${d.text}".`
      : `$${tt(d.missing)}$ satisfies "${d.text}", but it is not in $L(${re(r.re)})$.`;
const writeWhy = (w, k, right) => {
  const d = w.diff[k];
  if (d.witness === null) return `Right: ${right}`;
  return d.extra !== null ? `It matches $${tt(d.extra)}$, which is not in the set.` : `It misses $${tt(d.missing)}$, which is in the set.`;
};

// q-trace
const NO11_POS = { q0: [-290, 40], q1: [0, 40], q2: [290, 40] };
const TRACE_CHOICES = [
  { id: 'a', state: 'q2', ok: false },
  { id: 'b', state: 'q1', ok: true },
  { id: 'c', state: 'q0', ok: true },
  { id: 'd', state: 'q2', ok: true },
];
const TRACE_ANSWER = TRACE_CHOICES.find((c) => c.state === NO11_RUN.at(-1) && c.ok === accepts(NO11, NO11_X)).id;
const FIRST_DEAD = NO11_RUN.indexOf('q2');

// q-nfa
const N1_POS = { a: [-290, 40], b: [0, 40], c: [290, 40] };
const N1_OPTS = { edgeOpts: { 'c>a': { bend: -150 } } };
const N1_WHY = (x) => {
  const ok = N1_ACC.includes(x);
  return ok ? `Accepted: for example via an accepting path that ends in $c$.` : `Rejected: no path reading $${tt(x)}$ ends in $c$.`;
};

// q-tm-step
const confAt = (run, k) => run.confs[k];
const TM_C3 = confAt(TM_PAR_RUN, TM_PAR_K);
const TM_DIST = [
  { id: 'a', c: TM_C3 },
  { id: 'b', c: { tape: [...TM_PAR_X], head: TM_C3.head, state: TM_C3.state } },
  { id: 'c', c: { ...TM_C3, state: 'q1' } },
  { id: 'd', c: { ...TM_C3, head: TM_C3.head - 1 } },
];
if (new Set(TM_DIST.map((d) => confTex(d.c))).size !== 4) throw new Error('final-automata: TM choices collide');
const TM_STEP_WHY = {
  a: 'Right: each 1 is crossed off as $x$ and flips the state; each 0 is skipped. After 3 steps the head is on cell 4.',
  b: 'The machine writes $x$ over every 1 it reads; the tape changes.',
  c: 'Two 1s have been read, so the state has flipped twice: back to $q_0$.',
  d: 'Every step moves the head right: after 3 steps it is on cell 4, not cell 3.',
};
const confRows = (run, upTo) => run.confs.slice(0, upTo + 1).map((c, i) => `- after ${i} step${i === 1 ? '' : 's'}: $${confTex(c)}$`).join('\n');

// FRQ tables
const D00_MEANING = { s: 'start, nothing read', z: 'read one 0', e: 'began with 00, even number of 1s so far', o: 'began with 00, odd number of 1s so far', d: 'dead: did not begin with 00' };
const ALT_MEANING = { s: 'start, nothing read', a: 'last symbol 0, no 00 or 11 yet', b: 'last symbol 1, no 00 or 11 yet', d: 'dead: saw 00 or 11' };
const meaningMd = (M, m) => M.states.map((q) => `- $${sub(q)}$: ${m[q]}${q === M.start ? ' (start)' : ''}${M.finals.includes(q) ? ' (accepting)' : ''}`).join('\n');
const SUB_LAB = (t) => texSet(N5_SUB.sets[t]);
const subsetTable = () => {
  const D = N5_SUB.D;
  const rows = D.states.map((t) => `${t === D.start ? '\\to ' : ''}${D.finals.includes(t) ? '{*}' : ''}${SUB_LAB(t)} & ${D.alphabet.map((a) => SUB_LAB(D.delta[t][a][0])).join(' & ')}`);
  return `\\begin{array}{r|cc} & ${D.alphabet.join(' & ')} \\\\ \\hline ${rows.join(' \\\\ ')} \\end{array}`;
};
const TM_PAL_SYMS = ['a', 'b', BLANK];

export default {
  id: 'final-automata',
  title: 'Final review: automata and Turing machines',
  goals: [
    'Trace finite automata and Turing machines on inputs, and name the language a DFA or a regular expression describes',
    'Design DFAs and NFAs for a regular language, complement a DFA, and convert an NFA to a DFA',
    'Write regular expressions for sets of strings, and every assignment 13 problem type',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'scope',
      title: 'What the final asks: chapter 10',
      scene(s) {
        return scope(s, 'From the exam guide (10.4–10.7) and assignment 13', [
          '• Follow an input through a finite state machine: the states, the last state, accepted or not.',
          '• Say which strings a machine accepts: the language it recognizes.',
          '• Draw a DFA or an NFA for a regular language, directly or with Kleene’s theorem.',
          '• Given an NFA, describe a DFA that recognizes the same language.',
          '• Read and write regular expressions; simulate a Turing machine on an input.',
        ]);
      },
      steps: [
        {
          say: 'The automata unit is the newest material and assignment thirteen covers it completely. First you trace machines and name their languages.',
          do: async (s, o) => {
            await o.head.fadeIn();
            await s.all(fadeRow(o.rows[0]), fadeRow(o.rows[1], 500));
          },
        },
        {
          say: 'Then you build them: DFAs and NFAs for a language, and a DFA from an NFA.',
          do: (s, o) => s.all(fadeRow(o.rows[2]), fadeRow(o.rows[3], 500)),
        },
        {
          say: 'Plus regular expressions both ways, and simulating a Turing machine. Every assignment thirteen problem type is in this review.',
          do: (s, o) => fadeRow(o.rows[4]),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'q-trace',
      kind: 'try',
      title: 'Quick: trace a DFA',
      say: 'Follow the input one symbol at a time.',
      prompt: `Run the DFA in the figure (input alphabet $\\{0, 1\\}$) on $${tt(NO11_X)}$. Which state does it end in, and is the string accepted?`,
      figure: (s) => fig(s, NO11, NO11_POS),
      answer: { type: 'choice', value: TRACE_ANSWER },
      choices: TRACE_CHOICES.map((c) => ({
        id: c.id,
        label: `ends in $${sub(c.state)}$, ${c.ok ? 'accepted' : 'rejected'}`,
        why:
          c.id === TRACE_ANSWER
            ? `Right: the run is $${runTex(NO11_RUN, NO11_X)}$, and $q_2$ is not accepting.`
            : c.state === 'q2'
              ? '$q_2$ is not double-circled: ending there means rejected.'
              : `The run reaches $q_2$ after ${FIRST_DEAD} symbols (at the $11$) and never leaves it.`,
      })),
      hint: 'Write the state under each symbol. Once in a state with only self-loops, you stay there.',
      solution: [
        `Start in $q_0$ and follow one arrow per symbol: $${runTex(NO11_RUN, NO11_X)}$.`,
        `The last state is $${sub(NO11_RUN.at(-1))}$, not accepting: $${tt(NO11_X)}$ is ${verdict(NO11, NO11_X)}.`,
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'q-language',
      kind: 'try',
      title: 'Quick: the language of a DFA',
      say: 'Same machine. Which strings does it accept?',
      prompt: 'Which set of strings does the DFA in the figure recognize?',
      figure: (s) => fig(s, NO11, NO11_POS),
      answer: { type: 'choice', value: NO11_ANSWER },
      choices: NO11_DESCS.map((d) => ({ id: d.id, label: d.text.replace(/^strings /, 'Strings '), why: descWhy(d, '$q_0$ means "last symbol not 1", $q_1$ "just read one 1"; a second 1 in a row goes to the dead state $q_2$.') })),
      hint: 'Say in words what each state remembers. Then check the options on short strings like $1$, $11$, $110$.',
      solution: [
        '$q_0$: no $11$ so far and the last symbol is not $1$ (or nothing read). $q_1$: no $11$ so far, last symbol $1$. $q_2$: $11$ has appeared.',
        'Accepting states $q_0$, $q_1$: the machine accepts exactly the strings with no two consecutive 1s.',
        ...NO11_DESCS.filter((d) => d.witness !== null).map((d) => `${d.text.replace(/^strings /, 'Strings ')}: ${descWhy(d, '')}`),
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'q-table',
      kind: 'try',
      title: 'Quick: a DFA given by its table',
      say: 'This machine is given as a table. What does it look for?',
      prompt: `A DFA over $\\{a, b\\}$ has this transition table ($\\to$ marks the start state, $*$ the accepting state):\n\n$$${deltaTable(AAB)}$$\n\nWhich language does it recognize?`,
      answer: { type: 'choice', value: AAB_ANSWER },
      choices: AAB_DESCS.map((d) => ({ id: d.id, label: d.text.replace(/^strings /, 'Strings '), why: descWhy(d, '$q$ remembers "a", $r$ "aa or more a\'s", and $b$ after that reaches $t$, which loops forever.') })),
      hint: 'The accepting state $t$ loops on both symbols. What does it take to get there from $p$?',
      solution: [
        '$p \\xrightarrow{a} q \\xrightarrow{a} r \\xrightarrow{b} t$, and from $r$ more $a$s stay in $r$; a $b$ too early sends $p$ or $q$ back to $p$.',
        'Once in $t$ the machine stays there. So it accepts exactly the strings that contain $\\mathtt{aab}$.',
        ...AAB_DESCS.filter((d) => d.witness !== null).map((d) => `${d.text.replace(/^strings /, 'Strings ')}: ${descWhy(d, '')}`),
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'q-read-1',
      kind: 'try',
      title: 'Quick: read a regular expression',
      say: 'Read the expression: what are its building blocks?',
      prompt: `Which description matches $${re(READ.r1.re)}$ over $\\{0, 1\\}$?`,
      answer: { type: 'choice', value: READ.r1.answer },
      choices: READ.r1.descs.map((d) => ({ id: d.id, label: d.text[0].toUpperCase() + d.text.slice(1), why: reDescWhy(READ.r1, d, 'the string is cut into blocks $0$ and $10$, so every 1 is followed by a 0.') })),
      hint: 'A string in $(A \\cup B)^*$ is a sequence of blocks, each $A$ or $B$.',
      solution: [
        `Strings of $${re(READ.r1.re)}$ are sequences of blocks $0$ and $10$: every $1$ is immediately followed by a $0$, and conversely any such string cuts into those blocks.`,
        ...READ.r1.descs.filter((d) => d.witness !== null).map((d) => `"${d.text}": ${reDescWhy(READ.r1, d, '')}`),
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'q-read-2',
      kind: 'try',
      title: 'Quick: count from the end',
      say: 'Where in the string is the fixed 1?',
      prompt: `Which description matches $${re(READ.r2.re)}$?`,
      answer: { type: 'choice', value: READ.r2.answer },
      choices: READ.r2.descs.map((d) => ({ id: d.id, label: d.text[0].toUpperCase() + d.text.slice(1), why: reDescWhy(READ.r2, d, 'after the 1 come exactly two symbols, so it is third from the end.') })),
      hint: 'After the fixed $1$ come exactly two arbitrary symbols.',
      solution: [
        `$${re(READ.r2.re)}$: anything, then $1$, then exactly two symbols. So the third symbol from the end is $1$ (and the length is at least $3$).`,
        ...READ.r2.descs.filter((d) => d.witness !== null).map((d) => `"${d.text}": ${reDescWhy(READ.r2, d, '')}`),
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'q-write-1',
      kind: 'try',
      title: 'Quick: write a regular expression',
      say: 'At least two zeros, anywhere. Which expression says exactly that?',
      prompt: 'Which regular expression describes the strings over $\\{0, 1\\}$ with **at least two** 0s?',
      answer: { type: 'choice', value: WRITE.two0.answer },
      choices: Object.entries(WRITE.two0.cands).map(([k, r]) => ({ id: k, label: `$${re(r)}$`, why: writeWhy(WRITE.two0, k, 'the first two 0s, with any 1s before and between them, then anything.') })),
      hint: 'Fix the first two 0s; what may come before, between and after them?',
      solution: [
        `$${re(WRITE.two0.cands[WRITE.two0.answer])}$: $1^*$ before the first 0, $1^*$ between the first and second 0, anything after. Every string with at least two 0s splits this way at its first two 0s.`,
        ...Object.keys(WRITE.two0.cands).filter((k) => k !== WRITE.two0.answer).map((k) => `$${re(WRITE.two0.cands[k])}$: ${writeWhy(WRITE.two0, k, '')}`),
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'q-write-2',
      kind: 'try',
      title: 'Quick: even length',
      say: 'Even length. Do not forget the empty string.',
      prompt: 'Which regular expression describes the strings over $\\{0, 1\\}$ of **even length**?',
      answer: { type: 'choice', value: WRITE.even.answer },
      choices: Object.entries(WRITE.even.cands).map(([k, r]) => ({ id: k, label: `$${re(r)}$`, why: writeWhy(WRITE.even, k, 'blocks of two arbitrary symbols, any number of them, including none.') })),
      hint: 'Group an even-length string into consecutive pairs of symbols.',
      solution: [
        `$${re(WRITE.even.cands[WRITE.even.answer])}$: any number (including zero) of blocks of two symbols. $\\lambda$ has length $0$, which is even.`,
        ...Object.keys(WRITE.even.cands).filter((k) => k !== WRITE.even.answer).map((k) => `$${re(WRITE.even.cands[k])}$: ${writeWhy(WRITE.even, k, '')}`),
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'q-nfa',
      kind: 'try',
      title: 'Quick: does the NFA accept?',
      say: 'An NFA accepts if some path ends in an accepting state. Select every string it accepts.',
      prompt: 'Select **all** strings the NFA in the figure accepts.',
      figure: (s) => fig(s, N1, N1_POS, N1_OPTS),
      answer: { type: 'multi', value: N1_ACC },
      choices: N1_STRINGS.map((x) => ({ id: x, label: `$${tt(x)}$`, why: N1_WHY(x) })),
      hint: 'Track the set of states you could be in after each symbol (start: $\\{a\\}$).',
      solution: [
        'Track the set of reachable states, symbol by symbol; the string is accepted when the last set contains $c$.',
        ...N1_STRINGS.map((x) => {
          let set = [N1.start];
          const sets = [set];
          for (const ch of x) {
            set = N1.states.filter((q) => set.some((p) => N1.delta[p][ch].includes(q)));
            sets.push(set);
          }
          return `- $${tt(x)}$: $${sets.map((t, i) => (i === 0 ? texSet(t) : `\\xrightarrow{${x[i - 1]}} ${texSet(t)}`)).join(' ')}$: ${N1_ACC.includes(x) ? 'contains $c$, accepted' : 'no $c$, rejected'}.`;
        }),
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'q-subset',
      kind: 'try',
      title: 'Quick: size of the subset construction',
      say: 'Build only the subsets you can actually reach. How many are there?',
      prompt: 'Apply the subset construction to the same NFA, keeping only the subsets reachable from $\\{a\\}$. How many states does the DFA have?',
      figure: (s) => fig(s, N1, N1_POS, N1_OPTS),
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: `$${2 ** N1.states.length}$`, why: `$2^3 = 8$ counts every subset of $\\{a, b, c\\}$; only ${N1_SUB.T.length} are reachable from $\\{a\\}$.` },
        { id: 'b', label: `$${N1_SUB.T.length}$`, why: `Right: $${N1_SUB.T.map((t) => texSet(N1_SUB.sets[t])).join(',\\ ')}$.` },
        { id: 'c', label: `$${N1.states.length}$`, why: 'The DFA\'s states are sets of NFA states, and here more than three sets occur.' },
        { id: 'd', label: `$${N1_SUB.T.length + 1}$`, why: `Starting from $\\{a\\}$, $\\varnothing$ never appears here: $a$ has a move on both symbols. Only ${N1_SUB.T.length} sets occur.` },
      ],
      hint: 'Start with $\\{a\\}$; for each new set and each symbol, take the union of the moves.',
      solution: [
        'From $\\{a\\}$, compute the move on $0$ and on $1$ of each new set:',
        ...N1_SUB.T.map((t) => `- $${texSet(N1_SUB.sets[t])} \\xrightarrow{0} ${texSet(N1_SUB.sets[N1_SUB.D.delta[t]['0'][0]])}$, $\\xrightarrow{1} ${texSet(N1_SUB.sets[N1_SUB.D.delta[t]['1'][0]])}$`),
        `No new sets appear: ${N1_SUB.T.length} states, accepting those that contain $c$.`,
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'q-swap',
      kind: 'try',
      title: 'Quick: complementing an NFA',
      say: 'Swapping accepting and non-accepting states complements a DFA. Does it work for this NFA?',
      prompt: 'Make every accepting state of the NFA in the figure non-accepting and vice versa. Does the new NFA recognize the complement of the original language?',
      figure: (s) => fig(s, N1, N1_POS, N1_OPTS),
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: 'Yes, swapping always complements', why: `Not for an NFA: $${tt(N1_SWAP_W)}$ is accepted by both machines.` },
        { id: 'b', label: `No: both machines accept $${tt(N1_SWAP_W)}$`, why: `Right: one path on $${tt(N1_SWAP_W)}$ ends in $c$ (accepted by the original) and another stays in $a$ (accepted after the swap). Complement the subset DFA instead.` },
        { id: 'c', label: 'Yes, because the NFA has no missing transitions', why: '$c$ has no move on $0$, and more importantly the NFA has several paths: one accepting path is enough to accept.' },
        { id: 'd', label: 'No, because NFAs cannot recognize complements', why: 'Every regular language has a regular complement; you just complement a DFA for it, not the NFA.' },
      ],
      hint: 'An NFA accepts when **some** path ends in an accepting state. Can two paths disagree?',
      solution: [
        `On $${tt(N1_SWAP_W)}$ the NFA can go $a \\to b \\to c$ (accepting) or $a \\to a \\to a$ (not accepting). It accepts, because one path ends in $F$.`,
        `After the swap, the path ending in $a$ is accepting, so the new machine also accepts $${tt(N1_SWAP_W)}$: it does not recognize the complement.`,
        'Swapping works for a DFA because each string has exactly one run, which ends in $F$ or not. For an NFA, first build the DFA (subset construction), then swap.',
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'q-tm-step',
      kind: 'try',
      title: 'Quick: a Turing machine configuration',
      say: 'Look up the state and the symbol under the head, write, change state, move. Three times.',
      prompt: `A Turing machine with input alphabet $\\{0, 1\\}$, blank $*$ and this table (an empty cell means $(q_{\\text{rej}}, \\text{same symbol}, R)$):\n\n$$${tmTable(TM_PAR, ['0', '1', BLANK])}$$\n\nIt starts in $q_0$ on the leftmost cell of $${tt(TM_PAR_X)}$. Which is the configuration after **${TM_PAR_K} steps** (written $u\\,q\\,v$: the state sits just left of the scanned symbol)?`,
      answer: { type: 'choice', value: 'a' },
      choices: [TM_DIST[2], TM_DIST[0], TM_DIST[3], TM_DIST[1]].map((d) => ({ id: d.id, label: `$${confTex(d.c)}$`, why: TM_STEP_WHY[d.id] })),
      hint: 'Write the configuration after every step; there are only three.',
      solution: [
        `Configurations:\n${confRows(TM_PAR_RUN, TM_PAR_K)}`,
        `After ${TM_PAR_K} steps: $${confTex(TM_C3)}$. (The machine accepts at the blank exactly when it has crossed off an even number of 1s.)`,
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'q-tm-run',
      kind: 'try',
      title: 'Quick: run a Turing machine to the end',
      say: 'Run the machine until it halts. How many steps, and which way does it halt?',
      prompt: `This Turing machine has input alphabet $\\{a, b\\}$ and blank $*$ (an empty cell means $(q_{\\text{rej}}, \\text{same symbol}, R)$; a move left on the leftmost cell stays put):\n\n$$${tmTable(TM_PAL, TM_PAL_SYMS)}$$\n\nOn input $${tt('ab')}$, how many steps does it run, and does it accept?`,
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: `accepts after ${TM_PAL_AB.steps} steps`, why: `In step ${TM_PAL_AB.steps} the machine is in $q_3$ (the last symbol must be $a$) reading $b$, and that entry goes to $q_{\\text{rej}}$.` },
        { id: 'b', label: `rejects after ${TM_PAL_AB.steps - 1} steps`, why: 'Count the step into $q_{\\text{rej}}$ too: it is a step like any other.' },
        { id: 'c', label: `rejects after ${TM_PAL_AB.steps} steps`, why: `Right: ${TM_PAL_AB.confs.map((c) => `$${confTex(c)}$`).join(' → ')}.` },
        { id: 'd', label: `rejects after ${TM_PAL_AB.steps + 1} steps`, why: 'The machine halts as soon as it enters $q_{\\text{rej}}$; it takes no further step.' },
      ],
      hint: 'After erasing the first symbol, $q_1$ runs right to the blank, then $q_3$ checks the last symbol.',
      solution: [
        `Configurations:\n${confRows(TM_PAL_AB, TM_PAL_AB.steps)}`,
        `It halts in $q_{\\text{rej}}$ after ${TM_PAL_AB.steps} steps: $\\mathtt{ab}$ is ${TM_PAL_AB.result === 'reject' ? 'rejected' : 'accepted'} (the first symbol, $a$, does not match the last, $b$).`,
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'q-kleene-empty',
      kind: 'try',
      title: 'Quick: the star of the empty set',
      say: 'What is the Kleene star of the empty set?',
      prompt: 'What is $\\varnothing^*$?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: '$\\varnothing$', why: '$A^* = A^0 \\cup A^1 \\cup \\cdots$, and $A^0 = \\{\\lambda\\}$ for every $A$, even $\\varnothing$.' },
        { id: 'b', label: '$\\{\\lambda\\}$', why: 'Right: $\\varnothing^0 = \\{\\lambda\\}$ and $\\varnothing^k = \\varnothing$ for $k \\ge 1$.' },
        { id: 'c', label: '$\\{\\varnothing\\}$', why: 'A language is a set of strings; $\\varnothing$ is not a string.' },
        { id: 'd', label: '$\\{0, 1\\}^*$', why: 'There are no blocks to concatenate; only the empty concatenation, $\\lambda$, is left.' },
      ],
      hint: 'Concatenating zero strings gives $\\lambda$.',
      solution: ['$\\varnothing^* = \\bigcup_{k \\ge 0} \\varnothing^k = \\{\\lambda\\} \\cup \\varnothing \\cup \\varnothing \\cup \\cdots = \\{\\lambda\\}$: the empty concatenation is always available.'],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'q-kleene-member',
      kind: 'try',
      title: 'Quick: in the Kleene closure?',
      say: 'Cut the string into blocks from the set. Which one can be cut?',
      prompt: `Which string is in $${texSet(KL_SET.map(tt))}^*$?`,
      answer: { type: 'choice', value: KL_IN },
      choices: KL_CANDS.map((x) => ({
        id: x,
        label: `$${tt(x)}$`,
        why:
          x === KL_IN
            ? 'Right: $\\mathtt{0} \\cdot \\mathtt{01} \\cdot \\mathtt{0}$.'
            : x.startsWith('1')
              ? 'Every block starts with $0$, so no string in the closure starts with $1$.'
              : 'Every $1$ must come right after a $0$ (as the block $\\mathtt{01}$), so $11$ cannot occur.',
      })),
      hint: 'Both blocks start with $0$, and every $1$ is the end of a block $\\mathtt{01}$.',
      solution: [`$${tt(KL_IN)} = \\mathtt{0}\\,\\mathtt{01}\\,\\mathtt{0}$. A string is in $\\{\\mathtt{0}, \\mathtt{01}\\}^*$ iff it is empty or starts with $0$ and has no $11$; the others fail one of these.`],
    },

    // 16 -----------------------------------------------------------------------------------------------
    {
      id: 'toolkit',
      title: 'Written problems: designing machines',
      scene(s) {
        const rows = [
          line(s, '**DFA:** label what each state remembers.', 80, C.blue),
          line(s, '• One arrow per state and symbol; a dead state.', 138),
          line(s, '• Test strings just inside and just outside.', 196),
          line(s, '**Complement:** swap $F$ and $S - F$ in a DFA.', 275, C.blue),
          line(s, '**Kleene:** $A \\cup B$, $AB$, $A^*$ from parts.', 345, C.blue),
          line(s, '**NFA to DFA:** reachable sets from $\\{s_0\\}$.', 415, C.blue),
          line(s, '**Turing machine:** one configuration per step.', 485, C.blue),
          line(s, 'Empty table cells mean reject.', 540, C.muted),
        ];
        return { rows };
      },
      steps: [
        {
          say: 'For a DFA design, decide what each state remembers and write it next to the state. Then make sure every state has one arrow for each symbol, with a dead state if needed, and test a few strings.',
          do: (s, o) => s.all(fadeRow(o.rows[0]), fadeRow(o.rows[1], 900), fadeRow(o.rows[2], 1800)),
          hold: 2000,
        },
        {
          say: 'To complement, swap accepting and non-accepting states of a DFA, never of an NFA. Kleene\'s theorem builds machines for union, concatenation and star.',
          do: (s, o) => s.all(fadeRow(o.rows[3]), fadeRow(o.rows[4], 900)),
        },
        {
          say: 'The subset construction starts from the set holding the start state. And a Turing machine problem is a list of configurations, one per step, where an empty table cell means reject.',
          do: (s, o) => s.all(fadeRow(o.rows[5]), fadeRow(o.rows[6], 900), fadeRow(o.rows[7], 1600)),
        },
      ],
    },

    // 17 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-design',
      kind: 'workout',
      title: 'Written problem: design a DFA (A13 #2)',
      say: 'Assignment thirteen, problem two. Draw the DFA on paper, and label what each state remembers.',
      prompt: 'Design a deterministic finite-state automaton with input alphabet $\\{0, 1\\}$ that accepts a string $x$ if and only if $x$ **begins with 00** and has an **odd number of 1s**.',
      answer: { type: 'proof', noun: 'design' },
      hints: [
        'Two jobs, one after the other: check the first two symbols, then track the parity of the 1s.',
        'Any string that does not start with 00 can never be accepted: send it to a dead state.',
      ],
      solution: [
        `States and what they remember:\n${meaningMd(D00, D00_MEANING)}`,
        `Transition table ($\\to$ start, $*$ accepting):\n\n$$${deltaTable(D00)}$$`,
        'Why it works: the first two symbols must both be 0 to reach $e$; any 1 before that goes to $d$, which loops forever. From $e$ on, each 1 flips between $e$ and $o$ and each 0 keeps the state, so after reading $x$ the machine is in $o$ exactly when $x$ began with 00 and has an odd number of 1s.',
        `Checks: ${['001', '0011', '101'].map((x) => `$${tt(x)}$: $${runTex(runDFA(D00, x), x)}$, ${verdict(D00, x)}`).join('; ')}.`,
      ],
      rubric: [
        'A start state and a state after one 0, with a 1 there leading to a dead state (2 points).',
        'Two states after 00 tracking the parity of the 1s, with 1 switching them and 0 looping (3 points).',
        'Accepting state: exactly "began with 00, odd number of 1s" (2 points).',
        'Every state has exactly one transition on 0 and one on 1 (it is a DFA) (2 points).',
        'States labelled with what they remember, or a short argument it is correct (1 point).',
      ],
    },

    // 18 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-complement',
      kind: 'workout',
      title: 'Written problem: complementing a DFA (A13 #4)',
      say: 'Assignment thirteen, problem four: complement a DFA, then use it.',
      prompt:
        '(a) Let $M_0$ be a DFA with input alphabet $I$ that recognizes $L \\subseteq I^*$. Explain how to modify $M_0$ into a machine $M_1$ that recognizes $\\overline{L} = I^* - L$, and why it works.\n\n' +
        '(b) Design a DFA with input alphabet $\\{0, 1\\}$ that accepts exactly the strings that contain **no** $00$ and **no** $11$.\n\n' +
        '(c) Use (a) and (b) to give an FSM that recognizes the strings with at least one $00$ or at least one $11$.',
      answer: { type: 'proof', noun: 'solution' },
      hints: [
        'In a DFA every string has exactly one run. What decides acceptance?',
        'For (b), remember the last symbol; a repeat of it means failure for good.',
      ],
      solution: [
        '**(a)** Keep the states, start state and transitions of $M_0$, and make the accepting states $S - F$ (every non-accepting state becomes accepting and vice versa). Since $M_0$ is deterministic and complete, each $x \\in I^*$ has exactly one run, ending in one state $q$. $x \\in L$ iff $q \\in F$ iff $q \\notin S - F$, so $M_1$ accepts exactly $\\overline{L}$.',
        `**(b)** States:\n${meaningMd(ALT, ALT_MEANING)}`,
        `$$${deltaTable(ALT)}$$`,
        'Reading the same symbol twice in a row (a 0 in state $a$, a 1 in state $b$) means $00$ or $11$ appeared, so go to $d$ for good. Accepting: $s$, $a$, $b$.',
        `**(c)** "At least one $00$ or at least one $11$" is the complement of (b). Apply (a): same table, accepting states now $${texSet(ALT_C.finals.map(sub))}$ only:`,
        `$$${deltaTable(ALT_C)}$$`,
      ],
      rubric: [
        '(a) Swap accepting and non-accepting states (2 points), with the reason: one run per string in a DFA (2 points).',
        '(b) A correct, complete DFA remembering the last symbol, with a dead state (3 points).',
        '(c) The (b) machine with accepting state(s) swapped, and the language identified as the complement (3 points).',
      ],
    },

    // 19 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-regex-read',
      kind: 'workout',
      title: 'Written problem: describe the regular sets (A13 #6)',
      say: 'Assignment thirteen, problem six. Describe each set in words, precisely enough that a reader could test any string.',
      prompt: `Describe the set of strings in each regular set (over $\\{0, 1\\}$).\n\n(a) $${re(RE6.a.re)}$ (b) $${re(RE6.b.re)}$ (c) $${re(RE6.c.re)}$ (d) $${re(RE6.d.re)}$`,
      answer: { type: 'proof', noun: 'answer' },
      hints: ['For (c) and (d), cut a string into the blocks inside the star and ask what the blocks force.'],
      solution: [
        '**(a)** Any number of 1s (possibly none) followed by a single 0: the strings with exactly one 0, which is the last symbol. $\\{0, 10, 110, \\ldots\\}$.',
        '**(b)** Exactly two strings: $\\{\\mathtt{111}, \\mathtt{000}\\}$.',
        '**(c)** Sequences of blocks $1$ and $00$: the strings in which every maximal run of 0s has even length (including $\\lambda$ and strings with no 0).',
        '**(d)** Sequences of blocks $0^k1$ with $k \\ge 1$: $\\lambda$, or a string that starts with 0, ends with 1, and has no two consecutive 1s.',
        'Each description was checked against the expression on every string up to length 10.',
      ],
      rubric: [
        '(a) Exactly one 0, at the end (2 points).',
        '(b) The two strings, and nothing else (2 points).',
        '(c) Runs of 0s have even length; $\\lambda$ included (3 points).',
        '(d) $\\lambda$, or starts with 0, ends with 1, no $11$ (3 points).',
      ],
    },

    // 20 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-regex-write',
      kind: 'workout',
      title: 'Written problem: write regular expressions (A13 #7)',
      say: 'Assignment thirteen, problem seven. For each set, write the expression, then test it on the empty string and one borderline string.',
      prompt:
        'Express each subset of $\\{0, 1\\}^*$ with a regular expression.\n\n' +
        '(a) The strings that contain exactly one 0.\n\n' +
        '(b) The strings ending in 1 and not containing 000.\n\n' +
        '(c) The strings of one or more 0s followed by a 1.\n\n' +
        '(d) The strings with either no 1 preceding a 0 or no 0 preceding a 1.',
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        'For (b), cut the string after each 1: every block is $1$, $01$ or $001$.',
        'For (d), "no 1 before any 0" means all the 0s come first.',
      ],
      solution: [
        `**(a)** $${re(RE7.a.re)}$.`,
        `**(b)** $${re(RE7.b.re)}$. Cut after each 1: since the string ends in 1, it is a sequence of blocks, each a 1 preceded by at most two 0s (three would be $000$). The $+$ matters: with a star, $${tt(RE7B_STAR)}$ would be included, and it does not end in 1.`,
        `**(c)** $${re(RE7.c.re)}$ (also written $0^+1$).`,
        `**(d)** "No 1 precedes a 0" means every 0 comes before every 1: $0^*1^*$. "No 0 precedes a 1": $1^*0^*$. Either: $${re(RE7.d.re)}$.`,
        'Each expression was checked against its set on every string up to length 10.',
      ],
      rubric: [
        '(a) $1^*01^*$ or equivalent (2 points).',
        '(b) Ends in 1, no $000$, and excludes $\\lambda$ (3 points).',
        '(c) $00^*1$ or equivalent (2 points).',
        '(d) Union of $0^*1^*$ and $1^*0^*$ (3 points).',
      ],
    },

    // 21 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-nfa',
      kind: 'workout',
      title: 'Written problem: NFAs for regular sets (A13 #8)',
      say: 'Assignment thirteen, problem eight. An NFA may leave out moves, which keeps these small.',
      prompt: `Find nondeterministic finite-state automata that recognize each regular set over $\\{0, 1\\}$.\n\n(a) $${re(NFA8.a.re)}$ (b) $${re(NFA8.b.re)}$`,
      answer: { type: 'proof', noun: 'design' },
      hints: [
        '(a) $\\lambda$ is in $(10)^*$, so the start state is accepting. Add a separate branch for the single string $0$.',
        '(b) After the first 1, each block is two symbols: anything, then 0.',
      ],
      solution: [
        `**(a)** Missing entries mean no move ($\\varnothing$):\n\n$$${nfaTable(NFA8.a.M)}$$`,
        '$s$ is accepting ($\\lambda \\in (10)^*$); $s \\xrightarrow{1} p \\xrightarrow{0} q$ reads one block $10$, and $q \\xrightarrow{1} p$ starts the next, so $q$ is accepting. The branch $s \\xrightarrow{0} r$ with $r$ accepting and no moves out of $r$ accepts just $0$.',
        `**(b)**\n\n$$${nfaTable(NFA8.b.M)}$$`,
        '$s \\xrightarrow{1} f$ reads the leading 1; $f$ is accepting (zero blocks). A block $10$ or $00$ is "any symbol, then 0": $f \\xrightarrow{0, 1} g \\xrightarrow{0} f$.',
        'Both machines were checked against their expressions on every string up to length 10. A machine built by Kleene\'s construction is also a correct answer.',
      ],
      rubric: [
        '(a) Start state accepting, a loop reading $10$ blocks, and a separate path for $0$ alone (no extra strings such as $00$ or $100$) (5 points).',
        '(b) A leading 1, then a loop reading two-symbol blocks ending in 0, with the right accepting state (5 points).',
      ],
    },

    // 22 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-subset',
      kind: 'workout',
      title: 'Written problem: NFA to DFA',
      say: 'An exam-style conversion. Build the table one reachable set at a time.',
      prompt: `The NFA $N$ over $\\{a, b\\}$ has this table (start $p$, accepting $r$):\n\n$$${nfaTable(N5)}$$\n\n(a) Use the subset construction to describe a DFA that recognizes the same language (only reachable states).\n\n(b) Which language is it?`,
      answer: { type: 'proof', noun: 'construction' },
      hints: ['Start from $\\{p\\}$. For each new set $T$ and symbol $\\sigma$, the next set is the union of $f(t, \\sigma)$ over $t \\in T$.'],
      solution: [
        `**(a)** Start state $\\{p\\}$. Each row is a reachable set; the accepting sets are those containing $r$:\n\n$$${subsetTable()}$$`,
        `${N5_SUB.T.length} states (out of $2^3 = 8$ subsets).`,
        '**(b)** $p$ loops on everything, $p \\xrightarrow{a} q \\xrightarrow{b} r$, and $r$ loops on everything: $N$ accepts exactly the strings that **contain** $\\mathtt{ab}$. The DFA agrees on every string up to length 9.',
      ],
      rubric: [
        'Start state $\\{p\\}$ (1 point).',
        `All ${N5_SUB.T.length} reachable sets with correct transitions on $a$ and $b$ (5 points).`,
        'Accepting states: exactly the sets containing $r$ (2 points).',
        '(b) Strings containing $ab$ (2 points).',
      ],
    },

    // 23 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-tm',
      kind: 'workout',
      title: 'Written problem: simulate a Turing machine',
      say: 'A Turing machine problem, zyBooks style. Write every configuration until the machine halts.',
      prompt: `A Turing machine has input alphabet $\\{a, b\\}$, blank $*$, start state $q_0$ and this table (an empty cell means $(q_{\\text{rej}}, \\text{same symbol}, R)$; a move left on the leftmost cell stays put):\n\n$$${tmTable(TM_PAL, TM_PAL_SYMS)}$$\n\n(a) Give the configuration after ${TM_PAL_K} steps on input $${tt(TM_PAL_X)}$.\n\n(b) Simulate it on $${tt(TM_PAL_Y)}$: how many steps until it halts, and does it accept? Give the last two configurations.\n\n(c) Describe in words the strings it accepts.`,
      answer: { type: 'proof', noun: 'solution' },
      hints: [
        '$q_0$ erases the first symbol and remembers it in the state ($q_1$ for $a$, $q_2$ for $b$).',
        'Then it runs to the right end, checks the last symbol ($q_3$ or $q_4$), erases it, and walks back ($q_5$).',
      ],
      solution: [
        `**(a)**\n${confRows(TM_PAL_RUN, TM_PAL_K)}`,
        `**(b)**\n${confRows(TM_PAL_YRUN, TM_PAL_YRUN.steps)}`,
        `It halts after ${TM_PAL_YRUN.steps} steps in $q_{\\text{rej}}$: $${tt(TM_PAL_Y)}$ is rejected (first symbol $a$, last symbol $b$). The last two configurations: $${confTex(TM_PAL_YRUN.confs.at(-2))}$ and $${confTex(TM_PAL_YRUN.confs.at(-1))}$.`,
        `**(c)** Each pass erases the first symbol, then checks that the last remaining symbol matches it and erases that too; it accepts when nothing (or one symbol) is left. So it accepts exactly the **palindromes** over $\\{a, b\\}$, including $\\lambda$. (On $${tt(TM_PAL_X)}$ it accepts after ${TM_PAL_RUN.steps} steps; the claim was checked on every string up to length 7.)`,
      ],
      rubric: [
        `(a) The configuration after ${TM_PAL_K} steps: $${confTex(TM_PAL_RUN.confs[TM_PAL_K])}$ (3 points).`,
        `(b) Rejects, after ${TM_PAL_YRUN.steps} steps, with the last two configurations correct (3 points).`,
        '(c) Palindromes, with $\\lambda$ (and single symbols) accepted (4 points).',
      ],
    },

    // 24 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-nfa',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Explain the difference between a DFA and an NFA, and what the subset construction does.',
      prompt: 'What is the difference between a DFA and an NFA, when does an NFA accept, and how does the subset construction turn an NFA into a DFA? Why must you use a DFA to complement a language?',
      points: [
        'A DFA has exactly one move per state and symbol; an NFA may have several or none.',
        'An NFA accepts a string when at least one way of reading it ends in an accepting state.',
        'The subset construction tracks the set of states the NFA could be in: start at $\\{s_0\\}$, move a set to the union of its moves, accept sets that contain an accepting state.',
        'Swapping accepting states complements a DFA (one run per string) but not an NFA, where one path may accept and another reject the same string.',
      ],
    },

    // 25 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Before the exam',
      scene(s) {
        const items = [
          line(s, '• Trace one state per symbol; name a language by what each state remembers, then test it.', 100),
          line(s, '• Design: label states, one arrow per symbol, a dead state. Complement a DFA by swapping $F$.', 190),
          line(s, '• NFA: accepts if some path does. Subset construction: reachable sets only.', 280),
          line(s, '• Regular expressions: blocks under a star; check $\\lambda$ and the borderline strings.', 370),
          line(s, '• Turing machines: one configuration per step; empty cells reject.', 460),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Trace one state per symbol, and name a language by what each state remembers. Design with labelled states and a dead state, and complement a DFA by swapping its accepting states.',
          do: (s, o) => s.all(fadeRow(o.items[0]), fadeRow(o.items[1], 1000)),
        },
        {
          say: 'An NFA accepts if some path does, and the subset construction keeps only reachable sets. For regular expressions, think in blocks and check the empty string.',
          do: (s, o) => s.all(fadeRow(o.items[2]), fadeRow(o.items[3], 1000)),
        },
        {
          say: 'And for a Turing machine, write one configuration per step until it halts.',
          do: (s, o) => fadeRow(o.items[4]),
        },
      ],
    },
  ],
};
