/** Narration for "Playground" (trees/src/lessons/playground.js). Format: tts/README.md. */
export default {
  sections: [
    {
      blocks: [
        {
          at: 'Compare a plain BST with an AVL tree',
          say: `This is the last chapter of the trees topic: a playground. Any keys, in any order. The idea is simple. Feed the same input to a plain BST and to an AVL tree, and compare the shapes you get.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Type one key to watch it step by step',
          say: `You can type a single key to watch its insertion step by step. Or type several keys separated by spaces, for example 10, 20, 30, 40, 50, 60, 70, and the whole tree is built at once.`,
        },
        {
          at: 'Switch the tree type to see the same keys',
          say: `Then switch the tree type to see the same keys as a plain BST. With sorted input like that, the plain BST turns into a list: every new key goes to the right of the last one. The AVL tree stays short, because its rotations keep it balanced.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: 'Tree playground',
          step: 0,
          say: `Here is the playground. It starts with an AVL tree holding 50, 25, 75, 12, 37, 62 and 87. Type a key and press Insert, or remove one. The buttons let you watch each rebalancing either as rotations or as one restructure. Try the sorted keys 10 through 70 in both tree types, and compare the heights. <short pause> That wraps up the trees topic.`,
        },
      ],
    },
  ],
};
