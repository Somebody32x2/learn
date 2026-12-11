/**
 * Lecture 9 · Inference with quantifiers (ldm/PLAN.md). CSE 2400 schedule: Sep 8.
 *
 * Beat design:
 * - from-all-to-one    an expired-token argument: modus ponens needs the ∀ removed first, by plugging in an element
 * - elements           arbitrary vs particular elements; every element gets its own proof line
 * - try-arbitrary      (try) which line names an arbitrary element
 * - four-rules         universal / existential instantiation and generalization, with the two restrictions ringed
 * - ui-proof           a numbered proof: universal instantiation at a particular element, then modus tollens
 * - ug-proof           an arbitrary packet, two instantiations, hypothetical syllogism, universal generalization
 * - wo-proof           (workout, proof) a ∀ conclusion via an arbitrary element and modus tollens
 * - ei-proof           existential instantiation names a fresh witness; universal instantiation at it; existential generalization
 * - blanks-reasons     (blanks) fill in the reasons of a short existential proof
 * - wrong-uses         three invalid moves: generalizing a particular, reusing a witness name, generalizing a witness
 * - try-wrong          (try) find the invalid line in a proof
 * - counterexample     an invalid quantified argument refuted by a two-element domain (found by brute force)
 * - wo-counter         (workout, generate) build a counterexample domain for an invalid argument
 * - cp-arbitrary       (explain) why universal generalization needs an arbitrary element and instantiation a new name
 * - recap              four lines
 */
import { C } from '../../lectern/src/core/stage.js';
import { tv, tvWord, atom, neg, and, or, imp, quantTex, quantEval, interpretations, grid, recapLine } from './_predicate-lib.js';

// ---------------------------------------------------------------- pure helpers

function expect(cond, msg) {
  if (!cond) throw new Error(`quantified-inference: ${msg}`);
}
const argTex = (hyps, c) => `${hyps.join(',\\ \\ ')}\\ \\ \\therefore\\ ${c}`;
const at = (body, name) => body.tex.replace(/\(x\)/g, `(${name})`);

/** One-variable quantified statements that typeset, evaluate on an interpretation, and explain themselves. */
const allQ = (body) => {
  const st = { q: 'all', body };
  return {
    tex: quantTex(st),
    ev: (I) => quantEval(st, I),
    why: (I, names) => {
      const bad = I.dom.find((e) => !body.ev(envOf(I, e)));
      return bad === undefined ? `every element satisfies $${body.tex}$` : `$${at(body, names[bad])}$ is false`;
    },
  };
};
const someQ = (body) => {
  const st = { q: 'some', body };
  return {
    tex: quantTex(st),
    ev: (I) => quantEval(st, I),
    why: (I, names) => {
      const good = I.dom.find((e) => body.ev(envOf(I, e)));
      return good === undefined ? `no element satisfies $${body.tex}$` : `$${at(body, names[good])}$ is true`;
    },
  };
};
const orQ = (a, b) => ({
  tex: `${a.tex} \\lor ${b.tex}`,
  ev: (I) => a.ev(I) || b.ev(I),
  why: (I, names) => `${a.ev(I) ? 'the first part is true' : 'the first part is false'} (${a.why(I, names)}) and ${b.ev(I) ? 'the second part is true' : 'the second part is false'} (${b.why(I, names)})`,
});
const envOf = (I, e) => Object.fromEntries(Object.entries(I.val).map(([k, xs]) => [k, xs[e]]));

/** The smallest interpretation (domain size ≤ 3) with every hypothesis true and the conclusion false. */
function findCounter(hyps, concl, preds) {
  for (const I of interpretations(preds, 3)) if (hyps.every((h) => h.ev(I)) && !concl.ev(I)) return I;
  return null;
}

// ---------------------------------------------------------------- the counterexample scene

const A_ = atom('A(x)', 'A');
const G_ = atom('G(x)', 'G');
const CX_HYPS = [someQ(A_), someQ(G_)];
const CX_CONCL = someQ(and(A_, G_));
const CX = findCounter(CX_HYPS, CX_CONCL, ['A', 'G']);
expect(CX && CX.n === 2, 'two users are enough to refute the admin/guest argument');
const CX_USERS = ['Ana', 'Ben', 'Cal'].slice(0, CX.n);
expect(CX.dom.some((e) => CX.val.A[e]) && CX.dom.some((e) => CX.val.G[e]), 'one admin and one guest');

// ---------------------------------------------------------------- the counterexample workout

const CTX = [
  { noun: 'job', plural: 'the jobs in a build queue', el: 'j', P: { L: 'F', vp: 'failed', neg: 'did not fail' }, Q: { L: 'R', vp: 'was retried', neg: 'was not retried' } },
  { noun: 'server', plural: 'the servers in a cluster', el: 's', P: { L: 'L', vp: 'runs Linux', neg: 'does not run Linux' }, Q: { L: 'S', vp: 'has SSH enabled', neg: 'does not have SSH enabled' } },
  { noun: 'file', plural: 'the files in a repository', el: 'f', P: { L: 'T', vp: 'is tracked', neg: 'is not tracked' }, Q: { L: 'B', vp: 'is backed up', neg: 'is not backed up' } },
  { noun: 'user', plural: 'the users of a website', el: 'u', P: { L: 'A', vp: 'is an admin', neg: 'is not an admin' }, Q: { L: 'K', vp: 'uses a hardware key', neg: 'does not use a hardware key' } },
];
const TEMPLATES = [
  {
    build: (P, Q) => ({ hyps: [allQ(imp(P, Q)), someQ(Q)], concl: someQ(P) }),
    en: (c) => `Every ${c.noun} that ${c.P.vp} ${c.Q.vp}. Some ${c.noun} ${c.Q.vp}. Therefore, some ${c.noun} ${c.P.vp}.`,
  },
  {
    build: (P, Q) => ({ hyps: [allQ(or(P, Q))], concl: orQ(allQ(P), allQ(Q)) }),
    en: (c) => `Every ${c.noun} ${c.P.vp} or ${c.Q.vp}. Therefore, every ${c.noun} ${c.P.vp}, or every ${c.noun} ${c.Q.vp}.`,
  },
  {
    build: (P, Q) => ({ hyps: [allQ(imp(P, Q)), someQ(neg(P))], concl: someQ(neg(Q)) }),
    en: (c) => `Every ${c.noun} that ${c.P.vp} ${c.Q.vp}. Some ${c.noun} ${c.P.neg}. Therefore, some ${c.noun} ${c.Q.neg}.`,
  },
  {
    build: (P, Q) => ({ hyps: [allQ(or(P, Q)), someQ(P)], concl: someQ(neg(Q)) }),
    en: (c) => `Every ${c.noun} ${c.P.vp} or ${c.Q.vp}. Some ${c.noun} ${c.P.vp}. Therefore, some ${c.noun} ${c.Q.neg}.`,
  },
];

function counterItem(tpl, ctx0, swap) {
  const c = swap ? { ...ctx0, P: ctx0.Q, Q: ctx0.P } : ctx0;
  const P = atom(`${c.P.L}(x)`, 'P');
  const Q = atom(`${c.Q.L}(x)`, 'Q');
  const { hyps, concl } = tpl.build(P, Q);
  const I = findCounter(hyps, concl, ['P', 'Q']);
  expect(I, 'every template must be invalid');
  const names = I.dom.map((e) => `${c.el}_${e + 1}`);
  const table = `$$\\begin{array}{c|cc} & ${c.P.L}(x) & ${c.Q.L}(x) \\\\ \\hline ${I.dom
    .map((e) => `${names[e]} & ${tv(I.val.P[e])} & ${tv(I.val.Q[e])}`)
    .join(' \\\\ ')} \\end{array}$$`;
  return {
    prompt:
      `Domain: ${c.plural}. $${c.P.L}(x)$: $x$ ${c.P.vp}. $${c.Q.L}(x)$: $x$ ${c.Q.vp}.\n\n` +
      `“${tpl.en(c)}”\n\n$$${argTex(hyps.map((h) => h.tex), concl.tex)}$$\n\n` +
      'Show that the argument is invalid: describe a small domain and say for which elements each predicate is true, so that every hypothesis is true and the conclusion is false.',
    answer: { type: 'proof', noun: 'counterexample' },
    hints: [
      'Make the conclusion false first, then add just enough elements to make each hypothesis true.',
      `A domain with ${I.n === 1 ? 'a single element' : `${I.n} elements`} is enough.`,
    ],
    solution: [
      `Take a domain of ${I.n === 1 ? 'one element' : `${I.n} elements`}, $\\{${names.join(', ')}\\}$, with these truth values:`,
      table,
      ...hyps.map((h, k) => `Hypothesis ${k + 1}, $${h.tex}$, is ${tvWord(h.ev(I))}: ${h.why(I, names)}.`),
      `The conclusion $${concl.tex}$ is ${tvWord(concl.ev(I))}: ${concl.why(I, names)}. All hypotheses true and the conclusion false, so the argument is invalid.`,
    ],
  };
}

// ---------------------------------------------------------------- scene helpers

const strip = (s, tex) => s.tex(tex, { x: 480, y: 48, size: 30, color: C.muted, visible: false });
const proofBox = (s, opts = {}) => s.proof({ x: 480, y: 88, width: 900, size: 30, whyWidth: 378, visible: false, ...opts });
/** A muted reminder of a rule from an earlier lecture, e.g. modus tollens. */
const reminder = (s, tex, x = 480, y = 535) => s.tex(tex, { x, y, size: 28, color: C.muted, visible: false });

// ---------------------------------------------------------------- lecture

export default {
  id: 'quantified-inference',
  title: 'Inference with quantifiers',
  goals: [
    'Tell arbitrary elements from particular ones',
    'Use universal and existential instantiation and generalization, with their restrictions',
    'Write numbered proofs that mix quantifier rules with propositional rules',
    'Show a quantified argument is invalid with a small domain',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'from-all-to-one',
      title: 'From “every” to one',
      scene(s) {
        const L = (str, y, color) => s.text(str, { x: 70, y, size: 30, anchor: [0, 0.5], color, visible: false });
        return {
          h1: L('Every request with an expired token is denied.', 80, C.blue),
          h2: L('Request $r$ has an expired token.', 130, C.blue),
          bar: s.line(70, 165, 720, 165, { color: C.ink, width: 2.5, visible: false }),
          c: L('$\\therefore$ Request $r$ is denied.', 200, C.green),
          sym: s.tex(argTex(['\\forall x\\,(E(x) \\to D(x))', 'E(r)'], 'D(r)'), { x: 480, y: 285, size: 36, visible: false }),
          inst: s.tex('\\forall \\part{a}{x}\\,(E(\\part{b}{x}) \\to D(\\part{c}{x}))', { x: 250, y: 395, size: 36, visible: false }),
          arrow: s.arrow(420, 395, 540, 395, { color: C.yellow, width: 3, visible: false }),
          plug: s.text('plug in $r$', { x: 480, y: 355, size: 30, color: C.yellow, visible: false }),
          out: s.tex('E(\\part{b}{r}) \\to D(\\part{c}{r})', { x: 700, y: 395, size: 36, visible: false }),
          eR: s.tex('E(r)', { x: 700, y: 445, size: 36, color: C.blue, visible: false }),
          bar2: s.line(590, 478, 810, 478, { color: C.ink, width: 2, visible: false }),
          mp: s.tex('\\therefore\\ D(r)', { x: 700, y: 520, size: 40, color: C.green, visible: false }),
          mpWhy: s.text('modus ponens', { x: 280, y: 470, size: 30, color: C.muted, visible: false }),
          mpRule: reminder(s, 'p \\to q,\\ \\ p\\ \\ \\therefore\\ q', 280, 518),
        };
      },
      steps: [
        {
          say: 'Here is an argument with a quantifier. Every request with an expired token is denied. Request $r${r} has an expired token. So request $r${r} is denied.',
          do: async (s, o) => {
            await o.h1.fadeIn({ shift: [-12, 0] });
            await o.h2.fadeIn({ shift: [-12, 0] });
            await o.bar.draw({ duration: 400 });
            await o.c.fadeIn({ shift: [-12, 0] });
          },
          hold: 2500,
        },
        {
          say: 'In symbols, the first hypothesis says: for all $x${x}, $E(x) \\to D(x)${E of x implies D of x}. Modus ponens almost applies, but that line is a “for all”, not an implication.',
          do: (s, o) => o.sym.write({ duration: 1200 }),
        },
        {
          say: 'So first we plug the element $r${r} into the universal statement. Out comes a plain implication, $E(r) \\to D(r)${E of r implies D of r}.',
          do: async (s, o) => {
            await o.inst.write();
            await s.all(['a', 'b', 'c'].map((k) => o.inst.color(k, C.yellow)));
            await s.all(o.arrow.draw({ duration: 500 }), o.plug.fadeIn());
            await o.out.write();
            await s.all(o.out.color('b', C.yellow), o.out.color('c', C.yellow));
          },
          hold: 2500,
        },
        {
          say: 'Now modus ponens with $E(r)${E of r} finishes the job. Taking quantifiers off and putting them back on is what this lecture’s four new rules do.',
          do: async (s, o) => {
            await o.eR.fadeIn({ shift: [0, -10] });
            await o.bar2.draw({ duration: 400 });
            await o.mp.fadeIn({ shift: [0, -14] });
            await s.all(o.mpWhy.fadeIn(), o.mpRule.fadeIn());
          },
          hold: 3000,
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'elements',
      title: 'Arbitrary and particular elements',
      scene(s) {
        const col = (x, title, color, line, note) => ({
          title: s.text(title, { x, y: 80, size: 34, weight: 600, color, visible: false }),
          line: s.text(line, { x, y: 160, size: 30, width: 400, visible: false }),
          note: s.text(note, { x, y: 245, size: 30, width: 400, color: C.muted, visible: false }),
        });
        return {
          arb: col(250, 'arbitrary', C.blue, 'Let $c$ be an arbitrary server.', 'only what every server has'),
          par: col(710, 'particular', C.orange, '$s_7$, the server that crashed', 'may have special properties'),
          div: s.line(480, 60, 480, 300, { color: C.line, width: 2, visible: false }),
          card: s.defCard({
            y: 440,
            width: 860,
            kind: 'note',
            title: 'In a proof',
            body: 'Every element gets its own line: **Hypothesis** if the argument names it (always particular), **Element definition** if the proof introduces it, saying arbitrary or particular. Domains are never empty.',
            visible: false,
          }),
        };
      },
      steps: [
        {
          say: 'Proofs with quantifiers talk about elements of the domain, and there are two kinds. An arbitrary element has no special properties, so whatever we prove about it holds for every element.',
          do: async (s, o) => {
            await o.arb.title.fadeIn();
            await o.arb.line.fadeIn();
            await o.arb.note.fadeIn();
          },
        },
        {
          say: 'A particular element may have properties the others lack, like the server that crashed last night, or the number seven, which happens to be odd.',
          do: async (s, o) => {
            await o.div.draw({ duration: 400 });
            await o.par.title.fadeIn();
            await o.par.line.fadeIn();
            await o.par.note.fadeIn();
          },
        },
        {
          say: 'In a proof, every element is defined on its own line. An element named in the argument is a hypothesis, and particular. One the proof brings in is an element definition, which must say whether it is arbitrary or particular.',
          do: (s, o) => o.card.reveal(),
          hold: 3500,
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'try-arbitrary',
      kind: 'try',
      title: 'Arbitrary or particular?',
      say: 'Ask whether the element could stand for every member of the domain.',
      prompt: 'Domain: all integers. Which proof line introduces an **arbitrary** element?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: '$5$ is an integer. (Hypothesis)', why: '$5$ is one specific integer, with properties (odd, prime) that most integers lack: particular.' },
        { id: 'b', label: 'Let $c$ be an arbitrary integer. (Element definition)', why: 'Nothing is assumed about $c$ beyond being an integer, so anything proved about it holds for all integers.' },
        { id: 'c', label: 'Let $c$ be an integer with $c^2 = 9$. (Element definition)', why: '$c$ must be $3$ or $-3$, and has the special property $c^2 = 9$ that most integers lack: particular.' },
        { id: 'd', label: 'Let $c$ be the largest prime factor of $91$. (Element definition)', why: 'That pins down one specific integer, $13$: particular.' },
      ],
      hint: 'An arbitrary element carries no information except membership in the domain.',
      solution: [
        'Only “let $c$ be an arbitrary integer” assumes nothing beyond membership in the domain.',
        'The others name a specific integer ($5$, $13$) or an integer with a special property ($c^2 = 9$), so they are particular.',
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'four-rules',
      title: 'Four rules for quantifiers',
      scene(s) {
        const cell = (x, y, name, tex) => ({
          name: s.text(name, { x, y, size: 30, weight: 600, color: C.purple, visible: false }),
          rule: s.tex(tex, { x, y: y + 95, size: 32, visible: false }),
        });
        return {
          ui: cell(250, 60, 'Universal instantiation', '\\begin{array}{l} c \\text{ is an element} \\\\ \\forall x\\, P(x) \\\\ \\hline \\therefore P(c) \\end{array}'),
          eg: cell(710, 60, 'Existential generalization', '\\begin{array}{l} c \\text{ is an element} \\\\ P(c) \\\\ \\hline \\therefore \\exists x\\, P(x) \\end{array}'),
          ug: cell(250, 315, 'Universal generalization', '\\begin{array}{l} \\part{arb}{c \\text{ is arbitrary}} \\\\ P(c) \\\\ \\hline \\therefore \\forall x\\, P(x) \\end{array}'),
          ei: cell(710, 315, 'Existential instantiation', '\\begin{array}{l} \\exists x\\, P(x) \\\\ \\hline \\therefore (\\part{new}{c \\text{ particular}}) \\land P(c) \\end{array}'),
          newNote: s.text('$c$: a new name', { x: 710, y: 520, size: 30, color: C.yellow, visible: false }),
          thereforeNote: reminder(s, '\\therefore\\ \\text{: therefore}', 250, 530),
        };
      },
      steps: [
        {
          say: 'Universal instantiation: from “for all x, P of x”, conclude $P(c)${P of c} for any element $c${c} already in the proof, arbitrary or particular.',
          do: async (s, o) => {
            await o.ui.name.fadeIn();
            await s.all(o.ui.rule.write(), o.thereforeNote.fadeIn());
          },
          hold: 2500,
        },
        {
          say: 'Existential generalization goes the other way: if $P(c)${P of c} holds for some element $c${c}, then there exists an $x${x} with $P(x)${P of x}.',
          do: async (s, o) => {
            await o.eg.name.fadeIn();
            await o.eg.rule.write();
          },
          hold: 2500,
        },
        {
          say: 'Universal generalization is the powerful one: from $P(c)${P of c}, conclude “for all x”. It is allowed only when $c${c} is arbitrary.',
          do: async (s, o) => {
            await o.ug.name.fadeIn();
            await o.ug.rule.write();
            await s.ring([o.ug.rule, 'arb'], { color: 'yellow' });
          },
          hold: 2500,
        },
        {
          say: 'Existential instantiation names a witness: from “there exists x, P of x”, introduce a particular element $c${c} with $P(c)${P of c}. The name must be new, used nowhere earlier in the proof.',
          do: async (s, o) => {
            await o.ei.name.fadeIn();
            await o.ei.rule.write();
            await s.all(s.ring([o.ei.rule, 'new'], { color: 'yellow' }), o.newNote.fadeIn());
          },
          hold: 3000,
        },
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'ui-proof',
      title: 'Instantiate, then reason',
      scene(s) {
        return {
          strip: strip(s, argTex(['\\forall x\\,(A(x) \\to L(x))', 'd \\text{ is an action}', '\\neg L(d)'], '\\neg A(d)')),
          pr: proofBox(s, { height: 370 }),
          legend: s.text('domain: server actions · $A(x)$: admin action · $L(x)$: logged', { x: 480, y: 485, size: 28, color: C.muted, visible: false }),
          mtRule: reminder(s, '\\text{modus tollens: }\\ p \\to q,\\ \\ \\neg q\\ \\ \\therefore\\ \\neg p'),
        };
      },
      steps: [
        {
          say: 'Domain: actions on a server. Every admin action is logged; action $d${d} was not logged; so $d${d} was not an admin action. The element $d${d} comes from a hypothesis, so it is particular.',
          do: async (s, o) => {
            await s.all(o.strip.fadeIn(), o.legend.fadeIn());
            o.pr.show();
            await o.pr.add('\\forall x\\,(A(x) \\to L(x))', { tex: true, why: 'Hypothesis', kind: 'assume' });
            await o.pr.add('$d$ is a particular element', { tex: false, why: 'Hypothesis', kind: 'assume' });
          },
          hold: 2500,
        },
        {
          say: 'Universal instantiation, applied to lines one and two, puts $d${d} into the universal statement: $A(d) \\to L(d)${A of d implies L of d}.',
          do: async (s, o) => {
            o.l3 = o.pr.add('A(d) \\to L(d)', { tex: true, why: 'Universal instantiation, 1, 2' });
            await o.l3;
            await o.pr.highlight(o.l3, 'yellow');
          },
        },
        {
          say: 'From here it is propositional logic. With the hypothesis $\\neg L(d)${not L of d}, modus tollens gives $\\neg A(d)${not A of d}.',
          do: async (s, o) => {
            await o.pr.unhighlight(o.l3);
            await o.pr.add('\\neg L(d)', { tex: true, why: 'Hypothesis', kind: 'assume' });
            await o.mtRule.fadeIn();
            await o.pr.add('\\neg A(d)', { tex: true, why: 'Modus tollens, 3, 4', kind: 'conclude' });
            await o.pr.qed();
          },
          hold: 3000,
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'ug-proof',
      title: 'Proving “for all”',
      scene(s) {
        return {
          strip: strip(s, '\\text{Goal: }\\forall x\\,(M(x) \\to L(x))'),
          pr: proofBox(s, { y: 80, height: 437 }),
          hsRule: reminder(s, '\\text{hypothetical syllogism: }\\ p \\to q,\\ \\ q \\to r\\ \\ \\therefore\\ p \\to r', 440, 546),
        };
      },
      steps: [
        {
          say: 'To prove a “for all” conclusion, work with an arbitrary element. Domain: network packets. Every malformed packet is dropped, and every dropped packet is logged.',
          do: async (s, o) => {
            await o.strip.fadeIn();
            o.pr.show();
            await o.pr.add('\\forall x\\,(M(x) \\to D(x))', { tex: true, why: 'Hypothesis', kind: 'assume' });
            await o.pr.add('\\forall x\\,(D(x) \\to L(x))', { tex: true, why: 'Hypothesis', kind: 'assume' });
          },
          hold: 2500,
        },
        {
          say: 'Introduce $c${c}, an arbitrary packet, on its own line. Its reason is “element definition”, and the line says arbitrary.',
          do: async (s, o) => {
            o.l3 = o.pr.add('$c$ is an arbitrary element', { tex: false, why: 'Element definition' });
            await o.l3;
            await o.pr.highlight(o.l3, 'blue');
          },
        },
        {
          say: 'Instantiate both hypotheses at $c${c}: $M(c) \\to D(c)${M of c implies D of c} and $D(c) \\to L(c)${D of c implies L of c}.',
          do: async (s, o) => {
            await o.pr.add('M(c) \\to D(c)', { tex: true, why: 'Universal instantiation, 1, 3' });
            await o.pr.add('D(c) \\to L(c)', { tex: true, why: 'Universal instantiation, 2, 3' });
          },
          hold: 2000,
        },
        {
          say: 'Hypothetical syllogism chains the two implications into one: $M(c) \\to L(c)${M of c implies L of c}.',
          do: async (s, o) => {
            await o.hsRule.fadeIn();
            await o.pr.add('M(c) \\to L(c)', { tex: true, why: 'Hypothetical syllogism, 4, 5' });
          },
          hold: 2000,
        },
        {
          say: 'Nothing about $c${c} was special, so universal generalization turns $M(c) \\to L(c)${M of c implies L of c} into the conclusion for every packet.',
          do: async (s, o) => {
            await o.pr.add('\\forall x\\,(M(x) \\to L(x))', { tex: true, why: 'Universal generalization, 3, 6', kind: 'conclude' });
            await o.pr.qed();
          },
          hold: 3000,
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-proof',
      kind: 'workout',
      title: 'Write the proof',
      say: 'Grab paper. Same pattern: an arbitrary element, instantiate, reason, generalize.',
      prompt:
        'Domain: the servers in a data center. $U(x)$: $x$ is unpatched. $V(x)$: $x$ is vulnerable.\n\n“Every unpatched server is vulnerable. No server is vulnerable. Therefore, no server is unpatched.”\n\n' +
        `$$${argTex(['\\forall x\\,(U(x) \\to V(x))', '\\forall x\\, \\neg V(x)'], '\\forall x\\, \\neg U(x)')}$$\n\nGive a numbered proof that the argument is valid.`,
      answer: { type: 'proof' },
      hints: ['The conclusion starts with $\\forall x$, so introduce an arbitrary element $c$ early.', 'Instantiate both hypotheses at $c$. Which propositional rule turns $U(c) \\to V(c)$ and $\\neg V(c)$ into $\\neg U(c)$?'],
      solution: [
        '**Proof.**',
        [
          '1. $\\forall x\\,(U(x) \\to V(x))$ (Hypothesis)',
          '2. $\\forall x\\, \\neg V(x)$ (Hypothesis)',
          '3. $c$ is an arbitrary element (Element definition)',
          '4. $U(c) \\to V(c)$ (Universal instantiation, 1, 3)',
          '5. $\\neg V(c)$ (Universal instantiation, 2, 3)',
          '6. $\\neg U(c)$ (Modus tollens, 4, 5)',
          '7. $\\forall x\\, \\neg U(x)$ (Universal generalization, 3, 6)',
        ].join('\n'),
        'Universal generalization is allowed in line 7 because $c$ was introduced as arbitrary. ∎',
      ],
      rubric: [
        'Introduces an arbitrary element on its own line, labeled as an element definition.',
        'Instantiates both hypotheses at that element, citing the line numbers.',
        'Gets $\\neg U(c)$ by modus tollens.',
        'Ends with universal generalization to $\\forall x\\, \\neg U(x)$, justified by $c$ being arbitrary.',
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'ei-proof',
      title: 'Naming a witness',
      scene(s) {
        return {
          strip: strip(s, argTex(['\\exists x\\, F(x)', '\\forall x\\,(F(x) \\to A(x))'], '\\exists x\\, A(x)')),
          pr: proofBox(s),
        };
      },
      steps: [
        {
          say: 'An existential hypothesis hands you a witness to name. Domain: jobs in a build pipeline. Some job failed, and every failed job triggers an alert. So some job triggered an alert.',
          do: async (s, o) => {
            await o.strip.fadeIn();
            o.pr.show();
            await o.pr.add('\\exists x\\, F(x)', { tex: true, why: 'Hypothesis', kind: 'assume' });
          },
        },
        {
          say: 'Existential instantiation names the failed job $c${c}, a new name, and records that it is particular.',
          do: async (s, o) => {
            o.l2 = o.pr.add('($c$ is a particular element) $\\land\\ F(c)$', { tex: false, why: 'Existential instantiation, 1' });
            await o.l2;
            await o.pr.highlight(o.l2, 'yellow');
          },
        },
        {
          say: 'Simplification, with one commutative step, splits the two facts apart: $c${c} is a particular element, and $F(c)${F of c}.',
          do: async (s, o) => {
            await o.pr.add('$c$ is a particular element', { tex: false, why: 'Simplification, 2' });
            await o.pr.add('$F(c) \\land{}$ ($c$ is a particular element)', { tex: false, why: 'Commutative law, 2' });
            await o.pr.add('F(c)', { tex: true, why: 'Simplification, 4' });
          },
          hold: 2500,
        },
        {
          say: 'Now instantiate the universal hypothesis at that same $c${c}, and modus ponens gives $A(c)${A of c}.',
          do: async (s, o) => {
            await o.pr.unhighlight(o.l2);
            await o.pr.add('\\forall x\\,(F(x) \\to A(x))', { tex: true, why: 'Hypothesis', kind: 'assume' });
            await o.pr.add('F(c) \\to A(c)', { tex: true, why: 'Universal instantiation, 3, 6' });
            await o.pr.add('A(c)', { tex: true, why: 'Modus ponens, 5, 7' });
          },
          hold: 2500,
        },
        {
          say: 'Last, existential generalization: $c${c} triggered an alert, so some job did. Generalizing to “there exists” works for any element, particular ones included.',
          do: async (s, o) => {
            await o.pr.add('\\exists x\\, A(x)', { tex: true, why: 'Existential generalization, 3, 8', kind: 'conclude' });
            await o.pr.qed();
          },
          hold: 3000,
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-reasons',
      kind: 'blanks',
      title: 'Fill in the reasons',
      say: 'Fill in the missing reasons. Watch which rule takes a quantifier off and which one puts it back.',
      prompt:
        'Domain: the commits in a repository. $B(x)$: $x$ fixed a bug. $T(x)$: $x$ added a test. Argument: $\\exists x\\,(B(x) \\land T(x)) \\therefore \\exists x\\, B(x)$. Choose the reason for each blank line.',
      lines: [
        ['1.\\;\\; \\exists x\\,(B(x) \\land T(x)) \\qquad \\text{Hypothesis}'],
        [
          '2.\\;\\; (c \\text{ is a particular element}) \\land (B(c) \\land T(c)) \\qquad',
          {
            id: 'l2',
            chips: ['\\text{Existential instantiation, 1}', '\\text{Universal instantiation, 1}', '\\text{Existential generalization, 1}'],
            answer: '\\text{Existential instantiation, 1}',
            hint: 'This line removes an $\\exists$ and names a witness.',
          },
        ],
        [
          '3.\\;\\; c \\text{ is a particular element} \\qquad',
          { id: 'l3', chips: ['\\text{Simplification, 2}', '\\text{Hypothesis}', '\\text{Element definition}'], answer: '\\text{Simplification, 2}', hint: 'It is the left part of the “and” on line 2.' },
        ],
        ['4.\\;\\; (B(c) \\land T(c)) \\land (c \\text{ is a particular element}) \\qquad \\text{Commutative law, 2}'],
        ['5.\\;\\; B(c) \\land T(c) \\qquad \\text{Simplification, 4}'],
        [
          '6.\\;\\; B(c) \\qquad',
          { id: 'l6', chips: ['\\text{Simplification, 5}', '\\text{Conjunction, 5}', '\\text{Universal instantiation, 5}'], answer: '\\text{Simplification, 5}', hint: 'Keep the left side of an “and”.' },
        ],
        [
          '7.\\;\\; \\exists x\\, B(x) \\qquad',
          {
            id: 'l7',
            chips: ['\\text{Existential generalization, 3, 6}', '\\text{Universal generalization, 3, 6}', '\\text{Existential instantiation, 3, 6}'],
            answer: '\\text{Existential generalization, 3, 6}',
            hint: 'A particular element with property $B$ shows that some element has it.',
          },
        ],
      ],
      solution: [
        '**The completed proof.**',
        [
          '1. $\\exists x\\,(B(x) \\land T(x))$ (Hypothesis)',
          '2. ($c$ is a particular element) $\\land\\ (B(c) \\land T(c))$ (Existential instantiation, 1)',
          '3. $c$ is a particular element (Simplification, 2)',
          '4. $(B(c) \\land T(c)) \\land{}$ ($c$ is a particular element) (Commutative law, 2)',
          '5. $B(c) \\land T(c)$ (Simplification, 4)',
          '6. $B(c)$ (Simplification, 5)',
          '7. $\\exists x\\, B(x)$ (Existential generalization, 3, 6)',
        ].join('\n'),
        'Line 2 removes the $\\exists$ and names the witness $c$, a fresh name. Simplification keeps the left side of an “and”, so lines 3, 5 and 6 are simplifications (line 4 first swaps the sides with the commutative law).',
        'Line 7 puts an $\\exists$ back with existential generalization, which works for the particular element $c$. Universal generalization would be wrong: $c$ is particular.',
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'wrong-uses',
      title: 'Three invalid moves',
      scene(s) {
        const row = (y, label, tex, why, tex2) => {
          const dy = tex2 ? 54 : 0;
          return {
            label: s.text(label, { x: 70, y, size: 30, weight: 600, anchor: [0, 0.5], visible: false }),
            tex: s.tex(tex, { x: 70, y: y + 52, size: 34, anchor: [0, 0.5], visible: false }),
            tex2: tex2 && s.tex(tex2, { x: 110, y: y + 52 + dy, size: 34, anchor: [0, 0.5], visible: false }),
            why: s.text(why, { x: 70, y: y + 102 + dy, size: 30, width: 820, align: 'left', anchor: [0, 0.5], color: C.red, visible: false }),
          };
        };
        return {
          r1: row(65, 'Generalizing a particular element', 'P(s_7)\\ \\ \\therefore\\ \\forall x\\, P(x)', 'needs an arbitrary element'),
          r2: row(
            215,
            'Reusing a witness name',
            '\\exists x\\, A(x),\\ \\ \\exists x\\, G(x)\\ \\ \\therefore\\ A(\\part{c1}{c}),\\ \\ G(\\part{c2}{c})',
            'second witness needs a new name',
            '\\therefore\\ \\exists x\\,(A(x) \\land G(x))',
          ),
          r3: row(420, 'Generalizing a witness', '\\exists x\\, F(x)\\ \\ \\therefore\\ (c \\text{ particular}) \\land F(c)\\ \\ \\therefore\\ \\forall x\\, F(x)', '$c$ came from $\\exists$: particular'),
        };
      },
      steps: [
        {
          say: 'The most common mistake is generalizing from a particular element. Server $s_7${s seven} being patched says nothing about every server; universal generalization needs an arbitrary element.',
          do: async (s, o) => {
            await o.r1.label.fadeIn({ shift: [-10, 0] });
            await o.r1.tex.write();
            await s.strike(o.r1.tex, { color: 'red' });
            await o.r1.why.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'Second, reusing a name. Some user is an admin and some user is a guest, but naming both witnesses $c${c} claims that one user is both. Each existential instantiation needs a fresh name.',
          do: async (s, o) => {
            await o.r2.label.fadeIn({ shift: [-10, 0] });
            await o.r2.tex.write();
            await o.r2.tex2.write();
            await s.all(s.ring([o.r2.tex, 'c1'], { color: 'yellow' }), s.ring([o.r2.tex, 'c2'], { color: 'yellow' }));
            await s.all(s.strike(o.r2.tex, { color: 'red' }), s.strike(o.r2.tex2, { color: 'red' }));
            await o.r2.why.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'Third, a witness from existential instantiation is particular, so it can never be generalized to “for all”. One failed job does not mean every job failed.',
          do: async (s, o) => {
            await o.r3.label.fadeIn({ shift: [-10, 0] });
            await o.r3.tex.write();
            await s.strike(o.r3.tex, { color: 'red' });
            await o.r3.why.fadeIn();
          },
          hold: 3000,
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'try-wrong',
      kind: 'try',
      title: 'Spot the bad step',
      say: 'One of these lines breaks a rule. Check what kind of element each rule needs.',
      prompt: [
        'Which line of this proof is an invalid step?',
        [
          '1. $\\forall x\\,(P(x) \\to Q(x))$ (Hypothesis)',
          '2. $d$ is a particular element (Hypothesis)',
          '3. $P(d) \\to Q(d)$ (Universal instantiation, 1, 2)',
          '4. $P(d)$ (Hypothesis)',
          '5. $Q(d)$ (Modus ponens, 3, 4)',
          '6. $\\forall x\\, Q(x)$ (Universal generalization, 2, 5)',
        ].join('\n'),
      ].join('\n\n'),
      answer: { type: 'choice', value: 'l6' },
      choices: [
        { id: 'l3', label: 'Line 3', why: 'Universal instantiation works for any element already in the proof, particular ones included.' },
        { id: 'l5', label: 'Line 5', why: 'Lines 3 and 4 are exactly an implication and its hypothesis: modus ponens is fine.' },
        { id: 'l6', label: 'Line 6', why: '$d$ is particular (it came from a hypothesis), so universal generalization is not allowed. Existential generalization, $\\exists x\\, Q(x)$, would be.' },
        { id: 'none', label: 'Every line is correct', why: 'Line 6 generalizes a particular element to “for all”.' },
      ],
      hint: 'Which rule has a restriction on the element it uses, and does $d$ meet it?',
      solution: [
        'Lines 1 to 5 are correct. Line 6 applies universal generalization to $d$, but $d$ was named in a hypothesis, so it is particular.',
        'From $Q(d)$ the valid conclusion is $\\exists x\\, Q(x)$, by existential generalization.',
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'counterexample',
      title: 'Refuting with a small domain',
      scene(s) {
        const arg = s.tex(argTex(CX_HYPS.map((h) => h.tex), CX_CONCL.tex), { x: 480, y: 65, size: 34, visible: false });
        const ctx = s.text('domain: users · $A(x)$: $x$ is an admin · $G(x)$: $x$ is a guest', { x: 480, y: 120, size: 30, color: C.muted, visible: false });
        const cols = [A_, G_, and(A_, G_)];
        const g = grid(s, {
          x: 300,
          y: 300,
          rows: CX_USERS.map((u) => `\\text{${u}}`),
          cols: cols.map((f) => f.tex),
          cell: (i, j) => tv(cols[j].ev(envOf(CX, i))),
          size: 32,
          colW: [100, 100, 220],
          headW: 100,
          rowH: 60,
          visible: false,
        });
        const checks = [...CX_HYPS, CX_CONCL].map((st, k) =>
          s.tex(`${st.tex} = ${tv(st.ev(CX))}`, { x: 760, y: 230 + 58 * k, size: 30, color: k < 2 ? C.blue : C.red, visible: false }),
        );
        const stamp = s.stamp('invalid', { x: 760, y: 450, color: 'red', size: 34, rotate: -4 });
        return { arg, ctx, g, cols, checks, stamp };
      },
      steps: [
        {
          say: 'An invalid quantified argument is refuted the same way as before: one situation where every hypothesis is true and the conclusion is false. Take the argument behind the second mistake.',
          do: async (s, o) => {
            await o.arg.write();
            await o.ctx.fadeIn();
          },
        },
        {
          say: 'A situation is now a domain, plus a truth value for each predicate at each element. Two users are enough: one an admin, the other a guest.',
          do: async (s, o) => {
            await o.g.fadeIn();
            await o.g.fillCol(0);
            await o.g.fillCol(1);
          },
          hold: 2500,
        },
        {
          say: 'Both hypotheses hold, since each of the first two columns has a true cell.',
          do: async (s, o) => {
            await s.all(CX.dom.filter((e) => CX.val.A[e]).map((e) => o.g.hl(e, 0, 'blue')), CX.dom.filter((e) => CX.val.G[e]).map((e) => o.g.hl(e, 1, 'blue')));
            await s.stagger(o.checks.slice(0, 2).map((c) => () => c.fadeIn({ shift: [-10, 0] })), 450);
          },
        },
        {
          say: 'But no user is both: the last column is all false. So the conclusion is false, and the argument is invalid.',
          do: async (s, o) => {
            await o.g.fillCol(2);
            await o.g.hlCol(2, 'red');
            await o.checks[2].fadeIn({ shift: [-10, 0] });
            await o.stamp.slam();
          },
          hold: 3000,
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-counter',
      kind: 'workout',
      title: 'Build a counterexample',
      say: 'Your turn to refute one. Describe a small domain and the truth values that break the argument.',
      ...counterItem(TEMPLATES[0], CTX[0], false),
      rubric: [
        'Names a specific domain with a few elements.',
        'Says, for each element, whether each predicate is true or false.',
        'Checks that every hypothesis is true in that situation.',
        'Checks that the conclusion is false in that situation.',
      ],
      generate(rand) {
        return counterItem(rand.pick(TEMPLATES), rand.pick(CTX), rand() < 0.5);
      },
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'cp-arbitrary',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain the two restrictions in your own words.',
      prompt:
        'Why may universal generalization be applied only to an arbitrary element, and why must each use of existential instantiation introduce a new name? Give an example of what goes wrong in each case.',
      points: [
        'An arbitrary element has only the properties every element has, so what is proved about it holds for all elements.',
        'A particular element (a named one, or a witness) may have special properties; one patched server does not make every server patched.',
        'Existential instantiation only says some element has the property, so it must get its own fresh name.',
        'Reusing a name merges two witnesses: “some admin” and “some guest” would wrongly give “someone is both”.',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        return {
          items: [
            recapLine(s, '• Instantiation takes a quantifier off, generalization puts one back; between them, the old rules apply.', 110),
            recapLine(s, '• Universal instantiation and existential generalization work for any element.', 215),
            recapLine(s, '• Universal generalization needs an arbitrary element; existential instantiation needs a new name.', 320),
            recapLine(s, '• Invalid? Give a small domain where the hypotheses hold and the conclusion fails.', 425),
          ],
        };
      },
      steps: [
        {
          say: 'Instantiation takes a quantifier off and generalization puts one back on; in between, the propositional rules do the work.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Universal instantiation and existential generalization work for any element, arbitrary or particular.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Universal generalization needs an arbitrary element, and existential instantiation needs a fresh name.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'And to show an argument is invalid, build a small domain where the hypotheses hold and the conclusion fails. Next unit: proofs about numbers.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
