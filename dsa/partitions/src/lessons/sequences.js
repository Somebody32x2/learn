import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { LOPS, runLists, listFrame, listFrames } from '../model/lists.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const opText = ([kind, a, b]) => (kind === 'find' ? `find(${a})` : `union(${a}, ${b})`);

/* ---------- figure ---------- */

const N = 8;
const done = runLists(N, LOPS);
const maxMoves = Math.max(...done.moves);
const totalMoves = done.moves.reduce((t, k) => t + k, 0);

function listFigure() {
  const host = h('div');
  const fig = figure(
    {
      title: 'Clusters as sequences',
      wide: true,
      note: `Operations: ${LOPS.map(opText).join(', ')}. Each row is one cluster\u2019s list, leader first; an arrow is the list\u2019s next reference. The array on top is every position\u2019s reference to its list, shown as that list\u2019s leader. The badge counts positions moved so far.`,
    },
    host,
  );
  new Player(host, { frames: listFrames(N, LOPS), view: { height: 460 } });
  return fig;
}

/* ---------- checkpoint ---------- */

const QN = 9;
const QBUILD = [
  ['union', 1, 0],
  ['union', 2, 0],
  ['union', 4, 3],
  ['union', 5, 6],
  ['union', 7, 6],
  ['union', 8, 6],
];
const QU = ['union', 4, 1];
const qBefore = runLists(QN, QBUILD);
const qAfter = runLists(QN, [...QBUILD, QU]);
const qMove = qAfter.steps.at(-1);
const QU2 = ['union', 5, 0];
const QF = 8;
const q2 = runLists(QN, [...QBUILD, QU, QU2]);
const q2Move = q2.steps.at(-1);
const listOf = (state, x) => state.lists.find((l) => l.includes(x));

const MN = 1024;

const quiz = [
  {
    type: 'pick',
    id: 'partitions.seq.moved',
    prompt: `Three clusters stored as sequences. Run <b>union(${QU[1]}, ${QU[2]})</b>. Click every position that <b>moves</b> to another list.`,
    build: () => ({
      frame: listFrame(qBefore, { array: false }),
      answer: qMove.moved.map((x) => `c${x}`),
      after: listFrame(qAfter, { array: false, roles: Object.fromEntries(qMove.moved.map((x) => [`c${x}`, 'new'])) }),
    }),
    view: { height: 200 },
    explain: () => `${QU[1]} is in [${listOf(qBefore, QU[1]).join(', ')}] (${listOf(qBefore, QU[1]).length} positions) and ${QU[2]} in [${listOf(qBefore, QU[2]).join(', ')}] (${listOf(qBefore, QU[2]).length}). The smaller list moves as a whole, its leader included: <b>${qMove.moved.join(', ')}</b> go to the end of ${qMove.into}\u2019s list and point at it. Moving only ${QU[1]} would split its cluster.`,
  },
  {
    type: 'input',
    id: 'partitions.seq.find',
    prompt: `Continue from the last question: after union(${QU[1]}, ${QU[2]}), run <b>union(${QU2[1]}, ${QU2[2]})</b>. What does <b>find(${QF})</b> return now?`,
    answers: [String(q2.leader[QF])],
    placeholder: 'leader',
    explain: () => `<b>${q2.leader[QF]}</b>. ${QU2[1]}\u2019s list has ${q2Move.sizes[0]} positions and ${QU2[2]}\u2019s has ${q2Move.sizes[1]}, so ${QU2[1]}\u2019s list (${q2Move.moved.join(', ')}) moves into ${q2Move.into}\u2019s, and every moved position, ${QF} included, now refers to the list led by ${q2Move.into}. find reads that reference and returns the list\u2019s first position.`,
  },
  {
    type: 'input',
    id: 'partitions.seq.moves',
    prompt: `A partition of ${MN.toLocaleString('en-US')} elements stored as sequences, union moving the smaller list. Over any sequence of operations, at most how many times can one position move?`,
    answers: [String(Math.log2(MN))],
    placeholder: 'moves',
    explain: `<b>${Math.log2(MN)}</b> = log<sub>2</sub> ${MN.toLocaleString('en-US')}. A position moves only out of the smaller list, so the list it lands in is at least twice the size of the one it left. After m moves it is in a cluster of at least 2<sup>m</sup> positions, and no cluster holds more than ${MN.toLocaleString('en-US')}.`,
  },
  {
    type: 'mcq',
    id: 'partitions.seq.single',
    prompt: 'Sequences, smaller into larger. What does one union cost in the <b>worst case</b>, on n elements?',
    choices: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    answer: 2,
    explain: 'Two clusters of n/2 positions each: whichever list moves, n/2 positions are touched, so O(n). The O(k + n log n) bound is for a whole sequence of operations. Averaged over it the moves are cheap, but one union can still be expensive.',
  },
];

export default {
  id: 'sequences',
  title: 'Clusters as sequences',
  blurb: 'Each cluster a list, each position pointing at its list: find in O(1), union moves the smaller list into the larger, and k operations cost O(k + n log n).',
  quiz,
  render(root) {
    root.append(
      p('The simplest implementation keeps one <b>sequence</b> (a linked list) per cluster. A position stores its element and a reference to the sequence that holds it, and the <b>first</b> position of each sequence serves as the cluster\u2019s leader.'),
      h('pre', { class: 'code reveal', html: `<span class="kw">Algorithm</span> makeCluster(x):
  L \u2190 a new sequence holding x\u2019s position p;  p.list \u2190 L
  <span class="kw">return</span> p

<span class="kw">Algorithm</span> find(p):
  <span class="kw">return</span> p.list.first()                 <span class="cm">// O(1)</span>

<span class="kw">Algorithm</span> union(p, q):
  A \u2190 p.list;  B \u2190 q.list
  <span class="kw">if</span> A = B: <span class="kw">return</span>                    <span class="cm">// already one cluster</span>
  <span class="kw">if</span> |A| &gt; |B|: swap A and B           <span class="cm">// A is the smaller (a tie moves p\u2019s)</span>
  <span class="kw">for each</span> position r <span class="kw">in</span> A:
    remove r from A;  B.addLast(r);  r.list \u2190 B` }),
      p('makeCluster and find are O(1). union has to visit every position of one list to repoint it, so it moves the positions of the <b>smaller</b> list into the larger: O(min(n<sub>p</sub>, n<sub>q</sub>)), where n<sub>p</sub> and n<sub>q</sub> are the sizes of the two clusters. The larger list keeps its leader.'),
    );
    root.append(listFigure());
    root.append(
      p(`Across all ${LOPS.length} operations there were ${totalMoves} moves. Position ${done.moves.indexOf(maxMoves)} moved the most, ${maxMoves} time${maxMoves === 1 ? '' : 's'}, and no position can move more than log<sub>2</sub> ${N} = ${Math.log2(N)} times. That is no accident.`),
    );

    root.append(section('Cheap on average: O(k + n log n)'));
    root.append(
      p('One union can still cost O(n): merge two clusters of n/2 and n/2 positions move. But big moves cannot happen often, and an <b>amortized</b> analysis shows it, with the accounting method. Say one unit of work pays for a makeCluster, a find, the constant work of a union (looking up two lists and comparing their sizes), or the move of one position.'),
      h('ul', { class: 'reveal' },
        h('li', { html: 'Charge each makeCluster, each find and the constant part of each union to <b>the operation itself</b>: one unit each, k units for k operations.' }),
        h('li', { html: 'Charge each move to <b>the position that moves</b>. A position moves only out of the smaller list, into a list at least as large, so its cluster at least <b>doubles</b> each time. A cluster never holds more than n positions, so one position moves at most log<sub>2</sub> n times: at most n log<sub>2</sub> n units over all positions.' }),
      ),
      callout('key', 'k operations in O(k + n log n)', 'With the sequence implementation, any series of k makeCluster, union and find operations on an initially empty partition with at most n elements takes <b>O(k + n log n)</b> time. find is O(1) every time; the moves are what union pays for, and they total O(n log n) however the unions are arranged.'),
      callout('note', 'Moving the larger list instead', 'Without the size rule, union(0, 1), union(0, 2), \u2026 with the growing list moving every time costs 1 + 2 + \u2026 + (n \u2212 1) = O(n\u00b2) moves. Picking the smaller list is the whole trick, and trees will use the same idea for heights.'),
    );

    root.append(checkpoint(quiz));
  },
};
