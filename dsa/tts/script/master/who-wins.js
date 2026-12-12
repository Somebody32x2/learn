/** Narration for "Root, levels, or leaves" (master/src/lessons/who-wins.js). Format: tts/README.md. */
export default {
  sections: [
    {
      blocks: [
        {
          at: 'The recursion tree splits T(n) into levels',
          say: `The recursion tree splits T of n into levels, and level i costs a to the i, times f of n over b to the i. So which levels matter most? To find out, take the simplest kind of f, a power: f of n equals n to the p. Then the level cost simplifies nicely.`,
        },
        {
          at: 'with r = a/b',
          say: `a to the i, times n over b to the i, all to the p, regroups into a over b to the p, raised to the i, times n to the p. Call that ratio r. So level i costs r to the i, times n to the p, with r equal to a over b to the p.`,
        },
        {
          at: 'going one level down multiplies the cost',
          say: `So each step down one level multiplies the cost by the same constant, r. A node has a children, which means a times more calls. But each child's input is b times smaller, which makes its f exactly b to the p times cheaper. <short pause> The levels form a geometric series, and a geometric series has only three possible shapes.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'shrink from the root down',
          say: `The table lists all three. If r is less than one, so a is less than b to the p, the level costs shrink from the root down. The root wins, case 3, and T of n is Theta of n to the p, which is Theta of f of n. If r equals one, every level costs n to the p. That's a tie, case 2, with Theta of n to the p, log n. If r is greater than one, costs grow toward the leaves. The leaves win, case 1, with Theta of n to the log base b of a.`,
        },
        {
          at: 'a constant times the root',
          say: `Why these answers? When r is less than one, the root wins. The sum n to the p, times one plus r plus r squared and so on, is less than n to the p over one minus r. That's just a constant times the root's cost, so T of n is Theta of f of n.`,
        },
        {
          at: 'r = 1, a tie',
          say: `When r equals one, it's a tie. Every level costs n to the p, and there are log base b of n, plus one, levels. So T of n is Theta of n to the p, log n. And since a equals b to the p means p equals log base b of a, this is also Theta of n to the log base b of a, times log n.`,
        },
        {
          at: 'The last level is the biggest',
          say: `When r is greater than one, the leaves win. The last level is the biggest, and all the levels above it add up to at most a constant times it. That last level is the leaves, all n to the log base b of a of them, so T of n is Theta of n to the log base b of a.`,
        },
        {
          at: 'is how many times more calls each level has',
          say: `Here's the rule to remember. a is how many times more calls each level has; b to the p is how many times cheaper each call gets. If a is bigger, the leaves win. If they're equal, it's a tie. If a is smaller, the root wins. Take log base b of both sides, and you get the form the theorem uses: compare p with log base b of a.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Here are the three shapes on the same tree',
          say: `Now let's see the three shapes on the same tree. Press the button to watch the bars fill in, level by level, from the root down.`,
        },
        {
          figure: 'Same a and b, three values of p',
          say: `All three recurrences have a equal to 4 children per call and halve the size, so their trees are identical. Only f of n changes. With f of n equal to n, r is 4 over 2, which is 2: the bars grow, the leaves win, Theta of n squared. With n squared, r is 4 over 4, which is 1: the bars stay level, a tie, Theta of n squared log n. With n cubed, r is one half: the bars shrink, the root wins, Theta of n cubed.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'The bars are the level totals from the model',
          say: `Now it's your turn. In the sandbox, you can change a, b, and f of n. The bars show the total cost of each level, and the readout does the comparison both ways and names the case.`,
        },
        {
          at: 'the readout does the comparison both ways and names the case',
          say: `It starts at four T of n over two, plus n. The level costs are 16, 32, 64, 128, and 256 at the leaves. 4 is greater than 2, so r is 2, and p equals 1, which is less than log base two of 4, which is 2. That's case 1, the leaves, Theta of n squared. Try to make the bars shrink, stay level, and grow, predicting the case first. Then find an a and b that make a tie for root n.`,
        },
        {
          at: 'The master theorem says the same thing for every',
          say: `Where does this go next? The master theorem says the same thing for every f of n, not only powers: compare f of n with n to the log base b of a, the cost of the leaves. A log factor on f of n at the tie keeps the levels almost equal and adds one more log to the answer. And case 3's extra condition just says the level costs shrink by a constant factor; for powers, that constant is r.`,
        },
        {
          sel: '.quiz',
          say: `Try the checkpoint. Then the next chapter, the three cases, states it all precisely.`,
        },
      ],
    },
  ],
};
