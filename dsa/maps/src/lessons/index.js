import mapAdt from './map-adt.js';
import { heroFrames } from '../model/hashtable.js';

/** Reading order. */
export const chapters = [mapAdt];

export const hero = () => ({ title: 'Linear probing: a collision, a removal, a search past the marker', frames: heroFrames(), view: { height: 260 } });

export const legend = [
  { sym: '<span class="swatch box role-visit"></span>', text: 'the key being put, looked up or removed, and the slot or entry it is compared with now' },
  { sym: '<span class="swatch box role-path"></span>', text: 'slots already probed (collisions) or list entries already passed' },
  { sym: '<span class="tg">i=2</span>', text: 'probe number: the order in which a probe sequence visits the slots' },
  { sym: '<span class="swatch box role-found"></span>', text: 'where the key was found or placed' },
  { sym: '<span class="swatch box role-warn"></span>', text: 'a defunct marker (DEF): an entry was removed here' },
  { sym: '<span class="swatch box role-remove"></span>', text: 'the entry being removed' },
  { sym: '<span class="swatch box role-dim"></span>', text: 'ruled out (binary search halves, passed entries)' },
];
