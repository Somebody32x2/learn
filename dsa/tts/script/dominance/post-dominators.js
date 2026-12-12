/** Narration for "Post-dominators" (dominance/src/lessons/post-dominators.js). Format: tts/README.md. */
const PDOM = 'Post-dominators are dominators of the reverse CFG';
const CD = 'Control dependence, branch by branch';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'Dominance looks backwards: what must have run before a block',
          say: `Dominance looks backwards. It asks what must have run before a block. Now turn it around, and ask what must STILL run after it. A block p post-dominates n if every path from n to the exit passes through p. As before, every block post-dominates itself. The immediate post-dominator of n is the closest strict one, written i-p-dom of n.`,
        },
        {
          at: 'Flip every edge and make the exit the entry',
          say: `Computing post-dominators needs no new algorithm. Flip every edge, and make the exit the entry. A path from n to the exit becomes a path from the exit to n. So post-dominance in the CFG is just plain dominance in this reverse CFG.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: PDOM,
          step: 0,
          say: `Here is the CFG from before, with exit B4. Remember the definition: p post-dominates n if every path from n to the exit passes through p.`,
        },
        {
          figure: PDOM,
          step: 1,
          say: `Now flip every edge. Paths from n to the exit become paths from the exit to n. So the post-dominators of the CFG are exactly the dominators of this reverse CFG, with B4 as its entry.`,
        },
        {
          figure: PDOM,
          step: 2,
          say: `Run the same dominator algorithm on the reverse CFG. The result is the post-dominator set of each block. The sets are written as plain B-numbers, so three, four means B3 and B4.`,
        },
        {
          figure: PDOM,
          step: 3,
          say: `Next, the immediate post-dominators. B3's is B4. B7's is B3. B8, B6 and B5 all have B7. B2 and B1 both have B3. <short pause> And B0's immediate post-dominator is B1.`,
        },
        {
          figure: PDOM,
          step: 4,
          say: `Linking each block to its immediate post-dominator gives the post-dominator tree, rooted at the exit. Look at B1: it branches to B2 or to B5, and the two ways meet again at B3. That is exactly B1's immediate post-dominator.`,
        },
        {
          at: 'so the CFG needs a single exit',
          say: `One caution. The reverse CFG needs a single entry, so the CFG needs a single exit. If a function has several return blocks, add a virtual exit block that all of them jump to. And a loop with no way out never reaches any exit, so compilers add a fake edge from it to the exit. That way every block gets a place in the post-dominator tree.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'the first block that runs whichever way x went',
          say: `For a branch block x, its immediate post-dominator is where the two ways reconverge: the first block that runs whichever way x went. In the example, that is B3 for B1, and B7 for B5. <short pause> GPUs use exactly this. When the threads of a warp disagree at a branch, each side runs with the other threads masked off, and they join up again at the immediate post-dominator.`,
        },
        {
          at: 'on branch x when x decides whether y runs',
          say: `Block y is control dependent on branch x when x decides whether y runs. One of x's successors leads to y for sure, meaning y post-dominates that successor. But x as a whole does not: y does not strictly post-dominate x. This should remind you of the dominance frontier, with the edges reversed.`,
        },
        {
          at: 'the branches where y stops being certain to run',
          say: `And indeed: y is control dependent on x exactly when x is in the dominance frontier of y in the reverse CFG. That set is called the post-dominance frontier of y: the branches where y stops being certain to run.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: CD,
          step: 0,
          say: `Let's go branch by branch. B1 branches to B2 or B5. The blocks control dependent on B1, in blue, are B2, B5 and B7: whether they run depends on which way B1 goes. The two ways meet again at B3, in green, which runs either way.`,
        },
        {
          figure: CD,
          step: 1,
          say: `B3 branches to B4 or back to B1. The blocks control dependent on B3 are B1 and B3 itself. They meet again at B4, which runs either way. Why is B3 in its own set? Because going back around the loop decides whether B3 runs again.`,
        },
        {
          figure: CD,
          step: 2,
          say: `Finally, B5 branches to B6 or B8. Those two, B6 and B8, are control dependent on B5. The two ways meet again at B7, which runs either way.`,
        },
        {
          at: 'Control dependences plus data dependences make the',
          say: `What is this used for? Control dependences plus data dependences make the program dependence graph. Aggressive dead-code elimination keeps a branch only if some useful block is control dependent on it. Program slicing follows both kinds of edges back from a statement. And if-conversion turns control dependences into predicates.`,
        },
        {
          sel: '.quiz',
          say: `Now take the checkpoint. It wraps up this topic on dominance.`,
        },
      ],
    },
  ],
};
