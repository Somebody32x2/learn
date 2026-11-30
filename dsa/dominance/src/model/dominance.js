/**
 * Dominance in control-flow graphs: model and frame builders (no DOM). Every figure and quiz answer in the
 * Dominance compartment comes from here.
 *
 * A CFG is { entry, exit, nodes: [{ id, x, y, side }], edges: [[from, to]] }. x, y place the node in the CFG
 * drawing; side ('l' or 'r') is where its label goes. Node order (the order of `nodes`) is the order sets are
 * printed in and the order of children in a dominator tree.
 *
 *   rpo(cfg)                       reverse postorder of the nodes reachable from the entry (DFS, successors in edge order)
 *   dominators(cfg)                { dom, steps }  the iterative data-flow algorithm: Dom(n) = {n} \u222a \u2229 Dom(p) over preds p
 *   dominatesBrute(cfg, d, n)      reference: d dominates n iff n cannot be reached from the entry once d is deleted
 *   idoms(cfg, dom)                { [n]: idom(n) }  (the entry maps to null)
 *   chkIdoms(cfg)                  reference: Cooper, Harvey & Kennedy's "simple, fast" algorithm (intersect by RPO number)
 *   frontiers(cfg, idom)           { df, steps }   DF by walking runners up the dominator tree from each join node's preds
 *   frontiersByDefinition(cfg, dom) reference: DF(n) = { y : n dominates a pred of y and n does not strictly dominate y }
 *   phiPlacement(df, defs)         { phis, steps }  iterated dominance frontier DF+(defs): where SSA needs \u03c6-functions
 *   reverse(cfg)                   the reverse CFG (every edge flipped, entry and exit swapped): post-dominance is dominance there
 *   backEdges(cfg, dom), naturalLoop(cfg, [tail, head])
 *   cfgFrame(cfg, opts)            one frame: the CFG with a label beside every node
 *   treeFrame(cfg, idom, opts)     one frame: the dominator tree (nodes glide there from the CFG; same item ids)
 *   dominatorFrames, treeFrames, frontierFrames, phiFrames, postFrames: the step-throughs of the lesson
 *
 * Conventions follow Cooper & Torczon (Engineering a Compiler) and Cooper, Harvey & Kennedy (2001): every node
 * dominates itself; d strictly dominates n if d dominates n and d \u2260 n; idom(n) is the strict dominator of n
 * closest to n. The entry has no predecessors (a compiler adds a fresh entry block when it would). Unreachable
 * nodes are left out of every set and every tree.
 *
 * Item ids: node `v<id>`, its label `L<id>`, a caption-like label `note`. Link ids: CFG edge `e<from>-<to>`,
 * dominator-tree edge `t<id>` (from idom(id) to id). An edge that is both keeps both ids: they are different links.
 */

/** Cooper & Torczon's example: a loop B1..B3 with an if-then-else (B5 to B6 or B8) inside one branch. */
export const CFG = {
  entry: 'B0',
  exit: 'B4',
  nodes: [
    { id: 'B0', x: 0, y: 0, side: 'r' },
    { id: 'B1', x: 0, y: 80, side: 'r' },
    { id: 'B2', x: -150, y: 170, side: 'l' },
    { id: 'B3', x: -150, y: 440, side: 'l' },
    { id: 'B4', x: -150, y: 530, side: 'l' },
    { id: 'B5', x: 130, y: 170, side: 'r' },
    { id: 'B6', x: 60, y: 260, side: 'l' },
    { id: 'B7', x: 130, y: 350, side: 'r' },
    { id: 'B8', x: 200, y: 260, side: 'r' },
  ],
  edges: [
    ['B0', 'B1'],
    ['B1', 'B2'],
    ['B1', 'B5'],
    ['B2', 'B3'],
    ['B5', 'B6'],
    ['B5', 'B8'],
    ['B6', 'B7'],
    ['B8', 'B7'],
    ['B7', 'B3'],
    ['B3', 'B4'],
    ['B3', 'B1'],
  ],
};

/** The checkpoints' graph: a loop B..F with a diamond C/D/E and a side path D \u2192 G \u2192 F. */
export const QUIZ = {
  entry: 'A',
  exit: 'H',
  nodes: [
    { id: 'A', x: 0, y: 0, side: 'r' },
    { id: 'B', x: 0, y: 80, side: 'r' },
    { id: 'C', x: -90, y: 170, side: 'l' },
    { id: 'D', x: 90, y: 170, side: 'r' },
    { id: 'E', x: -30, y: 260, side: 'l' },
    { id: 'G', x: 150, y: 260, side: 'r' },
    { id: 'F', x: 40, y: 350, side: 'r' },
    { id: 'H', x: 40, y: 440, side: 'r' },
  ],
  edges: [
    ['A', 'B'],
    ['B', 'C'],
    ['B', 'D'],
    ['C', 'E'],
    ['D', 'E'],
    ['D', 'G'],
    ['E', 'F'],
    ['G', 'F'],
    ['F', 'B'],
    ['F', 'H'],
  ],
};

/* ---------- graph basics ---------- */

const ids = (cfg) => cfg.nodes.map((n) => n.id);
export const succs = (cfg, n) => cfg.edges.filter(([a]) => a === n).map(([, b]) => b);
export const preds = (cfg, n) => cfg.edges.filter(([, b]) => b === n).map(([a]) => a);

/** Sort a list of node ids into node order. */
const ordered = (cfg, list) => ids(cfg).filter((id) => list.includes(id));

/** Nodes reachable from `from`, never entering `banned`. */
function reach(cfg, from, banned = null) {
  const seen = new Set();
  const stack = from === banned ? [] : [from];
  while (stack.length) {
    const n = stack.pop();
    if (seen.has(n)) continue;
    seen.add(n);
    for (const s of succs(cfg, n)) if (s !== banned && !seen.has(s)) stack.push(s);
  }
  return seen;
}

export function rpo(cfg) {
  const seen = new Set();
  const post = [];
  const dfs = (n) => {
    seen.add(n);
    for (const s of succs(cfg, n)) if (!seen.has(s)) dfs(s);
    post.push(n);
  };
  dfs(cfg.entry);
  return post.reverse();
}

/* ---------- dominators ---------- */

export function dominatesBrute(cfg, d, n) {
  if (!reach(cfg, cfg.entry).has(n)) return false;
  return d === n || !reach(cfg, cfg.entry, d).has(n);
}

/**
 * The iterative algorithm. Dom(entry) = {entry}; every other reachable node starts at "all nodes" and is
 * recomputed in reverse postorder until a whole round changes nothing.
 * Steps: init; visit { n, round, preds, before, after, changed }; round { round, changed: [nodes] }.
 */
export function dominators(cfg) {
  const order = rpo(cfg);
  const all = new Set(order);
  const dom = Object.fromEntries(order.map((n) => [n, n === cfg.entry ? new Set([n]) : new Set(all)]));
  const snap = () => Object.fromEntries(order.map((n) => [n, ordered(cfg, [...dom[n]])]));
  const steps = [{ kind: 'init', dom: snap(), order }];
  for (let round = 1; ; round++) {
    const changedNodes = [];
    for (const n of order) {
      if (n === cfg.entry) continue;
      const ps = preds(cfg, n).filter((p) => all.has(p));
      const before = ordered(cfg, [...dom[n]]);
      let meet = null;
      for (const p of ps) meet = meet ? new Set([...meet].filter((x) => dom[p].has(x))) : new Set(dom[p]);
      const next = new Set([n, ...(meet ?? [])]);
      const changed = next.size !== dom[n].size || [...next].some((x) => !dom[n].has(x));
      dom[n] = next;
      if (changed) changedNodes.push(n);
      steps.push({ kind: 'visit', n, round, preds: ps, before, after: ordered(cfg, [...next]), changed, dom: snap() });
    }
    steps.push({ kind: 'round', round, changed: changedNodes, dom: snap() });
    if (!changedNodes.length) break;
  }
  return { dom: snap(), steps, order };
}

/** idom(n): the strict dominator of n that every other strict dominator of n dominates (the one with the largest Dom set). */
export function idoms(cfg, dom) {
  const out = {};
  for (const n of Object.keys(dom)) {
    const strict = dom[n].filter((d) => d !== n);
    out[n] = strict.length ? strict.reduce((best, d) => (dom[d].length > dom[best].length ? d : best)) : null;
  }
  return out;
}

/** Cooper, Harvey & Kennedy: idoms directly, intersecting dominator-tree paths by reverse-postorder number. */
export function chkIdoms(cfg) {
  const order = rpo(cfg);
  const num = Object.fromEntries(order.map((n, i) => [n, i]));
  const idom = { [cfg.entry]: cfg.entry };
  const intersect = (a, b) => {
    while (a !== b) {
      while (num[a] > num[b]) a = idom[a];
      while (num[b] > num[a]) b = idom[b];
    }
    return a;
  };
  for (let changed = true; changed; ) {
    changed = false;
    for (const n of order) {
      if (n === cfg.entry) continue;
      const ps = preds(cfg, n).filter((p) => idom[p] != null);
      let d = ps[0];
      for (const p of ps.slice(1)) d = intersect(p, d);
      if (idom[n] !== d) {
        idom[n] = d;
        changed = true;
      }
    }
  }
  idom[cfg.entry] = null;
  return idom;
}

/** Children of every node in the dominator tree, in node order. */
export function treeChildren(cfg, idom) {
  const kids = Object.fromEntries(Object.keys(idom).map((n) => [n, []]));
  for (const n of ids(cfg)) if (idom[n] != null) kids[idom[n]].push(n);
  return kids;
}

/** Back edges: edges whose head dominates their tail. Each one closes a natural loop. */
export const backEdges = (cfg, dom) => cfg.edges.filter(([a, b]) => dom[a]?.includes(b));

/** The natural loop of back edge tail \u2192 head: the head plus every node that reaches the tail without passing the head. */
export function naturalLoop(cfg, [tail, head]) {
  const body = new Set([head]);
  const stack = [tail];
  while (stack.length) {
    const n = stack.pop();
    if (body.has(n)) continue;
    body.add(n);
    stack.push(...preds(cfg, n));
  }
  return ordered(cfg, [...body]);
}

/* ---------- dominance frontiers ---------- */

/**
 * Cooper, Harvey & Kennedy's frontier algorithm. For every join node b (two or more preds) and every pred p of
 * b: walk a runner from p up the dominator tree, adding b to DF(runner), until the runner reaches idom(b).
 * Steps: join { b, preds }; add { b, p, runner }; stop { b, p, runner } (runner = idom(b)); done.
 */
export function frontiers(cfg, idom) {
  const df = Object.fromEntries(Object.keys(idom).map((n) => [n, []]));
  const steps = [];
  const snap = () => Object.fromEntries(Object.entries(df).map(([n, s]) => [n, ordered(cfg, s)]));
  for (const b of ids(cfg)) {
    if (!(b in idom)) continue;
    const ps = preds(cfg, b).filter((p) => p in idom);
    if (ps.length < 2) continue;
    steps.push({ kind: 'join', b, preds: ps, df: snap() });
    for (const p of ps) {
      let runner = p;
      while (runner !== idom[b]) {
        const fresh = !df[runner].includes(b);
        if (fresh) df[runner].push(b);
        steps.push({ kind: 'add', b, p, runner, fresh, df: snap() });
        runner = idom[runner];
      }
      steps.push({ kind: 'stop', b, p, runner, df: snap() });
    }
  }
  steps.push({ kind: 'done', df: snap() });
  return { df: snap(), steps };
}

export function frontiersByDefinition(cfg, dom) {
  const df = {};
  for (const n of Object.keys(dom)) {
    df[n] = ordered(cfg, Object.keys(dom).filter((y) => preds(cfg, y).some((p) => dom[p]?.includes(n)) && !(dom[y].includes(n) && y !== n)));
  }
  return df;
}

/**
 * Where a variable assigned in the blocks `defs` needs \u03c6-functions: the iterated dominance frontier.
 * A worklist starts with the defining blocks; every block that gets a \u03c6 is itself a new definition.
 * Steps: init { work }; take { n, adds: [blocks newly given a \u03c6], work, phis }; done.
 */
export function phiPlacement(df, defs) {
  const phis = [];
  const work = [...defs];
  const queued = new Set(defs);
  const steps = [{ kind: 'init', work: [...work], phis: [] }];
  while (work.length) {
    const n = work.shift();
    const adds = [];
    for (const y of df[n]) {
      if (phis.includes(y)) continue;
      phis.push(y);
      adds.push(y);
      if (!queued.has(y)) {
        queued.add(y);
        work.push(y);
      }
    }
    steps.push({ kind: 'take', n, adds, work: [...work], phis: [...phis] });
  }
  steps.push({ kind: 'done', phis: [...phis] });
  return { phis, steps };
}

/* ---------- post-dominance ---------- */

/** Flip every edge and swap entry and exit. Layout is kept, so the drawing does not move. */
export function reverse(cfg) {
  return { ...cfg, entry: cfg.exit, exit: cfg.entry, edges: cfg.edges.map(([a, b]) => [b, a]), reversed: !cfg.reversed };
}

/* ---------- frames ---------- */

const W = 46;
const H = 32;
const LABEL_DX = 62;

/** "{B0, B1}" sets print as "{0,1}" when every name is B<number>, else as "{A,B}". */
export function setText(list, all) {
  if (all && list.length === all.length && list.length > 2) return 'all';
  return `{${list.map((n) => n.replace(/^B(\d+)$/, '$1')).join(',')}}`;
}

/**
 * The CFG. labels: { [id]: text } beside each node (sides from the layout). roles / tags keyed by item id
 * (`v<id>`) or link id (`e<a>-<b>`). dim: nodes to fade.
 */
export function cfgFrame(cfg, { labels = {}, roles = {}, tags = {}, extraLinks = [], caption, badge } = {}) {
  const items = [];
  const links = [];
  for (const n of cfg.nodes) {
    items.push({ id: `v${n.id}`, x: n.x, y: n.y, shape: 'rect', w: W, h: H, text: n.id });
    if (labels[n.id] != null) items.push({ id: `L${n.id}`, x: n.x + (n.side === 'l' ? -LABEL_DX : LABEL_DX), y: n.y, shape: 'label', text: labels[n.id], pick: false });
  }
  for (const [a, b] of cfg.edges) {
    // Edges that run upward in the drawing (back edges; downward ones in a reverse CFG) curve, on the same side either way.
    const up = cfg.nodes.find((n) => n.id === b).y < cfg.nodes.find((n) => n.id === a).y;
    const curved = cfg.reversed ? !up : up;
    links.push({ id: `e${a}-${b}`, from: `v${a}`, to: `v${b}`, directed: true, bend: curved ? (cfg.reversed ? -40 : 40) : 0 });
  }
  links.push(...extraLinks);
  return { items, links, roles, tags, caption, badge };
}

const LEVEL = 86;
const PITCH = 112;

/** x, y of every node in the dominator tree drawing, centered on the CFG drawing so the camera barely moves. */
export function treeLayout(cfg, idom) {
  const kids = treeChildren(cfg, idom);
  const pos = {};
  let x = 0;
  const place = (n, depth) => {
    if (!kids[n].length) {
      pos[n] = { x, y: depth * LEVEL };
      x += PITCH;
    } else {
      kids[n].forEach((c) => place(c, depth + 1));
      pos[n] = { x: (pos[kids[n][0]].x + pos[kids[n].at(-1)].x) / 2, y: depth * LEVEL };
    }
  };
  place(cfg.entry, 0);
  const xs = cfg.nodes.map((n) => n.x);
  const shift = (Math.min(...xs) + Math.max(...xs)) / 2 - (x - PITCH) / 2;
  for (const n of Object.keys(pos)) pos[n].x += shift;
  return pos;
}

/**
 * The dominator tree: same node ids as the CFG frame. jEdges: also draw the CFG edges that are not tree edges
 * (dashed and curved), the ones dominance frontiers are made of.
 */
export function treeFrame(cfg, idom, { labels = {}, roles = {}, tags = {}, jEdges = false, caption, badge } = {}) {
  const pos = treeLayout(cfg, idom);
  const items = [];
  const links = [];
  for (const n of cfg.nodes) {
    if (!pos[n.id]) continue;
    const { x, y } = pos[n.id];
    items.push({ id: `v${n.id}`, x, y, shape: 'rect', w: W, h: H, text: n.id });
    if (labels[n.id] != null) items.push({ id: `L${n.id}`, x: x + 60, y, shape: 'label', text: labels[n.id], pick: false });
  }
  for (const n of Object.keys(pos)) if (idom[n] != null) links.push({ id: `t${n}`, from: `v${idom[n]}`, to: `v${n}` });
  if (jEdges) {
    for (const [a, b] of cfg.edges) {
      if (!pos[a] || !pos[b] || idom[b] === a) continue;
      // Between blocks on one level, curve below them (clear of the labels beside the blocks).
      const bend = pos[a].y === pos[b].y ? 34 * Math.sign(pos[b].x - pos[a].x) : pos[b].x >= pos[a].x ? -28 : 28;
      links.push({ id: `e${a}-${b}`, from: `v${a}`, to: `v${b}`, directed: true, cls: 'jedge', bend });
    }
  }
  return { items, links, roles, tags, caption, badge };
}

const b = (s) => `<b>${s}</b>`;
const list = (xs) => (xs.length ? xs.join(', ') : 'none');
const set = (xs) => `{${xs.join(', ')}}`;

/** The iterative algorithm. Later rounds that change nothing collapse to one frame. */
export function dominatorFrames(cfg, run = dominators(cfg)) {
  const all = run.order;
  const labels = (dom) => Object.fromEntries(Object.entries(dom).map(([n, s]) => [n, setText(s, all)]));
  const frames = [];
  for (const s of run.steps) {
    if (s.kind === 'init') {
      frames.push(cfgFrame(cfg, {
        labels: labels(s.dom),
        roles: { [`v${cfg.entry}`]: 'found' },
        caption: `Start: Dom(${cfg.entry}) = {${cfg.entry}}: only the entry itself dominates the entry. Every other node starts at <b>all</b> nodes, the most it could be. Visit the nodes in reverse postorder (${run.order.join(', ')}), so a node usually comes after its predecessors.`,
      }));
    } else if (s.kind === 'visit' && (s.round === 1 || s.changed)) {
      const roles = { [`v${s.n}`]: 'visit' };
      for (const p of s.preds) {
        roles[`v${p}`] = 'path';
        roles[`e${p}-${s.n}`] = 'path';
      }
      frames.push(cfgFrame(cfg, {
        labels: labels(s.dom),
        roles,
        badge: `round ${s.round}`,
        caption: `${b(s.n)}: Dom(${s.n}) = {${s.n}} \u222a ${s.preds.map((p) => `Dom(${p})`).join(' \u2229 ')} = ${b(set(s.after))}. ${s.preds.length > 1 ? `A node dominates ${s.n} only if it dominates <em>every</em> way in, so intersect over all ${s.preds.length} predecessors.` : `${s.n} has one predecessor: whatever dominates ${s.preds[0]} dominates ${s.n}.`}${s.changed ? '' : ' No change.'}`,
      }));
    } else if (s.kind === 'round') {
      frames.push(cfgFrame(cfg, {
        labels: labels(s.dom),
        badge: `round ${s.round}`,
        caption: s.changed.length
          ? `End of round ${s.round}: ${list(s.changed)} changed, so go around again.`
          : `Round ${s.round} recomputes every node and <b>nothing changes</b>: the sets are final. ${s.round === 2 ? 'Reverse postorder made one round enough here (the loop\u2019s back edge only fed in "all", which the intersection ignores); the second round just confirms it.' : ''}`,
      }));
    }
  }
  return frames;
}

const dimEdges = (cfg) => Object.fromEntries(cfg.edges.map(([a, b]) => [`e${a}-${b}`, 'dim']));

/** CFG, then idom edges over it, then the nodes glide into the dominator tree. */
export function treeFrames(cfg, run = dominators(cfg)) {
  const idom = idoms(cfg, run.dom);
  const idomLinks = Object.keys(idom).filter((n) => idom[n] != null).map((n) => ({ id: `t${n}`, from: `v${idom[n]}`, to: `v${n}`, cls: 'idom', bend: 14 }));
  const rel = Object.keys(idom).filter((n) => idom[n] != null).map((n) => `idom(${n}) = ${idom[n]}`);
  return [
    cfgFrame(cfg, { labels: Object.fromEntries(Object.entries(run.dom).map(([n, s]) => [n, setText(s)])), caption: 'The finished Dom sets. For each node, its <b>immediate dominator</b> is the strict dominator closest to it: the one whose own Dom set is the largest.' }),
    cfgFrame(cfg, {
      labels: Object.fromEntries(Object.keys(idom).map((n) => [n, idom[n] ? `idom ${idom[n]}` : 'entry'])),
      extraLinks: idomLinks,
      roles: { ...dimEdges(cfg), ...Object.fromEntries(idomLinks.map((l) => [l.id, 'found'])) },
      caption: `Draw an edge from idom(n) to n for every node (green): ${rel.join(', ')}. Each node except the entry gets exactly one, so the edges form a tree.`,
    }),
    treeFrame(cfg, idom, {
      roles: Object.fromEntries(idomLinks.map((l) => [l.id, 'found'])),
      caption: `The <b>dominator tree</b>. Dom(n) is exactly the path from ${cfg.entry} down to n, so ancestor = dominator. ${idom.B3 === 'B1' ? 'Note B3: it is reached from B2 and from B7, so neither dominates it, and its parent in the tree is B1, which is not one of its predecessors.' : ''}`,
    }),
  ];
}

/** The runner algorithm, drawn on the dominator tree with the other CFG edges dashed. */
export function frontierFrames(cfg, idom, run = frontiers(cfg, idom)) {
  const labels = (df) => Object.fromEntries(Object.entries(df).map(([n, s]) => [n, `DF ${setText(s)}`]));
  const F = (s, o) => treeFrame(cfg, idom, { jEdges: true, labels: labels(s.df), ...o });
  const frames = [F({ df: run.steps[0]?.df ?? run.df }, {
    caption: 'The dominator tree (solid) with the CFG edges that are not tree edges (dashed). Every DF set starts empty. Only <b>join nodes</b>, with two or more predecessors, can be in a frontier.',
  })];
  for (const s of run.steps) {
    const roles = { [`v${s.b}`]: 'info' };
    const tags = { [`v${s.b}`]: ['join'] };
    if (s.kind === 'join') {
      for (const p of s.preds) roles[`e${p}-${s.b}`] = 'path';
      frames.push(F(s, { roles, tags, caption: `${b(s.b)} is a join node: predecessors ${list(s.preds)}. Its idom is ${b(idom[s.b])}. From each predecessor, walk up the dominator tree and stop at ${idom[s.b]}: every node passed dominates a way into ${s.b} but not ${s.b} itself.` }));
    } else if (s.kind === 'add') {
      roles[`v${s.runner}`] = 'visit';
      roles[`v${idom[s.b]}`] = 'found';
      roles[`e${s.p}-${s.b}`] = 'path';
      tags[`v${s.runner}`] = ['runner'];
      frames.push(F(s, { roles, tags, caption: `Runner at ${b(s.runner)} (from predecessor ${s.p}): ${s.runner} \u2260 idom(${s.b}) = ${idom[s.b]}, so ${s.b} is where ${s.runner}\u2019s dominance ends. ${s.fresh ? `Add it: ${b(`DF(${s.runner}) = ${set(s.df[s.runner])}`)}.` : `It is already in DF(${s.runner}).`} Move the runner up to idom(${s.runner}) = ${idom[s.runner]}.` }));
    } else if (s.kind === 'stop') {
      roles[`v${s.runner}`] = 'found';
      roles[`e${s.p}-${s.b}`] = 'path';
      tags[`v${s.runner}`] = ['stop'];
      frames.push(F(s, { roles, tags, caption: `Runner at ${b(s.runner)} = idom(${s.b}): ${s.runner} strictly dominates ${s.b}, and so does everything above it. Stop this walk.` }));
    } else if (s.kind === 'done') {
      const nonempty = Object.entries(s.df).filter(([, v]) => v.length).map(([n, v]) => `DF(${n}) = ${set(v)}`);
      frames.push(F(s, { caption: `Done: ${nonempty.join(', ')}; every other frontier is empty. Each walk was at most the height of the tree, and the walks cover each frontier entry once (plus one stop each).` }));
    }
  }
  return frames;
}

/** \u03c6-placement with the worklist, on the CFG. defs: the blocks that assign the variable. */
export function phiFrames(cfg, df, defs, variable = 'x', run = phiPlacement(df, defs)) {
  const frames = [];
  const label = (phis) => Object.fromEntries(cfg.nodes.map((n) => [n.id, [defs.includes(n.id) ? `${variable} \u2190 \u2026` : '', phis.includes(n.id) ? `${variable} \u2190 \u03c6` : ''].filter(Boolean).join(' \u00b7 ')]));
  const base = (phis) => {
    const roles = {};
    for (const d of defs) roles[`v${d}`] = 'info';
    for (const p of phis) roles[`v${p}`] = 'new';
    return roles;
  };
  for (const s of run.steps) {
    if (s.kind === 'init') {
      frames.push(cfgFrame(cfg, { labels: label([]), roles: base([]), caption: `${variable} is assigned in ${list(defs)} (blue). Where two different values of ${variable} can meet, SSA form needs a \u03c6-function. Worklist: ${list(s.work)}.` }));
    } else if (s.kind === 'take') {
      const roles = base(s.phis);
      roles[`v${s.n}`] = 'visit';
      frames.push(cfgFrame(cfg, {
        labels: label(s.phis),
        roles,
        caption: `Take ${b(s.n)}: DF(${s.n}) = ${set(df[s.n])}. ${s.adds.length ? `Put ${variable} \u2190 \u03c6(\u2026) at the start of ${b(list(s.adds))} (green). A \u03c6 is a new assignment of ${variable}, so ${s.adds.length === 1 ? 'that block goes' : 'those blocks go'} on the worklist too.` : df[s.n].length ? 'Those blocks already have a \u03c6.' : 'Nothing to add.'} Worklist: ${list(s.work)}.`,
      }));
    } else {
      frames.push(cfgFrame(cfg, { labels: label(s.phis), roles: base(s.phis), caption: `Worklist empty. \u03c6-functions for ${variable} go in ${b(list(s.phis))}: the <b>iterated dominance frontier</b> DF<sup>+</sup>(${list(defs)}). Nowhere else can two values of ${variable} meet.` }));
    }
  }
  return frames;
}

/** Post-dominators: the reverse CFG's dominators, then the post-dominator tree. */
export function postFrames(cfg) {
  const rev = reverse(cfg);
  const run = dominators(rev);
  const ipdom = idoms(rev, run.dom);
  const labels = Object.fromEntries(Object.entries(run.dom).map(([n, s]) => [n, setText(s)]));
  const links = Object.keys(ipdom).filter((n) => ipdom[n] != null).map((n) => ({ id: `t${n}`, from: `v${ipdom[n]}`, to: `v${n}`, cls: 'idom', bend: 14 }));
  return [
    cfgFrame(cfg, { caption: `The CFG again, exit ${b(cfg.exit)}. A node p <b>post-dominates</b> n if every path from n to the exit passes through p.` }),
    cfgFrame(rev, { roles: { [`v${rev.entry}`]: 'found' }, caption: `Flip every edge. Paths from n to the exit become paths from the exit to n, so post-dominators of the CFG are exactly the dominators of this <b>reverse CFG</b>, with ${rev.entry} as its entry.` }),
    cfgFrame(rev, { labels, caption: `Run the same algorithm on the reverse CFG. These are the post-dominator sets PDom(n).` }),
    cfgFrame(rev, {
      labels: Object.fromEntries(Object.keys(ipdom).map((n) => [n, ipdom[n] ? `ipdom ${ipdom[n]}` : 'exit'])),
      extraLinks: links,
      roles: { ...dimEdges(rev), ...Object.fromEntries(links.map((l) => [l.id, 'found'])) },
      caption: `Immediate post-dominators: ${Object.keys(ipdom).filter((n) => ipdom[n]).map((n) => `ipdom(${n}) = ${ipdom[n]}`).join(', ')}.`,
    }),
    treeFrame(rev, ipdom, { roles: Object.fromEntries(links.map((l) => [l.id, 'found'])), caption: `The <b>post-dominator tree</b>, rooted at the exit. ${ipdom.B1 ? `B1 branches to B2 or B5, and the two ways meet again at ${ipdom.B1}: that is ipdom(B1).` : ''}` }),
  ];
}
