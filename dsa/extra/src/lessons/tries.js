import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { WORDS, buildTrie, compress, countNodes, opFrames, compressFrames, trieFrame, withPrefix, wordsOf } from '../model/tries.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const q = (s) => `\u201c${s}\u201d`;

/* ---------- figures ---------- */

const OPS = [
  { value: 'insert-bet', label: 'Insert bet', op: 'insert', word: 'bet' },
  { value: 'insert-be', label: 'Insert be', op: 'insert', word: 'be' },
  { value: 'search-bulk', label: 'Search bulk', op: 'search', word: 'bulk' },
  { value: 'search-bu', label: 'Search bu', op: 'search', word: 'bu' },
  { value: 'prefix-st', label: 'Prefix st', op: 'prefix', word: 'st' },
];

function opFigure() {
  let player;
  const host = h('div');
  const load = (v) => {
    const o = OPS.find((x) => x.value === v);
    player.load(opFrames(WORDS, o.op, o.word));
  };
  const fig = figure(
    {
      title: 'Insert, search and prefix queries',
      wide: true,
      tools: [segmented(OPS.map(({ value, label }) => ({ value, label })), OPS[0].value, load, { label: 'Operation' })],
      note: `Goodrich and Tamassia\u2019s example set: ${WORDS.join(', ')}. Blue: a word ends at this node. Dark: where the walk is now; gray: the nodes it came through (and, in a prefix query, the subtree it collects); green: a new node, or a word found; red: where it fails. The pill shows the prefix spelled so far.`,
    },
    host,
  );
  player = new Player(host, { frames: opFrames(WORDS, OPS[0].op, OPS[0].word), view: { height: 390 } });
  return fig;
}

const SETS = {
  gt: { label: 'bear \u2026 stop', words: WORDS },
  marked: { label: 'an, ant, antler, \u2026', words: ['an', 'ant', 'antler', 'tea', 'ted', 'ten', 'to', 'toast'] },
};

function compressFigure() {
  let player;
  const host = h('div');
  const fig = figure(
    {
      title: 'From a standard trie to a compressed trie',
      wide: true,
      tools: [segmented(Object.entries(SETS).map(([value, s]) => ({ value, label: s.label })), 'gt', (v) => player.load(compressFrames(SETS[v].words)), { label: 'Word set' })],
      note: 'Green: the node a chain was just collapsed into; it keeps its place and takes the whole chain\u2019s label. A node where a word ends is never merged with its child: in the second set an, ant and to keep their own nodes although each has a single child.',
    },
    host,
  );
  player = new Player(host, { frames: compressFrames(WORDS), view: { height: 390 } });
  return fig;
}

/* ---------- checkpoint ---------- */

const QW = ['car', 'card', 'care', 'cart', 'cat', 'do', 'dog', 'dot'];
const QT = buildTrie(QW);
const nodesOf = (t) => [t, ...t.children.flatMap(nodesOf)];
const qInner = nodesOf(QT).filter((n) => n.end && n.children.length).map((n) => n.id);
const QP = 'car';
const qPrefix = withPrefix(QT, QP).words;
const RADIX = ['romane', 'romanus', 'romulus', 'rubens', 'ruber', 'rubicon', 'rubicundus'];
const qRadix = compress(buildTrie(RADIX));
const qRadixStd = countNodes(buildTrie(RADIX));
const tidy = (s) => s.toLowerCase().split(/[\s,;]+/).filter(Boolean);
const sameSet = (a, b) => a.length === b.length && [...a].sort().join() === [...b].sort().join();
const labels = (n) => (n.children.length ? `${n.label || 'root'} (${n.children.map(labels).join(', ')})` : n.label);

const quiz = [
  {
    type: 'pick',
    id: 'tries.marks',
    prompt: `The trie of ${QW.join(', ')}, word-end marks hidden. Click every node where a word ends <b>even though the node has children</b>.`,
    build: () => ({ frame: trieFrame(QT, { marks: false }), answer: qInner.map((id) => `n${id}`), after: trieFrame(QT) }),
    view: { height: 300 },
    explain: `${qInner.map((id) => `<b>${id}</b>`).join(' and ')}: each is a word and also the start of longer words (${qInner.map((id) => wordsOf(QT).filter((w) => w !== id && w.startsWith(id)).join(', ')).join('; ')}). These nodes are why the trie needs a mark: without it, nothing tells ${q(qInner[0])} the word apart from ${q(qInner[0])} the mere prefix. Every leaf ends a word too, but there the mark carries no extra information.`,
  },
  {
    type: 'input',
    id: 'tries.count',
    prompt: `How many nodes, the root included, does the standard trie of ${QW.join(', ')} have?`,
    answers: [String(countNodes(QT))],
    placeholder: 'nodes',
    explain: () => {
      const prefixes = [...new Set(QW.flatMap((w) => Array.from({ length: w.length }, (_, i) => w.slice(0, i + 1))))].sort();
      return `<b>${countNodes(QT)}</b>: one node per distinct prefix (${prefixes.join(', ')}: ${prefixes.length}), plus the root. The total length of the words is ${QW.join('').length}; shared prefixes are stored once, which is where a trie saves space.`;
    },
  },
  {
    type: 'input',
    id: 'tries.compressed',
    prompt: `The standard trie of ${RADIX.join(', ')} has ${qRadixStd} nodes. How many nodes, the root included, does the <b>compressed</b> trie have?`,
    answers: [String(countNodes(qRadix))],
    placeholder: 'nodes',
    explain: () => {
      const below = nodesOf(qRadix).slice(1);
      const leaves = below.filter((n) => !n.children.length).length;
      const inner = below.length - leaves;
      return `<b>${countNodes(qRadix)}</b>: ${labels(qRadix)}. Every node except the root branches (two or more children) or ends a word: here ${leaves} leaves, one per word, and ${inner} inner nodes. ${qRadix.children.length === 1 ? `The root has a single child, ${q(qRadix.children[0].label)}, and stays anyway: the root is never merged.` : ''}`;
    },
  },
  {
    type: 'input',
    id: 'tries.prefix',
    prompt: `Same trie as the first question (${QW.join(', ')}). Which words does the prefix query for ${q(QP)} return? Separate them with commas.`,
    accept: (text) => sameSet(tidy(text), qPrefix),
    placeholder: 'word, word, \u2026',
    explain: `<b>${qPrefix.join(', ')}</b>: walk ${[...QP].join(', ')}, then collect every marked node in the subtree below. ${q(QP)} itself counts: its node is marked. Words such as ${QW.filter((w) => !w.startsWith(QP) && w.startsWith(QP.slice(0, -1))).map(q).join(', ')} branch off above the prefix\u2019s node and are not in its subtree.`,
  },
  {
    type: 'mcq',
    id: 'tries.time',
    prompt: 'A standard trie stores s words over an alphabet of size d, and every node keeps its children in an unsorted list. How long does searching for a word of length m take?',
    choices: ['O(m)', 'O(dm)', 'O(m log s)', 'O(d + m + s)'],
    answer: 1,
    explain: 'The search visits at most m + 1 nodes, one per character, and at each one scans up to d children to find the right label: <b>O(dm)</b>. The number of words s does not appear at all. O(m) needs O(1) child lookup: an array of size d indexed by the character (fast but O(d) space per node) or a hash table (O(m) expected). O(m log s) is a balanced search tree of whole strings, where each of the log s comparisons may read the whole word.',
  },
  {
    type: 'mcq',
    id: 'tries.space',
    prompt: 'A compressed trie of s strings has O(s) nodes. Its edge labels are substrings, though, which can be long. How do Goodrich and Tamassia keep the whole structure at O(s) space (besides the strings themselves)?',
    choices: [
      'Labels longer than one character are truncated to their first character',
      'Each label is stored as a triple (i, j, k): characters j to k of string number i, pointing into the stored strings',
      'Labels are hashed to fixed-size integers',
      'Each label is stored once in a global dictionary of substrings',
    ],
    answer: 1,
    explain: 'The strings are stored once in an array S; a node whose label is characters j to k of S[i] stores just the three numbers (i, j, k). That is O(1) per node, O(s) in total. Truncating or hashing labels would lose the characters a search needs to compare. This is also what makes the compressed <b>suffix trie</b> of a text of length n fit in O(n) space, although its suffixes have total length about n\u00b2/2.',
  },
];

export default {
  id: 'tries',
  title: 'Tries',
  group: 'Sets and strings',
  blurb: 'A tree that branches on one character per level: look up a word of length m in O(dm) time no matter how many words are stored, and list every word with a given prefix.',
  quiz,
  render(root) {
    root.append(
      p('Autocomplete, spell checkers, routers matching addresses against prefixes: all of them keep a set of <b>strings</b> and ask two questions. Is this word in the set? Which words start with these letters? A balanced search tree of whole strings answers the first in O(log s) comparisons for s words, but every comparison may read the whole word, and similar words cost the most. A hash table answers the first quickly but cannot answer the second at all: words with the same start hash to unrelated places.'),
      p('A <b>trie</b> (from re<i>trie</i>val, usually said "try") files strings by their characters, one level per character. All words that start the same way share the same path from the root, so a lookup reads the query once, character by character, and the prefix query is just the subtree under the prefix.'),
    );

    root.append(section('The standard trie'));
    root.append(
      p('The <b>standard trie</b> for a set S of strings over an alphabet of size d is an ordered tree. Every node except the root is labeled with one character; the children of a node carry different labels and are kept in alphabetical order; and the labels on the path from the root to any node spell a prefix of a string in S. A node where a whole string of S ends carries a <b>word-end mark</b>.'),
      callout('key', 'One node per prefix', 'Every distinct prefix of a word in S has exactly one node, and every node is such a prefix. So the structure of the trie does not depend on the order of insertion, shared prefixes are stored once, and with n the total length of the strings in S the trie has at most n + 1 nodes. Its height is the length of the longest string, and every node has at most d children.'),
      p('Goodrich and Tamassia assume that no string of S is a prefix of another, so that every string ends at a leaf; when that fails they add a special end character such as $ to every string. The word-end mark does the same job without the extra nodes: "be" and "bear" can both be in the set, with "be" ending at an inner node.'),
    );

    root.append(section('Insert, search, prefix queries'));
    root.append(
      p('All three operations start by walking down from the root, following the child whose label is the next character of the query:'),
      h('pre', { class: 'code reveal', html: `<span class="kw">Algorithm</span> insert(X):              <span class="cm">// X = x<sub>1</sub> x<sub>2</sub> \u2026 x<sub>m</sub></span>
  v \u2190 root
  <span class="kw">for</span> i \u2190 1 <span class="kw">to</span> m:
    <span class="kw">if</span> v has no child labeled x<sub>i</sub>:
      add a child labeled x<sub>i</sub> to v, in alphabetical position
    v \u2190 the child of v labeled x<sub>i</sub>
  mark v as a word end

<span class="kw">Algorithm</span> search(X):
  v \u2190 root
  <span class="kw">for</span> i \u2190 1 <span class="kw">to</span> m:
    w \u2190 the child of v labeled x<sub>i</sub>   <span class="cm">// scan v\u2019s children: O(d)</span>
    <span class="kw">if</span> there is no such child: <span class="kw">return</span> false
    v \u2190 w
  <span class="kw">return</span> (v is marked as a word end)

<span class="kw">Algorithm</span> withPrefix(P):
  walk down along P as in search; <span class="kw">if</span> a child is missing: <span class="kw">return</span> nothing
  <span class="kw">return</span> every marked node in the subtree of the node reached` }),
      p('Pick an operation. Inserting "bet" shares the path b, e with bear and bell and adds one node. Inserting "be" adds no node at all, only a mark. The two searches fail in the two different ways a trie search can fail.'),
    );
    root.append(opFigure());
    root.append(
      callout('warn', 'A path is not a word', 'Reaching the end of the query is not enough: "bu" spells a path in the trie, but only as the start of bull and buy. A search succeeds only if the last node is <b>marked</b>. Forgetting the check makes every prefix of a stored word look like a member of the set.'),
      p('A prefix query walks down to the prefix\u2019s node and then visits its whole subtree. Visiting the children in alphabetical order (a preorder walk) produces the words already sorted, so a trie also sorts a set of strings: insert them all, then walk from the root.'),
    );

    root.append(section('Compressed tries'));
    root.append(
      p('A standard trie wastes nodes on long chains: in "stock", once the path reaches "stoc", nothing branches any more, yet every character gets its own node. A <b>compressed trie</b> (also called a <b>radix trie</b> or <b>Patricia trie</b>) collapses every chain of nodes that have a single child and end no word into one node labeled with the whole substring. Search works the same way, matching a whole label at each node instead of one character.'),
    );
    root.append(compressFigure());
    root.append(
      p(`Every node of a compressed trie other than the root has at least two children or ends a word. A tree with s leaves has fewer than s branching nodes, so a compressed trie of s strings has fewer than 2s nodes besides the root, against up to n + 1 for the standard trie. For the first set: ${countNodes(buildTrie(WORDS))} nodes become ${countNodes(compress(buildTrie(WORDS)))}.`),
      callout('note', 'Suffix tries', 'Put all n suffixes of a text X (X[i..n\u22121] for every i) into a compressed trie and you get a <b>suffix trie</b> (suffix tree). A pattern P of length m occurs in X exactly when P is a prefix of some suffix, so one walk down the suffix trie answers "does P occur in X?" in O(dm) time, however long X is. Storing each label as a pair of indices into X keeps it at O(n) space, and it can be built in O(n) time (for a fixed alphabet).'),
    );

    root.append(section('Running time'));
    root.append(
      p('For a set of s strings of total length n over an alphabet of size d, and a query of length m:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Operation</th><th>Children in a list (scan)</th><th>Children in an array of size d</th></tr></thead><tbody>
        <tr><td><b>search</b>, <b>insert</b></td><td class="mono">O(dm)</td><td class="mono">O(m)</td></tr>
        <tr><td><b>prefix query</b> returning a subtree of t nodes</td><td class="mono">O(dm + t)</td><td class="mono">O(m + dt)</td></tr>
        <tr><td>space, standard trie</td><td class="mono">O(n)</td><td class="mono">O(dn)</td></tr>
        <tr><td>space, compressed trie (labels as index triples)</td><td class="mono">O(s)</td><td class="mono">O(ds)</td></tr>
        <tr><td>build from scratch (s inserts)</td><td class="mono">O(dn)</td><td class="mono">O(n)</td></tr>
      </tbody>` })),
      p('The number of strings stored never enters the time for a search: a trie of a million words answers in as many steps as a trie of ten. A hash table at each node gives O(m) expected time with O(n) space, the usual compromise for large alphabets such as Unicode.'),
    );

    root.append(checkpoint(quiz));
  },
};
