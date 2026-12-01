/**
 * Propositional logic: type any formula (symbols, ASCII or words) and get its full truth table with a column for
 * every subformula, its verdict (tautology, contradiction, contingent), canonical and minimal DNF / CNF
 * (Quine–McCluskey), an equivalence check against a second formula and an entailment check for an argument. The
 * figure is a Venn diagram of the truth set for up to three variables and a Karnaugh map for four.
 *
 * Colours mean the same thing in the figure and the table: blue = true (the formula; both formulas; every premise
 * and the conclusion), red = a row where the two formulas differ or a counterexample to the argument.
 *
 * Published: mode ('one' | 'equiv' | 'entail'), vars (variable names), rows (2^n), kind ('tautology' |
 * 'contradiction' | 'contingent', of φ, the conclusion in entail mode), trueRows (rows where φ is true), minterms
 * (minterm numbers of φ), dnf / cnf (minimal forms of φ as text with ¬ ∧ ∨, null past 6 variables), equivalent
 * (φ ≡ ψ in equiv mode, else null), differ (rows where they differ, equiv mode), entails (Γ ⊨ φ in entail mode,
 * else null), counterexample ({ P: true, … } for the first differing row / counterexample, else null), or error.
 */
import { el } from '../../../lectern/src/core/dom.js';
import { inlineMath } from '../../../lectern/src/core/mobject.js';
import { Form, Figure, FieldError, results, explain, worked, legend, math, useCss } from '../ui.js';
import { parse, parseList, tex, str, texVar, varsOf, truthTable, classify, kindWord, assignment, minterms, maxterms, simplest, canonicalDNF, canonicalCNF, literalCount, varValue, LogicError } from '../math/logic.js';

const FORMULAS = [
  { label: 'A contingent formula', values: { mode: 'one', phi: '(P ∨ Q) → (P ∧ ¬R)' } },
  { label: 'Modus ponens is a tautology', values: { mode: 'one', phi: '((P → Q) ∧ P) → Q' } },
  { label: 'A contradiction', values: { mode: 'one', phi: '(P → Q) ∧ P ∧ ¬Q' } },
  { label: 'Simplify me', values: { mode: 'one', phi: '(P ∧ Q ∧ ¬R) ∨ (P ∧ Q ∧ R) ∨ (¬P ∧ Q ∧ R) ∨ (P ∧ ¬Q ∧ R)' } },
  { label: 'Four variables (Karnaugh map)', values: { mode: 'one', phi: '(A ∧ ¬B) ∨ (A ∧ C) ∨ (B ∧ ¬C ∧ ¬D)' } },
  { label: 'Typed in words', values: { mode: 'one', phi: 'rain and not umbrella implies wet' } },
];

const LAWS = [
  { label: 'De Morgan', values: { mode: 'equiv', phi: '¬(P ∧ Q)', psi: '¬P ∨ ¬Q' } },
  { label: 'Contrapositive', values: { mode: 'equiv', phi: 'P → Q', psi: '¬Q → ¬P' } },
  { label: 'Implication as disjunction', values: { mode: 'equiv', phi: 'P → Q', psi: '¬P ∨ Q' } },
  { label: 'Distribution', values: { mode: 'equiv', phi: 'P ∧ (Q ∨ R)', psi: '(P ∧ Q) ∨ (P ∧ R)' } },
  { label: 'Exportation', values: { mode: 'equiv', phi: '(P ∧ Q) → R', psi: 'P → (Q → R)' } },
  { label: 'Converse (not equivalent)', values: { mode: 'equiv', phi: 'P → Q', psi: 'Q → P' } },
];

const ARGUMENTS = [
  { label: 'Modus ponens', values: { mode: 'entail', prem: 'P → Q, P', phi: 'Q' } },
  { label: 'Modus tollens', values: { mode: 'entail', prem: 'rain → wet, ¬wet', phi: '¬rain' } },
  { label: 'Hypothetical syllogism', values: { mode: 'entail', prem: 'P → Q, Q → R', phi: 'P → R' } },
  { label: 'Disjunctive syllogism', values: { mode: 'entail', prem: 'P ∨ Q, ¬P', phi: 'Q' } },
  { label: 'Affirming the consequent (invalid)', values: { mode: 'entail', prem: 'P → Q, Q', phi: 'P' } },
];

/** [label, text inserted, spaced?]: binary connectives get a space on each side. */
const KEYS = [['¬', '¬'], ['∧', '∧', true], ['∨', '∨', true], ['→', '→', true], ['↔', '↔', true], ['⊕', '⊕', true], ['(', '('], [')', ')'], ['T', 'T'], ['F', 'F']];

const ROW_LIMIT = 64; // rows drawn in the table (6 variables); the rest is still computed
const QM_LIMIT = 6;
const TERM_LIMIT = 16; // canonical forms written out up to this many terms
const NAMES = ['A', 'B', 'C'];
const KIND = { tautology: 'Tautology', contradiction: 'Contradiction', contingent: 'Contingent' };

let uid = 0;

export function render(page) {
  useCss('../../css/logic.css', import.meta.url);

  const form = new Form(page.controls, { onChange: update });
  const fig = new Figure(page.figure, { label: 'The truth set of the formula' });
  const kmapBox = el('div', { class: 'logic-kmap', hidden: true });
  page.figure.append(kmapBox);
  const how = el('div');
  page.results.after(how);

  form.section('Try one');
  form.presets('One formula', FORMULAS);
  form.presets('Laws: are two formulas equivalent?', LAWS);
  form.presets('Arguments: does the conclusion follow?', ARGUMENTS);

  form.section('Formulas');
  form.choice('mode', { label: 'Check', options: [['one', 'One formula'], ['equiv', '$\\varphi \\equiv \\psi$ ?'], ['entail', '$\\Gamma \\models \\varphi$ ?']], value: 'one' });
  form.hint('One formula: tautology or not. $\\varphi \\equiv \\psi$: are two formulas equivalent? $\\Gamma \\models \\varphi$: does the conclusion follow from the premises?');
  const prem = logicField(form, 'prem', { label: 'Premises $\\Gamma$, separated by commas', value: 'P ∨ Q, ¬R', list: true, placeholder: 'P → Q, P' });
  const phi = logicField(form, 'phi', { label: 'Formula $\\varphi$', value: FORMULAS[0].values.phi, placeholder: 'P → Q' });
  const psi = logicField(form, 'psi', { label: 'Compare with $\\psi$', value: '(¬P ∧ ¬Q) ∨ (P ∧ ¬R)', placeholder: '¬P ∨ Q' });
  const pad = keypad(() => (target.hidden ? phi : target));
  let target = phi;
  for (const f of [prem, phi, psi]) {
    f.input.addEventListener('focus', () => {
      target = f;
      pad.show(f);
    });
  }
  form.host.append(pad.box);
  form.hint('Type symbols or their ASCII / word forms: ¬ as ~ ! not, ∧ as & and, ∨ as | or, → as -> implies, ↔ as <-> iff, ⊕ as xor; T and F are the constants. Variables are letters or words (P, Q, rain).');
  form.hint('Binding, tightest first: ¬, ∧, ⊕, ∨, →, ↔. So P ∨ Q ∧ R means P ∨ (Q ∧ R), and P → Q → R means P → (Q → R).');

  form.section('Table');
  form.choice('notation', { label: 'Write values as', options: [['TF', 'T and F'], ['10', '1 and 0']], value: 'TF' });
  form.toggle('subs', { label: 'A column for every subformula', value: true });

  form.fire();

  function update() {
    const mode = form.get('mode');
    form.show('psi', mode === 'equiv');
    form.show('prem', mode === 'entail');
    phi.setLabel(mode === 'entail' ? 'Conclusion $\\varphi$' : 'Formula $\\varphi$');
    pad.show(target.hidden ? phi : target);
    explain(page.notes, NOTES[mode]);
    let st;
    try {
      st = compute(mode);
    } catch (err) {
      const known = err instanceof FieldError || err instanceof LogicError;
      if (!known) console.error(err);
      const msg = known ? err.message : `Can't compute this: ${err.message}`;
      results(page.results, [{ text: msg, tone: 'bad' }]);
      how.replaceChildren();
      page.publish({ error: msg });
      return;
    }
    draw(st);
    report(st);
    publish(st);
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
    st.kind = kindWord(classify(phiCol.values));
    st.ones = countOnes(phiCol.values);
    st.first = st.hits.size ? Math.min(...st.hits) : null;
    if (t.n <= QM_LIMIT) {
      st.simple = simplest(phiCol.values, t.vars);
      if (b) st.simplePsi = simplest(st.psiCol.values, t.vars);
    }
    return st;
  }

  function publish(st) {
    const { t, mode, hits, phiCol, simple } = st;
    page.publish({
      mode,
      vars: [...t.vars],
      rows: t.N,
      kind: st.kind,
      trueRows: st.ones,
      minterms: minterms(phiCol.values),
      dnf: simple ? str(simple.dnf) : null,
      cnf: simple ? str(simple.cnf) : null,
      equivalent: mode === 'equiv' ? !hits.size : null,
      differ: mode === 'equiv' ? hits.size : null,
      entails: mode === 'entail' ? !hits.size : null,
      counterexample: st.first === null ? null : assignment(st.first, t.vars),
    });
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
    if (venn || kmap) legend(page.figure, legendItems(st, kmap));
  }

  function legendItems({ mode, hits }, kmap) {
    const where = kmap ? 'cells' : 'regions';
    if (mode === 'one') return [{ color: 'blue', text: `Blue ${where}: $\\varphi$ is true there (T in the $\\varphi$ column of the table)` }];
    if (mode === 'equiv')
      return [
        { color: 'blue', text: 'Blue: $\\varphi$ and $\\psi$ both true' },
        { color: 'red', text: hits.size ? `Red: $\\varphi$ and $\\psi$ differ (the red rows of the table)` : 'Red would mark rows where they differ: there are none' },
      ];
    return [
      { color: 'blue', text: 'Blue: every premise true, and the conclusion too' },
      { color: 'red', text: hits.size ? 'Red: a counterexample, every premise true but the conclusion false' : 'Red would mark a counterexample: there is none' },
    ];
  }

  function drawVenn({ t, mode, phiCol, hits, support }) {
    const n = t.n;
    const code = (i) => t.vars.map((_, j) => (varValue(i, j, n) ? '' : '!') + NAMES[j]).join('&');
    const blue = [];
    const red = [];
    for (let i = 0; i < t.N; i++) {
      if (hits.has(i)) red.push(code(i));
      else if (mode === 'entail' ? support.has(i) : phiCol.values[i]) blue.push(code(i)); // equiv: φ true and not differing, so ψ true too
    }
    const title = mode === 'equiv' ? 'Where $\\varphi$ and $\\psi$ are true, and where they differ' : mode === 'entail' ? 'Where every premise is true' : 'Where $\\varphi$ is true';
    fig.build((s) => {
      s.text(title, { x: 480, y: 36, size: 28, color: s.C.muted });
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
          const blue = !hits.has(i) && (mode === 'entail' ? support.has(i) : on);
          return el(
            'td',
            { class: [blue && 'is-t', hits.has(i) && 'is-hit'] },
            el('span', { class: 'logic-kmap-v', text: on ? (tf ? 'T' : '1') : tf ? 'F' : '0' }),
            el('span', { class: 'logic-kmap-m', text: String(m) }),
          );
        }),
      ),
    );
    const terms = simple ? simple.dnfTerms.length : 0;
    const cap =
      mode === 'equiv'
        ? 'Karnaugh map of $\\varphi$ (cell text is its value); red cells are where $\\psi$ disagrees.'
        : mode === 'entail'
          ? 'Karnaugh map of the conclusion $\\varphi$ (cell text is its value).'
          : `Karnaugh map of $\\varphi$: rows and columns in Gray-code order, so neighbours differ in one variable and the edges wrap around. The minimal DNF covers the blue cells with ${terms} block${terms === 1 ? '' : 's'}.`;
    kmapBox.replaceChildren(el('p', { class: 'logic-kmap-cap', html: inlineMath(cap) }), el('div', { class: 'logic-kmap-grid' }, el('table', { class: 'lab-table' }, el('thead', {}, head), el('tbody', {}, ...body))));
  }

  // ---------------------------------------------------------------- results

  /** "P = T, Q = F" for row i. */
  function rowWords(t, i) {
    const tf = form.get('notation') === 'TF';
    return t.vars.map((name, j) => `$${texVar(name)} = ${varValue(i, j, t.n) ? (tf ? '\\mathrm T' : '1') : tf ? '\\mathrm F' : '0'}$`).join(', ');
  }

  function report(st) {
    const { t, mode, a, b, premises, phiCol, hits, support, kind, ones } = st;
    const rows = [];
    const rowsWord = `${t.N} row${t.N === 1 ? '' : 's'}`;
    if (mode === 'one') {
      rows.push({
        label: '\\text{Verdict}',
        value: `\\text{${KIND[kind]}}`,
        big: true,
        tone: kind === 'tautology' ? 'ok' : kind === 'contradiction' ? 'bad' : undefined,
        note: kind === 'tautology' ? `True in all ${rowsWord}: it can't be false.` : kind === 'contradiction' ? `False in all ${rowsWord}: it can't be true.` : `True in ${ones} of the ${rowsWord}: satisfiable, but not always true.`,
      });
      rows.push({ label: '\\varphi', value: tex(a) });
    } else if (mode === 'equiv') {
      const same = !hits.size;
      const i = st.first;
      rows.push({
        label: '\\varphi \\equiv \\psi\\,?',
        value: same ? '\\text{Equivalent}' : '\\text{Not equivalent}',
        big: true,
        tone: same ? 'ok' : 'bad',
        note: same
          ? `They agree in all ${rowsWord}, so $\\varphi \\leftrightarrow \\psi$ is a tautology.`
          : `They differ in ${hits.size} of the ${rowsWord}. For example ${rowWords(t, i)} makes $\\varphi$ ${phiCol.values[i] ? 'true' : 'false'} but $\\psi$ ${st.psiCol.values[i] ? 'true' : 'false'}.`,
      });
      rows.push({ label: '\\varphi', value: tex(a) });
      rows.push({ label: '\\psi', value: tex(b) });
    } else {
      const valid = !hits.size;
      rows.push({
        label: '\\text{Verdict}',
        value: valid ? '\\text{Valid}' : '\\text{Invalid}',
        big: true,
        tone: valid ? 'ok' : 'bad',
        note: !premises.length
          ? valid
            ? 'No premises: valid exactly when the conclusion is a tautology, and it is.'
            : `No premises: valid only if the conclusion is a tautology. Counterexample: ${rowWords(t, st.first)}.`
          : !support.size
            ? 'The premises are never all true together, so the argument holds vacuously.'
            : valid
              ? support.size === 1 ? 'In the one row where every premise is true, the conclusion is true as well.' : `In each of the ${support.size} rows where every premise is true, the conclusion is true as well.`
              : `Counterexample: ${rowWords(t, st.first)} makes every premise true and the conclusion false${hits.size > 1 ? ` (${hits.size} such rows)` : ''}.`,
      });
      const g = premises.length ? premises.map(tex).join(',\\ ') : '';
      rows.push({ label: '\\text{Argument}', value: `${g} \\models ${tex(a)}` });
    }

    const ms = minterms(phiCol.values);
    const Ms = maxterms(phiCol.values);
    const forms = [];
    forms.push({ label: '\\text{Minterms}', value: termList('\\sum m', ms), note: 'the rows where it is true, numbered in binary with T = 1 (the m column)' });
    forms.push({ label: '\\text{Maxterms}', value: termList('\\prod M', Ms), note: 'the rows where it is false' });
    if (st.simple) {
      const { dnfTerms, cnfTerms, exact } = st.simple;
      forms.push({ label: '\\text{Minimal DNF}', value: tex(st.simple.dnf), note: `${termCount(dnfTerms, t.n)}${exact ? '' : '; the search was cut short, so this may not be the smallest'}` });
      forms.push({ label: '\\text{Minimal CNF}', value: tex(st.simple.cnf), note: termCount(cnfTerms, t.n, 'clause') });
      if (st.simplePsi) forms.push({ label: '\\text{Minimal DNF of }\\psi', value: tex(st.simplePsi.dnf) });
    } else forms.push({ text: `Quine–McCluskey runs for up to ${QM_LIMIT} variables; this formula has ${t.n}.` });
    forms.push(ms.length <= TERM_LIMIT ? { label: '\\text{Canonical DNF}', value: tex(canonicalDNF(phiCol.values, t.vars)) } : { label: '\\text{Canonical DNF}', value: `\\text{${ms.length} terms}`, note: 'too long to write out' });
    forms.push(Ms.length <= TERM_LIMIT ? { label: '\\text{Canonical CNF}', value: tex(canonicalCNF(phiCol.values, t.vars)) } : { label: '\\text{Canonical CNF}', value: `\\text{${Ms.length} clauses}`, note: 'too long to write out' });
    rows.push({ group: mode === 'entail' ? 'Normal forms of the conclusion' : 'Normal forms of $\\varphi$', rows: forms });

    results(page.results, rows.slice(0, -1));
    page.results.append(tableBlock(st));
    const more = el('div');
    results(more, rows.slice(-1));
    page.results.append(...more.children);
    workedSteps(st);
  }

  function workedSteps(st) {
    const { t, mode, hits, support, kind, ones, phiCol } = st;
    const vars = t.vars.map(texVar).join(', ');
    const subs = t.columns.filter((c) => !c.isVar);
    const steps = [{ title: `${t.n} variable${t.n === 1 ? '' : 's'} ($${vars}$), so $2^{${t.n}} = ${t.N}$ rows: every way to assign T and F.` }];
    steps.push({
      title: subs.length > 1 ? 'Build the columns from the inside out, each one from columns already filled in:' : 'Fill in the formula\u2019s column from the variable columns.',
      tex: subs.length > 1 ? subs.slice(0, 8).map((c) => c.tex).join(',\\quad ') + (subs.length > 8 ? ',\\ \\ldots' : '') : null,
    });
    if (mode === 'one') steps.push({ title: `Read the $\\varphi$ column: T in ${ones} of ${t.N} rows, so $\\varphi$ is ${kind === 'contingent' ? 'contingent' : `a ${kind}`}.`, tone: 'ok' });
    else if (mode === 'equiv') steps.push({ title: hits.size ? `Compare the $\\varphi$ and $\\psi$ columns: they differ in ${hits.size} row${hits.size === 1 ? '' : 's'} (red), so they are not equivalent.` : 'Compare the $\\varphi$ and $\\psi$ columns: they match in every row, so $\\varphi \\equiv \\psi$.', tone: 'ok' });
    else {
      steps.push({ title: `Keep only the rows where every premise is T: ${support.size} of them (blue and red).` });
      steps.push({ title: hits.size ? `The conclusion is F in ${hits.size} of those rows (red): a counterexample, so the argument is invalid.` : 'The conclusion is T in each of them, so the argument is valid.', tone: 'ok' });
    }
    if (mode === 'one' && st.simple && kind === 'contingent') {
      const n = minterms(phiCol.values).length;
      steps.push({ title: `For a DNF, take one term per T row (${n} term${n === 1 ? '' : 's'}), then merge terms that differ in a single variable. What is left:`, tex: tex(st.simple.dnf) });
    }
    worked(how, steps);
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
    const main = (c, j) => tags.has(c) && j >= nv && (mode !== 'entail' || c === phiCol);

    const nv = t.varCols.length;
    const head = el(
      'tr',
      {},
      el('th', { class: 'logic-m', title: 'minterm number', text: 'm' }),
      ...cols.map((c, j) => el('th', { class: [j === nv && 'is-sep', tags.has(c) && j >= nv && 'is-tagged', main(c, j) && 'is-main'], scope: 'col' }, el('span', { html: math(c.tex) }), tags.has(c) && j >= nv ? el('span', { class: 'logic-tag', html: math(tags.get(c)) }) : null)),
    );
    let rowIdx = [...Array(t.N).keys()];
    let cap = '';
    if (t.N > ROW_LIMIT) {
      const pick = hits.size ? [...hits] : rowIdx;
      rowIdx = pick.slice(0, ROW_LIMIT);
      cap = hits.size ? `Showing ${rowIdx.length} of the ${hits.size} red rows (of ${t.N}).` : `Showing the first ${ROW_LIMIT} of ${t.N} rows.`;
    }
    const val = (x) => (x ? (tf ? 'T' : '1') : tf ? 'F' : '0');
    const body = rowIdx.map((i) =>
      el(
        'tr',
        { class: [hits.has(i) && 'is-counter', mode === 'entail' && support.has(i) && !hits.has(i) && 'is-support'] },
        el('td', { class: 'logic-m', text: String(t.N - 1 - i) }),
        ...cols.map((c, j) => el('td', { class: [c.values[i] ? 'is-t' : 'is-f', j === nv && 'is-sep', tags.has(c) && j >= nv && 'is-tagged', main(c, j) && 'is-main'], text: val(c.values[i]) })),
      ),
    );
    if (!cap) {
      if (mode === 'one') cap = 'Blue: the rows where $\\varphi$ is true.';
      else if (mode === 'equiv') cap = hits.size ? 'Red rows: $\\varphi$ and $\\psi$ differ.' : 'The $\\varphi$ and $\\psi$ columns match in every row.';
      else cap = hits.size ? 'Blue rows: every premise true and the conclusion true. Red rows: counterexamples (every premise true, conclusion false).' : 'Blue rows: every premise is true, and the conclusion is true in each.';
    }
    return el(
      'div',
      { class: 'logic-table-block' },
      el('div', { class: 'lab-table-wrap' }, el('table', { class: 'lab-table logic-table' }, el('thead', {}, head), el('tbody', {}, ...body))),
      el('p', { class: 'logic-cap', html: inlineMath(cap) }),
    );
  }

  return () => fig.destroy();
}

const NOTES = {
  one: [
    ['What you see', 'Each row of the table is one assignment of T and F; the columns build $\\varphi$ up from the inside. The figure shades where $\\varphi$ is true: a Venn diagram for up to three variables, a Karnaugh map for four.'],
    ['Try', 'Pick **Simplify me** and compare its long DNF with the minimal one under Normal forms. Then **Four variables** to see the blocks on the Karnaugh map.'],
  ],
  equiv: [
    ['What you see', 'Two formulas are equivalent when their columns agree in every row. Rows where they differ are red, in the table and the figure.'],
    ['Try', 'Pick **Converse (not equivalent)**, find the red row, then change $\\psi$ to $\\lnot Q \\to \\lnot P$ (the contrapositive) and watch the red disappear.'],
  ],
  entail: [
    ['What you see', 'Only the rows where every premise is true matter (blue). The argument is valid unless one of them makes the conclusion false: that row is a counterexample (red).'],
    ['Try', 'Pick **Affirming the consequent** and read off its counterexample. Then add the premise $Q \\to P$ and see it become valid.'],
  ],
};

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
    get label() {
      return shown;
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
  f.parse = parseNow;
  input.addEventListener('input', () => {
    parseNow();
    form.later();
  });
  parseNow();
  form.host.append(box);
  form.fields.set(name, f);
  return f;
}

/** Symbol keys that type into the last focused formula field, at its caret, and hand the focus back to it. */
function keypad(field) {
  const row = el('div', { class: 'lab-chips logic-keys', role: 'group', 'aria-label': 'Insert a symbol' });
  const label = el('span', { class: 'lab-label' });
  for (const [text, ins, spaced] of KEYS) {
    const b = el('button', { type: 'button', class: 'lab-chip logic-key', text, 'aria-label': `Insert ${text}` });
    b.addEventListener('pointerdown', (e) => e.preventDefault()); // keep the focus and caret in the field
    b.addEventListener('click', () => {
      const f = field();
      const { input } = f;
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? start;
      const before = input.value.slice(0, start);
      const after = input.value.slice(end);
      let s = ins;
      if (spaced) s = `${before && !/\s$/.test(before) ? ' ' : ''}${s}${/^\s/.test(after) ? '' : ' '}`;
      input.setRangeText(s, start, end, 'end');
      input.focus();
      input.dispatchEvent(new Event('input'));
    });
    row.append(b);
  }
  const box = el('div', { class: 'lab-field' }, label, row);
  return {
    box,
    show(f) {
      label.innerHTML = inlineMath(`Symbols (into ${f.label.replace(/^Compare with /, '').replace(/, separated by commas$/, '')})`);
    },
  };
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
