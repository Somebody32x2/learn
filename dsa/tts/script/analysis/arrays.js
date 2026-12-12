/** Narration for "Arrays and shifting" (analysis/src/lessons/arrays.js). Format: tts/README.md. */
const INS = 'Inserting into a sorted array';
const REM = 'Removing index 1: everything after it slides left';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'is a row of numbered cells, all the same size',
          say: `An array is a row of numbered cells, all the same size, sitting side by side in memory. Any index is reached in one step: its address is the start, plus i times the cell size. But that speed has a price. The cells can't be pulled apart to make room, so the order of the entries is simply the order of the cells.`,
        },
        {
          at: 'Our running example is a board of the',
          say: `Our running example is a board of the 6 fastest lap times, in seconds, best first, in an array with room for 8. The first n cells hold entries, and the rest are empty. <short pause> Two rules always hold: the entries are in increasing order, and there are no holes between them.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'To add a new time, start at the last entry and walk left',
          say: `To insert a new time, start at the last entry and walk left. Every entry larger than the new key moves one cell right. The first entry that is not larger marks the spot, and the new key goes into the gap just after it. If the array is already full, the worst time falls off first, and a key no better than it is turned away.`,
        },
        {
          figure: INS,
          step: 0,
          say: `Let's insert 50. The array holds 6 of its 8 entries, in increasing order. The blue key above the array is the one waiting to go in.`,
        },
        {
          figure: INS,
          step: 1,
          say: `Start at the last entry, 63. It is larger than 50, so 63 must move one slot to the right, from index 5 to index 6.`,
        },
        {
          figure: INS,
          step: 2,
          say: `63 is now at index 6. That's one shift so far, and slot 5 is free for the moment.`,
        },
        {
          figure: INS,
          step: 3,
          say: `Next, compare with 58. It is also larger than 50, so 58 has to move one slot right, from index 4 to index 5.`,
        },
        {
          figure: INS,
          step: 4,
          say: `58 is shifted to index 5. That makes two shifts so far, and now slot 4 is the free one.`,
        },
        {
          figure: INS,
          step: 5,
          say: `Now 52. Still larger than 50, so 52 moves one slot right as well, from index 3 to index 4.`,
        },
        {
          figure: INS,
          step: 6,
          say: `52 is shifted to index 4. Three shifts so far, and slot 3 is free.`,
        },
        {
          figure: INS,
          step: 7,
          say: `Next comes 47. It is less than or equal to 50, so it stays put, and the new key goes right after it.`,
        },
        {
          figure: INS,
          step: 8,
          say: `50 is written at index 3. Three entries shifted, one for each old entry at index 3 or later: six minus three is three. Try the other buttons too, for example the full array with 45, and watch the worst time fall off the end.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Removing index i leaves a hole',
          say: `Removing works the other way around. Taking out index i leaves a hole, which breaks the no-holes rule. So every later entry slides one cell left, going from front to back, until the hole reaches the end.`,
        },
        {
          figure: REM,
          step: 0,
          say: `Let's remove the entry at index 1, which is 44. Watch how many entries have to move afterward.`,
        },
        {
          figure: REM,
          step: 1,
          say: `44 is out. Slot 1 is now a hole, but the entries must stay contiguous, starting from index 0.`,
        },
        {
          figure: REM,
          step: 2,
          say: `So shift 47 left, from index 2 to index 1. That's one shift so far, and the hole moves to index 2.`,
        },
        {
          figure: REM,
          step: 3,
          say: `Then shift 52 left, from index 3 to index 2. Two shifts so far, and the hole keeps moving right.`,
        },
        {
          figure: REM,
          step: 4,
          say: `Next, shift 58 left, from index 4 to index 3. That makes three shifts so far.`,
        },
        {
          figure: REM,
          step: 5,
          say: `Finally, shift 63 left, from index 5 to index 4. Four shifts so far, and the hole has reached the end.`,
        },
        {
          figure: REM,
          step: 6,
          say: `Done. The 4 entries after index 1 all moved left: six, minus one, minus one, is four. The array now holds 5 entries.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Writing one cell is constant work',
          say: `So what does it cost? Writing one cell is constant work, so the cost is just the number of shifts. With n entries, inserting at index i moves the n minus i entries at i and after. Removing index i moves the n minus one minus i entries after it.`,
        },
        {
          at: 'Shifts to insert at i',
          say: `The table puts numbers on this, with n equal to 6. At index 0, an insert shifts 6 entries and a remove shifts 5. At index 3, it's 3 and 2. And at index 5, the last one, it's just 1 and 0.`,
        },
        {
          at: 'Work at the end of an array is cheap',
          say: `The lesson: position decides the price. Work at the end of an array is cheap, but work at the front moves everything. In the worst case, both insert and remove take time proportional to n. The next chapters make that phrase, proportional to n, precise.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. After that, we'll meet the seven functions used to measure running time.`,
        },
      ],
    },
  ],
};
