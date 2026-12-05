import adt from './adt.js';
import sequences from './sequences.js';
import trees from './trees.js';
import pathCompression from './path-compression.js';
import sandbox from './sandbox.js';
import { heroFrames } from '../model/union-find.js';

/** Reading order. */
export const chapters = [adt, sequences, trees, pathCompression, sandbox];

export const hero = () => ({ title: 'Union by size, then find with path compression', frames: heroFrames(), view: { height: 360 } });

export const legend = [
  { sym: '<span class="swatch role-visit"></span>', text: 'the position an operation starts from' },
  { sym: '<span class="swatch role-path"></span>', text: 'a node a find climbs through, or the reference it reads' },
  { sym: '<span class="swatch role-found"></span>', text: 'a leader: the root a find reaches, or the first position of a list' },
  { sym: '<span class="swatch role-new"></span>', text: 'just changed: a parent pointer redrawn by a union or a compression, or a position moved to another list' },
];
