import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { fromKeys, get, put, remove, tableFrame, probeSequence, h as home, h2, slotId, NAMES } from '../model/hashtable.js';

const section = (title) => h('h2', { class: 'reveal', html: title });

/* ---------- figure: one insertion under each scheme ---------- */

const N = 13;
const KEYS = [18, 41, 22, 44, 59, 32, 31, 73];
const NEXT = 5; // 5 mod 13 = 5, already taken: every scheme probes differently
const table = (scheme) => fromKeys({ scheme, N }, KEYS);

function probeFigure() {
  let scheme = 'linear';
  let player;
  const host = h('div');
  const frames = () => {
    const t = table(scheme);
    const build = [tableFrame(t, { caption: `${NAMES[scheme]}: keys ${KEYS.join(', ')} put in that order. Next: put(${NEXT}).` })];
    return [...build, ...put(t, NEXT, undefined, { rehash: false }).frames];
  };
  const fig = figure(
    {
      title: 'Probe sequences, N = 13',
      wide: true,
      tools: [segmented([
        { value: 'linear', label: 'Linear' },
        { value: 'quadratic', label: 'Quadratic' },
        { value: 'double', label: 'Double hashing' },
      ], scheme, (v) => ((scheme = v), player.load(frames())), { label: 'Probing scheme' })],
      note: 'The pills i=0, i=1, \u2026 number the probes in order. Compare where the same key ends up under each scheme, and how many slots it tries.',
    },
    host,
  );
  player = new Player(host, { frames: frames(), view: { height: 200 } });
  return fig;
}

/* ---------- figure: the first probes of one key, all three schemes at once ---------- */

function sequenceFigure() {
  const out = h('div', { class: 'table-wrap' });
  const t = (scheme) => fromKeys({ scheme, N }, []);
  const K = 31;
  const row = (scheme) => `<tr><td>${NAMES[scheme]}</td><td class="mono">${probeSequence(t(scheme), K, 8).join(', ')}, \u2026</td></tr>`;
  out.innerHTML = `<table><thead><tr><th>Scheme</th><th>A-index of probe i = 0, 1, 2, \u2026 for k = ${K}</th></tr></thead><tbody>
    ${row('linear')}${row('quadratic')}${row('double')}</tbody></table>
    <p>h(${K}) = ${K} mod ${N} = ${home(t('linear'), K)}. Double hashing uses q = ${t('double').q}, so its step is h\u2032(${K}) = ${t('double').q} \u2212 (${K} mod ${t('double').q}) = ${h2(t('double'), K)}.</p>`;
  return figure({ title: 'Where probe i goes', wide: true, note: 'Linear marches through neighbours; quadratic jumps further each time; double hashing uses a key-dependent step.' }, out);
}

/* ---------- figure: deletion and the defunct marker ---------- */

const DEL = fromKeys({ scheme: 'linear', N: 11 }, [3, 14, 25, 5]);

function defunctFigure() {
  let op = 'marker';
  let player;
  const host = h('div');
  const OPS = {
    marker: () => {
      const r = remove(DEL, 14);
      return [...r.frames, ...get(r.table, 25).frames];
    },
    reuse: () => {
      const r = remove(DEL, 14);
      return put(r.table, 36, undefined, { rehash: false }).frames;
    },
  };
  const fig = figure(
    {
      title: 'Removing from an open-addressed table',
      wide: true,
      tools: [segmented([{ value: 'marker', label: 'remove(14), then get(25)' }, { value: 'reuse', label: 'remove(14), then put(36)' }], op, (v) => ((op = v), player.load(OPS[op]())), { label: 'Sequence' })],
      note: 'Linear probing, N = 11. 3, 14 and 25 all hash to 3 and sit in a run of three slots.',
    },
    host,
  );
  player = new Player(host, { frames: OPS[op](), view: { height: 200 } });
  return fig;
}

/* ---------- checkpoint ---------- */

const QN = 11;
const Q_KEYS = [22, 1, 13, 11, 24];
const QL = fromKeys({ scheme: 'linear', N: QN }, Q_KEYS);
const Q_K = 33;
const qPut = put(QL, Q_K, undefined, { rehash: false });
const QQ = fromKeys({ scheme: 'quadratic', N: QN }, Q_KEYS);
const qqPut = put(QQ, Q_K, undefined, { rehash: false });
const QD = fromKeys({ scheme: 'double', N: QN }, Q_KEYS);
const qdPut = put(QD, Q_K, undefined, { rehash: false });
const slots = (t) => t.slots.map((s, i) => `${i}:${s ? s.key : '\u2013'}`).join(' ');

const quiz = [
  {
    type: 'pick',
    id: 'open-addressing.linear',
    prompt: `Linear probing, N = ${QN}, keys ${Q_KEYS.join(', ')} put in that order. Click the slots put(${Q_K}) probes, in order.`,
    ordered: true,
    build: () => ({
      frame: tableFrame(QL),
      answer: qPut.probes.map((pr) => slotId(QL, pr.j)),
      after: qPut.frames.at(-1),
    }),
    view: { height: 160 },
    explain: `h(${Q_K}) = ${home(QL, Q_K)}. The probes visit ${qPut.probes.map((pr) => `A[${pr.j}]`).join(', ')}; ${Q_K} lands in <b>A[${qPut.index}]</b> after ${qPut.probes.length} probes. Keys that hash to different homes still block each other once their runs merge: that is <b>primary clustering</b>.`,
  },
  {
    type: 'input',
    id: 'open-addressing.quadratic',
    prompt: `Same keys, quadratic probing (A[(h(k) + i\u00b2) mod ${QN}]). Table: ${slots(QQ)}. Which index does put(${Q_K}) use?`,
    answers: [String(qqPut.index)],
    placeholder: 'index',
    explain: `Probes: ${qqPut.probes.map((pr) => `i = ${pr.i} \u2192 ${pr.j}`).join(', ')}. The first free slot is <b>${qqPut.index}</b>.`,
  },
  {
    type: 'input',
    id: 'open-addressing.double',
    prompt: `Same keys, double hashing with q = ${QD.q}: step h\u2032(k) = ${QD.q} \u2212 (k mod ${QD.q}). Table: ${slots(QD)}. Which index does put(${Q_K}) use?`,
    answers: [String(qdPut.index)],
    placeholder: 'index',
    explain: `h(${Q_K}) = ${home(QD, Q_K)} and h\u2032(${Q_K}) = ${h2(QD, Q_K)}. Probes: ${qdPut.probes.map((pr) => `i = ${pr.i} \u2192 ${pr.j}`).join(', ')}. It goes in <b>A[${qdPut.index}]</b>.`,
  },
  {
    type: 'mcq',
    id: 'open-addressing.defunct',
    prompt: 'Why does remove put a defunct marker in the slot instead of making it empty (null)?',
    choices: [
      'So that size() can count removed entries',
      'A search stops at an empty slot; an empty hole would hide every key whose probe sequence passed through it',
      'Because null is not allowed in an array',
      'So that the same key can never be inserted again',
    ],
    answer: 1,
    explain: 'A search ends at the first empty slot, since a key would have been placed there or earlier. If removal left a true hole in the middle of a probe sequence, keys placed further along would become unreachable. A defunct marker says "keep probing" to a search, and "free" to an insertion.',
  },
  {
    type: 'mcq',
    id: 'open-addressing.quad-fail',
    prompt: 'With quadratic probing, can put fail even though the table still has empty slots?',
    choices: ['No, never', 'Yes: the sequence h(k) + i\u00b2 may visit only some of the indices', 'Only with double hashing', 'Only if N is prime'],
    answer: 1,
    explain: 'The squares mod N take only some values: for prime N, about half the indices. If those are all full, the insertion fails while other slots are free. With N prime and \u03bb < 1/2 quadratic probing always finds a slot, one more reason to keep \u03bb low.',
  },
];

export default {
  id: 'open-addressing',
  title: 'Open addressing',
  group: 'Hash tables',
  blurb: 'One entry per slot: a colliding key probes other slots in a fixed order. Linear, quadratic and double hashing, and why removal leaves a marker.',
  quiz,
  render(root) {
    root.append(
      p('<b>Open addressing</b> stores entries directly in the array, at most one per slot, with no lists. When a key\u2019s home slot A[h(k)] is taken, it tries other slots in a fixed order, its <b>probe sequence</b>: probe i = 0, 1, 2, \u2026 looks at A[(h(k) + f(i)) mod N]. Every operation follows the same sequence, so a later get retraces the steps put took.'),
      h('ul', { class: 'reveal', html: `
        <li><b>Linear probing</b>, f(i) = i: try the next slot, then the one after, wrapping around.</li>
        <li><b>Quadratic probing</b>, f(i) = i\u00b2: offsets 0, 1, 4, 9, 16, \u2026</li>
        <li><b>Double hashing</b>, f(i) = i\u00b7h\u2032(k): a second hash function sets the step. A common choice is h\u2032(k) = q \u2212 (k mod q) for a prime q < N. It is never 0, and with N prime every step reaches all N slots.</li>` }),
    );
    root.append(sequenceFigure());
    root.append(probeFigure());

    root.append(section('Clustering'));
    root.append(
      p('Linear probing builds <b>primary clusters</b>: long runs of full slots. A key hashing anywhere into a run lands at its end and makes it longer, so long runs grow faster than short ones. Quadratic probing breaks runs up but keys with the same home still follow one path (<b>secondary clustering</b>), and it can miss free slots. Double hashing gives keys with the same home different steps, which avoids both.'),
    );

    root.append(section('Removal and the defunct marker'));
    root.append(
      p('A search ends at the first <b>empty</b> slot: had the key been inserted, it would have stopped there. That rule makes removal delicate. Emptying a slot in the middle of a run cuts every probe sequence through it, and keys beyond the cut become unreachable.'),
      p('So remove leaves a special <b>defunct</b> marker (DEF). A search treats it as occupied and keeps going; put may reuse the first defunct slot it passed, once it knows the key is new.'),
    );
    root.append(defunctFigure());
    root.append(
      callout('warn', 'Markers pile up', 'Defunct markers never stop a search, so a table that saw many removals has long probe sequences even if n is small. Rehashing (next chapter) drops them all.'),
    );

    root.append(checkpoint(quiz));
  },
};
