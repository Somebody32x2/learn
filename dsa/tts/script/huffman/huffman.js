/** Narration for "Huffman coding" (huffman/src/lessons/huffman.js). Format: tts/README.md. */
const BUILD = 'Building the Huffman tree';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'Storing text as bits needs a',
          say: `To store text as bits, we need a code: a bit string for every character. ASCII spends 8 bits on each one. A text with only d different characters could get by with the ceiling of log base two of d bits each. A fixed length is easy to decode, since you just cut every k bits. But it's wasteful: an e costs as much as a z.`,
        },
        {
          at: 'spends fewer bits on frequent characters',
          say: `A variable-length code spends fewer bits on frequent characters. The catch is decoding: the reader has to know where one code ends and the next begins. That's safe when the code is prefix-free, also called a prefix code. No character's code is the beginning of another's.`,
        },
        {
          at: 'Draw a prefix-free code as a binary tree',
          say: `A prefix-free code is really a binary tree. Every character is a leaf, and its code is the path from the root: 0 for a left edge, 1 for a right edge. A character never sits above another one, so no code begins another. To decode, walk down from the root one bit at a time, and restart at the root after every leaf.`,
        },
        {
          at: 'and the whole text takes',
          say: `If character c has frequency f of c, and sits at depth d of c, then its code is d of c bits long. So how many bits does the whole text take?`,
        },
        {
          at: 'the number of bits in the encoded text',
          say: `The cost of a tree T is the sum, over all characters c, of f of c times d of c. That is exactly the number of bits in the encoded text. Huffman's algorithm finds a tree with the SMALLEST possible cost.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Start with every character as a one-node tree',
          say: `Here's the greedy idea. Start with every character as a one-node tree, weighted by its frequency. Then keep joining the two lightest trees under a new root, until only one tree is left.`,
        },
        {
          at: 'compute f(c) for every character c of X',
          say: `In pseudocode: count the frequency of every character, and insert each character as a one-node tree into a priority queue, keyed by its frequency. While the queue holds more than one tree, call removeMin twice, giving T one and T two. Build a new tree with T one as the left subtree and T two as the right, and insert it back with the sum of the two weights. The last tree left is the answer.`,
        },
        {
          at: 'The rarest characters are merged first',
          say: `The rarest characters get merged first, so they end up deepest, with the longest codes. The most frequent are merged last, and stay near the root. Let's step through a run.`,
        },
        {
          figure: BUILD,
          step: 0,
          say: `This is the a to f table from CLRS, with frequencies in thousands. Six characters make six one-node trees, each keyed by its frequency: f 5, e 9, c 12, b 13, d 16, and a 45. They all go into the priority queue, drawn smallest first.`,
        },
        {
          figure: BUILD,
          step: 1,
          say: `removeMin twice. First comes the leaf f, at 5, then the leaf e, at 9. They are the two least frequent trees left.`,
        },
        {
          figure: BUILD,
          step: 2,
          say: `Join them under a new root of weight 5 plus 9, which is 14. f goes on the left, edge 0, and e on the right, edge 1. The new tree goes back into the queue. 5 trees left.`,
        },
        {
          figure: BUILD,
          step: 3,
          say: `Next, removeMin twice gives the leaf c, at 12, then the leaf b, at 13. Again, the two least frequent trees left.`,
        },
        {
          figure: BUILD,
          step: 4,
          say: `Join them under a new root of weight 12 plus 13, that's 25. c goes on the left, b on the right. Insert it back. 4 trees left.`,
        },
        {
          figure: BUILD,
          step: 5,
          say: `Now the two lightest are the merged tree of weight 14, and the leaf d, at 16. A merged tree competes in the queue just like a leaf.`,
        },
        {
          figure: BUILD,
          step: 6,
          say: `Join them under a new root: 14 plus 16 is 30. The tree of weight 14 goes on the left, and d on the right. Insert it back. 3 trees left.`,
        },
        {
          figure: BUILD,
          step: 7,
          say: `removeMin twice: the tree of weight 25, then the tree of weight 30. Notice that a, at 45, is still waiting in the queue.`,
        },
        {
          figure: BUILD,
          step: 8,
          say: `Join them under a new root of weight 25 plus 30, which is 55. Insert it back. Only 2 trees are left.`,
        },
        {
          figure: BUILD,
          step: 9,
          say: `Finally, removeMin twice: the leaf a, at 45, then the tree of weight 55. These are the last two trees.`,
        },
        {
          figure: BUILD,
          step: 10,
          say: `Join them under a root of weight 45 plus 55, that's 100. One tree is left: the Huffman tree. The most frequent character, a, sits right below the root, while f and e, the rarest, are deepest.`,
        },
        {
          figure: BUILD,
          step: 11,
          say: `Now read each code from the root down: 0 for every left edge, 1 for every right edge. The total is 224 bits for all 100 characters, against 300 with a fixed 3-bit code. And 224 is also the sum of the merged weights. Try another example, or type a text of your own.`,
        },
        {
          at: 'When two trees have the same weight',
          say: `What about ties? When two trees have the same weight, either may come out first. Different choices give different trees and different codes, but always the same total cost. The figures break ties in favor of the tree made first, so the run is the same every time.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'The decoder needs the tree',
          say: `To decode, the decoder needs the tree, or the code table. It follows one edge per bit, and reaching a leaf ends a character. Because the code is prefix-free, there is never a choice to make.`,
        },
        {
          at: 'The decoder needs the tree',
          say: `The figure decodes the bits one, one, zero, zero, zero, one, zero, zero, one, one, zero, one, using the tree we just built. The first three bits go right, right, then left, through the nodes of weight 55, 30 and 14. The next zero reaches a leaf: output f, and start again at the root. The very next zero is a leaf at once: a.`,
        },
        {
          at: 'The decoder needs the tree',
          say: `Then one, zero, zero: right to 55, left to 25, left to the leaf c. Last, one, one, zero, one: right to 55, right to 30, left to 14, and right to the leaf e. <short pause> The bits spell face. Step through the figure to watch each edge.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Merging the two rarest characters first is safe',
          say: `Why is the greedy choice safe? First, an optimal tree is full: an inner node with only one child could be removed, shortening every code below it. So its deepest level has two sibling leaves. Swap the two least frequent characters, x and y, into those two spots. Each swap moves a rarer character down and a more frequent one up, which cannot raise the cost.`,
        },
        {
          at: 'So some optimal tree has x and y as siblings',
          say: `So some optimal tree has x and y as siblings. Now replace them by one character, with frequency f of x plus f of y. Every tree for this smaller problem becomes a tree for the old one, with exactly f of x plus f of y more bits. So solving the smaller problem optimally, which is what the rest of the run does, solves the whole one.`,
        },
        {
          at: 'A useful consequence: each merge of weights',
          say: `A useful consequence: each merge of weights f one and f two adds f one plus f two to the cost, one bit for every character below the new root. So the cost is the sum of all the merged weights. That's the quickest way to check an answer, like the 224 bits we found earlier.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'For a text of n characters with d distinct ones',
          say: `Now the running time. Take a text of n characters, with d distinct ones. The table counts each kind of work, and what one unit of it costs.`,
        },
        {
          at: '2 removeMins and 1 insert',
          say: `Counting frequencies is n steps of constant work. Inserting the d leaves costs big-Oh of log d each. Then come d minus one merges, each two removeMins and one insert, again big-Oh of log d each. Reading off the codes is one walk over two d minus one nodes. The total is big-Oh of n plus d log d.`,
        },
        {
          at: 'two plain FIFO queues',
          say: `One more trick. The merged weights come out in nondecreasing order. So if the leaves are already sorted by frequency, two plain FIFO queues, one for leaves and one for merged trees, can replace the heap. The two smallest trees are always among the two fronts. Building the tree is then big-Oh of d: linear time.`,
        },
        { sel: '.quiz', say: `Now take the checkpoint: build a Huffman tree of your own, count its bits, and decode a word.` },
      ],
    },
  ],
};
