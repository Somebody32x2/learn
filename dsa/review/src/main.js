import { mountSite } from '../../shared/shell.js';
import { chapters } from './lessons/index.js';

// Title, blurb and mark: shared/topics.js (this compartment's entry).
mountSite({ chapters });
