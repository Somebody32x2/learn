/** Narration for "Sandbox" (partitions/src/lessons/sandbox.js). Format: tts/README.md. */
const TRY = 'Try it';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'Every structure from this topic on the same operations',
          say: `This last chapter is a sandbox. Every structure from this topic runs here on the same operations: the sequences, the naive trees, trees with union by size, and union by size with path compression. You type the unions and finds. Before each step, predict the leader, the move, and every pointer. Here are a few experiments worth running.`,
        },
        {
          at: 'builds a chain. Switch to',
          say: `First, pick Trees, naive. Then union 0 and 1, then 1 and 2, then 2 and 3, and so on. Each union hangs one root under the next, so you build a long chain. <short pause> Now switch to Trees, by size. The very same unions give a tree of height just 1, because the small tree always goes under the big one.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'union equal pairs, then pairs of pairs',
          say: `Second, pick Sequences. Union equal pairs, then pairs of pairs, the way the 16-element tree figure did. Keep count of how often position 0 moves to another list. It moves at most log base two of n times, because each move puts it in a list at least twice as big.`,
        },
        {
          at: 'build a tall tree, then find its deepest element twice',
          say: `Third, pick By size plus compression. Build a tall tree, then call find on its deepest element twice. The first find walks all the way up to the root and points every node on the path straight at it. So the second find takes just one hop.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: TRY,
          step: 0,
          say: `Here is the sandbox. It starts with ten elements, union by size with compression, and two unions already done: 0 with 1, and 2 with 3. The next operation is the union of 1 and 3.`,
        },
        {
          figure: TRY,
          step: 1,
          say: `First, find both roots. Find of 1: 1 is a root. Find of 3: 3 is a root. Two different roots, 1 and 3, so there are two clusters to merge.`,
        },
        {
          figure: TRY,
          step: 2,
          say: `Union by size. Both trees have 2 elements, a tie, so 1's root goes under 3's. The parent of 1 becomes 3, and the size of 3's tree becomes two plus two, which is 4. Only one pointer changes, so once the roots are known, the link is big-Oh of one.`,
        },
        {
          figure: TRY,
          step: 2,
          say: `You can switch the structure at any time, and the same operations replay on it, so you can compare leaders, moves and heights. Try it: switch to Sequences and see which list moves. That's the end of this topic.`,
        },
      ],
    },
  ],
};
