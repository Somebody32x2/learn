/**
 * Recursion traces (no DOM). Each algorithm runs for real under a tracer that records every call and
 * return; the frames replay those events as a growing call tree, so no state is placed by hand.
 *
 *   trace(run)            { value, nodes, events, calls, depth }; run(T) calls an algorithm below with tracer T
 *   T.call(label, body, say?)   records a call, runs body(), records the return; `say` explains the call
 *   T.note(html)          explains the current call's return (e.g. "4 · 6 = 24")
 *
 * Algorithms (each takes the tracer first):
 *   factorial(T, n)                      linear recursion, n + 1 calls
 *   sumFirst(T, A, n)                    linear: sum of A[0..n−1] = sum of A[0..n−2] + A[n−1]
 *   power(T, x, n)                       linear, halving n: about log2 n + 2 calls
 *   search(T, A, target, lo, hi)         binary search, one recursive call per level; returns an index or −1
 *   binarySum(T, A, i, n)                binary recursion: the n entries from i, split into halves
 *   fib(T, n)                            binary recursion that repeats work: 2·F(n+1) − 1 calls
 *   arrangements(T, prefix, rest)        multiple recursion: one call per unused letter; returns how many it printed
 *
 *   TRACES                               named, ready-made runs for the figures: { id, label, run, stack, why }
 *   traceFrames(result, { stack })       one frame per call or return: call tree, values on the edges, optional stack
 *   fibCalls(n), fibValue(n)             closed forms the tests and the text check against
 */

export function trace(run) {
  const nodes = [];
  const events = [];
  const stack = [];
  let depth = 0;
  const T = {
    call(label, body, say) {
      const parent = stack.at(-1) ?? null;
      const node = { id: nodes.length, label, parent: parent?.id ?? null, depth: stack.length, children: [], value: undefined, note: '' };
      nodes.push(node);
      if (parent) parent.children.push(node.id);
      depth = Math.max(depth, stack.length);
      events.push({ type: 'call', id: node.id, say: say ?? '' });
      stack.push(node);
      const value = body();
      node.value = value;
      events.push({ type: 'return', id: node.id, value, note: node.note });
      stack.pop();
      return value;
    },
    note(html) {
      stack.at(-1).note = html;
    },
  };
  const value = run(T);
  return { value, nodes, events, calls: nodes.length, depth };
}

/* ---------- algorithms ---------- */

export function factorial(T, n) {
  return T.call(`fact(${n})`, () => {
    if (n === 0) {
      T.note('base case: 0! = 1');
      return 1;
    }
    const r = factorial(T, n - 1);
    T.note(`${n} \u00b7 ${r} = ${n * r}`);
    return n * r;
  }, n === 0 ? 'n = 0 is the base case: no further call.' : `n &gt; 0, so it needs fact(${n - 1}) first and waits for it.`);
}

export function sumFirst(T, A, n) {
  return T.call(`sum(${n})`, () => {
    if (n === 0) {
      T.note('base case: no entries, sum 0');
      return 0;
    }
    const r = sumFirst(T, A, n - 1);
    T.note(`${r} + A[${n - 1}] = ${r} + ${A[n - 1]} = ${r + A[n - 1]}`);
    return r + A[n - 1];
  }, n === 0 ? 'n = 0: the empty prefix, a base case.' : `the first ${n} entries: it asks for the sum of the first ${n - 1}, then adds A[${n - 1}] = ${A[n - 1]}.`);
}

export function power(T, x, n) {
  return T.call(`pow(${x}, ${n})`, () => {
    if (n === 0) {
      T.note(`base case: ${x}<sup>0</sup> = 1`);
      return 1;
    }
    const h = Math.floor(n / 2);
    const p = power(T, x, h);
    const r = n % 2 ? p * p * x : p * p;
    T.note(n % 2 ? `${n} is odd: ${p} \u00b7 ${p} \u00b7 ${x} = ${r}` : `${n} is even: ${p} \u00b7 ${p} = ${r}`);
    return r;
  }, n === 0 ? 'n = 0: base case.' : `it computes ${x}<sup>\u230a${n}/2\u230b</sup> = pow(${x}, ${Math.floor(n / 2)}) <b>once</b>, then squares it.`);
}

export function search(T, A, target, lo, hi) {
  return T.call(`find(${lo}, ${hi})`, () => {
    if (lo > hi) {
      T.note(`lo &gt; hi: the range is empty, ${target} is not there`);
      return -1;
    }
    const mid = Math.floor((lo + hi) / 2);
    if (A[mid] === target) {
      T.note(`A[${mid}] = ${target}: found`);
      return mid;
    }
    const r = A[mid] < target ? search(T, A, target, mid + 1, hi) : search(T, A, target, lo, mid - 1);
    T.note(`passes ${r} up unchanged`);
    return r;
  }, lo > hi
    ? 'an empty range: base case.'
    : (() => {
        const mid = Math.floor((lo + hi) / 2);
        if (A[mid] === target) return `mid = ${mid}, A[${mid}] = ${A[mid]}: the target. Base case.`;
        return A[mid] < target
          ? `mid = ${mid}, A[${mid}] = ${A[mid]} &lt; ${target}: only the right half, ${mid + 1}..${hi}, can hold it.`
          : `mid = ${mid}, A[${mid}] = ${A[mid]} &gt; ${target}: only the left half, ${lo}..${mid - 1}, can hold it.`;
      })());
}

export function binarySum(T, A, i, n) {
  return T.call(`bsum(${i}, ${n})`, () => {
    if (n === 1) {
      T.note(`one entry: A[${i}] = ${A[i]}`);
      return A[i];
    }
    const h = Math.ceil(n / 2);
    const a = binarySum(T, A, i, h);
    const b = binarySum(T, A, i + h, n - h);
    T.note(`${a} + ${b} = ${a + b}`);
    return a + b;
  }, n === 1 ? 'one entry: base case.' : `the ${n} entries from index ${i}: it sums the first ${Math.ceil(n / 2)}, then the last ${n - Math.ceil(n / 2)}, with two calls.`);
}

export function fib(T, n) {
  return T.call(`fib(${n})`, () => {
    if (n <= 1) {
      T.note(`base case: fib(${n}) = ${n}`);
      return n;
    }
    const a = fib(T, n - 1);
    const b = fib(T, n - 2);
    T.note(`${a} + ${b} = ${a + b}`);
    return a + b;
  }, n <= 1 ? 'base case.' : `it calls fib(${n - 1}), then fib(${n - 2}).`);
}

export function arrangements(T, prefix, rest) {
  return T.call(prefix ? `${prefix}\u2026` : 'start', () => {
    if (!rest.length) {
      T.note(`nothing left to place: prints <b>${prefix}</b>`);
      return 1;
    }
    let total = 0;
    for (let k = 0; k < rest.length; k++) total += arrangements(T, prefix + rest[k], rest.slice(0, k) + rest.slice(k + 1));
    T.note(`${rest.length} branch${rest.length === 1 ? '' : 'es'} printed ${total} arrangement${total === 1 ? '' : 's'}`);
    return total;
  }, rest.length ? `prefix \u201c${prefix}\u201d, letters left {${rest.split('').join(', ')}}: one call for <b>each</b> of the ${rest.length}.` : `all letters placed: <b>${prefix}</b> is complete. Base case.`);
}

export const fibValue = (n) => {
  let a = 0;
  let b = 1;
  for (let k = 0; k < n; k++) [a, b] = [b, a + b];
  return a;
};
export const fibCalls = (n) => 2 * fibValue(n + 1) - 1;

/* ---------- ready-made runs ---------- */

export const SORTED = [3, 8, 11, 15, 19, 24, 30, 36, 42, 50];
export const NUMS = [4, 7, 1, 6, 3, 8, 2, 5];

export const TRACES = {
  fact: { label: 'fact(4)', run: (T) => factorial(T, 4), stack: true },
  sum: { label: 'sum of 5', run: (T) => sumFirst(T, NUMS, 5), stack: true },
  power: { label: 'pow(2, 13)', run: (T) => power(T, 2, 13), stack: true },
  search: { label: 'find 36', run: (T) => search(T, SORTED, 36, 0, SORTED.length - 1), stack: true },
  bsum: { label: 'bsum of 8', run: (T) => binarySum(T, NUMS, 0, 8), stack: false },
  fib: { label: 'fib(5)', run: (T) => fib(T, 5), stack: false },
  perms: { label: 'arrange abc', run: (T) => arrangements(T, '', 'abc'), stack: false },
};

/* ---------- frames ---------- */

const CH = 7.4;
const LEVEL = 74;

/** x of every node: leaves get consecutive slots in call order, a parent sits midway over its first and last child. */
function layout(nodes, gap) {
  const x = new Array(nodes.length);
  let leaf = 0;
  const place = (id) => {
    const nd = nodes[id];
    if (!nd.children.length) x[id] = leaf++ * gap;
    else {
      nd.children.forEach(place);
      x[id] = (x[nd.children[0]] + x[nd.children.at(-1)]) / 2;
    }
  };
  place(0);
  return x;
}

const show = (v) => (v === undefined ? '' : String(v));

export function traceFrames(res, { stack = false } = {}) {
  const { nodes, events } = res;
  const w = Math.max(...nodes.map((n) => n.label.length)) * CH + 18;
  const gap = w + 14;
  const X = layout(nodes, gap);
  const right = Math.max(...X) + w / 2;
  const stackX = right + 34 + w / 2;
  const live = new Set();
  const done = new Set();
  const onStack = [];
  const frames = [];
  const frame = (ev) => {
    const items = [];
    const links = [];
    const roles = {};
    const top = onStack.at(-1);
    for (const id of live) {
      const nd = nodes[id];
      items.push({ id: `n${id}`, x: X[id], y: nd.depth * LEVEL, shape: 'rect', w, h: 34, text: nd.label });
      if (nd.parent != null) {
        const lid = `e${id}`;
        links.push({ id: lid, from: `n${nd.parent}`, to: `n${id}`, directed: true, text: done.has(id) ? show(nd.value) : '' });
        if (onStack.includes(id)) roles[lid] = 'path';
      }
      if (id === top) roles[`n${id}`] = 'visit';
      else if (onStack.includes(id)) roles[`n${id}`] = 'path';
      else if (ev.type === 'return' && ev.id === id) roles[`n${id}`] = 'new';
    }
    if (stack) {
      const maxDepth = res.depth;
      items.push({ id: 'stk-t', x: stackX, y: -LEVEL * 0.55, shape: 'label', text: 'call stack', cls: 'index', pick: false });
      // Bottom-up: the first call at the bottom, the running call on top.
      onStack.forEach((id, k) => {
        items.push({ id: `k${id}`, x: stackX, y: (maxDepth - k) * 44, shape: 'rect', w, h: 34, text: nodes[id].label, enterFrom: `n${id}` });
        roles[`k${id}`] = id === top ? 'visit' : 'path';
      });
    }
    return { items, links, roles };
  };

  for (const ev of events) {
    const nd = nodes[ev.id];
    let caption;
    if (ev.type === 'call') {
      live.add(ev.id);
      onStack.push(ev.id);
      caption = `<b>${nd.label}</b> is called${nd.parent != null ? ` by ${nodes[nd.parent].label}` : ''}: ${ev.say}`;
    } else {
      onStack.pop();
      done.add(ev.id);
      const to = nd.parent != null ? ` to ${nodes[nd.parent].label}, which resumes` : ', and the whole run is over';
      caption = `<b>${nd.label}</b> returns${ev.value === undefined ? '' : ` <b>${show(ev.value)}</b>`}${to}. ${ev.note ? `(${ev.note})` : ''}`;
    }
    const f = frame(ev);
    const calls = [...live].length;
    frames.push({ ...f, caption, badge: `${calls} call${calls === 1 ? '' : 's'} \u00b7 depth ${onStack.length}` });
  }
  return frames;
}
