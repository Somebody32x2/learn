import { h, p } from '../ui/dom.js';
import { Player } from '../ui/player.js';
import { figure, callout, segmented } from '../ui/figure.js';
import { checkpoint } from '../ui/quiz.js';
import { GeneralTree } from '../core/general.js';
import {
  orderFrames,
  levelFrames,
  levelArray,
  levelChild,
  levelParent,
  eulerFrames,
  totalFrames,
  evalFrames,
  binaryTree,
  outlineText,
  parenthetic,
  postorder,
  preorder,
  breadthFirst,
  subtreeSizes,
  eulerTour,
} from '../core/traverse.js';
import { bst, still, section } from './kit.js';

const SAMPLE = ['A', ['B', ['E'], ['F', ['J']]], ['C'], ['D', ['G'], ['H'], ['I']]];
const LEVEL_KEYS = [50, 30, 70, 20, 40, 80, 35];
const EXPR = ['\u00d7', ['+', '3', '1'], ['\u2212', '9', ['/', '8', '4']]];
const SIZES = { A: 1, B: 2, E: 5, F: 1, J: 8, C: 3, D: 1, G: 4, H: 6, I: 2 };
const QUIZ_TREE = ['K', ['L', ['P'], ['Q']], ['M', ['R', ['T'], ['U']]], ['N']];

const general = () => GeneralTree.parse(SAMPLE);
const roleOf = (nodes, role) => Object.fromEntries(nodes.map((n) => [n.id, role]));
const keyList = (nodes) => nodes.map((n) => n.key).join(', ');

function anatomy() {
  const g = general();
  const at = (k) => g.find(k);
  const leaves = g.nodes().filter((n) => g.isLeaf(n));
  const internal = g.nodes().filter((n) => !g.isLeaf(n));
  const D = at('D');
  const B = at('B');
  const J = at('J');
  const deepest = g.nodes().filter((n) => g.depth(n) === g.height());
  return [
    still(g, `A <b>general tree</b>. ${g.root.key} is the <b>root</b>, the one node without a parent. Every other node has exactly one parent, but a node may have any number of children.`, {
      roles: roleOf([g.root], 'found'),
    }),
    still(g, `${D.key} has ${D.children.length} children: ${keyList(D.children)}. Children of the same parent are <b>siblings</b>. This tree is <b>ordered</b>: the children have a first, second and third, drawn left to right.`, {
      roles: { ...roleOf(D.children, 'path'), [D.id]: 'visit' },
    }),
    still(g, `A node with no children is a <b>leaf</b> (also called <b>external</b>): ${keyList(leaves)}. A node with at least one child is <b>internal</b>: ${keyList(internal)}.`, {
      roles: roleOf(leaves, 'found'),
    }),
    still(g, `The <b>ancestors</b> of ${J.key} are ${keyList(g.ancestors(J))}: the node itself, its parent, and the parent\u2019s ancestors. Turned around, ${J.key} is a <b>descendant</b> of each of them.`, {
      roles: { ...roleOf(g.ancestors(J), 'path'), [J.id]: 'visit' },
    }),
    still(g, `The <b>subtree</b> rooted at ${B.key} is ${B.key} and all of its descendants: ${keyList(preorder(B))}. Any node of a tree is the root of a smaller tree.`, {
      roles: { ...roleOf(preorder(B), 'path'), [B.id]: 'visit' },
    }),
    still(g, `The <b>depth</b> of a node is its number of proper ancestors, the edges from the root down to it. ${g.root.key} has depth 0, ${B.key} depth ${g.depth(B)}, ${J.key} depth ${g.depth(J)}.`, {
      roles: { ...roleOf(g.ancestors(J), 'path'), [J.id]: 'visit' },
    }),
    still(
      g,
      `The <b>height</b> of a node counts edges on the longest path down to a leaf: a leaf has height 0, and any other node has 1 + the largest height among its children. ${D.key} has height ${g.height(D)}; the tree\u2019s height, its root\u2019s, is <b>${g.height()}</b>, which is also the largest depth (${keyList(deepest)}).`,
      { roles: { ...roleOf(g.ancestors(deepest[0]), 'path') } },
    ),
  ];
}

function linkedTable() {
  return h('div', { class: 'table-wrap reveal' }, h('table', { html: `
    <thead><tr><th>Operation</th><th>Linked general tree</th><th>Why</th></tr></thead>
    <tbody>
      <tr><td>root, parent(p), isRoot, isLeaf</td><td>O(1)</td><td>one stored link, or the size of the child list</td></tr>
      <tr><td>children(p)</td><td>O(c<sub>p</sub> + 1)</td><td>walks p\u2019s list of c<sub>p</sub> children</td></tr>
      <tr><td>depth(p)</td><td>O(d<sub>p</sub> + 1)</td><td>one parent step per ancestor</td></tr>
      <tr><td>height of the tree</td><td>O(n)</td><td>recursion touches each node once and each child list once</td></tr>
    </tbody>` }));
}

function arrayTable(tree) {
  const A = levelArray(tree.root);
  const cells = (f) => A.map((n, i) => `<td>${f(n, i)}</td>`).join('');
  return h('div', { class: 'table-wrap reveal' }, h('table', { html: `
    <tbody>
      <tr><th>index</th>${cells((_, i) => i)}</tr>
      <tr><th>A</th>${cells((n) => (n ? `<b>${n.key}</b>` : '\u2014'))}</tr>
    </tbody>` }));
}

const ORDER_OPTIONS = [
  { value: 'preorder', label: 'Preorder' },
  { value: 'postorder', label: 'Postorder' },
  { value: 'breadth-first', label: 'Breadth-first' },
  { value: 'inorder', label: 'Inorder' },
];

function traversalFigure() {
  const g = general();
  const b = bst(LEVEL_KEYS);
  const frames = (kind) => orderFrames(kind === 'inorder' ? b : g, kind);
  const body = h('div');
  const note = h('figcaption');
  const notes = {
    preorder: 'Preorder on the general tree. Dark: the node being visited; shaded: already visited.',
    postorder: 'Postorder on the general tree. A parent waits until its whole subtree is done.',
    'breadth-first': 'Breadth-first on the general tree. Yellow: children just added to the queue.',
    inorder: 'Inorder needs a left and a right side, so it is shown on a binary tree.',
  };
  const fig = figure(
    { title: 'Four traversals', tools: [segmented(ORDER_OPTIONS, 'preorder', (v) => ((note.innerHTML = notes[v]), player.load(frames(v))), { label: 'Traversal' })] },
    body,
  );
  fig.append(note);
  note.innerHTML = notes.preorder;
  const player = new Player(body, { frames: frames('preorder'), view: { height: 300 }, interval: 1100 });
  return fig;
}

function stepped(root, title, frames, height, note) {
  const f = figure({ title, note });
  root.append(f);
  new Player(f.querySelector('.fig-body'), { frames, view: { height }, interval: 1300 });
}

const QT = GeneralTree.parse(QUIZ_TREE);
const QF = 5;
const QM = QT.find('M');
/** How many pre visits the Euler tour has made when it meets M on the left and on the right. */
const QCOUNT = (() => {
  let count = 0;
  const at = {};
  for (const e of eulerTour(QT.root)) {
    if (e.when === 'pre') count++;
    if (e.node === QM) at[e.when] = count;
  }
  return at;
})();

const quiz = [
  {
    type: 'pick',
    id: 'traverse.postorder',
    prompt: 'Click the nodes in <b>postorder</b>, first to last.',
    ordered: true,
    labels: postorder(QT.root).map((_, i) => String(i + 1)),
    view: { height: 280 },
    build: () => ({ frame: still(QT), answer: postorder(QT.root).map((n) => n.id) }),
    explain: `Postorder finishes every subtree before its root: ${keyList(postorder(QT.root))}. The root comes last.`,
  },
  {
    type: 'mcq',
    id: 'traverse.bfs',
    prompt: 'The same tree: root K with children L, M, N; L has children P, Q; M has the child R; R has children T, U. What is its <b>breadth-first</b> order?',
    choices: [keyList(preorder(QT.root)), keyList(postorder(QT.root)), keyList(breadthFirst(QT.root).order), 'K, L, P, Q, M, N, R, T, U'],
    answer: 2,
    explain: 'Depth by depth, each depth left to right: K; then L, M, N; then P, Q, R; then T, U. The queue hands nodes out in the order they were discovered. The first choice is preorder, the second postorder.',
  },
  {
    type: 'mcq',
    id: 'traverse.parenthetic',
    prompt: 'Which string is the parenthetic representation of that tree?',
    choices: [parenthetic(QT.root), 'K (L, M, N) (P, Q) (R (T, U))', 'K (L (P, Q), M (R), T, U, N)', '(P, Q) L (T, U) R M N K'],
    answer: 0,
    explain: 'Each node is written as its key followed, if it has children, by their representations in parentheses, separated by commas. That is a preorder with punctuation around each child list.',
  },
  {
    type: 'mcq',
    id: 'traverse.level',
    prompt: `In the level numbering of a binary tree, a node has number f = ${QF}. What are the numbers of its parent and of its right child?`,
    choices: [
      `${levelParent(QF)} and ${levelChild(QF, 'left')}`,
      `${QF / 2} and ${2 * QF}`,
      `${levelParent(QF) + 1} and ${levelChild(QF, 'right') + 1}`,
      `${levelParent(QF)} and ${levelChild(QF, 'right')}`,
    ],
    answer: 3,
    explain: `Children of f are 2f + 1 (left) and 2f + 2 (right), so the right child is 2\u00b7${QF} + 2 = ${levelChild(QF, 'right')}. Going up undoes that: \u230a(${QF} \u2212 1)/2\u230b = ${levelParent(QF)}.`,
  },
  {
    type: 'mcq',
    id: 'traverse.space',
    prompt: 'Which traversal computes the total disk space of every folder in a file-system tree in one pass?',
    choices: ['Preorder', 'Postorder', 'Breadth-first', 'Inorder'],
    answer: 1,
    explain: 'A folder\u2019s total is its own size plus its children\u2019s totals, so every child must be finished before its parent: that is postorder.',
  },
  {
    type: 'mcq',
    id: 'traverse.euler',
    prompt: `In the same tree, an Euler tour adds 1 to a counter at every pre visit. When it meets M on the left, the counter becomes ${QCOUNT.pre}; when it meets M on the right, the counter is ${QCOUNT.post}. How many nodes are in M\u2019s subtree?`,
    choices: [String(QCOUNT.post - QCOUNT.pre), String(QCOUNT.pre), String(subtreeSizes(QT.root).get(QM)), 'It cannot be told from the counts'],
    answer: 2,
    explain: `Between M\u2019s pre visit and its post visit the tour counts exactly the rest of M\u2019s subtree. So size = ${QCOUNT.post} \u2212 ${QCOUNT.pre} + 1 = ${subtreeSizes(QT.root).get(QM)}: ${keyList(preorder(QM))}.`,
  },
];

export default {
  id: 'traversals',
  title: 'General trees and traversals',
  group: 'Foundations',
  blurb: 'Trees with any number of children, two ways to store a tree, and the walks that visit every node: preorder, postorder, breadth-first, inorder and the Euler tour, with what each is good for.',
  quiz,
  render(root) {
    root.append(
      p('A binary tree allows at most two children. A <b>general tree</b> drops that limit: there is one <b>root</b>, every other node has exactly one parent, and a node can have any number of children. Recursively, a tree is either empty, or a root together with a (possibly empty) list of subtrees whose roots are its children. File systems, organization charts and the outline of a document are all trees of this kind.'),
    );
    const f1 = figure({ title: 'Anatomy of a general tree', note: 'The same words as for binary trees, now with no limit on the number of children.' });
    root.append(f1);
    new Player(f1.querySelector('.fig-body'), { frames: anatomy(), view: { height: 300 } });
    root.append(
      callout(
        'note',
        'Two ways to count height',
        'Here height counts <b>edges</b>, so a leaf has height 0. The search-tree chapters show a key with no children as h1: they count the empty spots below a key as leaves of height 0, one edge further down. Same idea, shifted by one; differences of heights come out the same.',
      ),
      p('Computing the height with the recursive rule visits each node once and looks at each child once, so it takes O(n) time for the whole tree. The naive alternative, taking the depth of every leaf and keeping the largest, repeats the walk to the root for each leaf and can cost O(n<sup>2</sup>).'),
    );

    root.append(section('Storing a tree'));
    root.append(
      p('The usual representation is <b>linked</b>. A binary tree node stores its element and references to its <b>parent</b>, <b>left</b> child and <b>right</b> child (any of them null when absent). A general tree node can\u2019t have a fixed field per child, so it stores its element, its parent and a <b>list of its children</b>. Either way the space is O(n).'),
      linkedTable(),
      p('A binary tree can also live in an <b>array</b>, with no links at all. Give every position a <b>level number</b> f: f(root) = 0, and if p has number f then its left child is 2f + 1 and its right child is 2f + 2. Store the element at p in A[f(p)]. The parent of the position at f is at \u230a(f \u2212 1)/2\u230b.'),
    );
    const t = bst(LEVEL_KEYS);
    const f2 = figure({ title: 'Level numbering', note: 'The pill over a node is its level number, its index in the array below.' });
    root.append(f2);
    new Player(f2.querySelector('.fig-body'), { frames: levelFrames(t), view: { height: 300 }, interval: 1500 });
    root.append(arrayTable(t));
    root.append(
      p('Parent and child moves become arithmetic, which is fast and compact when the tree is <b>complete</b> (no gaps, as in a <a href="../heaps/">heap</a>). For other shapes the gaps cost space: the array\u2019s length is the largest level number plus one, and a chain of n right children needs 2<sup>n</sup> \u2212 1 cells for n nodes. Updates are also slow: removing a node and moving its child up shifts every descendant of that child to a new index, O(n) work, where the linked version changes one link.'),
    );

    root.append(section('Traversals'));
    root.append(
      p('A <b>traversal</b> visits every node once. "Visit" means whatever the task needs: print the element, add up a number, test a condition. The order is what tells traversals apart:'),
      h('ol', { class: 'steps reveal', html: `
        <li><b>Preorder</b>: visit the node, then traverse each child\u2019s subtree in order. Parents come before their descendants.</li>
        <li><b>Postorder</b>: traverse each child\u2019s subtree in order, then visit the node. Descendants come before their parent.</li>
        <li><b>Breadth-first</b>: all nodes of depth 0, then depth 1, and so on, each depth left to right. Not recursive: it uses a queue.</li>
        <li><b>Inorder</b> (binary trees only): left subtree, then the node, then the right subtree.</li>` }),
    );
    root.append(traversalFigure());
    root.append(
      p('Each of them runs in <b>O(n)</b> time: every node is visited once, and the work at a node beyond the recursive calls (or queue operations) is proportional to its number of children, which adds up to n \u2212 1 over the tree.'),
    );

    root.append(section('The Euler tour'));
    root.append(
      p('Preorder, inorder and postorder are three views of one walk. An <b>Euler tour</b> walks around the tree, tracing each edge down and back up, and meets every node on its left (a <b>pre visit</b>), from below between its subtrees (an <b>in visit</b>, binary trees only), and on its right (a <b>post visit</b>). Attaching an action to each kind of visit gives one traversal that can do the work of all three. Below, it prints an arithmetic expression from its expression tree with every pair of parentheses in place.'),
    );
    stepped(root, 'Printing an expression with an Euler tour', eulerFrames(binaryTree(EXPR)), 300, 'Read the tree left to right and you get the expression without parentheses: the drawing is inorder.');
    root.append(
      p('Visits that see a node twice can measure what lies between. Keep a counter that goes up at every pre visit: between a node\u2019s pre visit and its post visit, the tour counts exactly the rest of that node\u2019s subtree. So <b>subtree size = (count at post) \u2212 (count at pre) + 1</b>, for every node in one O(n) tour.'),
    );

    root.append(section('Applications'));
    root.append(
      p('<b>Preorder: outlines.</b> A document is a tree of chapters, sections and paragraphs, and a table of contents lists it in preorder. To indent each line by its depth, pass the depth down as a parameter (the root gets 0, each child its parent\u2019s depth + 1) instead of calling depth() at every node, which would cost O(n<sup>2</sup>) in a tall tree. Passing down the list of child numbers gives numbered labels as well:'),
      h('pre', { class: 'code reveal', text: outlineText(general().root) }),
      p('A preorder listing alone can\u2019t be turned back into the tree: it loses where each subtree ends. The <b>parenthetic representation</b> keeps it, writing a node\u2019s key and then its children\u2019s representations inside parentheses, separated by commas:'),
      h('pre', { class: 'code reveal', text: parenthetic(general().root) }),
      p('<b>Postorder: totals.</b> The disk space a folder uses is its own size plus the space of everything inside it. A node\u2019s total needs its children\u2019s totals, so it can only be computed after them.'),
    );
    const sized = general();
    stepped(root, 'Disk space, in postorder', totalFrames(sized, (n) => SIZES[n.key]), 300, 'The number in a node is its own size. The \u03a3 pill is its subtree\u2019s total, filled in when the node is visited.');
    root.append(p('<b>Postorder: evaluating an expression.</b> An operator can be applied only once both of its operands have values, so an expression tree is evaluated in postorder: leaves first, root last.'));
    stepped(root, 'Evaluating an expression tree', evalFrames(binaryTree(EXPR)), 300);
    root.append(
      callout(
        'key',
        'Which traversal when',
        '<b>Preorder</b> when a node must be handled before what is below it (outlines, copying a tree top-down). <b>Postorder</b> when a node needs results from below (totals, sizes, heights, evaluating expressions, deleting a tree). <b>Breadth-first</b> to go nearest-first, depth by depth (a game program looking at all moves before all replies). <b>Inorder</b> to read a binary tree left to right: in a binary search tree, the keys in sorted order. The <b>Euler tour</b> when a node needs work both before and after its subtree.',
      ),
    );
    root.append(checkpoint(quiz));
  },
};
