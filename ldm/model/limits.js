/**
 * What finite automata cannot do (pure, no DOM): the repeated-state argument on concrete machines.
 * Used by ldm/lectures/dfa-limits.js; tests in ldm/tests/limits.test.js. Builds on automata.js.
 *
 *   firstRepeat(run)                 [i, j], i < j, s^(i) = s^(j) with j as small as possible, or null
 *   pumpLoop(M, x)                   the loop in the run on x: { run, i, j, t, loop, longer, shorter }
 *   prefixRepeat(M, a, n)            [i, j]: the first pair of prefixes a^i, a^j (j ≤ n) that end in the same state
 *   chainMachine(c)                  the (c + 2)-state DFA over {1} for {1^c}: chain q0 … qc and a hell state h
 *   unaryTable(M)                    { next: [k], finals: [bool] } for a DFA over {1} (states by index, start 0)
 *   unaryRun(next, k)                states (indices) after 1^0, 1^1, …, 1^k
 *   allUnary(n)                      every DFA over {1} with states 0 … n−1 and start 0, as { next, finals }
 *   forcedLonger(n, c)               brute force over allUnary(n): how many accept 1^c, and the lengths m > c
 *                                    each of them is forced to accept (smallest one per machine)
 *   exactCount(n, c)                 how many n-state DFAs over {1} accept exactly {1^c}
 *   unaryMachine(next, finals)       a { next, finals } table as an automata.js machine with states s0 …
 *   NONREG                           languages over two symbols proved non-regular by inserting a loop
 *   checkNonreg(L, N)                for every 0 ≤ i < j ≤ N: base(N) ∈ L and the pumped string ∉ L
 */
import { dfa, runDFA, accepts, strings } from './automata.js';

export function firstRepeat(run) {
  const seen = new Map();
  for (let j = 0; j < run.length; j++) {
    if (seen.has(run[j])) return [seen.get(run[j]), j];
    seen.set(run[j], j);
  }
  return null;
}

/** The first loop in the run on x. Going round it once more gives `longer`, skipping it gives `shorter`. */
export function pumpLoop(M, x) {
  const run = runDFA(M, x);
  const rep = firstRepeat(run);
  if (!rep) return null;
  const [i, j] = rep;
  const longer = x.slice(0, j) + x.slice(i);
  const shorter = x.slice(0, i) + x.slice(j);
  const out = { run, i, j, t: j - i, loop: x.slice(i, j), longer, shorter };
  if (runDFA(M, longer).at(-1) !== run.at(-1) || runDFA(M, shorter).at(-1) !== run.at(-1))
    throw new Error('limits: a loop changed the final state');
  return out;
}

export function prefixRepeat(M, a, n) {
  return firstRepeat(Array.from({ length: n + 1 }, (_, k) => runDFA(M, a.repeat(k)).at(-1)));
}

export function chainMachine(c) {
  const states = [...Array.from({ length: c + 1 }, (_, k) => `q${k}`), 'h'];
  const table = Object.fromEntries(states.map((s, k) => [s, { 1: k < c ? states[k + 1] : 'h' }]));
  return dfa(states, ['1'], 'q0', [`q${c}`], table);
}

export function unaryTable(M) {
  if (M.alphabet.length !== 1) throw new Error('limits: unaryTable needs a one-symbol alphabet');
  const [a] = M.alphabet;
  const order = [M.start, ...M.states.filter((s) => s !== M.start)];
  return { next: order.map((s) => order.indexOf(M.delta[s][a][0])), finals: order.map((s) => M.finals.includes(s)) };
}

export function unaryRun(next, k) {
  const out = [0];
  for (let m = 0; m < k; m++) out.push(next[out.at(-1)]);
  return out;
}

export function* allUnary(n) {
  const next = new Array(n).fill(0);
  for (;;) {
    for (let mask = 0; mask < 1 << n; mask++) yield { next: [...next], finals: next.map((_, k) => Boolean(mask & (1 << k))) };
    let k = 0;
    while (k < n && next[k] === n - 1) next[k++] = 0;
    if (k === n) return;
    next[k]++;
  }
}

/** Accepted lengths ≤ horizon. For an n-state unary DFA, horizon c + 2n decides everything about lengths > c. */
const acceptedLengths = ({ next, finals }, horizon) => unaryRun(next, horizon).map((s, k) => (finals[s] ? k : -1)).filter((k) => k >= 0);

export function forcedLonger(n, c) {
  let total = 0;
  const firsts = [];
  for (const m of allUnary(n)) {
    total++;
    const ls = acceptedLengths(m, c + 2 * n);
    if (!ls.includes(c)) continue;
    firsts.push(ls.find((k) => k > c) ?? null);
  }
  return { total, accepting: firsts.length, firsts, all: firsts.every((k) => k !== null), max: Math.max(...firsts.filter((k) => k !== null)), min: Math.min(...firsts.filter((k) => k !== null)) };
}

export function exactCount(n, c) {
  let count = 0;
  for (const m of allUnary(n)) {
    const ls = acceptedLengths(m, c + 2 * n);
    if (ls.length === 1 && ls[0] === c) count++;
  }
  return count;
}

export function unaryMachine(next, finals) {
  const st = next.map((_, k) => `s${k}`);
  return dfa(st, ['1'], 's0', st.filter((_, k) => finals[k]), Object.fromEntries(st.map((s, k) => [s, { 1: st[next[k]] }])));
}

// ---------------------------------------------------------------- the machines the lecture draws

/** run-repeat: a 3-state machine that accepts 1111 (and, through its loop, 11 and 111111 too). */
export const SUSPECT = dfa(['p', 'q', 'r'], ['1'], 'p', ['r'], { p: { 1: 'q' }, q: { 1: 'r' }, r: { 1: 'q' } });
export const SUSPECT_X = '1111';
export const SUSPECT_PUMP = pumpLoop(SUSPECT, SUSPECT_X);
if (!accepts(SUSPECT, SUSPECT_X) || !accepts(SUSPECT, SUSPECT_PUMP.longer) || SUSPECT_PUMP.run.length !== SUSPECT.states.length + 2)
  throw new Error('limits: SUSPECT story is wrong');

/** result-a: every 3-state machine over {1} that accepts 111 accepts a longer string (and 1^4, 1^5 or 1^6 at that). */
export const BRUTE_C = 3;
export const BRUTE = forcedLonger(3, BRUTE_C);
if (!BRUTE.all || BRUTE.min !== BRUTE_C + 1 || BRUTE.max > 2 * BRUTE_C) throw new Error('limits: brute force disagrees with the loop argument');

/** chain: c = 4, six states; c + 1 states are not enough (checked for c = 3 by brute force). */
export const CHAIN_C = 4;
export const CHAIN = chainMachine(CHAIN_C);
if (strings(['1'], 12).some((x) => accepts(CHAIN, x) !== (x.length === CHAIN_C))) throw new Error('limits: chain machine is wrong');
export const EXACT3 = [1, 2, 3, 4, 5].map((n) => exactCount(n, 3));
if (EXACT3.slice(0, 4).some((k) => k !== 0) || EXACT3[4] < 1) throw new Error('limits: c + 2 is not the exact minimum for c = 3');

/** counting-attempt: a machine that counts zeros only up to 2 (arrows not drawn go to hell h). */
export const ZC = dfa(['z0', 'z1', 'z2', 'b', 'a', 'h'], ['0', '1'], 'z0', ['z0', 'a'], {
  z0: { 0: 'z1', 1: 'h' },
  z1: { 0: 'z2', 1: 'a' },
  z2: { 0: 'z2', 1: 'b' },
  b: { 0: 'h', 1: 'a' },
  a: { 0: 'h', 1: 'h' },
  h: { 0: 'h', 1: 'h' },
});
export const ZC_REP = prefixRepeat(ZC, '0', 3); // [2, 3]: 00 and 000 share z2
export const ZC_GOOD = '0011';
export const ZC_BAD = '0'.repeat(ZC_REP[1]) + '1'.repeat(ZC_REP[0]);
export const inZeroOne = (x) => /^0*1*$/.test(x) && x.replace(/1/g, '').length === x.replace(/0/g, '').length;
if (!(ZC_REP[0] === 2 && ZC_REP[1] === 3 && accepts(ZC, ZC_GOOD) && inZeroOne(ZC_GOOD) && accepts(ZC, ZC_BAD) && !inZeroOne(ZC_BAD)))
  throw new Error('limits: counting attempt story is wrong');
/** ZC agrees with {0^n 1^n} on λ, 01 and 0011, and first goes wrong on 00011. */
export const ZC_FIRST_WRONG = strings(['0', '1'], 6).find((x) => accepts(ZC, x) !== inZeroOne(x));
if (ZC_FIRST_WRONG !== ZC_BAD) throw new Error('limits: ZC goes wrong earlier than claimed');

/** trap: 0*1* has loops and is regular; pumping its strings stays inside the language. */
export const STAR = dfa(['A', 'B', 'h'], ['0', '1'], 'A', ['A', 'B'], { A: { 0: 'A', 1: 'B' }, B: { 0: 'h', 1: 'B' }, h: { 0: 'h', 1: 'h' } });
if (strings(['0', '1'], 8).some((x) => accepts(STAR, x) !== /^0*1*$/.test(x))) throw new Error('limits: 0*1* machine is wrong');

// ---------------------------------------------------------------- non-regular languages (loop on the first block)

const count = (x, c) => [...x].filter((y) => y === c).length;
const shape = (x, a, b) => new RegExp(`^${a}*${b}*$`).test(x);
/** base(N): a string in L that starts with at least N copies of `a`; pumped(N, t): the same with t more. */
export const NONREG = [
  { id: 'abb', a: 'a', b: 'b', tex: '\\{a^n b^{2n} : n \\ge 0\\}', in: (x) => shape(x, 'a', 'b') && count(x, 'b') === 2 * count(x, 'a'),
    base: (N) => 'a'.repeat(N) + 'b'.repeat(2 * N), baseTex: 'a^N b^{2N}', pumpTex: 'a^{N+t} b^{2N}', why: 'it has $N + t$ copies of $a$ but $2N \\ne 2(N + t)$ copies of $b$' },
  { id: 'abbb', a: 'a', b: 'b', tex: '\\{a^n b^{3n} : n \\ge 0\\}', in: (x) => shape(x, 'a', 'b') && count(x, 'b') === 3 * count(x, 'a'),
    base: (N) => 'a'.repeat(N) + 'b'.repeat(3 * N), baseTex: 'a^N b^{3N}', pumpTex: 'a^{N+t} b^{3N}', why: 'it has $N + t$ copies of $a$ but $3N \\ne 3(N + t)$ copies of $b$' },
  { id: 'aab', a: 'a', b: 'b', tex: '\\{a^{2n} b^{n} : n \\ge 0\\}', in: (x) => shape(x, 'a', 'b') && count(x, 'a') === 2 * count(x, 'b'),
    base: (N) => 'a'.repeat(2 * N) + 'b'.repeat(N), baseTex: 'a^{2N} b^{N}', pumpTex: 'a^{2N+t} b^{N}', why: 'it has $N$ copies of $b$ but $2N + t \\ne 2N$ copies of $a$' },
  { id: 'le', a: '0', b: '1', tex: '\\{0^n 1^m : n \\le m\\}', in: (x) => shape(x, '0', '1') && count(x, '0') <= count(x, '1'),
    base: (N) => '0'.repeat(N) + '1'.repeat(N), baseTex: '0^N 1^N', pumpTex: '0^{N+t} 1^N', why: 'it has $N + t > N$ zeros but only $N$ ones' },
  { id: 'lt', a: '0', b: '1', tex: '\\{0^n 1^m : n < m\\}', in: (x) => shape(x, '0', '1') && count(x, '0') < count(x, '1'),
    base: (N) => '0'.repeat(N) + '1'.repeat(N + 1), baseTex: '0^N 1^{N+1}', pumpTex: '0^{N+t} 1^{N+1}', why: 'it has $N + t \\ge N + 1$ zeros, not fewer than its $N + 1$ ones' },
  { id: 'pal', a: '0', b: '1', tex: '\\{0^n 1 0^n : n \\ge 0\\}', in: (x) => /^0*10*$/.test(x) && x.indexOf('1') === x.length - 1 - x.indexOf('1'),
    base: (N) => '0'.repeat(N) + '1' + '0'.repeat(N), baseTex: '0^N 1 0^N', pumpTex: '0^{N+t} 1 0^N', why: 'it has $N + t$ zeros before the $1$ and only $N$ after it' },
];

/** Every pair 0 ≤ i < j ≤ N of shared prefixes yields a pumped string outside L, while base(N) is in L. */
export function checkNonreg(L, N) {
  const x = L.base(N);
  if (!L.in(x) || !x.startsWith(L.a.repeat(N))) return false;
  for (let j = 1; j <= N; j++) for (let i = 0; i < j; i++) if (L.in(L.a.repeat(j - i) + x)) return false;
  return true;
}
for (const L of NONREG) for (let N = 1; N <= 7; N++) if (!checkNonreg(L, N)) throw new Error(`limits: ${L.id} fails at N = ${N}`);
const ZO = { a: '0', in: inZeroOne, base: (N) => '0'.repeat(N) + '1'.repeat(N) };
for (let N = 1; N <= 8; N++) if (!checkNonreg(ZO, N)) throw new Error('limits: 0^n 1^n argument fails');
export const ZERO_ONE = ZO;

/** wo-loop: a unary machine (next table) made to accept 1^c (n ≤ c states); the first loop and the longer string. */
export function unaryLoopCase(next, c) {
  const n = next.length;
  if (c < n) throw new Error('limits: unaryLoopCase needs c ≥ the number of states');
  const run = unaryRun(next, c);
  const finals = next.map((_, k) => k === run[c]);
  const M = unaryMachine(next, finals);
  const p = pumpLoop(M, '1'.repeat(c));
  if (!accepts(M, p.longer) || p.longer.length !== c + p.t) throw new Error('limits: unaryLoopCase longer string not accepted');
  return { M, run: p.run, i: p.i, j: p.j, t: p.t, final: run[c], longer: c + p.t };
}

/** How many n-state DFAs over {1} accept exactly the strings 1^k for k in `lengths`. */
export function exactCountSet(n, lengths) {
  const top = Math.max(...lengths);
  let count = 0;
  for (const m of allUnary(n)) {
    const ls = acceptedLengths(m, top + 2 * n);
    if (ls.length === lengths.length && lengths.every((k) => ls.includes(k))) count++;
  }
  return count;
}

/** try-forced: {1^2, 1^5}. The run on 1^5 has 6 states, so at most 5 states force a loop: at least 6 are needed. */
export const TRY_LENGTHS = [2, 5];
export const TRY_BOUND = Math.max(...TRY_LENGTHS) + 1;
if ([1, 2, 3, 4, 5].some((n) => exactCountSet(n, TRY_LENGTHS) !== 0)) throw new Error('limits: {1^2, 1^5} has a small machine');

/** try-nonreg: a^i and a^j end in the same state, so a^i w and a^j w get the same verdict. x is forced when it is
 *  a^j w with a^i w ∈ L or a^i w with a^j w ∈ L; the right choice is forced and outside L, for every 0 ≤ i < j. */
const ABB = NONREG.find((L) => L.id === 'abb');
const A = (k) => 'a'.repeat(k);
const B = (k) => 'b'.repeat(k);
export const forcedByShared = (L, i, j, x) =>
  (x.startsWith(A(j)) && L.in(A(i) + x.slice(j))) || (x.startsWith(A(i)) && L.in(A(j) + x.slice(i)));
export const TRY_NONREG = [
  { id: 'a', label: '$a^j b^{2i}$', make: (i, j) => A(j) + B(2 * i),
    why: 'Right: $a^i b^{2i}$ is in $L$, and swapping its prefix $a^i$ for $a^j$ keeps the verdict, so $a^j b^{2i}$ is accepted; but $2i \\ne 2j$, so it is not in $L$.' },
  { id: 'b', label: '$a^j b^{2j}$', make: (i, j) => A(j) + B(2 * j),
    why: 'This string is accepted, but it is in $L$: twice as many $b$s as $a$s. No contradiction there.' },
  { id: 'c', label: '$a^i b^{2i}$', make: (i, j) => A(i) + B(2 * i),
    why: 'This is the string of $L$ you start from; it is supposed to be accepted.' },
  { id: 'd', label: '$a^{2j} b^{j}$', make: (i, j) => A(2 * j) + B(j),
    why: 'It is not in $L$, but nothing forces $M$ to accept it: neither swap of the prefix turns it into a string of $L$.' },
].map((c) => {
  const results = [];
  for (let j = 1; j <= 6; j++) for (let i = 0; i < j; i++) {
    const x = c.make(i, j);
    results.push(forcedByShared(ABB, i, j, x) && !ABB.in(x));
  }
  if (!results.every((r) => r === results[0])) throw new Error(`limits: choice ${c.id} depends on i, j`);
  return { ...c, ok: results[0] };
});
if (TRY_NONREG.filter((c) => c.ok).length !== 1 || !TRY_NONREG[0].ok) throw new Error('limits: try-nonreg needs exactly one forced string');

/** chain: c + 1 = 5 states cannot accept exactly {1^4}, so the 6-state chain is a smallest machine. */
if (exactCount(CHAIN_C + 1, CHAIN_C) !== 0) throw new Error('limits: c + 1 states suffice for c = 4');
