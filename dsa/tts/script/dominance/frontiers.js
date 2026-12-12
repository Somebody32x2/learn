/** Narration for "Dominance frontiers" (dominance/src/lessons/frontiers.js). Format: tts/README.md. */
const RUN = 'Dominance frontiers, one runner at a time';

const PHI = 'Placing φ-functions';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'A block n dominates a region of the CFG',
          say: `A block n dominates a region of the CFG. Its dominance frontier is the border of that region: the blocks just past it. They are where control from inside n's region meets control that never went through n.`,
        },
        {
          at: 'y is one edge outside',
          say: `Formally, a block y is in the frontier of n when n dominates a predecessor of y, but does not strictly dominate y itself. So y sits one edge outside n's region. The one exception is n itself, at a loop header.`,
        },
        {
          at: 'In the running example, B5 dominates B5',
          say: `In the running example, B5 dominates B5, B6, B7 and B8. Control leaves that region along the edge from B7 to B3. B3 is also reached from B2, so the frontier of B5 is just B3. <short pause> And B1 dominates B3, which jumps back to B1. B1 does not strictly dominate itself, so the frontier of B1 is B1.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'walk up the dominator tree from each predecessor',
          say: `How do we compute frontiers? Only join nodes, blocks with two or more predecessors, can be in one. A block with a single predecessor p is dominated by everything that dominates p. So for each join node y, walk up the dominator tree from each predecessor. Every block you pass dominates that predecessor but not y, so y joins its frontier. Stop at the immediate dominator of y: it and everything above it strictly dominate y.`,
        },
        {
          at: 'block y with two or more predecessors',
          say: `This is the runner algorithm of Cooper, Harvey and Kennedy. Start with every frontier empty. For each join node y, and each of its predecessors, put a runner on that predecessor. While the runner is not the immediate dominator of y, add y to the runner's frontier, then move the runner up to its own immediate dominator.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: RUN,
          step: 0,
          say: `Here is the dominator tree, drawn solid, with the remaining CFG edges dashed. Every frontier starts empty. Only the join nodes can be in a frontier, so those are where we start.`,
        },
        {
          figure: RUN,
          step: 1,
          say: `B1 is a join node, with predecessors B0 and B3. Its immediate dominator is B0. From each predecessor, we walk up the tree and stop at B0.`,
        },
        {
          figure: RUN,
          step: 2,
          say: `The runner starts at B0, which is the immediate dominator of B1. B0 strictly dominates B1, and so does everything above it. This walk stops right away.`,
        },
        {
          figure: RUN,
          step: 3,
          say: `Now the runner starts at the other predecessor, B3. B3 is not B0, so B1 is where the dominance of B3 ends. Add B1 to the frontier of B3, and move up to B1.`,
        },
        {
          figure: RUN,
          step: 4,
          say: `The runner is at B1. That is still not B0, so B1 goes into its OWN frontier. That is the loop header case. Move the runner up to B0.`,
        },
        {
          figure: RUN,
          step: 5,
          say: `The runner reached B0, the immediate dominator of B1. Everything from here up strictly dominates B1, so this walk stops.`,
        },
        {
          figure: RUN,
          step: 6,
          say: `Next join node: B3, with predecessors B2 and B7. Its immediate dominator is B1, so every walk for B3 stops at B1.`,
        },
        {
          figure: RUN,
          step: 7,
          say: `The runner starts at B2. B2 is not B1, so B3 is where the dominance of B2 ends. Add B3 to the frontier of B2, and move up to B1.`,
        },
        {
          figure: RUN,
          step: 8,
          say: `The runner is at B1, the immediate dominator of B3. B1 strictly dominates B3, so this walk is over.`,
        },
        {
          figure: RUN,
          step: 9,
          say: `Now from the other predecessor, B7. B7 is not B1, so add B3 to the frontier of B7. Move the runner up to B5, the immediate dominator of B7.`,
        },
        {
          figure: RUN,
          step: 10,
          say: `The runner is at B5, still not B1. So B3 goes into the frontier of B5 as well, just as we found by hand. Move up to B1.`,
        },
        {
          figure: RUN,
          step: 11,
          say: `The runner reached B1, the immediate dominator of B3. B1 and everything above it strictly dominate B3. Stop.`,
        },
        {
          figure: RUN,
          step: 12,
          say: `The last join node is B7, with predecessors B6 and B8. Its immediate dominator is B5, so these walks stop at B5.`,
        },
        {
          figure: RUN,
          step: 13,
          say: `The runner starts at B6. B6 is not B5, so add B7 to the frontier of B6, then move up to B5.`,
        },
        {
          figure: RUN,
          step: 14,
          say: `The runner is at B5, the immediate dominator of B7. B5 strictly dominates B7, so this walk ends after just one step.`,
        },
        {
          figure: RUN,
          step: 15,
          say: `Now from B8. B8 is not B5, so B7 is where the dominance of B8 ends. Add B7 to the frontier of B8 and move up to B5.`,
        },
        {
          figure: RUN,
          step: 16,
          say: `Again the runner reaches B5, the immediate dominator of B7, and stops. That was the last walk.`,
        },
        {
          figure: RUN,
          step: 17,
          say: `Done. B1's frontier is B1. B5, B7 and B2 each have frontier B3. B6 and B8 have frontier B7, and B3 has frontier B1. Every other frontier is empty. Each walk was at most the height of the tree, and the walks recorded each frontier entry once, plus one stop each.`,
        },
        {
          at: 'Each step of a walk either adds a new entry',
          say: `What does it cost? Each step of a walk either adds a new frontier entry or stops. So the total work is big-Oh of the quantity m plus the sum of the frontier sizes. In principle the frontiers can be quadratic in size. On real programs, though, they are small, and this runs in about linear time.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'every variable is assigned exactly once',
          say: `Where are frontiers used? In static single assignment form, or SSA, every variable is assigned exactly once, which makes many optimizations simple. When two assignments of x can reach the same block along different edges, SSA inserts a phi-function, x gets phi of x one and x two, meaning whichever value arrived. The question is where to put them.`,
        },
        {
          at: 'reaches, unopposed, everything n dominates',
          say: `An assignment in block n reaches everything n dominates, unopposed. The first blocks where another value can arrive are exactly the frontier of n. But a phi is itself a new assignment, so we repeat from every block that just got one, until nothing changes. The result is the iterated dominance frontier, D F plus. Cytron and colleagues proved it is exactly the set of blocks that need a phi, before removing the ones whose result is never used.`,
        },
        { figure: PHI, step: 0, say: `The figure below plays this out. x is assigned in B2 and B7, shown in blue, so the worklist starts with both.` },
        { figure: PHI, step: 1, say: `Take B2. Its frontier is B3, so B3 gets a phi at its start, in green. That phi is a new assignment of x, so B3 joins the worklist.` },
        { figure: PHI, step: 2, say: `Take B7. Its frontier is also B3, which already has a phi. Nothing new.` },
        { figure: PHI, step: 3, say: `Take B3. Its frontier is B1, so B1 gets a phi, and goes on the worklist.` },
        { figure: PHI, step: 4, say: `Take B1. Its frontier is B1 itself, which already has one. The worklist is now empty.` },
        { figure: PHI, step: 5, say: `Done. The phi-functions for x go in B3 and B1: the iterated frontier of B2 and B7. Nowhere else can two values of x meet. Try the button for x set in B5, and predict the result first.` },
        {
          at: 'start a worklist with S',
          say: `Here is the rule. A variable assigned in a set of blocks S needs phi-functions in the iterated frontier of S. Start a worklist with S. For each block you take off it, give every block of its frontier a phi, once, and put those blocks on the worklist too.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. Next up: post-dominators, which run the same ideas backward from the exit.`,
        },
      ],
    },
  ],
};
