import { mountSite } from '../../shared/shell.js';
import { chapters, hero, legend } from './lessons/index.js';

mountSite({
  site: {
    title: 'Extras',
    eyebrow: 'Not on the syllabus \u00b7 Data structures you will meet anyway',
    heroTitle: 'Beyond the course, <em>seen</em>.',
    heroLede:
      'None of this is on the exam. These are the structures behind standard libraries, databases, file systems and interview questions: balanced trees that color or splay, trees with many keys per node, randomized lists and filters, tries, disjoint sets and range queries. Each chapter stands alone.',
    logo: '<svg viewBox="0 0 24 24"><path d="M12 5 6.5 12M12 5l5.5 7" /><circle cx="12" cy="5" r="2.6" /><circle cx="6.5" cy="12" r="2.6" class="accent" /><circle cx="17.5" cy="12" r="2.6" /><path d="M4 19h16" stroke-dasharray="2 2" /></svg>',
  },
  chapters,
  hero,
  legend,
});
