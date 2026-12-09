import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, show, tex, matches, lang, nullable, symbols } from '../model/regex.js';

test('parse: precedence, both union spellings, λ/ε, ∅, plus', () => {
  assert.equal(show(parse('0|1*0')), '0 ∪ 1*0');
  assert.equal(show(parse('0 ∪ 1*0')), '0 ∪ 1*0');
  assert.equal(show(parse('(0∪1)*1')), '(0 ∪ 1)*1');
  assert.equal(show(parse('ε∪ab+')), 'λ ∪ ab+');
  assert.equal(show(parse('(ab)*')), '(ab)*');
  assert.equal(show(parse('a(b∪c)')), 'a(b ∪ c)');
  assert.equal(tex(parse('(0∪1)*∅')), '(0 \\cup 1)^{*}\\varnothing');
  assert.throws(() => parse('(01'));
  assert.throws(() => parse('0||1'));
});

test('matches agrees with hand-checked languages', () => {
  const even1 = parse('0*(10*10*)*');
  for (const x of ['', '0', '11', '0101', '110']) assert.equal(matches(even1, x), true, x);
  for (const x of ['1', '010', '111']) assert.equal(matches(even1, x), false, x);
  assert.deepEqual(lang(parse('(0∪1)(0∪1)'), ['0', '1'], 3), ['00', '01', '10', '11']);
  assert.deepEqual(lang(parse('∅'), ['a'], 3), []);
  assert.deepEqual(lang(parse('λ'), ['a'], 3), ['']);
  assert.deepEqual(lang(parse('a+'), ['a'], 3), ['a', 'aa', 'aaa']);
  assert.deepEqual(lang(parse('(aa)*'), ['a'], 4), ['', 'aa', 'aaaa']);
});

test('star of a nullable expression terminates; nullable and symbols', () => {
  assert.deepEqual(lang(parse('(a*)*'), ['a', 'b'], 2), ['', 'a', 'aa']);
  assert.equal(nullable(parse('a*b')), false);
  assert.equal(nullable(parse('a*∪b')), true);
  assert.deepEqual(symbols(parse('(b∪a)*c')), ['a', 'b', 'c']);
});
