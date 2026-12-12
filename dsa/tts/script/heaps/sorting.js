/** Narration for "Sorting with a priority queue" (heaps/src/lessons/sorting.js). Format: tts/README.md. */
const LIST = 'pqSort: S into P, then back';
const HEAP = 'In-place heap-sort: one array, a max-heap in front';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'hands its keys back smallest first',
          say: `A priority queue hands its keys back smallest first, so it can sort. To sort a sequence S of n keys with a priority queue P, we run a simple scheme called pqSort. It has two phases, and it works with any priority queue at all.`,
        },
        {
          at: 'remove the keys from S one by one',
          say: `Phase one: remove the keys from S one by one, front first, and insert each into P. Phase two: call removeMin n times, and add each key it returns to the end of S. Since removeMin always hands back the smallest key left, S fills up in order.`,
        },
        {
          at: 'S comes back in nondecreasing order whatever P is',
          say: `S comes back in nondecreasing order, whatever P is. But what P is decides the running time. Phase one is n inserts and phase two is n removeMins, so the scheme costs exactly what those two methods cost. <short pause> The three implementations from the earlier chapters give three classic sorting algorithms.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'phase 1 is cheap: every insert goes at the end',
          say: `Start with an unsorted list. Phase one is cheap: every insert goes at the end, big-Oh of one. The work is in phase two. Each removeMin scans all of P to select the smallest key: n minus one comparisons, then n minus two, and so on down to zero. That's selection-sort, with n times n minus one, over two comparisons on every input.`,
        },
        {
          at: 'the work moves to phase 1: each insert walks from the back',
          say: `With a sorted list, the work moves to phase one. Each insert walks from the back of P, past every larger key, to find its spot. Phase two just takes the first entry each time, big-Oh of one. That's insertion-sort. The figure runs both on the same sequence: 9, 4, 12, 6, 15, 2, 8.`,
        },
        {
          figure: LIST,
          step: 0,
          say: `Here S holds 9, 4, 12, 6, 15, 2, 8, and P is empty. Phase one moves every key from the front of S into P. Phase two moves them back to the end of S, smallest first. With P an unsorted list, this is selection-sort.`,
        },
        {
          figure: LIST,
          step: 1,
          say: `Phase one. Take 9 from the front of S and insert it at the end of P. No comparisons are needed: an unsorted list just appends.`,
        },
        {
          figure: LIST,
          step: 2,
          say: `Next, 4 goes to the end of P, again with no comparisons. The same thing happens for 12, 6, 15 and 2, one at a time.`,
        },
        {
          figure: LIST,
          step: 7,
          say: `Finally 8 goes to the end of P. Every insert was a single step, with nothing at all to compare.`,
        },
        {
          figure: LIST,
          step: 8,
          say: `Phase one is done, with zero comparisons. Every key is in P, in the order they arrived. Now phase two calls removeMin seven times.`,
        },
        {
          figure: LIST,
          step: 9,
          say: `The first removeMin must select the minimum. It scans all 7 keys of P, making 6 comparisons, and finds 2, shown in red as the key it takes out.`,
        },
        {
          figure: LIST,
          step: 10,
          say: `2 goes to the end of S. S now holds the one smallest key, already in its final place.`,
        },
        {
          figure: LIST,
          step: 11,
          say: `The next removeMin scans the 6 keys still in P, with 5 comparisons, and finds 4.`,
        },
        {
          figure: LIST,
          step: 12,
          say: `4 goes to the end of S, right after 2. S now holds the two smallest keys, in order.`,
        },
        {
          figure: LIST,
          step: 13,
          say: `Next, removeMin scans the 5 remaining keys with 4 comparisons and finds 6. Notice that each scan is one key shorter than the last.`,
        },
        {
          figure: LIST,
          step: 14,
          say: `6 joins the end of S. Three keys are now sorted, and four are still waiting in P.`,
        },
        {
          figure: LIST,
          step: 15,
          say: `A scan of 4 keys, with 3 comparisons, finds 8, which then goes to the end of S. Four keys are in place.`,
        },
        {
          figure: LIST,
          step: 17,
          say: `Then a scan of 3 keys, with 2 comparisons, finds 9, and it joins S too. Five keys are now sorted.`,
        },
        {
          figure: LIST,
          step: 19,
          say: `A scan of just 2 keys, with a single comparison, finds 12, and it goes to the end of S as well.`,
        },
        {
          figure: LIST,
          step: 21,
          say: `The last removeMin scans one key, with zero comparisons, and finds 15, the largest key of all.`,
        },
        {
          figure: LIST,
          step: 22,
          say: `15 goes to the end of S, and P is empty. S is now 2, 4, 6, 8, 9, 12, 15: sorted. Comparisons: zero in phase one, plus 21 in phase two, so 21 in all. <short pause> Now switch the figure to the sorted list, and watch the comparisons move into phase one.`,
        },
        {
          at: 'Insertion-sort adapts to its input',
          say: `Insertion-sort adapts to its input. A key walks past exactly the earlier keys that are larger than it. Each such pair is an inversion, a pair of keys in the wrong order. So if a sequence has capital I inversions, phase one costs big-Oh of n plus capital I. Sorted input has no inversions and takes n minus one comparisons. Reversed input has n times n minus one, over two: the worst case. Selection-sort scans all of P every time, so it can't tell the difference.`,
        },
        {
          at: 'when S is an array: P can live in the front of the array',
          say: `So both are big-Oh of n squared in the worst case. And both are in place when S is an array: P can live in the front of the array, sorted or not, so no second array is needed.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Now let P be a heap',
          say: `Now let P be a heap. Phase one is n inserts, and insert number i costs big-Oh of log i, so phase one is big-Oh of n log n. Bottom-up construction would make it big-Oh of n. Phase two is n removeMins, each big-Oh of log n. This is heap-sort. With constant-time comparisons, it sorts n keys in big-Oh of n log n time in the worst case, far below the n squared of the list versions.`,
        },
        {
          at: 'heap-sort copies every key into a separate heap and back',
          say: `As written, heap-sort copies every key into a separate heap and back. But when S is an array, it can sort in place instead, with only a constant amount of memory besides the array. Here's how.`,
        },
        {
          at: 'works like a min-heap with every comparison reversed',
          say: `First, use a max-heap: every key is at least as large as its children, so the largest key sits at index zero. It works just like a min-heap with every comparison reversed. <short pause> Phase one: the heap is the front of the array. Start with the first key alone. Then, for each next index, move the boundary right to take that key in, and up-heap bubble it. Nothing is copied: the key already sits at the heap's new last position.`,
        },
        {
          at: 'the last slot of the heap part',
          say: `Phase two: for i from n minus one down to one, swap the maximum at index zero with the key at index i, the last slot of the heap part. That key is now final and leaves the heap. Then down-heap bubble the new root, inside indexes zero through i minus one only.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: HEAP,
          step: 0,
          say: `Here is the same sequence as an array: 9, 4, 12, 6, 15, 2, 8. Phase one turns the front of the array into a max-heap, one key at a time. 9 alone is already a heap of one key; the faded keys wait their turn.`,
        },
        {
          figure: HEAP,
          step: 1,
          say: `Add 4, at index 1, by moving the boundary one slot right. It already sits at the heap's new last position, so nothing is copied. Now up-heap bubbling, with the larger key on top.`,
        },
        {
          figure: HEAP,
          step: 2,
          say: `Compare 4 with its parent, 9. 4 is at most 9, so the heap-order property holds. Stop, with no swaps.`,
        },
        {
          figure: HEAP,
          step: 3,
          say: `Now add 12, at index 2, by moving the boundary again. It already sits at the new last position. Up-heap bubbling starts.`,
        },
        {
          figure: HEAP,
          step: 4,
          say: `Compare 12 with its parent 9, at index zero. 12 is bigger, and in a max-heap that breaks heap order. Swap them.`,
        },
        {
          figure: HEAP,
          step: 5,
          say: `12 moves up to index zero, and 9 moves down to index 2. Index 2 has no children, so there's nothing below 9 to check.`,
        },
        {
          figure: HEAP,
          step: 6,
          say: `12 reached the root: it's the new maximum. Stop. That's one swap, one per level it climbed.`,
        },
        {
          figure: HEAP,
          step: 7,
          say: `Add 6, at index 3. It's already at the heap's new last position, so again nothing is copied. Up-heap bubbling.`,
        },
        {
          figure: HEAP,
          step: 8,
          say: `Compare 6 with its parent 4, at index 1. 6 is bigger, so heap order is broken. Swap them: 6 moves up to index 1, and 4 drops to index 3, a leaf.`,
        },
        {
          figure: HEAP,
          step: 10,
          say: `Now compare 6 with its new parent, 12. 6 is at most 12, so heap order holds. Stop, after one swap.`,
        },
        {
          figure: HEAP,
          step: 11,
          say: `Add 15, at index 4, by moving the boundary one slot right. It's the biggest key so far, so expect it to climb all the way up.`,
        },
        {
          figure: HEAP,
          step: 12,
          say: `Compare 15 with its parent 6, at index 1. 15 is bigger: swap. 15 moves up to index 1, and 6 drops to index 4, a leaf.`,
        },
        {
          figure: HEAP,
          step: 14,
          say: `Compare 15 with its new parent, 12, at the root. 15 is bigger again, so heap order is broken. Swap them.`,
        },
        {
          figure: HEAP,
          step: 15,
          say: `15 moves up to index zero, and 12 moves down to index 1. 12 is fine there: every key below index 1 was already below 12, so it's at most 12.`,
        },
        {
          figure: HEAP,
          step: 16,
          say: `15 reached the root: it's the new maximum. Stop. Two swaps, one per level it climbed.`,
        },
        {
          figure: HEAP,
          step: 17,
          say: `Add 2, at index 5, by moving the boundary one slot right. Again nothing is copied. Up-heap bubbling, with the larger key on top.`,
        },
        {
          figure: HEAP,
          step: 18,
          say: `Compare 2 with its parent 9, at index 2. 2 is at most 9, so heap order holds. Stop, with no swaps.`,
        },
        {
          figure: HEAP,
          step: 19,
          say: `Last, add 8, at index 6, the final slot of the array. Now every key is inside the heap part.`,
        },
        {
          figure: HEAP,
          step: 20,
          say: `Compare 8 with its parent, 9. 8 is at most 9, so it stays where it is. Stop, with no swaps.`,
        },
        {
          figure: HEAP,
          step: 21,
          say: `Phase one is done. The array is 15, 12, 9, 4, 6, 2, 8: a max-heap of all 7 keys, with the largest, 15, at index zero. That took 4 swaps and 8 comparisons. <short pause> Now switch the figure to phase two and watch the extraction.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'A max-heap for increasing order',
          say: `Why a max-heap for increasing order? Phase two frees one slot per round, always at the right end of the heap part, and the sorted part grows into it from the right. So each round must remove the key that belongs farthest right: the LARGEST. A min-heap would hand out the smallest key first, and there's no free slot at the left to put it.`,
        },
        {
          at: 'The table counts key comparisons',
          say: `The next table counts key comparisons for 100 keys. An up-heap step compares once, and a down-heap step at most twice. Selection-sort pays 4950 on every input. Insertion-sort swings from 99 on sorted input to the same quadratic worst case. And heap-sort stays under two n log base two of n, about 1329, whatever the order.`,
        },
        {
          at: 'already sorted',
          say: `Here are the numbers. In random order: 4950 for selection-sort, 2629 for insertion-sort, and 1048 for heap-sort. Already sorted: 4950, then just 99, then 1291. Reversed: 4950, 4950 again, and 944 for heap-sort.`,
        },
        {
          at: 'P stored asAlgorithm',
          say: `To sum up. An unsorted list gives selection-sort: big-Oh of n in phase one, n squared in phase two. A sorted list gives insertion-sort: n plus I, then n, so n squared in the worst case. And a heap gives heap-sort: n log n in both phases, n log n in total.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint, five questions on this chapter. After that, the next chapter covers adaptable priority queues.`,
        },
      ],
    },
  ],
};
