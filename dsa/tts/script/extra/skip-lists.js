/** Narration for "Skip lists" (extra/src/lessons/skip-lists.js). Format: tts/README.md. */
const SEARCH = 'SkipSearch(k): drop down, scan forward';
const UPDATE = 'Insert flips coins; remove takes the whole tower';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'A sorted array finds a key',
          say: `We know three ways to keep keys sorted. A sorted array finds a key in big-Oh of log n by binary search, but inserting means shifting everything after it. A sorted linked list inserts in constant time once you know where, but finding where takes big-Oh of n, because you can only walk one node at a time. Balanced search trees get both to log n, at the cost of rotations and careful case analysis.`,
        },
        {
          at: 'keeps the linked list and adds',
          say: `A skip list, invented by William Pugh in 1990, keeps the linked list and adds express lanes: extra lists above it that hold only some of the keys, so a search can skip long stretches. Which keys go up is decided by flipping coins, not by rebalancing. The result is big-Oh of log n expected time for search, insert and remove, with much simpler code than a balanced tree.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'A skip list S is a series of lists',
          say: `A skip list is a series of lists: S zero, S one, up to S h. Each starts with a sentinel, minus infinity, and ends with plus infinity. S zero holds every key in order. Each list above holds a random subset of the one below, about half of it, and the top list holds only the two sentinels. The copies of one key, stacked up from S zero, form its tower. So every position links to the next one in its level, and to the one below it.`,
        },
        {
          at: 'Where a tower ends is decided once',
          say: `How tall is a tower? That is decided once, when the key is inserted. Put it in S zero, then flip a fair coin. On heads, also put it in S one, and flip again. On tails, stop. So a key reaches level i with probability one over two to the i, and level i holds about n over two to the i keys.`,
        },
        {
          figure: 'Same keys, new coins',
          say: `Here are twelve keys, built with random coins. In this drawing the height is 4, close to log base two of 12, which is about 3.6. From S zero up, the levels hold 12, 6, 3, 1 and 0 keys, each about half the one below. There are 22 positions in all, near the expected 2 n, which is 24. Press Flip new coins a few times: the shape changes, but the averages do not.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'A search starts at the top-left position',
          say: `A search for a key k starts at the top-left position, minus infinity in the top level, and repeats two moves. Drop down one level, then scan forward as long as the next key is at most k. A key larger than k means k, if it's there at all, lies in the gap before that key, and a lower level gives a finer view of that gap. After S zero, the search returns the largest key that is at most k: either k itself, or where k would be inserted.`,
        },
        {
          at: 'in the top level S',
          say: `In the pseudocode, p starts at minus infinity in the top level. While there is a level below p, drop down, then keep moving to the next position as long as its key is at most k. When there are no more levels, return p. It sits in S zero, on the largest key that is at most k.`,
        },
        {
          figure: SEARCH,
          step: 0,
          say: `Let's search for 48. We start at the top-left, minus infinity in S 5. The dark box is the current position; a blue next key means move right, a yellow one means drop down. S 5 holds only the sentinels, so drop down right away.`,
        },
        {
          figure: SEARCH,
          step: 1,
          say: `Now we're in S 4, still at minus infinity. The next key is 15, which is at most 48, so we can safely scan forward along this lane.`,
        },
        {
          figure: SEARCH,
          step: 2,
          say: `We scan forward in S 4 to 15. The next key is plus infinity, bigger than 48, so this lane can't take us any further. Drop down.`,
        },
        {
          figure: SEARCH,
          step: 3,
          say: `Drop down to S 3, still standing at 15. The next key on this level is 35, which is at most 48, so scan forward.`,
        },
        {
          figure: SEARCH,
          step: 4,
          say: `Scan forward in S 3 to 35. The next key is plus infinity again, larger than 48, so drop down one more level.`,
        },
        {
          figure: SEARCH,
          step: 5,
          say: `Drop down to S 2, still at 35. This time the next key is 57, which is larger than 48. No scanning on this level: drop down again.`,
        },
        {
          figure: SEARCH,
          step: 6,
          say: `Drop down to S 1, still at 35. The next key is 43, which is at most 48, so scan forward along S 1.`,
        },
        {
          figure: SEARCH,
          step: 7,
          say: `Scan forward in S 1 to 43. The next key is 57, larger than 48, so drop down to the bottom level.`,
        },
        {
          figure: SEARCH,
          step: 8,
          say: `Drop down to S zero, still at 43. The next key is 48, which is at most 48, so scan forward one more time.`,
        },
        {
          figure: SEARCH,
          step: 9,
          say: `Scan forward in S zero to 48. The next key is 57, larger than 48, and S zero is the bottom level, so the search stops here.`,
        },
        {
          figure: SEARCH,
          step: 10,
          say: `The search returns 48, the largest key at most 48 in S zero. It equals 48, so the key is found. The work: 5 drops and only 4 scan steps. Try the other buttons too. Notice the search always ends in S zero, even when it meets the key higher up.`,
        },
        {
          at: 'Why not stop as soon as k shows up',
          say: `Why not stop as soon as k shows up? A search that meets k high up, try 15, can stop there for a plain lookup, and many implementations do. The version here always goes down to S zero, so the same routine also gives the bottom position that insert and remove need.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'search for it, which ends at p',
          say: `To insert k, first search for it. The search ends at p, the largest key that is at most k. If that key equals k, k is already there. Otherwise, add k to S zero right after p, then flip coins to build its tower. For each heads, walk left until a position with a box one level up, go up, and link a new box of k after it. If the tower reaches the top level, first add a new sentinel-only level, so the top stays empty.`,
        },
        {
          at: 'then delete its box from S',
          say: `To remove k, search for it, then delete its box from S zero and every box above it, linking each pair of neighbors together. If the top levels are left with only sentinels, keep one of them and drop the rest.`,
        },
        {
          at: 'walk left to a taller tower',
          say: `The insert pseudocode follows that plan. After the search, the loop places one box per round. If the tower is about to reach the empty top level, it first adds a fresh sentinel level. From the second round on, p walks left until it finds a taller tower, and climbs up. The new box goes after p, above the previous box. The loop repeats until the coin comes up tails.`,
        },
        {
          at: 'remove empty top levels, keeping one',
          say: `Remove is shorter. Search for k, and stop if it isn't there. Otherwise, starting in S zero, unlink the box from its level and move up the tower, until there is nothing above. Finally, remove the empty top levels, keeping one.`,
        },
        {
          figure: UPDATE,
          step: 0,
          say: `Let's insert 42, with the coins fixed as heads, heads, heads, tails. First the search, outlined in the figure. It returns 37 in S zero, the largest key at most 42. 42 isn't there yet, so it goes right after 37.`,
        },
        {
          figure: UPDATE,
          step: 1,
          say: `42 goes into S zero right after 37, the position the search returned. The new tower is drawn in green. Now we flip a coin to see whether it climbs.`,
        },
        {
          figure: UPDATE,
          step: 2,
          say: `Heads: promote 42 to S 1. But 37 has no box in S 1, so we walk left from 37 to 35, the first position that does, and go up. 42 is linked in after it, above its own box. Flip again.`,
        },
        {
          figure: UPDATE,
          step: 3,
          say: `Heads again: promote 42 to S 2. This time 35 already has a box in S 2, so we simply go up from it and link 42 in after it. Flip again.`,
        },
        {
          figure: UPDATE,
          step: 4,
          say: `Heads a third time: promote 42 to S 3. 35 has a box in S 3 too, so go up from it, and link 42 in after it, above its own box. Flip again.`,
        },
        {
          figure: UPDATE,
          step: 5,
          say: `Tails: stop. 42's tower has height 4, from S zero to S 3: one level for the first box, plus one for each heads. The height h stays 5. Now try Insert 60, with five heads, and Remove 15, which takes its whole tower.`,
        },
        {
          at: 'Nothing in a skip list ever rebalances',
          say: `Notice that nothing in a skip list ever rebalances. Each tower's height comes from its own coins, independent of the other keys and of their arrival order, so each level is a random sample of about half the level below. On average, that's exactly the halving a balanced tree enforces with rotations. Sorted inserts, the worst case for a plain BST, are no worse here than any other order. Only bad luck with the coins can hurt.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'with high probability',
          say: `Now the analysis, starting with the height. A key reaches level i with probability one over two to the i, so SOME key does with probability at most n over two to the i. At i equals 3 log n, that is one over n squared. So the height is big-Oh of log n with high probability.`,
        },
        {
          at: 'look at a search path backward',
          say: `Then the scans. Read a search path backward. Each scan step on level i lands on a key whose tower stops at level i; otherwise the search would have passed it higher up. Each tower goes on up with probability one half, so the scan steps per level are like flipping until the first heads: at most 2 expected. So the whole search is big-Oh of log n expected.`,
        },
        {
          at: 'Insert and remove are a search plus',
          say: `Insert and remove are a search plus constant work per level of one tower, and that tower's expected height is 2. As for space, level i expects n over two to the i keys. Summing one, plus a half, plus a quarter, and so on, gives 2 n positions in all.`,
        },
        {
          at: 'search, then unlink one tower',
          say: `The table sums it up. Search, insert and remove are all big-Oh of log n expected, but big-Oh of n plus h in the worst case. The height is big-Oh of log n expected, but unbounded in the worst case, since it depends on the coins. Space is big-Oh of n expected, and big-Oh of n times h at worst.`,
        },
        {
          at: 'A run of unlucky coins',
          say: `Keep in mind: expected, not guaranteed. The bounds hold for every input, but they average over the coin flips. If every key got the same tower height, a search would scan the whole list. That's astronomically unlikely for large n, but a real-time system that needs a hard bound should use a balanced tree. Libraries also cap the height: Redis allows 32 levels, and LevelDB 12.`,
        },
        {
          at: 'Why use them at all, with balanced trees available',
          say: `So why use skip lists at all? The code is short, there are no rotations, and an insert only touches the few neighbors of one tower, all in one direction. That makes them easy to make concurrent: Java's ConcurrentSkipListMap is lock-free. They also run real systems: Redis sorted sets are skip lists, with promotion probability one quarter, and so is the in-memory table of LevelDB and RocksDB.`,
        },
        { sel: '.quiz', say: `Now take the checkpoint. Next up: Bloom filters.` },
      ],
    },
  ],
};
