import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OPS, BUILD16, FINDS16, run, components, rootOf, depth, heights, maxHeight, logStar, subtreeSizes, staleSizes, forestFrame, runFrames, heroFrames } from '../src/model/union-find.js';

/** Deterministic PRNG so failures reproduce. */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

function randomOps(r, n) {
  const m = Math.floor(r() * 3 * n);
  return Array.from({ length: m }, () => {
    const a = Math.floor(r() * n);
    return r() < 0.6 ? ['union', a, Math.floor(r() * n)] : ['find', a];
  });
}

const VARIANTS = [
  { bySize: false, compress: false },
  { bySize: true, compress: false },
  { bySize: false, compress: true },
  { bySize: true, compress: true },
];

/** The last snapshot after each op. */
function perOp(result, m) {
  const out = [];
  for (const s of result.steps) if (s.op >= 0) out[s.op] = s;
  assert.equal(out.length, m);
  return out;
}

test('lesson sequence: naive union builds height 5, union by size height 2', () => {
  const naive = run(8, OPS, { bySize: false });
  const size = run(8, OPS, { bySize: true });
  assert.deepEqual(naive.parent, [1, 2, 3, 5, 5, 7, 7, 7]);
  assert.equal(maxHeight(naive.parent), 5);
  assert.deepEqual(size.parent, [1, 1, 1, 1, 5, 1, 7, 1]);
  assert.equal(maxHeight(size.parent), 2);
  assert.equal(naive.steps.at(-1).path.length - 1, 5, 'find(0) climbs 5 pointers');
  assert.equal(size.steps.at(-1).path.length - 1, 1);
});

test('sixteen elements in equal pairs: height 4, then compression flattens the paths', () => {
  const built = run(16, BUILD16, { bySize: true });
  assert.equal(maxHeight(built.parent), 4);
  assert.equal(depth(built.parent, 0), 4);
  const r = run(16, [...BUILD16, ...FINDS16], { bySize: true, compress: true });
  const moved = r.steps.filter((s) => s.kind === 'compress').map((s) => s.moved);
  assert.deepEqual(moved, [[0, 1, 3], [2], [8, 9]]);
  assert.equal(maxHeight(r.parent), 3, "4 -> 5 -> 7 -> 15 was never searched");
});

test('random op sequences, every variant: same sets as brute-force labeling', () => {
  for (let seed = 1; seed <= 400; seed++) {
    const r = rng(seed);
    const n = 1 + Math.floor(r() * 20);
    const ops = randomOps(r, n);
    const truth = components(n, ops);
    for (const opts of VARIANTS) {
      const res = run(n, ops, opts);
      const snaps = perOp(res, ops.length);
      snaps.forEach((s, k) => {
        const label = truth[k];
        for (let x = 0; x < n; x++) {
          for (let y = 0; y < n; y++) {
            assert.equal(rootOf(s.parent, x) === rootOf(s.parent, y), label[x] === label[y], `seed ${seed} ${JSON.stringify(opts)} op ${k}`);
          }
        }
        // size[root] is the number of elements in the root's tree.
        for (let x = 0; x < n; x++) {
          if (s.parent[x] === x) assert.equal(s.size[x], s.parent.filter((_, y) => rootOf(s.parent, y) === x).length);
        }
      });
      // A find step returns the root of its element's set, as it was before any compression.
      for (const s of res.steps.filter((s) => s.kind === 'find')) {
        assert.equal(s.root, rootOf(s.parent, s.x));
        assert.equal(s.path.length - 1, depth(s.parent, s.x));
      }
    }
  }
});

test('union by size keeps every tree of k elements at height <= log2 k', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const r = rng(seed * 7 + 3);
    const n = 1 + Math.floor(r() * 64);
    const ops = randomOps(r, n);
    for (const compress of [false, true]) {
      for (const s of run(n, ops, { bySize: true, compress }).steps) {
        for (const [root, h] of Object.entries(heights(s.parent))) {
          assert.ok(2 ** h <= s.size[root], `seed ${seed}: height ${h}, size ${s.size[root]}`);
        }
        assert.ok(maxHeight(s.parent) <= Math.log2(n));
      }
    }
  }
});

test('path compression points every node of the find path at the root; without it nothing moves', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const r = rng(seed * 13 + 1);
    const n = 2 + Math.floor(r() * 30);
    const ops = randomOps(r, n);
    for (const bySize of [false, true]) {
      const steps = run(n, ops, { bySize, compress: true }).steps;
      steps.forEach((s, k) => {
        if (s.kind !== 'find' && s.kind !== 'roots') return;
        const after = steps[k + 1]?.kind === 'compress' ? steps[k + 1] : s;
        for (const path of s.kind === 'find' ? [s.path] : [s.pa, s.pb]) {
          for (const v of path) assert.equal(after.parent[v], path.at(-1), `seed ${seed} step ${k}`);
        }
        if (after !== s) {
          // Only path nodes not already pointing at the root move.
          const changed = s.parent.map((p, v) => (p !== after.parent[v] ? v : -1)).filter((v) => v >= 0);
          assert.deepEqual(changed.sort((a, b) => a - b), [...after.moved].sort((a, b) => a - b));
        }
      });
      const plain = run(n, ops, { bySize, compress: false }).steps;
      plain.forEach((s, k) => {
        if (s.kind === 'find' || s.kind === 'roots') assert.deepEqual(s.parent, plain[k - 1].parent);
      });
    }
  }
});

test('logStar', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 16, 17, 65536, 65537].map(logStar), [0, 1, 2, 2, 3, 3, 4, 4, 5]);
});

function checkFrames(frames) {
  const shapes = new Map();
  for (const f of frames) {
    const ids = new Set();
    for (const it of f.items) {
      assert.ok(!ids.has(it.id), `duplicate item ${it.id}`);
      ids.add(it.id);
      assert.ok(Number.isFinite(it.x) && Number.isFinite(it.y));
      const shape = it.shape ?? 'circle';
      assert.equal(shapes.get(it.id) ?? shape, shape, `${it.id} changes shape`);
      shapes.set(it.id, shape);
    }
    const linkIds = new Set();
    for (const l of f.links) {
      assert.ok(ids.has(l.from) && ids.has(l.to), `link ${l.id} has both ends`);
      assert.ok(!linkIds.has(l.id));
      linkIds.add(l.id);
    }
    for (const id of Object.keys(f.roles)) assert.ok(ids.has(id) || linkIds.has(id), `role on missing ${id}`);
    assert.ok(f.caption && !f.caption.includes('undefined'), f.caption);
    // Circles of one frame never overlap.
    const discs = f.items.filter((it) => (it.shape ?? 'circle') === 'circle');
    for (let i = 0; i < discs.length; i++) for (let j = i + 1; j < discs.length; j++) assert.ok(Math.hypot(discs[i].x - discs[j].x, discs[i].y - discs[j].y) >= 40);
  }
}

test('frames: one per step, consistent ids, links between drawn items, still array row', () => {
  for (const opts of VARIANTS) {
    const frames = runFrames(8, OPS, opts);
    assert.equal(frames.length, run(8, OPS, opts).steps.length);
    checkFrames(frames);
    assert.equal(new Set(frames.map((f) => f.items.find((it) => it.id === 'p0').y)).size, 1);
  }
  const fig2 = runFrames(16, [...BUILD16, ...FINDS16], { compress: true, start: BUILD16.length, intro: 'Built.' });
  assert.equal(fig2[0].caption, 'Built.');
  assert.equal(fig2.length, 1 + 2 * FINDS16.length);
  checkFrames(fig2);
  checkFrames(heroFrames());
  for (let seed = 1; seed <= 50; seed++) {
    const r = rng(seed + 999);
    const n = 1 + Math.floor(r() * 16);
    checkFrames(runFrames(n, randomOps(r, n), { compress: seed % 2 === 0, bySize: seed % 3 !== 0 }));
  }
  const f = forestFrame(run(4, []), { array: false, sizes: true });
  assert.equal(f.items.length, 4);
  assert.deepEqual(f.tags.v0, ['1']);
});

test('stale sizes: compression leaves the stored sizes of the find path\u2019s inner nodes too big, roots stay exact', () => {
  const built = run(16, BUILD16, { bySize: true });
  assert.deepEqual(staleSizes(built), [], 'without compression every stored size is its subtree');
  const after = run(16, [['find', 0]], { compress: true, from: built });
  const path = after.steps.find((s) => s.kind === 'find').path;
  assert.deepEqual(staleSizes(after), path.slice(1, -1));
  const now = subtreeSizes(after.parent);
  for (const x of staleSizes(after)) assert.ok(after.size[x] > now[x]);
  for (let x = 0; x < 16; x++) if (after.parent[x] === x) assert.equal(after.size[x], now[x]);
});
