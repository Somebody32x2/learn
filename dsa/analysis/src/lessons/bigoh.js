import { h, p } from '../../../shared/ui/dom.js';
import { Scene } from '../../../shared/core/scene.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { T, RUN, G2, OH_CS, OMEGA_CS, witnessFrame, exprHtml, bigOhHtml, bigOh, bigOmega, sumOfCoefs, evalExpr } from '../model/asymptotic.js';

const section = (title) => h('h2', { class: 'reveal', html: title });

function witnessFigure() {
  let mode = 'oh';
  let c = 4;
  const stage = h('div', { class: 'stage' });
  const say = h('div', { class: 'caption', 'aria-live': 'polite' });
  const cBox = h('div');
  const view = new Scene(stage, { height: 380 });
  const draw = () => {
    const f = witnessFrame(mode, c);
    view.show(f);
    say.innerHTML = f.caption;
  };
  const cs = () => (mode === 'oh' ? OH_CS : OMEGA_CS);
  const cTool = () => {
    cBox.replaceChildren(segmented(cs().map((v) => ({ value: v, label: `c = ${v}` })), c, (v) => ((c = v), draw()), { label: 'Constant c' }));
  };
  const modeTool = segmented([{ value: 'oh', label: 'Big-Oh' }, { value: 'omega', label: 'Big-Omega' }], mode, (v) => {
    mode = v;
    if (!cs().includes(c)) c = cs()[0];
    cTool();
    draw();
  }, { label: 'Bound' });
  cTool();
  const fig = figure(
    { title: `f(n) = ${exprHtml(RUN)} against c\u00b7n\u00b2`, wide: true, tools: [modeTool, cBox], note: 'Outlined curve: f(n). Dark curve: c\u00b7n\u00b2. The vertical line marks n\u2080, from where the bound holds for good.' },
    stage,
    say,
  );
  draw();
  return fig;
}

/* ---------- checkpoint ---------- */

const qF = [T(4, 3), T(100, 2), T(7, 1, 1), T(9)];
const qSum = sumOfCoefs(qF);
const q2 = [T(2, 1), T(6)];
const q2n0 = bigOh(q2, [T(1, 1)], 3);
const qOm = [T(1, 2), T(5, 1)];
const qMix = [T(5, 1, 1), T(3, 2), T(1, 0, 0, 2)];

const quiz = [
  {
    type: 'mcq',
    id: 'bigoh.simplest',
    prompt: `What is the simplest big-Oh class of f(n) = ${exprHtml(qF)}?`,
    choices: [bigOhHtml(qF), 'O(4n<sup>3</sup>)', 'O(n<sup>3</sup> + n<sup>2</sup>)', 'O(n<sup>2</sup>)'],
    answer: 0,
    explain: `Drop the lower-order terms and the constant factor: <b>${bigOhHtml(qF)}</b>. O(4n<sup>3</sup>) and O(n<sup>3</sup> + n<sup>2</sup>) are true but not simplest. And 100n<sup>2</sup> loses to 4n<sup>3</sup> once n &gt; 25.`,
  },
  {
    type: 'input',
    id: 'bigoh.sumcoef',
    prompt: `Show ${exprHtml(qF)} is O(n<sup>3</sup>) with n<sub>0</sub> = 1. What is the smallest c the sum-of-coefficients trick gives?`,
    answers: [String(qSum.c)],
    placeholder: 'c',
    explain: `For n \u2265 1, each of n<sup>2</sup>, n log n and 1 is at most n<sup>3</sup>, so f(n) \u2264 (4 + 100 + 7 + 9)n<sup>3</sup> = <b>${qSum.c}</b>n<sup>3</sup>. Not the smallest c that works, but a valid witness with no algebra.`,
  },
  {
    type: 'input',
    id: 'bigoh.n0',
    prompt: `f(n) = ${exprHtml(q2)} and c = 3. What is the smallest n<sub>0</sub> with f(n) \u2264 3n for all n \u2265 n<sub>0</sub>?`,
    answers: [String(q2n0)],
    placeholder: 'n0',
    explain: `2n + 6 \u2264 3n exactly when n \u2265 6, so n<sub>0</sub> = <b>${q2n0}</b>. At n = ${q2n0 - 1}: ${evalExpr(q2, q2n0 - 1)} &gt; ${3 * (q2n0 - 1)}.`,
  },
  {
    type: 'mcq',
    id: 'bigoh.theta',
    prompt: `Which statement about f(n) = ${exprHtml(qOm)} is true?`,
    choices: ['f(n) is \u0398(n<sup>2</sup>)', 'f(n) is O(n) ', 'f(n) is \u03a9(n<sup>3</sup>)', 'f(n) is \u0398(n)'],
    answer: 0,
    explain: `f(n) \u2265 n<sup>2</sup> for all n \u2265 1 (c = 1, n<sub>0</sub> = ${bigOmega(qOm, G2, 1)}), and f(n) \u2264 6n<sup>2</sup> for n \u2265 1. Both bounds hold with g = n<sup>2</sup>, so it is <b>\u0398(n<sup>2</sup>)</b>.`,
  },
  {
    type: 'mcq',
    id: 'bigoh.mixed',
    prompt: `Simplest big-Oh of ${exprHtml(qMix)}?`,
    choices: ['O(n<sup>2</sup>)', bigOhHtml(qMix), 'O(n log n)', 'O(n<sup>2</sup> \u00b7 2<sup>n</sup>)'],
    answer: 1,
    explain: `Any exponential a<sup>n</sup> with a &gt; 1 outgrows every polynomial, so 2<sup>n</sup> dominates: <b>${bigOhHtml(qMix)}</b>.`,
  },
];

export default {
  id: 'bigoh',
  title: 'Big-Oh, Omega, Theta',
  group: 'Asymptotic analysis',
  blurb: 'Bound a function by c\u00b7g(n) from some n\u2080 on: pick c, find n\u2080 on the plot, and learn the rules that let you skip the algebra.',
  quiz,
  render(root) {
    root.append(
      p('The last chapter compared shapes by eye. To compare them with confidence we need a definition that ignores constant factors (they depend on the machine) and small inputs (they finish fast anyway), and keeps only the shape.'),
    );
    root.append(section('Big-Oh: an upper bound'));
    root.append(
      p('Let f(n) and g(n) map nonnegative integers to real numbers. f(n) is <b>O(g(n))</b> if there is a real constant <b>c &gt; 0</b> and an integer constant <b>n<sub>0</sub> \u2265 1</b> such that f(n) \u2264 c\u00b7g(n) for every n \u2265 n<sub>0</sub>.'),
      p('Read it as: from n<sub>0</sub> on, f never climbs above some fixed multiple of g. To prove a big-Oh claim you show one pair (c, n<sub>0</sub>), a <b>witness</b>. Try it below with f(n) = 3n\u00b2 + 10n + 25 and g(n) = n\u00b2.'),
      witnessFigure(),
      p('With c = 3 there is no n<sub>0</sub>: c\u00b7n\u00b2 must beat the leading coefficient, not just match it. Every c larger than 3 works, with a smaller n<sub>0</sub> the larger c is. There is no single right witness.'),
    );
    root.append(section('Big-Omega and big-Theta'));
    root.append(
      p('Flip the inequality. f(n) is <b>\u03a9(g(n))</b> if there are c &gt; 0 and n<sub>0</sub> \u2265 1 with f(n) \u2265 c\u00b7g(n) for all n \u2265 n<sub>0</sub>: f grows <em>at least</em> as fast as g. Switch the figure to Big-Omega: c = 3 works from n = 1, while c = 4 fails, because 4n\u00b2 overtakes f.'),
      p('f(n) is <b>\u0398(g(n))</b> if it is both O(g(n)) and \u03a9(g(n)): there are c\u2032, c\u2033 &gt; 0 and n<sub>0</sub> with c\u2032g(n) \u2264 f(n) \u2264 c\u2033g(n) for n \u2265 n<sub>0</sub>. Our f is \u0398(n\u00b2): it is pinned between 3n\u00b2 and 4n\u00b2 from n = 13 on.'),
    );
    root.append(section('Rules that skip the algebra'));
    root.append(
      h('ol', { class: 'steps reveal', html: `
        <li><b>Constant factors drop.</b> If f(n) is O(g(n)), so is a\u00b7f(n) for any constant a &gt; 0.</li>
        <li><b>Polynomials keep their degree.</b> A polynomial of degree d with positive leading coefficient is \u0398(n<sup>d</sup>). For O(n<sup>d</sup>), take c = the sum of the absolute values of the coefficients and n<sub>0</sub> = 1.</li>
        <li><b>Sums keep the faster term.</b> If f is O(h) and g is O(h), then f + g is O(h); lower-order terms vanish.</li>
        <li><b>Products multiply.</b> If f is O(a) and g is O(b), then f\u00b7g is O(a\u00b7b): a loop of n rounds doing O(log n) work each is O(n log n).</li>
        <li><b>Order of growth.</b> For any constants x &gt; 0, d &gt; 0 and b &gt; 1: log<sup>x</sup> n is O(n<sup>d</sup>), and n<sup>d</sup> is O(b<sup>n</sup>). Logarithm bases do not matter either: log<sub>a</sub> n = log<sub>2</sub> n / log<sub>2</sub> a, a constant factor.</li>` }),
      callout('key', 'Say the simplest, tightest thing', `It is true that 3n\u00b2 + 10n + 25 is O(n\u2075), but it says almost nothing. Report the smallest class that holds, written without constants or lower terms: ${bigOhHtml(RUN)}, not O(3n\u00b2 + 10n).`),
    );
    root.append(checkpoint(quiz));
  },
};
