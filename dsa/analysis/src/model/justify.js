/**
 * Justification techniques (no DOM): counterexample search, a checker for "for all n >= k" claims, the
 * odd-numbers-make-squares picture, and a loop-invariant trace.
 *
 *   isPrime(n)
 *   firstCounterexample(claim, from, to)   smallest n in [from, to] where claim(n) is false; null if none
 *   holdsFrom(claim, limit)                smallest k with claim(n) true for every n in [k, limit]; null if false at limit
 *   EULER(n)                               n^2 + n + 41 (prime for many n, but not all)
 *   oddSquareFrames(n)                     frame k adds the k-th odd number 2k − 1 as an L around a (k−1)×(k−1) square
 *   positionOfSmallest(A)                  { index, steps } with the invariant checked at the top of every iteration
 */

export function isPrime(n) {
  if (n < 2 || !Number.isInteger(n)) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}

export function firstCounterexample(claim, from, to) {
  for (let n = from; n <= to; n++) if (!claim(n)) return n;
  return null;
}

export function holdsFrom(claim, limit = 1000) {
  let k = null;
  for (let n = limit; n >= 0; n--) {
    if (claim(n)) k = n;
    else break;
  }
  return k;
}

export const EULER = (n) => n * n + n + 41;

/* ---------- 1 + 3 + 5 + ... + (2n − 1) = n^2 ---------- */

const CELL = 30;

/** Frames: after frame k (1-based) the cells form a k × k square; the newest L is highlighted. */
export function oddSquareFrames(n) {
  const frames = [];
  let total = 0;
  const cells = [];
  for (let k = 1; k <= n; k++) {
    const odd = 2 * k - 1;
    total += odd;
    // The L for k: column k − 1 for rows 0..k−1, then row k − 1 for columns 0..k−2.
    const layer = [];
    for (let r = 0; r < k; r++) layer.push([r, k - 1]);
    for (let c = 0; c < k - 1; c++) layer.push([k - 1, c]);
    cells.push(...layer.map(([r, c]) => ({ r, c, k })));
    const items = cells.map(({ r, c }) => ({ id: `q${r}-${c}`, x: c * CELL, y: r * CELL, shape: 'rect', w: CELL - 4, h: CELL - 4, text: '' }));
    const roles = {};
    for (const { r, c, k: kk } of cells) if (kk === k) roles[`q${r}-${c}`] = 'info';
    // Keep the camera still: invisible corners of the final square.
    items.push({ id: 'corner-a', x: 0, y: 0, shape: 'label', text: '', pick: false }, { id: 'corner-b', x: (n - 1) * CELL, y: (n - 1) * CELL, shape: 'label', text: '', pick: false });
    const sum = Array.from({ length: k }, (_, j) => 2 * j + 1).join(' + ');
    frames.push({
      items,
      links: [],
      roles,
      caption: k === 1
        ? 'One cell: 1 = 1<sup>2</sup>. That is the base case.'
        : `Add the next odd number, ${odd} = 2\u00b7${k} \u2212 1, as an L of ${k} + ${k - 1} cells around the ${k - 1}\u00d7${k - 1} square: ${sum} = ${total} = ${k}<sup>2</sup>.`,
      badge: `${k}\u00b2 = ${total}`,
    });
  }
  return frames;
}

/* ---------- loop invariant ---------- */

/**
 * positionOfSmallest(A): m ← 0; for j ← 1 to n − 1: if A[j] < A[m] then m ← j; return m.
 * Invariant at the top of the iteration for j: A[m] is the smallest of A[0..j − 1].
 * Each step: { j, m, holds } (j = n is the check after the loop ends).
 */
export function positionOfSmallest(A) {
  const steps = [];
  let m = 0;
  const check = (j) => A.slice(0, j).every((v) => A[m] <= v);
  for (let j = 1; j < A.length; j++) {
    steps.push({ j, m, holds: check(j) });
    if (A[j] < A[m]) m = j;
  }
  steps.push({ j: A.length, m, holds: check(A.length) });
  return { index: m, steps };
}

export function invariantFrames(A) {
  const { steps, index } = positionOfSmallest(A);
  const PITCH = 52;
  return steps.map(({ j, m }, s) => {
    const items = [];
    const roles = {};
    const tags = {};
    A.forEach((v, k) => {
      items.push({ id: `a${k}`, x: k * PITCH, y: 0, shape: 'rect', w: 44, h: 38, text: String(v) });
      items.push({ id: `i${k}`, x: k * PITCH, y: 34, shape: 'label', text: String(k), cls: 'index', pick: false });
      if (k < j) roles[`a${k}`] = 'info';
    });
    roles[`a${m}`] = 'new';
    tags[`a${m}`] = ['m'];
    if (j < A.length) tags[`a${j}`] = ['j'];
    const done = j === A.length;
    const seen = `A[0..${j - 1}]`;
    const caption = done
      ? `The loop ends with j = n = ${A.length}. The invariant still holds, and now ${seen} is the <b>whole array</b>: A[${index}] = ${A[index]} is the smallest. That is the claim.`
      : s === 0
        ? `Before the first iteration, j = 1: ${seen} holds just A[0], and m = 0 points to the smallest of it. The invariant is true at the start.`
        : `Top of the iteration for j = ${j}: m = ${m}, and A[${m}] = ${A[m]} is the smallest of ${seen} (shaded). One more iteration kept it true.`;
    return { items, links: [], roles, tags, caption, badge: done ? 'after the loop' : `j = ${j}` };
  });
}
