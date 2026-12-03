import { mountSite } from '../../shared/shell.js';
import { chapters, hero, legend } from './lessons/index.js';

mountSite({
  site: {
    title: 'Graphs & traversals',
    eyebrow: 'Graphs \u00b7 Traversals \u00b7 Spanning trees',
    heroTitle: 'Graphs, <em>seen</em>.',
    heroLede:
      'Vertices and the edges between them: count their degrees, store them four ways, explore them depth first and breadth first, put the tasks of a DAG in order, and connect everything with the lightest possible tree.',
    logo: '<svg viewBox="0 0 24 24"><path d="M5.5 6.5h13M5.5 6.5l6.5 11M18.5 6.5l-6.5 11" /><circle cx="5.5" cy="6.5" r="2.6" class="accent" /><circle cx="18.5" cy="6.5" r="2.6" /><circle cx="12" cy="17.5" r="2.6" /></svg>',
  },
  chapters,
  hero,
  legend,
});
