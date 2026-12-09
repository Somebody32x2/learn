import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accepts, language, machine, strings } from '../model/automata.js';
import { lang as regexLang, parse as parseRegex } from '../model/regex.js';
import {
  derivation,
  derive,
  generates,
  grammar,
  grammarToNFA,
  hasIncoming,
  isRegular,
  makeStartUnreentered,
  nfaToGrammar,
  parseGrammar,
  pathOf,
  G1,
  G_PAR,
  PAR,
  RECALL,
} from '../model/grammar.js';

const N = 7;

function prng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  next.pick = (xs) => xs[Math.floor(next() * xs.length)];
  return next;
}

/** Independent membership test for a regular grammar: X ⇒* w by recursion on w, no sentential forms involved. */
function brute(G, w) {
  const memo = new Map();
  const from = (X, i) => {
    const k = `${X}:${i}`;
    if (memo.has(k)) return memo.get(k);
    memo.set(k, false);
    const ok = G.productions.some(({ lhs, rhs }) => {
      if (lhs !== X || rhs === '') return false;
      if (rhs[0] !== w[i]) return false;
      return rhs.length === 1 ? i + 1 === w.length : from(rhs[1], i + 1);
    });
    memo.set(k, ok);
    return ok;
  };
  if (w === '') return G.productions.some((p) => p.lhs === G.start && p.rhs === '');
  return from(G.start, 0);
}

function randomRegularGrammar(rand) {
  const NT = ['S', 'A', 'B', 'C'].slice(0, rand.int(2, 4));
  const T = ['a', 'b'];
  const productions = [];
  for (const X of NT) {
    const k = rand.int(1, 4);
    for (let j = 0; j < k; j++) {
      const a = rand.pick(T);
      productions.push({ lhs: X, rhs: rand.int(0, 3) === 0 ? a : a + rand.pick(NT.slice(1)) });
    }
  }
  if (rand.int(0, 1)) productions.push({ lhs: 'S', rhs: '' });
  return grammar({ start: 'S', terminals: T, productions });
}

function randomNFA(rand) {
  const S = ['p', 'q', 'r', 'u'].slice(0, rand.int(1, 4));
  const delta = {};
  for (const s of S) {
    delta[s] = {};
    for (const a of ['0', '1']) delta[s][a] = S.filter(() => rand.int(0, 2) === 0);
  }
  return machine({ states: S, alphabet: ['0', '1'], start: 'p', finals: S.filter(() => rand.int(0, 1)), delta });
}

test('derive agrees with an independent membership test', () => {
  const rand = prng(1);
  for (let i = 0; i < 150; i++) {
    const G = randomRegularGrammar(rand);
    assert.ok(isRegular(G));
    assert.deepEqual(derive(G, N), strings(G.terminals, N).filter((w) => brute(G, w)));
  }
});

test('grammarToNFA preserves the language', () => {
  const rand = prng(2);
  for (let i = 0; i < 150; i++) {
    const G = randomRegularGrammar(rand);
    const M = grammarToNFA(G);
    assert.equal(M.states.length, G.nonterminals.length + 1);
    assert.equal(M.finals.includes(M.start), G.productions.some((p) => p.rhs === ''));
    assert.deepEqual(language(M, N), derive(G, N));
  }
});

test('makeStartUnreentered keeps the language and leaves the start without incoming arrows', () => {
  const rand = prng(3);
  for (let i = 0; i < 200; i++) {
    const M = randomNFA(rand);
    const F = makeStartUnreentered(M, 's');
    assert.ok(!hasIncoming(F, F.start));
    assert.equal(F.states.length, M.states.length + (hasIncoming(M, M.start) ? 1 : 0));
    assert.deepEqual(language(F, N), language(M, N));
  }
});

test('nfaToGrammar preserves the language and yields a regular grammar', () => {
  const rand = prng(4);
  for (let i = 0; i < 200; i++) {
    const M = randomNFA(rand);
    const G = nfaToGrammar(makeStartUnreentered(M, 's'));
    assert.ok(isRegular(G));
    assert.equal(G.productions.some((p) => p.rhs === ''), accepts(M, ''));
    assert.deepEqual(derive(G, N), language(M, N));
  }
});

test('round trip grammar → NFA → grammar keeps the language', () => {
  const rand = prng(5);
  for (let i = 0; i < 100; i++) {
    const G = randomRegularGrammar(rand);
    const M = grammarToNFA(G);
    const names = Object.fromEntries(M.states.map((s, k) => [s, 'SPQRTUVW'[k]]));
    const H = nfaToGrammar(makeStartUnreentered(M, 'fresh'), { names: { ...names, fresh: 'Z' } });
    assert.deepEqual(derive(H, N), derive(G, N));
  }
});

test('nfaToGrammar refuses a re-entered start; the unchecked result is not regular when the start is final', () => {
  assert.throws(() => nfaToGrammar(PAR), /re-entered/);
  assert.ok(!isRegular(nfaToGrammar(PAR, { check: false })));
});

test('derivations apply one production per step and follow an accepting path', () => {
  const rand = prng(6);
  for (let i = 0; i < 60; i++) {
    const G = randomRegularGrammar(rand);
    const M = grammarToNFA(G);
    for (const w of derive(G, 5)) {
      const d = derivation(G, w);
      assert.equal(d.forms[0], G.start);
      assert.equal(d.forms.at(-1), w);
      d.used.forEach((p, k) => {
        const f = d.forms[k];
        const at = f.indexOf(p.lhs);
        assert.equal(f.slice(0, at) + p.rhs + f.slice(at + 1), d.forms[k + 1]);
      });
      const path = pathOf(G, d.forms);
      assert.equal(path[0], M.start);
      path.slice(1).forEach((q, k) => {
        if (w === '') return;
        assert.ok(M.delta[path[k]][w[k]].includes(q));
      });
      assert.ok(M.finals.includes(path.at(-1)));
    }
    for (const w of strings(G.terminals, 4)) assert.equal(generates(G, w), brute(G, w));
  }
});

test('parsing and shapes', () => {
  const G = parseGrammar('S -> aA | ε; A -> bA | b');
  assert.deepEqual(G.nonterminals, ['S', 'A']);
  assert.deepEqual(G.terminals, ['a', 'b']);
  assert.equal(G.productions.length, 4);
  assert.ok(isRegular(G));
  assert.ok(!isRegular(parseGrammar('S → aS | λ')), 'S on a right side with S → λ');
  assert.ok(!isRegular(parseGrammar('S → aA\nA → λ')), 'only S may vanish');
  assert.ok(!isRegular(parseGrammar('S → abA\nA → a')));
  assert.ok(!isRegular(parseGrammar('S → Aa\nA → a')));
  assert.throws(() => grammarToNFA(RECALL));
});

test("the lecture's grammars against regular expressions", () => {
  const same = (G, src) => assert.deepEqual(derive(G, 8), regexLang(parseRegex(src), G.terminals, 8));
  same(G1, 'λ ∪ a(a ∪ b)*b');
  same(G_PAR, '0*(10*10*)*');
  assert.deepEqual(derive(RECALL, 6), ['', '01', '0011', '000111']);
});
