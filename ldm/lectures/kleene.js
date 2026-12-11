/**
 * Lecture 48 · Kleene’s theorem (ldm/PLAN.md). CSE 2400 schedule: Dec 3.
 *
 * Beat design:
 *   statement     the theorem: regular ⇔ DFA ⇔ NFA; the map of translations, today's arrow regex → NFA; so the
 *                 language {0^n 1^n} that no DFA accepts (dfa-limits) is not regular
 *   base          structural induction: machines for ∅, λ and a single symbol
 *   link          link s to t: copy t's outgoing arrows onto s, inherit finality (an empty move, simulated)
 *   try-link      which moves and finality does p get when linked to r (computed)
 *   concat        AB on a·b: link M_A's finals to s_B, finals of M_B, erase the unreachable s_B
 *   shortcut      the trap: s_A copying s_B's moves unconditionally accepts b (struck out); a*b, where it is right
 *   union         A ∪ B: a fresh start linked to both; merging the starts of a* and b accepts ab
 *   try-merge     which string exposes the merged starts of (ab)* and b (computed)
 *   star          A+ links the finals back to s_A; A* adds a fresh final start (λ ∪ A+), drawn for A = ab
 *   example       (ab)* ∪ ab built in full: 5 states (10 before erasing) against a 2-state hand-built machine
 *   wo-build      build an NFA for a random expression with the construction (generate; rubric)
 *   converse      reading (a ∪ ba)*b off a two-state machine; the converse direction informally
 *   explain-link  explain the AB condition, the fresh start in A ∪ B, and why link avoids empty moves
 *   recap         the theorem, the five recipes, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';
import { edges, acceptingPath } from '../model/automata.js';
import { tex as reTex, lang, parse } from '../model/regex.js';
import {
  AB, BASE, LINK_DEMO, LINK_TRY, CONCAT, SHORTCUT, A_STAR_B, UNION_DEMO, MERGE_TRY, STAR, EXAMPLE, CONVERSE,
  WORKOUT_SHAPES, construction, addedEdges,
} from '../model/kleene.js';

// ---------------------------------------------------------------- names, TeX and speech (pure)

const DIGITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
/** State name as TeX: q9 → q_{9}. */
const qt = (q) => q.replace(/^([a-z])(\d+)$/, '$1_{$2}');
/** State name as speech: q9 → "q nine". */
const spk = (q) => q.replace(/^([a-z])(\d+)$/, (_, l, d) => `${l} ${[...d].map((c) => DIGITS[+c]).join(' ')}`);
/** Spoken math for a `say`: $tex${words}. */
const m = (tex, words) => `$${tex}\${${words}}`;
const mq = (q) => m(qt(q), spk(q));
const texSet = (xs) => (xs.length ? `\\{${xs.map(qt).join(', ')}\\}` : '\\varnothing');
const labelsOf = (M) => Object.fromEntries(M.states.map((q) => [q, qt(q)]));
const word = (x) => (x === '' ? '\\lambda' : `\\mathtt{${x}}`);
const strs = (xs) => xs.map(word).join(',\\ ');

// ---------------------------------------------------------------- facts the narration states

// link demo
const LD = LINK_DEMO;
/** Linking s to t, set by set: s's own moves ∪ t's moves (copied, green). */
const linkRow = (x) => `f(s, ${x}) &= ${texSet(LD.before.delta.s[x])} \\cup \\col{green}{${texSet(LD.before.delta.t[x])}}`;
const LINK_CALC = `\\begin{aligned} ${linkRow('a')} = ${texSet(LD.after.delta.s.a)} \\\\ ${linkRow('b')} \\\\ &= ${texSet(LD.after.delta.s.b)} \\end{aligned}`;
// link quiz
const LTA = LINK_TRY.after;
const LT_A = texSet(LTA.delta.p.a);
const LT_B = texSet(LTA.delta.p.b);
const LT_OWN = texSet(LINK_TRY.before.delta.p.a);
const LT_R_A = texSet(LINK_TRY.before.delta.r.a);
// concat a·b
const [c0, c1] = CONCAT.A.states;
const [c2, c3] = CONCAT.B.states;
const CAT_LANG = lang(parse('ab'), AB, 4);
// shortcut
const [[sw0, sw1]] = SHORTCUT.edge;
const [as0, as1] = A_STAR_B.A.states;
const [as2, as3] = A_STAR_B.B.states;
// union
const UD = UNION_DEMO;
const [uh] = UD.A.states;
const [up0, up1] = UD.B.states;
const un = UD.M.start;
// star
const [st0, st1, st3] = STAR.A.states;
const st4 = STAR.M.start;
// example
const EX = EXAMPLE;
const [ex4, ex1, ex3] = EX.star.states;
const [ex5, ex6, ex8] = EX.word.states;
const ex9 = EX.M.start;
const EX_ADDED = addedEdges({ states: [], alphabet: AB, delta: {} }, EX.raw).filter(([s]) => s === ex9);
const EX_DROPPED = EX.raw.states.filter((q) => !EX.M.states.includes(q));
// merge quiz
const MT = MERGE_TRY;
const MT_IDS = ['c', 'a', 'b', 'd'];
const MT_CHOICES = MT.choices.map((c, i) => ({ ...c, id: MT_IDS[i] })).sort((p, q) => p.id.localeCompare(q.id));
const MT_PATH = acceptingPath(MT.merged, MT.witness).map((q, i) => (i ? `\\xrightarrow{${MT.witness[i - 1]}} ${qt(q)}` : qt(q))).join(' ');
const MT_ANSWER = MT_CHOICES.find((c) => c.merged && !c.inL).id;

// ---------------------------------------------------------------- workout: build an NFA for an expression

const arrowsTex = (M) => {
  const es = edges(M);
  return es.length ? es.map(([s, t, l]) => `${qt(s)} \\xrightarrow{${l}} ${qt(t)}`).join(',\\ ') : '\\text{no arrows}';
};
const RULE = {
  sym: 'a symbol: two states',
  lambda: 'one final state',
  empty: 'one state, not final',
  cat: 'link every final state of the left machine to the start of the right one',
  union: 'a fresh start linked to both starts',
  plus: 'link every final state back to the start',
  star: 'link the final states back to the start, then add a fresh final start that copies the old start’s moves',
};
function nfaTable(M) {
  const row = (q) => `${q === M.start ? '\\to ' : ''}${M.finals.includes(q) ? '{*}' : ''}${qt(q)} & ${M.alphabet.map((a) => texSet(M.delta[q][a])).join(' & ')}`;
  return `\\begin{array}{c|${'c'.repeat(M.alphabet.length)}} & ${M.alphabet.join(' & ')} \\\\ \\hline ${M.states.map(row).join(' \\\\ ')} \\end{array}`;
}
function buildItem(text) {
  const c = construction(text);
  const { M, record, ast } = c;
  const short = lang(ast, AB, 3);
  return {
    prompt: `Use this lecture’s construction to build an NFA for $E = ${reTex(ast)}$ over $\\Sigma = \\{a, b\\}$. Start from the machines for single symbols, combine them from the inside out with the rules for concatenation, $\\cup$, $^{*}$ and $^{+}$ (no empty moves: use links), and erase each state that no arrow reaches. Draw the finished machine: its start state, its final states and every arrow.`,
    answer: { type: 'proof', noun: 'construction' },
    hints: [
      'Each symbol is a two-state machine. Work outward through the expression, one operator at a time.',
      `After erasing unreachable states, the finished machine has ${M.states.length} states and ${M.finals.length} final ${M.finals.length === 1 ? 'state' : 'states'}.`,
    ],
    solution: [
      `Name the states in the order they are created. The steps, innermost first:\n${record.map((r) => `- $M_{${reTex(r.ast)}}$ (${RULE[r.ast.t]}): $${arrowsTex(r.M)}$; start $${qt(r.M.start)}$, final $${texSet(r.M.finals)}$.`).join('\n')}`,
      `The finished machine ($\\to$ marks the start, $*$ the final states):$$${nfaTable(M)}$$`,
      `Check: of the strings of length at most 3 it accepts exactly $${strs(short)}$, which are the strings of length at most 3 in $L(E)$. Without erasing, the construction would have made ${c.fullSize} states.`,
    ],
    rubric: [
      'Every symbol starts as a two-state machine: a start state with one arrow to a final state.',
      'Concatenation links each final state of the left machine to the start of the right machine; the left start copies moves only if it is final.',
      'Union adds a fresh start that copies both starts’ moves; star adds a fresh start that is final.',
      'No arrow reads the empty string: every shortcut is a copied arrow.',
      'The finished machine is checked on a few short strings, in and out of $L(E)$.',
    ],
  };
}
const WO_FIXED = '(a ∪ bb)*';
const fill = (shape, [p, q, r]) => shape.replace('P', p).replace('Q', q).replace('R', r);

// ---------------------------------------------------------------- scene helpers

const R = 30;
const fa = (s, M, nodes, { x = 480, y = 300, start = true, accept, opts = {}, visible = false, labels } = {}) =>
  s.graph({
    x, y, nodes, labels: labels ?? labelsOf(M), directed: true, nodeR: R, size: 30, edgeSize: 30,
    edges: edges(M).map(([a, b, l]) => [a, b, l, { ...(a === b ? { loop: 'up' } : {}), ...(opts[`${a}>${b}`] ?? {}) }]),
    start: start ? M.start : null, accept: accept ?? M.finals, visible,
  });
/** A start arrow drawn by hand (it can move when a fresh start state appears). */
const startArrow = (s, x, y) => s.arrow(x - R - 62, y, x - R - 3, y, { width: 3, color: C.ink, visible: false });
const moveStart = (a, x, y) => a.setEnds(x - R - 62, y, x - R - 3, y, { duration: 700 });
const tx = (s, t, x, y, o = {}) => s.tex(t, { x, y, size: 34, visible: false, ...o });
const line = (s, str, y, o = {}) => s.text(str, { x: 480, y, size: 30, width: 860, visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 30, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const appear = (mob) => mob.fadeIn({ shift: [0, 0] });

// ---------------------------------------------------------------- lecture

export default {
  id: 'kleene',
  title: 'Kleene’s theorem',
  goals: [
    'State Kleene’s theorem: a language is regular exactly when a DFA, or equivalently an NFA, recognizes it',
    'Build an NFA for any regular expression by structural induction, gluing machines with links instead of empty moves',
    'Apply the rules for $AB$, $A \\cup B$, $A^{+}$ and $A^{*}$ correctly, including when the start of $M_A$ copies moves and why the union needs a fresh start',
    'Read a regular expression off a small automaton, and compare a constructed machine with a hand-built one',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'statement',
      title: 'Two descriptions, one class of languages',
      scene(s) {
        const card = s.defCard({
          y: 115, width: 860, kind: 'theorem', title: 'Kleene’s theorem',
          body: 'A language is regular (some regular expression describes it) if and only if some DFA recognizes it, or equivalently, some NFA.',
          visible: false,
        });
        const box = (x, label) => [s.rect(x - 100, 360, 200, 72, { radius: 14, width: 3, visible: false }), s.text(label, { x, y: 396, size: 32, visible: false })];
        const boxes = [box(160, 'expression'), box(480, 'NFA'), box(800, 'DFA')];
        const toN = s.arrow(265, 382, 375, 382, { width: 3, color: C.green, visible: false });
        const toE = s.arrow(375, 412, 265, 412, { width: 3, color: C.blue, visible: false });
        const toD = s.arrow(585, 382, 695, 382, { width: 3, visible: false });
        const toN2 = s.arrow(695, 412, 585, 412, { width: 3, visible: false });
        const lToN = s.text('build it (today)', { x: 320, y: 318, size: 30, color: C.green, visible: false });
        const lToE = s.text('read it off', { x: 320, y: 478, size: 30, color: C.blue, visible: false });
        const lToD = s.text('subset construction', { x: 660, y: 318, size: 30, color: C.muted, visible: false });
        const lToN2 = s.text('a DFA is an NFA', { x: 660, y: 478, size: 30, color: C.muted, visible: false });
        const nota = line(s, 'On paper you may also see ε for λ, and $A \\mid B$ for $A \\cup B$.', 545, { color: C.muted });
        const nonreg = line(s, 'No DFA accepts $\\{0^n 1^n : n \\ge 0\\}$, so it is not regular.', 545);
        return { card, boxes, toN, toE, toD, toN2, lToN, lToE, lToD, lToN2, nota, nonreg };
      },
      steps: [
        {
          say: 'We have two ways to describe a language: a regular expression that generates it, and a machine that recognizes it. Kleene’s theorem says they describe exactly the same languages.',
          do: (s, o) => o.card.reveal(),
          hold: 3000,
        },
        {
          say: 'Half of the map is already done. The subset construction turns an NFA into a DFA, and every DFA already is an NFA.',
          do: async (s, o) => {
            await s.all(...o.boxes.flat().map(appear));
            await s.all(o.toD.draw(), o.toN2.draw(), appear(o.lToD), appear(o.lToN2));
          },
          hold: 2500,
        },
        {
          say: 'Today we build an NFA from any regular expression, step by step. The way back, from a machine to an expression, we will do by eye on small machines.',
          do: async (s, o) => {
            await s.all(o.toN.draw(), appear(o.lToN));
            await s.all(o.toE.draw(), appear(o.lToE));
          },
        },
        {
          say: 'One note on notation: we write lambda for the empty string and a cup for union, but the epsilon symbol and a vertical bar mean the same things.',
          do: (s, o) => appear(o.nota),
        },
        {
          say: `Now the two halves of this unit meet. Earlier we proved that no DFA accepts ${m('\\{0^n 1^n : n \\ge 0\\}', 'zero to the n, one to the n')}. Regular means some DFA accepts it, so this language is not regular: no regular expression describes it.`,
          do: async (s, o) => {
            await o.nota.fadeOut();
            await appear(o.nonreg);
          },
          hold: 2500,
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'base',
      title: 'Start with the smallest expressions',
      scene(s) {
        const intro = line(s, 'Every regular expression is $\\varnothing$, $\\lambda$, a single symbol, or $A \\cup B$, $AB$, $A^{*}$ built from smaller ones.', 75);
        const plan = line(s, 'So we need a machine for each base case, and a recipe for each operation.', 160, { color: C.blue });
        const pos1 = { q0: [0, 0] };
        const g0 = fa(s, BASE.empty, pos1, { x: 190, y: 320 });
        const g1 = fa(s, BASE.lambda, pos1, { x: 420, y: 320 });
        const g2 = fa(s, BASE.sym, { q0: [-90, 0], q1: [90, 0] }, { x: 720, y: 320 });
        const caps = [tx(s, 'L = \\varnothing', 190, 410), tx(s, 'L = \\{\\lambda\\}', 420, 410), tx(s, 'L = \\{a\\}', 720, 410)];
        const glue = line(s, 'The recipes glue machines together with no empty moves, using one trick.', 520, { color: C.muted });
        return { intro, plan, g0, g1, g2, caps, glue };
      },
      steps: [
        {
          say: 'Regular expressions are built recursively, so we build their machines the same way: structural induction. A machine for each base case, and for each operation, a way to combine the machines of the parts.',
          do: async (s, o) => {
            await appear(o.intro);
            await appear(o.plan);
          },
          hold: 2500,
        },
        {
          say: `For ${m('\\varnothing', 'the empty set')}: one start state that is not final, so nothing is accepted. For ${m('\\lambda', 'lambda')}: one start state that is final and has no arrows, so only the empty string is accepted.`,
          do: async (s, o) => {
            await o.g0.build();
            await appear(o.caps[0]);
            await o.g1.build();
            await appear(o.caps[1]);
          },
          hold: 2500,
        },
        {
          say: `For a single symbol ${m('a', 'a')}: a start state with one arrow labelled ${m('a', 'a')} into a final state. Missing arrows go to hell, so every other string is rejected.`,
          do: async (s, o) => {
            await o.g2.build({ gap: 200 });
            await appear(o.caps[2]);
            await appear(o.glue);
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'link',
      title: 'The one trick: linking a state to another',
      scene(s) {
        const card = s.defCard({
          y: 100, width: 860, title: 'Link $s$ to $t$',
          body: 'Copy every arrow leaving $t$ onto $s$. If $t$ is final, so is $s$.',
          visible: false,
        });
        const g = fa(s, LD.before, { s: [-190, 20], t: [0, -70], u: [170, 40], v: [0, 130] }, { x: 330, y: 400 });
        const fnote = s.text('$f(q, x)$: the set of states $q$ can move to on $x$', { x: 50, y: 200, size: 28, anchor: [0, 0.5], color: C.muted, visible: false });
        const calc = tx(s, LINK_CALC, 735, 300, { size: 30 });
        const msg = s.text('Now $s$ acts as if it were already at $t$.', { x: 735, y: 505, size: 30, width: 320, color: C.green, visible: false });
        return { card, g, fnote, calc, msg };
      },
      steps: [
        {
          say: `To glue machines we need one operation. Linking a state ${m('s', 's')} to a state ${m('t', 't')} copies every arrow leaving ${m('t', 't')} onto ${m('s', 's')}, and makes ${m('s', 's')} final if ${m('t', 't')} is.`,
          do: (s, o) => o.card.reveal(),
          hold: 3000,
        },
        {
          say: `Here ${m('t', 't')} is final, loops on ${m('a', 'a')}, and moves to ${m('u', 'u')} on ${m('b', 'b')}. The state ${m('s', 's')} only has a ${m('b', 'b')} arrow to ${m('v', 'v')}.`,
          do: (s, o) => o.g.build({ gap: 150 }),
        },
        {
          say: `Link ${m('s', 's')} to ${m('t', 't')}. It gains an ${m('a', 'a')} arrow to ${m('t', 't')} and a ${m('b', 'b')} arrow to ${m('u', 'u')}, keeps its own arrow to ${m('v', 'v')}, and becomes final.`,
          do: async (s, o) => {
            await s.all(appear(o.fnote), o.calc.write());
            await s.all(...LD.added.map(([a, b, l]) => o.g.addEdge(a, b, { label: l, color: 'green' })));
            await o.g.setAccept('s', true);
          },
          hold: 3000,
        },
        {
          say: `Now the machine at ${m('s', 's')} can behave as if it had already jumped to ${m('t', 't')}, without reading a symbol. That is an empty move, simulated by copying arrows.`,
          do: (s, o) => appear(o.msg),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-link',
      kind: 'try',
      title: 'Your turn',
      say: 'Pause and try this. Copy, do not replace.',
      prompt: `In the machine shown, $r$ is final, $f(p, a) = ${LT_OWN}$, $f(r, a) = ${LT_R_A}$ and $f(r, b) = ${texSet(LINK_TRY.before.delta.r.b)}$. ($f(q, x)$ is the set of states $q$ can move to on $x$.) After linking $p$ to $r$, what does $p$ look like?`,
      figure(s) {
        fa(s, LINK_TRY.before, { p: [-150, 40], q: [150, 40], r: [0, -60] }, { y: 380, visible: true }).set({ scale: 1.7 });
      },
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: `$f(p, a) = ${texSet(LINK_TRY.before.delta.r.a)}$, $f(p, b) = ${LT_B}$, and $p$ is final`, why: `Linking copies arrows onto $p$; it does not replace them. Its own arrow to $${LINK_TRY.before.delta.p.a.map(qt).join(', ')}$ stays.` },
        { id: 'b', label: `$f(p, a) = ${LT_A}$, $f(p, b) = ${LT_B}$, and $p$ is not final`, why: 'The arrows are right, but $r$ is final, so linking makes $p$ final too.' },
        { id: 'c', label: `$f(p, a) = ${LT_A}$, $f(p, b) = ${LT_B}$, and $p$ is final`, why: 'Right: $p$ keeps its own arrow, gains copies of both of $r$’s arrows, and inherits finality from $r$.' },
        { id: 'd', label: 'one new arrow from $p$ to $r$ that reads no symbol', why: 'That would be an empty move. Linking exists to avoid those: it copies $r$’s labelled arrows instead.' },
      ],
      hint: 'List the arrows leaving $r$, then add each one to $p$ without removing anything.',
      solution: [
        `The arrows leaving $r$ are $r \\xrightarrow{a} r$ and $r \\xrightarrow{b} q$. Copy both onto $p$, keeping $p$’s own arrow $p \\xrightarrow{a} q$. Symbol by symbol, $p$’s own set joined with $r$’s:$$\\begin{aligned} f(p, a) &= ${LT_OWN} \\cup ${LT_R_A} = ${LT_A} \\\\ f(p, b) &= ${texSet(LINK_TRY.before.delta.p.b)} \\cup ${texSet(LINK_TRY.before.delta.r.b)} = ${LT_B} \\end{aligned}$$`,
        'Since $r$ is final, $p$ becomes final. Linking never adds an arrow that reads nothing.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'concat',
      title: 'Concatenation: run one machine, then the other',
      scene(s) {
        const rule = line(s, 'For $AB$: link every final state of $M_A$ to $s_B$. Final states: those of $M_B$, plus those of $M_A$ if $s_B$ is final.', 75);
        const before = { states: [...CONCAT.A.states, ...CONCAT.B.states], alphabet: AB, start: c0, finals: [c1, c3], delta: { ...CONCAT.A.delta, ...CONCAT.B.delta } };
        const g = fa(s, before, { [c0]: [-330, 0], [c1]: [-110, 0], [c2]: [110, 0], [c3]: [330, 0] }, { y: 300 });
        const capA = tx(s, 'M_A,\\ A = a', 260, 390, { color: C.blue });
        const capB = tx(s, 'M_B,\\ B = b', 700, 390, { color: C.purple });
        const names = line(s, '$M_A$, $M_B$: machines for $A$ and $B$, with start states $s_A$, $s_B$', 445, { size: 28, color: C.muted });
        const calc = tx(s, `\\text{link } ${qt(c1)} \\text{ to } ${qt(c2)}{:}\\quad f(${qt(c1)}, b) = ${texSet(CONCAT.A.delta[c1].b)} \\cup \\col{green}{${texSet(CONCAT.B.delta[c2].b)}} = ${texSet(CONCAT.M.delta[c1].b)}`, 480, 505, { size: 32 });
        const res = tx(s, `L(M_{ab}) = \\{${strs(CAT_LANG)}\\}`, 480, 500, { color: C.green, size: 36 });
        return { rule, g, capA, capB, names, calc, res };
      },
      steps: [
        {
          say: `Take ${m('A = a', 'A equals a')} and ${m('B = b', 'B equals b')}, with their base machines side by side. A string of ${m('AB', 'A B')} is a string of ${m('A', 'A')} followed by a string of ${m('B', 'B')}.`,
          do: async (s, o) => {
            await appear(o.rule);
            await o.g.build({ gap: 150 });
            await s.all(appear(o.capA), appear(o.capB), appear(o.names));
          },
          hold: 2500,
        },
        {
          say: `Whenever ${m('M_A', 'M A')} could stop, the run should be able to carry on as ${m('M_B', 'M B')} from its start. So link the final state ${mq(c1)} to ${mq(c2)}: it copies the ${m('b', 'b')} arrow, and since ${mq(c2)} is not final, ${mq(c1)} stops being final.`,
          do: async (s, o) => {
            await s.all(...CONCAT.added.map(([a, b, l]) => o.g.addEdge(a, b, { label: l, color: 'green', bend: 90 })));
            await o.g.setAccept(c1, false);
            await o.calc.write();
          },
          hold: 2500,
        },
        {
          say: `Now no arrow enters ${mq(c2)}, so no run can ever reach it: erase it. Reading ${m('a', 'a')} then ${m('b', 'b')} ends in the final state ${mq(c3)}, and no other string does.`,
          do: async (s, o) => {
            await s.all(o.g.removeNode(c2), o.calc.fadeOut());
            await o.g.walk([c0, c1, c3], { color: 'green' });
            await appear(o.res);
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'shortcut',
      title: 'When may the start state jump ahead?',
      scene(s) {
        const g1 = fa(s, CONCAT.trimmed, { [c0]: [-250, 0], [c1]: [0, 0], [c3]: [250, 0] }, { y: 210 });
        const stamp = s.stamp(`accepts ${SHORTCUT.witness}`, { x: 800, y: 110, color: 'red' });
        const rule = line(s, 'Only final states of $M_A$ are linked: $s_A$ copies the moves of $s_B$ only if $s_A$ is final in $M_A$, that is, only if $\\lambda \\in A$.', 490, { color: C.red });
        const nodes2 = { [as0]: [-330, 0], [as1]: [-110, 0], [as2]: [110, 0], [as3]: [330, 0] };
        const g2 = fa(s, A_STAR_B.before, nodes2, { y: 230 });
        const ok = tx(s, `b \\in L(a^{*}b)`, 800, 100, { color: C.green });
        return { g1, stamp, rule, g2, ok };
      },
      steps: [
        {
          say: `A tempting extra: let the start ${mq(sw0)} also copy the moves of ${m('s_B', 's B')}, so the machine can skip ahead. That adds a ${m('b', 'b')} arrow from ${mq(sw0)} to ${mq(sw1)}, and now the machine accepts the string ${m(SHORTCUT.witness, SHORTCUT.witness)}.`,
          do: async (s, o) => {
            await o.g1.build({ gap: 150 });
            await o.g1.addEdge(sw0, sw1, { label: 'b', color: 'red', bend: -95 });
            await o.g1.walk([sw0, sw1], { color: 'red' });
            await o.stamp.slam();
          },
        },
        {
          say: `But ${m(SHORTCUT.witness, SHORTCUT.witness)} is not in ${m('L(ab)', 'L of a b')}, so that arrow is wrong. The rule only links final states of ${m('M_A', 'M A')}, and here the start is not final.`,
          do: async (s, o) => {
            o.strk = s.strike(o.g1.edgeBox(sw0, sw1), { color: 'red', pad: 22, width: 5 });
            await s.all(o.g1.fadeEdges([[sw0, sw1]], 0.35), o.strk);
            await appear(o.rule);
          },
          hold: 2500,
        },
        {
          say: `Compare ${m('a^{*}b', 'a star b')}. In the machine for ${m('a^{*}', 'a star')} the start ${mq(as0)} is final, because ${m('a^{*}', 'a star')} contains lambda, so it is linked to ${mq(as2)} like the other final state ${mq(as1)}.`,
          do: async (s, o) => {
            await s.all(o.g1.fadeOut(), o.stamp.fadeOut(), o.strk.fadeOut());
            await o.g2.build({ gap: 150 });
            await s.all(...A_STAR_B.added.map(([a, b, l]) => o.g2.addEdge(a, b, { label: l, color: 'green', bend: a === as0 ? -130 : 85 })));
            await s.all(o.g2.setAccept(as0, false), o.g2.setAccept(as1, false));
          },
        },
        {
          say: `Erase the unreachable ${mq(as2)}. Now the start's ${m('b', 'b')} arrow is exactly right: ${m('b', 'b')} alone is in ${m('a^{*}b', 'a star b')}, and the machine accepts it.`,
          do: async (s, o) => {
            await o.g2.removeNode(as2);
            await o.g2.walk([as0, as3], { color: 'green' });
            await o.ok.write();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'union',
      title: 'Union: a fresh start state',
      scene(s) {
        const rule = line(s, 'For $A \\cup B$: add a fresh start, link it to $s_A$ and to $s_B$. It is final if $s_A$ or $s_B$ is.', 70);
        const X = 480;
        const Y = 330;
        const P = { [un]: [-300, 0], [uh]: [-20, -110], [up0]: [-20, 110], [up1]: [240, 110] };
        const before = { ...UD.M, states: [uh, up0, up1], start: uh, finals: [uh, up1], delta: { ...UD.A.delta, ...UD.B.delta } };
        const g = fa(s, before, { [uh]: P[uh], [up0]: P[up0], [up1]: P[up1] }, { x: X, y: Y, start: false, opts: { [`${uh}>${uh}`]: { loop: 'right' } } });
        const sA = startArrow(s, X + P[uh][0], Y + P[uh][1]);
        const sB = startArrow(s, X + P[up0][0], Y + P[up0][1]);
        const capA = tx(s, 'M_A,\\ A = a^{*}', 730, 210, { color: C.blue });
        const capB = tx(s, 'M_B,\\ B = b', 790, 510, { color: C.purple });
        const mg = fa(s, UD.merged, { m: [-140, 0], [up1]: [160, 0] }, { y: 330, labels: { m: 'm', [up1]: qt(up1) } });
        const stamp = s.stamp(`accepts ${UD.witness}`, { x: 760, y: 220, color: 'red' });
        const not = tx(s, `${UD.witness} \\notin a^{*} \\cup b`, 760, 440, { color: C.red });
        const why = line(s, 'No arrow enters the fresh start, so a run can never come back to it and switch machines.', 520, { color: C.green });
        return { rule, g, sA, sB, capA, capB, mg, stamp, not, why, P, X, Y };
      },
      steps: [
        {
          say: `Take ${m('A = a^{*}', 'A equals a star')} with a one-state machine, and ${m('B = b', 'B equals b')}. Any machines will do: the recipe must work for every machine, hand-built or not.`,
          do: async (s, o) => {
            await appear(o.rule);
            await o.g.build({ gap: 150 });
            await s.all(appear(o.sA), appear(o.sB), appear(o.capA), appear(o.capB));
          },
          hold: 2500,
        },
        {
          say: `Add a fresh start ${mq(un)} and link it to both starts: it copies the ${m('a', 'a')} arrow of ${mq(uh)} and the ${m('b', 'b')} arrow of ${mq(up0)}, and it is final because ${mq(uh)} is.`,
          do: async (s, o) => {
            await o.g.addNode(un, o.P[un], { label: qt(un) });
            await s.all(...UD.added.map(([a, b, l]) => o.g.addEdge(a, b, { label: l, color: 'green' })), o.g.setAccept(un, true));
            await s.all(o.sA.fadeOut(), o.sB.fadeOut());
            const n = startArrow(s, o.X + o.P[un][0], o.Y + o.P[un][1]);
            await n.draw();
            o.n = n;
          },
        },
        {
          say: `Now no arrow enters ${mq(up0)}, so no run can reach it: erase it.`,
          do: (s, o) => o.g.removeNode(up0),
        },
        {
          say: `Why not save a state by gluing the two starts together? Then the glued start loops on ${m('a', 'a')} and also has the ${m('b', 'b')} arrow, so it accepts ${m(UD.witness, UD.witness.split('').join(' '))}, which is in neither language.`,
          do: async (s, o) => {
            await s.all(o.g.fadeOut(), o.n.fadeOut(), o.capA.fadeOut(), o.capB.fadeOut());
            await o.mg.build({ gap: 150 });
            await o.mg.walk(['m', 'm', up1], { color: 'red' });
            await s.all(o.stamp.slam(), o.not.write());
          },
        },
        {
          say: 'The glued machine let a run finish a word of A, come back to the start, and continue in B. A fresh start has no arrows coming in, so that can never happen.',
          do: (s, o) => appear(o.why),
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'try-merge',
      kind: 'try',
      title: 'Find the bad string',
      say: 'Pause and try this. Look for a run that leaves the start, returns to it, and then switches machines.',
      prompt: 'The machine for $(ab)^{*}$ has states $x$ (start, final) and $y$, with $x \\xrightarrow{a} y \\xrightarrow{b} x$. The machine for $b$ is $z_0 \\xrightarrow{b} z_1$. Someone glues $x$ and $z_0$ into one start state $m$ (shown) instead of adding a fresh start. Which string does the glued machine accept although it is not in $(ab)^{*} \\cup b$?',
      figure(s) {
        fa(s, MT.merged, { m: [-130, 0], y: [130, -90], z1: [130, 90] }, { y: 330, visible: true, labels: { m: 'm', y: 'y', z1: 'z_1' } }).set({ scale: 1.6 });
      },
      answer: { type: 'choice', value: MT_ANSWER },
      choices: MT_CHOICES.map((c) => ({
        id: c.id,
        label: `$${word(c.x)}$`,
        why: c.merged && !c.inL
          ? `Right: $${MT_PATH}$ ends in a final state, but $${word(c.x)}$ is neither in $(ab)^{*}$ nor equal to $b$.`
          : c.inL
            ? `$${word(c.x)}$ is in $(ab)^{*} \\cup b$, so accepting it is correct.`
            : `The glued machine rejects $${word(c.x)}$ too, so it does not show the mistake.`,
      })),
      hint: 'After $ab$ the glued machine is back at $m$, which also has the $b$ arrow of the second machine.',
      solution: [
        `Gluing lets a run return to $m$ after a word of $(ab)^{*}$ and then use the arrow that belonged to the machine for $b$. Reading $${word(MT.witness)}$: $m \\xrightarrow{a} y \\xrightarrow{b} m \\xrightarrow{b} z_1$, and $z_1$ is final.`,
        `But $${word(MT.witness)}$ is not in $(ab)^{*} \\cup b$. With a fresh start $n$ instead, nothing returns to $n$, and the machine accepts exactly $(ab)^{*} \\cup b$.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'star',
      title: 'Plus and star',
      scene(s) {
        const rule1 = line(s, 'For $A^{+}$: link every final state of $M_A$ back to $s_A$.', 50);
        const rule2 = line(s, 'For $A^{*} = \\lambda \\cup A^{+}$: add a fresh final start that copies the moves of $s_A$.', 128, { color: C.blue });
        const X = 500;
        const Y = 360;
        const P = { [st0]: [-180, 0], [st1]: [40, 0], [st3]: [260, 0], [st4]: [-180, -140] };
        const g = fa(s, STAR.A, { [st0]: P[st0], [st1]: P[st1], [st3]: P[st3] }, { x: X, y: Y, start: false });
        const arrow = startArrow(s, X + P[st0][0], Y + P[st0][1]);
        const plus = tx(s, 'M_{(ab)^{+}}', 820, 470, { color: C.green });
        const plusNote = line(s, '$A^{+} = AA^{*}$: one or more strings of $A$ in a row', 545, { size: 28, color: C.muted });
        const res = tx(s, '\\lambda \\cup (ab)^{+} = (ab)^{*}', 480, 520, { color: C.blue, size: 36 });
        return { rule1, rule2, g, arrow, plus, plusNote, res, P, X, Y };
      },
      steps: [
        {
          say: `Start from the machine for ${m('ab', 'a b')} we just built. A string of ${m('A^{+}', 'A plus')} is one or more strings of ${m('A', 'A')} in a row.`,
          do: async (s, o) => {
            await s.all(appear(o.rule1), appear(o.plusNote));
            await o.g.build({ gap: 150 });
            await o.arrow.draw();
          },
        },
        {
          say: `So whenever ${m('M_A', 'M A')} could stop, it may also start over: link the final state ${mq(st3)} back to ${mq(st0)}. It copies the ${m('a', 'a')} arrow, and the machine now accepts ${m('(ab)^{+}', 'a b, plus')}.`,
          do: async (s, o) => {
            await s.all(...STAR.plusAdded.map(([a, b, l]) => o.g.addEdge(a, b, { label: l, color: 'green' })));
            await appear(o.plus);
          },
        },
        {
          say: `For the star we also need lambda. Making ${mq(st0)} final would be risky in general, since a run might come back to it, so add a fresh start ${mq(st4)} that is final and copies the moves of ${mq(st0)}.`,
          do: async (s, o) => {
            await s.all(appear(o.rule2), o.plus.fadeOut(), o.plusNote.fadeOut());
            await o.g.addNode(st4, o.P[st4], { label: qt(st4), accept: true });
            await o.g.addEdge(st4, st1, { label: 'a', color: 'blue' });
            await moveStart(o.arrow, o.X + o.P[st4][0], o.Y + o.P[st4][1]);
          },
          hold: 2500,
        },
        {
          say: `Again the old start ${mq(st0)} is unreachable: erase it. What is left accepts lambda and every repetition of ${m('ab', 'a b')}.`,
          do: async (s, o) => {
            await o.g.removeNode(st0);
            await s.all(o.g.moveNodes({ [st4]: o.P[st0] }, { duration: 700 }), moveStart(o.arrow, o.X + o.P[st0][0], o.Y + o.P[st0][1]));
            await o.res.write();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'example',
      title: 'A complete construction',
      scene(s) {
        const head = tx(s, `E = ${reTex(EX.ast)}`, 480, 55, { size: 40 });
        const X = 520;
        const Y = 320;
        const P = { [ex4]: [-300, -110], [ex1]: [-60, -110], [ex3]: [200, -110], [ex5]: [-300, 110], [ex6]: [-60, 110], [ex8]: [200, 110], [ex9]: [-380, 0] };
        const before = {
          states: [...EX.star.states, ...EX.word.states], alphabet: AB, start: ex4,
          finals: [...EX.star.finals, ...EX.word.finals], delta: { ...EX.star.delta, ...EX.word.delta },
        };
        const g = fa(s, before, Object.fromEntries(before.states.map((q) => [q, P[q]])), { x: X, y: Y, start: false });
        const a1 = startArrow(s, X + P[ex4][0], Y + P[ex4][1]);
        const a2 = startArrow(s, X + P[ex5][0], Y + P[ex5][1]);
        const cap1 = tx(s, 'M_{(ab)^{*}}', 835, 210, { color: C.blue, size: 32 });
        const cap2 = tx(s, 'M_{ab}', 835, 430, { color: C.purple, size: 32 });
        const size = tx(s, `\\text{constructed: } ${EX.size} \\text{ states} \\quad (${EX.fullSize} \\text{ without erasing})`, 480, 535, { size: 32 });
        const hand = fa(s, EX.hand, { x: [-130, 0], y: [130, 0] }, { y: 270, labels: { x: 'x', y: 'y' } });
        const hsize = tx(s, `\\text{hand-built: } ${EX.handSize} \\text{ states, the same language}`, 480, 420, { size: 32, color: C.green });
        return { head, g, a1, a2, cap1, cap2, size, hand, hsize, P, X, Y };
      },
      steps: [
        {
          say: `Now a full example: ${m(reTex(EX.ast), 'a b star, union a b')}. The two pieces are built already: the machine for ${m('(ab)^{*}', 'a b star')} on top, and a fresh copy of the machine for ${m('ab', 'a b')} below.`,
          do: async (s, o) => {
            await o.head.write();
            await o.g.build({ gap: 110 });
            await s.all(appear(o.a1), appear(o.a2), appear(o.cap1), appear(o.cap2));
          },
          hold: 2500,
        },
        {
          say: `Add the fresh start ${mq(ex9)} and link it to both starts. It copies two ${m('a', 'a')} arrows, and it is final because the start of the star machine is final.`,
          do: async (s, o) => {
            await o.g.addNode(ex9, o.P[ex9], { label: qt(ex9), accept: true });
            await s.all(...EX_ADDED.map(([a, b, l]) => o.g.addEdge(a, b, { label: l, color: 'green' })));
            await s.all(o.a1.fadeOut(), o.a2.fadeOut());
            const n = startArrow(s, o.X + o.P[ex9][0], o.Y + o.P[ex9][1]);
            o.n = n;
            await n.draw();
          },
        },
        {
          say: `Both old starts are now unreachable, so erase them. The finished machine is correct, with ${m(String(EX.size), DIGITS[EX.size])} states, or ${m(String(EX.fullSize), 'ten')} if we never erase anything.`,
          do: async (s, o) => {
            await s.all(...EX_DROPPED.map((q) => o.g.removeNode(q)));
            await o.size.write();
          },
        },
        {
          say: `But ${m('ab', 'a b')} is already in ${m('(ab)^{*}', 'a b star')}, and a two-state machine built by hand does the same job. The construction always works, but it never looks for a smaller machine.`,
          do: async (s, o) => {
            await s.all(o.g.fadeOut(), o.n.fadeOut(), o.cap1.fadeOut(), o.cap2.fadeOut(), o.size.shift(0, -20));
            await o.hand.build({ gap: 200 });
            await o.hsize.write();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-build',
      kind: 'workout',
      title: 'Build it yourself',
      say: 'Now run the construction yourself. Draw each intermediate machine before you combine it.',
      ...buildItem(WO_FIXED),
      generate(rand) {
        return buildItem(fill(rand.pick(WORKOUT_SHAPES), [rand.pick(AB), rand.pick(AB), rand.pick(AB)]));
      },
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'converse',
      title: 'The way back: reading an expression off a machine',
      scene(s) {
        const top = line(s, 'The converse also holds: every finite automaton’s language has a regular expression.', 78);
        const g = fa(s, CONVERSE.M, { p: [-110, 0], q: [110, 0] }, { x: 270, y: 320, labels: { p: 'p', q: 'q' } });
        const r1 = s.text('Ways to leave $p$ and come back: $a$, or $b$ then $a$.', { x: 680, y: 210, size: 30, width: 400, visible: false });
        const r2 = tx(s, '(a \\cup ba)^{*}', 680, 300, { color: C.blue, size: 38 });
        const r3 = tx(s, '(a \\cup ba)^{*}\\,b', 680, 380, { color: C.green, size: 38 });
        const r4 = tx(s, `${strs(CONVERSE.short)},\\ \\dots`, 680, 470, { size: 32 });
        return { top, g, r1, r2, r3, r4 };
      },
      steps: [
        {
          say: 'Kleene’s theorem also goes the other way: every automaton’s language has a regular expression. We will not prove it here, but small machines can be read by eye.',
          do: async (s, o) => {
            await appear(o.top);
            await o.g.build({ gap: 200 });
          },
        },
        {
          say: `Every accepting run wanders around ${m('p', 'p')} and then ends in ${m('q', 'q')}. To leave ${m('p', 'p')} and return you read ${m('a', 'a')}, or ${m('b', 'b')} then ${m('a', 'a')}, any number of times.`,
          do: async (s, o) => {
            await o.g.highlightEdges([['p', 'p'], ['p', 'q'], ['q', 'p']], 'blue');
            await appear(o.r1);
            await o.r2.write();
          },
          hold: 2500,
        },
        {
          say: `To finish, one last ${m('b', 'b')} takes the run into the final state ${m('q', 'q')}. So the language is ${m('(a \\cup ba)^{*} b', 'a, union b a, all starred, then b')}.`,
          do: async (s, o) => {
            await o.g.clear();
            await o.g.highlightEdges([['p', 'q']], 'green');
            await o.r3.write();
          },
        },
        {
          say: 'Check the short strings: the expression gives b, a b, a a b and b a b, and those are exactly the strings of length at most three the machine accepts.',
          do: (s, o) => o.r4.write(),
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-link',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the construction into your own words.',
      prompt: 'Explain how to build NFAs for $AB$ and for $A \\cup B$ from NFAs for $A$ and $B$ without empty moves. Say when the start state of $M_{AB}$ gets copies of the moves of $s_B$, and why the union needs a fresh start state instead of merging the two starts.',
      points: [
        'Linking $s$ to $t$ copies every arrow leaving $t$ onto $s$ and makes $s$ final if $t$ is final; it does what an empty move from $s$ to $t$ would do.',
        'For $AB$, every final state of $M_A$ is linked to $s_B$; the final states are those of $M_B$, plus those of $M_A$ if $s_B$ is final.',
        'The start $s_A$ copies the moves of $s_B$ only if $s_A$ is final in $M_A$, that is, if $\\lambda \\in A$; otherwise a string of $B$ alone would be accepted.',
        'For $A \\cup B$, a fresh start is linked to both starts and is final if either start is. Merging the starts can let a run return to the start and switch machines (glued $a^{*}$ and $b$ accept $ab$).',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Kleene: regular exactly when some DFA (or NFA) recognizes it. No DFA accepts $\\{0^n 1^n\\}$, so it is not regular.', 80),
          recapItem(s, '• Base machines for $\\varnothing$, $\\lambda$, $a$; link $s$ to $t$: copy $t$’s arrows, inherit finality.', 170),
          recapItem(s, '• $AB$: link the finals of $M_A$ to $s_B$ ($s_A$ only if final). $A \\cup B$: a fresh start.', 260),
          recapItem(s, '• $A^{+}$: link the finals back to $s_A$. $A^{*}$: a fresh final start, since $A^{*} = \\lambda \\cup A^{+}$.', 350),
          recapItem(s, '• The construction is correct, not small. Small machines can be read back by eye.', 440),
          recapItem(s, 'Next: a third way to describe the same languages.', 530, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: `Kleene’s theorem: regular expressions, DFAs and NFAs describe exactly the same languages. So a language no DFA accepts, like ${m('\\{0^n 1^n\\}', 'zero to the n, one to the n')}, is not regular.`,
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The construction starts from machines for the empty set, lambda and single symbols, and glues them with links instead of empty moves.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'For concatenation, link the final states of the first machine to the start of the second; the first start copies moves only if it is final. For union, add a fresh start.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'For plus, link the final states back to the start. For star, add a fresh start that is also final.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The result is always correct but rarely the smallest machine. Next time: a third way to describe the same languages.',
          do: async (s, o) => {
            await o.items[4].fadeIn({ shift: [-16, 0] });
            await o.items[5].fadeIn({ shift: [-16, 0] });
          },
        },
      ],
    },
  ],
};
