/** Narration for "Bloom filters" (extra/src/lessons/bloom.js). Format: tts/README.md. */
const ADD = 'add: set k = 3 bits per word';
const QUERY = 'query: all k bits 1, or not in S';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'Sometimes the question is only',
          say: `Sometimes the only question is: is x in the set? And the set is too big for fast memory. Think of every key in a database file on disk, every URL a crawler has visited, or every leaked password. A hash table answers exactly, but it stores the items themselves. A Bloom filter, from Burton Bloom in 1970, stores none of them. It keeps about 10 bits per item, and answers either not in S, always right, or maybe in S, wrong a small, tunable fraction of the time.`,
        },
        {
          at: 'That is useful whenever',
          say: `That's useful whenever a no saves real work. A database checks the filter before reading a file from disk, so most lookups for missing keys never touch the disk at all. A maybe just means doing the expensive exact check. A false positive wastes that check, but it never gets the final answer wrong.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'each mapping an item to an index from 0 to m',
          say: `Here's the structure. An array of m bits, all zero, and k hash functions, h zero through h k minus one. Each one maps an item to an index from zero to m minus one. To add x, set the k bits at those indexes to 1. In the figure below, m is 23, k is 3, and five words go in.`,
        },
        { figure: ADD, step: 0, say: `The filter starts empty: 23 bits, all zero, and three hash functions. Nothing is stored yet, so every query would say not in S.` },
        { figure: ADD, step: 1, say: `First, add cat. Hash it three times: 17, 15 and 13.` },
        { figure: ADD, step: 2, say: `Set those three bits to 1. All three were zero. Now 3 of the 23 bits are 1.` },
        { figure: ADD, step: 3, say: `Next, add dog. Its hashes are 17, 9 and 1.` },
        { figure: ADD, step: 4, say: `Bit 17 was already 1, from cat. It simply stays 1, and the filter cannot tell who set it. Now 5 of 23 bits are 1.` },
        { figure: ADD, step: 5, say: `Then owl hashes to 10, 19 and 5.` },
        { figure: ADD, step: 6, say: `All three were fresh zeros, which brings the count to 8.` },
        { figure: ADD, step: 7, say: `Fox hashes to 7, 4 and 1.` },
        { figure: ADD, step: 8, say: `Bit 1 was already set by dog, so now 10 of 23 bits are 1.` },
        { figure: ADD, step: 9, say: `Last, bee hashes to 2, 5 and 8.` },
        { figure: ADD, step: 10, say: `Bit 5 was already set by owl. That leaves 12 of 23 bits set. <short pause> Green marks the bits each add turned from zero to 1. And since 23 is prime, one word's three indexes are always different.` },
      ],
    },
    {
      blocks: [
        {
          at: 'compute the same k indexes and look at those bits',
          say: `To query x, compute the same k indexes and look at those bits. A zero anywhere means x was never added: its add would have set that bit, and bits are never cleared. If all k bits are 1, maybe x was added, or maybe other items set those bits between them.`,
        },
        {
          at: 'possibly a false positive',
          say: `In pseudocode, add loops over the k hash functions and sets each of those bits to 1. Query loops over the same k indexes. The moment it finds a zero, it returns not in S, and that answer is certain. If it gets through all k without a zero, it returns maybe in S, which could be a false positive.`,
        },
        { figure: QUERY, step: 0, say: `Let's query bee. Compute the same three hashes that add would: 2, 5 and 8. Then check those bits one by one.` },
        { figure: QUERY, step: 1, say: `Bit 2 is 1. That proves nothing yet, so keep checking.` },
        { figure: QUERY, step: 2, say: `Bit 5 is 1 too. Both owl and bee set it. Keep checking.` },
        { figure: QUERY, step: 3, say: `Bit 8 is also 1. That was the last of the three.` },
        {
          figure: QUERY,
          step: 4,
          say: `All three bits are 1, so the answer is maybe in S, and bee really is in S. A stored item always gets this answer: its own add set every one of these bits. Now try the other buttons: ant, which is absent, and bat, a false positive, found by trying words until one came back maybe without being added.`,
        },
        {
          at: 'No false negatives, ever',
          say: `This is the key guarantee: no false negatives, ever. Bits only go from zero to 1. Once x is added, its k bits are 1 and stay 1, so every later query for x answers maybe in S. The only possible mistake is the other kind: a false positive, an item never added whose k bits all happen to be set by others.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Assume the hash functions spread items evenly',
          say: `So how often does it lie? Assume the hash functions spread items evenly and independently. One hash misses a given bit with probability 1 minus 1 over m. After n items, that's k n hashes, so the bit is still zero with probability about e raised to the power minus k n over m, where the whole fraction k n over m is the exponent. An absent item passes only if all k of its bits are 1.`,
        },
        {
          at: 'It depends only on k and the ratio m/n',
          say: `That gives the false positive rate. p is about: 1 minus e raised to the power minus k n over m, with that whole fraction in the exponent, and then all of that raised to the power k. It depends only on k and on the ratio m over n, the number of bits per item.`,
        },
        {
          at: 'More hash functions make the test stricter',
          say: `More hash functions make the test stricter, since k bits must all be 1. But each item also sets more bits. Calculus finds the balance at k equals m over n, times the natural log of 2, about 0.69 times m over n. There, exactly half the bits are expected to be 1, and p is one half to the power k.`,
        },
        {
          at: 'bits per item:',
          say: `Turned around, a target rate p needs about 1.44 times log base two of 1 over p bits per item. That's 4.8 bits for 10 percent, 9.6 for 1 percent, and 14.4 for a tenth of a percent. Every 4.8 more bits per item divide the rate by ten.`,
        },
        {
          at: 'Every 4.8 more bits per item divide the rate by ten',
          say: `The table below shows the trade-off for k from 1 to 12. With 10 bits per item, one hash gives 9.5 percent, three give 1.7 percent. The best k is 6.93, so 7 among whole numbers: half the bits are 1, and the rate is 0.82 percent. Past that it climbs again, to 1.4 percent at 12. Fewer hashes make the test too easy; more fill the array with 1s. Try 16 bits per item, and see where the bold row lands.`,
        },
        {
          at: 'Independent of the items',
          say: `Notice what the size does NOT depend on: the items. Only n and the rate you accept. Ten bits per item give about 1 percent whether the items are integers or 2 kilobyte URLs. A hash table storing those URLs would need over a thousand times the space. The price: you cannot get the items back out, or even list them.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'replaces each bit with a small counter',
          say: `A Bloom filter can't delete. Clearing x's bits would clear bits that other items share. In the figure, dog and fox both set bit 1, so clearing it for one would make the other answer not in S: a false negative. A counting Bloom filter replaces each bit with a small counter, typically 4 bits. Add increments its k counters, remove decrements them, and a query checks that all k are above zero. Removing an item never added still corrupts it.`,
        },
        {
          at: 'A filter also cannot grow',
          say: `A filter also cannot grow. m and k are fixed when it's made, and as n passes the planned size, the rate climbs toward 1. To grow, build a bigger filter from the original items, or chain a new filter when the old one is full. That's what scalable Bloom filters do.`,
        },
        {
          at: 'Every operation computes k hashes and touches k bits',
          say: `Now the costs. Every operation computes k hashes and touches k bits, no matter how many items are already stored in the filter.`,
        },
        {
          at: 'stops at the first 0; never a false negative',
          say: `So add is big-Oh of k: it sets k bits. Query is also big-Oh of k; it stops at the first zero, and never gives a false negative. Remove isn't supported, though a counting filter does it in big-Oh of k. And the space is m bits, about 1.44 times n, times log base two of 1 over p, for rate p.`,
        },
        {
          at: 'double hashing computes two hashes of x',
          say: `With k fixed by the target rate, 7 for 1 percent, that's big-Oh of one per operation, plus hashing x once: double hashing computes two hashes and derives all k indexes from them. Bloom filters sit in front of the on-disk tables of LevelDB, RocksDB, Cassandra and HBase, so a lookup for a missing key skips the disk read. Content delivery networks use one to avoid caching pages requested only once.`,
        },
        {
          at: 'The hash functions in these figures',
          say: `The figures use that trick, from Kirsch and Mitzenmacher. Take a: the F N V one A hash of x, mod m. Take b: first reduce a second F N V one A hash, with a different starting value, mod the quantity m minus one, and then add 1. Then hash number i is a plus i times b, all mod m. Two real hashes give the false positive rate of k independent ones, for the price of two.`,
        },
        { sel: '.quiz', say: `Now take the checkpoint. After that, the next chapter is about tries.` },
      ],
    },
  ],
};
