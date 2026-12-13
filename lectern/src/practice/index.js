/**
 * The practice view for any site: `import { makeBank, openPractice, Store } from '<root>/lectern/src/practice/index.js'`.
 * Banks: bank.js (pure; tests import it directly). The view: view.js. Records: stats.js. CONTRACT.md "Practice".
 */
export { makeBank, validateItem, resolve, generateItem, gradeChoice, gradeAnswer } from './bank.js';
export { openPractice } from './view.js';
export { Store } from '../progress/store.js';
