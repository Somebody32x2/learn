/**
 * The ldm final review (course.js `review`, sections in ldm/review/*.js): every problem's data and every answer key,
 * computed here from the course models (discrete.js, automata.js, regex.js, subset.js, strings.js, the logic lecture
 * library) and asserted at load. The review sections only phrase them. Tests: ldm/tests/final-review.test.js
 * re-derive the keys by brute force (enumerating strings, subsets, relations, graphs, interpretations).
 *
 * Exports, one namespace per review section:
 *   RC    counting     recursive sets, structural induction, counting, binomial theorem, pigeonhole
 *   REL   relations    relation properties, equivalence relations and classes, posets and Hasse diagrams
 *   GR    graphs       handshake, representations, isomorphism, connectivity, Euler and Hamilton
 *   AUT   automata     DFAs, NFAs and the subset construction, regular expressions, Kleene closure, Turing machines
 *   CUM   cumulative   logic, quantifiers, arguments, proofs, sets, functions, induction
 * and `describe(M, descs, n)`: each { id, pred } with `disagree` (witness, extra, missing) between M and pred.
 */
import { dfa, machine, accepts, runDFA, strings, isDFA } from './automata.js';
import { parse as parseRe, matches } from './regex.js';
import { subsetConstruction } from './subset.js';
import { inClosure } from './strings.js';
import {
  relFrom, relProps, classes, covers, minimal, maximal, least, greatest, incomparable, countRelations, isEquivalence, isPartialOrder,
  degreeSequence, adjMatrix, adjList, components, vertexConnectivity, edgeConnectivity, oddVertices, eulerWalk, hamilton, isomorphism,
  havelHakimi, triangles, choose, perm, binomTerm, ceilDiv, levels, tmRun, ACC, REJ, BLANK,
} from './discrete.js';
import { equivalent, evaluate, varsOf, assignments } from '../lectures/_logic-lib.js';

const expect = (ok, what) => {
  if (!ok) throw new Error(`final-review: ${what}`);
};
const B = ['0', '1'];
const AB = ['a', 'b'];
const ones = (x) => [...x].filter((c) => c === '1').length;
const zeros = (x) => [...x].filter((c) => c === '0').length;
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/** Where a recognizer and a description disagree: the first string (≤ n) either way, accepted but outside (extra), and
 *  inside but rejected (missing); each null when there is none. */
export function disagree(acc, pred, alphabet, n) {
  const xs = strings(alphabet, n);
  const find = (f) => xs.find(f) ?? null;
  return { witness: find((x) => acc(x) !== pred(x)), extra: find((x) => acc(x) && !pred(x)), missing: find((x) => !acc(x) && pred(x)) };
}
export const describe = (M, descs, n = 8) => descs.map((d) => ({ ...d, ...disagree((x) => accepts(M, x), d.pred, M.alphabet, n) }));
const reDisagree = (re, pred, alphabet = B, n = 8) => {
  const ast = parseRe(re);
  return disagree((x) => matches(ast, x), pred, alphabet, n);
};
const reWitness = (re, pred, alphabet = B, n = 8) => reDisagree(re, pred, alphabet, n).witness;
const only = (xs, what) => {
  expect(xs.length === 1, `${what}: expected exactly one, got ${xs.length}`);
  return xs[0];
};

// ================================================================ RC: recursion and counting

/** S ⊆ ℤ: 1 ∈ S; x ∈ S → 2x ∈ S and x + 3 ∈ S. */
const S_RULES = [(x) => 2 * x, (x) => x + 3];
const S_LEVELS = levels([1], S_RULES, 2);
const S_DEEP = levels([1], S_RULES, 30, (x) => x <= 60);
const S_ALL = S_DEEP.at(-1);
const S_CANDS = [9, 10, 11, 13];
const S_IN2 = { cands: [5, 7, 8, 10], level: S_LEVELS[2] };
expect(S_ALL.every((x) => x % 3 !== 0), 'no multiple of 3 is generated');
const S_NOT2 = only(S_IN2.cands.filter((x) => !S_LEVELS[2].includes(x)), 'S_2 odd one out');
const S_NEVER = only(S_CANDS.filter((x) => !S_ALL.includes(x)), 'never in S');

/** Pairs: (0, 0) ∈ P; (a, b) → (a + 2, b + 3) and (a + 3, b + 2). */
const P_LEVELS = levels([[0, 0]], [([a, b]) => [a + 2, b + 3], ([a, b]) => [a + 3, b + 2]], 3);
const P_DEEP = levels([[0, 0]], [([a, b]) => [a + 2, b + 3], ([a, b]) => [a + 3, b + 2]], 8).at(-1);
expect(P_DEEP.every(([a, b]) => (a + b) % 5 === 0), 'every pair has 5 | a + b');
const P_NOT = [5, 0];
expect(!P_DEEP.some(([a, b]) => a === P_NOT[0] && b === P_NOT[1]) && (P_NOT[0] + P_NOT[1]) % 5 === 0, 'the converse fails at (5, 0)');

/** Full binary trees: a leaf '•', or [T1, T2]. */
export const LEAF = 0;
const T_LEVELS = levels([LEAF], [(x, y) => [x, y]], 3);
export const leavesOf = (t) => (t === LEAF ? 1 : leavesOf(t[0]) + leavesOf(t[1]));
export const verticesOf = (t) => (t === LEAF ? 1 : 1 + verticesOf(t[0]) + verticesOf(t[1]));
expect(T_LEVELS.at(-1).every((t) => verticesOf(t) === 2 * leavesOf(t) - 1), 'n(T) = 2 l(T) - 1');
const T_COUNT2 = T_LEVELS[2].length;

/** Counting: each key by the formula the solution uses (tests count the same things by enumeration). */
const C = {};
C.atLeast3 = { n: 10, k: 3, value: 2 ** 10 - choose(10, 0) - choose(10, 1) - choose(10, 2) };
C.chair = { n: 10, k: 4, value: 10 * choose(9, 3) };
expect(C.chair.value === 4 * choose(10, 4), 'chair: both counts agree');
C.ie = {
  N: 1000, d: [3, 5, 7],
  singles: [3, 5, 7].map((d) => Math.floor(1000 / d)),
  pairs: [[3, 5], [3, 7], [5, 7]].map(([a, b]) => Math.floor(1000 / (a * b))),
  triple: Math.floor(1000 / 105),
};
C.ie.value = C.ie.singles.reduce((a, b) => a + b) - C.ie.pairs.reduce((a, b) => a + b) + C.ie.triple;
C.coef = { n: 8, a: 2, b: -3, j: 3, value: binomTerm(8, 2, -3, 3) };
C.months = { k: 12, want: 5, value: 12 * (5 - 1) + 1 };
expect(ceilDiv(C.months.value, 12) === 5 && ceilDiv(C.months.value - 1, 12) === 4, 'pigeonhole months');
/** Strings of length len over an alphabet of size n with no repeated symbol, starting with one of v vowels. */
export const noRepeatVowel = (n, v, len) => v * perm(n - 1, len - 1);
C.vowel = { n: 26, v: 5, len: 5, value: noRepeatVowel(26, 5, 5) };
/** Strings of length len over `total` symbols with at least one of `special` of them. */
export const atLeastOne = (total, special, len) => total ** len - (total - special) ** len;
C.pass = { total: 36, special: 10, len: 6, value: atLeastOne(36, 10, 6) };
C.contains12 = { n: 10, k: 4, value: choose(10, 4) - choose(8, 4) };
C.sum21 = { N: 20, holes: 10, value: 10 + 1 };
C.sumBinom = { n: 6, value: range(0, 6).reduce((s, k) => s + choose(6, k) * 2 ** k, 0) };
expect(C.sumBinom.value === 3 ** 6, 'binomial theorem with x = 2');

/** The team FRQ: 7 CS majors, 5 math majors. */
const TEAM = { cs: 7, math: 5, size: 5 };
TEAM.n = TEAM.cs + TEAM.math;
TEAM.a = choose(TEAM.n, TEAM.size);
TEAM.b = TEAM.a - choose(TEAM.cs, TEAM.size);
TEAM.c = choose(TEAM.cs, 3) * choose(TEAM.math, 2);
TEAM.d = TEAM.cs * (TEAM.cs - 1) * perm(TEAM.n - 2, 3);
TEAM.e = TEAM.a - choose(TEAM.n - 2, TEAM.size);

/** Pigeonhole FRQ: residue holes for "sum or difference divisible by 10". */
const HOLES = [[0], [5], [1, 9], [2, 8], [3, 7], [4, 6]];
const SIX = [0, 1, 2, 3, 4, 5];

export const RC = {
  S_LEVELS, S_IN2, S_NOT2, S_CANDS, S_NEVER, S_ALL, P_LEVELS, P_NOT, T_LEVELS, T_COUNT2, C, TEAM, HOLES, SIX,
};

// ================================================================ REL: relations

const A4 = [1, 2, 3, 4];
const R1 = [[1, 2], [2, 3], [1, 3], [4, 4]];
const R1P = relProps(A4, R1);
expect(!R1P.refl && !R1P.irr && !R1P.sym && R1P.anti && R1P.trans, 'R1: anti-symmetric and transitive only');
const R2 = [[1, 1], [2, 2], [3, 3], [4, 4], [1, 3], [3, 1], [2, 4], [4, 2]];
const R2P = relProps(A4, R2);
expect(R2P.refl && R2P.sym && R2P.trans && !R2P.anti && !R2P.irr, 'R2: an equivalence relation');
const R2_CLASSES = classes(A4, R2);

/** Rules on ℤ, judged on a window (every witness lies inside it). */
const WIN = range(-6, 6);
const RULES = {
  near: (x, y) => Math.abs(x - y) <= 1,
  mod3: (x, y) => (x - y) % 3 === 0,
  pos: (x, y) => x * y > 0,
  leq: (x, y) => x <= y,
};
const RULE_PROPS = Object.fromEntries(Object.entries(RULES).map(([k, f]) => [k, relProps(WIN, relFrom(WIN, f))]));
const RULE_EQUIV = only(Object.keys(RULES).filter((k) => isEquivalence(WIN, relFrom(WIN, RULES[k]))), 'equivalence rule');

/** By the solutions' reasoning (each off-diagonal cell free / only loops free); the tests count all relations. */
const COUNTS = { refl4: 2 ** (4 * 4 - 4), symAnti3: 2 ** 3, all4: 2 ** 16, sym4: 2 ** (4 + 6) };
expect(countRelations(3, (A, R) => relProps(A, R).refl) === 2 ** 6, 'reflexive relations on 3 elements');

const divides = (x, y) => y % x === 0;
const POSET = [2, 3, 4, 6, 8, 9, 12, 18];
const POSET_R = relFrom(POSET, divides);
expect(isPartialOrder(POSET, POSET_R), 'divisibility is a partial order');
const POSET_INFO = {
  covers: covers(POSET, POSET_R),
  minimal: minimal(POSET, POSET_R),
  maximal: maximal(POSET, POSET_R),
  least: least(POSET, POSET_R),
  greatest: greatest(POSET, POSET_R),
  incomparable: incomparable(POSET, POSET_R),
};
expect(POSET_INFO.least === undefined && POSET_INFO.greatest === undefined && POSET_INFO.minimal.length === 2 && POSET_INFO.maximal.length === 3, 'no least or greatest element');
const MAXQ = [2, 3, 4, 6, 8, 9, 12, 18, 24];
const MAXQ_R = relFrom(MAXQ, divides);
const MAXQ_MAX = maximal(MAXQ, MAXQ_R);
const D36 = range(1, 36).filter((d) => 36 % d === 0);
const D36_COVERS = covers(D36, relFrom(D36, divides));

/** P({a, b, c}) under ⊆, subsets as strings of letters. */
const PSET = ['', 'a', 'b', 'c', 'ab', 'ac', 'bc', 'abc'];
const sub = (x, y) => [...x].every((c) => y.includes(c));
const PSET_R = relFrom(PSET, sub);
const PSET_PAIRS = [['a', 'ab'], ['ab', 'bc'], ['', 'c'], ['c', 'abc']];
const PSET_INC = only(PSET_PAIRS.filter(([x, y]) => !sub(x, y) && !sub(y, x)), 'incomparable pair');

/** Bit strings of length 4, same number of 1s. */
const BITS4 = strings(B, 4).filter((x) => x.length === 4);
const SAME1 = classes(BITS4, relFrom(BITS4, (x, y) => ones(x) === ones(y)));
const SAME1_X = '0110';
const SAME1_CLASS = SAME1.find((c) => c.includes(SAME1_X));

/** Both an equivalence relation and a partial order, on a 3-element set: only equality. */
const A3 = [1, 2, 3];
const BOTH = [];
{
  const cells = A3.flatMap((x) => A3.map((y) => [x, y]));
  for (let m = 0; m < 512; m++) {
    const R = cells.filter((_, i) => (m >> i) & 1);
    if (isEquivalence(A3, R) && isPartialOrder(A3, R)) BOTH.push(R);
  }
}
expect(BOTH.length === 1 && BOTH[0].length === 3 && BOTH[0].every(([x, y]) => x === y), 'equality is the only one');

/** FRQ: x R y iff 5 | 2x + 3y on ℤ: the same as x ≡ y (mod 5). */
const FIVE = (x, y) => (((2 * x + 3 * y) % 5) + 5) % 5 === 0;
const W20 = range(-20, 20);
expect(W20.every((x) => W20.every((y) => FIVE(x, y) === ((((x - y) % 5) + 5) % 5 === 0))), '2x + 3y ≡ 0 iff x ≡ y (mod 5)');
const FIVE_CLASSES = classes(range(-5, 9), relFrom(range(-5, 9), FIVE));
expect(FIVE_CLASSES.length === 5, 'five classes');

/** FRQ: on P({1, 2, 3}), A R B iff A ∩ B ≠ ∅. */
const P123 = ['', '1', '2', '3', '12', '13', '23', '123'];
const MEET = (x, y) => [...x].some((c) => y.includes(c));
const MEET_P = relProps(P123, relFrom(P123, MEET));
expect(!MEET_P.refl && !MEET_P.irr && MEET_P.sym && !MEET_P.anti && !MEET_P.trans, 'meeting sets: symmetric only');

export const REL = {
  A4, R1, R1P, R2, R2P, R2_CLASSES, WIN, RULES, RULE_PROPS, RULE_EQUIV, COUNTS,
  POSET, POSET_R, POSET_INFO, MAXQ, MAXQ_MAX, D36, D36_COVERS, PSET, PSET_R, PSET_PAIRS, PSET_INC,
  BITS4, SAME1, SAME1_X, SAME1_CLASS, BOTH, FIVE, FIVE_CLASSES, P123, MEET, MEET_P,
};

// ================================================================ GR: graphs

const edgesOf = (s) => s.split(' ').map((p) => p.split('-'));
const g = (V, E) => ({ V: V.split(' '), E: edgesOf(E) });

const HS_SEQ = [4, 3, 3, 2, 2, 2];
expect(havelHakimi(HS_SEQ), 'the handshake sequence is graphical');
const HS_EDGES = HS_SEQ.reduce((a, b) => a + b) / 2;
const SEQS = { a: [3, 3, 3, 1], b: [3, 3, 2, 2, 1], c: [4, 4, 2, 1, 1], d: [3, 2, 2, 2, 1] };
const SEQ_OK = only(Object.keys(SEQS).filter((k) => havelHakimi(SEQS[k])), 'graphical sequence');
const SEQ_REAL = edgesOf('a-b a-c a-d b-c d-e');
expect(JSON.stringify(degreeSequence(['a', 'b', 'c', 'd', 'e'], SEQ_REAL)) === JSON.stringify(SEQS[SEQ_OK]), 'a realization of the graphical sequence');
const REG = { edges: 12, deg: 3, value: (2 * 12) / 3 };

const MAT_G = g('v1 v2 v3 v4 v5', 'v1-v2 v1-v4 v2-v3 v2-v4 v2-v5 v3-v5 v4-v5');
const MAT = adjMatrix(MAT_G.V, MAT_G.E);
const MAT_EDGES = MAT.flat().reduce((a, b) => a + b) / 2;
const MAT_DEG2 = MAT[1].reduce((a, b) => a + b);

const LIST_G = g('a b c d e f g', 'a-c a-e c-e b-f d-g');
const LIST = adjList(LIST_G.V, LIST_G.E);
const LIST_COMPS = components(LIST_G.V, LIST_G.E);

/** Special graphs for the select-all question. */
const complete = (n) => {
  const V = range(1, n).map(String);
  return { V, E: V.flatMap((u, i) => V.slice(i + 1).map((v) => [u, v])) };
};
const bip = (m, n) => {
  const X = range(1, m).map((i) => `x${i}`);
  const Y = range(1, n).map((i) => `y${i}`);
  return { V: [...X, ...Y], E: X.flatMap((x) => Y.map((y) => [x, y])) };
};
const cycle = (n) => {
  const V = range(1, n).map(String);
  return { V, E: V.map((v, i) => [v, V[(i + 1) % n]]) };
};
const K6 = complete(6), K33 = bip(3, 3), K24 = bip(2, 4), C5 = cycle(5), K4 = complete(4);
const CLAIMS = {
  a: K6.E.length === 15,
  b: eulerWalk(K33.V, K33.E).kind === 'circuit',
  c: eulerWalk(K24.V, K24.E).kind === 'circuit',
  d: hamilton(C5.V, C5.E, { cycle: true }) === null,
  e: edgeConnectivity(C5.V, C5.E).k === 2,
};
const CLAIMS_TRUE = Object.keys(CLAIMS).filter((k) => CLAIMS[k]);

/** Not isomorphic: a hexagon and two triangles. */
const HEX = cycle(6);
const TWO_TRI = g('1 2 3 4 5 6', '1-2 2-3 3-1 4-5 5-6 6-4');
const ISO_INV = {
  edges: HEX.E.length === TWO_TRI.E.length,
  degrees: JSON.stringify(degreeSequence(HEX.V, HEX.E)) === JSON.stringify(degreeSequence(TWO_TRI.V, TWO_TRI.E)),
  connected: components(HEX.V, HEX.E).length === 1 && components(TWO_TRI.V, TWO_TRI.E).length === 2,
  triangle: triangles(HEX.V, HEX.E).length === 0 && triangles(TWO_TRI.V, TWO_TRI.E).length > 0,
};
expect(ISO_INV.edges && ISO_INV.degrees && ISO_INV.connected && ISO_INV.triangle && !isomorphism(HEX, TWO_TRI), 'hexagon vs triangles');

/** Two K4s sharing an edge. */
const KK = g('a b u v c d', 'a-b a-u a-v b-u b-v u-v c-d c-u c-v d-u d-v');
const KK_KAPPA = vertexConnectivity(KK.V, KK.E);
const KK_LAMBDA = edgeConnectivity(KK.V, KK.E);
expect(KK_KAPPA.k === 2 && KK_LAMBDA.k === 3, 'K4 ∪ K4: κ = 2, λ = 3');

/** Euler question: the house with both diagonals of its square (a, b top corners of the square, e the roof). */
const EQ = g('a b c d e', 'a-b b-c c-d d-a a-e e-b a-c b-d');
const EQ_ODD = oddVertices(EQ.V, EQ.E);
const EQ_WALK = eulerWalk(EQ.V, EQ.E);
expect(EQ_ODD.length === 2 && EQ_WALK.kind === 'trail', 'Euler question: trail only');

/** FRQ isomorphism: G = hexagon a…f + chord a–d; H relabelled; L = hexagon + chord a–c. */
const ISO_G = g('a b c d e f', 'a-b b-c c-d d-e e-f f-a a-d');
const ISO_H = g('1 2 3 4 5 6', '3-6 2-6 2-5 1-5 1-4 3-4 3-5');
const ISO_L = g('u1 u2 u3 u4 u5 u6', 'u1-u2 u2-u3 u3-u4 u4-u5 u5-u6 u6-u1 u1-u3');
const ISO_MAP = isomorphism(ISO_G, ISO_H);
expect(ISO_MAP && !isomorphism(ISO_G, ISO_L), 'G ≅ H, G ≇ L');
expect(triangles(ISO_G.V, ISO_G.E).length === 0 && triangles(ISO_L.V, ISO_L.E).length === 1, 'L has the only triangle');
expect(JSON.stringify(degreeSequence(ISO_G.V, ISO_G.E)) === JSON.stringify(degreeSequence(ISO_L.V, ISO_L.E)), 'same degree sequence');
const ISO_L_TRI = triangles(ISO_L.V, ISO_L.E)[0];

/** FRQ Euler: E1 = square abcd + triangle a e f; E2 = E1 + b–d. */
const E1 = g('a b c d e f', 'a-b b-c c-d d-a a-e e-f f-a');
const E2 = { V: E1.V, E: [...E1.E, ['b', 'd']] };
const E1_WALK = eulerWalk(E1.V, E1.E);
const E2_WALK = eulerWalk(E2.V, E2.E);
expect(E1_WALK.kind === 'circuit' && E2_WALK.kind === 'trail' && E1_WALK.walk.length === E1.E.length + 1 && E2_WALK.walk.length === E2.E.length + 1, 'Euler FRQ');

/** FRQ Hamilton: K_{2,3} (path, no cycle) and the cube Q3 (cycle). */
const K23 = g('x y 1 2 3', 'x-1 x-2 x-3 y-1 y-2 y-3');
const K23_PATH = hamilton(K23.V, K23.E);
expect(K23_PATH && hamilton(K23.V, K23.E, { cycle: true }) === null, 'K23: path, no cycle');
const Q3V = ['000', '001', '010', '011', '100', '101', '110', '111'];
const Q3 = { V: Q3V, E: Q3V.flatMap((u, i) => Q3V.slice(i + 1).filter((v) => [...u].filter((c, k) => c !== v[k]).length === 1).map((v) => [u, v])) };
const Q3_CYCLE = hamilton(Q3.V, Q3.E, { cycle: true });
expect(Q3.E.length === 12 && Q3_CYCLE, 'Q3 has a Hamiltonian cycle');

/** FRQ connectivity: two 4-cycles sharing v. */
const FIG8 = g('v a b c d e f', 'v-a a-b b-c c-v v-d d-e e-f f-v');
const FIG8_KAPPA = vertexConnectivity(FIG8.V, FIG8.E);
const FIG8_LAMBDA = edgeConnectivity(FIG8.V, FIG8.E);
expect(FIG8_KAPPA.k === 1 && FIG8_KAPPA.cut[0] === 'v' && FIG8_LAMBDA.k === 2, 'figure eight: κ = 1, λ = 2');

export const GR = {
  HS_SEQ, HS_EDGES, SEQS, SEQ_OK, SEQ_REAL, REG, MAT_G, MAT, MAT_EDGES, MAT_DEG2, LIST_G, LIST, LIST_COMPS,
  K6, K33, K24, C5, K4, CLAIMS, CLAIMS_TRUE, HEX, TWO_TRI, ISO_INV, KK, KK_KAPPA, KK_LAMBDA, EQ, EQ_ODD, EQ_WALK,
  ISO_G, ISO_H, ISO_L, ISO_MAP, ISO_L_TRI, E1, E2, E1_WALK, E2_WALK, K23, K23_PATH, Q3, Q3_CYCLE, FIG8, FIG8_KAPPA, FIG8_LAMBDA,
};

// ================================================================ AUT: automata and Turing machines

/** No two consecutive 1s (q2 is the dead state). */
const NO11 = dfa(['q0', 'q1', 'q2'], B, 'q0', ['q0', 'q1'], { q0: { 0: 'q0', 1: 'q1' }, q1: { 0: 'q0', 1: 'q2' }, q2: { 0: 'q2', 1: 'q2' } });
const NO11_X = '0101101';
const NO11_RUN = runDFA(NO11, NO11_X);
const NO11_DESCS = describe(NO11, [
  { id: 'a', text: 'strings with no two consecutive 1s', pred: (x) => !x.includes('11') },
  { id: 'b', text: 'strings in which every 1 is immediately followed by a 0', pred: (x) => !/1(?!0)/.test(x) },
  { id: 'c', text: 'strings with an even number of 1s', pred: (x) => ones(x) % 2 === 0 },
  { id: 'd', text: 'strings that do not end in 11', pred: (x) => !x.endsWith('11') },
]);
const NO11_ANSWER = only(NO11_DESCS.filter((d) => d.witness === null), 'NO11 language').id;

/** Contains aab, given as a table. */
const AAB = dfa(['p', 'q', 'r', 't'], AB, 'p', ['t'], { p: { a: 'q', b: 'p' }, q: { a: 'r', b: 'p' }, r: { a: 'r', b: 't' }, t: { a: 't', b: 't' } });
const AAB_DESCS = describe(AAB, [
  { id: 'a', text: 'strings that contain $\\mathtt{aab}$', pred: (x) => x.includes('aab') },
  { id: 'b', text: 'strings that end in $\\mathtt{aab}$', pred: (x) => x.endsWith('aab') },
  { id: 'c', text: 'strings that start with $\\mathtt{aab}$', pred: (x) => x.startsWith('aab') },
  { id: 'd', text: 'strings with at least two $\\mathtt{a}$s and at least one $\\mathtt{b}$', pred: (x) => [...x].filter((c) => c === 'a').length >= 2 && x.includes('b') },
]);
const AAB_ANSWER = only(AAB_DESCS.filter((d) => d.witness === null), 'AAB language').id;

/** Reading regular expressions: (0 ∪ 10)* and (0 ∪ 1)*1(0 ∪ 1)(0 ∪ 1). */
const READ = {
  r1: { re: '(0∪10)*', descs: [
    { id: 'a', text: 'every 1 is immediately followed by a 0', pred: (x) => !/1(?!0)/.test(x) },
    { id: 'b', text: 'no two consecutive 1s', pred: (x) => !x.includes('11') },
    { id: 'c', text: 'strings that end in 0', pred: (x) => x.endsWith('0') },
    { id: 'd', text: 'at least as many 0s as 1s', pred: (x) => zeros(x) >= ones(x) },
  ] },
  r2: { re: '(0∪1)*1(0∪1)(0∪1)', descs: [
    { id: 'a', text: 'the third symbol from the end is 1', pred: (x) => x.length >= 3 && x.at(-3) === '1' },
    { id: 'b', text: 'the third symbol is 1', pred: (x) => x.length >= 3 && x[2] === '1' },
    { id: 'c', text: 'contains a 1 and has length at least 3', pred: (x) => x.includes('1') && x.length >= 3 },
    { id: 'd', text: 'ends in 100', pred: (x) => x.endsWith('100') },
  ] },
};
for (const r of Object.values(READ)) {
  r.descs = r.descs.map((d) => ({ ...d, ...reDisagree(r.re, d.pred) }));
  r.answer = only(r.descs.filter((d) => d.witness === null), `reading ${r.re}`).id;
}

/** Writing regular expressions: at least two 0s; even length. */
const WRITE = {
  two0: { pred: (x) => zeros(x) >= 2, cands: { a: '1*01*0(0∪1)*', b: '(0∪1)*00(0∪1)*', c: '1*01*01*', d: '(0∪1)*0(0∪1)*0' } },
  even: { pred: (x) => x.length % 2 === 0, cands: { a: '(00∪11)*', b: '((0∪1)(0∪1))*', c: '(0∪1)*(0∪1)', d: '((0∪1)(0∪1))+' } },
};
for (const w of Object.values(WRITE)) {
  w.diff = Object.fromEntries(Object.entries(w.cands).map(([k, re]) => [k, reDisagree(re, w.pred)]));
  w.answer = only(Object.keys(w.cands).filter((k) => w.diff[k].witness === null), 'writing');
}

/** An NFA: a 0→{a, b} 1→{a}; b 0,1→{c}; c 1→{a}; F = {c}. */
const N1 = machine({ states: ['a', 'b', 'c'], alphabet: B, start: 'a', finals: ['c'], delta: { a: { 0: ['a', 'b'], 1: ['a'] }, b: { 0: ['c'], 1: ['c'] }, c: { 1: ['a'] } } });
const N1_STRINGS = ['010', '0110', '1001', '00'];
const N1_ACC = N1_STRINGS.filter((x) => accepts(N1, x));
const N1_SUB = subsetConstruction(N1);
const N1_SWAP = machine({ ...N1, finals: N1.states.filter((q) => !N1.finals.includes(q)) });
const N1_SWAP_W = strings(B, 8).find((x) => accepts(N1_SWAP, x) === accepts(N1, x));
expect(N1_SWAP_W !== undefined, 'swapping the NFA does not complement it');

/** Turing machines. TM_PAR: even number of 1s, crossing each 1 off as x. */
const TM_PAR = {
  states: ['q0', 'q1'], start: 'q0',
  delta: { q0: { 0: ['q0', '0', 'R'], 1: ['q1', 'x', 'R'], [BLANK]: [ACC, BLANK, 'R'] }, q1: { 0: ['q1', '0', 'R'], 1: ['q0', 'x', 'R'], [BLANK]: [REJ, BLANK, 'R'] } },
};
const TM_PAR_X = '0110';
const TM_PAR_RUN = tmRun(TM_PAR, TM_PAR_X);
const TM_PAR_K = 3;
/** Palindromes over {a, b}: erase the first symbol, check the last, come back. */
const TM_PAL = {
  states: ['q0', 'q1', 'q2', 'q3', 'q4', 'q5'], start: 'q0',
  delta: {
    q0: { a: ['q1', BLANK, 'R'], b: ['q2', BLANK, 'R'], [BLANK]: [ACC, BLANK, 'R'] }, // erase the first symbol, remember it
    q1: { a: ['q1', 'a', 'R'], b: ['q1', 'b', 'R'], [BLANK]: ['q3', BLANK, 'L'] }, // remembered a: run to the right end
    q2: { a: ['q2', 'a', 'R'], b: ['q2', 'b', 'R'], [BLANK]: ['q4', BLANK, 'L'] }, // remembered b
    q3: { a: ['q5', BLANK, 'L'], b: [REJ, 'b', 'R'], [BLANK]: [ACC, BLANK, 'R'] }, // the last symbol must be a
    q4: { a: [REJ, 'a', 'R'], b: ['q5', BLANK, 'L'], [BLANK]: [ACC, BLANK, 'R'] }, // the last symbol must be b
    q5: { a: ['q5', 'a', 'L'], b: ['q5', 'b', 'L'], [BLANK]: ['q0', BLANK, 'R'] }, // walk back to the left end
  },
};
const isPal = (x) => x === [...x].reverse().join('');
expect(strings(AB, 7).every((x) => {
  const r = tmRun(TM_PAL, x);
  return r.result !== 'running' && (r.result === 'accept') === isPal(x);
}), 'the palindrome machine decides palindromes');
expect(strings(B, 7).every((x) => tmRun(TM_PAR, x).result === (ones(x) % 2 === 0 ? 'accept' : 'reject')), 'the parity machine');
const TM_PAL_AB = tmRun(TM_PAL, 'ab');
const TM_PAL_X = 'abba';
const TM_PAL_RUN = tmRun(TM_PAL, TM_PAL_X);
const TM_PAL_K = 4;
const TM_PAL_Y = 'aab';
const TM_PAL_YRUN = tmRun(TM_PAL, TM_PAL_Y);

/** Kleene closure: which string is in {0, 01}*. */
const KL_SET = ['0', '01'];
const KL_CANDS = ['0010', '0110', '1001', '0011'];
const KL_IN = only(KL_CANDS.filter((x) => inClosure(KL_SET, x)), 'Kleene membership');

/** FRQ: begins with 00 and has an odd number of 1s (A13 #2). */
const pred00odd = (x) => x.startsWith('00') && ones(x) % 2 === 1;
const D00 = dfa(['s', 'z', 'e', 'o', 'd'], B, 's', ['o'], {
  s: { 0: 'z', 1: 'd' }, z: { 0: 'e', 1: 'd' }, e: { 0: 'e', 1: 'o' }, o: { 0: 'o', 1: 'e' }, d: { 0: 'd', 1: 'd' },
});
expect(strings(B, 8).every((x) => accepts(D00, x) === pred00odd(x)), 'D00 recognizes the A13 language');

/** FRQ: no 00 and no 11 (10.4.4a), and its complement (A13 #4). */
const predAlt = (x) => !x.includes('00') && !x.includes('11');
const ALT = dfa(['s', 'a', 'b', 'd'], B, 's', ['s', 'a', 'b'], { s: { 0: 'a', 1: 'b' }, a: { 0: 'd', 1: 'b' }, b: { 0: 'a', 1: 'd' }, d: { 0: 'd', 1: 'd' } });
const ALT_C = dfa(ALT.states, B, 's', ALT.states.filter((q) => !ALT.finals.includes(q)), Object.fromEntries(ALT.states.map((q) => [q, { 0: ALT.delta[q]['0'][0], 1: ALT.delta[q]['1'][0] }])));
expect(isDFA(ALT) && strings(B, 8).every((x) => accepts(ALT, x) === predAlt(x) && accepts(ALT_C, x) === (x.includes('00') || x.includes('11'))), 'ALT and its complement');

/** FRQ: regular expressions for four sets (A13 #7). */
const RE7 = {
  a: { re: '1*01*', pred: (x) => zeros(x) === 1 },
  b: { re: '(1∪01∪001)+', pred: (x) => x.endsWith('1') && !x.includes('000') },
  c: { re: '00*1', pred: (x) => /^0+1$/.test(x) },
  d: { re: '0*1*∪1*0*', pred: (x) => !x.includes('10') || !x.includes('01') },
};
for (const [k, r] of Object.entries(RE7)) expect(reWitness(r.re, r.pred) === null, `A13 7${k}`);
/** The trap in 7(b): with * instead of +, λ sneaks in. */
const RE7B_STAR = reWitness('(1∪01∪001)*', RE7.b.pred);
expect(RE7B_STAR === '', '7(b) with a star accepts λ');

/** FRQ: NFAs for (10)* ∪ 0 and 1(10 ∪ 00)* (A13 #8). */
const NFA8 = {
  a: { re: '(10)*∪0', M: machine({ states: ['s', 'p', 'q', 'r'], alphabet: B, start: 's', finals: ['s', 'q', 'r'], delta: { s: { 1: 'p', 0: 'r' }, p: { 0: 'q' }, q: { 1: 'p' } } }) },
  b: { re: '1(10∪00)*', M: machine({ states: ['s', 'f', 'g'], alphabet: B, start: 's', finals: ['f'], delta: { s: { 1: 'f' }, f: { 0: 'g', 1: 'g' }, g: { 0: 'f' } } }) },
};
for (const [k, r] of Object.entries(NFA8)) {
  const ast = parseRe(r.re);
  expect(strings(B, 8).every((x) => accepts(r.M, x) === matches(ast, x)), `A13 8${k}`);
}

/** FRQ: subset construction on "contains ab". */
const N5 = machine({ states: ['p', 'q', 'r'], alphabet: AB, start: 'p', finals: ['r'], delta: { p: { a: ['p', 'q'], b: ['p'] }, q: { b: ['r'] }, r: { a: ['r'], b: ['r'] } } });
const N5_SUB = subsetConstruction(N5);
expect(strings(AB, 9).every((x) => accepts(N5_SUB.D, x) === x.includes('ab') && accepts(N5, x) === x.includes('ab')), 'N5 and its DFA: contains ab');

/** FRQ: describe the sets (A13 #6). */
const RE6 = {
  a: { re: '1*0', pred: (x) => x.endsWith('0') && zeros(x) === 1 },
  b: { re: '111∪000', pred: (x) => x === '111' || x === '000' },
  c: { re: '(1∪00)*', pred: (x) => (x.match(/0+/g) ?? []).every((run) => run.length % 2 === 0) },
  d: { re: '(00*1)*', pred: (x) => x === '' || (x.startsWith('0') && x.endsWith('1') && !x.includes('11')) },
};
for (const [k, r] of Object.entries(RE6)) expect(reWitness(r.re, r.pred) === null, `A13 6${k}`);

export const AUT = {
  NO11, NO11_X, NO11_RUN, NO11_DESCS, NO11_ANSWER, AAB, AAB_DESCS, AAB_ANSWER, READ, WRITE,
  N1, N1_STRINGS, N1_ACC, N1_SUB, N1_SWAP, N1_SWAP_W,
  TM_PAR, TM_PAR_X, TM_PAR_RUN, TM_PAR_K, TM_PAL, TM_PAL_AB, TM_PAL_X, TM_PAL_RUN, TM_PAL_K, TM_PAL_Y, TM_PAL_YRUN, isPal,
  KL_SET, KL_CANDS, KL_IN, D00, pred00odd, ALT, ALT_C, predAlt, RE7, RE7B_STAR, NFA8, N5, N5_SUB, RE6,
};

// ================================================================ CUM: the first two exams

/** Propositional: which is equivalent to p → (q ∨ r). */
const EQ_TARGET = 'p -> (q | r)';
const EQ_CANDS = { a: '(p & ~q) -> r', b: '(p -> q) & (p -> r)', c: '~(p & q) | r', d: '(q | r) -> p' };
const EQ_VARS = ['p', 'q', 'r'];
const EQ_ANSWER = only(Object.keys(EQ_CANDS).filter((k) => equivalent(EQ_TARGET, EQ_CANDS[k], EQ_VARS)), 'equivalent form');
/** A row where each wrong candidate differs from the target. */
const EQ_ROW = Object.fromEntries(Object.entries(EQ_CANDS).map(([k, f]) => [k, assignments(EQ_VARS).find((env) => evaluate(f, env) !== evaluate(EQ_TARGET, env)) ?? null]));

/** Arguments: which is valid (no row with true premises and a false conclusion). */
const ARGS = {
  a: { premises: ['p -> q', '~q | r', '~r'], conclusion: '~p' },
  b: { premises: ['p -> q', 'q'], conclusion: 'p' },
  c: { premises: ['p | q', 'p'], conclusion: '~q' },
  d: { premises: ['p -> q', '~p'], conclusion: '~q' },
};
const counterRow = ({ premises, conclusion }) => {
  const vars = varsOf(...premises, conclusion);
  return assignments(vars).find((env) => premises.every((f) => evaluate(f, env)) && !evaluate(conclusion, env)) ?? null;
};
const ARG_ROW = Object.fromEntries(Object.entries(ARGS).map(([k, a]) => [k, counterRow(a)]));
const ARG_VALID = only(Object.keys(ARGS).filter((k) => ARG_ROW[k] === null), 'valid argument');

/** Quantifiers: ¬∀x ∃y (P(x, y) → Q(y)), judged over every interpretation on a 2-element domain. */
const DOM = [0, 1];
function* interps() {
  for (let p = 0; p < 16; p++) for (let q = 0; q < 4; q++) yield { P: (x, y) => ((p >> (2 * x + y)) & 1) === 1, Q: (y) => ((q >> y) & 1) === 1 };
}
const all = (f) => DOM.every(f);
const some = (f) => DOM.some(f);
const NEG_ORIG = (I) => all((x) => some((y) => !I.P(x, y) || I.Q(y)));
const NEG_CANDS = {
  a: (I) => some((x) => all((y) => I.P(x, y) && !I.Q(y))),
  b: (I) => some((x) => all((y) => !I.P(x, y) || !I.Q(y))),
  c: (I) => all((x) => some((y) => I.P(x, y) && !I.Q(y))),
  d: (I) => some((x) => some((y) => I.P(x, y) && !I.Q(y))),
};
const NEG_ANSWER = only(Object.keys(NEG_CANDS).filter((k) => [...interps()].every((I) => NEG_CANDS[k](I) === !NEG_ORIG(I))), 'negation');

/** Sets: identities checked on every A, B, C ⊆ {1, 2, 3}. */
const U3 = [1, 2, 3];
const SUBS3 = range(0, 7).map((m) => U3.filter((_, i) => (m >> i) & 1));
const sameSet = (X, Y) => X.length === Y.length && X.every((x) => Y.includes(x));
const uni = (X, Y) => [...X, ...Y.filter((y) => !X.includes(y))];
const int = (X, Y) => X.filter((x) => Y.includes(x));
const dif = (X, Y) => X.filter((x) => !Y.includes(x));
const SET_IDS = {
  a: [(A, Bs, Cs) => dif(A, uni(Bs, Cs)), (A, Bs, Cs) => int(dif(A, Bs), dif(A, Cs))],
  b: [(A, Bs, Cs) => dif(A, uni(Bs, Cs)), (A, Bs, Cs) => uni(dif(A, Bs), dif(A, Cs))],
  c: [(A, Bs, Cs) => dif(A, int(Bs, Cs)), (A, Bs, Cs) => int(dif(A, Bs), dif(A, Cs))],
  d: [(A, Bs, Cs) => uni(A, int(Bs, Cs)), (A, Bs, Cs) => int(uni(A, Bs), Cs)],
};
const setCounter = ([l, r]) => {
  for (const A of SUBS3) for (const Bs of SUBS3) for (const Cs of SUBS3) if (!sameSet(l(A, Bs, Cs), r(A, Bs, Cs))) return { A, B: Bs, C: Cs };
  return null;
};
const SET_ROW = Object.fromEntries(Object.entries(SET_IDS).map(([k, v]) => [k, setCounter(v)]));
const SET_TRUE = only(Object.keys(SET_IDS).filter((k) => SET_ROW[k] === null), 'set identity');
const PP = 2 ** (2 ** 2); // |P(P({1, 2}))|

/** Functions on ℤ, judged on a window: one-to-one (no collision) and onto (every target in [-10, 10] is hit). */
const FUNS = { a: (x) => 2 * x + 1, b: (x) => x * x, c: (x) => -x + 4, d: (x) => Math.floor(x / 2) };
const ZW = range(-40, 40);
const injective = (f) => ZW.every((x) => ZW.every((y) => x === y || f(x) !== f(y)));
const surjective = (f) => range(-10, 10).every((t) => ZW.some((x) => f(x) === t));
const FUN_KIND = Object.fromEntries(Object.entries(FUNS).map(([k, f]) => [k, { inj: injective(f), surj: surjective(f) }]));
const FUN_BIJ = only(Object.keys(FUNS).filter((k) => FUN_KIND[k].inj && FUN_KIND[k].surj), 'bijection');

/** FRQ: sum of i 2^i; postage with 4 and 5; f(x) = (2x + 3)/(x − 1). */
const SUM = range(1, 40).every((n) => range(1, n).reduce((s, i) => s + i * 2 ** i, 0) === (n - 1) * 2 ** (n + 1) + 2);
expect(SUM, 'sum of i 2^i');
const postage = (n) => range(0, Math.floor(n / 4)).some((a) => (n - 4 * a) % 5 === 0);
expect(range(12, 300).every(postage) && !postage(11), 'every n ≥ 12 is 4a + 5b, and 11 is not');
const POST_BASE = [12, 13, 14, 15].map((n) => {
  const a = range(0, Math.floor(n / 4)).find((k) => (n - 4 * k) % 5 === 0);
  return { n, a, b: (n - 4 * a) / 5 };
});
const F = (x) => (2 * x + 3) / (x - 1);
const G = (y) => (y + 3) / (y - 2);
expect([-7, -2.5, 0, 0.5, 3, 11].every((x) => Math.abs(G(F(x)) - x) < 1e-9) && [-4, 0, 1, 3, 2.5, 9].every((y) => Math.abs(F(G(y)) - y) < 1e-9), 'g inverts f');

/** FRQ proofs: the claims hold on a window of integers. */
const ZS = range(-60, 60);
const even = (n) => n % 2 === 0;
expect(ZS.every((n) => even(n ** 3 + 5) || even(n)), 'n³ + 5 odd ⇒ n even');
expect(ZS.every((a) => ZS.every((b) => 4 * a + 6 * b !== 1)), 'no 4a + 6b = 1');
expect(ZS.every((n) => even(n * n + n)), 'n² + n even');

export const CUM = {
  EQ_TARGET, EQ_CANDS, EQ_VARS, EQ_ANSWER, EQ_ROW, ARGS, ARG_ROW, ARG_VALID, NEG_CANDS, NEG_ANSWER, SET_IDS, SET_ROW, SET_TRUE, PP,
  FUNS, FUN_KIND, FUN_BIJ, POST_BASE, F, G,
};
