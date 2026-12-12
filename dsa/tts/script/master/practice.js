/** Narration for "Practice" (master/src/lessons/practice.js). Format: tts/README.md. */
export default {
  sections: [
    {
      blocks: [
        {
          at: 'Every problem below is generated from a seed',
          say: `This chapter is practice. Every problem is generated from a seed, the problem number in the corner. The wrong answer choices come from real mistakes: the case 1 answer when it is really case 3, a missing log, or a flipped log base b of a. Pick an answer with the keys 1 to 5, and check it with Enter. A right answer gets a one-line reason. If you only guessed, open the full solution anyway.`,
        },
        {
          at: 'A wrong answer starts a walkthrough of the same steps',
          say: `A wrong answer starts a walkthrough of the steps you would write on an exam. Read off a and b. Compute log base b of a. Compare, pick the case, and check regularity. Each step asks you first, and the steps you miss stay marked in red. <short pause> Use the chips to drill only the cases you find hard. Once the plain problems feel easy, turn on fractions, logs and coefficients.`,
        },
        {
          sel: '.quiz',
          say: `Now work a few problems. When you are done, continue, and we will look at the four mistakes the walkthrough catches most often.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: ['Four mistakes the walkthrough catches', 'Most wrong answers come from one of these'],
          say: `Most wrong answers come from one of four mistakes. Each one has its own step in the walkthrough. Under each mistake there is a button that opens the step that would have caught it.`,
        },
        {
          at: 'The base of the log is b, the factor the size shrinks by',
          say: `Mistake one: flipping log base b of a into log base a of b. The base is b, the factor the size shrinks by. The number of calls, a, goes inside. Take T of n equals 8 T of n over 2, plus n squared. Log base 2 of 8 is 3, so the leaves cost n cubed. The flipped log, base 8 of 2, is one third.`,
        },
        {
          at: 'The base of the log is b, the factor the size shrinks by',
          say: `With that flipped value, n squared would look polynomially larger. That sends you to case 3 and the wrong answer, Theta of n squared. The right answer is Theta of n cubed. The step that catches this one is compute log base b of a.`,
        },
        {
          at: 'Case 2 multiplies f(n) by one more log n',
          say: `Mistake two: forgetting the plus one on k. Case 2 multiplies f of n by one more log n. That is because each of the roughly log n levels costs Theta of f of n. Take T of n equals 2 T of n over 2, plus n log n. Here f of n is n to the log base b of a, times log to the k of n, with k equal to 1.`,
        },
        {
          at: 'so T(n) is',
          say: `So T of n is Theta of n times log squared of n, and not Theta of n log n. The step that catches this mistake is pick the case.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Calling a log factor polynomial',
          say: `Mistake three: calling a log factor polynomial. Log n grows more slowly than n to the epsilon, for every positive epsilon. So a log factor alone never makes f of n polynomially smaller or polynomially larger. The step that catches this one is compare f of n with n to the log base b of a.`,
        },
        {
          at: 'is below n only by a log',
          say: `Take T of n equals 2 T of n over 2, plus n over log n. Here f of n is below n only by a log. That is not case 1. And k equal to minus one is not case 2 either. So the master theorem does not apply at all.`,
        },
        {
          at: 'Skipping the regularity condition',
          say: `Mistake four: skipping the regularity condition. Case 3 has a second condition. The number of calls, a, times f evaluated at n over b, must be at most c times f of n, for some constant c less than 1. In other words, the work shrinks by a constant factor on the way down. The step that catches this one is check the regularity condition.`,
        },
        {
          at: 'so c = ',
          say: `Take T of n equals 3 T of n over 4, plus n log n. Then 3 times n over 4, times log of n over 4, is at most three quarters of n log n. So c equals three quarters works, and T of n is Theta of n log n.`,
        },
        {
          at: 'for an f(n) that oscillates it can fail',
          say: `When f of n is n to the p, times log to the k of n, regularity always holds. But it is still part of the theorem, so state it on the exam. For an f of n that oscillates, it can fail.`,
        },
        {
          sel: '.quiz ~ .quiz',
          say: `Now try the checkpoint on these four mistakes. After that, the last chapter walks through any recurrence you type in.`,
        },
      ],
    },
  ],
};
