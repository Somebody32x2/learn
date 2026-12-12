/** Narration for "The seven functions" (analysis/src/lessons/growth.js). Format: tts/README.md. */
const PLOT = 'The seven functions, joining one at a time';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'Counting steps exactly is tedious and depends on the machine',
          say: `Counting steps exactly is tedious, and the count depends on the machine. What matters far more is the SHAPE of the count: how it grows as the input size n grows. Almost every running time in this course is built from just seven functions. Let's meet them.`,
        },
        {
          at: 'halving the problem each step',
          say: `Here are the seven shapes. Constant: one array access or one assignment. Logarithm, log n: halving the problem at each step. Linear, n: one pass over the input. n log n: good sorting. Quadratic, n squared: a loop nested in a loop. Cubic, n cubed: three nested loops. And exponential, two to the n: trying every subset.`,
        },
        {
          at: 'the number of times n can be halved before it reaches 1',
          say: `In computer science, log n means log base two of n, unless another base is given. It counts how many times you can halve n before you reach 1. Round it up, and the ceiling of log n is the number of bits you need to count to n.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: PLOT,
          step: 0,
          say: `This plot adds the functions one at a time. First, constant: the same work, whatever the input size. It's drawn here as c equals 1, a flat line.`,
        },
        {
          figure: PLOT,
          step: 1,
          say: `Next, the logarithm, log base two of n. It grows, but barely. Doubling n adds just 1. At n equals 16, it is only 4.`,
        },
        {
          figure: PLOT,
          step: 2,
          say: `Linear, n. Twice the input means twice the work. Touching every element once costs exactly this much.`,
        },
        {
          figure: PLOT,
          step: 3,
          say: `n log n sits just above linear. It's n copies of log n, and it's the cost of the good sorting algorithms.`,
        },
        {
          figure: PLOT,
          step: 4,
          say: `Quadratic, n squared. Now doubling n multiplies the work by 4. This is typical of a loop nested inside another loop over the same input.`,
        },
        {
          figure: PLOT,
          step: 5,
          say: `Cubic, n cubed. Doubling n multiplies the work by 8. It shoots out of this window before n even reaches 4.`,
        },
        {
          figure: PLOT,
          step: 6,
          say: `Finally, exponential, two to the n. Adding just 1 to n doubles the work. It starts below n cubed, but passes it for good from n equals 10 on, and no polynomial can keep up. <short pause> Each curve stops where it leaves the top of the window, at 64.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'A plot this small hides how far apart the shapes drift',
          say: `A plot this small hides how far apart these shapes really drift. So let's put numbers on it.`,
        },
        {
          at: 'The table puts numbers on it',
          say: `The table evaluates all seven at n equals 2, 8, 16, 64 and 256. At 16, log n is 4, n squared is 256, and two to the n is already 65536. At 64, log n is 6 and n cubed is 262144, but two to the n is about 1.8 times ten to the 19. At 256, two to the n is about 1.2 times ten to the 77.`,
        },
        {
          at: 'if a computer can afford one million steps',
          say: `Now turn it around. Suppose a computer can afford one million steps. How big an input can each algorithm handle?`,
        },
        {
          at: 'Largest n with f(n)',
          say: `With log n steps, the budget never runs out: n can be as large as you like. Linear handles a million items. n log n handles 62746. Quadratic drops to 1000, cubic to just 100. And two to the n? Only 19.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'A machine a thousand times faster lets a linear algorithm',
          say: `The lesson: shape beats speed. A machine a thousand times faster lets a linear algorithm take inputs a thousand times larger. But an algorithm that takes two to the n steps gains only about 10 more items. Choosing a slower-growing function wins more than buying hardware.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. Next, we'll make comparing growth rates precise, with big-Oh, Omega, and Theta.`,
        },
      ],
    },
  ],
};
