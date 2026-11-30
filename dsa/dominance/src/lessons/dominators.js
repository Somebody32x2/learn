import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { Scene } from '../../../shared/core/scene.js';
import { figure, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { CFG, QUIZ, backEdges, cfgFrame, dominators, dominatorFrames, idoms, naturalLoop, preds, treeFrames } from '../model/dominance.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const RUN = dominators(CFG);
const IDOM = idoms(CFG, RUN.dom);
const set = (xs) => `{${xs.join(', ')}}`;

/* ---------- figures ---------- */

/** Click a node: its dominators light up. */
function exploreFigure() {
  const say = h('div', { class: 'caption', 'aria-live': 'polite' });
  const stage = h('div', { class: 'stage' });
  const show = (n) => {
    const roles = {};
    if (n) {
      for (const d of RUN.dom[n]) roles[`v${d}`] = d === n ? 'visit' : 'found';
      for (const v of CFG.nodes) if (!RUN.dom[n].includes(v.id)) roles[`v${v.id}`] = 'dim';
    }
    view.show(cfgFrame(CFG, { roles, tags: n && IDOM[n] ? { [`v${IDOM[n]}`]: ['idom'] } : {} }));
    if (!n) return void (say.innerHTML = 'Click any block to see which blocks dominate it.');
    const strict = RUN.dom[n].filter((d) => d !== n);
    say.innerHTML = n === CFG.entry
      ? `<b>${n}</b> is the entry: only ${n} itself dominates it.`
      : `Every path from ${CFG.entry} to <b>${n}</b> passes through ${set(strict)} (green), so they <b>strictly dominate</b> ${n}; ${n} also dominates itself. The closest of them, <b>${IDOM[n]}</b>, is its immediate dominator (tagged). Every faded block can be avoided: some path reaches ${n} without it.`;
  };
  const view = new Scene(stage, { height: 460, onPick: (id) => id.startsWith('v') && show(id.slice(1)) });
  show(null);
  return figure({ title: 'Who dominates whom', wide: true, note: 'A box is a basic block; an arrow is a possible jump. The curved arrow from B3 back to B1 closes a loop.' }, stage, say);
}

function iterateFigure() {
  const host = h('div');
  const fig = figure({ title: 'The iterative algorithm', wide: true, note: 'Sets of B-numbers: {0,1,5} means {B0, B1, B5}. Dark: the block being recomputed; outlined: its predecessors.' }, host);
  new Player(host, { frames: dominatorFrames(CFG, RUN), view: { height: 480 } });
  return fig;
}

function treeFigure() {
  const host = h('div');
  const fig = figure({ title: 'From dominators to the dominator tree', wide: true }, host);
  new Player(host, { frames: treeFrames(CFG, RUN), view: { height: 480 } });
  return fig;
}

function loopFigure() {
  const host = h('div');
  const [edge] = backEdges(CFG, RUN.dom);
  const [tail, head] = edge;
  const body = naturalLoop(CFG, edge);
  const loopRoles = Object.fromEntries(body.map((n) => [`v${n}`, n === head ? 'visit' : 'info']));
  const fig = figure({ title: 'A back edge and its natural loop', wide: true }, host);
  new Player(host, {
    frames: [
      cfgFrame(CFG, { roles: { [`e${tail}-${head}`]: 'path', [`v${head}`]: 'visit', [`v${tail}`]: 'path' }, caption: `${tail} \u2192 ${head} is a <b>back edge</b>: its head ${head} dominates its tail ${tail}. Every other edge here goes to a block its tail does not dominate.` }),
      cfgFrame(CFG, { roles: { ...loopRoles, [`e${tail}-${head}`]: 'path' }, caption: `Its <b>natural loop</b>: the header ${head} plus every block that can reach ${tail} without going through ${head}: ${set(body)}. ${CFG.exit} and ${CFG.entry} are outside.` }),
    ],
    view: { height: 480 },
  });
  return fig;
}

/* ---------- checkpoint ---------- */

const qRun = dominators(QUIZ);
const qIdom = idoms(QUIZ, qRun.dom);
const qFrame = () => cfgFrame(QUIZ, { tags: { [`v${QUIZ.entry}`]: ['entry'] } });
const QN = 'F';
const QI = 'G';
const qBack = backEdges(QUIZ, qRun.dom)[0];
const qLoop = naturalLoop(QUIZ, qBack);
const route = (n) => {
  // One path from the entry to n per predecessor, for the explanations.
  const way = (x) => {
    const path = [x];
    for (let y = x; y !== QUIZ.entry; ) {
      y = preds(QUIZ, y).find((p) => qRun.order.indexOf(p) < qRun.order.indexOf(y));
      path.unshift(y);
    }
    return path.join(' \u2192 ');
  };
  return preds(QUIZ, n).filter((p) => qRun.order.indexOf(p) < qRun.order.indexOf(n)).map((p) => `${way(p)} \u2192 ${n}`);
};

const quiz = [
  {
    type: 'pick',
    id: 'dominators.dom',
    prompt: `A new CFG with entry ${QUIZ.entry}. Click every block that <b>dominates ${QN}</b> (a block dominates itself).`,
    build: () => ({ frame: qFrame(), answer: qRun.dom[QN].map((n) => `v${n}`) }),
    view: { height: 380 },
    explain: `Dom(${QN}) = <b>${set(qRun.dom[QN])}</b>. ${QN} can be reached as ${route(QN).join(' and as ')}: a block on only one of those paths does not dominate ${QN}. ${QUIZ.entry} and ${qIdom[QN]} are on every path, and ${QN} dominates itself.`,
  },
  {
    type: 'input',
    id: 'dominators.idom',
    prompt: `Same CFG. What is idom(<b>${QI}</b>)?`,
    answers: [qIdom[QI]],
    placeholder: 'a block',
    explain: `Dom(${QI}) = ${set(qRun.dom[QI])}. The strict dominators are ${set(qRun.dom[QI].filter((n) => n !== QI))}; the closest to ${QI}, the one dominated by all the others, is <b>${qIdom[QI]}</b>.`,
  },
  {
    type: 'input',
    id: 'dominators.idom-join',
    prompt: `Same CFG. What is idom(<b>E</b>)?`,
    answers: [qIdom.E],
    placeholder: 'a block',
    explain: `<b>${qIdom.E}</b>. E is reached from C and from D, so neither dominates it. The nearest block on every path is ${qIdom.E}, which is not one of E\u2019s predecessors: an idom does not have to be.`,
  },
  {
    type: 'mcq',
    id: 'dominators.tree',
    prompt: 'Why do the immediate dominators always form a tree?',
    choices: [
      'Because every CFG is a tree once the back edges are removed',
      'The dominators of n are totally ordered along every path from the entry, so n has exactly one closest strict dominator, and following idom always ends at the entry',
      'Because each block has exactly one predecessor',
      'They only form a tree when the CFG has no loops',
    ],
    answer: 1,
    explain: 'If d1 and d2 both strictly dominate n, one of them dominates the other (on any path to n, whichever comes later is dominated by the earlier). So the strict dominators of n form a chain, its last link is the unique idom(n), and every node but the entry has exactly one parent. Loops and join nodes change which node is the parent, never that there is exactly one. Removing back edges does not make a CFG a tree: if-then-else joins remain.',
  },
  {
    type: 'mcq',
    id: 'dominators.loop',
    prompt: `In this CFG, which edge is a back edge?`,
    choices: [['D', 'E'], ['G', 'F'], qBack, ['F', 'H']].map(([a, b]) => `${a} \u2192 ${b}`),
    answer: 2,
    explain: `<b>${qBack[0]} \u2192 ${qBack[1]}</b>: its head ${qBack[1]} dominates its tail ${qBack[0]}. Its natural loop is ${set(qLoop)}. D \u2192 E and G \u2192 F go to join nodes their tails do not dominate (E is also reached from C, F from E), and F \u2192 H leaves the loop.`,
  },
];

export default {
  id: 'dominators',
  title: 'Dominators',
  group: 'Dominance',
  blurb: 'Which blocks every path to a block must pass through: the iterative algorithm, immediate dominators, the dominator tree, and loops.',
  quiz,
  render(root) {
    root.append(
      p('A compiler sees a function as a <b>control-flow graph</b> (CFG): each node is a <b>basic block</b>, straight-line code that always runs from top to bottom, and an edge B \u2192 C means control can jump from the end of B to the start of C. One block is the <b>entry</b>, where every run starts.'),
      p('Many questions a compiler asks are of the form "is this block <em>certain</em> to have run before that one?" Can this computation be moved earlier? Is this value always defined here? Which blocks make up a loop? <b>Dominance</b> answers all of them.'),
    );

    root.append(section('Dominance'));
    root.append(
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<tbody>
        <tr><td><b>d dominates n</b></td><td>every path from the entry to n goes through d. Every block dominates itself.</td></tr>
        <tr><td><b>d strictly dominates n</b></td><td>d dominates n and d \u2260 n.</td></tr>
        <tr><td><b>idom(n)</b>, the immediate dominator</td><td>the strict dominator of n that is closest to n: every other strict dominator of n also dominates it. Every block except the entry has exactly one.</td></tr>
      </tbody>` })),
      p('Click the blocks of the CFG below. Watch B3: two ways lead into it, through B2 and through B7, so neither of them dominates B3. Only blocks that every way in has to pass, B0 and B1, do.'),
    );
    root.append(exploreFigure());

    root.append(section('Computing dominators'));
    root.append(
      p('A block dominates n if it is n itself, or if it dominates <em>all</em> of n\u2019s predecessors: whichever way control comes into n, it passed that block. That gives one equation per block:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: '<tbody><tr><td class="mono">Dom(entry) = {entry}<br>Dom(n) = {n} \u222a \u22c2 Dom(p) over the predecessors p of n</td><td>Solve by starting every other set at "all blocks" and recomputing until nothing changes. Sets only ever shrink, so it stops.</td></tr></tbody>' })),
      h('pre', { class: 'code reveal', html: `<span class="kw">Algorithm</span> Dominators(G):
  Dom(entry) \u2190 {entry}
  Dom(n) \u2190 all blocks, for every other block n
  <span class="kw">repeat</span>
    <span class="kw">for each</span> block n \u2260 entry, in reverse postorder:
      Dom(n) \u2190 {n} \u222a \u22c2<sub>p \u2208 preds(n)</sub> Dom(p)
  <span class="kw">until</span> no set changed in a whole round` }),
      p('<b>Reverse postorder</b> (the reverse of the order a depth-first search finishes blocks) visits a block after all its predecessors except those reached through a back edge, so information flows forward in one sweep. Step through it:'),
    );
    root.append(iterateFigure());
    root.append(
      callout('note', 'Faster algorithms', 'Each round costs O(n) set operations of O(n) each. Cooper, Harvey and Kennedy\u2019s version stores only idom(n) and intersects by walking up the tree, which is what most compilers use; on real CFGs it needs very few rounds. Lengauer and Tarjan\u2019s algorithm is O(m \u03b1(m, n)), nearly linear, and wins on huge graphs.'),
    );

    root.append(section('The dominator tree'));
    root.append(
      p('If two blocks both strictly dominate n, one of them dominates the other: on any path to n, the one passed later is dominated by the earlier. So the strict dominators of n form a chain, and the last link of the chain is idom(n). Draw an edge from idom(n) to n for every block and you get a tree:'),
    );
    root.append(treeFigure());
    root.append(
      callout('key', 'Ancestors are dominators', 'In the dominator tree, d dominates n exactly when d is an ancestor of n (or n itself). Dom(n) is the path from the root to n, so the tree stores every Dom set in O(n) space, and "does d dominate n?" is an ancestor test.'),
    );

    root.append(section('Loops'));
    root.append(
      p('An edge t \u2192 h is a <b>back edge</b> when its head h dominates its tail t: control returns to a block it must already have passed. Each back edge defines a <b>natural loop</b> with header h: h plus every block that can reach t without going through h. This is how compilers find loops to optimize, without ever seeing the source\u2019s <span class="mono">while</span>.'),
    );
    root.append(loopFigure());

    root.append(checkpoint(quiz));
  },
};
