/** Narration for "Counting operations" (analysis/src/lessons/loops.js). Format: tts/README.md. */
const FIG = 'largest(A, n), one primitive operation at a time';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'Timing a program measures the program',
          say: `Timing a program measures three things at once: the program, the machine, and the input. To analyze the algorithm itself, we count its primitive operations instead. These are small steps that take constant time on any reasonable machine. Here, each of these counts as one: assigning a value, one arithmetic operation, comparing two numbers, reaching into an array by index, and returning.`,
        },
        {
          at: 'The count is a function of the input size n',
          say: `The count is a function of the input size, n. Its exact value doesn't matter much, because every operation really costs a slightly different amount. What matters is that the count is proportional to the true running time. <short pause> So the count's big-Oh class is the running time's big-Oh class.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Take finding the largest of n numbers',
          say: `Let's count line by line. Take finding the largest of n numbers. For each line, charge its cost in operations, then multiply by how many times that line runs. The table lists every line with its cost, the operations behind the cost, and its number of runs.`,
        },
        {
          at: 'Charge each line its cost, then multiply by how often it runs',
          say: `Setting best to the first entry costs 2, an index and an assignment, once. Setting i to 1 costs 1, once. The loop test costs 1 and runs n times. The comparison with best costs 2 and runs n minus 1 times. Updating best costs 2 and runs anywhere from 0 to n minus 1 times. Incrementing i costs 2, n minus 1 times. And the return costs 1.`,
        },
        {
          at: 'The loop test runs n times, not n',
          say: `Notice the loop test runs n times, not n minus 1. The last test, the one that fails, still counts. Adding everything up, the total is five n, plus two u, where u is the number of times best gets updated. Let's step through and watch the tally grow.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: FIG,
          step: 0,
          say: `We'll find the largest of 4 numbers: 5, 9, 2, and 12, counting every primitive operation. Green marks the current best, and the outlined box is the entry being compared. The right column tallies each line, runs times cost.`,
        },
        { figure: FIG, step: 1, say: `best gets the first entry, which is 5. That's one array access and one assignment, so 2 operations so far.` },
        { figure: FIG, step: 2, say: `Next, i gets 1. That's a single assignment, one more operation added to the tally on the right.` },
        { figure: FIG, step: 3, say: `Now the loop test. Is 1 less than 4? Yes, so the loop body runs. That costs one comparison.` },
        { figure: FIG, step: 4, say: `Compare the entry at index 1, which is 9, with best, which is 5. 9 is bigger: a new largest so far. That's 2 operations.` },
        {
          figure: FIG,
          step: 5,
          say: `So best becomes 9. This line runs only when the comparison above was true. It's exactly the line that the best and worst cases disagree on.`,
        },
        { figure: FIG, step: 6, say: `i goes up to 2. That's an addition and an assignment, so 2 more operations go into the tally.` },
        { figure: FIG, step: 7, say: `Test again. Is 2 less than 4? Yes, so the loop body runs once more. One more comparison.` },
        { figure: FIG, step: 8, say: `The entry at index 2 is 2, which is not bigger than best, 9. No change this time, but the check still cost 2 operations.` },
        { figure: FIG, step: 9, say: `i goes up to 3, with an addition and an assignment. Notice that the update line was skipped this round.` },
        { figure: FIG, step: 10, say: `Test again. Is 3 less than 4? Yes, so the body runs one last time. Another single comparison.` },
        { figure: FIG, step: 11, say: `The entry at index 3 is 12, and 12 is bigger than best, 9. Another new largest so far. 2 operations.` },
        { figure: FIG, step: 12, say: `best becomes 12. That's the second time the update line has run, the line that depends on the input order.` },
        { figure: FIG, step: 13, say: `i goes up to 4. One addition and one assignment, 2 operations, and we head back to the loop test.` },
        {
          figure: FIG,
          step: 14,
          say: `Test: is 4 less than 4? No, it's false, and the loop ends. This last failing test is why the test runs n times, not n minus 1.`,
        },
        {
          figure: FIG,
          step: 15,
          say: `Return best, which is 12. The total is 24: five times 4, plus two times 2, because best was updated twice. Try the other inputs too: Largest first, and Increasing.`,
        },
        {
          at: 'Best case, worst case',
          say: `So u depends on the input order. It's 0 when the largest comes first, giving five n, and n minus 1 when the input increases, giving seven n minus 2. Both are Theta of n. Analyses usually report the WORST case: it's a guarantee, and it's easier to pin down than an average, which needs a model of typical inputs.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Most algorithms are loops around constant work',
          say: `Now, loop shapes. Most algorithms are loops wrapped around constant work, and the count of the innermost work decides the big-Oh. The table shows six common shapes, with counts measured by actually running each loop for n equal to 8, 16, and 64.`,
        },
        {
          at: 'Loops in sequence add; nested loops multiply',
          say: `Loops in sequence add. One loop runs its work n times: 8, 16, 64. Two loops one after the other run two n times, still big-Oh of n. Nested loops multiply: n squared, so 64, 256, and 4096. If the inner loop starts just after i, the count is n times the quantity n minus 1, all divided by two: 28, 120, 2016. That's still big-Oh of n squared.`,
        },
        {
          at: 'a counter that doubles runs only logarithmically many times',
          say: `A counter that doubles runs only logarithmically many times: the ceiling of log base two of n, so just 3, 4, and 6. That's big-Oh of log n. Put that doubling loop inside an ordinary loop, and you get n times the ceiling of log base two of n: 24, 64, 384. That's big-Oh of n log n.`,
        },
        { sel: '.quiz', say: `Now try the checkpoint. Next, we'll look at justification techniques for proving claims about algorithms.` },
      ],
    },
  ],
};
