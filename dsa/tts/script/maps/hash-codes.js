/** Narration for "Hash codes and compression" (maps/src/lessons/hash-codes.js). Format: tts/README.md. */
const WORD = 'From a word to a bucket';
const PATTERN = 'Keys with a pattern, three compression functions';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'keeps an array A of capacity N',
          say: `A hash table keeps an array of capacity N, called the buckets, and a hash function h. The hash function sends every key to an index from zero to N minus one. To find key k, look in bucket h of k. If h spreads the keys evenly, each bucket holds about n over N entries. Then a lookup costs big-Oh of one on average.`,
        },
        {
          at: 'Collisions cannot be avoided',
          say: `When two different keys get the same bucket, they collide. Collisions can't be avoided, because there are far more possible keys than buckets. So a hash table needs a plan for them, and that is the next two chapters. <short pause> First, the hash function itself. It works in two stages.`,
        },
        {
          at: 'It depends only on the key, never on N',
          say: `Stage one is the hash code. It turns a key into any integer, positive or negative. It depends only on the key, never on N, so a key keeps its code when the table grows. Stage two is compression. It turns that integer into an index from zero to N minus one, and it does depend on N.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Otherwise get would search the wrong bucket',
          say: `Hash codes have one hard rule. Keys that are equal must get EQUAL codes. Otherwise get would search the wrong bucket for a key that is really there. And there is one wish: keys that differ should get different codes as often as possible.`,
        },
        {
          at: 'Some ways to turn a key into an int',
          say: `So how do we turn a key into an int? The page lists four ways.`,
        },
        {
          at: 'A byte, short, char or int already is an integer',
          say: `First, use the bits themselves. A byte, short, char or int already is an integer. A 64-bit long or double can fold its two 32-bit halves together with exclusive or, so both halves count. <short pause> Second, sum the parts. For a string, add up the character codes. It's simple but order-blind: every anagram collides, and short English words crowd into a narrow range of sums.`,
        },
        {
          at: 'Overflow simply wraps around',
          say: `Third, the polynomial code. Treat the characters as coefficients of a polynomial in some constant a, and compute it with Horner's rule: at each step, h becomes a times h, plus the next character. Overflow simply wraps around. Constants like 33, 37, 39 or 41 give very few collisions on English words. Java's String uses 31. <short pause> Fourth, cyclic shift: rotate the running code by a few bits, then add the next character. Rotating by 5 bits works well for words.`,
        },
        {
          figure: WORD,
          say: `Here the word stop goes through all three. With a equal to 33, Horner's rule gives 115, then 3911, then 129174, and finally 4262854. The sum of codes is 454, which lands in bucket 12 when N is 13. The polynomial and cyclic codes both land in bucket 11. Now type an anagram, like pots or spot: the sum stays the same, but the polynomial code does not.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'A prime N helps',
          say: `Now compression. The division method takes the code mod N. A prime N helps. If N shares a factor with a pattern in the codes, say all multiples of 8, or all ending in the same digits, those keys pile into a few buckets. Patterns that line up with N still collide, though.`,
        },
        {
          at: 'It scrambles the pattern before the final mod',
          say: `The MAD method, multiply, add, divide, first computes a times i, plus b, mod a prime p bigger than N, and then takes that mod N. The values a and b are chosen at random. This scrambles the pattern before the final mod. Over the random choice of a and b, two distinct codes collide with probability about 1 over N, the best one could hope for.`,
        },
        {
          figure: PATTERN,
          say: `These eight keys, 8, 24, 40, up to 120, are all 8 more than a multiple of 16. With k mod 16, every one of them lands in bucket 8: one of sixteen buckets used. Now switch to k mod 13, or to the MAD function, which here is 7 k plus 3, mod 109, then mod 16. Watch the keys spread out.`,
        },
        {
          at: 'keeps the arithmetic visible',
          say: `From here on, the chapters use integer keys that are their own hash code, compressed by division: h of k is k mod N. That keeps the arithmetic visible, so you can check every bucket by hand.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. Next up is separate chaining, our first plan for handling collisions.`,
        },
      ],
    },
  ],
};
