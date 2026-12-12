/** Narration for "Justification techniques" (analysis/src/lessons/justify.js). Format: tts/README.md. */
const INV = 'A loop invariant, checked every time round';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'A few patterns cover nearly every argument',
          say: `Claims like "this algorithm is correct" or "this loop runs in big-Oh of n time" need a justification. That means an argument that leaves no room for doubt. The good news is that a few patterns cover nearly every argument in this course. Let's go through them one at a time.`,
        },
        {
          at: 'claims are proved by exhibiting one example',
          say: `The simplest pattern is proof by example. A "there exists" claim is proved by showing one example. A "for every" claim is the opposite. No number of examples can prove it, but a single counterexample refutes it.`,
        },
        {
          at: 'keeps being prime for a long while',
          say: `Take n squared, plus n, plus 41. It's prime at n equals 0, 1 and 2, and it keeps being prime for a long while. Test a handful of values and you'd guess it's always prime. <short pause> But it first fails at n equals 40, where it equals 1681, which is 41 times 41. Many confirming cases are not a proof.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'is logically the same as its',
          say: `"If p then q" means exactly the same as its contrapositive: "if not q, then not p". Sometimes the second is much easier to prove. Say we want to show that if x plus y is at least 10, then x is at least 5 or y is at least 5. Suppose instead that x is less than 5 and y is less than 5. Adding them, x plus y is less than 10. Done, with no case analysis.`,
        },
        {
          at: 'assumes the claim is false and derives something impossible',
          say: `A proof by contradiction assumes the claim is false, and then derives something impossible. The classic example: there is no largest prime. Suppose some list of primes, p one through p k, were all of them. Multiply them together and add one. That number leaves remainder 1 when divided by every prime on the list, so its prime factors are missing from the list. That's a contradiction.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Like dominoes, the first falls and each knocks over the next',
          say: `Induction proves a claim q of n for every n from 1 up. You show two things. The base case: q of 1 is true. The inductive step: if q of j is true for every j less than n, then q of n is true. It works like dominoes. The first one falls, and each one knocks over the next.`,
        },
        {
          at: 'the sum of the first n odd numbers is',
          say: `Here's a claim: the sum of the first n odd numbers is n squared. The base case is 1 equals 1 squared. For the step, assume the first n minus one odd numbers sum to n minus one, squared. Now add the n-th odd number, two n minus one. Expand n minus one, squared, add two n minus one, and you get exactly n squared.`,
        },
        {
          at: 'each odd number is exactly the L that grows a square',
          say: `The figure shows why. Start with one cell: 1 is 1 squared, the base case. Add 3 as an L of two plus one cells around it, and you get a 2 by 2 square, 4. Add 5 as an L around that, and you get 9, a 3 by 3 square. Then 7 gives 16, 9 gives 25, and 11 gives 36, which is 6 squared. Each odd number, shown in blue, is exactly the L that grows the square by one.`,
        },
        {
          at: 'Without a true base case, nothing falls',
          say: `Always check the base case. An inductive step can hold even when the claim is false everywhere. For example, "n equals n plus one" implies "n plus one equals n plus two", yet neither is ever true. Without a true base case, nothing falls. Also, the base case doesn't have to be 1. Some claims only start later, like two to the n is greater than n cubed.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'A loop is a kind of induction',
          say: `A loop is a kind of induction. A loop invariant is a statement that has three properties. One, it's true before the loop starts. Two, each iteration keeps it true. And so three, it's still true when the loop ends. At that point it should give us the result we want.`,
        },
        {
          at: 'keeping m, the index of the smallest entry seen',
          say: `Our example is positionOfSmallest. It scans the array A with j running from 1 to n minus one, and it keeps m, the index of the smallest entry seen so far. The invariant at the top of each iteration says that A of m is the smallest of A zero through j minus one. When the loop ends, j equals n, and that range is the whole array.`,
        },
        {
          figure: INV,
          step: 0,
          say: `Before the first iteration, j is 1. The range A zero through zero holds just the first entry, and m is 0, pointing to the smallest of it. So the invariant is true at the start.`,
        },
        {
          figure: INV,
          step: 1,
          say: `At the top of the iteration for j equals 2, m is 1. A of 1 is 9, the smallest of the shaded part, indexes zero and one. One more iteration kept the invariant true.`,
        },
        {
          figure: INV,
          step: 2,
          say: `For j equals 3, m is still 1. 9 is still the smallest of indexes zero through two. The invariant holds.`,
        },
        {
          figure: INV,
          step: 3,
          say: `For j equals 4, m has moved to 3, because A of 3 is 6, the new smallest of indexes zero through three. The iteration updated m, and that kept the invariant true.`,
        },
        {
          figure: INV,
          step: 4,
          say: `For j equals 5, m stays at 3. 6 is still the smallest of indexes zero through four.`,
        },
        {
          figure: INV,
          step: 5,
          say: `The loop ends with j equal to n, which is 6. The invariant still holds, and now the range zero through five is the WHOLE array. So A of 3, which is 6, is the smallest entry. That is exactly the claim we wanted.`,
        },
        { sel: '.quiz', say: `Now try the checkpoint. Next up is recursion, where induction will come back again and again.` },
      ],
    },
  ],
};
