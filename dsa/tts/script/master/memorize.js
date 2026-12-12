/** Narration for "Memorize it" (master/src/lessons/memorize.js). Format: tts/README.md. */
export default {
  sections: [
    {
      blocks: [
        {
          at: 'On an exam you need the statement word for word',
          say: `On an exam, you need the master theorem word for word. That means the big-Oh, Theta and Omega, the signs on epsilon, the k at least zero, the regularity condition, and the three answers. We'll learn it in three layers. <short pause> First the one-line idea, then the exact text, then a shortcut for the most common case.`,
        },
        {
          at: 'Bigger (and regular)',
          say: `Here is the one-line version. Compare f of n with n to the log base b of a. Smaller: the leaves win. Equal, up to log to the k: add a log. Bigger, and regular: f wins. Say it a few times until it sticks.`,
        },
        {
          at: 'Each phrase unpacks into one case.',
          say: `Each phrase unpacks into one case. Smaller means smaller by a polynomial factor, n to the epsilon, and the answer is the number of leaves: Theta of n to the log base b of a. Equal means the same polynomial, with log to the k of n allowed on top, for k at least zero, and you add one log. Bigger means bigger by n to the epsilon, plus the regularity condition, and the answer is Theta of f of n.`,
        },
        {
          at: 'Two symmetries carry the statement',
          say: `Two symmetries carry the whole statement. Cases 1 and 3 are mirror images: big-Oh and minus epsilon below the watershed, Omega and plus epsilon above it. Case 3 adds the one asymmetric piece: a times f of n over b is at most c times f of n, with c less than one. Case 2 sits in the middle with Theta, and the only change in its answer is k becoming k plus one.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Fill in the blanks until you get them right',
          say: `Now the exact text. Fill in the blanks until you get them right without thinking. Few blanks picks five pieces at random. All blanks blanks every piece. And Whole case from memory asks you to write each case in full, then shows the statement so you can grade yourself honestly.`,
        },
        {
          figure: 'Fill in the theorem',
          say: `Here is the theorem with holes in it. The setup line reads: T of n equals a T of n over b, plus f of n, with a at least one and b greater than one. Below it come the three cases. Type each missing piece, use the buttons for symbols, and press Check. Typing is forgiving: spaces, brackets, carets and underscores are ignored, and theta or omega as words both count. Start with Few blanks, then move up.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Most exam recurrences have',
          say: `Now the shortcut. Most exam recurrences have f of n equal to n to the p. Then comparing n to the p with n to the log base b of a is just comparing p with log base b of a. And that's the same as comparing b to the p with a. <short pause> No logarithms needed.`,
        },
        {
          at: 'more children than the size shrinks',
          say: `The table spells it out. If a is greater than b to the p, there are more children than the size shrinks: the leaves win, case 1, Theta of n to the log base b of a. If a equals b to the p, branching and shrinking cancel and every level costs n to the p: case 2, Theta of n to the p, times log n. If a is less than b to the p, the root wins: case 3, Theta of n to the p.`,
        },
        {
          at: 'In the last row regularity is automatic',
          say: `In that last row, regularity comes for free: c is a over b to the p, and c less than one is exactly a less than b to the p. If f of n carries an extra log to the k of n, the same comparison still picks the case. Case 2 then gives n to the p, times log to the k plus one of n. Case 3 gives n to the p, times log to the k of n.`,
        },
        {
          at: 'the answer keeps or gains the logs',
          say: `The figure below runs famous recurrences through the shortcut. Binary search and merge sort are ties, so case 2: Theta of log n, and Theta of n log n. Karatsuba, 3 against 2, and Strassen, 7 against 4, have the larger value of a: case 1. Plain matrix multiply, 8 against 4, is case 1 too. The root-heavy row, 2 against 4, is case 3, Theta of n squared. Try your own a, b and p under the table.`,
        },
        {
          sel: '.quiz',
          say: `Now take the checkpoint. Then the next chapter, Practice, puts all of this to work.`,
        },
      ],
    },
  ],
};
