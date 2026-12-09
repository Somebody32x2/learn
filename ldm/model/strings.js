/**
 * Sets of strings for the ldm automata unit (pure, no DOM): concatenation of sets, powers and the Kleene closure.
 * Lecture: ldm/lectures/strings-languages.js. Tests: ldm/tests/strings.test.js.
 *
 * A set of strings is an array of JS strings (one character per symbol, '' is λ). Every function returns a new
 * array without repeats in shortlex order (shorter first, then dictionary order), so equal sets are equal arrays.
 *
 *   shortlex(xs)               dedupe and sort shortest first, then lexicographic
 *   concat(A, B)               AB = { xy : x ∈ A, y ∈ B }
 *   power(A, n)                A^0 = {λ}, A^{n+1} = A^n A
 *   closureUpTo(A, n)          the strings of A* = A^0 ∪ A^1 ∪ … of length ≤ n
 *   inClosure(A, x)            x ∈ A* (x cuts into blocks from A)
 *   cut(A, x)                  one cut of x into blocks from A (array of blocks) or null
 *   sameSet(A, B)              equal as sets
 *   witness(pred, A, Σ, n)     first string over Σ of length ≤ n where pred and membership in A* disagree, or undefined
 *   texStr(x), texSet(xs)      TeX: \mathtt{x} or \lambda; \{…\} (∅ as \varnothing)
 *   say(x)                     spoken form: letters spaced out, "lambda" for the empty string
 *
 * The lecture's examples are computed below (EX) and the claims its narration makes are asserted at load.
 */
import { strings } from './automata.js';

const cmp = (x, y) => x.length - y.length || (x < y ? -1 : x > y ? 1 : 0);

export const shortlex = (xs) => [...new Set(xs)].sort(cmp);

export const concat = (A, B) => shortlex(A.flatMap((x) => B.map((y) => x + y)));

export function power(A, n) {
  let P = [''];
  for (let k = 0; k < n; k++) P = concat(P, A);
  return P;
}

export function closureUpTo(A, n) {
  const blocks = A.filter((x) => x !== '');
  const have = new Set(['']);
  let frontier = [''];
  while (frontier.length) {
    const next = [];
    for (const x of frontier) for (const b of blocks) {
      const y = x + b;
      if (y.length <= n && !have.has(y)) (have.add(y), next.push(y));
    }
    frontier = next;
  }
  return shortlex([...have]);
}

export function cut(A, x) {
  const blocks = A.filter((b) => b !== '');
  const memo = new Map();
  const go = (i) => {
    if (i === x.length) return [];
    if (memo.has(i)) return memo.get(i);
    let out = null;
    for (const b of blocks) if (x.startsWith(b, i)) {
      const rest = go(i + b.length);
      if (rest) {
        out = [b, ...rest];
        break;
      }
    }
    memo.set(i, out);
    return out;
  };
  return go(0);
}

export const inClosure = (A, x) => cut(A, x) !== null;

export const sameSet = (A, B) => {
  const a = shortlex(A);
  const b = shortlex(B);
  return a.length === b.length && a.every((x, i) => x === b[i]);
};

export const witness = (pred, A, alphabet, n = 8) => strings(alphabet, n).find((x) => pred(x) !== inClosure(A, x));

export const texStr = (x) => (x === '' ? '\\lambda' : `\\mathtt{${x}}`);
export const texSet = (xs) => (xs.length ? `\\{${xs.map(texStr).join(', ')}\\}` : '\\varnothing');
export const say = (x) => (x === '' ? 'lambda' : x.split('').join(' '));

// ---------------------------------------------------------------- the lecture's examples

const expect = (ok, msg) => {
  if (!ok) throw new Error(`strings: ${msg}`);
};

const SIG = ['a', 'b'];
const evenB = (x) => /^(a|bb)*$/.test(x);

/** Every set, string and answer key the lecture shows. */
export const EX = (() => {
  // languages: binary numerals without leading zeros, inside {0,1}*
  const bin = strings(['0', '1'], 3);
  const numeral = (x) => x === '0' || /^1[01]*$/.test(x);
  const layers = [0, 1, 2, 3].map((n) => bin.filter((x) => x.length === n));
  const numerals = bin.filter(numeral);

  // concat, commute: word parts, then a pair where |AB| < |A||B|
  const pre = ['re', 'un'];
  const stem = ['do', 'set'];
  const AB = concat(pre, stem);
  const BA = concat(stem, pre);
  expect(AB.every((x) => !BA.includes(x)), 'AB and BA share nothing');
  const P = ['a', 'ab'];
  const Q = ['b', 'bb'];
  const PQ = concat(P, Q);
  const QP = concat(Q, P);
  expect(PQ.length === 3 && QP.length === 4, '|PQ| = 3, |QP| = 4');
  const clash = P.flatMap((x) => Q.map((y) => [x, y])).filter(([x, y], _, all) => all.some(([u, v]) => (u !== x || v !== y) && u + v === x + y));
  expect(clash.length === 2 && clash.every(([x, y]) => x + y === 'abb'), 'a·bb and ab·b both give abb');

  // powers: A = {a, ba}
  const A = ['a', 'ba'];
  const pow = [0, 1, 2, 3].map((n) => power(A, n));
  expect(pow.map((p) => p.length).join() === '1,2,4,8', '|A^n| = 2^n for {a, ba}');
  const tree = pow[1].map((x) => ({ x, kids: A.map((b) => x + b) }));
  // the traps: A^2 is not the set of squares; A^0 is {λ}, ∅ kills, {λ} does nothing
  const squares = A.map((x) => x + x);
  const mixed = pow[2].filter((x) => !squares.includes(x));
  expect(mixed.length === 2 && mixed.includes('aba') && mixed.includes('baa'), 'A^2 has two mixed products');
  expect(sameSet(concat(A, ['']), A) && concat(A, []).length === 0, 'A{λ} = A and A∅ = ∅');
  expect(sameSet(power([], 0), ['']) && closureUpTo([], 6).join() === '', '∅^0 = {λ} and ∅* = {λ}');

  // star: membership by cutting into blocks
  const yes = 'baaba';
  const no = 'abb';
  const yesCut = cut(A, yes);
  expect(yesCut && yesCut.join('|') === 'ba|a|ba' && !inClosure(A, no), 'baaba = ba·a·ba; abb is not in A*');
  const upto4 = closureUpTo(A, 4);

  // star-cases: {a}*, {a, b}*, {ab}*
  const one = closureUpTo(['a'], 4);
  expect(one.every((x, i) => x === 'a'.repeat(i)), '{a}* = {a^n}');
  const all = closureUpTo(SIG, 3);
  expect(sameSet(all, strings(SIG, 3)), '{a, b}* = Σ*');
  const two = closureUpTo(['ab'], 6);
  expect(two.every((x) => x === 'ab'.repeat(x.length / 2)) && two.length === 4, '{ab}* = {(ab)^n}');
  const even4 = strings(SIG, 4).filter((x) => x.length % 2 === 0);
  const evenMissing = even4.filter((x) => !inClosure(['ab'], x));
  expect(evenMissing.includes('ba') && evenMissing.includes('aabb'), 'ba and aabb have even length but are not in {ab}*');
  const runAB = 'abab';

  // describe: {a, ab}* = strings in which every b comes right after an a
  const D = ['a', 'ab'];
  const afterA = (x) => [...x].every((c, i) => c !== 'b' || x[i - 1] === 'a');
  expect(witness(afterA, D, SIG, 10) === undefined, '{a, ab}* = every b right after an a');
  const dList = closureUpTo(D, 4);
  const dOut = ['b', 'abb', 'ba'];
  expect(dOut.every((x) => !inClosure(D, x) && !afterA(x)), 'b, abb, ba are out');
  const dCut = cut(D, 'aabab');
  expect(dCut.join('|') === 'a|ab|ab', 'aabab = a·ab·ab');

  // try-concat: S = {ab, b}, T = {a, ba}
  const S = ['ab', 'b'];
  const T = ['a', 'ba'];
  const ST = concat(S, T);
  const TS = concat(T, S);
  expect(!sameSet(ST, TS), 'ST ≠ TS');

  // try-star: {a, bb}*
  const E = ['a', 'bb'];
  const starChoices = [
    { id: 'a', label: 'strings with an even number of $b$s', pred: (x) => [...x].filter((c) => c === 'b').length % 2 === 0 },
    { id: 'b', label: 'strings in which every block of consecutive $b$s has even length', pred: evenB },
    { id: 'c', label: 'strings of even length', pred: (x) => x.length % 2 === 0 },
    { id: 'd', label: 'strings that do not contain $\\mathtt{aba}$', pred: (x) => !x.includes('aba') },
  ].map((c) => ({ ...c, witness: witness(c.pred, E, SIG, 8) }));
  const starAnswer = starChoices.filter((c) => c.witness === undefined);
  expect(starAnswer.length === 1 && starAnswer[0].id === 'b', 'exactly one description of {a, bb}* is right');

  return { bin, layers, numerals, pre, stem, AB, BA, P, Q, PQ, QP, A, pow, tree, squares, mixed, yes, no, yesCut, upto4, one, all, two, evenMissing, runAB, D, dList, dOut, dCut, S, T, ST, TS, E, starChoices };
})();

// ---------------------------------------------------------------- workouts

/** wo-powers: A^0, …, A^3 for a two-block set A over {a, b}. */
export const POWER_SETS = [['a', 'bb'], ['b', 'ab'], ['a', 'ba'], ['ab', 'b'], ['a', 'aa'], ['b', 'ba'], ['aa', 'b'], ['ab', 'ba'], ['a', 'ab']];

/** wo-star: the strings of length n in A*, for blocks over {a, b} (only pairs whose answer is non-empty). */
export const STAR_SETS = [['a', 'bb'], ['b', 'aa'], ['ab', 'b'], ['a', 'ba'], ['ab', 'ba'], ['bb', 'aba'], ['a', 'bab']];
export const starLayer = (A, n) => closureUpTo(A, n).filter((x) => x.length === n);
