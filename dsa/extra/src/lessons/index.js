import redBlack from './red-black.js';
import splay from './splay.js';
import bTrees from './b-trees.js';
import skipLists from './skip-lists.js';
import bloom from './bloom.js';
import tries from './tries.js';
import unionFind from './union-find.js';
import rangeTrees from './range-trees.js';
import { heroFrames as redBlackHero } from '../model/red-black.js';

/** Reading order (any order works: every chapter stands alone). Groups: balanced trees, randomized, sets and strings, range queries. */
export const chapters = [redBlack, splay, bTrees, skipLists, bloom, tries, unionFind, rangeTrees];

export const hero = () => ({ title: 'A red-black tree: restructure when the uncle is black, recolor when it is red', frames: redBlackHero(), view: { height: 400 } });

export const legend = [
  { sym: '<span class="swatch role-rb-black"></span>', text: 'a black node (red-black trees); small black squares are null leaves' },
  { sym: '<span class="swatch role-rb-red"></span>', text: 'a red node (red-black trees)' },
  { sym: '<span class="swatch role-visit"></span>', text: 'what the operation is working on now: the node being splayed, the current position of a search, the find in progress' },
  { sym: '<span class="swatch role-found"></span>', text: 'a result: the key found, a root, a segment-tree node used whole' },
  { sym: '<span class="swatch role-new"></span>', text: 'just added or just changed: a new key, a bit set to 1, a pointer redrawn' },
  { sym: '<span class="swatch role-info"></span>', text: 'a node being passed through: a segment-tree node that splits, a trie node where a word ends, a bit that is 1' },
];
