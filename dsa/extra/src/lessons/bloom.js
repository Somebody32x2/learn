import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { CANDIDATES, K, M, WORDS, bestIntK, bestK, bitsPerItem, build, examples, filterFrame, fpRate, insertFrames, owners, query, queryFrames } from '../model/bloom.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
/** A rate as a percentage with two significant digits: 2.2%, 0.82%, 0.046%. */
const pct = (x) => `${Number((x * 100).toPrecision(2))}%`;

const F = build(M, K, WORDS);
const EX = examples(F);
// A bit two stored words share (for the deletion pitfall).
const SHARED = F.bits.findIndex((_, i) => owners(F, i).length === 2);
const [SA, SB] = owners(F, SHARED);

/* ---------- figures ---------- */

function insertFigure() {
  const host = h('div');
  const fig = figure(
    {
      title: `add: set k = ${K} bits per word`,
      wide: true,
      note: `m = ${M} bits (a prime, so one word\u2019s ${K} indexes are always different). Blue: bits that are 1. Green: bits this add turned from 0 to 1. The hash functions are spelled out in the notes at the end of the chapter.`,
    },
    host,
  );
  new Player(host, { frames: insertFrames(M, K, WORDS), view: { height: 300 } });
  return fig;
}

const QUERIES = [
  { value: 'present', label: `Query ${EX.present} (stored)` },
  { value: 'absent', label: `Query ${EX.absent} (absent)` },
  { value: 'fp', label: `Query ${EX.fp} (false positive)` },
];

function queryFigure() {
  let player;
  const host = h('div');
  const fig = figure(
    {
      title: 'query: all k bits 1, or not in S',
      wide: true,
      tools: [segmented(QUERIES, 'present', (v) => player.load(queryFrames(F, EX[v])), { label: 'Word to look up' })],
      note: `The filter after adding ${WORDS.join(', ')}. Green: a checked bit that is 1; red: a checked bit that is 0. ${EX.fp} was found by trying words until one came back \u201cmaybe\u201d without having been added.`,
    },
    host,
  );
  player = new Player(host, { frames: queryFrames(F, EX.present), view: { height: 300 } });
  return fig;
}

const RATIOS = [4, 8, 10, 16];
const KS = Array.from({ length: 12 }, (_, i) => i + 1);

function rateFigure() {
  const body = h('div');
  const say = h('div', { class: 'caption', 'aria-live': 'polite' });
  const draw = (ratio) => {
    const best = bestIntK(ratio, 1);
    const rows = KS.map((k) => {
      const r = fpRate(ratio, 1, k);
      const ones = 1 - Math.exp(-k / ratio);
      const cell = (s) => (k === best ? `<b>${s}</b>` : s);
      return `<tr><td class="mono">${cell(k)}</td><td class="mono">${cell(pct(ones))}</td><td class="mono">${cell(pct(r))}</td></tr>`;
    });
    body.replaceChildren(h('div', { class: 'table-wrap' }, h('table', { html: `<thead><tr><th>k</th><th>bits that are 1</th><th>false positive rate</th></tr></thead><tbody>${rows.join('')}</tbody>` })));
    say.innerHTML = `With <b>m/n = ${ratio}</b> bits per item the best k is (m/n) ln 2 = ${bestK(ratio, 1).toFixed(2)}, so <b>k = ${best}</b> among whole numbers, for a rate of <b>${pct(fpRate(ratio, 1, best))}</b>. Fewer hashes leave the test too easy to pass; more fill the array with 1s.`;
  };
  draw(10);
  return figure(
    {
      title: 'False positive rate (1 \u2212 e<sup>\u2212kn/m</sup>)<sup>k</sup>',
      tools: [segmented(RATIOS.map((r) => ({ value: r, label: `m/n = ${r}` })), 10, draw, { label: 'Bits per item' })],
      note: 'Only the ratio m/n matters, not m or n alone. The bold row is the best whole k.',
    },
    body,
    say,
  );
}

/* ---------- checkpoint ---------- */

// A rejected word with at least one 1 and two or more 0s among its bits: there is more than one proof.
const QW = CANDIDATES.find((w) => !WORDS.includes(w) && w !== EX.absent && query(F, w).bits.includes(1) && query(F, w).bits.filter((b) => b === 0).length >= 2);
const qW = query(F, QW);
const qZeros = qW.idx.filter((_, j) => qW.bits[j] === 0);
const QR = 10;
const QRK = 7;
const qRate = fpRate(QR, 1, QRK);
const QB = 16;
const QP = 0.01;
const qBits = bitsPerItem(QP);

const quiz = [
  {
    type: 'pick',
    id: 'bloom.zero',
    prompt: `The filter from the lesson. A query for <b>${QW}</b> checks the ${K} bits its arrows point to: ${qW.idx.join(', ')}. Click every bit that on its own proves ${QW} is not in S.`,
    build: () => ({
      frame: filterFrame(F, { word: QW, idx: qW.idx, roles: Object.fromEntries(qW.idx.map((_, j) => [`h${j}`, 'path'])) }),
      answer: qZeros.map((i) => `b${i}`),
      after: filterFrame(F, { word: QW, idx: qW.idx, roles: { ...Object.fromEntries(qW.idx.map((i, j) => [`b${i}`, qW.bits[j] ? 'found' : 'bad'])), word: 'bad' } }),
    }),
    view: { height: 280 },
    explain: `Bits ${qZeros.map((i) => `<b>${i}</b>`).join(' and ')} are 0. add(${QW}) would have set every one of ${qW.idx.join(', ')}, and nothing ever clears a bit, so any 0 among them proves ${QW} was never added. ${qW.idx.filter((_, j) => qW.bits[j]).map((i) => `Bit ${i} is 1`).join('; ')}: a 1 proves nothing, since another word may have set it. A real query stops at the first 0.`,
  },
  {
    type: 'mcq',
    id: 'bloom.maybe',
    prompt: 'A Bloom filter answers \u201cmaybe in S\u201d for x. What do you know for certain?',
    choices: ['x is in S', 'x is not in S', 'All k bits of x are 1; x may or may not be in S', 'x was added more than once'],
    answer: 2,
    explain: 'Only that every bit x hashes to is 1. If x is in S that is guaranteed, but the bits may also have been set by other items: a false positive. Where a wrong \u201cmaybe\u201d is costly, the filter is a fast first check before an exact (slower) lookup. The opposite answer, \u201cnot in S\u201d, is always right. The filter keeps no counts, so it cannot know how often x was added.',
  },
  {
    type: 'mcq',
    id: 'bloom.rate',
    prompt: `A filter uses m/n = ${QR} bits per stored item and k = ${QRK} hash functions. About what fraction of queries for items <b>not</b> in S come back \u201cmaybe\u201d?`,
    choices: [pct(qRate * 10), pct(qRate), pct(qRate / 10), '0%: a Bloom filter has no false positives'],
    answer: 1,
    explain: `(1 \u2212 e<sup>\u2212kn/m</sup>)<sup>k</sup> = (1 \u2212 e<sup>\u2212${QRK}/${QR}</sup>)<sup>${QRK}</sup> = (${(1 - Math.exp(-QRK / QR)).toFixed(3)})<sup>${QRK}</sup> \u2248 <b>${pct(qRate)}</b>. About ${(1 - Math.exp(-QRK / QR)).toFixed(2)} of the bits are 1, and an absent item passes only if all ${QRK} of its bits land on 1s. It is the filter with no <em>false negatives</em>; false positives are the price for its size.`,
  },
  {
    type: 'input',
    id: 'bloom.best-k',
    prompt: `You can afford m/n = ${QB} bits per item. Which whole number of hash functions k gives the lowest false positive rate?`,
    answers: [String(bestIntK(QB, 1))],
    placeholder: 'k',
    explain: `k = (m/n) ln 2 = ${QB} \u00d7 0.693 = ${bestK(QB, 1).toFixed(2)}; of the two neighbors, k = <b>${bestIntK(QB, 1)}</b> is lower: ${pct(fpRate(QB, 1, bestIntK(QB, 1)))} against ${pct(fpRate(QB, 1, bestIntK(QB, 1) === Math.floor(bestK(QB, 1)) ? Math.ceil(bestK(QB, 1)) : Math.floor(bestK(QB, 1))))}. At the best k about half the bits are 1.`,
  },
  {
    type: 'input',
    id: 'bloom.bits',
    prompt: `With the best k, about how many bits per item (m/n) does a ${pct(QP)} false positive rate need? One decimal.`,
    accept: (t) => Math.abs(parseFloat(t.replace(',', '.')) - qBits) <= 0.15,
    placeholder: 'bits per item',
    explain: `m/n = log<sub>2</sub>(1/p) / ln 2 \u2248 1.44 log<sub>2</sub>(1/p) = 1.44 \u00d7 log<sub>2</sub> ${Math.round(1 / QP)} \u2248 <b>${qBits.toFixed(1)}</b> bits, with k = ${bestIntK(qBits, 1)}. Each extra 4.8 bits per item cuts the rate tenfold, whatever the items are: a set of long URLs costs the same ${qBits.toFixed(1)} bits per item as a set of numbers.`,
  },
  {
    type: 'mcq',
    id: 'bloom.delete',
    prompt: 'Why can\u2019t you delete x from a Bloom filter by setting its k bits back to 0?',
    choices: [
      'The hash functions cannot be computed a second time',
      'A bit may also have been set by other items still in S; clearing it would make queries for them say \u201cnot in S\u201d',
      'Clearing bits is not O(1)',
      'It would only cause extra false positives, which are allowed anyway',
    ],
    answer: 1,
    explain: `Bits are shared: in the lesson\u2019s filter bit ${SHARED} belongs to both ${SA} and ${SB}. Clearing ${SA}\u2019s bits would make ${SB}, still in S, come back \u201cnot in S\u201d: a false negative, which breaks the one guarantee a Bloom filter gives. A <b>counting Bloom filter</b> keeps a small counter instead of each bit (increment on add, decrement on delete, a counter &gt; 0 counts as 1), at several times the space.`,
  },
];

export default {
  id: 'bloom',
  title: 'Bloom filters',
  group: 'Randomized structures',
  blurb: 'A bit array and k hash functions that answer \u201cnot in the set\u201d for certain or \u201cmaybe\u201d: about 10 bits per item for a 1% false positive rate, whatever the items are.',
  quiz,
  render(root) {
    root.append(
      p('Sometimes the question is only <b>is x in the set?</b>, and the set is too big to keep in fast memory: every key stored in a database file on disk, every URL a crawler has visited, every password known to be leaked. A hash table answers exactly, but it stores the items themselves. A <b>Bloom filter</b> (Burton Bloom, 1970) stores none of them. It keeps a short array of bits, about 10 per item, and answers in one of two ways: <b>\u201cnot in S\u201d</b>, which is always right, or <b>\u201cmaybe in S\u201d</b>, which is wrong a small, tunable fraction of the time.'),
      p('That is useful whenever \u201cno\u201d saves real work. A database checks the filter before reading a file from disk; most lookups for keys that are not there never touch the disk. A \u201cmaybe\u201d just means doing the expensive exact check, which a false positive wastes but never gets wrong.'),
    );

    root.append(section('Adding and asking'));
    root.append(
      p(`A Bloom filter has an array of <b>m bits</b>, all 0, and <b>k hash functions</b> h<sub>0</sub>, \u2026, h<sub>k\u22121</sub>, each mapping an item to an index from 0 to m \u2212 1. To <b>add</b> x, set the k bits h<sub>0</sub>(x), \u2026, h<sub>k\u22121</sub>(x) to 1. Below, m = ${M}, k = ${K}, and five words go in:`),
    );
    root.append(insertFigure());
    root.append(
      p('To <b>query</b> x, compute the same k indexes and look at those bits. A 0 anywhere means x was never added: its add would have set that bit, and bits are never cleared. If all k bits are 1, x may have been added, or other items may have set those bits between them.'),
      h('pre', { class: 'code reveal', html: `<span class="kw">Algorithm</span> add(x):
  <span class="kw">for</span> i \u2190 0 <span class="kw">to</span> k \u2212 1:
    B[h<sub>i</sub>(x)] \u2190 1

<span class="kw">Algorithm</span> query(x):
  <span class="kw">for</span> i \u2190 0 <span class="kw">to</span> k \u2212 1:
    <span class="kw">if</span> B[h<sub>i</sub>(x)] = 0:
      <span class="kw">return</span> "not in S"          <span class="cm">// certain</span>
  <span class="kw">return</span> "maybe in S"            <span class="cm">// possibly a false positive</span>` }),
    );
    root.append(queryFigure());
    root.append(
      callout('key', 'No false negatives, ever', 'Bits only go from 0 to 1. Once x is added, its k bits are 1 and stay 1, so every later query for x finds them all set and answers \u201cmaybe in S\u201d. The only possible mistake is the other one: a <b>false positive</b>, an item never added whose k bits all happen to be set by others.'),
    );

    root.append(section('How often it lies'));
    root.append(
      p('Assume the hash functions spread items evenly and independently. One bit is missed by one hash with probability 1 \u2212 1/m, so after n items (kn hashes) it is still 0 with probability (1 \u2212 1/m)<sup>kn</sup> \u2248 e<sup>\u2212kn/m</sup>. An absent item passes the query only if all its k bits are 1:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: '<tbody><tr><td class="mono">p \u2248 (1 \u2212 e<sup>\u2212kn/m</sup>)<sup>k</sup></td><td>the false positive rate after n items in m bits with k hash functions. It depends only on k and the ratio m/n.</td></tr></tbody>' })),
      p('More hash functions make the test stricter (k bits must all be 1) but also set more bits per item. Calculus finds the balance at <b>k = (m/n) ln 2 \u2248 0.69 m/n</b>, where exactly half the bits are expected to be 1 and p = (1/2)<sup>k</sup>. Turned around, a target rate p needs'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<tbody><tr><td class="mono">m/n = log<sub>2</sub>(1/p) / ln 2 \u2248 1.44 log<sub>2</sub>(1/p)</td><td>bits per item: ${[0.1, 0.01, 0.001].map((x) => `${bitsPerItem(x).toFixed(1)} for ${pct(x)}`).join(', ')}. Every 4.8 more bits per item divide the rate by ten.</td></tr></tbody>` })),
    );
    root.append(rateFigure());
    root.append(
      callout('note', 'Independent of the items', 'The size depends only on n and the rate you accept, never on how big the items are. Ten bits per item give about 1% whether the items are integers or 2 KB URLs; a hash table storing the URLs would need over a thousand times the space. The price: you cannot get the items back out, or even list them.'),
    );

    root.append(section('What it cannot do'));
    root.append(
      callout('warn', 'No deletion', `Clearing x\u2019s bits would clear bits that other items share (in the figure, ${SA} and ${SB} both set bit ${SHARED}), and queries for those items would then answer \u201cnot in S\u201d: a false negative. A <b>counting Bloom filter</b> replaces each bit with a small counter, typically 4 bits: add increments its k counters, remove decrements them, and a query checks that all k are above 0. Removing an item that was never added still corrupts it.`),
      p('A filter also cannot grow: m and k are fixed when it is made, and as n passes the planned size the rate climbs toward 1. To grow, build a bigger filter from the original items, or chain a new filter when the old one is full (scalable Bloom filters do this).'),
    );

    root.append(section('Running time and space'));
    root.append(
      p('Every operation computes k hashes and touches k bits, no matter how many items are stored:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Operation</th><th>Time</th><th>Notes</th></tr></thead><tbody>
        <tr><td><b>add</b>(x)</td><td class="mono">O(k)</td><td>set k bits</td></tr>
        <tr><td><b>query</b>(x)</td><td class="mono">O(k)</td><td>stops at the first 0; never a false negative</td></tr>
        <tr><td>remove(x)</td><td class="mono">\u2014</td><td>not supported (counting filters: O(k))</td></tr>
        <tr><td>space</td><td colspan="2" class="mono">m bits \u2248 1.44 n log<sub>2</sub>(1/p) for rate p</td></tr>
      </tbody>` })),
      p(`With k fixed by the target rate (${bestIntK(bitsPerItem(0.01), 1)} for 1%), that is O(1) per operation, plus the time to hash x once: double hashing computes two hashes of x and derives all k indexes from them. Bloom filters sit in front of the on-disk tables of <b>LevelDB</b>, <b>RocksDB</b>, <b>Cassandra</b> and <b>HBase</b>, so a lookup for a missing key skips the disk read, and content delivery networks use one to avoid caching pages requested only once.`),
      callout('note', 'The hash functions in these figures', `Double hashing (Kirsch and Mitzenmacher): a = FNV-1a(x) mod m and b = 1 + (FNV-1a\u2032(x) mod (m \u2212 1)), where FNV-1a is the 32-bit Fowler\u2013Noll\u2013Vo hash and FNV-1a\u2032 the same hash from a different starting value; then h<sub>i</sub>(x) = (a + i\u00b7b) mod m. Two real hashes give the false positive rate of k independent ones, for the price of two.`),
    );

    root.append(checkpoint(quiz));
  },
};
