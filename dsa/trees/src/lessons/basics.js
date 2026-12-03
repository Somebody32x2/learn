import { h, p } from '../ui/dom.js';
import { Player } from '../ui/player.js';
import { figure, callout } from '../ui/figure.js';
import { checkpoint } from '../ui/quiz.js';
import { bst, still, paint, ids, section, withEmpties } from './kit.js';

const KEYS = [50, 30, 70, 20, 40, 60, 80, 35];
const IMPROPER = [50, 25, 75, 10, 30, 60, 90, 5, 28, 95];
/** Nodes with exactly one child: what keeps a binary tree from being proper. */
const oneChild = (t) => t.inorder().filter((n) => !!n.left !== !!n.right);

function anatomy() {
  const t = bst(KEYS);
  const v = { showHeights: false };
  return [
    still(t, 'The <b>root</b> (50) is the one node with no parent. Every other node hangs below exactly one parent.', { roles: paint(t, [50], 'found'), view: v }),
    still(t, '30 is the <b>parent</b> of 20 and 40. They are its <b>left child</b> and <b>right child</b>, and siblings of each other. Each node has at most two children.', {
      roles: { ...paint(t, [30], 'visit'), ...paint(t, [20, 40], 'path') },
      view: v,
    }),
    still(t, 'A <b>leaf</b> has no children: 20, 35, 60 and 80. Every other node is an <b>internal</b> node.', { roles: paint(t, [20, 35, 60, 80], 'found'), view: v }),
    still(t, 'Every node is the root of its own <b>subtree</b>: itself plus all of its descendants. Highlighted: the subtree rooted at 30. The <b>ancestors</b> of 35 are 35 itself, 40, 30 and 50; leaving 35 out gives its <b>proper</b> ancestors.', {
      roles: { ...paint(t, [30, 20, 40, 35], 'path'), ...paint(t, [30], 'visit') },
      view: v,
    }),
    still(t, 'The <b>depth</b> of a node is the number of edges from the root down to it. 50 has depth 0, 30 has depth 1, 35 has depth 3.', {
      roles: paint(t, [35], 'visit'),
      view: v,
    }),
    still(t, 'The <b>height</b> of a node is the number of edges on the longest path from it down to a leaf, so a leaf has height 0. The height of the tree is its root\u2019s height, 3 (50 \u2192 30 \u2192 40 \u2192 35), which is also the largest depth.', {
      roles: paint(t, [50, 30, 40, 35], 'path'),
      view: v,
    }),
    emptiesFrame(t),
  ];
}

/** The same tree with an empty spot hung under every missing child: the convention every search-tree figure uses. */
function emptiesFrame(t) {
  const roles = paint(t, [50, 30, 40, 35], 'path');
  const n = t.keys().length;
  const added = withEmpties(t);
  return still(
    t,
    `Search trees draw every missing child as an empty spot, an <b>external</b> node (dashed). Then all ${n} keys are internal and the ${added} empty spots are the leaves, with height 0. A key with nothing below it gets height 1, and the tree\u2019s height becomes 4. That is the h shown in every search-tree figure from here on; differences of heights, which are all that balance needs, come out the same. (In the text, \u201cleaf\u201d keeps meaning a key with no keys below it.)`,
    { roles, view: { showHeights: true } },
  );
}

function inorderFrames() {
  const t = bst(KEYS);
  const order = t.inorder();
  const frames = [
    still(t, 'Inorder traversal: <code>inorder(v): inorder(v.left); visit v; inorder(v.right)</code>. Left subtree first, then the node, then the right subtree.', {
      view: { showInorder: true },
    }),
  ];
  order.forEach((n, i) => {
    const roles = {};
    order.slice(0, i).forEach((m) => (roles[m.id] = 'path'));
    roles[n.id] = 'visit';
    frames.push(
      still(t, `Visit <b>${n.key}</b>. So far: ${order.slice(0, i + 1).map((m) => m.key).join(', ')}.`, {
        roles,
        view: { showInorder: true },
      }),
    );
  });
  frames.push(
    still(t, 'Done: 20, 30, 35, 40, 50, 60, 70, 80. Look at the strip at the bottom: it is the same list, because every node is drawn in its own column, in inorder.', {
      roles: Object.fromEntries(order.map((n) => [n.id, 'path'])),
      view: { showInorder: true },
    }),
  );
  return frames;
}

const quiz = [
  {
    type: 'mcq',
    id: 'basics.inorder',
    prompt: 'A tree has root 8, whose left child is 4 and right child is 12. 4 has a left child 2 and a right child 6. What is the inorder listing?',
    choices: ['8, 4, 2, 6, 12', '2, 4, 6, 8, 12', '2, 6, 4, 12, 8', '8, 4, 12, 2, 6'],
    answer: 1,
    explain: 'Left subtree (2, 4, 6), then the root 8, then the right subtree (12). The other options are preorder, postorder and breadth-first (level by level).',
  },
  {
    type: 'pick',
    id: 'basics.leaves',
    prompt: 'Click every <b>leaf</b> in this tree.',
    build: () => {
      const t = bst([40, 20, 60, 10, 30, 70, 25, 80]);
      return { frame: still(t), answer: ids(t, [10, 25, 80]) };
    },
    explain: 'Leaves have no children: 10, 25 and 80. 30 has a child (25), and 70 has a child (80).',
  },
  {
    type: 'mcq',
    id: 'basics.height',
    prompt: 'Counting the empty spots below the keys as the leaves (so a key with no children has height 1), what is the height of a tree whose longest root-to-key path is 50 \u2192 30 \u2192 40 \u2192 35?',
    choices: ['3', '4', '5', 'Depends on the number of leaves'],
    answer: 1,
    explain: 'Height counts edges down to a leaf. From 50 to 35 is 3 edges, and one more reaches the empty spot below 35: 4, the number of keys on the path. Without the empty spots, 35 would be the leaf and the height would be 3; the convention shifts every height by one.',
  },
  {
    type: 'pick',
    id: 'basics.proper',
    prompt: 'This binary tree is not <b>proper</b>. Click every node that keeps it from being proper.',
    build: () => {
      const t = bst(IMPROPER);
      return { frame: still(t), answer: oneChild(t).map((n) => n.id) };
    },
    explain: `In a proper binary tree every node has 0 or 2 children. ${oneChild(bst(IMPROPER)).map((n) => n.key).join(', ')} have exactly one child each.`,
  },
  {
    type: 'mcq',
    id: 'basics.external',
    prompt: 'A proper binary tree has 12 internal nodes. How many leaves does it have?',
    choices: ['11', '12', '13', '24'],
    answer: 2,
    explain: 'In a nonempty proper binary tree, leaves = internal nodes + 1. Each internal node has two child links, 24 in all, and every node except the root is the end of exactly one, so the tree has 25 nodes: 12 internal and 13 leaves.',
  },
];

export default {
  id: 'basics',
  title: 'Binary trees',
  group: 'Foundations',
  blurb: 'The vocabulary everything else is built on, and one picture habit that will make rotations obvious later.',
  quiz,
  render(root) {
    root.append(
      p('A tree is <b>ordered</b> when the children of each node come in a fixed order, first, second and so on. A <b>binary tree</b> is an ordered tree in which each node has at most two children, a <em>left</em> child and a <em>right</em> child (left before right), and every node except the root has exactly one parent. (Trees with any number of children are the next chapter.) Step through the figure to name the parts.'),
    );
    const f1 = figure({ title: 'Anatomy of a binary tree', note: 'Use the arrow buttons, or click the figure and press the arrow keys.' });
    root.append(f1);
    new Player(f1.querySelector('.fig-body'), { frames: anatomy(), view: { height: 300 } });

    root.append(section('Proper binary trees'));
    root.append(
      p('A binary tree is <b>proper</b> (some say <b>full</b>) when every node has either zero or two children, never exactly one. Expression trees are proper: every operator takes two operands. Hanging an empty spot under every missing child, as in the last step of the figure, turns any binary tree into a proper one.'),
      callout(
        'key',
        'Counting facts',
        'Depth d can hold at most 2<sup>d</sup> nodes, because each level at most doubles the one above it. So a binary tree of height h (in edges) has between h + 1 and 2<sup>h+1</sup> \u2212 1 nodes, and its height is at least log\u2082(n + 1) \u2212 1 and at most n \u2212 1. In a nonempty <b>proper</b> binary tree, the leaves outnumber the internal nodes by exactly one: n keys with their empty spots make n internal nodes and n + 1 leaves.',
      ),
    );

    root.append(section('Inorder traversal'));
    root.append(
      p('There are several ways to visit every node. The one that matters for search trees is <b>inorder</b>: everything in the left subtree, then the node, then everything in the right subtree.'),
    );
    const f2 = figure({ title: 'Inorder, step by step' });
    root.append(f2);
    new Player(f2.querySelector('.fig-body'), { frames: inorderFrames(), view: { height: 330 }, interval: 900 });

    root.append(
      callout(
        'key',
        'The picture habit',
        'Every diagram on this site puts each node in its own column, left to right in inorder. So <b>reading a tree left to right is the inorder traversal</b>. When we get to rotations, watch the columns: nodes move up and down, never sideways. That is the whole reason rotations are safe.',
      ),
    );
    root.append(checkpoint(quiz));
  },
};
