/**
 * Lecture 7 · Nested quantifiers (ldm/PLAN.md). CSE 2400 schedule: Sep 3.
 *
 * Beat design:
 * - two-variables      a two-variable predicate C(x, y) "job x can run on machine y" drawn as a grid of truth values
 * - free-bound         quantifiers bind variables; free variables; an expression is a proposition only when all are bound
 * - try-free           (try) which expression is a proposition
 * - same-quantifiers   ∀x∀y needs every cell true, ∃x∃y one cell; the order of like quantifiers doesn't matter
 * - forall-exists      ∀x∃y: every row has a true cell, a witness chosen per row
 * - exists-forall      ∃y∀x: one whole column true; false here, so the order matters (one direction only)
 * - try-order          (try, multi) mixed quantifiers over {1, 2, 3, 4}
 * - everyone-else      "someone" vs "someone else" vs "everyone else" on a grid with a true diagonal
 * - exactly-one        ∃ means at least one; "exactly one process holds the lock" as a formula, tested on two pictures
 * - blanks-else        (blanks) build "exactly one", "someone else", "everyone else"
 * - wo-grid            (workout, generate) evaluate five nested statements from a random 4 × 4 table
 * - negate-nested      ¬ walks right through the quantifiers, flipping each; negating "everyone else"
 * - try-negate         (try) negate "every request was answered by some server"
 * - cp-order           (explain) why ∀x∃y and ∃y∀x differ, in the grid picture
 * - recap              four lines
 */
import { C } from '../../lectern/src/core/stage.js';
import { tv, grid, recapLine } from './_predicate-lib.js';

// ---------------------------------------------------------------- pure helpers

const range = (n) => Array.from({ length: n }, (_, i) => i);
const forall = (n, f) => range(n).every(f);
const exists = (n, f) => range(n).some(f);
const bits = (rows) => rows.map((r) => [...r].map((c) => c === 'T'));
const letterOf = (b) => (b ? 'T' : 'F');
function expect(cond, msg) {
  if (!cond) throw new Error(`nested-quantifiers: ${msg}`);
}

/** Statements about a square or rectangular table M (rows x, columns y). */
const Q = {
  AA: (M) => forall(M.length, (x) => forall(M[0].length, (y) => M[x][y])),
  EE: (M) => exists(M.length, (x) => exists(M[0].length, (y) => M[x][y])),
  AxEy: (M) => forall(M.length, (x) => exists(M[0].length, (y) => M[x][y])),
  ExAy: (M) => exists(M.length, (x) => forall(M[0].length, (y) => M[x][y])),
  EyAx: (M) => exists(M[0].length, (y) => forall(M.length, (x) => M[x][y])),
  AyEx: (M) => forall(M[0].length, (y) => exists(M.length, (x) => M[x][y])),
  AxEyNot: (M) => forall(M.length, (x) => exists(M[0].length, (y) => !M[x][y])),
  ExAyNot: (M) => exists(M.length, (x) => forall(M[0].length, (y) => !M[x][y])),
  ExEyNot: (M) => exists(M.length, (x) => exists(M[0].length, (y) => !M[x][y])),
  AxAyNot: (M) => forall(M.length, (x) => forall(M[0].length, (y) => !M[x][y])),
  // same domain for x and y ("else" versions)
  someoneElse: (M) => forall(M.length, (x) => exists(M.length, (y) => x !== y && M[x][y])),
  everyoneElse: (M) => forall(M.length, (x) => forall(M.length, (y) => x === y || M[x][y])),
  someoneAllElse: (M) => exists(M.length, (x) => forall(M.length, (y) => y === x || M[x][y])),
  colSomeoneElse: (M) => forall(M.length, (y) => exists(M.length, (x) => x !== y && M[x][y])),
};
const exactlyOne = (L) => exists(L.length, (x) => L[x] && forall(L.length, (y) => y === x || !L[y]));

// ---------------------------------------------------------------- data: jobs and machines

const JOBS = ['build', 'test', 'lint', 'deploy'];
const MACHINES = ['m_1', 'm_2', 'm_3', 'm_4'];
const RUNS = bits(['TFTF', 'FTFF', 'TTFT', 'FFFT']);
const RUN = {
  AA: Q.AA(RUNS),
  EE: Q.EE(RUNS),
  AxEy: Q.AxEy(RUNS),
  EyAx: Q.EyAx(RUNS),
  ExAy: Q.ExAy(RUNS),
  firstF: (() => {
    for (const i of range(4)) for (const j of range(4)) if (!RUNS[i][j]) return [i, j];
    return null;
  })(),
  firstT: (() => {
    for (const i of range(4)) for (const j of range(4)) if (RUNS[i][j]) return [i, j];
    return null;
  })(),
  rowWitness: RUNS.map((r) => r.indexOf(true)),
  colCounter: range(4).map((y) => RUNS.findIndex((r) => !r[y])),
};
expect(JOBS.length * MACHINES.length === 16, 'the narration counts sixteen pairs');
expect(RUNS[1][1], 'C(test, m_2) should be true');
expect(!RUN.AA && RUN.EE && RUN.AxEy && !RUN.EyAx && !RUN.ExAy, 'the job grid should make ∀∃ true and ∃∀ false');

const jobGrid = (s, visible = true) =>
  grid(s, {
    x: 330,
    y: 330,
    rows: JOBS.map((j) => `\\text{${j}}`),
    cols: MACHINES,
    cell: (i, j) => tv(RUNS[i][j]),
    corner: 'x \\backslash y',
    size: 32,
    colW: 100,
    headW: 150,
    rowH: 60,
    visible,
    cellsVisible: visible,
  });
const stampFor = (s, b, x, y, size = 36) => s.stamp(letterOf(b), { x, y, color: b ? 'green' : 'red', size, rotate: -4 });

// ---------------------------------------------------------------- data: users who can read each other's files

const USERS = ['Ana', 'Ben', 'Cal', 'Dev'];
const READ = bits(['TTFF', 'FTFF', 'TTTT', 'FFTT']);
const RD = {
  trivial: Q.AxEy(READ),
  someoneElse: Q.someoneElse(READ),
  everyoneElse: Q.everyoneElse(READ),
  someoneAllElse: Q.someoneAllElse(READ),
  lonely: READ.findIndex((r, x) => !r.some((b, y) => b && y !== x)),
  allElse: READ.findIndex((r, x) => r.every((b, y) => b || y === x)),
  firstOffF: (() => {
    for (const i of range(4)) for (const j of range(4)) if (i !== j && !READ[i][j]) return [i, j];
    return null;
  })(),
};
expect(READ.every((r, i) => r[i]), 'everyone reads their own files');
expect(RD.trivial && !RD.someoneElse && !RD.everyoneElse && RD.someoneAllElse, 'read grid truth values');
expect(USERS[RD.lonely] === 'Ben' && USERS[RD.allElse] === 'Cal', 'Ben reads only his own files, Cal reads everyone’s');

// ---------------------------------------------------------------- data: the lock

const LOCK_ONE = [false, true, false, false];
const LOCK_TWO = [false, true, false, true];
expect(LOCK_ONE.some(Boolean) && LOCK_TWO.some(Boolean), '∃x H(x) is true in both pictures');
expect(exactlyOne(LOCK_ONE) && !exactlyOne(LOCK_TWO), 'exactly one: true for one holder, false for two');
const pTex = (i) => `p_${i + 1}`;
const LOCK_IDLE = range(4).filter((i) => !LOCK_TWO[i]);
const LOCK_PAIR = range(4).filter((i) => LOCK_TWO[i]);
const LOCK_W = LOCK_ONE.indexOf(true);
const LOCK_REST = range(4).filter((i) => i !== LOCK_W);
expect(LOCK_PAIR.length === 2 && LOCK_REST.every((i) => !LOCK_ONE[i]), 'two holders in the second picture, one in the first');
/** The case-by-case check of "exactly one" on each picture, one choice of x at a time. */
const LOCK_CASE_IDLE = `x = ${LOCK_IDLE.map(pTex).join('\\text{ or }')}:\\ \\ H(x) = ${tv(false)}`;
const LOCK_CASE_PAIR = LOCK_PAIR.map((x) => {
  const y = LOCK_PAIR.find((z) => z !== x);
  return `x = ${pTex(x)}:\\ \\neg H(${pTex(y)}) = ${tv(!LOCK_TWO[y])}`;
}).join('\\qquad ');
const LOCK_CASE_ONE = `x = ${pTex(LOCK_W)}:\\ H(${pTex(LOCK_W)}) = ${tv(LOCK_ONE[LOCK_W])},\\ \\ H(y) = ${tv(false)} \\text{ for } y = ${LOCK_REST.map(pTex).join(', ')}`;

// ---------------------------------------------------------------- try-order: domain {1, 2, 3, 4}

const D4 = [1, 2, 3, 4];
const ORDER = {
  a: D4.every((x) => D4.some((y) => x + y === 5)),
  b: D4.some((y) => D4.every((x) => x + y === 5)),
  c: D4.some((x) => D4.every((y) => x <= y)),
  d: D4.every((x) => D4.some((y) => x < y)),
};
const ORDER_TRUE = Object.keys(ORDER).filter((k) => ORDER[k]);
expect(ORDER_TRUE.join() === 'a,c', 'try-order whys assume a and c are the true ones');
expect(D4.every((x) => D4.includes(5 - x)), 'y = 5 - x stays in the domain');
const D_LO = Math.min(...D4);
const D_HI = Math.max(...D4);
const ORDER_SOL = [
  `**(a) true.** For each $x$ take $y = 5 - x$, which is again in the domain: ${D4.map((x) => `$${x} + ${5 - x} = 5$`).join(', ')}.`,
  `**(b) false.** Here $y$ is chosen first and must work for every $x$. Check each $y$:\n${D4.map((y) => {
    const x = D4.find((v) => v + y !== 5);
    return `- $y = ${y}$: $x = ${x}$ gives $${x} + ${y} = ${x + y} \\ne 5$.`;
  }).join('\n')}\n\nNo single $y$ works.`,
  `**(c) true.** Witness $x = ${D_LO}$: ${D4.map((y) => `$${D_LO} \\le ${y}$`).join(', ')}.`,
  `**(d) false.** Counterexample $x = ${D_HI}$: $${D_HI} < y$ is false for every $y$ in the domain (${D4.map((y) => `$${D_HI} < ${y}$`).join(', ')} are all false).`,
];
expect(D4.every((x) => x >= D_LO) && D4.every((y) => !(D_HI < y)), 'try-order witness and counterexample');

// ---------------------------------------------------------------- try-negate: checked against every small table

const allTables = (r, c) =>
  range(2 ** (r * c)).map((k) => range(r).map((i) => range(c).map((j) => ((k >> (i * c + j)) & 1) === 1)));
const SMALL = [...allTables(2, 2), ...allTables(2, 3), ...allTables(3, 2)];
const NEG_CHOICES = {
  a: Q.ExAyNot,
  b: Q.AxEyNot,
  c: Q.ExEyNot,
  d: Q.AxAyNot,
};
const NEG_RIGHT = Object.keys(NEG_CHOICES).filter((k) => SMALL.every((M) => NEG_CHOICES[k](M) === !Q.AxEy(M)));
expect(NEG_RIGHT.length === 1 && NEG_RIGHT[0] === 'a', 'exactly one negation choice is right');

// ---------------------------------------------------------------- wo-grid: five statements from a table

const WO_NAMES = ['Eve', 'Fay', 'Gus', 'Hal'];
const nm = (i) => WO_NAMES[i];
const WO_STMTS = [
  { id: 'a', tex: '\\forall x\\, \\exists y\\, B(x, y)', ev: Q.AxEy },
  { id: 'b', tex: '\\exists y\\, \\forall x\\, B(x, y)', ev: Q.EyAx },
  { id: 'c', tex: '\\forall x\\, \\exists y\\, (x \\ne y \\land B(x, y))', ev: Q.someoneElse },
  { id: 'd', tex: '\\exists x\\, \\forall y\\, (y \\ne x \\to B(x, y))', ev: Q.someoneAllElse },
  { id: 'e', tex: '\\forall y\\, \\exists x\\, (x \\ne y \\land B(x, y))', ev: Q.colSomeoneElse },
];
const WO_BASE = bits(['TFFT', 'FTFF', 'TFFT', 'TTTF']);

const woMatTex = (M) =>
  `$$\\begin{array}{c|cccc} B(x, y) & ${WO_NAMES.map((n) => `\\text{${n}}`).join(' & ')} \\\\ \\hline ${M.map(
    (r, i) => `\\text{${nm(i)}} & ${r.map(tv).join(' & ')}`,
  ).join(' \\\\ ')} \\end{array}$$`;

/** One solution line per statement, computed from the table. */
function woExplain(M) {
  const n = M.length;
  const rowT = (x, off) => range(n).find((y) => M[x][y] && (!off || y !== x));
  const colT = (y, off) => range(n).find((x) => M[x][y] && (!off || x !== y));
  const out = [];
  // a
  {
    const bad = range(n).find((x) => rowT(x, false) === undefined);
    out.push(
      bad === undefined
        ? `**(a) true.** Every row has a T: ${range(n).map((x) => `${nm(x)} → ${nm(rowT(x, false))}`).join(', ')}.`
        : `**(a) false.** ${nm(bad)}’s row has no T at all.`,
    );
  }
  // b
  {
    const good = range(n).find((y) => range(n).every((x) => M[x][y]));
    out.push(
      good !== undefined
        ? `**(b) true.** ${nm(good)}’s column is all T: everyone sent ${nm(good)} a pull request.`
        : `**(b) false.** No column is all T: ${range(n).map((y) => `${nm(range(n).find((x) => !M[x][y]))} did not send one to ${nm(y)}`).join('; ')}.`,
    );
  }
  // c
  {
    const bad = range(n).find((x) => rowT(x, true) === undefined);
    out.push(
      bad === undefined
        ? `**(c) true.** Every row has a T off the diagonal: ${range(n).map((x) => `${nm(x)} → ${nm(rowT(x, true))}`).join(', ')}.`
        : `**(c) false.** ${nm(bad)}’s row has no T off the diagonal (a pull request to your own repository doesn’t count).`,
    );
  }
  // d
  {
    const good = range(n).find((x) => range(n).every((y) => y === x || M[x][y]));
    out.push(
      good !== undefined
        ? `**(d) true.** ${nm(good)}’s row is T everywhere off the diagonal: ${nm(good)} sent a pull request to every other user.`
        : `**(d) false.** Every row has an F off the diagonal: ${range(n).map((x) => `${nm(x)} → ${nm(range(n).find((y) => y !== x && !M[x][y]))}`).join(', ')}.`,
    );
  }
  // e
  {
    const bad = range(n).find((y) => colT(y, true) === undefined);
    out.push(
      bad === undefined
        ? `**(e) true.** Every column has a T off the diagonal: ${range(n).map((y) => `${nm(colT(y, true))} → ${nm(y)}`).join(', ')}.`
        : `**(e) false.** ${nm(bad)}’s column has no T off the diagonal: nobody else sent ${nm(bad)} a pull request.`,
    );
  }
  return out;
}

function woItem(M) {
  const value = WO_STMTS.filter((st) => st.ev(M)).map((st) => st.id);
  return {
    prompt:
      'Domain: the users Eve, Fay, Gus and Hal. $B(x, y)$: $x$ has sent a pull request to $y$’s repository. Rows are $x$, columns are $y$.\n\n' +
      woMatTex(M) +
      '\n\nSelect every statement that is true for this table.',
    answer: { type: 'multi', value },
    solution: [
      'Read each statement left to right: $\\forall x\\, \\exists y$ asks for a T in every row, $\\exists y\\, \\forall x$ for a column of T’s, and $x \\ne y$ means the diagonal is ignored.',
      ...woExplain(M),
    ],
  };
}
const woOk = (M) => {
  const vals = WO_STMTS.map((st) => st.ev(M));
  const count = vals.filter(Boolean).length;
  return count >= 2 && count <= 3 && vals[0] !== vals[2];
};
expect(woOk(WO_BASE), 'the base table should be a good problem');

// ---------------------------------------------------------------- lecture

export default {
  id: 'nested-quantifiers',
  title: 'Nested quantifiers',
  goals: [
    'Tell free from bound variables and decide when an expression is a proposition',
    'Evaluate statements with two quantifiers from a table of a two-variable predicate',
    'Explain why the order of $\\forall$ and $\\exists$ matters',
    'Write “someone else”, “everyone else” and “exactly one” in symbols',
    'Negate statements with nested quantifiers',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'two-variables',
      title: 'Predicates with two variables',
      scene(s) {
        const pred = s.text('$C(x, y)$: job $x$ can run on machine $y$', { x: 480, y: 80, size: 34, visible: false });
        const g = jobGrid(s, false);
        const n1 = s.tex(`C(\\text{test}, m_2) = ${tv(RUNS[1][1])}`, { x: 762, y: 270, size: 32, color: C.green, visible: false });
        const n2 = s.tex('C(x, m_2)', { x: 762, y: 370, size: 32, color: C.blue, visible: false });
        const n2b = s.text('a predicate in $x$', { x: 762, y: 420, size: 30, color: C.blue, visible: false });
        return { pred, g, n1, n2, n2b };
      },
      steps: [
        {
          say: 'Some statements need two variables. Let $C(x, y)${C of x, y} mean that job $x${x} can run on machine $y${y}.',
          do: (s, o) => o.pred.write({ duration: 1100 }),
        },
        {
          say: 'Four jobs and four machines make sixteen pairs, and each pair gets its own truth value. So a two-variable predicate is a grid: one row per $x${x}, one column per $y${y}.',
          do: async (s, o) => {
            await o.g.fadeIn();
            await o.g.revealAll(60);
          },
          hold: 3000,
        },
        {
          say: 'Plug in both variables and you get a proposition. $C(\\text{test}, m_2)${C of test, m two} is true: the test job runs on machine two.',
          do: async (s, o) => {
            await o.g.hl(1, 1, 'green');
            await o.n1.fadeIn();
          },
        },
        {
          say: 'Plug in only one, say $y = m_2${y equals m two}, and $C(x, m_2)${C of x, m two} is still a predicate: one column of the grid, true for some jobs and false for others.',
          do: async (s, o) => {
            await o.g.hlCol(1, 'blue');
            await s.all(o.n2.fadeIn(), o.n2b.fadeIn({ delay: 200 }));
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'free-bound',
      title: 'Free and bound variables',
      scene(s) {
        const card = s.defCard({
          y: 108,
          width: 860,
          title: false,
          body: 'A quantifier **binds** its variable inside its scope; a variable no quantifier binds is **free**. Only an expression with no free variables is a proposition.',
          visible: false,
        });
        const f = (tex, y) => s.tex(tex, { x: 230, y, size: 36, visible: false });
        const l = (str, y, color = C.ink) => s.text(str, { x: 440, y, size: 30, anchor: [0, 0.5], color, visible: false });
        return {
          card,
          r1: f('\\forall \\part{b1}{x}\\, C(\\part{b2}{x}, \\part{f1}{y})', 240),
          l1: l('$y$ is free: not a proposition', 240),
          r2: f('\\exists \\part{b1}{y}\\, C(\\part{f1}{x}, \\part{b2}{y})', 325),
          l2: l('$x$ is free: a predicate in $x$', 325),
          r3: f('\\forall \\part{b1}{x}\\, \\exists \\part{b2}{y}\\, C(\\part{b3}{x}, \\part{b4}{y})', 410),
          l3: l('nothing free: a proposition', 410, C.green),
          r4: f('\\forall x\\, P(x) \\land Q(\\part{f1}{x})', 505),
          l4: l('fix: $\\forall x\\,(P(x) \\land Q(x))$', 505),
        };
      },
      steps: [
        {
          say: 'A quantifier binds its variable, but only inside its scope. A variable that no quantifier binds is free, and an expression with a free variable is not a proposition yet.',
          do: (s, o) => o.card.reveal(),
          hold: 3500,
        },
        {
          say: '$\\forall x\\, C(x, y)${for all x, C of x, y} binds $x${x}, but nothing binds $y${y}. Its truth value depends on which machine $y${y} is, so it is not a proposition.',
          do: async (s, o) => {
            await o.r1.write();
            await s.all(o.r1.color('b1', C.blue), o.r1.color('b2', C.blue), o.r1.color('f1', C.yellow));
            await s.all(s.ring([o.r1, 'f1'], { color: 'yellow' }), o.l1.fadeIn({ shift: [-10, 0] }));
          },
        },
        {
          say: 'Swap the roles: $\\exists y\\, C(x, y)${there exists y, C of x, y} says job $x${x} runs somewhere. Now $x${x} is free, so this is a predicate about jobs.',
          do: async (s, o) => {
            await o.r2.write();
            await s.all(o.r2.color('b1', C.blue), o.r2.color('b2', C.blue), o.r2.color('f1', C.yellow));
            await s.all(s.ring([o.r2, 'f1'], { color: 'yellow' }), o.l2.fadeIn({ shift: [-10, 0] }));
          },
        },
        {
          say: 'Put a quantifier in front for each variable, $\\forall x\\, \\exists y\\, C(x, y)${for all x, there exists y, C of x, y}, and every variable is bound. That is a proposition, true or false.',
          do: async (s, o) => {
            await o.r3.write();
            await s.all(['b1', 'b2', 'b3', 'b4'].map((p) => o.r3.color(p, C.blue)));
            await o.l3.fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'Watch the scope. Quantifiers bind tighter than “and”, so in $\\forall x\\, P(x) \\land Q(x)${for all x P of x, and Q of x} the last $x${x} is free. Parentheses stretch the scope.',
          do: async (s, o) => {
            await o.r4.write();
            await o.r4.color('f1', C.yellow);
            await s.all(s.ring([o.r4, 'f1'], { color: 'yellow' }), o.l4.fadeIn({ shift: [-10, 0] }));
          },
          hold: 2500,
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'try-free',
      kind: 'try',
      title: 'Is it a proposition?',
      say: 'Look for a variable that no quantifier reaches.',
      prompt: 'Domain: all integers. Which expression is a proposition?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: '$\\exists y\\,(x + y = 0)$', why: 'Nothing binds $x$, so this is a predicate in $x$, not a proposition.' },
        { id: 'b', label: '$\\forall x\\, \\exists y\\,(x + y = 0)$', why: 'Both variables are bound, so it has a truth value (it happens to be true: take $y = -x$).' },
        { id: 'c', label: '$\\forall x\\,(x \\cdot y = 0)$', why: '$y$ is free: the truth value depends on $y$.' },
        { id: 'd', label: '$\\exists x\\,(x > 0) \\land x < 5$', why: 'The scope of $\\exists x$ ends at the parenthesis, so the $x$ in $x < 5$ is free.' },
      ],
      hint: 'For each variable, find the quantifier that binds it, and check that the variable sits inside that quantifier’s scope.',
      solution: [
        'An expression is a proposition when every variable is bound: it sits inside the scope of a quantifier on that variable. Check each choice:',
        '- $\\exists y\\,(x + y = 0)$: $y$ is bound, $x$ is free. A predicate in $x$.\n- $\\forall x\\, \\exists y\\,(x + y = 0)$: $x$ and $y$ are both bound, so it is a proposition. (It is true: for each $x$ take $y = -x$, and $x + (-x) = 0$.)\n- $\\forall x\\,(x \\cdot y = 0)$: $x$ is bound, $y$ is free. A predicate in $y$.\n- $\\exists x\\,(x > 0) \\land x < 5$: the scope of $\\exists x$ ends at its closing parenthesis, so the $x$ in $x < 5$ is free.',
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'same-quantifiers',
      title: 'Two of the same kind',
      scene(s) {
        const g = jobGrid(s, true);
        const aa = s.tex('\\forall x\\, \\forall y\\, C(x, y)', { x: 762, y: 165, size: 34, visible: false });
        const [fi, fj] = RUN.firstF;
        const aaWhy = s.tex(`C(\\text{${JOBS[fi]}}, ${MACHINES[fj]}) = ${tv(RUNS[fi][fj])}`, { x: 762, y: 220, size: 30, color: C.red, visible: false });
        const aaSt = stampFor(s, RUN.AA, 762, 280);
        const ee = s.tex('\\exists x\\, \\exists y\\, C(x, y)', { x: 762, y: 360, size: 34, visible: false });
        const [ti, tj] = RUN.firstT;
        const eeWhy = s.tex(`C(\\text{${JOBS[ti]}}, ${MACHINES[tj]}) = ${tv(RUNS[ti][tj])}`, { x: 762, y: 415, size: 30, color: C.green, visible: false });
        const eeSt = stampFor(s, RUN.EE, 762, 475);
        const swap = s.tex('\\forall x\\, \\forall y \\equiv \\forall y\\, \\forall x \\qquad \\exists x\\, \\exists y \\equiv \\exists y\\, \\exists x', {
          x: 480,
          y: 538,
          size: 34,
          color: C.blue,
          visible: false,
        });
        return { g, aa, aaWhy, aaSt, ee, eeWhy, eeSt, swap };
      },
      steps: [
        {
          say: '$\\forall x\\, \\forall y\\, C(x, y)${for all x, for all y, C of x, y} says every job runs on every machine. Every cell must be true, so one false cell is enough to kill it.',
          do: async (s, o) => {
            await o.aa.write();
            await s.all(o.g.hl(RUN.firstF[0], RUN.firstF[1], 'red'), o.aaWhy.fadeIn());
            await o.aaSt.slam();
          },
        },
        {
          say: '$\\exists x\\, \\exists y\\, C(x, y)${there exists x, there exists y, C of x, y} says some job runs on some machine. One true cell anywhere makes it true.',
          do: async (s, o) => {
            await o.ee.write();
            await s.all(o.g.hl(RUN.firstT[0], RUN.firstT[1], 'green'), o.eeWhy.fadeIn());
            await o.eeSt.slam();
          },
        },
        {
          say: 'When both quantifiers are the same kind, you are scanning the whole grid either way, so their order makes no difference.',
          do: (s, o) => o.swap.fadeIn(),
        },
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'forall-exists',
      title: 'For every x, some y',
      scene(s) {
        const g = jobGrid(s, true);
        const f = s.tex('\\forall x\\, \\exists y\\, C(x, y)', { x: 762, y: 110, size: 36, visible: false });
        const marks = range(4).map((i) => g.mark(i, `y = ${MACHINES[RUN.rowWitness[i]]}`, C.green));
        const st = stampFor(s, RUN.AxEy, 850, 330, 40);
        const eng = s.text('Every job runs on some machine, not necessarily the same one.', { x: 480, y: 540, size: 30, visible: false });
        return { g, f, marks, st, eng };
      },
      steps: [
        {
          say: 'Mixed quantifiers are read left to right. $\\forall x\\, \\exists y\\, C(x, y)${for all x, there exists y, C of x, y}: whatever job you name, I then find a machine for it.',
          do: (s, o) => o.f.write(),
        },
        {
          say: 'In the grid, that means every row has a true cell somewhere. Build has one, test has one, lint and deploy too.',
          do: (s, o) =>
            s.stagger(
              range(4).map((i) => () => s.all(o.g.hl(i, RUN.rowWitness[i], 'green'), o.marks[i].fadeIn({ shift: [-8, 0] }))),
              600,
            ),
          hold: 2500,
        },
        {
          say: 'So the statement is true. Notice that the machine depends on the job: I may pick a different $y${y} for every $x${x}.',
          do: async (s, o) => {
            await o.st.slam();
            await o.eng.fadeIn();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'exists-forall',
      title: 'Some y for every x',
      scene(s) {
        const g = jobGrid(s, true);
        const f = s.tex('\\exists y\\, \\forall x\\, C(x, y)', { x: 762, y: 110, size: 36, visible: false });
        const st = stampFor(s, RUN.EyAx, 800, 420, 40);
        const counters = range(4).map((j) => {
          const i = RUN.colCounter[j];
          return s.tex(`C(\\text{${JOBS[i]}}, ${MACHINES[j]}) = ${tv(RUNS[i][j])}`, { x: 630, y: 185 + 45 * j, size: 30, color: C.red, anchor: [0, 0.5], visible: false });
        });
        const cmp = s.tex(`\\forall x\\, \\exists y\\, C = ${tv(RUN.AxEy)} \\qquad \\exists y\\, \\forall x\\, C = ${tv(RUN.EyAx)}`, {
          x: 480,
          y: 530,
          size: 34,
          visible: false,
        });
        const one = s.tex('\\big(\\exists y\\, \\forall x\\, C(x, y)\\big) \\to \\big(\\forall x\\, \\exists y\\, C(x, y)\\big)', { x: 480, y: 530, size: 34, color: C.blue, visible: false });
        return { g, f, st, cmp, one, counters };
      },
      steps: [
        {
          say: 'Swap the order: $\\exists y\\, \\forall x\\, C(x, y)${there exists y, for all x, C of x, y}. Now the machine is chosen first, and that one machine must run every job.',
          do: (s, o) => o.f.write(),
        },
        {
          say: 'In the grid, that is one whole column of true cells. Check each column: every one has a false cell.',
          do: (s, o) => s.stagger(range(4).map((j) => () => s.all(o.g.hl(RUN.colCounter[j], j, 'red'), o.counters[j].fadeIn({ shift: [-8, 0] }))), 550),
          hold: 2500,
        },
        {
          say: 'So this one is false, while the first order was true. Same quantifiers, same predicate, different order, different meaning.',
          do: async (s, o) => {
            await o.st.slam();
            await o.cmp.fadeIn();
          },
        },
        {
          say: 'One direction does hold: if a single column is all true, then every row has a true cell in that column. The converse fails, as this grid shows.',
          do: async (s, o) => {
            await o.cmp.fadeOut();
            await o.one.fadeIn();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'try-order',
      kind: 'try',
      title: 'Which order is true?',
      say: 'Small domain, so you can check every case. Pick all the true ones.',
      prompt: 'Domain: $\\{1, 2, 3, 4\\}$ for both variables. Select every true statement.',
      answer: { type: 'multi', value: ORDER_TRUE },
      choices: [
        { id: 'a', label: '$\\forall x\\, \\exists y\\,(x + y = 5)$', why: 'True: for each $x$, take $y = 5 - x$, which is again in the domain.' },
        { id: 'b', label: '$\\exists y\\, \\forall x\\,(x + y = 5)$', why: 'False: one $y$ would have to work for every $x$, but $1 + y$ and $2 + y$ can’t both be $5$.' },
        { id: 'c', label: '$\\exists x\\, \\forall y\\,(x \\le y)$', why: 'True: $x = 1$ is at most every element.' },
        { id: 'd', label: '$\\forall x\\, \\exists y\\,(x < y)$', why: 'False: for $x = 4$ there is no larger $y$ in the domain.' },
      ],
      hint: '$\\forall x\\, \\exists y$ lets $y$ depend on $x$; $\\exists y\\, \\forall x$ needs one $y$ that works for all $x$.',
      solution: [
        ...ORDER_SOL,
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'everyone-else',
      title: 'Someone else, everyone else',
      scene(s) {
        const g = grid(s, {
          x: 290,
          y: 230,
          rows: USERS.map((u) => `\\text{${u}}`),
          cols: USERS.map((u) => `\\text{${u}}`),
          cell: (i, j) => tv(READ[i][j]),
          corner: 'x \\backslash y',
          size: 30,
          colW: 90,
          headW: 130,
          rowH: 54,
          visible: false,
        });
        const pred = s.text('$A(x, y)$: user $x$ can read user $y$’s files', { x: 735, y: 140, size: 30, width: 330, visible: false });
        const eng = [
          '“Everyone can read someone’s files.”',
          '“Everyone can read someone else’s files.”',
          '“Everyone can read everyone else’s files.”',
          '“Someone can read everyone else’s files.”',
        ].map((t) => s.text(t, { x: 480, y: 425, size: 30, visible: false }));
        const frm = [
          '\\forall x\\, \\exists y\\, A(x, y)',
          '\\forall x\\, \\exists y\\, (x \\ne y \\land A(x, y))',
          '\\forall x\\, \\forall y\\, (x \\ne y \\to A(x, y))',
          '\\exists x\\, \\forall y\\, (y \\ne x \\to A(x, y))',
        ].map((t) => s.tex(t, { x: 480, y: 495, size: 36, visible: false }));
        const vals = [RD.trivial, RD.someoneElse, RD.everyoneElse, RD.someoneAllElse];
        const stamps = vals.map((b) => stampFor(s, b, 735, 262, 40));
        const [ai, aj] = RD.firstOffF;
        const name = (i) => `\\text{${USERS[i]}}`;
        const why = [
          ['$y = x$ in every row', C.green],
          [`$A(${name(RD.lonely)}, y) = ${tv(false)}$ for $y \\ne ${name(RD.lonely)}$`, C.red],
          [`$A(${name(ai)}, ${name(aj)}) = ${tv(READ[ai][aj])}$`, C.red],
          [`witness: $x = ${name(RD.allElse)}$`, C.green],
        ].map(([t, color]) => s.text(t, { x: 735, y: 350, size: 30, width: 340, color, visible: false }));
        return { g, pred, eng, frm, stamps, why };
      },
      steps: [
        {
          say: 'Now both variables range over the same users. $A(x, y)${A of x, y} means user $x${x} can read user $y${y}’s files, and everyone can read their own, so the diagonal is all true.',
          do: async (s, o) => {
            await s.all(o.g.fadeIn(), o.pred.fadeIn());
            await o.g.revealAll(40);
            await s.stagger(range(4).map((i) => () => o.g.hl(i, i, 'yellow')), 200);
          },
          hold: 3000,
        },
        {
          say: '“Everyone can read someone’s files” is $\\forall x\\, \\exists y\\, A(x, y)${for all x, there exists y, A of x, y}. True, but cheaply: each row has the diagonal. Ben can read only his own files.',
          do: async (s, o) => {
            await s.all(o.eng[0].fadeIn(), o.frm[0].write());
            await s.all(o.stamps[0].slam(), o.why[0].fadeIn());
          },
        },
        {
          say: 'For “someone else”, add $x \\ne y${x not equal to y} with an “and”. Ben’s row has no true cell off the diagonal, so now the statement is false.',
          do: async (s, o) => {
            await s.all(o.eng[0].fadeOut(), o.frm[0].fadeOut(), o.stamps[0].fadeOut(), o.why[0].fadeOut());
            await s.all(o.eng[1].fadeIn(), o.frm[1].write());
            await s.stagger(range(4).filter((j) => j !== RD.lonely).map((j) => () => o.g.hl(RD.lonely, j, 'red')), 200);
            await s.all(o.stamps[1].slam(), o.why[1].fadeIn());
          },
        },
        {
          say: '“Everyone else” uses an implication: if $x \\ne y${x is not y}, then $A(x, y)${A of x, y}. The diagonal no longer matters; every other cell must be true, and here it is false.',
          do: async (s, o) => {
            await s.all(o.eng[1].fadeOut(), o.frm[1].fadeOut(), o.stamps[1].fadeOut(), o.why[1].fadeOut(), o.g.clear());
            await s.all(o.eng[2].fadeIn(), o.frm[2].write());
            await o.g.hl(RD.firstOffF[0], RD.firstOffF[1], 'red');
            await s.all(o.stamps[2].slam(), o.why[2].fadeIn());
          },
        },
        {
          say: 'Put $\\exists x${there exists x} in front instead and you get “someone can read everyone else’s files”. Cal’s row is true off the diagonal, so this one is true.',
          do: async (s, o) => {
            await s.all(o.eng[2].fadeOut(), o.frm[2].fadeOut(), o.stamps[2].fadeOut(), o.why[2].fadeOut(), o.g.clear());
            await s.all(o.eng[3].fadeIn(), o.frm[3].write());
            await o.g.hlRow(RD.allElse, 'green');
            await s.all(o.stamps[3].slam(), o.why[3].fadeIn());
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'exactly-one',
      title: 'Exactly one',
      scene(s) {
        const ids = ['p1', 'p2', 'p3', 'p4'];
        const g = s.graph({
          x: 480,
          y: 140,
          nodes: Object.fromEntries(ids.map((id, i) => [id, [-270 + 180 * i, 0]])),
          labels: Object.fromEntries(ids.map((id, i) => [id, `p_${i + 1}`])),
          nodeR: 34,
          size: 32,
          visible: false,
        });
        const ex = s.tex(`\\exists x\\, H(x) = ${tv(LOCK_ONE.some(Boolean))}`, { x: 480, y: 250, size: 34, visible: false });
        const least = s.text('“there exists” = at least one', { x: 480, y: 300, size: 30, color: C.yellow, visible: false });
        const f = s.tex('\\exists x\\, \\big(\\part{a}{H(x)} \\land \\part{b}{\\forall y\\, (y \\ne x \\to \\neg H(y))}\\big)', { x: 480, y: 370, size: 40, visible: false });
        const st2 = stampFor(s, exactlyOne(LOCK_TWO), 480, 520, 38);
        const st1 = stampFor(s, exactlyOne(LOCK_ONE), 480, 520, 38);
        const cIdle = s.tex(LOCK_CASE_IDLE, { x: 480, y: 250, size: 30, color: C.red, visible: false });
        const cPair = s.tex(LOCK_CASE_PAIR, { x: 480, y: 300, size: 30, color: C.red, visible: false });
        const cOne = s.tex(LOCK_CASE_ONE, { x: 480, y: 250, size: 30, color: C.green, visible: false });
        return { ids, g, ex, least, f, st2, st1, cIdle, cPair, cOne };
      },
      steps: [
        {
          say: '$H(x)${H of x} means process $x${x} holds the lock. With $p_2${p two} holding it, $\\exists x\\, H(x)${there exists x, H of x} is true.',
          do: async (s, o) => {
            await o.g.build({ gap: 150 });
            await o.g.highlightNodes(['p2'], 'green');
            await o.ex.fadeIn();
          },
        },
        {
          say: 'Now $p_4${p four} grabs it too. $\\exists x\\, H(x)${there exists x, H of x} is still true, because “there exists” means at least one. For a lock, that is exactly the bug we need to rule out.',
          do: async (s, o) => {
            await o.g.highlightNodes(['p4'], 'green');
            await s.all(o.ex.indicate(), o.least.fadeIn());
          },
        },
        {
          say: 'Exactly one says two things about a single $x${x}: $x${x} holds the lock, and every $y${y} other than $x${x} does not.',
          do: async (s, o) => {
            await o.least.fadeOut();
            await o.f.write({ duration: 1300 });
            const a = o.f.partBox('a');
            const b = o.f.partBox('b');
            o.ba = s.brace(a.x, a.y + a.h + 6, a.x + a.w, a.y + a.h + 6, { side: 'below', label: '\\text{holds it}', size: 30, color: C.blue, visible: false });
            o.bb = s.brace(b.x, b.y + b.h + 6, b.x + b.w, b.y + b.h + 6, { side: 'below', label: '\\text{no one else does}', size: 30, color: C.orange, visible: false });
            await s.all(o.f.color('a', C.blue), o.f.color('b', C.orange), o.ba.draw(), o.bb.draw({ delay: 300 }));
          },
          hold: 3000,
        },
        {
          say: 'Test it on the two-holder picture, one choice of $x${x} at a time. $p_1${p one} and $p_3${p three} fail the first part: they don’t hold the lock.',
          do: async (s, o) => {
            await o.ex.fadeOut();
            await o.cIdle.fadeIn();
          },
        },
        {
          say: 'Pick $x = p_2${x equals p two}, and $y = p_4${y equals p four} breaks the second part; pick $p_4${p four}, and $p_2${p two} breaks it. No choice works, so it is false, as it should be.',
          do: async (s, o) => {
            await o.g.highlightNodes(['p4'], 'red');
            await s.wait(500);
            await s.all(o.g.highlightNodes(['p4'], 'green'), o.g.highlightNodes(['p2'], 'red'), o.cPair.fadeIn());
            await o.st2.slam();
          },
        },
        {
          say: 'Release the second claim and the same formula is true, with $x = p_2${x equals p two} as the witness.',
          do: async (s, o) => {
            await o.g.clear();
            await s.all(o.g.highlightNodes(['p2'], 'green'), o.st2.fadeOut(), o.cIdle.fadeOut(), o.cPair.fadeOut());
            await o.cOne.fadeIn();
            await o.st1.slam();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'blanks-else',
      kind: 'blanks',
      title: 'Build the formulas',
      say: 'Fill in the missing pieces. Decide between “and” and “if, then” by asking which quantifier is in front.',
      prompt:
        '$L(x)$: server $x$ is the leader. $A(x, y)$: user $x$ can read user $y$’s files. Complete the formulas for (1) “exactly one server is the leader”, (2) “everyone can read someone else’s files”, (3) “everyone can read everyone else’s files”.',
      lines: [
        [
          '(1)\\quad \\exists x\\,\\big(L(x) \\land \\forall y\\,(',
          { id: 'ne', chips: ['y \\ne x', 'y = x', 'L(y)'], answer: 'y \\ne x', hint: 'The second part is about every server other than $x$.' },
          '{} \\to {}',
          { id: 'nl', chips: ['\\neg L(y)', 'L(y)', '\\neg L(x)'], answer: '\\neg L(y)', hint: 'Every other server is not the leader.' },
          ')\\big)',
        ],
        [
          '(2)\\quad \\forall x\\, \\exists y\\,(x \\ne y',
          { id: 'and', chips: ['\\land', '\\to', '\\lor'], answer: '\\land', hint: 'Under $\\exists$, the extra condition joins with “and”: the $y$ must be different and readable.' },
          'A(x, y))',
        ],
        [
          '(3)\\quad \\forall x\\, \\forall y\\,(x \\ne y',
          { id: 'imp', chips: ['\\to', '\\land', '\\lor'], answer: '\\to', hint: 'Under $\\forall$, the condition restricts which pairs count: “if different, then readable”.' },
          'A(x, y))',
        ],
      ],
      solution: [
        'Exactly one: $\\exists x\\,\\big(L(x) \\land \\forall y\\,(y \\ne x \\to \\neg L(y))\\big)$. Some server $x$ leads, and every server $y$ other than $x$ does not.',
        'Someone else: $\\forall x\\, \\exists y\\,(x \\ne y \\land A(x, y))$. With $\\to$ instead, the choice $y = x$ would pass for free: $x \\ne x$ is $\\mathrm{F}$, and $\\mathrm{F} \\to A(x, x)$ is $\\mathrm{T}$.',
        'Everyone else: $\\forall x\\, \\forall y\\,(x \\ne y \\to A(x, y))$. With $\\land$ instead, the pair $y = x$ would fail every time: $x \\ne x$ is $\\mathrm{F}$, so $\\mathrm{F} \\land A(x, x)$ is $\\mathrm{F}$, and the whole statement is false.',
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-grid',
      kind: 'workout',
      title: 'Read the table',
      say: 'Here is a table of a two-variable predicate. Decide which of the five statements are true; each one is a row or column question.',
      ...woItem(WO_BASE),
      choices: WO_STMTS.map((st) => ({ id: st.id, label: `(${st.id}) $${st.tex}$` })),
      hints: [
        '$\\forall x\\, \\exists y$: does every row have a T? $\\exists y\\, \\forall x$: is some column all T?',
        'Wherever you see $x \\ne y$, ignore the diagonal cells.',
      ],
      generate(rand) {
        for (let k = 0; k < 400; k++) {
          const M = range(4).map(() => range(4).map(() => rand() < 0.5));
          if (woOk(M)) return woItem(M);
        }
        return woItem(WO_BASE);
      },
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'negate-nested',
      title: 'Negating nested quantifiers',
      scene(s) {
        const size = 48;
        const row = (list) => s.symbols(list, { x: 480, y: 110, size, visible: false });
        const from = row(['\\neg', '\\forall x\\,', '\\exists y\\,', 'C(x, y)']);
        const mid = row(['\\exists x\\,', '\\neg', '\\exists y\\,', 'C(x, y)']);
        const end = row(['\\exists x\\,', '\\forall y\\,', '\\neg', 'C(x, y)']);
        const rule = s.tex('\\neg \\forall x\\, P(x) \\equiv \\exists x\\, \\neg P(x) \\qquad \\neg \\exists x\\, P(x) \\equiv \\forall x\\, \\neg P(x)', { x: 480, y: 178, size: 28, color: C.muted, visible: false });
        const e1 = s.text('“Not every job can run somewhere.”', { x: 480, y: 226, size: 30, visible: false });
        const e2 = s.text('“Some job can run on no machine.”', { x: 480, y: 270, size: 30, color: C.green, visible: false });
        const L = (tex, y) => s.tex(tex, { x: 70, y, size: 34, anchor: [0, 0.5], visible: false });
        const R = (str, y) => s.text(str, { x: 600, y, size: 30, anchor: [0, 0.5], color: C.muted, visible: false });
        return {
          from,
          mid,
          end,
          e1,
          e2,
          rule,
          l1: L('\\neg\\, \\forall x\\, \\forall y\\, (x \\ne y \\to A(x, y))', 326),
          l2: L('\\equiv \\exists x\\, \\neg \\forall y\\, (x \\ne y \\to A(x, y))', 386),
          r2: R('De Morgan for $\\forall x$', 386),
          l2b: L('\\equiv \\exists x\\, \\exists y\\, \\neg(x \\ne y \\to A(x, y))', 446),
          r2b: R('De Morgan for $\\forall y$', 446),
          l3: L('\\equiv \\exists x\\, \\exists y\\, (x \\ne y \\land \\neg A(x, y))', 506),
          r3: R('$\\neg(p \\to q) \\equiv p \\land \\neg q$', 506),
        };
      },
      steps: [
        {
          say: 'To negate $\\forall x\\, \\exists y\\, C(x, y)${for all x, there exists y, C of x, y}, push the “not” inward one quantifier at a time. Passing $\\forall x${for all x} turns it into $\\exists x${there exists x}.',
          do: async (s, o) => {
            await s.all(...o.from.map((m, i) => m.fadeIn({ delay: i * 80 })), o.rule.fadeIn({ delay: 400 }));
            const [n, q1, q2, body] = o.from;
            await n.recolor(C.yellow);
            await s.all(
              n.moveTo(o.mid[1].x, o.mid[1].y, { duration: 900 }),
              q1.moveTo(o.mid[0].x, o.mid[0].y, { duration: 900 }),
              q2.moveTo(o.mid[2].x, o.mid[2].y, { duration: 900 }),
              body.moveTo(o.mid[3].x, o.mid[3].y, { duration: 900 }),
            );
            await q1.swap('\\exists x\\,');
            await q1.recolor(C.yellow);
          },
          hold: 2500,
        },
        {
          say: 'Passing $\\exists y${there exists y} turns it into $\\forall y${for all y}, and the “not” lands on the predicate: $\\exists x\\, \\forall y\\, \\neg C(x, y)${there exists x, for all y, not C of x, y}.',
          do: async (s, o) => {
            const [n, q1, q2, body] = o.from;
            await q1.recolor(C.ink);
            await s.all(
              n.moveTo(o.end[2].x, o.end[2].y, { duration: 900 }),
              q2.moveTo(o.end[1].x, o.end[1].y, { duration: 900 }),
              body.moveTo(o.end[3].x, o.end[3].y, { duration: 900 }),
            );
            await q2.swap('\\forall y\\,');
            await q2.recolor(C.yellow);
          },
        },
        {
          say: 'In words: “not every job can run somewhere” becomes “some job can run on no machine”. In the grid, a row with no true cell at all.',
          do: async (s, o) => {
            await o.e1.fadeIn();
            await o.e2.fadeIn();
          },
        },
        {
          say: 'The same moves negate “everyone can read everyone else’s files”. The “not” passes both universal quantifiers, and each becomes “there exists”.',
          do: async (s, o) => {
            await o.l1.write();
            await s.all(o.l2.write(), o.r2.fadeIn({ delay: 300 }));
            await s.all(o.l2b.write(), o.r2b.fadeIn({ delay: 300 }));
          },
          hold: 3000,
        },
        {
          say: 'Then the negation of an implication is “the hypothesis and not the conclusion”: some user cannot read some other user’s files.',
          do: async (s, o) => {
            await s.all(o.l3.write(), o.r3.fadeIn({ delay: 300 }));
            o.u = s.underline(o.l3, { color: C.green, visible: false });
            await o.u.draw({ duration: 500 });
          },
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'try-negate',
      kind: 'try',
      title: 'Negate it',
      say: 'Flip each quantifier as the negation passes it, then negate the predicate.',
      prompt: 'Domain: requests $x$ and servers $y$. $S(x, y)$: server $y$ answered request $x$. Which is the negation of $\\forall x\\, \\exists y\\, S(x, y)$, “every request was answered by some server”?',
      answer: { type: 'choice', value: NEG_RIGHT[0] },
      choices: [
        { id: 'a', label: '$\\exists x\\, \\forall y\\, \\neg S(x, y)$', why: 'Both quantifiers flip and the predicate is negated: some request was answered by no server.' },
        { id: 'b', label: '$\\forall x\\, \\exists y\\, \\neg S(x, y)$', why: 'Only the predicate was negated. This says every request was ignored by some server, which can hold while every request is answered.' },
        { id: 'c', label: '$\\exists x\\, \\exists y\\, \\neg S(x, y)$', why: 'The $\\exists y$ must flip to $\\forall y$ when the negation passes it.' },
        { id: 'd', label: '$\\forall x\\, \\forall y\\, \\neg S(x, y)$', why: 'The $\\forall x$ must flip to $\\exists x$. This says no request was answered at all, which is far stronger.' },
      ],
      hint: '$\\neg \\forall x\\, \\varphi \\equiv \\exists x\\, \\neg \\varphi$ and $\\neg \\exists y\\, \\psi \\equiv \\forall y\\, \\neg \\psi$.',
      solution: [
        '$$\\begin{aligned} \\neg \\forall x\\, \\exists y\\, S(x, y) &\\equiv \\exists x\\, \\neg \\exists y\\, S(x, y) && \\text{De Morgan for } \\forall x \\\\ &\\equiv \\exists x\\, \\forall y\\, \\neg S(x, y) && \\text{De Morgan for } \\exists y \\end{aligned}$$',
        'In words: some request was answered by no server. In a table with requests as rows, that is a row with no T.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'cp-order',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain in your own words why the order of the quantifiers matters.',
      prompt:
        'Using the grid picture of a predicate $C(x, y)$ (rows $x$, columns $y$), explain why $\\forall x\\, \\exists y\\, C(x, y)$ and $\\exists y\\, \\forall x\\, C(x, y)$ can have different truth values. Which one implies the other?',
      points: [
        '$\\forall x\\, \\exists y\\, C(x, y)$ is true when every row has at least one T; the $y$ may be different for each $x$.',
        '$\\exists y\\, \\forall x\\, C(x, y)$ is true when one single column is all T; the same $y$ must work for every $x$.',
        'A grid where every row has a T but no column is full makes the first true and the second false.',
        'A full column gives every row a T, so $\\exists y\\, \\forall x$ implies $\\forall x\\, \\exists y$, but not the other way.',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        return {
          items: [
            recapLine(s, '• A proposition needs every variable bound; a free variable leaves a predicate.', 110),
            recapLine(s, '• Read quantifiers left to right: $\\forall x\\, \\exists y$ = a T in every row; $\\exists y\\, \\forall x$ = a full column.', 210),
            recapLine(s, '• “Else” adds $x \\ne y$: with $\\land$ under $\\exists$, with $\\to$ under $\\forall$. Exactly one = some $x$, and no other.', 320),
            recapLine(s, '• Negate by walking $\\neg$ to the right, flipping every quantifier it passes.', 430),
          ],
        };
      },
      steps: [
        {
          say: 'A statement is a proposition only when every variable is bound; a free variable leaves a predicate.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Quantifiers are read left to right. For every $x${x} some $y${y} is a true cell in every row; some $y${y} for every $x${x} is one full column, and that is a stronger claim.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: '“Someone else” and “everyone else” add $x \\ne y${x not equal to y}, joined by “and” under “there exists” and by “if, then” under “for all”. Exactly one means some $x${x}, and nobody else.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'And to negate, walk the “not” to the right, flipping each quantifier it passes. Next, we put statements like these together into arguments.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
