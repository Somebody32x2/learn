import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLES, decode, decodeFrames, encode, frequencies, huffman, itemId, runFrames, twoQueueCost } from '../src/model/huffman.js';

/** Deterministic PRNG so failures reproduce. */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const prefixFree = (codes) => {
  const cs = Object.values(codes);
  return cs.every((a, i) => cs.every((b, j) => i === j || !b.startsWith(a)));
};

/** Smallest possible cost by brute force: try every merge order (small d only). */
function bruteCost(fs) {
  if (fs.length === 1) return 0;
  let best = Infinity;
  for (let i = 0; i < fs.length; i++) {
    for (let j = i + 1; j < fs.length; j++) {
      const rest = fs.filter((_, k) => k !== i && k !== j);
      best = Math.min(best, fs[i] + fs[j] + bruteCost([...rest, fs[i] + fs[j]]));
    }
  }
  return best;
}

test('CLRS table gives the textbook codes and cost 224', () => {
  const run = huffman(EXAMPLES.clrs.freqs);
  assert.deepEqual(run.codes, { a: '0', b: '101', c: '100', d: '111', e: '1101', f: '1100' });
  assert.equal(run.cost, 224);
});

test('ABRACADABRA: A gets one bit, 23 bits in all', () => {
  const run = huffman(frequencies('ABRACADABRA'));
  assert.equal(run.codes.A.length, 1);
  assert.equal(run.cost, 23);
  assert.equal(encode(run.codes, 'ABRACADABRA').length, 23);
});

test('random frequency tables: prefix-free, Kraft sum 1, cost = merged weights = two-queue = brute force', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const r = rng(seed);
    const d = 2 + Math.floor(r() * (seed <= 120 ? 5 : 12));
    const freqs = Array.from({ length: d }, (_, i) => ({ sym: String.fromCharCode(97 + i), f: 1 + Math.floor(r() * 20) }));
    const run = huffman(freqs);
    assert.ok(prefixFree(run.codes), `seed ${seed}`);
    assert.equal(Object.values(run.codes).reduce((s, c) => s + 2 ** -c.length, 0), 1);
    assert.equal(run.cost, run.nodes.filter((n) => n.sym == null).reduce((s, n) => s + n.f, 0));
    assert.equal(run.cost, twoQueueCost(freqs));
    if (d <= 6) assert.equal(run.cost, bruteCost(freqs.map((x) => x.f)), `seed ${seed}`);
    assert.equal(run.nodes.length, 2 * d - 1);
  }
});

test('encode then decode gives the text back', () => {
  for (const text of ['ABRACADABRA', 'MISSISSIPPI RIVER', 'a fast runner need never be afraid of the dark']) {
    const run = huffman(frequencies(text));
    const bits = encode(run.codes, text);
    assert.equal(decode(run.root, bits).text, text);
    assert.equal(bits.length, run.cost);
  }
  const one = huffman(frequencies('aaaa'));
  assert.equal(one.codes.a, '0');
  assert.equal(decode(one.root, encode(one.codes, 'aaaa')).text, 'aaaa');
});

test('frames: one per step, the queue drawn in order, decode ends with the word', () => {
  const run = huffman(EXAMPLES.clrs.freqs);
  const frames = runFrames(EXAMPLES.clrs.freqs, run);
  assert.equal(frames.length, run.steps.length);
  // Every node of the final tree is drawn once in the last frame, with codes under the 6 leaves.
  const last = frames.at(-1);
  assert.equal(last.items.filter((it) => it.id.startsWith('l')).length, 6);
  assert.equal(last.items.filter((it) => it.id.startsWith('n')).length, 5);
  assert.equal(last.items.filter((it) => it.id.startsWith('c')).length, 6);
  // Roots of the forest left to right are in queue order (nondecreasing weight).
  frames.forEach((f, i) => {
    const roots = run.steps[i].queue.map((t) => f.items.find((it) => it.id === itemId(t)).x);
    assert.deepEqual(roots, [...roots].sort((a, b) => a - b));
  });
  const bits = encode(run.codes, 'face');
  const df = decodeFrames(run, bits);
  assert.equal(df.length, bits.length + 1);
  assert.match(df.at(-1).caption, /<b>face<\/b>/);
});
