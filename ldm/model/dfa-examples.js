/**
 * The machines of lecture 44 `fsm` (deterministic finite automata), pure and checked at load time.
 * Built on automata.js (machine shape (S, Σ, f, s0, F)); tests in ldm/tests/dfa-examples.test.js.
 *
 *   count(x, c), verify(M, pred, n), check(M, pred, name, n)   brute-force agreement with a predicate
 *   PARITY, PARITY_X, PARITY_RUN, RUN_X, RUN_STATES             the parity checker and its two runs
 *   TABLE, TABLE_X, TABLE_RUN                                   a machine given only as a table (blanks)
 *   ENDS1, ENDS1_ROWS, NEAR_MISS                                the language beat: ends in 1, and a wrong guess
 *   TWO, TWO_X, TWO_RUN, TWO_ODD                                tracking two parities; same arrows, new F
 *   NUMERALS, NUMERALS_BAD, NUMERALS_BAD_RUN                    binary numerals without leading zeros (hell)
 *   ABM, AB_DESCS, AB_ANSWER                                    name the language (contains ab)
 *   TINY                                                        machines for ∅, {λ} and {a} over {a, b}
 *   modMachine(m), M3, M3_YES, M3_NO                            remainder machines for divisibility
 *   design(family, params), DESIGN_FAMILIES, designParams(rand) design problems with a model machine each
 */
import { dfa, runDFA, accepts, strings } from './automata.js';

export const count = (x, c) => [...x].filter((y) => y === c).length;

/** The first string of length ≤ n where M and pred disagree, or null. */
export const verify = (M, pred, n = 8) => strings(M.alphabet, n).find((x) => accepts(M, x) !== pred(x)) ?? null;

/** Throws unless M accepts exactly the strings with property pred (up to length n). */
export function check(M, pred, name, n = 8) {
  const bad = verify(M, pred, n);
  if (bad !== null) throw new Error(`dfa-examples: ${name} is wrong on "${bad}"`);
  return M;
}

const assert = (ok, msg) => {
  if (!ok) throw new Error(`dfa-examples: ${msg}`);
};

// ------------------------------------------------------------------ the parity checker (memory, five-tuple, runs)

export const evenOnes = (x) => count(x, '1') % 2 === 0;
export const PARITY = check(dfa(['e', 'o'], ['0', '1'], 'e', ['e'], { e: { 0: 'e', 1: 'o' }, o: { 0: 'o', 1: 'e' } }), evenOnes, 'parity');
export const PARITY_X = '110101';
export const PARITY_RUN = runDFA(PARITY, PARITY_X);
assert(count(PARITY_X, '1') === 4 && PARITY_RUN.at(-1) === 'e' && accepts(PARITY, PARITY_X), 'memory beat: four ones, ends in even, accepted');
assert(PARITY.delta.o['1'][0] === 'e', 'five-tuple beat: f(odd, 1) = even');

export const RUN_X = '1011';
export const RUN_STATES = runDFA(PARITY, RUN_X);
assert(RUN_STATES.join() === 'e,o,o,e,o' && !accepts(PARITY, RUN_X), 'runs beat: even, odd, odd, even, odd; rejected');
assert(accepts(PARITY, ''), 'runs beat: λ is accepted because the start state is accepting');

// ------------------------------------------------------------------ a machine given as a table (blanks-run)

export const TABLE = dfa(['p', 'q', 'r'], ['a', 'b'], 'p', ['q'], {
  p: { a: 'q', b: 'r' },
  q: { a: 'p', b: 'q' },
  r: { a: 'r', b: 'p' },
});
export const TABLE_X = 'bbab';
export const TABLE_RUN = runDFA(TABLE, TABLE_X);
assert(TABLE_RUN.join() === 'p,r,p,q,q' && accepts(TABLE, TABLE_X), 'blanks-run: p, r, p, q, q; accepted');

// ------------------------------------------------------------------ the recognized language (language)

export const endsIn1 = (x) => x.endsWith('1');
export const ENDS1 = check(dfa(['q0', 'q1'], ['0', '1'], 'q0', ['q1'], { q0: { 0: 'q0', 1: 'q1' }, q1: { 0: 'q0', 1: 'q1' } }), endsIn1, 'ends in 1');
/** All strings of length 0..3, one row per length, with the verdict. */
export const ENDS1_ROWS = [0, 1, 2, 3].map((n) => strings(ENDS1.alphabet, n).filter((x) => x.length === n).map((x) => ({ x, ok: accepts(ENDS1, x) })));
/** A plausible wrong description and the first string that refutes it. */
export const NEAR_MISS = { text: 'contains a 1', pred: (x) => x.includes('1') };
NEAR_MISS.witness = verify(ENDS1, NEAR_MISS.pred);
assert(NEAR_MISS.witness === '10' && !accepts(ENDS1, '10'), 'language beat: 10 contains a 1 but is rejected');

// ------------------------------------------------------------------ two parities (parity)

const flip = (p) => (p === 'e' ? 'o' : 'e');
const TWO_STATES = ['ee', 'eo', 'oe', 'oo'];
const TWO_TABLE = Object.fromEntries(TWO_STATES.map((s) => [s, { 0: flip(s[0]) + s[1], 1: s[0] + flip(s[1]) }]));
export const zerosEvenOnesOdd = (x) => count(x, '0') % 2 === 0 && count(x, '1') % 2 === 1;
export const TWO = check(dfa(TWO_STATES, ['0', '1'], 'ee', ['eo'], TWO_TABLE), zerosEvenOnesOdd, 'two parities');
export const TWO_ODD = check(dfa(TWO_STATES, ['0', '1'], 'ee', ['eo', 'oe'], TWO_TABLE), (x) => x.length % 2 === 1, 'odd length');
export const TWO_X = '01101';
export const TWO_RUN = runDFA(TWO, TWO_X);
assert(count(TWO_X, '0') === 2 && count(TWO_X, '1') === 3 && TWO_RUN.at(-1) === 'eo', 'parity beat: two zeros, three ones, ends in eo');

// ------------------------------------------------------------------ a trap state (hell)

export const numeral = (x) => x === '0' || x.startsWith('1');
export const NUMERALS = check(
  dfa(['s', 'z', 'n', 'hell'], ['0', '1'], 's', ['z', 'n'], {
    s: { 0: 'z', 1: 'n' },
    z: { 0: 'hell', 1: 'hell' },
    n: { 0: 'n', 1: 'n' },
    hell: { 0: 'hell', 1: 'hell' },
  }),
  numeral,
  'numerals',
);
export const NUMERALS_BAD = '010';
export const NUMERALS_BAD_RUN = runDFA(NUMERALS, NUMERALS_BAD);
assert(NUMERALS_BAD_RUN.join() === 's,z,hell,hell', 'hell beat: 010 goes s, z, hell, hell');
assert(['0', '1'].every((a) => NUMERALS.delta.hell[a][0] === 'hell') && !NUMERALS.finals.includes('hell'), 'hell never leaves and never accepts');

// ------------------------------------------------------------------ name the language (try-language)

export const ABM = dfa(['p', 'q', 'r'], ['a', 'b'], 'p', ['r'], { p: { a: 'q', b: 'p' }, q: { a: 'q', b: 'r' }, r: { a: 'r', b: 'r' } });
export const AB_DESCS = [
  { id: 'a', label: 'strings that start with $a$ and end with $b$', pred: (x) => x.startsWith('a') && x.endsWith('b') },
  { id: 'b', label: 'strings that contain $ab$ somewhere', pred: (x) => x.includes('ab') },
  { id: 'c', label: 'strings that end with $ab$', pred: (x) => x.endsWith('ab') },
  { id: 'd', label: 'strings with at least one $a$ and at least one $b$', pred: (x) => x.includes('a') && x.includes('b') },
].map((d) => ({ ...d, witness: verify(ABM, d.pred, 6) }));
export const AB_ANSWER = AB_DESCS.find((d) => d.witness === null).id;
assert(AB_DESCS.filter((d) => d.witness === null).length === 1, 'try-language: exactly one description is right');

// ------------------------------------------------------------------ ∅, {λ} and {a} (small-languages)

const AB = ['a', 'b'];
export const TINY = {
  empty: check(dfa(['q'], AB, 'q', [], { q: { a: 'q', b: 'q' } }), () => false, '∅'),
  lambda: check(dfa(['s0', 'hell'], AB, 's0', ['s0'], { s0: { a: 'hell', b: 'hell' }, hell: { a: 'hell', b: 'hell' } }), (x) => x === '', '{λ}'),
  a: check(
    dfa(['s0', 's1', 'hell'], AB, 's0', ['s1'], { s0: { a: 's1', b: 'hell' }, s1: { a: 'hell', b: 'hell' }, hell: { a: 'hell', b: 'hell' } }),
    (x) => x === 'a',
    '{a}',
  ),
};
for (const M of Object.values(TINY)) assert(accepts(M, '') === M.finals.includes(M.start), 'λ ∈ L(M) ⇔ s0 ∈ F');

// ------------------------------------------------------------------ remainder machines (design-mod3)

export function modMachine(m) {
  const S = Array.from({ length: m }, (_, r) => String(r));
  return dfa(S, ['0', '1'], '0', ['0'], Object.fromEntries(S.map((r) => [r, { 0: String((2 * r) % m), 1: String((2 * r + 1) % m) }])));
}
export const M3 = check(modMachine(3), (x) => parseInt(x || '0', 2) % 3 === 0, 'mod 3');
export const M3_YES = '1001';
export const M3_NO = '1110';
/** The numbers the prefixes of x stand for. */
export const prefixValues = (x) => [...x].map((_, i) => parseInt(x.slice(0, i + 1), 2));
assert(prefixValues(M3_YES).join() === '1,2,4,9' && runDFA(M3, M3_YES).at(-1) === '0', 'mod 3: 1001 is nine, ends in 0');
assert(parseInt(M3_NO, 2) === 14 && runDFA(M3, M3_NO).at(-1) === '2', 'mod 3: 1110 is fourteen, ends in 2');

// ------------------------------------------------------------------ design problems (wo-design)

const other = (c) => (c === 'a' ? 'b' : 'a');
const qs = (n) => Array.from({ length: n }, (_, i) => `q_${i}`);
/** For a pattern p: the longest prefix of p that the input so far ends with, after reading c in state k. */
const matchNext = (p) => (k, c) => {
  const s = p.slice(0, k) + c;
  for (let j = Math.min(p.length, s.length); j > 0; j--) if (s.endsWith(p.slice(0, j))) return j;
  return 0;
};

const FAMILIES = {
  follow: ({ x }) => {
    const y = other(x);
    return {
      text: `every $${x}$ is immediately followed by $${y}$`,
      pred: (w) => [...w].every((c, i) => c !== x || w[i + 1] === y),
      states: ['q_0', 'q_1', 'hell'],
      table: { q_0: { [x]: 'q_1', [y]: 'q_0' }, q_1: { [x]: 'hell', [y]: 'q_0' }, hell: { a: 'hell', b: 'hell' } },
      finals: ['q_0'],
      meaning: [`no $${x}$ is waiting for its $${y}$`, `the last symbol was an $${x}$ still waiting for a $${y}$`, `some $${x}$ was not followed by $${y}$: the trap`],
    };
  },
  atLeast: ({ c, k }) => {
    const S = qs(k + 1);
    return {
      text: `the string contains at least $${k}$ copies of $${c}$`,
      pred: (w) => count(w, c) >= k,
      states: S,
      table: Object.fromEntries(S.map((q, i) => [q, { [c]: S[Math.min(k, i + 1)], [other(c)]: q }])),
      finals: [S[k]],
      meaning: S.map((_, i) => (i < k ? `exactly $${i}$ copies of $${c}$ so far` : `at least $${k}$ copies of $${c}$ so far`)),
    };
  },
  modCount: ({ c, m, r }) => {
    const S = qs(m);
    return {
      text: `the number of $${c}$'s leaves remainder $${r}$ when divided by $${m}$`,
      pred: (w) => count(w, c) % m === r,
      states: S,
      table: Object.fromEntries(S.map((q, i) => [q, { [c]: S[(i + 1) % m], [other(c)]: q }])),
      finals: [S[r]],
      meaning: S.map((_, i) => `the number of $${c}$'s so far leaves remainder $${i}$ mod $${m}$`),
    };
  },
  suffix: ({ p }) => {
    const S = qs(3);
    const nx = matchNext(p);
    return {
      text: `the string ends with $${p}$`,
      pred: (w) => w.endsWith(p),
      states: S,
      table: Object.fromEntries(S.map((q, k) => [q, Object.fromEntries(AB.map((c) => [c, S[nx(k, c)]]))])),
      finals: [S[2]],
      meaning: [`the input so far does not end with $${p[0]}$ or $${p}$`, `the input so far ends with $${p[0]}$ but not with $${p}$`, `the input so far ends with $${p}$`],
    };
  },
  avoid: ({ p }) => {
    const nx = matchNext(p);
    const S = ['q_0', 'q_1', 'hell'];
    return {
      text: `the string never contains $${p}$ as two consecutive symbols`,
      pred: (w) => !w.includes(p),
      states: S,
      table: Object.fromEntries(S.map((q, k) => [q, Object.fromEntries(AB.map((c) => [c, k === 2 ? q : S[nx(k, c)]]))])),
      finals: ['q_0', 'q_1'],
      meaning: [`no $${p}$ yet, and the input does not end with $${p[0]}$`, `no $${p}$ yet, and the input ends with $${p[0]}$`, `$${p}$ has appeared: the trap`],
    };
  },
  exactly: ({ w }) => {
    const S = [...qs(w.length + 1), 'hell'];
    const table = Object.fromEntries(S.map((q) => [q, { a: 'hell', b: 'hell' }]));
    for (let i = 0; i < w.length; i++) table[S[i]][w[i]] = S[i + 1];
    return {
      text: w === '' ? 'the string is empty, so the language is $\\{\\lambda\\}$' : `the string is exactly $${w}$, so the language is $\\{${w}\\}$`,
      pred: (x) => x === w,
      states: S,
      table,
      finals: [S[w.length]],
      meaning: [
        ...S.slice(0, -1).map((_, i) => (i === 0 ? 'nothing read yet' : `read $${w.slice(0, i)}$ so far`) + (i === w.length ? ', the whole word' : '')),
        'anything else: the trap',
      ],
    };
  },
};
export const DESIGN_FAMILIES = Object.keys(FAMILIES);

/** A design problem: the property, its model machine (checked by brute force), state meanings and test strings. */
export function design(family, params) {
  const d = FAMILIES[family](params);
  const M = check(dfa(d.states, AB, d.states[0], d.finals, d.table), d.pred, `${family} design`);
  const pool = strings(AB, 4);
  const yes = pool.filter((x) => d.pred(x)).slice(-2);
  const no = pool.filter((x) => !d.pred(x)).slice(-2);
  return { family, text: d.text, pred: d.pred, M, meaning: d.meaning, tests: [...yes, ...no], nullable: d.pred('') };
}

/** Random parameters for design(): { family, params }. rand has int(a, b) and pick(xs). */
export function designParams(rand) {
  const family = rand.pick(DESIGN_FAMILIES);
  const m = rand.int(3, 4);
  return {
    family,
    params: { x: rand.pick(AB), c: rand.pick(AB), k: rand.int(2, 4), m, r: rand.int(0, m - 1), p: rand.pick(AB) + rand.pick(AB), w: rand.pick(['', 'a', 'b', 'ab', 'ba', 'aa', 'bb']) },
  };
}
