/** Narration for "Heaps" (heaps/src/lessons/heaps.js). Format: tts/README.md. */
const UP = 'insert(k): add at the last position, then up-heap bubbling';
const DOWN = 'removeMin(): take the root, move the last entry up, then down-heap bubbling';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'trade one operation against another',
          say: `The list implementations of the last chapter trade one operation against another. An unsorted list makes insert fast and removeMin slow; a sorted list does the opposite. A heap makes BOTH of them big-Oh of log n, by keeping the keys only partly sorted: just enough to know where the smallest one is. Each node holds an entry, a key and a value, but the figures show only keys, because the values never decide where an entry goes.`,
        },
        {
          at: ['is a binary tree T with two properties', 'Heap-order property'],
          say: `A heap is a binary tree with two properties. First, heap order: every key is greater than or equal to its parent's key. So keys grow along every path down from the root, and the root holds a smallest key. Siblings and cousins are in no particular order. <short pause> Second, the tree is complete: every level is full except possibly the last, and the last level fills from the left. Its rightmost node is called the last position.`,
        },
        {
          at: 'A complete tree has no gaps, so it fits in an array',
          say: `A complete tree has no gaps, so it fits in an array. Number the positions level by level, left to right: the root is zero, the left child of q is two times q's number plus one, and the right child is two times q's number plus two. Store each entry at its number. The n entries then fill indexes zero through n minus one, and the last position is always index n minus one.`,
        },
        {
          at: 'right child2j + 2',
          say: `So no pointers are needed. From index j, the left child is at two j plus one, the right child at two j plus two, and the parent at the floor of j minus one, over two.`,
        },
        {
          at: 'With the root at index 1 instead',
          say: `Some books put the root at index one instead. Then the children are two j and two j plus one, and the parent is the floor of j over two. It's the same tree with every index shifted by one. This course numbers from zero.`,
        },
        {
          figure: 'One heap, two views',
          say: `Here is one heap, drawn as a tree and as an array. The small number by each node is its array index. Click any key, in either view: its parent lights up blue, and its children are outlined. Check the index formulas against a few of them.`,
        },
        {
          at: 'Shape is fixed, keys move',
          say: `Notice that the shape of a heap depends only on n, the number of entries. Insert always adds the slot at index n; removeMin always deletes the slot at index n minus one. Everything else is entries swapping between fixed slots along one path from the root to a leaf. In the figures below, the edges and the indexes never move.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Add the new entry at index n',
          say: `Insert works in two steps. Add the new entry at index n, the new last position, so the tree stays complete. Then up-heap bubbling: while the new key is smaller than its parent's, swap the two. Stop when the parent is smaller or equal, or at the root.`,
        },
        {
          at: 'can be out of order, and every swap fixes one link of it',
          say: `Only the new key's path to the root can be out of order, and every swap fixes one link of it.`,
        },
        { figure: UP, step: 0, say: `Let's insert 2 into this heap of thirteen entries.` },
        {
          figure: UP,
          step: 1,
          say: `2 goes in at index 13, the next free spot on the bottom level. It's the only place that keeps the tree complete. But heap order may now be broken between 2 and its parent.`,
        },
        { figure: UP, step: 2, say: `Compare 2 with its parent, 25. 2 is smaller, so heap order is broken here. Swap them.` },
        { figure: UP, step: 3, say: `2 moves up to index 6, and 25 drops to index 13, a leaf, so there's nothing below 25 to check.` },
        { figure: UP, step: 4, say: `Now compare 2 with its new parent, 5. Still smaller: swap again.` },
        {
          figure: UP,
          step: 5,
          say: `2 moves up to index 2, and 5 moves down to index 6. 5 is fine there: everything below index 6 was already below 5, so it's at least 5.`,
        },
        { figure: UP, step: 6, say: `One more comparison: 2 against the root, 3. Smaller again. Swap.` },
        { figure: UP, step: 7, say: `2 moves up to the root, and 3 moves down to index 2, where it is fine for the same reason.` },
        {
          figure: UP,
          step: 8,
          say: `2 reached the root: it's the new minimum. Stop. That took three swaps, one per level it climbed. Try the other two keys in the figure: one stops halfway, and one never moves at all.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Return the root’s entry: its key is minimal',
          say: `removeMin also has two steps. Return the root's entry: its key is the smallest. Then move the entry at the last position up to the root, and delete that position, so the tree stays complete. Now down-heap bubbling: while the moved key is larger than its smaller child, swap it with that child. Stop when both children are larger or equal, or at a leaf.`,
        },
        { figure: DOWN, step: 0, say: `removeMin. The smallest key is always at the root, so it returns 3.` },
        {
          figure: DOWN,
          step: 1,
          say: `The entry at the last position, 21 at index 12, moves to the root, and that position is deleted. The tree is still complete, but 21 is probably too big for the root.`,
        },
        {
          figure: DOWN,
          step: 2,
          say: `Its children are 7 and 5. The smaller is 5, and 5 is less than 21, so swap with 5. It has to be the smaller child: 5 becomes the parent of 7 as well, so it must be no bigger than 7.`,
        },
        { figure: DOWN, step: 3, say: `5 moves up to the root, and 21 moves down to index 2.` },
        { figure: DOWN, step: 4, say: `Now its children are 8 and 25. The smaller is 8, which is less than 21. Swap with 8.` },
        { figure: DOWN, step: 5, say: `8 moves up to index 2, and 21 moves down to index 5.` },
        { figure: DOWN, step: 6, say: `Its only child is 10. 10 is less than 21: swap.` },
        { figure: DOWN, step: 7, say: `10 moves up to index 5, and 21 moves down to index 11.` },
        { figure: DOWN, step: 8, say: `21 is at a leaf, with nothing below it. Stop. Three swaps again.` },
        {
          at: 'Swap with the smaller child',
          say: `Remember: always swap with the SMALLER child. After the swap, the child you picked becomes the parent of its sibling. Pick the larger one, and the smaller sibling ends up below it, breaking heap order. In the figure, 21 had to swap with 5, not 7.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'has height h = ',
          say: `How long does all this take? A complete binary tree with n nodes has height h equal to the floor of log base two of n. Up-heap and down-heap bubbling do at most one swap per level, and each swap is constant work. With the thirteen keys above, h is 3. With a million keys, h is only 19.`,
        },
        {
          at: 'up-heap bubbling climbs at most h levels',
          say: `So min is big-Oh of one: it's at index zero. Insert and removeMin are big-Oh of log n, since bubbling crosses at most h levels. And size and isEmpty are big-Oh of one, because n is stored.`,
        },
        {
          at: 'With an array that grows by doubling',
          say: `If the array grows by doubling, insert and removeMin are big-Oh of log n amortized; with a fixed capacity, that's the worst case. And inserting n entries, then calling removeMin n times, returns them in sorted order in n log n total. That's heap-sort, coming up in a later chapter.`,
        },
        {
          figure: 'Try it',
          say: `Now try it yourself. Before you press play, predict where each key will end up. For example, insert a key smaller than the root, then call removeMin twice.`,
        },
        { sel: '.quiz', say: `Then take the checkpoint. Next, we'll build a whole heap at once, faster than one insert at a time.` },
      ],
    },
  ],
};
