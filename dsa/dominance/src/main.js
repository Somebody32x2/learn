import { mountSite } from '../../shared/shell.js';
import { chapters, hero, legend } from './lessons/index.js';

mountSite({
  site: {
    title: 'Dominance',
    eyebrow: 'Control-flow graphs \u00b7 Compilers \u00b7 Trees',
    heroTitle: 'Dominators, <em>seen</em>.',
    heroLede:
      'Which blocks every run must pass through on its way to a block, and where that certainty ends. Compute dominators, fold the control-flow graph into its dominator tree, find dominance frontiers and place SSA \u03c6-functions with them, then run it all backwards for post-dominators and control dependence.',
    logo: '<svg viewBox="0 0 24 24"><rect x="9" y="2.5" width="6" height="4" rx="1" class="accent" /><rect x="3" y="10" width="6" height="4" rx="1" /><rect x="15" y="10" width="6" height="4" rx="1" /><rect x="9" y="17.5" width="6" height="4" rx="1" /><path d="M11 6.5 7 10M13 6.5l4 3.5M7 14l3.5 3.5M17 14l-3.5 3.5" /></svg>',
  },
  chapters,
  hero,
  legend,
});
