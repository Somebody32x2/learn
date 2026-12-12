/** Narration for "Bottom-up heap construction" (heaps/src/lessons/bottom-up.js). Format: tts/README.md. */
const BUILD = 'Bottom-up construction: downheap from the last internal node back to the root';
const BOUND = 'Most swaps per node: bottom-up versus n inserts';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'A heap built by n inserts into an empty heap',
          say: `Building a heap with n inserts into an empty heap costs big-Oh of log n per insert, so big-Oh of n log n in all. But often every key is known before the first removeMin. Think of a batch of jobs read from a file, or the first phase of heap-sort, in the next chapter. Then we can build the heap bottom-up, in big-Oh of n time.`,
        },
        {
          at: 'Store the n keys in the array in the order given',
          say: `Here is the idea. Store the n keys in the array in the order given. The tree shape is already right, because it depends only on n. Only the keys are out of order. Every leaf, from index floor of n over two up to n minus one, is already a heap of one key.`,
        },
        {
          at: 'Store the n keys in the array in the order given',
          say: `Now visit the other positions BACKWARD, starting at the last internal node, the parent of n minus one, and ending at the root, index zero. When position j gets its turn, both subtrees under it are heaps already. So one call of downheap on j sinks its key into place, and merges the two subtrees into one heap.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: BUILD,
          step: 0,
          say: `Here are 15 keys in the order given, not yet a heap. Indices 7 to 14 are leaves, because two j plus one is at least 15 there, and a single key is already a heap. The faded keys are still waiting for their turn.`,
        },
        {
          figure: BUILD,
          step: 1,
          say: `The first call is downheap at index 6, the last internal node. The subtrees under it, with roots 20 and 10, are heaps already, so only the key 2 can be out of place. Sinking it merges them into a heap of 3 keys.`,
        },
        {
          figure: BUILD,
          step: 2,
          say: `Its children are 20 and 10, and the smaller is 10. 10 is at least 2, so heap order already holds. Stop, with zero swaps.`,
        },
        {
          figure: BUILD,
          step: 3,
          say: `Next, downheap at index 5. The subtrees under it have roots 14 and 3, both heaps already, so only 18 can be out of place. Down-heap it to make a heap of 3 keys.`,
        },
        {
          figure: BUILD,
          step: 4,
          say: `Its children are 14 and 3. The smaller is 3, and 3 is less than 18, so swap with 3. It has to be the smaller child, since 3 also becomes the parent of 14.`,
        },
        {
          figure: BUILD,
          step: 5,
          say: `So 3 moves up to index 5, and 18 moves down one level, to index 12, which is a leaf position.`,
        },
        {
          figure: BUILD,
          step: 6,
          say: `18 is at a leaf, index 12, with nothing below it to compare against. Stop. That call made one swap.`,
        },
        {
          figure: BUILD,
          step: 7,
          say: `Now downheap at index 4. Its subtrees have roots 25 and 6, heaps already, so only 13 can be out of place. Down-heap it to merge them into a heap of 3 keys.`,
        },
        {
          figure: BUILD,
          step: 8,
          say: `Its children are 25 and 6. The smaller is 6, and 6 is less than 13, so swap with 6. Again the smaller child, because 6 becomes the parent of 25 too.`,
        },
        {
          figure: BUILD,
          step: 9,
          say: `6 moves up to index 4, and 13 moves down to index 10, one level lower, at the bottom of the tree.`,
        },
        {
          figure: BUILD,
          step: 10,
          say: `13 is at a leaf, index 10, so there is nothing below it. Stop. One swap for this call.`,
        },
        {
          figure: BUILD,
          step: 11,
          say: `Next, downheap at index 3, the last node on this level. Its subtrees have roots 11 and 7, both heaps, so only 4 can be out of place.`,
        },
        {
          figure: BUILD,
          step: 12,
          say: `Its children are 11 and 7, and the smaller is 7. 7 is at least 4, so heap order holds. Stop, with zero swaps. The level above the leaves is now four small heaps of 3 keys each.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: BUILD,
          step: 13,
          say: `One level up. downheap at index 2: its subtrees, with roots 3 and 2, are the heaps we just built, so only 21 can be out of place. Sinking it merges them into a heap of 7 keys.`,
        },
        {
          figure: BUILD,
          step: 14,
          say: `Its children are 3 and 2. The smaller is 2, and 2 is less than 21, so swap with 2. It must be the smaller child, because 2 becomes the parent of 3 as well.`,
        },
        {
          figure: BUILD,
          step: 15,
          say: `2 moves up to index 2, and 21 moves down to index 6. It is not at a leaf yet, so keep going.`,
        },
        {
          figure: BUILD,
          step: 16,
          say: `Now its children are 20 and 10. The smaller is 10, which is less than 21, so swap with 10. 10 becomes the parent of 20 too, so it must be the smaller one.`,
        },
        {
          figure: BUILD,
          step: 17,
          say: `10 moves up to index 6, and 21 moves down to index 14, the very last position in the array.`,
        },
        {
          figure: BUILD,
          step: 18,
          say: `21 is at a leaf, index 14, with nothing below it. Stop. This call made two swaps, one per level below index 2.`,
        },
        {
          figure: BUILD,
          step: 19,
          say: `Next, downheap at index 1. Its subtrees have roots 4 and 6, heaps already, so only 9 can be out of place. Down-heap it to merge them into a heap of 7 keys.`,
        },
        {
          figure: BUILD,
          step: 20,
          say: `Its children are 4 and 6. The smaller is 4, and 4 is less than 9, so swap with 4, since 4 becomes the parent of 6 too.`,
        },
        {
          figure: BUILD,
          step: 21,
          say: `4 moves up to index 1, and 9 moves down to index 3. There is still a level below it, so we compare again.`,
        },
        {
          figure: BUILD,
          step: 22,
          say: `Its children are 11 and 7. The smaller is 7, and 7 is less than 9, so swap with 7. 7 becomes the parent of 11, so it must be the smaller.`,
        },
        {
          figure: BUILD,
          step: 23,
          say: `7 moves up to index 3, and 9 moves down to index 8, which is on the bottom level of the tree.`,
        },
        {
          figure: BUILD,
          step: 24,
          say: `9 is at a leaf, index 8, with nothing below it. Stop. Two swaps. Now both halves of the tree are heaps of 7 keys.`,
        },
        {
          figure: BUILD,
          step: 25,
          say: `Last call: downheap at the root, index zero. Its subtrees, with roots 4 and 2, are heaps already, so only 16 can be out of place. Sinking it merges everything into one heap of 15 keys.`,
        },
        {
          figure: BUILD,
          step: 26,
          say: `Its children are 4 and 2. The smaller is 2, and 2 is less than 16, so swap with 2. 2 becomes the parent of 4 too, so it must be the smaller.`,
        },
        {
          figure: BUILD,
          step: 27,
          say: `2 moves up to the root, index zero, and 16 moves down to index 2. It still has children, so keep sinking.`,
        },
        {
          figure: BUILD,
          step: 28,
          say: `Its children are 3 and 10. The smaller is 3, and 3 is less than 16, so swap with 3, which becomes the parent of 10 as well.`,
        },
        {
          figure: BUILD,
          step: 29,
          say: `3 moves up to index 2, and 16 moves down to index 5. One more level to check below it.`,
        },
        {
          figure: BUILD,
          step: 30,
          say: `Its children are 14 and 18. The smaller is 14, and 14 is less than 16, so swap with 14, which becomes the parent of 18 too.`,
        },
        {
          figure: BUILD,
          step: 31,
          say: `14 moves up to index 5, and 16 moves down to index 11, on the bottom level.`,
        },
        {
          figure: BUILD,
          step: 32,
          say: `16 is at a leaf, index 11, with nothing below it. Stop. Three swaps, the full height of the tree.`,
        },
        {
          figure: BUILD,
          step: 33,
          say: `Done, after 7 downheap calls: a heap, with 9 swaps in all. The worst case for 15 keys is the sum of the subtree heights, 11. Inserting the same keys one at a time takes 15 swaps here, and up to 34 in the worst case. Try switching the input to Decreasing keys and play it again.`,
        },
        {
          at: 'Small heaps first, merged pairwise',
          say: `Notice the pattern. Going backward through the array is going bottom-up through the tree. The level above the leaves makes heaps of 3 keys, the next level makes heaps of 7, and the root merges the last two halves into one heap. On the mixed keys, bottom-up made 9 swaps; inserting them one by one makes 15.`,
        },
        {
          at: 'Going forward from the root breaks that',
          say: `And the order really matters. downheap on j assumes the subtrees under j are already heaps. Going forward from the root breaks that. On the same 15 keys, downheap at zero, one, two, and so on leaves an array that starts 9, 4, 2. <short pause> That is not a heap: the root 9 sits above a 2.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'swaps at most once per level below j',
          say: `So why is this big-Oh of n? downheap on j swaps at most once per level below j, so at most the height of j's subtree. An insert that climbs from position i swaps at most once per level above it, so at most the depth of i. Write each node's bound inside it, and add them up.`,
        },
        {
          figure: BOUND,
          say: `In the bottom-up view, each node shows its height. One node has height 3, two have height 2, four have height 1, and eight leaves have height zero. That adds up to 11, less than n, which is 15. The many nodes near the bottom have the short paths. Switch to the n inserts view to see the depths instead.`,
        },
        {
          at: 'The two sums differ because a complete tree',
          say: `The two sums differ because a complete tree has most of its nodes near the bottom, with small heights but large depths. About half the nodes are leaves with height zero, a quarter have height one, an eighth height two, and so on. So the heights add up to at most n times one quarter, plus two eighths, plus three sixteenths, and so on, which is n.`,
        },
        {
          at: 'The two sums differ because a complete tree',
          say: `The depths grow like n log base two of n instead. The bottom two levels hold more than half the nodes, and all of them are at depth floor of log base two of n, minus one, or more.`,
        },
        {
          at: 'Bottom-up, worst-case swaps',
          say: `The table compares worst-case swaps. For 15 keys, bottom-up needs at most 11, while n inserts can need 34. For 1000 keys, it's 994 versus 7987. And for 65535 keys, bottom-up stays under n at 65519, while inserts can reach 917506.`,
        },
        {
          at: 'Afterwards the heap is an ordinary heap',
          say: `So bottom-up construction is big-Oh of n in the worst case, while n inserts can need Theta of n log n. Afterwards, the result is an ordinary heap: insert and removeMin still cost big-Oh of log n each.`,
        },
        {
          sel: '.quiz',
          say: `Now take the checkpoint. Next, we'll use a priority queue to sort.`,
        },
      ],
    },
  ],
};
