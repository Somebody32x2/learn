import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { BASE_KEYS, OPS, OPERATIONS, bst, caseFrames, depthOf, height, insert, itemId, keysOf, opFrames, search, size, splayFrame } from '../model/splay.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const MAX_KEYS = 20; // wider trees stop fitting a phone screen

/* ---------- figures ---------- */

function caseFigure() {
  let player;
  const host = h('div');
  const fig = figure(
    {
      title: 'The three splay steps',
      wide: true,
      tools: [segmented([{ value: 'zigzig', label: 'Zig-zig' }, { value: 'zigzag', label: 'Zig-zag' }, { value: 'zig', label: 'Zig' }], 'zigzig', (v) => player.load(caseFrames(v)), { label: 'Step' })],
      note: 'x is the node being splayed, y its parent, z its grandparent. Triangles T1 to T4 are whole subtrees; they never change inside, only where they hang. The mirror images (x a right child) work the same way.',
    },
    host,
  );
  player = new Player(host, { frames: caseFrames('zigzig'), view: { height: 340 } });
  return fig;
}

function opFigure() {
  let tree = null;
  let player;
  const host = h('div');
  const note = h('span', { class: 'muted' });
  const show = (res) => {
    tree = res.tree;
    note.textContent = '';
    player.load(res.frames);
  };
  const field = h('input', { class: 'key-input', type: 'text', inputmode: 'numeric', placeholder: 'key', 'aria-label': 'Key', style: 'width: 70px', onkeydown: (e) => e.key === 'Enter' && run('search') });
  const run = (op) => {
    const k = Number(field.value.trim());
    if (!field.value.trim() || !Number.isInteger(k) || k < 0 || k > 999) return void (note.textContent = 'A whole number from 0 to 999, please.');
    if (op === 'insert' && size(tree) >= MAX_KEYS && !keysOf(tree).includes(k)) return void (note.textContent = `At most ${MAX_KEYS} keys; remove some first.`);
    show(OPERATIONS[op](tree, k));
    field.select();
  };
  const fig = figure(
    {
      title: 'Search, insert and remove, each followed by a splay',
      wide: true,
      tools: [segmented(Object.entries(OPS).map(([value, o]) => ({ value, label: o.label })), 'zigzag', (v) => show(opFrames(v)), { label: 'Example' })],
      note: 'The dark node is the one being splayed; the highlighted edges are the path the search walked. Or type a key and run an operation on the tree the steps end with.',
    },
    host,
    h(
      'div',
      { class: 'input-row', style: 'margin-top: 12px; flex-wrap: wrap' },
      field,
      h('button', { class: 'btn small', text: 'Search', onclick: () => run('search') }),
      h('button', { class: 'btn ghost small', text: 'Insert', onclick: () => run('insert') }),
      h('button', { class: 'btn ghost small', text: 'Remove', onclick: () => run('remove') }),
      h('button', { class: 'btn ghost small', text: 'Empty tree', onclick: () => show({ tree: null, frames: [splayFrame(null, { caption: 'An empty tree. Type a key and press Insert.' })] }) }),
      note,
    ),
  );
  player = new Player(host, { frames: [], view: { height: 400 } });
  show(opFrames('zigzag'));
  return fig;
}

/* The worst case and how it pays off: insert 1..N in order (a path), then search 1, 2, ..., N. */
const N = 8;
let seqTree = null;
for (let k = 1; k <= N; k++) seqTree = insert(seqTree, k).tree;
const seqHeight = height(seqTree);
const seqRuns = [];
{
  let t = seqTree;
  for (let k = 1; k <= N; k++) {
    const r = search(t, k);
    seqRuns.push(r);
    t = r.tree;
  }
}
const seqTotal = seqRuns.reduce((s, r) => s + r.rotations, 0);

function sequenceFigure() {
  const host = h('div');
  let total = 0;
  const frames = [splayFrame(seqTree, { caption: `Inserting 1, 2, \u2026, ${N} in order splays each new key to the root, leaving a path: height ${seqHeight}. Every insertion was cheap (one zig each); the bill is about to come.` })];
  seqRuns.forEach((r, i) => {
    const before = total;
    total += r.rotations;
    r.frames.slice(1).forEach((f, j, all) => frames.push({ ...f, badge: `search ${i + 1} \u00b7 ${j === all.length - 1 ? total : before} rotations so far` }));
  });
  frames.push(splayFrame(seqRuns.at(-1).tree, { caption: `All ${N} searches together took ${seqTotal} rotations, under ${Math.ceil(seqTotal / N)} per search, although the first one alone took ${seqRuns[0].rotations}. Searching every key in order costs O(n) in total on any splay tree (the sequential access theorem).` }));
  const fig = figure({ title: `A path, then search 1, 2, \u2026, ${N}`, wide: true, note: 'Only the splay steps are shown; the badge keeps the running total of rotations.' }, host);
  new Player(host, { frames, view: { height: 480 } });
  return fig;
}

/* ---------- checkpoint ---------- */

const qTree = bst(BASE_KEYS);
const Q_MISS = 37;
const qMiss = search(qTree, Q_MISS);
const Q_HIT = 42;
const qHit = search(qTree, Q_HIT);
const qKids = [qHit.tree.left, qHit.tree.right].filter(Boolean).map((n) => n.key);
const qHitSteps = qHit.steps.map((s) => `${s.kind === 'zigzig' ? 'zig-zig' : s.kind === 'zigzag' ? 'zig-zag' : 'zig'} with y = ${s.y}${s.z != null ? `, z = ${s.z}` : ''}`).join(', then ');
const between = (keys, k) => [Math.max(...keys.filter((x) => x < k)), Math.min(...keys.filter((x) => x > k))];
const [qLo, qHi] = between(BASE_KEYS, Q_MISS);

const quiz = [
  {
    type: 'mcq',
    id: 'splay.case',
    prompt: 'While splaying x: x is the <b>left</b> child of its parent y, and y is the <b>right</b> child of its parent z. Which step comes next, and where does x end up?',
    choices: [
      'Zig-zig: x takes z\u2019s place, with y below x and z below y',
      'Zig-zag: x takes z\u2019s place, with z as its left child and y as its right child',
      'Zig: rotate x over y once',
      'Zig-zag: x takes z\u2019s place, with y as its left child and z as its right child',
    ],
    answer: 1,
    explain: 'One left and one right is a <b>zig-zag</b>. In order, z &lt; x &lt; y (x is in z\u2019s right subtree and in y\u2019s left one), so x lands between them: z on its left, y on its right. Zig-zig is for two lefts or two rights, and a zig only happens when y is the root.',
  },
  {
    type: 'pick',
    id: 'splay.miss',
    prompt: `Search this splay tree for <b>${Q_MISS}</b>. Which node gets splayed to the root? Click it.`,
    build: () => ({ frame: splayFrame(qTree), answer: [itemId({ key: qMiss.splayed })], after: splayFrame(qMiss.tree, { roles: { [itemId({ key: qMiss.splayed })]: 'found' } }) }),
    view: { height: 320 },
    explain: `<b>${qMiss.splayed}</b>. ${Q_MISS} is not in the tree; the search walks down to ${qMiss.splayed}, the last node it reaches at depth ${qMiss.depth}, and falls off below it. That last node is splayed, so the walk still pays for itself. The last node reached always holds one of the two keys on either side of ${Q_MISS} (here ${qLo} and ${qHi}), so a later search near ${Q_MISS} is cheap.`,
  },
  {
    type: 'pick',
    id: 'splay.children',
    prompt: `Search the same tree for <b>${Q_HIT}</b> and splay it. When ${Q_HIT} is the root, which nodes are its two children? Click both.`,
    build: () => ({ frame: splayFrame(qTree, { tags: { [itemId({ key: Q_HIT })]: ['x'] } }), answer: qKids.map((k) => itemId({ key: k })), after: splayFrame(qHit.tree, { roles: { [itemId({ key: Q_HIT })]: 'found' } }) }),
    view: { height: 320 },
    explain: `<b>${qKids.join(' and ')}</b>. ${Q_HIT} starts at depth ${depthOf(qTree, Q_HIT)}: ${qHitSteps}. The last step decides the root\u2019s children: in a zig-zag x keeps y and z as its two children. The figure now shows the tree after the splay.`,
  },
  {
    type: 'input',
    id: 'splay.rotations',
    prompt: `Insert 1, 2, 3, \u2026, ${N} in that order into an empty splay tree, then search for 1. How many rotations does that search do?`,
    answers: [String(seqRuns[0].rotations)],
    placeholder: 'rotations',
    explain: `<b>${seqRuns[0].rotations}</b>. Each inserted key is the largest so far: it becomes the right child of the root and one zig lifts it to the root, with the old tree as its left subtree. After ${N} insertions the tree is a path, 1 at depth ${seqRuns[0].depth}, and splaying it takes one rotation per level. A single operation can cost \u0398(n); the ${N} cheap insertions are what paid for it.`,
  },
  {
    type: 'mcq',
    id: 'splay.amortized',
    prompt: 'Why are splay tree operations O(log n) <b>amortized</b>, even though one operation can take \u0398(n)?',
    choices: [
      'Splaying keeps the height at most 2 log n after every operation',
      'With potential \u03a6 = \u03a3 log size(v), a splay\u2019s rotations plus the change in \u03a6 are at most 3 log n + 1; a long path has high potential, and splaying it releases that potential',
      'Rotations are free, so only the search counts',
      'Every operation does at most 3 log n + 1 rotations',
    ],
    answer: 1,
    explain: 'The access lemma bounds the actual rotations plus the change in potential by 3(r(root) \u2212 r(x)) + 1 \u2264 3 log n + 1. An expensive splay of a deep node lowers \u03a6 a lot (the path folds up), so the expensive operation is paid for by potential the cheap ones built up. Over m operations: O((m + n) log n) in total. The height is not bounded (the path example has height n), and a single splay can do n \u2212 1 rotations.',
  },
  {
    type: 'mcq',
    id: 'splay.remove',
    prompt: 'In Goodrich & Tamassia\u2019s splay tree, which node is splayed after removing a key?',
    choices: [
      'The node that held the removed key',
      'The root',
      'The parent of the node that was taken out of the tree (for a key with two children, the parent of its inorder successor\u2019s node)',
      'Nothing: only searches splay',
    ],
    answer: 2,
    explain: 'The removed node is gone, so the deepest node the operation touched is its parent; splaying it pays for the walk down. With two children, the successor\u2019s node is the one taken out, so its parent is splayed (that can be the key\u2019s own node, which now holds the successor\u2019s key). Every operation splays something: searches the found node or the last node reached, insertions the new node.',
  },
];

export default {
  id: 'splay',
  title: 'Splay trees',
  group: 'Balanced search trees',
  blurb: 'A binary search tree with no balance information at all: every access rotates the node to the root. Any single operation can be slow, but every sequence of m of them costs O(m log n).',
  quiz,
  render(root) {
    root.append(
      p('AVL and red-black trees keep every operation O(log n) by storing balance information and restructuring when it says so. A <b>splay tree</b> (Sleator and Tarjan, 1985) stores nothing extra and never checks a balance condition. Instead, after every access it <b>splays</b> the node it reached: a series of rotations moves that node all the way to the root.'),
      p('That sounds like it could make things worse, and for one operation it can: a splay tree can become a path, and a search at the bottom of it costs \u0398(n). But splaying also folds the path roughly in half, so the tree cannot stay bad for long. Averaged over any sequence of operations the cost is O(log n) each, and keys that are used often stay near the root, which balanced trees cannot do.'),
    );

    root.append(section('Splaying'));
    root.append(
      p('splay(x) repeats one of three steps until x is the root. Which one depends on x\u2019s parent y and grandparent z:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Step</th><th>When</th><th>What happens</th></tr></thead><tbody>
        <tr><td><b>zig-zig</b></td><td>x and y are both left children, or both right children</td><td>Rotate y over z, then x over y. x takes z\u2019s place, y becomes a child of x and z a child of y.</td></tr>
        <tr><td><b>zig-zag</b></td><td>one of x, y is a left child and the other a right child</td><td>Rotate x over y, then over z. x takes z\u2019s place with y and z as its children.</td></tr>
        <tr><td><b>zig</b></td><td>y is the root (no z)</td><td>Rotate x over y once. Happens at most once, as the last step.</td></tr>
      </tbody>` })),
      h('pre', { class: 'code reveal', html: `<span class="kw">Algorithm</span> splay(x):
  <span class="kw">while</span> x is not the root:
    y \u2190 parent of x
    <span class="kw">if</span> y is the root:                        <span class="cm">// zig</span>
      rotate(x)
    <span class="kw">else if</span> x and y are both left or both right children:
      rotate(y);  rotate(x)                  <span class="cm">// zig-zig: the parent first</span>
    <span class="kw">else</span>:
      rotate(x);  rotate(x)                  <span class="cm">// zig-zag</span>` }),
    );
    root.append(caseFigure());
    root.append(
      callout('warn', 'In a zig-zig, the parent rotates first', 'Rotating x up one level at a time (always rotate(x)) also brings x to the root, but it is not splaying. On a path it leaves the path almost as long as before, and a sequence of n operations can then cost \u0398(n\u00b2). Rotating y first is what folds the path in half; the zig-zig step is the whole trick.'),
      p('Each step moves x up two levels (a zig, one), so splaying a node at depth d takes \u2308d/2\u2309 steps and exactly d rotations: the same order of work as walking down to it.'),
    );

    root.append(section('Which node is splayed'));
    root.append(
      p('Search, insert and remove are the ordinary binary search tree operations, each followed by one splay. The rule is to splay the deepest node the operation touched, so the splay pays for the walk:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Operation</th><th>Splay</th></tr></thead><tbody>
        <tr><td>search(k), found</td><td>the node with key k</td></tr>
        <tr><td>search(k), not found</td><td>the last node the search reached (it holds the next smaller or next larger key)</td></tr>
        <tr><td>insert(k)</td><td>the new node</td></tr>
        <tr><td>remove(k)</td><td>the parent of the node taken out. If k\u2019s node has two children, its inorder successor\u2019s key moves into it and the successor\u2019s node is taken out instead</td></tr>
      </tbody>` })),
    );
    root.append(opFigure());
    root.append(
      callout('note', 'A different removal', 'Many implementations remove k differently: splay k to the root, take the root away, splay the largest key of the left subtree to its root (it then has no right child), and attach the right subtree there. The amortized bounds are the same.'),
    );

    root.append(section('Why it is fast: amortized analysis'));
    root.append(
      p('Give every node v a <b>rank</b> r(v) = log\u2082 n(v), where n(v) is the number of nodes in v\u2019s subtree, and give the tree the <b>potential</b> \u03a6 = \u03a3 r(v), summed over all nodes. A path has a high potential (big subtrees all the way down); a balanced tree a low one. Charge each operation its actual cost, the number of rotations, plus the change in \u03a6.'),
      callout('key', 'Access lemma', 'Splaying x in a tree with root t costs at most <b>3 (r(t) \u2212 r(x)) + 1 \u2264 3 log\u2082 n + 1</b> amortized: rotations plus the change in potential. The proof shows each zig-zig or zig-zag costs at most 3 (r\u2032(x) \u2212 r(x)) amortized, where r\u2032 is the rank after the step, and the zig at most 3 (r\u2032(x) \u2212 r(x)) + 1; the sum telescopes to the rank of x at the root, which is r(t). A deep splay is expensive, but it lowers \u03a6 by about as much, so the potential the cheap operations built up pays for it. Insertions raise \u03a6 by O(log n) and removals do not raise it, so any m operations on a tree of at most n nodes take <b>O((m + n) log n)</b> time.'),
      p('Here is the worst case paying off. The first search is as bad as it gets, and the ones after it are cheap:'),
    );
    root.append(sequenceFigure());
    root.append(
      p('The same analysis with other weights in place of subtree sizes gives stronger results, all for the same unchanged algorithm:'),
      h('ul', { class: 'reveal', html: `
        <li><b>Static optimality</b>: if key i is accessed q<sub>i</sub> times out of m, the total cost is O(m + \u03a3 q<sub>i</sub> log(m / q<sub>i</sub>)), as good as the best fixed tree for those frequencies, without knowing them.</li>
        <li><b>Working set</b>: accessing a key that was last accessed t distinct keys ago costs O(log(t + 1)) amortized. Recently used keys are cheap, like a cache.</li>
        <li><b>Sequential access</b>: searching every key in increasing order costs O(n) in total.</li>
      </ul>` }),
      p('Whether splay trees are within a constant factor of the best possible binary search tree on <em>every</em> access sequence is the <b>dynamic optimality conjecture</b>, open since 1985.'),
    );

    root.append(section('Running time'));
    root.append(
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Operation</th><th>Worst case, one operation</th><th>Amortized</th></tr></thead><tbody>
        <tr><td><b>search</b></td><td class="mono">O(n)</td><td class="mono">O(log n)</td></tr>
        <tr><td><b>insert</b></td><td class="mono">O(n)</td><td class="mono">O(log n)</td></tr>
        <tr><td><b>remove</b></td><td class="mono">O(n)</td><td class="mono">O(log n)</td></tr>
        <tr><td>m operations, n keys at most</td><td colspan="2" class="mono">O((m + n) log n) in total</td></tr>
        <tr><td>space</td><td colspan="2" class="mono">O(n), no balance field at all</td></tr>
      </tbody>` })),
      callout('warn', 'When not to use one', 'Amortized means no single operation is promised to be fast: a real-time system that must answer every query quickly should use a red-black or AVL tree. Even searches change the tree, so a splay tree is awkward to share between threads, and every access writes memory. In exchange it is simple (no colors, no heights, no cases beyond three) and adapts to skewed and local access patterns, which is why caches, memory allocators and compilers have used them.'),
    );

    root.append(checkpoint(quiz));
  },
};
