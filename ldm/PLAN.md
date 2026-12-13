# Logic and Discrete Mathematics: lecture plan

The plan for every lecture of `ldm/` (WashU CSE 2400, Logic and Discrete Mathematics). Units 1–10 follow
the CSE 2400 schedule, in schedule order; each lecture is labelled with the class date it
belongs to. Units 11–14 are **supplementary**: topics beyond the 2400 assignments, marked
`supplementary: true` in `course.js` and never mixed into the scheduled units.

Authors turn each entry into `lectures/<id>.js` following `lectern/CONTRACT.md` and `lectern/AUTHORING.md`.
Lecture ids are final (they become progress keys); beat ids are final once a lecture is written.

## Status

Every lecture in `course.js` has a file; a placeholder ("Coming soon", one beat) marks one not yet written.

| Units | Written | Audit clean | Narrated |
|---|---|---|---|
| 1–10 (scheduled, 51 lectures) | all | all | Fish "calm storyteller" (`lectern/tts/voices.mjs`), recorded from main |
| 11–15 (supplementary, 15 lectures) | all | all | same |
| Final review (5 lectures, after unit 10) | all | all | `say` lines written; not yet recorded |

Unit 10 was reworked into nine lectures on finite automata and regular languages; Turing machines and
decision problems moved to the supplementary unit 15. Narration: `node lectern/tts/gen.mjs ldm` (see
`lectern/tts/README.md`); an edited `say` re-records only that line.

## Style guide

**Voice.** A patient, precise instructor beside one student; second person, short sentences, one idea per
`say`. Ask, then answer. Picture before symbol: draw the truth table, Venn region or arrow diagram first,
then the definition, then a worked example, then the trap, then practice. No "welcome back", no filler praise.

**Not a re-skin of `foundations/`.** That course is a proof-writing course for math majors. CSE 2400 is the
computer-science discrete math course: examples come from programs, networks, data and strings; proofs are
short and structured; counting and graphs get more weight; the last unit is automata and computability.
Reuse the engine components (`viz/logic.js`, `viz/sets.js`, `viz/graph.js` for graphs, Hasse diagrams and
automata), never lecture text or examples.

**Notation (CSE 2400 conventions).**
- Connectives: $\neg$, $\land$, $\lor$, $\oplus$, $\to$, $\leftrightarrow$; equivalence $\equiv$; T/F in
  truth tables, rows in the standard order (T first, counting down like binary with T = 1).
- Quantifiers $\forall x\, P(x)$, $\exists x\, P(x)$ with the domain stated in words or as a subscript-free
  sentence ("domain: all students").
- Sets: $\mathbb{Z}, \mathbb{N}$ ($\mathbb{N}$ starts at 0), $\mathbb{Z}^+$, $\mathbb{Q}, \mathbb{R}$;
  $\overline{A}$ for complement, $A - B$ for difference, $P(A)$ for the power set, $|A|$ for cardinality.
- Functions $f: X \to Y$; range (not "image") for $f(X)$; floor $\lfloor x \rfloor$, ceiling $\lceil x \rceil$.
- Counting: $P(n, k)$ and $\binom{n}{k}$ (spoken "n choose k").
- Relations: $xRy$, digraph drawings with self-loops; partial orders $\preceq$; equivalence classes $[a]$.
- Graphs: $G = (V, E)$, $\deg(v)$, $K_n$, $C_n$, $K_{m,n}$; walk / trail / path / circuit / cycle as distinct
  words.
- Machines: states as circles, start arrow, accepting states double-circled; input alphabet $\Sigma$.

**Colors** (`C`, semantic): blue = given / first object, red = second, teal/orange = third/fourth,
green = result / true / accepted, yellow = attention / the trap, muted = ghosts and done items, purple =
definitions.

**Pacing.** 10–16 beats; an interlude after every 3–4 scene beats; exactly one `explain` near the end; one
or two `workout`s with `generate(rand)` where the topic allows; the rest `try` / `blanks`. Every number and
truth value on stage or in an answer is computed in the module (truth tables evaluated, counts computed,
graphs checked), never typed by hand.

**Voice and narration.** Kokoro `bf_emma` (unused by the other courses). `$tex${spoken}` for all math.

## Units and lectures (scheduled: CSE 2400)

### Unit 1 · Propositional logic
1. `propositions` (Aug 25): propositions vs. non-propositions, $\neg \land \lor \oplus$, truth tables,
   evaluating compound propositions, precedence and parentheses.
2. `conditionals` (Aug 25): $p \to q$ and its truth table, English phrasings ("only if", "sufficient",
   "necessary", "unless"), converse / inverse / contrapositive, $\leftrightarrow$.
3. `equivalence` (Aug 27): logical equivalence via truth tables, tautology and contradiction, De Morgan's
   laws, showing non-equivalence with one row.
4. `logic-laws` (Aug 27): the laws as an algebra (identity, domination, distributive, absorption,
   conditional identities), step-by-step equivalence proofs with a reason per line.

### Unit 2 · Predicate logic and inference
5. `predicates` (Sep 1): predicates, domains, $\forall$ and $\exists$, truth value by checking the domain,
   counterexamples, translating English (all / some / none / only).
6. `quantifier-negation` (Sep 1): De Morgan for quantifiers, pushing $\neg$ inward, translating negations.
7. `nested-quantifiers` (Sep 3): order matters ($\forall\exists$ vs $\exists\forall$ as a grid picture),
   translating multi-variable statements, negating nested quantifiers.
8. `arguments` (Sep 3): arguments, validity vs. truth, truth-table test, rules of inference (modus ponens,
   tollens, syllogisms, addition, simplification, conjunction, resolution), fallacies.
9. `quantified-inference` (Sep 8): universal and existential instantiation / generalization, combining them
   with propositional rules, arbitrary vs. particular elements.

### Unit 3 · Proofs
10. `definitions-proofs` (Sep 10): precise definitions (even, odd, rational, divides), theorems and proofs,
    proof structure, best practices and common errors.
11. `direct-proof` (Sep 15): direct proofs from definitions, choosing names, existential vs universal claims.
12. `contrapositive` (Sep 15): proof by contrapositive and when to choose it.
13. `contradiction` (Sep 17): proof by contradiction, irrationality and infinitude arguments.
14. `cases-iff` (Sep 17): proof by cases (parity, sign, without loss of generality), biconditional proofs.

### Unit 4 · Sets
15. `sets` (Sep 22): roster and set-builder notation, membership, subsets, empty set, cardinality, sets of
    sets, power sets.
16. `set-operations` (Sep 22): union, intersection, difference, complement, symmetric difference, Venn
    diagrams, operations on many sets.
17. `set-identities` (Sep 29): set identities and their proofs (element chasing vs. laws), membership tables.
18. `products-partitions` (Sep 29): ordered pairs, Cartesian products, strings, partitions.

### Unit 5 · Functions
19. `functions` (Oct 1): domain, codomain, range, arrow diagrams, well-definedness, floor and ceiling.
20. `function-properties` (Oct 1): one-to-one, onto, bijection; proving and disproving each.
21. `inverse-composition` (Oct 8): inverses of bijections, composition, properties under composition.
22. `logs-exponents` (Oct 8): exponent and log rules, logs as inverses, growth intuition.
23. `infinite-sets` (Oct 13): same cardinality via bijections, countable sets ($\mathbb{Z}$, $\mathbb{Q}$),
    uncountable sets and diagonalization.

### Unit 6 · Sequences, induction and recursion
24. `sequences-recurrences` (Oct 15): sequences, arithmetic / geometric, explicit vs recurrence definitions.
25. `summations` (Oct 15): sigma notation, index shifts, closed forms of standard sums.
26. `induction` (Oct 20): mathematical induction for sums, inequalities and divisibility.
27. `strong-induction` (Oct 22): strong induction, well-ordering, when one step back is not enough.
28. `loop-invariants` (Oct 22): loop invariants, initialization / maintenance / termination, correctness.
29. `recursive-definitions` (Oct 27): recursively defined sets and functions, structural induction.

### Unit 7 · Counting
30. `counting-rules` (Nov 3): sum, product, bijection and generalized product rules.
31. `permutations-subsets` (Nov 3–5): permutations, $r$-permutations, combinations, mixed examples.
32. `binomial-identities` (Nov 5): binomial coefficients, the binomial theorem, Pascal's identity,
    combinatorial proofs.
33. `complement-ie` (Nov 10): counting by complement, inclusion–exclusion for two and three sets.
34. `pigeonhole` (Nov 10): pigeonhole and generalized pigeonhole.

### Unit 8 · Relations
35. `relations` (Nov 12): binary relations, arrow diagrams and matrices, reflexive / symmetric /
    antisymmetric / transitive.
36. `digraphs` (Nov 12): relations as directed graphs, paths and cycles.
37. `orders` (Nov 17): partial orders, Hasse diagrams, total orders, strict orders and DAGs, topological sort.
38. `equivalence-relations` (Nov 17): equivalence relations, classes, the link to partitions.

### Unit 9 · Graphs
39. `graphs` (Nov 19): graph vocabulary, degree, handshake theorem, special graphs, adjacency list and
    matrix representations.
40. `isomorphism` (Nov 19): isomorphism, invariants, finding or ruling out an isomorphism.
41. `walks-connectivity` (Nov 24): walks, trails, paths, circuits, cycles; connected components, cut
    vertices and edges.
42. `euler-hamilton` (Nov 24): Euler circuits and trails (degree conditions), Hamiltonian cycles and paths.

### Unit 10 · Finite automata and regular languages
Notation: alphabet Σ (sometimes I), machines as 5-tuples (S, Σ, f, s0, F) with f : S × Σ → S (DFA) or
f : S × Σ → P(S) (NFA); runs s^(0), s^(1), …; the empty string ε or λ (both accepted, λ preferred on stage);
union in regular expressions written A ∪ B or A | B (both accepted, ∪ on stage). A trap state may be called
"hell". No formal pumping lemma, no ε-transitions, no machines with output beyond one sentence.
Models with tests: `ldm/model/*.js`, `ldm/tests/*.test.js` (automata core, regex, and one file per lecture).
43. `strings-languages` (Dec 1): languages as subsets of Σ*, concatenation of sets (not commutative), powers
    A^0 = {λ}, A^{n+1} = A^n A, Kleene closure; the vocabulary every later lecture uses.
44. `fsm` (Dec 1): DFAs as (S, Σ, f, s0, F), diagrams and tables, runs, the recognized language, parity
    machines, trap states, designing machines (including ∅, {λ}, {a}).
45. `dfa-limits` (Dec 1): a repeated state is a loop (pigeonhole); no DFA with fewer than c states accepts
    {1^c}, a (c+2)-state one does; no DFA accepts {0^n 1^n} ("regular" is only defined in lecture 47).
46. `nfa` (Dec 3): NFAs (several or no moves), acceptance by some path, tracking reachable sets; the subset
    construction (T = P(S), reachable subsets only) and its correctness; n-th symbol from the end: n+1 NFA
    states, at least 2^n DFA states.
47. `regex` (Dec 3): syntax (∅, λ, symbols, ∪, concatenation, *, + as sugar), meaning L(E), regular languages,
    reading and writing expressions, the λ pitfall.
48. `kleene` (Dec 3): Kleene's theorem; regex → NFA by structural induction with drawn constructions for the
    base cases, AB, A ∪ B (fresh start; merging starts is wrong), A+ and A*, using "link" (copy a state's
    outgoing transitions, inherit finality); in AB the start copies s_B's moves only if s_A is final.
    The converse informally: reading an expression off a small automaton; constructed vs hand-built sizes.
49. `regular-grammars` (Dec 3): G = (V, T, S, P) with S → λ, A → a, A → aB; grammar → NFA and NFA → grammar.
50. `distinguishable` (Dec 3): L/x, distinguishable strings, k pairwise distinguishable strings force k states,
    minimality proofs, a smallest DFA for a given NFA.
51. `machines-preview` (Dec 3): finite memory as the limit; pushdown automata (a stack) and Turing machines
    (a tape) by definition only.

### Final review (the course's review page, `#/review`; not in the lecture list)
Exam-style practice for the final, weighted by the post-exam 2 guide (sections 5.8–5.9, 6.1, 6.3–6.8, 7.2–7.3,
8.1–8.3, 8.7, 8.9, 9.1–9.7, 10.4–10.7) and assignment 13. `course.js` `review` lists five sections; each
`ldm/review/<id>.js` has a `guide` (what the guide lists, the proof / design templates, a recap) and `items`: many
quick `try` questions with a `why` on every option, written problems as `workout`s with `{ type: 'proof' }`, a model
solution and a point rubric in the exam's style (Work on paper on every one), and one `explain`. The page mixes every
section's items in random order by default; picking a section shows its guide and its items in this order. Every
key, witness and figure comes from `ldm/model/final-review.js` (on `ldm/model/discrete.js`: relations, posets,
graphs, counting, recursive sets, Turing machines, plus the unit 10 models); `ldm/tests/final-review.test.js`
re-derives the keys by brute force.
- `counting`: recursive sets, structural induction, counting rules, binomial theorem, pigeonhole.
- `relations`: properties, equivalence relations and classes, posets and Hasse diagrams.
- `graphs`: handshake, representations, isomorphism, connectivity, Euler, Hamilton.
- `automata`: DFAs, NFAs, subset construction, regular expressions, Turing machines; every A13 problem.
- `cumulative`: logic, proofs, sets, functions, induction (the first two exams in brief).

## Supplementary units (beyond the CSE 2400 schedule)

### Unit 11 · Recursion and algorithms
- `recursive-algorithms`: recursive algorithms, proving them correct by induction, mergesort and binary
  search as divide and conquer.
- `solving-recurrences`: linear homogeneous and nonhomogeneous recurrences, divide-and-conquer recurrences.
- `algorithm-growth`: algorithms, $O$ / $\Omega$ / $\Theta$, analysing loops.

### Unit 12 · More counting and probability
- `more-counting`: permutations with repetition, multisets (stars and bars), balls in bins.
- `probability`: events, complements and unions, conditional probability, independence, Bayes.
- `random-variables`: random variables, expectation, linearity, Bernoulli trials, the binomial distribution.

### Unit 13 · Relations, graphs and trees
- `relation-closure`: composition of relations, graph powers, transitive closure, matrix powers.
- `planar-coloring`: planar graphs, Euler's formula, coloring.
- `trees`: tree properties, rooted trees, traversals.
- `spanning-trees`: spanning trees, BFS / DFS trees, minimum spanning trees.

### Unit 15 · Computability (deeper than the 2400 schedule)
- `turing-machines`: Turing machines, configurations, tracing, computing functions.
- `decision-problems`: decision problems as languages, decidability, the halting problem.

### Unit 14 · Number theory and Boolean algebra
- `modular-arithmetic`: division algorithm, mod, primes, gcd and Euclid, linear congruences, CRT.
- `rsa`: number representation, fast exponentiation, RSA.
- `boolean-algebra`: Boolean functions, DNF / CNF, functional completeness, SAT, gates and circuits.

## Per-lecture beat designs

Added here lecture by lecture before each lecture is written.
