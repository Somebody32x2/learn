/** Narration for "Priority queues and lists" (heaps/src/lessons/pq-lists.js). Format: tts/README.md. */
const FIG = 'One sequence of calls, two lists';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'A queue serves whoever arrived first',
          say: `An ordinary queue serves whoever arrived first. But many real waiting lines don't work that way. An emergency room treats the most urgent patient. An operating system runs the most important ready process. A to-do list starts with the nearest deadline. <short pause> A priority queue serves the MOST urgent item first, no matter when it arrived.`,
        },
        {
          at: 'Keys can be numbers, strings, dates or anything else',
          say: `Each item is stored as an entry, a pair of a key and a value. The key sets the priority, and the value is the data itself. The entry with the smallest key comes first. Keys can be numbers, strings, dates, anything, as long as any two can be compared and the comparisons never contradict each other: if a is at most b, and b is at most c, then a is at most c. Then a smallest key always exists.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'adds an entry with key k and value v',
          say: `The priority queue ADT has five methods. Insert adds an entry with key k and value v. Min returns an entry with a smallest key, WITHOUT removing it. removeMin removes such an entry and returns it. Both of these return null when the queue is empty. Size gives the number of entries, and isEmpty tells whether size is zero.`,
        },
        {
          at: 'Several entries may share a key',
          say: `Several entries may share a key; then min and removeMin may return any one of them. A key doesn't change while its entry is in the queue, though the last chapter of this topic lifts that rule. <short pause> Notice that the ADT says nothing about how entries are stored. That's the job of an implementation, and the rest of this topic compares implementations by the running time of these five methods.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: ['Two list implementations', 'Store the entries in a doubly linked list'],
          say: `The first two implementations use lists. Store the entries in a doubly linked list, so that adding a node, or unlinking a node you already know, is big-Oh of one. There are two natural choices: keep the list unsorted, or keep it sorted.`,
        },
        {
          at: 'insert adds the entry at the end',
          say: `With an unsorted list, insert just adds the entry at the end: big-Oh of one. But the minimum could be anywhere, so min and removeMin must scan all n entries. That's big-Oh of n.`,
        },
        {
          at: 'keys nondecreasing from front to back',
          say: `With a sorted list, keys go from smallest at the front to largest at the back. The minimum is the first entry, so min and removeMin are big-Oh of one. Now insert does the work: it walks from the back past every larger key to find the new entry's place. That's big-Oh of n in the worst case.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: FIG,
          step: 0,
          say: `Here is an empty priority queue, stored both ways at once. As we step through the calls, watch: the entries and the return values are always the same in both lists. The work is not.`,
        },
        {
          figure: FIG,
          step: 1,
          say: `Insert key 8 with value A. The unsorted list adds it at the end, with no comparisons. The sorted list was empty, so it needs no comparisons either.`,
        },
        {
          figure: FIG,
          step: 2,
          say: `Insert 3 with value B. Unsorted: add at the end, no comparisons. Sorted: one comparison walking from the back. 8 is larger, so the walk goes all the way to the front.`,
        },
        {
          figure: FIG,
          step: 3,
          say: `Insert 10 with value C. Unsorted: add at the end, still free. Sorted: one comparison from the back. 8 is at most 10, so the walk stops right away and 10 goes last.`,
        },
        {
          figure: FIG,
          step: 4,
          say: `Insert 5 with value D. Unsorted: add at the end, no comparisons. Sorted: three comparisons from the back, past 10 and 8, stopping at 3, since 3 is at most 5.`,
        },
        {
          figure: FIG,
          step: 5,
          say: `Now min returns 3 with value B. The unsorted list must scan all four entries, which takes three comparisons. The sorted list just takes the first entry, with no comparisons at all.`,
        },
        {
          figure: FIG,
          step: 6,
          say: `removeMin returns that same entry, 3 B. Again the unsorted list scans all four entries, three comparisons, while the sorted list simply takes the first entry for free.`,
        },
        {
          figure: FIG,
          step: 7,
          say: `The entry 3 B is unlinked from both lists. Removing a known node of a linked list is big-Oh of one. The real work was in finding it.`,
        },
        {
          figure: FIG,
          step: 8,
          say: `Insert 1 with value E. Unsorted: add at the end, no comparisons. Sorted: three comparisons from the back, past 10, 8 and 5, all the way to the front.`,
        },
        {
          figure: FIG,
          step: 9,
          say: `Insert 12 with value F. Unsorted: add at the end, no comparisons. Sorted: just one comparison, stopping at 10, since 10 is at most 12.`,
        },
        {
          figure: FIG,
          step: 10,
          say: `removeMin returns 1 with value E. The unsorted list scans all five entries: four comparisons. The sorted list takes the first entry, with no comparisons.`,
        },
        {
          figure: FIG,
          step: 11,
          say: `The entry 1 E is unlinked from both lists. Once again, the unlinking itself is big-Oh of one; the cost was in the search.`,
        },
        {
          figure: FIG,
          step: 12,
          say: `Size returns 4. Both lists keep a stored count, so neither one needs any comparisons. Size and isEmpty are cheap in every implementation.`,
        },
        {
          figure: FIG,
          step: 13,
          say: `removeMin returns 5 with value D. The unsorted list scans all four entries, three comparisons. The sorted list takes the first entry, no comparisons.`,
        },
        {
          figure: FIG,
          step: 14,
          say: `The entry 5 D is unlinked from both lists. Notice the pattern: the unsorted list keeps paying at every min and removeMin.`,
        },
        {
          figure: FIG,
          step: 15,
          say: `Finally, isEmpty returns false. Both lists check the stored count, with no comparisons. Same answers all along, but the comparisons landed on opposite sides.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Neither is better overall',
          say: `The summary table puts it side by side. Size and isEmpty are big-Oh of one in both. Insert is big-Oh of one unsorted, but big-Oh of n sorted. Min and removeMin are the reverse: big-Oh of n unsorted, big-Oh of one sorted. Both use big-Oh of n space. Neither is better overall: each makes one side cheap by making the other side pay.`,
        },
        {
          at: 'Keys arrive in',
          say: `This table runs both lists on 100 inserts followed by 100 removeMins, and counts key comparisons. The unsorted list always does 4950, all at removeMin. The sorted list does it all at insert: about 2524 for random order, only 99 for increasing keys, and the full 4950 for decreasing keys.`,
        },
        {
          at: 'The cost moves, it does not shrink',
          say: `The cost moves; it does not shrink. The unsorted list's scans add up to n times the quantity n minus one, all divided by two, which is 4950, whatever the order. The sorted list pays at insert, depending on order: increasing keys stop at once, decreasing keys walk the whole list. A heap, in the next chapter, keeps keys only partly sorted, so both insert and removeMin cost big-Oh of log n.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. After that, we'll meet the heap, which makes insert and removeMin both fast.`,
        },
      ],
    },
  ],
};
