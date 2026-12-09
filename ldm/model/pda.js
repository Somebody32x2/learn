/**
 * Beyond finite automata (pure, no DOM): a tiny pushdown-automaton simulator and one Turing-machine step.
 * Used by ldm/lectures/machines-preview.js; tests in ldm/tests/pda.test.js.
 *
 * Pushdown automata here read one input symbol per move and never move without reading:
 *   P = { start, bottom, moves: { 'state,symbol,top': [next, push] } }
 *   push is the string (top first) that replaces the top symbol; '' pops it.
 *   A string is accepted when every symbol was read and only the bottom marker is left on the stack.
 *
 *   pdaRun(P, w)          { trace: [{ state, stack, read }], stuck, accepted }; stack is top first,
 *                         trace[k] is the configuration after k symbols; stuck = index of the symbol with no move
 *   pdaAccepts(P, w)      pdaRun(P, w).accepted
 *   ZERO_ONE              the two-state PDA for { 0^n 1^n : n ≥ 0 }: push a 0 per 0, pop one per 1
 *   ZERO_TWO_ONES         a PDA for { 0^n 1^(2n) : n ≥ 0 }: push two 0s per 0, pop one per 1
 *   inZeroOne(w)          w ∈ { 0^n 1^n }
 *   inZeroOneTwo(w)       w ∈ { 0^n 1^n 2^n }
 *   blockCounts(w)        [a, b] when w = 0^a 1^b, else null
 *
 * Turing machines T = (S, I, f, s0) with blank B and a partial f : S × I → S × I × {R, L}:
 *   f is { 'state,symbol': [next, write, dir] }; a configuration is { state, tape: [symbols], head }.
 *   tmStep(f, c)          the next configuration (the tape grows by a blank at either end when the head
 *                         steps off it), or null when f(state, symbol) is undefined (the machine halts)
 */

export const BLANK = 'B';

export function pdaRun(P, w) {
  let state = P.start;
  let stack = [P.bottom];
  const trace = [{ state, stack, read: '' }];
  for (let k = 0; k < w.length; k++) {
    const move = stack.length ? P.moves[`${state},${w[k]},${stack[0]}`] : undefined;
    if (!move) return { trace, stuck: k, accepted: false };
    const [next, push] = move;
    state = next;
    stack = [...push, ...stack.slice(1)];
    trace.push({ state, stack, read: w.slice(0, k + 1) });
  }
  const accepted = stack.length === 1 && stack[0] === P.bottom;
  return { trace, stuck: null, accepted };
}

export const pdaAccepts = (P, w) => pdaRun(P, w).accepted;

export const ZERO_ONE = {
  states: ['p', 'q'],
  start: 'p',
  bottom: 'Z',
  moves: {
    'p,0,Z': ['p', '0Z'],
    'p,0,0': ['p', '00'],
    'p,1,0': ['q', ''],
    'q,1,0': ['q', ''],
  },
};

export const ZERO_TWO_ONES = {
  states: ['p', 'q'],
  start: 'p',
  bottom: 'Z',
  moves: {
    'p,0,Z': ['p', '00Z'],
    'p,0,0': ['p', '000'],
    'p,1,0': ['q', ''],
    'q,1,0': ['q', ''],
  },
};

export function blockCounts(w) {
  const m = /^(0*)(1*)$/.exec(w);
  return m ? [m[1].length, m[2].length] : null;
}

export function inZeroOne(w) {
  const c = blockCounts(w);
  return c !== null && c[0] === c[1];
}

export function inZeroOneTwo(w) {
  const m = /^(0*)(1*)(2*)$/.exec(w);
  return m !== null && m[1].length === m[2].length && m[2].length === m[3].length;
}

export function tmStep(f, { state, tape, head }) {
  const t = f[`${state},${tape[head]}`];
  if (!t) return null;
  const [next, write, dir] = t;
  let cells = tape.slice();
  cells[head] = write;
  let h = head + (dir === 'R' ? 1 : -1);
  if (h < 0) {
    cells = [BLANK, ...cells];
    h = 0;
  } else if (h >= cells.length) cells.push(BLANK);
  return { state: next, tape: cells, head: h };
}
