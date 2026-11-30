import huffman from './huffman.js';
import { EXAMPLES, runFrames } from '../model/huffman.js';

/** Reading order. */
export const chapters = [huffman];

export const hero = () => ({ title: 'Huffman tree for the a\u2013f table', frames: runFrames(EXAMPLES.clrs.freqs), view: { height: 420 } });

export const legend = [
  { sym: '<span class="swatch box"></span>', text: 'a character (a leaf), with its frequency under it' },
  { sym: '<span class="swatch"></span>', text: 'a merged tree, labeled with its weight: the total frequency of the characters below it' },
  { sym: '<span class="swatch role-visit"></span>', text: 'T1, the lightest tree, removed first; it becomes the left (0) subtree. While decoding: the node reached so far' },
  { sym: '<span class="swatch role-path"></span>', text: 'T2, the second lightest; it becomes the right (1) subtree. While decoding: the edges followed for this character' },
  { sym: '<span class="swatch role-new"></span>', text: 'the tree just made by a merge, or the leaf a code ends at' },
];
