import { mountSite } from '../../shared/shell.js';
import { chapters, hero, legend } from './lessons/index.js';

mountSite({
  site: {
    title: 'Huffman coding',
    eyebrow: 'Greedy algorithms \u00b7 Prefix codes \u00b7 Priority queues',
    heroTitle: 'Huffman codes, <em>seen</em>.',
    heroLede:
      'Short codes for common characters, long ones for rare characters, and never one code hiding at the start of another. Watch the two lightest trees merge again and again until one tree spells out every code.',
    logo: '<svg viewBox="0 0 24 24"><path d="M12 5 6.5 12M12 5l5.5 7M17.5 12 14.5 19M17.5 12l3 7" /><circle cx="12" cy="5" r="2.6" /><rect x="4" y="10" width="5" height="4.5" rx="1" class="accent" /><circle cx="17.5" cy="12" r="2.6" /><rect x="12" y="17.5" width="5" height="4" rx="1" /><rect x="18" y="17.5" width="5" height="4" rx="1" /></svg>',
  },
  chapters,
  hero,
  legend,
});
