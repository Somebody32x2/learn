/** Narration for "Segment & Fenwick trees" (extra/src/lessons/range-trees.js). Format: tts/README.md. */
const SEG = 'A segment tree: query and update';
const FEN = 'A Fenwick tree: prefix sums and updates';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'Sales per day with late corrections',
          say: `Take an array A, indexed from 1 to n, whose numbers keep changing. We want two operations. Add, with an index i and an amount delta, adds delta to A of i. And sum of l through r returns A of l plus every entry after it, up to A of r. Think of daily sales with late corrections, leaderboard scores, or histogram counts, mixed in any order. Indices start at 1 here, because Fenwick trees need it.`,
        },
        {
          at: 'The two obvious answers each make one operation slow',
          say: `The two obvious answers each make one operation slow. A plain array updates in big-Oh of one, but a sum adds up r minus l plus one entries: big-Oh of n. A prefix-sum array stores P of i, the sum of the first i entries. Then sum of l through r is P of r minus P of l minus one, in constant time. But an update has to fix every P of j with j at least i: big-Oh of n.`,
        },
        {
          at: 'With a mix of many updates and queries',
          say: `The table shows A as 5, 2, 7, 3, 6, 1, 8, 4, with its prefix sums below, ending at 36. Sum of 3 through 6 is P of 6 minus P of 2: 24 minus 7, which is 17. But adding 1 to A of 1 changes all 8 prefix sums. Both structures in this chapter do big-Oh of log n for EACH operation, by storing sums of well-chosen pieces of A.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'is a binary tree over the indices',
          say: `A segment tree is a binary tree over the indices. The root covers 1 through n. A node for lo through hi splits at mid, which is lo plus hi, divided by two, rounded down: its left child covers lo through mid, its right child the rest, down to single-entry leaves. Every node stores the sum of its interval. There are 2 n minus 1 nodes, the height is the ceiling of log base two of n, and it builds bottom-up in big-Oh of n. Like a heap, it fits in an array.`,
        },
        {
          at: 'A query starts at the root',
          say: `A query starts at the root. A node that lies inside the range answers with its sum. A node outside the range answers zero. And a node that overlaps the range only in part asks both its children. An update changes the leaf and every node above it: the one path from the root down to index i.`,
        },
        {
          at: 'call sum(root, l, r)',
          say: `In the pseudocode, sum looks at a node covering lo through hi. If that interval is disjoint from l through r, it returns zero. If it lies completely inside, it returns the node's stored sum. Otherwise it adds up the answers from the left and right children. Add puts delta into the node's sum, then, unless the node is a leaf, recurses left if i is at most mid, and right otherwise.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Step through a few queries and an update',
          say: `Let's step through a few queries and an update, on the same eight numbers. In a query, blue nodes only partly overlap the range and split, green nodes lie inside and are used whole, and faded nodes miss it. The badge keeps the running total.`,
        },
        {
          figure: SEG,
          step: 0,
          say: `First, sum of 2 through 7. Each node holds the sum of the interval under it. We start at the root, which covers 1 through 8, and split only where a node sticks out of the range.`,
        },
        {
          figure: SEG,
          step: 1,
          say: `The root, 1 through 8, overlaps 2 through 7 only in part. Its sum, 36, includes values outside the range, so it asks both children.`,
        },
        {
          figure: SEG,
          step: 2,
          say: `1 through 4 also overlaps only in part. Its sum, 17, includes values outside the range, so again, ask both children.`,
        },
        {
          figure: SEG,
          step: 3,
          say: `The same goes for 1 through 2, with sum 7. It still sticks out of the range, so ask both children.`,
        },
        {
          figure: SEG,
          step: 4,
          say: `The leaf for index 1 misses 2 through 7 completely. It adds zero, and the search stops here.`,
        },
        {
          figure: SEG,
          step: 5,
          say: `The leaf for index 2 lies inside the range. Take its sum, 2, whole. The running total is 2.`,
        },
        {
          figure: SEG,
          step: 6,
          say: `Next, 3 through 4 lies inside the range. Take its sum, 10, whole, without going further down. Total so far: 12.`,
        },
        {
          figure: SEG,
          step: 7,
          say: `Now the right half. 5 through 8 overlaps the range only in part: its sum, 19, includes values outside it. Ask both children.`,
        },
        {
          figure: SEG,
          step: 8,
          say: `5 through 6 lies inside the range. Take its sum, 7, whole. Total so far: 19.`,
        },
        {
          figure: SEG,
          step: 9,
          say: `7 through 8 overlaps only in part. Its sum, 12, includes a value outside the range, so ask both children.`,
        },
        {
          figure: SEG,
          step: 10,
          say: `The leaf for index 7 lies inside. Take its sum, 8, whole. Total so far: 27.`,
        },
        {
          figure: SEG,
          step: 11,
          say: `The leaf for index 8 misses the range completely. It adds zero. Stop here.`,
        },
        {
          figure: SEG,
          step: 12,
          say: `Done. Sum of 2 through 7 is 2 plus 10 plus 7 plus 8, which is 27, from 4 covering nodes, with 11 nodes visited in all. The covering nodes cut the range into pieces, at most 2 per level. Now try the update button, adding 3 at index 5, and watch it change one path from the root to a leaf.`,
        },
        {
          at: 'Why a query is O(log n)',
          say: `Why is a query big-Oh of log n? A node splits only if it overlaps the range and sticks out of it, so it contains l or r. On each level, one node contains l and one contains r, so at most 2 nodes per level split. Nodes used whole are at most 2 per level too: each is a child of a splitting node, which has at most one child inside the range. So the range is cut into at most 2 times the ceiling of log base two of n canonical pieces.`,
        },
        {
          at: 'Nothing above used subtraction',
          say: `Notice that nothing here used subtraction: a node just combines its children. Store the minimum instead, or the maximum, gcd, or a product modulo m, and the same code answers range minimum queries. Any associative operation works. With lazy propagation, a segment tree also does range updates: a covering node records the pending delta and its new total, and hands it down only when a later operation needs to go below it. Both operations stay big-Oh of log n.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'or binary indexed tree, does sums and point updates',
          say: `A Fenwick tree, or binary indexed tree, does sums and point updates with one array T, the same length as A, and loops of a few lines. The trick is in the binary digits of the index. Lowbit of i is i, bitwise and, minus i: the value of the lowest 1 bit of i. So lowbit of 6, which is 1 1 0 in binary, is 2. Lowbit of 8 is 8, and lowbit of any odd number is 1.`,
        },
        {
          at: 'T[i] adds up the lowbit(i) entries that end at i',
          say: `Then cell T of i holds the sum of the last lowbit of i entries that end at i. So odd cells hold a single entry, T of 4 holds four entries, and T of 8 holds all eight.`,
        },
        {
          at: 'and continue with what is left',
          say: `To get the prefix sum up to i, take T of i, which covers the end of the range, then continue with what is left: A from 1 up to i minus lowbit of i. Subtracting lowbit clears the lowest 1 bit, so the walk reads one cell per 1 bit of i. An update goes the other way: the cells covering i are i, then i plus lowbit of i, and so on, each step adding the lowest 1 bit.`,
        },
        {
          at: 'next cell that covers i',
          say: `The code is three tiny loops. Prefix starts a total at zero; while i is positive, it adds T of i and clears the lowest 1 bit of i. Add runs while i is at most n: it adds delta to T of i, then adds the lowest 1 bit to i, reaching the next cell that covers it. And sum of l through r is prefix of r minus prefix of l minus one.`,
        },
        {
          figure: FEN,
          step: 0,
          say: `Let's compute prefix of 7, the sum of A of 1 through A of 7. Start at i equal to 7, which is 0 1 1 1 in binary. Each bar shows the cells of A that one T of i adds up.`,
        },
        {
          figure: FEN,
          step: 1,
          say: `7 is 0 1 1 1, so its lowbit is 1. T of 7 holds just A of 7, which is 8. Total so far: 8. Clear the lowest 1 bit: i becomes 6, which is 0 1 1 0.`,
        },
        {
          figure: FEN,
          step: 2,
          say: `Lowbit of 6 is 2. T of 6 holds A of 5 and A of 6, which sum to 7. Total so far: 15. Clear the lowest 1 bit: i becomes 4, which is 0 1 0 0.`,
        },
        {
          figure: FEN,
          step: 3,
          say: `Lowbit of 4 is 4. T of 4 holds A of 1 through A of 4, which is 17. Total so far: 32. Clearing the last 1 bit leaves i at zero.`,
        },
        {
          figure: FEN,
          step: 4,
          say: `i is zero, so stop. Prefix of 7 is 8 plus 7 plus 17, which is 32, from 3 cells: one per 1 bit of 7. The bars it read tile A from 1 to 7 with no gaps and no overlaps. Now pick the add button, adding 4 at index 3, and watch which bars it climbs through.`,
        },
        {
          at: 'Why the loops visit O(log n) cells',
          say: `Why so few cells? Prefix reads one cell per 1 bit of i, and i has at most the floor of log base two of n, plus one bits. The ranges it reads tile 1 through i exactly. In add, each step at least doubles lowbit of i, so i passes n just as quickly. And add visits exactly the cells whose range contains the original index: adding at index 3 changes T of 3, T of 4, and T of 8.`,
        },
        {
          at: 'The bit tricks need indices from 1',
          say: `Watch the off-by-one traps. The bit tricks need indices from 1: lowbit of zero is zero, so a loop at i equal to zero would never move. Store A of i at T of i and leave T of zero unused, or shift zero-based indices by one at the edges. And sum of l through r subtracts prefix of l minus one, NOT prefix of l.`,
        },
        {
          at: 'Building T by n calls to add costs',
          say: `Building T with n calls to add costs big-Oh of n log n. A linear build goes through i in order and adds each cell into the next cell covering it. A Fenwick tree is smaller and faster than a segment tree, with n numbers and tight loops. But it only answers prefix questions, getting a range by subtracting two prefixes. Sums and XOR have that inverse; min and max don't, so range minimums need a segment tree.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: ['For an array of n numbers', '4n array slots'],
          say: `Here are all four structures side by side. A plain array adds in big-Oh of one but sums in big-Oh of n. A prefix-sum array is the reverse. Segment trees and Fenwick trees both add and sum in big-Oh of log n, and both build in big-Oh of n. The difference is space: the segment tree has 2 n minus 1 nodes, up to 4 n array slots, while the Fenwick tree needs just n.`,
        },
        {
          at: 'With a million entries a query touches a few dozen nodes',
          say: `Concretely, with n equal to 8: the segment tree has 15 nodes, sum of 2 through 7 visits 11 of them, and prefix of 7 reads 3 Fenwick cells. With a million entries, a query touches a few dozen nodes, not a million entries.`,
        },
        {
          sel: '.quiz',
          say: `That wraps up this topic. Take the checkpoint to test yourself on both structures.`,
        },
      ],
    },
  ],
};
