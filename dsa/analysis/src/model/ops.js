/**
 * Counting primitive operations (no DOM). The Loops chapter's numbers, tables and step-through come from here.
 *
 * Convention used throughout: one primitive operation each for an assignment, an arithmetic operation, a
 * comparison, an array access by index, and a return.
 *
 *   LARGEST                      the pseudo-code of largest(A, n): [{ text, cost, what }] per line
 *   runLargest(A)                { best, ops, updates, counts, steps }  every executed line, in order
 *   largestOps(n, updates)       closed form 5n + 2·updates (best case 5n, worst 7n − 2)
 *   largestFrames(A)             step-through frames: array on top, code below with a per-line tally
 *   LOOPS                        loop shapes [{ id, title, code, run(n), formula(n), formulaHtml, big }]
 *   ceilLog2(n)                  ⌈log2 n⌉ for n >= 1
 */

/* ---------- largest(A, n) ---------- */

export const LARGEST = [
  { text: 'Algorithm largest(A, n):', cost: 0, what: '' },
  { text: '  best \u2190 A[0]', cost: 2, what: 'index + assign' },
  { text: '  i \u2190 1', cost: 1, what: 'assign' },
  { text: '  while i < n do', cost: 1, what: 'compare' },
  { text: '    if A[i] > best then', cost: 2, what: 'index + compare' },
  { text: '      best \u2190 A[i]', cost: 2, what: 'index + assign' },
  { text: '    i \u2190 i + 1', cost: 2, what: 'add + assign' },
  { text: '  return best', cost: 1, what: 'return' },
];

export function runLargest(A) {
  const n = A.length;
  const counts = LARGEST.map(() => 0);
  const steps = [];
  let ops = 0;
  let updates = 0;
  let best;
  let i;
  const exec = (line, state) => {
    counts[line]++;
    ops += LARGEST[line].cost;
    steps.push({ line, ops, counts: counts.slice(), ...state });
  };
  best = A[0];
  exec(1, { i: null, best, bestAt: 0 });
  i = 1;
  let bestAt = 0;
  exec(2, { i, best, bestAt });
  for (;;) {
    const go = i < n;
    exec(3, { i, best, bestAt, test: go });
    if (!go) break;
    const bigger = A[i] > best;
    exec(4, { i, best, bestAt, test: bigger });
    if (bigger) {
      best = A[i];
      bestAt = i;
      updates++;
      exec(5, { i, best, bestAt });
    }
    i++;
    exec(6, { i, best, bestAt });
  }
  exec(7, { i, best, bestAt });
  return { best, ops, updates, counts, steps };
}

export const largestOps = (n, updates) => 5 * n + 2 * updates;

/* ---------- frames ---------- */

const PITCH = 52;
const CH = 7.2; // advance of one character of the 12px mono labels
const LH = 26;

/** Left-aligned code lines as labels (labels are centered on x, and the font is monospaced). */
function codeItems(lines, { x0, y0, current }) {
  return lines.map((l, k) => {
    const indent = l.text.length - l.text.trimStart().length;
    const t = l.text.trim();
    return { id: `c${k}`, x: x0 + indent * CH + (t.length * CH) / 2, y: y0 + k * LH, shape: 'label', text: t, cls: k === current ? 'pointer' : undefined, pick: false };
  });
}

const STEP_SAY = {
  1: (s, A) => `best \u2190 A[0] = <b>${A[0]}</b>: one array access and one assignment, 2 operations.`,
  2: () => 'i \u2190 1: one assignment.',
  3: (s, A) => (s.test ? `Test i &lt; n: ${s.i} &lt; ${A.length} is true, so the loop body runs. 1 comparison.` : `Test i &lt; n: ${s.i} &lt; ${A.length} is <b>false</b>. This last test is why the test runs n times, not n \u2212 1.`),
  4: (s, A) => `A[${s.i}] = ${A[s.i]} ${s.test ? '&gt;' : '\u2264'} best = ${s.best}${s.test ? ': a new largest so far' : ': no change'}. 2 operations.`,
  5: (s, A) => `best \u2190 A[${s.i}] = <b>${A[s.i]}</b>. This line only runs when the test above was true: it is what the best and worst cases disagree on.`,
  6: (s) => `i \u2190 i + 1 = ${s.i}: an addition and an assignment.`,
  7: (s, A, r) => `return best = <b>${s.best}</b>. Total <b>${r.ops}</b> = 5\u00b7${A.length} + 2\u00b7${r.updates} (${r.updates} update${r.updates === 1 ? '' : 's'} of best).`,
};

export function largestFrames(A) {
  const r = runLargest(A);
  const n = A.length;
  const codeX = -8;
  const codeY = 92;
  const tallyX = codeX + 30 * CH;
  const frame = (s, caption) => {
    const items = [];
    const roles = {};
    const tags = {};
    A.forEach((v, k) => {
      items.push({ id: `a${k}`, x: k * PITCH, y: 0, shape: 'rect', w: 44, h: 38, text: String(v) });
      items.push({ id: `i${k}`, x: k * PITCH, y: 34, shape: 'label', text: String(k), cls: 'index', pick: false });
    });
    if (s) {
      if (s.bestAt != null) roles[`a${s.bestAt}`] = 'new';
      if (s.i != null && s.i < n && (s.line === 4 || s.line === 5)) roles[`a${s.i}`] = 'path';
      if (s.i != null && s.i < n) tags[`a${s.i}`] = ['i'];
      if (s.bestAt != null) tags[`a${s.bestAt}`] = [...(tags[`a${s.bestAt}`] ?? []), 'best'];
    }
    items.push(...codeItems(LARGEST, { x0: codeX, y0: codeY, current: s?.line }));
    LARGEST.forEach((l, k) => {
      if (!l.cost) return;
      const c = s ? s.counts[k] : 0;
      items.push({ id: `t${k}`, x: tallyX + 40, y: codeY + k * LH, shape: 'label', text: `${c}\u00d7${l.cost} = ${c * l.cost}`, cls: s?.line === k ? 'pointer' : 'index', pick: false });
    });
    return { items, links: [], roles, tags, caption, badge: `${s ? s.ops : 0} ops` };
  };
  const frames = [frame(null, `Find the largest of ${n} numbers, counting every primitive operation. The right column tallies each line: runs \u00d7 cost.`)];
  for (const s of r.steps) frames.push(frame(s, STEP_SAY[s.line](s, A, r)));
  return frames;
}

/* ---------- loop shapes ---------- */

export const ceilLog2 = (n) => {
  let k = 0;
  while (2 ** k < n) k++;
  return k;
};

export const LOOPS = [
  {
    id: 'single',
    title: 'One loop',
    code: ['for i \u2190 0 to n \u2212 1 do', '  <b>work</b>'],
    run: (n) => {
      let c = 0;
      for (let i = 0; i <= n - 1; i++) c++;
      return c;
    },
    formula: (n) => n,
    formulaHtml: 'n',
    big: 'O(n)',
  },
  {
    id: 'twice',
    title: 'Two loops, one after the other',
    code: ['for i \u2190 0 to n \u2212 1 do', '  <b>work</b>', 'for j \u2190 0 to n \u2212 1 do', '  <b>work</b>'],
    run: (n) => {
      let c = 0;
      for (let i = 0; i < n; i++) c++;
      for (let j = 0; j < n; j++) c++;
      return c;
    },
    formula: (n) => 2 * n,
    formulaHtml: '2n',
    big: 'O(n)',
  },
  {
    id: 'nested',
    title: 'Nested loops',
    code: ['for i \u2190 0 to n \u2212 1 do', '  for j \u2190 0 to n \u2212 1 do', '    <b>work</b>'],
    run: (n) => {
      let c = 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c++;
      return c;
    },
    formula: (n) => n * n,
    formulaHtml: 'n<sup>2</sup>',
    big: 'O(n<sup>2</sup>)',
  },
  {
    id: 'triangle',
    title: 'Inner loop starts after i',
    code: ['for i \u2190 0 to n \u2212 1 do', '  for j \u2190 i + 1 to n \u2212 1 do', '    <b>work</b>'],
    run: (n) => {
      let c = 0;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) c++;
      return c;
    },
    formula: (n) => (n * (n - 1)) / 2,
    formulaHtml: 'n(n \u2212 1)/2',
    big: 'O(n<sup>2</sup>)',
  },
  {
    id: 'doubling',
    title: 'Counter that doubles',
    code: ['i \u2190 1', 'while i < n do', '  <b>work</b>', '  i \u2190 2i'],
    run: (n) => {
      let c = 0;
      for (let i = 1; i < n; i *= 2) c++;
      return c;
    },
    formula: (n) => ceilLog2(n),
    formulaHtml: '\u2308log<sub>2</sub> n\u2309',
    big: 'O(log n)',
  },
  {
    id: 'nlogn',
    title: 'Doubling loop inside a loop',
    code: ['for i \u2190 0 to n \u2212 1 do', '  j \u2190 1', '  while j < n do', '    <b>work</b>', '    j \u2190 2j'],
    run: (n) => {
      let c = 0;
      for (let i = 0; i < n; i++) for (let j = 1; j < n; j *= 2) c++;
      return c;
    },
    formula: (n) => n * ceilLog2(n),
    formulaHtml: 'n\u2308log<sub>2</sub> n\u2309',
    big: 'O(n log n)',
  },
];
