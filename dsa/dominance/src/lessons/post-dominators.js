import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { CFG, QUIZ, cfgFrame, dominators, frontiers, idoms, postFrames, reverse, succs } from '../model/dominance.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const set = (xs) => `{${xs.join(', ')}}`;

/** Post-dominator sets, ipdom and control dependence (the reverse CFG's dominance frontiers) of a CFG. */
function post(cfg) {
  const rev = reverse(cfg);
  const { dom: pdom } = dominators(rev);
  const ipdom = idoms(rev, pdom);
  const cd = frontiers(rev, ipdom).df; // cd[y]: the branches y is control dependent on
  return { rev, pdom, ipdom, cd };
}

const P = post(CFG);

/* ---------- figures ---------- */

function postFigure() {
  const host = h('div');
  const fig = figure({ title: 'Post-dominators are dominators of the reverse CFG', wide: true, note: 'Sets of B-numbers: {3,4} means {B3, B4}.' }, host);
  new Player(host, { frames: postFrames(CFG), view: { height: 480 } });
  return fig;
}

function cdFigure() {
  const host = h('div');
  const branches = CFG.nodes.map((n) => n.id).filter((n) => succs(CFG, n).length > 1);
  const frames = branches.map((x) => {
    const dep = CFG.nodes.map((n) => n.id).filter((y) => P.cd[y]?.includes(x));
    const roles = { [`v${x}`]: 'visit' };
    for (const y of dep) roles[`v${y}`] = y === x ? 'warn' : 'info';
    roles[`v${P.ipdom[x]}`] = roles[`v${P.ipdom[x]}`] ?? 'found';
    return cfgFrame(CFG, {
      roles,
      tags: { [`v${P.ipdom[x]}`]: ['ipdom'] },
      caption: `${x} branches to ${succs(CFG, x).join(' or ')}. Blocks <b>control dependent</b> on ${x} (blue): ${set(dep)}. Whether they run depends on which way ${x} goes. The two ways meet again at ipdom(${x}) = <b>${P.ipdom[x]}</b> (green), which runs either way.${dep.includes(x) ? ` ${x} itself is in the set: going back around the loop decides whether ${x} runs again.` : ''}`,
    });
  });
  const fig = figure({ title: 'Control dependence, branch by branch', wide: true }, host);
  new Player(host, { frames, view: { height: 480 } });
  return fig;
}

/* ---------- checkpoint ---------- */

const Q = post(QUIZ);
const qFrame = () => cfgFrame(QUIZ, { tags: { [`v${QUIZ.exit}`]: ['exit'] } });
const QN = 'D';
const QI = 'C';
const QB = 'D';
const qDep = QUIZ.nodes.map((n) => n.id).filter((y) => Q.cd[y]?.includes(QB));

const quiz = [
  {
    type: 'pick',
    id: 'post.pdom',
    prompt: `The checkpoint CFG, exit ${QUIZ.exit}. Click every block that <b>post-dominates ${QN}</b> (a block post-dominates itself).`,
    build: () => ({ frame: qFrame(), answer: Q.pdom[QN].map((n) => `v${n}`) }),
    view: { height: 380 },
    explain: `PDom(${QN}) = <b>${set(Q.pdom[QN])}</b>. From ${QN} control goes to E or to G, so neither is certain, but both ways reach F, and from F the only way out is ${QUIZ.exit}. B is not: from F the program can leave without going around the loop again.`,
  },
  {
    type: 'input',
    id: 'post.ipdom',
    prompt: `Same CFG. What is ipdom(<b>${QI}</b>)?`,
    answers: [Q.ipdom[QI]],
    placeholder: 'a block',
    explain: `PDom(${QI}) = ${set(Q.pdom[QI])}; the closest strict post-dominator is <b>${Q.ipdom[QI]}</b>: ${QI}\u2019s only successor, so it always runs next.`,
  },
  {
    type: 'pick',
    id: 'post.cd',
    prompt: `Same CFG. Click every block that is <b>control dependent on ${QB}</b>: whether it runs is decided by which way ${QB} branches.`,
    build: () => ({ frame: qFrame(), answer: qDep.map((n) => `v${n}`) }),
    view: { height: 380 },
    explain: `<b>${set(qDep)}</b>. ${QB} goes to E or G. G runs only on one side; E is also reached from C, but after ${QB} it runs only if ${QB} picks it. F runs either way: it is ipdom(${QB}) = ${Q.ipdom[QB]}, where the two ways meet again. In general y is control dependent on x exactly when x is in y\u2019s dominance frontier in the reverse CFG.`,
  },
  {
    type: 'mcq',
    id: 'post.exits',
    prompt: 'A function has two <span class="mono">return</span> blocks. How do you compute post-dominators?',
    choices: [
      'Post-dominators are undefined for such functions',
      'Pick either return block as the exit; the answer is the same',
      'Add one new exit block with an edge from every return block, and use it as the reverse CFG\u2019s entry',
      'Run the dominator algorithm on the original CFG and reverse each set',
    ],
    answer: 2,
    explain: 'The reverse CFG needs a single entry, so add a virtual exit that every return block jumps to (compilers do the same for infinite loops, with a fake edge). Choosing one real return would ignore every path through the other. Dominators of the original CFG answer a different question: what must run before, not after.',
  },
];

export default {
  id: 'post-dominators',
  title: 'Post-dominators',
  group: 'Dominance',
  blurb: 'Dominance run backwards from the exit: what must run after a block, where branches meet again, and control dependence.',
  quiz,
  render(root) {
    root.append(
      p('Dominance looks backwards: what must have run before a block. Turn it around and ask what <em>must still run</em> after it. A block p <b>post-dominates</b> n if every path from n to the exit passes through p. As before, every block post-dominates itself, and ipdom(n), the <b>immediate post-dominator</b>, is the closest strict one.'),
    );

    root.append(section('Same algorithm, reversed graph'));
    root.append(
      p('Flip every edge and make the exit the entry. A path from n to the exit becomes a path from the exit to n, so post-dominance in the CFG is plain dominance in this <b>reverse CFG</b>. No new algorithm is needed:'),
    );
    root.append(postFigure());
    root.append(
      callout('warn', 'One exit', 'The reverse CFG needs a single entry, so the CFG needs a single exit. With several <span class="mono">return</span> blocks, add a virtual exit block that all of them jump to. A loop with no way out never reaches any exit; compilers add a fake edge from it to the exit so every block has a place in the post-dominator tree.'),
    );

    root.append(section('Where branches meet again'));
    root.append(
      p(`ipdom(x) of a branch block x is where its two ways <b>reconverge</b>: the first block that runs whichever way x went. In the example, ipdom(B1) = ${P.ipdom.B1} and ipdom(B5) = ${P.ipdom.B5}. GPUs use exactly this: when the threads of a warp disagree at a branch, each side runs with the other threads masked off, and they join up again at the immediate post-dominator.`),
    );

    root.append(section('Control dependence'));
    root.append(
      p('Block y is <b>control dependent</b> on branch x when x decides whether y runs: one of x\u2019s successors leads to y for sure (y post-dominates it), but x as a whole does not (y does not strictly post-dominate x). Compare that with the definition of a dominance frontier, with the edges reversed:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: '<tbody><tr><td class="mono">y is control dependent on x \u21d4 x \u2208 DF<sub>reverse CFG</sub>(y)</td><td>the <b>post-dominance frontier</b> of y: the branches where y stops being certain to run</td></tr></tbody>' })),
    );
    root.append(cdFigure());
    root.append(
      callout('note', 'What it is used for', 'Control dependences plus data dependences make the <b>program dependence graph</b>. Aggressive dead-code elimination keeps a branch only if some useful block is control dependent on it; program slicing follows both kinds of edges back from a statement; and if-conversion turns control dependences into predicates.'),
    );

    root.append(checkpoint(quiz));
  },
};
