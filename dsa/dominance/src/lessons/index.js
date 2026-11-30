import dominators from './dominators.js';
import frontiers from './frontiers.js';
import postDominators from './post-dominators.js';
import { CFG, dominators as run, treeFrames } from '../model/dominance.js';

/** Reading order. */
export const chapters = [dominators, frontiers, postDominators];

export const hero = () => ({ title: 'A CFG folds into its dominator tree', frames: treeFrames(CFG, run(CFG)), view: { height: 460 } });

export const legend = [
  { sym: '<span class="swatch box"></span>', text: 'a basic block; an arrow is a possible jump. The entry is B0 (A in the checkpoints), the exit B4 (H)' },
  { sym: '<span class="swatch role-visit"></span>', text: 'the block being worked on: its set being recomputed, the runner, the block taken off the worklist' },
  { sym: '<span class="swatch role-path"></span>', text: 'its predecessors and the edges in from them' },
  { sym: '<span class="swatch role-found"></span>', text: 'dominators of the clicked block; where a runner stops; dominator-tree edges' },
  { sym: '<span class="swatch role-info"></span>', text: 'a join node, or a block that assigns the variable, or one that is control dependent on the branch' },
  { sym: '<span class="swatch role-new"></span>', text: 'a block that gets a \u03c6-function' },
];
