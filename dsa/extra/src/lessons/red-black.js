import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, toggle, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import {
  GT_KEYS, INSERT_CASES, REMOVE_CASES, buildFrames, fixes, flip, fromKeys, height, insert,
  keysOf, minKeys, maxKeys, rbFrame, remove, size, twoFourFrames, kid,
} from '../model/red-black.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const MAX_KEYS = 20; // wider trees stop fitting a phone screen

/* ---------- figures ---------- */

function twoFourFigure() {
  const host = h('div');
  const fig = figure(
    {
      title: 'A red-black tree is a (2,4) tree in disguise',
      wide: true,
      note: `The tree from inserting ${GT_KEYS.join(', ')}. Dark nodes are black, light ones red, the small squares are the null leaves. Step forward to merge every black node with its red children.`,
    },
    host,
  );
  new Player(host, { frames: twoFourFrames(fromKeys(GT_KEYS)), view: { height: 400 } });
  return fig;
}

function insertCaseFigure() {
  let player;
  const host = h('div');
  const load = (c) => player.load(insert(fromKeys(INSERT_CASES[c].keys), INSERT_CASES[c].key, { nil: true }).frames);
  const fig = figure(
    {
      title: 'Repairing a double red',
      wide: true,
      tools: [segmented(Object.entries(INSERT_CASES).map(([value, c]) => ({ value, label: c.label })), 'line', load, { label: 'Example' })],
      note: 'The pills name the nodes as in the pseudo-code: x the new red node, y its parent, z its grandparent, u the uncle (y\u2019s sibling). A small square is a null leaf, and it counts as black. The last example is Goodrich & Tamassia\u2019s: inserting 17 recolors once, then restructures.',
    },
    host,
  );
  player = new Player(host, { frames: [], view: { height: 400 } });
  load('line');
  return fig;
}

const SEQUENCES = {
  gt: { label: 'Textbook', keys: GT_KEYS },
  up: { label: 'Ascending 1\u201312', keys: Array.from({ length: 12 }, (_, i) => i + 1) },
  mixed: { label: 'Mixed', keys: [50, 20, 80, 10, 30, 25, 27, 90, 85, 60, 26, 28] },
};

function buildFigure() {
  let nil = false;
  let tree = null;
  let action = () => buildFrames(SEQUENCES.gt.keys, { nil });
  let player;
  const host = h('div');
  const note = h('span', { class: 'muted' });
  const run = (next) => {
    action = next;
    const res = action();
    tree = res.tree;
    note.textContent = '';
    player.load(res.frames);
  };
  const field = h('input', { class: 'key-input', type: 'text', inputmode: 'numeric', placeholder: 'key', 'aria-label': 'Key', style: 'width: 70px', onkeydown: (e) => e.key === 'Enter' && op(insert) });
  const op = (fn) => {
    const k = Number(field.value.trim());
    if (!field.value.trim() || !Number.isInteger(k) || k < 0 || k > 999) return void (note.textContent = 'A whole number from 0 to 999, please.');
    if (fn === insert && size(tree) >= MAX_KEYS && !keysOf(tree).includes(k)) return void (note.textContent = `At most ${MAX_KEYS} keys; remove some first.`);
    const base = tree;
    run(() => fn(base, k, { nil }));
    field.select();
  };
  const fig = figure(
    {
      title: 'Build a red-black tree',
      wide: true,
      tools: [
        segmented(Object.entries(SEQUENCES).map(([value, s]) => ({ value, label: s.label })), 'gt', (v) => run(() => buildFrames(SEQUENCES[v].keys, { nil })), { label: 'Insert sequence' }),
        toggle('Null leaves', nil, (v) => ((nil = v), run(action))),
      ],
      note: 'Step through a whole sequence of insertions, or type a key to insert into (or remove from) the tree the steps end with. Ascending keys would make a plain binary search tree a path of height 12; here the height stays small.',
    },
    host,
    h(
      'div',
      { class: 'input-row', style: 'margin-top: 12px; flex-wrap: wrap' },
      field,
      h('button', { class: 'btn small', text: 'Insert', onclick: () => op(insert) }),
      h('button', { class: 'btn ghost small', text: 'Remove', onclick: () => op(remove) }),
      h('button', { class: 'btn ghost small', text: 'Empty tree', onclick: () => run(() => ({ tree: null, frames: [rbFrame(null, { caption: 'An empty tree. Type a key and press Insert.' })] })) }),
      note,
    ),
  );
  player = new Player(host, { frames: [], view: { height: 400 } });
  run(action);
  return fig;
}

function removeCaseFigure() {
  let player;
  const host = h('div');
  const load = (c) => player.load(remove(fromKeys(REMOVE_CASES[c].keys), REMOVE_CASES[c].key).frames);
  const fig = figure(
    {
      title: 'Removal and the double black',
      wide: true,
      tools: [segmented(Object.entries(REMOVE_CASES).map(([value, c]) => ({ value, label: c.label })), 'case1', load, { label: 'Example' })],
      note: 'Pills: v the node removed, r the child that takes its place (a null leaf if v had none), y r\u2019s sibling, z their parent, x a child of y; s the inorder successor, del the key being removed.',
    },
    host,
  );
  player = new Player(host, { frames: [], view: { height: 420 } });
  load('case1');
  return fig;
}

/* ---------- checkpoint ---------- */

const Q_KEYS = [30, 15, 60, 10, 20, 50, 70, 40, 55, 80];
const qTree = fromKeys(Q_KEYS);
const Q_FLIP = 50;
const qBad = flip(qTree, Q_FLIP);
const qFix = fixes(qBad);
const redKids = (t, k) => {
  let n = t;
  while (n.key !== k) n = k < n.key ? n.left : n.right;
  return [n.left, n.right].filter((c) => c && c.red).map((c) => c.key);
};
const parentOf = (t, k) => {
  let p = null;
  for (let n = t; n.key !== k; n = k < n.key ? n.left : n.right) p = n;
  return p;
};
const qParent = parentOf(qBad, Q_FLIP);

const Q_INS = 45;
const qIns = insert(qTree, Q_INS);
const colorsOf = (t, o = {}) => (t ? (colorsOf(t.left, o), (o[t.key] = t.red), colorsOf(t.right, o), o) : o);
const qBefore = colorsOf(qTree);
const qAfter = colorsOf(qIns.tree);
const qChanged = keysOf(qTree).filter((k) => qBefore[k] !== qAfter[k]);
const qSteps = qIns.steps;
const qRecolor = qSteps.find((s) => s.kind === 'recolor');
const qRestr = qSteps.find((s) => s.kind === 'restructure');
const name = (red) => (red ? 'red' : 'black');

const UP_N = 8;
let upTree = null;
const upLog = [];
for (let k = 1; k <= UP_N; k++) {
  const r = insert(upTree, k);
  upTree = r.tree;
  upLog.push({ k, restructures: r.restructures, recolorings: r.recolorings });
}
const upRestructures = upLog.reduce((s, x) => s + x.restructures, 0);
const upList = (f) => upLog.filter(f).map((x) => x.k).join(', ') || 'none';

const QD = 3;

const quiz = [
  {
    type: 'pick',
    id: 'red-black.wrong',
    prompt: 'Exactly one node in this tree has the wrong color. Click it.',
    build: () => ({ frame: rbFrame(qBad), answer: qFix.map(kid), after: rbFrame(qTree) }),
    view: { height: 300 },
    explain: `<b>${qFix.join(', ')}</b>. As drawn, ${Q_FLIP} is red, and so are its parent ${qParent.key} and its children ${redKids(qBad, Q_FLIP).join(' and ')}: ${1 + redKids(qBad, Q_FLIP).length} double reds at once. Making ${Q_FLIP} black removes all of them, and every path through it gets back the black node it was missing. Flipping its parent or one of its children instead fixes one double red at most, leaves the others, and changes the black count of some paths only.`,
  },
  {
    type: 'pick',
    id: 'red-black.recolored',
    prompt: `Insert <b>${Q_INS}</b> into this tree and repair it. Compare the colors at the end with the colors now: click every node that was already in the tree and ends up with a <b>different</b> color.`,
    build: () => ({ frame: rbFrame(qTree), answer: qChanged.map(kid), after: rbFrame(qIns.tree, { tags: { [kid(Q_INS)]: ['new'] } }) }),
    view: { height: 320 },
    explain: `<b>${qChanged.join(', ')}</b>. ${Q_INS} goes in red under ${qRecolor.y}, which is red: a double red, and the uncle ${qRecolor.u} is red, so Case 2 recolors (${qRecolor.y} and ${qRecolor.u} black, ${qRecolor.z} red). Now ${qRecolor.z} and its parent ${qRestr.y} are both red, and ${qRestr.y}\u2019s sibling is black: Case 1, restructure(${qRestr.x}) makes ${qRestr.b} the root of the subtree, black, with ${qRestr.a} and ${qRestr.c} red.${qBefore[qRecolor.z] === qAfter[qRecolor.z] ? ` ${qRecolor.z} turned red and then black again, so in the end it has its old color.` : ''} Before \u2192 after: ${qChanged.map((k) => `${k} ${name(qBefore[k])} \u2192 ${name(qAfter[k])}`).join(', ')}.`,
  },
  {
    type: 'input',
    id: 'red-black.ascending',
    prompt: `Insert the keys 1, 2, 3, \u2026, ${UP_N} in that order into an empty red-black tree. How many trinode restructures happen in total?`,
    answers: [String(upRestructures)],
    placeholder: 'restructures',
    explain: `<b>${upRestructures}</b>. Each new key is the largest so far, so it always lands at the right end of the tree. Restructures happen when inserting ${upList((x) => x.restructures)}${upLog.some((x) => x.restructures && x.recolorings) ? ` (for ${upList((x) => x.restructures && x.recolorings)} only after a recolor moved the double red up)` : ''}; the other insertions only recolor or need nothing. Never more than one per insertion, and the tree ends with height ${height(upTree)} for ${UP_N} keys, where a plain binary search tree would be a path of height ${UP_N}. Try it in the build figure with the Ascending sequence.`,
  },
  {
    type: 'input',
    id: 'red-black.min-keys',
    prompt: `Every path from the root of a red-black tree down to a null leaf passes exactly <b>${QD}</b> black nodes. What is the <b>smallest</b> number of keys the tree can hold?`,
    answers: [String(minKeys(QD))],
    placeholder: 'keys',
    explain: `<b>${minKeys(QD)}</b>: all nodes black, a perfect tree of height ${QD}, 2<sup>${QD}</sup> \u2212 1 keys. With fewer, some path would be shorter. In (2,4) terms: a (2,4) tree of height ${QD} made of 2-nodes only. The most is ${maxKeys(QD)} = 4<sup>${QD}</sup> \u2212 1, all 4-nodes: alternating black and red levels, height ${2 * QD}. This is the bound behind the height: n \u2265 2<sup>d</sup> \u2212 1 means d \u2264 log\u2082(n + 1), and the height is at most 2d.`,
  },
  {
    type: 'mcq',
    id: 'red-black.double-black',
    prompt: 'During a removal, r is double black and its sibling y is <b>red</b>. What does the algorithm do?',
    choices: [
      'Color y black and stop',
      'An adjustment: restructure so that y becomes the parent of z, color y black and z red; r then has a black sibling, and Case 1 or Case 2 finishes',
      'Recolor y and z, then move the double black up to z',
      'Nothing: a red sibling means the black counts already match',
    ],
    answer: 1,
    explain: 'A red y says nothing about whether its children can lend a black, so first turn the picture around: y rises above z, y black and z red, and every path keeps its black count. r is still double black, but now its sibling is one of y\u2019s old children, which is black, so Case 1 (restructure) or Case 2 (recolor) applies, and Case 2 then stops at once because z is red. Coloring y black and stopping would add a black to y\u2019s paths only.',
  },
  {
    type: 'mcq',
    id: 'red-black.vs-avl',
    prompt: 'AVL trees and red-black trees both give O(log n) search, insert and remove. Which statement is true?',
    choices: [
      'Red-black trees are never taller than AVL trees with the same keys',
      'A red-black insertion can need \u0398(log n) restructures',
      'A red-black insertion does at most one restructure and a removal at most two; an AVL removal can need one at every level, \u0398(log n)',
      'Red-black trees need no rotations at all, only recolorings',
    ],
    answer: 2,
    explain: 'Insertion: Case 1 restructures and stops, Case 2 only recolors, so at most one restructure. Removal: at most one adjustment and one restructure. The recolorings can climb O(log n) levels, but they only flip bits. AVL trees are more tightly balanced (height below about 1.44 log n, against 2 log n here), so their searches can be a little shorter, but an AVL removal may restructure at every level on the way up.',
  },
];

export default {
  id: 'red-black',
  title: 'Red-black trees',
  group: 'Balanced search trees',
  blurb: 'Balance a binary search tree with one bit per node: a color. Height at most 2 log(n + 1), at most one restructure per insertion, and a hidden (2,4) tree.',
  quiz,
  render(root) {
    root.append(
      p('An AVL tree stays balanced by storing a height in every node and restructuring whenever two sibling subtrees differ by more than one. A <b>red-black tree</b> gets the same O(log n) guarantees with less information, one bit per node, its <b>color</b>, and a looser rule. The payoff is that updates touch the shape of the tree less: an insertion does at most one trinode restructure, a removal at most two.'),
      p('Red-black trees are the balanced search tree behind Java\u2019s <span class="mono">TreeMap</span>, most C++ <span class="mono">std::map</span> implementations and many parts of the Linux kernel, its process scheduler among them. This chapter uses Goodrich & Tamassia\u2019s presentation: the same x, y, z and restructure(x) as AVL trees.'),
    );

    root.append(section('Four properties'));
    root.append(
      p('Treat every null child as an <b>external node</b>, a null leaf with no key. A red-black tree is a binary search tree whose nodes are colored red or black so that:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<tbody>
        <tr><td><b>Root property</b></td><td>The root is black.</td></tr>
        <tr><td><b>External property</b></td><td>Every null leaf is black.</td></tr>
        <tr><td><b>Red property</b></td><td>The children of a red node are black: no two reds in a row.</td></tr>
        <tr><td><b>Depth property</b></td><td>All null leaves have the same <b>black depth</b>: the number of black nodes on the path from the root down to them.</td></tr>
      </tbody>` })),
      p('That common black depth is the tree\u2019s <b>black height</b>. Red nodes are free in the count, but the red property keeps them sparse. The cleanest way to see why these rules balance the tree is to look at the groups they form:'),
    );
    root.append(twoFourFigure());
    root.append(
      p('A black node together with its red children is a node of a <b>(2,4) tree</b>: no red child is a 2-node (one key), one red child a 3-node, two red children a 4-node. The depth property says every (2,4) leaf is at the same depth, which is exactly how (2,4) trees stay balanced. Going the other way, any (2,4) tree turns into a red-black tree: make the middle key of each node black and the others its red children (a 3-node can lean either way, so the red-black tree is not unique).'),
      callout('key', 'Height at most 2 log\u2082(n + 1)', 'Let d be the black height. Drop the red nodes and you are left with a (2,4) tree of height d, whose every node has at least 2 children, so it holds at least 2<sup>d</sup> \u2212 1 keys: n \u2265 2<sup>d</sup> \u2212 1, so d \u2264 log\u2082(n + 1). On any path from the root to a null leaf there are d black nodes, and red nodes never come two in a row (and the root is black), so there are at most d red ones. Every path is at most 2d \u2264 2 log\u2082(n + 1) nodes long. Searching is plain BST search, so it takes O(log n).'),
    );

    root.append(section('Insertion'));
    root.append(
      p('Insert the key as in a binary search tree, in a new node x that replaces the null leaf where the search ended, and color x <b>red</b>. A red node adds no black to any path, so the depth property survives. The only thing that can break is the red property: if x\u2019s parent y is red too, we have a <b>double red</b>. Then y is not the root, its parent z is black (the tree was valid before), and everything depends on y\u2019s sibling u, the <b>uncle</b>:'),
      h('pre', { class: 'code reveal', html: `<span class="kw">Algorithm</span> insert(k):
  x \u2190 a new <b>red</b> node with key k, at the null leaf where the search for k ends
  <span class="kw">if</span> x is the root: color x black; <span class="kw">return</span>
  <span class="kw">while</span> x is red <span class="kw">and</span> its parent y is red:       <span class="cm">// double red</span>
    z \u2190 parent of y;  u \u2190 sibling of y
    <span class="kw">if</span> u is black:                           <span class="cm">// Case 1 (a null leaf counts as black)</span>
      b \u2190 restructure(x)                      <span class="cm">// the middle key of x, y, z takes z's place</span>
      color b black, its children a and c red
      <span class="kw">return</span>
    <span class="kw">else</span>:                                     <span class="cm">// Case 2: u is red</span>
      color y and u black
      <span class="kw">if</span> z is the root: <span class="kw">return</span>                <span class="cm">// the root stays black</span>
      color z red;  x \u2190 z                     <span class="cm">// the double red may now be at z</span>` }),
    );
    root.append(insertCaseFigure());
    root.append(
      callout('key', 'Why the two cases work, in (2,4) terms', '<b>Case 1</b>, black uncle: z, y and x all belong to one (2,4) node that has room (u is outside it), it is just drawn the wrong way. restructure(x) redraws it as b with a and c as red children, a proper 3- or 4-node; the black count of every path is unchanged and the repair is over. <b>Case 2</b>, red uncle: z, y and u already form a 4-node, and x makes it overflow into a 5-node. Recoloring is the <b>split</b>: y and u become two separate nodes and z moves up into its parent\u2019s node, where it may cause another overflow, two levels higher.'),
      p('Each Case 2 moves the problem up two levels, so there are O(log n) recolorings at most, and the first Case 1 ends the insertion. So an insertion does <b>at most one restructure</b>, O(1) pointer changes. Build some trees yourself:'),
    );
    root.append(buildFigure());
    root.append(
      callout('warn', 'Pitfalls', 'Look at the <b>uncle</b>, not at x\u2019s sibling. A missing uncle is a null leaf, which is black: that is Case 1, not \u201cno uncle, nothing to do\u201d. In Case 2 the grandparent turns red only if it is not the root; the root stays black, and that is the one moment the black height grows.'),
    );

    root.append(section('Removal'));
    root.append(
      p('Removal starts as in a binary search tree. If the key\u2019s node has two children, copy its inorder successor into it and remove the successor\u2019s node instead, so the node v actually removed has at least one null child. v\u2019s other child r (a node or a null leaf) takes its place. Then:'),
      h('ul', { class: 'reveal', html: `
        <li>If v was <b>red</b>, no path lost a black node: done.</li>
        <li>If v was black and r is <b>red</b>, color r black: the paths through r get their black back. Done.</li>
        <li>Otherwise every path through r is one black short. Call r <b>double black</b>, one extra black still to place, and look at r\u2019s sibling y and their parent z:
          <ul>
            <li><b>Case 1</b>: y is black and has a red child x. <b>restructure(x)</b>; the middle node b takes z\u2019s place and z\u2019s old color, a and c become black, and so does r. The red x turned black on r\u2019s side, which supplies the missing black. Done.</li>
            <li><b>Case 2</b>: y is black and both its children are black. <b>Recolor</b>: y becomes red, which takes a black off y\u2019s side too, so the shortage moves up to z. If z was red, color it black: done. If z was black, z is now double black; repeat one level up (at the root the extra black is simply dropped).</li>
            <li><b>Case 3</b>: y is red. <b>Adjustment</b>: restructure with x the child of y on y\u2019s own side, so y rises above z; color y black and z red. Nothing is fixed yet, but r\u2019s new sibling is black, so Case 1 or Case 2 applies next, and Case 2 stops right away because z is red.</li>
          </ul>
        </li>` }),
      p('In (2,4) terms the double black is an <b>underflow</b>: Case 1 is a <b>transfer</b> of a key from a sibling node with keys to spare, Case 2 a <b>fusion</b> with a sibling that has none (which can make the parent underflow in turn), and Case 3 only redraws a 3-node the other way round so one of the other two applies.'),
    );
    root.append(removeCaseFigure());
    root.append(
      callout('note', 'How many restructures', 'Case 2 can repeat up the tree, but it only recolors. Case 3 happens at most once and is followed by Case 1 or a final Case 2, and Case 1 ends the removal. So a removal does O(log n) recolorings and <b>at most two restructures</b> (one adjustment and one restructure).'),
    );

    root.append(section('Running time'));
    root.append(
      p('With n keys the height is at most 2 log\u2082(n + 1), and every step of the repairs is O(1) at one level of the tree:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Operation</th><th>Time</th><th>Restructures</th><th>Recolorings</th></tr></thead><tbody>
        <tr><td><b>search</b></td><td class="mono">O(log n)</td><td class="mono">0</td><td class="mono">0</td></tr>
        <tr><td><b>insert</b></td><td class="mono">O(log n)</td><td class="mono">\u2264 1</td><td class="mono">O(log n)</td></tr>
        <tr><td><b>remove</b></td><td class="mono">O(log n)</td><td class="mono">\u2264 2</td><td class="mono">O(log n)</td></tr>
        <tr><td>space</td><td colspan="3" class="mono">O(n): one color bit per node</td></tr>
      </tbody>` })),
      callout('note', 'Fewer rotations than AVL', 'An AVL insertion also needs at most one restructure, but an AVL removal can need one at every level on the way up. That is a big part of why libraries pick red-black trees: their shape changes O(1) times per update, which matters when nodes are large or shared. The price is a looser height bound, 2 log\u2082(n + 1) against roughly 1.44 log\u2082 n, so searches can be a little longer. Over any sequence of updates the recolorings are also O(1) per update on average (amortized), though a single update can recolor O(log n) nodes.'),
    );

    root.append(checkpoint(quiz));
  },
};
