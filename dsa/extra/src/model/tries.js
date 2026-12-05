/**
 * Tries: model and frame builders (no DOM). Every figure and quiz answer in the Tries chapter comes from here.
 *
 * A standard trie for a set S of strings is an ordered tree; every node but the
 * root is labeled with one character, the children of a node have distinct labels and are kept in alphabetical
 * order, and the path from the root to a node spells a prefix of a string in S. A common variant assumes no string is a prefix
 * of another (or append a terminator such as $); here every node instead carries a word-end flag, which does
 * the same job: "la" and "lamp" can both be in S. A compressed trie (Patricia / radix trie) collapses every
 * chain of nodes that have one child and do not end a word into one node labeled with the whole substring.
 *
 * A node is { id, label, end, children: [] } with children sorted by label. id is the string spelled from the
 * root down to (and including) the node: unique, and it stays the same while the trie grows, so nodes glide.
 * In a compressed trie a node keeps the id of the top node of the chain it replaced.
 *
 *   WORDS                      the lesson's example set: lamp, lane, last, lily, limb, pint, pit, plot, plum
 *   buildTrie(words)           the standard trie of a list of words (duplicates ignored)
 *   insert(trie, word)         { trie, steps, created }   walk down, create missing nodes, set the word-end flag
 *   search(trie, word)         { found, steps }           walk down; fails on a missing child or a missing flag
 *   withPrefix(trie, prefix)   { words, steps }           walk to the prefix's node, then collect its subtree
 *   wordsOf(trie)              every word, in alphabetical order (preorder walk)
 *   countNodes(trie)           nodes, the root included
 *   compress(trie)             the compressed trie (a new tree)
 *   compressSteps(trie)        [{ tree, chain }]: the trie after each chain collapse, standard first
 *   trieFrame(trie, opts)      one frame: the trie, word ends blue, roles / tags on top
 *   opFrames(words, op, word)  one frame per step of op ('insert' | 'search' | 'prefix') on buildTrie(words)
 *   compressFrames(words)      one frame per chain collapse, from the standard to the compressed trie
 *   heroFrames()               looping showcase: insert a word, then search for an absent one
 *   boxWidth(label)            width of a node's box for its label
 *
 * Item ids: node `n<id>` (the root is `n`; circle for the root, box for every other node).
 * Link ids: `e<id>` (from the parent to the node with that id).
 */

export const WORDS = ['lamp', 'lane', 'last', 'lily', 'limb', 'pint', 'pit', 'plot', 'plum'];

const node = (id, label) => ({ id, label, end: false, children: [] });
const cloneNode = (n) => ({ ...n, children: n.children.map(cloneNode) });
const byLabel = (a, b) => (a.label < b.label ? -1 : 1);
const child = (n, ch) => n.children.find((c) => c.label[0] === ch);

export function buildTrie(words) {
  let t = node('', '');
  for (const w of words) t = insert(t, w).trie;
  return t;
}

export function insert(trie, word) {
  const t = cloneNode(trie);
  const steps = [];
  const created = [];
  let n = t;
  const path = [n.id];
  steps.push({ kind: 'start', trie: cloneNode(t), word, at: n.id, path: [...path] });
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    let c = child(n, ch);
    const exists = Boolean(c);
    if (!c) {
      c = node(word.slice(0, i + 1), ch);
      n.children.push(c);
      n.children.sort(byLabel);
      created.push(c.id);
    }
    n = c;
    path.push(n.id);
    steps.push({ kind: exists ? 'follow' : 'create', trie: cloneNode(t), word, i, ch, at: n.id, path: [...path], created: [...created] });
  }
  const already = n.end;
  n.end = true;
  steps.push({ kind: 'mark', trie: cloneNode(t), word, at: n.id, path: [...path], created: [...created], already });
  return { trie: t, steps, created };
}

/** Walk down along s: { node, path, i } where i is how many characters matched. */
function walk(trie, s) {
  let n = trie;
  const path = [n.id];
  for (let i = 0; i < s.length; i++) {
    const c = child(n, s[i]);
    if (!c) return { node: n, path, i };
    n = c;
    path.push(n.id);
  }
  return { node: n, path, i: s.length };
}

export function search(trie, word) {
  const steps = [{ kind: 'start', word, at: trie.id, path: [trie.id] }];
  let n = trie;
  const path = [n.id];
  for (let i = 0; i < word.length; i++) {
    const c = child(n, word[i]);
    if (!c) {
      steps.push({ kind: 'missing', word, i, ch: word[i], at: n.id, path: [...path] });
      return { found: false, steps };
    }
    n = c;
    path.push(n.id);
    steps.push({ kind: 'follow', word, i, ch: word[i], at: n.id, path: [...path] });
  }
  steps.push({ kind: n.end ? 'found' : 'unmarked', word, at: n.id, path: [...path] });
  return { found: n.end, steps };
}

const subtree = (n) => [n, ...n.children.flatMap(subtree)];
const wordsBelow = (n) => subtree(n).filter((x) => x.end).map((x) => x.id);

export function wordsOf(trie) {
  return wordsBelow(trie);
}

export function withPrefix(trie, prefix) {
  const steps = [{ kind: 'start', prefix, at: trie.id, path: [trie.id] }];
  const w = walk(trie, prefix);
  for (let i = 1; i < w.path.length; i++) steps.push({ kind: 'follow', prefix, i: i - 1, ch: prefix[i - 1], at: w.path[i], path: w.path.slice(0, i + 1) });
  if (w.i < prefix.length) {
    steps.push({ kind: 'missing', prefix, i: w.i, ch: prefix[w.i], at: w.node.id, path: w.path });
    return { words: [], steps };
  }
  const words = wordsBelow(w.node);
  steps.push({ kind: 'collect', prefix, at: w.node.id, path: w.path, words, below: subtree(w.node).map((x) => x.id) });
  return { words, steps };
}

export const countNodes = (trie) => subtree(trie).length;

/** Collapse one chain at n (a non-root node with one child that ends no word): returns true if it did. */
function collapse(n) {
  if (n.id === '' || n.end || n.children.length !== 1) return false;
  const [c] = n.children;
  n.label += c.label;
  n.end = c.end;
  n.children = c.children;
  return true;
}

export function compressSteps(trie) {
  const t = cloneNode(trie);
  const out = [{ tree: cloneNode(t), chain: null }];
  const visit = (n) => {
    if (n.id !== '' && !n.end && n.children.length === 1) {
      const chain = [n.id];
      for (let x = n; x.children.length === 1 && !x.end; ) {
        x = x.children[0];
        chain.push(x.id);
      }
      while (collapse(n));
      out.push({ tree: cloneNode(t), chain, at: n.id, label: n.label });
    }
    n.children.forEach(visit);
  };
  visit(t);
  return out;
}

export const compress = (trie) => compressSteps(trie).at(-1).tree;

/* ---------- frames ---------- */

const PITCH = 54; // between neighboring leaves
const LEVEL = 62;

export const boxWidth = (label) => Math.max(30, label.length * 9 + 16);

/**
 * One frame. roles / tags keyed by node id (not item id). Word-end nodes are blue ('info') unless a role
 * overrides them; marks: false drops that coloring (quizzes that ask for the word ends).
 */
export function trieFrame(trie, { roles = {}, tags = {}, marks = true, caption, badge } = {}) {
  const items = [];
  const links = [];
  const R = {};
  const T = {};
  // Leaves get consecutive slots; a parent sits over the middle of its children. Wide boxes take more room.
  let x = 0;
  const place = (n, depth) => {
    let nx;
    if (!n.children.length) {
      const w = boxWidth(n.label);
      nx = x + Math.max(0, w - 30) / 2;
      x += PITCH + Math.max(0, w - 30);
    } else {
      const xs = n.children.map((c) => place(c, depth + 1));
      nx = (xs[0] + xs.at(-1)) / 2;
    }
    const id = `n${n.id}`;
    if (n.id === '') items.push({ id, x: nx, y: depth * LEVEL, r: 12, text: '' });
    else items.push({ id, x: nx, y: depth * LEVEL, shape: 'rect', w: boxWidth(n.label), h: 30, text: n.label });
    for (const c of n.children) links.push({ id: `e${c.id}`, from: id, to: `n${c.id}` });
    if (marks && n.end) R[id] = 'info';
    return nx;
  };
  const rootX = place(trie, 0);
  for (const it of items) it.x -= rootX;
  for (const [id, role] of Object.entries(roles)) R[`n${id}`] = role;
  for (const [id, tg] of Object.entries(tags)) T[`n${id}`] = tg;
  return { items, links, roles: R, tags: T, caption, badge };
}

const b = (s) => `<b>${s}</b>`;
const q = (s) => `\u201c${s}\u201d`;
const list = (ws) => ws.map((w) => b(w)).join(', ');
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** What a node's children are, for a caption. */
function kids(trie, id) {
  const ls = walk(trie, id).node.children.map((c) => c.label);
  return ls.length ? ` (its children: ${ls.join(', ')})` : ' (it is a leaf)';
}

/** Roles for a walk: nodes passed in gray, the current node dark. */
function walkRoles(path) {
  const roles = {};
  for (const id of path.slice(1, -1)) roles[id] = 'path';
  roles[path.at(-1)] = 'visit';
  return roles;
}

export function opFrames(words, op, word) {
  const trie = buildTrie(words);
  if (op === 'insert') {
    const { steps } = insert(trie, word);
    return steps.map((s) => {
      const roles = walkRoles(s.path);
      for (const id of s.created ?? []) roles[id] = 'new';
      const tags = { [s.at]: [s.at === '' ? 'root' : s.at] };
      switch (s.kind) {
        case 'start':
          return trieFrame(s.trie, { roles: {}, tags: { '': [word] }, caption: `Insert ${q(word)}: start at the root and follow ${word}\u2019s characters one by one. Blue boxes mark where a word ends.` });
        case 'follow':
          return trieFrame(s.trie, { roles, tags, caption: `Character ${b(s.ch)}: a child labeled ${s.ch} already exists. Follow it: ${q(s.at)} is a prefix of a word already in the set, so its nodes are shared.` });
        case 'create':
          return trieFrame(s.trie, { roles, tags, caption: `Character ${b(s.ch)}: no child labeled ${s.ch}. ${b('Create')} it, in alphabetical position among its siblings, and step down to it.` });
        case 'mark':
          roles[s.at] = 'found';
          return trieFrame(s.trie, {
            roles,
            tags,
            caption: s.already
              ? `${q(word)} was already in the set: its last node already carries the word-end mark. Nothing changes.`
              : `Reached the end of ${q(word)}. ${b('Mark')} the last node as a word end. ${s.created.length ? `${plural(s.created.length, 'new node')}, one per character not shared with an existing word.` : `No new nodes at all: ${q(word)} was already the start of a longer word, and without the mark the trie could not tell that it is a word too.`}`,
          });
      }
    });
  }
  if (op === 'search') {
    const { steps } = search(trie, word);
    return steps.map((s) => {
      const roles = walkRoles(s.path);
      const tags = { [s.at]: [s.at === '' ? 'root' : s.at] };
      switch (s.kind) {
        case 'start':
          return trieFrame(trie, { tags: { '': [word] }, caption: `Search for ${q(word)}: start at the root, one character per level.` });
        case 'follow':
          return trieFrame(trie, { roles, tags, caption: `Character ${b(s.ch)}: there is a child labeled ${s.ch}. Step down to it.` });
        case 'missing':
          roles[s.at] = 'bad';
          return trieFrame(trie, { roles, tags, caption: `Character ${b(s.ch)}: ${s.at === '' ? 'the root' : `the node ${q(s.at)}`} has no child labeled ${s.ch}${kids(trie, s.at)}. ${b('Not found')}: no word in the set starts with ${q(word.slice(0, s.i + 1))}. The search stopped after matching ${plural(s.i, 'character')}.` });
        case 'found':
          roles[s.at] = 'found';
          return trieFrame(trie, { roles, tags, caption: `All characters matched and the node carries the word-end mark: ${b('found')}.` });
        case 'unmarked':
          roles[s.at] = 'bad';
          return trieFrame(trie, { roles, tags, caption: `All characters matched, but the node ${q(s.at)} carries no word-end mark: ${q(word)} is only the beginning of ${list(wordsBelow(walk(trie, word).node))}. ${b('Not found')}.` });
      }
    });
  }
  // prefix query
  const { steps } = withPrefix(trie, word);
  return steps.map((s) => {
    const roles = walkRoles(s.path);
    const tags = { [s.at]: [s.at === '' ? 'root' : s.at] };
    switch (s.kind) {
      case 'start':
        return trieFrame(trie, { tags: { '': [`${word}\u2026`] }, caption: `Every word starting with ${q(word)}: first walk down to the node that spells the prefix.` });
      case 'follow':
        return trieFrame(trie, { roles, tags, caption: `Character ${b(s.ch)}: follow the child labeled ${s.ch}.` });
      case 'missing':
        roles[s.at] = 'bad';
        return trieFrame(trie, { roles, tags, caption: `No child labeled ${b(s.ch)}: no word starts with ${q(word)}. The answer is empty.` });
      case 'collect': {
        const R = {};
        for (const id of [...s.path.slice(1), ...s.below]) R[id] = 'path';
        R[s.at] = 'visit';
        for (const id of s.words) R[id] = 'found';
        return trieFrame(trie, {
          roles: R,
          tags,
          caption: `The words starting with ${q(word)} are exactly the word ends below ${q(s.at)}. Walk its whole subtree, children in alphabetical order: ${list(s.words)}, already sorted. ${plural(s.below.length, 'node')} in the subtree, so the query costs time for the ${plural(word.length, 'character')} of the prefix plus the size of the answer\u2019s subtree.`,
        });
      }
    }
  });
}

export function compressFrames(words) {
  const steps = compressSteps(buildTrie(words));
  const std = countNodes(steps[0].tree);
  const out = steps.map((s) => {
    if (!s.chain) return trieFrame(s.tree, { caption: `The standard trie of ${list(words)}: ${b(std)} nodes, the root included, one per distinct prefix. Many of them have a single child and end no word.` });
    const roles = { [s.at]: 'new' };
    return trieFrame(s.tree, {
      roles,
      caption: `Collapse the chain ${s.chain.map((id) => b(id.at(-1))).join(' \u2192 ')} below ${s.at.length > 1 ? q(s.at.slice(0, -1)) : 'the root'}: ${s.chain.length === 2 ? 'the first has' : 'each but the last has'} one child and ends no word, so the chain becomes one node labeled ${b(s.label)}. ${plural(countNodes(s.tree), 'node')} now.`,
    });
  });
  const last = steps.at(-1).tree;
  out.push(trieFrame(last, { caption: `The compressed trie: ${b(countNodes(last))} nodes instead of ${std}. Every node other than the root now has at least two children or ends a word, so there are fewer than 2s of them for s = ${words.length} words, however long the words are.` }));
  return out;
}

export function heroFrames() {
  return [...opFrames(WORDS, 'insert', 'lad'), ...opFrames([...WORDS, 'lad'], 'search', 'lime')];
}
