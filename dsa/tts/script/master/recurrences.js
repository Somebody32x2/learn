/** Narration for "Divide-and-conquer recurrences" (master/src/lessons/recurrences.js). Format: tts/README.md. */
export default {
  sections: [
    {
      blocks: [
        {
          at: 'solves a problem of size n by splitting it',
          say: `A divide-and-conquer algorithm solves a problem of size n by splitting it into smaller problems of the same kind. It solves those recursively, then combines the answers. If T of n is its running time on an input of size n, the code tells you T of n in terms of T on smaller inputs. That equation is called a recurrence.`,
        },
        {
          at: 'handles the most common shape',
          say: `The master theorem handles the most common shape, where every subproblem has the same size. It reads: T of n equals a times T of n over b, plus f of n. <short pause> This chapter is about reading those three parts straight off the code.`,
        },
        {
          at: 'the number of recursive calls one call makes',
          say: `Here are the three parts. a is the number of recursive calls one call makes, counting only the calls that actually run. b is the factor by which the input shrinks: each call gets size n over b. And f of n is the work one call does outside its recursive calls, dividing the input and combining the results.`,
        },
        {
          at: 'the input really shrinks',
          say: `There are a few rules. a is a constant, at least one, and the same number on every level. b is a constant greater than one, so the input really shrinks. And T of one, the base case, is a constant. Floors and ceilings of n over b are simply ignored.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Pick an algorithm. The shaded lines',
          say: `So how do you read these off the code? Count the recursive calls that run, and you have a. Look at the size of their argument for b. Add up everything else one call does for f of n. Only the growth of f of n matters, so constant factors are dropped: merge sort's merge is about n steps, and we just write f of n equals n.`,
        },
        {
          figure: 'Four algorithms, one shape',
          say: `The figure opens on merge sort. Two recursive calls, and both run, so a is 2. Each gets half the elements, so b is 2. Dividing and merging touch each element a constant number of times, so f of n is n. That gives T of n equals two T of n over two, plus n. Now switch to binary search: one call runs, b is 2, and f of n is just 1. Then try Karatsuba and Strassen.`,
        },
        {
          at: 'Three questions per algorithm',
          say: `So, three questions per algorithm. How many recursive calls run? That's a. How big is each one? n over b. What else does one call do? That's f of n. Notice that the recurrence never mentions the total work of the recursive calls. The term T of n over b stands for that.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Counting written calls instead of running calls',
          say: `Now the usual mistakes. First, counting written calls instead of running calls. Binary search has two calls in its code, but every run takes only one branch. So a is 1, not 2.`,
        },
        {
          at: 'counts calls and b measures their size',
          say: `Second, assuming a equals b. a counts calls, and b measures their size. Merge sort happens to have both equal to 2. But Karatsuba has a equals 3 and b equals 2, because it gets the two middle products from one product. And Strassen has a equals 7 and b equals 2.`,
        },
        {
          at: 'Counting operations instead of work',
          say: `Third, counting operations instead of work in f of n. Strassen does 18 additions, but each one adds n over two, squared, entries. So f of n is Theta of n squared, not 18.`,
        },
        {
          at: 'Putting the recursive work into',
          say: `Fourth, putting the recursive work into f of n. f of n is ONLY what happens outside the calls. Merge sort's f of n is the merge, which is n, not n log n.`,
        },
        {
          at: 'Why the shape matters',
          say: `Why does this shape matter? Every call of the same algorithm splits the same way, so the work spreads out as a regular tree: a children per node, with sizes shrinking by a factor of b per level. The next chapter draws that tree. The master theorem is really a statement about where in that tree the work ends up.`,
        },
        {
          sel: '.quiz',
          say: `Now take the checkpoint and read a, b and f of n off a few algorithms yourself. Next up: the recursion tree.`,
        },
      ],
    },
  ],
};
