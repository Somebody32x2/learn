/**
 * Lecture 36 · Directed graphs, paths and cycles (ldm/PLAN.md). CSE 2400 schedule: Nov 12.
 *
 * Beat design:
 *   call-graph        which function calls which: a digraph G = (V, E), E ⊆ V × V, tail and head, (p, m) ∉ E,
 *                     a recursive parser as a self-loop
 *   relation-digraph  a two-bit shift register as a relation on {00, 01, 10, 11}; x R y ⟺ (x, y) ∈ E; two loops
 *   degrees           in-degree (callers) and out-degree (callees); a self-loop counts once in each; both sums = |E|
 *   blanks-degrees    read in- and out-degrees off a drawing, |E|, and where a self-loop counts (typed and chips)
 *   walks             one-way links between five services; a walk follows arrows; length = edges; against an
 *                     arrow is no walk; open and closed
 *   trails-paths      trail: no repeated edge; path: open, no repeated vertex; a walk that reuses an arrow
 *   circuits-cycles   circuit = closed trail; cycle repeats only its start; two opposite arrows and a self-loop
 *                     are cycles in a digraph (the trap); the 2 × 2 table
 *   try-classify      which words fit a closed walk through a self-loop (multi)
 *   walks-length      all walks of length 3 from c, grown one arrow at a time; two return to c
 *   wo-walks          count the walks of length k from u to v in an edge list (generate)
 *   explain-digraph   why in- and out-degrees both add up to |E|; circuit vs cycle
 *   recap             the ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- digraph helpers (pure)

function expect(cond, msg) {
  if (!cond) throw new Error(`digraphs: ${msg}`);
}
const hasArc = (E, u, v) => E.some(([a, b]) => a === u && b === v);
const inDeg = (E, v) => E.filter(([, b]) => b === v).length;
const outDeg = (E, v) => E.filter(([a]) => a === v).length;
const arcsOf = (seq) => seq.slice(1).map((v, i) => [seq[i], v]);
const isWalk = (E, seq) => arcsOf(seq).every(([u, v]) => hasArc(E, u, v));
const isClosed = (seq) => seq[0] === seq.at(-1);
const distinct = (xs) => new Set(xs.map(String)).size === xs.length;
const isTrail = (E, seq) => isWalk(E, seq) && distinct(arcsOf(seq).map(([u, v]) => `${u}|${v}`));
const isPath = (E, seq) => isWalk(E, seq) && !isClosed(seq) && distinct(seq);
const isCircuit = (E, seq) => isTrail(E, seq) && isClosed(seq) && seq.length > 1;
const isCycle = (E, seq) => isCircuit(E, seq) && distinct(seq.slice(1));
/** All walks of length k that start at u, in the order of the edge list. */
const walksFrom = (E, u, k) => {
  let layer = [[u]];
  for (let i = 0; i < k; i++) layer = layer.flatMap((w) => E.filter(([a]) => a === w.at(-1)).map(([, b]) => [...w, b]));
  return layer;
};
const angle = (seq) => `\\langle ${seq.join(', ')} \\rangle`;
const texArc = ([u, v]) => `(${u}, ${v})`;
const texSet = (xs) => `\\{${xs.join(', ')}\\}`;

// call graph: call-graph, degrees
const CALL_V = ['m', 'p', 'k', 'g', 'l'];
const CALL_WORD = { m: 'main', p: 'parse', k: 'check', g: 'codegen', l: 'log' };
const CALL_E = [['m', 'p'], ['m', 'k'], ['m', 'g'], ['p', 'p'], ['p', 'l'], ['k', 'l'], ['g', 'l']];
const CALL_POS = { m: [-200, 0], p: [0, -140], k: [0, 0], g: [0, 140], l: [200, 0] };
const CALL_X = 270;
const CALL_Y = 315;
const CALL_IN = Object.fromEntries(CALL_V.map((v) => [v, inDeg(CALL_E, v)]));
const CALL_OUT = Object.fromEntries(CALL_V.map((v) => [v, outDeg(CALL_E, v)]));
const CALL_SUM_IN = CALL_V.reduce((t, v) => t + CALL_IN[v], 0);
const CALL_SUM_OUT = CALL_V.reduce((t, v) => t + CALL_OUT[v], 0);
expect(CALL_IN.l === 3 && CALL_OUT.m === 3, 'log has 3 callers, main 3 callees');
expect(CALL_IN.p === 2 && CALL_OUT.p === 2, 'parse: in 2, out 2');
expect(CALL_IN.m === 0 && CALL_OUT.l === 0, 'main has no callers, log no callees');
expect(CALL_SUM_IN === CALL_E.length && CALL_SUM_OUT === CALL_E.length && CALL_E.length === 7, 'both sums are |E| = 7');
expect(!hasArc(CALL_E, 'p', 'm'), '(p, m) is not an edge');
const CALL_TABLE = `\\begin{array}{c|cc} v & \\deg^-(v) & \\deg^+(v) \\\\ \\hline ${CALL_V.map((v) => `${v} & ${CALL_IN[v]} & ${CALL_OUT[v]}`).join(' \\\\ ')} \\end{array}`;

// relation-digraph: a two-bit shift register; x R y when the last bit of x is the first bit of y
const DB_V = ['00', '01', '10', '11'];
const DB_E = DB_V.flatMap((x) => DB_V.filter((y) => x[1] === y[0]).map((y) => [x, y]));
const DB_LOOPS = DB_E.filter(([x, y]) => x === y);
const DB_POS = { '00': [-150, 0], '01': [0, -140], '10': [0, 140], '11': [150, 0] };
const DB_LOOPDIR = { '00': 'left', '11': 'right' };
const DB_EDGES = DB_E.map(([x, y]) => (x === y ? [x, y, null, { loop: DB_LOOPDIR[x] }] : [x, y]));
const DB_E_TEX = `\\begin{aligned} E = \\{ & ${DB_E.reduce((rows, e, i) => (i % 2 ? rows.with(-1, [...rows.at(-1), e]) : [...rows, [e]]), []).map((r) => r.map(texArc).join(', ')).join(', \\\\ & ')} \\} \\end{aligned}`;
expect(DB_E.length === 8 && DB_LOOPS.length === 2, 'eight pairs, two loops');
expect(DB_V.every((v) => inDeg(DB_E, v) === 2 && outDeg(DB_E, v) === 2), 'every state: two in, two out');
expect(hasArc(DB_E, '01', '10') && hasArc(DB_E, '01', '11'), '01 moves to 10 or 11');

// blanks-degrees: a fresh drawing
const BD_POS = { q: [-250, -100], r: [0, -170], s: [250, -100], t: [0, 100], u: [250, 170] };
const BD_E = [['q', 'r'], ['r', 'q'], ['r', 's'], ['s', 's'], ['s', 't'], ['t', 'q'], ['q', 't'], ['u', 't']];
const BD_EDGES = BD_E.map(([a, b]) => (a === b ? [a, b, null, { loop: 'right' }] : [a, b]));
const BD_ASK = ['s', 't', 'u'];
const BD_CHIPS = ['\\text{only } \\deg^-(s)', '\\text{only } \\deg^+(s)', '\\text{both}'];

// the service network: walks, trails-paths, circuits-cycles, try-classify, walks-length
const SVC_V = ['a', 'b', 'c', 'd', 'e'];
const SVC_E = [['a', 'b'], ['b', 'c'], ['c', 'a'], ['c', 'd'], ['d', 'e'], ['e', 'd'], ['e', 'c'], ['e', 'e']];
const SVC_POS = { a: [-170, -115], b: [-170, 115], c: [0, 0], d: [170, -115], e: [170, 115] };
const SVC_EDGES = SVC_E.map(([a, b]) => (a === b ? [a, b, null, { loop: 'down' }] : [a, b]));
const SVC_X = 270;
const SVC_Y = 265;

const W1 = ['a', 'b', 'c', 'd'];
const NOT_W = ['a', 'c', 'd'];
const CLOSED_W = ['c', 'd', 'e', 'c'];
expect(isWalk(SVC_E, W1) && !isClosed(W1) && W1.length - 1 === 3, 'W1 is an open walk of length 3');
expect(!isWalk(SVC_E, NOT_W) && hasArc(SVC_E, 'c', 'a') && !hasArc(SVC_E, 'a', 'c'), 'a to c runs against the arrow');
expect(isWalk(SVC_E, CLOSED_W) && isClosed(CLOSED_W), 'closed walk');

const TR = ['b', 'c', 'd', 'e', 'c', 'a'];
const PATH = ['b', 'c', 'd', 'e'];
const NOT_TR = ['a', 'b', 'c', 'a', 'b'];
expect(isTrail(SVC_E, TR) && !isPath(SVC_E, TR) && TR.length - 1 === 5, 'TR: trail of five edges, not a path');
expect(isPath(SVC_E, PATH), 'PATH is a path');
expect(isWalk(SVC_E, NOT_TR) && !isTrail(SVC_E, NOT_TR), 'NOT_TR: walk, not trail');

const CYC = ['c', 'a', 'b', 'c'];
const CIRC = ['c', 'a', 'b', 'c', 'd', 'e', 'c'];
const TWO = ['d', 'e', 'd'];
const ONE = ['e', 'e'];
expect(isCycle(SVC_E, CYC), 'CYC is a cycle');
expect(isCircuit(SVC_E, CIRC) && !isCycle(SVC_E, CIRC) && CIRC.length - 1 === 6, 'CIRC: circuit of six edges, not a cycle');
expect(isCycle(SVC_E, TWO) && isCycle(SVC_E, ONE), 'two opposite arrows and a self-loop are cycles');

// try-classify
const TRY_W = ['d', 'e', 'e', 'c', 'd'];
const TRY_TESTS = { a: isTrail, b: isPath, c: isCircuit, d: isCycle };
const TRY_ANSWER = Object.keys(TRY_TESTS).filter((id) => TRY_TESTS[id](SVC_E, TRY_W));
expect(isWalk(SVC_E, TRY_W) && TRY_ANSWER.join() === 'a,c', 'TRY_W is a trail and a circuit only');
const TRY_POS = { a: [-260, -150], b: [-260, 150], c: [0, 0], d: [260, -150], e: [260, 150] };
const TRY_EDGES = SVC_E.map(([a, b]) => (a === b ? [a, b, null, { loop: 'right' }] : [a, b]));

// walks-length
const WL_FROM = 'c';
const WL_K = 3;
const WL_LAYERS = Array.from({ length: WL_K }, (_, i) => walksFrom(SVC_E, WL_FROM, i + 1));
const WL_BACK = WL_LAYERS[WL_K - 1].filter((w) => w.at(-1) === WL_FROM);
expect(WL_LAYERS.map((l) => l.length).join() === '2,2,4' && WL_BACK.length === 2, 'walks from c: 2, 2, 4; two return');
const WL_TEX = WL_LAYERS.map((layer, i) => {
  const parts = layer.map((w, j) => `\\part{w${j}}{${angle(w)}}`);
  const rows = parts.length > 2 ? `${parts.slice(0, 2).join(', ')}, \\\\ & ${parts.slice(2).join(', ')}` : parts.join(', ');
  return `\\begin{aligned} ${i + 1}: \\ & ${rows} \\end{aligned}`;
});

// wo-walks
const LETTERS = ['a', 'b', 'c', 'd', 'e'];
function walkItem({ V, E, u, v, k }) {
  const all = walksFrom(E, u, k);
  const hits = all.filter((w) => w.at(-1) === v);
  const layers = [];
  let count = Object.fromEntries(V.map((x) => [x, x === u ? 1 : 0]));
  for (let i = 1; i <= k; i++) {
    const next = Object.fromEntries(V.map((x) => [x, E.filter(([, b]) => b === x).reduce((t, [a]) => t + count[a], 0)]));
    layers.push(next);
    count = next;
  }
  const n = hits.length;
  return {
    prompt: `A directed graph has vertices $${V.join(', ')}$ and edges $$${E.map(texArc).join(', ')}.$$ How many walks of length $${k}$ go from $${u}$ to $${v}$?`,
    answer: { type: 'number', value: String(n) },
    hints: [
      `A walk of length $${k}$ uses $${k}$ edges, each leaving the vertex the last one entered. Start at $${u}$ and extend one edge at a time.`,
      `To count without listing: the number of walks of length $i + 1$ from $${u}$ to $x$ is the sum, over every edge $(y, x)$, of the number of walks of length $i$ from $${u}$ to $y$.`,
    ],
    solution: [
      `Count the walks from $${u}$ one length at a time (each entry adds up the entries of the tails of the arrows into that vertex):`,
      layers.map((L, i) => `- length $${i + 1}$: ${V.map((x) => `$${x}$: ${L[x]}`).join(', ')}`).join('\n'),
      n
        ? `So there are $${n}$ walks of length $${k}$ from $${u}$ to $${v}$: ${hits.map((w) => `$${angle(w)}$`).join(', ')}.`
        : `So there are no walks of length $${k}$ from $${u}$ to $${v}$.`,
    ],
  };
}
const WALK_FIXED = { V: ['a', 'b', 'c', 'd'], E: [['a', 'b'], ['a', 'c'], ['b', 'c'], ['b', 'd'], ['c', 'a'], ['c', 'd'], ['d', 'b'], ['d', 'd']], u: 'a', v: 'd', k: 3 };
expect(walksFrom(WALK_FIXED.E, 'a', 3).filter((w) => w.at(-1) === 'd').length > 1, 'fixed workout has several walks');

// ---------------------------------------------------------------- scene helpers

const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', width: 380, visible: false, ...o });
const show = (m) => m.fadeIn({ shift: [0, 0] });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

const CALL_EDGES = CALL_E.map(([a, b]) => (a === b ? [a, b, null, { loop: 'up' }] : [a, b]));
const callGraph = (s, visible = true) => s.graph({ x: CALL_X, y: CALL_Y, nodes: CALL_POS, edges: CALL_EDGES, directed: true, visible });
const svcGraph = (s, visible = true) => s.graph({ x: SVC_X, y: SVC_Y, nodes: SVC_POS, edges: SVC_EDGES, directed: true, visible });
const RX = 545; // left edge of the text column beside a graph

// ---------------------------------------------------------------- lecture

export default {
  id: 'digraphs',
  title: 'Directed graphs, paths and cycles',
  goals: [
    'See a relation on a set as a directed graph, and name the tail, head and self-loops of its edges',
    'Find in-degrees and out-degrees, and use that each kind adds up to the number of edges',
    'Decide whether a vertex sequence is a walk, and whether it is open or closed, a trail, a path, a circuit or a cycle',
    'List and count the walks of a given length between two vertices',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'call-graph',
      title: 'Who calls whom',
      scene(s) {
        const g = callGraph(s, false);
        const legend = note(s, CALL_V.map((v) => `$${v}$ ${CALL_WORD[v]}`).join(', '), RX, 95, { color: C.muted });
        const G = tl(s, 'G = (V, E)', RX, 200);
        const sub = tl(s, 'E \\subseteq V \\times V', RX, 255);
        const th = tl(s, '(m, p): \\ \\text{tail } m, \\ \\text{head } p', RX, 335, { size: 32, color: C.blue });
        const no = tl(s, '(p, m) \\notin E', RX, 390, { size: 32, color: C.red });
        const loop = tl(s, '(p, p): \\ \\text{a self-loop}', RX, 470, { size: 32, color: C.orange });
        return { g, legend, G, sub, th, no, loop };
      },
      steps: [
        {
          say: 'A compiler has five functions. Draw an arrow from one function to another whenever the first one calls the second.',
          do: async (s, o) => {
            await show(o.legend);
            await o.g.build({ gap: 80, edgeGap: 110 });
          },
        },
        {
          say: 'That picture is a directed graph, or digraph, $G = (V, E)${G, made of V and E}. Its edges are ordered pairs of vertices, so $E${E} is a subset of $V \\times V${V cross V}.',
          do: async (s, o) => {
            await o.G.write();
            await o.sub.write();
          },
        },
        {
          say: 'The edge $(m, p)${m p} is drawn from $m${m} to $p${p}: $m${m} is its tail and $p${p} is its head. Order matters, and $(p, m)${p m} is not an edge, because parse never calls main.',
          do: async (s, o) => {
            await s.all(o.g.highlightEdges([['m', 'p']], 'blue'), o.g.highlightNodes('m', 'blue'), o.g.highlightNodes('p', 'teal'), o.th.write());
            await o.no.write();
          },
        },
        {
          say: 'The parser is recursive, so it calls itself. An edge whose tail and head are the same vertex, like $(p, p)${p p}, is a self-loop.',
          do: async (s, o) => {
            await o.g.clear();
            await s.all(o.g.highlightEdges([['p', 'p']], 'orange'), o.g.highlightNodes('p', 'orange'), o.loop.write());
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'relation-digraph',
      title: 'A relation is a digraph',
      scene(s) {
        const V = tl(s, `V = ${texSet(DB_V)}`, 60, 85, { size: 32 });
        const rule = note(s, 'Each tick: shift one place left, then append a new bit.', 60, 160, { color: C.ink });
        const E = tl(s, DB_E_TEX, 60, 320, { size: 30 });
        const iff = tl(s, 'x \\mathrel{R} y \\iff (x, y) \\in E', 60, 455, { size: 32, color: C.green });
        const loops = note(s, `Loops: $${DB_LOOPS.map(texArc).join('$ and $')}$`, 60, 520, { color: C.orange });
        const g = s.graph({ x: 700, y: 300, nodes: DB_POS, edges: DB_EDGES, directed: true, nodeR: 30, size: 30, visible: false });
        return { V, rule, E, iff, loops, g };
      },
      steps: [
        {
          say: 'A two-bit shift register holds one of four states. On each tick it shifts one place left and appends a new bit, so from $01${zero one} it can move to $10${one zero} or $11${one one}.',
          do: async (s, o) => {
            await o.V.write();
            await show(o.rule);
          },
        },
        {
          say: 'Moves form a relation $R${R} on the set of states: $x \\mathrel{R} y${x R y} when the register can go from $x${x} to $y${y} in one tick. There are eight such pairs.',
          do: (s, o) => o.E.write({ duration: 1800 }),
        },
        {
          say: 'Draw a vertex per state and an arrow per pair. A relation on a set and a digraph on that set are the same thing: $x \\mathrel{R} y${x R y} exactly when $(x, y)${x y} is an edge.',
          do: async (s, o) => {
            await o.g.build({ gap: 70, edgeGap: 90 });
            await o.iff.write();
          },
        },
        {
          say: 'Appending a zero to $00${zero zero} gives $00${zero zero} again, so the pair $(00, 00)${zero zero, zero zero} is a self-loop, and so is the loop at $11${one one}.',
          do: async (s, o) => {
            await s.all(o.g.highlightEdges(DB_LOOPS, 'orange'), o.g.highlightNodes(DB_LOOPS.map(([x]) => x), 'orange'));
            await show(o.loops);
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'degrees',
      title: 'In-degree and out-degree',
      scene(s) {
        const g = callGraph(s);
        const inDef = note(s, '**In-degree**: arrows into a vertex, here its callers.', RX, 85, { color: C.ink });
        const inL = tl(s, `\\deg^-(l) = ${CALL_IN.l}`, RX, 160, { color: C.blue });
        const outDef = note(s, '**Out-degree**: arrows out, the functions it calls.', RX, 245, { color: C.ink });
        const outL = tl(s, `\\deg^+(m) = ${CALL_OUT.m}`, RX, 320, { color: C.orange });
        const loopL = tl(s, `\\deg^-(p) = \\deg^+(p) = ${CALL_IN.p}`, RX, 410, { size: 30, color: C.teal });
        const table = tl(s, CALL_TABLE, RX - 42, 200, { size: 32 });
        const sum = tl(s, `\\begin{aligned} \\textstyle\\sum \\deg^-(v) &= \\textstyle\\sum \\deg^+(v) \\\\ &= |E| = ${CALL_E.length} \\end{aligned}`, RX, 420, { size: 30 });
        const why = note(s, 'Each edge has one tail and one head.', RX, 525, { color: C.ink });
        return { g, inDef, inL, outDef, outL, loopL, table, sum, why };
      },
      steps: [
        {
          say: 'The in-degree of a vertex counts the arrows that point into it. Three functions call log, so $\\deg^-(l) = 3${the in-degree of l is three}.',
          do: async (s, o) => {
            await show(o.inDef);
            await s.all(o.g.highlightEdges(CALL_E.filter(([, b]) => b === 'l'), 'blue'), o.g.highlightNodes('l', 'blue'), o.inL.write());
          },
        },
        {
          say: 'The out-degree counts the arrows that leave it. Main calls three functions, so $\\deg^+(m) = 3${the out-degree of m is three}.',
          do: async (s, o) => {
            await o.g.clear();
            await show(o.outDef);
            await s.all(o.g.highlightEdges(CALL_E.filter(([a]) => a === 'm'), 'orange'), o.g.highlightNodes('m', 'orange'), o.outL.write());
          },
        },
        {
          say: 'A self-loop leaves its vertex and enters it again, so it counts once in each degree. Parse is called by main and by itself, and it calls itself and log: two and two.',
          do: async (s, o) => {
            await o.g.clear();
            await s.all(o.g.highlightEdges(CALL_E.filter(([a, b]) => a === 'p' || b === 'p'), 'teal'), o.g.highlightNodes('p', 'teal'), o.loopL.write());
          },
        },
        {
          say: 'Collect every degree in a table. Each edge has exactly one tail and one head, so the in-degrees and the out-degrees each add up to the number of edges, seven.',
          do: async (s, o) => {
            await s.all(o.g.clear(), o.inDef.fadeOut(), o.inL.fadeOut(), o.outDef.fadeOut(), o.outL.fadeOut(), o.loopL.fadeOut());
            await o.table.fadeIn({ shift: [0, 0] });
            await o.sum.write();
            await show(o.why);
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-degrees',
      kind: 'blanks',
      title: 'Read the degrees',
      say: 'Your turn. Count arrowheads for the in-degree and arrow tails for the out-degree.',
      prompt: 'Type the in-degree and out-degree of $s$, $t$ and $u$, then the number of edges. Last, say where the self-loop at $s$ counts.',
      figure(s) {
        s.graph({ x: 480, y: 310, nodes: BD_POS, edges: BD_EDGES, directed: true, nodeR: 46, size: 54 });
      },
      lines: [
        ...BD_ASK.map((v) => [
          `\\deg^-(${v}) = `,
          { id: `in${v}`, answer: { type: 'number', value: String(inDeg(BD_E, v)) } },
          `\\qquad \\deg^+(${v}) = `,
          { id: `out${v}`, answer: { type: 'number', value: String(outDeg(BD_E, v)) } },
        ]),
        ['|E| = ', { id: 'edges', answer: { type: 'number', value: String(BD_E.length) } }],
        ['\\text{The loop at } s \\text{ counts in}', { id: 'loop', chips: BD_CHIPS, answer: BD_CHIPS[2] }],
      ],
      solution: [
        `Arrows in: ${BD_ASK.map((v) => `$${v}$ from $${BD_E.filter(([, b]) => b === v).map(([a]) => a).join(', ') || '\\text{nothing}'}$`).join('; ')}. Arrows out: ${BD_ASK.map((v) => `$${v}$ to $${BD_E.filter(([a]) => a === v).map(([, b]) => b).join(', ')}$`).join('; ')}.`,
        `So ${BD_ASK.map((v) => `$\\deg^-(${v}) = ${inDeg(BD_E, v)}$, $\\deg^+(${v}) = ${outDeg(BD_E, v)}$`).join('; ')}.`,
        `The edges are ${BD_E.map((e) => `$${texArc(e)}$`).join(', ')}: $|E| = ${BD_E.length}$. The self-loop $(s, s)$ leaves $s$ and enters it, so it adds $1$ to both degrees of $s$.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'walks',
      title: 'Walks',
      scene(s) {
        const g = svcGraph(s, false);
        const intro = note(s, 'One-way links between five services; $e$ can retry, sending to itself.', RX, 90, { color: C.ink });
        const w = tl(s, angle(W1), RX, 90, { size: 32, color: C.blue });
        const def = note(s, 'Each step follows an arrow: $(v_{i-1}, v_i) \\in E$.', RX, 160);
        const len = tl(s, `\\text{length} = ${W1.length - 1} \\text{ edges}`, RX, 240, { size: 32, color: C.blue });
        const bad = tl(s, angle(NOT_W), RX, 315, { size: 32, color: C.red });
        const badWhy = note(s, '$(a, c) \\notin E$: the arrow runs from $c$ to $a$.', RX, 390);
        const closed = tl(s, `${angle(CLOSED_W)} \\ \\text{closed}`, RX, 465, { size: 32, color: C.green });
        const open = tl(s, `${angle(W1)} \\ \\text{open}`, RX, 525, { size: 32, color: C.blue });
        return { g, intro, w, def, len, bad, badWhy, closed, open };
      },
      steps: [
        {
          say: 'Five services pass requests along one-way links, and $e${e} can retry by sending a request to itself. A request hops from service to service, always along an arrow.',
          do: async (s, o) => {
            await show(o.intro);
            await o.g.build({ gap: 70, edgeGap: 90 });
          },
        },
        {
          say: 'Its route is a walk: a list of vertices in which each one has an arrow to the next. The walk $\\langle a, b, c, d \\rangle${a, b, c, d} lists four vertices and uses three edges, so its length is three.',
          do: async (s, o) => {
            await o.intro.fadeOut();
            await s.all(o.w.write(), show(o.def));
            await o.g.walk(W1, { color: 'blue' });
            await o.len.write();
          },
        },
        {
          say: 'A walk may never go against an arrow. $\\langle a, c, d \\rangle${a, c, d} is not a walk: the edge between $a${a} and $c${c} points from $c${c} to $a${a}.',
          do: async (s, o) => {
            await o.g.clear();
            await s.all(o.bad.write(), o.g.highlightEdges([['c', 'a']], 'red'), o.g.highlightNodes(['a', 'c'], 'red'));
            await s.all(show(o.badWhy), s.strike(o.bad));
          },
        },
        {
          say: 'A walk is closed when it ends where it started, like $\\langle c, d, e, c \\rangle${c, d, e, c}, and open otherwise.',
          do: async (s, o) => {
            await o.g.clear();
            await o.closed.write();
            await o.g.walk(CLOSED_W, { color: 'green' });
            await o.open.write();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'trails-paths',
      title: 'Trails and paths',
      scene(s) {
        const g = svcGraph(s);
        const t = tl(s, '\\langle b, \\part{c1}{c}, d, e, \\part{c2}{c}, a \\rangle', RX, 85, { size: 32, color: C.blue });
        const tNote = note(s, `${TR.length - 1} different edges: a **trail**.`, RX, 145, { color: C.ink });
        const tNo = note(s, '$c$ appears twice: not a path.', RX, 195, { color: C.red });
        const p = tl(s, angle(PATH), RX, 270, { size: 32, color: C.green });
        const pNote = note(s, 'Open, no repeated vertex: a **path**.', RX, 340, { color: C.ink });
        const w = tl(s, '\\langle \\part{a1}{a, b}, c, \\part{a2}{a, b} \\rangle', RX, 410, { size: 32, color: C.red });
        const wNote = note(s, 'Uses $(a, b)$ twice: a walk, not a trail.', RX, 485, { color: C.ink });
        const chain = tc(s, '\\text{path} \\Rightarrow \\text{trail} \\Rightarrow \\text{walk}', 270, 545, { size: 32, color: C.purple });
        return { g, t, tNote, tNo, p, pNote, w, wNote, chain };
      },
      steps: [
        {
          say: 'A trail is a walk that never uses the same edge twice. $\\langle b, c, d, e, c, a \\rangle${b, c, d, e, c, a} uses five different edges, so it is a trail.',
          do: async (s, o) => {
            await o.t.write();
            await o.g.walk(TR, { color: 'blue', gap: 100 });
            await show(o.tNote);
          },
        },
        {
          say: 'It passes through $c${c} twice, though. A path is an open walk that never repeats a vertex, like $\\langle b, c, d, e \\rangle${b, c, d, e}.',
          do: async (s, o) => {
            await s.all(s.ring([o.t, 'c1'], { color: 'red' }), s.ring([o.t, 'c2'], { color: 'red' }), show(o.tNo));
            await o.g.clear();
            await o.p.write();
            await s.all(o.g.walk(PATH, { color: 'green' }), show(o.pNote));
          },
        },
        {
          say: 'Now $\\langle a, b, c, a, b \\rangle${a, b, c, a, b} goes around the triangle and takes the arrow from $a${a} to $b${b} a second time. It is a walk, but not a trail.',
          do: async (s, o) => {
            await o.g.clear();
            await o.w.write();
            await s.all(o.g.highlightEdges([['b', 'c'], ['c', 'a']], 'yellow'), o.g.highlightEdges([['a', 'b']], 'red'));
            await s.all(s.ring([o.w, 'a1'], { color: 'red' }), s.ring([o.w, 'a2'], { color: 'red' }), show(o.wNote));
          },
        },
        {
          say: 'A repeated edge always repeats a vertex, its tail. So a path never repeats an edge: every path is a trail, and every trail is a walk.',
          do: (s, o) => o.chain.write(),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'circuits-cycles',
      title: 'Circuits and cycles',
      scene(s) {
        const g = svcGraph(s);
        const defs = note(s, 'A **circuit** is a closed trail. A **cycle** is a circuit that repeats only its first vertex, at the end.', RX, 110, { color: C.ink });
        const cyc = tl(s, angle(CYC), RX, 215, { size: 32, color: C.green });
        const circ = tl(s, '\\langle c, a, b, \\part{mid}{c}, d, e, c \\rangle', RX, 290, { size: 32, color: C.blue });
        const circNote = note(s, 'A circuit, not a cycle.', RX, 355);
        const two = tl(s, `${angle(TWO)}, \\ ${angle(ONE)}`, RX, 430, { size: 32, color: C.orange });
        const twoNote = note(s, 'Cycles of length 2 and 1.', RX, 500, { color: C.orange });
        const table = tc(
          s,
          '\\begin{array}{l|cc} & \\text{open} & \\text{closed} \\\\ \\hline \\text{no repeated edge} & \\text{trail} & \\text{circuit} \\\\ \\text{no repeated vertex} & \\text{path} & \\text{cycle} \\end{array}',
          480,
          290,
          { size: 40 },
        );
        return { g, defs, cyc, circ, circNote, two, twoNote, table };
      },
      steps: [
        {
          say: 'A circuit is a closed trail. A cycle is a circuit of length at least one that repeats no vertex, except that it ends where it began, like $\\langle c, a, b, c \\rangle${c, a, b, c}.',
          do: async (s, o) => {
            await show(o.defs);
            await o.cyc.write();
            await o.g.walk(CYC, { color: 'green' });
          },
        },
        {
          say: 'Go once around each triangle: $\\langle c, a, b, c, d, e, c \\rangle${c, a, b, c, d, e, c}. Six different edges, closed, so it is a circuit. But it passes through $c${c} in the middle, so it is not a cycle.',
          do: async (s, o) => {
            await o.g.clear();
            await o.circ.write();
            await o.g.walk(CIRC, { color: 'blue', gap: 100 });
            await s.all(s.ring([o.circ, 'mid'], { color: 'red' }), show(o.circNote));
          },
        },
        {
          say: 'Here is the trap. $\\langle d, e, d \\rangle${d, e, d} looks like going out and back, but $(d, e)${d e} and $(e, d)${e d} are two different arrows, so it is a cycle of length two. The self-loop $\\langle e, e \\rangle${e, e} is a cycle of length one.',
          do: async (s, o) => {
            await o.g.clear();
            await o.two.write();
            await o.g.walk(TWO, { color: 'orange' });
            await s.all(o.g.highlightEdges([['e', 'e']], 'orange'), show(o.twoNote));
          },
        },
        {
          say: 'Side by side: forbid repeated edges and you get trails and circuits; forbid repeated vertices and you get paths and cycles.',
          do: async (s, o) => {
            await s.all(o.g.fadeOut(), o.defs.fadeOut(), o.cyc.fadeOut(), o.circ.fadeOut(), o.circNote.fadeOut(), o.two.fadeOut(), o.twoNote.fadeOut());
            await o.table.fadeIn({ shift: [0, 0] });
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'try-classify',
      kind: 'try',
      title: 'Name the walk',
      say: 'Your turn. Check the edges first, then the vertices, then whether it closes up.',
      prompt: `In the service network, consider the walk $${angle(TRY_W)}$. Which words describe it? Select all that apply.`,
      figure(s) {
        s.graph({ x: 480, y: 300, nodes: TRY_POS, edges: TRY_EDGES, directed: true, nodeR: 46, size: 54 });
      },
      answer: { type: 'multi', value: TRY_ANSWER },
      choices: [
        { id: 'a', label: 'trail', why: `Yes: the four edges $${arcsOf(TRY_W).map(texArc).join(', ')}$ are all different.` },
        { id: 'b', label: 'path', why: 'A path is open, and this walk ends where it starts. It also visits $e$ twice.' },
        { id: 'c', label: 'circuit', why: 'Yes: it is a trail, and it is closed.' },
        { id: 'd', label: 'cycle', why: 'The self-loop makes it visit $e$ twice in the middle, so it repeats a vertex other than the start: not a cycle.' },
      ],
      hint: 'A self-loop is an edge, but taking it lists its vertex twice in a row.',
      solution: [
        `Every step follows an arrow: $${arcsOf(TRY_W).map(texArc).join(', ')}$. These four edges are all different, so the walk is a trail.`,
        'It starts and ends at $d$, so it is closed: a circuit, and not a path.',
        'It is not a cycle: $e$ appears twice before the end, once on each side of the self-loop. Dropping the loop leaves the cycle $\\langle d, e, c, d \\rangle$.',
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'walks-length',
      title: 'Walks of a given length',
      scene(s) {
        const g = svcGraph(s);
        const q = note(s, `Walks of length $${WL_K}$ from $${WL_FROM}$:`, RX, 75, { color: C.ink });
        const rows = WL_TEX.map((t, i) => tl(s, t, RX, [145, 215, 320][i], { size: 30 }));
        const back = note(s, `${WL_BACK.length} of them end at $${WL_FROM}$.`, RX, 430, { color: C.green });
        const rule = note(s, 'Grow every walk by one arrow at a time.', RX, 500, { color: C.ink });
        return { g, q, rows, back, rule };
      },
      steps: [
        {
          say: 'How many walks of length three go from $c${c} back to $c${c}? Grow them one arrow at a time. Two arrows leave $c${c}, so there are two walks of length one.',
          do: async (s, o) => {
            await show(o.q);
            await s.all(o.rows[0].write(), o.g.highlightNodes(WL_FROM, 'blue'), o.g.highlightEdges(SVC_E.filter(([a]) => a === WL_FROM), 'blue'));
          },
        },
        {
          say: 'Each of them can go on in only one way: $a${a} leads to $b${b}, and $d${d} leads to $e${e}. Still two walks, now of length two.',
          do: async (s, o) => {
            await o.g.clear();
            await s.all(o.rows[1].write(), o.g.highlightEdges([['a', 'b'], ['d', 'e']], 'teal'));
          },
        },
        {
          say: 'From $b${b} the only arrow goes to $c${c}, but $e${e} has three arrows out: to $c${c}, to $d${d}, and back to itself. That makes four walks of length three.',
          do: async (s, o) => {
            await o.g.clear();
            await s.all(o.rows[2].write(), o.g.highlightEdges(SVC_E.filter(([a]) => a === 'b' || a === 'e'), 'orange'));
          },
        },
        {
          say: 'Two of them end at $c${c}, so there are two walks of length three from $c${c} to $c${c}, and both are cycles. Growing walks one arrow at a time like this counts walks of any length.',
          do: async (s, o) => {
            await o.g.clear();
            const idx = WL_LAYERS[WL_K - 1].map((w, j) => (w.at(-1) === WL_FROM ? j : -1)).filter((j) => j >= 0);
            await s.all(...idx.map((j) => s.ring([o.rows[WL_K - 1], `w${j}`], { color: 'green' })), show(o.back));
            await o.g.walk(WL_BACK[0], { color: 'green', gap: 60 });
            await o.g.walk(WL_BACK[1], { color: 'green', gap: 60 });
            await show(o.rule);
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-walks',
      kind: 'workout',
      title: 'Count the walks',
      say: 'Grab paper. Sketch the graph, then grow the walks one edge at a time.',
      ...walkItem(WALK_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 300; tries++) {
          const n = rand.pick([4, 5]);
          const V = LETTERS.slice(0, n);
          const E = V.flatMap((a) => V.filter((b) => rand.int(0, 99) < (a === b ? 20 : 40)).map((b) => [a, b]));
          const u = rand.pick(V);
          const v = rand.pick(V);
          const k = rand.pick([2, 3]);
          const n2 = walksFrom(E, u, k).filter((w) => w.at(-1) === v).length;
          if (E.length >= n + 2 && E.length <= 2 * n + 1 && n2 >= 1 && n2 <= 5) return walkItem({ V, E, u, v, k });
        }
        return walkItem(WALK_FIXED);
      },
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-digraph',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the two key ideas into your own words.',
      prompt: 'Explain why, in every directed graph, the in-degrees add up to the same number as the out-degrees. Then explain the difference between a circuit and a cycle, with an example of a circuit that is not a cycle.',
      points: [
        'Every edge $(u, v)$ has exactly one tail $u$ and one head $v$: it adds $1$ to $\\deg^+(u)$ and $1$ to $\\deg^-(v)$, even when $u = v$.',
        'So each sum counts every edge exactly once, and both equal $|E|$.',
        'A circuit is a closed walk that repeats no edge. A cycle is a circuit of length at least $1$ that also repeats no vertex, apart from the start appearing again at the end.',
        'Two cycles through a shared vertex, walked one after the other, give a circuit that is not a cycle: the shared vertex appears in the middle.',
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• A digraph $G = (V, E)$ has edges $(u, v) \\in V \\times V$ from tail $u$ to head $v$: it is a relation on $V$.', 85),
          recapItem(s, '• $\\deg^-(v)$ counts arrows in, $\\deg^+(v)$ arrows out; each kind adds up to $|E|$.', 190),
          recapItem(s, '• Walks follow arrows; trails and circuits repeat no edge, paths and cycles no vertex.', 290),
          recapItem(s, '• Count walks of length $k$ by growing them one arrow at a time.', 385),
          recapItem(s, 'Next: relations that order things, partial orders and DAGs.', 490, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A directed graph has a set of vertices and a set of ordered pairs as edges, so it is exactly a relation on its vertex set.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'In-degree counts the arrows in and out-degree the arrows out, and each kind adds up to the number of edges.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Walks follow the arrows. Trails and circuits never reuse an edge, while paths and cycles never revisit a vertex.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'To count the walks of a given length, grow them one arrow at a time.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: relations that put things in order, partial orders, and directed graphs with no cycles at all.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
