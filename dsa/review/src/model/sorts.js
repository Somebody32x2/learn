/**
 * Small LG 1 and LG 3 models the review's questions are computed from (no DOM): the sorts the course implements,
 * run a given number of passes, binary search's probe count, and a stack or queue driven by a list of operations.
 *
 *   bubblePasses(a, k)        array after k passes of bubble sort (each pass bubbles the largest remaining key right)
 *   selectionPasses(a, k)     array after k passes of selection sort (pass i swaps the i-th smallest into index i)
 *   insertionPasses(a, k)     array after inserting a[1..k] into the sorted prefix
 *   radixPass(a, digit)       one stable bucket pass of LSD radix sort on decimal digit `digit` (0 = ones)
 *   radixSort(a)              every pass, ones digit first
 *   mergeOf(x, y)             merge of two sorted arrays
 *   probes(a, target)         elements binary search inspects looking for target in sorted a
 *   runLinear(kind, ops)      'stack' | 'queue': ops ['push', x] | ['pop']; returns { removed, left }
 */

export function bubblePasses(a0, k) {
  const a = [...a0];
  for (let pass = 0; pass < k; pass++) {
    for (let j = 0; j < a.length - 1 - pass; j++) if (a[j] > a[j + 1]) [a[j], a[j + 1]] = [a[j + 1], a[j]];
  }
  return a;
}

export function selectionPasses(a0, k) {
  const a = [...a0];
  for (let i = 0; i < k && i < a.length - 1; i++) {
    let m = i;
    for (let j = i + 1; j < a.length; j++) if (a[j] < a[m]) m = j;
    [a[i], a[m]] = [a[m], a[i]];
  }
  return a;
}

export function insertionPasses(a0, k) {
  const a = [...a0];
  for (let i = 1; i <= k && i < a.length; i++) {
    const x = a[i];
    let j = i - 1;
    while (j >= 0 && a[j] > x) a[j + 1] = a[j--];
    a[j + 1] = x;
  }
  return a;
}

const digitOf = (x, d) => Math.floor(x / 10 ** d) % 10;

export function radixPass(a, d) {
  const buckets = Array.from({ length: 10 }, () => []);
  for (const x of a) buckets[digitOf(x, d)].push(x);
  return buckets.flat();
}

export function radixSort(a0) {
  const digits = Math.max(1, ...a0.map((x) => String(x).length));
  let a = [...a0];
  for (let d = 0; d < digits; d++) a = radixPass(a, d);
  return a;
}

export function mergeOf(x, y) {
  const out = [];
  let i = 0;
  let j = 0;
  while (i < x.length && j < y.length) out.push(x[i] <= y[j] ? x[i++] : y[j++]);
  return [...out, ...x.slice(i), ...y.slice(j)];
}

export function probes(a, target) {
  let lo = 0;
  let hi = a.length - 1;
  let count = 0;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    count++;
    if (a[mid] === target) return count;
    if (a[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return count;
}

export function runLinear(kind, ops) {
  const items = [];
  const removed = [];
  for (const [op, x] of ops) {
    if (op === 'push') items.push(x);
    else removed.push(kind === 'stack' ? items.pop() : items.shift());
  }
  return { removed, left: items };
}
