/**
 * Nondeterminism and the subset construction (pure, no DOM), for ldm/lectures/nfa.js. Builds on automata.js;
 * tests in ldm/tests/subset.test.js. Machines use the automata.js shape (f(s, σ) is a list of states).
 *
 *   subsetConstruction(M, { reachableOnly = true })  the DFA (T, Σ, f', t0, F'): { D, sets, T, names }
 *        D       a DFA (automata.js shape) whose states are t0, t1, … in discovery order (t0 = {s0})
 *        sets    { t_i: [NFA states] }   T: the state names   names(set) → the name of a subset
 *        reachableOnly: false adds every other subset of S (T = P(S), 2^|S| states)
 *   setTex(set, labels?)       '\{p, q\}' or '\varnothing' (TeX, also fine as a graph label)
 *   trellis(M, x)              columns t^0 … t^n (reachable sets) and every legal move between neighbours
 *   paths(M, x)                every way to read x: { states, dead } (dead = stuck before the end, no move left)
 *   nthFromEnd(n)              NFA with n + 1 states: the n-th symbol from the end is 1
 *   nthPred(n)(x)              the predicate itself
 *   lastBitsSubset(n, w)       the subset the subset DFA of nthFromEnd(n) is in after reading w
 *   separate(n, x, y)          for distinct n-bit strings: i = largest position from the end where they differ,
 *                              k = n - i, z = 1^k, and the verdicts on xz and yz (exactly one is in the language)
 *   shortestOnes(n, x, y)      brute force: least k with nthPred(n)(x1^k) ≠ nthPred(n)(y1^k) (or null)
 *   verify(M, pred, name, len) throws unless M accepts exactly the strings with pred, up to length len
 *   Machines shown in the lecture: E01 (ends with 01), N2 (contains 10), CONTAINS / ENDS (110), WORDS ({cd, cp, cat})
 */
import { machine, accepts, reach, strings, step, sameLanguage } from './automata.js';

export function verify(M, pred, name, len = 8) {
  const bad = strings(M.alphabet, len).find((x) => accepts(M, x) !== pred(x));
  if (bad !== undefined) throw new Error(`subset: ${name} is wrong on "${bad}"`);
  return true;
}

const keyOf = (set) => set.join('\u0000');

export function subsetConstruction(M, { reachableOnly = true } = {}) {
  const found = [];
  const index = new Map();
  const add = (set) => {
    const k = keyOf(set);
    if (!index.has(k)) {
      index.set(k, `t${found.length}`);
      found.push(set);
    }
    return index.get(k);
  };
  add([M.start]);
  const table = {};
  for (let i = 0; i < found.length; i++) {
    const name = `t${i}`;
    table[name] = {};
    for (const a of M.alphabet) table[name][a] = add(step(M, found[i], a));
  }
  if (!reachableOnly) {
    const n = M.states.length;
    for (let mask = 0; mask < 1 << n; mask++) {
      const set = M.states.filter((_, j) => mask & (1 << j));
      if (index.has(keyOf(set))) continue;
      const name = add(set);
      table[name] = {};
      for (const a of M.alphabet) table[name][a] = add(step(M, set, a));
    }
  }
  const T = found.map((_, i) => `t${i}`);
  const sets = Object.fromEntries(found.map((set, i) => [`t${i}`, set]));
  const finals = T.filter((t) => sets[t].some((s) => M.finals.includes(s)));
  const D = machine({ states: T, alphabet: M.alphabet, start: 't0', finals, delta: table });
  return { D, sets, T, names: (set) => index.get(keyOf(set)) };
}

export const setTex = (set, labels = {}) => (set.length ? `\\{${set.map((s) => labels[s] ?? s).join(', ')}\\}` : '\\varnothing');

export function trellis(M, x) {
  const cols = reach(M, x);
  const moves = [];
  for (let i = 0; i < x.length; i++) for (const s of cols[i]) for (const t of M.delta[s][x[i]]) moves.push([i, s, t]);
  return { cols, moves };
}

export function paths(M, x) {
  const out = [];
  const go = (path) => {
    const i = path.length - 1;
    if (i === x.length) return out.push({ states: path, dead: false });
    const next = M.delta[path.at(-1)][x[i]];
    if (!next.length) return out.push({ states: path, dead: true });
    for (const t of next) go([...path, t]);
  };
  go([M.start]);
  return out;
}

export const nthPred = (n) => (x) => x.length >= n && x[x.length - n] === '1';

export function nthFromEnd(n) {
  const states = Array.from({ length: n + 1 }, (_, i) => `q${i}`);
  const delta = { q0: { 0: ['q0'], 1: ['q0', 'q1'] } };
  for (let i = 1; i < n; i++) delta[`q${i}`] = { 0: [`q${i + 1}`], 1: [`q${i + 1}`] };
  return machine({ states, alphabet: ['0', '1'], start: 'q0', finals: [`q${n}`], delta });
}

/** q0 plus q_j for every j ≤ n with the j-th symbol from the end of w a 1 (shorter w: only the symbols it has). */
export function lastBitsSubset(n, w) {
  const out = ['q0'];
  for (let j = 1; j <= n; j++) if (w.length >= j && w[w.length - j] === '1') out.push(`q${j}`);
  return out;
}

export function separate(n, x, y) {
  if (x.length !== n || y.length !== n || x === y) throw new Error('subset: separate needs two distinct n-bit strings');
  let i = n;
  while (x[n - i] === y[n - i]) i--;
  const k = n - i;
  const z = '1'.repeat(k);
  const p = nthPred(n);
  return { i, k, z, xz: x + z, yz: y + z, inX: p(x + z), inY: p(y + z) };
}

export function shortestOnes(n, x, y) {
  const p = nthPred(n);
  for (let k = 0; k <= 2 * n; k++) if (p(x + '1'.repeat(k)) !== p(y + '1'.repeat(k))) return k;
  return null;
}

// ---------------------------------------------------------------- the lecture's machines (asserted here)

const B = ['0', '1'];

/** E01: strings ending in 01. p guesses where the final 01 starts. */
export const E01 = machine({ states: ['p', 'q', 'r'], alphabet: B, start: 'p', finals: ['r'], delta: { p: { 0: ['p', 'q'], 1: ['p'] }, q: { 1: ['r'] } } });
verify(E01, (x) => x.endsWith('01'), 'E01');

/** N2: strings containing 10 (try-trace). */
export const N2 = machine({ states: ['u', 'v', 'w'], alphabet: B, start: 'u', finals: ['w'], delta: { u: { 0: ['u'], 1: ['u', 'v'] }, v: { 0: ['w'] }, w: { 0: ['w'], 1: ['w'] } } });
verify(N2, (x) => x.includes('10'), 'N2');

/** Pattern NFAs for 110: a waiting loop, a chain spelling the pattern, and (for contains) a loop at the end. */
export function patternNFA(p, { contains }) {
  const states = Array.from({ length: p.length + 1 }, (_, i) => `c${i}`);
  const delta = { c0: { 0: ['c0'], 1: ['c0'] } };
  for (let i = 0; i < p.length; i++) {
    delta[`c${i}`] ??= {};
    delta[`c${i}`][p[i]] = [...(delta[`c${i}`][p[i]] ?? []), `c${i + 1}`];
  }
  if (contains) delta[`c${p.length}`] = { 0: [`c${p.length}`], 1: [`c${p.length}`] };
  return machine({ states, alphabet: B, start: 'c0', finals: [`c${p.length}`], delta });
}
export const PATTERN = '110';
export const CONTAINS = patternNFA(PATTERN, { contains: true });
export const ENDS = patternNFA(PATTERN, { contains: false });
verify(CONTAINS, (x) => x.includes(PATTERN), 'contains 110');
verify(ENDS, (x) => x.endsWith(PATTERN), 'ends with 110');

/** WORDS: exactly the commands cd, cp, cat. Three c-moves leave the start; missing moves reject. */
export const WORD_SET = ['cd', 'cp', 'cat'];
export const WORDS = machine({
  states: ['s', 'x', 'y', 'z', 'f'],
  alphabet: ['a', 'c', 'd', 'p', 't'],
  start: 's',
  finals: ['f'],
  delta: { s: { c: ['x', 'y'] }, x: { d: ['f'], p: ['f'] }, y: { a: ['z'] }, z: { t: ['f'] } },
});
verify(WORDS, (x) => WORD_SET.includes(x), 'WORDS', 4);

/** The subset DFA of E01 matches it; 3 of its 2^3 subsets are reachable. */
export const E01_SUB = subsetConstruction(E01);
if (sameLanguage(E01, E01_SUB.D, 9) !== null || E01_SUB.T.length !== 3) throw new Error('subset: E01 construction');
if (subsetConstruction(E01, { reachableOnly: false }).T.length !== 8) throw new Error('subset: full P(S)');

/** n-th from the end: n + 1 NFA states, exactly 2^n reachable subsets, one per choice of the last n bits. */
for (let n = 1; n <= 6; n++) {
  const N = nthFromEnd(n);
  verify(N, nthPred(n), `nthFromEnd(${n})`, n + 4);
  if (N.states.length !== n + 1 || subsetConstruction(N).T.length !== 2 ** n) throw new Error(`subset: blow-up for n = ${n}`);
  for (const w of strings(B, n)) if (keyOf(reach(N, w).at(-1)) !== keyOf(lastBitsSubset(n, w))) throw new Error(`subset: tail set for ${w}`);
}
