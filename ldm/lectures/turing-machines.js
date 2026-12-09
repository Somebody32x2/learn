/**
 * Lecture 44 · Turing machines (ldm/PLAN.md). CSE 2400 schedule: Dec 1.
 *
 * Beat design:
 *   beyond-fsm       an FSM reads once and forgets; a tape with a leftmost cell, blanks to the right, a head that writes
 *   definition       Q with q₀, q_acc, q_rej; Γ with the blank *; Σ ⊆ Γ; δ and how to read it; the start configuration
 *   one-step         read, write, change state, move; on the leftmost cell a move left stays put
 *   try-step         the configuration after two steps (distractors: no write, wrong way, state kept)
 *   first-last       a machine that compares the first and last symbol: table, an accepted and a rejected run, L(M)
 *   configurations   configurations as snapshots and as strings u q v; the run on aba, the one after 3 steps
 *   run-forever      accept, reject, or never halt: a machine that searches for b forever; its language
 *   blanks-config    the first-last machine on babba: state and head after 3 steps, steps to halt, verdict
 *   anbn             designing for aⁿbⁿ: cross off an a and a b per pass; the transition table (empty = reject)
 *   anbn-run         the run on aabb pass by pass (accepted, 13 steps) and on aab (rejected)
 *   computing        a machine that computes m + n in unary and leaves the answer on the tape
 *   try-language     which strings a left-moving machine accepts (ends with ab; witnesses computed)
 *   wo-steps         the tape of the aⁿbⁿ machine after k steps (generate)
 *   explain-config   configurations, one step, three ways a run can end
 *   recap            the ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- machines (pure)

const BL = '*';
const ACC = 'acc';
const REJ = 'rej';
const halted = (q) => q === ACC || q === REJ;
/** One step from a configuration { tape, head, state }; a missing table entry means (q_rej, same symbol, R). */
function tmStep(M, c) {
  const tape = [...c.tape];
  const sym = tape[c.head] ?? BL;
  const [state, write, move] = M.delta[c.state]?.[sym] ?? [REJ, sym, 'R'];
  tape[c.head] = write;
  const head = move === 'L' ? Math.max(0, c.head - 1) : c.head + 1;
  while (tape.length <= head) tape.push(BL);
  return { tape, head, state };
}
/** The configurations of a run from c (or from the start configuration on an input string). */
function tmRun(M, start, max = 400) {
  const c0 = typeof start === 'string' ? { tape: start ? [...start] : [BL], head: 0, state: M.start } : start;
  const confs = [c0];
  while (!halted(confs.at(-1).state) && confs.length <= max) confs.push(tmStep(M, confs.at(-1)));
  const last = confs.at(-1).state;
  return { confs, steps: confs.length - 1, result: last === ACC ? 'accept' : last === REJ ? 'reject' : 'running' };
}
const allStrings = (alpha, n) => {
  const out = [''];
  let layer = [''];
  for (let k = 1; k <= n; k++) {
    layer = layer.flatMap((w) => alpha.map((a) => w + a));
    out.push(...layer);
  }
  return out;
};
/** Throws (module load fails) unless M halts on every short input and accepts exactly the strings with pred. */
const verify = (M, alpha, pred, name, n = 7) => {
  const bad = allStrings(alpha, n).find((w) => {
    const r = tmRun(M, w);
    return r.result === 'running' || (r.result === 'accept') !== pred(w);
  });
  if (bad !== undefined) throw new Error(`turing-machines: ${name} is wrong on "${bad}"`);
  return true;
};

// TeX and labels
const stTex = (q) => (q === ACC ? 'q_{\\text{acc}}' : q === REJ ? 'q_{\\text{rej}}' : `${q[0]}_${q.slice(1)}`);
const stLab = (q) => (q === ACC ? 'q_{acc}' : q === REJ ? 'q_{rej}' : `${q[0]}_${q.slice(1)}`);
const symTex = (x) => (x === BL ? '{*}' : x);
const tt = (w) => (w === '' ? '\\varepsilon' : `\\mathtt{${w}}`);
/** A table cell: new state, symbol written, move (no parentheses, to keep five-column tables on the stage). */
const cellTex = ([q, w, d]) => `${stTex(q)}, ${symTex(w)}, ${d}`;
const entryTex = ([q, w, d]) => `(${stTex(q)}, ${symTex(w)}, ${d})`;
/** Transition table: rows = non-halting states, columns = tape symbols; cell (i, j) marked \part{c<i><j>}. */
function tmTable(M, syms) {
  const head = ` & ${syms.map(symTex).join(' & ')}`;
  const rows = M.states.map((q, i) => `${stTex(q)} & ${syms.map((x, j) => (M.delta[q][x] ? `\\part{c${i}${j}}{${cellTex(M.delta[q][x])}}` : '')).join(' & ')}`);
  return `\\begin{array}{c|${'c'.repeat(syms.length)}} ${head} \\\\ \\hline ${rows.join(' \\\\ ')} \\end{array}`;
}
/** A configuration as the string u q v: the state just left of the current symbol, trailing blanks dropped. */
function confTex(c, { color = true } = {}) {
  let end = c.tape.length;
  while (end > c.head + 1 && c.tape[end - 1] === BL) end--;
  const left = c.tape.slice(0, c.head).join('');
  const right = c.tape.slice(c.head, end).join('');
  const q = color ? `\\col{yellow}{${stTex(c.state)}}` : stTex(c.state);
  return `${left ? `\\mathtt{${left}}\\,` : ''}${q}\\,\\mathtt{${right}}`;
}
/** Non-blank tape contents (trailing blanks dropped). */
const tapeWord = (c) => c.tape.join('').replace(/\*+$/, '');
const cellsFor = (run) => {
  const n = Math.max(...run.confs.map((c) => c.tape.length));
  return Array.from({ length: n }, (_, i) => run.confs[0].tape[i] ?? BL);
};

// beyond-fsm: the tape picture
const BR = [...'((()))'];
const PIC = { tape: ['a', 'b', 'b', 'a', BL, BL], head: 0, state: 'q0' };

// one-step: two steps from a given configuration
const STEP_M = { states: ['q0', 'q1', 'q2'], start: 'q0', delta: { q1: { a: ['q2', 'X', 'L'] }, q2: { b: ['q0', 'Y', 'L'] } } };
const STEP_C0 = { tape: ['b', 'a', 'a', BL], head: 1, state: 'q1' };
const STEP_C1 = tmStep(STEP_M, STEP_C0);
const STEP_C2 = tmStep(STEP_M, STEP_C1);
const STEP_E1 = STEP_M.delta[STEP_C0.state][STEP_C0.tape[STEP_C0.head]];
const STEP_E2 = STEP_M.delta[STEP_C1.state][STEP_C1.tape[STEP_C1.head]];
const deltaEq = (c, e) => `\\delta(${stTex(c.state)}, ${symTex(c.tape[c.head])}) = ${entryTex(e)}`;

// try-step: two steps; the distractors are the classic slips
const TS_M = { states: ['q1', 'q2'], start: 'q1', delta: { q1: { a: ['q1', 'a', 'L'], b: ['q2', 'X', 'R'] } } };
const TS_C0 = { tape: ['a', 'b', 'a', BL], head: 2, state: 'q1' };
const TS_C1 = tmStep(TS_M, TS_C0);
const TS_C2 = tmStep(TS_M, TS_C1);
const TS_E = [TS_M.delta[TS_C0.state][TS_C0.tape[TS_C0.head]], TS_M.delta[TS_C1.state][TS_C1.tape[TS_C1.head]]];
const confWords = (c) => `tape $\\mathtt{${tapeWord(c)}}$, head on cell ${c.head + 1}, state $${stTex(c.state)}$`;
const TS_CHOICES = [
  { id: 'a', c: TS_C2, why: 'Right: the first step keeps the $a$ and moves left onto the $b$; the second writes $X$, switches to $q_2$ and moves right.' },
  { id: 'b', c: { ...TS_C2, head: TS_C1.head - 1 }, why: 'The second entry says $R$: after writing $X$ the head moves right, not left.' },
  { id: 'c', c: { ...TS_C2, tape: TS_C1.tape }, why: 'The second step writes: the $b$ under the head becomes an $X$ before the head moves.' },
  { id: 'd', c: { ...TS_C2, state: TS_C1.state }, why: 'The entry for $(q_1, b)$ also changes the state, to $q_2$.' },
];
const TS_ANSWER = TS_CHOICES.find((x) => JSON.stringify(x.c) === JSON.stringify(TS_C2)).id;

// first-last: accept nonempty strings whose first and last symbols agree
const FL = {
  states: ['q0', 'qa', 'qb', 'ca', 'cb'],
  start: 'q0',
  delta: {
    q0: { a: ['qa', 'a', 'R'], b: ['qb', 'b', 'R'], [BL]: [REJ, BL, 'R'] },
    qa: { a: ['qa', 'a', 'R'], b: ['qa', 'b', 'R'], [BL]: ['ca', BL, 'L'] },
    qb: { a: ['qb', 'a', 'R'], b: ['qb', 'b', 'R'], [BL]: ['cb', BL, 'L'] },
    ca: { a: [ACC, 'a', 'R'], b: [REJ, 'b', 'R'], [BL]: [REJ, BL, 'R'] },
    cb: { a: [REJ, 'a', 'R'], b: [ACC, 'b', 'R'], [BL]: [REJ, BL, 'R'] },
  },
};
const FL_SYMS = ['a', 'b', BL];
verify(FL, ['a', 'b'], (w) => w.length > 0 && w[0] === w.at(-1), 'first-last');
const FL_YES = tmRun(FL, 'abba');
const FL_NO = tmRun(FL, 'ab');
const FL_CONF = tmRun(FL, 'aba');
const FL_K = 3;
// blanks-config
const BC_W = 'babba';
const BC = tmRun(FL, BC_W);
const BC_K = 3;
const BC_STATES = ['q0', 'qa', 'qb', 'ca', 'cb', ACC, REJ];

// run-forever: looks for a b and never gives up
const RF = { states: ['q0'], start: 'q0', delta: { q0: { a: ['q0', 'a', 'R'], b: [ACC, 'b', 'R'], [BL]: ['q0', BL, 'R'] } } };
const RF_W = 'aa';
const RF_RUN = tmRun(RF, RF_W, 7);
const RF_SYMS = ['a', 'b', BL];
const RF_HALTS_ON_B = allStrings(['a', 'b'], 6).every((w) => !w.includes('b') || tmRun(RF, w).result === 'accept');

// anbn: aⁿbⁿ by crossing off
const ANBN = {
  states: ['q0', 'q1', 'q2', 'q3'],
  start: 'q0',
  delta: {
    q0: { a: ['q1', 'X', 'R'], Y: ['q3', 'Y', 'R'], [BL]: [ACC, BL, 'R'] },
    q1: { a: ['q1', 'a', 'R'], Y: ['q1', 'Y', 'R'], b: ['q2', 'Y', 'L'] },
    q2: { a: ['q2', 'a', 'L'], Y: ['q2', 'Y', 'L'], X: ['q0', 'X', 'R'] },
    q3: { Y: ['q3', 'Y', 'R'], [BL]: [ACC, BL, 'R'] },
  },
};
const ANBN_SYMS = ['a', 'b', 'X', 'Y', BL];
const isAnBn = (w) => /^a*b*$/.test(w) && w.split('a').length - 1 === w.split('b').length - 1;
verify(ANBN, ['a', 'b'], isAnBn, 'anbn', 8);
const AB_DEMO = 'aaabbb';
const AB_YES = tmRun(ANBN, 'aabb');
const AB_PASS1 = AB_YES.confs.findIndex((c, i) => i > 0 && c.state === 'q0');
const AB_NO = tmRun(ANBN, 'aab');
const rowParts = (i, n) => Array.from({ length: n }, (_, j) => `c${i}${j}`).filter((name) => ANBN.delta[ANBN.states[i]][ANBN_SYMS[Number(name.slice(-1))]]);

// computing: unary addition
const ADD = {
  states: ['q0', 'q1', 'q2'],
  start: 'q0',
  delta: { q0: { 1: ['q0', '1', 'R'], '+': ['q1', '1', 'R'] }, q1: { 1: ['q1', '1', 'R'], [BL]: ['q2', BL, 'L'] }, q2: { 1: [ACC, BL, 'L'] } },
};
const ADD_SYMS = ['1', '+', BL];
const ADD_OK = [0, 1, 2, 3, 4].every((m) => [0, 1, 2, 3].every((n) => {
  const r = tmRun(ADD, `${'1'.repeat(m)}+${'1'.repeat(n)}`);
  return r.result === 'accept' && tapeWord(r.confs.at(-1)) === '1'.repeat(m + n);
}));
if (!ADD_OK) throw new Error('turing-machines: the adder is wrong');
const ADD_M = 3;
const ADD_N = 2;
const ADD_RUN = tmRun(ADD, `${'1'.repeat(ADD_M)}+${'1'.repeat(ADD_N)}`);
const ADD_OUT = tapeWord(ADD_RUN.confs.at(-1));

// try-language: run to the end, step back, look at the last two symbols
const ENDAB = {
  states: ['q0', 'q1', 'q2'],
  start: 'q0',
  delta: { q0: { a: ['q0', 'a', 'R'], b: ['q0', 'b', 'R'], [BL]: ['q1', BL, 'L'] }, q1: { b: ['q2', 'b', 'L'] }, q2: { a: [ACC, 'a', 'R'] } },
};
const ENDAB_SYMS = ['a', 'b', BL];
const endabAccepts = (w) => tmRun(ENDAB, w).result === 'accept';
const EA_DESCS = [
  { id: 'a', label: 'strings that end with $b$', pred: (w) => w.endsWith('b') },
  { id: 'b', label: 'strings that contain $ab$ somewhere', pred: (w) => w.includes('ab') },
  { id: 'c', label: 'strings that end with $ab$', pred: (w) => w.endsWith('ab') },
  { id: 'd', label: 'strings that start with $a$ and end with $b$', pred: (w) => w.startsWith('a') && w.endsWith('b') },
].map((d) => ({ ...d, witness: allStrings(['a', 'b'], 6).find((w) => endabAccepts(w) !== d.pred(w)) }));
const EA_ANSWER = EA_DESCS.find((d) => d.witness === undefined).id;
const EA_B = tmRun(ENDAB, 'b');

// wo-steps
function stepsItem({ w, k }) {
  const run = tmRun(ANBN, w);
  const c = run.confs[k];
  const list = run.confs.slice(0, k + 1).map((x, i) => `${i}: & ${confTex(x, { color: false })}`);
  return {
    prompt: `The machine below accepts $\\{a^n b^n : n \\ge 0\\}$ (an empty cell means a move to $q_{\\text{rej}}$). It starts in $q_0$ with the head on the leftmost cell of the input $${tt(w)}$. What does the tape hold after ${k} steps? Type the symbols from the leftmost cell, without the blanks at the end.$$${tmTable(ANBN, ANBN_SYMS)}$$`,
    answer: { type: 'text', accept: [tapeWord(c), tapeWord(c).split('').join(' ')] },
    hints: [
      'Write the configuration after every step: look up (state, current symbol) in the table, write, change state, move.',
      `After 3 steps the configuration is $${confTex(run.confs[Math.min(3, k)], { color: false })}$.`,
    ],
    solution: [
      `The configurations, with the state written just left of the current symbol: $$\\begin{array}{rl} ${list.join(' \\\\ ')} \\end{array}$$`,
      `After ${k} steps the tape holds $\\mathtt{${tapeWord(c)}}$ (then blanks), the state is $${stTex(c.state)}$ and the head is on cell ${c.head + 1}.`,
      `Run to the end, the machine ${run.result === 'accept' ? 'accepts' : 'rejects'} $${tt(w)}$ after ${run.steps} steps.`,
    ],
  };
}
const STEPS_FIXED = { w: 'aabb', k: 7 };

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

/** A Turing machine tape: a leftmost cell, '⋯' on the right. → { t, dots, show(), hide() } */
function tmTape(s, cells, { x = 480, y = 380, cell = 64, size = 34, head = 0, state = 'q0', visible = false } = {}) {
  const t = s.tape({ x, y, cells, cell, size, head, state: state === null ? null : stLab(state), ends: false, visible });
  const dots = s.tex('\\cdots', { x: x + (cells.length * cell) / 2 + 30, y, size, color: C.muted, visible });
  return {
    t,
    dots,
    show: () => s.all(t.fadeIn({ shift: [0, 0] }), dots.fadeIn({ shift: [0, 0] })),
    hide: () => s.all(t.fadeOut(), dots.fadeOut()),
  };
}
/** Plays configurations a → b of a run on its tape: write, move, change state. */
async function play(s, t, confs, a, b, { duration = 380, each } = {}) {
  for (let k = a + 1; k <= b; k++) {
    const p = confs[k - 1];
    const c = confs[k];
    const wrote = p.tape[p.head] !== c.tape[p.head];
    await s.all(wrote ? t.write(p.head, c.tape[p.head]) : null, t.moveHead(c.head, { duration }), t.setState(stLab(c.state)), each?.(k));
  }
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'turing-machines',
  title: 'Turing machines',
  goals: [
    'Name the parts of a Turing machine: states, tape and input alphabets, the blank, and the transition function',
    'Carry out steps of a Turing machine and write down its configuration after a given number of steps',
    'Decide whether a machine accepts, rejects or runs forever on an input, and describe the strings it accepts',
    'Design a Turing machine for a set of strings, and one that computes a function',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'beyond-fsm',
      title: 'A tape you can write on',
      scene(s) {
        const fsmT = s.tape({ x: 480, y: 130, cells: BR, cell: 64, size: 34, head: 0, ends: false, visible: false });
        const fsmL = s.text('an FSM: reads once, left to right, never writes', { x: 480, y: 235, size: 30, color: C.muted, visible: false });
        const tm = tmTape(s, PIC.tape, { x: 420, y: 330, cell: 72 });
        const tapeL = s.text('a leftmost cell, then blanks $*$ forever to the right', { x: 480, y: 235, size: 30, color: C.blue, visible: false });
        const headL = s.text('the head reads one cell, writes on it, then moves left or right', { x: 480, y: 510, size: 30, color: C.ink, width: 820, visible: false });
        const thesis = s.defCard({
          kind: 'note',
          title: 'The Church–Turing thesis',
          y: 110,
          width: 860,
          body: 'Any algorithm can be carried out by a Turing machine.',
          visible: false,
        });
        return { fsmT, fsmL, tm, tapeL, headL, thesis };
      },
      steps: [
        {
          say: 'A finite state machine reads its input once, left to right, and keeps nothing but its current state. That is why it could not match brackets.',
          do: async (s, o) => {
            await s.all(o.fsmT.fadeIn({ shift: [0, 0] }), o.fsmL.fadeIn());
            for (let k = 1; k <= BR.length; k++) await s.all(o.fsmT.moveHead(k, { duration: 300 }), o.fsmT.dim(k));
          },
        },
        {
          say: 'Alan Turing\'s machine keeps its input on a tape: a row of cells with a leftmost cell, running on forever to the right. Every cell past the input holds the blank symbol, a star.',
          do: async (s, o) => {
            await s.all(o.fsmT.fadeOut(), o.fsmL.fadeOut());
            await s.all(o.tm.show(), o.tapeL.fadeIn());
          },
        },
        {
          say: 'A head sits on one cell. In one step it reads the symbol there, may write a new one, and moves one cell left or right, while the state changes.',
          do: async (s, o) => {
            await o.headL.fadeIn();
            await s.all(o.tm.t.write(0, 'X', { color: 'yellow' }), o.tm.t.moveHead(1), o.tm.t.setState('q_1'));
            await s.all(o.tm.t.moveHead(0), o.tm.t.setState('q_2'));
          },
        },
        {
          say: 'That is the whole machine, yet it is believed to be as powerful as any computer: every algorithm can be carried out by a Turing machine. This claim is the Church Turing thesis.',
          do: async (s, o) => {
            await o.tapeL.fadeOut();
            await o.thesis.reveal();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'definition',
      title: 'The parts of a Turing machine',
      scene(s) {
        const parts = [
          ['Q', 'states: start $q_0$, accept $q_{\\text{acc}}$, reject $q_{\\text{rej}}$'],
          ['\\Gamma', 'the tape alphabet, which contains the blank $*$'],
          ['\\Sigma \\subseteq \\Gamma', 'the input alphabet, without the blank'],
        ].map(([sym, words], i) => [tl(s, sym, 70, 75 + 58 * i, { size: 36, color: C.purple }), note(s, words, 215, 75 + 58 * i, { color: C.ink })]);
        const sig = tc(s, '\\delta: (Q - \\{q_{\\text{acc}}, q_{\\text{rej}}\\}) \\times \\Gamma \\to Q \\times \\Gamma \\times \\{L, R\\}', 480, 285, { size: 36, color: C.blue });
        const read = tc(s, '\\delta(\\text{state}, \\text{symbol read}) = (\\text{new state}, \\text{symbol written}, \\text{move})', 480, 350, { size: 30, color: C.muted });
        const tm = tmTape(s, ['a', 'b', 'b', BL, BL], { x: 250, y: 450, cell: 64 });
        const start = note(s, 'Start: the input from the leftmost cell, the head there, state $q_0$.', 560, 450, { width: 340, color: C.ink });
        return { parts, sig, read, tm, start };
      },
      steps: [
        {
          say: 'The pieces: a finite set of states with three special ones, the start state, the accept state and the reject state; a tape alphabet that includes the blank; and an input alphabet, which never includes the blank.',
          do: (s, o) => s.stagger(o.parts.map((p) => () => s.all(p[0].write(), p[1].fadeIn())), 900),
        },
        {
          say: 'The transition function $\\delta${delta} takes the current state and the current symbol, and returns three things: the new state, the symbol to write, and a move, $L${L} or $R${R}. The accept and reject states have no transitions: entering either one stops the machine.',
          do: async (s, o) => {
            await o.sig.write({ duration: 1400 });
            await o.read.fadeIn();
          },
        },
        {
          say: 'A run starts with the input written from the leftmost cell, blanks after it, the head on the leftmost cell, and the machine in $q_0${q zero}.',
          do: async (s, o) => {
            await o.tm.show();
            await s.all(o.start.fadeIn(), s.ring(o.tm.t.cellBox(0), { color: 'yellow', shape: 'box' }));
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'one-step',
      title: 'One step',
      scene(s) {
        const tm = tmTape(s, STEP_C0.tape, { x: 300, y: 330, cell: 72, head: STEP_C0.head, state: STEP_C0.state, visible: true });
        const cur = note(s, `current symbol: $${STEP_C0.tape[STEP_C0.head]}$`, 120, 210, { color: C.yellow });
        const e1 = tl(s, deltaEq(STEP_C0, STEP_E1), 545, 230, { size: 32, color: C.blue });
        const e2 = tl(s, deltaEq(STEP_C1, STEP_E2), 545, 330, { size: 32, color: C.blue });
        const edge = note(s, 'On the leftmost cell, a move left leaves the head where it is.', 545, 440, { width: 370, color: C.ink });
        return { tm, cur, e1, e2, edge };
      },
      steps: [
        {
          say: 'Here the machine is in state $q_1${q one}, and the head is on an $a${a}: that is the current symbol.',
          do: async (s, o) => {
            await s.ring(o.tm.t.cellBox(STEP_C0.head), { color: 'yellow', shape: 'box' });
            await o.cur.fadeIn();
          },
        },
        {
          say: 'Look up that pair: $\\delta(q_1, a) = (q_2, X, L)${delta of q one and a is q two, X, L}.',
          do: (s, o) => o.e1.write(),
        },
        {
          say: 'So the machine writes $X${X} over the $a${a}, switches to $q_2${q two}, and moves one cell left. That is one step.',
          do: async (s, o) => {
            await s.all(o.cur.fadeOut(), o.tm.t.write(STEP_C0.head, STEP_C1.tape[STEP_C0.head], { color: 'blue' }));
            await s.all(o.tm.t.moveHead(STEP_C1.head), o.tm.t.setState(stLab(STEP_C1.state)));
          },
        },
        {
          say: 'Next, $\\delta(q_2, b) = (q_0, Y, L)${delta of q two and b is q zero, Y, L}. The head is already on the leftmost cell, so after writing $Y${Y} it stays where it is.',
          do: async (s, o) => {
            await o.e2.write();
            await s.all(o.tm.t.write(STEP_C1.head, STEP_C2.tape[STEP_C1.head], { color: 'blue' }), o.tm.t.setState(stLab(STEP_C2.state)), o.tm.t.moveHead(STEP_C2.head));
            await o.edge.fadeIn();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-step',
      kind: 'try',
      title: 'Two steps',
      say: 'Your turn. Do one step at a time: look up, write, switch state, move.',
      prompt: `The machine is in state $q_1$ with the tape and head shown (cells numbered $1, 2, 3, \\dots$ from the left). Its table contains $${deltaEq(TS_C0, TS_E[0])}$ and $${deltaEq(TS_C1, TS_E[1])}$. What is the configuration after two steps?`,
      figure(s) {
        const t = s.tape({ x: 440, y: 260, cells: TS_C0.tape, cell: 110, size: 56, head: TS_C0.head, state: stLab(TS_C0.state), ends: false });
        s.tex('\\cdots', { x: 440 + (TS_C0.tape.length * 110) / 2 + 45, y: 260, size: 56, color: C.muted });
        TS_C0.tape.forEach((_, i) => s.text(String(i + 1), { x: t.cellBox(i).cx, y: 160, size: 44, color: C.muted }));
      },
      answer: { type: 'choice', value: TS_ANSWER },
      choices: TS_CHOICES.map((x) => ({ id: x.id, label: confWords(x.c), why: x.why })),
      hint: 'The first step reads the $a$ under the head; the second step reads whatever the head lands on.',
      solution: [
        `Step 1: state $q_1$, current symbol $${TS_C0.tape[TS_C0.head]}$. The entry $${entryTex(TS_E[0])}$ writes $${TS_E[0][1]}$ (no change), keeps $q_1$, and moves left to cell ${TS_C1.head + 1}.`,
        `Step 2: state $q_1$, current symbol $${TS_C1.tape[TS_C1.head]}$. The entry $${entryTex(TS_E[1])}$ writes $X$, switches to $q_2$, and moves right to cell ${TS_C2.head + 1}.`,
        `Result: ${confWords(TS_C2)}.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'first-last',
      title: 'Same first and last symbol',
      scene(s) {
        const table = tc(s, tmTable(FL, FL_SYMS), 480, 190, { size: 30 });
        const yes = tmTape(s, cellsFor(FL_YES), { x: 330, y: 440 });
        const no = tmTape(s, cellsFor(FL_NO), { x: 330, y: 440 });
        const okY = s.stamp('accepted', { x: 760, y: 440, color: 'green' });
        const okN = s.stamp('rejected', { x: 760, y: 440, color: 'red' });
        const lang = tc(s, 'L(M) = \\{\\, w \\ne \\varepsilon : \\text{first symbol} = \\text{last symbol} \\,\\}', 480, 440, { size: 34, color: C.green });
        return { table, yes, no, okY, okN, lang };
      },
      steps: [
        {
          say: 'Here is a machine over $a${a} and $b${b} that accepts strings whose first and last symbols match. It remembers the first symbol in its state, $q_a${q a} or $q_b${q b}, runs right to the first blank, steps back once, and compares.',
          do: (s, o) => o.table.write({ duration: 1600 }),
        },
        {
          say: 'Run it on $abba${a b b a}. The first $a${a} sends it to $q_a${q a}; it runs to the blank, steps back to the last $a${a}, and enters the accept state.',
          do: async (s, o) => {
            await o.yes.show();
            await play(s, o.yes.t, FL_YES.confs, 0, FL_YES.steps, { duration: 420 });
            await o.okY.slam();
          },
        },
        {
          say: 'On $ab${a b}, the check state finds a $b${b} where it remembered an $a${a}, so the machine enters the reject state.',
          do: async (s, o) => {
            await s.all(o.yes.hide(), o.okY.fadeOut());
            await o.no.show();
            await play(s, o.no.t, FL_NO.confs, 0, FL_NO.steps, { duration: 420 });
            await o.okN.slam();
          },
        },
        {
          say: 'The set of strings a Turing machine accepts is its language. This one accepts the nonempty strings that start and end with the same symbol.',
          do: async (s, o) => {
            await s.all(o.no.hide(), o.okN.fadeOut());
            await o.lang.write();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'configurations',
      title: 'Configurations',
      scene(s) {
        const tm = tmTape(s, cellsFor(FL_CONF), { x: 250, y: 250 });
        const short = tc(s, confTex(FL_CONF.confs[0]), 250, 420, { size: 40 });
        const rows = FL_CONF.confs.map((c, i) => tl(s, `${i}. \\quad ${confTex(c)}`, 560, 95 + 72 * i, { size: 34 }));
        const halt = note(s, 'no next configuration: halted', 560, 95 + 72 * FL_CONF.confs.length, { color: C.green, width: 340 });
        return { tm, short, rows, halt };
      },
      steps: [
        {
          say: 'A configuration is a snapshot of a run: the tape contents, the current state and the head position. Write it as one string, with the state just before the current symbol.',
          do: async (s, o) => {
            await o.tm.show();
            await o.short.write();
            await o.rows[0].fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'Each step turns one configuration into the next. Here is the first and last machine on $aba${a b a}, one line per step.',
          do: (s, o) =>
            play(s, o.tm.t, FL_CONF.confs, 0, FL_CONF.steps, {
              duration: 450,
              each: (k) => s.all(o.rows[k].fadeIn({ shift: [0, 0] }), o.short.swap(confTex(FL_CONF.confs[k]))),
            }),
        },
        {
          say: 'The configuration after three steps is line three: the head is on the first blank, in state $q_a${q a}.',
          do: (s, o) => s.ring(o.rows[FL_K], { color: 'yellow', shape: 'box' }),
        },
        {
          say: 'The last line is in the accept state. A run that reaches the accept or the reject state has halted: there is no next configuration.',
          do: async (s, o) => {
            await o.rows.at(-1).indicate({ color: C.green });
            await o.halt.fadeIn();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'run-forever',
      title: 'Accept, reject, or run forever',
      scene(s) {
        const outs = [
          note(s, 'reaches $q_{\\text{acc}}$: halts and **accepts**', 120, 70, { color: C.green }),
          note(s, 'reaches $q_{\\text{rej}}$: halts and **rejects**', 120, 120, { color: C.red }),
          note(s, 'never reaches either: **runs forever**', 120, 170, { color: C.yellow }),
        ];
        const table = tc(s, tmTable(RF, RF_SYMS), 480, 265, { size: 30 });
        const tm = tmTape(s, cellsFor(RF_RUN), { x: 440, y: 385 });
        const lang = tc(s, 'L(M) = \\{\\, w : w \\text{ contains a } b \\,\\}', 480, 540, { size: 34, color: C.green });
        return { outs, table, tm, lang };
      },
      steps: [
        {
          say: 'A run can end in two ways: it reaches the accept state, or the reject state. Either way the machine halts. But there is a third possibility: it never halts at all.',
          do: (s, o) => s.stagger(o.outs.map((m) => () => m.fadeIn()), 700),
        },
        {
          say: 'This machine scans right looking for a $b${b}, stepping over blanks too. On $aa${a a} it never finds one, so it marches right forever, neither accepting nor rejecting.',
          do: async (s, o) => {
            await o.table.write();
            await o.tm.show();
            await play(s, o.tm.t, RF_RUN.confs, 0, RF_RUN.steps, { duration: 350 });
          },
        },
        {
          say: 'Its language is the set of strings containing a $b${b}. The strings outside it are never rejected; the machine simply runs forever on them.',
          do: async (s, o) => {
            if (RF_HALTS_ON_B) await o.lang.write();
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-config',
      kind: 'blanks',
      title: 'Run the first and last machine',
      say: 'Your turn. Write each configuration down as you go; it keeps the count honest.',
      prompt: `Run the first and last machine on $${tt(BC_W)}$. Cells are numbered $1, 2, 3, \\dots$ from the left, and a step is one use of the table.`,
      figure(s) {
        s.tex(tmTable(FL, FL_SYMS), { x: 480, y: 310, size: 44 });
      },
      lines: [
        [`\\text{After ${BC_K} steps the state is}`, { id: 'st', chips: BC_STATES.map(stTex), answer: stTex(BC.confs[BC_K].state) }],
        [`\\text{and the head is on cell}`, { id: 'hd', answer: { type: 'number', value: String(BC.confs[BC_K].head + 1) } }],
        ['\\text{The machine halts after}', { id: 'n', answer: { type: 'number', value: String(BC.steps) } }, '\\text{steps}'],
        ['\\text{and it}', { id: 'res', chips: ['\\text{accepts}', '\\text{rejects}'], answer: BC.result === 'accept' ? '\\text{accepts}' : '\\text{rejects}' }],
      ],
      solution: [
        `The configurations: ${BC.confs.map((c) => `$${confTex(c, { color: false })}$`).join(', ')}.`,
        `After ${BC_K} steps: state $${stTex(BC.confs[BC_K].state)}$, head on cell ${BC.confs[BC_K].head + 1}.`,
        `It halts after ${BC.steps} steps and ${BC.result === 'accept' ? 'accepts' : 'rejects'}: the string starts with $${BC_W[0]}$ and ends with $${BC_W.at(-1)}$.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'anbn',
      title: 'Designing a machine: aⁿbⁿ',
      scene(s) {
        const goal = tc(s, '\\{\\, a^n b^n : n \\ge 0 \\,\\} = \\{\\varepsilon, ab, aabb, aaabbb, \\dots\\}', 480, 65, { size: 36 });
        const demo = s.tape({ x: 480, y: 160, cells: [...AB_DEMO], cell: 64, size: 34, ends: false, visible: false });
        const table = tc(s, tmTable(ANBN, ANBN_SYMS), 480, 340, { size: 30 });
        const empty = note(s, 'An empty cell means: go to $q_{\\text{rej}}$.', 480, 500, { anchor: [0.5, 0.5], align: 'center', width: 700 });
        return { goal, demo, table, empty };
      },
      steps: [
        {
          say: 'Now a language no finite state machine can handle: some $a${a}s followed by the same number of $b${b}s. Brackets again, in disguise.',
          do: async (s, o) => {
            await o.goal.write();
            await o.demo.fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'The tape is the memory. Cross off the first $a${a} with an $X${X}, then the first $b${b} with a $Y${Y}, and repeat. If the crossing off comes out even, the string is in the language.',
          do: (s, o) => {
            const n = AB_DEMO.length / 2;
            return s.stagger(Array.from({ length: n }, (_, i) => () => s.all(o.demo.write(i, 'X', { color: 'blue' }), o.demo.write(n + i, 'Y', { color: 'teal' }))), 700);
          },
        },
        {
          say: 'As a table: $q_0${q zero} marks an $a${a}, $q_1${q one} runs right to the first $b${b} and marks it, $q_2${q two} runs back to the $X${X}, and $q_3${q three} checks that only $Y${Y}s are left.',
          do: async (s, o) => {
            await o.table.write({ duration: 1600 });
            await s.stagger(ANBN.states.map((_, i) => () => s.all(...rowParts(i, ANBN_SYMS.length).map((p) => o.table.color(p, [C.blue, C.teal, C.orange, C.green][i])))), 500);
          },
        },
        {
          say: 'Every pair not in the table, like a $b${b} before any $a${a}, sends the machine to the reject state. Writing those out would only add clutter.',
          do: (s, o) => o.empty.fadeIn(),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'anbn-run',
      title: 'Watching it cross off',
      scene(s) {
        const table = tc(s, tmTable(ANBN, ANBN_SYMS), 480, 160, { size: 30, visible: true });
        const yes = tmTape(s, cellsFor(AB_YES), { x: 400, y: 390 });
        const no = tmTape(s, cellsFor(AB_NO), { x: 400, y: 390 });
        const okY = s.stamp('accepted', { x: 790, y: 390, color: 'green' });
        const okN = s.stamp('rejected', { x: 790, y: 390, color: 'red' });
        const count = tc(s, `\\mathtt{aabb}: ${AB_YES.steps} \\text{ steps}, \\quad \\mathtt{aab}: ${AB_NO.steps} \\text{ steps}`, 480, 530, { size: 32, color: C.muted });
        return { table, yes, no, okY, okN, count };
      },
      steps: [
        {
          say: 'Run it on $aabb${a a b b}. First pass: mark the first $a${a}, run right to the first $b${b} and mark it, then run back to the $X${X}.',
          do: async (s, o) => {
            await o.yes.show();
            await play(s, o.yes.t, AB_YES.confs, 0, AB_PASS1, { duration: 400 });
          },
        },
        {
          say: 'Second pass: the same again. Then $q_0${q zero} finds a $Y${Y} instead of an $a${a}, and $q_3${q three} checks that only $Y${Y}s remain before the blank: accepted.',
          do: async (s, o) => {
            await play(s, o.yes.t, AB_YES.confs, AB_PASS1, AB_YES.steps, { duration: 330 });
            await o.okY.slam();
          },
        },
        {
          say: 'On $aab${a a b}, the second pass marks an $a${a} but runs into a blank without finding a $b${b}. That pair is not in the table, so the machine rejects.',
          do: async (s, o) => {
            await s.all(o.yes.hide(), o.okY.fadeOut());
            await o.no.show();
            await play(s, o.no.t, AB_NO.confs, 0, AB_NO.steps, { duration: 330 });
            await s.all(o.okN.slam(), o.count.fadeIn());
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'computing',
      title: 'Computing a function',
      scene(s) {
        const f = tc(s, 'f(m, n) = m + n \\quad \\text{in unary: } 3 \\to \\mathtt{111}', 480, 65, { size: 34 });
        const table = tc(s, tmTable(ADD, ADD_SYMS), 480, 205, { size: 30 });
        const tm = tmTape(s, cellsFor(ADD_RUN), { x: 400, y: 390 });
        const out = tc(s, `\\mathtt{${ADD_OUT}}: \\ ${ADD_M} + ${ADD_N} = ${ADD_OUT.length}`, 480, 535, { size: 34, color: C.green });
        return { f, table, tm, out };
      },
      steps: [
        {
          say: 'A Turing machine can also compute. The input on the tape is the argument, and whatever is on the tape when it halts is the answer. Here numbers are written in unary: three is one one one.',
          do: async (s, o) => {
            await o.f.write();
            await o.tm.show();
          },
        },
        {
          say: 'To add, turn the plus sign into a $1${one}, run to the end, and erase the last $1${one}.',
          do: (s, o) => o.table.write({ duration: 1400 }),
        },
        {
          say: 'On three plus two, the machine halts with five ones on the tape. Every algorithm you can program can be turned into a table like this, though usually a far longer one.',
          do: async (s, o) => {
            await play(s, o.tm.t, ADD_RUN.confs, 0, ADD_RUN.steps, { duration: 330 });
            await o.out.write();
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'try-language',
      kind: 'try',
      title: 'What does it accept?',
      say: 'Your turn. Run the machine on a few short strings, and watch what happens at the left end.',
      prompt: 'This machine has input alphabet $\\{a, b\\}$ and start state $q_0$; an empty cell means a move to $q_{\\text{rej}}$. Which set of strings does it accept?',
      figure(s) {
        s.tex(tmTable(ENDAB, ENDAB_SYMS), { x: 480, y: 310, size: 48 });
      },
      answer: { type: 'choice', value: EA_ANSWER },
      choices: EA_DESCS.map((d) => ({
        id: d.id,
        label: d.label,
        why:
          d.witness === undefined
            ? 'Right: $q_0$ runs to the blank, steps back to the last symbol, which must be $b$, then one more step left to a symbol that must be $a$.'
            : `Try $${tt(d.witness)}$: the machine ${endabAccepts(d.witness) ? 'accepts' : 'rejects'} it, but this description ${d.pred(d.witness) ? 'includes' : 'excludes'} it.`,
      })),
      hint: 'Where is the head when $q_1$ starts reading, and where when $q_2$ does?',
      solution: [
        '$q_0$ moves right over the whole input and turns around at the first blank, so $q_1$ reads the last symbol. It must be $b$; then $q_2$ reads the symbol before it, which must be $a$.',
        `On $\\mathtt{b}$ the left move from the first cell stays put, so $q_2$ reads that same $b$ again and rejects (the run: ${EA_B.confs.map((c) => `$${confTex(c, { color: false })}$`).join(', ')}).`,
        `So the machine accepts exactly the strings ending with $ab$. The other descriptions fail on ${EA_DESCS.filter((d) => d.witness !== undefined).map((d) => `$${tt(d.witness)}$`).join(', ')}.`,
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-steps',
      kind: 'workout',
      title: 'The tape after k steps',
      say: 'Grab paper. One configuration per line, and the count takes care of itself.',
      ...stepsItem(STEPS_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 50; tries++) {
          const n = rand.int(1, 3);
          const base = 'a'.repeat(n) + 'b'.repeat(n);
          const w = rand.pick([base, base + 'b', 'a' + base, base.slice(0, -1) + 'ab', base]);
          const run = tmRun(ANBN, w);
          if (run.steps < 6) continue;
          const k = rand.int(4, Math.min(12, run.steps));
          return stepsItem({ w, k });
        }
        return stepsItem(STEPS_FIXED);
      },
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-config',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain how a Turing machine runs, in your own words.',
      prompt: 'Explain what a configuration of a Turing machine is, what one step does to it, and the three ways a run on an input can turn out. Why can a Turing machine recognize $\\{a^n b^n\\}$ when no finite state machine can?',
      points: [
        'A configuration is the tape contents, the current state and the head position (written $u\\,q\\,v$ with the state before the current symbol).',
        'One step looks up $\\delta$(state, current symbol) and gets (new state, symbol to write, $L$ or $R$): it writes, switches state and moves one cell; a left move on the leftmost cell stays put.',
        'The run accepts if it reaches $q_{\\text{acc}}$, rejects if it reaches $q_{\\text{rej}}$ (both halt), or runs forever without halting.',
        'The tape is unbounded memory that can be rewritten: crossing off one $a$ and one $b$ per pass matches the counts, which a fixed finite set of states cannot do.',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• A tape with a leftmost cell and blanks, a head, states $q_0$, $q_{\\text{acc}}$, $q_{\\text{rej}}$.', 95),
          recapItem(s, '• $\\delta$(state, symbol) = (new state, symbol to write, $L$ or $R$).', 185),
          recapItem(s, '• A configuration is tape, state and head; a run accepts, rejects, or never halts.', 275),
          recapItem(s, '• The tape is unbounded memory: $a^n b^n$, and computing $m + n$.', 365),
          recapItem(s, 'Next: decision problems, and a question no Turing machine can decide.', 470, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A Turing machine has a tape with a leftmost cell and blanks to the right, a head, and states including a start, an accept and a reject state.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Its transition function reads the state and the current symbol, and says what to write, where to move, and which state comes next.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A configuration records the tape, the state and the head. A run accepts, rejects, or never halts.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Because the tape is unbounded and writable, these machines recognize languages that finite state machines cannot, and they compute functions.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: decision problems, and a question about programs that no Turing machine can decide.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
