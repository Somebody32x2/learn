import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  WORDS, buildTrie, insert, search, withPrefix, wordsOf, countNodes, compress, compressSteps, opFrames, compressFrames, heroFrames,
} from '../src/model/tries.js';

/** Deterministic PRNG so failures reproduce. */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/** A random word over a small alphabet, so words share prefixes and some are prefixes of others. */
function word(r, alphabet = 'abcd', max = 6) {
  const n = 1 + Math.floor(r() * max);
  return Array.from({ length: n }, () => alphabet[Math.floor(r() * alphabet.length)]).join('');
}

const nodes = (t) => [t, ...t.children.flatMap(nodes)];
/** Reference: one standard-trie node per distinct nonempty prefix, plus the root. */
const prefixCount = (set) => new Set([...set].flatMap((w) => Array.from({ length: w.length }, (_, i) => w.slice(0, i + 1)))).size + 1;

test('G&T example: 22 nodes, 14 compressed, the book\u2019s compressed labels', () => {
  const t = buildTrie(WORDS);
  assert.equal(countNodes(t), 22);
  const c = compress(t);
  assert.equal(countNodes(c), 14);
  const shape = (n) => (n.children.length ? `${n.label}(${n.children.map(shape).join(',')})` : n.label);
  assert.equal(shape(c), '(b(e(ar,ll),id,u(ll,y)),s(ell,to(ck,p)))');
  assert.deepEqual(wordsOf(t), [...WORDS].sort());
  assert.deepEqual(wordsOf(c).length, WORDS.length);
});

test('random sets: membership, prefix queries and node counts match a reference Set', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const r = rng(seed);
    const set = new Set();
    let t = buildTrie([]);
    const n = Math.floor(r() * 25);
    for (let k = 0; k < n; k++) {
      const w = word(r);
      const before = countNodes(t);
      const res = insert(t, w);
      t = res.trie;
      assert.equal(countNodes(t), before + res.created.length, `seed ${seed}: created nodes counted`);
      assert.equal(res.created.length === 0 && set.has(w), res.steps.at(-1).already, `seed ${seed}: already-present flag`);
      set.add(w);
    }
    assert.deepEqual(wordsOf(t), [...set].sort(), `seed ${seed}: words in alphabetical order`);
    assert.equal(countNodes(t), prefixCount(set), `seed ${seed}: one node per prefix`);
    // Total length bounds the standard trie: at most 1 + sum |w| nodes.
    assert.ok(countNodes(t) <= 1 + [...set].reduce((s, w) => s + w.length, 0));
    // Children have distinct first characters, sorted.
    for (const x of nodes(t)) {
      const ls = x.children.map((c) => c.label);
      assert.deepEqual(ls, [...ls].sort());
      assert.equal(new Set(ls).size, ls.length);
    }
    for (let k = 0; k < 30; k++) {
      const w = word(r);
      const s = search(t, w);
      assert.equal(s.found, set.has(w), `seed ${seed}: search ${w}`);
      // A search visits at most |w| + 1 nodes.
      assert.ok(s.steps.filter((x) => x.kind === 'follow').length <= w.length);
      const p = w.slice(0, 1 + Math.floor(r() * 3));
      assert.deepEqual(withPrefix(t, p).words, [...set].filter((x) => x.startsWith(p)).sort(), `seed ${seed}: prefix ${p}`);
    }
    // Compressed trie: same words, every non-root node branches or ends a word, fewer than 2s non-root nodes.
    const c = compress(t);
    assert.deepEqual(wordsOf(c).length, set.size);
    const spell = (x, pre = '') => [...(x.end ? [pre + x.label] : []), ...x.children.flatMap((ch) => spell(ch, pre + x.label))];
    assert.deepEqual(spell(c), [...set].sort(), `seed ${seed}: compressed trie spells the same words`);
    for (const x of nodes(c)) if (x.id !== '') assert.ok(x.end || x.children.length >= 2, `seed ${seed}: chain left in compressed trie`);
    assert.ok(countNodes(c) - 1 <= Math.max(0, 2 * set.size - 1), `seed ${seed}: compressed size`);
    assert.ok(countNodes(c) <= countNodes(t));
    // Every collapse step removes at least one node.
    const steps = compressSteps(t);
    for (let i = 1; i < steps.length; i++) assert.ok(countNodes(steps[i].tree) < countNodes(steps[i - 1].tree));
  }
});

function frameSanity(frames) {
  const shape = new Map();
  for (const f of frames) {
    const ids = f.items.map((it) => it.id);
    assert.equal(new Set(ids).size, ids.length);
    const has = new Set(ids);
    for (const l of f.links) assert.ok(has.has(l.from) && has.has(l.to));
    for (const id of [...Object.keys(f.roles), ...Object.keys(f.tags)]) assert.ok(has.has(id), `role or tag on missing item ${id}`);
    assert.ok(f.caption && !f.caption.includes('undefined'), f.caption);
    for (const it of f.items) {
      const sh = it.shape ?? 'circle';
      if (shape.has(it.id)) assert.equal(shape.get(it.id), sh);
      shape.set(it.id, sh);
    }
    // Boxes on one level never overlap.
    const rows = new Map();
    for (const it of f.items) rows.set(it.y, [...(rows.get(it.y) ?? []), it]);
    for (const row of rows.values()) {
      row.sort((a, b) => a.x - b.x);
      for (let i = 1; i < row.length; i++) assert.ok(row[i].x - row[i - 1].x >= ((row[i].w ?? 24) + (row[i - 1].w ?? 24)) / 2 + 4, 'boxes overlap');
    }
  }
}

test('frames: every operation of the lesson, plus random ones', () => {
  for (const [op, w] of [['insert', 'bet'], ['insert', 'be'], ['insert', 'bear'], ['search', 'bulk'], ['search', 'bu'], ['search', 'stop'], ['search', 'x'], ['prefix', 'st'], ['prefix', 'bu'], ['prefix', 'z']]) {
    const f = opFrames(WORDS, op, w);
    frameSanity(f);
    assert.ok(f.length >= 2);
  }
  frameSanity(compressFrames(WORDS));
  frameSanity(heroFrames());
  for (let seed = 1; seed <= 40; seed++) {
    const r = rng(seed);
    const ws = Array.from({ length: 6 }, () => word(r, 'abc', 4));
    frameSanity(compressFrames(ws));
    for (const op of ['insert', 'search', 'prefix']) frameSanity(opFrames(ws, op, word(r, 'abc', 4)));
  }
});

test('insert frames: one per character plus start and mark; search stops at the first missing child', () => {
  assert.equal(opFrames(WORDS, 'insert', 'bet').length, 'bet'.length + 2);
  const s = search(buildTrie(WORDS), 'bulk');
  assert.equal(s.steps.at(-1).kind, 'missing');
  assert.equal(s.steps.at(-1).at, 'bul');
  assert.equal(search(buildTrie(WORDS), 'bu').steps.at(-1).kind, 'unmarked');
});
