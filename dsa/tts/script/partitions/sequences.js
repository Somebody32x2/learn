/** Narration for "Clusters as sequences" (partitions/src/lessons/sequences.js). Format: tts/README.md. */
const FIG = 'Clusters as sequences';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'The simplest implementation keeps one',
          say: `The simplest way to store a partition keeps one sequence, a linked list, for each cluster. Each position stores its element and a reference to the sequence that holds it. The first position of each sequence serves as the leader of that cluster.`,
        },
        {
          at: 'a new sequence holding',
          say: `Here is the pseudocode. makeCluster creates a new sequence holding x's position, points that position at the new list, and returns it. Find is even shorter. It follows the position's list reference and returns the first position of that list. <short pause> That is big-Oh of one.`,
        },
        {
          at: 'remove r from A',
          say: `Union starts by looking up both lists. If they are the same list, the two positions are already in one cluster, so it returns. Otherwise it makes A the smaller list, and on a tie, p's list is the one that moves. Then it takes each position out of A, appends it to the end of B, and points it at B.`,
        },
        {
          at: 'union has to visit every position of one list',
          say: `So makeCluster and find are big-Oh of one. Union has to visit every position of one list to repoint it, so it moves the SMALLER list into the larger. That costs big-Oh of the minimum of n p and n q, the sizes of the two clusters. The larger list keeps its leader.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: FIG,
          step: 0,
          say: `We start with makeCluster for each x from 0 to 7. That gives eight lists of one position each, and every position leads its own list. The array on top holds each position's reference to its list, shown as that list's leader.`,
        },
        {
          figure: FIG,
          step: 1,
          say: `First, union of 1 and 0. Find of 1 is 1, and find of 0 is 0. So these are two different lists, and each one holds a single position.`,
        },
        {
          figure: FIG,
          step: 2,
          say: `Both lists have one position, which is a tie, so 1's list moves into 0's. Position 1 goes to the end of 0's list, and its reference is set to 0. Only one position is touched, and the leader stays 0.`,
        },
        {
          figure: FIG,
          step: 3,
          say: `Next, union of 2 and 3. Find of 2 is 2, and find of 3 is 3. Again we have two separate lists of one position each.`,
        },
        {
          figure: FIG,
          step: 4,
          say: `Another tie, so 2's list moves into 3's. Position 2 goes to the end of 3's list, and its reference is set to 3. One position is touched, and the leader stays 3.`,
        },
        {
          figure: FIG,
          step: 5,
          say: `Now union of 3 and 0. Find of 3 is 3, and find of 0 is 0. The two lists are 3, 2 and 0, 1, with two positions each.`,
        },
        {
          figure: FIG,
          step: 6,
          say: `It's a tie again at two positions each, so 3's list moves into 0's. Both 3 and 2 go to the end of 0's list, and their references are set to 0. That touches two positions, the minimum of the two sizes. The leader stays 0.`,
        },
        {
          figure: FIG,
          step: 7,
          say: `Then union of 5 and 4. Find of 5 is 5, and find of 4 is 4. These are two lists with one position each.`,
        },
        {
          figure: FIG,
          step: 8,
          say: `A tie, so 5's list moves into 4's. Position 5 goes to the end of 4's list, and its reference is set to 4. One position is touched, and the leader stays 4.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: FIG,
          step: 9,
          say: `Union of 6 and 4. Find of 6 is 6, and find of 4 is 4. This time the sizes differ: 6 is alone, and the list 4, 5 has two positions.`,
        },
        {
          figure: FIG,
          step: 10,
          say: `The smaller list moves into the larger, one position against two. Position 6 goes to the end of 4's list, and its reference is set to 4. One position is touched, and the leader stays 4.`,
        },
        {
          figure: FIG,
          step: 11,
          say: `Union of 7 and 6. Find of 7 is 7, but find of 6 is now 4. So the lists are 7 on its own, and 4, 5, 6 with three positions.`,
        },
        {
          figure: FIG,
          step: 12,
          say: `It's one against three, so the smaller list moves. Position 7 goes to the end of 4's list, and its reference is set to 4. Again only one position is touched, and the leader stays 4.`,
        },
        {
          figure: FIG,
          step: 13,
          say: `Now find of 7. Follow 7's reference to its list, then return that list's first position, the leader, 4. That is big-Oh of one, because nothing else is read, however long the list is.`,
        },
        {
          figure: FIG,
          step: 14,
          say: `Union of 2 and 5. Find of 2 is 0, and find of 5 is 4. The two lists are 0, 1, 3, 2 and 4, 5, 6, 7, with four positions each.`,
        },
        {
          figure: FIG,
          step: 15,
          say: `A tie at four, so 2's list moves into 5's. All four positions, 0, 1, 3 and 2, go to the end of 4's list, and their references are set to 4. Four positions are touched, and the leader stays 4.`,
        },
        {
          figure: FIG,
          step: 16,
          say: `Last, union of 1 and 3. Find of 1 is 4, and find of 3 is 4. They have the same leader, so 1 and 3 are already in one cluster, and nothing moves. Step back through the figure and watch the badge count the moves.`,
        },
        {
          at: 'That is no accident',
          say: `Across all nine operations there were eleven moves. Position 2 moved the most, three times. And no position can move more than log base two of 8 times, which is 3. <short pause> That is no accident, as the next part shows.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: ['Cheap on average', 'One union can still cost'],
          say: `Cheap on average. A single union can still cost big-Oh of n: merge two clusters of n over two each, and n over two positions move. But big moves cannot happen often. An amortized analysis with the accounting method shows why. One unit of work pays for a makeCluster, a find, the constant work of a union, which means looking up two lists and comparing their sizes, or the move of one position.`,
        },
        {
          at: 'Charge each makeCluster, each find and the constant part',
          say: `First, charge each makeCluster, each find, and the constant part of each union to the operation itself. That is one unit each, so k units for k operations.`,
        },
        {
          at: 'Charge each move to',
          say: `Second, charge each move to the position that moves. A position moves only out of the smaller list, into one at least as large, so its cluster at least DOUBLES each time. A cluster never holds more than n positions. So one position moves at most log base two of n times, and all positions together use at most n log base two of n units.`,
        },
        {
          at: 'With the sequence implementation, any series of k',
          say: `Put together: with sequences, any series of k makeCluster, union and find operations, on an initially empty partition with at most n elements, takes big-Oh of k plus n log n time. Find is big-Oh of one every time. The moves are what union pays for, and they total big-Oh of n log n, however the unions are arranged.`,
        },
        {
          at: 'Moving the larger list instead',
          say: `Why does the size rule matter? Without it, take union of 0 and 1, then union of 0 and 2, and so on, with the growing list moving every time. That costs 1 plus 2 plus and so on up to n minus one moves, which is big-Oh of n squared. Picking the smaller list is the whole trick, and trees will use the same idea for heights.`,
        },
        { sel: '.quiz', say: `Now try the checkpoint. After it, the next chapter stores clusters as trees.` },
      ],
    },
  ],
};
