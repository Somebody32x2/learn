import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import {
  build, insert, remove, insertFrames, removeFrames, searchFrames, treeFrame, minKeys, maxKeys, minLevels, maxLevels, show,
} from '../model/b-trees.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const num = (n) => n.toLocaleString('en-US');

/* ---------- figures ---------- */

const SEQUENCES = {
  two4: { label: '(2,4) tree', d: 4, keys: [4, 6, 12, 15, 3, 5, 10, 8, 11, 13, 14, 17] },
  sorted: { label: 'Order 3, sorted keys', d: 3, keys: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  five: { label: 'Order 5', d: 5, keys: [20, 40, 10, 30, 15, 35, 7, 26, 18, 22, 5, 42, 13, 46, 27, 8, 32, 38, 24, 45, 25] },
};

function insertFigure() {
  let player;
  const host = h('div');
  const fig = figure(
    {
      title: 'Insertion: overflow, split, and a new root',
      wide: true,
      tools: [segmented(Object.entries(SEQUENCES).map(([value, s]) => ({ value, label: s.label })), 'two4', (v) => player.load(insertFrames(SEQUENCES[v].d, SEQUENCES[v].keys)), { label: 'Insert sequence' })],
      note: 'Each row of boxes is one node; a child hangs from the gap between the two keys that bound it. Gray: the nodes the search passed. Yellow: an overflowing node, its <span class="mono">up</span> key is the one that moves up. Blue: the key that just moved up. Sorted keys into an order-3 tree (a 2-3 tree) split the rightmost leaf over and over.',
    },
    host,
  );
  player = new Player(host, { frames: insertFrames(SEQUENCES.two4.d, SEQUENCES.two4.keys), view: { height: 330 } });
  return fig;
}

const DEL_TREE = build(SEQUENCES.two4.d, SEQUENCES.two4.keys);
const DEL_KEYS = [17, 12, 4, 14, 6];

function deleteFigure() {
  const host = h('div');
  const fig = figure(
    {
      title: 'Deletion: transfer and fusion in a (2,4) tree',
      wide: true,
      note: 'The tree the insertion figure built. Red, dashed: the key being deleted. Yellow: an underflowing node (an empty box is a node with no keys left). Green: a key that moved down from the parent.',
    },
    host,
  );
  new Player(host, { frames: removeFrames(DEL_TREE, DEL_KEYS), view: { height: 330 } });
  return fig;
}

const SEARCH_TREE = build(SEQUENCES.five.d, SEQUENCES.five.keys);
const SEARCH_KEYS = [27, 25, 33];

function searchFigure() {
  let player;
  const host = h('div');
  const fig = figure(
    {
      title: 'Search: one node read per level',
      wide: true,
      tools: [segmented(SEARCH_KEYS.map((k) => ({ value: k, label: `Search ${k}` })), SEARCH_KEYS[0], (k) => player.load(searchFrames(SEARCH_TREE, k)), { label: 'Key to find' })],
      note: 'The order-5 tree from the insertion figure. The blue key above a node shows which gap the search takes. 33 is not in the tree: an unsuccessful search always ends in a leaf.',
    },
    host,
  );
  player = new Player(host, { frames: searchFrames(SEARCH_TREE, SEARCH_KEYS[0]), view: { height: 330 } });
  return fig;
}

/* ---------- numbers for the text ---------- */

const N = 1e9;
const BLOCK = 4096; // bytes in a disk block
const ENTRY = 16; // an 8-byte key plus an 8-byte child pointer
const BLOCK_D = BLOCK / ENTRY;
const ORDERS = [4, 16, 128, BLOCK_D, 1024];

function levelsTable() {
  const rows = ORDERS.map((d) => `<tr><td class="mono">${d}${d === 4 ? ' (2,4)' : d === BLOCK_D ? ' (one 4 KB block)' : ''}</td><td class="mono">${minKeys(d)} to ${maxKeys(d)}</td><td class="mono">${minLevels(N, d)}</td><td class="mono">${maxLevels(N, d)}</td></tr>`).join('');
  return h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Order d</th><th>Keys per node (not the root)</th><th>Fewest levels</th><th>Most levels</th></tr></thead><tbody>
    <tr><td>binary search tree, perfectly balanced</td><td class="mono">1</td><td class="mono">${minLevels(N, 2)}</td><td class="mono">\u2014</td></tr>
    ${rows}
  </tbody>` }));
}

/* ---------- checkpoint ---------- */

const QD = 4;
const QTREE = build(QD, [10, 20, 30, 40, 50, 60, 70, 25, 35, 45, 55]);
const QINS = 27;
const qIns = insert(QTREE, QINS);
const qUps = qIns.steps.filter((s) => s.kind === 'split').map((s) => s.up);
const QDEL = 70;
const qDel = remove(QTREE, QDEL);
const qTransfer = qDel.steps.find((s) => s.kind === 'transfer');
const qLeaf = (tree, key) => {
  const find = (n) => (n.keys.includes(key) ? n : n.children.map(find).find(Boolean));
  return find(tree.root).keys;
};

const QO = 9;
const QN = 1e6;
const QDB = 100;
const qa = Math.ceil(QDB / 2);
const qL = maxLevels(QN, QDB);

const quiz = [
  {
    type: 'pick',
    id: 'b-trees.split',
    prompt: `A (2,4) tree: at most ${maxKeys(QD)} keys per node. Insert <b>${QINS}</b>. Click every key that moves <b>up</b> a level while the tree repairs itself.`,
    build: () => ({
      frame: treeFrame(QTREE),
      answer: qUps.map((k) => `k${k}`),
      after: treeFrame(qIns.tree, { roles: { [`k${QINS}`]: 'new' } }),
    }),
    view: { height: 300 },
    explain: () => {
      const [first, ...rest] = qIns.steps.filter((s) => s.kind === 'split');
      const m = first.m;
      return `${QINS} goes into the leaf [${show(qIns.steps[0].route.at(-1).keys)}], which then holds ${QD} keys, one too many. Key number ${m} of the ${QD}, <b>${first.up}</b>, moves up into the parent. ${rest.map((s) => `The parent now overflows in turn, and its key number ${m}, <b>${s.up}</b>, moves up into ${s.newRoot ? 'a brand-new root: the tree is one level taller' : 'its parent'}.`).join(' ')} Keys that only shift sideways, into the new right half of a split, stay on their level and do not count.`;
    },
  },
  {
    type: 'input',
    id: 'b-trees.minkeys',
    prompt: `A B-tree of order ${QO}: every node has at most ${QO} children. What is the fewest number of <b>keys</b> a node other than the root may hold?`,
    answers: [String(minKeys(QO))],
    placeholder: 'keys',
    explain: `<b>${minKeys(QO)}</b>. A non-root node has at least \u2308${QO}/2\u2309 = ${Math.ceil(QO / 2)} children, and a node with c children holds c \u2212 1 keys. (The root alone may have as few as 1 key.) The upper bound is ${maxKeys(QO)} keys. ${Math.ceil(QO / 2)} would be the minimum number of children, not keys.`,
  },
  {
    type: 'input',
    id: 'b-trees.levels',
    prompt: `A B-tree of order ${QDB} stores ${num(QN)} keys. At most how many <b>levels</b> can it have, that is, how many nodes can a search read in the worst case?`,
    answers: [String(qL)],
    placeholder: 'levels',
    explain: `<b>${qL}</b>. The sparsest tree with L levels has a root with 1 key and every other node with \u2308${QDB}/2\u2309 = ${qa} children, so it holds 2 \u00b7 ${qa}<sup>L\u22121</sup> \u2212 1 keys. For L = ${qL} that is ${num(2 * qa ** (qL - 1) - 1)} \u2264 ${num(QN)}, but ${qL + 1} levels would need ${num(2 * qa ** qL - 1)} keys. A perfectly balanced binary tree with the same keys has ${minLevels(QN, 2)} levels.`,
  },
  {
    type: 'pick',
    id: 'b-trees.transfer',
    prompt: `The same (2,4) tree. Delete <b>${QDEL}</b>: its leaf underflows. Click the two keys that move during the repair.`,
    build: () => ({
      frame: treeFrame(QTREE, { roles: { [`k${QDEL}`]: 'remove' } }),
      answer: [`k${qTransfer.down}`, `k${qTransfer.up}`],
      after: treeFrame(qDel.tree, { roles: { [`k${qTransfer.down}`]: 'new', [`k${qTransfer.up}`]: 'info' } }),
    }),
    view: { height: 260 },
    explain: `A <b>transfer</b>: the ${qTransfer.side} sibling [${show(qLeaf(QTREE, qTransfer.up))}] has ${qLeaf(QTREE, qTransfer.up).length} keys, more than the minimum ${minKeys(QD)}. The separating key <b>${qTransfer.down}</b> moves down from the parent into the underflowing leaf, and the sibling\u2019s ${qTransfer.side === 'left' ? 'largest' : 'smallest'} key <b>${qTransfer.up}</b> moves up to take its place. Moving ${qTransfer.up} straight across would break the order: it is ${qTransfer.side === 'left' ? 'smaller' : 'larger'} than ${qTransfer.down}, which separates the two leaves. No fusion is needed when a sibling can spare a key.`,
  },
  {
    type: 'mcq',
    id: 'b-trees.grow',
    prompt: 'Why are all the leaves of a B-tree always at the same depth?',
    choices: [
      'A rebalancing pass after every insertion moves leaves to the right level',
      'The tree only grows taller when the root splits and only shorter when an empty root is removed, which changes every root-to-leaf path by one',
      'New keys are always added in a new leaf one level below the deepest one',
      'Because d is large, the tree never gets more than two levels deep',
    ],
    answer: 1,
    explain: 'A split turns one node into two at the <b>same</b> level and pushes a key into the parent; only a root split adds a level, and it adds it above everything, so every leaf gets one deeper at once. Deletion mirrors this: fusions shrink nodes, and only removing an empty root takes a level away, again from every path. There is no separate rebalancing pass, and new keys go into an existing leaf, never a new level.',
  },
  {
    type: 'mcq',
    id: 'b-trees.disk',
    prompt: 'A database keeps its index on disk, where reading one block costs far more than any computation on it. Why does it choose a B-tree with a large order d (hundreds of children) rather than a balanced binary tree?',
    choices: [
      'A large order makes the comparisons inside a node cheaper',
      'Binary trees cannot store more keys than fit in memory',
      'One node fills one block, so each read brings in hundreds of keys and a search needs only O(log<sub>d</sub> n) block reads instead of O(log<sub>2</sub> n)',
      'B-trees never need to split or merge nodes when d is large',
    ],
    answer: 2,
    explain: `Reading a block costs the same whether it holds one key or hundreds, so pack a node into a block. With ${num(N)} keys a balanced binary tree needs ${minLevels(N, 2)} reads, an order-${BLOCK_D} B-tree at most ${maxLevels(N, BLOCK_D)}. The work inside a node actually grows (a binary search over up to d \u2212 1 keys), but it happens in memory. Splits and fusions still happen at any order, just rarely.`,
  },
];

export default {
  id: 'b-trees',
  title: 'B-trees',
  group: 'Balanced search trees',
  blurb: 'Search trees with many keys per node and every leaf at the same depth: split on overflow, transfer or fuse on underflow, and a search reads only O(log_d n) nodes. The index behind databases and file systems.',
  quiz,
  render(root) {
    root.append(
      p(`A balanced binary search tree such as an AVL tree finds a key among n in about log<sub>2</sub> n steps. That is fast while the tree is in memory. A database index or a file system directory is too big for memory and lives on disk, where data moves in <b>blocks</b> of a few kilobytes and one block read costs as much as hundreds of thousands of comparisons. Following one pointer per level, a balanced binary tree with a billion keys reads at least ${minLevels(N, 2)} blocks per search, each to look at a single key.`),
      p('The fix is to make each node as big as a block and put many keys in it. A node with d \u2212 1 keys splits the search space d ways, so the tree has about log<sub>d</sub> n levels: with d in the hundreds, three or four block reads find any key in a billion. A <b>B-tree</b> is such a multiway tree with rules that keep every node at least half full and every leaf at the same depth.'),
    );

    root.append(section('Multiway search trees'));
    root.append(
      p('In a <b>multiway search tree</b> an internal node with keys k<sub>1</sub> &lt; k<sub>2</sub> &lt; \u2026 &lt; k<sub>c\u22121</sub> has exactly <b>c children</b>. The keys split the line into c intervals and each child holds the keys of one interval: everything in the first child is less than k<sub>1</sub>, everything in child i lies between k<sub>i\u22121</sub> and k<sub>i</sub>, and everything in the last child is greater than k<sub>c\u22121</sub>. A binary search tree is the case c = 2.'),
      p('To search for k, look for it among the keys of the root. If it is not there, it falls into one gap; go to the child hanging from that gap and repeat. Reaching a leaf without finding k means k is not in the tree.'),
      p('The smallest interesting case is the <b>(2,4) tree</b> (also called a 2-3-4 tree): every node has 2, 3 or 4 children, so 1 to 3 keys, and all leaves are at the same depth. B-trees are the same idea with a bigger node.'),
    );

    root.append(section('B-trees of order d'));
    root.append(
      callout('key', 'The B-tree of order d', `<b>Size</b>: every node other than the root has between \u2308d/2\u2309 and d children, so between \u2308d/2\u2309 \u2212 1 and d \u2212 1 keys. The root has between 2 and d children (1 to d \u2212 1 keys), or is a single leaf. <b>Depth</b>: all leaves are at the same depth. In Goodrich and Tamassia\u2019s terms this is an (a, b) tree with a = \u2308d/2\u2309 and b = d; the (2,4) tree is the B-tree of order 4.`),
      p('The two rules together bound the height. A tree with L levels has a root with at least 2 children and below it nodes with at least a = \u2308d/2\u2309 children each, so at least 2a<sup>L\u22122</sup> leaves holding at least 2a<sup>L\u22121</sup> \u2212 1 keys. Turned around:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: '<tbody><tr><td class="mono">L \u2264 1 + log<sub>\u2308d/2\u2309</sub>((n + 1)/2)</td><td>levels of an order-d B-tree with n keys, so the height is O(log n / log d) = O(log<sub>d</sub> n). A full tree (every node with d \u2212 1 keys) has at least log<sub>d</sub>(n + 1) levels.</td></tr></tbody>' })),
      p(`For n = ${num(N)} keys:`),
      levelsTable(),
      callout('note', 'Other books count differently', 'The order here is the maximum number of children, as in Knuth and Goodrich and Tamassia. CLRS describes a B-tree by its <b>minimum degree</b> t: every node but the root has t to 2t children, which is order d = 2t. Some texts count keys instead of children. Check which convention a question uses before computing bounds.'),
    );

    root.append(section('Insertion: split on overflow'));
    root.append(
      p('A new key always goes into a <b>leaf</b>: search for it, and put it into the leaf where the search ends, in sorted position. If the leaf now holds d keys, one too many, it <b>overflows</b>. Split it: the key in position m = \u2308(d + 1)/2\u2309 moves up into the parent, the keys left of it stay, and the keys right of it form a new node, which becomes the parent\u2019s child just right of the key that moved up. The parent gained a key and may overflow too, so the split can repeat up the tree. When the root splits, the key moving up becomes a new root with one key.'),
      h('pre', { class: 'code reveal', html: `<span class="kw">Algorithm</span> insert(k):
  v \u2190 the leaf where the search for k ends
  add k to v in sorted position
  <span class="kw">while</span> v has d keys:                    <span class="cm">// overflow</span>
    m \u2190 \u2308(d + 1)/2\u2309
    v\u2032 \u2190 a new node with keys k<sub>m+1</sub>, \u2026, k<sub>d</sub> of v and the children right of k<sub>m</sub>
    keep k<sub>1</sub>, \u2026, k<sub>m\u22121</sub> in v
    <span class="kw">if</span> v is the root:
      make a new root with the single key k<sub>m</sub> and children v, v\u2032
      <span class="kw">return</span>                          <span class="cm">// the tree is one level taller</span>
    insert k<sub>m</sub> into parent(v), with v\u2032 as the child right of it
    v \u2190 parent(v)` }),
      p('Step through three runs. The (2,4) example ends with a split that climbs all the way to the root.'),
    );
    root.append(insertFigure());
    root.append(
      callout('key', 'Why all leaves stay at one depth', 'A split never moves a node to another level: it turns one node into two side by side and pushes one key up. The only way the tree gets taller is a root split, which adds a level <b>above</b> everything, so every root-to-leaf path grows by one at the same moment. Both halves of a split hold at least \u2308d/2\u2309 \u2212 1 keys (the d keys minus the one that moves up, divided as evenly as possible), so the size rule holds too.'),
    );

    root.append(section('Deletion: transfer or fusion'));
    root.append(
      p('Deleting from a leaf is the easy case. To delete a key from an internal node, first swap it with its <b>predecessor</b>, the largest key in the subtree to its left (step once into the left child, then always into the last child until a leaf). The predecessor fits in the gap: it is larger than everything left of it and smaller than everything right. Now the key to delete sits in a leaf, and removing it from a leaf disturbs no child pointers.'),
      p('If the leaf is left with fewer than \u2308d/2\u2309 \u2212 1 keys it <b>underflows</b>. Look at its adjacent siblings:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<tbody>
        <tr><td><b>Transfer</b></td><td>A sibling has more than the minimum. The parent\u2019s key that separates the two moves down into the underflowing node, and the sibling\u2019s nearest key moves up to replace it (with an internal node, the sibling\u2019s nearest child moves over too). Done: no other node changed size.</td></tr>
        <tr><td><b>Fusion</b></td><td>Every adjacent sibling has exactly the minimum. Merge the node with a sibling, pulling the separating key down from the parent between them. The merged node has at most 2(\u2308d/2\u2309 \u2212 1) \u2264 d \u2212 1 keys, so it fits. The parent lost a key and may underflow: repeat there.</td></tr>
      </tbody>` })),
      p('A fusion that empties the root (a root with no keys and one child) removes it: the tree is one level shorter, again for every leaf at once. The figure starts from the tree the (2,4) insertions built and tries the left sibling first, then the right.'),
    );
    root.append(deleteFigure());
    root.append(
      callout('warn', 'Transfer before fusion', 'Always check the siblings for a spare key first. A transfer fixes the underflow on the spot; a fusion takes a key away from the parent and can cascade to the root. Fusing with a sibling that has keys to spare is not only wasteful, it can break the size rule: the merged node would get (\u2308d/2\u2309 \u2212 2) + 1 + (more than \u2308d/2\u2309 \u2212 1) keys, which can be more than d \u2212 1.'),
    );

    root.append(section('Search, disk transfers and running time'));
    root.append(
      p(`A search reads one node per level. Inside a node it can binary search the up to d \u2212 1 keys in O(log d) time, but on disk the cost that matters is the number of <b>block transfers</b> (I/Os), and that is the number of levels. A 4 KB block with ${ENTRY}-byte entries (an 8-byte key and an 8-byte child pointer) holds about ${BLOCK_D} of them, so d \u2248 ${BLOCK_D}, and ${num(N)} keys fit in at most ${maxLevels(N, BLOCK_D)} levels. The root and often the level below stay cached in memory, leaving a couple of disk reads per search.`),
    );
    root.append(searchFigure());
    root.append(
      p('For n keys in a B-tree of order d:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Operation</th><th>Block transfers</th><th>Computation</th></tr></thead><tbody>
        <tr><td><b>search</b></td><td class="mono">O(log<sub>d</sub> n)</td><td class="mono">O(log d \u00b7 log<sub>d</sub> n) = O(log n)</td></tr>
        <tr><td><b>insert</b>: search, then at most one split per level</td><td class="mono">O(log<sub>d</sub> n)</td><td class="mono">O(d log<sub>d</sub> n)</td></tr>
        <tr><td><b>remove</b>: search, swap, then at most one fusion per level and one transfer</td><td class="mono">O(log<sub>d</sub> n)</td><td class="mono">O(d log<sub>d</sub> n)</td></tr>
        <tr><td>space</td><td colspan="2" class="mono">O(n): every node but the root is at least half full, so there are O(n/d) blocks</td></tr>
      </tbody>` })),
      p('A split or fusion copies O(d) keys within memory, hence the factor d in the computation; the number of blocks touched is still a constant per level.'),
      callout('note', 'B+ trees', 'Real databases and file systems mostly use a variant, the <b>B+ tree</b>: all keys and records live in the leaves, internal nodes hold only copies of keys as signposts, and the leaves are linked left to right. Internal nodes then fit even more children per block, and a range query (all keys between x and y) finds x and walks along the leaf list.'),
    );

    root.append(checkpoint(quiz));
  },
};
