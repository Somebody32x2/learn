import terms from './terms.js';
import representations from './representations.js';
import traversals from './traversals.js';
import dags from './dags.js';
import msts from './msts.js';
import unionFind from './union-find.js';
import { GRID, dfsFrames } from '../model/graph.js';

/** Reading order. */
export const chapters = [terms, representations, traversals, dags, msts, unionFind];

export const hero = () => ({ title: 'Depth-first search from A', frames: dfsFrames(GRID, 'A'), view: { height: 360 } });

export const legend = [
  { sym: '<span class="swatch role-visit"></span>', text: 'the vertex the algorithm is working on now' },
  { sym: '<span class="swatch role-path"></span>', text: 'the edge being looked at, and the vertex at its other end' },
  { sym: '<span class="swatch role-info"></span>', text: 'found but not finished: on the DFS stack, in the BFS queue, ready to output, or reachable from the vertex you clicked' },
  { sym: '<span class="swatch role-found"></span>', text: 'finished or kept: a finished vertex, a tree edge, an edge of the spanning tree' },
  { sym: '<span class="swatch role-new"></span>', text: 'just changed: a parent pointer redrawn by a union or a find' },
  { sym: '<span class="swatch role-dim"></span>', text: 'ruled out: an edge that would close a cycle, or one that no longer counts' },
];
