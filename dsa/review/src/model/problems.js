/**
 * Application problems in the style of the exams' application section (no DOM): a scenario, parts to answer
 * (choose and justify a structure or algorithm, write Java, trace it, analyze it), a model solution per part, and
 * a rubric graded the way the exams were: a part is satisfactory only if EVERY rubric item holds; one significant
 * error (a wrong bound, a missed edge case, code that would not compile or run) makes it unsatisfactory.
 *
 * Every trace and number in a solution is computed here from DSA's models (master, graphs, dijkstra) or by a
 * line-for-line port of the solution's Java (kahn, kruskalRun, topK), so the tests can check them.
 *
 * Problem: { id, units, title, scenario, parts: [{ label, prompt, solution }], rubric: [text], pitfalls: [text],
 *            figure?: { height, frame() } }
 */
import * as M from '../../../master/src/model/master.js';
import * as G from '../../../graphs/src/model/graph.js';
import * as D from '../../../dijkstra/src/model/dijkstra.js';
import { G2, G3 } from './computed.js';

const java = (src) => `<pre class="code">${src.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`;
const table = (head, rows) => `<div class="table-wrap"><table><thead><tr>${head.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const fig = (g, height = 240) => ({ height, frame: () => G.graphFrame(g) });
const edgeText = (g) => g.edges.map(([a, c, w]) => `${a}${g.directed ? '\u2192' : '\u2013'}${c}${w != null ? ` (${w})` : ''}`).join(', ');

/* ---------- 1. recursion tree (LG 4) ---------- */

/** Rows of the recursion-tree table for T(n) = aT(n/b) + cn: level, nodes, work per node, level total (as n-multiples). */
export function treeRows(a, b, depth) {
  return Array.from({ length: depth + 1 }, (_, i) => ({ level: i, nodes: a ** i, each: M.Q(1, b ** i), total: M.Q(a ** i, b ** i) }));
}
const cn = (q) => (q.n === 1 && q.d === 1 ? 'cn' : q.d === 1 ? `${q.n}cn` : q.n === 1 ? `cn/${q.d}` : `(${q.n}/${q.d})cn`);

function recurrenceProblem() {
  const a = 4;
  const b = 2;
  const rows = treeRows(a, b, 2);
  const res = M.analyze({ form: 'divide', a, b, f: { c: 1, p: M.Q(1), k: 0 } });
  const ratio = M.Q(a, b);
  return {
    id: 'p.recurrence',
    units: ['lg4'],
    title: 'Recursion tree: T(n) = 4T(n/2) + cn',
    scenario: `An algorithm splits its input in half, makes <b>four</b> recursive calls on halves, and does linear work to combine them: T(n) = ${a}T(n/${b}) + cn, with T(1) = c.`,
    parts: [
      {
        label: '(a)',
        prompt: 'Draw the first three levels (0, 1, 2) of the recursion tree and fill in a table: level, number of nodes, work per node, total work at the level.',
        solution: `${table(['Level', 'Nodes', 'Work per node', 'Total work'], rows.map((r) => [r.level, r.nodes, cn(r.each), cn(r.total)]))}<p>Each node has ${a} children, each on half the input. In general level i has ${a}<sup>i</sup> nodes of size n/${b}<sup>i</sup>, so it costs ${a}<sup>i</sup>\u00b7c\u00b7n/${b}<sup>i</sup> = ${M.qstr(ratio)}<sup>i</sup>\u00b7cn.</p>`,
      },
      {
        label: '(b)',
        prompt: 'Is the tree top-heavy, bottom-heavy or balanced? Give the tight bound \u0398 and justify it from the tree.',
        solution: `<p><b>Bottom-heavy</b>: each level costs ${M.qstr(ratio)} times the level above (a/b = ${a}/${b} > 1), so the work grows toward the leaves.</p><p>The tree has log\u2082 n levels below the root, so ${a}<sup>log\u2082 n</sup> = n<sup>log\u2082 ${a}</sup> = n\u00b2 leaves, each costing T(1) = c: the leaves alone cost cn\u00b2.</p><p>Total: cn(1 + 2 + 4 + ... + 2<sup>log\u2082 n</sup>) = cn(2n \u2212 1) = \u0398(n\u00b2): a geometric series is dominated by its largest (last) term. So T(n) = <b>${res.answer.html}</b>.</p><p>Check with the master theorem: n<sup>log<sub>b</sub> a</sup> = ${res.watershed} and f(n) = n is polynomially smaller, case ${res.case}.</p>`,
      },
    ],
    rubric: [
      'Table: all nine entries right (level i: 4<sup>i</sup> nodes, cn/2<sup>i</sup> each, 2<sup>i</sup>cn in total), with the constant c kept',
      'Names the shape (bottom-heavy) and says why: each level costs twice the one above',
      'Counts the leaves: log\u2082 n levels and n<sup>log\u2082 4</sup> = n\u00b2 leaves',
      'Concludes \u0398(n\u00b2) from the sum (geometric series dominated by the last term), not from "the master theorem says so" alone',
      'Writes \u0398, not O, and no extra log factor',
    ],
    pitfalls: [
      'Writing work per node as cn at every level (forgetting the input shrinks).',
      'Calling the tree top-heavy because the root\u2019s node is the biggest single node: compare level totals, not nodes.',
      'Answering \u0398(n log n) by pattern-matching on merge sort: that needs a = b.',
    ],
    check: { a, b, rows, answerKey: res.answer.key },
  };
}

/* ---------- 2. hashing (LG 7) ---------- */

function hashingProblem() {
  return {
    id: 'p.repeat',
    units: ['lg7'],
    title: 'First repeated transaction',
    scenario: 'A payment processor logs n transaction IDs (nonnegative <code>long</code>s) in arrival order. A duplicate means a replay attack. Find the <b>first ID whose second occurrence arrives earliest</b>, or \u22121 if there is none. Example: [7, 3, 9, 3, 7] gives 3 (its repeat at position 3 comes before 7\u2019s at position 4).',
    parts: [
      {
        label: '(a)',
        prompt: 'Which data structure do you use, and why does it beat sorting the IDs first?',
        solution: '<p>A <b>hash set</b> of the IDs seen so far. One left-to-right pass checks each ID against the set (expected O(1)), so the first ID found already in the set is exactly the earliest second occurrence.</p><p>Sorting groups duplicates but costs O(n log n) and loses the arrival order needed to tell which repeat came first.</p>',
      },
      {
        label: '(b)',
        prompt: 'Write <code>public static long firstRepeat(long[] ids)</code> in Java.',
        solution: java(`public static long firstRepeat(long[] ids) {
    Set<Long> seen = new HashSet<>();
    for (long id : ids) {
        if (!seen.add(id)) {   // add returns false when id is already there
            return id;
        }
    }
    return -1;                 // no repeats (also covers an empty array)
}`),
      },
      {
        label: '(c)',
        prompt: 'Give the expected and the worst-case running time, and the extra space. When does the worst case happen?',
        solution: '<p>Expected <b>O(n)</b>: n set operations, each expected O(1) with a good hash function and bounded load factor (rehashing is amortized O(1)). Extra space O(n).</p><p>Worst case <b>O(n\u00b2)</b>: if many IDs collide (a bad hashCode, or adversarial IDs), each add scans a long bucket. (Java 8+ HashMap turns long buckets into balanced trees, giving O(n log n), but the course model is chaining with lists.)</p>',
      },
    ],
    rubric: [
      'Chooses a hash set (or hash map) and explains the O(1) expected membership test',
      'Code is valid Java: generics (Set&lt;Long&gt;), add/contains used correctly, returns a long on every path',
      'Returns the ID whose <b>second</b> occurrence is earliest (stops at the first add that fails), and \u22121 when there is none',
      'States expected O(n) <b>and</b> worst case O(n\u00b2) with the reason (collisions), plus O(n) space',
    ],
    pitfalls: [
      'Two nested loops comparing every pair (O(n\u00b2)) when the question wants the efficient solution.',
      'Counting with a HashMap in a first pass and scanning the counts in a second: that finds the ID whose <i>first</i> occurrence is earliest among duplicates, a different answer ([7, 3, 9, 3, 7] would give 7).',
      'Calling a hash table "O(1)" without saying expected; or giving the worst case as O(log n).',
    ],
  };
}

/* ---------- 3. topological sort (LG 8.1) ---------- */

/**
 * Kahn's algorithm exactly as the Java solution runs it: out-lists in input order, a FIFO queue of ready vertices
 * seeded in index order. kahnPartial: every vertex it outputs before the queue runs dry; kahn: that order, or []
 * if some vertex never got there (a cycle).
 */
export function kahnPartial(n, pairs) {
  const out = Array.from({ length: n }, () => []);
  const inCount = Array(n).fill(0);
  for (const [a, b] of pairs) {
    out[a].push(b);
    inCount[b]++;
  }
  const ready = [];
  for (let v = 0; v < n; v++) if (inCount[v] === 0) ready.push(v);
  const order = [];
  while (ready.length) {
    const u = ready.shift();
    order.push(u);
    for (const v of out[u]) if (--inCount[v] === 0) ready.push(v);
  }
  return order;
}

export function kahn(n, pairs) {
  const order = kahnPartial(n, pairs);
  return order.length === n ? order : [];
}

/** Eight courses 0..7 and their prerequisite pairs [a, b] (a before b); the graph is the same, drawn. */
export const COURSES = { n: 8, pairs: [[3, 0], [3, 5], [6, 0], [6, 1], [0, 5], [5, 2], [1, 2], [2, 7], [1, 4], [4, 7]] };
const AT = { 3: [0, 40], 6: [0, 220], 0: [160, 130], 1: [160, 300], 5: [320, 40], 4: [320, 300], 2: [480, 170], 7: [640, 170] };
export const courseGraph = (pairs) => ({
  directed: true,
  vertices: Object.entries(AT).map(([id, [x, y]]) => ({ id, x, y })),
  edges: pairs.map(([a, b]) => [String(a), String(b)]),
});

function topoProblem() {
  const order = kahn(COURSES.n, COURSES.pairs);
  const extra = [2, 0];
  const cyclicPairs = [...COURSES.pairs, extra];
  const partial = kahnPartial(COURSES.n, cyclicPairs);
  const stuck = Array.from({ length: COURSES.n }, (_, v) => v).filter((v) => !partial.includes(v));
  const cycle = G.findCycle(courseGraph(cyclicPairs));
  const g = courseGraph(COURSES.pairs);
  return {
    id: 'p.courses',
    units: ['lg8-1'],
    title: 'Course schedule',
    scenario: `There are n courses 0..n\u22121 and a list of prerequisite pairs [a, b]: a must be taken before b. Produce an order to take every course, or report that none exists. The instance below has n = ${COURSES.n} and pairs ${COURSES.pairs.map((p) => `[${p[0]}, ${p[1]}]`).join(', ')}.`,
    figure: fig(g, 240),
    parts: [
      {
        label: '(a)',
        prompt: 'Model the problem as a graph and name the algorithm. When does no order exist?',
        solution: '<p>Vertices = courses, a directed edge a\u2192b per pair. An order taking every prerequisite first is a <b>topological order</b>. It exists exactly when the graph has no directed cycle.</p>',
      },
      {
        label: '(b)',
        prompt: 'Write <code>public static List&lt;Integer&gt; courseOrder(int n, int[][] prereqs)</code> returning an order, or an empty list if there is none.',
        solution: java(`public static List<Integer> courseOrder(int n, int[][] prereqs) {
    List<List<Integer>> out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    int[] inCount = new int[n];
    for (int[] p : prereqs) {          // p[0] before p[1]
        out.get(p[0]).add(p[1]);
        inCount[p[1]]++;
    }
    ArrayDeque<Integer> ready = new ArrayDeque<>();
    for (int v = 0; v < n; v++) {
        if (inCount[v] == 0) ready.add(v);
    }
    List<Integer> order = new ArrayList<>();
    while (!ready.isEmpty()) {
        int u = ready.poll();
        order.add(u);
        for (int v : out.get(u)) {
            inCount[v]--;
            if (inCount[v] == 0) ready.add(v);
        }
    }
    // fewer than n courses output: the rest wait on each other in a cycle
    return order.size() == n ? order : new ArrayList<>();
}`),
      },
      {
        label: '(c)',
        prompt: `What does your method return on the instance above? What if the pair [${extra.join(', ')}] is added?`,
        solution: `<p><b>${order.join(', ')}</b>. The queue starts with the courses that have no prerequisites, in index order, and each course joins it when its last prerequisite is output. (Any order in which every pair goes forward is correct; this is the one the code above produces.)</p><p>With [${extra.join(', ')}] the graph has the cycle ${[...cycle, cycle[0]].join('\u2192')}. The method outputs ${partial.join(', ')}, then the queue runs dry: ${stuck.join(', ')} never reach in-count 0 (each waits, directly or not, on the cycle). Fewer than n outputs, so it returns an empty list.</p>`,
      },
      {
        label: '(d)',
        prompt: 'Running time and space, in terms of n and the number of pairs m? Justify.',
        solution: '<p><b>O(n + m)</b> time: building the lists is O(n + m); every vertex enters and leaves the queue at most once (O(n)); every edge is followed once, when its tail is dequeued (O(m) decrements). Space O(n + m) for the lists, counts and queue.</p>',
      },
    ],
    rubric: [
      'Graph model stated (courses = vertices, pairs = directed edges) and the algorithm named: topological sort',
      'In-counts computed from the pairs in the right direction; a queue (or stack) of in-count-0 vertices',
      'Detects the cycle case: compares the number of output vertices with n and returns the empty list',
      'Valid Java: list of lists initialized for every vertex, no use of an uninitialized structure, correct return type',
      'O(n + m) with the reason (each vertex once, each edge once); not O(n\u00b2) or O(nm)',
    ],
    pitfalls: [
      'Reversing the edge direction (counting out-degrees instead of in-degrees).',
      'Returning a partial order instead of the empty list when there is a cycle.',
      'Using DFS without distinguishing "on the stack" from "finished": it cannot detect cycles.',
      'Rescanning all vertices for in-count 0 after every step: O(n\u00b2).',
    ],
    check: { order, cyclicPairs, partial, cycle },
  };
}

/* ---------- 4. Dijkstra (LG 8.2) ---------- */

/** One row per removal: the vertex removed and every label after its out-edges are relaxed. */
export function dijkstraTable(g, s) {
  const run = D.dijkstra(g, s);
  const rows = [];
  for (let i = 0; i < run.steps.length; i++) {
    const st = run.steps[i];
    if (st.kind !== 'remove') continue;
    let j = i + 1;
    while (j < run.steps.length && (run.steps[j].kind === 'relax' || run.steps[j].kind === 'skip')) j++;
    rows.push({ removed: st.u, dist: run.steps[j - 1].dist });
  }
  return { run, rows };
}

function dijkstraProblem() {
  const g = G2;
  const ids = g.vertices.map((v) => v.id);
  const { run, rows } = dijkstraTable(g, 'A');
  const last = run.order.at(-1);
  const delay = Math.max(...ids.map((v) => run.dist[v]));
  return {
    id: 'p.delay',
    units: ['lg8-2', 'lg6'],
    title: 'Network delay',
    scenario: `A message starts at router A of a directed network; edge u\u2192v (w) means a link that takes w ms. Every router forwards the message on all its links as soon as it arrives. How long until every router has it (\u22121 if some never do)?<div class="rv-edges">Edges: ${edgeText(g)}</div>`,
    figure: fig(g, 260),
    parts: [
      {
        label: '(a)',
        prompt: 'Which algorithm, and why is the answer the maximum of something?',
        solution: '<p>All weights are nonnegative, so <b>Dijkstra\u2019s algorithm</b> from A gives each router\u2019s earliest arrival time dist[v] (the message follows every path at once, so it arrives along the shortest one). Everyone has it once the last one has it: the answer is max<sub>v</sub> dist[v], or \u22121 if some dist[v] is \u221e.</p>',
      },
      {
        label: '(b)',
        prompt: 'Trace Dijkstra from A: after each removal, the labels of all vertices.',
        solution: `${table(['Removed', ...ids], rows.map((r) => [r.removed, ...ids.map((v) => D.fmt(r.dist[v]))]))}<p>The last router to get the message is ${last}, at ${delay} ms.</p>`,
      },
      {
        label: '(c)',
        prompt: 'Write <code>public static int networkDelay(int[][] times, int n, int k)</code> (times[i] = {u, v, w}, routers 1..n, source k) using <code>java.util.PriorityQueue</code>, which has no decrease-key.',
        solution: java(`public static int networkDelay(int[][] times, int n, int k) {
    List<List<int[]>> out = new ArrayList<>();
    for (int i = 0; i <= n; i++) out.add(new ArrayList<>());
    for (int[] t : times) out.get(t[0]).add(new int[] { t[1], t[2] });

    int[] dist = new int[n + 1];
    Arrays.fill(dist, Integer.MAX_VALUE);
    boolean[] done = new boolean[n + 1];
    // entries {vertex, distance when inserted}, smallest distance first
    PriorityQueue<int[]> pq = new PriorityQueue<>((x, y) -> Integer.compare(x[1], y[1]));
    dist[k] = 0;
    pq.add(new int[] { k, 0 });
    while (!pq.isEmpty()) {
        int u = pq.poll()[0];
        if (done[u]) continue;           // stale entry: u was finished with a smaller key
        done[u] = true;
        for (int[] e : out.get(u)) {
            int v = e[0], w = e[1];
            if (!done[v] && dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                pq.add(new int[] { v, dist[v] });   // lazy: the old entry stays
            }
        }
    }
    int max = 0;
    for (int v = 1; v <= n; v++) {
        if (dist[v] == Integer.MAX_VALUE) return -1;   // unreachable router
        max = Math.max(max, dist[v]);
    }
    return max;
}`),
      },
      {
        label: '(d)',
        prompt: 'Running time with n routers and m links? Justify, including the effect of the lazy entries.',
        solution: '<p><b>O((n + m) log n)</b>. Every relaxation that lowers a label inserts one entry, so the queue receives at most m + 1 entries; each insert and poll costs O(log(m + 1)) = O(log n) because m \u2264 n\u00b2. Each vertex is finished once and scans its out-edges once: O(n + m) besides the queue work. Building the lists is O(n + m).</p>',
      },
    ],
    rubric: [
      'Names Dijkstra and justifies it (nonnegative weights); the answer is the maximum distance, with \u22121 for an unreachable router',
      'Trace: every row right, including labels that improve later (one wrong label = not satisfactory)',
      'Handles the missing decrease-key correctly: skips stale entries (a done check or comparing the key with dist[u])',
      'Valid Java: adjacency lists sized n + 1 for 1-based routers, comparator on distances, no integer overflow from adding to MAX_VALUE',
      'O((n + m) log n) (or O(m log n)) with the reason: up to m entries, log n per queue operation',
    ],
    pitfalls: [
      'Returning the sum of the distances, or dist of the last vertex polled without checking for \u221e.',
      'Calling pq.remove(v) to update a key: O(n) per call.',
      'No stale-entry check: correct answers but each vertex\u2019s edges relaxed many times.',
      'Using BFS because "it finds shortest paths": only when every weight is equal.',
    ],
    check: { rows, delay },
  };
}

/* ---------- 5. MST (LG 8.3) ---------- */

function mstProblem() {
  const g = G3;
  const k = G.kruskal(g);
  const name = (e) => `${e[0]}\u2013${e[1]} (${e[2]})`;
  const events = k.steps.filter((s) => s.kind === 'accept' || s.kind === 'reject').map((s) => `${name(s.edge)}: ${s.kind === 'accept' ? 'accept' : 'reject, cycle'}`);
  const sp = D.dijkstra({ ...g, directed: false }, 'A');
  const spEdges = g.vertices.filter((v) => v.id !== 'A').map((v) => g.edges.find(([a, c]) => (a === sp.parent[v.id] && c === v.id) || (c === sp.parent[v.id] && a === v.id)));
  const spw = spEdges.reduce((s, e) => s + e[2], 0);
  return {
    id: 'p.cable',
    units: ['lg8-3'],
    title: 'Cabling a campus',
    scenario: `Six buildings must all be connected to the network. A possible trench between two buildings has a cost (thousands of dollars). Choose trenches so every building is connected, at minimum total cost.<div class="rv-edges">Trenches: ${edgeText(g)}</div>`,
    figure: fig(g, 240),
    parts: [
      {
        label: '(a)',
        prompt: 'What structure are you looking for? Why is "shortest paths from building A" (Dijkstra) not the answer?',
        solution: `<p>A <b>minimum spanning tree</b>: it connects all n vertices with n \u2212 1 edges of least total weight (a cheapest connected set of edges has no cycle, so it is a tree).</p><p>Dijkstra minimizes each building\u2019s distance from A, not the total. Here its tree uses ${spEdges.map(name).join(', ')}, total ${spw}; the MST costs ${k.weight}.</p>`,
      },
      {
        label: '(b)',
        prompt: 'Run Kruskal\u2019s algorithm: list the edges in the order considered and whether each is accepted or rejected.',
        solution: `<p>${events.join('; ')}. It stops after ${k.tree.length} accepted edges (n \u2212 1). Total cost <b>${k.weight}</b>.</p>`,
      },
      {
        label: '(c)',
        prompt: 'Write <code>public static int minCost(int n, int[][] edges)</code> (edges[i] = {u, v, w}, buildings 0..n\u22121) with union-find. Return \u22121 if the buildings cannot all be connected.',
        solution: java(`static int[] parent, size;

static int find(int x) {
    if (parent[x] != x) parent[x] = find(parent[x]);   // path compression
    return parent[x];
}

static boolean union(int a, int b) {
    int ra = find(a), rb = find(b);
    if (ra == rb) return false;                          // same cluster: a cycle
    if (size[ra] > size[rb]) { int t = ra; ra = rb; rb = t; }
    parent[ra] = rb;                                     // smaller under larger
    size[rb] += size[ra];
    return true;
}

public static int minCost(int n, int[][] edges) {
    parent = new int[n];
    size = new int[n];
    for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; }
    int[][] sorted = edges.clone();
    Arrays.sort(sorted, (x, y) -> Integer.compare(x[2], y[2]));
    int cost = 0, used = 0;
    for (int[] e : sorted) {
        if (union(e[0], e[1])) {
            cost += e[2];
            used++;
            if (used == n - 1) break;
        }
    }
    return used == n - 1 ? cost : -1;
}`),
      },
      {
        label: '(d)',
        prompt: 'Running time? Why is the result optimal?',
        solution: '<p><b>O(m log m) = O(m log n)</b> for the sort (m \u2264 n\u00b2 so log m \u2264 2 log n); the m finds and unions cost O(m log* n) with union by size and path compression, which the sort dominates.</p><p>Optimal by the <b>cut property</b>: when Kruskal accepts edge (u, v), it is the lightest edge crossing the cut between u\u2019s cluster and the rest, so some MST contains it; rejected edges would close a cycle.</p>',
      },
    ],
    rubric: [
      'Identifies a minimum spanning tree and explains why a shortest-path tree is different (total vs. per-vertex)',
      'Kruskal trace: edges in weight order, every accept/reject right, total cost right',
      'Union-find used to detect cycles (not a DFS per edge); union and find correct',
      'Valid Java: sorts by weight with a comparator, returns \u22121 when fewer than n \u2212 1 edges are accepted',
      'O(m log n) dominated by sorting, and optimality justified by the cut property',
    ],
    pitfalls: [
      'Running Dijkstra and summing the distances.',
      'Accepting an edge without checking clusters (cycles), or checking only whether both ends were "visited".',
      'Saying O(m log m) is worse than O(m log n): they are the same class.',
    ],
    check: { weight: k.weight, spw, events },
  };
}

/* ---------- 6. heaps + hashing (LG 6, LG 7) ---------- */

/** The k most frequent words, most frequent first, ties alphabetical (what the Java solution returns). */
export function topK(words, k) {
  const count = new Map();
  for (const w of words) count.set(w, (count.get(w) ?? 0) + 1);
  return [...count.keys()].sort((a, b) => count.get(b) - count.get(a) || (a < b ? -1 : 1)).slice(0, k);
}

const WORDS = 'the cat and the hat and the bat sat on the mat and the cat sat'.split(' ');

function topKProblem() {
  const k = 3;
  const ans = topK(WORDS, k);
  return {
    id: 'p.topk',
    units: ['lg6', 'lg7'],
    title: 'Top k words',
    scenario: `A search engine logs n query words. Return the <b>k most frequent</b> distinct words, most frequent first, ties broken alphabetically. There are d distinct words, and k is much smaller than d. Example: k = ${k} and the words <i>${WORDS.join(' ')}</i>.`,
    parts: [
      {
        label: '(a)',
        prompt: 'Which structures do you combine, and why a heap of size k rather than sorting all d words?',
        solution: '<p>A <b>hash map</b> word \u2192 count (expected O(1) per word, O(n) in all), then a <b>min-heap of at most k words</b> ordered by (count, reverse alphabetical): the root is the worst of the k best so far, so each new word is compared with it and the root is dropped when the heap grows past k. That costs O(d log k), against O(d log d) for sorting all d words.</p>',
      },
      {
        label: '(b)',
        prompt: 'Write <code>public static List&lt;String&gt; topK(List&lt;String&gt; words, int k)</code>.',
        solution: java(`public static List<String> topK(List<String> words, int k) {
    Map<String, Integer> count = new HashMap<>();
    for (String w : words) count.put(w, count.getOrDefault(w, 0) + 1);

    // the WORST of the current top k on top: fewer occurrences first, then later in the alphabet
    PriorityQueue<String> heap = new PriorityQueue<>((a, b) -> {
        int c = Integer.compare(count.get(a), count.get(b));
        return c != 0 ? c : b.compareTo(a);
    });
    for (String w : count.keySet()) {
        heap.add(w);
        if (heap.size() > k) heap.poll();   // drop the worst
    }
    List<String> result = new ArrayList<>();
    while (!heap.isEmpty()) result.add(heap.poll());
    Collections.reverse(result);            // best first
    return result;
}`),
      },
      {
        label: '(c)',
        prompt: 'What does it return on the example? Give the running time in terms of n, d and k.',
        solution: `<p>${ans.join(', ')}.</p><p>Counting: O(n) expected. Heap: d insertions and at most d polls on a heap of size \u2264 k + 1, O(d log k). Output: O(k log k). Total <b>O(n + d log k)</b> expected time, O(d) extra space for the map (O(k) for the heap).</p>`,
      },
    ],
    rubric: [
      'Hash map for the counts and a heap bounded by k (or a justified alternative with the same bound)',
      'Comparator puts the worst candidate on top of the min-heap, with the tie rule reversed consistently',
      'Valid Java: generics, getOrDefault/merge or an explicit null check, results reversed so the most frequent comes first',
      'Running time O(n + d log k) with each term explained; "expected" for the hashing part',
    ],
    pitfalls: [
      'A max-heap of all d words and k polls: correct, but O(d + k log d) with O(d) heap space, and not what "k much smaller than d" asks for.',
      'A tie rule pointing the wrong way (a.compareTo(b) in the min-heap) keeps the alphabetically later word when counts tie.',
      'Forgetting that polling a min-heap gives the k results in increasing order.',
    ],
    check: { words: WORDS, k, ans },
  };
}

/* ---------- 7. AVL check (LG 5) ---------- */

function avlProblem() {
  return {
    id: 'p.isavl',
    units: ['lg5', 'lg4'],
    title: 'Is it an AVL tree?',
    scenario: 'Nodes are <code>class Node { int key; Node left, right; }</code> with no stored heights. Write a method that decides whether a tree is a valid AVL tree: a BST (every key in a node\u2019s left subtree smaller, every key in its right subtree larger) in which every node\u2019s subtrees differ in height by at most 1.',
    parts: [
      {
        label: '(a)',
        prompt: 'Why is checking <code>left.key &lt; node.key &lt; right.key</code> at every node not enough for the BST part? Give a small counterexample.',
        solution: '<p>The condition is about whole subtrees, not children. Root 50 with left child 30, and 60 as 30\u2019s right child: every parent-child pair passes the local check, but 60 is in 50\u2019s left subtree. Pass down the allowed range (lo, hi) instead.</p>',
      },
      {
        label: '(b)',
        prompt: 'Write <code>public static boolean isAVL(Node root)</code> running in O(n).',
        solution: java(`/** Height of the subtree (empty = 0), or -1 if it is not an AVL tree with keys strictly in (lo, hi). */
static int check(Node t, long lo, long hi) {
    if (t == null) return 0;
    if (t.key <= lo || t.key >= hi) return -1;
    int l = check(t.left, lo, t.key);
    if (l < 0) return -1;
    int r = check(t.right, t.key, hi);
    if (r < 0) return -1;
    if (Math.abs(l - r) > 1) return -1;
    return 1 + Math.max(l, r);
}

public static boolean isAVL(Node root) {
    return check(root, Long.MIN_VALUE, Long.MAX_VALUE) >= 0;
}`),
      },
      {
        label: '(c)',
        prompt: 'Give a recurrence for your method and solve it. What would computing <code>height()</code> separately at every node cost?',
        solution: '<p>T(n) = T(n<sub>L</sub>) + T(n<sub>R</sub>) + O(1) with n<sub>L</sub> + n<sub>R</sub> = n \u2212 1: every node is visited once with O(1) work, so <b>T(n) = \u0398(n)</b> (unroll: n nodes \u00d7 O(1)).</p><p>Calling a separate O(size) height() at every node costs the sum of all subtree sizes: \u0398(n log n) for a balanced tree and \u0398(n\u00b2) for a chain (T(n) = T(n \u2212 1) + \u0398(n)).</p>',
      },
    ],
    rubric: [
      'BST check passes bounds down (or uses an inorder traversal that checks strictly increasing keys), not only parent-child comparisons',
      'Heights computed in the same pass (returned up), so the method is O(n)',
      'Handles the empty tree, and the sentinel bounds cannot collide with real keys (long or null bounds)',
      'Recurrence stated and solved to \u0398(n); the cost of the naive version stated',
    ],
    pitfalls: [
      'Only comparing each node with its children (the 50/30/60 counterexample passes).',
      'Calling a recursive height() inside the recursion: O(n log n) to O(n\u00b2).',
      'Using Integer.MIN_VALUE as a bound when keys can be Integer.MIN_VALUE.',
    ],
  };
}

export const PROBLEMS = [recurrenceProblem(), avlProblem(), topKProblem(), hashingProblem(), topoProblem(), dijkstraProblem(), mstProblem()];
