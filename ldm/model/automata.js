/**
 * Finite automata core for the ldm automata unit (pure, no DOM). Lectures and the unit's other model files
 * (strings.js, regex.js, subset.js, grammar.js, distinguish.js) build on this; tests in ldm/tests/.
 *
 * A machine is a 5-tuple (S, Σ, f, s0, F) in one shape for both kinds:
 *   { states: ['s0', …], alphabet: ['0', '1'], start: 's0', finals: ['s2'],
 *     delta: { s0: { '0': ['s0'], '1': ['s1'] }, … } }      // f(s, σ) is a LIST of states (an NFA)
 * A DFA is a machine where every f(s, σ) has exactly one state. Missing entries mean ∅.
 * Strings are JS strings over one-character symbols; the empty string is ''. Display it as λ (lambda()).
 *
 *   machine({ states, alphabet, start, finals, delta })   normalize: delta entries may be a state or a list
 *   dfa(states, alphabet, start, finals, table)           table: { s: { σ: t } } → machine (checks totality)
 *   isDFA(M)                                              every f(s, σ) is exactly one state
 *   step(M, set, σ)                                       ∪ f(s, σ) over s in set (sorted by state order)
 *   reach(M, x)                                           [set after 0 symbols, after 1, …] (sets of states)
 *   runDFA(M, x)                                          [s^(0), s^(1), …, s^(|x|)] (throws unless DFA)
 *   accepts(M, x)                                         some run ends in F
 *   acceptingPath(M, x)                                   one accepting state sequence or null
 *   strings(alphabet, n)                                  all strings of length ≤ n, shortest first, then lexicographic
 *   language(M, n)                                        accepted strings of length ≤ n
 *   sameLanguage(M, N, n)                                 first string ≤ n where they differ, or null
 *   reachableStates(M)                                    states reachable from the start
 *   edges(M)                                              [[s, t, label]] with parallel symbols merged ("0, 1")
 *   lambda(x)                                             x or 'λ' for display
 */

const uniq = (xs) => [...new Set(xs)];

export function machine({ states, alphabet, start, finals = [], delta = {} }) {
  const d = {};
  for (const s of states) {
    d[s] = {};
    for (const a of alphabet) {
      const v = delta[s]?.[a];
      const list = v === undefined || v === null ? [] : Array.isArray(v) ? v : [v];
      for (const t of list) if (!states.includes(t)) throw new Error(`automata: unknown state ${t} in f(${s}, ${a})`);
      d[s][a] = uniq(list).sort((p, q) => states.indexOf(p) - states.indexOf(q));
    }
  }
  if (!states.includes(start)) throw new Error(`automata: unknown start ${start}`);
  for (const f of finals) if (!states.includes(f)) throw new Error(`automata: unknown final ${f}`);
  return { states: [...states], alphabet: [...alphabet], start, finals: uniq(finals), delta: d };
}

export function dfa(states, alphabet, start, finals, table) {
  const M = machine({ states, alphabet, start, finals, delta: table });
  if (!isDFA(M)) throw new Error('automata: dfa() table is not total and deterministic');
  return M;
}

export const isDFA = (M) => M.states.every((s) => M.alphabet.every((a) => M.delta[s][a].length === 1));

const order = (M, set) => uniq(set).sort((p, q) => M.states.indexOf(p) - M.states.indexOf(q));

export function step(M, set, a) {
  if (!M.alphabet.includes(a)) throw new Error(`automata: symbol ${a} not in the alphabet`);
  return order(M, set.flatMap((s) => M.delta[s][a]));
}

export function reach(M, x) {
  const out = [[M.start]];
  for (const a of x) out.push(step(M, out.at(-1), a));
  return out;
}

export function runDFA(M, x) {
  if (!isDFA(M)) throw new Error('automata: runDFA needs a DFA');
  return reach(M, x).map((set) => set[0]);
}

export const accepts = (M, x) => reach(M, x).at(-1).some((s) => M.finals.includes(s));

/** One accepting path, found backwards from a final state in the last reachable set (as in the subset proof). */
export function acceptingPath(M, x) {
  const sets = reach(M, x);
  const last = sets.at(-1).find((s) => M.finals.includes(s));
  if (last === undefined) return null;
  const path = [last];
  for (let i = x.length - 1; i >= 0; i--) {
    const prev = sets[i].find((s) => M.delta[s][x[i]].includes(path[0]));
    path.unshift(prev);
  }
  return path;
}

export function strings(alphabet, n) {
  const out = [''];
  let layer = [''];
  for (let k = 1; k <= n; k++) {
    layer = layer.flatMap((w) => alphabet.map((a) => w + a));
    out.push(...layer);
  }
  return out;
}

export const language = (M, n) => strings(M.alphabet, n).filter((x) => accepts(M, x));

export function sameLanguage(M, N, n = 8) {
  const alpha = uniq([...M.alphabet, ...N.alphabet]);
  for (const x of strings(alpha, n)) {
    const okM = [...x].every((a) => M.alphabet.includes(a)) && accepts(M, x);
    const okN = [...x].every((a) => N.alphabet.includes(a)) && accepts(N, x);
    if (okM !== okN) return x;
  }
  return null;
}

export function reachableStates(M) {
  const seen = new Set([M.start]);
  const todo = [M.start];
  while (todo.length) {
    const s = todo.pop();
    for (const a of M.alphabet) for (const t of M.delta[s][a]) if (!seen.has(t)) (seen.add(t), todo.push(t));
  }
  return M.states.filter((s) => seen.has(s));
}

export function edges(M) {
  const map = new Map();
  for (const s of M.states) for (const a of M.alphabet) for (const t of M.delta[s][a]) {
    const k = `${s}\u0000${t}`;
    if (!map.has(k)) map.set(k, [s, t, []]);
    map.get(k)[2].push(a);
  }
  return [...map.values()].map(([s, t, syms]) => [s, t, syms.join(', ')]);
}

export const lambda = (x) => (x === '' ? 'λ' : x);
