/**
 * Logic and Discrete Mathematics (WashU CSE 2400): the course manifest.
 *
 * Units 1–10 follow the CSE 2400 schedule in order; `section` is the class date a lecture belongs to.
 * The final review is the course's `review` (its own page, #/review): five sections, each a bank of quick questions and
 * written problems in ./review/<id>.js, data and keys in ./model/final-review.js.
 * Units 11–15 are supplementary: topics beyond the 2400 schedule, marked as such on the home page.
 * The lecture map and status live in ./PLAN.md; each lecture's beat design is in its file's header comment.
 */
const L = (id, title, section, minutes, summary) => ({ id, title, section, minutes, summary, load: () => import(`./lectures/${id}.js`) });

export default {
  slug: 'ldm',
  title: 'Logic and Discrete Mathematics',
  course: 'CSE 2400 · WashU',
  color: '#80d0d2', // chalk color on the hub and the course menus (CONTRACT.md): aqua
  blurb:
    'The mathematics under computer science, following the WashU CSE 2400 schedule: propositional and predicate logic, proofs, sets and functions, induction and recursion, counting, relations, graphs, and finite automata and regular languages, each animated step by step with practice every few slides. ' +
    'Supplementary units go further: recurrences and algorithms, probability, trees, number theory and RSA, Boolean circuits, Turing machines and decidability.',
  units: [
    {
      title: 'Propositional logic',
      lectures: [
        L('propositions', 'Propositions and truth tables', 'Aug 25', 14, 'What counts as a proposition, the connectives not, and, or and exclusive or, truth tables with helper columns, and the order of operations.'),
        L('conditionals', 'Conditionals and biconditionals', 'Aug 25', 14, 'If-then and if-and-only-if, the many English phrasings, converse, inverse and contrapositive, and partial truth assignments.'),
        L('equivalence', 'Logical equivalence', 'Aug 27', 13, 'Tautologies and contradictions, equivalence by truth table, one row to refute it, and De Morgan’s laws in symbols and in English.'),
        L('logic-laws', 'Laws of propositional logic', 'Aug 27', 14, 'The laws as an algebra: simplifying compound propositions and proving equivalences one named law at a time.'),
      ],
    },
    {
      title: 'Predicate logic and inference',
      lectures: [
        L('predicates', 'Predicates and quantifiers', 'Sep 1', 15, 'Predicates and domains, for-all and there-exists, examples and counterexamples, and translating English with quantifiers.'),
        L('quantifier-negation', 'Negating quantified statements', 'Sep 1', 12, 'De Morgan’s laws for quantifiers: pushing a negation inward, in symbols and in English.'),
        L('nested-quantifiers', 'Nested quantifiers', 'Sep 3', 16, 'Order matters, free and bound variables, truth values from a table, “everyone else” and “exactly one”, and negating nested statements.'),
        L('arguments', 'Arguments and rules of inference', 'Sep 3', 15, 'Valid and invalid arguments, the truth-table test, the standard rules of inference, and fallacies.'),
        L('quantified-inference', 'Inference with quantifiers', 'Sep 8', 13, 'Universal and existential instantiation and generalization, arbitrary versus particular elements, and full arguments.'),
      ],
    },
    {
      title: 'Proofs',
      lectures: [
        L('definitions-proofs', 'Definitions and proofs', 'Sep 10', 14, 'Even, odd, divides, rational: precise definitions; what a proof is; good habits and the common errors.'),
        L('direct-proof', 'Direct proof', 'Sep 15', 14, 'From hypothesis to conclusion through definitions, with existence proofs by example and universal claims for arbitrary elements.'),
        L('contrapositive', 'Proof by contrapositive', 'Sep 15', 12, 'Proving “if p then q” by proving “if not q then not p”, and how to tell when that is the easier road.'),
        L('contradiction', 'Proof by contradiction', 'Sep 17', 14, 'Assume the opposite and reach the impossible: irrational numbers, infinitely many of something, and the shape of the argument.'),
        L('cases-iff', 'Proof by cases and biconditional proofs', 'Sep 17', 14, 'Splitting into exhaustive cases, without loss of generality, and proving both directions of an if-and-only-if.'),
      ],
    },
    {
      title: 'Sets',
      lectures: [
        L('sets', 'Sets, subsets and power sets', 'Sep 22', 14, 'Roster and set-builder notation, membership versus subset, the empty set, cardinality, sets of sets and power sets.'),
        L('set-operations', 'Set operations', 'Sep 22', 14, 'Union, intersection, difference, complement and symmetric difference on Venn diagrams and in symbols.'),
        L('set-identities', 'Set identities', 'Sep 29', 14, 'The set laws, membership tables, proving identities element by element and by the laws.'),
        L('products-partitions', 'Cartesian products and partitions', 'Sep 29', 13, 'Ordered pairs and tuples, Cartesian products and their sizes, strings over an alphabet, and partitions.'),
      ],
    },
    {
      title: 'Functions',
      lectures: [
        L('functions', 'Functions, floor and ceiling', 'Oct 1', 14, 'Domain, codomain and range, arrow diagrams and well-definedness, and the floor and ceiling functions.'),
        L('function-properties', 'One-to-one, onto and bijections', 'Oct 1', 15, 'Injective, surjective and bijective functions: what each means on a diagram and how to prove or disprove it.'),
        L('inverse-composition', 'Inverses and composition', 'Oct 8', 14, 'When a function has an inverse, composing functions, and which properties survive composition.'),
        L('logs-exponents', 'Logarithms and exponents', 'Oct 8', 12, 'Exponent and logarithm rules, logs as inverses of exponentials, and how fast each grows.'),
        L('infinite-sets', 'Countable and uncountable sets', 'Oct 13', 16, 'Comparing infinite sets with bijections, countable sets such as the integers and rationals, and diagonalization.'),
      ],
    },
    {
      title: 'Sequences, induction and recursion',
      lectures: [
        L('sequences-recurrences', 'Sequences and recurrence relations', 'Oct 15', 13, 'Arithmetic and geometric sequences, explicit formulas versus recurrences, and computing terms from a recurrence.'),
        L('summations', 'Summations', 'Oct 15', 13, 'Sigma notation, changing the index, splitting sums, and closed forms for the standard sums.'),
        L('induction', 'Mathematical induction', 'Oct 20', 16, 'Base case and inductive step for sums, inequalities and divisibility, written out line by line.'),
        L('strong-induction', 'Strong induction and well-ordering', 'Oct 22', 15, 'When one step back is not enough: strong induction, several base cases, and the well-ordering principle.'),
        L('loop-invariants', 'Loop invariants', 'Oct 22', 13, 'Proving loops correct: initialization, maintenance and termination of an invariant.'),
        L('recursive-definitions', 'Recursive definitions and structural induction', 'Oct 27', 15, 'Recursively defined sets, strings and functions, and proving their properties by structural induction.'),
      ],
    },
    {
      title: 'Counting',
      lectures: [
        L('counting-rules', 'Sum, product and bijection rules', 'Nov 3', 15, 'Counting by cases, by stages and by matching: the sum, product, generalized product and bijection rules.'),
        L('permutations-subsets', 'Permutations and combinations', 'Nov 3–5', 15, 'Ordered and unordered selections, P(n, k) and n choose k, and choosing the right model for a problem.'),
        L('binomial-identities', 'Binomial coefficients and identities', 'Nov 5', 14, 'The binomial theorem, Pascal’s triangle and identity, and combinatorial proofs.'),
        L('complement-ie', 'Complements and inclusion–exclusion', 'Nov 10', 14, 'Counting what you don’t want, and inclusion–exclusion for two and three sets.'),
        L('pigeonhole', 'The pigeonhole principle', 'Nov 10', 12, 'Pigeonhole and its generalized form, and choosing pigeons and holes in a proof.'),
      ],
    },
    {
      title: 'Relations',
      lectures: [
        L('relations', 'Binary relations and their properties', 'Nov 12', 15, 'Relations as sets of pairs, arrow diagrams and matrices, reflexive, symmetric, antisymmetric and transitive.'),
        L('digraphs', 'Directed graphs, paths and cycles', 'Nov 12', 12, 'Relations on one set as digraphs: in- and out-degree, walks, paths and cycles.'),
        L('orders', 'Partial orders, strict orders and DAGs', 'Nov 17', 15, 'Partial orders and Hasse diagrams, total orders, strict orders and directed acyclic graphs, topological sorting.'),
        L('equivalence-relations', 'Equivalence relations', 'Nov 17', 14, 'Reflexive, symmetric and transitive together: equivalence classes and the match with partitions.'),
      ],
    },
    {
      title: 'Graphs',
      lectures: [
        L('graphs', 'Graphs and their representations', 'Nov 19', 15, 'Vertices, edges and degrees, the handshake theorem, special graphs, adjacency lists and matrices.'),
        L('isomorphism', 'Graph isomorphism', 'Nov 19', 13, 'When two drawings are the same graph: isomorphisms, invariants, and ruling one out.'),
        L('walks-connectivity', 'Walks, paths and connectivity', 'Nov 24', 14, 'Walks, trails, paths, circuits and cycles; connected components, cut vertices and cut edges.'),
        L('euler-hamilton', 'Euler and Hamilton', 'Nov 24', 14, 'Euler circuits and trails by degree parity, and Hamiltonian cycles and paths, which have no such test.'),
      ],
    },
    {
      title: 'Finite automata and regular languages',
      lectures: [
        L('strings-languages', 'Sets of strings', 'Dec 1', 14, 'Languages as sets of strings: concatenation of sets, powers, and the Kleene closure that the rest of the unit is built on.'),
        L('fsm', 'Deterministic finite automata', 'Dec 1', 15, 'Automata as 5-tuples (S, Σ, f, s0, F): diagrams and tables, runs on input strings, the language a machine recognizes, and designing machines.'),
        L('dfa-limits', 'What finite automata cannot do', 'Dec 1', 14, 'Counting states with the pigeonhole principle: a repeated state is a loop, so {1^c} needs c states and {0^n 1^n} needs infinitely many.'),
        L('nfa', 'Nondeterminism and the subset construction', 'Dec 3', 15, 'Automata that may have several moves or none, the subset construction that turns one into a DFA, and why 2^n states can be unavoidable.'),
        L('regex', 'Regular expressions', 'Dec 3', 14, 'The syntax and meaning of regular expressions, reading and writing them, and the regular languages they describe.'),
        L('kleene', 'Kleene’s theorem', 'Dec 3', 16, 'Regular expressions and finite automata describe the same languages: building an automaton for AB, A ∪ B, A* and A+ by linking machines.'),
        L('regular-grammars', 'Regular grammars', 'Dec 3', 13, 'Grammars whose productions are A → a, A → aB and S → λ, and the translations between them and automata.'),
        L('distinguishable', 'Distinguishable strings and smallest DFAs', 'Dec 3', 14, 'When two strings must reach different states, lower bounds on the number of states, and proving that a DFA is as small as possible.'),
        L('machines-preview', 'Beyond finite automata', 'Dec 3', 10, 'A first look at pushdown automata and Turing machines: what they add to a finite automaton, and their definitions.'),
      ],
    },
    // ---- Supplementary: beyond the CSE 2400 schedule ----
    {
      title: 'Beyond 2400: recursion and algorithms',
      supplementary: true,
      note: 'Topics past the CSE 2400 schedule. Not part of the 2400 coursework.',
      lectures: [
        L('recursive-algorithms', 'Recursive algorithms', 'Beyond 2400', 15, 'Recursive algorithms proved correct by induction, mergesort and binary search as divide and conquer.'),
        L('solving-recurrences', 'Solving recurrences', 'Beyond 2400', 16, 'Linear homogeneous and nonhomogeneous recurrences, characteristic roots, and divide-and-conquer recurrences.'),
        L('algorithm-growth', 'Growth of functions and algorithms', 'Beyond 2400', 14, 'Big O, big Omega and big Theta, and counting the steps of loops.'),
      ],
    },
    {
      title: 'Beyond 2400: more counting and probability',
      supplementary: true,
      note: 'Topics past the CSE 2400 schedule. Not part of the 2400 coursework.',
      lectures: [
        L('more-counting', 'Repetition, multisets and balls in bins', 'Beyond 2400', 15, 'Arrangements with repeated letters, stars and bars, and distributing objects into bins.'),
        L('probability', 'Discrete probability', 'Beyond 2400', 15, 'Events, complements and unions, conditional probability, independence and Bayes’ theorem.'),
        L('random-variables', 'Random variables and expectation', 'Beyond 2400', 15, 'Random variables, expected value, linearity of expectation, Bernoulli trials and the binomial distribution.'),
      ],
    },
    {
      title: 'Beyond 2400: relations, graphs and trees',
      supplementary: true,
      note: 'Topics past the CSE 2400 schedule. Not part of the 2400 coursework.',
      lectures: [
        L('relation-closure', 'Composition and transitive closure', 'Beyond 2400', 13, 'Composing relations, graph powers, the transitive closure, and Boolean matrix products.'),
        L('planar-coloring', 'Planar graphs and coloring', 'Beyond 2400', 14, 'Planar drawings, Euler’s formula, why K5 and K3,3 are not planar, and graph coloring.'),
        L('trees', 'Trees', 'Beyond 2400', 14, 'Trees and their properties, rooted trees, and preorder, inorder and postorder traversals.'),
        L('spanning-trees', 'Spanning trees', 'Beyond 2400', 15, 'Spanning trees from depth-first and breadth-first search, and minimum spanning trees with Prim and Kruskal.'),
      ],
    },
    {
      title: 'Beyond 2400: number theory and Boolean algebra',
      supplementary: true,
      note: 'Topics past the CSE 2400 schedule. Not part of the 2400 coursework.',
      lectures: [
        L('modular-arithmetic', 'Modular arithmetic and the gcd', 'Beyond 2400', 16, 'The division algorithm, congruences, primes, Euclid’s algorithm, linear congruences and the Chinese remainder theorem.'),
        L('rsa', 'Fast exponentiation and RSA', 'Beyond 2400', 15, 'Number bases, repeated squaring, and public-key encryption with RSA.'),
        L('boolean-algebra', 'Boolean algebra and circuits', 'Beyond 2400', 15, 'Boolean functions, DNF and CNF, functional completeness, satisfiability, and logic gates.'),
      ],
    },
    {
      title: 'Beyond 2400: computability',
      supplementary: true,
      note: 'Turing machines and decidability in more depth than the CSE 2400 schedule covers.',
      lectures: [
        L('turing-machines', 'Turing machines', 'Beyond 2400', 15, 'A tape, a head and a transition function: tracing Turing machines and computing with them.'),
        L('decision-problems', 'Decision problems and languages', 'Beyond 2400', 14, 'Problems as languages, deciding a language, and why the halting problem cannot be decided.'),
      ],
    },
  ],
  review: {
    note: 'Exam-style practice for the final, weighted like the post-exam 2 guide and Assignment 13: quick questions with every option explained, written problems with model solutions and rubrics to work on paper, and one explain-back per section.',
    sections: [
      { id: 'counting', title: 'Recursion and counting', summary: 'Recursive sets and structural induction, every counting rule, the binomial theorem, combinatorial proofs and the pigeonhole principle.', load: () => import('./review/counting.js') },
      { id: 'relations', title: 'Relations', summary: 'Relation properties from pairs, digraphs and rules, proofs that a relation is an equivalence relation, classes, posets and Hasse diagrams.', load: () => import('./review/relations.js') },
      { id: 'graphs', title: 'Graphs', summary: 'The handshake theorem, representations, isomorphism proofs, vertex and edge connectivity, Euler and Hamilton.', load: () => import('./review/graphs.js') },
      { id: 'automata', title: 'Automata and Turing machines', summary: 'Tracing and designing DFAs and NFAs, complements, the subset construction, reading and writing regular expressions, and simulating Turing machines.', load: () => import('./review/automata.js') },
      { id: 'cumulative', title: 'Logic, proofs, sets and functions', summary: 'The first two exams in brief: equivalences, quantifiers, arguments, set identities, functions, induction and proof techniques.', load: () => import('./review/cumulative.js') },
    ],
  },
};
