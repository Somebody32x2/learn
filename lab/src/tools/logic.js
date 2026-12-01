/**
 * Propositional logic: type any formula (symbols, ASCII or words) and get its full truth table with a column for
 * every subformula, its verdict (tautology, contradiction, contingency), canonical and minimal DNF / CNF
 * (Quine–McCluskey), an equivalence check against a second formula and an entailment check for an argument. The
 * figure is a Venn diagram of the truth set for up to three variables and a Karnaugh map for four.
 */
import { el } from '../../../lectern/src/core/dom.js';
import { inlineMath } from '../../../lectern/src/core/mobject.js';
import { Form, Figure, FieldError, results, explain, math } from '../ui.js';
import { parse, parseList, tex, texVar, varsOf, truthTable, classify, minterms, maxterms, simplest, canonicalDNF, canonicalCNF, literalCount, varValue, LogicError } from '../math/logic.js';

const LAWS = [
  { label: 'De Morgan', values: { mode: 'equiv', phi: '¬(P ∧ Q)', psi: '¬P ∨ ¬Q' } },
  { label: 'Contrapositive', values: { mode: 'equiv', phi: 'P → Q', psi: '¬Q → ¬P' } },
  { label: 'Implication as disjunction', values: { mode: 'equiv', phi: 'P → Q', psi: '¬P ∨ Q' } },
  { label: 'Distribution', values: { mode: 'equiv', phi: 'P ∧ (Q ∨ R)', psi: '(P ∧ Q) ∨ (P ∧ R)' } },
  { label: 'Exportation', values: { mode: 'equiv', phi: '(P ∧ Q) → R', psi: 'P → (Q → R)' } },
  { label: 'Converse (not equivalent)', values: { mode: 'equiv', phi: 'P → Q', psi: 'Q → P' } },
];

const FORMULAS = [
  { label: 'Modus ponens as a tautology', values: { mode: 'one', phi: '((P → Q) ∧ P) → Q' } },
  { label: 'A contingent formula', values: { mode: 'one', phi: '(P ∨ Q) → (P ∧ ¬R)' } },
  { label: 'Contradiction', values: { mode: 'one', phi: '(P → Q) ∧ P ∧ ¬Q' } },
  { label: 'Simplify me', values: { mode: 'one', phi: '(P ∧ Q ∧ ¬R) ∨ (P ∧ Q ∧ R) ∨ (¬P ∧ Q ∧ R) ∨ (P ∧ ¬Q ∧ R)' } },
  { label: 'Four switches', values: { mode: 'one', phi: '(A ∧ ¬B) ∨ (A ∧ C) ∨ (B ∧ ¬C ∧ ¬D)' } },
  { label: 'In words', values: { mode: 'one', phi: 'rain and not umbrella implies wet' } },
];

const ARGUMENTS = [
  { label: 'Modus ponens', values: { mode: 'entail', prem: 'P → Q, P', phi: 'Q' } },
  { label: 'Modus tollens', values: { mode: 'entail', prem: 'rain → wet, ¬wet', phi: '¬rain' } },
  { label: 'Hypothetical syllogism', values: { mode: 'entail', prem: 'P → Q, Q → R', phi: 'P → R' } },
  { label: 'Disjunctive syllogism', values: { mode: 'entail', prem: 'P ∨ Q, ¬P', phi: 'Q' } },
  { label: 'Affirming the consequent (invalid)', values: { mode: 'entail', prem: 'P → Q, Q', phi: 'P' } },
];

const KEYS = [['¬', '¬'], ['∧', ' ∧ '], ['∨', ' ∨ '], ['→', ' → '], ['↔', ' ↔ '], ['⊕', ' ⊕ '], ['(', '('], [')', ')'], ['T', 'T'], ['F', 'F']];

const ROW_LIMIT = 64; // rows drawn in the table (6 variables); the rest is still computed
const QM_LIMIT = 6;
const TERM_LIMIT = 16; // canonical forms written out up to this many terms
const NAMES = ['A', 'B', 'C'];

let uid = 0;

export function render(page) {
  const link = el('link', { rel: 'stylesheet', href: 'css/logic.css' });
  document.head.append(link);

  const form = new Form(page.controls, { onChange: update });
  const fig = new Figure(page.figure, { label: 'The truth set of the formula' });
  const kmapBox = el('div', { class: 'logic-kmap', hidden: true });
  page.figure.append(kmapBox);

  form.section('Try one');
  form.presets('Laws (equivalences)', LAWS);
  form.presets('Single formulas', FORMULAS);
  form.presets('Arguments (entailment)', ARGUMENTS);

  form.section('Formulas');
  form.choice('mode', { label: 'Check', options: [['one', 'One formula'], ['equiv', '$\\varphi \\equiv \\psi$'], ['entail', '$\\Gamma \\models \\varphi$']], value: 'one' });
  const prem = logicField(form, 'prem', { label: 'Premises $\\Gamma$, separated by commas', value: 'P ∨ Q, ¬R', list: true, placeholder: 'P → Q, P' });
  const phi = logicField(form, 'phi', { label: 'Formula $\\varphi$', value: '(P ∨ Q) → (P ∧ ¬R)', placeholder: 'P → Q' });
  const psi = logicField(form, 'psi', { label: 'Compare with $\\psi$', value: '(¬P ∧ ¬Q) ∨ (P ∧ ¬R)', placeholder: '¬P ∨ Q' });
  let target = phi;
  for (const f of [prem, phi, psi]) f.input.addEventListener('focus', () => (target = f));
  form.host.append(keypad(() => (target.hidden ? phi : target)));
  form.hint('Variables are letters or words. Type ¬ as ~ ! not, ∧ as & and, ∨ as | or, → as -> implies, ↔ as <-> iff, ⊕ as xor; T and F are true and false. Binding, tightest first: ¬, ∧, ⊕, ∨, →, ↔; a chain of → groups to the right.');

  form.section('Table');
  form.choice('notation', { label: 'Write values as', options: [['TF', 'T and F'], ['10', '1 and 0']], value: 'TF' });
  form.toggle('subs', { label: 'A column for every subformula', value: true });

  explain(page.notes, [
    ['Reading a formula', 'Every connective is a function of truth values, so a formula with $n$ variables is settled by $2^n$ rows. The columns build it up the way you would by hand: each subformula once, inner ones first. The preview under each field shows how it was grouped.'],
    ['Normal forms', 'The canonical DNF has one term per T row (its minterm), the canonical CNF one clause per F row. Quine–McCluskey merges terms that differ in one variable, $(P\\land Q)\\lor(P\\land\\lnot Q) = P$, until nothing merges, then picks the fewest of those prime implicants that still cover every T row. On the Karnaugh map, each term is a block of 1, 2, 4 or 8 neighbouring T cells.'],
    ['Equivalence and entailment', '$\\varphi \\equiv \\psi$ when they agree in every row, that is when $\\varphi \\leftrightarrow \\psi$ is a tautology. $\\Gamma \\models \\varphi$ when no row makes every premise true and $\\varphi$ false; such a row is a counterexample to the argument. Premises that are never all true entail anything.'],
  ]);

  form.fire();

  function update() {
    const mode = form.get('mode');
    form.show('psi', mode === 'equiv');
    form.show('prem', mode === 'entail');
    phi.setLabel(mode === 'entail' ? 'Conclusion $\\varphi$' : 'Formula $\\varphi$');
    let st;
    try {
      st = compute(mode);
    } catch (err) {
      if (!(err instanceof FieldError || err instanceof LogicError)) console.error(err);
      results(page.results, [{ text: err instanceof FieldError || err instanceof LogicError ? err.message : `Can't compute this: ${err.message}`, tone: 'bad' }]);
      return;
    }
    draw(st);
    report(st);
  }

  function compute(mode) {
    const need = (f, what) => {
      if (!f.parsed) throw new FieldError(`${what}: ${f.error}`);
      return f.parsed;
    };
    const a = need(phi, mode === 'entail' ? 'Conclusion' : 'Formula');
    const b = mode === 'equiv' ? need(psi, 'Compare with') : null;
    const premises = mode === 'entail' ? need(prem, 'Premises') : [];
    const roots = mode === 'equiv' ? [a, b] : mode === 'entail' ? [...premises, a] : [a];
    const t = truthTable(roots, { vars: varsOf(roots) });
    const phiCol = t.rootCols[mode === 'entail' ? premises.length : 0];
    const st = { mode, a, b, premises, t, phiCol, psiCol: b ? t.rootCols[1] : null, hits: new Set(), support: new Set() };
    if (mode === 'equiv') for (let i = 0; i < t.N; i++) if (phiCol.values[i] !== st.psiCol.values[i]) st.hits.add(i);
    if (mode === 'entail') {
      const pcols = t.rootCols.slice(0, premises.length).map((c) => c.values);
      for (let i = 0; i < t.N; i++) {
        if (!pcols.every((p) => p[i])) continue;
        st.support.add(i);
        if (!phiCol.values[i]) st.hits.add(i);
      }
    }
    st.kind = classify(phiCol.values);
    if (t.n <= QM_LIMIT) {
      st.simple = simplest(phiCol.values, t.vars);
      if (b) st.simplePsi = simplest(st.psiCol.values, t.vars);
    }
    return st;
  }

  // ---------------------------------------------------------------- figure

  function draw(st) {
    const { t } = st;
    const venn = t.n >= 1 && t.n <= 3;
    const kmap = t.n === 4;
    fig.box.hidden = !venn;
    kmapBox.hidden = !kmap;
    if (venn) drawVenn(st);
    if (kmap) drawKmap(st);
    page.figure.hidden = !venn && !kmap;
  }

  function drawVenn({ t, mode, phiCol, hits, support }) {
    const n = t.n;
    const code = (i) => t.vars.map((_, j) => (varValue(i, j, n) ? '' : '!') + NAMES[j]).join('&');
    const blue = [];
    const red = [];
    for (let i = 0; i < t.N; i++) {
      if (hits.has(i)) red.push(code(i));
      else if (mode === 'entail' ? support.has(i) : phiCol.values[i]) blue.push(code(i));
    }
    const caption = mode === 'equiv' ? 'Blue: both true. Red: $\\varphi$ and $\\psi$ differ.' : mode === 'entail' ? 'Blue: every premise true. Red: a counterexample.' : 'Shaded: where $\\varphi$ is true.';
    fig.build((s) => {
      s.text(caption, { x: 480, y: 36, size: 28, color: s.C.muted });
      const v = s.venn({ sets: NAMES.slice(0, n), labels: t.vars.map(vennLabel), x: 480, y: 326 });
      if (blue.length) v.shade(blue, { color: 'blue' });
      if (red.length) v.shade(red, { color: 'red' });
      return {};
    });
  }

  function drawKmap({ t, mode, phiCol, hits, support, simple }) {
    const tf = form.get('notation') === 'TF';
    const gray = [0, 1, 3, 2];
    const bit = (x, k) => ((x >> k) & 1 ? (tf ? 'T' : '1') : tf ? 'F' : '0');
    const pair = (g) => bit(g, 1) + bit(g, 0);
    const [p, q, r, s] = t.vars.map(texVar);
    const head = el('tr', {}, el('th', { class: 'logic-kmap-corner', html: math(`${p}${q} \\backslash ${r}${s}`) }), ...gray.map((g) => el('th', { text: pair(g) })));
    const body = gray.map((gr) =>
      el(
        'tr',
        {},
        el('th', { text: pair(gr) }),
        ...gray.map((gc) => {
          const m = (gr << 2) | gc;
          const i = t.N - 1 - m;
          const on = phiCol.values[i] === 1;
          return el(
            'td',
            { class: [on ? 'is-t' : 'is-f', hits.has(i) && 'is-hit', mode === 'entail' && support.has(i) && !hits.has(i) && 'is-support'] },
            el('span', { class: 'logic-kmap-v', text: on ? (tf ? 'T' : '1') : tf ? 'F' : '0' }),
            el('span', { class: 'logic-kmap-m', text: String(m) }),
          );
        }),
      ),
    );
    const terms = simple ? simple.dnfTerms.length : 0;
    kmapBox.replaceChildren(
      el('p', { class: 'logic-kmap-cap', html: inlineMath(mode === 'equiv' ? 'Karnaugh map of $\\varphi$; highlighted cells are where $\\psi$ differs.' : mode === 'entail' ? 'Karnaugh map of the conclusion $\\varphi$; highlighted cells are counterexamples.' : `Karnaugh map of $\\varphi$, rows and columns in Gray-code order (neighbours differ in one variable, edges wrap around). The minimal DNF below covers its T cells with ${terms} block${terms === 1 ? '' : 's'}.`) }),
      el('div', { class: 'logic-kmap-grid' }, el('table', { class: 'lab-table' }, el('thead', {}, head), el('tbody', {}, ...body))),
    );
  }

  // ---------------------------------------------------------------- results

  function report(st) {
    const { t, mode, a, b, premises, phiCol, hits, support, kind } = st;
    const rows = [];
    const ones = countOnes(phiCol.values);
    const rowsTex = `${t.N} row${t.N === 1 ? '' : 's'}`;
    if (mode === 'one') {
      rows.push({ label: '\\varphi', value: tex(a) });
      rows.push({
        label: '\\text{Verdict}',
        value: `\\text{${kind[0].toUpperCase()}${kind.slice(1)}}`,
        big: true,
        tone: kind === 'tautology' ? 'ok' : kind === 'contradiction' ? 'bad' : undefined,
        note: kind === 'tautology' ? `True in all ${rowsTex}.` : kind === 'contradiction' ? `False in all ${rowsTex}.` : `True in ${ones} of the ${rowsTex}, so it is satisfiable but not valid.`,
      });
    } else if (mode === 'equiv') {
      rows.push({ label: '\\varphi', value: tex(a) });
      rows.push({ label: '\\psi', value: tex(b) });
      const same = !hits.size;
      rows.push({
        label: '\\varphi \\equiv \\psi\\,?',
        value: same ? '\\text{Equivalent}' : '\\text{Not equivalent}',
        big: true,
        tone: same ? 'ok' : 'bad',
        note: same ? `They agree in all ${rowsTex}, so $\\varphi \\leftrightarrow \\psi$ is a tautology.` : `They differ in ${hits.size} of the ${rowsTex} (highlighted in the table).`,
      });
    } else {
      const g = premises.length ? premises.map(tex).join(',\\ ') : '';
      rows.push({ label: '\\text{Argument}', value: `${g} \\models ${tex(a)}` });
      const valid = !hits.size;
      rows.push({
        label: '\\text{Verdict}',
        value: valid ? '\\text{Valid}' : '\\text{Invalid}',
        big: true,
        tone: valid ? 'ok' : 'bad',
        note: !premises.length
          ? valid
            ? 'No premises: valid exactly when the conclusion is a tautology, and it is.'
            : 'No premises: valid only if the conclusion is a tautology, and it is not.'
          : !support.size
            ? 'The premises are never all true together, so the argument holds vacuously.'
            : valid
              ? `In each of the ${support.size} row${support.size === 1 ? '' : 's'} where every premise is true, so is the conclusion.`
              : `${hits.size} counterexample${hits.size === 1 ? '' : 's'}: ${hits.size === 1 ? 'a row' : 'rows'} with every premise true and the conclusion false (highlighted).`,
      });
    }
    results(page.results, rows);

    page.results.append(tableBlock(st));

    const more = [{ head: mode === 'entail' ? 'Normal forms of the conclusion' : 'Normal forms of $\\varphi$' }];
    const ms = minterms(phiCol.values);
    const Ms = maxterms(phiCol.values);
    more.push({ label: '\\text{Minterms}', value: termList('\\sum m', ms), note: 'rows where it is true, numbered as binary with T = 1' });
    more.push({ label: '\\text{Maxterms}', value: termList('\\prod M', Ms) });
    if (st.simple) {
      const { dnfTerms, cnfTerms, exact } = st.simple;
      more.push({ label: '\\text{Minimal DNF}', value: tex(st.simple.dnf), note: `${termCount(dnfTerms, t.n)}${exact ? '' : '; the search was cut short, so this may not be the smallest'}` });
      more.push({ label: '\\text{Minimal CNF}', value: tex(st.simple.cnf), note: termCount(cnfTerms, t.n, 'clause') });
      if (st.simplePsi) more.push({ label: '\\text{Minimal DNF of }\\psi', value: tex(st.simplePsi.dnf) });
    } else more.push({ text: `Quine–McCluskey runs for up to ${QM_LIMIT} variables; this formula has ${t.n}.` });
    more.push(ms.length <= TERM_LIMIT ? { label: '\\text{Canonical DNF}', value: tex(canonicalDNF(phiCol.values, t.vars)) } : { label: '\\text{Canonical DNF}', value: `\\text{${ms.length} terms}`, note: 'too long to write out' });
    more.push(Ms.length <= TERM_LIMIT ? { label: '\\text{Canonical CNF}', value: tex(canonicalCNF(phiCol.values, t.vars)) } : { label: '\\text{Canonical CNF}', value: `\\text{${Ms.length} clauses}`, note: 'too long to write out' });
    const host = el('div');
    results(host, more);
    page.results.append(...host.children);
  }

  function tableBlock({ t, mode, phiCol, psiCol, hits, support }) {
    const tf = form.get('notation') === 'TF';
    const showSubs = form.get('subs');
    const roots = new Set(t.rootCols);
    const cols = [...t.varCols, ...t.columns.filter((c) => showSubs || roots.has(c))];
    for (const c of t.rootCols) if (c.isVar && !cols.slice(t.varCols.length).includes(c)) cols.push(c); // a bare-variable root gets its own column too
    const tags = new Map();
    if (mode === 'equiv') {
      tags.set(phiCol, '\\varphi');
      tags.set(psiCol, psiCol === phiCol ? '\\varphi,\\ \\psi' : '\\psi');
    } else if (mode === 'entail') {
      t.rootCols.slice(0, -1).forEach((c) => tags.set(c, tags.has(c) ? tags.get(c) : '\\text{premise}'));
      tags.set(phiCol, '\\varphi');
    } else tags.set(phiCol, '\\varphi');

    const nv = t.varCols.length;
    const head = el(
      'tr',
      {},
      el('th', { class: 'logic-m', title: 'minterm number', text: 'm' }),
      ...cols.map((c, j) =>
        el('th', { class: [j === nv && 'is-sep', tags.has(c) && j >= nv && 'is-main'], scope: 'col' }, el('span', { html: math(c.tex) }), tags.has(c) && j >= nv ? el('span', { class: 'logic-tag', html: math(tags.get(c)) }) : null),
      ),
    );
    let rowIdx = [...Array(t.N).keys()];
    let cap = '';
    if (t.N > ROW_LIMIT) {
      const pick = hits.size ? [...hits] : rowIdx;
      rowIdx = pick.slice(0, ROW_LIMIT);
      cap = hits.size ? `Showing ${rowIdx.length} of the ${hits.size} highlighted rows (of ${t.N}).` : `Showing the first ${ROW_LIMIT} of ${t.N} rows.`;
    }
    const val = (x) => (x ? (tf ? 'T' : '1') : tf ? 'F' : '0');
    const body = rowIdx.map((i) =>
      el(
        'tr',
        { class: [hits.has(i) && 'is-hit', mode === 'entail' && hits.has(i) && 'is-counter', support.has(i) && !hits.has(i) && 'is-support'] },
        el('td', { class: 'logic-m', text: String(t.N - 1 - i) }),
        ...cols.map((c, j) => el('td', { class: [c.values[i] ? 'is-t' : 'is-f', j === nv && 'is-sep', tags.has(c) && j >= nv && 'is-main'], text: val(c.values[i]) })),
      ),
    );
    if (!cap) {
      if (mode === 'equiv') cap = hits.size ? 'Highlighted: the rows where $\\varphi$ and $\\psi$ differ.' : 'The $\\varphi$ and $\\psi$ columns match in every row.';
      else if (mode === 'entail') cap = hits.size ? 'Highlighted: counterexamples (every premise T, conclusion F). Marked on the left: rows where every premise is true.' : 'Marked on the left: the rows where every premise is true; the conclusion is true in each.';
    }
    return el(
      'div',
      { class: 'logic-table-block' },
      el('div', { class: 'lab-table-wrap' }, el('table', { class: 'lab-table logic-table' }, el('thead', {}, head), el('tbody', {}, ...body))),
      cap ? el('p', { class: 'logic-cap', html: inlineMath(cap) }) : null,
    );
  }

  return () => {
    fig.destroy();
    link.remove();
  };
}

// ---------------------------------------------------------------- helpers

/** A text field that parses as propositional logic (registered on the form so presets and show() reach it). */
function logicField(form, name, { label, value = '', list = false, placeholder = '' }) {
  const id = `logic-f${++uid}`;
  const input = el('input', { class: 'lab-in', id, type: 'text', value, placeholder, spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', inputmode: 'text', 'aria-describedby': `${id}-p` });
  const preview = el('div', { class: 'lab-preview', id: `${id}-p`, 'aria-live': 'polite' });
  const labelEl = el('label', { for: id, class: 'lab-label', html: inlineMath(label) });
  const box = el('div', { class: 'lab-field' }, labelEl, input, preview);
  let shown = label;
  const f = {
    name,
    kind: 'logic',
    box,
    input,
    parsed: null,
    error: null,
    get value() {
      return input.value;
    },
    set(v) {
      input.value = v;
      parseNow();
    },
    setLabel(text) {
      if (text === shown) return;
      shown = text;
      labelEl.innerHTML = inlineMath(text);
    },
  };
  function parseNow() {
    try {
      f.parsed = list ? parseList(input.value) : parse(input.value);
      f.error = null;
      box.classList.remove('is-bad');
      preview.innerHTML = list ? (f.parsed.length ? math(f.parsed.map(tex).join(',\\quad ')) : 'No premises: the conclusion must be a tautology.') : math(tex(f.parsed));
    } catch (err) {
      f.parsed = null;
      f.error = err.message;
      box.classList.add('is-bad');
      preview.textContent = err.message;
    }
  }
  input.addEventListener('input', () => {
    parseNow();
    form.later();
  });
  parseNow();
  form.host.append(box);
  form.fields.set(name, f);
  return f;
}

/** Symbol keys that type into the last focused formula field. */
function keypad(field) {
  const row = el('div', { class: 'lab-chips logic-keys', role: 'group', 'aria-label': 'Insert a symbol' });
  for (const [label, text] of KEYS) {
    const b = el('button', { type: 'button', class: 'lab-chip logic-key', text: label, 'aria-label': `Insert ${label}` });
    b.addEventListener('pointerdown', (e) => e.preventDefault()); // keep the caret where it is
    b.addEventListener('click', () => {
      const { input } = field();
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? start;
      const before = input.value.slice(0, start);
      const ins = text.startsWith(' ') && /\s$/.test(before) ? text.trimStart() : text;
      input.setRangeText(ins, start, end, 'end');
      input.dispatchEvent(new Event('input'));
    });
    row.append(b);
  }
  return el('div', { class: 'lab-field' }, el('span', { class: 'lab-label', text: 'Symbols' }), row);
}

const countOnes = (values) => values.reduce((s, x) => s + x, 0);

const vennLabel = (name) => {
  const m = /^([A-Za-z])_?(\d+)$/.exec(name);
  return m ? `${m[1]}_${m[2]}` : name;
};

function termList(head, ms) {
  if (!ms.length) return `${head}(\\,)\\ \\text{(none)}`;
  if (ms.length > 48) return `${head}(${ms.slice(0, 24).join(', ')}, \\dots)\\ \\text{(${ms.length} in all)}`;
  return `${head}(${ms.join(', ')})`;
}

function termCount(terms, n, word = 'term') {
  const lits = terms.reduce((s, t) => s + literalCount(t, n), 0);
  return `${terms.length} ${word}${terms.length === 1 ? '' : 's'}, ${lits} literal${lits === 1 ? '' : 's'}`;
}
