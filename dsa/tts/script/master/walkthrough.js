/** Narration for "Walk through any recurrence" (master/src/lessons/walkthrough.js). Format: tts/README.md. */
const BARS = 'Where the work goes';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'Type a recurrence into the fields, or pick one of the classics',
          say: `This last chapter is pure practice. Type a recurrence into the fields, or pick a classic from the menu, such as merge sort, binary search, Karatsuba or Strassen. Whatever you enter, the solver follows the same procedure, so you can drill it until it becomes automatic.`,
        },
        {
          at: 'The solver runs the same procedure every time',
          say: `Here is that procedure. Read off a, b and f of n. Compute log base b of a. Compare f of n with n to the log base b of a, and pick the case. If it is case 3, check the regularity condition. <short pause> Then conclude.`,
        },
        {
          at: 'mode it asks you each step before it explains it',
          say: `There are two modes. Quiz me on each step asks you every decision before it explains it. That way you find out exactly which step you cannot make yet. Just show the steps turns the solver into a worked example that you can simply read through.`,
        },
        {
          at: 'Try these on purpose',
          say: `Three inputs are worth trying on purpose. Set a to one half, and the rule that a must be at least 1 rejects the recurrence. Set k to minus one with p equal to log base b of a, for example a equals 2, b equals 2, p equals 1. That lands in the gap between case 1 and case 2. Finally, pick T of n minus one, plus n. It is not of the divide and conquer form at all.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: 'Walk through any recurrence',
          say: `Here is the solver. The fields spell out T of n equals a T of n over b, plus c times n to the p, times log to the k of n. It starts on merge sort, 2 T of n over 2, plus n. The first step asks you to read off a and b. Press Check, or Show me. p can be a fraction such as three halves. k can be negative, and k equal to minus one means n to the p, over log n. Constants like c never change the Theta answer.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: BARS,
          step: 0,
          say: `This figure shows where the work goes. There is one bar per level of the recursion tree, for n equal to b to the fourth. For merge sort, that makes n equal to 16. Level 0 costs f of n, which is n, so 16.`,
        },
        {
          figure: BARS,
          step: 1,
          say: `Level 1 has 2 subproblems of size n over 2. Together they cost 2 times n over 2, which is again n. That is 16.`,
        },
        {
          figure: BARS,
          step: 2,
          say: `Level 2 has 4 subproblems of size n over 4. The total is still n, and still 16. The bar has the same length as before.`,
        },
        {
          figure: BARS,
          step: 3,
          say: `Level 3 has 8 subproblems of size n over 8. Once more the total is n, which is 16. Every bar so far has the same length.`,
        },
        {
          figure: BARS,
          step: 4,
          say: `Then come the leaves. There are n of them, so 16 for n equal to 16. That matches the cost of every level above.`,
        },
        {
          figure: BARS,
          step: 5,
          say: `So every level costs the same, and there are about log n levels. From one level to the next, the cost is multiplied by a, divided by the quantity b to the p. Here that is 2 over 2, which is 1. That is case 2, and T of n is Theta of n log n. Change the recurrence in the solver, and these bars follow it. This is the end of the topic. Good luck on the final!`,
        },
      ],
    },
  ],
};
