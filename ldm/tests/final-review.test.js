/**
 * The final review's answer keys (ldm/model/final-review.js), re-derived independently: counts by enumeration,
 * relation and graph facts by brute force over the definitions, machines and expressions against plain predicates on
 * every string up to length 10, Turing machines by a separate simulator, logic over every row / interpretation.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RC, REL, GR, AUT, CUM, leavesOf, verticesOf, noRepeatVowel, atLeastOne } from '../model/final-review.js';
import { accepts, strings, runDFA, isDFA } from '../model/automata.js';
import { parse as parseRe, matches } from '../model/regex.js';

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const B = ['0', '1'];
const AB = ['a', 'b'];
const ones = (x) => [...x].filter((c) => c === '1').length;
function* subsetsOf(xs, k, from = 0, acc = []) {
  if (acc.length === k) return yield acc;
  for (let i = from; i <= xs.length - (k - acc.length); i++) yield* subsetsOf(xs, k, i + 1, [...acc, xs[i]]);
}
const countSubsets = (xs, k, pred = () => true) => {
  let n = 0;
  for (const s of subsetsOf(xs, k)) if (pred(s)) n++;
  return n;
};
function* perms(xs) {
  if (xs.length <= 1) return yield xs.slice();
  for (let i = 0; i < xs.length; i++) for (const p of perms([...xs.slice(0, i), ...xs.slice(i + 1)])) yield [xs[i], ...p];
}
function* arrangements(xs, k) {
  if (k === 0) return yield [];
  for (let i = 0; i < xs.length; i++) for (const rest of arrangements([...xs.slice(0, i), ...xs.slice(i + 1)], k - 1)) yield [xs[i], ...rest];
}
const allWords = (alpha, n) => (n === 0 ? [''] : allWords(alpha, n - 1).flatMap((w) => alpha.map((c) => w + c)));
const hasEdge = (E, a, b) => E.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
const connectedSub = (V, E) => {
  if (V.length <= 1) return true;
  const seen = new Set([V[0]]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const [a, b] of E) if (V.includes(a) && V.includes(b) && seen.has(a) !== seen.has(b)) (seen.add(a), seen.add(b), (grew = true));
  }
  return seen.size === V.length;
};

// ================================================================ RC

test('RC: the recursive sets', () => {
  // S: 1, x → 2x, x → x + 3; independently by breadth-first search up to 60
  const S = new Set([1]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const x of [...S]) for (const y of [2 * x, x + 3]) if (y <= 60 && !S.has(y)) (S.add(y), (grew = true));
  }
  assert.ok(!S.has(RC.S_NEVER) && RC.S_CANDS.filter((x) => x !== RC.S_NEVER).every((x) => S.has(x)));
  assert.ok([...S].every((x) => x % 3 !== 0));
  assert.deepEqual([...RC.S_LEVELS[2]].sort((a, b) => a - b), [1, 2, 4, 5, 7, 8]);
  assert.ok(!RC.S_LEVELS[2].includes(RC.S_NOT2) && RC.S_IN2.cands.filter((x) => x !== RC.S_NOT2).every((x) => RC.S_LEVELS[2].includes(x)));
  // P: every pair is (2i + 3j, 3i + 2j); (5, 0) is not of that form
  const P = new Set();
  for (const i of range(0, 10)) for (const j of range(0, 10)) P.add(`${2 * i + 3 * j},${3 * i + 2 * j}`);
  assert.ok(!P.has(RC.P_NOT.join(',')) && (RC.P_NOT[0] + RC.P_NOT[1]) % 5 === 0);
  assert.deepEqual(RC.P_LEVELS[2].map((p) => p.join(',')).sort(), ['0,0', '2,3', '3,2', '4,6', '5,5', '6,4']);
  // full binary trees after two rounds, and n = 2l − 1 on every tree from three rounds
  assert.equal(RC.T_COUNT2, 5);
  for (const t of RC.T_LEVELS[3]) assert.equal(verticesOf(t), 2 * leavesOf(t) - 1);
});

test('RC: every counting key equals a count by enumeration', () => {
  const { C: K, TEAM } = RC;
  assert.equal(allWords(B, 10).filter((x) => ones(x) >= 3).length, K.atLeast3.value);
  const ten = range(1, 10);
  let chaired = 0;
  for (const s of subsetsOf(ten, 4)) chaired += s.length;
  assert.equal(chaired, K.chair.value);
  assert.equal(range(1, 1000).filter((n) => n % 3 === 0 || n % 5 === 0 || n % 7 === 0).length, K.ie.value);
  // (2x − 3y)^8 expanded term by term over all 2^8 choices of a factor
  let coef = 0;
  for (let m = 0; m < 256; m++) {
    const ys = [...Array(8)].filter((_, i) => (m >> i) & 1).length;
    if (ys === 3) coef += 2 ** 5 * (-3) ** 3;
  }
  assert.equal(coef, K.coef.value);
  assert.ok(Math.ceil(K.months.value / 12) >= 5 && Math.ceil((K.months.value - 1) / 12) < 5);
  // the formulas behind the big counts, checked on small instances by enumeration
  const letters = 'abcdefg'.split('');
  const vowels = ['a', 'e'];
  const small = [...arrangements(letters, 4)].filter((w) => vowels.includes(w[0])).length;
  assert.equal(noRepeatVowel(letters.length, vowels.length, 4), small);
  assert.equal(K.vowel.value, noRepeatVowel(26, 5, 5));
  const syms = ['a', 'b', 'c', '1', '2'];
  assert.equal(atLeastOne(syms.length, 2, 4), allWords(syms, 4).filter((w) => /[12]/.test(w)).length);
  assert.equal(K.pass.value, atLeastOne(36, 10, 6));
  assert.equal(countSubsets(ten, 4, (s) => s.includes(1) || s.includes(2)), K.contains12.value);
  const twenty = range(1, 20);
  const pairFree = (s) => !s.some((x) => s.includes(21 - x));
  assert.ok(countSubsets(twenty, K.sum21.value - 1, pairFree) > 0, 'one fewer pick can avoid every pair');
  assert.equal(countSubsets(twenty, K.sum21.value, pairFree), 0, 'every 11-subset has a pair adding to 21');
  assert.equal(K.sumBinom.value, 3 ** 6);
  // the team problem: students 0…6 are CS majors, 7…11 math majors, Alice = 0, Bob = 7
  const S12 = range(0, 11);
  const cs = (x) => x < TEAM.cs;
  assert.equal(countSubsets(S12, 5), TEAM.a);
  assert.equal(countSubsets(S12, 5, (s) => s.some((x) => !cs(x))), TEAM.b);
  assert.equal(countSubsets(S12, 5, (s) => s.filter(cs).length === 3), TEAM.c);
  let photos = 0;
  for (const row of arrangements(S12, 5)) if (cs(row[0]) && cs(row[4])) photos++;
  assert.equal(photos, TEAM.d);
  assert.equal(countSubsets(S12, 5, (s) => s.includes(0) || s.includes(7)), TEAM.e);
});

test('RC: any 7 distinct integers have a sum or difference divisible by 10, and 6 may not', () => {
  const good = (s) => s.some((x, i) => s.slice(i + 1).some((y) => (x - y) % 10 === 0 || (x + y) % 10 === 0));
  assert.equal(countSubsets(range(0, 19), 7, (s) => !good(s)), 0);
  assert.ok(!good(RC.SIX));
  assert.equal(RC.HOLES.flat().sort((a, b) => a - b).join(), range(0, 9).join());
});

// ================================================================ REL

test('REL: properties, counts and classes by brute force', () => {
  const props = (A, R) => {
    const r = (x, y) => R.some(([a, b]) => a === x && b === y);
    return {
      refl: A.every((x) => r(x, x)),
      irr: A.every((x) => !r(x, x)),
      sym: A.every((x) => A.every((y) => !r(x, y) || r(y, x))),
      anti: A.every((x) => A.every((y) => x === y || !(r(x, y) && r(y, x)))),
      trans: A.every((x) => A.every((y) => A.every((z) => !(r(x, y) && r(y, z)) || r(x, z)))),
    };
  };
  const pick = (p) => ({ refl: p.refl, irr: p.irr, sym: p.sym, anti: p.anti, trans: p.trans });
  assert.deepEqual(pick(REL.R1P), props(REL.A4, REL.R1));
  assert.deepEqual(pick(REL.R2P), props(REL.A4, REL.R2));
  // counts over all 2^16 relations on four elements and 2^9 on three
  const A4 = [0, 1, 2, 3];
  const cells4 = A4.flatMap((x) => A4.map((y) => [x, y]));
  let refl = 0;
  let sym = 0;
  for (let m = 0; m < 2 ** 16; m++) {
    const has = (x, y) => (m >> (4 * x + y)) & 1;
    if (A4.every((x) => has(x, x))) refl++;
    if (A4.every((x) => A4.every((y) => has(x, y) === has(y, x)))) sym++;
  }
  assert.equal(refl, REL.COUNTS.refl4);
  assert.equal(sym, REL.COUNTS.sym4);
  assert.equal(cells4.length, 16);
  const A3 = [0, 1, 2];
  const cells3 = A3.flatMap((x) => A3.map((y) => [x, y]));
  let symAnti = 0;
  for (let m = 0; m < 512; m++) {
    const p = props(A3, cells3.filter((_, i) => (m >> i) & 1));
    if (p.sym && p.anti) symAnti++;
  }
  assert.equal(symAnti, REL.COUNTS.symAnti3);
  // the rule question: judged on a larger window
  const W = range(-15, 15);
  const equiv = Object.keys(REL.RULES).filter((k) => {
    const R = W.flatMap((x) => W.filter((y) => REL.RULES[k](x, y)).map((y) => [x, y]));
    const p = props(W, R);
    return p.refl && p.sym && p.trans;
  });
  assert.deepEqual(equiv, [REL.RULE_EQUIV]);
  // posets
  const div = (A) => A.flatMap((x) => A.filter((y) => y % x === 0).map((y) => [x, y]));
  const coversOf = (A) => div(A).filter(([x, y]) => x !== y && !A.some((z) => z !== x && z !== y && z % x === 0 && y % z === 0));
  assert.deepEqual(REL.POSET_INFO.covers, coversOf(REL.POSET));
  assert.equal(REL.D36_COVERS.length, coversOf(REL.D36).length);
  assert.deepEqual(REL.POSET_INFO.maximal, REL.POSET.filter((x) => !REL.POSET.some((y) => y !== x && y % x === 0)));
  assert.deepEqual(REL.MAXQ_MAX, REL.MAXQ.filter((x) => !REL.MAXQ.some((y) => y !== x && y % x === 0)));
  const sub = (x, y) => [...x].every((c) => y.includes(c));
  assert.ok(!sub(...REL.PSET_INC) && !sub(REL.PSET_INC[1], REL.PSET_INC[0]));
  // classes
  assert.deepEqual(REL.SAME1.map((c) => c.length), [1, 4, 6, 4, 1]);
  assert.equal(REL.SAME1_CLASS.length, 6);
  for (const x of range(-30, 30)) for (const y of range(-30, 30)) assert.equal(REL.FIVE(x, y), (x - y) % 5 === 0);
  const P123 = REL.P123;
  const meet = P123.flatMap((x) => P123.filter((y) => REL.MEET(x, y)).map((y) => [x, y]));
  assert.deepEqual(pick(REL.MEET_P), props(P123, meet));
  assert.equal(REL.BOTH.length, 1);
});

// ================================================================ GR

test('GR: degree sequences and representations', () => {
  const graphical = (seq) => {
    const n = seq.length;
    const V = range(0, n - 1);
    const pairs = [...subsetsOf(V, 2)];
    for (let m = 0; m < 2 ** pairs.length; m++) {
      const E = pairs.filter((_, i) => (m >> i) & 1);
      const d = V.map((v) => E.filter((e) => e.includes(v)).length).sort((a, b) => b - a);
      if (d.join() === [...seq].sort((a, b) => b - a).join()) return true;
    }
    return false;
  };
  assert.ok(graphical(GR.HS_SEQ));
  assert.equal(GR.HS_EDGES * 2, GR.HS_SEQ.reduce((a, b) => a + b));
  assert.deepEqual(Object.keys(GR.SEQS).filter((k) => graphical(GR.SEQS[k])), [GR.SEQ_OK]);
  assert.equal(GR.MAT_EDGES, GR.MAT_G.E.length);
  assert.equal(GR.MAT_DEG2, GR.MAT_G.E.filter((e) => e.includes('v2')).length);
  assert.equal(GR.LIST_COMPS.length, 3);
});

test('GR: connectivity, Euler, Hamilton and isomorphism facts by brute force', () => {
  const kappa = (G) => {
    for (let k = 0; k < G.V.length - 1; k++) for (const cut of subsetsOf(G.V, k)) {
      const W = G.V.filter((v) => !cut.includes(v));
      if (!connectedSub(W, G.E)) return k;
    }
    return G.V.length - 1;
  };
  const lambda = (G) => {
    for (let k = 0; k <= G.E.length; k++) for (const cut of subsetsOf(G.E, k)) if (!connectedSub(G.V, G.E.filter((e) => !cut.includes(e)))) return k;
    return G.E.length;
  };
  assert.equal(kappa(GR.KK), GR.KK_KAPPA.k);
  assert.equal(lambda(GR.KK), GR.KK_LAMBDA.k);
  assert.equal(kappa(GR.FIG8), GR.FIG8_KAPPA.k);
  assert.equal(lambda(GR.FIG8), GR.FIG8_LAMBDA.k);
  assert.equal(lambda(GR.C5), 2);

  const validWalk = (G, w) => {
    const left = G.E.map((e) => [...e]);
    for (let i = 1; i < w.length; i++) {
      const j = left.findIndex((e) => hasEdge([e], w[i - 1], w[i]));
      if (j < 0) return false;
      left.splice(j, 1);
    }
    return left.length === 0;
  };
  assert.ok(validWalk(GR.E1, GR.E1_WALK.walk) && GR.E1_WALK.walk[0] === GR.E1_WALK.walk.at(-1));
  assert.ok(validWalk(GR.E2, GR.E2_WALK.walk) && GR.E2_WALK.walk[0] !== GR.E2_WALK.walk.at(-1));
  assert.ok(validWalk(GR.EQ, GR.EQ_WALK.walk));
  const odd = (G) => G.V.filter((v) => G.E.filter((e) => e.includes(v)).length % 2 === 1);
  assert.deepEqual(odd(GR.EQ), GR.EQ_ODD);
  assert.equal(odd(GR.EQ).length, 2);

  const hamPath = (G, p) => new Set(p).size === G.V.length && p.every((v, i) => i === 0 || hasEdge(G.E, p[i - 1], v));
  assert.ok(hamPath(GR.K23, GR.K23_PATH));
  assert.ok(![...perms(GR.K23.V)].some((p) => hamPath(GR.K23, p) && hasEdge(GR.K23.E, p.at(-1), p[0])), 'K23 has no Hamiltonian cycle');
  assert.ok(hamPath(GR.Q3, GR.Q3_CYCLE.slice(0, -1)) && GR.Q3_CYCLE[0] === GR.Q3_CYCLE.at(-1) && hasEdge(GR.Q3.E, GR.Q3_CYCLE.at(-2), GR.Q3_CYCLE[0]));

  const isIso = (G, H) => G.E.length === H.E.length && [...perms(H.V)].some((f) => G.E.every(([a, b]) => hasEdge(H.E, f[G.V.indexOf(a)], f[G.V.indexOf(b)])));
  assert.ok(GR.ISO_G.E.every(([a, b]) => hasEdge(GR.ISO_H.E, GR.ISO_MAP[a], GR.ISO_MAP[b])) && new Set(Object.values(GR.ISO_MAP)).size === 6);
  assert.ok(!isIso(GR.ISO_G, GR.ISO_L));
  assert.ok(!isIso(GR.HEX, GR.TWO_TRI));
  // the select-all claims, independently
  assert.equal(GR.CLAIMS.a, GR.K6.E.length === 15);
  assert.equal(GR.CLAIMS.b, odd(GR.K33).length === 0);
  assert.equal(GR.CLAIMS.c, odd(GR.K24).length === 0 && connectedSub(GR.K24.V, GR.K24.E));
  assert.equal(GR.CLAIMS.d, ![...perms(GR.C5.V)].some((p) => hamPath(GR.C5, p) && hasEdge(GR.C5.E, p.at(-1), p[0])));
  assert.equal(GR.CLAIMS.e, lambda(GR.C5) === 2);
});

// ================================================================ AUT

test('AUT: every machine and expression matches its language on all strings up to length 10', () => {
  const S10 = strings(B, 10);
  const S9ab = strings(AB, 9);
  const same = (acc, pred, xs) => xs.every((x) => acc(x) === pred(x));
  const re = (text) => {
    const ast = parseRe(text);
    return (x) => matches(ast, x);
  };
  assert.ok(same((x) => accepts(AUT.NO11, x), (x) => !x.includes('11'), S10));
  assert.ok(same((x) => accepts(AUT.AAB, x), (x) => x.includes('aab'), S9ab));
  assert.ok(same((x) => accepts(AUT.D00, x), (x) => x.startsWith('00') && ones(x) % 2 === 1, S10));
  assert.ok(isDFA(AUT.D00) && isDFA(AUT.ALT) && isDFA(AUT.ALT_C));
  assert.ok(same((x) => accepts(AUT.ALT, x), (x) => !/00|11/.test(x), S10));
  assert.ok(same((x) => accepts(AUT.ALT_C, x), (x) => /00|11/.test(x), S10));
  for (const r of Object.values(AUT.RE7)) assert.ok(same(re(r.re), r.pred, S10), r.re);
  for (const r of Object.values(AUT.RE6)) assert.ok(same(re(r.re), r.pred, S10), r.re);
  assert.ok(re('(1∪01∪001)*')(''), 'the star version of 7(b) accepts λ');
  for (const r of Object.values(AUT.NFA8)) assert.ok(same((x) => accepts(r.M, x), re(r.re), S10), r.re);
  assert.ok(same((x) => accepts(AUT.N5, x), (x) => x.includes('ab'), S9ab));
  assert.ok(same((x) => accepts(AUT.N5_SUB.D, x), (x) => x.includes('ab'), S9ab));
  // quick-question answers: the right description agrees everywhere, every other one has a real witness
  assert.equal(AUT.NO11_DESCS.find((d) => d.id === AUT.NO11_ANSWER).witness, null);
  for (const d of [...AUT.NO11_DESCS, ...AUT.AAB_DESCS]) {
    const M = AUT.NO11_DESCS.includes(d) ? AUT.NO11 : AUT.AAB;
    if (d.extra !== null) assert.ok(accepts(M, d.extra) && !d.pred(d.extra));
    if (d.missing !== null) assert.ok(!accepts(M, d.missing) && d.pred(d.missing));
  }
  for (const r of Object.values(AUT.READ)) {
    const m = re(r.re);
    assert.ok(same(m, r.descs.find((d) => d.id === r.answer).pred, S10));
    for (const d of r.descs) if (d.id !== r.answer) assert.ok(d.witness !== null && m(d.witness) !== d.pred(d.witness));
  }
  for (const w of Object.values(AUT.WRITE)) {
    assert.ok(same(re(w.cands[w.answer]), w.pred, S10));
    for (const k of Object.keys(w.cands)) if (k !== w.answer) assert.ok(!same(re(w.cands[k]), w.pred, S10));
  }
});

test('AUT: NFA questions', () => {
  // reachable sets of N1 by an independent breadth-first search
  const N = AUT.N1;
  const key = (set) => [...set].sort().join('');
  const seen = new Map([[N.start, [N.start]]]);
  const queue = [[N.start]];
  while (queue.length) {
    const T = queue.shift();
    for (const a of B) {
      const U = [...new Set(T.flatMap((q) => N.delta[q][a]))];
      if (!seen.has(key(U))) (seen.set(key(U), U), queue.push(U));
    }
  }
  assert.equal(seen.size, AUT.N1_SUB.T.length);
  // acceptance by trying every choice sequence
  const anyPath = (x) => {
    const go = (q, i) => (i === x.length ? N.finals.includes(q) : N.delta[q][x[i]].some((r) => go(r, i + 1)));
    return go(N.start, 0);
  };
  assert.deepEqual(AUT.N1_STRINGS.filter(anyPath), AUT.N1_ACC);
  assert.ok(anyPath(AUT.N1_SWAP_W) && accepts(AUT.N1_SWAP, AUT.N1_SWAP_W));
});

test('AUT: Turing machine runs, by a separate simulator', () => {
  const run = (M, input, max = 500) => {
    let tape = input ? [...input] : ['*'];
    let head = 0;
    let q = M.start;
    const confs = [{ tape: [...tape], head, state: q }];
    while (q !== 'acc' && q !== 'rej' && confs.length <= max) {
      const sym = tape[head];
      const e = M.delta[q][sym] ?? ['rej', sym, 'R'];
      tape[head] = e[1];
      q = e[0];
      head = e[2] === 'L' ? (head === 0 ? 0 : head - 1) : head + 1;
      if (head === tape.length) tape.push('*');
      confs.push({ tape: [...tape], head, state: q });
    }
    return { confs, steps: confs.length - 1, result: q === 'acc' ? 'accept' : q === 'rej' ? 'reject' : 'running' };
  };
  const pal = (x) => x === [...x].reverse().join('');
  for (const x of strings(AB, 8)) assert.equal(run(AUT.TM_PAL, x).result, pal(x) ? 'accept' : 'reject', x);
  for (const x of strings(B, 8)) assert.equal(run(AUT.TM_PAR, x).result, ones(x) % 2 === 0 ? 'accept' : 'reject', x);
  assert.deepEqual(run(AUT.TM_PAR, AUT.TM_PAR_X).confs[AUT.TM_PAR_K], AUT.TM_PAR_RUN.confs[AUT.TM_PAR_K]);
  const ab = run(AUT.TM_PAL, 'ab');
  assert.equal(ab.steps, AUT.TM_PAL_AB.steps);
  assert.equal(ab.result, 'reject');
  assert.deepEqual(run(AUT.TM_PAL, AUT.TM_PAL_X).confs[AUT.TM_PAL_K], AUT.TM_PAL_RUN.confs[AUT.TM_PAL_K]);
  const y = run(AUT.TM_PAL, AUT.TM_PAL_Y);
  assert.equal(y.steps, AUT.TM_PAL_YRUN.steps);
  assert.equal(y.result, AUT.TM_PAL_YRUN.result);
});

test('AUT: Kleene closure membership by cutting into blocks', () => {
  const cuts = (x) => x === '' || AUT.KL_SET.some((b) => x.startsWith(b) && cuts(x.slice(b.length)));
  assert.deepEqual(AUT.KL_CANDS.filter(cuts), [AUT.KL_IN]);
  assert.deepEqual(runDFA(AUT.NO11, AUT.NO11_X), AUT.NO11_RUN);
});

// ================================================================ CUM

test('CUM: logic keys over every row and interpretation', () => {
  const rows = (n) => range(0, 2 ** n - 1).map((m) => range(0, n - 1).map((i) => ((m >> i) & 1) === 1));
  const imp = (a, b) => !a || b;
  const target = ([p, q, r]) => imp(p, q || r);
  const cands = { a: ([p, q, r]) => imp(p && !q, r), b: ([p, q, r]) => imp(p, q) && imp(p, r), c: ([p, q, r]) => !(p && q) || r, d: ([p, q, r]) => imp(q || r, p) };
  assert.deepEqual(Object.keys(cands).filter((k) => rows(3).every((v) => cands[k](v) === target(v))), [CUM.EQ_ANSWER]);
  const args = {
    a: [([p, q]) => imp(p, q), ([, q, r]) => !q || r, ([, , r]) => !r, ([p]) => !p],
    b: [([p, q]) => imp(p, q), ([, q]) => q, ([p]) => p],
    c: [([p, q]) => p || q, ([p]) => p, ([, q]) => !q],
    d: [([p, q]) => imp(p, q), ([p]) => !p, ([, q]) => !q],
  };
  const valid = Object.keys(args).filter((k) => rows(3).every((v) => !args[k].slice(0, -1).every((f) => f(v)) || args[k].at(-1)(v)));
  assert.deepEqual(valid, [CUM.ARG_VALID]);
  // ¬∀x∃y(P → Q) over every P, Q on a 3-element domain
  const D = [0, 1, 2];
  const negs = [];
  for (let pm = 0; pm < 512; pm++) for (let qm = 0; qm < 8; qm++) {
    const P = (x, y) => ((pm >> (3 * x + y)) & 1) === 1;
    const Q = (y) => ((qm >> y) & 1) === 1;
    negs.push({ P, Q, val: !D.every((x) => D.some((y) => !P(x, y) || Q(y))) });
  }
  const ok = Object.keys(CUM.NEG_CANDS).filter((k) => {
    const all = (f) => D.every(f);
    const some = (f) => D.some(f);
    const F = {
      a: ({ P, Q }) => some((x) => all((y) => P(x, y) && !Q(y))),
      b: ({ P, Q }) => some((x) => all((y) => !P(x, y) || !Q(y))),
      c: ({ P, Q }) => all((x) => some((y) => P(x, y) && !Q(y))),
      d: ({ P, Q }) => some((x) => some((y) => P(x, y) && !Q(y))),
    }[k];
    return negs.every((I) => F(I) === I.val);
  });
  assert.deepEqual(ok, [CUM.NEG_ANSWER]);
});

test('CUM: sets, functions, sums, postage and the inverse', () => {
  const U = [1, 2, 3, 4];
  const subs = range(0, 15).map((m) => U.filter((_, i) => (m >> i) & 1));
  const eq = (X, Y) => X.length === Y.length && X.every((x) => Y.includes(x));
  const holdsAll = (k) => subs.every((A) => subs.every((Bs) => subs.every((Cs) => eq(...CUM.SET_IDS[k].map((f) => f(A, Bs, Cs))))));
  assert.deepEqual(Object.keys(CUM.SET_IDS).filter(holdsAll), [CUM.SET_TRUE]);
  assert.equal(CUM.PP, 16);
  // the bijection: f(f(x)) = x for 4 − x; the others fail on a wide window
  const W = range(-200, 200);
  const inj = (f) => new Set(W.map(f)).size === W.length;
  assert.deepEqual(Object.keys(CUM.FUNS).filter((k) => inj(CUM.FUNS[k]) && range(-50, 50).every((t) => W.some((x) => CUM.FUNS[k](x) === t))), [CUM.FUN_BIJ]);
  for (const n of range(1, 30)) assert.equal(range(1, n).reduce((s, i) => s + i * 2 ** i, 0), (n - 1) * 2 ** (n + 1) + 2);
  for (const r of CUM.POST_BASE) assert.ok(r.a >= 0 && r.b >= 0 && 4 * r.a + 5 * r.b === r.n);
  const rep = (n) => range(0, n).some((a) => range(0, n).some((b) => 4 * a + 5 * b === n));
  assert.ok(range(12, 120).every(rep) && !rep(11));
  for (const x of [-9, -1, 0, 0.25, 2, 7.5]) assert.ok(Math.abs(CUM.G(CUM.F(x)) - x) < 1e-9);
});

// ---------------------------------------------------------------- the practice view's generators ('More like this')
// Each generator's key comes from the model; here every one is re-derived by brute force over many seeds.

const { rng } = await import('../../lectern/src/core/hash.js');
const { validateItem, normalizeItem, gradeChoice, gradeAnswer } = await import('../../lectern/src/practice/bank.js');
const SECTIONS = Object.fromEntries(await Promise.all(['counting', 'relations', 'graphs', 'automata', 'cumulative'].map(async (id) => [id, (await import(`../review/${id}.js`)).default])));
const SEEDS = 300;
const gen = (section, type) => SECTIONS[section].generators.find((g) => g.type === type);
/** Every item of a generator for SEEDS seeds, normalized as the bank does, with its raw params. */
function* items(section, type) {
  const g = gen(section, type);
  assert.ok(g, `${section} has a ${type} generator`);
  for (let seed = 1; seed <= SEEDS; seed++) {
    const raw = g.generate(rng(`test|${type}|${seed}`));
    const item = normalizeItem({ ...raw, id: `~${type}/${seed}`, topic: g.topic, type });
    assert.deepEqual(validateItem(item), [], `${type} seed ${seed}`);
    yield { item, p: raw.params, seed };
  }
}
/** An answer item's key: its own accepted answer passes and is the brute-force value. */
const answerIs = (item, value, where) => {
  assert.equal(Number(item.accept), value, where);
  assert.ok(gradeAnswer(item, String(value)).ok, `${where}: ${value} accepted`);
  assert.ok(!gradeAnswer(item, String(value + 1)).ok, `${where}: ${value + 1} rejected`);
};
/** Every word of length k over xs (repetition allowed). */
function* words(xs, k) {
  if (k === 0) return yield [];
  for (const x of xs) for (const w of words(xs, k - 1)) yield [x, ...w];
}
const variety = (values, min, what) => assert.ok(new Set(values).size >= min, `${what}: only ${new Set(values).size} different answers`);

test('practice generators: every review item is in exactly one topic', () => {
  for (const [id, mod] of Object.entries(SECTIONS)) {
    const listed = mod.topics.flatMap((t) => t.items);
    assert.deepEqual([...listed].sort(), mod.items.map((b) => b.id).sort(), `${id}: topics list every item once`);
  }
});

test('practice generators: DFA traces by a separate simulation', () => {
  const seen = [];
  for (const { item, p } of items('automata', 'dfa-trace')) {
    let q = p.M.start;
    for (const c of p.x) q = p.M.delta[q][c][0];
    const ok = p.M.finals.includes(q);
    const right = item.choices.find((c) => c.id === item.answer);
    assert.equal(right.label, `ends in $${q.replace(/^q(\d)$/, 'q_{$1}')}$, ${ok ? 'accepted' : 'rejected'}`);
    assert.equal(item.choices.filter((c) => gradeChoice(item, c.id).ok).length, 1);
    seen.push(`${q}${ok}`);
  }
  variety(seen, 5, 'dfa-trace');
});

test('practice generators: NFA acceptance by enumerating every path', () => {
  const paths = (M, x) => {
    let ends = [M.start];
    for (const c of x) ends = ends.flatMap((q) => M.delta[q][c]);
    return ends.some((q) => M.finals.includes(q));
  };
  for (const { item, p, seed } of items('automata', 'nfa-accept')) {
    const want = p.xs.filter((x) => paths(p.M, x));
    assert.deepEqual([...item.answer].sort(), [...want].sort(), `seed ${seed}`);
    assert.ok(want.length > 0 && want.length < p.xs.length);
  }
});

test('practice generators: subset construction sizes by a bitmask search', () => {
  const sizes = [];
  for (const { item, p, seed } of items('automata', 'subset-size')) {
    const bit = (q) => 1 << p.M.states.indexOf(q);
    const move = (mask, c) => p.M.states.reduce((m, q) => (mask & bit(q) ? p.M.delta[q][c].reduce((a, t) => a | bit(t), m) : m), 0);
    const seen = new Set([bit(p.M.start)]);
    const todo = [bit(p.M.start)];
    while (todo.length) {
      const m = todo.pop();
      for (const c of p.M.alphabet) {
        const n = move(m, c);
        if (!seen.has(n)) (seen.add(n), todo.push(n));
      }
    }
    answerIs(item, seen.size, `seed ${seed}`);
    sizes.push(seen.size);
  }
  variety(sizes, 3, 'subset-size');
});

test('practice generators: relation properties by their definitions', () => {
  const props = [];
  for (const { item, p, seed } of items('relations', 'rel-props')) {
    const r = (x, y) => p.R.some(([a, b]) => a === x && b === y);
    const all = (f) => p.A.every((x) => p.A.every((y) => f(x, y)));
    const has = {
      refl: p.A.every((x) => r(x, x)),
      irr: p.A.every((x) => !r(x, x)),
      sym: all((x, y) => !r(x, y) || r(y, x)),
      anti: all((x, y) => !(r(x, y) && r(y, x)) || x === y),
      trans: all((x, y) => !r(x, y) || p.A.every((z) => !r(y, z) || r(x, z))),
    };
    const want = Object.keys(has).filter((k) => has[k]);
    assert.deepEqual([...item.answer].sort(), want.sort(), `seed ${seed}`);
    props.push(...want);
  }
  for (const k of ['refl', 'irr', 'sym', 'anti', 'trans']) assert.ok(props.includes(k), `rel-props: ${k} never holds`);
});

test('practice generators: counts by enumeration', () => {
  const kinds = new Set();
  for (const { item, p, seed } of items('counting', 'count')) {
    kinds.add(p.kind);
    let value = 0;
    if (p.kind === 'atLeast') for (let m = 0; m < 2 ** p.n; m++) value += ones(m.toString(2)) >= p.k;
    if (p.kind === 'orBoth') value = countSubsets(range(1, p.n), p.k, (s) => s.includes(1) || s.includes(2));
    if (p.kind === 'noRepeat') for (const w of words(range(1, p.m), p.k)) value += new Set(w).size === p.k;
    if (p.kind === 'oneDigit') for (const w of words(range(1, p.letters + p.digits), p.len)) value += w.some((c) => c > p.letters);
    answerIs(item, value, `count ${p.kind} seed ${seed}`);
  }
  assert.equal(kinds.size, 4, 'every kind of count turns up');
  for (const { item, p, seed } of items('counting', 'count-ie')) answerIs(item, range(1, p.N).filter((x) => x % p.a === 0 || x % p.b === 0 || x % p.c === 0).length, `count-ie seed ${seed}`);
  for (const { item, p, seed } of items('counting', 'pigeonhole')) {
    let n = 1;
    while (Math.ceil(n / p.holes) < p.k) n++;
    answerIs(item, n, `pigeonhole seed ${seed}`);
  }
  for (const { item, p, seed } of items('counting', 'binomial-coef')) {
    // expand (ax + by)^n: coefficients by the power of y
    let poly = [1];
    for (let i = 0; i < p.n; i++) poly = [...poly, 0].map((c, j) => c * p.a + (j > 0 ? poly[j - 1] * p.b : 0));
    answerIs(item, poly[p.j], `binomial-coef seed ${seed}`);
  }
});

test('practice generators: graph edges and components', () => {
  for (const { item, p, seed } of items('graphs', 'handshake')) answerIs(item, p.seq.reduce((a, b) => a + b, 0) / 2, `handshake seed ${seed}`);
  for (const { item, p, seed } of items('graphs', 'components')) {
    const up = Object.fromEntries(p.V.map((v) => [v, v]));
    const find = (v) => (up[v] === v ? v : (up[v] = find(up[v])));
    for (const [a, b] of p.E) up[find(a)] = find(b);
    answerIs(item, new Set(p.V.map(find)).size, `components seed ${seed}`);
    for (const [a, b] of p.E) assert.ok(item.prompt.includes(`- $${a}$:`) && item.prompt.includes(`$${b}$`), 'the list shows every edge');
  }
});

test('practice generators: truth-table counts by a separate evaluator', () => {
  // precedence as in the course: ~, then &, then |, then ->, then <-> (right-assoc for ->)
  const evalSrc = (src, env) => {
    const toks = src.match(/<->|->|[~&|()]|[pqr]/g);
    let i = 0;
    const atom = () => {
      const t = toks[i++];
      if (t === '~') return !atom();
      if (t === '(') {
        const v = iff();
        i++;
        return v;
      }
      return env[t];
    };
    const and = () => { let v = atom(); while (toks[i] === '&') (i++, (v = atom() && v)); return v; };
    const or = () => { let v = and(); while (toks[i] === '|') (i++, (v = and() || v)); return v; };
    const imp = () => { const v = or(); if (toks[i] !== '->') return v; i++; const w = imp(); return !v || w; };
    const iff = () => { let v = imp(); while (toks[i] === '<->') (i++, (v = v === imp())); return v; };
    return iff();
  };
  const counts = [];
  for (const { item, p, seed } of items('cumulative', 'truth-rows')) {
    let n = 0;
    for (const P of [false, true]) for (const Q of [false, true]) for (const R of [false, true]) n += evalSrc(p.src, { p: P, q: Q, r: R });
    answerIs(item, n, `truth-rows seed ${seed} (${p.src})`);
    counts.push(n);
  }
  variety(counts, 5, 'truth-rows');
});
