/** Narration for "The fine print" (master/src/lessons/fine-print.js). Format: tts/README.md. */
export default {
  sections: [
    {
      blocks: [
        {
          at: 'Exams like to test exactly the edges',
          say: `The master theorem only covers recurrences of the form T of n equals a T of n over b, plus f of n. Here a and b are constants, a is at least one, and b is greater than one. It also needs f of n to fall into one of the three cases. Exams like to test exactly these edges, so check them before you compute anything.`,
        },
        {
          at: 'Why the theorem does not apply',
          say: `Here are five recurrences where the theorem fails. In one half T of n over two, plus n, the value of a is one half, but the theorem needs at least one recursive call. In n T of n over two, plus n, a is n, which is not a constant. In T of n minus one, plus n, the size shrinks by subtracting, so there is no b. In 64 T of n over 8, minus n squared log n, f is negative. And 2 T of n over two, plus n over log n, falls between the cases.`,
        },
        {
          at: 'means less than one subproblem per call',
          say: `The first four fail the form itself. With a less than one, there is less than one subproblem per call. With a equal to n, a changes from level to level, so there is no single watershed, n to the log base b of a. T of n minus one shrinks by subtracting, so the tree has n levels instead of log base b of n. Unrolling it gives Theta of n squared. And a negative f is not a cost. Unequal splits, like T of n over three plus T of two n over three, plus n, have no single b, so they need a recursion tree too.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'The last row has the right form',
          say: `The last row has the right form, and still no case fits. With a and b both equal to 2, the watershed is n. Here f of n is n over log n, which is smaller than n, but only by a log. Case 1 needs a polynomial gap, n to the epsilon. Case 2 needs log to the k of n with k at least zero, and here k is minus one. <short pause> The cases do not cover every f.`,
        },
        {
          at: 'there are gaps between them',
          say: `There are gaps between the cases, and the watershed divided by log n lives in one of them. The table works it out with n equal to 2 to the 6, which is 64. Level zero is one node of size 64, costing 64 over 6, about 10.67. Level one costs 64 over 5, which is 12.8. Then come 64 over 4, over 3, over 2, and over 1: 16, 21.33, 32, and 64. The 64 leaves add another 64. The sum is 220.8.`,
        },
        {
          at: 'but only by a log. Case 1 needs',
          say: `See the pattern: level i costs n over the quantity 6 minus i. So the total is n times a harmonic sum, one plus a half and so on, up to one over log n, plus n for the leaves. That harmonic sum is about the natural log of log n.`,
        },
        {
          at: 'So the recursion tree gives',
          say: `So the recursion tree gives T of n in Theta of n log log n. That is more than case 1's Theta of n, and less than case 2's Theta of n log n. Neither answer from the theorem is right. So the correct exam answer is: the master theorem does not apply.`,
        },
        {
          at: 'Smaller is not enough',
          say: `Careful: smaller is not enough. If f is smaller than the watershed, that alone is not case 1. It must be smaller by a factor n to the epsilon. The same holds on the other side. n log n is larger than n, but not polynomially. So 2 T of n over two, plus n log n, is case 2 with k equal to one, not case 3.`,
        },
        {
          figure: 'Lab: the gap between the cases',
          say: `This lab's recurrence solver goes a little past the standard statement. For a negative k, it answers with an extended case 2, and here that gives Theta of n log log n. On your exam, the answer is still: does not apply. Your turn: with a equal to 4 and b equal to 2, the watershed is n squared. Type an f that falls in the gap. Hint: divide the watershed by a log.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: ['why you rarely have to worry', 'For the functions you meet in practice'],
          say: `Now regularity, and why you rarely have to worry about it. Take the functions you meet in practice: f of n is n to the p, times log to the k of n, with p greater than log base b of a, and k at least zero. For these, the regularity condition always holds. The check takes one line.`,
        },
        {
          at: 'a f(n/b) = a (n/b)',
          say: `a times f of n over b is a times n over b, to the p, times log to the k of n over b. The log of n over b is at most log n. So the whole thing is at most a divided by the quantity b to the p, times n to the p log to the k of n. And that is just a divided by the quantity b to the p, times f of n.`,
        },
        {
          at: 'Being in case 3 already gives you regularity',
          say: `So c is a divided by the quantity b to the p. Now, p greater than log base b of a says the same thing as b to the p greater than a. So c is less than one automatically. Being in case 3 already gives you regularity. Still, write the line out on an exam, because the theorem asks for it.`,
        },
        {
          figure: 'The regularity check, computed',
          say: `This figure runs the check on four case 3 recurrences. Take 2 T of n over two, plus n squared. Log base 2 of 2 is 1, so the watershed is n, and n squared is larger by n to the one. Regularity: 2 times n over 2, squared, is one half of n squared. So c is one half, less than one, and T of n is Theta of n squared. Now pick 7 T of n over two, plus n cubed, and watch c come out as a over b to the p.`,
        },
        {
          at: 'When regularity fails',
          say: `Regularity fails only when f oscillates. The classic example is T of n equals T of n over two, plus n times, two minus cosine of n. This f is Omega of n to the one. But f of n over two can be close to three n over two, while f of n is close to n. So no c less than one works, and case 3 cannot be used.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: ['What you may ignore', 'so only the growth of f(n) matters'],
          say: `Finally, what you may ignore. First, constants and lower-order terms in f. The cases are stated with big-Oh, Theta and Omega, so only growth matters. Take 4 T of n over two, plus 3 n squared plus n. There f is Theta of n squared, the same as the watershed. That is case 2 with k equal to zero, so T of n is Theta of n squared log n. The 3 and the extra n change nothing. In case 3 too: 2 T of n over two, plus 5 n squared plus n, is Theta of n squared.`,
        },
        {
          at: 'Real algorithms split into',
          say: `Second, floors and ceilings. Real algorithms split into the floor and the ceiling of n over two. The theorem still holds with a floor or a ceiling of n over b. So merge sort's recurrence, T of the floor of n over two, plus T of the ceiling of n over two, plus n, is treated as 2 T of n over two, plus n. That gives Theta of n log n.`,
        },
        {
          at: 'only scales the leaf cost by a constant',
          say: `And third, the base case. T of one, or any constant base case, only scales the leaf cost by a constant. So it never changes the Theta answer.`,
        },
        {
          sel: '.quiz',
          say: `Now take the checkpoint. After that, the next chapter boils it all down to what you should memorize.`,
        },
      ],
    },
  ],
};
