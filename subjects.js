/**
 * Everything the hub lists. Each subject is a folder of this repo, served at <hub>/<slug>/
 * (see README.md, "Adding a subject"). `color` is the class's chalk on the hub's board; `art` is its line-art
 * mark, drawn on the board until the class has scenes of its own (hub/scenes/<slug>.js, see hub/scenes/README.md).
 * `offline` (optional) lists other folders the class needs offline, saved with it (hub/offline.js).
 */
export const subjects = [
  {
    slug: 'dsa',
    title: 'Data Structures & Algorithms',
    course: 'CSE 2407 \u00b7 WashU',
    short: 'DSA', // button label
    color: '#93c1ea', // chalk on the hub's board: its marks, scenes, links and progress (pale blue)
    blurb:
      'Lessons built around figures you can step through: analysis and recursion, trees and their traversals, balanced trees and rotations, divide-and-conquer recurrences, priority queues and heaps, hash tables and maps, graph traversals and spanning trees, disjoint partitions and union-find, shortest paths, Huffman codes, dominators. Every idea ends in a checkpoint, and practice problems walk you through the step you got wrong.',
    line: 'Analysis, trees, recurrences, heaps, hash tables, graphs, union-find, shortest paths, Huffman codes and dominators, stepped through figure by figure.', // overview tile
    size: '10 topics \u00b7 52 chapters',
    topics: [
      {
        title: 'Analysis & recursion',
        href: 'dsa/analysis/',
        meta: '6 chapters',
        blurb: 'Arrays and shifting, the seven functions, big-Oh with c and n\u2080, counting operations, justification techniques, recursion traces.',
        storage: 'analysis',
      },
      {
        title: 'Trees & AVL rotations',
        href: 'dsa/trees/',
        meta: '11 chapters',
        blurb: 'General trees and traversals, BSTs, balance factors, single and double rotations, restructure(x), AVL insertion and deletion.',
        storage: 'tree-rotations', // localStorage namespace of the topic's checkpoint progress
      },
      {
        title: 'The master theorem',
        href: 'dsa/master/',
        meta: '8 chapters',
        blurb: 'Recursion trees, the three cases, a drill to memorize the statement, generated practice with guided walkthroughs.',
        storage: 'master',
      },
      {
        title: 'Heaps',
        href: 'dsa/heaps/',
        meta: '5 chapters',
        blurb: 'Priority queues from lists to heaps, up-heap and down-heap, bottom-up construction, heap-sort, adaptable priority queues.',
        storage: 'heaps',
      },
      {
        title: 'Maps & hash tables',
        href: 'dsa/maps/',
        meta: '7 chapters',
        blurb: 'Hash codes and compression, chaining, open addressing, rehashing, sorted maps, sets and multimaps.',
        storage: 'maps',
      },
      {
        title: 'Graphs & traversals',
        href: 'dsa/graphs/',
        meta: '5 chapters',
        blurb: 'Graph vocabulary and representations, DFS and BFS, topological sort, minimum spanning trees.',
        storage: 'graphs',
      },
      {
        title: 'Disjoint partitions & union-find',
        href: 'dsa/partitions/',
        meta: '5 chapters',
        blurb: 'The partition ADT, clusters as sequences and as trees, union by size, path compression and log* n, a sandbox.',
        storage: 'partitions',
      },
      {
        title: 'Dijkstra\u2019s algorithm',
        href: 'dsa/dijkstra/',
        meta: '1 chapter',
        blurb: 'Shortest paths from one source: dist labels, edge relaxation, why the nearest vertex is final, why negative edges break it.',
        storage: 'dijkstra',
      },
      {
        title: 'Huffman coding',
        href: 'dsa/huffman/',
        meta: '1 chapter',
        blurb: 'Prefix-free codes as binary trees: merge the two least frequent trees, decode bit by bit, why greedy is optimal.',
        storage: 'huffman',
      },
      {
        title: 'Dominance',
        href: 'dsa/dominance/',
        meta: '3 chapters',
        blurb: 'Dominators and the dominator tree, dominance frontiers and \u03c6-placement, post-dominators and control dependence.',
        storage: 'dominance',
      },
      {
        title: 'Extras (not on the syllabus)',
        href: 'dsa/extra/',
        meta: '7 chapters',
        blurb: 'Red-black, splay and B-trees, skip lists, Bloom filters, tries, segment and Fenwick trees.',
        storage: 'extra',
      },
      {
        title: 'Final review',
        href: 'dsa/review/',
        meta: '140 questions \u00b7 7 problems',
        blurb: 'Every question mixed and shuffled by default, or one section at a time: cumulative by unit, since Exam 2, application problems with rubrics. Exam mode: 30 questions.',
        storage: 'review',
      },
      { title: 'Calculators & explorers', href: 'lab/#/c/dsa', meta: 'lab \u00b7 1 tool', blurb: 'A master theorem solver for any f(n), with the recursion tree drawn level by level.' },
    ],
    // Line-art mark for the card: a small tree beside shrinking level-cost bars.
    art: '<svg viewBox="0 0 160 72" aria-hidden="true"><path d="M30 12 16 36M30 12l14 24M16 36 9 60M16 36l7 24" /><circle cx="30" cy="12" r="6" /><circle cx="16" cy="36" r="6" /><circle cx="44" cy="36" r="6" class="dot" /><circle cx="9" cy="60" r="6" /><circle cx="23" cy="60" r="6" /><rect x="74" y="8" width="78" height="10" rx="2" /><rect x="74" y="26" width="56" height="10" rx="2" /><rect x="74" y="44" width="36" height="10" rx="2" /><rect x="74" y="62" width="18" height="6" rx="2" class="dot" /></svg>',
  },
  {
    slug: 'physics2',
    title: 'Physics II',
    course: 'PHYS 1742 \u00b7 WashU',
    short: 'Physics II',
    color: '#f29a8a', // coral
    blurb:
      'The whole of Physics II as narrated, animated lectures: charge and fields, circuits, magnetism and induction, light and optics, photons, atoms and nuclei. Each lecture builds the picture first, works an exam-style example step by step, and stops for you to try it; practice problems with worked solutions follow the first units.',
    line: 'Fields, circuits, magnetism, optics and quantum, lecture by lecture, with worked practice problems.',
    size: '21 lectures \u00b7 10 h',
    topics: [
      { title: 'All lectures', href: 'physics2/', meta: 'PHYS 1742, start to finish', blurb: 'Charge and Coulomb\u2019s law, fields, Gauss, potential, capacitors, circuits, RC, magnetic forces and fields, induction, inductance, EM waves, optics, interference, diffraction, photons, atoms and nuclei, and an equation sheet in words.', storage: 'physics2' },
      { title: 'Practice problems: electric fields', href: 'physics2/#/review/electric', meta: 'Ch. 1\u20134', blurb: 'Coulomb forces in 2-D, fields of charges, rings and rods, Gauss with spheres and conductors, potential and energy: every problem with hints and a step-by-step solution, and new numbers on demand.' },
      { title: 'Practice problems: circuits', href: 'physics2/#/review/circuits', meta: 'Ch. 5\u20138', blurb: 'Capacitor networks and dielectrics, resistivity and internal resistance, Kirchhoff two-loop circuits and meters, RC switching: hints, step-by-step solutions, new numbers on demand.' },
      { title: 'Final review', href: 'physics2/#/review', meta: 'every unit', blurb: 'Exam-style questions and worked problems for every unit, plus problems that chain units together. Work on paper, check each part, see the model solution.' },
      { title: 'Problem bank', href: 'physics2/#/bank', meta: 'skipped problems', blurb: 'The work-it-out problems you skipped, ready when you are.' },
      { title: 'Calculators & explorers', href: 'lab/#/c/physics2', meta: 'lab \u00b7 3 tools', blurb: 'Point charges with field lines and equipotentials, RC/RL/RLC transients and resonance, an optics bench.' },
    ],
    // Line-art mark: a charge with field lines, and a light wave.
    art: '<svg viewBox="0 0 160 72" aria-hidden="true"><path d="M30 36H6M30 36h24M30 36 13 19M30 36l17-17M30 36 13 53M30 36l17 17M30 36V8M30 36v28" style="fill:none" /><circle cx="30" cy="36" r="9" class="dot" /><path d="M26 36h8M30 32v8" style="fill:none" /><path d="M72 36c6-24 12-24 18 0s12 24 18 0 12-24 18 0 12 24 18 0" style="fill:none" /><path d="M146 30l8 6-8 6" style="fill:none" /></svg>',
  },
  {
    slug: 'matrix',
    title: 'Matrix Algebra',
    course: 'MATH 3300 \u00b7 WashU',
    short: 'Matrix Algebra',
    color: '#ecd27e', // butter
    blurb:
      'Narrated lectures you watch like a private class: row reduction you can see, linear maps that bend the plane, determinants as area, eigenvectors that stay on their line, projections and least squares. Every few slides the lecture stops for you to try a problem; skipped ones wait in a bank.',
    line: 'Row reduction to eigenvectors and least squares, as narrated lectures.',
    size: '31 lectures \u00b7 7.5 h',
    topics: [
      { title: 'All lectures', href: 'matrix/', meta: 'Lay, chapters 1\u20137, plus Jordan form', blurb: 'Linear systems, matrix algebra, determinants, vector spaces, eigenvalues, orthogonality, symmetric matrices, block matrices and the Jordan canonical form.', storage: 'matrix' },
      { title: 'Problem bank', href: 'matrix/#/bank', meta: 'skipped problems', blurb: 'The work-it-out problems you skipped, ready when you are.' },
      { title: 'Calculators & explorers', href: 'lab/#/c/matrix', meta: 'lab \u00b7 4 tools', blurb: 'Row reduction step by step, a 2\u00d72 matrix as a map, an exact matrix calculator, least-squares fitting.' },
    ],
    art: '<svg viewBox="0 0 160 72" aria-hidden="true"><path d="M8 6v60M8 6h6M8 66h6M62 6v60M62 6h-6M62 66h-6" style="fill:none" /><rect x="16" y="12" width="12" height="12" rx="2" class="dot" /><rect x="42" y="12" width="12" height="12" rx="2" /><rect x="16" y="48" width="12" height="12" rx="2" /><rect x="42" y="48" width="12" height="12" rx="2" class="dot" /><path d="M84 62 152 62M84 62 84 8" style="fill:none" /><path d="M84 62 116 50M84 62 98 28" style="fill:none" /><path d="M116 50 130 16 98 28" style="fill:none;stroke-dasharray:3 3" /></svg>',
  },
  {
    slug: 'foundations',
    title: 'Foundations of Higher Math',
    course: 'MATH 3010 \u00b7 WashU',
    short: 'Foundations',
    color: '#93d7b0', // mint
    blurb:
      'How mathematicians think and write: logic and quantifiers, proofs written live line by line, sets, functions, relations, induction, number theory, counting, and the infinite sizes of sets. Narrated like a 1-on-1, with proof exercises you write yourself.',
    line: 'Logic, proofs, sets, functions, counting and infinity, proof by proof.',
    size: '26 lectures \u00b7 6.5 h',
    topics: [
      { title: 'All lectures', href: 'foundations/', meta: 'logic to the real numbers', blurb: 'Logic, proof techniques, sets, induction, functions, relations, integers, counting, cardinality, limits.', storage: 'foundations' },
      { title: 'Problem bank', href: 'foundations/#/bank', meta: 'skipped problems', blurb: 'The proofs and problems you skipped, ready when you are.' },
      { title: 'Calculators & explorers', href: 'lab/#/c/foundations', meta: 'lab \u00b7 4 tools', blurb: 'Truth tables and normal forms, Venn diagrams and set identities, relations and Hasse diagrams, number theory.' },
    ],
    art: '<svg viewBox="0 0 160 72" aria-hidden="true"><circle cx="34" cy="36" r="24" style="fill:none" /><circle cx="60" cy="36" r="24" style="fill:none" /><path d="M47 16a24 24 0 0 1 0 40a24 24 0 0 1 0-40z" class="dot" /><path d="M96 14h56M96 30h40M96 46h48M104 62h20" style="fill:none" /><rect x="140" y="56" width="10" height="10" class="dot" /></svg>',
  },
  {
    slug: 'calc3',
    title: 'Calculus III',
    course: 'MATH 2130 \u00b7 WashU',
    short: 'Calc III',
    color: '#f5b882', // peach
    blurb:
      'Multivariable calculus you can turn in your hands: surfaces sliced into contour maps, tangent planes, gradients, solids swept by slabs, vector fields and flux, built in 3D while a professor talks you through them. Every few slides you work an exam-style problem; skipped ones wait in a bank.',
    line: 'Surfaces, gradients, multiple integrals and the big theorems, built in 3D.',
    size: '39 lectures \u00b7 11 h',
    topics: [
      { title: 'All lectures', href: 'calc3/', meta: 'workbook, chapters 1\u20135', blurb: 'Geometry of R\u00b3, curves and surfaces, partial derivatives and optimization, multiple integrals, vector calculus and the big theorems.', storage: 'calc3' },
      { title: 'Problem bank', href: 'calc3/#/bank', meta: 'skipped problems', blurb: 'The work-it-out problems you skipped, ready when you are.' },
      { title: 'Calculators & explorers', href: 'lab/#/c/calc3', meta: 'lab \u00b7 7 tools', blurb: 'Flux through any surface, surfaces and critical points, space curves, line and multiple integrals, Green\u2019s theorem, Lagrange multipliers.' },
    ],
    // Line-art mark: a saddle drawn by its slices, and a gradient arrow on the floor.
    art: '<svg viewBox="0 0 160 72" aria-hidden="true"><path d="M10 30c14 10 30 10 44 0M10 30c10 -12 26 -16 44 0M32 14c-4 14 -4 30 0 44M54 30c4 12 4 22 0 28M10 30c2 12 4 20 10 28" style="fill:none" /><circle cx="32" cy="36" r="5" class="dot" /><path d="M86 60c16 -4 34 -18 46 -44M86 60h66M86 60V10" style="fill:none" /><path d="M110 44l22 -18M126 26h6v6" style="fill:none" /><circle cx="110" cy="44" r="5" class="dot" /></svg>',
  },
  {
    slug: 'os',
    title: 'Operating Systems',
    course: 'CSE 4202 \u00b7 WashU',
    short: 'OS',
    color: '#f0a6c4', // rose
    blurb:
      'The Linux kernel from the inside: system calls, processes, scheduling, virtual memory, file systems, synchronization and interrupts, animated step by step while a professor talks you through the mechanisms, with real C, shell and assembly on screen. Every few slides you try it yourself; skipped problems wait in a bank.',
    line: 'System calls to interrupts: the Linux kernel, mechanism by mechanism.',
    size: '34 lectures \u00b7 8.5 h',
    topics: [
      { title: 'All lectures', href: 'os/', meta: 'LKD + LPI, kernel 6.12; OSTEP', blurb: 'The kernel and system calls, processes, timing and tracing, synchronization, scheduling, memory management, file I/O and IPC, signals and interrupts, plus supplementary classic topics: scheduling policies, page replacement, deadlock, storage and file-system internals.', storage: 'os' },
      { title: 'Problem bank', href: 'os/#/bank', meta: 'skipped problems', blurb: 'The work-it-out problems you skipped, ready when you are.' },
    ],
    // Line-art mark: user space over kernel space, with a system call crossing the boundary and a page table beside it.
    art: '<svg viewBox="0 0 160 72" aria-hidden="true"><rect x="6" y="6" width="64" height="24" rx="2" /><rect x="6" y="42" width="64" height="24" rx="2" class="dot" /><path d="M2 36h72" style="fill:none;stroke-dasharray:3 3" /><path d="M38 18v36M33 49l5 5 5-5" style="fill:none" /><rect x="96" y="6" width="22" height="60" rx="2" /><path d="M96 21h22M96 36h22M96 51h22" style="fill:none" /><rect x="136" y="38" width="18" height="12" rx="2" class="dot" /><path d="M118 28C130 28 128 44 136 44" style="fill:none" /></svg>',
  },
  {
    slug: 'ldm',
    title: 'Logic and Discrete Mathematics',
    course: 'CSE 2400 \u00b7 WashU',
    short: 'Discrete',
    color: '#80d0d2', // aqua (the same value as ldm/course.js)
    blurb:
      'The mathematics under computer science: propositional and predicate logic, proofs, sets and functions, induction and recursion, counting, relations, graphs, and finite automata and regular languages, animated step by step while a professor talks you through them. Every few slides you work a problem yourself; skipped ones wait in a bank.',
    line: 'Logic, proofs, counting, relations, graphs and automata, step by step.',
    size: '66 lectures \u00b7 15.5 h',
    topics: [
      { title: 'All lectures', href: 'ldm/', meta: 'the 2400 schedule, plus supplementary', blurb: 'Logic, proofs, sets, functions, induction, counting, relations, graphs, finite automata and regular languages, plus supplementary units: recurrences, probability, trees, number theory and RSA, Boolean algebra, computability.', storage: 'ldm' },
      { title: 'Problem bank', href: 'ldm/#/bank', meta: 'skipped problems', blurb: 'The proofs and problems you skipped, ready when you are.' },
    ],
    // Line-art mark: a truth-table grid beside a small graph.
    art: '<svg viewBox="0 0 160 72" aria-hidden="true"><rect x="6" y="6" width="60" height="60" rx="2" style="fill:none" /><path d="M6 21h60M6 36h60M6 51h60M26 6v60M46 6v60" style="fill:none" /><rect x="48" y="38" width="16" height="11" class="dot" /><circle cx="96" cy="20" r="6" /><circle cx="136" cy="16" r="6" /><circle cx="114" cy="54" r="6" class="dot" /><circle cx="148" cy="52" r="6" /><path d="M102 20h28M99 25l12 24M120 54h22M136 22l10 24" style="fill:none" /></svg>',
  },
];

/**
 * Study tools. The lab is a folder of this repo (relative link); the grade calculator lives elsewhere on the same
 * site (absolute path: it is not under the hub).
 */
export const tools = [
  { title: 'Lab: calculators & explorers', href: 'lab/', blurb: 'Flux, line and multiple integrals, surfaces, row reduction, truth tables and more: type your own functions, fields and matrices and see them worked out and drawn.' },
  { title: 'CSE 2407 grade calculator', href: '/CSE2407', blurb: 'What you need on the remaining exams for each letter grade.' },
];
