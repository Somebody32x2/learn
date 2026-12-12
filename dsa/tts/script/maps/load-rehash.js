/** Narration for "Load factor and rehashing" (maps/src/lessons/load-rehash.js). Format: tts/README.md. */
const GROW = 'Growing the table';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'Under the usual assumption that the hash function',
          say: `Every result about hash tables depends on one number, the load factor, lambda. It is n, the number of entries, over capital N, the number of buckets. Assume the hash function behaves like a random function. Then we can say what an operation costs on average.`,
        },
        {
          at: 'expected probes per search, roughly',
          say: `This table gives the expected probes per search. With separate chaining, it is roughly one plus lambda, and we keep lambda below about 0.9. With open addressing and ideal random probing, it is roughly one over one minus lambda, and we keep lambda below 0.5.`,
        },
        {
          at: 'linear probing does worse because of clustering',
          say: `Put in some numbers. At a load factor of 0.5, open addressing needs about 2 probes. At 0.9, it needs about 10. Linear probing does even worse, because of clustering. <short pause> Both schemes stay big-Oh of one, but only as long as lambda is kept below a constant.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'allocate a new array of about twice the size',
          say: `So when an insertion pushes lambda past the bound, the table rehashes. It allocates a new array about twice the size. The new size is a prime, so mod still spreads the keys well. Then every entry is put in again. You can't copy entries index for index, because each index was computed mod the old N. Defunct markers are dropped along the way.`,
        },
        {
          figure: GROW,
          step: 0,
          say: `Here is a linear probing table with seven slots, holding three keys. We put 23. Its home is 23 mod 7, which is 2, so we start probing there.`,
        },
        {
          figure: GROW,
          step: 1,
          say: `The first probe looks at slot 2. It is empty. So 23 is not already in the table, which means it is a new key.`,
        },
        {
          figure: GROW,
          step: 2,
          say: `Place 23 in slot 2. That took one probe. Now n is 4, and the load factor is 4 over 7, about 0.57.`,
        },
        {
          figure: GROW,
          step: 3,
          say: `But 0.57 is above the bound of 0.5. So the table rehashes. It makes a new array with N equal to 17, a prime about twice 7.`,
        },
        {
          figure: GROW,
          step: 4,
          say: `Every key keeps its hash code. But its bucket was computed mod 7, so it has to be recomputed mod 17. That's why entries can't be copied index for index. Instead, they are reinserted one at a time.`,
        },
        {
          figure: GROW,
          step: 5,
          say: `First, 7. 7 mod 17 is 7, so it goes to index 7. In the old table, it was at index 0.`,
        },
        {
          figure: GROW,
          step: 6,
          say: `Next, 23. 23 mod 17 is 6, so it goes to index 6. In the old table, it was at index 2, where we had just placed it.`,
        },
        {
          figure: GROW,
          step: 7,
          say: `Then 18. 18 mod 17 is 1, so 18 lands at index 1. Its new home has nothing to do with where it sat in the old table.`,
        },
        {
          figure: GROW,
          step: 8,
          say: `Last, 12. 12 mod 17 is 12, so 12 goes to index 12. Four keys, four different slots out of seventeen.`,
        },
        {
          figure: GROW,
          step: 9,
          say: `Done. Four entries in 17 buckets, and the load factor is down to 4 over 17, about 0.24. The old array is garbage now. The rehash took big-Oh of n time, paid for by the n insertions since the last one. Switch the figure to chaining with a bound of 1.2, and watch the keys change places there too.`,
        },
        {
          at: 'Spread over those insertions, it adds',
          say: `Why is that affordable? A rehash costs big-Oh of n, but it happens only after about n over two insertions since the last one. Spread over those insertions, it adds big-Oh of one to each. So put stays big-Oh of one, expected and amortized.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'hash table, worst case',
          say: `This table compares running times. For get, put and remove, an unsorted list takes big-Oh of n. A hash table takes big-Oh of one expected, but big-Oh of n in the worst case. Size and isEmpty are big-Oh of one everywhere. And entrySet, keySet and values take big-Oh of capital N in a hash table, because they visit every bucket.`,
        },
        {
          at: 'keys picked by an attacker who knows the hash function',
          say: `That worst case is real. It happens when many keys collide. The cause can be a weak hash code, or keys picked by an attacker who knows the hash function. Randomized compression makes that much harder: use the multiply, add and divide method, called M A D, with a random multiplier and a random shift. Also, iteration visits all capital N buckets, so a mostly empty table iterates slowly.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: 'Try it',
          say: `Now try it yourself. The table starts with linear probing, 11 slots and 4 keys, a load factor of 0.36. It rehashes when lambda goes above 0.5. Predict each probe sequence before you press play. Try keys that share a home, like 3, 14, 25 and 36. Remove one from the middle of the run, then search for the last.`,
        },
        { sel: '.quiz', say: `Then take the checkpoint. Next up: sorted maps.` },
      ],
    },
  ],
};
