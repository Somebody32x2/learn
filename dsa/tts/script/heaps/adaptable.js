/** Narration for "Adaptable priority queues" (heaps/src/lessons/adaptable.js). Format: tts/README.md. */
const TOKEN = 'A token follows its entry';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'could only leave through removeMin',
          say: `So far, an entry could only leave the heap through removeMin, and its key never changed. Real queues are messier. Picture an operating system that keeps its ready processes in a priority queue, keyed by priority. A user kills a process that isn't at the front. An administrator raises a process's priority. A process gets renamed. Each of these needs a method aimed at one particular entry.`,
        },
        {
          at: 'removes the entry e and returns it',
          say: `That gives three new methods. remove of e removes the entry e and returns it. replaceKey gives e a new key, k. And replaceValue gives e a new value, v.`,
        },
        {
          at: 'besides the usual five is an',
          say: `A priority queue with these three methods, on top of the usual five, is called an adaptable priority queue. Each method is an error if e is not in the queue, for example because it was removed earlier. Shortest-path algorithms depend on replaceKey: Dijkstra's algorithm lowers a vertex's distance key every time it finds a shorter path to it.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'A heap keeps keys in order along each path down',
          say: `The hard part is finding e. A heap keeps keys in order along each path down, but not across, so the only way to look up an arbitrary entry is to scan the whole array. That's big-Oh of n, which would make all three new methods big-Oh of n.`,
        },
        {
          at: 'The fix has two halves',
          say: `The fix has two halves. First, insert returns the entry object it created, and the caller keeps that reference as a token, also called a locator, to name the entry later. Second, every entry is location-aware: besides its key and value, it stores its current index in the array. Whenever bubbling swaps two entries, it rewrites both index fields. So the slot at e's index always holds e, and the token reaches the entry in big-Oh of one.`,
        },
        {
          figure: TOKEN,
          step: 0,
          say: `In this figure, each box is an entry, a key and a value. The arrow is the caller's token, labeled with the index field stored in its entry. First operation: removeMin. The entry with key 3 and value K, at the root, goes.`,
        },
        {
          figure: TOKEN,
          step: 1,
          say: `As in any removeMin, the last entry, 21 C, fills the hole. It moves to index zero, and its index field changes from 12 to zero. A moved key may be too small for its new parent, or too large for its new children.`,
        },
        {
          figure: TOKEN,
          step: 2,
          say: `Its children are 7 and 5. The smaller is 5, and 5 is less than 21, so swap with 5. It has to be the smaller child, because 5 becomes the parent of 7 as well.`,
        },
        {
          figure: TOKEN,
          step: 3,
          say: `5 moves up to index zero, and 21 moves down to index 2. The swap rewrites the index fields of both entries.`,
        },
        {
          figure: TOKEN,
          step: 4,
          say: `Now its children are 8 and 25. The smaller is 8, which is less than 21, so swap with 8. Again the smaller child, so that it can sit above 25.`,
        },
        {
          figure: TOKEN,
          step: 5,
          say: `8 moves up to index 2, and 21 moves down to index 5. Once more, both index fields are rewritten, so each entry still knows where it sits.`,
        },
        {
          figure: TOKEN,
          step: 6,
          say: `Its only child is 10, and 10 is less than 21, so swap with 10. Watch the token here: it points at the entry 10 N.`,
        },
        {
          figure: TOKEN,
          step: 7,
          say: `10 moves up to index 5, and 21 moves down to index 11. The token's entry moved, and its index field moved with it.`,
        },
        {
          figure: TOKEN,
          step: 8,
          say: `21 has reached a leaf at index 11, with nothing below it, so the bubbling stops. That's three swaps in total.`,
        },
        {
          figure: TOKEN,
          step: 9,
          say: `Done. 3 K is gone, down-heap bubbling made three swaps, and every entry that moved knows its new index. Try the other operations in the figure too: replaceKey to 4, replaceKey to 20, and remove of the token.`,
        },
        {
          at: 'so it never needs updating',
          say: `Notice that the token is a reference to the entry object itself, so it never needs updating. The entry moves between slots, and its index field moves with it. In the removeMin we just watched, the call never named the token's entry, 10 N. <short pause> Yet down-heap bubbling lifted it, and its index field followed it from 11 to 5.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Values never affect heap order, so nothing moves',
          say: `Now the three methods. replaceValue is the easy one: go to the slot at e's index and set the value there. Values never affect heap order, so nothing moves. That's big-Oh of one.`,
        },
        {
          at: 'One comparison with the parent picks the direction',
          say: `replaceKey sets the key in that slot. A smaller key can only break heap order with the parent, so bubble up. A larger key can only break it with the children, so bubble down. One comparison with the parent picks the direction, and the whole method is big-Oh of log n.`,
        },
        {
          at: 'whichever its new neighbors require',
          say: `remove works like removeMin, but at index j, the index of e, instead of zero. Move the last entry into slot j, updating its index field, and delete the last position. Then bubble the moved entry up or down, whichever its new neighbors require. If e was itself the last entry, just delete it. That's big-Oh of log n.`,
        },
        {
          at: 'the hole can be anywhere',
          say: `Here's the trap. In removeMin, the entry that fills the hole sits at the root, so it can only sink. In remove, the hole can be ANYWHERE, and the last entry comes from another branch of the tree. It may be smaller than its new parent, and have to climb. So check the parent first, then the children.`,
        },
        {
          at: 'could also be written as',
          say: `You could also write replaceKey as remove followed by insert, with the same log n bound. But that creates a new entry object. The caller's token would still point at the removed one, which is now invalid.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'then one bubbling pass',
          say: `To sum up the running times. size, isEmpty and min stay big-Oh of one, as in any heap. Insert and removeMin stay big-Oh of log n, with constant extra work per swap to update two index fields. replaceValue is big-Oh of one. And replaceKey and remove reach the entry in constant time, then make one bubbling pass: big-Oh of log n.`,
        },
        {
          at: 'The extra index field costs',
          say: `The extra index field costs only constant space per entry, so the heap still uses big-Oh of n space, and none of the old methods gets any slower.`,
        },
        {
          figure: 'Try it: hold a token',
          say: `Now try it yourself. Click any entry to hold a token to it, then call an operation; insert hands you a token to the new entry. Try removing the entry your token points at, then using the token again. Or hold a token to a leaf and call removeMin a few times, and watch the token keep up.`,
        },
        { sel: '.quiz', say: `Then take the checkpoint, the last one on priority queues and heaps.` },
      ],
    },
  ],
};
