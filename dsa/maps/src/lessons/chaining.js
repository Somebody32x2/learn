import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { fromKeys, get, put, remove, tableFrame, entries, h as home, loadFactor, fmt, entryId } from '../model/hashtable.js';

const section = (title) => h('h2', { class: 'reveal', html: title });

const KEYS = [12, 44, 13, 88, 23, 94, 11, 39, 20];
const T0 = fromKeys({ scheme: 'chain', N: 11 }, KEYS);

const OPS = {
  build: () => {
    let t = fromKeys({ scheme: 'chain', N: 11 }, []);
    const frames = [];
    for (const k of KEYS) {
      const r = put(t, k, undefined, { rehash: false });
      t = r.table;
      frames.push(...r.frames.slice(-1));
    }
    return frames;
  },
  hit: () => get(T0, 23).frames,
  miss: () => get(T0, 45).frames,
  add: () => put(T0, 56, undefined, { rehash: false }).frames,
  remove: () => remove(T0, 88).frames,
};

function chainFigure() {
  let op = 'build';
  let player;
  const host = h('div');
  const fig = figure(
    {
      title: 'Separate chaining, N = 11, h(k) = k mod 11',
      wide: true,
      tools: [segmented([
        { value: 'build', label: 'Build' },
        { value: 'hit', label: 'get(23)' },
        { value: 'miss', label: 'get(45)' },
        { value: 'add', label: 'put(56)' },
        { value: 'remove', label: 'remove(88)' },
      ], op, (v) => ((op = v), player.load(OPS[op]())), { label: 'Operation' })],
      note: 'Each bucket points to a list of the entries that hash there. Only one list is ever searched.',
    },
    host,
  );
  player = new Player(host, { frames: OPS[op](), view: { height: 330 } });
  return fig;
}

/* ---------- checkpoint ---------- */

const Q_KEYS = [5, 28, 19, 15, 20, 33, 12, 17, 10];
const Q_N = 9;
const QT = fromKeys({ scheme: 'chain', N: Q_N }, Q_KEYS);
const longest = Math.max(...QT.buckets.map((b) => b.length));
const longestAt = QT.buckets.findIndex((b) => b.length === longest);
const Q_MISS = 37;
const missCmp = QT.buckets[home(QT, Q_MISS)].length;
const chainIds = (t, j) => t.buckets[j].map(entryId);

const quiz = [
  {
    type: 'pick',
    id: 'chaining.bucket',
    prompt: `Keys ${Q_KEYS.join(', ')} were put, in that order, into a table with N = ${Q_N} and h(k) = k mod ${Q_N}. Click every key that get(${Q_MISS}) compares with.`,
    build: () => ({ frame: tableFrame(QT), answer: chainIds(QT, home(QT, Q_MISS)), after: get(QT, Q_MISS).frames.at(-1) }),
    view: { height: 300 },
    explain: `${Q_MISS} mod ${Q_N} = ${home(QT, Q_MISS)}, so only bucket ${home(QT, Q_MISS)}\u2019s list is searched: ${QT.buckets[home(QT, Q_MISS)].map((e) => e.key).join(', ') || 'it is empty'}. That is <b>${missCmp}</b> comparison${missCmp === 1 ? '' : 's'}, and get returns null. Keys in other buckets are never looked at.`,
  },
  {
    type: 'input',
    id: 'chaining.longest',
    prompt: `Same table. How many entries does the longest chain hold?`,
    answers: [String(longest)],
    placeholder: 'entries',
    explain: `Bucket ${longestAt} holds ${QT.buckets[longestAt].map((e) => e.key).join(', ')}: <b>${longest}</b> keys, each \u2261 ${longestAt} (mod ${Q_N}). The load factor is ${QT.n}/${Q_N} = ${fmt(loadFactor(QT))}, but a bad spread makes some chains much longer than average.`,
  },
  {
    type: 'mcq',
    id: 'chaining.worst',
    prompt: 'What is the worst-case time of get in a chained hash table with n entries?',
    choices: ['O(1)', 'O(log n)', 'O(n)', 'O(n/N)'],
    answer: 2,
    explain: 'If every key hashes to the same bucket, one chain holds all n entries and a search scans all of it: <b>O(n)</b>. With a good hash function the <em>expected</em> chain length is \u03bb = n/N, which stays O(1) as long as N grows with n.',
  },
  {
    type: 'mcq',
    id: 'chaining.lambda',
    prompt: 'Can the load factor \u03bb = n/N go above 1 with separate chaining?',
    choices: ['Yes: chains just get longer', 'No: each bucket holds one entry', 'Only after a rehash', 'No: put fails when n = N'],
    answer: 0,
    explain: 'Each bucket holds a whole list, so n can exceed N. Performance degrades smoothly: an unsuccessful search scans about \u03bb entries. Implementations still rehash when \u03bb passes a bound, commonly 0.75 to 0.9.',
  },
];

export default {
  id: 'chaining',
  title: 'Separate chaining',
  group: 'Hash tables',
  blurb: 'Each bucket keeps a small list of the entries that hash there. Collisions just make a list longer; searches stay inside one list.',
  quiz,
  render(root) {
    root.append(
      p('The simplest answer to collisions: let every bucket A[j] hold a small map of its own, a list of all entries with h(k) = j. This is <b>separate chaining</b>.'),
      h('ol', { class: 'steps reveal', html: `
        <li><b>get(k)</b>: compute j = h(k) and scan A[j]\u2019s list for k.</li>
        <li><b>put(k, v)</b>: scan A[j]\u2019s list; replace the value if k is there, otherwise add (k, v) to the list.</li>
        <li><b>remove(k)</b>: scan A[j]\u2019s list and unlink k\u2019s entry. Nothing elsewhere changes.</li>` }),
    );
    root.append(chainFigure());

    root.append(section('How long is a chain?'));
    root.append(
      p(`The <b>load factor</b> \u03bb = n/N is the average number of entries per bucket. If h spreads keys like a uniform random function, the chain a search scans has expected length about \u03bb. So get, put and remove take O(1 + \u03bb) expected time; with \u03bb kept below a constant, that is <b>O(1)</b>. The figure\u2019s table has \u03bb = ${T0.n}/${T0.N} = ${fmt(loadFactor(T0))} and ${entries(T0).length} entries spread over ${T0.buckets.filter((b) => b.length).length} buckets.`),
      p('The worst case is still O(n): a poor hash function, or keys chosen to collide, can put everything in one chain.'),
      callout('info', 'Space and simplicity', 'Chaining needs extra memory for list nodes, but it never runs out of room, a removal is a plain unlink, and long chains hurt only the keys inside them. Java\u2019s HashMap uses chaining (and turns a very long chain into a small balanced tree).'),
    );

    root.append(checkpoint(quiz));
  },
};
