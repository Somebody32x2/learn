/** Namespace = <html data-site="..."> of the page, so every compartment keeps its own quiz progress. */
const NS = document.documentElement.dataset.site ?? 'dsa';
const KEY = `${NS}.progress.v1`;
const ATTEMPTS = `${NS}.attempts.v1`;
const LABS = `${NS}.labs.v1`;

function load(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? {};
  } catch {
    return {};
  }
}

/**
 * Per-question results in localStorage: { [questionId]: true | false }. Correct is never downgraded.
 * Also the answers of each checkpoint's current attempt ({ [checkpoint key]: { results: [true | false | null], at } }),
 * so a half-done checkpoint picks up where it was left. Attempts are read from storage every time, so a host
 * that syncs storage between devices (newest `at` per checkpoint) carries an attempt over.
 * And the state of each lab exercise (ui/lab.js): { [exercise id]: state from the exercise's onSave }.
 */
export const progress = {
  data: load(KEY),

  record(id, correct) {
    if (this.data[id] === true) return;
    this.data[id] = correct;
    localStorage.setItem(KEY, JSON.stringify(this.data));
    dispatchEvent(new CustomEvent('progress'));
  },

  correct(ids) {
    return ids.filter((id) => this.data[id] === true).length;
  },

  /** Answers of the current attempt at a checkpoint (key: its question ids), or null if none was saved. */
  attempt(key) {
    const a = load(ATTEMPTS)[key];
    return a && Array.isArray(a.results) ? a.results : null;
  },

  saveAttempt(key, results) {
    const all = load(ATTEMPTS);
    all[key] = { results: Array.from(results, (r) => (typeof r === 'boolean' ? r : null)), at: Date.now() };
    localStorage.setItem(ATTEMPTS, JSON.stringify(all));
  },

  /** Saved state of a lab exercise, or null. */
  lab(id) {
    return load(LABS)[id] ?? null;
  },

  saveLab(id, state) {
    const all = load(LABS);
    all[id] = state;
    localStorage.setItem(LABS, JSON.stringify(all));
  },

  reset() {
    this.data = {};
    localStorage.removeItem(KEY);
    localStorage.removeItem(ATTEMPTS);
    localStorage.removeItem(LABS);
    dispatchEvent(new CustomEvent('progress'));
  },
};
