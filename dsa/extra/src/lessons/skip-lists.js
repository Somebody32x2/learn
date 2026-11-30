import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { Scene } from '../../../shared/core/scene.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { EXAMPLE, boxId, build, flips, fmt, insert, insertFrames, levels, listFrame, positions, randomCoin, removeFrames, rng, searchFrames, skipSearch } from '../model/skip-lists.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const HT = (seq) => seq.map((x) => (x ? 'H' : 'T')).join(' ');

/* ---------- figures ---------- */

const SEARCHES = [50, 42, 17, 5];

function searchFigure() {
  let player;
  const host = h('div');
  const fig = figure(
    {
      title: 'SkipSearch(k): drop down, scan forward',
      wide: true,
      tools: [segmented(SEARCHES.map((k) => ({ value: k, label: `Search ${k}` })), SEARCHES[0], (k) => player.load(searchFrames(EXAMPLE, k)), { label: 'Key to search for' })],
      note: 'Dark: the current position p. Outlined: the path so far. The next key in p\u2019s level is blue when it is \u2264 k (move right) and yellow when it is larger (drop down). The search always ends in S<sub>0</sub>, even when it meets k higher up.',
    },
    host,
  );
  player = new Player(host, { frames: searchFrames(EXAMPLE, SEARCHES[0]), view: { height: 420 } });
  return fig;
}

const UPDATES = {
  ins42: { label: 'Insert 42 (H H H T)', frames: () => insertFrames(EXAMPLE, 42, flips([true, true, true, false])) },
  ins60: { label: 'Insert 60 (H H H H H T)', frames: () => insertFrames(EXAMPLE, 60, flips([true, true, true, true, true, false])) },
  rem17: { label: 'Remove 17', frames: () => removeFrames(EXAMPLE, 17) },
};

function updateFigure() {
  let player;
  const host = h('div');
  const fig = figure(
    {
      title: 'Insert flips coins; remove takes the whole tower',
      wide: true,
      tools: [segmented(Object.entries(UPDATES).map(([value, u]) => ({ value, label: u.label })), 'ins42', (v) => player.load(UPDATES[v].frames()), { label: 'Operation' })],
      note: 'The coin flips are fixed here so the figure is the same every time; a real skip list flips a fresh random coin. Green: the new tower and its links. Blue in an insert: positions passed over on the walk left, because they have no box one level up.',
    },
    host,
  );
  player = new Player(host, { frames: UPDATES.ins42.frames(), view: { height: 460 } });
  return fig;
}

const SANDBOX_KEYS = [3, 9, 14, 21, 26, 30, 37, 45, 52, 58, 63, 71];

function coinsFigure() {
  const stage = h('div', { class: 'stage' });
  const say = h('div', { class: 'caption', 'aria-live': 'polite' });
  const view = new Scene(stage, { height: 380 });
  let seed = 4;
  const draw = () => {
    const list = build(SANDBOX_KEYS, randomCoin(rng(seed)));
    const n = SANDBOX_KEYS.length;
    const lv = levels(list);
    view.show(listFrame(list));
    say.innerHTML = `Height <b>h = ${list.h}</b> (log<sub>2</sub> ${n} \u2248 ${Math.log2(n).toFixed(1)}). Keys per level, from S<sub>0</sub> up: ${lv.map((l) => l.length).join(', ')}: each level keeps about half of the one below. Positions over all levels: <b>${positions(list)}</b> for ${n} keys (expected 2n = ${2 * n}).`;
  };
  const again = h('button', { class: 'btn small', text: 'Flip new coins', onclick: () => ((seed += 1), draw()) });
  draw();
  return figure({ title: 'Same keys, new coins', wide: true, tools: [again], note: 'The same twelve keys, inserted with fresh coin flips each time you press the button. The shape changes; the averages do not.' }, stage, say);
}

/* ---------- checkpoint ---------- */

const QK = 47;
const qSearch = skipSearch(EXAMPLE, QK);
const QD = 39;
const qDrops = skipSearch(EXAMPLE, QD).steps.filter((s) => s.kind === 'drop');
const QI = 22;
const QFLIPS = [true, true, false];
const qIns = insert(EXAMPLE, QI, flips(QFLIPS));
const qPlaced = qIns.steps.filter((s) => s.kind === 'place');
const QN = 1000;
const qSpace = 2 * QN; // n * (1 + 1/2 + 1/4 + ...)

const quiz = [
  {
    type: 'pick',
    id: 'skip-lists.search-end',
    prompt: `Run SkipSearch(<b>${QK}</b>) on this list. Click the position in S<sub>0</sub> where it ends.`,
    build: () => ({ frame: listFrame(EXAMPLE), answer: [boxId(qSearch.at, 0)], after: searchFrames(EXAMPLE, QK).at(-1) }),
    view: { height: 380 },
    explain: `It ends at <b>${fmt(qSearch.at)}</b>, the largest key \u2264 ${QK}. Scan steps: ${qSearch.steps.filter((s) => s.kind === 'scan').map((s) => `${s.at} (S<sub>${s.level}</sub>)`).join(', ')}. ${QK} is not stored, so the search cannot stop on it; it stops on its predecessor, which is exactly where an insert of ${QK} would go.`,
  },
  {
    type: 'pick',
    id: 'skip-lists.drops',
    prompt: `SkipSearch(<b>${QD}</b>) on the same list. Click every position the search <b>drops down from</b> (sentinels count).`,
    build: () => ({ frame: listFrame(EXAMPLE), answer: qDrops.map((s) => boxId(s.at, s.level + 1)), after: searchFrames(EXAMPLE, QD).at(-1) }),
    view: { height: 380 },
    explain: `${qDrops.length} drops, one per level from S<sub>${EXAMPLE.h}</sub> down to S<sub>0</sub>: from ${qDrops.map((s) => `${fmt(s.at)} in S<sub>${s.level + 1}</sub>`).join(', ')}. It drops whenever the next key is larger than ${QD} (or +\u221e). The search always drops exactly h times, so its cost is h plus the number of scan steps.`,
  },
  {
    type: 'pick',
    id: 'skip-lists.links',
    prompt: `Insert <b>${QI}</b> into this list; the coin flips are ${HT(QFLIPS)}. Click every position whose right link must change to point to a new box of ${QI}.`,
    build: () => {
      const roles = {};
      for (let i = 0; i < qIns.height; i++) roles[boxId(QI, i)] = 'new';
      return { frame: listFrame(EXAMPLE), answer: qPlaced.map((s) => boxId(s.pred, s.level)), after: listFrame(qIns.list, { roles }) };
    },
    view: { height: 380 },
    explain: `The flips ${HT(QFLIPS)} give a tower of height <b>${qIns.height}</b> (S<sub>0</sub> to S<sub>${qIns.height - 1}</sub>). At each of those levels the new box goes right after the largest smaller key in that level: ${qPlaced.map((s) => `${fmt(s.pred)} in S<sub>${s.level}</sub>`).join(', ')}. Nothing changes above S<sub>${qIns.height - 1}</sub>.`,
  },
  {
    type: 'input',
    id: 'skip-lists.space',
    prompt: `A skip list holds n = ${QN.toLocaleString('en-US')} keys. What is the <b>expected</b> total number of key positions over all levels (sentinels not counted)?`,
    answers: [String(qSpace), qSpace.toLocaleString('en-US')],
    placeholder: 'positions',
    explain: `A key is in S<sub>i</sub> with probability 1/2<sup>i</sup> (i heads in a row), so S<sub>i</sub> expects n/2<sup>i</sup> keys. Summing over the levels: n(1 + 1/2 + 1/4 + \u2026) = 2n = <b>${qSpace.toLocaleString('en-US')}</b>. That is O(n) expected space, about twice a plain linked list.`,
  },
  {
    type: 'mcq',
    id: 'skip-lists.log',
    prompt: 'Why does SkipSearch take O(log n) expected time?',
    choices: [
      'Every level halves the remaining keys exactly, as in binary search',
      'The height is O(log n) with high probability, and the expected number of scan steps on each level is at most 2',
      'The coin flips guarantee that no tower is taller than log<sub>2</sub> n',
      'It never scans more than one step per level',
    ],
    answer: 1,
    explain: 'Run the path backward: each scan step on level i lands on a key whose tower stops at level i (otherwise the search would have scanned it one level higher). Each tower continues up with probability 1/2, so the scan steps on a level are like flipping until heads: at most 2 expected. A key reaches S<sub>i</sub> with probability 1/2<sup>i</sup>, so some key does with probability at most n/2<sup>i</sup>, and the height exceeds 3 log n with probability at most 1/n<sup>2</sup>. Halving is only true on average, and nothing caps the height or the scans per level: a run of heads can make one tower very tall.',
  },
  {
    type: 'mcq',
    id: 'skip-lists.worst',
    prompt: 'What is the <b>worst-case</b> time of a search in a skip list with n keys and height h?',
    choices: ['O(log n)', 'O(n + h): unlucky coins can make the structure as bad as a linked list', 'O(h) only', 'O(1) per level, so O(log n)'],
    answer: 1,
    explain: 'The O(log n) bounds are expectations over the coin flips. If every key got the same tower height, every level would be the full list and a search could scan all n keys on one level after h drops: O(n + h). This is very unlikely, and it does not depend on the input order (unlike an unbalanced BST, sorted inserts are no worse than random ones), but it is not ruled out. A balanced tree such as AVL guarantees O(log n) in the worst case.',
  },
];

export default {
  id: 'skip-lists',
  title: 'Skip lists',
  group: 'Randomized structures',
  blurb: 'A sorted linked list with express lanes: each key climbs to the next level on a coin flip, which gives O(log n) expected search, insert and remove without any rebalancing.',
  quiz,
  render(root) {
    root.append(
      p('A sorted array finds a key in O(log n) by binary search, but inserting means shifting everything after it. A sorted linked list inserts in O(1) once you know where, but finding where takes O(n): you can only walk one node at a time. Balanced search trees get both to O(log n) at the cost of rotations and careful case analysis.'),
      p('A <b>skip list</b> (William Pugh, 1990) keeps the linked list and adds <b>express lanes</b>: extra lists above it that hold only some of the keys, so a search can skip long stretches. Which keys go up is decided by <b>flipping coins</b>, not by rebalancing. The result is O(log n) expected time for search, insert and remove, with code much simpler than a balanced tree.'),
    );

    root.append(section('Levels and towers'));
    root.append(
      p('A skip list S is a series of lists S<sub>0</sub>, S<sub>1</sub>, \u2026, S<sub>h</sub>. Each starts with the sentinel <b>\u2212\u221e</b> and ends with <b>+\u221e</b>. S<sub>0</sub> holds every key in order; each list above holds a <b>random subset</b> of the one below, about half of it; the top list S<sub>h</sub> holds only the two sentinels. The copies of one key, stacked from S<sub>0</sub> up, form its <b>tower</b>, linked top to bottom. So every position has a link to the <b>next</b> position in its level and a link to the one <b>below</b> it.'),
      p('Where a tower ends is decided once, when the key is inserted: put it in S<sub>0</sub>, then flip a fair coin; on heads also put it in S<sub>1</sub>, and flip again; on tails stop. So a key reaches S<sub>i</sub> with probability 1/2<sup>i</sup>, and S<sub>i</sub> holds about n/2<sup>i</sup> keys.'),
    );
    root.append(coinsFigure());

    root.append(section('Searching'));
    root.append(
      p('A search starts at the top-left position, \u2212\u221e in S<sub>h</sub>, and repeats two moves. <b>Drop down</b> one level, then <b>scan forward</b> as long as the next key is \u2264 k. A key larger than k means k, if present, lies between the current position and that key, and a lower level has a finer view of that gap. After scanning S<sub>0</sub> the search returns p, the position of the <b>largest key \u2264 k</b>: either k itself or the place k would be inserted.'),
      h('pre', { class: 'code reveal', html: `<span class="kw">Algorithm</span> SkipSearch(k):
  p \u2190 s                       <span class="cm">// start: \u2212\u221e in the top level S<sub>h</sub></span>
  <span class="kw">while</span> below(p) \u2260 null:
    p \u2190 below(p)                <span class="cm">// drop down</span>
    <span class="kw">while</span> k \u2265 key(next(p)):
      p \u2190 next(p)               <span class="cm">// scan forward</span>
  <span class="kw">return</span> p                    <span class="cm">// in S<sub>0</sub>: the largest key \u2264 k</span>` }),
    );
    root.append(searchFigure());
    root.append(
      callout('note', 'Why not stop as soon as k shows up?', 'A search that meets k high up (try 17) can stop there for a lookup, and many implementations do. The textbook version always goes down to S<sub>0</sub>, so the same routine also gives the S<sub>0</sub> position that insert and remove need.'),
    );

    root.append(section('Insert and remove'));
    root.append(
      p('To <b>insert</b> k: search for it, which ends at p, the largest key \u2264 k. If key(p) = k, k is already there. Otherwise add k to S<sub>0</sub> right after p, then flip coins to build its tower. For each heads, walk left from the last position until a position with a box one level up, go up there, and link a new box of k in after it. If the tower reaches the top level S<sub>h</sub>, first add a new sentinel-only level on top, so S<sub>h</sub> is always empty.'),
      p('To <b>remove</b> k: search for it, then delete its box from S<sub>0</sub> and every box above it, linking each pair of neighbors together. If levels at the top are left with only sentinels, keep one and drop the rest.'),
      h('pre', { class: 'code reveal', html: `<span class="kw">Algorithm</span> SkipInsert(k):
  p \u2190 SkipSearch(k)
  <span class="kw">if</span> key(p) = k: <span class="kw">return</span>       <span class="cm">// already present (a map replaces the value)</span>
  q \u2190 null;  i \u2190 \u22121
  <span class="kw">repeat</span>
    i \u2190 i + 1
    <span class="kw">if</span> i \u2265 h:                    <span class="cm">// the tower is reaching the empty top level</span>
      h \u2190 h + 1;  add a new level S<sub>h</sub> with just \u2212\u221e and +\u221e
    <span class="kw">if</span> i &gt; 0:
      <span class="kw">while</span> above(p) = null: p \u2190 prev(p)   <span class="cm">// walk left to a taller tower</span>
      p \u2190 above(p)
    q \u2190 insert k after p, above q     <span class="cm">// link next/prev and below/above</span>
  <span class="kw">until</span> coinFlip() = tails

<span class="kw">Algorithm</span> SkipRemove(k):
  p \u2190 SkipSearch(k)
  <span class="kw">if</span> key(p) \u2260 k: <span class="kw">return</span>       <span class="cm">// not present</span>
  <span class="kw">repeat</span>                          <span class="cm">// from S<sub>0</sub> up the tower</span>
    unlink p from its level;  p \u2190 above(p)
  <span class="kw">until</span> p = null
  remove empty top levels, keeping one` }),
    );
    root.append(updateFigure());
    root.append(
      callout('key', 'Why the express lanes stay balanced', 'Nothing in a skip list ever rebalances. Every tower\u2019s height is chosen by its own coins, independent of the other keys and of the order they arrive in, so each level is a random sample of about half the level below. On average that is exactly the halving a balanced tree enforces with rotations. Sorted inserts, the worst case for a plain BST, are no worse than any other order here: only bad luck with the coins can hurt, and the analysis bounds how likely that is.'),
    );

    root.append(section('Running time and space'));
    root.append(
      p('The <b>height</b>: a key reaches S<sub>i</sub> with probability 1/2<sup>i</sup>, so some key does with probability at most n/2<sup>i</sup>. With i = 3 log n that is 1/n<sup>2</sup>: h is O(log n) with high probability. The <b>scans</b>: look at a search path backward. Each scan step on level i lands on a key whose tower stops at level i, else the search would have passed it higher up, and each tower goes on up with probability 1/2. So the expected number of scan steps per level is at most 2 (flips until the first heads), and the whole search is O(log n) expected. Insert and remove are a search plus O(1) work per level of one tower, whose expected height is 2. <b>Space</b>: level i expects n/2<sup>i</sup> keys, n(1 + 1/2 + 1/4 + \u2026) = 2n positions in all.'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Operation</th><th>Expected</th><th>Worst case</th></tr></thead><tbody>
        <tr><td><b>search</b> (SkipSearch)</td><td class="mono">O(log n)</td><td class="mono">O(n + h)</td></tr>
        <tr><td><b>insert</b>: search, then one tower</td><td class="mono">O(log n)</td><td class="mono">O(n + h)</td></tr>
        <tr><td><b>remove</b>: search, then unlink one tower</td><td class="mono">O(log n)</td><td class="mono">O(n + h)</td></tr>
        <tr><td>height h</td><td class="mono">O(log n)</td><td class="mono">unbounded (coins)</td></tr>
        <tr><td>space</td><td class="mono">O(n)</td><td class="mono">O(n \u00b7 h)</td></tr>
      </tbody>` })),
      callout('warn', 'Expected, not guaranteed', 'The bounds hold for every input, but they are averages over the coin flips. A run of unlucky coins (every key with the same tower height, say) makes a search scan the whole list. That is astronomically unlikely for large n, yet a real-time system that needs a hard bound should use a balanced tree. Libraries also cap the height: Redis allows 32 levels and LevelDB 12.'),
    );
    root.append(
      p('Why use them at all, with balanced trees available? The code is short, there are no rotations, and an insert only touches the few neighbors of one tower, all in one direction. That makes skip lists easy to make <b>concurrent</b>: Java\u2019s <span class="mono">ConcurrentSkipListMap</span> is lock-free. They also run real systems: <b>Redis</b> sorted sets are skip lists (promotion probability 1/4), and the in-memory table of <b>LevelDB</b> and RocksDB is one.'),
    );

    root.append(checkpoint(quiz));
  },
};
