import pqLists from './pq-lists.js';
import heaps from './heaps.js';
import bottomUp from './bottom-up.js';
import sorting from './sorting.js';
import adaptable from './adaptable.js';
import { heroFrames } from '../model/heap.js';

/** Reading order. */
export const chapters = [pqLists, heaps, bottomUp, sorting, adaptable];

export const hero = () => ({ title: 'Insert 2, then removeMin', frames: heroFrames(), view: { height: 400 } });

export const legend = [
  { sym: '<span class="swatch role-visit"></span>', text: 'the key that is moving (up-heap or down-heap bubbling), or the one you clicked' },
  { sym: '<span class="swatch role-path"></span>', text: 'the key it is compared with: its parent (up-heap) or its smaller child (down-heap; the larger child in a max-heap)' },
  { sym: '<span class="swatch role-info"></span>', text: 'the parent of the key you clicked' },
  { sym: '<span class="swatch role-new"></span>', text: 'a key just added at the last position, or a key that has reached its place' },
  { sym: '<span class="swatch role-remove"></span>', text: 'the minimum (or maximum) about to be removed' },
  { sym: '<span class="swatch role-dim"></span>', text: 'a key that is not part of the heap yet' },
];
