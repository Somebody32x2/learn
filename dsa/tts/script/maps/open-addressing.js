/** Narration for "Open addressing" (maps/src/lessons/open-addressing.js). Format: tts/README.md. */
const PROBE = 'Probe sequences, N = 13';
const DEF = 'Removing from an open-addressed table';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'stores entries directly in the array',
          say: `Open addressing stores entries directly in the array, at most one per slot, with no lists at all. When a key's home slot is taken, it tries other slots in a fixed order, called its probe sequence. Probe number i looks at the home index plus an offset f of i, all mod N. Every operation follows this same sequence, so a later get retraces exactly the steps that put took.`,
        },
        {
          at: 'try the next slot, then the one after',
          say: `There are three common choices for the offset. Linear probing uses f of i equals i: try the next slot, then the one after, wrapping around. Quadratic probing uses i squared, so the offsets are 0, 1, 4, 9, 16, and so on. Each jump is longer than the last.`,
        },
        {
          at: 'a second hash function sets the step',
          say: `Double hashing uses i times a second hash function, which sets the step size. A common choice is q minus the quantity k mod q, for a prime q that is less than N. That step is never zero. <short pause> And with N prime, every step size eventually reaches all N slots.`,
        },
        {
          figure: 'Where probe i goes',
          say: `This table shows the probe sequence for key 31 in a table of size 13. Its home is 31 mod 13, which is 5. Linear probing marches through neighbours: 5, 6, 7, 8. Quadratic jumps further each time: 5, 6, 9, 1, 8, 4, 2, and then 2 again. Double hashing, with q equal to 11, gets a step of 11 minus 9, which is 2, so it visits 5, 7, 9, 11, then wraps to 0.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: PROBE,
          step: 0,
          say: `Now let's watch a real insertion. This table uses linear probing with N equal to 13. The keys 18, 41, 22, 44, 59, 32, 31 and 73 were put in that order. Next, we put 5.`,
        },
        {
          figure: PROBE,
          step: 1,
          say: `First, the home slot. h of 5 is 5 mod 13, which is just 5. The probing starts from there and moves one slot at a time.`,
        },
        {
          figure: PROBE,
          step: 2,
          say: `Probe zero looks at slot 5. It holds 18, which is not 5, so that's a collision. Try the next index in the probe sequence.`,
        },
        {
          figure: PROBE,
          step: 3,
          say: `Probe one looks at slot 6. It holds 44, another collision. Linear probing simply moves on to the very next slot.`,
        },
        {
          figure: PROBE,
          step: 4,
          say: `Probe two looks at slot 7, which holds 59. Still a collision, so the search keeps walking to the right.`,
        },
        {
          figure: PROBE,
          step: 5,
          say: `Probe three looks at slot 8. It holds 32, so that's one more collision. Keep going to the next index.`,
        },
        {
          figure: PROBE,
          step: 6,
          say: `Probe four looks at slot 9, which holds 22. Notice how long this run of full slots has become.`,
        },
        {
          figure: PROBE,
          step: 7,
          say: `Probe five looks at slot 10. It holds 31, yet another collision. Try the next index in the sequence.`,
        },
        {
          figure: PROBE,
          step: 8,
          say: `Probe six looks at slot 11, which holds 73. Still not 5, so we move on one more time.`,
        },
        {
          figure: PROBE,
          step: 9,
          say: `Probe seven reaches slot 12, and it's empty. Had 5 been in the table, the search would have found it before this point. So 5 is a new key.`,
        },
        {
          figure: PROBE,
          step: 10,
          say: `Place 5 in slot 12. That took 8 probes. Now n is 9, and the load factor is 9 over 13, about 0.69. Switch the figure to Quadratic and to Double hashing: compare where 5 ends up, and how many slots it tries.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'A key hashing anywhere into a run lands at its end',
          say: `Linear probing builds primary clusters, long runs of full slots, like the one you just saw. A key that hashes anywhere into a run lands at its end and makes it longer. So long runs grow faster than short ones. Quadratic probing breaks runs up, but keys with the same home still follow one path. That's secondary clustering, and quadratic probing can also miss free slots. Double hashing gives keys with the same home different steps, which avoids both problems.`,
        },
        {
          at: 'That rule makes removal delicate',
          say: `Now removal. A search ends at the first EMPTY slot, because had the key been inserted, it would have stopped there. That rule makes removal delicate. If you empty a slot in the middle of a run, you cut every probe sequence that passes through it. Keys beyond the cut become unreachable.`,
        },
        {
          at: 'So remove leaves a special',
          say: `So remove leaves a special defunct marker instead. A search treats the marker as occupied and keeps going. But put may reuse the first defunct slot it passed, once it knows the key is new.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: DEF,
          step: 0,
          say: `This table uses linear probing with N equal to 11. The keys 3, 14 and 25 all hash to 3, and sit in a run of three slots. Let's remove 14. Its home is 14 mod 11, which is 3.`,
        },
        {
          figure: DEF,
          step: 1,
          say: `Probe zero looks at slot 3. It holds 3, not 14, so that's a collision. Try the next index in the probe sequence.`,
        },
        {
          figure: DEF,
          step: 2,
          say: `Probe one looks at slot 4, and it holds 14. Found it. Now the question is what to leave behind in that slot.`,
        },
        {
          figure: DEF,
          step: 3,
          say: `Replace 14 with a defunct marker, not with an empty slot. A later search whose probe sequence ran through slot 4 must keep going past it. The table now holds 3 entries.`,
        },
        {
          figure: DEF,
          step: 4,
          say: `Here's why that matters. Now we get 25. Its home is 25 mod 11, which is 3, the same home as before.`,
        },
        {
          figure: DEF,
          step: 5,
          say: `Probe zero looks at slot 3. It holds 3, not 25, so that's a collision. Move on to the next index.`,
        },
        {
          figure: DEF,
          step: 6,
          say: `Probe one hits slot 4, the defunct marker. Something was removed here, so 25 could still be further along. Keep probing. An empty slot here would have wrongly ended the search.`,
        },
        {
          figure: DEF,
          step: 7,
          say: `Probe two looks at slot 5, and it holds 25. Found, in 3 probes. Now try the other option in the figure: remove 14, then put 36, and watch put reuse the defunct slot.`,
        },
        {
          at: 'Defunct markers never stop a search',
          say: `One warning: markers pile up. Defunct markers never stop a search, so a table that saw many removals has long probe sequences, even if n is small. Rehashing, in the next chapter, drops them all.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. Next, we'll look at the load factor, and how rehashing keeps probe sequences short.`,
        },
      ],
    },
  ],
};
