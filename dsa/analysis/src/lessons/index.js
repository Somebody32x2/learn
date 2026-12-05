import arrays from './arrays.js';
import growth from './growth.js';
import bigoh from './bigoh.js';
import loops from './loops.js';
import justify from './justify.js';
import recursion from './recursion.js';
import { insertSorted, fromKeys, LAPS } from '../model/arrays.js';

/** Reading order. */
export const chapters = [arrays, growth, bigoh, loops, justify, recursion];

export const hero = () => ({ title: 'Insert 39 into a sorted array', frames: insertSorted(fromKeys(LAPS), 39).frames, view: { height: 200 } });

export const legend = [
  { sym: '<span class="swatch role-visit"></span>', text: 'the item that is moving or being worked on now' },
  { sym: '<span class="swatch role-path"></span>', text: 'the item it is compared with' },
  { sym: '<span class="swatch role-info"></span>', text: 'a key waiting to go in, or a supporting value' },
  { sym: '<span class="swatch role-new"></span>', text: 'a result: an entry in place, or a value returned' },
  { sym: '<span class="swatch role-remove"></span>', text: 'an item being removed' },
];
