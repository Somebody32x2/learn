/**
 * Huffman coding: model and frame builders (no DOM). Every figure and quiz answer in the Huffman
 * compartment comes from here.
 *
 *   frequencies(text)          [{ sym, f }] one entry per distinct character, sorted by character
 *   huffman(freqs)             { root, nodes, steps, codes, cost }   the greedy run, one step per merge
 *   encode(codes, text)        the bit string
 *   decode(root, bits)         { text, path }   path: one entry per bit (the node reached)
 *   twoQueueCost(freqs)        reference cost: the linear-time two-queue method on sorted frequencies
 *   forestFrame(forest, opts)  one frame: the trees in the queue, side by side, roots on top
 *   runFrames(freqs)           one frame per event of huffman(freqs), ending with the codes under the leaves
 *   decodeFrames(run, bits)    one frame per bit: walk down from the root, restart at every leaf
 *
 * Follows Goodrich & Tamassia: every character starts as a one-node tree in a priority queue keyed by
 * frequency; while the queue holds two or more trees, removeMin twice (T1, then T2) and insert a new tree
 * with T1 as its LEFT subtree and T2 as its RIGHT, keyed f(T1) + f(T2). A left edge is bit 0, a right edge
 * bit 1. Ties go to the tree created first (leaves are created in the order of `freqs`, merged trees after
 * them, in the order they are made), so every run is reproducible.
 *
 * A node is { id, sym?, f, left?, right? }; leaves have sym. Ids: leaves 0..d-1, merged nodes from d up.
 * Item ids (itemId): leaf `l<id>`, merged node `n<id>` (a leaf box and a merged circle never share an id, so
 * switching examples never reuses one shape for the other), code label under a leaf `c<id>`.
 * Link ids: `e<id>` (from a node's parent to the node; text '0' or '1').
 */

export const itemId = (n) => `${n.sym != null ? 'l' : 'n'}${n.id}`;

/** How a character is drawn: space and newline get visible stand-ins. */
export const show = (sym) => (sym === ' ' ? '\u2423' : sym === '\n' ? '\u21b5' : sym);

export function frequencies(text) {
  const count = new Map();
  for (const ch of text) count.set(ch, (count.get(ch) ?? 0) + 1);
  return [...count].sort(([a], [b]) => (a < b ? -1 : 1)).map(([sym, f]) => ({ sym, f }));
}

/** The lesson's examples. */
export const EXAMPLES = {
  abracadabra: { label: 'ABRACADABRA', freqs: frequencies('ABRACADABRA'), text: 'ABRACADABRA' },
  // CLRS's table (frequencies in thousands): a classic with one very common letter.
  clrs: {
    label: 'a\u2013f table',
    freqs: [
      { sym: 'a', f: 45 },
      { sym: 'b', f: 13 },
      { sym: 'c', f: 12 },
      { sym: 'd', f: 16 },
      { sym: 'e', f: 9 },
      { sym: 'f', f: 5 },
    ],
  },
  mississippi: { label: 'MISSISSIPPI RIVER', freqs: frequencies('MISSISSIPPI RIVER'), text: 'MISSISSIPPI RIVER' },
};

const byKey = (a, b) => (a.f === b.f ? a.id - b.id : a.f - b.f);

export function huffman(freqs) {
  if (freqs.length === 0) throw new Error('huffman: no characters');
  const nodes = freqs.map(({ sym, f }, id) => ({ id, sym, f }));
  let queue = [...nodes].sort(byKey);
  const steps = [{ kind: 'init', queue: [...queue] }];
  while (queue.length > 1) {
    const [t1, t2, ...rest] = queue;
    steps.push({ kind: 'remove', t1, t2, queue: [...queue] });
    const t = { id: nodes.length, f: t1.f + t2.f, left: t1, right: t2 };
    nodes.push(t);
    queue = [...rest, t].sort(byKey);
    steps.push({ kind: 'merge', t, queue: [...queue] });
  }
  const root = queue[0];
  const codes = {};
  const walk = (n, code) => {
    if (n.sym != null) codes[n.sym] = code || '0'; // one character alone: give it a 1-bit code anyway
    else {
      walk(n.left, `${code}0`);
      walk(n.right, `${code}1`);
    }
  };
  walk(root, '');
  const cost = freqs.reduce((s, { sym, f }) => s + f * codes[sym].length, 0);
  steps.push({ kind: 'done', queue: [root] });
  return { root, nodes, steps, codes, cost };
}

export const encode = (codes, text) => [...text].map((ch) => codes[ch]).join('');

export function decode(root, bits) {
  let text = '';
  const path = [];
  let n = root;
  for (const bit of bits) {
    if (root.sym != null) n = root; // single-node tree: every bit is the one character
    else n = bit === '0' ? n.left : n.right;
    path.push(n);
    if (n.sym != null) {
      text += n.sym;
      n = root;
    }
  }
  return { text, path };
}

/** Bits a fixed-length code needs per character for d distinct characters. */
export const fixedBits = (d) => Math.max(1, Math.ceil(Math.log2(d)));

/**
 * Reference cost from a different algorithm: sort the leaves, then merge from two FIFO queues (leaves,
 * merged trees), always taking the two smallest fronts. Merged weights come out nondecreasing, so this is
 * Huffman in O(d) after sorting. Its cost (sum of all merged weights) must equal huffman(freqs).cost.
 */
export function twoQueueCost(freqs) {
  const a = freqs.map((x) => x.f).sort((x, y) => x - y);
  const b = [];
  let i = 0;
  let j = 0;
  let cost = 0;
  const take = () => (j >= b.length || (i < a.length && a[i] <= b[j]) ? a[i++] : b[j++]);
  for (let k = 1; k < a.length; k++) {
    const w = take() + take();
    b.push(w);
    cost += w;
  }
  return a.length === 1 ? a[0] : cost;
}

/* ---------- frames ---------- */

const PITCH = 58; // between neighboring leaves
const GAP = 34; // extra room between trees of the forest
const LEVEL = 70;

/** Leaves of a tree, left to right. */
function leaves(n) {
  return n.sym != null ? [n] : [...leaves(n.left), ...leaves(n.right)];
}

/**
 * One frame. forest: the trees in the queue, in queue order. roles / tags keyed by item id.
 * codes: { sym: code } draws each leaf's code under it.
 */
export function forestFrame(forest, { roles = {}, tags = {}, codes, caption, badge } = {}) {
  const items = [];
  const links = [];
  const total = forest.reduce((s, t) => s + leaves(t).length, 0);
  let x = -((total - 1) * PITCH + (forest.length - 1) * GAP) / 2;
  const place = (n, depth) => {
    let nx;
    if (n.sym != null) {
      nx = x;
      x += PITCH;
    } else {
      const l = place(n.left, depth + 1);
      const r = place(n.right, depth + 1);
      nx = (l + r) / 2;
      links.push({ id: `e${n.left.id}`, from: itemId(n), to: itemId(n.left), text: '0' });
      links.push({ id: `e${n.right.id}`, from: itemId(n), to: itemId(n.right), text: '1' });
    }
    const y = depth * LEVEL;
    if (n.sym != null) {
      items.push({ id: itemId(n), x: nx, y, shape: 'rect', w: 40, h: 34, text: show(n.sym), sub: String(n.f) });
      if (codes) items.push({ id: `c${n.id}`, x: nx, y: y + 44, shape: 'label', text: codes[n.sym], cls: 'pointer', pick: false });
    } else items.push({ id: itemId(n), x: nx, y, text: String(n.f) });
    return nx;
  };
  for (const t of forest) {
    place(t, 0);
    x += GAP;
  }
  return { items, links, roles, tags, caption, badge };
}

const b = (s) => `<b>${s}</b>`;
const name = (t) => (t.sym != null ? `the leaf ${b(show(t.sym))} (${t.f})` : `the tree of weight ${b(t.f)}`);

export function runFrames(freqs, run = huffman(freqs)) {
  const d = freqs.length;
  const total = freqs.reduce((s, x) => s + x.f, 0);
  return run.steps.map((s) => {
    switch (s.kind) {
      case 'init':
        return forestFrame(s.queue, {
          caption: `${d} characters, ${d} one-node trees, each keyed by its frequency (the small number under it). All go into a priority queue: the forest is drawn in queue order, smallest first.`,
        });
      case 'remove':
        return forestFrame(s.queue, {
          roles: { [itemId(s.t1)]: 'visit', [itemId(s.t2)]: 'path' },
          tags: { [itemId(s.t1)]: ['T1'], [itemId(s.t2)]: ['T2'] },
          caption: `removeMin twice: T1 = ${name(s.t1)}, then T2 = ${name(s.t2)}. They are the two least frequent trees left.`,
        });
      case 'merge':
        return forestFrame(s.queue, {
          roles: { [itemId(s.t)]: 'new' },
          caption: `Join them under a new root of weight ${s.t.left.f} + ${s.t.right.f} = ${b(s.t.f)}: T1 on the left (edge 0), T2 on the right (edge 1). Insert it back. ${s.queue.length === 1 ? 'One tree left: it is the Huffman tree.' : `${s.queue.length} trees left.`}`,
        });
      case 'done': {
        const fixed = fixedBits(d) * total;
        return forestFrame(s.queue, {
          codes: run.codes,
          caption: `Read each code from the root down: 0 for every left edge, 1 for every right edge. Total: ${b(run.cost)} bits for all ${total} characters, against ${fixed} with a fixed ${fixedBits(d)}-bit code. The total is also the sum of the merged weights.`,
        });
      }
    }
  });
}

/** Walk the bits down the tree, one frame per bit. Needs a tree with at least two leaves. */
export function decodeFrames(run, bits) {
  const { root, codes } = run;
  const forest = [root];
  const { path } = decode(root, bits);
  const frames = [forestFrame(forest, { codes, caption: `Decode ${b(bits)}: start at the root and follow one edge per bit.` })];
  let out = '';
  let at = 0; // index of the first bit of the current character
  path.forEach((n, i) => {
    const roles = { [itemId(n)]: n.sym != null ? 'found' : 'visit' };
    // Every edge followed since the last leaf.
    let walk = root;
    for (let k = at; k <= i; k++) {
      walk = bits[k] === '0' ? walk.left : walk.right;
      roles[`e${walk.id}`] = 'path';
    }
    const read = `${bits.slice(0, at)}<b>${bits.slice(at, i + 1)}</b><span class="muted">${bits.slice(i + 1)}</span>`;
    if (n.sym != null) {
      out += n.sym;
      frames.push(forestFrame(forest, {
        codes,
        roles,
        caption: `Bit ${bits[i]}: ${read}. A leaf: output ${b(show(n.sym))}, then start again at the root. Decoded so far: ${b([...out].map(show).join(''))}.`,
      }));
      at = i + 1;
    } else {
      frames.push(forestFrame(forest, {
        codes,
        roles,
        caption: `Bit ${bits[i]}: go ${bits[i] === '0' ? 'left' : 'right'} to the node of weight ${n.f}: ${read}. Not a leaf yet, so no character ends here.`,
      }));
    }
  });
  return frames;
}
