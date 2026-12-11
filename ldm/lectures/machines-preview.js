/**
 * Lecture 51 · Beyond finite automata (ldm/PLAN.md). CSE 2400 schedule: Dec 3.
 *
 * Beat design:
 *   finite-memory   the state is the only memory; 0^i must lead to a different state for every i, so 0^n 1^n needs
 *                   unbounded counting
 *   stack           push and pop on a drawn stack; a PDA is a finite automaton plus a stack; exactly the context-free
 *                   languages
 *   pda-trace       the two-state PDA for 0^n 1^n on 0011: tape, diagram and stack side by side; accepted
 *   wo-stack        how many 0s are left on the stack after 0^a 1^b, and the verdict (generate)
 *   hierarchy       one stack checks one count: 0^n 1^n 2^n is not context-free (stated); linear bounded automata in
 *                   one step; the ladder of machines and language classes
 *   try-power       which language a PDA recognizes but no finite automaton does (choice)
 *   tm-def          T = (S, I, f, s0): two-way tape with blank B, a partial f : S × I → S × I × {R, L}, halting
 *   tm-step         f(s0, 1) = (s1, 0, R) applied on a tape: write, change state, move
 *   try-step        the configuration after one given transition (distractors: wrong way, no write, state kept)
 *   explain-preview finite memory, what the stack adds, the TM definition
 *   recap           the ideas, and the supplementary lectures that go further
 */
import { C } from '../../lectern/src/core/stage.js';
import { pdaRun, ZERO_ONE, ZERO_TWO_ONES, pdaAccepts, inZeroOneTwo, tmStep } from '../model/pda.js';

// ---------------------------------------------------------------- data (pure)

const tt = (w) => (w === '' ? '\\lambda' : `\\mathtt{${w}}`);
const stackTex = (st) => st.join('');
const sub = (q) => q.replace(/^s(\d+)$/, 's_{$1}');

// pda-trace: the run on 0011
const TRACE_X = '0011';
const TRACE = pdaRun(ZERO_ONE, TRACE_X);
if (!TRACE.accepted || TRACE.trace.map((c) => stackTex(c.stack)).join(' ') !== 'Z 0Z 00Z 0Z Z') throw new Error('machines-preview: unexpected run on 0011');
const MAX_DEPTH = Math.max(...TRACE.trace.map((c) => c.stack.length));
const EXTRA = pdaRun(ZERO_ONE, '00011');
const STRAY = pdaRun(ZERO_ONE, '0111');
if (EXTRA.accepted || EXTRA.stuck !== null || stackTex(EXTRA.trace.at(-1).stack) !== '0Z' || STRAY.stuck !== 2) throw new Error('machines-preview: rejections changed');
const traceTex = (k) => (k === 0 ? '\\text{start} \\;\\Rightarrow\\; ' : `\\text{read } ${TRACE_X[k - 1]} \\;\\Rightarrow\\; `) + `(${TRACE.trace[k].state}, ${stackTex(TRACE.trace[k].stack)})`;
const confShort = (c) => `(${c.state}, ${stackTex(c.stack)})`;
const EXTRA_TEX = `${tt('00011')} \\text{ ends in } ${confShort(EXTRA.trace.at(-1))}\\text{: a } 0 \\text{ is left, rejected}`;
const STRAY_TEX = `${tt('0111')} \\text{ reaches } ${confShort(STRAY.trace.at(-1))}\\text{; the next } 1 \\text{ has no move, rejected}`;
const PDA_EDGES = [
  ['p', 'p', '0,\\ x \\,/\\, 0x', { loop: 'up' }],
  ['p', 'q', '1,\\ 0 \\,/\\, \\lambda'],
  ['q', 'q', '1,\\ 0 \\,/\\, \\lambda', { loop: 'up' }],
];

// try-power: the run of the 0^n 1^(2n) machine on 011
const POWER_RUN = pdaRun(ZERO_TWO_ONES, '011');
if (!POWER_RUN.accepted) throw new Error('machines-preview: 011 not accepted');
const POWER_CHAIN = POWER_RUN.trace.map((c, k) => `${k === 0 ? '' : `\\xrightarrow{${'011'[k - 1]}} `}(${c.state}, ${stackTex(c.stack)})`).join(' ');

// wo-stack
function stackItem({ a, b }) {
  const w = '0'.repeat(a) + '1'.repeat(b);
  const r = pdaRun(ZERO_ONE, w);
  const conf = (k) => `${k === 0 ? '' : `\\xrightarrow{${w[k - 1]}} `}(${r.trace[k].state}, ${stackTex(r.trace[k].stack)})`;
  const zeros = r.trace.slice(0, a + 1).map((c, k) => conf(k)).join(' ');
  const ones = `(${r.trace[a].state}, ${stackTex(r.trace[a].stack)}) ` + r.trace.slice(a + 1).map((c, k) => conf(a + 1 + k)).join(' ');
  const left = r.trace.at(-1).stack.length - 1;
  return {
    prompt: `The stack machine from the trace pushes a $0$ for every $0$ it reads in state $p$, and pops a $0$ for every $1$. It starts in $p$ with only $Z$ on the stack and reads $w = ${tt(w)}$. When the input is finished, how many $0$s are on the stack above $Z$?`,
    answer: { type: 'number', value: left },
    hints: [
      `Write the stack after each symbol, top first: it starts as $Z$, and the first $0$ makes it $0Z$.`,
      `The ${a} zeros push ${a} times, and each of the ${b} ones pops once.`,
    ],
    solution: [
      `Write each configuration as (state, stack), the stack read top first with the bottom marker $Z$ last; the symbol over each arrow is the one just read. The zeros push: $$${zeros}$$ then the ones pop: $$${ones}.$$`,
      `Count: the ${a} zeros push ${a} times and the ${b} ones pop ${b} times, so $${a} - ${b} = ${left}$.`,
      `So $${left}$ ${left === 1 ? 'zero is' : 'zeros are'} left above $Z$. ${left === 0 ? 'Only the bottom marker remains and the whole input was read, so $w$ is accepted.' : `The input is finished but the stack is not back to $Z$, so $w$ is rejected: it has ${left} more ${left === 1 ? 'zero' : 'zeros'} than ones.`}`,
    ],
  };
}
const STACK_FIXED = { a: 4, b: 2 };

// try-power: a PDA but no finite automaton
const POWER = [
  { id: 'a', label: '$0^* 1^*$, any zeros followed by any ones', why: 'This one is regular: a finite automaton with two states and a hell state recognizes it, so it needs no stack.' },
  { id: 'b', label: '$\\{0^n 1^{2n} : n \\ge 0\\}$', why: 'Right: the repeated-state argument shows no finite automaton recognizes it, and a PDA that pushes two $0$s for each $0$ and pops one for each $1$ does.' },
  { id: 'c', label: '$\\{0^n 1^n 2^n : n \\ge 0\\}$', why: 'No PDA recognizes this one: it is not context-free. Matching the ones against the zeros uses up the count that the twos need.' },
  { id: 'd', label: 'strings over $\\{0, 1\\}$ with an even number of $1$s', why: 'A two-state parity machine recognizes this one, so it is regular and needs no stack.' },
];
if (!pdaAccepts(ZERO_TWO_ONES, '000111111') || pdaAccepts(ZERO_TWO_ONES, '00111') || inZeroOneTwo('0011')) throw new Error('machines-preview: try-power facts');

// tm-step and try-step
const DEMO_F = { 's0,1': ['s1', '0', 'R'] };
const DEMO_C = { state: 's0', tape: ['B', '1', '1', '0', 'B'], head: 2 };
const DEMO_N = tmStep(DEMO_F, DEMO_C);
const DEMO_T = DEMO_F[`${DEMO_C.state},${DEMO_C.tape[DEMO_C.head]}`];
if (DEMO_N.head !== 3 || DEMO_N.tape.join('') !== 'B100B' || DEMO_N.tape.length !== DEMO_C.tape.length) throw new Error('machines-preview: demo step');
const DEMO_NEXT_SYM = DEMO_N.tape[DEMO_N.head];
const transTex = (q, x, [r, y, d]) => `f(${sub(q)}, ${x}) = (${sub(r)}, ${y}, ${d})`;
const readingTex = (c) => `\\text{state } ${sub(c.state)}, \\text{ reading } ${c.tape[c.head]}`;

const TRY_F = { 's1,0': ['s2', '1', 'L'] };
const TRY_C = { state: 's1', tape: ['B', '1', '0', '1', 'B'], head: 2 };
const TRY_N = tmStep(TRY_F, TRY_C);
const confTex = ({ state, tape, head }) => `${tape.map((x, i) => (i === head ? `\\underline{${x}}` : x)).join('\\;')}, \\ \\text{state } ${sub(state)}`;
const TRY_OPTS = [
  { conf: TRY_N, why: 'Right: write $1$ over the $0$, switch to $s_2$, then move one cell left.' },
  { conf: { ...TRY_N, head: TRY_C.head + 1 }, why: 'The third entry of the triple is $L$: the head moves left, not right.' },
  { conf: { ...TRY_N, tape: TRY_C.tape }, why: 'The machine first writes the second entry, $1$, into the cell it is reading; here the $0$ was never overwritten.' },
  { conf: { ...TRY_N, state: TRY_C.state }, why: 'The first entry of the triple is the new state: after this step the machine is in $s_2$, not still in $s_1$.' },
];
const TRY_CHOICES = TRY_OPTS.map((o, k) => ({ id: 'abcd'[k], label: `$${confTex(o.conf)}$`, why: o.why }));
const TRY_ANSWER = 'a';
if (TRY_N.tape.join('') !== 'B111B' || TRY_N.head !== 1 || TRY_N.state !== 's2') throw new Error('machines-preview: try step');

// ---------------------------------------------------------------- stage helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 30, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

/** A drawn stack: one box per level, bottom level first, all hidden. */
function stackMobs(s, x, bottom, syms, { w = 96, h = 58 } = {}) {
  return syms.map((sym, k) => {
    const y = bottom - (k + 1) * h;
    return {
      r: s.rect(x - w / 2, y + 3, w, h - 6, { color: C.ink, width: 3, radius: 6, visible: false }),
      t: s.tex(sym, { x, y: y + h / 2, size: 34, visible: false }),
    };
  });
}
const push = (s, lv) => s.all(lv.r.fadeIn({ shift: [0, 24] }), lv.t.fadeIn({ shift: [0, 24] }));
const pop = (s, lv) => s.all(lv.r.fadeOut({ shift: [0, -24] }), lv.t.fadeOut({ shift: [0, -24] }));

export default {
  id: 'machines-preview',
  title: 'Beyond finite automata',
  goals: [
    'Explain why finite memory is what stops a finite automaton from recognizing $\\{0^n 1^n : n \\ge 0\\}$.',
    'Describe a pushdown automaton as a finite automaton plus a stack, and trace one on a short input.',
    'Read the definition of a Turing machine $T = (S, I, f, s_0)$ and apply one transition to a tape.',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'finite-memory',
      title: 'The state is all a finite automaton remembers',
      scene(s) {
        const k = tc(s, 'k \\text{ states} \\;\\Rightarrow\\; \\text{at most } k \\text{ situations told apart}', 480, 100, { size: 36 });
        const lang = tc(s, 'L = \\{0^n 1^n : n \\ge 0\\}', 480, 180, { size: 36 });
        const pair = tc(s, '0^i 1^i \\in L \\quad \\text{but} \\quad 0^j 1^i \\notin L \\ \\ (j \\ne i)', 480, 260);
        const diff = tc(s, '\\Rightarrow \\ 0^i \\text{ and } 0^j \\text{ must end in different states}', 480, 330);
        const inf = tc(s, `${tt('')}, \\ ${tt('0')}, \\ ${tt('00')}, \\ ${tt('000')}, \\ \\dots \\ \\text{need infinitely many states}`, 480, 400, { color: C.red });
        const fix = note(s, 'The fix: memory that can grow with the input.', 480, 480, { color: C.blue, width: 860 });
        const rem = note(s, '$0^i$: the string of $i$ zeros; $\\lambda$: the empty string', 480, 545, { size: 28, width: 860 });
        return { k, lang, pair, diff, inf, fix, rem };
      },
      steps: [
        {
          say: 'A finite automaton has no memory except its current state. With $k${k} states, it can tell at most $k${k} different situations apart.',
          do: (s, o) => o.k.write(),
        },
        {
          say: 'Take zeros followed by as many ones. After $0^i${zero to the i}, the ending $1^i${one to the i} must be accepted, but after any other number of zeros it must be rejected.',
          do: async (s, o) => {
            await o.lang.write();
            await o.rem.fadeIn();
            await o.pair.write();
          },
          hold: 2500,
        },
        {
          say: 'So $0^i${zero to the i} and $0^j${zero to the j} must lead to different states, for every pair. That takes infinitely many states: the language needs counting without a bound.',
          do: async (s, o) => {
            await o.diff.write();
            await o.inf.write();
          },
          hold: 2500,
        },
        {
          say: 'Every machine in this lecture keeps the finite control and adds memory that can grow.',
          do: (s, o) => o.fix.fadeIn(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'stack',
      title: 'A stack: memory that grows',
      scene(s) {
        const lv = stackMobs(s, 200, 480, ['Z', '0', '0']);
        const label = note(s, 'only the top is visible', 200, 520, { width: 340 });
        const ops = tc(s, '\\text{push } 0, \\ \\text{push } 0, \\ \\text{pop}', 200, 120, { size: 32 });
        const card = s.defCard({
          x: 650, y: 215, width: 500, visible: false,
          body: 'A **pushdown automaton** (PDA) is a finite automaton plus a stack. Each move reads a symbol, looks at the top of the stack, changes state, and replaces the top by a string: push, or $\\lambda$ (the empty string) to pop.',
        });
        const thm = s.defCard({
          x: 650, y: 300, width: 500, kind: 'theorem', title: 'A preview, without proof', visible: false,
          body: 'PDAs recognize exactly the **context-free** languages: those generated by a grammar whose productions all have a single nonterminal (a symbol still to be rewritten) on the left, such as $S \\to 0S1 \\mid \\lambda$ for $\\{0^n 1^n\\}$.',
        });
        return { lv, label, ops, card, thm };
      },
      steps: [
        {
          say: 'A stack is a pile you add to and take from at the top only. It starts with a bottom marker $Z${Z}; pushing a $0${zero} puts it on top, and another push puts a second one above it.',
          do: async (s, o) => {
            await o.ops.write();
            await push(s, o.lv[0]);
            await o.label.fadeIn();
            await push(s, o.lv[1]);
            await push(s, o.lv[2]);
          },
        },
        {
          say: 'Popping removes the top symbol. The stack can grow as tall as the input needs, but the machine only ever sees the top.',
          do: (s, o) => pop(s, o.lv[2]),
        },
        {
          say: 'A pushdown automaton is a finite automaton with such a stack. Each move reads a symbol, looks at the top, changes state, and replaces the top by a string, which pushes, or by $\\lambda${the empty string}, which pops.',
          do: (s, o) => o.card.reveal(),
          hold: 3000,
        },
        {
          say: 'Looking ahead, without proof: these machines recognize exactly the context-free languages. Those are the languages a grammar generates when every production has a single nonterminal on its left, like $S \\to 0S1${S goes to zero S one} or $S \\to \\lambda${S goes to lambda}, and that grammar generates zeros followed by as many ones.',
          do: async (s, o) => {
            await o.card.fadeOut();
            await o.thm.reveal();
          },
          hold: 3000,
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'pda-trace',
      title: 'Watching the stack on 0011',
      scene(s) {
        const g = s.graph({
          x: 330, y: 150, directed: true, nodeR: 32, size: 32, edgeSize: 30,
          nodes: { p: [-130, 0], q: [130, 0] }, edges: PDA_EDGES, start: 'p', visible: false,
        });
        const rule = note(s, 'Arrow $a,\\ x \\,/\\, y$: read $a$ with $x$ on top, replace $x$ by $y$ ($\\lambda$, the empty string: pop). Runs list (state, stack), the stack top first.', 330, 262, { width: 580, size: 28 });
        const acc = note(s, 'Accept: input read, only $Z$ left.', 760, 215, { width: 270, size: 28, color: C.ink });
        const t = s.tape({ x: 260, y: 410, cells: [...TRACE_X], cell: 64, size: 34, head: 0, state: 'p', ends: false, visible: false });
        const lv = stackMobs(s, 862, 470, ['Z', ...Array(MAX_DEPTH - 1).fill('0')], { w: 80 });
        const label = note(s, 'stack', 862, 505);
        const run = TRACE.trace.map((c, k) => tc(s, traceTex(k), 495, 362 + 45 * k, { size: 30, anchor: [0, 0.5] }));
        const ok = s.stamp('accepted', { x: 760, y: 120, color: 'green' });
        const extra = tc(s, EXTRA_TEX, 480, 410, { size: 30, color: C.red });
        const stray = tc(s, STRAY_TEX, 480, 480, { size: 30, color: C.red });
        return { g, rule, acc, t, lv, label, run, ok, extra, stray };
      },
      steps: [
        {
          say: 'Here is a PDA for zeros followed by as many ones. In state $p${p} every zero is pushed; the first one pops a zero and moves to $q${q}, where every one pops another.',
          do: async (s, o) => {
            await o.g.build();
            await s.all(o.rule.fadeIn(), o.acc.fadeIn());
            await s.all(o.t.fadeIn(), o.label.fadeIn(), push(s, o.lv[0]), o.run[0].write());
          },
          hold: 3000,
        },
        {
          say: 'Read $0011${zero zero one one}. The two zeros push two zeros, and the machine stays in $p${p}.',
          do: async (s, o) => {
            for (let k = 0; k < 2; k++) {
              const [from, to] = [TRACE.trace[k].state, TRACE.trace[k + 1].state];
              await s.all(o.g.travel(from, to, { color: 'blue' }), o.t.moveHead(k + 1), o.t.dim(k + 1), o.t.setState(to), push(s, o.lv[k + 1]), o.run[k + 1].write());
            }
          },
        },
        {
          say: 'The first one pops a zero and moves to $q${q}; the second one pops the other.',
          do: async (s, o) => {
            for (let k = 2; k < 4; k++) {
              const [from, to] = [TRACE.trace[k].state, TRACE.trace[k + 1].state];
              await s.all(o.g.travel(from, to, { color: 'green' }), o.t.moveHead(k + 1), o.t.dim(k + 1), o.t.setState(to), pop(s, o.lv[TRACE.trace[k].stack.length - 1]), o.run[k + 1].write());
            }
          },
        },
        {
          say: 'The input is finished and only $Z${Z} is left, so $0011${zero zero one one} is accepted.',
          do: (s, o) => o.ok.slam(),
        },
        {
          say: 'With $00011${zero zero zero one one} a zero would be left over, and with $0111${zero one one one} the third symbol finds $Z${Z} on top and has no move.',
          do: async (s, o) => {
            await s.all(o.t.fadeOut(), o.label.fadeOut(), ...o.run.map((m) => m.fadeOut()), ...o.lv.map((lv) => s.all(lv.r.fadeOut(), lv.t.fadeOut())));
            await o.extra.write();
            await o.stray.write();
          },
          hold: 3000,
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-stack',
      kind: 'workout',
      title: 'Work it out',
      say: 'Work it out. Track the stack one symbol at a time.',
      ...stackItem(STACK_FIXED),
      generate(rand) {
        const a = rand.int(2, 5);
        return stackItem({ a, b: rand.int(1, a) });
      },
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'hierarchy',
      title: 'More memory, more languages',
      scene(s) {
        const head = [
          note(s, 'machine', 225, 70),
          note(s, 'languages', 560, 70),
          note(s, 'example', 820, 70),
        ];
        const row = (y, m, l, e, color = C.ink) => [
          s.text(m, { x: 225, y, size: 30, color, visible: false }),
          s.text(l, { x: 560, y, size: 30, color, visible: false }),
          tc(s, e, 820, y, { size: 32, color }),
        ];
        const rows = [
          row(135, 'finite automaton', 'regular', '0^* 1^*'),
          row(200, 'pushdown automaton', 'context-free', '0^n 1^n'),
          row(265, 'linear bounded automaton', 'context-sensitive', '0^n 1^n 2^n'),
          row(330, 'Turing machine', 'the most general', '', C.blue),
        ];
        const rem = note(s, '$0^* 1^*$: any 0s, then any 1s. A preview, stated without proof.', 480, 385, { size: 28, width: 860 });
        const notCf = tc(s, '\\{0^n 1^n 2^n : n \\ge 0\\} \\text{ is not context-free}', 480, 450, { color: C.red });
        const why = note(s, 'The ones pop away the count of zeros, so nothing is left to check the twos against.', 480, 515, { width: 860 });
        const lba = note(s, 'An LBA reads and writes its input, moving both ways, but never leaves the cells the input occupies.', 480, 435, { width: 860, color: C.ink });
        const cs = note(s, 'Context-sensitive: generated by a grammar whose productions never make the string shorter.', 480, 515, { size: 28, width: 860 });
        const tm = note(s, "A Turing machine's tape has no end in either direction.", 480, 435, { width: 860, color: C.ink });
        return { head, rows, rem, notCf, why, lba, cs, tm };
      },
      steps: [
        {
          say: 'Each step up adds memory. A finite automaton handles the regular languages, and adding a stack handles the context-free ones, such as zeros followed by as many ones.',
          do: async (s, o) => {
            await s.all(...o.head.map((m) => m.fadeIn()));
            await s.stagger(o.rows[0].map((m) => () => m.fadeIn()), 150);
            await s.stagger(o.rows[1].map((m) => () => m.fadeIn()), 150);
            await o.rem.fadeIn();
          },
        },
        {
          say: 'But one stack checks one count. Zeros, then as many ones, then as many twos is not context-free: no PDA recognizes it. We state this without proof.',
          do: async (s, o) => {
            await o.notCf.write();
            await o.why.fadeIn();
          },
        },
        {
          say: 'A linear bounded automaton may read and write its input and move both ways, but it never leaves the cells the input occupies. These machines recognize the context-sensitive languages, and that language is one of them.',
          do: async (s, o) => {
            await s.all(o.notCf.fadeOut(), o.why.fadeOut(), o.rem.fadeOut());
            await s.stagger(o.rows[2].map((m) => () => m.fadeIn()), 150);
            await o.lba.fadeIn();
            await o.cs.fadeIn();
          },
          hold: 3000,
        },
        {
          say: 'Drop the bound on the tape and you get a Turing machine, the most general model of computation we have.',
          do: async (s, o) => {
            await s.all(o.lba.fadeOut(), o.cs.fadeOut());
            await s.stagger(o.rows[3].slice(0, 2).map((m) => () => m.fadeIn()), 150);
            await o.tm.fadeIn();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'try-power',
      kind: 'try',
      title: 'Your turn',
      say: 'Pause and try this. Which language needs the stack, and is still within its reach?',
      prompt: 'Which language does some pushdown automaton recognize, although no finite automaton does?',
      answer: { type: 'choice', value: 'b' },
      choices: POWER,
      hint: 'Rule out the regular languages first, then the one that needs two counts checked.',
      solution: [
        'The languages $0^* 1^*$ (any zeros, then any ones) and "an even number of $1$s" are regular, so a finite automaton already recognizes them.',
        'The language $\\{0^n 1^{2n} : n \\ge 0\\}$ is not accepted by any DFA, by the same repeated-state argument as for $0^n 1^n$: for $i \\ne j$, the ending $1^{2i}$ must be accepted after $0^i$ and rejected after $0^j$, so $0^i$ and $0^j$ must lead to different states, for every pair.',
        `A PDA recognizes it: push two $0$s for each $0$, pop one for each $1$, and accept when only $Z$ is left. On $\\mathtt{011}$, writing (state, stack) with the stack top first: $$${POWER_CHAIN},$$ and only $Z$ is left, so it is accepted.`,
        'The language $\\{0^n 1^n 2^n : n \\ge 0\\}$ is not context-free (stated without proof), so no PDA recognizes it.',
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'tm-def',
      title: 'Turing machines: a tape to write on',
      scene(s) {
        const t = s.tape({ x: 480, y: 70, cells: ['B', 'B', '1', '0', '1', 'B', 'B'], cell: 64, size: 34, head: 2, state: 's_0', visible: false });
        const card = s.defCard({
          y: 322, width: 860, visible: false,
          body: 'A **Turing machine** is $T = (S, I, f, s_0)$: a finite set of states $S$, a tape alphabet $I$ that contains the blank $B$, a start state $s_0 \\in S$, and a partial function $f : S \\times I \\to S \\times I \\times \\{R, L\\}$.',
        });
        const read = tc(s, "f(s, x) = (s', y, D)", 480, 490, { size: 36 });
        const say = note(s, "Reading $x$ in state $s$: write $y$, go to $s'$, move to $D$ ($R$ or $L$).", 480, 545, { width: 860, color: C.ink });
        const halt = note(s, 'No value for $f(s, x)$: the machine halts.', 480, 545, { width: 860, color: C.blue });
        return { t, card, read, say, halt };
      },
      steps: [
        {
          say: 'A Turing machine has a finite control and a tape that goes on forever both ways, blank except for finitely many cells. The head reads one cell, can write over it, and moves left or right.',
          do: (s, o) => o.t.fadeIn(),
        },
        {
          say: 'Formally it is a quadruple: states $S${S}, a tape alphabet $I${I} that contains the blank $B${B}, a start state $s_0${s zero}, and a transition function $f${f}.',
          do: (s, o) => o.card.reveal(),
          hold: 3500,
        },
        {
          say: "A value $f(s, x) = (s', y, D)${f of s, x equals s prime, y, D} says: in state $s${s} reading $x${x}, write $y${y}, go to state $s'${s prime}, and move one cell left or right.",
          do: async (s, o) => {
            await o.read.write();
            await o.say.fadeIn();
          },
        },
        {
          say: 'The function is partial: some pairs have no value. When the machine reaches one of them, it halts.',
          do: async (s, o) => {
            await o.say.fadeOut();
            await o.halt.fadeIn();
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'tm-step',
      title: 'One transition, applied',
      scene(s) {
        const rule = tc(s, transTex(DEMO_C.state, DEMO_C.tape[DEMO_C.head], DEMO_T), 480, 95, { size: 40 });
        const parts = note(s, '(new state, symbol to write, direction)', 600, 155, { size: 28 });
        const t = s.tape({ x: 480, y: 240, cells: DEMO_C.tape, cell: 80, size: 38, head: DEMO_C.head, state: sub(DEMO_C.state), visible: false });
        const before = tc(s, readingTex(DEMO_C), 480, 410, { size: 32 });
        const after = note(s, `Write, change state, move. Next: $f(${sub(DEMO_N.state)}, ${DEMO_NEXT_SYM})$.`, 480, 490, { width: 860, color: C.ink });
        return { rule, parts, t, before, after };
      },
      steps: [
        {
          say: 'The machine is in state $s_0${s zero}, and the head is on the second $1${one}.',
          do: async (s, o) => {
            await o.t.fadeIn();
            await o.before.write();
          },
        },
        {
          say: 'Look up the pair: $f(s_0, 1) = (s_1, 0, R)${f of s zero, one, equals s one, zero, R}.',
          do: async (s, o) => {
            await o.rule.write();
            await o.parts.fadeIn();
            await o.t.highlight(DEMO_C.head, 'yellow');
          },
          hold: 2500,
        },
        {
          say: 'First the machine writes $0${zero} into the cell it is reading.',
          do: (s, o) => o.t.write(DEMO_C.head, DEMO_N.tape[DEMO_C.head], { color: 'green' }),
        },
        {
          say: 'Then it switches to $s_1${s one} and moves one cell right. Now it reads $0${zero}, so its next step depends on $f(s_1, 0)${f of s one, zero}, if that has a value.',
          do: async (s, o) => {
            await s.all(o.t.moveHead(DEMO_N.head), o.t.setState(sub(DEMO_N.state)), o.before.swap(readingTex(DEMO_N)));
            await o.after.fadeIn();
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'try-step',
      kind: 'try',
      title: 'Apply one transition',
      say: 'Your turn. Read the triple in order: state, symbol, direction.',
      prompt: `A configuration lists the tape, underlines the symbol under the head, and names the state; $B$ is the blank. A Turing machine is in the configuration $$${confTex(TRY_C)}$$ and its transition function has $${transTex(TRY_C.state, TRY_C.tape[TRY_C.head], TRY_F[`${TRY_C.state},${TRY_C.tape[TRY_C.head]}`])}$, read as (new state, symbol to write, direction). What is the configuration after one step?`,
      figure(s) {
        s.tape({ x: 480, y: 300, cells: TRY_C.tape, cell: 110, size: 56, head: TRY_C.head, state: sub(TRY_C.state) });
      },
      answer: { type: 'choice', value: TRY_ANSWER },
      choices: TRY_CHOICES,
      hint: 'Write first, into the cell under the head; then change state; then move.',
      solution: [
        `The head reads $0$ in state $s_1$, so look up $${transTex(TRY_C.state, TRY_C.tape[TRY_C.head], TRY_F[`${TRY_C.state},${TRY_C.tape[TRY_C.head]}`])}$: write $1$, go to $s_2$, move left.`,
        `Write $1$ into the cell under the head: $$${confTex({ ...TRY_C, tape: TRY_N.tape })}$$`,
        `Switch to $s_2$: $$${confTex({ ...TRY_C, tape: TRY_N.tape, state: TRY_N.state })}$$`,
        `Move one cell left, onto the first $1$: $$${confTex(TRY_N)}.$$`,
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-preview',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the main ideas into your own words.',
      prompt: 'Explain why no finite automaton recognizes $\\{0^n 1^n : n \\ge 0\\}$, how a stack fixes that, what a single stack still cannot do, and what each part of $T = (S, I, f, s_0)$ means. (Write the empty string as $\\lambda$ or $\\varepsilon$, whichever you prefer.)',
      points: [
        'A finite automaton remembers only its state; for $0^n 1^n$ the prefixes $0^i$ and $0^j$ with $i \\ne j$ must lead to different states, so infinitely many states would be needed.',
        'A pushdown automaton adds a stack: push a $0$ for each $0$, pop one for each $1$, and accept when the input is read and only the bottom marker is left.',
        'PDAs recognize exactly the context-free languages; $\\{0^n 1^n 2^n\\}$ is not context-free, because one stack can check only one count.',
        'In $T = (S, I, f, s_0)$, $S$ is a finite set of states, $I$ the tape alphabet with the blank $B$, $s_0$ the start state, and $f : S \\times I \\to S \\times I \\times \\{R, L\\}$ a partial function: write, change state, move; no value means halt.',
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Finite memory is the limit: $\\{0^n 1^n\\}$ needs counting without a bound.', 80),
          recapItem(s, '• A PDA is a finite automaton plus a stack; PDAs recognize exactly the context-free languages.', 180),
          recapItem(s, '• $\\{0^n 1^n 2^n\\}$ is not context-free; a tape as long as the input is enough for it.', 280),
          recapItem(s, '• A Turing machine $T = (S, I, f, s_0)$ writes on an endless tape; $f$ is partial, and no value means halt.', 380),
          recapItem(s, 'Going further: the supplementary lectures “Turing machines” and “Decision problems and languages”.', 495, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A finite automaton remembers only its state, so it cannot count without a bound, and zeros followed by as many ones is out of reach.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A stack fixes that: pushdown automata recognize exactly the context-free languages.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'One stack checks one count, so zeros, ones and twos in equal numbers needs more: a linear bounded automaton will do.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A Turing machine reads and writes an endless tape, one partial transition at a time.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'To go further, the supplementary lectures on Turing machines and on decision problems and languages pick up from here.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
