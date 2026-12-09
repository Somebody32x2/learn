/**
 * Kleene's theorem, regular expression → NFA (pure, no DOM). Lecture: ldm/lectures/kleene.js; tests:
 * ldm/tests/kleene.test.js. Machines are in the automata.js shape (S, Σ, f, s0, F); no empty moves anywhere:
 * every case glues machines with `link`.
 *
 *   link(M, s, t)                 s gets a copy of every move leaving t, and s becomes final if t is final
 *   emptyNFA(Σ, s)                ∅: one start state, not final, no moves
 *   lambdaNFA(Σ, s)               λ: one start state, final, no moves
 *   symNFA(Σ, c, s, t)            c: s --c--> t, t final
 *   concatNFA(MA, MB)             AB: finals = F_B; link every final of M_A to s_B (so s_A copies s_B's moves
 *                                 only if s_A is final in M_A, and M_A's finals stay final only if s_B is final)
 *   unionNFA(MA, MB, s)           A ∪ B: fresh start s linked to s_A and to s_B (final iff either start is)
 *   plusNFA(MA)                   A+: link every final of M_A back to s_A
 *   starNFA(MA, s)                A*: fresh start s, final, linked to s_A of M_{A+} (λ ∪ A+)
 *   trim(M)                       drop the states no run reaches (the old starts after AB, A ∪ B, A*)
 *   toNFA(ast, { alphabet, trim, fresh, record })   the construction by structural induction; record collects
 *                                 { ast, M } for every subexpression, innermost first
 *   shortcutConcat(MA, MB)        WRONG AB: s_A copies s_B's moves even when s_A is not final
 *   mergeStarts(MA, MB, m)        WRONG A ∪ B: glue s_A and s_B into one state m
 *   addedEdges(before, after)     edges of `after` (automata.edges shape) whose state pair is new
 *   firstWrong(M, ast, n)         shortest string ≤ n where L(M) and L(ast) differ, or null
 *   EXAMPLE, LINK_DEMO, LINK_TRY, SHORTCUT, A_STAR_B, UNION_DEMO, MERGE_TRY, CONVERSE, ...: the lecture's machines
 */
import { machine, accepts, language, reachableStates, sameLanguage, strings, edges } from './automata.js';
import { parse, lang, matches } from './regex.js';

export const AB = ['a', 'b'];

/** Name generator: q0, q1, … */
export function freshNames(prefix = 'q', from = 0) {
  let n = from;
  return () => `${prefix}${n++}`;
}

const moves = (M, s) => Object.fromEntries(M.alphabet.map((a) => [a, [...M.delta[s][a]]]));
const byOrder = (states, xs) => states.filter((q) => xs.includes(q));

/** One machine from disjoint parts: their moves, the given states (fresh ones have no moves yet), start and finals. */
function combine(parts, { states, start, finals }) {
  const seen = new Set();
  for (const M of parts) for (const q of M.states) {
    if (seen.has(q)) throw new Error(`kleene: state ${q} occurs in two machines`);
    seen.add(q);
  }
  const alphabet = parts[0].alphabet;
  for (const M of parts) if (M.alphabet.join() !== alphabet.join()) throw new Error('kleene: machines over different alphabets');
  const delta = {};
  for (const M of parts) for (const q of M.states) delta[q] = moves(M, q);
  return machine({ states, alphabet, start, finals: byOrder(states, finals), delta });
}

export function link(M, s, t) {
  const delta = Object.fromEntries(M.states.map((q) => [q, q === s ? Object.fromEntries(M.alphabet.map((a) => [a, [...M.delta[s][a], ...M.delta[t][a]]])) : moves(M, q)]));
  const finals = M.finals.includes(t) ? byOrder(M.states, [...M.finals, s]) : M.finals;
  return machine({ ...M, finals, delta });
}

export const emptyNFA = (alphabet, s) => machine({ states: [s], alphabet, start: s, finals: [] });
export const lambdaNFA = (alphabet, s) => machine({ states: [s], alphabet, start: s, finals: [s] });
export function symNFA(alphabet, c, s, t) {
  if (!alphabet.includes(c)) throw new Error(`kleene: symbol ${c} not in the alphabet`);
  return machine({ states: [s, t], alphabet, start: s, finals: [t], delta: { [s]: { [c]: [t] } } });
}

export function concatNFA(MA, MB) {
  let M = combine([MA, MB], { states: [...MA.states, ...MB.states], start: MA.start, finals: MB.finals });
  for (const f of MA.finals) M = link(M, f, MB.start);
  return M;
}

export function unionNFA(MA, MB, s) {
  const M = combine([MA, MB], { states: [s, ...MA.states, ...MB.states], start: s, finals: [...MA.finals, ...MB.finals] });
  return link(link(M, s, MA.start), s, MB.start);
}

export function plusNFA(MA) {
  let M = MA;
  for (const f of MA.finals) M = link(M, f, MA.start);
  return M;
}

export function starNFA(MA, s) {
  const P = plusNFA(MA);
  const M = combine([P], { states: [s, ...P.states], start: s, finals: [s, ...P.finals] });
  return link(M, s, P.start);
}

export function trim(M) {
  const keep = reachableStates(M);
  const delta = Object.fromEntries(keep.map((q) => [q, moves(M, q)]));
  return machine({ states: keep, alphabet: M.alphabet, start: M.start, finals: byOrder(keep, M.finals), delta });
}

export function toNFA(ast, { alphabet = AB, trim: doTrim = false, fresh = freshNames(), record } = {}) {
  function go(n) {
    let M;
    switch (n.t) {
      case 'empty': M = emptyNFA(alphabet, fresh()); break;
      case 'lambda': M = lambdaNFA(alphabet, fresh()); break;
      case 'sym': { const s = fresh(); M = symNFA(alphabet, n.c, s, fresh()); break; }
      case 'cat': { const A = go(n.a); M = concatNFA(A, go(n.b)); break; }
      case 'union': { const A = go(n.a); const B = go(n.b); M = unionNFA(A, B, fresh()); break; }
      case 'plus': M = plusNFA(go(n.a)); break;
      case 'star': { const A = go(n.a); M = starNFA(A, fresh()); break; }
      default: throw new Error(`kleene: unknown node ${n.t}`);
    }
    if (doTrim) M = trim(M);
    record?.push({ ast: n, M });
    return M;
  }
  return go(ast);
}

export function shortcutConcat(MA, MB) {
  const M = concatNFA(MA, MB);
  const delta = Object.fromEntries(M.states.map((q) => [q, moves(M, q)]));
  for (const a of M.alphabet) delta[MA.start][a].push(...M.delta[MB.start][a]);
  return machine({ ...M, delta });
}

export function mergeStarts(MA, MB, m) {
  const ren = (q) => (q === MA.start || q === MB.start ? m : q);
  const states = [m, ...MA.states.filter((q) => q !== MA.start), ...MB.states.filter((q) => q !== MB.start)];
  const delta = Object.fromEntries(states.map((q) => [q, Object.fromEntries(MA.alphabet.map((a) => [a, []]))]));
  for (const M of [MA, MB]) for (const q of M.states) for (const a of M.alphabet) delta[ren(q)][a].push(...M.delta[q][a].map(ren));
  return machine({ states, alphabet: MA.alphabet, start: m, finals: [...new Set([...MA.finals, ...MB.finals].map(ren))], delta });
}

export function addedEdges(before, after) {
  const old = new Set(edges(before).map(([s, t]) => `${s}>${t}`));
  return edges(after).filter(([s, t]) => !old.has(`${s}>${t}`));
}

export const firstWrong = (M, ast, n = 7) => strings(M.alphabet, n).find((x) => accepts(M, x) !== matches(ast, x)) ?? null;

/** Throws unless M recognizes L(ast) on every string of length ≤ n. */
function check(M, text, n = 8) {
  const bad = firstWrong(M, parse(text), n);
  if (bad !== null) throw new Error(`kleene: machine for ${text} is wrong on "${bad}"`);
  return M;
}
const claim = (ok, what) => {
  if (!ok) throw new Error(`kleene: ${what}`);
};

// ---------------------------------------------------------------- base cases
export const BASE = {
  empty: check(emptyNFA(AB, 'q0'), '∅'),
  lambda: check(lambdaNFA(AB, 'q0'), 'λ'),
  sym: check(symNFA(AB, 'a', 'q0', 'q1'), 'a'),
};

// ---------------------------------------------------------------- link: a demo and a quiz machine
const LD = machine({ states: ['s', 't', 'u', 'v'], alphabet: AB, start: 's', finals: ['t'], delta: { s: { b: 'v' }, t: { a: 't', b: 'u' } } });
export const LINK_DEMO = { before: LD, after: link(LD, 's', 't') };
LINK_DEMO.added = addedEdges(LINK_DEMO.before, LINK_DEMO.after);
claim(LINK_DEMO.after.finals.includes('s') && LINK_DEMO.after.delta.s.b.join() === 'u,v' && LINK_DEMO.after.delta.s.a.join() === 't', 'link demo: s keeps b→v, gains a→t, b→u, turns final');

const LT = machine({ states: ['p', 'q', 'r'], alphabet: AB, start: 'p', finals: ['r'], delta: { p: { a: 'q' }, r: { a: 'r', b: 'q' } } });
export const LINK_TRY = { before: LT, after: link(LT, 'p', 'r') };
claim(LINK_TRY.after.delta.p.a.join() === 'q,r' && LINK_TRY.after.delta.p.b.join() === 'q' && LINK_TRY.after.finals.includes('p'), 'link quiz answer');

// ---------------------------------------------------------------- the running example (ab)* ∪ ab
export const EXAMPLE_TEXT = '(ab)* ∪ ab';
const exRecord = [];
const exAst = parse(EXAMPLE_TEXT);
const exM = check(toNFA(exAst, { trim: true, record: exRecord }), EXAMPLE_TEXT);
const exFull = check(toNFA(exAst), EXAMPLE_TEXT);
// record: a, b, ab, (ab)*, a, b, ab, union
const [rA, rB, rAB, rStar, , , rAB2] = exRecord.map((r) => r.M);
const exUnionRaw = unionNFA(rStar, rAB2, exM.start);
const HAND = machine({ states: ['x', 'y'], alphabet: AB, start: 'x', finals: ['x'], delta: { x: { a: 'y' }, y: { b: 'x' } } });
export const EXAMPLE = {
  text: EXAMPLE_TEXT, ast: exAst, record: exRecord,
  star: rStar, word: rAB2, raw: exUnionRaw, M: exM,
  size: exM.states.length, fullSize: exFull.states.length,
  hand: check(HAND, EXAMPLE_TEXT), handSize: HAND.states.length,
};
claim(EXAMPLE.size === 5 && EXAMPLE.fullSize === 10 && EXAMPLE.handSize === 2, 'example sizes: 5 after erasing, 10 without, hand-built 2');
claim(sameLanguage(EXAMPLE.M, HAND) === null, 'constructed and hand-built agree');
claim(EXAMPLE.raw.finals.includes(EXAMPLE.raw.start) && rStar.finals.includes(rStar.start), 'fresh union start is final because (ab)* has a final start');

// ---------------------------------------------------------------- AB: a · b, then the shortcut trap
export const CONCAT = { A: rA, B: rB, M: concatNFA(rA, rB), trimmed: check(trim(concatNFA(rA, rB)), 'ab') };
CONCAT.added = addedEdges(combine([rA, rB], { states: [...rA.states, ...rB.states], start: rA.start, finals: [...rA.finals, ...rB.finals] }), CONCAT.M);
CONCAT.dropped = CONCAT.M.states.filter((q) => !CONCAT.trimmed.states.includes(q));
claim(CONCAT.dropped.join() === rB.start && language(CONCAT.trimmed, 4).join() === 'ab', 'a·b: only s_B is erased and the language is {ab}');
claim(sameLanguage(CONCAT.trimmed, rAB) === null, 'a·b matches the example record');

const wrong = shortcutConcat(rA, rB);
export const SHORTCUT = { M: wrong, edge: addedEdges(CONCAT.M, wrong), witness: firstWrong(trim(wrong), parse('ab')) };
claim(SHORTCUT.witness === 'b' && accepts(wrong, 'b') && !matches(parse('ab'), 'b'), 'shortcut accepts b');
claim(!rA.finals.includes(rA.start), 's_A of M_a is not final');

const asRec = [];
const asM = check(toNFA(parse('a*b'), { trim: true, record: asRec }), 'a*b');
const asA = asRec.find((r) => r.ast.t === 'star').M;
const asB = asRec.at(-2).M;
export const A_STAR_B = {
  A: asA, B: asB, M: asM,
  before: combine([asA, asB], { states: [...asA.states, ...asB.states], start: asA.start, finals: [...asA.finals, ...asB.finals] }),
  raw: concatNFA(asA, asB),
};
A_STAR_B.added = addedEdges(A_STAR_B.before, A_STAR_B.raw);
claim(asA.finals.includes(asA.start) && A_STAR_B.raw.delta[asA.start].b.length === 1 && accepts(asM, 'b'), 'a*b: s_A is final, so it copies the b-move, and b is accepted');

// ---------------------------------------------------------------- A ∪ B: fresh start, and the merge trap
const uA = machine({ states: ['h'], alphabet: AB, start: 'h', finals: ['h'], delta: { h: { a: 'h' } } });
const uB = symNFA(AB, 'b', 'p0', 'p1');
const uM = check(unionNFA(uA, uB, 'n'), 'a* ∪ b');
const uMerged = mergeStarts(uA, uB, 'm');
export const UNION_DEMO = {
  A: check(uA, 'a*'), B: check(uB, 'b'), M: uM, trimmed: trim(uM),
  added: addedEdges(combine([uA, uB], { states: ['n', 'h', 'p0', 'p1'], start: 'n', finals: ['h', 'p1'] }), uM),
  merged: uMerged, witness: firstWrong(uMerged, parse('a* ∪ b')),
};
claim(UNION_DEMO.witness === 'ab' && accepts(uMerged, 'ab') && uM.finals.includes('n'), 'merging a* and b accepts ab; the fresh start is final');
claim(sameLanguage(UNION_DEMO.trimmed, uM) === null && UNION_DEMO.trimmed.states.length === 3, 'a* ∪ b: three states after erasing p0');

const mA = machine({ states: ['x', 'y'], alphabet: AB, start: 'x', finals: ['x'], delta: { x: { a: 'y' }, y: { b: 'x' } } });
const mB = symNFA(AB, 'b', 'z0', 'z1');
const mMerged = mergeStarts(mA, mB, 'm');
const mAst = parse('(ab)* ∪ b');
export const MERGE_TRY = { A: check(mA, '(ab)*'), B: check(mB, 'b'), merged: mMerged, union: check(unionNFA(mA, mB, 'n'), '(ab)* ∪ b'), ast: mAst };
MERGE_TRY.witness = firstWrong(mMerged, mAst);
MERGE_TRY.choices = [MERGE_TRY.witness, 'ab', 'b', 'aba'].map((x) => ({ x, merged: accepts(mMerged, x), inL: matches(mAst, x) }));
claim(MERGE_TRY.witness === 'abb' && MERGE_TRY.choices.filter((c) => c.merged && !c.inL).length === 1, 'merge quiz: exactly one choice exposes the merge');

// ---------------------------------------------------------------- A+ and A* for A = ab
const plus = plusNFA(rAB);
export const STAR = { A: rAB, plus: check(plus, '(ab)+'), raw: starNFA(rAB, rStar.start), M: rStar };
STAR.plusAdded = addedEdges(rAB, plus);
STAR.dropped = STAR.raw.states.filter((q) => !rStar.states.includes(q));
claim(sameLanguage(trim(STAR.raw), rStar) === null && STAR.dropped.join() === rAB.start, '(ab)*: only the old start is erased');

// ---------------------------------------------------------------- the converse: read an expression off a machine
const CV = machine({ states: ['p', 'q'], alphabet: AB, start: 'p', finals: ['q'], delta: { p: { a: 'p', b: 'q' }, q: { a: 'p' } } });
export const CONVERSE = { M: CV, text: '(a ∪ ba)*b', ast: parse('(a ∪ ba)*b') };
check(CV, CONVERSE.text);
CONVERSE.short = lang(CONVERSE.ast, AB, 3);
claim(CONVERSE.short.join() === 'b,ab,aab,bab', 'converse: the short strings');

// ---------------------------------------------------------------- workout: sizes of constructed machines
export const WORKOUT_SHAPES = ['P*Q', '(PQ)*', 'P* ∪ QR', '(P ∪ Q)R*', 'P(QR)*', '(P ∪ QR)*', 'P+Q ∪ R', '(PQ ∪ R)*'];
/** The construction for one expression: the machine after erasing, the size without erasing, and every step. */
export function construction(text) {
  const ast = parse(text);
  const record = [];
  const M = check(toNFA(ast, { trim: true, record }), text);
  return { ast, M, record, fullSize: toNFA(ast).states.length };
}
