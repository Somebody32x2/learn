/** Narration for "Recursion" (analysis/src/lessons/recursion.js). Format: tts/README.md. */
const TRACE = 'Tracing a recursion';
const LINEAR = 'Linear recursion: one chain of calls';
const BRANCH = 'Calls that branch';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'when it calls itself on a smaller version',
          say: `A method is recursive when it calls itself on a smaller version of its own problem. Each call is a separate activation, with its own parameters and local variables. The caller stops and waits. When the inner call returns, the caller picks up exactly where it left off. <short pause> The activations that are waiting form the call stack.`,
        },
        {
          at: 'an input small enough to answer directly',
          say: `Every recursion needs a base case: an input small enough to answer directly. Every other call must move toward it. Factorial is the smallest example. The factorial of zero is 1, and for n at least 1, the factorial of n is n times the factorial of n minus one.`,
        },
        {
          at: 'if n = 0 then return 1',
          say: `Here it is as pseudocode. If n is zero, return 1: that's the base case. Otherwise, return n times fact of n minus one. That one line holds the whole idea: the answer for n comes from the answer for a smaller input.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: TRACE,
          step: 0,
          say: `Let's trace fact of 4. The dark box is the call running now. fact of 4 is called, and n is more than zero, so it needs fact of 3 first. It stops and waits for that answer.`,
        },
        {
          figure: TRACE,
          step: 1,
          say: `fact of 3 is called by fact of 4. Again n is more than zero, so it needs fact of 2 first, and waits. The outlined boxes are calls waiting on the stack.`,
        },
        {
          figure: TRACE,
          step: 2,
          say: `fact of 2 is called by fact of 3. Same story: it can't answer yet, so it calls fact of 1 and waits. The chain keeps growing downward.`,
        },
        {
          figure: TRACE,
          step: 3,
          say: `fact of 1 is called by fact of 2. n is still more than zero, so it needs fact of 0 first, and waits like the others above it.`,
        },
        {
          figure: TRACE,
          step: 4,
          say: `fact of 0 is called by fact of 1. Here n equals zero: that's the base case. It answers directly and makes no further call. This is the deepest point of the stack.`,
        },
        {
          figure: TRACE,
          step: 5,
          say: `Now the answers flow back up. fact of 0 returns 1 to fact of 1, which resumes. The factorial of zero is 1. The green box is a call that just returned, with its value on the arrow.`,
        },
        {
          figure: TRACE,
          step: 6,
          say: `fact of 1 multiplies 1 times 1, and returns 1 to fact of 2. fact of 2 picks up exactly where it left off, in the middle of its multiplication.`,
        },
        {
          figure: TRACE,
          step: 7,
          say: `fact of 2 computes 2 times 1, and returns 2 to fact of 3, which resumes. Each return pops one activation off the stack.`,
        },
        {
          figure: TRACE,
          step: 8,
          say: `fact of 3 computes 3 times 2, and returns 6 to fact of 4, which resumes. Only the very first call is left on the stack now.`,
        },
        {
          figure: TRACE,
          step: 9,
          say: `Finally, fact of 4 computes 4 times 6 and returns 24. The whole run is over. Notice the multiplications happened on the way back up. Switch the figure to sum of 5 and watch the same pattern with additions.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'the trace is a single chain',
          say: `When each activation makes at most one recursive call, the trace is a single chain, and the recursion is linear. Summing the first n entries of an array is linear: sum of n equals sum of n minus one, plus the entry at index n minus one, and sum of zero is zero. It makes n plus one calls, with big-Oh of n time and big-Oh of n stack.`,
        },
        {
          at: 'Linear does not have to mean n calls',
          say: `But linear doesn't have to mean n calls. To compute x to the n, first compute x to the floor of n over two, just once. Square it, and multiply by one more x when n is odd. The exponent halves every call, so there are only big-Oh of log n calls. Binary search is linear recursion too: compare with the middle entry, then search only the half that can hold the target.`,
        },
        {
          at: 'Algorithm find(A, t, lo, hi)',
          say: `Here's binary search. If the range is empty, with lo past hi, return minus one: not found. Otherwise take the middle index, the floor of lo plus hi, over two. If the middle entry is the target, return its index. If it's smaller than the target, search the right half; otherwise search the left half. There are two call sites, but only one of them ever runs.`,
        },
        {
          figure: LINEAR,
          step: 0,
          say: `Now let's trace pow of 2 and 13. It computes 2 to the floor of 13 over two, which is pow of 2 and 6, just once, and then it will square that result.`,
        },
        {
          figure: LINEAR,
          step: 1,
          say: `pow of 2 and 6 is called by pow of 2 and 13. It computes pow of 2 and 3, the floor of 6 over two, once, and waits to square it.`,
        },
        {
          figure: LINEAR,
          step: 2,
          say: `pow of 2 and 3 is called by pow of 2 and 6. The floor of 3 over two is 1, so it calls pow of 2 and 1, once.`,
        },
        {
          figure: LINEAR,
          step: 3,
          say: `pow of 2 and 1 is called by pow of 2 and 3. The floor of 1 over two is zero, so it calls pow of 2 and 0. The exponent is halving each time.`,
        },
        {
          figure: LINEAR,
          step: 4,
          say: `pow of 2 and 0 is called by pow of 2 and 1. n is zero: that's the base case. No further call. The chain was only five calls deep.`,
        },
        {
          figure: LINEAR,
          step: 5,
          say: `pow of 2 and 0 returns 1, because 2 to the zero is 1. pow of 2 and 1 resumes and can finish its work now.`,
        },
        {
          figure: LINEAR,
          step: 6,
          say: `pow of 2 and 1 returns 2 to pow of 2 and 3. Since 1 is odd, it squares and multiplies by one more 2: one times one times two is two.`,
        },
        {
          figure: LINEAR,
          step: 7,
          say: `pow of 2 and 3 returns 8 to pow of 2 and 6. 3 is odd, so it's two times two, times one more two: eight.`,
        },
        {
          figure: LINEAR,
          step: 8,
          say: `pow of 2 and 6 returns 64 to pow of 2 and 13. 6 is even, so it just squares: eight times eight is 64. No extra factor this time.`,
        },
        {
          figure: LINEAR,
          step: 9,
          say: `pow of 2 and 13 returns 8192. 13 is odd: 64 times 64, times 2. Five calls instead of thirteen. Now switch the figure to find 36, and watch binary search walk down its own single chain.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'the trace becomes a tree and the recursion is',
          say: `When an activation can make two recursive calls, the trace becomes a tree, and the recursion is binary. Summing an array by adding the sums of its two halves makes two n minus one calls. But its depth is only about log n, so the stack stays short.`,
        },
        {
          at: 'Binary recursion can be wasteful',
          say: `Binary recursion can be wasteful, though. Computing a Fibonacci number from the two before it, with two calls, recomputes the same values again and again. The number of calls grows exponentially. A linear version that returns the pair of consecutive values fixes it.`,
        },
        {
          at: 'an activation may make many calls, often one per choice',
          say: `With multiple recursion, an activation may make many calls, often one per choice. For example, to list every arrangement of some letters, fix each unused letter in turn as the next one, and recurse on the rest.`,
        },
        {
          figure: BRANCH,
          step: 0,
          say: `Let's trace a binary sum of 8 entries. bsum of 0 and 8 means the 8 entries from index 0. It sums the first 4, then the last 4, with two calls.`,
        },
        {
          figure: BRANCH,
          step: 1,
          say: `bsum of 0 and 4 is called first. It covers the 4 entries from index 0, and splits them again: the first 2, then the last 2.`,
        },
        {
          figure: BRANCH,
          step: 2,
          say: `bsum of 0 and 2 is called by bsum of 0 and 4. Its 2 entries split into the first 1 and the last 1, again with two calls.`,
        },
        {
          figure: BRANCH,
          step: 3,
          say: `bsum of 0 and 1 is called by bsum of 0 and 2. One entry is the base case: no further call, just read the entry.`,
        },
        {
          figure: BRANCH,
          step: 4,
          say: `bsum of 0 and 1 returns 4, the entry at index 0, to bsum of 0 and 2, which resumes. But it's not done: it still owes its second call.`,
        },
        {
          figure: BRANCH,
          step: 5,
          say: `So bsum of 0 and 2 now calls bsum of 1 and 1, its right half. This is where the trace branches into a tree. One entry: base case.`,
        },
        {
          figure: BRANCH,
          step: 6,
          say: `bsum of 1 and 1 returns 7, the entry at index 1, to bsum of 0 and 2, which resumes with both halves in hand.`,
        },
        {
          figure: BRANCH,
          step: 7,
          say: `bsum of 0 and 2 adds 4 plus 7, and returns 11 to bsum of 0 and 4. The left half of the left half is finished.`,
        },
        {
          figure: BRANCH,
          step: 8,
          say: `Now bsum of 0 and 4 makes its second call, bsum of 2 and 2: the 2 entries from index 2. It splits them into one and one, just as before.`,
        },
        {
          figure: BRANCH,
          step: 13,
          say: `Its two base cases return 1 and 6, the entries at indexes 2 and 3. So bsum of 2 and 2 returns 1 plus 6, which is 7, to bsum of 0 and 4.`,
        },
        {
          figure: BRANCH,
          step: 14,
          say: `bsum of 0 and 4 adds 11 plus 7, and returns 18 to the top call. The whole left half of the array is summed.`,
        },
        {
          figure: BRANCH,
          step: 15,
          say: `The top call, bsum of 0 and 8, now makes its second call: bsum of 4 and 4, the 4 entries from index 4. The same pattern repeats on the right side.`,
        },
        {
          figure: BRANCH,
          step: 21,
          say: `bsum of 4 and 2 splits into two base cases, which return 3 and 8. So it returns 3 plus 8, which is 11, to bsum of 4 and 4.`,
        },
        {
          figure: BRANCH,
          step: 27,
          say: `Then bsum of 6 and 2 does the same with the entries 2 and 5. It returns 2 plus 5, which is 7, to bsum of 4 and 4.`,
        },
        {
          figure: BRANCH,
          step: 28,
          say: `bsum of 4 and 4 adds 11 plus 7, and returns 18 to bsum of 0 and 8. Both halves of the array are now done.`,
        },
        {
          figure: BRANCH,
          step: 29,
          say: `bsum of 0 and 8 returns 18 plus 18, which is 36. That's 15 calls for 8 entries, two n minus one, but the stack was never more than four deep. Try fib of 5 next, and spot the values it computes more than once.`,
        },
        {
          at: 'Count the calls, not the lines',
          say: `Count the calls, not the lines. How many recursive calls appear in the code doesn't decide the kind of recursion; how many one activation actually makes does. And the number of calls, times the work per call, is the running time.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Which inputs are so small the answer is immediate',
          say: `How do you design your own recursive algorithm? First, find the base cases: which inputs are so small the answer is immediate? Every chain of calls must end in one. Second, shrink the problem. Express the answer through the same problem on a smaller input: one item shorter, half as big, or one choice made.`,
        },
        {
          at: 'Assume it returns the right answer',
          say: `Third, trust the smaller call. Assume it returns the right answer, which is really induction, and combine its result into yours. Fourth, add parameters if needed. A clean public method, find with an array and a target, often wraps a helper with extra parameters, lo and hi, that say which part to work on.`,
        },
        {
          at: 'Recursion that halves its input and does extra work',
          say: `Recursion that halves its input and does extra work at each level leads to recurrences like T of n equals two T of n over two, plus n. The master theorem solves many of them at a glance.`,
        },
        {
          sel: '.quiz',
          say: `That wraps up recursion, and this topic. Take the checkpoint now; most questions ask you to count calls, so trace them as you go.`,
        },
      ],
    },
  ],
};
