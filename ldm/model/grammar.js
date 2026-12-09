/**
 * Grammars for the ldm automata unit (pure, no DOM): regular grammars and their translations to and from
 * automata. Used by ldm/lectures/regular-grammars.js; tests in ldm/tests/grammar.test.js.
 *
 * A grammar G = (V, T, S, P) with single-nonterminal left sides:
 *   { nonterminals: ['S', 'A'], terminals: ['a', 'b'], start: 'S', productions: [{ lhs: 'S', rhs: 'aA' }, …] }
 * Nonterminals are single upper-case letters, terminals any other single characters; a right side is a string of
 * symbols and '' is λ. V is nonterminals ∪ terminals (vocabulary(G)).
 *
 * A grammar is regular when every production is A → a, A → aB, or S → λ, and S → λ is only present when S
 * occurs on no right side (so λ can only be a whole derivation).
 *
 *   grammar({ start, terminals, productions })   normalize (nonterminals in order of first appearance, start first)
 *   parseGrammar(text, { terminals })            lines (or ';') like 'S → aA | λ' ('->' and 'ε' also accepted)
 *   vocabulary(G)                                V = nonterminals then terminals
 *   isRegular(G), isLinear(G)                    shape checks (linear: at most one nonterminal per right side)
 *   derive(G, n)                                 every terminal string of length ≤ n that G generates (linear G)
 *   derivation(G, w)                             { forms: [S, …, w], used: [production, …] } (shortest) or null
 *   generates(G, w)                              w ∈ L(G)
 *   grammarToNFA(G)                              state s_X per nonterminal X plus a final s_F (regular G)
 *   pathOf(G, forms)                             the NFA states that a regular derivation passes through
 *   hasIncoming(M, s)                            some transition enters state s
 *   makeStartUnreentered(M, fresh)               a new start state copying the start's moves (if needed)
 *   nfaToGrammar(M, { names, check })            nonterminal per state; s →a t gives A_s → aA_t, plus A_s → a if t ∈ F;
 *                                                S → λ iff s0 ∈ F (throws if the start is re-entered, unless check: false)
 *   texProduction(p), texRhs(rhs), texGrammar(G) TeX: one line 'A \to aA \mid b' per nonterminal
 *   sortStrings(xs, alphabet)                    shortest first, then lexicographic in alphabet order
 */
import { machine, dfa, language, strings } from './automata.js';
import { parse as parseRegex, lang as regexLang } from './regex.js';

const isNT = (c) => /^[A-Z]$/.test(c);
const uniq = (xs) => [...new Set(xs)];

export function grammar({ start, terminals, productions }) {
  const nts = uniq([start, ...productions.map((p) => p.lhs), ...productions.flatMap((p) => [...p.rhs].filter(isNT))]);
  const used = uniq(productions.flatMap((p) => [...p.rhs].filter((c) => !isNT(c))));
  const T = terminals ? [...terminals] : used;
  for (const c of used) if (!T.includes(c)) throw new Error(`grammar: terminal ${c} not in T`);
  for (const X of nts) if (!isNT(X)) throw new Error(`grammar: bad nonterminal ${X}`);
  const seen = new Set();
  const P = [];
  for (const p of productions) {
    const k = `${p.lhs}→${p.rhs}`;
    if (!seen.has(k)) (seen.add(k), P.push({ lhs: p.lhs, rhs: p.rhs }));
  }
  return { nonterminals: nts, terminals: T, start, productions: P };
}

export function parseGrammar(text, { terminals } = {}) {
  const productions = [];
  for (const line of String(text).split(/[\n;]/).map((l) => l.trim()).filter(Boolean)) {
    const [lhs, rhs] = line.split(/→|->/).map((x) => x.trim());
    if (!isNT(lhs) || rhs === undefined) throw new Error(`grammar: cannot read "${line}"`);
    for (const alt of rhs.split('|')) {
      const r = alt.replace(/\s+/g, '').replace(/[λε]/g, '');
      productions.push({ lhs, rhs: r });
    }
  }
  if (!productions.length) throw new Error('grammar: no productions');
  return grammar({ start: productions[0].lhs, terminals, productions });
}

export const vocabulary = (G) => [...G.nonterminals, ...G.terminals];

export const isLinear = (G) => G.productions.every((p) => [...p.rhs].filter(isNT).length <= 1);

export function isRegular(G) {
  const startOnRight = G.productions.some((p) => p.rhs.includes(G.start));
  return G.productions.every(({ lhs, rhs }) => {
    if (rhs === '') return lhs === G.start && !startOnRight;
    if (rhs.length === 1) return !isNT(rhs);
    return rhs.length === 2 && !isNT(rhs[0]) && isNT(rhs[1]);
  });
}

export function sortStrings(xs, alphabet) {
  const key = (w) => [...w].map((c) => alphabet.indexOf(c));
  return [...xs].sort((x, y) => {
    if (x.length !== y.length) return x.length - y.length;
    const a = key(x);
    const b = key(y);
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return 0;
  });
}

const terminalCount = (form) => [...form].filter((c) => !isNT(c)).length;

/** Breadth-first search over sentential forms with at most n terminals (finite because G is linear). */
function search(G, n, target) {
  if (!isLinear(G)) throw new Error('grammar: derive needs a linear grammar');
  const parent = new Map([[G.start, null]]);
  const queue = [G.start];
  const words = [];
  while (queue.length) {
    const form = queue.shift();
    const i = [...form].findIndex(isNT);
    if (i < 0) {
      if (form === target) break;
      words.push(form);
      continue;
    }
    for (const p of G.productions) {
      if (p.lhs !== form[i]) continue;
      const next = form.slice(0, i) + p.rhs + form.slice(i + 1);
      if (terminalCount(next) > n || parent.has(next)) continue;
      parent.set(next, { form, p });
      queue.push(next);
    }
  }
  return { parent, words };
}

export function derive(G, n) {
  return sortStrings(search(G, n).words, G.terminals);
}

export function derivation(G, w) {
  const { parent } = search(G, w.length, w);
  if (!parent.has(w)) return null;
  const forms = [w];
  const used = [];
  for (let e = parent.get(w); e; e = parent.get(e.form)) {
    forms.unshift(e.form);
    used.unshift(e.p);
  }
  return { forms, used };
}

export const generates = (G, w) => derivation(G, w) !== null;

export const stateOf = (X) => `s_${X}`;

function finalName(G) {
  let f = 'F';
  while (G.nonterminals.includes(f)) f += "'";
  return f;
}

export function grammarToNFA(G) {
  if (!isRegular(G)) throw new Error('grammar: grammarToNFA needs a regular grammar');
  const F = stateOf(finalName(G));
  const states = [...G.nonterminals.map(stateOf), F];
  const delta = Object.fromEntries(states.map((s) => [s, {}]));
  for (const { lhs, rhs } of G.productions) {
    if (rhs === '') continue;
    const to = rhs.length === 2 ? stateOf(rhs[1]) : F;
    (delta[stateOf(lhs)][rhs[0]] ??= []).push(to);
  }
  const lam = G.productions.some((p) => p.lhs === G.start && p.rhs === '');
  return machine({ states, alphabet: G.terminals, start: stateOf(G.start), finals: lam ? [stateOf(G.start), F] : [F], delta });
}

export function pathOf(G, forms) {
  const F = stateOf(finalName(G));
  return forms.map((f) => (isNT(f.at(-1) ?? '') ? stateOf(f.at(-1)) : F));
}

export const hasIncoming = (M, s) => M.states.some((q) => M.alphabet.some((a) => M.delta[q][a].includes(s)));

export function makeStartUnreentered(M, fresh = `${M.start}'`) {
  if (!hasIncoming(M, M.start)) return M;
  if (M.states.includes(fresh)) throw new Error(`grammar: state ${fresh} already exists`);
  const delta = { ...M.delta, [fresh]: M.delta[M.start] };
  const finals = M.finals.includes(M.start) ? [fresh, ...M.finals] : M.finals;
  return machine({ states: [fresh, ...M.states], alphabet: M.alphabet, start: fresh, finals, delta });
}

export function nfaToGrammar(M, { names = {}, check = true } = {}) {
  if (check && hasIncoming(M, M.start)) throw new Error('grammar: nfaToGrammar needs a start state that is never re-entered');
  const N = Object.fromEntries(M.states.map((s) => [s, names[s] ?? (s === M.start ? 'S' : s.toUpperCase())]));
  if (new Set(Object.values(N)).size !== M.states.length) throw new Error('grammar: two states share a nonterminal');
  const productions = [];
  for (const s of M.states) {
    for (const a of M.alphabet) {
      for (const t of M.delta[s][a]) {
        productions.push({ lhs: N[s], rhs: a + N[t] });
        if (M.finals.includes(t)) productions.push({ lhs: N[s], rhs: a });
      }
    }
    if (s === M.start && M.finals.includes(s)) productions.push({ lhs: N[s], rhs: '' });
  }
  const G = grammar({ start: N[M.start], terminals: M.alphabet, productions });
  return { ...G, nonterminals: uniq([N[M.start], ...M.states.map((s) => N[s])]) };
}

export const texRhs = (rhs) => (rhs === '' ? '\\lambda' : rhs);
export const texProduction = (p) => `${p.lhs} \\to ${texRhs(p.rhs)}`;

/** One TeX line per nonterminal that has productions: 'A \to aA \mid b'. */
export function texGrammar(G) {
  return G.nonterminals
    .filter((X) => G.productions.some((p) => p.lhs === X))
    .map((X) => `${X} \\to ${G.productions.filter((p) => p.lhs === X).map((p) => texRhs(p.rhs)).join(' \\mid ')}`);
}

// ---------------------------------------------------------------- the lecture's examples (asserted on load)

const claim = (ok, msg) => {
  if (!ok) throw new Error(`grammar: ${msg}`);
};
const same = (xs, ys) => xs.length === ys.length && xs.every((x, i) => x === ys[i]);
const byRegex = (src, alphabet, n) => regexLang(parseRegex(src), alphabet, n);

/** recall: a phrase-structure grammar that is not regular; it generates {0^n 1^n}. */
export const RECALL = parseGrammar('S → 0S1 | λ');
export const RECALL_WORD = '0011';
export const RECALL_DERIVATION = derivation(RECALL, RECALL_WORD);
claim(!isRegular(RECALL), 'the recall grammar is not regular');
claim(same(derive(RECALL, 8), [0, 1, 2, 3, 4].map((k) => '0'.repeat(k) + '1'.repeat(k))), 'S → 0S1 | λ generates 0^n 1^n');

/** Production shapes, judged inside a grammar whose start S occurs on no right side. */
export const shapeOK = (lhs, rhs) =>
  isRegular(grammar({ start: 'S', productions: [{ lhs: 'S', rhs: 'aA' }, { lhs: 'A', rhs: 'b' }, { lhs: 'B', rhs: 'b' }, { lhs, rhs }] }));

/** G1: λ, or a string that starts with a and ends with b. */
export const G1 = parseGrammar('S → aA | λ\nA → aA | bA | b');
export const G1_REGEX = 'λ ∪ a(a ∪ b)*b';
export const N1 = grammarToNFA(G1);
export const G1_SHORT = derive(G1, 3);
export const G1_WORD = 'abab';
export const G1_DERIVATION = derivation(G1, G1_WORD);
export const G1_PATH = pathOf(G1, G1_DERIVATION.forms);
claim(isRegular(G1), 'G1 is regular');
claim(same(derive(G1, 8), byRegex(G1_REGEX, G1.terminals, 8)), 'L(G1) = λ ∪ a(a ∪ b)*b');
claim(same(language(N1, 8), derive(G1, 8)), 'the NFA built from G1 accepts L(G1)');
claim(N1.finals.includes(N1.start) && N1.delta.s_A.b.length === 2, 'N1: start final, two moves on b from s_A');
claim(G1_PATH.every((q, i) => i === 0 || N1.delta[G1_PATH[i - 1]][G1_WORD[i - 1]].includes(q)) && N1.finals.includes(G1_PATH.at(-1)), 'the derivation of abab is a path');

/** Parity: even number of 1s. Its start is re-entered; the fix adds a new start s. */
export const PAR = dfa(['e', 'o'], ['0', '1'], 'e', ['e'], { e: { 0: 'e', 1: 'o' }, o: { 0: 'o', 1: 'e' } });
export const PAR_NAIVE = nfaToGrammar(PAR, { check: false });
export const PAR_FIX = makeStartUnreentered(PAR, 's');
export const G_PAR = nfaToGrammar(PAR_FIX);
export const G_PAR_WORD = '0110';
export const G_PAR_DERIVATION = derivation(G_PAR, G_PAR_WORD);
const evenOnes = (w) => [...w].filter((c) => c === '1').length % 2 === 0;
claim(hasIncoming(PAR, 'e') && !isRegular(PAR_NAIVE), 'the naive parity grammar puts S on a right side next to S → λ');
claim(PAR_NAIVE.productions.some((p) => p.lhs === 'O' && p.rhs === '1S'), 'naive: O → 1S');
claim(!hasIncoming(PAR_FIX, 's') && PAR_FIX.finals.includes('s'), 'the new start s is never re-entered and is final');
claim(same(language(PAR_FIX, 8), language(PAR, 8)), 'the fix keeps the language');
claim(isRegular(G_PAR) && same(derive(G_PAR, 8), strings(['0', '1'], 8).filter(evenOnes)), 'G_PAR generates the even-parity strings');
claim(G_PAR.productions.length === 10, 'G_PAR has 10 productions');

/** Blanks: a three-state machine for ab*ab*. */
export const BL = machine({ states: ['p', 'q', 'r'], alphabet: ['a', 'b'], start: 'p', finals: ['r'], delta: { p: { a: 'q' }, q: { a: 'r', b: 'q' }, r: { b: 'r' } } });
export const G_BL = nfaToGrammar(BL);
export const BL_REGEX = 'ab*ab*';
claim(isRegular(G_BL) && same(derive(G_BL, 8), byRegex(BL_REGEX, ['a', 'b'], 8)), 'G_BL generates ab*ab*');
