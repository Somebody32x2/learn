import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { CFG, QUIZ, cfgFrame, dominators, frontierFrames, frontiers, idoms, phiFrames, phiPlacement, preds } from '../model/dominance.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const set = (xs) => `{${xs.join(', ')}}`;
const RUN = dominators(CFG);
const IDOM = idoms(CFG, RUN.dom);
const DF = frontiers(CFG, IDOM);

/* ---------- figures ---------- */

function frontierFigure() {
  const host = h('div');
  const fig = figure({ title: 'Dominance frontiers, one runner at a time', wide: true, note: 'Solid lines: the dominator tree. Dashed arrows: the CFG edges that are not tree edges. Blue: the join node being handled; dark: the runner; green: where the runner stops, idom of the join node.' }, host);
  new Player(host, { frames: frontierFrames(CFG, IDOM, DF), view: { height: 400 } });
  return fig;
}

const DEFS = { 'B2, B7': ['B2', 'B7'], B5: ['B5'], 'B6, B8': ['B6', 'B8'] };

function phiFigure() {
  let player;
  const host = h('div');
  const fig = figure(
    {
      title: 'Placing \u03c6-functions',
      wide: true,
      tools: [segmented(Object.keys(DEFS).map((k) => ({ value: k, label: `x set in ${k}` })), 'B2, B7', (v) => player.load(phiFrames(CFG, DF.df, DEFS[v])), { label: 'Blocks that assign x' })],
      note: 'Blue: blocks that assign x. Green: blocks that get x \u2190 \u03c6(\u2026) at their start. Dark: the block taken off the worklist.',
    },
    host,
  );
  player = new Player(host, { frames: phiFrames(CFG, DF.df, DEFS['B2, B7']), view: { height: 480 } });
  return fig;
}

/* ---------- checkpoint ---------- */

const qRun = dominators(QUIZ);
const qIdom = idoms(QUIZ, qRun.dom);
const qDF = frontiers(QUIZ, qIdom).df;
const QN = 'D';
const QDEFS = ['C', 'G'];
const qPhi = phiPlacement(qDF, QDEFS).phis;
const qFrame = (labels = {}) => cfgFrame(QUIZ, { labels, tags: { [`v${QUIZ.entry}`]: ['entry'] } });
const domLabels = Object.fromEntries(Object.entries(qRun.dom).map(([n, s]) => [n, `{${s.join(',')}}`]));

const quiz = [
  {
    type: 'pick',
    id: 'frontiers.df',
    prompt: `The checkpoint CFG again, with its Dom sets. Click every block in <b>DF(${QN})</b>.`,
    build: () => ({ frame: qFrame(domLabels), answer: qDF[QN].map((n) => `v${n}`) }),
    view: { height: 380 },
    explain: `DF(${QN}) = <b>${set(qDF[QN])}</b>. ${QN} dominates ${set(Object.keys(qRun.dom).filter((y) => qRun.dom[y].includes(QN)))}. Its dominance ends where an edge leaves that region: ${qDF[QN].map((y) => `${y} (from ${preds(QUIZ, y).filter((x) => qRun.dom[x]?.includes(QN)).join(', ')}; ${y} is also reached from ${preds(QUIZ, y).filter((x) => !qRun.dom[x]?.includes(QN)).join(', ')})`).join(' and ')}. G is not in it: ${QN} strictly dominates G.`,
  },
  {
    type: 'input',
    id: 'frontiers.self',
    prompt: 'Same CFG. Which block is in its <b>own</b> dominance frontier? (one block)',
    answers: Object.keys(qDF).filter((n) => qDF[n].includes(n)),
    placeholder: 'a block',
    explain: `<b>${Object.keys(qDF).filter((n) => qDF[n].includes(n)).join(', ')}</b>: the loop header. It dominates F, the tail of the back edge F \u2192 B, and a block never <em>strictly</em> dominates itself, so B lands in DF(B). The header of every loop is in its own frontier, which is why loop headers get \u03c6-functions.`,
  },
  {
    type: 'pick',
    id: 'frontiers.phi',
    prompt: `Same CFG. A variable x is assigned in ${QDEFS.join(' and ')} only. Click every block that needs x \u2190 \u03c6(\u2026) (the iterated dominance frontier).`,
    build: () => ({ frame: qFrame(), answer: qPhi.map((n) => `v${n}`) }),
    view: { height: 380 },
    explain: `<b>${set(qPhi)}</b>. DF(C) = ${set(qDF.C)} and DF(G) = ${set(qDF.G)}. The \u03c6 in E is a new assignment, and DF(E) = ${set(qDF.E)}; the \u03c6 in F adds DF(F) = ${set(qDF.F)}: the loop header, where the value from before the loop meets the value from the last iteration. DF(B) = ${set(qDF.B)} adds nothing new.`,
  },
  {
    type: 'mcq',
    id: 'frontiers.def',
    prompt: 'Which description of y \u2208 DF(n) is right?',
    choices: [
      'n dominates y',
      'y is a successor of n in the CFG',
      'n dominates a predecessor of y, but does not strictly dominate y',
      'n and y are in the same natural loop',
    ],
    answer: 2,
    explain: 'The frontier is where n\u2019s dominance <em>ends</em>: one step past the region n dominates. A y that n strictly dominates is inside the region, not on its border. A successor of n is in DF(n) only if it is also reached another way (in the main example B1 \u2192 B2, but B2 \u2209 DF(B1)).',
  },
  {
    type: 'mcq',
    id: 'frontiers.join',
    prompt: 'Why does the runner algorithm only start from join nodes (blocks with two or more predecessors)?',
    choices: [
      'Join nodes are the only blocks that can be in any dominance frontier: a block with one predecessor p is dominated by everything that dominates p',
      'Only join nodes have an immediate dominator',
      'It is an optimization that may miss some frontier entries',
      'Blocks with one predecessor are always in their own frontier',
    ],
    answer: 0,
    explain: 'If y has a single predecessor p, every path to y goes through p, so whatever dominates p dominates y too, and strictly unless it is y itself. So nothing has y in its frontier and skipping it loses nothing. (The entry has no predecessors at all.) Every block but the entry has an idom.',
  },
];

export default {
  id: 'frontiers',
  title: 'Dominance frontiers',
  group: 'Dominance',
  blurb: 'Where a block\u2019s dominance ends: the definition, Cooper, Harvey and Kennedy\u2019s runner algorithm, and \u03c6-placement for SSA form.',
  quiz,
  render(root) {
    root.append(
      p('A block n dominates a region of the CFG. Its <b>dominance frontier</b> is the border of that region: the blocks just past it, where control from inside n\u2019s region meets control that never went through n.'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: '<tbody><tr><td class="mono">DF(n) = { y : n dominates a predecessor of y,<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;and n does not strictly dominate y }</td><td>y is one edge outside n\u2019s region (or n itself, at a loop header).</td></tr></tbody>' })),
      p('In the running example, B5 dominates B5, B6, B7 and B8. Control leaves that region along B7 \u2192 B3, and B3 is also reached from B2, so DF(B5) = {B3}. B1 dominates B3, which jumps back to B1, and B1 does not strictly dominate itself: DF(B1) = {B1}.'),
    );

    root.append(section('Computing frontiers'));
    root.append(
      p('Only <b>join nodes</b>, with two or more predecessors, can be in a frontier: a block with a single predecessor p is dominated by everything that dominates p. For a join node y, walk up the dominator tree from each predecessor. Every block passed dominates that predecessor but not y, so y belongs in its frontier. Stop at idom(y): it and everything above it strictly dominate y.'),
      h('pre', { class: 'code reveal', html: `<span class="kw">Algorithm</span> DominanceFrontiers(G, idom):    <span class="cm">// Cooper, Harvey &amp; Kennedy</span>
  DF(n) \u2190 \u2205 for every block n
  <span class="kw">for each</span> block y with two or more predecessors:
    <span class="kw">for each</span> predecessor p of y:
      runner \u2190 p
      <span class="kw">while</span> runner \u2260 idom(y):
        DF(runner) \u2190 DF(runner) \u222a {y}
        runner \u2190 idom(runner)` }),
    );
    root.append(frontierFigure());
    root.append(
      callout('note', 'Cost', 'Each step of a walk either adds a new entry to some frontier or stops, so the total work is O(m + the sum of the frontier sizes). The frontiers can in principle be quadratic in size, but on real programs they are small and this runs in about linear time.'),
    );

    root.append(section('Where frontiers are used: SSA form'));
    root.append(
      p('In <b>static single assignment</b> (SSA) form every variable is assigned exactly once, which makes many optimizations simple. Where two assignments of x can reach the same block along different edges, SSA inserts x \u2190 \u03c6(x<sub>1</sub>, x<sub>2</sub>): "whichever value arrived". The question is <em>where</em>.'),
      p('An assignment in block n reaches, unopposed, everything n dominates. The first blocks where another value can arrive are exactly DF(n). A \u03c6 is itself a new assignment, so repeat from every block that just got one, until nothing changes. The result is the <b>iterated dominance frontier</b> DF<sup>+</sup>, and Cytron et al. proved it is exactly the set of blocks that need a \u03c6 (before removing the ones whose result is never used).'),
    );
    root.append(phiFigure());
    root.append(
      callout('key', 'The rule', 'A variable assigned in blocks S needs \u03c6-functions in DF<sup>+</sup>(S): start a worklist with S; for each block taken off it, give every block of its frontier a \u03c6 (once), and put those blocks on the worklist too.'),
    );

    root.append(checkpoint(quiz));
  },
};
