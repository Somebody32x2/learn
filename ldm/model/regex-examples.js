/**
 * Data, answer keys and generators for Lecture 47 · Regular expressions (ldm/lectures/regex.js). Pure, no DOM.
 * Every expression the lecture shows is parsed here and checked against a predicate (or a machine) on all strings
 * up to length 8 when this module loads; a wrong claim throws. Tests: ldm/tests/regex-examples.test.js.
 *
 *   tt(w), texSet(ws)                 TeX for a string (λ for '') and a set of strings
 *   mismatch(ast, pred, alphabet, n)  first string of length ≤ n where L(ast) and pred disagree, or null
 *   exactLang(ast, alphabet)          the whole (finite) language of a star-free expression
 *   treeLayout(ast)                   syntax-tree drawing: { nodes, labels, edges, ids } (root at the top)
 *   explicitTex(ast)                  TeX with every operator parenthesized (what precedence means)
 *   evenSplit(w)                      a string cut into the pieces of 0*(10*10*)*, or the leftover that blocks it
 *   readChoices                       the "read an expression" question, each wrong reading with a witness string
 *   memberItem({ src, n }), MEMBER_ITEMS    workout: list the strings of length n in L(E)
 *   writeItem(family, params), WRITE_FAMILIES   workout: write an expression for a described set
 */
import { parse, show, tex, matches, lang, nullable } from './regex.js';
import { dfa, language, runDFA, accepts, edges, strings } from './automata.js';

export const BITS = ['0', '1'];
export const AB = ['a', 'b'];
const N = 8;

// ---------------------------------------------------------------- helpers

export const tt = (w) => (w === '' ? '\\lambda' : `\\mathtt{${w}}`);
export const texSet = (ws) => (ws.length ? `\\{${ws.map(tt).join(', ')}\\}` : '\\varnothing');
export const texOf = (src) => tex(parse(src));

export function mismatch(ast, pred, alphabet, n = N) {
  for (const w of strings(alphabet, n)) if (matches(ast, w) !== pred(w)) return w;
  return null;
}

function verify(src, pred, alphabet, name) {
  const ast = parse(src);
  const w = mismatch(ast, pred, alphabet);
  if (w !== null) throw new Error(`regex-examples: ${name}: ${src} disagrees on "${w}"`);
  return ast;
}

const assert = (ok, msg) => {
  if (!ok) throw new Error(`regex-examples: ${msg}`);
};

const hasStar = (a) => a.t === 'star' || a.t === 'plus' || (a.a && hasStar(a.a)) || (a.b && hasStar(a.b));
const size = (a) => (a.t === 'sym' ? 1 : (a.a ? size(a.a) : 0) + (a.b ? size(a.b) : 0));

/** The complete language of an expression without * or +: no string is longer than its symbol count. */
export function exactLang(ast, alphabet) {
  if (hasStar(ast)) throw new Error('regex-examples: exactLang needs a star-free expression');
  return lang(ast, alphabet, size(ast));
}

const LABEL = { union: '\\cup', cat: '\\cdot', star: '*', plus: '+', lambda: '\\lambda', empty: '\\varnothing' };

/**
 * A syntax tree laid out for s.graph: leaves on consecutive slots dx apart, a parent centred over its children,
 * one level per dy. Node ids are paths ('r', 'ra', 'rb', 'raa', …); ids[k] lists them in pre-order.
 * Each node also carries its sub-expression (sub[id]).
 */
export function treeLayout(ast, { dx = 110, dy = 105 } = {}) {
  const nodes = {};
  const labels = {};
  const edgesOut = [];
  const sub = {};
  const ids = [];
  let slot = 0;
  const place = (a, id, depth) => {
    ids.push(id);
    sub[id] = a;
    labels[id] = a.t === 'sym' ? a.c : LABEL[a.t];
    const kids = [a.a, a.b].filter(Boolean).map((k, i) => {
      const kid = id + 'ab'[i];
      edgesOut.push([id, kid]);
      return place(k, kid, depth + 1);
    });
    const x = kids.length ? kids.reduce((s, k) => s + k, 0) / kids.length : slot++ * dx;
    nodes[id] = [x, depth * dy];
    return x;
  };
  place(ast, 'r', 0);
  const xs = Object.values(nodes).map((p) => p[0]);
  const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
  for (const id of ids) nodes[id] = [nodes[id][0] - mid, nodes[id][1]];
  return { nodes, labels, edges: edgesOut, ids, sub };
}

/** TeX with every operator wrapped in its own parentheses, outer ones dropped. */
export function explicitTex(ast) {
  const go = (a, top) => {
    let s;
    switch (a.t) {
      case 'empty': return '\\varnothing';
      case 'lambda': return '\\lambda';
      case 'sym': return a.c;
      case 'star': s = `${go(a.a)}^{*}`; break;
      case 'plus': s = `${go(a.a)}^{+}`; break;
      case 'cat': s = `${go(a.a)}${go(a.b)}`; break;
      case 'union': s = `${go(a.a)} \\cup ${go(a.b)}`; break;
    }
    return top ? s : `(${s})`;
  };
  return go(ast, true);
}

/** Strings of L(ast) up to length n, then whether the language goes on beyond that length. */
function preview(ast, alphabet, n, longer = n + 4) {
  const ws = lang(ast, alphabet, n);
  return { ws, more: lang(ast, alphabet, longer).length > ws.length };
}
const texPreview = ({ ws, more }) => `\\{${ws.map(tt).join(', ')}${more ? ', \\dots' : ''}\\}`;

// ---------------------------------------------------------------- describe: one set, three descriptions

export const ENDS1_SRC = '(0∪1)*1';
export const ENDS1 = verify(ENDS1_SRC, (w) => w.endsWith('1'), BITS, 'ends in 1');
export const ENDS1_DFA = dfa(['p', 'q'], BITS, 'p', ['q'], { p: { 0: 'p', 1: 'q' }, q: { 0: 'p', 1: 'q' } });
export const ENDS1_EDGES = edges(ENDS1_DFA);
export const ENDS1_SAMPLE = lang(ENDS1, BITS, 3);
assert(JSON.stringify(language(ENDS1_DFA, N)) === JSON.stringify(lang(ENDS1, BITS, N)), 'machine and expression for "ends in 1" differ');

// ---------------------------------------------------------------- syntax: the tree of (0 ∪ 1)*1

export const SYNTAX_TREE = treeLayout(ENDS1);
/** Bottom-up build order: leaves first, then each operator once its children exist. */
export const SYNTAX_ORDER = [...SYNTAX_TREE.ids].sort((a, b) => b.length - a.length);
export const PLUS_SRC = '(01)+';
assert(mismatch(parse(PLUS_SRC), (w) => matches(parse('01(01)*'), w), BITS) === null, 'A+ is not AA*');
assert(show(parse('ε|0')) === show(parse('λ∪0')), 'ε and | are not read as λ and ∪');

// ---------------------------------------------------------------- meaning: L(E) bottom-up

export const MEANING_SRC = '(0∪1)(λ∪1)';
export const MEANING = parse(MEANING_SRC);
export const MEANING_TREE = treeLayout(MEANING, { dx: 105, dy: 120 });
/** The set each tree node denotes. */
export const MEANING_SETS = Object.fromEntries(MEANING_TREE.ids.map((id) => [id, exactLang(MEANING_TREE.sub[id], BITS)]));
export const MEANING_LANG = MEANING_SETS.r;
{
  // the concatenation rule, done by hand: every x from the left set followed by every y from the right one
  const prod = [...new Set(MEANING_SETS.ra.flatMap((x) => MEANING_SETS.rb.map((y) => x + y)))];
  assert(prod.length === MEANING_LANG.length && prod.every((w) => MEANING_LANG.includes(w)), 'L(AB) ≠ L(A)L(B)');
}
export const STAR_SRC = '(01)*';
export const STAR_PREVIEW = preview(parse(STAR_SRC), BITS, 6);
assert(STAR_PREVIEW.ws.join() === ',01,0101,010101', '(01)* preview');

// ---------------------------------------------------------------- blanks-meaning

export const BL_FIN_SRC = '(1∪00)(λ∪0)';
export const BL_FIN = exactLang(parse(BL_FIN_SRC), BITS);
export const BL_NULL_SRC = '0*1*';
export const BL_NULL = nullable(parse(BL_NULL_SRC));
export const BL_LEN_SRC = '(0∪10)*';
export const BL_LEN_N = 3;
export const BL_LEN = lang(parse(BL_LEN_SRC), BITS, BL_LEN_N).filter((w) => w.length === BL_LEN_N);
assert(BL_FIN.length === 4 && BL_NULL && BL_LEN.length === 3, 'blanks keys');

// ---------------------------------------------------------------- precedence

export const PREC_PAIRS = [
  ['01*', '(01)*'],
  ['0∪10', '(0∪1)0'],
].map((pair) =>
  pair.map((src) => {
    const ast = parse(src);
    return { src, tex: tex(ast), preview: texPreview(preview(ast, BITS, 4)) };
  }),
);
for (const [p, q] of PREC_PAIRS) assert(mismatch(parse(p.src), (w) => matches(parse(q.src), w), BITS) !== null, `${p.src} and ${q.src} agree`);
export const PREC_FULL_SRC = '1∪01*';
export const PREC_FULL = explicitTex(parse(PREC_FULL_SRC));
assert(PREC_FULL === '1 \\cup (0(1^{*}))', 'explicit form of 1 ∪ 01*');

// ---------------------------------------------------------------- regular languages; two expressions for Σ*

export const FIN_SRC = '01∪110';
export const FIN = exactLang(parse(FIN_SRC), BITS);
export const SIGMA_SRCS = ['(0∪1)*', '(0*1*)*'];
for (const src of SIGMA_SRCS) verify(src, () => true, BITS, 'Σ*');
export const SIGMA_COUNT = strings(BITS, 3).length;
/** w cut greedily into nonempty blocks 0^i 1^j, the pieces (0*1*)* uses; each block with its exponents. */
export function blockSplit(w) {
  return (w.match(/0+1*|1+/g) ?? []).map((b) => ({ b, i: b.split('1')[0].length, j: b.length - b.split('1')[0].length }));
}
export const SIGMA_SPLIT_WORD = '0110';
export const SIGMA_SPLIT = blockSplit(SIGMA_SPLIT_WORD);
assert(SIGMA_SPLIT.map((x) => x.b).join('') === SIGMA_SPLIT_WORD && SIGMA_SPLIT.length === 2, '0110 cuts into two blocks');

// ---------------------------------------------------------------- even number of 1s

const evenOnes = (w) => [...w].filter((c) => c === '1').length % 2 === 0;
export const EVEN_SRC = '0*(10*10*)*';
export const EVEN = verify(EVEN_SRC, evenOnes, BITS, 'even number of 1s');
export const EVEN_DFA = dfa(['e', 'o'], BITS, 'e', ['e'], { e: { 0: 'e', 1: 'o' }, o: { 0: 'o', 1: 'e' } });
export const EVEN_EDGES = edges(EVEN_DFA);
assert(JSON.stringify(language(EVEN_DFA, N)) === JSON.stringify(lang(EVEN, BITS, N)), 'parity machine and 0*(10*10*)* differ');

/** w cut as 0* then blocks 10*10*; ok is false when a piece is left over (an odd 1 with no partner). */
export function evenSplit(w) {
  const lead = w.match(/^0*/)[0];
  let rest = w.slice(lead.length);
  const blocks = [];
  let m;
  while ((m = rest.match(/^10*10*/))) {
    blocks.push(m[0]);
    rest = rest.slice(m[0].length);
  }
  return { lead, blocks, left: rest, ok: rest === '' };
}
export const EVEN_YES = '00101101';
export const EVEN_NO = '0111';
export const EVEN_YES_SPLIT = evenSplit(EVEN_YES);
export const EVEN_NO_SPLIT = evenSplit(EVEN_NO);
export const EVEN_YES_RUN = runDFA(EVEN_DFA, EVEN_YES);
export const EVEN_NO_RUN = runDFA(EVEN_DFA, EVEN_NO);
assert(EVEN_YES_SPLIT.ok && matches(EVEN, EVEN_YES) && accepts(EVEN_DFA, EVEN_YES), `${EVEN_YES} should be in`);
assert(!EVEN_NO_SPLIT.ok && !matches(EVEN, EVEN_NO) && !accepts(EVEN_DFA, EVEN_NO), `${EVEN_NO} should be out`);
assert(EVEN_YES_SPLIT.blocks.length === 2 && EVEN_NO_SPLIT.left === '1', 'even-ones splits as narrated');

// ---------------------------------------------------------------- try-read: say it in words

export const READ_SRC = '1*(011*)*';
export const READ = parse(READ_SRC);
export const READ_CHOICES = [
  { id: 'a', label: 'strings with no two $0$s in a row', pred: (w) => !w.includes('00') },
  { id: 'b', label: 'strings in which every $0$ is immediately followed by a $1$', pred: (w) => !/0(?!1)/.test(w) },
  { id: 'c', label: 'strings that end in $1$', pred: (w) => w.endsWith('1') },
  { id: 'd', label: 'strings with at least as many $1$s as $0$s', pred: (w) => [...w].filter((c) => c === '1').length * 2 >= w.length },
].map((d) => ({ ...d, witness: mismatch(READ, d.pred, BITS) }));
export const READ_ANSWER = READ_CHOICES.find((d) => d.witness === null).id;
assert(READ_CHOICES.filter((d) => d.witness === null).length === 1, 'exactly one reading is right');
assert(READ_CHOICES.find((d) => d.id === 'c').witness === '', 'the λ trap is the witness for "ends in 1"');
export const readVerdict = (w) => (matches(READ, w) ? 'is' : 'is not');

// ---------------------------------------------------------------- writing expressions

export const WRITE_ROWS = [
  { words: 'exactly the strings $0$, $11$, $101$', src: '0∪11∪101', pred: (w) => ['0', '11', '101'].includes(w) },
  { words: 'exactly one $1$', src: '0*10*', pred: (w) => w.split('1').length === 2 },
  { words: 'odd length', src: '(0∪1)((0∪1)(0∪1))*', pred: (w) => w.length % 2 === 1 },
].map((r) => ({ ...r, ast: verify(r.src, r.pred, BITS, r.words), tex: texOf(r.src) }));

// ---------------------------------------------------------------- the λ trap, both ways

const end1no000 = (w) => w.endsWith('1') && !w.includes('000');
export const TRAP_IN = { wrong: '(1∪01∪001)*', right: '(1∪01∪001)+' };
export const TRAP_OUT = { wrong: '((0∪1)(0∪1))+', right: '((0∪1)(0∪1))*' };
verify(TRAP_IN.right, end1no000, BITS, 'ends in 1, no 000');
verify(TRAP_OUT.right, (w) => w.length % 2 === 0, BITS, 'even length');
assert(mismatch(parse(TRAP_IN.wrong), end1no000, BITS) === '', 'the * version fails only through λ first');
assert(mismatch(parse(TRAP_IN.wrong), (w) => w === '' || end1no000(w), BITS) === null, 'the * version is right apart from λ');
assert(mismatch(parse(TRAP_OUT.wrong), (w) => w.length % 2 === 0 && w !== '', BITS) === null, 'the + version misses only λ');
export const TRAP_IN_SAMPLE = lang(parse(TRAP_IN.right), BITS, 3);

// ---------------------------------------------------------------- workout: which strings of length n are in L(E)?

export const MEMBER_POOL = [
  { src: 'a*ba*', words: 'strings with exactly one $b$' },
  { src: '(a∪ba)*', words: 'strings in which every $b$ is immediately followed by an $a$' },
  { src: 'a(a∪b)*b', words: 'strings that start with $a$ and end with $b$' },
  { src: '(aa∪b)*', words: 'strings whose runs of $a$s all have even length' },
  { src: 'b*(ab*ab*)*', words: 'strings with an even number of $a$s' },
  { src: 'a*b*', words: 'some $a$s followed by some $b$s' },
  { src: '(ab∪ba)*', words: 'strings cut into blocks $ab$ and $ba$' },
  { src: 'ab*∪ba*', words: 'an $a$ followed only by $b$s, or a $b$ followed only by $a$s' },
  { src: '(a∪b)a(a∪b)*', words: 'strings whose second symbol is $a$' },
  { src: 'b(ab)*∪a+', words: 'a $b$ followed by copies of $ab$, or a nonempty run of $a$s' },
];
export const memberKey = ({ src, n }) => lang(parse(src), AB, n).filter((w) => w.length === n);
export const MEMBER_ITEMS = MEMBER_POOL.flatMap(({ src }) => [3, 4].map((n) => ({ src, n }))).filter((p) => {
  const k = memberKey(p).length;
  return k >= 1 && k <= 6;
});

export function memberItem({ src, n }) {
  const ast = parse(src);
  const key = memberKey({ src, n });
  const all = strings(AB, n).filter((w) => w.length === n);
  const out = all.filter((w) => !key.includes(w));
  const { words } = MEMBER_POOL.find((p) => p.src === src);
  return {
    prompt: `Let $E = ${tex(ast)}$ over the alphabet $\\{a, b\\}$. List every string of length exactly $${n}$ that belongs to $L(E)$, separated by commas.`,
    answer: { type: 'set', value: key },
    hints: [
      'Read the expression in words first: what does each piece contribute, and which operator applies first?',
      `There ${key.length === 1 ? 'is' : 'are'} ${key.length} such string${key.length === 1 ? '' : 's'} among the $${all.length}$ strings of length $${n}$.`,
    ],
    solution: [
      `$L(E)$ is the set of ${words}.`,
      `Of the $${all.length}$ strings of length $${n}$, these are in $L(E)$: $${key.map(tt).join(',\\ ')}$.`,
      out.length ? `For example, $${tt(out[0])}$ is not: no way of cutting it into pieces matches $${tex(ast)}$.` : 'Every string of that length is in.',
    ],
  };
}
export const MEMBER_FIXED = { src: '(a∪ba)*', n: 4 };
for (const p of MEMBER_ITEMS) assert(memberKey(p).every((w) => matches(parse(p.src), w)), 'member key');
assert(MEMBER_ITEMS.some((p) => p.src === MEMBER_FIXED.src && p.n === MEMBER_FIXED.n), 'fixed member item is valid');

// ---------------------------------------------------------------- workout: write an expression

const other = (c) => (c === '0' ? '1' : '0');
const ANY = '(0∪1)';
export const WRITE_FAMILIES = {
  exactly: ({ k, c }) => ({
    text: `contain exactly ${k} copies of $${c}$`,
    src: `${other(c)}*` + `${c}${other(c)}*`.repeat(k),
    pred: (w) => w.split(c).length - 1 === k,
    idea: `Before, between and after the ${k} required $${c}$s, any number of $${other(c)}$s may appear.`,
  }),
  contains: ({ p }) => ({
    text: `contain $${p}$ somewhere`,
    src: `${ANY}*${p}${ANY}*`,
    pred: (w) => w.includes(p),
    idea: `Anything, then the pattern $${p}$, then anything.`,
  }),
  lenMod: ({ m, r }) => ({
    text: `have length leaving remainder $${r}$ when divided by $${m}$`,
    src: `${ANY.repeat(r)}(${ANY.repeat(m)})*`,
    pred: (w) => w.length % m === r,
    idea: `$${r}$ free symbols, then any number of blocks of $${m}$ free symbols.`,
  }),
  startsEnds: ({ a, b }) => ({
    text: `start with $${a}$ and end with $${b}$`,
    src: a === b ? `${a}∪${a}${ANY}*${b}` : `${a}${ANY}*${b}`,
    pred: (w) => w.length > 0 && w[0] === a && w.at(-1) === b,
    idea:
      a === b
        ? `The one-symbol string $${a}$ starts and ends with $${a}$, and $${texOf(`${a}${ANY}*${a}`)}$ misses it, so add it with $\\cup$.`
        : `The first and last symbols are fixed and anything goes between; they differ, so the string has length at least 2.`,
  }),
  noPair: ({ c }) => ({
    text: `never have two $${c}$s in a row`,
    src: `(${other(c)}∪${c}${other(c)})*(λ∪${c})`,
    pred: (w) => !w.includes(c + c),
    idea: `Every $${c}$ except possibly a final one is followed by a $${other(c)}$: use blocks $${other(c)}$ and $${c}${other(c)}$, then optionally one last $${c}$.`,
  }),
};
const WRITE_RUBRIC = [
  'The expression uses only $\\varnothing$, $\\lambda$, the symbols, $\\cup$, concatenation, $^{*}$ (and $^{+}$), with parentheses where precedence needs them.',
  'Every string the expression produces has the property (check a few short ones it makes).',
  'Every string with the property can be produced (check a few short members, including the shortest).',
  'The empty string is handled correctly: in $L(E)$ exactly when it has the property.',
];

export function writeItem(family, params) {
  const d = WRITE_FAMILIES[family](params);
  const ast = verify(d.src, d.pred, BITS, `${family} workout`);
  const shortest = lang(ast, BITS, N)[0];
  const misses = strings(BITS, 3).filter((w) => !d.pred(w)).slice(0, 2);
  const lam = d.pred('');
  assert(nullable(ast) === lam, `${family}: nullable disagrees with the predicate`);
  return {
    prompt: `Write a regular expression over $\\{0, 1\\}$ for the set of strings that ${d.text}. Then check the empty string: is it in your set, and in your expression's language?`,
    answer: { type: 'proof', noun: 'expression' },
    hints: [d.idea, `The empty string ${lam ? 'is' : 'is not'} in the set; the shortest string in it is $${tt(shortest)}$.`],
    solution: [
      `One answer: $$${tex(ast)}$$ ${d.idea}`,
      `The empty string ${lam ? 'belongs' : 'does not belong'} to the set, and ${lam ? 'the expression produces it' : 'the expression cannot produce it'}. The shortest member is $${tt(shortest)}$.`,
      misses.length ? `Strings it must reject: $${misses.map(tt).join(',\\ ')}$. Other correct expressions exist; any expression with the same language is right.` : 'Other correct expressions exist; any expression with the same language is right.',
    ],
    rubric: WRITE_RUBRIC,
  };
}
export const WRITE_FIXED = ['startsEnds', { a: '1', b: '1' }];
export function writeParams(rand) {
  const family = rand.pick(Object.keys(WRITE_FAMILIES));
  const m = rand.int(2, 3);
  return [family, { k: rand.int(2, 3), c: rand.pick(BITS), p: rand.pick(BITS) + rand.pick(BITS), m, r: rand.int(0, m - 1), a: rand.pick(BITS), b: rand.pick(BITS) }];
}
