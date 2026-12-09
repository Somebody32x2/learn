import { test } from 'node:test';
import assert from 'node:assert/strict';
import { machine, accepts, language, strings, sameLanguage } from '../model/automata.js';
import { parse, lang, matches, show } from '../model/regex.js';
import {
  AB, link, emptyNFA, lambdaNFA, symNFA, concatNFA, unionNFA, plusNFA, starNFA, trim, toNFA, shortcutConcat, mergeStarts,
  firstWrong, CONCAT, SHORTCUT, A_STAR_B, UNION_DEMO, MERGE_TRY, EXAMPLE, STAR, CONVERSE, WORKOUT_SHAPES, construction,
} from '../model/kleene.js';

const N = 7;
const sameAsRegex = (M, ast) => assert.deepEqual(language(M, N), lang(ast, AB, N), `machine for ${show(ast)}`);

const EXPRS = [
  '∅', 'λ', 'a', 'b', 'ab', 'a ∪ b', 'a*', 'a+', 'λ ∪ a', '(a ∪ λ)b', 'a∅', '∅*', '∅ ∪ λ', 'λ*', 'λ+', '(ab)*', '(ab)+',
  'a*b*', '(a ∪ b)*', '(a ∪ b)*abb', 'a*b ∪ ba', '(ab)* ∪ ab', '(a ∪ ba)*b', '(a*b*)*', '(a*b)+', '(aa ∪ b)*a', 'a(ba)*b',
  '(λ ∪ a)(λ ∪ b)', '((a ∪ b)(a ∪ b))*', 'a+b+ ∪ b+a+', '(a | b)*a(a | b)', 'ε ∪ ab*', '(a*)*', '(a+)*', '(a ∪ b*)+',
  '(ab ∪ b)*a+', 'a∅* ∪ b', '((ab)*a)*',
];

test('the construction recognizes L(E) for many expressions (trimmed and not), up to length 7', () => {
  for (const text of EXPRS) {
    const ast = parse(text);
    sameAsRegex(toNFA(ast), ast);
    sameAsRegex(toNFA(ast, { trim: true }), ast);
  }
});

/** Deterministic random expressions over {a, b} of bounded depth. */
function* randomAsts(count, seed = 7) {
  let x = seed;
  const rnd = (k) => ((x = (x * 1103515245 + 12345) % 2147483648), x % k);
  const gen = (d) => {
    const r = d === 0 ? rnd(4) : rnd(9);
    if (r === 0) return rnd(5) === 0 ? { t: 'lambda' } : { t: 'sym', c: 'a' };
    if (r === 1) return rnd(8) === 0 ? { t: 'empty' } : { t: 'sym', c: 'b' };
    if (r <= 3) return { t: 'sym', c: AB[rnd(2)] };
    if (r <= 5) return { t: 'cat', a: gen(d - 1), b: gen(d - 1) };
    if (r === 6) return { t: 'union', a: gen(d - 1), b: gen(d - 1) };
    if (r === 7) return { t: 'star', a: gen(d - 1) };
    return { t: 'plus', a: gen(d - 1) };
  };
  for (let i = 0; i < count; i++) yield gen(3);
}

test('the construction is correct on 300 random expressions', () => {
  for (const ast of randomAsts(300)) sameAsRegex(toNFA(ast, { trim: true }), ast);
});

test('each case function on hand-built machines matches its set operation', () => {
  const A = machine({ states: ['x', 'y'], alphabet: AB, start: 'x', finals: ['x'], delta: { x: { a: 'y' }, y: { b: 'x' } } }); // (ab)*, start re-entered
  const B = machine({ states: ['u', 'v'], alphabet: AB, start: 'u', finals: ['v'], delta: { u: { a: 'u', b: 'v' }, v: { b: 'v' } } }); // a*b+
  const inA = (w) => matches(parse('(ab)*'), w);
  const inB = (w) => matches(parse('a*b+'), w);
  const splits = (w, P, Q) => [...Array(w.length + 1).keys()].some((i) => P(w.slice(0, i)) && Q(w.slice(i)));
  const inPlus = (P) => function f(w) { return w.length > 0 && [...Array(w.length).keys()].some((i) => P(w.slice(0, i + 1)) && (i + 1 === w.length || f(w.slice(i + 1)))); };
  for (const w of strings(AB, N)) {
    assert.equal(accepts(concatNFA(A, B), w), splits(w, inA, inB), `AB on ${w}`);
    assert.equal(accepts(concatNFA(B, A), w), splits(w, inB, inA), `BA on ${w}`);
    assert.equal(accepts(unionNFA(A, B, 'n'), w), inA(w) || inB(w), `A ∪ B on ${w}`);
    assert.equal(accepts(plusNFA(B), w), inPlus(inB)(w), `B+ on ${w}`);
    assert.equal(accepts(starNFA(B, 'n'), w), w === '' || inPlus(inB)(w), `B* on ${w}`);
  }
});

test('base cases and link', () => {
  assert.deepEqual(language(emptyNFA(AB, 'q'), 3), []);
  assert.deepEqual(language(lambdaNFA(AB, 'q'), 3), ['']);
  assert.deepEqual(language(symNFA(AB, 'b', 'q', 'r'), 3), ['b']);
  const M = machine({ states: ['s', 't', 'u'], alphabet: AB, start: 's', finals: ['t'], delta: { s: { a: 'u' }, t: { a: 't', b: 'u' } } });
  const L = link(M, 's', 't');
  assert.deepEqual(L.delta.s, { a: ['t', 'u'], b: ['u'] });
  assert.ok(L.finals.includes('s'));
  assert.deepEqual(L.delta.t, M.delta.t);
  assert.ok(!link(M, 't', 's').finals.includes('u'));
});

test('AB: the start copies s_B’s moves only if it is final; adding the edge always is wrong', () => {
  assert.equal(SHORTCUT.witness, 'b');
  assert.ok(accepts(shortcutConcat(CONCAT.A, CONCAT.B), 'b'));
  assert.ok(!matches(parse('ab'), 'b'));
  assert.equal(firstWrong(concatNFA(CONCAT.A, CONCAT.B), parse('ab')), null);
  // when s_A is final, the copy is required: a*b accepts b
  assert.ok(A_STAR_B.A.finals.includes(A_STAR_B.A.start));
  assert.ok(accepts(A_STAR_B.M, 'b'));
  // shortcut is wrong for every A without λ, on some B: check a few
  for (const [a, b] of [['a', 'b'], ['ab', 'b*'], ['a+', 'ba'], ['(a ∪ b)b', 'a']]) {
    const MA = toNFA(parse(a), { fresh: ((n) => () => `x${n++}`)(0) });
    const MB = toNFA(parse(b), { fresh: ((n) => () => `y${n++}`)(0) });
    const target = parse(`(${a})(${b})`);
    assert.equal(firstWrong(concatNFA(MA, MB), target), null);
    assert.notEqual(firstWrong(shortcutConcat(MA, MB), target), null, `shortcut on ${a} · ${b}`);
  }
});

test('A ∪ B: merging the starts is wrong, the fresh start is right', () => {
  const ast = parse('a* ∪ b');
  assert.equal(UNION_DEMO.witness, 'ab');
  assert.ok(accepts(UNION_DEMO.merged, 'ab') && !matches(ast, 'ab'));
  assert.equal(firstWrong(UNION_DEMO.M, ast), null);
  assert.equal(firstWrong(mergeStarts(MERGE_TRY.A, MERGE_TRY.B, 'm'), parse('(ab)* ∪ b')), 'abb');
  assert.equal(firstWrong(MERGE_TRY.union, parse('(ab)* ∪ b')), null);
});

test('drawn example: (ab)* ∪ ab, sizes and the hand-built machine', () => {
  assert.equal(EXAMPLE.size, 5);
  assert.equal(EXAMPLE.fullSize, 10);
  assert.equal(EXAMPLE.handSize, 2);
  assert.equal(sameLanguage(EXAMPLE.M, EXAMPLE.hand, 9), null);
  assert.equal(sameLanguage(trim(STAR.raw), STAR.M, 9), null);
  sameAsRegex(STAR.plus, parse('(ab)+'));
  sameAsRegex(CONVERSE.M, CONVERSE.ast);
});

test('workout shapes build correct machines for every symbol choice', () => {
  for (const shape of WORKOUT_SHAPES) for (const p of AB) for (const q of AB) for (const r of AB) {
    const text = shape.replace('P', p).replace('Q', q).replace('R', r);
    const c = construction(text);
    sameAsRegex(c.M, c.ast);
    assert.ok(c.fullSize >= c.M.states.length);
  }
});
