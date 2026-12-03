import { mountSite } from '../../shared/shell.js';
import { chapters, hero, legend } from './lessons/index.js';

mountSite({
  site: {
    title: 'Maps & hash tables',
    eyebrow: 'Maps \u00b7 Hashing \u00b7 Collisions \u00b7 Sorted maps',
    heroTitle: 'Maps and hash tables, <em>seen</em>.',
    heroLede:
      'Find a value by its key in expected O(1) time. Watch a key turn into a bucket index, collide, and probe its way to a free slot; see why a removed entry leaves a marker behind, why the table grows before it fills, and what a sorted map can answer that a hash table cannot.',
    logo: '<svg viewBox="0 0 24 24"><rect x="2.5" y="3" width="19" height="6" rx="1" /><path d="M8.8 3v6M15.2 3v6M12 9v4.5" /><circle cx="12" cy="16.5" r="3" class="accent" /></svg>',
  },
  chapters,
  hero,
  legend,
});
