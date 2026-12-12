/** Narration for "Separate chaining" (maps/src/lessons/chaining.js). Format: tts/README.md. */
const CHAIN = 'Separate chaining, N = 11, h(k) = k mod 11';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'The simplest answer to collisions: let every bucket',
          say: `Two keys can hash to the same bucket. The simplest answer to these collisions is to let every bucket hold a small map of its own: a list of all the entries whose hash value is that bucket's index. This is called separate chaining. A collision just makes one list a little longer.`,
        },
        {
          at: 'replace the value if k is there, otherwise add',
          say: `Each operation stays inside one list. For get, compute j, the hash of k, and scan bucket j's list for k. For put, scan the same list. If k is there, replace its value. Otherwise, add the new entry to the list. For remove, scan the list and unlink k's entry. <short pause> Nothing anywhere else in the table changes.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: CHAIN,
          step: 0,
          say: `Here N is 11, and h of k is k mod 11. We build the table one key at a time. 12 mod 11 is 1, so 12 goes to the end of bucket 1's list. Now n is 1, and the load factor, n over N, is 1 over 11, about 0.09.`,
        },
        {
          figure: CHAIN,
          step: 1,
          say: `Next comes 44. It hashes to bucket 0, so it is added to the end of bucket 0's list. Now n is 2, and the load factor is 2 over 11, about 0.18.`,
        },
        {
          figure: CHAIN,
          step: 2,
          say: `13 hashes to bucket 2, so it goes to the end of bucket 2's list. Now n is 3, and the load factor is 3 over 11, about 0.27.`,
        },
        {
          figure: CHAIN,
          step: 3,
          say: `Here is the first collision. 88 also hashes to 0, so it is added to the end of bucket 0's list, which now holds two keys. Now n is 4, and the load factor is 4 over 11, about 0.36.`,
        },
        {
          figure: CHAIN,
          step: 4,
          say: `23 hashes to bucket 1, the bucket 12 is already in. That's no problem: 23 just joins the end of that list, which now holds two keys. Now n is 5, and the load factor is 5 over 11, about 0.45.`,
        },
        {
          figure: CHAIN,
          step: 5,
          say: `94 hashes to bucket 6 and goes to the end of its list. Now n is 6, and the load factor is 6 over 11, about 0.55. That is more than half.`,
        },
        {
          figure: CHAIN,
          step: 6,
          say: `11 hashes to 0 as well, so bucket 0's list grows to three keys, all of which hash to 0. Now n is 7, and the load factor is 7 over 11, about 0.64.`,
        },
        {
          figure: CHAIN,
          step: 7,
          say: `39 hashes to bucket 6, so it joins 94 there. That list now holds two keys. Now n is 8, and the load factor is 8 over 11, about 0.73.`,
        },
        {
          figure: CHAIN,
          step: 8,
          say: `Finally, 20 goes to bucket 9. The table holds 9 entries, and the load factor is 9 over 11, about 0.82. Each bucket points to its own list, and only one list is ever searched. Try the get of 45, or the remove of 88, and watch a single list being scanned.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: ['How long is a chain?', 'is the average number of entries per bucket'],
          say: `So how long is a chain? The load factor, lambda, equals n over N. It is the average number of entries per bucket. If the hash function spreads keys like a uniform random function, the chain a search scans has expected length about lambda. So get, put and remove take big-Oh of one plus lambda expected time. If lambda stays below a constant, that is big-Oh of one. The figure's table has lambda of 9 over 11, about 0.82, with 9 entries spread over 5 buckets.`,
        },
        {
          at: 'a poor hash function, or keys chosen to collide',
          say: `But the WORST case is still big-Oh of n. A poor hash function, or keys chosen on purpose to collide, can put every entry in one chain. A search then scans them all.`,
        },
        {
          at: 'Chaining needs extra memory for list nodes',
          say: `Chaining needs extra memory for the list nodes. In return, it never runs out of room, and a removal is a plain unlink. Long chains slow down only the keys inside them. Java's HashMap uses chaining, and it turns a very long chain into a small balanced tree.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. Next, open addressing stores every entry directly in the array, with no lists at all.`,
        },
      ],
    },
  ],
};
