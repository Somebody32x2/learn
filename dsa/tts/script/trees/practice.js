/** Narration for "Restructure drills" (trees/src/lessons/practice.js). Format: tts/README.md. */
export default {
  sections: [
    {
      blocks: [
        {
          at: 'Endless random trees',
          say: `This chapter is pure practice, with endless random trees. For each one, you find z, y and x, name the case, and predict which node ends up on top. Then you watch the restructure run.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Each drill is a random AVL tree',
          say: `Each drill is a random AVL tree that one insertion or deletion has just knocked out of balance. Work through it the way you would on an exam. First z, the first unbalanced node walking up from the change. Then y, z's taller child. Then x, y's taller child. <short pause> Next, name the case. Last, say which node becomes the new top: the middle key of the three. A wrong click gets a specific hint.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: 'Drill',
          say: `Here's the drill. Choose Insertions or Deletions at the top. After an insertion, the new key is green. After a deletion, the removed key's parent is outlined. Click z, y and x on the tree. On a deletion, if y's children tie in height, pick the one on the same side as y. Then pick the case: left-left, left-right, right-right or right-left. If you get stuck, turn on the balance factors. The score counts your perfect runs. When you're done, the Playground is next.`,
        },
      ],
    },
  ],
};
