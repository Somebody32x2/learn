/** Narration for "Big-Oh, Omega, Theta" (analysis/src/lessons/bigoh.js). Format: tts/README.md. */
export default {
  sections: [
    {
      blocks: [
        {
          at: 'The last chapter compared shapes by eye',
          say: `The last chapter compared growth shapes by eye. To compare them with confidence, we need a definition that does two things. It ignores constant factors, because those depend on the machine. And it ignores small inputs, because those finish fast anyway. What's left is only the shape.`,
        },
        {
          at: 'Big-Oh: an upper bound',
          say: `First, big-Oh, which gives an upper bound.`,
        },
        {
          at: 'map nonnegative integers to real numbers',
          say: `Take two functions, f of n and g of n, from nonnegative integers to real numbers. f of n is big-Oh of g of n if there is a real constant c, greater than zero, and an integer constant n naught, at least one, such that f of n is at most c times g of n for every n from n naught on.`,
        },
        {
          at: 'f never climbs above some fixed multiple of g',
          say: `In plain words: from n naught on, f never climbs above some fixed multiple of g. To prove a big-Oh claim, you show one pair, c and n naught. That pair is called a witness. <short pause> Let's find one for f of n equals three n squared, plus ten n, plus 25, against g of n equals n squared.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Try it below with f',
          say: `In the figure below, the outlined curve is f of n, and the dark curve is c times n squared. With c set to 4, the vertical line marks n naught equals 13, where the bound starts to hold for good. At n equals 12, f is 577, just above 576. At n equals 13, f is 662, which is at most 676. So c equals 4 and n naught equals 13 is a witness that f is big-Oh of n squared.`,
        },
        {
          at: 'must beat the leading coefficient, not just match it',
          say: `Now press c equals 3. There is no n naught at all: c times n squared must BEAT the leading coefficient of f, not just match it. Every c larger than 3 works, and the larger c is, the smaller n naught gets. Try 5 and 8 and watch the line move left. So there is no single right witness. Any valid pair will do.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Big-Omega and big-Theta',
          say: `Next come the other two bounds, big-Omega and big-Theta.`,
        },
        {
          at: 'Flip the inequality.',
          say: `For big-Omega, flip the inequality. f of n is big-Omega of g of n if there are constants c, greater than zero, and n naught, at least one, with f of n at least c times g of n for all n from n naught on. So f grows at least as fast as g. Switch the figure to Big-Omega: c equals 3 works from n equals 1, while c equals 4 fails, because four n squared overtakes f.`,
        },
        {
          at: 'it is pinned between',
          say: `f of n is big-Theta of g of n if it is both big-Oh and big-Omega of g. That means two constants, a lower one and an upper one, with f squeezed between those two multiples of g from some n naught on. Our f is Theta of n squared: from n equals 13 on, it is pinned between three n squared and four n squared.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Rules that skip the algebra',
          say: `Finding witnesses by hand gets tedious, so here are rules that skip the algebra.`,
        },
        {
          at: 'Constant factors drop.',
          say: `Rule one: constant factors drop. If f is big-Oh of g, then so is any positive constant times f. <short pause> Rule two: polynomials keep their degree. A polynomial of degree d with a positive leading coefficient is Theta of n to the d. To show the big-Oh part, take c to be the sum of the absolute values of the coefficients, and n naught equal to one.`,
        },
        {
          at: 'Sums keep the faster term.',
          say: `Rule three: sums keep the faster term. If f and g are both big-Oh of h, then f plus g is big-Oh of h, so lower-order terms vanish. Rule four: products multiply. If f is big-Oh of a and g is big-Oh of b, then f times g is big-Oh of a times b. For example, a loop of n rounds doing log n work each is big-Oh of n log n.`,
        },
        {
          at: 'Logarithm bases do not matter either',
          say: `Rule five is the order of growth. For any constants x and d greater than zero, and b greater than one, log n, all raised to the power x, is big-Oh of n to the d, and n to the d is big-Oh of b to the n. So logs lose to polynomials, and polynomials lose to exponentials. And the base of a logarithm doesn't matter: changing it only divides by a constant factor.`,
        },
        {
          at: 'Say the simplest, tightest thing',
          say: `One last piece of advice: say the simplest, tightest thing. It is true that three n squared plus ten n plus 25 is big-Oh of n to the fifth, but that tells you almost nothing. Report the smallest class that holds, without constants or lower-order terms: big-Oh of n squared, not big-Oh of three n squared plus ten n.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. Next, we'll count the operations an algorithm actually performs.`,
        },
      ],
    },
  ],
};
