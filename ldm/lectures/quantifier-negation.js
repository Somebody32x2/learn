/**
 * Lecture 6 · Negating quantified statements (ldm/PLAN.md). CSE 2400 schedule: Sep 1.
 *
 * A CI run of six tests (tiles with ✓ / ✗) carries the intuition: "not every test passed" is "some test failed".
 * The laws are then derived from ordinary De Morgan on a three-element domain (symbols move), and negations are
 * pushed inward line by line with a named law per line; every chain, verdict and distractor comes from
 * `pushNegation` / `sameOver` in `_predicate-lib.js`.
 *
 * Beats:
 *   not-all                ¬∀x P(x) on a run with one failure: true, because some test failed (∃x ¬P(x))
 *   none-exists            ¬∃x S(x) "no test was skipped" ≡ ∀x ¬S(x) "every test ran"; the two laws on a card
 *   finite-demorgan        on {a, b, c}: ∀ is a big ∧, ¬ moves in and ∧ turns into ∨ (moving symbols) = ∃x ¬P(x)
 *   try-negate-english     (try) negate "every request got a response"
 *   the-trap               "every test failed" and "some test passed" are not the negation (an all-green rerun)
 *   push-inward            ¬∀x (F → U) pushed in: De Morgan (quantifiers), conditional identity, De Morgan, double negation
 *   push-exists            ¬∃x (F ∧ (¬B ∨ ¬U)) pushed in (De Morgan twice), then read back as ∀x (F → B ∧ U)
 *   blanks-push            (blanks) fill the chain for ¬∀x (L ∨ ¬V) and read it in English
 *   english-negation       English → logic → negate → English; "some" turns into "no"
 *   sanity-check           on a server table, a statement and its negation: exactly one is true
 *   try-negation-symbolic  (try) the negation of ¬∃x ((P ∨ Q) ∧ ¬R) pushed all the way in
 *   wo-negate              (workout, generated) push a negation in; pick the result
 *   wo-english             (workout, written) translate, negate, push in, translate back
 *   cp-negation            (explain) why ¬∀ is ∃¬, and why "every test failed" is not the negation
 *   recap                  recap
 */
import { C } from '../../lectern/src/core/stage.js';
import { TT, FF, tv, atom, neg, and, or, imp, quant, forall, exists, named, envAt, witnesses, counterexamples, pushNegation, sameOver, LAW, grid, recapLine } from './_predicate-lib.js';

// ---------------------------------------------------------------- data (pure)

const expect = (ok, what) => {
  if (!ok) throw new Error(`quantifier-negation.js: data no longer matches the narration (${what})`);
};
const bits = (str) => [...str].map((c) => c === '1');
const lawsOf = (chain) => chain.map((c) => c.law);
const sameList = (xs, ys) => xs.length === ys.length && xs.every((x, i) => x === ys[i]);

// the CI run
const TESTS = ['login', 'upload', 'search', 'cart', 'export', 'logout'];
const RUN = named(TESTS, { P: bits('110111'), S: bits('000000') });
const GREEN = named(TESTS, { P: bits('111111'), S: bits('000000') });
const P = atom('P(x)', 'P');
const Sk = atom('S(x)', 'S');
const ALL_PASS = forall('x', P);
const NOT_ALL = neg(ALL_PASS);
const SOME_FAIL = exists('x', neg(P));
const ALL_FAIL = forall('x', neg(P));
const SOME_PASS = exists('x', P);
const FAILED = counterexamples(P, RUN);
expect(sameList(FAILED, [TESTS.indexOf('search')]), 'only search fails');
expect(!ALL_PASS.ev(RUN) && NOT_ALL.ev(RUN) && SOME_FAIL.ev(RUN), 'the run: not every test passed, some failed');
expect(!ALL_FAIL.ev(RUN) && SOME_PASS.ev(RUN), 'the run: "every test failed" false, "some test passed" true');
expect(!NOT_ALL.ev(GREEN) && SOME_PASS.ev(GREEN), 'the green rerun: they disagree');
const NO_SKIP = neg(exists('x', Sk));
const ALL_RAN = forall('x', neg(Sk));
expect(NO_SKIP.ev(RUN) && ALL_RAN.ev(RUN), 'no test was skipped');
expect(sameOver(NOT_ALL, SOME_FAIL, ['P']) && sameOver(neg(exists('x', P)), forall('x', neg(P)), ['P']), 'De Morgan for quantifiers');
expect(!sameOver(NOT_ALL, ALL_FAIL, ['P']) && !sameOver(NOT_ALL, SOME_PASS, ['P']), 'the trap forms are not equivalent');

// servers: F = faces the internet, U = up to date, B = has a backup
const F = atom('F(x)', 'F');
const U = atom('U(x)', 'U');
const B = atom('B(x)', 'B');
const PUSH1 = pushNegation(neg(forall('x', imp(F, U))));
expect(sameList(lawsOf(PUSH1), [null, LAW.dmq, LAW.cond, LAW.dm, LAW.dn]), 'push-inward route');
expect(PUSH1.at(-1).f.tex === exists('x', and(F, neg(U))).tex, 'push-inward result');
const PUSH2 = pushNegation(neg(exists('x', and(F, or(neg(B), neg(U))))));
expect(sameList(lawsOf(PUSH2), [null, LAW.dmq, LAW.dm, LAW.dm, LAW.dn]), 'push-exists route');
const READ2 = forall('x', imp(F, and(B, U)));
expect(sameOver(PUSH2.at(-1).f, READ2, ['F', 'B', 'U']), 'push-exists reads back as a conditional');
const PUSH2_LINES = [...PUSH2, { f: READ2, law: LAW.cond }];

const SERVERS = ['web', 'mail', 'wiki', 'build', 'print'];
const SRV = named(SERVERS, { F: bits('11000'), U: bits('10101') });
const MAIL = SERVERS.indexOf('mail');
const CLAIM = forall('x', imp(F, U));
const CLAIM_NEG = PUSH1.at(-1).f;
expect(!CLAIM.ev(SRV) && sameList(counterexamples(imp(F, U), SRV), [MAIL]), 'servers: the claim fails only at mail');
expect(CLAIM_NEG.ev(SRV) && sameList(witnesses(CLAIM_NEG.args[0], SRV), [MAIL]), 'servers: mail is the only witness');

// try-negate-english: requests, R = got a response
const Rq = atom('R(x)', 'R');
const REQ = forall('x', Rq);
const REQ_CH = { a: exists('x', neg(Rq)), b: forall('x', neg(Rq)), c: exists('x', Rq), d: neg(exists('x', neg(Rq))) };
const REQ_KEY = Object.keys(REQ_CH).filter((k) => sameOver(REQ_CH[k], neg(REQ), ['R']));
expect(sameList(REQ_KEY, ['a']) && sameOver(REQ_CH.d, REQ, ['R']), 'try-negate-english key; (d) restates the original');
const REQ_D = pushNegation(REQ_CH.d);
expect(sameList(lawsOf(REQ_D), [null, LAW.dmq, LAW.dn]) && REQ_D.at(-1).f.tex === REQ.tex, 'try-negate-english: (d) pushes back to the original');

// blanks-push: accounts, L = locked, V = verified
const L = atom('L(x)', 'L');
const V = atom('V(x)', 'V');
const BL = pushNegation(neg(forall('x', or(L, neg(V)))));
expect(sameList(lawsOf(BL), [null, LAW.dmq, LAW.dm, LAW.dn]), 'blanks-push route');
const BL_Q = BL[1].f.op === 'some' ? '\\exists' : '\\forall';
const BL_IN2 = BL[2].f.args[0];
const BL_IN3 = BL[3].f.args[0];
const BL_OP = { and: '\\land', or: '\\lor' }[BL_IN2.op];
const BL_LAST = BL_IN3.args[1].tex;
const LAW_CHIP = { [LAW.dn]: '\\text{double negation}', [LAW.cond]: '\\text{the conditional identity}', [LAW.dm]: '\\text{De Morgan}' };
const restOf = (f) => f.tex.replace(/^\\(forall|exists) /, '');
const BL_WORDS = { '\\text{unlocked and verified}': exists('x', and(neg(L), V)), '\\text{locked and unverified}': exists('x', and(L, neg(V))), '\\text{unlocked or verified}': exists('x', or(neg(L), V)) };
const BL_WORD = Object.keys(BL_WORDS).filter((k) => sameOver(BL_WORDS[k], BL.at(-1).f, ['L', 'V']));
expect(BL_WORD.length === 1, 'blanks-push: one English reading');

// english-negation: jobs, F = failed (Fj), R = retried, L = ran over an hour
const Fj = atom('F(x)', 'F');
const Rt = atom('R(x)', 'R');
const Lh = atom('L(x)', 'L');
const JOBS = forall('x', imp(Fj, Rt));
const JOBS_CH = pushNegation(neg(JOBS));
const JOBS_NEG = JOBS_CH.at(-1).f;
expect(JOBS_NEG.tex === exists('x', and(Fj, neg(Rt))).tex, 'jobs: negation');
expect(sameList(lawsOf(JOBS_CH), [null, LAW.dmq, LAW.cond, LAW.dm, LAW.dn]), 'jobs: push-inward route');
const LONG_CH = pushNegation(neg(exists('x', Lh)));
const LONG_NEG = LONG_CH.at(-1).f;
expect(LONG_CH.length === 2 && LONG_NEG.tex === forall('x', neg(Lh)).tex, 'jobs: some → no');

// try-negation-symbolic
const Pg = atom('P(x)', 'P');
const Qg = atom('Q(x)', 'Q');
const Rg = atom('R(x)', 'R');
const SYM = neg(exists('x', and(or(Pg, Qg), neg(Rg))));
const SYM_CHAIN = pushNegation(SYM);
const SYM_RIGHT = SYM_CHAIN.at(-1).f;
const SYM_CH = [
  { id: 'a', f: forall('x', or(or(neg(Pg), neg(Qg)), Rg)), why: 'The inner negation $\\neg(P(x) \\lor Q(x))$ needs De Morgan too: it becomes $\\neg P(x) \\land \\neg Q(x)$, not an “or”.' },
  { id: 'b', f: exists('x', or(and(neg(Pg), neg(Qg)), Rg)), why: 'The inside is right, but $\\neg\\exists$ must become $\\forall\\neg$: the quantifier flips.' },
  { id: 'c', f: SYM_RIGHT, why: 'Right: flip $\\exists$ to $\\forall$, De Morgan turns the outer $\\land$ into $\\lor$, $\\neg\\neg R(x)$ becomes $R(x)$, and De Morgan again on $\\neg(P(x) \\lor Q(x))$.' },
  { id: 'd', f: forall('x', and(and(neg(Pg), neg(Qg)), Rg)), why: 'Negating $A \\land \\neg R(x)$ gives $\\neg A \\lor R(x)$: the outer “and” must turn into “or”.' },
];
const SYM_KEY = SYM_CH.filter((c) => sameOver(c.f, SYM, ['P', 'Q', 'R'])).map((c) => c.id);
expect(SYM_KEY.length === 1, 'try-negation-symbolic: exactly one key');

// wo-negate (generated)
const PA = atom('P(x)', 'P');
const QA = atom('Q(x)', 'Q');
const OPS = { and, or, imp };
const lit = (a, n) => (n ? neg(a) : a);
const IDS = ['a', 'b', 'c', 'd'];
const QSYM = { all: '\\forall', some: '\\exists' };
const OP_HINT = {
  and: 'Then De Morgan: $\\neg(p \\land q) \\equiv \\neg p \\lor \\neg q$. Cancel any double negation.',
  or: 'Then De Morgan: $\\neg(p \\lor q) \\equiv \\neg p \\land \\neg q$. Cancel any double negation.',
  imp: 'Then rewrite the conditional, $p \\to q \\equiv \\neg p \\lor q$, apply De Morgan, and cancel double negations.',
};

function negItem({ q, op, n1, n2, swap }) {
  const [a, b] = swap ? [QA, PA] : [PA, QA];
  const body = OPS[op](lit(a, n1), lit(b, n2));
  const st = neg(quant(q, 'x', body));
  const chain = pushNegation(st);
  const right = chain.at(-1).f;
  const flip = q === 'all' ? 'some' : 'all';
  const cands = [
    { f: quant(flip, 'x', body), why: 'Only the quantifier flipped. The inside has to be negated as well.' },
    { f: quant(q, 'x', pushNegation(neg(body)).at(-1).f), why: `The inside is negated correctly, but the quantifier must flip: $\\neg${QSYM[q]}$ becomes $${QSYM[flip]}\\neg$.` },
    {
      f: quant(flip, 'x', OPS[op](lit(a, !n1), lit(b, !n2))),
      why: op === 'imp' ? 'Negating both sides of a conditional does not negate it: $\\neg(p \\to q) \\equiv p \\land \\neg q$.' : 'Negating each piece is right, but De Morgan also swaps $\\land$ and $\\lor$.',
    },
    { f: quant(flip, 'x', OPS[op](lit(a, n1), lit(b, !n2))), why: 'Only the second piece got negated; the negation must reach the whole inside.' },
  ];
  const seen = new Set([right.tex]);
  const wrong = cands.filter((c) => {
    if (seen.has(c.f.tex) || sameOver(c.f, right, ['P', 'Q'])) return false;
    seen.add(c.f.tex);
    return true;
  });
  return { op, st, chain, right, wrong: wrong.slice(0, 3) };
}

function negProblem(it, order) {
  const pool = [{ f: it.right, why: 'Right: flip the quantifier, then push the negation through the inside one law at a time.' }, ...it.wrong];
  const choices = order.map((k, i) => ({ id: IDS[i], label: `$${pool[k].f.tex}$`, why: pool[k].why }));
  const key = IDS[order.indexOf(0)];
  const lines = it.chain.map((c, i) => (i === 0 ? `- $${c.f.tex}$` : `- $\\equiv ${c.f.tex}$ (${c.law})`)).join('\n');
  return {
    prompt: `Push the negation all the way in, until every $\\neg$ sits directly on a predicate. Which statement is equivalent to\n\n$$${it.st.tex}$$`,
    choices,
    answer: { type: 'choice', value: key },
    hints: ['Start with the quantifier: $\\neg\\forall$ becomes $\\exists\\neg$, and $\\neg\\exists$ becomes $\\forall\\neg$.', OP_HINT[it.op]],
    solution: ['One law per line:', lines, `So the answer is $${it.right.tex}$.`],
  };
}

const WO_DATA = { q: 'some', op: 'or', n1: true, n2: false, swap: true };
const WO_IT = negItem(WO_DATA);
expect(WO_IT.wrong.length === 3, 'wo-negate: three distractors');
const WO = negProblem(WO_IT, [2, 0, 3, 1]);

function woGenerate(rand) {
  for (let tries = 0; tries < 50; tries++) {
    const it = negItem({ q: rand.pick(['all', 'some']), op: rand.pick(['and', 'or', 'imp']), n1: rand.int(0, 1) === 1, n2: rand.int(0, 1) === 1, swap: rand.int(0, 1) === 1 });
    if (it.wrong.length === 3) return negProblem(it, rand.shuffle([0, 1, 2, 3]));
  }
  return WO;
}

// wo-english: submissions, C = compiles, L = late, G = passes the grader
const Cs = atom('C(x)', 'C');
const Ls = atom('L(x)', 'L');
const Gs = atom('G(x)', 'G');
const SUB = forall('x', imp(and(Cs, neg(Ls)), Gs));
const SUB_CHAIN = pushNegation(neg(SUB));
const SUB_NEG = SUB_CHAIN.at(-1).f;
expect(sameOver(SUB_NEG, exists('x', and(and(Cs, neg(Ls)), neg(Gs))), ['C', 'L', 'G']), 'wo-english: negation');

// ---------------------------------------------------------------- scene helpers

const markTex = (b) => (b ? '\\col{green}{\\checkmark}' : '\\col{red}{\\times}');
const tileX = (k) => 120 + 144 * k;

/** The six test tiles: a rounded box, the test's name, and a ✓ / ✗ mark from `pass`. */
function testTiles(s, { y = 150, pass = RUN.val.P, marks = true, visible = true } = {}) {
  return TESTS.map((name, k) => {
    const cx = tileX(k);
    const box = s.rect(cx - 64, y - 48, 128, 96, { color: C.line, width: 2, radius: 12, visible });
    const label = s.text(name, { x: cx, y: y - 20, size: 30, visible });
    const mark = s.tex(markTex(pass[k]), { x: cx, y: y + 24, size: 34, visible: visible && marks });
    return { cx, box, label, mark, rect: { x: cx - 64, y: y - 48, w: 128, h: 96 } };
  });
}

/** A row: formula (left), English (middle), verdict stamp (right). */
function verdictRow(s, y, tex, words, value, { color = C.ink } = {}) {
  return {
    f: s.tex(tex, { x: 230, y, size: 38, color, visible: false }),
    w: s.text(words, { x: 560, y, size: 30, color: C.muted, visible: false }),
    v: s.stamp(value ? 'T' : 'F', { x: 830, y, color: value ? 'green' : 'red', size: 32 }),
  };
}
const showRow = async (s, r) => {
  await s.all(r.f.write({ duration: 800 }), r.w.fadeIn({ delay: 300 }));
  await r.v.slam();
};

/** A law chain in a proof window, one line per call of `addLine(i)`; `claimLine` writes the claim above it. */
const chainLine = (chain, i) => (i === 0 ? chain[0].f.tex : `\\equiv ${chain[i].f.tex}`);
function addLine(p, chain, i, { first = 'negate the claim', firstKind = 'assume' } = {}) {
  const last = i === chain.length - 1;
  return p.add(chainLine(chain, i), { tex: true, why: i === 0 ? first : chain[i].law, kind: i === 0 ? firstKind : last ? 'conclude' : 'step' });
}
const claimLine = (p, chain) => p.add(chain[0].f.args[0].tex, { tex: true, why: 'the claim', kind: 'assume' });

const legend = (s, str, visible = true) => s.text(str, { x: 480, y: 50, size: 30, color: C.muted, visible });

// ---------------------------------------------------------------- lecture

export default {
  id: 'quantifier-negation',
  title: 'Negating quantified statements',
  goals: [
    'Negate $\\forall$ and $\\exists$ statements with De Morgan’s laws for quantifiers',
    'Push a negation inward, one named law per step, until it sits on the predicates',
    'Use the laws to show two quantified statements are equivalent',
    'Negate English statements with “every”, “some” and “no” correctly',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'not-all',
      title: 'Not every test passed',
      scene(s) {
        const leg = legend(s, 'Domain: the six tests in a CI run   ·   $P(x)$: $x$ passed', false);
        const tiles = testTiles(s, { visible: false });
        const r1 = verdictRow(s, 255, ALL_PASS.tex, '“every test passed”', ALL_PASS.ev(RUN));
        const r2 = verdictRow(s, 330, NOT_ALL.tex, '“not every test passed”', NOT_ALL.ev(RUN));
        const r3 = verdictRow(s, 405, SOME_FAIL.tex, '“some test failed”', SOME_FAIL.ev(RUN), { color: C.green });
        const law = s.tex(`${NOT_ALL.tex} \\;\\equiv\\; ${SOME_FAIL.tex}`, { x: 480, y: 480, size: 36, color: C.blue, visible: false });
        const memo = s.text('$\\forall$: “for all”   ·   $\\exists$: “there exists”', { x: 480, y: 538, size: 28, color: C.muted, visible: false });
        return { leg, tiles, r1, r2, r3, law, memo };
      },
      steps: [
        {
          say: 'A test suite just ran. The domain is its six tests, and $P(x)${P of x} means test x passed.',
          do: async (s, o) => {
            await o.leg.fadeIn();
            await s.stagger(o.tiles.map((t) => () => s.all(t.box.fadeIn({ shift: [0, 0] }), t.label.fadeIn({ shift: [0, 0] }))), 120);
          },
        },
        {
          say: 'Five pass and one fails. So “every test passed”, $\\forall x\\, P(x)${for all x, P of x}, is false.',
          do: async (s, o) => {
            await s.stagger(o.tiles.map((t) => () => t.mark.fadeIn({ shift: [0, 6] })), 150);
            await s.all(showRow(s, o.r1), o.memo.fadeIn({ delay: 400 }));
          },
        },
        {
          say: 'Its negation, “not every test passed”, is true.',
          do: (s, o) => showRow(s, o.r2),
        },
        {
          say: 'And what makes it true is a test that failed: $\\exists x\\, \\neg P(x)${there exists an x with not P of x}.',
          do: async (s, o) => {
            await s.ring(o.tiles[FAILED[0]].rect, { color: 'red', shape: 'box', pad: 6 });
            await showRow(s, o.r3);
          },
        },
        {
          say: 'That is De Morgan’s law for quantifiers: not-for-all is the same as there-exists-not.',
          do: (s, o) => o.law.write({ duration: 1200 }),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'none-exists',
      title: 'No test was skipped',
      scene(s) {
        const leg = legend(s, 'Domain: the six tests in a CI run   ·   $S(x)$: $x$ was skipped');
        const tiles = testTiles(s);
        const ran = TESTS.map((_, k) => s.text(RUN.val.S[k] ? 'skipped' : 'ran', { x: tileX(k), y: 228, size: 30, color: C.teal, visible: false }));
        const r1 = verdictRow(s, 310, NO_SKIP.tex, '“no test was skipped”', NO_SKIP.ev(RUN));
        const r2 = verdictRow(s, 385, ALL_RAN.tex, '“every test ran”', ALL_RAN.ev(RUN), { color: C.green });
        const card = s.defCard({
          kind: 'theorem',
          title: 'De Morgan’s laws for quantifiers',
          y: 420,
          width: 820,
          tex: '\\neg \\forall x\\, P(x) \\equiv \\exists x\\, \\neg P(x) \\qquad\\quad \\neg \\exists x\\, P(x) \\equiv \\forall x\\, \\neg P(x)',
          visible: false,
        });
        return { leg, tiles, ran, r1, r2, card };
      },
      steps: [
        {
          say: 'A second predicate: $S(x)${S of x}, test x was skipped. “No test was skipped” is $\\neg \\exists x\\, S(x)${not, there exists x with S of x}: there is no skipped test.',
          do: (s, o) => showRow(s, o.r1),
        },
        {
          say: 'To check it, you walk past every test and see that it ran. That is a for-all: $\\forall x\\, \\neg S(x)${for all x, not S of x}.',
          do: async (s, o) => {
            await s.stagger(o.ran.map((t) => () => t.fadeIn({ shift: [0, -6] })), 200);
            await showRow(s, o.r2);
          },
        },
        {
          say: 'So here are both laws. Pushing a negation past a quantifier turns for-all into there-exists, and there-exists into for-all, and the negation lands on the predicate.',
          do: async (s, o) => {
            const tileMobs = o.tiles.flatMap((t) => [t.box, t.label, t.mark]);
            await s.all(...tileMobs.map((m) => m.fadeOut()), ...o.ran.map((m) => m.fadeOut()));
            await s.all(...[o.r1, o.r2].flatMap((r) => [r.f, r.w, r.v]).map((m) => m.shift(0, -190)));
            await o.card.reveal();
          },
          hold: 3000,
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'finite-demorgan',
      title: 'Why: De Morgan, stretched out',
      scene(s) {
        const dom = s.text('Domain: $\\{a, b, c\\}$', { x: 480, y: 50, size: 32, weight: 600, visible: false });
        const big = s.tex('\\forall x\\, P(x) \\;\\equiv\\; P(a) \\land P(b) \\land P(c)', { x: 480, y: 128, size: 40, visible: false });
        const label = s.tex('\\neg \\forall x\\, P(x) \\;\\equiv', { x: 375, y: 252, size: 40, anchor: [1, 0.5], visible: false });
        const from = s.symbols(['\\neg', '(', 'P(a)', '\\;\\land\\;', 'P(b)', '\\;\\land\\;', 'P(c)', ')'], { x: 660, y: 252, size: 40, visible: false });
        const to = s.symbols(['\\neg', 'P(a)', '\\;\\lor\\;', '\\neg', 'P(b)', '\\;\\lor\\;', '\\neg', 'P(c)'], { x: 660, y: 252, size: 40, visible: false });
        const dm = s.text('De Morgan:   $\\neg(p \\land q) \\equiv \\neg p \\lor \\neg q$   ·   $\\neg(p \\lor q) \\equiv \\neg p \\land \\neg q$', { x: 480, y: 186, size: 28, color: C.muted, visible: false });
        const ex = s.tex('\\equiv \\exists x\\, \\neg P(x)', { x: 660, y: 328, size: 40, color: C.green, visible: false });
        const e0 = s.tex('\\exists x\\, P(x) \\;\\equiv\\; P(a) \\lor P(b) \\lor P(c)', { x: 480, y: 404, size: 36, visible: false });
        const e1 = s.tex('\\neg \\exists x\\, P(x) \\equiv \\neg(P(a) \\lor P(b) \\lor P(c))', { x: 480, y: 461, size: 36, visible: false });
        const e2 = s.tex('\\equiv \\neg P(a) \\land \\neg P(b) \\land \\neg P(c) \\equiv \\col{green}{\\forall x\\, \\neg P(x)}', { x: 480, y: 518, size: 36, visible: false });
        return { dom, big, dm, label, from, to, ex, e0, e1, e2 };
      },
      steps: [
        {
          say: 'Why is that true? Shrink the domain to three elements, $a${a}, $b${b} and $c${c}. Then for all x, P of x is just P of a, and P of b, and P of c.',
          do: async (s, o) => {
            await o.dom.fadeIn();
            await o.big.write({ duration: 1200 });
          },
        },
        {
          say: 'Negate it, and ordinary De Morgan takes over: the “not” moves in front of each piece, and every “and” turns into “or”.',
          do: async (s, o) => {
            await s.all(o.label.fadeIn(), o.from.group.fadeIn(), o.dm.fadeIn({ delay: 200 }));
            const [ng, open, pa, op1, pb, op2, pc, close] = o.from;
            const t = o.to;
            const c1 = s.tex('\\neg', { x: ng.x, y: ng.y, size: 40, anchor: [0, 0.5] });
            const c2 = s.tex('\\neg', { x: ng.x, y: ng.y, size: 40, anchor: [0, 0.5] });
            await s.all(ng.recolor(C.yellow), c1.recolor(C.yellow), c2.recolor(C.yellow));
            await s.all(
              ng.moveTo(t[0].x, t[0].y, { duration: 900 }),
              c1.moveTo(t[3].x, t[3].y, { duration: 1000 }),
              c2.moveTo(t[6].x, t[6].y, { duration: 1100 }),
              pa.moveTo(t[1].x, t[1].y, { duration: 900 }),
              pb.moveTo(t[4].x, t[4].y, { duration: 900 }),
              pc.moveTo(t[7].x, t[7].y, { duration: 900 }),
              op1.moveTo(t[2].x, t[2].y, { duration: 900 }),
              op2.moveTo(t[5].x, t[5].y, { duration: 900 }),
              open.fadeOut({ duration: 400 }),
              close.fadeOut({ duration: 400 }),
            );
            await s.all(op1.swap('\\;\\lor\\;'), op2.swap('\\;\\lor\\;'));
            await s.all(op1.recolor(C.yellow), op2.recolor(C.yellow), ng.recolor(C.ink, { delay: 300 }), c1.recolor(C.ink, { delay: 300 }), c2.recolor(C.ink, { delay: 300 }));
          },
          hold: 2500,
        },
        {
          say: 'An “or” of failures says at least one element fails. That is exactly $\\exists x\\, \\neg P(x)${there exists x with not P of x}.',
          do: (s, o) => o.ex.write({ duration: 900 }),
        },
        {
          say: 'There-exists stretches the same way: on this domain, $\\exists x\\, P(x)${there exists x with P of x} is P of a, or P of b, or P of c.',
          do: (s, o) => o.e0.write({ duration: 1100 }),
        },
        {
          say: 'For there-exists, run the same move backwards: a negated “or” becomes an “and” of negations, which is for all x, not P of x.',
          do: async (s, o) => {
            await o.e1.write({ duration: 1100 });
            await o.e2.write({ duration: 1300 });
          },
          hold: 3000,
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-negate-english',
      kind: 'try',
      title: 'Negate it in English',
      say: 'Your turn. Find the sentence that is true exactly when the original is false.',
      prompt: 'Domain: the requests a web server received today. Which sentence is the **negation** of “Every request got a response”?',
      answer: { type: 'choice', value: REQ_KEY[0] },
      choices: [
        { id: 'a', label: 'Some request got no response.', why: 'Right: the original fails exactly when one request went unanswered, which is $\\exists x\\, \\neg R(x)$.' },
        { id: 'b', label: 'No request got a response.', why: 'That is $\\forall x\\, \\neg R(x)$, far too strong: a single unanswered request already makes the original false.' },
        { id: 'c', label: 'Some request got a response.', why: 'This flips only the quantifier. It can be true together with the original, so it is not the negation.' },
        { id: 'd', label: 'It is false that some request got no response.', why: `That is $${REQ_D.map((c) => c.f.tex).join(' \\equiv ')}$: the original sentence again, not its negation.` },
      ],
      hint: 'When exactly is “every request got a response” false?',
      solution: [
        'Write the original as $\\forall x\\, R(x)$, where $R(x)$ means request $x$ got a response.',
        'It is false exactly when at least one request got no response. In symbols, by De Morgan for quantifiers: $\\neg \\forall x\\, R(x) \\equiv \\exists x\\, \\neg R(x)$, **some request got no response**.',
        `Choice (d) only looks like a negation: ${REQ_D.map((c, i) => (i === 0 ? `$${c.f.tex}$` : `$\\equiv ${c.f.tex}$ (${c.law})`)).join(' ')}, which is the original statement.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'the-trap',
      title: 'The trap: negating only half',
      scene(s) {
        const tiles = testTiles(s, { y: 130 });
        const r1 = verdictRow(s, 255, NOT_ALL.tex, '“not every test passed”', NOT_ALL.ev(RUN), { color: C.green });
        const r2 = verdictRow(s, 335, ALL_FAIL.tex, '“every test failed”', ALL_FAIL.ev(RUN), { color: C.yellow });
        const r3 = verdictRow(s, 415, SOME_PASS.tex, '“some test passed”', SOME_PASS.ev(RUN), { color: C.yellow });
        const v1g = s.stamp(NOT_ALL.ev(GREEN) ? 'T' : 'F', { x: 830, y: 255, color: NOT_ALL.ev(GREEN) ? 'green' : 'red', size: 32 });
        const rule = s.text('A negation flips the quantifier **and** negates the inside.', { x: 480, y: 515, size: 32, color: C.blue, weight: 600, visible: false });
        return { tiles, r1, r2, r3, v1g, rule };
      },
      steps: [
        {
          say: 'Here’s the trap: the negation of “every test passed” is not “every test failed”. On this run, “not every test passed” is true, but “every test failed” is false.',
          do: async (s, o) => {
            await showRow(s, o.r1);
            await showRow(s, o.r2);
          },
        },
        {
          say: 'Flipping only the quantifier fails too. “Some test passed” is also true on this run, so it looks like a match.',
          do: (s, o) => showRow(s, o.r3),
        },
        {
          say: 'But rerun with every test green. Now “not every test passed” is false, while “some test passed” is still true. One run where they differ proves they are not equivalent.',
          do: async (s, o) => {
            await o.tiles[FAILED[0]].mark.swap(markTex(GREEN.val.P[FAILED[0]]));
            await o.r1.v.fadeOut({ duration: 300 });
            await o.v1g.slam();
            await s.all(s.ring(o.v1g, { color: 'yellow', shape: 'box', pad: 8 }), s.ring(o.r3.v, { color: 'yellow', shape: 'box', pad: 8 }));
          },
          hold: 2500,
        },
        {
          say: 'So a negation does two things at once: it flips the quantifier, and it negates what is inside. In English, avoid “all tests didn’t pass”; say “not all tests passed”, or “no test passed”, whichever you mean.',
          do: (s, o) => o.rule.fadeIn(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'push-inward',
      title: 'Pushing the negation inward',
      scene(s) {
        const leg = legend(s, '$F(x)$: $x$ faces the internet   ·   $U(x)$: $x$ is up to date', false);
        const claim = s.text('Claim: every internet-facing server is up to date.', { x: 480, y: 100, size: 30, visible: false });
        const p = s.proof({ x: 480, y: 128, width: 880, size: 30, numbered: false, whyWidth: 330, height: 360 });
        const memo = [
          s.text('conditional identity: $p \\to q \\equiv \\neg p \\lor q$', { x: 480, y: 508, size: 28, color: C.muted, visible: false }),
          s.text('De Morgan: $\\neg(p \\lor q) \\equiv \\neg p \\land \\neg q$', { x: 480, y: 546, size: 28, color: C.muted, visible: false }),
        ];
        const words = s.text('“Some internet-facing server is not up to date.”', { x: 480, y: 525, size: 32, color: C.green, weight: 600, visible: false });
        return { leg, claim, p, memo, words };
      },
      steps: [
        {
          say: 'Domain: the servers in a data center. $F(x)${F of x}: x faces the internet; $U(x)${U of x}: x is up to date. Claim: every internet-facing server is up to date. Negate it.',
          do: async (s, o) => {
            await o.leg.fadeIn();
            await s.wait(2500);
            await o.claim.fadeIn();
            await claimLine(o.p, PUSH1);
            await s.wait(1500);
            await addLine(o.p, PUSH1, 0, { firstKind: 'step' });
          },
          hold: 2500,
        },
        {
          say: 'First, De Morgan for quantifiers: not-for-all becomes there-exists-not.',
          do: async (s, o) => {
            await addLine(o.p, PUSH1, 1);
          },
        },
        {
          say: 'Inside sits a negated conditional. Rewrite the conditional as not F or U, then De Morgan turns the negated “or” into an “and”.',
          do: async (s, o) => {
            await s.all(...o.memo.map((m) => m.fadeIn()));
            await addLine(o.p, PUSH1, 2);
            await s.wait(1800);
            await addLine(o.p, PUSH1, 3);
          },
          hold: 2500,
        },
        {
          say: 'Cancel the double negation. Every “not” now sits on a predicate, and the result reads: some internet-facing server is not up to date.',
          do: async (s, o) => {
            await addLine(o.p, PUSH1, 4);
            await s.all(...o.memo.map((m) => m.fadeOut()));
            await o.words.fadeIn();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'push-exists',
      title: 'Negating a there-exists',
      scene(s) {
        const leg = s.text('$B(x)$: $x$ has a backup   ·   $F$, $U$ as before', { x: 480, y: 46, size: 30, color: C.muted, visible: false });
        const claim = s.text('Claim: some public server has no backup or is out of date.', { x: 480, y: 92, size: 30, visible: false });
        const p = s.proof({ x: 480, y: 118, width: 880, size: 30, numbered: false, whyWidth: 250, height: 452 });
        const words = s.text('“Every public server has a backup and is up to date.”', { x: 480, y: 92, size: 30, color: C.green, weight: 600, visible: false });
        return { leg, claim, p, words };
      },
      steps: [
        {
          say: 'A new predicate, $B(x)${B of x}: x has a backup. Claim: some public server, one facing the internet, has no backup or is out of date. Negate it.',
          do: async (s, o) => {
            await o.leg.fadeIn();
            await s.wait(1200);
            await o.claim.fadeIn();
            await claimLine(o.p, PUSH2_LINES);
            await s.wait(2000);
            await addLine(o.p, PUSH2_LINES, 0, { firstKind: 'step' });
          },
          hold: 2500,
        },
        {
          say: 'De Morgan for quantifiers again: not-there-exists becomes for-all-not.',
          do: async (s, o) => {
            await addLine(o.p, PUSH2_LINES, 1);
          },
        },
        {
          say: 'De Morgan on the outer “and”, then De Morgan again on the inner “or”, and the double negations cancel.',
          do: async (s, o) => {
            await addLine(o.p, PUSH2_LINES, 2);
            await s.wait(1400);
            await addLine(o.p, PUSH2_LINES, 3);
            await s.wait(1800);
            await addLine(o.p, PUSH2_LINES, 4);
          },
          hold: 3000,
        },
        {
          say: 'Now read “not F, or B and U” as a conditional, the conditional identity backwards: every public server has a backup and is up to date. That is the claim you would actually want to check.',
          do: async (s, o) => {
            await addLine(o.p, PUSH2_LINES, 5);
            await s.all(o.claim.fadeOut(), o.words.fadeIn({ delay: 200 }));
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-push',
      kind: 'blanks',
      title: 'Fill in the chain',
      say: 'Fill in the chain, one law per line, then say the result in English.',
      prompt: 'Domain: user accounts. $L(x)$: $x$ is locked; $V(x)$: $x$ is verified. Negate “every account is locked or unverified” and push the negation all the way in.',
      lines: [
        [`${BL[0].f.tex} \\equiv {}`, { id: 'q', chips: ['\\exists', '\\forall'], answer: BL_Q, hint: '$\\neg\\forall$ becomes $\\exists\\neg$.' }, `${restOf(BL[1].f)} \\quad \\text{(${LAW.dmq})}`],
        [`\\equiv ${BL_Q} x\\, (${BL_IN2.args[0].tex}`, { id: 'op', chips: ['\\land', '\\lor', '\\to'], answer: BL_OP, hint: 'De Morgan: a negated “or” becomes an “and” of negations.' }, `${BL_IN2.args[1].tex}) \\quad \\text{(${LAW.dm})}`],
        [`\\equiv ${BL_Q} x\\, (${BL_IN3.args[0].tex} ${BL_OP} {}`, { id: 'last', chips: ['V(x)', '\\neg V(x)', '\\neg\\neg\\neg V(x)'], answer: BL_LAST }, ')'],
        ['\\text{The last line used}', { id: 'law', chips: Object.values(LAW_CHIP), answer: LAW_CHIP[BL[3].law] }],
        ['\\text{In words: some account is}', { id: 'words', chips: Object.keys(BL_WORDS), answer: BL_WORD[0], hint: '$\\neg L(x)$ means unlocked.' }],
      ],
      solution: [
        `“Every account is locked or unverified” is $${BL[0].f.args[0].tex}$. Put a $\\neg$ in front of it and push it in:`,
        `$${BL[0].f.tex} \\equiv ${BL[1].f.tex}$ by De Morgan for quantifiers.`,
        `$\\equiv ${BL[2].f.tex}$ by De Morgan: the negated “or” becomes an “and” of negations.`,
        `$\\equiv ${BL[3].f.tex}$ by double negation.`,
        'In words ($\\neg L(x)$: not locked): some account is unlocked and verified.',
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'english-negation',
      title: 'Negating in plain English',
      scene(s) {
        const lab = (str, y) => s.text(str, { x: 60, y, size: 30, color: C.muted, anchor: [0, 0.5], visible: false });
        const labs = [lab('English', 75), lab('logic', 140), lab('negate, push in', 245), lab('English', 325)];
        const rows = [
          s.text('“Every failed job was retried.”', { x: 590, y: 75, size: 32, visible: false }),
          s.tex(JOBS.tex, { x: 590, y: 140, size: 36, visible: false }),
          s.tex(JOBS_NEG.tex, { x: 590, y: 245, size: 36, color: C.green, visible: false }),
          s.text('“Some job failed and was not retried.”', { x: 590, y: 325, size: 32, color: C.green, weight: 600, visible: false }),
        ];
        const memo = s.text('$F(x)$: $x$ failed   ·   $R(x)$: $x$ was retried', { x: 590, y: 190, size: 28, color: C.muted, visible: false });
        const p = s.proof({ x: 480, y: 218, width: 880, size: 30, numbered: false, whyWidth: 330, height: 310 });
        const wrong = s.text('“Every failed job was not retried.”', { x: 590, y: 390, size: 30, color: C.red, visible: false });
        const two = s.tex(`${LONG_CH[0].f.args[0].tex} \\quad\\leadsto\\quad ${LONG_CH[0].f.tex} \\equiv ${LONG_NEG.tex}`, { x: 480, y: 470, size: 36, visible: false });
        const twoW = s.text('“Some job ran over an hour.”  →  “No job ran over an hour.”', { x: 480, y: 530, size: 30, color: C.blue, visible: false });
        return { labs, rows, memo, p, wrong, two, twoW };
      },
      steps: [
        {
          say: 'Domain: last night’s batch jobs. Translate first: “every failed job was retried” is $\\forall x\\,(F(x) \\to R(x))${for all x, if F of x then R of x}.',
          do: async (s, o) => {
            await s.all(o.labs[0].fadeIn(), o.rows[0].fadeIn());
            await s.all(o.labs[1].fadeIn(), o.rows[1].write({ duration: 900 }), o.memo.fadeIn({ delay: 500 }));
          },
        },
        {
          say: 'Negate it and push the “not” inward, exactly as before: De Morgan for quantifiers, the conditional identity, De Morgan, then double negation.',
          do: async (s, o) => {
            await addLine(o.p, JOBS_CH, 0, { first: 'negate it' });
            await s.wait(1800);
            for (let i = 1; i < JOBS_CH.length; i++) {
              await addLine(o.p, JOBS_CH, i);
              await s.wait(i < JOBS_CH.length - 1 ? 300 : 0);
            }
          },
          hold: 3500,
        },
        {
          say: 'Then read it back: some job failed and was not retried. The negation of an “every” sentence is a “some” sentence, never “every failed job was not retried”.',
          do: async (s, o) => {
            await o.p.fadeOut();
            await s.all(o.labs[2].fadeIn(), o.rows[2].write({ duration: 1000 }));
            await s.all(o.labs[3].fadeIn(), o.rows[3].fadeIn());
            await o.wrong.fadeIn();
            await s.strike(o.wrong);
          },
        },
        {
          say: 'And the other way round: with $L(x)${L of x} meaning x ran over an hour, “some job ran over an hour” negates to “no job ran over an hour”, for all x, not L of x.',
          do: async (s, o) => {
            await o.two.write({ duration: 1100 });
            await o.twoW.fadeIn();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'sanity-check',
      title: 'Check: exactly one of them is true',
      scene(s) {
        const leg = legend(s, '$F(x)$: $x$ faces the internet   ·   $U(x)$: $x$ is up to date');
        const g = grid(s, {
          x: 320,
          y: 385,
          rows: SERVERS.map((n) => `\\text{${n}}`),
          cols: ['F(x)', 'U(x)', CLAIM_NEG.args[0].tex],
          cell: (i, j) => (j < 2 ? tv(SRV.val[['F', 'U'][j]][i]) : CLAIM_NEG.args[0].ev(envAt(SRV, i)) ? `\\col{green}{${TT}}` : `\\col{red}{${FF}}`),
          size: 32,
          colW: [100, 100, 230],
          headW: 120,
          rowH: 54,
          visible: 'all',
          later: [2],
        });
        const f1 = s.tex(CLAIM.tex, { x: 380, y: 100, size: 36, visible: false });
        const s1 = s.stamp(CLAIM.ev(SRV) ? 'T' : 'F', { x: 780, y: 100, color: CLAIM.ev(SRV) ? 'green' : 'red', size: 32 });
        const f2 = s.tex(CLAIM_NEG.tex, { x: 380, y: 178, size: 36, visible: false });
        const s2 = s.stamp(CLAIM_NEG.ev(SRV) ? 'T' : 'F', { x: 780, y: 178, color: CLAIM_NEG.ev(SRV) ? 'green' : 'red', size: 32 });
        const note = s.text('A statement and its negation: on any data, exactly one is true.', { x: 765, y: 385, size: 30, width: 280, color: C.teal, weight: 600, visible: false });
        return { leg, g, f1, s1, f2, s2, note };
      },
      steps: [
        {
          say: 'A quick check on real data: five servers. The claim, every internet-facing server is up to date, fails at mail, which faces the internet but is not up to date.',
          do: async (s, o) => {
            await o.f1.write({ duration: 900 });
            await o.g.hlRow(MAIL, 'red', { to: 1 });
            await o.s1.slam();
          },
        },
        {
          say: 'Its negation says some internet-facing server is not up to date. Fill that column: mail is the witness, so the negation is true.',
          do: async (s, o) => {
            await o.f2.write({ duration: 900 });
            await o.g.showCol(2);
            await o.g.fillCol(2);
            await o.g.hl(MAIL, 2, 'green');
            await o.s2.slam();
          },
          hold: 2500,
        },
        {
          say: 'That split is guaranteed: on any data, exactly one of a statement and its negation is true. If both come out true, or both false, your negation is wrong.',
          do: (s, o) => o.note.fadeIn(),
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'try-negation-symbolic',
      kind: 'try',
      title: 'All the way in',
      say: 'Push this negation all the way in. Take it one law at a time.',
      prompt: `For any predicates $P$, $Q$, $R$ on any domain, which statement is equivalent to $${SYM.tex}$, with every $\\neg$ directly on a predicate?`,
      answer: { type: 'choice', value: SYM_KEY[0] },
      choices: SYM_CH.map((c) => ({ id: c.id, label: `$${c.f.tex}$`, why: c.why })),
      hint: 'Flip the quantifier first, then use De Morgan on the “and”, cancel $\\neg\\neg R(x)$, and use De Morgan once more.',
      solution: [
        'One law per line:',
        SYM_CHAIN.map((c, i) => (i === 0 ? `- $${c.f.tex}$` : `- $\\equiv ${c.f.tex}$ (${c.law})`)).join('\n'),
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-negate',
      kind: 'workout',
      title: 'Push it in',
      say: 'Grab paper. Write the chain one law per line, then pick the statement you end with.',
      prompt: WO.prompt,
      choices: WO.choices,
      answer: WO.answer,
      hints: WO.hints,
      solution: WO.solution,
      generate: woGenerate,
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-english',
      kind: 'workout',
      title: 'English in, English out',
      say: 'Now the whole pipeline, in writing: translate, negate, push in, and translate back.',
      prompt: 'Domain: the submissions to a programming assignment. $C(x)$: $x$ compiles; $L(x)$: $x$ was late; $G(x)$: $x$ passes the grader.\n\nTranslate **“Every submission that compiles and was on time passes the grader”** into logic. Then negate it, push the negation all the way in (name the law at each step), and say the result in English.',
      answer: { type: 'proof', noun: 'translation' },
      hints: ['“Every submission that … passes” is a for-all with an arrow: the conditions go before the arrow.', '“On time” is $\\neg L(x)$. For the negation, flip the quantifier, then rewrite the conditional before using De Morgan.'],
      solution: [
        `Translation: $${SUB.tex}$.`,
        'Negate and push inward:',
        SUB_CHAIN.map((c, i) => (i === 0 ? `- $${c.f.tex}$` : `- $\\equiv ${c.f.tex}$ (${c.law})`)).join('\n'),
        'In English: **some submission compiles and was on time, but does not pass the grader.**',
      ],
      rubric: [
        `The translation is $${SUB.tex}$ (an arrow under the for-all, with “compiles and on time” before it).`,
        'The negation flips $\\forall$ to $\\exists$ by De Morgan for quantifiers.',
        'The negated conditional is handled correctly (conditional identity then De Morgan, or directly $\\neg(p \\to q) \\equiv p \\land \\neg q$), and double negations are cancelled.',
        'The final English sentence says “some submission …”, with all three conditions: compiles, on time, fails the grader.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'cp-negation',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain in your own words why the negation of “for all” is “there exists”.',
      prompt: 'Explain why the negation of a “for all” statement is a “there exists” statement. Use “every test passed” as your example, and say why “every test failed” is not its negation.',
      points: [
        '“Every test passed” is false exactly when at least one test failed, so its negation is $\\exists x\\, \\neg P(x)$.',
        'On a finite domain $\\forall$ is a big $\\land$ and $\\exists$ a big $\\lor$; ordinary De Morgan turns $\\neg(P(a) \\land P(b) \\land \\dots)$ into $\\neg P(a) \\lor \\neg P(b) \\lor \\dots$',
        '“Every test failed”, $\\forall x\\, \\neg P(x)$, is much stronger: on a run with one failure, both it and “every test passed” are false.',
        'A correct negation flips the quantifier and negates the inside; exactly one of a statement and its negation is true.',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapLine(s, '• $\\neg \\forall x\\, P(x) \\equiv \\exists x\\, \\neg P(x)$ and $\\neg \\exists x\\, P(x) \\equiv \\forall x\\, \\neg P(x)$: De Morgan, stretched over the domain.', 110),
          recapLine(s, '• Push a negation in one law at a time: quantifier, conditional identity, De Morgan, double negation.', 220),
          recapLine(s, '• The negation of “every …” is “some … not”; of “some …” it is “no …”. Exactly one of the pair is true.', 330),
          recapLine(s, 'Next: statements with two quantifiers, where order matters.', 450, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Not-for-all is there-exists-not, and not-there-exists is for-all-not: De Morgan’s laws, stretched over the whole domain.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'To negate a longer statement, push the negation in one law at a time until it sits on the predicates.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'In English, the negation of “every” is “some, not”, and the negation of “some” is “no”. And exactly one of a statement and its negation is true.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: statements with two quantifiers, where the order matters.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
