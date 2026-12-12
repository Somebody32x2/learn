/** Narration for "Sorted maps" (maps/src/lessons/sorted-maps.js). Format: tts/README.md. */
const QUERY = 'One binary search answers every nearest-key query';
const UPDATE = 'Updates shift the array';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'A hash table scatters keys on purpose',
          say: `A hash table scatters keys on purpose, so it can't answer questions about ORDER. Which train leaves next after ten twenty-six? Which price is the closest one under a budget? Which events fall between two dates? A sorted map keeps the map ADT, with get, put and remove, and adds a set of order-based methods.`,
        },
        {
          at: 'the smallest, the largest key',
          say: `firstEntry and lastEntry give the smallest and the largest key. ceilingEntry of k gives the least key that is at least k, and floorEntry the greatest key that is at most k. higherEntry and lowerEntry are the strict versions: the least key greater than k, and the greatest key less than k. And subMap returns every key from k one up to, but not including, k two, in order.`,
        },
        {
          at: 'Each returns null when no such key exists',
          say: `Each of these returns null when no such key exists. And iteration, through keySet or entrySet, now goes in increasing key order.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: ['A sorted array and binary search', 'Store the entries in an array sorted by key'],
          say: `The simplest way to build one is a sorted array. Store the entries in an array sorted by key. Binary search keeps a range, from lo to hi, that must contain k if k is anywhere. It compares k with the middle entry and throws half the range away.`,
        },
        {
          at: 'When k is missing the range empties',
          say: `When k is missing, the range empties with lo one past hi. And lo is exactly where k would be inserted: the index of the first larger key. Every query is a small step from there. Ceiling is index lo, floor is index lo minus one. Higher and lower give the same answers as ceiling and floor, except when k itself is present.`,
        },
        {
          figure: QUERY,
          step: 0,
          say: `The keys here are bus departure minutes: 4, 11, 19, 23, 30, 38, 45, 52 and 57. Let's run ceilingEntry of 26, the least key that is at least 26. Binary search starts over indexes 0 to 8.`,
        },
        {
          figure: QUERY,
          step: 1,
          say: `mid is the floor of zero plus eight, over two, which is 4. The key there is 30, bigger than 26, so 26 can only be to the left. hi becomes 3.`,
        },
        {
          figure: QUERY,
          step: 2,
          say: `Now mid is 1. The key is 11, smaller than 26, so 26 can only be to the right. lo becomes 2.`,
        },
        {
          figure: QUERY,
          step: 3,
          say: `mid is 2. The key is 19, still smaller than 26. Move right: lo becomes 3.`,
        },
        {
          figure: QUERY,
          step: 4,
          say: `mid is 3. The key is 23, smaller than 26 again. lo becomes 4.`,
        },
        {
          figure: QUERY,
          step: 5,
          say: `Now lo is 4 and hi is 3: the range is empty, so 26 is not here. Index 4 is where it would go. 30 there is the first key larger than 26, and 23 at index 3 is the last key smaller.`,
        },
        {
          figure: QUERY,
          step: 6,
          say: `So ceilingEntry of 26 returns 30, at index 4. <short pause> Now pick floor of 26 in the figure: the same search, and the answer is just one step left of lo. Then try the other queries too.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: UPDATE,
          step: 0,
          say: `So queries are fast. What about updates? Let's put 14 into the same array. First, a binary search over indexes 0 to 8 to find its spot.`,
        },
        {
          figure: UPDATE,
          step: 1,
          say: `mid is 4. The key is 30, bigger than 14, so 14 can only be to the left. hi becomes 3.`,
        },
        {
          figure: UPDATE,
          step: 2,
          say: `mid is 1. The key is 11, smaller than 14, so go right. lo becomes 2.`,
        },
        {
          figure: UPDATE,
          step: 3,
          say: `mid is 2. The key is 19, bigger than 14, so go left. hi becomes 1.`,
        },
        {
          figure: UPDATE,
          step: 4,
          say: `lo is 2 and hi is 1: 14 is not here. Index 2 is where it would go. 19 there is the first key larger than 14, and 11 at index 1 is the last key smaller.`,
        },
        {
          figure: UPDATE,
          step: 5,
          say: `14 belongs at index 2. But that slot is taken, so first the 7 entries from index 2 on must each shift one slot to the right.`,
        },
        {
          figure: UPDATE,
          step: 6,
          say: `Inserted at index 2, after 7 shifts. The search was big-Oh of log n, but the shifting is big-Oh of n in the worst case. Try remove of 19 too: closing the gap moves every later entry in the same way.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'firstEntry, lastEntry, size',
          say: `Here are the costs for a sorted array. get, ceiling, floor, higher and lower are binary searches: big-Oh of log n. firstEntry, lastEntry and size are big-Oh of one. subMap with s results is big-Oh of log n plus s: one search, then a walk. But put and remove are big-Oh of n, because of the shifting.`,
        },
        {
          at: 'When to use which',
          say: `So when should you use which? A sorted array suits a map that's built once and queried often, like a lookup table or a price list. If updates are frequent, a balanced search tree gives big-Oh of log n for everything. And if order is never needed, a hash table gives big-Oh of one expected.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. Next up: sets, multisets and multimaps.`,
        },
      ],
    },
  ],
};
