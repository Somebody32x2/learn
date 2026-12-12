/** Narration for "The map ADT" (maps/src/lessons/map-adt.js). Format: tts/README.md. */
const LIST = 'A map as an unsorted list of entries';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'Keys are unique: a map holds at most one entry per key',
          say: `A map stores entries, each one a key k and a value v. Keys are unique: a map holds at most one entry per key, and you find a value by giving its key. Many keys may share the same value, though. You will also hear this idea called an associative array, or a dictionary.`,
        },
        {
          at: 'The key is what you already know',
          say: `Maps are everywhere. A phone's contacts map a name to a number. A compiler's symbol table maps an identifier to its type and address. A cache maps a URL to a page, and a gradebook maps a student ID to a record. <short pause> The key is what you already know. The value is what you want.`,
        },
        {
          at: 'The methods of a map M',
          say: `Here are the methods of a map M. Pay close attention to what each one returns, because exam questions love to ask about that.`,
        },
        {
          at: 'replace its value with v; else add',
          say: `get looks up k and returns its value, or null if k is not a key. put checks first. If k is already a key, it replaces the value and returns the OLD value. If k is new, it adds the entry and returns null. remove deletes k's entry and returns its value, or null if k was missing. Then size gives n, isEmpty tells whether n is zero, and keySet, values and entrySet let you iterate. values can repeat, one per entry.`,
        },
        {
          at: 'null means two things',
          say: `One warning. If a map allows null as a value, then get returning null is ambiguous. It could mean k is missing, or it could mean k maps to null. Java's Map adds containsKey to tell the two apart. The figures in this lesson never store null values.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'The simplest map: an unsorted list',
          say: `So how do we actually build a map? Start with the simplest possible version, an unsorted list.`,
        },
        {
          at: 'Keep the entries in an array list, in no particular order',
          say: `Keep the entries in an array list, in no particular order. Every method has to find the key first. Nothing tells you where that key is, so each method scans from the front.`,
        },
        {
          at: 'scan until an entry has key k',
          say: `get scans until it finds an entry with key k, and returns its value. Reaching the end means k is missing. put also scans. If it finds k, it overwrites the value. Otherwise it appends the new entry at the end. You cannot skip that scan, because appending without it could create a second entry for k.`,
        },
        {
          at: 'Order does not matter, so nothing needs to shift',
          say: `remove scans too. If it finds the key, it moves the LAST entry into the empty slot and shrinks the list by one. The order doesn't matter, so nothing needs to shift over.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: LIST,
          step: 0,
          say: `Here is a small map of fruit, with each box holding a key and its value. Let's call get on lime. The scan starts at index zero, where the key is fig. That's not lime, so move on.`,
        },
        {
          figure: LIST,
          step: 1,
          say: `Entry 1 has key kiwi. Still not lime, so keep scanning.`,
        },
        {
          figure: LIST,
          step: 2,
          say: `Entry 2 has key lime. Found it, after 3 comparisons. Now pick the other operations in the figure. Try get on plum, which is missing, and watch the scan run all the way to the end. Then try put on kiwi and put on plum, and compare a replace with an add.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Each operation costs one comparison per entry passed',
          say: `Each operation costs one comparison per entry it passes. So get, put and remove are all big-Oh of n in the worst case. And for any missing key, the scan always takes n comparisons. This list is fine for a handful of entries, and hopeless for a million.`,
        },
        {
          at: 'balanced search tree',
          say: `This table previews the rest of the topic. The unsorted list is big-Oh of n for everything. A hash table gets all three down to big-Oh of one, expected. A sorted array gives get in big-Oh of log n, but put and remove stay big-Oh of n. A balanced search tree does all three in big-Oh of log n.`,
        },
        {
          at: 'The idea of hashing',
          say: `Why is the scan slow? Because a key carries no address. A hash table computes one. A function turns the key into an array index, so get jumps straight to the right slot. <short pause> The next chapters build that function, and deal with what happens when two keys land on the same index.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. After that, we'll look at hash codes and compression.`,
        },
      ],
    },
  ],
};
