import { mountSite } from '../../shared/shell.js';
import { chapters, hero, legend } from './lessons/index.js';

// Title, blurb and mark: shared/topics.js (this compartment's entry).
mountSite({ chapters, hero, legend });
