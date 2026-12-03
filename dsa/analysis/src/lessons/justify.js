import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { isPrime, firstCounterexample, holdsFrom, EULER, oddSquareFrames, invariantFrames, positionOfSmallest } from '../model/justify.js';

const section = (title) => h('h2', { class: 'reveal', html: title });

const ODD_N = 6;
const INV_A = [14, 9, 17, 6, 11, 8];

function oddFigure() {
  const host = h('div');
  const fig = figure({ title: '1 + 3 + 5 + \u2026 + (2n \u2212 1) = n\u00b2, one L at a time', note: 'Blue: the odd number just added, laid as an L around the previous square.' }, host);
  new Player(host, { frames: oddSquareFrames(ODD_N), view: { height: 240 } });
  return fig;
}

function invariantFigure() {
  const host = h('div');
  const fig = figure({ title: 'A loop invariant, checked every time round', wide: true, note: 'Blue: the part A[0..j \u2212 1] already looked at. Green, tagged m: the smallest of that part so far.' }, host);
  new Player(host, { frames: invariantFrames(INV_A), view: { height: 160 } });
  return fig;
}

const euler = firstCounterexample((n) => isPrime(EULER(n)), 0, 100);

/* ---------- checkpoint ---------- */

const qClaim = (n) => 2 ** n > n ** 3;
const qFrom = holdsFrom(qClaim, 200);
const Q_POLY = (n) => n * n - n + 11;
const qCounter = firstCounterexample((n) => isPrime(Q_POLY(n)), 1, 100);
const qInv = positionOfSmallest([5, 3, 8, 1, 4]);

const quiz = [
  {
    type: 'input',
    id: 'justify.counter',
    prompt: 'Claim: "for every n \u2265 1, n<sup>2</sup> \u2212 n + 11 is prime." Give the smallest n \u2265 1 that disproves it.',
    answers: [String(qCounter)],
    placeholder: 'n',
    explain: `n = 1, 2, 3, \u2026 give ${Array.from({ length: qCounter - 1 }, (_, k) => Q_POLY(k + 1)).join(', ')}: all prime. At n = <b>${qCounter}</b> it is ${Q_POLY(qCounter)} = ${qCounter} \u00b7 ${Q_POLY(qCounter) / qCounter}. One counterexample is enough to refute a "for every" claim.`,
  },
  {
    type: 'input',
    id: 'justify.base',
    prompt: 'You want to prove "2<sup>n</sup> &gt; n<sup>3</sup> for all n \u2265 k" by induction. What is the smallest k that makes the claim true?',
    answers: [String(qFrom)],
    placeholder: 'k',
    explain: `At n = ${qFrom - 1}: 2<sup>${qFrom - 1}</sup> = ${2 ** (qFrom - 1)} \u2264 ${(qFrom - 1) ** 3}. At n = ${qFrom}: ${2 ** qFrom} &gt; ${qFrom ** 3}, and it stays true. So the base case is n = <b>${qFrom}</b>.`,
  },
  {
    type: 'mcq',
    id: 'justify.contra',
    prompt: 'To prove "if n<sup>2</sup> is even, then n is even" by contrapositive, which statement do you prove?',
    choices: ['If n is odd, then n<sup>2</sup> is odd', 'If n is even, then n<sup>2</sup> is even', 'If n<sup>2</sup> is odd, then n is odd', 'n<sup>2</sup> is even and n is odd'],
    answer: 0,
    explain: 'The contrapositive of "if p then q" is "if not q then not p": here, if n is odd then n<sup>2</sup> is odd. That follows from (2k + 1)<sup>2</sup> = 2(2k<sup>2</sup> + 2k) + 1. The second choice is the converse, which proves nothing about the original.',
  },
  {
    type: 'mcq',
    id: 'justify.invariant',
    prompt: 'positionOfSmallest runs on [5, 3, 8, 1, 4]. At the top of the iteration with j = 3, what is m?',
    choices: ['1', '0', '3', '2'],
    answer: 0,
    explain: `The invariant says A[m] is the smallest of A[0..2] = 5, 3, 8, so m = <b>${qInv.steps.find((s) => s.j === 3).m}</b> (the 3). The 1 at index 3 has not been looked at yet.`,
  },
];

export default {
  id: 'justify',
  title: 'Justification techniques',
  group: 'Asymptotic analysis',
  blurb: 'Counterexamples, contrapositive and contradiction, induction pictured as growing squares, and loop invariants checked on every pass.',
  quiz,
  render(root) {
    root.append(
      p('A claim like "this algorithm is correct" or "this loop runs in O(n) time" needs a <b>justification</b>: an argument that leaves no room for doubt. A few patterns cover nearly every argument in this course.'),
    );
    root.append(section('By example, and by counterexample'));
    root.append(
      p('"There exists" claims are proved by exhibiting one example. "For every" claims are the opposite: no number of examples proves them, but a single <b>counterexample</b> refutes them.'),
      p(`Take n\u00b2 + n + 41. It is prime at n = 0, 1, 2, and keeps being prime for a long while, so testing a handful of values would suggest "always prime." It fails first at n = <b>${euler}</b>, where it equals ${EULER(euler)} = ${euler + 1} \u00b7 ${EULER(euler) / (euler + 1)}. Many confirming cases are not a proof.`),
    );
    root.append(section('Contrapositive and contradiction'));
    root.append(
      p('"If p then q" is logically the same as its <b>contrapositive</b>, "if not q then not p", and the second is sometimes much easier. To show "if x + y \u2265 10 then x \u2265 5 or y \u2265 5": suppose instead that x &lt; 5 and y &lt; 5. Adding them, x + y &lt; 10. Done, with no case analysis.'),
      p('A proof by <b>contradiction</b> assumes the claim is false and derives something impossible. Example: there is no largest prime. Suppose p<sub>1</sub>, \u2026, p<sub>k</sub> were all of them; then p<sub>1</sub>\u00b7\u2026\u00b7p<sub>k</sub> + 1 leaves remainder 1 when divided by every one, so its prime factors are missing from the list: a contradiction.'),
    );
    root.append(section('Induction'));
    root.append(
      p('To show a claim q(n) for every n \u2265 1, show two things. <b>Base case</b>: q(1) is true. <b>Inductive step</b>: if q(j) is true for every j &lt; n, then q(n) is true. Like dominoes, the first falls and each knocks over the next.'),
      p('Claim: the sum of the first n odd numbers is n\u00b2. Base: 1 = 1\u00b2. Step: the first n \u2212 1 odd numbers sum to (n \u2212 1)\u00b2 by assumption; adding the n-th, 2n \u2212 1, gives (n \u2212 1)\u00b2 + 2n \u2212 1 = n\u00b2. The picture shows why: each odd number is exactly the L that grows a square by one.'),
      oddFigure(),
      callout('warn', 'Check the base case', 'An inductive step can hold while the claim is false everywhere, as in "n = n + 1 implies n + 1 = n + 2". Without a true base case, nothing falls. And the base case need not be 1: some claims start later, like 2<sup>n</sup> &gt; n<sup>3</sup>.'),
    );
    root.append(section('Loop invariants'));
    root.append(
      p('A loop is a kind of induction. A <b>loop invariant</b> is a statement L that is (1) true before the loop starts, (2) kept true by each iteration, and so (3) true when the loop ends, where it should give the result we want.'),
      p(`positionOfSmallest scans A with j from 1 to n \u2212 1, keeping m, the index of the smallest entry seen. The invariant at the top of each iteration: A[m] is the smallest of A[0..j \u2212 1]. When the loop ends with j = n, that range is the whole array.`),
      invariantFigure(),
    );
    root.append(checkpoint(quiz));
  },
};
