/**
 * Distinguishable strings and smallest DFAs (pure, no DOM). Used by ldm/lectures/distinguishable.js;
 * tests in ldm/tests/distinguish.test.js. Builds on automata.js (machine shape) and regex.js.
 *
 * A language is given as a predicate pred(x) → bool on strings over an alphabet (list of one-character symbols).
 *
 *   residual(pred, alphabet, x, n)                 L/x cut to length ≤ n: the z with xz ∈ L, shortest first
 *   distinguishingSuffix(pred, alphabet, x, y, n)  shortest z (≤ n) putting exactly one of xz, yz in L, or null
 *   suffixTable(pred, alphabet, xs, n)             table[i][j] = distinguishingSuffix(xs[i], xs[j])
 *   pairwiseDistinguishable(pred, alphabet, maxLen, n)
 *                                                  greedy shortest-first set of strings (length ≤ maxLen), each
 *                                                  distinguishable from all earlier ones
 *   minimalFromPredicate(pred, alphabet, n)        smallest DFA, states named q0, q1, … in order of their shortest
 *                                                  access string; { dfa, access } (classes decided by L/x up to n)
 *   subsetDFA(N)                                   reachable subset construction; { dfa, sets } (state name → NFA set)
 *   minimize(M)                                    Moore partition refinement on the reachable part of a DFA;
 *                                                  { dfa, blocks, rounds } (rounds[k] = the k-equivalence classes)
 *   allDFAs(k, alphabet)                           every DFA with states 0 … k-1 and start 0 (generator)
 *   consistentDFA(k, alphabet, samples)            first k-state DFA agreeing with samples [[x, inL]], or null
 *   noDFAWith(pred, alphabet, k, n)                no k-state DFA agrees with L on all strings ≤ n (a DFA with fewer
 *                                                  states pads to k, so this also rules out every smaller one)
 *
 * Lecture data (each claim the narration makes is asserted below):
 *   ENDS_AB, END     strings over {a, b} that end in ab, and its 3-state DFA
 *   HAS11, NFA11, RE11, SUB11, MIN11   the worked problem: contains 11, its NFA, expression, subset DFA, merge
 *   MOD3            the number of 1s is a multiple of 3 (blanks)
 *   HAS010          contains 010 (try)
 *   NTH(n)          the n-th symbol from the end is 1
 *   EQ01            0^k 1^k
 *   FAMILIES        workout languages: { text, pred, alphabet }
 */
import { machine, dfa, strings, accepts, runDFA, reachableStates } from './automata.js';
import { parse, matches, tex as reTex } from './regex.js';

// ---------------------------------------------------------------- residuals and suffixes

export const residual = (pred, alphabet, x, n) => strings(alphabet, n).filter((z) => pred(x + z));

export function distinguishingSuffix(pred, alphabet, x, y, n) {
  for (const z of strings(alphabet, n)) if (pred(x + z) !== pred(y + z)) return z;
  return null;
}

export const suffixTable = (pred, alphabet, xs, n) => xs.map((x) => xs.map((y) => distinguishingSuffix(pred, alphabet, x, y, n)));

export function pairwiseDistinguishable(pred, alphabet, maxLen, n) {
  const out = [];
  for (const x of strings(alphabet, maxLen)) if (out.every((y) => distinguishingSuffix(pred, alphabet, x, y, n) !== null)) out.push(x);
  return out;
}

/** BFS over strings shortest first; a new state for every residual (up to n) not seen before. */
export function minimalFromPredicate(pred, alphabet, n = 6, cap = 64) {
  const tests = strings(alphabet, n);
  const sig = (x) => tests.map((z) => (pred(x + z) ? '1' : '0')).join('');
  const ids = new Map();
  const access = [];
  const table = {};
  const id = (x) => {
    const k = sig(x);
    if (!ids.has(k)) {
      if (access.length >= cap) throw new Error('distinguish: too many residuals');
      ids.set(k, `q${access.length}`);
      access.push(x);
    }
    return ids.get(k);
  };
  id('');
  for (let i = 0; i < access.length; i++) {
    const x = access[i];
    table[`q${i}`] = Object.fromEntries(alphabet.map((a) => [a, id(x + a)]));
  }
  const states = access.map((_, i) => `q${i}`);
  const finals = states.filter((_, i) => pred(access[i]));
  return { dfa: dfa(states, alphabet, 'q0', finals, table), access };
}

// ---------------------------------------------------------------- constructions

const setName = (set) => `{${set.join(',')}}`;

export function subsetDFA(N) {
  const sets = {};
  const table = {};
  const order = (set) => [...new Set(set)].sort((p, q) => N.states.indexOf(p) - N.states.indexOf(q));
  const start = order([N.start]);
  const todo = [start];
  sets[setName(start)] = start;
  while (todo.length) {
    const t = todo.shift();
    const row = (table[setName(t)] = {});
    for (const a of N.alphabet) {
      const u = order(t.flatMap((s) => N.delta[s][a]));
      const k = setName(u);
      if (!(k in sets)) (sets[k] = u, todo.push(u));
      row[a] = k;
    }
  }
  const states = Object.keys(sets);
  const finals = states.filter((k) => sets[k].some((s) => N.finals.includes(s)));
  return { dfa: dfa(states, N.alphabet, setName(start), finals, table), sets };
}

export function minimize(M) {
  const S = reachableStates(M);
  const f = (s, a) => M.delta[s][a][0];
  let blockOf = new Map(S.map((s) => [s, M.finals.includes(s) ? 0 : 1]));
  const partition = (map) => {
    const groups = new Map();
    for (const s of S) {
      const k = map.get(s);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(s);
    }
    return [...groups.values()];
  };
  const rounds = [partition(blockOf)];
  for (;;) {
    const keys = new Map(S.map((s) => [s, [blockOf.get(s), ...M.alphabet.map((a) => blockOf.get(f(s, a)))].join('|')]));
    const renum = new Map();
    const next = new Map(S.map((s) => [s, renum.has(keys.get(s)) ? renum.get(keys.get(s)) : (renum.set(keys.get(s), renum.size), renum.size - 1)]));
    const p = partition(next);
    blockOf = next;
    if (p.length === rounds.at(-1).length) break;
    rounds.push(p);
  }
  const blocks = rounds.at(-1);
  const rep = (s) => blocks.find((b) => b.includes(s))[0];
  const states = blocks.map((b) => b[0]);
  const table = Object.fromEntries(states.map((s) => [s, Object.fromEntries(M.alphabet.map((a) => [a, rep(f(s, a))]))]));
  const finals = states.filter((s) => M.finals.includes(s));
  return { dfa: dfa(states, M.alphabet, rep(M.start), finals, table), blocks, rounds };
}

// ---------------------------------------------------------------- brute force over small DFAs

export function* allDFAs(k, alphabet) {
  const m = alphabet.length;
  const cells = k * m;
  const total = k ** cells;
  for (let code = 0; code < total; code++) {
    const next = [];
    let c = code;
    for (let i = 0; i < cells; i++) (next.push(c % k), (c = Math.floor(c / k)));
    for (let fin = 0; fin < 2 ** k; fin++) yield { next, fin, k, alphabet };
  }
}

const runSmall = (D, x) => {
  let s = 0;
  for (const a of x) s = D.next[s * D.alphabet.length + D.alphabet.indexOf(a)];
  return ((D.fin >> s) & 1) === 1;
};

/** The small DFA as a machine in automata.js shape, states s0 … s(k-1). */
const asMachine = (D) => {
  const states = Array.from({ length: D.k }, (_, i) => `s${i}`);
  const table = Object.fromEntries(states.map((s, i) => [s, Object.fromEntries(D.alphabet.map((a, j) => [a, `s${D.next[i * D.alphabet.length + j]}`]))]));
  return dfa(states, D.alphabet, 's0', states.filter((_, i) => (D.fin >> i) & 1), table);
};

export function consistentDFA(k, alphabet, samples) {
  for (const D of allDFAs(k, alphabet)) if (samples.every(([x, ok]) => runSmall(D, x) === ok)) return asMachine(D);
  return null;
}

export const noDFAWith = (pred, alphabet, k, n = 8) => consistentDFA(k, alphabet, strings(alphabet, n).map((x) => [x, pred(x)])) === null;

// ---------------------------------------------------------------- lecture data

const check = (cond, msg) => {
  if (!cond) throw new Error(`distinguish: ${msg}`);
};
const agrees = (M, pred, n = 8) => strings(M.alphabet, n).every((x) => accepts(M, x) === pred(x));

const AB = ['a', 'b'];
const BIN = ['0', '1'];

// same-state, residual, distinguish, lower-bound: strings over {a, b} that end in ab
export const ENDS_AB = (x) => x.endsWith('ab');
export const END = dfa(['q0', 'q1', 'q2'], AB, 'q0', ['q2'], {
  q0: { a: 'q1', b: 'q0' },
  q1: { a: 'q1', b: 'q2' },
  q2: { a: 'q1', b: 'q0' },
});
check(agrees(END, ENDS_AB), 'END recognizes "ends in ab"');
export const SAME_X = 'ba';
export const SAME_Y = 'aaa';
export const SAME_RUNS = [SAME_X, SAME_Y].map((x) => runDFA(END, x));
check(SAME_RUNS[0].at(-1) === SAME_RUNS[1].at(-1), 'ba and aaa share a state');
check(distinguishingSuffix(ENDS_AB, AB, SAME_X, SAME_Y, 6) === null, 'ba and aaa are not distinguishable');
export const SAME_Z = ['b', 'ba', 'abb'].map((z) => ({ z, ok: ENDS_AB(SAME_X + z) }));
check(SAME_Z.every(({ z, ok }) => ENDS_AB(SAME_Y + z) === ok), 'shared state, shared verdicts');
export const RES_XS = ['', 'a', 'b', 'ab'];
export const RES_N = 3;
export const RES = RES_XS.map((x) => residual(ENDS_AB, AB, x, RES_N));
check(RES[0].join() === RES[2].join() && RES[0].join() !== RES[1].join(), 'L/λ = L/b ≠ L/a');
check(distinguishingSuffix(ENDS_AB, AB, 'a', 'b', 4) === 'b', 'b separates a from b');
check(runDFA(END, 'b').at(-1) === 'q0' && runDFA(END, 'a').at(-1) === 'q1', 'b stays home, a moves');
export const LB_XS = ['', 'a', 'ab'];
export const LB_TABLE = suffixTable(ENDS_AB, AB, LB_XS, 4);
check(LB_TABLE.every((row, i) => row.every((z, j) => (z === null) === (i === j))), 'λ, a, ab are pairwise distinguishable');
check(pairwiseDistinguishable(ENDS_AB, AB, 4, 5).length === 3, 'no fourth distinguishable string');
check(minimize(END).dfa.states.length === 3, 'END is already minimal');
check(noDFAWith(ENDS_AB, AB, 2), 'no 2-state DFA ends in ab');

// try-suffix: contains 010
export const HAS010 = (x) => x.includes('010');
export const TRY_X = '01';
export const TRY_Y = '10';
export const TRY_ZS = ['', '0', '1', '10'];
export const TRY_OK = TRY_ZS.map((z) => HAS010(TRY_X + z) !== HAS010(TRY_Y + z));
check(TRY_OK.filter(Boolean).length === 2, 'two of the four suffixes work');

// blow-up: the n-th symbol from the end is 1
export const NTH = (n) => (x) => x.length >= n && x.at(-n) === '1';
export const NTH_N = 3;
export const NTH_STRS = strings(BIN, NTH_N).filter((x) => x.length === NTH_N);
/** For x ≠ y of length n differing first at position i (1-based): the suffix 0^(i-1). */
export const nthSuffix = (x, y) => '0'.repeat([...x].findIndex((c, i) => c !== y[i]));
export const NTH_X = '101';
export const NTH_Y = '111';
export const NTH_Z = nthSuffix(NTH_X, NTH_Y);
check(NTH_STRS.every((x) => NTH_STRS.every((y) => x === y || NTH(NTH_N)(x + nthSuffix(x, y)) !== NTH(NTH_N)(y + nthSuffix(x, y)))), '0^(i-1) separates any two n-bit strings');
check(minimalFromPredicate(NTH(NTH_N), BIN).dfa.states.length === 2 ** NTH_N, 'the smallest DFA has 2^n states');

// not-regular: 0^k 1^k
export const EQ01 = (x) => {
  const m = /^(0*)(1*)$/.exec(x);
  return m !== null && m[1].length === m[2].length;
};
export const EQ_K = 4;
export const EQ_XS = Array.from({ length: EQ_K }, (_, i) => '0'.repeat(i));
export const EQ_TABLE = suffixTable(EQ01, BIN, EQ_XS, 6);
check(EQ_TABLE.every((row, i) => row.every((z, j) => (i === j ? z === null : z === '1'.repeat(Math.min(i, j))))), '0^i vs 0^j: shortest suffix 1^min(i,j)');
export const PAL = (x) => x === [...x].reverse().join('');
check([0, 1, 2, 3].every((i) => [0, 1, 2, 3].every((j) => i === j || PAL(`${'0'.repeat(i)}1${'0'.repeat(i)}`) !== PAL(`${'0'.repeat(j)}1${'0'.repeat(i)}`))), '0^i 1 vs 0^j 1 by 0^i');

// worked problem: contains 11
export const HAS11 = (x) => x.includes('11');
export const NFA11 = machine({
  states: ['p', 'q', 'r'],
  alphabet: BIN,
  start: 'p',
  finals: ['r'],
  delta: { p: { 0: 'p', 1: ['p', 'q'] }, q: { 1: 'r' }, r: { 0: 'r', 1: 'r' } },
});
check(agrees(NFA11, HAS11), 'NFA11 recognizes "contains 11"');
export const RE11 = parse('(0∪1)*11(0∪1)*');
export const RE11_TEX = reTex(RE11);
check(strings(BIN, 8).every((x) => matches(RE11, x) === HAS11(x)), 'the expression matches "contains 11"');
export const NFA11_X = '0110';
export const SUB11 = subsetDFA(NFA11);
check(SUB11.dfa.states.length === 4 && agrees(SUB11.dfa, HAS11), 'four reachable subsets');
export const MIN11 = minimize(SUB11.dfa);
check(MIN11.dfa.states.length === 3 && agrees(MIN11.dfa, HAS11), 'the merge leaves three states');
check(MIN11.rounds.length === 2 && MIN11.rounds[0].length === 2 && MIN11.rounds[1].length === 3, 'refinement: 2 classes, then 3, then stable');
export const MERGED = MIN11.blocks.find((b) => b.length > 1);
check(MERGED.length === 2 && MERGED.every((s) => SUB11.dfa.finals.includes(s)), 'the merged pair is the two final subsets');
// minimality: one state fails on λ and 11; two states are forced
export const PROOF11 = [['', false], ['0', false], ['1', false], ['11', true]];
check(PROOF11.every(([x, ok]) => HAS11(x) === ok), 'the proof samples are labelled right');
check(consistentDFA(1, BIN, [PROOF11[0], PROOF11[3]]) === null, 'λ and 11 rule out one state');
check(consistentDFA(2, BIN, PROOF11) === null, 'λ, 0, 1, 11 rule out two states');
check(noDFAWith(HAS11, BIN, 2), 'no 2-state DFA contains 11');
export const DIST11 = ['', '1', '11'];
check(suffixTable(HAS11, BIN, DIST11, 3).every((row, i) => row.every((z, j) => (z === null) === (i === j))), 'λ, 1, 11 pairwise distinguishable');

// blanks: the number of 1s is a multiple of 3
export const MOD3 = (x) => [...x].filter((c) => c === '1').length % 3 === 0;
export const MOD3_PROOF = [['', true], ['1', false], ['11', false], ['111', true]];
check(MOD3_PROOF.every(([x, ok]) => MOD3(x) === ok), 'mod-3 samples');
check(consistentDFA(2, BIN, MOD3_PROOF) === null, 'λ, 1, 11, 111 rule out two states');
check(minimalFromPredicate(MOD3, BIN).dfa.states.length === 3, 'three states suffice');

// workout families
export const FAMILIES = {
  ends: (p) => ({ text: `end in $\\mathtt{${p}}$`, pred: (x) => x.endsWith(p), alphabet: AB }),
  contains: (p) => ({ text: `contain $\\mathtt{${p}}$ somewhere`, pred: (x) => x.includes(p), alphabet: AB }),
  starts: (p) => ({ text: `start with $\\mathtt{${p}}$`, pred: (x) => x.startsWith(p), alphabet: AB }),
  count: (m, c) => ({ text: `contain a number of $\\mathtt{${c}}$'s that is a multiple of $${m}$`, pred: (x) => [...x].filter((d) => d === c).length % m === 0, alphabet: AB }),
  length: (m) => ({ text: `have length a multiple of $${m}$`, pred: (x) => x.length % m === 0, alphabet: AB }),
  nth: (n) => ({ text: `have $\\mathtt{1}$ as the ${n === 2 ? 'second' : 'third'} symbol from the end`, pred: NTH(n), alphabet: BIN }),
};
