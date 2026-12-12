/** Narration for "B-trees" (extra/src/lessons/b-trees.js). Format: tts/README.md. */
const INS = 'Insertion: overflow, split, and a new root';
const DEL = 'Deletion: transfer and fusion in a (2,4) tree';
const SEARCH = 'Search: one node read per level';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'too big for memory and lives on disk',
          say: `A balanced binary search tree, like an AVL tree, finds a key among n in about log base two of n steps. That's fast in memory. But a database index or a file system directory is too big for memory and lives on disk. There, data moves in blocks of a few kilobytes, and one block read costs as much as hundreds of thousands of comparisons. A balanced binary tree with a billion keys reads at least 30 blocks per search, each one just to look at a single key.`,
        },
        {
          at: 'The fix is to make each node as big as a block',
          say: `The fix: make each node as big as a block, and put many keys in it. A node with d minus one keys splits the search space d ways, so the tree has about log base d of n levels. With d in the hundreds, three or four block reads find any key in a billion. A B-tree is such a multiway tree, with rules that keep every node at least half full and every leaf at the same depth.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'The keys split the line into c intervals',
          say: `In a multiway search tree, an internal node with c minus one keys, in increasing order, has exactly c children. The keys split the line into c intervals, and each child holds the keys of one interval. The first child holds everything less than the first key, child i holds everything between key i minus one and key i, and the last child holds everything greater than the last key. A binary search tree is just the case c equals two.`,
        },
        {
          at: 'look for it among the keys of the root',
          say: `Searching works the way you'd expect. Look for k among the keys of the root. If it isn't there, it falls into one gap; go down to the child hanging from that gap, and repeat. Reaching a leaf without finding k means k is not in the tree.`,
        },
        {
          at: 'The smallest interesting case is the',
          say: `The smallest interesting case is the two four tree, also called a two three four tree. Every node has 2, 3 or 4 children, so 1 to 3 keys, and all leaves sit at the same depth. B-trees are the same idea, just with a bigger node.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'The root has between 2 and d children',
          say: `Here is the definition of a B-tree of order d. Size: every node other than the root has between the ceiling of d over two, and d children, so between the ceiling of d over two, minus one, and d minus one keys. The root has between 2 and d children, or is a single leaf. Depth: all leaves are at the same depth. As an a, b tree, a is the ceiling of d over two and b is d. The two four tree is the B-tree of order 4.`,
        },
        {
          at: 'The two rules together bound the height',
          say: `Together, the two rules bound the height. In a tree with L levels, the root has at least 2 children, and every node below it has at least a children, where a is the ceiling of d over two. So there are at least two times a to the power L minus two leaves, holding at least two times a to the power L minus one, then minus one, keys. Turn that around to bound L.`,
        },
        {
          at: 'levels of an order-d B-tree with n keys',
          say: `The number of levels L is at most one, plus the log, base the ceiling of d over two, of the quantity n plus one, over two. So the height is big-Oh of log n over log d, which is big-Oh of log base d of n. <short pause> And even a full tree, with d minus one keys in every node, has at least log base d of the quantity n plus one levels.`,
        },
        {
          at: 'binary search tree, perfectly balanced',
          say: `For a billion keys, the table shows how quickly the height drops. A perfectly balanced binary search tree needs 30 levels. A two four tree needs between 15 and 29. Order 16 needs 8 to 10, and order 128 exactly 5. Order 256, one 4 kilobyte block per node, needs 4 or 5 levels. And order 1024 needs only 3 or 4.`,
        },
        {
          at: 'Check which convention a question uses',
          say: `A warning: books count differently. Here the order is the maximum number of children, as in Knuth. CLRS uses the minimum degree t instead: every node but the root has t to two t children, which is order two t. Some texts count keys instead of children. So check the convention before you compute any bounds.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'A new key always goes into a',
          say: `Insertion. A new key always goes into a leaf: search for it, and put it where the search ends, in sorted position. If the leaf now holds d keys, one too many, it overflows. Split it. The key in position m, the ceiling of d plus one, over two, moves up into the parent. Keys left of it stay, and keys right of it form a new node, the parent's child just right of the key that moved up.`,
        },
        {
          at: 'the leaf where the search for k ends',
          say: `The pseudocode spells this out. Find the leaf and add k in sorted order. Then, while the node holds d keys, split it: the keys after position m go to a new right node, the keys before it stay. If the node was the root, make a new root holding just the middle key, and the tree is one level taller. Otherwise, push the middle key into the parent, with the new node to its right, and check the parent next.`,
        },
        {
          at: 'Step through three runs',
          say: `The figure has three runs: a two four tree, an order 3 tree fed sorted keys, and an order 5 tree. The two four example ends with a split that climbs all the way to the root.`,
        },
        {
          figure: INS,
          step: 0,
          say: `We start with an empty B-tree of order 4. Every node holds at most 3 keys, and every node but the root at least 1. We'll insert twelve keys, starting with 4, 6, 12 and 15.`,
        },
        {
          figure: INS,
          step: 1,
          say: `Insert 4. The tree is empty, so 4 becomes the root, a leaf with just one key. There's nothing else to check yet.`,
        },
        {
          figure: INS,
          step: 2,
          say: `Insert 6. The root is still a leaf, so 6 goes straight into it, in sorted position. It holds 2 keys, within the limit of 3.`,
        },
        {
          figure: INS,
          step: 3,
          say: `Insert 12. Same thing: it goes into the root in sorted position. The root now holds 3 keys, exactly the limit, so we're still fine.`,
        },
        {
          figure: INS,
          step: 4,
          say: `Insert 15. Now the root holds 4 keys, one more than the 3 allowed. That's an overflow, and the node has to split.`,
        },
        {
          figure: INS,
          step: 5,
          say: `Split. The third of the four keys, 12, moves up. 4 and 6 stay, and 15 becomes a new node to the right. There's no parent, so 12 becomes a new root, and the tree grows one level taller. All leaves move down together.`,
        },
        {
          figure: INS,
          step: 6,
          say: `Insert 3. It's less than 12, so it goes into the first child, the leaf holding 4 and 6. That leaf now holds 3 keys: within the limit, done.`,
        },
        {
          figure: INS,
          step: 7,
          say: `Insert 5. Again less than 12, so into the first child, which now holds 3, 4, 5 and 6. Four keys, one too many: another overflow.`,
        },
        {
          figure: INS,
          step: 8,
          say: `Split. The third key, 5, moves up into the parent. 3 and 4 stay, and 6 becomes a new node to its right. The parent, now 5 and 12, has room: done.`,
        },
        {
          figure: INS,
          step: 9,
          say: `Insert 10. It lies between 5 and 12, so it goes to the second child, the leaf holding 6. Now that leaf holds 6 and 10: done.`,
        },
        {
          figure: INS,
          step: 10,
          say: `Insert 8, also between 5 and 12. It lands in the same leaf, which becomes 6, 8 and 10. Three keys, exactly the limit, still fine.`,
        },
        {
          figure: INS,
          step: 11,
          say: `Insert 11. Same leaf again, and now it holds four keys: 6, 8, 10 and 11. One more than allowed: an overflow.`,
        },
        {
          figure: INS,
          step: 12,
          say: `Split. The third key, 10, moves up into the parent. 6 and 8 stay, and 11 becomes a new node to its right. The parent, now 5, 10 and 12, still has room.`,
        },
        {
          figure: INS,
          step: 13,
          say: `Insert 13. It's greater than 12, so it goes to the last child, the leaf holding 15. That leaf now holds 13 and 15: done.`,
        },
        {
          figure: INS,
          step: 14,
          say: `Insert 14, also greater than 12. It goes into the last leaf, which becomes 13, 14 and 15. Three keys, still within the limit.`,
        },
        {
          figure: INS,
          step: 15,
          say: `Insert 17. The last leaf now holds 13, 14, 15 and 17. Four keys: an overflow, and this time the split will cascade.`,
        },
        {
          figure: INS,
          step: 16,
          say: `Split. The third key, 15, moves up into the parent. 13 and 14 stay, and 17 becomes a new node. But now the parent holds 4 keys, so it overflows too, and splits next.`,
        },
        {
          figure: INS,
          step: 17,
          say: `The parent splits. Its third key, 12, moves up. 5 and 10 stay, and 15 becomes a new node to the right. There's no parent, so 12 becomes a new root, and the tree grows one level taller.`,
        },
        {
          figure: INS,
          step: 18,
          say: `Done: 12 keys in 3 levels, every leaf at depth 2. A search reads one node per level. Now try the order 3 run with sorted keys: it splits the rightmost leaf over and over.`,
        },
        {
          at: 'A split never moves a node to another level',
          say: `Why do all leaves stay at one depth? A split never moves a node to another level: it turns one node into two, side by side, and pushes one key up. The only way to grow taller is a root split, which adds a level ABOVE everything, so every path grows by one at once. And both halves keep at least the ceiling of d over two, minus one keys, so the size rule holds too.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Deleting from a leaf is the easy case',
          say: `Deleting from a leaf is the easy case. To delete a key from an internal node, first swap it with its predecessor, the largest key in the subtree to its left. Step once into the left child, then always into the last child, until you reach a leaf. The predecessor fits the gap. Now the key sits in a leaf, and removing it disturbs no child pointers.`,
        },
        {
          at: 'If the leaf is left with fewer than',
          say: `If the leaf is left with fewer than the ceiling of d over two, minus one keys, it underflows. Then look at its adjacent siblings. There are two possible repairs, shown in the table.`,
        },
        {
          at: 'A sibling has more than the minimum',
          say: `First, transfer, when a sibling has more than the minimum. The parent's key that separates the two moves down into the underflowing node, and the sibling's nearest key moves up to replace it. With internal nodes, the sibling's nearest child moves over too. No other node changes size, so you're done.`,
        },
        {
          at: 'Every adjacent sibling has exactly the minimum',
          say: `Second, fusion, when every adjacent sibling has exactly the minimum. Merge the node with a sibling, pulling the separating key down from the parent. The merged node has at most two times the quantity, the ceiling of d over two minus one, keys, which is at most d minus one, so it fits. But the parent lost a key and may underflow: repeat there.`,
        },
        {
          at: 'A fusion that empties the root',
          say: `If a fusion empties the root, leaving it with no keys and one child, remove it. The tree gets one level shorter, again for every leaf at once. The figure starts from the tree the two four insertions built, and tries the left sibling first, then the right.`,
        },
        {
          figure: DEL,
          step: 0,
          say: `Here is that order 4 tree, where every node but the root keeps at least one key. We'll delete five keys in turn: 17, 12, 4, 14 and 6.`,
        },
        {
          figure: DEL,
          step: 1,
          say: `Delete 17. It sits in a leaf, so it can simply be taken out, without any swap. Let's see what that leaves behind.`,
        },
        {
          figure: DEL,
          step: 2,
          say: `Remove 17. Its node is left with zero keys, fewer than the one required. That's an underflow, so look at the adjacent siblings.`,
        },
        {
          figure: DEL,
          step: 3,
          say: `Transfer. The left sibling has a key to spare. The separating key, 15, moves down from the parent into the empty node, and the sibling's largest key, 14, moves up to replace it. Done.`,
        },
        {
          figure: DEL,
          step: 4,
          say: `Delete 12. It's in an internal node, so first find its predecessor: go to the child left of 12, then always to the last child. That's 11, in a leaf.`,
        },
        {
          figure: DEL,
          step: 5,
          say: `Swap 12 with its predecessor 11. Keys stay in order, since 11 is larger than everything left of it and smaller than everything right. Now 12 is in a leaf.`,
        },
        {
          figure: DEL,
          step: 6,
          say: `Remove 12. Its node is left with zero keys, so it underflows again. Look at the adjacent siblings for a key to spare.`,
        },
        {
          figure: DEL,
          step: 7,
          say: `Transfer. The left sibling can spare a key. The separating key 10 moves down from the parent, and the sibling's largest key, 8, moves up to replace it. Done.`,
        },
        {
          figure: DEL,
          step: 8,
          say: `Delete 4. It sits in a leaf, so it can simply be taken out. This one turns out to be the easy case.`,
        },
        {
          figure: DEL,
          step: 9,
          say: `Remove 4. The node keeps one key, which meets the minimum of one. No underflow, so we're done right away.`,
        },
        {
          figure: DEL,
          step: 10,
          say: `Delete 14. It's in an internal node, so find its predecessor: go to the child left of 14, then always to the last child. That's 13, in a leaf.`,
        },
        {
          figure: DEL,
          step: 11,
          say: `Swap 14 with its predecessor 13. Order is kept: 13 is larger than everything on its left and smaller than everything on its right. Now 14 is in a leaf.`,
        },
        {
          figure: DEL,
          step: 12,
          say: `Remove 14. The node is left with zero keys, fewer than the one required: an underflow. Check the adjacent siblings.`,
        },
        {
          figure: DEL,
          step: 13,
          say: `Fusion. The only adjacent sibling has just the minimum, one key. So merge the node with its right sibling, pulling the separating key 13 down from the parent, giving 13 and 15. But the parent lost a key and now underflows itself.`,
        },
        {
          figure: DEL,
          step: 14,
          say: `One level up, a transfer. The left sibling has a key to spare. The separating key 11 moves down, and the sibling's largest key, 8, moves up to replace it, taking the child next to it along. Done.`,
        },
        {
          figure: DEL,
          step: 15,
          say: `Delete 6. It sits in a leaf, so it can simply be taken out. This last deletion will end up shrinking the whole tree.`,
        },
        {
          figure: DEL,
          step: 16,
          say: `Remove 6. The node is left with zero keys, fewer than the one required: an underflow. Look at the adjacent siblings once more.`,
        },
        {
          figure: DEL,
          step: 17,
          say: `Fusion. The only adjacent sibling has just one key. Merge the node with its left sibling, pulling the separating key 5 down from the parent, giving 3 and 5. The parent now underflows: repeat one level up.`,
        },
        {
          figure: DEL,
          step: 18,
          say: `Fusion again. The only adjacent sibling has just one key, so merge with the right sibling, pulling 8 down from the parent, giving 8 and 11. That parent was the root, and it's now empty, with a single child.`,
        },
        {
          figure: DEL,
          step: 19,
          say: `Remove the empty root. Its only child becomes the new root. The tree is one level shorter, and every leaf moved up together, so all leaves stay at one depth.`,
        },
        {
          at: 'Always check the siblings for a spare key first',
          say: `So always try a transfer before a fusion. A transfer fixes the underflow on the spot, while a fusion takes a key from the parent and can cascade to the root. Fusing with a sibling that has keys to spare isn't just wasteful: the merged node could end up with more than d minus one keys, breaking the size rule.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Inside a node it can binary search',
          say: `A search reads one node per level. Inside a node, it can binary search the up to d minus one keys in big-Oh of log d time. But on disk, what matters is the number of block transfers, and that's the number of levels. A 4 kilobyte block with 16 byte entries holds about 256 of them, so d is about 256, and a billion keys fit in at most 5 levels. With the top levels cached in memory, that leaves a couple of disk reads per search.`,
        },
        {
          figure: SEARCH,
          step: 0,
          say: `This is the order 5 tree from the insertion figure. Search for 27. Read the root, holding 25: one disk block. 27 is greater than 25, so go to the second child.`,
        },
        {
          figure: SEARCH,
          step: 1,
          say: `Read the node holding 30 and 40. 27 isn't here, and it's less than 30, so take the first child. Two nodes read so far.`,
        },
        {
          figure: SEARCH,
          step: 2,
          say: `Read the leaf holding 26 and 27. There it is: found, after three node reads, one per level. Try searching for 33: it isn't in the tree, so the search ends in a leaf.`,
        },
        {
          at: ['For n keys in a B-tree of order d', 'then at most one split per level'],
          say: `Here are the costs for n keys in a B-tree of order d. Search takes big-Oh of log base d of n block transfers, and big-Oh of log n computation. Insert and remove also take big-Oh of log base d of n transfers: at most one split or fusion per level, plus one transfer. Their computation is big-Oh of d times log base d of n. Space is big-Oh of n, since every node but the root is at least half full.`,
        },
        {
          at: 'hence the factor d in the computation',
          say: `Why the factor d? A split or a fusion copies big-Oh of d keys within memory. But the number of blocks touched is still a constant per level, and on disk, that's what really counts.`,
        },
        {
          at: 'Real databases and file systems mostly use a variant',
          say: `Real databases and file systems mostly use a variant, the B plus tree. All keys and records live in the leaves; internal nodes hold only copies of keys as signposts, and the leaves are linked left to right. Internal nodes then fit even more children per block, and a range query finds its first key and walks along the leaf list.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint on splits, transfers, fusions and height bounds. After that, we move on to the next chapter, skip lists.`,
        },
      ],
    },
  ],
};
