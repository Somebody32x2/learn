import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { LAPS, CAP, fromKeys, keysOf, insertSorted, removeAt, insertShifts, removeShifts } from '../model/arrays.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const BOARD = fromKeys(LAPS);
const FULL = insertSorted(insertSorted(BOARD, 49, { frames: false }).arr, 55, { frames: false }).arr;

function insertFigure() {
  const OPTS = [
    { value: 'mid', label: 'Insert 50', run: () => insertSorted(BOARD, 50) },
    { value: 'front', label: 'Insert 39', run: () => insertSorted(BOARD, 39) },
    { value: 'end', label: 'Insert 66', run: () => insertSorted(BOARD, 66) },
    { value: 'full', label: 'Full: 45', run: () => insertSorted(FULL, 45) },
  ];
  let cur = 'mid';
  let player;
  const host = h('div');
  const frames = () => OPTS.find((o) => o.value === cur).run().frames;
  const fig = figure(
    {
      title: 'Inserting into a sorted array',
      wide: true,
      note: 'Blue above the array: the key waiting to go in. Outlined: the entry it is compared with. Dark: an entry that just shifted. Green: the new entry in place. Red: an entry falling off a full array.',
      tools: [segmented(OPTS.map(({ value, label }) => ({ value, label })), cur, (v) => ((cur = v), player.load(frames())), { label: 'Which insert' })],
    },
    host,
  );
  player = new Player(host, { frames: frames(), view: { height: 200 } });
  return fig;
}

function removeFigure() {
  const host = h('div');
  const fig = figure({ title: 'Removing index 1: everything after it slides left', wide: true }, host);
  new Player(host, { frames: removeAt(BOARD, 1).frames, view: { height: 200 } });
  return fig;
}

function costTable() {
  const n = LAPS.length;
  const rows = [0, Math.floor(n / 2), n - 1].map((i) => `<tr><td class="mono">${i}</td><td class="mono">${insertShifts(n, i)}</td><td class="mono">${removeShifts(n, i)}</td></tr>`);
  return h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Index i (n = ${n})</th><th>Shifts to insert at i</th><th>Shifts to remove i</th></tr></thead><tbody>${rows.join('')}</tbody>` }));
}

/* ---------- checkpoint ---------- */

const qIns = insertSorted(BOARD, 46, { frames: false });
const qRem = removeAt(BOARD, 0, { frames: false });
const qFull = insertSorted(FULL, 60, { frames: false });
const qRej = insertSorted(FULL, 70, { frames: false });

const quiz = [
  {
    type: 'input',
    id: 'arrays.insert',
    prompt: `The array holds ${keysOf(BOARD).join(', ')} (capacity ${CAP}). How many entries shift when 46 is inserted in order?`,
    answers: [String(qIns.shifts)],
    placeholder: 'shifts',
    explain: `46 belongs at index ${qIns.index}, so every entry from index ${qIns.index} to ${LAPS.length - 1} moves one slot right: ${LAPS.length} \u2212 ${qIns.index} = <b>${qIns.shifts}</b>. Entries before index ${qIns.index} stay put.`,
  },
  {
    type: 'input',
    id: 'arrays.remove',
    prompt: `Same array, ${keysOf(BOARD).join(', ')}. How many entries shift when the entry at index 0 is removed?`,
    answers: [String(qRem.shifts)],
    placeholder: 'shifts',
    explain: `Every later entry slides left to close the hole: n \u2212 1 \u2212 0 = <b>${qRem.shifts}</b>. Removing the front is the worst case.`,
  },
  {
    type: 'mcq',
    id: 'arrays.full',
    prompt: `A full array of capacity ${CAP} holds ${keysOf(FULL).join(', ')}. After inserting 60 in order, what are its contents?`,
    choices: [
      keysOf(qFull.arr).join(', '),
      keysOf(FULL).join(', '),
      [...keysOf(FULL).slice(1), 60].sort((a, b) => a - b).join(', '),
      [...keysOf(FULL), 60].sort((a, b) => a - b).join(', '),
    ].map((s) => `<span class="mono">${s}</span>`),
    answer: 0,
    explain: `The array has no free slot, and 60 beats the last entry, ${qFull.dropped.key}, so ${qFull.dropped.key} falls off and 60 takes its place in order. The best time, ${FULL[0].key}, is never the one that goes. (A key of 70 would be rejected: ${qRej.rejected ? 'no better than the last entry, so nothing moves' : ''}.)`,
  },
  {
    type: 'mcq',
    id: 'arrays.worst',
    prompt: 'For a sorted array of n entries, what is the worst-case number of shifts for one insert?',
    choices: ['1', 'log n', 'n', 'n\u00b2'],
    answer: 2,
    explain: 'A new smallest key goes to index 0, and all n entries move right one slot. That is proportional to n, so insertion is O(n) in the worst case, and so is removal from the front.',
  },
];

export default {
  id: 'arrays',
  title: 'Arrays and shifting',
  group: 'Foundations',
  blurb: 'Keep a sorted array of best lap times: inserting and removing means shifting neighbors, and the shifts grow with n.',
  quiz,
  render(root) {
    root.append(
      p('An <b>array</b> is a row of numbered cells, all the same size, sitting next to each other in memory. Index i is reached in one step, wherever it is: the address is the start plus i times the cell size. That speed has a price. The cells cannot be pulled apart to make room, so the order of the entries is the order of the cells.'),
      p(`Our running example is a board of the ${LAPS.length} fastest lap times in seconds, smallest (best) first, in an array with room for ${CAP}. The first n cells hold entries and the rest are empty. Two rules hold at all times: the entries are in increasing order, and there are no holes between them.`),
    );
    root.append(section('Insert: shift, then write'));
    root.append(
      p('To add a new time, start at the last entry and walk left. Every entry larger than the new key moves one cell right; the first entry that is not larger marks the spot. The new key goes into the gap just after it. If the array is already full, the worst time falls off first, and a key no better than it is turned away.'),
      insertFigure(),
    );
    root.append(section('Remove: take out, then close the gap'));
    root.append(
      p('Removing index i leaves a hole, which breaks the no-holes rule. Every later entry slides one cell left, in order from front to back, until the hole is at the end.'),
      removeFigure(),
    );
    root.append(section('What it costs'));
    root.append(
      p('Writing one cell is constant work, so the cost of these operations is the number of shifts. With n entries, inserting at index i moves the n \u2212 i entries at i and after; removing index i moves the n \u2212 1 \u2212 i entries after it.'),
      costTable(),
      callout('key', 'Position decides the price', 'Work at the end of an array is cheap, work at the front moves everything. In the worst case both insert and remove cost time proportional to n. The next chapters make "proportional to n" precise.'),
    );
    root.append(checkpoint(quiz));
  },
};
