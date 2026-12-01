import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseSet, setsUsed, regionMask, contains, setTex, simplest, size, subexpressions, regionOrder, regionsOf, regionTex,
  regionCode, regionWords, maskWords, setMask, fullMask, parseElements, evalElements, inclusionExclusion, SetError,
} from '../src/math/sets.js';

const mask = (src, n = 3) => regionMask(parseSet(src), n);
const same = (a, b, n = 3) => assert.equal(mask(a, n), mask(b, n), `${a}  vs  ${b}`);
const A = setMask(0, 3);
const B = setMask(1, 3);
const C = setMask(2, 3);
const U3 = fullMask(3);

test('region masks of the basic sets', () => {
  assert.equal(A, 0b10101010);
  assert.equal(B, 0b11001100);
  assert.equal(C, 0b11110000);
  assert.equal(fullMask(2), 0b1111);
  assert.equal(setMask(0, 2), 0b1010);
  assert.equal(mask('U'), U3);
  assert.equal(mask('∅'), 0);
});

test('every spelling of each operation reads the same', () => {
  for (const s of ['A ∪ B', 'A u B', 'A | B', 'A or B', 'A + B', 'A \\cup B', 'aub', 'a u b']) assert.equal(mask(s), A | B, s);
  for (const s of ['A ∩ B', 'A n B', 'A & B', 'A and B', 'AB', 'A \\cap B', 'anb', '(A)(B)']) assert.equal(mask(s), A & B, s);
  for (const s of ['A − B', 'A - B', 'A \\ B', 'A\\B', 'A minus B', 'A \\setminus B', 'A ∖ B']) assert.equal(mask(s), A & ~B & U3, s);
  for (const s of ["A'", 'A^c', 'A^{c}', '~A', '¬A', 'not A', 'Aᶜ', '\\overline{A}', 'A^\\complement', '!A']) assert.equal(mask(s), U3 & ~A, s);
  for (const s of ['A Δ B', 'A ^ B', 'A xor B', 'A \\triangle B', 'A △ B', 'A ⊕ B', 'A \\mathbin{\\triangle} B']) assert.equal(mask(s), A ^ B, s);
  for (const s of ['{}', '\\emptyset', '\\varnothing', 'empty', '∅', '\\{\\}']) assert.equal(mask(s), 0, s);
});

test('A^C is the symmetric difference with C, A^c the complement', () => {
  assert.equal(mask('A^C'), A ^ C);
  assert.equal(mask('A^c'), U3 & ~A);
  assert.equal(mask("A^cuB"), (U3 & ~A) | B);
});

test('precedence: ∩ before ∪ and −, complements bind tightest, left to right otherwise', () => {
  same('A u B n C', 'A u (B n C)');
  same('A n B u C', '(A n B) u C');
  same('A - B - C', '(A - B) - C');
  same('A u B - C', '(A u B) - C');
  same("A n B'", "A n (B')");
  same("~A n B", "(A') n B");
  same("(A u B)'", "~(A u B)");
  same("A''", 'A');
});

test('textbook identities hold', () => {
  same("(A u B)'", "A' n B'"); // De Morgan
  same("(A n B)'", "A' u B'");
  same("(A n B n C)'", "A' u B' u C'");
  same('A n (B u C)', '(A n B) u (A n C)'); // distributive
  same('A u (B n C)', '(A u B) n (A u C)');
  same('A - (B n C)', '(A - B) u (A - C)');
  same('A - (B u C)', '(A - B) n (A - C)');
  same('(A ^ B) ^ C', 'A ^ (B ^ C)'); // △ is associative
  same('A ^ B', '(A - B) u (B - A)');
  same('A u (A n B)', 'A'); // absorption
  same("A n A'", '{}');
  same("A u A'", 'U');
  same('A - B', "A n B'");
});

test('a false identity differs in the right regions', () => {
  const l = mask('A - (B - C)');
  const r = mask('(A - B) - C');
  const diff = l ^ r;
  // they differ exactly on A ∩ C (with B or without)
  assert.deepEqual(regionsOf(diff, 3), [0b111, 0b101]);
  assert.equal(r & ~l, 0); // (A − B) − C ⊆ A − (B − C)
});

test('contains agrees with the mask', () => {
  for (const s of ["(A ^ B) n C'", 'A - (B u C)', 'U - A n B']) {
    const ast = parseSet(s);
    const m = regionMask(ast, 3);
    for (let bits = 0; bits < 8; bits++) assert.equal(contains(ast, bits), Boolean((m >> bits) & 1), `${s} @ ${bits}`);
  }
});

test('two-set masks and setsUsed', () => {
  assert.equal(setsUsed(parseSet("(A u B)'")), 2);
  assert.equal(setsUsed(parseSet('A n C')), 3);
  assert.equal(setsUsed(parseSet('U')), 0);
  assert.equal(regionMask(parseSet("(A u B)'"), 2), 0b0001);
  assert.equal(regionMask(parseSet('A ^ B'), 2), 0b0110);
  assert.throws(() => regionMask(parseSet('C'), 2), SetError);
});

test('parse errors are SetErrors with a message', () => {
  for (const s of ['', 'A u', '(A n B', 'A n B)', 'A D', 'A foo B', 'A {B}', '∩ A', 'A u u B']) {
    assert.throws(() => parseSet(s), SetError, JSON.stringify(s));
  }
});

test('TeX keeps brackets where operations meet', () => {
  assert.equal(setTex(parseSet("(A u B)'")), '\\left(A \\cup B\\right)^{c}');
  assert.equal(setTex(parseSet("A' n B'")), 'A^{c} \\cap B^{c}');
  assert.equal(setTex(parseSet('A u B n C')), 'A \\cup (B \\cap C)');
  assert.equal(setTex(parseSet('A u B u C')), 'A \\cup B \\cup C');
  assert.equal(setTex(parseSet('A - B - C')), '(A \\setminus B) \\setminus C');
  assert.equal(setTex(parseSet('{}')), '\\varnothing');
});

test('regions: order, TeX, words and codes', () => {
  assert.deepEqual(regionOrder(2), [0b11, 0b01, 0b10, 0b00]);
  assert.deepEqual(regionOrder(3), [7, 3, 5, 1, 6, 2, 4, 0]);
  assert.equal(regionTex(0b101, 3), 'A \\cap B^{c} \\cap C');
  assert.equal(regionCode(0b101, 3), 'A&!B&C');
  assert.equal(regionWords(0b101, 3), 'in A and C but not B');
  assert.equal(regionWords(0b001, 3), 'in A but not in B or C');
  assert.equal(regionWords(0, 2), 'in neither A nor B');
  assert.equal(regionWords(0, 3), 'in none of A, B, C');
});

test('shortest equivalent expressions', () => {
  const short = (s, n = 3) => simplest(mask(s, n), n);
  assert.equal(setTex(short('A u (A n B)')), 'A');
  assert.equal(setTex(short("A n B'")), 'A \\setminus B');
  assert.equal(setTex(short("A' n B'", 2)), '\\left(A \\cup B\\right)^{c}');
  assert.equal(setTex(short("A n A'")), '\\varnothing');
  assert.equal(size(short('(A - B) u (B - A)')), 3); // A △ B
  // every one of the 256 three-set masks has an expression, and it really has that mask
  for (let m = 0; m < 256; m++) assert.equal(regionMask(simplest(m, 3), 3), m);
});

test('subexpressions come innermost first', () => {
  const subs = subexpressions(parseSet("(A n B)' u (A n B)")).map(setTex);
  assert.deepEqual(subs, ['A \\cap B', '\\left(A \\cap B\\right)^{c}', '\\left(A \\cap B\\right)^{c} \\cup (A \\cap B)']);
});

test('element lists', () => {
  assert.deepEqual(parseElements('1, 2, 3'), ['1', '2', '3']);
  assert.deepEqual(parseElements('{a, b, a}'), ['a', 'b']);
  assert.deepEqual(parseElements('2 4  6'), ['2', '4', '6']);
  assert.deepEqual(parseElements('1..5'), ['1', '2', '3', '4', '5']);
  assert.deepEqual(parseElements(''), []);
  assert.throws(() => parseElements('5..1'), SetError);
});

test('finite sets: results and inclusion–exclusion', () => {
  const sets = [['1', '2', '3', '4'], ['3', '4', '5'], ['4', '5', '6', '7']];
  const U = ['1', '2', '3', '4', '5', '6', '7', '8'];
  assert.deepEqual(evalElements(parseSet('A n B'), sets, U), ['3', '4']);
  assert.deepEqual(evalElements(parseSet("(A u B u C)'"), sets, U), ['8']);
  assert.deepEqual(evalElements(parseSet('A - (B n C)'), sets, U), ['1', '2', '3']);
  assert.deepEqual(evalElements(parseSet('A ^ B ^ C'), sets, U), ['1', '2', '4', '6', '7']);
  const ie = inclusionExclusion(sets);
  // 4 + 3 + 4 − 2 − 1 − 2 + 1 = 7 = |{1, …, 7}|
  assert.deepEqual(ie.terms.map((t) => t.sign * t.value), [4, 3, 4, -2, -1, -2, 1]);
  assert.equal(ie.total, 7);
  assert.equal(inclusionExclusion(sets.slice(0, 2)).total, 5);
});

test('maskWords reads a set back in words', () => {
  assert.equal(maskWords(mask("(A u B)'", 2), 2), 'the elements in neither A nor B');
  assert.equal(maskWords(mask("A'", 2), 2), 'everything outside A');
  assert.equal(maskWords(mask('A n (B u C)'), 3), 'the elements in all of A, B and C, or in A and B but not C, or in A and C but not B');
  assert.equal(maskWords(mask('A ^ B', 2), 2), 'the elements in A but not B, or in B but not A');
  assert.equal(maskWords(mask("(A n B n C)'"), 3), 'everything except the elements in all of A, B and C');
  assert.equal(maskWords(mask('A u B u C'), 3), 'everything except the elements in none of A, B, C');
  assert.equal(maskWords(fullMask(2), 2), 'the whole universe');
  assert.equal(maskWords(0, 3), 'nothing: it is always empty');
  assert.equal(maskWords(mask('B'), 3), 'all of B');
});
