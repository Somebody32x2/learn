import { mountSite } from '../../shared/shell.js';
import { chapters, hero, legend } from './lessons/index.js';

mountSite({
  site: {
    title: 'Analysis & recursion',
    eyebrow: 'Arrays \u00b7 Growth rates \u00b7 Big-Oh \u00b7 Proofs \u00b7 Recursion',
    heroTitle: 'How fast, and <em>why</em>.',
    heroLede:
      'Measure an algorithm by how its work grows with the input. Watch entries shift in an array, see seven functions race, pin down big-Oh with a real c and n<sub>0</sub>, count operations line by line, prove claims, and follow recursive calls as they open and return.',
    logo: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 4v16h16" fill="none" /><path d="M7 17.5c5-.5 8.5-4 10.5-11.5" fill="none" /><path d="M7 17.5h11" fill="none" stroke-dasharray="2 2.5" /></svg>',
  },
  chapters,
  hero,
  legend,
});
