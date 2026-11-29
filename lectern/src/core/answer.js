/**
 * Checking typed answers. Every checker returns { ok, why? }: `why` is shown to the learner when they are close
 * (right shape, wrong entries; a multiple instead of the value; an unsimplified but equal form is accepted).
 *
 * Answer specs (the `answer` field of try / workout items):
 *   { type: 'number', value: '3/4' }                     fractions, decimals; `tol` for approximate answers
 *   { type: 'vector', value: ['1', '-2', '0'] }
 *   { type: 'matrix', value: [[1, 0], [0, 1]] }          the input grid has this shape unless `free: true`
 *   { type: 'basis', value: [[1, 0, 2], [0, 1, 1]] }      any basis of the same subspace (order free)
 *   { type: 'span', value: …, dim }                       same as basis but dependent lists also pass
 *   { type: 'solution', particular, basis }               any parametric description of the same solution set
 *   { type: 'text', accept: ['injective', 'one-to-one'] } normalized string match
 *   { type: 'choice', value: 'b' }                        (multiple choice; the item's choices carry the ids)
 *   { type: 'multi', value: ['a', 'c'] }                  select all that apply
 *   { type: 'set', value: ['1', '2', '3'] }               a finite set of numbers or words, order free
 *   { type: 'proof', noun? }                              free text, never auto-graded (self-check or tutor);
 *                                                         `noun: 'setup'` names a written answer that isn't a proof
 *
 * Calculus answers (typed expressions, read by core/expr.js; equivalence is numeric, at 12 seeded points):
 *   { type: 'number', value: '15pi/8' }                   exact symbolic values too: '4sqrt(2)/3', '(e^2-1)/2', 'ln 2';
 *                                                         the learner may type any equal expression. Decimals (exam
 *                                                         rules, every number-valued type): a key that terminates
 *                                                         (3/4, 0.125, 7) takes equal decimals; any other key (4/3,
 *                                                         15π/8, a computed float) refuses them, and a decimal right
 *                                                         to its shown digits is told to give the exact form;
 *                                                         `approx: true` accepts it (≥ 3 significant digits), `tol`
 *                                                         accepts anything within tol. (`exact: true` is the default.)
 *   { type: 'expr', value: '2xy + 3', vars: ['x', 'y'] }  `domain: [lo, hi] | { x: [lo, hi] }` (default [-2.5, 2.5]),
 *                                                         `upToConstant: true` (antiderivatives, potentials);
 *                                                         no vars → a number; an array value → a vector
 *   { type: 'vector', value: ['2x', 'y^2', '0'], vars }   expression components (also when `vars` is [] or a value
 *                                                         isn't a plain number): ⟨ ⟩ cells; `parallel: true` (any
 *                                                         nonzero multiple), `unit: true` (length 1)
 *   { type: 'point', value: ['0', 'pi'] }                 a tuple ( , ); { type: 'points', value: [['0', '0'], …] }
 *                                                         an unordered set of points ("(0, 0), (1, 1)")
 *   { type: 'equation', value: 'x + 2y - z = 4', vars }   the same equation up to a nonzero multiple of lhs − rhs
 *   { type: 'line', point: [1, 2, 3], dir: [2, 0, -1] }   any r(t) = P + t v of the same line ('<1,2,3> + t<2,0,-1>'
 *                                                         or '(1+2t, 2, 3-t)'); `param` (default 't'); `direction` ok
 *   { type: 'matrix', value: [['2x', '1'], …], vars }     expression cells
 */
import { F, parseFrac } from './frac.js';
import { fromCols, rank, inSpan, eqVec, vec } from './linalg.js';
import { parse, evaluate, toTex, canon, isPlainNumber, ExprError } from './expr.js';
import { rng } from './hash.js';
import { texNum } from './calc.js';

const MINUS = /[\u2212\u2013]/g;

/** "3/4", "-0.5", "−2" → Frac or null. Also accepts "2/-4" and surrounding spaces. */
export function parseNumber(text) {
  if (text === null || text === undefined) return null;
  return parseFrac(String(text).replace(MINUS, '-'));
}

/** "(1, -2, 3)", "[1 -2 3]", "1,-2,3", "<1;2>" → [Frac] or null. */
export function parseVector(text) {
  const body = String(text ?? '').replace(MINUS, '-').trim().replace(/^[[(<{]\s*|\s*[\])>}]$/g, '');
  if (!body) return null;
  const parts = body.split(/\s*[,;]\s*|\s+/).filter(Boolean);
  const nums = parts.map(parseNumber);
  return nums.every(Boolean) ? nums : null;
}

export function normalizeText(text) {
  return String(text ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(MINUS, '-')
    .replace(/[\s_]+/g, ' ')
    .replace(/[.!]+$/, '')
    .trim();
}

const sameNumber = (a, b, tol) => (tol ? Math.abs(a.valueOf() - F(b).valueOf()) <= tol : a.eq(F(b)));

/** Checks a response (strings / arrays of strings as the inputs produced them) against a spec. */
export function check(spec, response) {
  switch (spec.type) {
    case 'number': {
      const wantF = plainFrac(spec.value);
      if (!wantF || (!parseNumber(response) && String(response ?? '').trim())) return checkNumber(spec, response);
      const x = parseNumber(response);
      if (!x) return { ok: false, why: 'Enter a number: an integer, a fraction like 3/4, or a decimal.' };
      if (sameNumber(x, spec.value, spec.tol)) return { ok: true };
      if (sameNumber(x.neg(), spec.value, spec.tol) && !F(spec.value).zero) return { ok: false, why: 'Check the sign.' };
      // a rounded decimal of a fraction like 4/3 (or, with `approx`, of any key)
      if (spec.tol === undefined && (spec.approx || !terminates(wantF))) return decimalVerdict(spec, response, x.valueOf(), wantF.valueOf(), true) ?? { ok: false };
      return { ok: false };
    }
    case 'vector': {
      if (vectorExprMode(spec, response)) return checkTuple(spec, response);
      const v = Array.isArray(response) ? response.map(parseNumber) : parseVector(response);
      if (!v || v.some((x) => !x)) return { ok: false, why: 'Fill every entry with a number.' };
      const want = vec(spec.value);
      if (v.length !== want.length) return { ok: false, why: `The answer has ${want.length} entries.` };
      if (eqVec(v, want)) return { ok: true };
      const wrong = v.filter((x, i) => !x.eq(want[i])).length;
      return { ok: false, why: wrong === 1 ? 'One entry is off.' : undefined, wrongAt: v.map((x, i) => !x.eq(want[i])) };
    }
    case 'matrix': {
      if (matrixExprMode(spec, response)) return checkMatrixExpr(spec, response);
      const want = spec.value.map((row) => row.map((x) => F(x)));
      if (!Array.isArray(response) || response.length !== want.length || response.some((row, i) => !Array.isArray(row) || row.length !== want[i].length))
        return { ok: false, why: `The answer is ${want.length}×${want[0].length}.` };
      const got = response.map((row) => row.map(parseNumber));
      if (got.some((row) => row.some((x) => !x))) return { ok: false, why: 'Fill every entry with a number.' };
      const wrongAt = got.map((row, i) => row.map((x, j) => !x.eq(want[i][j])));
      const wrong = wrongAt.flat().filter(Boolean).length;
      if (!wrong) return { ok: true };
      return { ok: false, wrongAt, why: wrong === 1 ? 'One entry is off.' : wrong <= 2 ? 'Two entries are off.' : undefined };
    }
    case 'basis':
    case 'span': {
      const vs = (response ?? []).map((v) => (Array.isArray(v) ? v.map(parseNumber) : parseVector(v)));
      if (vs.some((v) => !v || v.some((x) => !x))) return { ok: false, why: 'Fill every entry of every vector.' };
      const want = spec.value.map(vec);
      const dim = want.length ? rank(fromCols(want)) : 0;
      if (vs.some((v) => v.length !== (want[0]?.length ?? v.length))) return { ok: false, why: 'Check the number of entries in each vector.' };
      const inside = vs.every((v) => (want.length ? inSpan(v, want) : v.every((x) => x.zero)));
      if (!inside) return { ok: false, why: 'At least one of your vectors is not in the subspace.' };
      const r = vs.length ? rank(fromCols(vs)) : 0;
      if (r < dim) return { ok: false, why: 'Your vectors are in the subspace but do not span all of it.' };
      if (spec.type === 'basis' && vs.length !== dim) return { ok: false, why: 'Your vectors span the subspace but are linearly dependent: a basis has no extras.' };
      return { ok: true };
    }
    case 'solution': {
      // response: { particular: [..], basis: [[..], ..] }
      const p = (response?.particular ?? []).map(parseNumber);
      const B = (response?.basis ?? []).map((v) => v.map(parseNumber));
      if (p.some((x) => !x) || B.some((v) => v.some((x) => !x))) return { ok: false, why: 'Fill every entry.' };
      const wantP = vec(spec.particular);
      const wantB = (spec.basis ?? []).map(vec);
      const diff = p.map((x, i) => x.sub(wantP[i]));
      const pOk = wantB.length ? inSpan(diff, wantB) : diff.every((x) => x.zero);
      if (!pOk) return { ok: false, why: 'Your particular solution does not solve the system.' };
      return check({ type: 'basis', value: wantB }, B);
    }
    case 'text': {
      const got = normalizeText(response);
      if (!got) return { ok: false, why: 'Type an answer.' };
      return { ok: spec.accept.some((a) => normalizeText(a) === got) };
    }
    case 'choice':
      return { ok: response === spec.value };
    case 'multi': {
      const got = new Set(response ?? []);
      const want = new Set(spec.value);
      const missing = [...want].filter((x) => !got.has(x)).length;
      const extra = [...got].filter((x) => !want.has(x)).length;
      if (!missing && !extra) return { ok: true };
      return { ok: false, why: extra && !missing ? 'You picked one too many.' : missing && !extra ? 'There is at least one more.' : undefined };
    }
    case 'set': {
      const parts = String(response ?? '').replace(/^[{(]\s*|\s*[})]$/g, '').split(/\s*,\s*/).filter(Boolean);
      const key = (x) => parseNumber(x)?.toString() ?? normalizeText(x);
      const got = new Set(parts.map(key));
      const want = new Set(spec.value.map(key));
      const ok = got.size === want.size && [...want].every((x) => got.has(x));
      return { ok, why: ok ? undefined : got.size !== want.size ? `The set has ${want.size} element${want.size === 1 ? '' : 's'}.` : undefined };
    }
    case 'proof':
      return { ok: null };
    case 'expr':
      return checkExpr(spec, response);
    case 'point':
      return checkTuple(spec, response);
    case 'points':
      return checkPoints(spec, response);
    case 'equation':
      return checkEquation(spec, response);
    case 'line':
      return checkLine(spec, response);
    default:
      throw new Error(`Unknown answer type ${spec.type}`);
  }
}

/** A display string of the expected answer (for "show answer"). TeX. */
export function answerTex(spec) {
  const t = (x) => F(x).tex();
  switch (spec.type) {
    case 'number':
      return numTex(spec.value);
    case 'expr':
      if (Array.isArray(spec.value)) return answerTex({ ...spec, type: 'vector' });
      return toTex(key(spec.value, specVars(spec)));
    case 'equation':
      return String(spec.value).split('=').map((side) => toTex(key(side, specVars(spec)))).join(' = ');
    case 'point':
      return `\\left(${spec.value.map((v) => exprTex(v, specVars(spec))).join(', ')}\\right)`;
    case 'points':
      return spec.value.length ? `\\left\\{${spec.value.map((p) => `(${p.map((v) => exprTex(v, [])).join(', ')})`).join(',\\; ')}\\right\\}` : '\\varnothing';
    case 'line': {
      const ang = (v) => `\\left\\langle ${v.map((x) => exprTex(x, [])).join(', ')} \\right\\rangle`;
      return `${ang(spec.point)} + ${varTexName(spec.param ?? 't')}\\,${ang(spec.dir ?? spec.direction)}`;
    }
    case 'vector':
      if (vectorExprMode(spec)) return `\\left\\langle ${spec.value.map((v) => exprTex(v, specVars(spec))).join(', ')} \\right\\rangle`;
      return `\\begin{bmatrix}${spec.value.map(t).join('\\\\')}\\end{bmatrix}`;
    case 'matrix':
      if (matrixExprMode(spec)) return `\\begin{bmatrix}${spec.value.map((r) => r.map((v) => exprTex(v, specVars(spec))).join('&')).join('\\\\')}\\end{bmatrix}`;
      return `\\begin{bmatrix}${spec.value.map((r) => r.map(t).join('&')).join('\\\\')}\\end{bmatrix}`;
    case 'basis':
    case 'span':
      return spec.value.length ? `\\left\\{${spec.value.map((v) => `\\begin{bmatrix}${v.map(t).join('\\\\')}\\end{bmatrix}`).join(',\\;')}\\right\\}` : '\\{\\,\\}';
    case 'solution': {
      const v = (x) => `\\begin{bmatrix}${x.map(t).join('\\\\')}\\end{bmatrix}`;
      return [v(spec.particular), ...(spec.basis ?? []).map((b, i) => `t_{${i + 1}}${v(b)}`)].join(' + ');
    }
    case 'set':
      return `\\{${spec.value.join(', ')}\\}`;
    case 'text':
      return `\\text{${spec.accept[0]}}`;
    default:
      return '';
  }
}

// ---------------------------------------------------------------- calculus answers (typed expressions)

const blankText = (x) => x === undefined || x === null || String(x).trim() === '';
const specVars = (spec) => (spec.vars ?? []).map(canon);
const varTexName = (name) => toTex(parse(canon(name), { vars: [canon(name)] }));
const exprTex = (v, vars) => (typeof v === 'number' ? numTex(v) : toTex(key(v, vars)));

/** Parses an author's answer key; a bad key is an authoring bug, reported with the key and the fix. */
function key(text, vars = []) {
  try {
    return parse(String(text), { vars });
  } catch (e) {
    if (e instanceof ExprError) throw new Error(`Answer key "${text}": ${e.message} (list its variables in the spec's vars)`);
    throw e;
  }
}
const ENTER_NUMBER = 'Enter a number: an integer, a fraction like 3/4, or a decimal.';

/** A Frac for a spec value core/frac.js reads exactly ('3/4', 0.25, 7), else null ('15pi/8', a computed float). */
function plainFrac(v) {
  if (typeof v === 'bigint') return F(v);
  if (typeof v === 'number') return Number.isFinite(v) && Math.abs(v * 1e9 - Math.round(v * 1e9)) < 1e-6 ? F(v) : null;
  return isPlainNumber(v) ? parseNumber(v) : null;
}

/** The value of an author's number: a JS number or an exact expression string ('3pi/2'). */
function numberValue(v) {
  if (typeof v === 'number') return v;
  const f = plainFrac(v);
  return f ? f.valueOf() : evaluate(key(v), {});
}

/** TeX of an author's number: fractions exactly, expressions as read, computed floats rounded. */
function numTex(v) {
  const f = plainFrac(v);
  if (f) return f.tex();
  if (typeof v === 'number') {
    // a computed key: its exact form when recognizable (2√2π, 4π/3), else ≈ a decimal
    const t = texNum(v);
    return /\d\.\d/.test(t) ? `\\approx ${t}` : t;
  }
  return toTex(key(v));
}

/** Learner text → { node } or { why } (a parse error message). */
function read(text, vars) {
  try {
    return { node: parse(text, { vars }) };
  } catch (e) {
    if (e instanceof ExprError) return { why: e.message };
    throw e;
  }
}

/** "5.89" → { d: 2, sig: 3 }; null unless the text is a plain decimal with a point. */
function decimalDigits(text) {
  const m = /^\s*[+\-\u2212]?(\d*)\.(\d+)\s*$/.exec(String(text ?? ''));
  if (!m) return null;
  const digits = (m[1] + m[2]).replace(/^0+/, '');
  return { d: m[2].length, sig: digits.length };
}

/** A fraction key whose decimal expansion terminates (3/4, 7, 0.125): decimals equal to it are exact answers. */
const terminates = (f) => {
  let d = f.d;
  while (d % 2n === 0n) d /= 2n;
  while (d % 5n === 0n) d /= 5n;
  return d === 1n;
};

const RIGHT_EXACT = "That's the right value as a decimal. Give it exactly, e.g. with π or √.";
const RIGHT_FRACTION = "That's the right value as a decimal. Give it exactly, as a fraction.";

/**
 * A decimal response to a key that is not a terminating decimal (4/3, 15π/8, a computed float): right to its shown
 * precision → not accepted, with a `why` asking for the exact form (exam rules); with `approx: true` accepted
 * (≥ 3 significant digits). null when the text is not a decimal or not that close.
 */
function decimalVerdict(spec, text, got, want, fraction) {
  const dec = decimalDigits(text);
  if (!dec) return null;
  const diff = Math.abs(got - want);
  const full = diff <= 1e-9 * Math.max(1, Math.abs(want));
  if (!full && diff > 1.0001 * 10 ** -dec.d) return null;
  if (spec.approx) return full || dec.sig >= 3 ? { ok: true } : { ok: false, why: 'Close. Give at least 3 significant digits.' };
  return { ok: false, why: fraction ? RIGHT_FRACTION : RIGHT_EXACT };
}

const FACTORS = [
  [2, 'twice'], [3, '3 times'], [4, '4 times'], [1 / 2, 'half'], [1 / 3, 'a third of'], [1 / 4, 'a quarter of'],
  [Math.PI, 'π times'], [1 / Math.PI, '1/π times'], [2 * Math.PI, '2π times'], [1 / (2 * Math.PI), '1/(2π) times'], [Math.PI / 2, 'π/2 times'], [2 / Math.PI, '2/π times'],
];

/** A `why` for got = r · want with a constant r ≠ 1 (null r: no constant ratio). */
function factorWhy(r) {
  if (r === null || r === undefined) return undefined;
  if (Math.abs(r + 1) < 1e-7) return 'Check the sign.';
  const f = FACTORS.find(([k]) => Math.abs(Math.abs(r) - k) < 1e-7 * k);
  if (f) return `${r < 0 ? 'Check the sign, and a constant factor: y' : 'Off by a constant factor: y'}ours is ${f[1]} the answer${r < 0 ? ' (up to sign)' : ''}.`;
  return 'Off by a constant factor.';
}

const fmt = (x) => {
  const r = Math.round(x);
  return Math.abs(x - r) < 1e-9 ? String(r) : String(Number(x.toPrecision(4)));
};

/** Exact symbolic numbers: '15π/8', 'sqrt(2)/2', a computed float, … (plain fractions keep the Frac path). */
function checkNumber(spec, response) {
  const wantF = plainFrac(spec.value);
  if (blankText(response)) return { ok: false, why: wantF ? ENTER_NUMBER : 'Enter a number, like 3π/2 or sqrt(2)/2.' };
  const want = numberValue(spec.value);
  const x = parseNumber(response);
  let got;
  if (x) got = x.valueOf();
  else {
    const r = read(response, []);
    if (r.why) return { ok: false, why: wantF ? ENTER_NUMBER : r.why };
    got = evaluate(r.node, {});
  }
  if (!Number.isFinite(got)) return { ok: false, why: 'Your expression is undefined (a division by zero, or a root or log of a negative?).' };
  const scale = Math.max(1, Math.abs(want));
  const computed = typeof spec.value === 'number' && !wantF;
  const tol = spec.tol ?? (computed ? 1e-7 : 1e-9) * scale;
  // a decimal for a key that doesn't terminate: the exact form is wanted unless `approx` (or `tol`) says otherwise
  if (spec.tol === undefined && !(wantF && terminates(wantF))) {
    const v = decimalVerdict(spec, response, got, want, false);
    if (v) return v;
  }
  if (Math.abs(got - want) <= tol) return { ok: true };
  if (Math.abs(want) > tol && Math.abs(got) > tol) {
    const r = got / want;
    if (Math.abs(r + 1) < 1e-7) return { ok: false, why: 'Check the sign.' };
    const f = FACTORS.find(([k]) => Math.abs(Math.abs(r) - k) < 1e-7 * k);
    if (f) return { ok: false, why: factorWhy(r) };
  }
  return { ok: false };
}

/**
 * Evaluates the author's nodes and the learner's at seeded random points of the domain; points where an author
 * node is undefined are skipped, and so are points where a learner node is (but then the learner's must be defined
 * at least at half of the author's points). → { W, G } (rows per point) or null.
 */
function sample(spec, vars, wants, gots) {
  const count = vars.length ? 12 : 1;
  const rand = rng(`answer|${JSON.stringify([spec.value ?? null, spec.point ?? null, vars])}`);
  const range = (v) => {
    const d = spec.domain;
    if (Array.isArray(d)) return d;
    const hit = d && Object.entries(d).find(([k]) => canon(k) === v);
    return hit ? hit[1] : [-2.5, 2.5];
  };
  const W = [];
  const G = [];
  let wantOk = 0;
  for (let tries = 0; tries < count * 8 && W.length < count; tries++) {
    const env = {};
    for (const v of vars) {
      const [lo, hi] = range(v);
      env[v] = lo + (hi - lo) * rand();
    }
    const w = wants.map((n) => evaluate(n, env));
    if (!w.every(Number.isFinite)) continue;
    wantOk++;
    const g = gots.map((n) => evaluate(n, env));
    if (!g.every(Number.isFinite)) continue;
    W.push(w);
    G.push(g);
  }
  if (W.length < Math.min(count, 3) || W.length < wantOk / 2) return null;
  return { W, G };
}

const column = (rows, k) => rows.map((r) => r[k]);

/** How samples gs relate to ws: equal, a constant shift, a constant nonzero ratio. */
function relate(ws, gs) {
  const scale = 1 + Math.max(...ws.map(Math.abs));
  const tol = 1e-7 * scale;
  if (ws.every((w, i) => Math.abs(gs[i] - w) <= tol)) return { eq: true };
  const d0 = gs[0] - ws[0];
  const shift = ws.every((w, i) => Math.abs(gs[i] - w - d0) <= tol) ? d0 : null;
  let ratio = null;
  const k = ws.reduce((b, w, i) => (Math.abs(w) > Math.abs(ws[b]) ? i : b), 0);
  if (Math.abs(ws[k]) > tol) {
    const r = gs[k] / ws[k];
    if (Math.abs(r) > 1e-9 && ws.every((w, i) => Math.abs(gs[i] - r * w) <= tol * Math.max(1, Math.abs(r)))) ratio = r;
  }
  return { eq: false, shift, ratio };
}

const UNDEFINED = 'Your answer is undefined at most points where the answer is defined.';

function checkExpr(spec, response) {
  if (Array.isArray(spec.value)) return checkTuple({ ...spec, type: 'vector' }, response);
  const vars = specVars(spec);
  if (!vars.length) return checkNumber({ ...spec, type: 'number' }, response);
  if (blankText(response)) return { ok: false, why: 'Type an expression.' };
  const r = read(response, vars);
  if (r.why) return { ok: false, why: r.why };
  const S = sample(spec, vars, [key(spec.value, vars)], [r.node]);
  if (!S) return { ok: false, why: UNDEFINED };
  const rel = relate(column(S.W, 0), column(S.G, 0));
  if (rel.eq || (spec.upToConstant && rel.shift !== null)) return { ok: true };
  if (rel.ratio !== null) return { ok: false, why: factorWhy(rel.ratio) };
  if (rel.shift !== null) return { ok: false, why: `Off by a constant: yours is the answer ${rel.shift > 0 ? '+' : '−'} ${fmt(Math.abs(rel.shift))}.` };
  return { ok: false };
}

// ---- tuples: '(1, 2)', '<2x, y^2, 0>', '⟨1,2,3⟩ + t⟨2,0,-1⟩'

const OPENERS = { '(': ')', '[': ']', '<': '>', '{': '}' };

/** Splits at commas that are not inside any brackets. */
function splitTop(s) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c in OPENERS) depth++;
    else if (')]>}'.includes(c)) depth--;
    else if (c === ',' && depth === 0) {
      out.push(s.slice(start, i));
      start = i + 1;
    }
  }
  out.push(s.slice(start));
  return out;
}

const tupleText = (text) =>
  String(text ?? '')
    .replace(/\\langle/g, '<')
    .replace(/\\rangle/g, '>')
    .replace(/[⟨〈]/g, '<')
    .replace(/[⟩〉]/g, '>')
    .replace(/\\left|\\right/g, '');

/**
 * Reads a vector-valued expression: one tuple, a bare list '1, 2, 3', or a linear combination of tuples
 * ('<1,2,3> + t<2,0,-1>', '2(1, 0) - (0, 1)'). → { nodes: [component node], tex } or { why }.
 */
function readTuple(text, vars) {
  let s = tupleText(text).trim();
  if (!s) return { why: 'Type the components, like <1, 2, 3>.' };
  // "r(t) = <…>": drop a name before "="
  const eq = s.split('=');
  if (eq.length === 2 && !eq[0].includes(',')) s = eq[1].trim();
  // find top-level groups holding a comma
  const groups = [];
  const stack = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c in OPENERS) stack.push({ at: i, comma: false });
    else if (')]>}'.includes(c)) {
      const g = stack.pop();
      if (!g) return { why: `There is an extra "${c}".` };
      if (g.comma && !stack.length) groups.push({ from: g.at, to: i });
    } else if (c === ',' && stack.length) stack[stack.length - 1].comma = true;
  }
  if (stack.length) return { why: `A "${s[stack[stack.length - 1].at]}" is never closed.` };
  if (!groups.length) {
    const parts = splitTop(s);
    if (parts.length === 1) {
      const r = read(s, vars);
      return r.why ? r : { nodes: [r.node], tex: toTex(r.node) };
    }
    groups.push({ from: -1, to: s.length, bare: true });
  }
  const names = groups.map((_, i) => `qq${String.fromCharCode(97 + i)}`);
  const comps = [];
  let rest = '';
  let last = 0;
  for (const [i, g] of groups.entries()) {
    const inner = g.bare ? s : s.slice(g.from + 1, g.to);
    const parts = splitTop(inner);
    if (parts.some((p) => !p.trim())) return { why: 'A component is empty.' };
    const nodes = [];
    for (const p of parts) {
      const r = read(p, vars);
      if (r.why) return r;
      nodes.push(r.node);
    }
    comps.push(nodes);
    if (!g.bare) {
      rest += `${s.slice(last, g.from)} ${names[i]} `;
      last = g.to + 1;
    }
  }
  rest = groups[0].bare ? names[0] : rest + s.slice(last);
  const n = comps[0].length;
  if (comps.some((c) => c.length !== n)) return { why: 'Your vectors have different numbers of components.' };
  const combo = read(rest, [...vars, ...names]);
  if (combo.why) return combo;
  const subst = (node, k) => {
    if (node.type === 'var' && names.includes(node.name)) return comps[names.indexOf(node.name)][k];
    const out = { ...node };
    for (const key of ['arg', 'left', 'right', 'base', 'index']) if (node[key]) out[key] = subst(node[key], k);
    return out;
  };
  const nodes = Array.from({ length: n }, (_, k) => subst(combo.node, k));
  let tex = toTex(combo.node);
  names.forEach((name, i) => {
    tex = tex.split(`\\mathit{${name}}`).join(`\\left\\langle ${comps[i].map(toTex).join(', ')} \\right\\rangle`);
  });
  return { nodes, tex };
}

/** Vectors in expression mode: `vars` given, parallel / unit, or a component that isn't a plain number. */
function vectorExprMode(spec, response) {
  if (spec.vars || spec.parallel || spec.unit || spec.type !== 'vector') return true;
  if ((spec.value ?? []).some((v) => typeof v === 'string' && !isPlainNumber(v))) return true;
  if (response === undefined) return false;
  if (Array.isArray(response)) return response.some((c) => !blankText(c) && !isPlainNumber(c));
  return !blankText(response) && parseVector(response) === null;
}

/** Vectors (expression mode) and points. */
function checkTuple(spec, response) {
  const vars = specVars(spec);
  const n = spec.value.length;
  // a plain-number vector reached here only because a typed entry isn't a plain number: keep its old messages
  const plain = !vectorExprMode(spec);
  const what = spec.type === 'point' ? 'coordinates' : plain ? 'entries' : 'components';
  let nodes;
  if (Array.isArray(response)) {
    if (response.some(blankText)) return { ok: false, why: 'Fill every entry.' };
    const parts = response.map((x) => read(x, vars));
    const bad = parts.find((p) => p.why);
    if (bad) return { ok: false, why: plain ? 'Fill every entry with a number.' : bad.why, wrongAt: parts.map((p) => !!p.why) };
    nodes = parts.map((p) => p.node);
  } else {
    const t = readTuple(response, vars);
    if (t.why) return { ok: false, why: plain ? 'Fill every entry with a number.' : t.why };
    nodes = t.nodes;
  }
  const texts = Array.isArray(response) ? response : componentTexts(response);
  if (nodes.length !== n) return { ok: false, why: `The answer has ${n} ${what}.` };
  const wants = spec.value.map((v) => key(v, vars));
  const S = sample(spec, vars, wants, nodes);
  if (!S) return { ok: false, why: UNDEFINED };
  const flatW = S.W.flat();
  const flatG = S.G.flat();
  const norms = S.G.map((g) => Math.hypot(...g));
  const isUnit = norms.every((x) => Math.abs(x - 1) < 1e-7);
  const whole = relate(flatW, flatG);
  if (spec.parallel) {
    if (norms.every((x) => x < 1e-12)) return { ok: false, why: 'The zero vector has no direction.' };
    if (!whole.eq && whole.ratio === null) return { ok: false, why: 'Not parallel to the answer: it points in a different direction.' };
    if (spec.unit && !isUnit) return { ok: false, why: 'Right direction, but not a unit vector: divide by its length.' };
    return { ok: true };
  }
  const rels = wants.map((_, k) => relate(column(S.W, k), column(S.G, k)));
  // decimal entries for numeric keys that don't terminate follow the number rules (exact form, unless `approx`)
  const rounded = [];
  if (!vars.length && texts?.length === n && spec.tol === undefined) {
    spec.value.forEach((v, k) => {
      const f = plainFrac(v);
      if (f && terminates(f) && !spec.approx) return;
      const verdict = decimalVerdict(spec, texts[k], S.G[0][k], S.W[0][k], !!f);
      if (verdict?.ok) rels[k] = { eq: true };
      else if (verdict) {
        rels[k] = { eq: false, shift: null, ratio: null };
        rounded[k] = verdict.why;
      }
    });
  }
  const wrongAt = rels.map((r) => !r.eq);
  const wrong = wrongAt.filter(Boolean).length;
  if (!wrong) return { ok: true };
  if (wrongAt.every((w, k) => !w || rounded[k])) return { ok: false, wrongAt, why: rounded.find(Boolean) };
  if (spec.unit && whole.ratio !== null && whole.ratio > 0 && !isUnit) return { ok: false, wrongAt, why: 'Right direction, but not a unit vector: divide by its length.' };
  if (wrong === 1) {
    const r = rels[wrongAt.indexOf(true)];
    const sign = r.ratio !== null && Math.abs(r.ratio + 1) < 1e-7;
    return { ok: false, wrongAt, why: `One ${what.slice(0, -1).replace(/ie$/, 'y')} is off${sign ? ': check its sign' : ''}.` };
  }
  if (whole.ratio !== null) return { ok: false, wrongAt, why: factorWhy(whole.ratio) };
  return { ok: false, wrongAt };
}

/** Matrices in expression mode: `vars` given or a cell that isn't a plain number (plain grids keep exact Fracs). */
function matrixExprMode(spec) {
  if (spec.vars) return true;
  return (spec.value ?? []).flat().some((v) => typeof v === 'string' && !isPlainNumber(v));
}

function checkMatrixExpr(spec, response) {
  const vars = specVars(spec);
  const want = spec.value;
  if (!Array.isArray(response) || response.length !== want.length || response.some((row, i) => !Array.isArray(row) || row.length !== want[i].length))
    return { ok: false, why: `The answer is ${want.length}×${want[0].length}.` };
  if (response.flat().some(blankText)) return { ok: false, why: 'Fill every entry.' };
  const parts = response.map((row) => row.map((x) => read(x, vars)));
  const bad = parts.flat().find((p) => p.why);
  if (bad) return { ok: false, why: bad.why, wrongAt: parts.map((row) => row.map((p) => !!p.why)) };
  const wants = want.flat().map((v) => key(v, vars));
  const S = sample(spec, vars, wants, parts.flat().map((p) => p.node));
  if (!S) return { ok: false, why: UNDEFINED };
  const flatWrong = wants.map((_, k) => !relate(column(S.W, k), column(S.G, k)).eq);
  let k = 0;
  const wrongAt = want.map((row) => row.map(() => flatWrong[k++]));
  const wrong = flatWrong.filter(Boolean).length;
  if (!wrong) return { ok: true };
  return { ok: false, wrongAt, why: wrong === 1 ? 'One entry is off.' : wrong <= 2 ? 'Two entries are off.' : undefined };
}

/** The typed entries of one bracketed tuple ('(1.41, π/2)' → ['1.41', 'π/2']), or null for any other shape. */
function componentTexts(text) {
  const m = /^\s*[([<{]([\s\S]*)[)\]>}]\s*$/.exec(tupleText(text));
  if (!m) return null;
  const parts = splitTop(m[1]);
  return parts.length > 1 ? parts.map((p) => p.trim()) : null;
}

function checkPoints(spec, response) {
  const want = spec.value.map((p) => p.map(numberValue));
  let s = tupleText(response).trim();
  if (!s) return { ok: false, why: 'Type the points, like (0, 0), (1, -1).' };
  if (/^\{.*\}$/.test(s)) s = s.slice(1, -1).trim();
  const none = /^(none|no points|no such points|empty|∅|\\varnothing|\\emptyset)?$/i.test(s);
  const pieces = none ? [] : splitTop(s);
  const got = [];
  const texts = [];
  for (const piece of pieces) {
    const t = readTuple(piece, []);
    if (t.why) return { ok: false, why: t.why };
    if (t.nodes.length < 2) return { ok: false, why: 'Write each point in parentheses, like (1, -2).' };
    got.push(t.nodes.map((n) => evaluate(n, {})));
    texts.push(componentTexts(piece) ?? []);
  }
  const dim = want[0]?.length;
  if (dim && got.some((p) => p.length !== dim)) return { ok: false, why: `Each point has ${dim} coordinates.` };
  // per coordinate: exact, or a decimal of a key that doesn't terminate (the number rules: `approx` accepts it)
  const coord = (x, q, keyText, text) => {
    const f = plainFrac(keyText);
    if (spec.tol === undefined && (!f || !terminates(f) || spec.approx)) {
      const verdict = decimalVerdict(spec, text, x, q, !!f);
      if (verdict) return verdict.ok ? 'ok' : 'rounded';
    }
    return Math.abs(x - q) <= (spec.tol ?? 1e-7 * Math.max(1, Math.abs(q))) ? 'ok' : false;
  };
  const match = (p, pi, j) => {
    const marks = p.map((x, i) => coord(x, want[j][i], spec.value[j][i], texts[pi]?.[i]));
    return marks.includes(false) ? false : marks.includes('rounded') ? 'rounded' : 'ok';
  };
  const used = new Set();
  let right = 0;
  let rounded = 0;
  got.forEach((p, pi) => {
    let j = want.findIndex((_, i) => !used.has(i) && match(p, pi, i) === 'ok');
    if (j < 0) j = want.findIndex((_, i) => !used.has(i) && match(p, pi, i) === 'rounded');
    if (j < 0) return;
    used.add(j);
    if (match(p, pi, j) === 'ok') right++;
    else rounded++;
  });
  if (right === want.length && got.length === want.length) return { ok: true };
  if (rounded && right + rounded === want.length && got.length === want.length) return { ok: false, why: RIGHT_EXACT };
  const count = `There ${want.length === 1 ? 'is 1 point' : `are ${want.length} points`}.`;
  if (right === got.length && got.length < want.length) return { ok: false, why: `${got.length ? 'Those are right, but there are more. ' : ''}${count}` };
  if (got.length !== want.length) return { ok: false, why: count };
  const off = got.length - right - rounded;
  return { ok: false, why: off === 1 ? 'One of your points is off.' : undefined };
}

function checkEquation(spec, response) {
  const vars = specVars(spec);
  const text = String(response ?? '');
  if (!text.trim()) return { ok: false, why: 'Type an equation.' };
  const sides = text.split('=');
  if (sides.length === 1) return { ok: false, why: 'Write an equation with "=", like z = 2x + y.' };
  if (sides.length > 2) return { ok: false, why: 'Use one "=" sign.' };
  if (sides.some((x) => !x.trim())) return { ok: false, why: 'One side of "=" is empty.' };
  const [L, R] = sides.map((x) => read(x, vars));
  if (L.why || R.why) return { ok: false, why: L.why ?? R.why };
  const [wl, wr] = String(spec.value).split('=').map((x) => key(x, vars));
  const diff = (a, b) => ({ type: 'bin', op: '-', left: a, right: b });
  const S = sample(spec, vars, [diff(wl, wr)], [diff(L.node, R.node)]);
  if (!S) return { ok: false, why: UNDEFINED };
  const ws = column(S.W, 0);
  const gs = column(S.G, 0);
  if (gs.every((g) => Math.abs(g) < 1e-12)) return { ok: false, why: 'That equation holds everywhere, so it describes no curve or surface.' };
  const rel = relate(ws, gs);
  if (rel.eq || rel.ratio !== null) return { ok: true };
  const shape = relate(ws.map((w) => w - ws[0]), gs.map((g) => g - gs[0]));
  if (shape.eq || shape.ratio !== null) return { ok: false, why: 'Close: the variable terms are right, but the constant is off. Check that your point satisfies the equation.' };
  return { ok: false };
}

function checkLine(spec, response) {
  const t = canon(spec.param ?? 't');
  const P = spec.point.map(numberValue);
  const D = (spec.dir ?? spec.direction).map(numberValue);
  const n = P.length;
  let nodes;
  if (Array.isArray(response)) {
    if (response.some(blankText)) return { ok: false, why: 'Fill every entry.' };
    const parts = response.map((x) => read(x, [t]));
    const bad = parts.find((p) => p.why);
    if (bad) return { ok: false, why: bad.why };
    nodes = parts.map((p) => p.node);
  } else {
    const r = readTuple(response, [t]);
    if (r.why) return { ok: false, why: r.why };
    nodes = r.nodes;
  }
  if (nodes.length !== n) return { ok: false, why: `Give ${n} components, like ${n === 2 ? '<1, 2> + t<3, -1>' : '<1, 2, 3> + t<2, 0, -1>'}.` };
  const at = (tv) => nodes.map((node) => evaluate(node, { [t]: tv }));
  const [A, B, C] = [at(0), at(1), at(2)];
  if (![A, B, C].flat().every(Number.isFinite)) return { ok: false, why: 'Your line is undefined for some t.' };
  const sub = (a, b) => a.map((x, i) => x - b[i]);
  const dotp = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const parallel = (a, b) => {
    const aa = dotp(a, a);
    const bb = dotp(b, b);
    return aa * bb - dotp(a, b) ** 2 <= 1e-9 * aa * bb + 1e-18;
  };
  const v = sub(B, A);
  if (dotp(v, v) < 1e-18) return { ok: false, why: 'Your line does not move: the direction vector is zero (or t is missing).' };
  const w = sub(C, A);
  if (w.some((x, i) => Math.abs(x - 2 * v[i]) > 1e-7 * Math.max(1, Math.abs(x)))) return { ok: false, why: 'That is not a line: t should appear only to the first power.' };
  const dirOk = parallel(v, D);
  const pointOk = parallel(sub(A, P), D);
  if (dirOk && pointOk) return { ok: true };
  if (dirOk) return { ok: false, why: 'Right direction, but your line misses the given point (it is parallel to the answer).' };
  if (pointOk) return { ok: false, why: 'Your line passes through the right point but points the wrong way: check the direction vector.' };
  return { ok: false };
}

/**
 * Does this number-valued spec refuse decimals (exam rules) because a key is symbolic (15π/8, √2, a computed float)?
 * Inputs then say "exact value" up front. Plain fractions (4/3) refuse rounded decimals too but already read as
 * fractions; terminating keys and `approx` / `tol` specs take decimals. → true | false.
 */
export function wantsExact(spec) {
  if (!spec || spec.approx || spec.tol !== undefined) return false;
  const symbolic = (v) => !plainFrac(v);
  switch (spec.type) {
    case 'number':
      return symbolic(spec.value);
    case 'expr':
      return !spec.vars?.length && !Array.isArray(spec.value) && symbolic(spec.value);
    case 'vector':
    case 'point':
      return !spec.vars?.length && (spec.value ?? []).some(symbolic);
    case 'points':
      return (spec.value ?? []).flat().some(symbolic);
    default:
      return false;
  }
}

/**
 * Does this spec take typed expressions (text keyboard, live preview)? Vector / matrix specs only in expression
 * mode; numbers when the expected value is not a plain fraction.
 */
export function isExprSpec(spec) {
  switch (spec?.type) {
    case 'expr':
    case 'equation':
    case 'line':
    case 'point':
    case 'points':
      return true;
    case 'number':
      return !plainFrac(spec.value);
    case 'vector':
      return vectorExprMode(spec);
    case 'matrix':
      return matrixExprMode(spec);
    default:
      return false;
  }
}

/** The spec of one cell of an expression vector / matrix / point (for its preview). */
export function cellSpec(spec) {
  return { type: 'expr', value: '0', vars: spec.vars ?? [] };
}

/**
 * How the learner's text reads, for the live preview under an input: { tex } | { error } | null (nothing to show:
 * empty, a plain number, or an unreadable answer to a plain-number question).
 */
export function previewTex(spec, text) {
  const s = String(text ?? '');
  if (!s.trim() || !spec) return null;
  const vars = specVars(spec);
  const one = (str, vs) => {
    const r = read(str, vs);
    return r.why ? { error: r.why } : { tex: toTex(r.node) };
  };
  switch (spec.type) {
    case 'number':
      if (isPlainNumber(s)) return null;
      if (plainFrac(spec.value)) {
        const r = read(s, []);
        return r.why ? null : { tex: toTex(r.node) };
      }
      return one(s, []);
    case 'expr':
      if (Array.isArray(spec.value)) return previewTex({ ...spec, type: 'vector' }, s);
      if (!vars.length && isPlainNumber(s)) return null;
      return one(s, vars);
    case 'equation': {
      const sides = s.split('=');
      if (sides.length > 2) return { error: 'Use one "=" sign.' };
      const parts = sides.map((x) => (x.trim() ? one(x, vars) : { tex: '' }));
      const bad = parts.find((p) => p.error);
      return bad ?? { tex: parts.map((p) => p.tex).join(' = ') };
    }
    case 'vector':
    case 'point':
    case 'line': {
      const r = readTuple(s, spec.type === 'line' ? [canon(spec.param ?? 't')] : vars);
      return r.why ? { error: r.why } : { tex: r.tex };
    }
    case 'points': {
      let body = tupleText(s).trim();
      if (/^\{.*\}$/.test(body)) body = body.slice(1, -1);
      const out = [];
      for (const piece of splitTop(body)) {
        if (!piece.trim()) continue;
        const r = readTuple(piece, []);
        if (r.why) return { error: r.why };
        out.push(r.tex.replace(/^\\left\\langle (.*) \\right\\rangle$/, '($1)'));
      }
      return { tex: `\\{${out.join(',\\; ')}\\}` };
    }
    default:
      return isExprSpec(spec) ? one(s, vars) : null;
  }
}

/** Plain text of the expected answer of a calculus spec (fills a typed blank on reveal); '' when none. */
export function exprRevealText(spec) {
  switch (spec.type) {
    case 'expr':
      return Array.isArray(spec.value) ? `<${spec.value.join(', ')}>` : String(spec.value);
    case 'equation':
      return String(spec.value);
    case 'point':
      return `(${spec.value.join(', ')})`;
    case 'points':
      return spec.value.map((p) => `(${p.join(', ')})`).join(', ');
    case 'line':
      return `<${spec.point.join(', ')}> + ${spec.param ?? 't'}<${(spec.dir ?? spec.direction).join(', ')}>`;
    default:
      return '';
  }
}
