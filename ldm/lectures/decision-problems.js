/**
 * Lecture 45 · Decision problems and languages (ldm/PLAN.md). CSE 2400 schedule: Dec 3.
 *
 * Beat design:
 *   strings          every input is a string: a number in binary, a list, a digraph as "n:a>b,c>d"
 *   bad-strings      most strings encode no graph (missing vertex, extra comma, no colon); "4:" is fine
 *   try-encoding     which string is a valid encoding (duplicate edge, vertex out of range, a>b>c)
 *   decision-search  search problems vs yes/no questions; "path of length ≤ k?" asked for k = 1, 2, 3 finds the distance
 *   try-decision     the decision problem that goes with "color with as few colors as possible"
 *   languages        Σ, Σ*, a language as a subset; problem + encoding → L_LOOP; strings in and out
 *   deciding         decides vs accepts; last time's b-searcher accepts but does not decide; decidable
 *   blanks-sink      place four strings in or out of L_SINK
 *   machines         a machine written as a string ⟨M⟩; a simulator; HALT; the simulator accepts but does not decide it
 *   halting          H decides HALT ⇒ the contrary machine D on ⟨D⟩ contradicts itself
 *   try-timeout      the trap: "simulate for a million steps" is not a decider
 *   wo-language      which strings are in the language of a graph problem (generate)
 *   explain-halting  problems as languages, deciding vs accepting, the halting argument
 *   recap            the ideas
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- encoding digraphs (pure)

/** The scheme: vertex count n, a colon, then distinct edges tail>head (vertices 1..n), separated by commas. */
const enc = (n, edges) => `${n}:${edges.map(([a, b]) => `${a}>${b}`).join(',')}`;
const NUM = /^[1-9]\d*$/;
/** Monospace TeX for an encoding; punctuation braced so TeX adds no spacing. */
const tt = (w) => (w === '' ? '\\varepsilon' : `\\mathtt{${w.replace(/[:,>]/g, (c) => `{${c}}`)}}`);
const edgeTex = (a, b) => tt(`${a}>${b}`);

/** → { ok: true, n, edges } or { ok: false, why } (why is markdown). */
function parseGraph(w) {
  const i = w.indexOf(':');
  if (i < 0) return { ok: false, why: 'there is no colon, so no vertex count' };
  const head = w.slice(0, i);
  if (head === '') return { ok: false, why: 'nothing comes before the colon' };
  if (!NUM.test(head)) return { ok: false, why: `$${tt(head)}$ is not a vertex count` };
  const n = Number(head);
  const body = w.slice(i + 1);
  if (body === '') return { ok: true, n, edges: [] };
  const edges = [];
  const seen = new Set();
  for (const item of body.split(',')) {
    if (item === '') return { ok: false, why: 'an edge is missing between commas (an extra comma)' };
    const m = /^(\d+)>(\d+)$/.exec(item);
    if (!m) return { ok: false, why: `$${tt(item)}$ is not one edge $a${tt('>')}b$` };
    for (const v of [m[1], m[2]]) if (!NUM.test(v) || Number(v) > n) return { ok: false, why: `there is no vertex $${v}$: the vertices are $1$ to $${n}$` };
    if (seen.has(item)) return { ok: false, why: `the edge $${tt(item)}$ appears twice` };
    seen.add(item);
    edges.push([Number(m[1]), Number(m[2])]);
  }
  return { ok: true, n, edges };
}

/** Shortest path a → b by breadth-first search: the vertex list, or null. */
function bfsPath(n, edges, a, b) {
  const prev = { [a]: null };
  const queue = [a];
  while (queue.length) {
    const u = queue.shift();
    if (u === b) {
      const p = [];
      for (let v = b; v !== null; v = prev[v]) p.unshift(v);
      return p;
    }
    for (const [x, y] of edges) if (x === u && !(y in prev)) (prev[y] = u), queue.push(y);
  }
  return null;
}
const range1 = (n) => Array.from({ length: n }, (_, i) => i + 1);

/** Graph decision problems: yes(g) → { ok, why }. */
const PROBS = {
  loop: {
    name: 'LOOP',
    q: 'does the digraph have a self-loop?',
    hint: 'look for an edge whose tail and head are the same vertex.',
    yes: (g) => {
      const e = g.edges.find(([a, b]) => a === b);
      return e ? { ok: true, why: `$${edgeTex(...e)}$ is a self-loop` } : { ok: false, why: 'no edge starts and ends at the same vertex' };
    },
  },
  sink: {
    name: 'SINK',
    q: 'is there a vertex with no outgoing edges?',
    hint: 'look for a vertex that never appears before a $>$.',
    yes: (g) => {
      const v = range1(g.n).find((u) => !g.edges.some(([a]) => a === u));
      return v ? { ok: true, why: `vertex $${v}$ has no outgoing edges` } : { ok: false, why: 'every vertex has an outgoing edge' };
    },
  },
  source: {
    name: 'SOURCE',
    q: 'is there a vertex with no incoming edges?',
    hint: 'look for a vertex that never appears after a $>$.',
    yes: (g) => {
      const v = range1(g.n).find((u) => !g.edges.some(([, b]) => b === u));
      return v ? { ok: true, why: `no edge enters vertex $${v}$` } : { ok: false, why: 'every vertex has an incoming edge' };
    },
  },
  path: {
    name: 'PATH',
    q: 'is there a path from vertex $1$ to vertex $n$?',
    hint: 'follow the edges out of vertex $1$ and see whether vertex $n$ is ever reached.',
    yes: (g) => {
      const p = bfsPath(g.n, g.edges, 1, g.n);
      if (!p) return { ok: false, why: `vertex $${g.n}$ cannot be reached from vertex $1$` };
      return { ok: true, why: p.length === 1 ? 'vertex $1$ is vertex $n$' : `$${p.join(' \\to ')}$ is a path from $1$ to $${g.n}$` };
    },
  },
};
/** Is w in the language of problem P? → { in, why } */
function verdict(P, w) {
  const g = parseGraph(w);
  if (!g.ok) return { in: false, why: `not in: ${g.why}, so it encodes no graph` };
  const y = P.yes(g);
  return { in: y.ok, why: `${y.ok ? 'in' : 'not in'}: a valid encoding, and ${y.why}` };
}

// strings: the example digraph
const G1 = { n: 4, edges: [[1, 2], [2, 3], [3, 1], [3, 4]] };
const G1_W = enc(G1.n, G1.edges);
if (JSON.stringify(parseGraph(G1_W)) !== JSON.stringify({ ok: true, ...G1 })) throw new Error('decision-problems: the encoder and parser disagree');
const G1_POS = { 1: [-110, -90], 2: [110, -90], 3: [110, 90], 4: [-110, 90] };
const G1_EDGES = G1.edges.map(([a, b]) => [String(a), String(b)]);
const G1_TEX = `\\part{n}{${tt(String(G1.n))}}${tt(':')}${G1.edges.map(([a, b], i) => `${i ? tt(',') : ''}\\part{e${i}}{${edgeTex(a, b)}}`).join('')}`;
const E_COLORS = ['teal', 'orange', 'purple', 'green'];
const BIN = 13;

// bad-strings
const BAD = ['4:1>2,2>5', '4:1>2,,2>3', '1>2,2>3', '4:'].map((w) => ({ w, g: parseGraph(w) }));
const badWhy = ({ g }) => (g.ok ? `valid: $${g.n}$ vertices, ${g.edges.length === 0 ? 'no edges' : `$${g.edges.length}$ edges`}` : g.why);

// try-encoding
const TE = [
  { id: 'a', w: '3:1>2,2>1,1>2' },
  { id: 'b', w: '3:2>3,3>3' },
  { id: 'c', w: '2:1>2,2>3' },
  { id: 'd', w: '3:1>2>3' },
].map((c) => ({ ...c, g: parseGraph(c.w) }));
if (TE.filter((c) => c.g.ok).length !== 1) throw new Error('decision-problems: try-encoding needs exactly one valid string');
const TE_OK = TE.find((c) => c.g.ok);

// decision-search: path from 1 to 4 in G1, asked with k = 1, 2, ...
const DS_PATH = bfsPath(G1.n, G1.edges, 1, 4);
const DS_D = DS_PATH.length - 1;
const DS_ROWS = range1(DS_D).map((k) => ({ k, yes: DS_D <= k }));
const DS_PATH_EDGES = DS_PATH.slice(1).map((v, i) => [String(DS_PATH[i]), String(v)]);

// languages: L_LOOP
const LG = ['3:1>2,2>2', '3:1>2,2>3', '3:1>2,2>2,'].map((w) => ({ w, v: verdict(PROBS.loop, w), g: parseGraph(w) }));
const lgWhy = ({ v, g }) => (g.ok ? (v.in ? `valid, with a self-loop` : 'valid, but no self-loop') : 'not a valid encoding');

// deciding: last lecture's b-searcher (runs right forever) and the decider (rejects at the first blank)
const BL = '*';
function run(delta, w, max = 200) {
  const tape = w ? [...w] : [BL];
  let head = 0;
  let q = 'q0';
  for (let t = 0; t < max; t++) {
    if (q === 'acc' || q === 'rej') return q;
    const [r, x, d] = delta[q][tape[head] ?? BL] ?? ['rej', tape[head] ?? BL, 'R'];
    tape[head] = x;
    head = d === 'L' ? Math.max(0, head - 1) : head + 1;
    while (tape.length <= head) tape.push(BL);
    q = r;
  }
  return 'running';
}
const SEARCHER = { q0: { a: ['q0', 'a', 'R'], b: ['acc', 'b', 'R'], [BL]: ['q0', BL, 'R'] } };
const DECIDER = { q0: { a: ['q0', 'a', 'R'], b: ['acc', 'b', 'R'], [BL]: ['rej', BL, 'R'] } };
const SHORT = ['', 'a', 'b', 'aa', 'ab', 'ba', 'bb', 'aaa', 'aab', 'aba', 'baa', 'abab', 'aaaa'];
const DEC_OK = SHORT.every((w) => run(DECIDER, w) === (w.includes('b') ? 'acc' : 'rej')) && run(SEARCHER, 'aa') === 'running' && SHORT.every((w) => !w.includes('b') || run(SEARCHER, w) === 'acc');
if (!DEC_OK) throw new Error('decision-problems: the b-searching machines are wrong');
const DECIDER_SRC = Object.entries(DECIDER.q0)
  .map(([x, [r, y, d]]) => `q0 ${x} -> ${r} ${y} ${d}`)
  .join('\n');

// blanks-sink
const BS = ['3:1>2,2>3,3>1', '3:1>2,2>3', '1:', '2:1>2,2>3'].map((w) => ({ w, v: verdict(PROBS.sink, w) }));
const IN_S = '\\in L_{\\text{SINK}}';
const OUT_S = '\\notin L_{\\text{SINK}}';

// try-timeout
const LIMIT = 1_000_000;
const LATE = 2 * LIMIT;

// wo-language
const LETTERS = ['a', 'b', 'c', 'd'];
function langItem({ prob, strs }) {
  const P = PROBS[prob];
  const L = `L_{\\text{${P.name}}}`;
  const vs = strs.map((w) => verdict(P, w));
  const inIds = LETTERS.filter((_, i) => vs[i].in);
  return {
    prompt: `Strings encode digraphs as in this lecture: the vertex count $n$, a colon, then distinct edges $a${tt('>')}b$ with $1 \\le a, b \\le n$, separated by commas. Let $${L}$ be the language of the decision problem: ${P.q} Which strings are in $${L}$?`,
    answer: { type: 'multi', value: inIds },
    choices: strs.map((w, i) => ({ id: LETTERS[i], label: `$${tt(w)}$`, why: vs[i].why })),
    hints: [
      'Check the format first: a string that encodes no graph is never in the language, whatever edges it seems to list.',
      `Then answer the question for each valid graph: ${P.hint}`,
    ],
    solution: [
      ...strs.map((w, i) => `$${tt(w)}$: ${vs[i].why}.`),
      `So the strings in $${L}$ are ${inIds.map((id) => `(${id})`).join(' and ')}.`,
    ],
  };
}
const LANG_FIXED = { prob: 'path', strs: ['3:1>2,2>1,3>2', '3:2>3,1>2', '3:1>2,2>4', '2:2>1,1>2'] };
/** A random digraph on 2–4 vertices with 1–4 edges, encoded. */
function randomGraph(rand) {
  const n = rand.int(2, 4);
  const all = range1(n).flatMap((a) => range1(n).map((b) => [a, b]));
  return { n, edges: rand.shuffle(all).slice(0, rand.int(1, Math.min(4, all.length))) };
}
/** An encoding with one mistake in it. */
function corrupted(rand) {
  const { n, edges } = randomGraph(rand);
  const kinds = ['range', 'comma', 'colon', 'dup'];
  if (edges.length >= 2) kinds.push('form');
  const kind = rand.pick(kinds);
  if (kind === 'range') return enc(n, [...edges.slice(0, -1), [edges.at(-1)[0], n + 1]]);
  if (kind === 'comma') return `${enc(n, edges)},`;
  if (kind === 'colon') return enc(n, edges).replace(':', ';');
  if (kind === 'dup') return enc(n, [...edges, edges[0]]);
  const [[a, b], [, d], ...rest] = edges;
  return `${n}:${[`${a}>${b}>${d}`, ...rest.map(([x, y]) => `${x}>${y}`)].join(',')}`;
}

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

// ---------------------------------------------------------------- lecture

export default {
  id: 'decision-problems',
  title: 'Decision problems and languages',
  goals: [
    'Encode inputs such as numbers and graphs as strings, and tell whether a string is a valid encoding of a graph',
    'Turn a search problem into a decision problem, and a decision problem with an encoding into a language',
    'Say what it means for a Turing machine to decide a language rather than just accept it, and what makes a language decidable',
    'Explain why no Turing machine decides the halting problem',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'strings',
      title: 'Every input is a string',
      scene(s) {
        const head = s.text('A machine reads strings over a finite alphabet.', { x: 480, y: 70, size: 32, visible: false });
        const num = tl(s, `\\text{the number } ${BIN} \\;\\mapsto\\; ${tt(BIN.toString(2))}`, 120, 180);
        const list = tl(s, `\\text{the list } [5, 2, 9] \\;\\mapsto\\; ${tt('5,2,9')}`, 120, 260);
        const g = s.graph({ x: 230, y: 250, directed: true, nodes: G1_POS, edges: G1_EDGES, visible: false });
        const r1 = note(s, 'the vertex count $n$, then a colon', 450, 180, { color: C.blue, width: 460 });
        const r2 = note(s, `each edge as $a${tt('>')}b$: tail, then head`, 450, 250, { color: C.ink, width: 460 });
        const r3 = note(s, 'commas between edges; vertices $1$ to $n$', 450, 320, { color: C.ink, width: 460 });
        const str = tc(s, G1_TEX, 480, 480, { size: 44 });
        return { head, num, list, g, r1, r2, r3, str };
      },
      steps: [
        {
          say: 'A Turing machine reads only strings of symbols from a finite alphabet. So does every program: an input file is just a string of bytes.',
          do: (s, o) => o.head.fadeIn(),
        },
        {
          say: `Numbers are easy: thirteen in binary is $${tt(BIN.toString(2))}$\{one one zero one\}. A list can be its entries with commas between them.`,
          do: (s, o) => s.stagger([() => o.num.write(), () => o.list.write()], 900),
        },
        {
          say: 'A directed graph needs a scheme. Write the number of vertices and a colon, then each edge as its tail, an arrow sign, and its head, with commas between the edges.',
          do: async (s, o) => {
            await s.all(o.head.fadeOut(), o.num.fadeOut(), o.list.fadeOut());
            await o.g.build({ gap: 200 });
            await s.stagger([o.r1, o.r2, o.r3].map((r) => () => r.fadeIn()), 600);
            await o.str.write({ duration: 1600 });
          },
        },
        {
          say: 'This graph has four vertices, so its string starts with a four. Each of its four edges then appears exactly once, in any order.',
          do: async (s, o) => {
            await s.all(o.str.color('n', C.blue), o.g.highlightNodes(['1', '2', '3', '4'], 'blue'));
            await s.stagger(G1_EDGES.map((e, i) => () => s.all(o.str.color(`e${i}`, C[E_COLORS[i]]), o.g.highlightEdges([e], E_COLORS[i]))), 700);
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'bad-strings',
      title: 'Strings that are not graphs',
      scene(s) {
        const rows = BAD.map((b, i) => [tl(s, tt(b.w), 80, 90 + 90 * i, { size: 36 }), note(s, badWhy(b), 400, 90 + 90 * i, { width: 500, color: b.g.ok ? C.green : C.red })]);
        const rule = s.text('A machine for a graph problem checks the format first, and rejects every string that is not a valid encoding.', { x: 480, y: 480, size: 30, width: 820, color: C.ink, visible: false });
        return { rows, rule };
      },
      steps: [
        {
          say: 'Once the scheme is fixed, most strings over the alphabet encode nothing at all. This one mentions vertex five, but the graph has only four vertices.',
          do: (s, o) => s.all(o.rows[0][0].write(), o.rows[0][1].fadeIn()),
        },
        {
          say: 'An extra comma leaves an empty edge, and a string without a colon has no vertex count. Neither one is a graph.',
          do: (s, o) => s.stagger(o.rows.slice(1, 3).map((r) => () => s.all(r[0].write(), r[1].fadeIn())), 900),
        },
        {
          say: 'But a four and a colon with nothing after it is fine: four vertices and no edges.',
          do: (s, o) => s.all(o.rows[3][0].write(), o.rows[3][1].fadeIn()),
        },
        {
          say: 'So a machine for a graph problem starts by checking the format, and rejects every string that is not a valid encoding, the way a program stops on a malformed input file.',
          do: (s, o) => o.rule.fadeIn(),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'try-encoding',
      kind: 'try',
      title: 'Is it a graph?',
      say: 'Your turn. Check every rule of the scheme, one piece of the string at a time.',
      prompt: `Digraphs are encoded as in this lecture: the vertex count $n$, a colon, then distinct edges $a${tt('>')}b$ with $1 \\le a, b \\le n$, separated by commas. Which string is a valid encoding of a digraph?`,
      answer: { type: 'choice', value: TE_OK.id },
      choices: TE.map((c) => ({
        id: c.id,
        label: `$${tt(c.w)}$`,
        why: c.g.ok ? `Right: $${c.g.edges.length}$ distinct edges with both ends between $1$ and $${c.g.n}$. A self-loop is allowed: tail and head may be the same vertex.` : `Not valid: ${c.g.why}.`,
      })),
      hint: 'Look for a repeated edge, a vertex larger than the count, and an edge with more than one arrow sign.',
      solution: [
        ...TE.filter((c) => !c.g.ok).map((c) => `$${tt(c.w)}$ is not valid: ${c.g.why}.`),
        `$${tt(TE_OK.w)}$ is valid: $${TE_OK.g.n}$ vertices and the edges ${TE_OK.g.edges.map((e) => `$${edgeTex(...e)}$`).join(' and ')}, the second a self-loop.`,
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'decision-search',
      title: 'Yes-or-no questions',
      scene(s) {
        const sL = note(s, '**search:** given $G$, $s$, $t$, find a shortest path from $s$ to $t$', 60, 70, { color: C.orange, width: 840 });
        const dL = note(s, '**decision:** given $G$, $s$, $t$, $k$, is there a path from $s$ to $t$ of length at most $k$?', 60, 160, { color: C.blue, width: 840 });
        const g = s.graph({ x: 230, y: 400, directed: true, nodes: G1_POS, edges: G1_EDGES, visible: false });
        const rows = DS_ROWS.map(({ k, yes }, i) => tl(s, `s = 1,\\ t = 4,\\ k = ${k}: \\ \\text{${yes ? 'yes' : 'no'}}`, 470, 290 + 62 * i, { color: yes ? C.green : C.red }));
        const end = note(s, `first yes at $k = ${DS_D}$: the distance is $${DS_D}$`, 470, 290 + 62 * DS_ROWS.length + 20, { color: C.green, width: 440 });
        return { sL, dL, g, rows, end };
      },
      steps: [
        {
          say: 'Applications usually want an object back: given a network and two vertices, find a shortest path between them. That is a search problem.',
          do: (s, o) => o.sL.fadeIn(),
        },
        {
          say: 'A Turing machine can only accept or reject, so it answers yes or no questions: decision problems. The decision version of the search adds a bound $k${k}: is there a path of length at most $k${k}?',
          do: (s, o) => o.dL.fadeIn(),
        },
        {
          say: 'The decision version keeps the hard part. In this graph, ask about paths from $1${one} to $4${four} with $k${k} equal to one, then two, then three.',
          do: async (s, o) => {
            await o.g.build({ gap: 150 });
            await s.stagger(o.rows.map((r) => () => r.write()), 800);
          },
        },
        {
          say: 'The first yes comes at three, so the shortest path has length three. Asking the decision question a few times recovers the answer to the search.',
          do: async (s, o) => {
            await o.g.highlightEdges(DS_PATH_EDGES, 'green');
            await o.end.fadeIn();
          },
        },
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'try-decision',
      kind: 'try',
      title: 'The decision version',
      say: 'Your turn. Find the yes or no question that still carries the hard part of the search.',
      prompt: 'Search problem: given a graph $G$, color its vertices so that adjacent vertices get different colors, using as few colors as possible. Which decision problem goes with it?',
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: 'Given $G$ and a positive integer $k$: can $G$ be colored with at most $k$ colors?', why: 'Right: a yes or no question with a bound. Asking it for $k = 1, 2, 3, \\dots$ finds the fewest colors, as the first yes.' },
        { id: 'b', label: 'Given $G$: how many colors does $G$ need?', why: 'The answer is a number, not yes or no, so this is not a decision problem.' },
        { id: 'c', label: 'Given $G$: can $G$ be colored so that adjacent vertices differ?', why: 'The answer is always yes (give every vertex its own color), so it says nothing about how few colors suffice.' },
        { id: 'd', label: 'Given $G$ and a coloring of it: list the colors it uses.', why: 'That outputs a list, not yes or no, and it ignores how few colors are possible.' },
      ],
      hint: 'A decision problem has a yes or no answer; the useful one still says something about how few colors are enough.',
      solution: [
        'A decision problem must have a yes or no answer, which rules out "how many colors" and "list the colors".',
        'Without a bound the question is trivial: every graph can be colored by giving each vertex its own color.',
        'With a bound $k$ the question keeps the difficulty: "can $G$ be colored with at most $k$ colors?" Asking it for $k = 1, 2, 3, \\dots$, the first yes is the fewest colors.',
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'languages',
      title: 'A problem becomes a language',
      scene(s) {
        const sig = tc(s, `\\Sigma = \\{0, 1, \\dots, 9, ${tt(':')}, ${tt('>')}, ${tt(',')}\\}`, 480, 60, { size: 34 });
        const star = tc(s, '\\Sigma^* = \\text{all finite strings over } \\Sigma', 480, 120, { size: 34, color: C.muted });
        const lang = tc(s, 'L_{\\text{LOOP}} = \\{\\, w \\in \\Sigma^* : w \\text{ encodes a digraph with a loop} \\,\\}', 480, 210, { size: 30, color: C.purple });
        const rows = LG.map((r, i) => [
          tl(s, `${tt(r.w)} \\ ${r.v.in ? '\\in' : '\\notin'} L_{\\text{LOOP}}`, 80, 310 + 70 * i, { color: r.v.in ? C.green : C.red }),
          note(s, lgWhy(r), 520, 310 + 70 * i, { width: 390 }),
        ]);
        const rule = s.text('$w \\in L$ exactly when $w$ is a valid encoding and the answer for it is yes.', { x: 480, y: 535, size: 30, width: 840, color: C.ink, visible: false });
        return { sig, star, lang, rows, rule };
      },
      steps: [
        {
          say: 'Fix the alphabet: the ten digits, the colon, the arrow sign and the comma. $\\Sigma^*${sigma star} is the set of all finite strings over it, an infinite set, since strings can be as long as you like.',
          do: async (s, o) => {
            await o.sig.write();
            await o.star.fadeIn();
          },
        },
        {
          say: 'A language is any subset of $\\Sigma^*${sigma star}. A decision problem, together with an encoding, picks one out: the strings that encode an input whose answer is yes.',
          do: (s, o) => o.lang.write({ duration: 1400 }),
        },
        {
          say: 'So a graph with the self-loop from two to two is in the language. A valid graph without a self-loop is not, and neither is a string that encodes no graph at all.',
          do: (s, o) => s.stagger(o.rows.map((r) => () => s.all(r[0].write(), r[1].fadeIn())), 900),
        },
        {
          say: 'Solving the problem and recognizing the language are one task: a string is in the language exactly when it is a valid encoding and the answer for it is yes.',
          do: (s, o) => o.rule.fadeIn(),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'deciding',
      title: 'Deciding a language',
      scene(s) {
        const card = s.defCard({
          kind: 'definition',
          title: 'Decides',
          y: 122,
          width: 860,
          body: 'A Turing machine $M$ decides a language $L$ if it halts on every input $w$, accepting when $w \\in L$ and rejecting when $w \\notin L$.',
          visible: false,
        });
        const acc = note(s, '$M$ only **accepts** $L$ if it accepts exactly the strings of $L$; on the others it may reject or run forever.', 60, 258, { width: 840, color: C.ink });
        const m1 = note(s, 'search past blanks for a $b$: accepts, never decides', 60, 335, { width: 840, color: C.yellow });
        const m2 = note(s, 'reject at the first blank instead: decides', 60, 390, { width: 840, color: C.green });
        const dec = s.defCard({ kind: 'definition', title: 'Decidable', y: 500, width: 860, body: 'A language $L$ is decidable if some Turing machine decides it.', visible: false });
        return { card, acc, m1, m2, dec };
      },
      steps: [
        {
          say: 'A machine decides a language when it always halts with the right verdict: accept for strings in the language, reject for all the rest.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Accepting a language is weaker. The machine must accept exactly the strings in the language, but on the other strings it may run forever instead of rejecting.',
          do: (s, o) => o.acc.fadeIn(),
        },
        {
          say: 'Last time a machine searched right for a $b${b}: it accepts the strings containing a $b${b}, but runs forever on $aa${a a}. Make it reject at the first blank, and it decides the same language.',
          do: (s, o) => s.stagger([() => o.m1.fadeIn(), () => o.m2.fadeIn()], 1200),
        },
        {
          say: 'A language is decidable if some Turing machine decides it. Graphs with a self-loop form a decidable language: check the format, then scan the edges.',
          do: (s, o) => o.dec.reveal(),
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-sink',
      kind: 'blanks',
      title: 'In or out?',
      say: 'Your turn. Check the format first, then answer the question for the graph.',
      prompt: `Same encoding as before. $L_{\\text{SINK}}$ is the language of the decision problem: ${PROBS.sink.q} Place each string.`,
      lines: BS.map(({ w, v }, i) => [tt(w), { id: `s${i}`, chips: [IN_S, OUT_S], answer: v.in ? IN_S : OUT_S }]),
      solution: BS.map(({ w, v }) => `$${tt(w)}$: ${v.why}.`),
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'machines',
      title: 'Machines are strings too',
      scene(s) {
        const code = s.code(DECIDER_SRC, { lang: 'plain', x: 480, y: 105, size: 30, visible: false });
        const desc = s.text('$\\langle M \\rangle$: the whole table written as one string, like the source file of a program', { x: 480, y: 220, size: 30, width: 840, color: C.muted, visible: false });
        const sim = s.text('A machine can read $\\langle M \\rangle \\# w$ and simulate $M$ on $w$ step by step: an interpreter.', { x: 480, y: 310, size: 30, width: 840, color: C.ink, visible: false });
        const halt = tc(s, '\\text{HALT} = \\{\\, \\langle M \\rangle \\# w : M \\text{ halts on } w \\,\\}', 480, 400, { size: 36, color: C.purple });
        const trap = s.text('The simulator accepts HALT, but when $M$ runs forever, so does the simulation: it does not decide HALT.', { x: 480, y: 500, size: 30, width: 840, color: C.yellow, visible: false });
        return { code, desc, sim, halt, trap };
      },
      steps: [
        {
          say: 'A Turing machine is finite data: its states, its alphabets and its table. Write the table out line by line, and the whole machine is one string, written with angle brackets around $M${M}.',
          do: async (s, o) => {
            await o.code.fadeIn();
            await o.desc.fadeIn();
          },
        },
        {
          say: 'So a machine can take another machine as input. Given a machine description and a string, it can simulate one step after another, just as an interpreter runs a program.',
          do: (s, o) => o.sim.fadeIn(),
        },
        {
          say: 'The halting problem asks: does machine $M${M} halt on input $w${w}? As a language, it is the set of pairs where it does.',
          do: (s, o) => o.halt.write({ duration: 1400 }),
        },
        {
          say: 'The simulator accepts this language: if $M${M} halts, it notices and accepts. But if $M${M} runs forever, so does the simulation, so it never rejects. It does not decide the language.',
          do: (s, o) => o.trap.fadeIn(),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'halting',
      title: 'The halting problem is undecidable',
      scene(s) {
        const sup = s.text('Suppose a machine $H$ decides HALT.', { x: 480, y: 55, size: 32, visible: false });
        const code = s.code('D(<M>):\n    run H on <M>#<M>\n    if H accepts:  loop forever\n    if H rejects:  halt', { lang: 'plain', x: 480, y: 185, size: 30, visible: false });
        const c1 = tc(s, 'D \\text{ halts on } \\langle D \\rangle \\Rightarrow H \\text{ accepts} \\Rightarrow D \\text{ loops forever}', 480, 345, { size: 32, color: C.red });
        const c2 = tc(s, 'D \\text{ runs forever on } \\langle D \\rangle \\Rightarrow H \\text{ rejects} \\Rightarrow D \\text{ halts}', 480, 415, { size: 32, color: C.red });
        const end = s.text('So no such $H$ exists: HALT is undecidable.', { x: 480, y: 510, size: 32, color: C.green, visible: false });
        return { sup, code, c1, c2, end };
      },
      steps: [
        {
          say: 'Suppose, for contradiction, that some Turing machine $H${H} decides the halting problem: given a machine and an input, it always halts, and accepts exactly when that machine halts on that input.',
          do: (s, o) => o.sup.fadeIn(),
        },
        {
          say: 'Use $H${H} to build a contrary machine $D${D}. Given a machine description, $D${D} asks $H${H} whether that machine halts on its own description, then does the opposite: on yes it loops forever, on no it halts.',
          do: (s, o) => o.code.fadeIn(),
        },
        {
          say: 'Now run $D${D} on its own description. If it halts, $H${H} accepts, so $D${D} loops forever; if it runs forever, $H${H} rejects, so $D${D} halts.',
          do: (s, o) => s.stagger([() => o.c1.write(), () => o.c2.write()], 1400),
        },
        {
          say: 'Either way $D${D} does the opposite of what it does, which is impossible. So no such $H${H} exists: the halting problem is undecidable.',
          do: async (s, o) => {
            await s.strike(o.sup, { color: 'yellow', dim: false });
            await o.end.fadeIn();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'try-timeout',
      kind: 'try',
      title: 'Just add a time limit?',
      say: 'Your turn. This fix sounds reasonable; find the input it gets wrong.',
      prompt: `A classmate proposes a decider for HALT: on $\\langle M \\rangle \\# w$, simulate $M$ on $w$ for $${LIMIT.toLocaleString('en-US').replace(/,/g, '{,}')}$ steps; accept if $M$ has halted by then, and reject otherwise. What goes wrong?`,
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: 'Nothing: this machine decides HALT.', why: 'It does always halt, but it is not always right, and the halting argument shows no machine can be.' },
        { id: 'b', label: `A machine that halts only after more steps than the limit gets the answer no.`, why: `Right: a machine that counts to $${LATE.toLocaleString('en-US').replace(/,/g, '{,}')}$ and then halts is rejected, though it halts. Any fixed limit fails this way.` },
        { id: 'c', label: 'A Turing machine cannot simulate another machine at all.', why: 'It can: a machine description is a string, and a simulator runs it step by step like an interpreter.' },
        { id: 'd', label: 'It gives the wrong answer on machines that run forever.', why: 'Those never halt by the limit, so it rejects them, which is correct.' },
      ],
      hint: 'The proposed machine always halts. On which inputs is its verdict wrong?',
      solution: [
        'The proposed machine always halts, and it is right whenever $M$ halts within the limit or runs forever.',
        `It is wrong when $M$ halts, but late: a machine that counts to $${LATE.toLocaleString('en-US').replace(/,/g, '{,}')}$ before halting is rejected. Raising the limit only moves the problem: some machine always halts just after it.`,
        'No fix of this kind can work, because no Turing machine decides HALT.',
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-language',
      kind: 'workout',
      title: 'Which strings are in the language?',
      say: 'Grab paper. For every string, check the format before you think about the graph.',
      ...langItem(LANG_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 100; tries++) {
          const prob = rand.pick(Object.keys(PROBS));
          const strs = rand.shuffle([...[0, 1, 2].map(() => { const g = randomGraph(rand); return enc(g.n, g.edges); }), corrupted(rand)]);
          if (new Set(strs).size < 4) continue;
          const ins = strs.filter((w) => verdict(PROBS[prob], w).in).length;
          if (ins >= 1 && ins <= 2) return langItem({ prob, strs });
        }
        return langItem(LANG_FIXED);
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-halting',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the main ideas into your own words.',
      prompt: 'Explain how a decision problem about graphs, with an encoding, becomes a language; what it means for a Turing machine to decide a language rather than just accept it; and why no Turing machine decides the halting problem.',
      points: [
        'An encoding writes each input as a string over a finite alphabet; many strings are not valid encodings.',
        'The language of the problem is the set of strings that are valid encodings of an input whose answer is yes; invalid strings and no-instances are outside it.',
        'A machine decides $L$ if it halts on every input, accepting the strings in $L$ and rejecting the rest; it only accepts $L$ if it may run forever on strings outside $L$.',
        'If $H$ decided HALT, the machine $D$ that runs $H$ on $\\langle M \\rangle \\# \\langle M \\rangle$ and does the opposite would halt on $\\langle D \\rangle$ exactly when it does not: a contradiction.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Every input is encoded as a string; most strings are not valid encodings.', 85),
          recapItem(s, '• Decision problems ask yes or no; a search problem has a decision version with a bound $k$.', 180),
          recapItem(s, '• Problem + encoding = language: the valid encodings whose answer is yes.', 275),
          recapItem(s, '• $M$ decides $L$: it always halts with the right verdict. $L$ is decidable if some $M$ decides it.', 370),
          recapItem(s, '• HALT is accepted by a simulator, but no Turing machine decides it.', 470, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Every input, a number, a list or a graph, is written as a string, and once the scheme is fixed most strings are not valid encodings.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Decision problems have yes or no answers, and a search problem usually has a decision version with a bound that keeps its difficulty.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A decision problem with an encoding is a language: the valid encodings of inputs whose answer is yes.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A machine decides a language if it always halts with the right verdict, and a language is decidable if some machine decides it.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The halting problem can be accepted by simulating, but no Turing machine decides it.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
