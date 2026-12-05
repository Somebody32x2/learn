import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { EXAMPLES, decodeFrames, encode, fixedBits, forestFrame, frequencies, huffman, itemId, runFrames, show } from '../model/huffman.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const MAX_DISTINCT = 12; // wider forests stop fitting a phone screen

/* ---------- figures ---------- */

function runFigure() {
  let player;
  const host = h('div');
  const note = h('span', { class: 'muted' });
  const own = h('input', {
    class: 'text-input',
    type: 'text',
    placeholder: 'or type your own text',
    'aria-label': 'Text to encode',
    style: 'max-width: 220px',
    oninput: () => {
      const freqs = frequencies(own.value);
      if (freqs.length < 2) return void (note.textContent = 'Two or more different characters, please.');
      if (freqs.length > MAX_DISTINCT) return void (note.textContent = `At most ${MAX_DISTINCT} different characters.`);
      note.textContent = '';
      player.load(runFrames(freqs));
    },
  });
  const fig = figure(
    {
      title: 'Building the Huffman tree',
      wide: true,
      tools: [segmented(Object.entries(EXAMPLES).map(([value, e]) => ({ value, label: e.label })), 'clrs', (v) => player.load(runFrames(EXAMPLES[v].freqs)), { label: 'Example' }), own],
      note: 'A box is a character with its frequency under it; a circle is a merged tree, labeled with its total weight. Ties go to the tree that was made first. The a\u2013f table is CLRS\u2019s (frequencies in thousands).',
    },
    host,
    note,
  );
  player = new Player(host, { frames: runFrames(EXAMPLES.clrs.freqs), view: { height: 420 } });
  return fig;
}

const CLRS = huffman(EXAMPLES.clrs.freqs);
const DECODE_WORD = 'face';

function decodeFigure() {
  const host = h('div');
  const fig = figure({ title: `Decoding ${encode(CLRS.codes, DECODE_WORD)}`, wide: true }, host);
  new Player(host, { frames: decodeFrames(CLRS, encode(CLRS.codes, DECODE_WORD)), view: { height: 400 } });
  return fig;
}

/* ---------- checkpoint ---------- */

const QF = [
  { sym: 'A', f: 10 },
  { sym: 'E', f: 15 },
  { sym: 'I', f: 12 },
  { sym: 'N', f: 1 },
  { sym: 'P', f: 13 },
  { sym: 'S', f: 3 },
  { sym: 'T', f: 4 },
];
const qRun = huffman(QF);
const qFirst = qRun.steps.find((s) => s.kind === 'remove');
const qAfter = qRun.steps.find((s) => s.kind === 'merge');
const QS = 'E';
const qTotal = QF.reduce((s, x) => s + x.f, 0);
const qMerged = qRun.nodes.filter((n) => n.sym == null).map((n) => n.f);
const WORD = 'cafe';
const wordBits = encode(CLRS.codes, WORD);
const codeList = (codes) => Object.entries(codes).sort(([a], [b]) => (a < b ? -1 : 1)).map(([s, c]) => `${show(s)} = ${c}`).join(', ');

const quiz = [
  {
    type: 'pick',
    id: 'huffman.first',
    prompt: 'Seven characters with these frequencies. Click the two trees the algorithm merges <b>first</b>.',
    build: () => ({ frame: forestFrame(qRun.steps[0].queue), answer: [itemId(qFirst.t1), itemId(qFirst.t2)], after: forestFrame(qAfter.queue, { roles: { [itemId(qAfter.t)]: 'new' } }) }),
    view: { height: 300 },
    explain: `The two smallest frequencies: <b>${show(qFirst.t1.sym)} (${qFirst.t1.f})</b> and <b>${show(qFirst.t2.sym)} (${qFirst.t2.f})</b>. They become siblings under a new root of weight ${qFirst.t1.f + qFirst.t2.f}, which goes back into the queue. The rarest characters end up deepest, with the longest codes.`,
  },
  {
    type: 'input',
    id: 'huffman.length',
    prompt: `Same seven characters (${QF.map((x) => `${x.sym} ${x.f}`).join(', ')}). Finish building the Huffman tree. How many bits long is the code for <b>${QS}</b>?`,
    answers: [String(qRun.codes[QS].length)],
    placeholder: 'bits',
    explain: `The codes: ${codeList(qRun.codes)}. ${QS} is the most frequent, so it gets one of the shortest codes: <b>${qRun.codes[QS].length}</b> bits. Merges, in order: ${qMerged.join(', ')}.`,
  },
  {
    type: 'input',
    id: 'huffman.cost',
    prompt: `Same characters. How many bits does the Huffman code use for all ${qTotal} characters together (the sum of frequency \u00d7 code length)?`,
    answers: [String(qRun.cost)],
    placeholder: 'total bits',
    explain: `<b>${qRun.cost}</b>. Shortcut: every merged node adds its weight once for each character below it, so the total is the sum of the merged weights, ${qMerged.join(' + ')} = ${qRun.cost}. A fixed-length code needs ${fixedBits(QF.length)} bits per character: ${fixedBits(QF.length) * qTotal}.`,
  },
  {
    type: 'input',
    id: 'huffman.decode',
    prompt: `The a\u2013f code from the lesson: ${codeList(CLRS.codes)}. Decode <span class="mono">${wordBits}</span>.`,
    answers: [WORD],
    placeholder: 'the word',
    explain: `<b>${WORD}</b>: ${[...WORD].map((ch) => `<span class="mono">${CLRS.codes[ch]}</span> = ${ch}`).join(', ')}. Read from the left until the bits so far are a whole code; no code is the beginning of another, so there is only one way to cut.`,
  },
  {
    type: 'mcq',
    id: 'huffman.prefix',
    prompt: 'A code gives a = 0, b = 01, c = 10. What goes wrong?',
    choices: [
      'Nothing: every character has a different code',
      'It uses more bits than a fixed-length code',
      'It is not prefix-free: a\u2019s code begins b\u2019s, so one bit string can have two readings (010 is "ac" and also "ba")',
      'Codes must all have the same length to be decodable',
    ],
    answer: 2,
    explain: 'Different codes are not enough. Reading a 0 you cannot tell whether a just ended or b is starting: 0|10 is "ac" and 01|0 is "ba". A <b>prefix-free</b> code (no code is the start of another) can be decoded left to right with no lookahead. Codes read off the leaves of a binary tree are always prefix-free: a leaf has nothing below it.',
  },
  {
    type: 'mcq',
    id: 'huffman.greedy',
    prompt: 'The proof that Huffman\u2019s greedy choice is safe starts from one fact about optimal code trees. Which?',
    choices: [
      'The most frequent character is always the left child of the root',
      'Some optimal tree has the two least frequent characters as siblings at the deepest level',
      'In every optimal tree all leaves are at the same depth',
      'An optimal tree is always a complete binary tree',
    ],
    answer: 1,
    explain: 'Take any optimal tree. Its deepest level has two sibling leaves (the tree is full: every inner node has two children). Swap the two rarest characters into those spots: a rare character moves down and a more frequent one moves up, so the cost cannot grow. Merging the two rarest first is therefore safe, and the rest of the run is the same problem with one fewer character. Most frequent at depth 1 and complete trees are not true in general.',
  },
  {
    type: 'mcq',
    id: 'huffman.time',
    prompt: 'A text has n characters, d of them different. With a heap for the priority queue, how long does Huffman coding take, counting the frequencies and building the tree?',
    choices: ['O(n log n)', 'O(n + d log d)', 'O(d\u00b2)', 'O(n d)'],
    answer: 1,
    explain: 'Counting frequencies is one pass, O(n). Building the tree: d \u2212 1 merges, each two removeMins and one insert on a heap of at most d trees, O(log d) each: O(d log d). Total O(n + d log d). d is usually tiny next to n (at most 256 for bytes), so the counting pass dominates.',
  },
];

export default {
  id: 'huffman',
  title: 'Huffman coding',
  group: 'Greedy algorithms',
  blurb: 'Give frequent characters short codes and rare ones long codes, with no code the beginning of another: repeatedly merge the two least frequent trees.',
  quiz,
  render(root) {
    root.append(
      p('Storing text as bits needs a <b>code</b>: a bit string for every character. ASCII uses 8 bits for each, and a text with only d different characters could get by with \u2308log<sub>2</sub> d\u2309 bits each. A fixed length is easy to decode (cut every k bits) but wasteful: an e costs as much as a z.'),
      p('A <b>variable-length</b> code spends fewer bits on frequent characters. The catch is decoding: the reader has to know where one code ends and the next begins. That is safe when the code is <b>prefix-free</b> (a <b>prefix code</b>): no character\u2019s code is the beginning of another\u2019s.'),
    );

    root.append(section('Codes are trees'));
    root.append(
      p('Draw a prefix-free code as a binary tree: every character is a leaf, and its code is the path from the root, <b>0 for a left edge, 1 for a right edge</b>. A character never sits above another one, so no code begins another. Decoding walks down from the root one bit at a time and restarts at the root after every leaf.'),
      p('If character c has frequency f(c) and sits at depth d(c), its code is d(c) bits long, and the whole text takes'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: '<tbody><tr><td class="mono">cost(T) = \u03a3 f(c) \u00b7 d(c)</td><td>over all characters c: the number of bits in the encoded text. Huffman\u2019s algorithm finds a tree with the smallest cost.</td></tr></tbody>' })),
    );

    root.append(section('The greedy algorithm'));
    root.append(
      p('Start with every character as a one-node tree, weighted by its frequency. Then keep joining the two <b>lightest</b> trees under a new root until one tree is left:'),
      h('pre', { class: 'code reveal', html: `<span class="kw">Algorithm</span> Huffman(X):          <span class="cm">// X: a string of length n with d distinct characters</span>
  compute f(c) for every character c of X
  Q \u2190 an empty priority queue
  <span class="kw">for each</span> character c:
    Q.insert(f(c), a one-node tree storing c)
  <span class="kw">while</span> Q.size() > 1:
    (f1, T1) \u2190 Q.removeMin()
    (f2, T2) \u2190 Q.removeMin()
    T \u2190 a new tree with left subtree T1 and right subtree T2
    Q.insert(f1 + f2, T)
  <span class="kw">return</span> Q.removeMin()` }),
      p('The rarest characters are merged first, so they end up deepest; the most frequent are merged last and stay near the root. Step through the run below, or type a text of your own.'),
    );
    root.append(runFigure());
    root.append(
      callout('note', 'Ties', 'When two trees have the same weight, either may come out first. Different choices give different trees and different codes, but always the same total cost. The figures break ties in favor of the tree made first, so the run is the same every time.'),
    );

    root.append(section('Decoding'));
    root.append(
      p('The decoder needs the tree (or the code table). It follows one edge per bit; reaching a leaf ends a character. Because the code is prefix-free, there is never a choice to make.'),
    );
    root.append(decodeFigure());

    root.append(section('Why greedy is optimal'));
    root.append(
      callout('key', 'Merging the two rarest characters first is safe', 'An optimal tree is <b>full</b>: an inner node with one child could be removed, shortening every code below it. So its deepest level has two sibling leaves. Swap the two least frequent characters x and y into those two spots: each swap moves a rarer character down and a more frequent one up, which cannot raise the cost. So some optimal tree has x and y as siblings. Replace them by one character of frequency f(x) + f(y): every tree for the smaller problem becomes a tree for the old one with exactly f(x) + f(y) more bits. Solving the smaller problem optimally, which is what the rest of the run does, solves the whole one.'),
      p('A useful consequence: each merge of weights f1 and f2 adds f1 + f2 to the cost, one bit for every character below the new root. So <b>the cost is the sum of all the merged weights</b>, which is the quickest way to check an answer.'),
    );

    root.append(section('Running time'));
    root.append(
      p('For a text of n characters with d distinct ones:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Work</th><th>How many</th><th>Each</th></tr></thead><tbody>
        <tr><td>count frequencies</td><td class="mono">n</td><td class="mono">O(1)</td></tr>
        <tr><td>insert the leaves</td><td class="mono">d</td><td class="mono">O(log d)</td></tr>
        <tr><td><b>merge</b>: 2 removeMins and 1 insert</td><td class="mono">d \u2212 1</td><td class="mono">O(log d)</td></tr>
        <tr><td>read off the codes (one tree walk)</td><td class="mono">2d \u2212 1 nodes</td><td class="mono">O(1)</td></tr>
        <tr><td><b>Total</b></td><td colspan="2" class="mono">O(n + d log d)</td></tr>
      </tbody>` })),
      callout('note', 'Already sorted? Linear time', 'The merged weights come out in nondecreasing order. So with the leaves sorted by frequency, two plain FIFO queues (leaves, merged trees) replace the heap: the two smallest trees are always among the two fronts. Building the tree is then O(d).'),
    );

    root.append(checkpoint(quiz));
  },
};
