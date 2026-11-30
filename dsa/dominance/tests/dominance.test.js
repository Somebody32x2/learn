import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CFG, QUIZ, rpo, dominators, dominatesBrute, idoms, chkIdoms, frontiers, frontiersByDefinition, phiPlacement, reverse,
  backEdges, naturalLoop, dominatorFrames, treeFrames, frontierFrames, phiFrames, postFrames,
} from '../src/model/dominance.js';

/** Deterministic PRNG so failures reproduce. */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/** A random CFG: a spine 0 \u2192 1 \u2192 ... \u2192 n-1 (so most nodes are reachable) plus random extra edges, some unreachable nodes. */
function randomCFG(r) {
  const n = 2 + Math.floor(r() * 9);
  const nodes = Array.from({ length: n }, (_, i) => ({ id: `N${i}`, x: i * 40, y: i * 40, side: 'r' }));
  const edges = [];
  const add = (a, b) => edges.some(([x, y]) => x === a && y === b) || edges.push([a, b]);
  for (let i = 0; i + 1 < n; i++) if (r() < 0.8) add(`N${i}`, `N${i + 1}`);
  // No edge into the entry: a CFG's entry has no predecessors (compilers add a fresh entry block if needed).
  for (let k = 0; k < n * 1.5; k++) add(`N${Math.floor(r() * n)}`, `N${1 + Math.floor(r() * (n - 1))}`);
  return { entry: 'N0', exit: `N${n - 1}`, nodes, edges };
}

test('Cooper & Torczon example: Dom sets, idoms, frontiers', () => {
  const { dom } = dominators(CFG);
  assert.deepEqual(dom, {
    B0: ['B0'], B1: ['B0', 'B1'], B2: ['B0', 'B1', 'B2'], B3: ['B0', 'B1', 'B3'], B4: ['B0', 'B1', 'B3', 'B4'],
    B5: ['B0', 'B1', 'B5'], B6: ['B0', 'B1', 'B5', 'B6'], B7: ['B0', 'B1', 'B5', 'B7'], B8: ['B0', 'B1', 'B5', 'B8'],
  });
  const idom = idoms(CFG, dom);
  assert.deepEqual(idom, { B0: null, B1: 'B0', B2: 'B1', B3: 'B1', B4: 'B3', B5: 'B1', B6: 'B5', B7: 'B5', B8: 'B5' });
  assert.deepEqual(frontiers(CFG, idom).df, { B0: [], B1: ['B1'], B2: ['B3'], B3: ['B1'], B4: [], B5: ['B3'], B6: ['B7'], B7: ['B3'], B8: ['B7'] });
  assert.deepEqual(phiPlacement(frontiers(CFG, idom).df, ['B2', 'B7']).phis, ['B3', 'B1']);
  assert.deepEqual(backEdges(CFG, dom), [['B3', 'B1']]);
  assert.deepEqual(naturalLoop(CFG, ['B3', 'B1']), ['B1', 'B2', 'B3', 'B5', 'B6', 'B7', 'B8']);
  const rev = reverse(CFG);
  assert.deepEqual(idoms(rev, dominators(rev).dom), { B4: null, B3: 'B4', B1: 'B3', B0: 'B1', B2: 'B3', B7: 'B3', B5: 'B7', B6: 'B7', B8: 'B7' });
});

test('random CFGs: iterative sets = brute force, idoms = Cooper-Harvey-Kennedy, DF = definition, DF+ closed', () => {
  for (let seed = 1; seed <= 400; seed++) {
    const r = rng(seed);
    const cfg = randomCFG(r);
    const { dom } = dominators(cfg);
    const reach = rpo(cfg);
    for (const n of cfg.nodes) {
      for (const d of cfg.nodes) {
        assert.equal(dom[n.id]?.includes(d.id) ?? false, dominatesBrute(cfg, d.id, n.id), `seed ${seed}: ${d.id} dom ${n.id}`);
      }
    }
    const idom = idoms(cfg, dom);
    for (const n of reach) assert.equal(idom[n], chkIdoms(cfg)[n], `seed ${seed}: idom(${n})`);
    // Dom(n) is the dominator-tree path from the entry to n.
    for (const n of reach) {
      const path = [];
      for (let x = n; x != null; x = idom[x]) path.push(x);
      assert.deepEqual([...path].sort(), [...dom[n]].sort());
    }
    const { df } = frontiers(cfg, idom);
    assert.deepEqual(df, frontiersByDefinition(cfg, dom), `seed ${seed}`);
    // DF+ of a random set: contains DF of every def and of every phi, and nothing more is needed.
    const defs = reach.filter(() => r() < 0.3);
    const { phis } = phiPlacement(df, defs);
    for (const x of [...defs, ...phis]) for (const y of df[x]) assert.ok(phis.includes(y));
    assert.equal(new Set(phis).size, phis.length);
  }
});

test('frames: every figure builds, labels match the model, ids stay put', () => {
  for (const cfg of [CFG, QUIZ]) {
    const run = dominators(cfg);
    const idom = idoms(cfg, run.dom);
    const df = frontiers(cfg, idom);
    const all = [...dominatorFrames(cfg, run), ...treeFrames(cfg, run), ...frontierFrames(cfg, idom, df), ...phiFrames(cfg, df.df, [cfg.nodes[2].id]), ...postFrames(cfg)];
    for (const f of all) {
      assert.ok(f.caption && !f.caption.includes('undefined'), f.caption);
      const ids = f.items.map((it) => it.id);
      assert.equal(new Set(ids).size, ids.length);
      for (const l of f.links) assert.ok(ids.includes(l.from) && ids.includes(l.to), l.id);
    }
    // The last dominator frame shows the final sets.
    const last = dominatorFrames(cfg, run).at(-1);
    for (const n of Object.keys(run.dom)) assert.equal(last.items.find((it) => it.id === `L${n}`).text, `{${run.dom[n].map((x) => x.replace(/^B(\d+)$/, '$1')).join(',')}}`);
  }
});
