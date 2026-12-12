/** Narration for "Sets, multisets and multimaps" (maps/src/lessons/sets.js). Format: tts/README.md. */
export default {
  sections: [
    {
      blocks: [
        {
          at: 'Three structures reuse everything about maps',
          say: `This last chapter of the topic looks at three close relatives of the map. Each one reuses everything we built for maps. They differ only in what a key carries: nothing at all, a count, or a whole collection of values.`,
        },
        {
          at: 'is an unordered collection of distinct elements',
          say: `A set is an unordered collection of distinct elements, with add, remove and contains. Think of it as a map with keys and no values. <short pause> A multiset, also called a bag, allows repeats, and count tells you how many copies there are. It's a map from element to count. And a multimap lets one key have many values: get returns all of them. It's a map from key to a collection of values.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'With a hash table underneath, add, remove and contains',
          say: `Start with sets. Put a hash table underneath, and add, remove and contains are big-Oh of one expected. Put a sorted structure underneath instead, and the set can also iterate in order and answer the nearest-element queries from the last chapter.`,
        },
        {
          at: 'The classic set operations are union',
          say: `The classic set operations are union, intersection and difference. With hashing, each one costs a single contains test per element of one set. If both sets are kept as sorted lists, one merge pass does the job in big-Oh of n plus m.`,
        },
        {
          at: 'each costs one contains test per element of one set',
          say: `The table below uses A equal to 2, 5, 8, 11, 14, and B equal to 3, 5, 9, 11, 17. The union is 2, 3, 5, 8, 9, 11, 14, 17. The intersection is just 5 and 11. And A minus B is 2, 8, 14. The merge advances past the smaller front element, and equal fronts mark a common element.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Store each distinct element once, with its count',
          say: `For a multiset, store each distinct element once, along with its count. Add increments the count, starting from zero if the element is new. Remove decrements it, and drops the element when its count reaches zero. Size is the sum of all the counts, which is easy to keep up to date as you go.`,
        },
        {
          at: 'A word-frequency counter is a multiset',
          say: `A familiar example is a word-frequency counter. Each word is an element, and its count is how many times it has appeared. That's exactly a multiset.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'pairs where a key may repeat',
          say: `A multimap stores key and value pairs where a key may repeat. Examples are a course and its students, or a word and the pages it appears on. Underneath is an ordinary map from each key to a list, or a set, of values.`,
        },
        {
          at: 'removeAll(k) drops the key and its list',
          say: `Put appends to the key's list, creating the list if needed. Remove takes out one pair. removeAll drops the key together with its whole list. And size counts pairs, not keys.`,
        },
        {
          at: 'appends to k',
          say: `The figure builds a multimap from courses to students. First, put CS ana, and then MA ben: each is a new key with a one-value collection. Then CS cy joins the existing CS list. PH ana is a new key. Then MA dee and CS eli join their lists, for a size of 6. Notice that ana appears under two keys: values may repeat freely. Try the get CS button: it returns ana, cy and eli.`,
        },
        {
          at: 'Need only membership? A set.',
          say: `So pick the smallest tool. Need only membership? Use a set. Need how many? A multiset. Every value for a key? A multimap. The nearest key? A sorted map. Each is a thin layer over a map, so each inherits the map's running times.`,
        },
        { sel: '.quiz', say: `Now try the checkpoint, the last one for this topic on maps.` },
      ],
    },
  ],
};
