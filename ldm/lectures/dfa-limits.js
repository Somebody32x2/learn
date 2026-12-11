/**
 * Lecture 45 · What finite automata cannot do (ldm/PLAN.md). CSE 2400 schedule: Dec 1.
 *
 * Beat design:
 *   run-repeat        a 3-state machine reads 1111: five states in the run, so one repeats; the stretch between is a loop
 *   result-a          at most c states and 1^c accepted ⇒ the loop runs again and 1^(c+t) is accepted; brute force for c = 3
 *   chain             the (c + 2)-state machine for {1^4}: a chain q0 … q4 and hell; why c + 1 states fail too (written out)
 *   try-forced        how many states {11, 11111} needs, from the run on 11111
 *   counting-attempt  a machine for 0^n 1^n that counts zeros up to two: 00 and 000 share a state, so 00011 slips in
 *   result-b          the general proof: N + 1 prefixes 0^i, a loop on 0^t, 0^N 1^N split at the loop, 0^(N+t) 1^N accepted; no DFA accepts L
 *   trap              {0}*{1}* has loops and a DFA accepts it: the longer string must leave the language, for every loop
 *   try-nonreg        a^n b^(2n): which string the shared state forces (choice)
 *   wo-loop           find the first loop in a unary machine's run on 1^c and the longer accepted string (generate)
 *   wo-proof          prove that no DFA accepts a language, by the repeated-state argument (generate; written, rubric)
 *   explain-limits    loops from pigeonhole, the bounds for {1^c}, why 0^n 1^n is out of reach
 *   recap             the ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';
import { edges, runDFA } from '../model/automata.js';
import {
  SUSPECT, SUSPECT_X, SUSPECT_PUMP, BRUTE, BRUTE_C, CHAIN, CHAIN_C, ZC, ZC_REP, ZC_GOOD, ZC_BAD, STAR,
  NONREG, TRY_LENGTHS, TRY_BOUND, TRY_NONREG, unaryLoopCase,
} from '../model/limits.js';

// ---------------------------------------------------------------- data (pure)
/** Spoken math for `say`: $tex$ followed by {words}. */
const sp = (tex, words) => `$${tex}$` + `{${words}}`;

const tt = (w) => (w === '' ? '\\lambda' : `\\mathtt{${w}}`);
const ones = (k) => (k === 0 ? '\\lambda' : k === 1 ? '1' : `1^{${k}}`);
const loopOpts = (e, dir = 'up') => (e[0] === e[1] ? [...e, { loop: dir }] : e);

// run-repeat
const SR = SUSPECT_PUMP.run; // p q r q r
const SR_TEX = SR.map((q, k) => `\\part{s${k}}{${q}}`).join(' \\xrightarrow{1} ');
const SR_STATES = SUSPECT.states.length;
const SR_REP = SR[SUSPECT_PUMP.i];

// chain
const CH_RUN = runDFA(CHAIN, '1'.repeat(CHAIN_C));
const CH_LABELS = Object.fromEntries(CHAIN.states.map((q) => [q, q === 'h' ? 'h' : `q_{${q.slice(1)}}`]));
const CH_NODES = Object.fromEntries(CHAIN.states.map((q, k) => [q, [-350 + 140 * k, 0]]));
const CH_EDGES = edges(CHAIN).map((e) => loopOpts(e));
const CH_SIZE = CHAIN.states.length;

// counting-attempt (hell is not drawn)
const ZC_NODES = { z0: [-300, -70], z1: [-120, -70], z2: [60, -70], a: [-120, 110], b: [60, 110] };
const ZC_LABELS = { z0: 'z_0', z1: 'z_1', z2: 'z_2', a: 'a', b: 'b' };
const ZC_EDGES = edges(ZC).filter(([s, t]) => s !== 'h' && t !== 'h').map((e) => loopOpts(e));
const ZC_RUN_GOOD = runDFA(ZC, ZC_GOOD);
const ZC_RUN_BAD = runDFA(ZC, ZC_BAD);
const ZC_SHARED = runDFA(ZC, '0'.repeat(ZC_REP[0])).at(-1);

// trap
const STAR_EDGES = edges(STAR).map((e) => loopOpts(e));

// try-forced
const TF_CHOICES = [
  { k: TRY_LENGTHS.length, why: 'Two strings do not mean two states: the bound comes from the length of a run, not from how many strings the language has.' },
  { k: TRY_LENGTHS[0] + 1, why: `That is what the run on $${ones(TRY_LENGTHS[0])}$ gives. The longer string gives a stronger bound.` },
  { k: TRY_BOUND - 1, why: `With $${TRY_BOUND - 1}$ states the run on $${ones(TRY_LENGTHS[1])}$ still passes through $${TRY_BOUND}$ states, so one repeats. That many states is ruled out as well.` },
  { k: TRY_BOUND, why: `Right: with at most $${TRY_BOUND - 1}$ states, the ${TRY_BOUND} states of the run on $${ones(TRY_LENGTHS[1])}$ include a repeat, the loop can run again, and a longer string outside the language is accepted.` },
].map((c, n) => ({ id: 'abcd'[n], label: `at least $${c.k}$ states`, why: c.why, k: c.k }));
const TF_ANSWER = TF_CHOICES.find((c) => c.k === TRY_BOUND).id;
const TF_LANG = `\\{${TRY_LENGTHS.map((k) => '1'.repeat(k)).join(', ')}\\}`;

// try-nonreg
const TN_ANSWER = TRY_NONREG.find((c) => c.ok).id;

// wo-loop: a unary machine accepting 1^c with at most c states
const sub = (k) => `s_{${k}}`;
function loopItem({ next, c }) {
  const r = unaryLoopCase(next, c);
  const n = next.length;
  const trans = next.map((t, k) => `f(${sub(k)}, 1) = ${sub(t)}`).join(', \\ ');
  const runTex = r.run.map((q) => sub(q.slice(1))).join(', ');
  return {
    prompt: `A DFA $M$ over the alphabet $\\{1\\}$ has the ${n} states $${sub(0)}, \\dots, ${sub(n - 1)}$, start state $${sub(0)}$, accepting state $${sub(r.final)}$ and transitions $$${trans}.$$ It accepts $${ones(c)}$ and has at most ${c} states, so its run on $${ones(c)}$ repeats a state. (Write $s^{(k)}$ for the state of the run after the first $k$ symbols, so $s^{(0)} = ${sub(0)}$.) Take the **first** repeat: the smallest $j$ with $s^{(j)} = s^{(i)}$ for some $i < j$. Going round that loop once more, $M$ also accepts $1^{c + t}$ with $c = ${c}$ and $t = j - i$. What is $c + t$?`,
    answer: { type: 'number', value: r.longer },
    hints: [
      `Write out the run $s^{(0)}, s^{(1)}, \\dots, s^{(${c})}$ by following the arrow for $1$ from each state, starting at $${sub(0)}$.`,
      `The run begins $${r.run.slice(0, 3).map((q) => sub(q.slice(1))).join(', ')}, \\dots$; stop at the first state you have already written down.`,
    ],
    solution: [
      `The run on $${ones(c)}$ is $$${runTex}.$$`,
      `The first repeat is at step $j = ${r.j}$: $s^{(${r.j})} = s^{(${r.i})} = ${sub(r.run[r.j].slice(1))}$. Between steps ${r.i} and ${r.j} the machine read $${ones(r.t)}$ and came back, so $t = ${r.t}$.`,
      `Going round once more, $${ones(r.longer)}$ ends in the same state $${sub(r.final)}$ as $${ones(c)}$, so $M$ accepts it: $c + t = ${r.longer}$. In particular $M$ does not accept exactly $\\{${ones(c)}\\}$.`,
    ],
  };
}
const LOOP_FIXED = { next: [1, 2, 3, 1], c: 6 };

// wo-proof: a language that a loop on its first block breaks
const PROOF_RUBRIC = [
  'Assumes that a DFA with some number $N$ of states accepts exactly $L$, with $N$ arbitrary rather than a specific number.',
  'Looks at the $N + 1$ prefixes of the first block and uses the pigeonhole principle to get two of them that end in the same state, a loop of length $t \\ge 1$.',
  'Picks a string of $L$ whose run passes through that loop, and goes round the loop once more to get a string the machine also accepts.',
  'Shows the new string is outside $L$ for every $t \\ge 1$, and concludes that no DFA, whatever its number of states, accepts exactly $L$.',
];
function proofItem(L) {
  const a = L.a;
  return {
    prompt: `Prove that no DFA accepts exactly the language $L = ${L.tex}$. Suppose a DFA with $N$ states does, and use the repeated-state argument to reach a contradiction.`,
    answer: { type: 'proof' },
    hints: [
      `Look at the states $M$ is in after reading $${a}^0, ${a}^1, \\dots, ${a}^N$: there are $N + 1$ prefixes and only $N$ states.`,
      `Use the string $${L.baseTex}$, which is in $L$. Where does going round the loop on $${a}^t$ once more take you?`,
    ],
    solution: [
      `Suppose a DFA $M$ with $N$ states accepts exactly $L$. The $N + 1$ prefixes $${a}^0, ${a}^1, \\dots, ${a}^N$ lead to only $N$ states, so by the pigeonhole principle two of them, $${a}^i$ and $${a}^j$ with $i < j$, end in the same state $p$. Reading $${a}^t$ with $t = j - i \\ge 1$ takes $p$ back to $p$: a loop.`,
      `The string $${L.baseTex}$ is in $L$, so $M$ accepts it. It begins with $${a}^N$, so its run is in $p$ after $${a}^i$ and again after $${a}^j$. Going round the loop once more gives $${L.pumpTex}$, whose run ends in the same accepting state, so $M$ accepts it.`,
      `But $${L.pumpTex} \\notin L$: ${L.why}. So $M$ accepts a string outside $L$, a contradiction. Since $N$ was arbitrary, no DFA accepts exactly $L$.`,
    ],
    rubric: PROOF_RUBRIC,
  };
}
const PROOF_FIXED = NONREG.find((L) => L.id === 'le');

// ---------------------------------------------------------------- stage helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 30, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

export default {
  id: 'dfa-limits',
  title: 'What finite automata cannot do',
  goals: [
    'See a repeated state in a run as a loop, using the pigeonhole principle on the states of the run.',
    'Prove that no DFA with fewer than $c$ states accepts exactly $\\{1^c\\}$, and build one with $c + 2$ states that does.',
    'Prove that no DFA accepts $\\{0^n 1^n : n \\ge 0\\}$, and run the same argument on similar languages.',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'run-repeat',
      title: 'A repeated state is a loop',
      scene(s) {
        const g = s.graph({
          x: 480, y: 190, directed: true, nodeR: 34, size: 34, edgeSize: 32,
          nodes: { p: [-230, 0], q: [0, 0], r: [230, 0] }, edges: edges(SUSPECT), start: SUSPECT.start, accept: SUSPECT.finals, visible: false,
        });
        const input = tc(s, `\\text{input } ${tt(SUSPECT_X)}`, 480, 330, { size: 32 });
        const run = tc(s, SR_TEX, 480, 400, { size: 40 });
        const count = tc(s, `${SR.length} \\text{ states in the run}, \\ ${SR_STATES} \\text{ states in the machine}`, 480, 470, { size: 32 });
        const end = note(s, `Between the two visits to $${SR_REP}$ the machine read $${tt(SUSPECT_PUMP.loop)}$ and came back: a loop.`, 480, 535, { color: C.ink, width: 860 });
        const rem = note(s, '$s^{(k)}$: the state of the run after the first $k$ symbols', 480, 50, { size: 28, width: 860 });
        return { g, input, run, count, end, rem };
      },
      steps: [
        {
          say: 'Here is a machine with three states over an alphabet with the single symbol $1${one}. Feed it $1111${four ones} and write down every state it passes through.',
          do: async (s, o) => {
            await o.g.build();
            await o.input.write();
            await o.g.walk(SR, { color: 'green', gap: 120 });
            await o.run.write();
          },
        },
        {
          say: `Four symbols, five states in the run, counting the start: ${sp('s^{(0)}', 's zero')} through ${sp('s^{(4)}', 's four')}. Five visits, only three states, so by the pigeonhole principle some state appears twice: here ${sp(SR_REP, SR_REP)}, at steps one and three.`,
          do: async (s, o) => {
            await o.count.write();
            await s.all(s.ring([o.run, `s${SUSPECT_PUMP.i}`], { color: 'yellow' }), s.ring([o.run, `s${SUSPECT_PUMP.j}`], { color: 'yellow' }), o.g.highlightNodes([SR_REP], 'yellow'), o.rem.fadeIn());
          },
          hold: 2500,
        },
        {
          say: 'Between those two visits the machine read $11${one one} and came back to where it was. A repeated state in a run is a loop, and the machine has no way to count how often it went round.',
          do: async (s, o) => {
            await o.g.highlightEdges([['q', 'r'], ['r', 'q']], 'yellow');
            await o.end.fadeIn();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'result-a',
      title: 'Too few states for one string',
      scene(s) {
        const g = s.graph({
          x: 480, y: 195, directed: true, nodeR: 40, size: 30, edgeSize: 32,
          nodes: { a: [-300, 0], b: [0, 0], z: [300, 0] }, labels: { a: 's^{(0)}', b: 's^{(i)}', z: 's^{(c)}' },
          edges: [['a', 'b', '1^{i}'], ['b', 'b', '1^{t}', { loop: 'up' }], ['b', 'z', '1^{c-j}']], start: 'a', accept: ['z'], visible: false,
        });
        const why = tc(s, 'c + 1 \\text{ states in the run} \\;\\Rightarrow\\; s^{(i)} = s^{(j)}, \\ i < j', 480, 310, { size: 32 });
        const split = tc(s, '1^{c} = 1^{i}\\,1^{t}\\,1^{c-j} \\;\\Rightarrow\\; 1^{i}\\,1^{t}\\,1^{t}\\,1^{c-j} = 1^{c+t}', 480, 370, { size: 32 });
        const more = tc(s, '1^{c} \\text{ accepted} \\;\\Rightarrow\\; 1^{c+t} \\text{ accepted}, \\ t = j - i \\ge 1', 480, 430, { size: 32 });
        const card = s.defCard({
          kind: 'theorem', title: 'Result A', y: 420, width: 860, visible: false,
          body: 'A DFA with at most $c$ states that accepts $1^c$ also accepts a longer string. So no DFA with fewer than $c$ states accepts exactly $\\{1^c\\}$.',
        });
        const brute = note(s, `Every one of the ${BRUTE.accepting} three-state machines over $\\{1\\}$ that accept $111$ also accepts $1^{${BRUTE.min}}$, $1^{${BRUTE.min + 1}}$ or $1^{${BRUTE.max}}$.`, 480, 515, { color: C.ink, width: 860 });
        return { g, why, split, more, card, brute };
      },
      steps: [
        {
          say: 'Now any machine with at most $c${c} states that accepts $1^c${one to the c}. Its run has $c + 1${c plus one} states, so two of them coincide: $s^{(i)} = s^{(j)}${s i equals s j} with $i < j${i less than j}.',
          do: async (s, o) => {
            await o.g.build();
            await o.why.write();
          },
        },
        {
          say: 'Reading $1^t${one to the t}, with $t = j - i${t equals j minus i}, takes that state back to itself. Go round once more and the run still ends in the accepting state $s^{(c)}${s c}, so $1^{c+t}${one to the c plus t} is accepted too.',
          do: async (s, o) => {
            await s.all(o.g.highlightEdges([['b', 'b']], 'yellow'), o.g.highlightNodes(['b'], 'yellow'));
            await o.split.write();
            await o.more.write();
          },
          hold: 2500,
        },
        {
          say: `A computer check agrees for ${sp(`c = ${BRUTE_C}`, 'c equals three')}: of all ${BRUTE.total} machines with three states over one symbol, ${BRUTE.accepting} accept ${sp('111', 'one one one')}, and every one of them accepts a longer string as well.`,
          do: (s, o) => o.brute.fadeIn(),
        },
        {
          say: 'That is Result A. The machine must accept a string that is not $1^c${one to the c}, so no machine with fewer than $c${c} states, or even exactly $c${c}, accepts that single string and nothing else.',
          do: async (s, o) => {
            await s.all(o.brute.fadeOut(), o.why.fadeOut(), o.split.fadeOut(), o.more.fadeOut());
            await o.card.reveal();
          },
          hold: 3000,
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'chain',
      title: 'Enough states: a chain and a hell state',
      scene(s) {
        const g = s.graph({
          x: 480, y: 230, directed: true, nodeR: 30, size: 30, edgeSize: 30,
          nodes: CH_NODES, labels: CH_LABELS, edges: CH_EDGES, start: CHAIN.start, accept: CHAIN.finals, visible: false,
        });
        const hell = note(s, '$h$ is a hell state: once there, the machine never accepts.', 480, 320, { color: C.ink, width: 860 });
        const good = tc(s, `${tt('1'.repeat(CHAIN_C))}: \\ ${CH_RUN.map((q) => CH_LABELS[q]).join(' \\to ')} \\ \\col{green}{\\checkmark}`, 480, 390, { size: 32 });
        const bad = tc(s, `${tt('1'.repeat(CHAIN_C + 1))}: \\ \\dots \\to ${CH_LABELS[CH_RUN.at(-1)]} \\to h \\ \\col{red}{\\times}`, 480, 450, { size: 32 });
        const c1a = tc(s, 'c + 1 \\text{ states, no repeat: the run on } 1^c \\text{ uses each once}', 480, 390, { size: 32 });
        const c1b = tc(s, 's^{(c)} \\xrightarrow{1} s^{(k)} \\xrightarrow{1^{c-k}} s^{(c)}: \\ 1^{2c+1-k} \\ \\col{green}{\\checkmark}', 480, 450, { size: 32 });
        const size = tc(s, `c + 2 = ${CH_SIZE} \\text{ states, the fewest possible}`, 480, 525, { size: 34, color: C.blue });
        return { g, hell, good, bad, c1a, c1b, size };
      },
      steps: [
        {
          say: `So how many states are enough? For ${sp(`c = ${CHAIN_C}`, 'c equals four')}, take a chain ${sp('q_0', 'q zero')} to ${sp('q_4', 'q four')} that counts the ones read so far, and one more state ${sp('h', 'h')}.`,
          do: async (s, o) => {
            await o.g.build();
            await o.hell.fadeIn();
          },
        },
        {
          say: 'Four ones walk down the chain to $q_4${q four}, the only accepting state.',
          do: async (s, o) => {
            await o.g.walk(CH_RUN, { color: 'green', gap: 90 });
            await o.good.write();
          },
        },
        {
          say: 'A fifth one falls into hell, which loops on itself and never accepts. This machine has a loop as well, but going round it can never lead back to acceptance.',
          do: async (s, o) => {
            await o.g.travel(CH_RUN.at(-1), 'h', { color: 'red' });
            await o.g.highlightEdges([['h', 'h']], 'red');
            await o.bad.write();
          },
        },
        {
          say: 'Could $c + 1${c plus one} states do? If the run on $1^c${one to the c} repeats a state, the loop argument of Result A applies. If not, the run uses each of the $c + 1${c plus one} states exactly once.',
          do: async (s, o) => {
            await s.all(o.good.fadeOut(), o.bad.fadeOut());
            await o.c1a.write();
          },
        },
        {
          say: 'Then one more $1${one} leads from $s^{(c)}${s c} back to some $s^{(k)}${s k} already visited, and reading $1^{c-k}${one to the c minus k} from there returns to the accepting state $s^{(c)}${s c}. So the longer string $1^{2c+1-k}${one to the two c plus one minus k} is accepted too.',
          do: (s, o) => o.c1b.write(),
          hold: 3000,
        },
        {
          say: 'So $c + 1${c plus one} states always fail, and the chain with $c + 2${c plus two} states is the fewest possible.',
          do: (s, o) => o.size.write(),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-forced',
      kind: 'try',
      title: 'How many states?',
      say: 'Your turn. Look at the run on the longer string.',
      prompt: `A DFA over the alphabet $\\{1\\}$ accepts exactly the language $L = ${TF_LANG}$. What does the repeated-state argument, applied to the run on $${ones(TRY_LENGTHS[1])}$, prove about its number of states?`,
      answer: { type: 'choice', value: TF_ANSWER },
      choices: TF_CHOICES.map(({ id, label, why }) => ({ id, label, why })),
      hint: `Count the states in the run on $${ones(TRY_LENGTHS[1])}$, including the start.`,
      solution: [
        `The run on $${ones(TRY_LENGTHS[1])}$ passes through $${TRY_LENGTHS[1] + 1}$ states, counting the start. If the machine had at most $${TRY_BOUND - 1}$ states, one of them would repeat, giving a loop that reads $1^t$ for some $t \\ge 1$.`,
        `Going round that loop once more, the machine would also accept $1^{${TRY_LENGTHS[1]} + t}$, which is longer than every string of $L$. So the machine has at least $${TRY_BOUND}$ states.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'counting-attempt',
      title: 'Trying to count without bound',
      scene(s) {
        const g = s.graph({
          x: 420, y: 270, directed: true, nodeR: 34, size: 32, edgeSize: 30,
          nodes: ZC_NODES, labels: ZC_LABELS, edges: ZC_EDGES, start: ZC.start, accept: ZC.finals, visible: false,
        });
        const lang = tc(s, 'L = \\{0^n 1^n : n \\ge 0\\}', 760, 130, { size: 34 });
        const ex = tc(s, `${[0, 1, 2].map((n) => tt('0'.repeat(n) + '1'.repeat(n))).join(', ')} \\in L`, 760, 195, { size: 32 });
        const hell = note(s, 'Arrows not drawn go to hell.', 760, 260, { width: 300 });
        const rem = note(s, '$\\lambda$: the empty string', 760, 340, { size: 28, width: 300 });
        const same = tc(s, `${tt('0'.repeat(ZC_REP[0]))} \\text{ and } ${tt('0'.repeat(ZC_REP[1]))} \\text{ both end in } ${ZC_LABELS[ZC_SHARED]}`, 480, 470, { size: 32 });
        const bad = tc(s, `${tt(ZC_GOOD)} \\ \\col{green}{\\checkmark} \\;\\Rightarrow\\; ${tt(ZC_BAD)} \\ \\col{red}{\\checkmark}, \\text{ not in } L`, 480, 535, { size: 32 });
        return { g, lang, ex, hell, rem, same, bad };
      },
      steps: [
        {
          say: 'Now a harder language: some zeros, then exactly as many ones. A machine for it must count the zeros, so here $z_0${z zero}, $z_1${z one} and $z_2${z two} remember zero, one and two zeros.',
          do: async (s, o) => {
            await o.lang.write();
            await o.g.build();
            await o.hell.fadeIn();
          },
        },
        {
          say: 'Then the ones count back down to the accepting state $a${a}. It accepts $\\lambda${the empty string}, $01${zero one} and $0011${zero zero one one}, just as it should.',
          do: async (s, o) => {
            await o.g.walk(ZC_RUN_GOOD, { color: 'green', gap: 100 });
            await s.all(o.ex.write(), o.rem.fadeIn());
          },
        },
        {
          say: 'But the counting states run out: a third zero has to go somewhere, and here it loops at $z_2${z two}. So $00${zero zero} and $000${zero zero zero} end in the same state.',
          do: async (s, o) => {
            await s.all(o.g.highlightNodes([ZC_SHARED], 'yellow'), o.g.highlightEdges([[ZC_SHARED, ZC_SHARED]], 'yellow'));
            await o.same.write();
          },
        },
        {
          say: 'From the same state the same input gives the same verdict, so $00011${zero zero zero one one} is accepted along with $0011${zero zero one one}, though it is not in the language. More counting states only push the problem further out.',
          do: async (s, o) => {
            await o.g.clear();
            await o.g.walk(ZC_RUN_BAD, { color: 'red', gap: 100 });
            await o.bad.write();
          },
          hold: 2500,
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'result-b',
      title: 'No DFA accepts zeros then as many ones',
      scene(s) {
        const g = s.graph({
          x: 480, y: 190, directed: true, nodeR: 34, size: 32, edgeSize: 30,
          nodes: { a: [-300, 0], p: [0, 0], z: [300, 0] }, labels: { a: 's_0', p: 'p', z: 'f' },
          edges: [['a', 'p', '0^{i}'], ['p', 'p', '0^{t}', { loop: 'up' }], ['p', 'z', '0^{N-j} 1^{N}']], start: 'a', accept: ['z'], visible: false,
        });
        const l1 = tc(s, '\\lambda, 0, 00, \\dots, 0^N: \\ N + 1 \\text{ prefixes}, \\ N \\text{ states}', 480, 300, { size: 32 });
        const l2 = tc(s, '0^i, 0^j \\text{ end in the same state } p, \\ t = j - i \\ge 1', 480, 355, { size: 32 });
        const l3 = tc(s, '0^N 1^N = 0^{i}\\,0^{t}\\,0^{N-j}\\,1^N \\text{ is accepted}', 480, 410, { size: 32 });
        const l3b = tc(s, '0^{i}\\,0^{t}\\,0^{t}\\,0^{N-j}\\,1^N = 0^{N+t} 1^N \\text{ is accepted}', 480, 465, { size: 32 });
        const l4 = tc(s, '0^{N+t} 1^N \\notin L: \\ \\text{no DFA accepts exactly } L', 480, 530, { size: 34, color: C.red });
        return { g, l1, l2, l3, l3b, l4 };
      },
      steps: [
        {
          say: 'Now the proof for every machine. Suppose a DFA with $N${N} states accepts exactly $L${L}, and feed it the prefixes $\\lambda${the empty string}, $0${zero}, and so on up to $0^N${zero to the N}: that is $N + 1${N plus one} strings.',
          do: (s, o) => o.l1.write(),
        },
        {
          say: 'There are only $N${N} states, so two prefixes $0^i${zero to the i} and $0^j${zero to the j}, with $i < j${i less than j}, end in the same state $p${p}. Reading $0^t${zero to the t}, where $t = j - i${t equals j minus i}, takes $p${p} back to itself.',
          do: async (s, o) => {
            await o.g.build();
            await s.all(o.g.highlightNodes(['p'], 'yellow'), o.g.highlightEdges([['p', 'p']], 'yellow'));
            await o.l2.write();
          },
        },
        {
          say: 'The string $0^N 1^N${zero to the N, one to the N} is in $L${L}, so the machine accepts it. Its run is in $p${p} after $0^i${zero to the i} and again after $0^j${zero to the j}, so it splits into $0^i${zero to the i}, then the loop on $0^t${zero to the t}, then the rest.',
          do: async (s, o) => {
            await o.g.walk(['a', 'p', 'p', 'z'], { color: 'green', gap: 120 });
            await o.l3.write();
          },
        },
        {
          say: 'Go round the loop once more. The string $0^{N+t} 1^N${zero to the N plus t, one to the N} ends in the same accepting state, so it is accepted too.',
          do: async (s, o) => {
            await o.g.travel('p', 'p', { color: 'yellow' });
            await o.l3b.write();
          },
        },
        {
          say: 'But that string has more zeros than ones, so it is not in $L${L}. The machine accepts a string outside its language, and $N${N} was any number, so no DFA, of any size, accepts exactly $L${L}.',
          do: (s, o) => o.l4.write(),
          hold: 3000,
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'trap',
      title: 'Loops alone prove nothing',
      scene(s) {
        const g = s.graph({
          x: 480, y: 200, directed: true, nodeR: 34, size: 32, edgeSize: 30,
          nodes: { A: [-220, 0], B: [0, 0], h: [220, 0] }, edges: STAR_EDGES, start: STAR.start, accept: STAR.finals, visible: false,
        });
        const lang = tc(s, 'L = \\{0^n 1^m : n, m \\ge 0\\} = \\{0\\}^* \\{1\\}^*', 480, 320, { size: 32 });
        const ok = tc(s, '0^N 1^N \\in L \\;\\Rightarrow\\; 0^{N+t} 1^N \\in L \\ \\col{green}{\\checkmark}', 480, 385, { size: 32 });
        const d1 = note(s, 'The new string must fall outside the language,', 480, 455, { color: C.ink, width: 860 });
        const d2 = note(s, 'for every loop: you know $N$, never the loop itself.', 480, 515, { color: C.ink, width: 860 });
        return { g, lang, ok, d1, d2 };
      },
      steps: [
        {
          say: 'A trap: loops alone prove nothing. This machine accepts zeros followed by ones, any number of each, and it has loops everywhere.',
          do: async (s, o) => {
            await o.g.build();
            await o.lang.write();
          },
        },
        {
          say: 'Run the same argument on $0^N 1^N${zero to the N, one to the N}: going round a loop gives $0^{N+t} 1^N${zero to the N plus t, one to the N}, which is still in this language. No contradiction, and none was expected, since this very machine accepts the language.',
          do: async (s, o) => {
            await o.g.highlightEdges([['A', 'A']], 'yellow');
            await o.ok.write();
          },
        },
        {
          say: 'So the argument has two duties. The new string must fall outside the language, and it must do so for every loop the machine might have, because you only know $N${N}.',
          do: (s, o) => s.stagger([() => o.d1.fadeIn(), () => o.d2.fadeIn()], 600),
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'try-nonreg',
      kind: 'try',
      title: 'Which string is forced?',
      say: 'Your turn. From a shared state, the same ending gives the same verdict.',
      prompt: 'Suppose a DFA $M$ accepts exactly $L = \\{a^n b^{2n} : n \\ge 0\\}$, and the prefixes $a^i$ and $a^j$, with $i < j$, end in the same state. Which string must $M$ accept even though it is not in $L$?',
      answer: { type: 'choice', value: TN_ANSWER },
      choices: TRY_NONREG.map(({ id, label, why }) => ({ id, label, why })),
      hint: 'Start from a string of $L$ that begins with $a^i$, and swap that prefix for $a^j$.',
      solution: [
        'The string $a^i b^{2i}$ is in $L$, so $M$ accepts it. After $a^i$ the machine is in the same state as after $a^j$, and from there the ending $b^{2i}$ leads to the same verdict, so $M$ also accepts $a^j b^{2i}$.',
        'Since $j \\ne i$, the string $a^j b^{2i}$ does not have twice as many $b$s as $a$s, so it is not in $L$. That contradiction shows that no DFA accepts exactly $L$.',
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-loop',
      kind: 'workout',
      title: 'Find the loop',
      say: 'Work it out. Write the run down state by state, and stop at the first repeat.',
      ...loopItem(LOOP_FIXED),
      generate(rand) {
        const n = rand.int(3, 5);
        const next = Array.from({ length: n }, () => rand.int(0, n - 1));
        return loopItem({ next, c: rand.int(n, n + 3) });
      },
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-proof',
      kind: 'workout',
      title: 'Prove that no DFA accepts it',
      say: 'Now write a whole proof. Fix the number of states first, then find the loop.',
      ...proofItem(PROOF_FIXED),
      generate(rand) {
        return proofItem(rand.pick(NONREG));
      },
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-limits',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the main ideas into your own words.',
      prompt: 'Explain why a repeated state in a run is a loop, why no DFA with fewer than $c$ states accepts exactly $\\{1^c\\}$ while one with $c + 2$ states does, and why no DFA accepts exactly $\\{0^n 1^n : n \\ge 0\\}$. (Write the empty string as $\\lambda$ or $\\varepsilon$, and union as $\\cup$ or $|$, whichever you prefer.)',
      points: [
        'A run on a string of length $n$ passes through $n + 1$ states; if the machine has fewer, two of them coincide (pigeonhole), and the part of the input read between them takes that state back to itself: a loop.',
        'If a machine with at most $c$ states accepts $1^c$, the run has a loop reading $1^t$ with $t \\ge 1$; going round it once more ends in the same accepting state, so $1^{c+t}$ is accepted too.',
        'A chain $q_0, \\dots, q_c$ with only $q_c$ accepting, plus a hell state that the next $1$ falls into and never leaves, accepts exactly $\\{1^c\\}$ with $c + 2$ states.',
        'With $N$ states, two of the prefixes $0^0, \\dots, 0^N$ end in the same state, giving a loop on $0^t$; then $0^{N+t} 1^N$ is accepted along with $0^N 1^N$, but it is not in the language, so no DFA accepts it.',
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• A run on $n$ symbols visits $n + 1$ states; with fewer states one repeats, and that is a loop.', 90),
          recapItem(s, '• At most $c$ states and $1^c$ accepted: the loop runs again, so $1^{c+t}$ is accepted too.', 185),
          recapItem(s, '• A chain of $c + 1$ states plus hell accepts exactly $\\{1^c\\}$ with $c + 2$ states.', 280),
          recapItem(s, '• $\\{0^n 1^n\\}$: two prefixes $0^i, 0^j$ share a state, so $0^{N+t}1^N$ slips in. No DFA accepts it.', 375),
          recapItem(s, 'Next: machines that may have several moves, or none, on a symbol.', 480, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A run on a string of length $n${n} visits $n + 1${n plus one} states, so a machine with fewer states repeats one, and the stretch in between is a loop.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A machine with at most $c${c} states that accepts $1^c${one to the c} can go round its loop again, so it accepts a longer string too.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A chain that counts the ones, plus a hell state, does the job with $c + 2${c plus two} states.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'For zeros followed by as many ones, two prefixes of zeros share a state, so a string with too many zeros is accepted, and no DFA accepts the language.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: nondeterministic machines, which may have several moves, or none, on a symbol.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
