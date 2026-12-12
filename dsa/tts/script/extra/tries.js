/** Narration for "Tries" (extra/src/lessons/tries.js). Format: tts/README.md. */
const OPS = 'Insert, search and prefix queries';
const COMP = 'From a standard trie to a compressed trie';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'Autocomplete, spell checkers, routers matching addresses against prefixes',
          say: `Autocomplete, spell checkers, and routers matching addresses against prefixes all keep a set of strings and ask two questions. Is this word in the set? And which words start with these letters? A balanced search tree of whole strings answers the first in big-Oh of log s comparisons for s words. But each comparison may read the whole word, and similar words cost the most. A hash table answers the first quickly, but it can't answer the second at all. Words with the same start hash to unrelated places.`,
        },
        {
          at: 'files strings by their characters, one level per character',
          say: `A trie gets its name from the word retrieval, and it's usually pronounced try. It files strings by their characters, one level per character. All words that start the same way share the same path from the root. So a lookup reads the query once, character by character, and a prefix query is just the subtree under the prefix.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'over an alphabet of size d is an ordered tree',
          say: `The standard trie for a set S of strings, over an alphabet of size d, is an ordered tree. Every node except the root is labeled with one character. The children of a node carry different labels, kept in alphabetical order. The labels on the path from the root to any node spell a prefix of a string in S. And a node where a whole string of S ends carries a word-end mark.`,
        },
        {
          at: 'Every distinct prefix of a word in S has exactly one node',
          say: `The key fact is one node per prefix. Every distinct prefix of a word in S has exactly one node, and every node is such a prefix. So the shape of the trie doesn't depend on the order of insertion, and shared prefixes are stored once. With n the total length of the strings, the trie has at most n plus one nodes. Its height is the length of the longest string, and each node has at most d children.`,
        },
        {
          at: 'A common alternative assumes that no string of S',
          say: `A common alternative assumes that no string is a prefix of another, so every string ends at a leaf. When that assumption fails, it appends a special end character, such as a dollar sign, to every string. The word-end mark does the same job without the extra nodes. La and lamp can both be in the set, with la ending at an inner node.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'All three operations start by walking down from the root',
          say: `Insert, search, and the prefix query all start the same way. They walk down from the root, each time following the child whose label is the next character of the query.`,
        },
        {
          at: 'mark v as a word end',
          say: `Insert walks down the word one character at a time. If the current node has no child labeled with the next character, it adds one in its alphabetical place among the siblings. Then it steps down to that child. After the last character, it marks the node it reached as a word end.`,
        },
        {
          at: 'there is no such child',
          say: `Search does the same walk but never adds anything. At each node it scans the children for the next character, which costs big-Oh of d. If no child matches, it returns false right away. If it gets through the whole query, the answer depends on one thing: whether the final node carries a word-end mark.`,
        },
        {
          at: 'walk down along P as in search',
          say: `The prefix query walks down along the prefix just like search, and returns nothing if a child is missing. Otherwise it returns every marked node in the subtree of the node it reached. Those are exactly the words that start with the prefix.`,
        },
        {
          at: 'Pick an operation',
          say: `The figure below lets you pick an operation. Inserting lad shares the path l, a with lamp, lane and last, and adds just one node. Inserting la adds no node at all, only a mark. And the two searches, lime and li, fail in the two different ways a trie search can fail.`,
        },
        {
          figure: OPS,
          step: 0,
          say: `We start with insert lad. The walk begins at the root and follows the characters of lad one by one. The blue boxes mark nodes where a word ends.`,
        },
        {
          figure: OPS,
          step: 1,
          say: `The first character is l. A child labeled l already exists, so we follow it. L is a prefix of words already in the set, so this node is shared.`,
        },
        {
          figure: OPS,
          step: 2,
          say: `The next character is a. Again, a child labeled a already exists, so we follow it. La is a prefix of words already in the set, so its node is shared too.`,
        },
        {
          figure: OPS,
          step: 3,
          say: `Then comes d. This time there is no child labeled d. So we create one, in its alphabetical position among its siblings, and step down to it. The new node is shown in green.`,
        },
        {
          figure: OPS,
          step: 4,
          say: `We've reached the end of lad, so we mark the last node as a word end. That's one new node in total, one per character not shared with an existing word. Now try Search li, and watch where it stops.`,
        },
        {
          at: 'Reaching the end of the query is not enough',
          say: `Be careful here: a path is not a word. Reaching the end of the query is not enough. Li spells a path in the trie, but only as the start of lily and limb. A search succeeds only if the last node is marked. If you forget that check, every prefix of a stored word looks like a member of the set.`,
        },
        {
          at: 'and then visits its whole subtree',
          say: `A prefix query walks down to the prefix's node, then visits its whole subtree. If it visits the children in alphabetical order, which is a preorder walk, the words come out already sorted. So a trie also sorts a set of strings: insert them all, then walk from the root.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'A standard trie wastes nodes on long chains',
          say: `A standard trie wastes nodes on long chains. In plum, once the path reaches p l u, nothing branches any more, yet each character still gets its own node. A compressed trie, also called a radix trie or Patricia trie, fixes this. It collapses every chain of single-child nodes that end no word into one node, labeled with the whole substring. Search works the same way, but it matches a whole label at each node instead of one character.`,
        },
        {
          figure: COMP,
          step: 0,
          say: `Here is the standard trie of our nine words, from lamp through plum. It has 24 nodes, counting the root, one for each distinct prefix. Many of them have a single child and end no word.`,
        },
        {
          figure: COMP,
          step: 1,
          say: `Below l a, the chain m, p collapses. The m node has one child and ends no word, so the chain becomes a single node labeled m p. That leaves 23 nodes.`,
        },
        {
          figure: COMP,
          step: 2,
          say: `Also below l a, the chain n, e becomes one node labeled n e, for the same reason. That brings us down to 22 nodes.`,
        },
        {
          figure: COMP,
          step: 3,
          say: `The third branch under l a is the chain s, t. It collapses into one node labeled s t, which leaves 21 nodes.`,
        },
        {
          figure: COMP,
          step: 4,
          say: `Now we move to l i. The chain l, y becomes one node labeled l y, since its first node has one child and ends no word. That leaves 20 nodes.`,
        },
        {
          figure: COMP,
          step: 5,
          say: `Next to it, also below l i, the chain m, b collapses into one node labeled m b. That leaves 19 nodes in the tree.`,
        },
        {
          figure: COMP,
          step: 6,
          say: `Now for the p side. Below p i, the chain n, t of pint becomes a single node labeled n t. We're at 18 nodes.`,
        },
        {
          figure: COMP,
          step: 7,
          say: `Below p l, the chain o, t from plot collapses into one node labeled o t. That leaves 17 nodes in the tree.`,
        },
        {
          figure: COMP,
          step: 8,
          say: `And here's the last one. Below p l, the chain u, m from plum becomes one node labeled u m. That leaves 16 nodes.`,
        },
        {
          figure: COMP,
          step: 9,
          say: `The compressed trie has 16 nodes instead of 24. Every node except the root now has at least two children or ends a word. So there are fewer than two s of them, with s equal to 9 words, however long the words are. Switch to the second word set: an, ant and to keep their own nodes, because a word ends at each of them.`,
        },
        {
          at: 'A tree with s leaves has fewer than s branching nodes',
          say: `Why fewer than two s? Every node besides the root has at least two children or ends a word. A tree with s leaves has fewer than s branching nodes. So a compressed trie of s strings has fewer than two s nodes besides the root, compared with up to n plus one for the standard trie. For the first set, 24 nodes became 16.`,
        },
        {
          at: 'Put all n suffixes of a text X',
          say: `Here's a famous application. Put all n suffixes of a text X into a compressed trie, and you get a suffix trie, also called a suffix tree. A pattern P of length m occurs in X exactly when P is a prefix of some suffix. So one walk down the suffix trie tells you whether P occurs in X, in big-Oh of d m time, however long X is. Storing each label as a pair of indexes into X keeps the space at big-Oh of n. It can be built in big-Oh of n time, for a fixed alphabet.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'of total length n over an alphabet of size d',
          say: `Now for the costs. Say the set holds s strings of total length n, over an alphabet of size d, and the query has length m.`,
        },
        {
          at: 'Children in an array of size d',
          say: `The table compares two ways to store children. If children sit in a list you scan, search and insert take big-Oh of d m. With an array of size d, they take just big-Oh of m. A prefix query returning t nodes costs d m plus t with lists, or m plus d t with arrays. Space is big-Oh of n with lists, or d n with arrays. A compressed trie with labels as index triples needs only big-Oh of s, or d s.`,
        },
        {
          at: 'Children in an array of size d',
          say: `The last row of the table is building the trie from scratch, with s inserts. That costs big-Oh of d n when the children are kept in lists, and big-Oh of n when they are kept in arrays.`,
        },
        {
          at: 'never enters the time for a search',
          say: `Notice that the number of strings stored never enters the time for a search. A trie of a million words answers in as many steps as a trie of ten. A hash table at each node gives big-Oh of m expected time with big-Oh of n space. That's the usual compromise for large alphabets such as Unicode.`,
        },
        { sel: '.quiz', say: `Now take the checkpoint. Next up are segment trees and Fenwick trees.` },
      ],
    },
  ],
};
