/**
 * The lab's building blocks: a tool page (head, controls, figure, results), a form of calculator fields with
 * live parsing and automatic parameter sliders, a stage figure that rebuilds without losing the learner's view,
 * and number formatting for results.
 *
 *   const page = toolPage(root, tool, { embed })            → { controls, figure, results, notes, el, publish, snapshot, onState }
 *   page.publish({ key: value })                            the tool's current computed results (replaces the last)
 *   page.snapshot()                                         { values, params, results }: every form's raw field
 *                                                           text, slider values, and what the tool published
 *   page.onState(fn) → off                                  fn(snapshot) after every form change or publish
 *   const form = new Form(page.controls, { onChange })     fields below; onChange(form) is debounced
 *   form.expr(name, { label, value, vars, hint, reserved }) a function of `vars` (TeX preview, error, params)
 *   form.number(name, { label, value })                    a number field ("2pi", "sqrt 2", "1/3")
 *   form.vector(name, { label, vars, value: [...], names }) several components in one block
 *   form.range(name, { label, v, value: [a, b] })          a ≤ v ≤ b (expressions; may use params)
 *   form.choice(name, { label, options: [[value, text]], value })   segmented buttons
 *   form.slider(name, { label, min, max, step, value, fmt }) a plain slider (no parsing)
 *   form.toggle(name, { label, value })
 *   form.presets(label, [{ label, values: { name: value } }])  chips that fill several fields
 *   form.section(title)                                    a small heading between fields
 *   form.text(name, { label, value, rows })                raw text the tool parses itself (textarea when rows > 1)
 *   form.get(name)                                         parsed value (throws FieldError if invalid)
 *   form.fn(name, vars)                                    compiled function with params bound
 *   form.set({ name: value, … })                           programmatic update (presets)
 *   form.load({ values, params })                          set fields and parameters, then fire (embeds)
 *   form.values()                                          raw text of every field ({ name: text | [texts] | value })
 *   form.valid()                                           true if every visible field parses
 *   form.show(name, on) / form.conceal(name)                hide and switch off (a mode) / hide but keep in use
 *
 *   const fig = new Figure(page.figure, { label })         fig.build((s) => ({ spaces: [sp] })) rebuilds
 *   results(page.results, rows)                            rows: [{ label: TeX, value: TeX, note? } | { head } | { text }
 *                                                           | { group: title, open?, rows: [...] } (a collapsible group)]
 *   worked(host, steps)                                    "How it's worked out": numbered steps
 *                                                           [{ title: md with $math$, tex?: TeX (display), text?: md }]
 *   legend(host, items)                                    a key under the figure: [{ color: C name, mark?:
 *                                                           'swatch' | 'line' | 'arrow' | 'dot', text: md }]
 *   numTex(x, { digits })                                  6-digit decimal, with an exact-looking form when it fits
 */
import { el } from '../../lectern/src/core/dom.js';
import { Stage } from '../../lectern/src/core/stage.js';
import { katexHtml, inlineMath } from '../../lectern/src/core/mobject.js';
import { texNum } from '../../lectern/src/core/calc.js';
import { read, fn, tex, ExprError, rational } from './math/sym.js';
import { stackTex } from './math/texwrap.js';

export class FieldError extends Error {}

export const math = (t, display = false) => katexHtml(t, { display });

/**
 * Loads a stylesheet once, resolved against the calling module (so it works from any page: the lab, a lecture):
 * `useCss('../../css/rref.css', import.meta.url)` from a file in src/tools/.
 */
export function useCss(path, base) {
  const href = new URL(path, base).href;
  if ([...document.querySelectorAll('link[rel="stylesheet"]')].some((l) => l.href === href)) return;
  document.head.append(el('link', { rel: 'stylesheet', href }));
}

// ---------------------------------------------------------------- page

export function toolPage(root, tool, { embed = false } = {}) {
  const controls = el('div', { class: 'lab-controls' });
  const figure = el('div', { class: 'lab-figure' });
  const results = el('div', { class: 'lab-results', 'aria-live': 'polite' });
  const notes = el('div', { class: 'lab-notes' });
  const page = el(
    'article',
    { class: ['page', 'lab-tool', embed && 'is-embed'] },
    !embed && el('header', { class: 'lab-head' }, el('p', { class: 'eyebrow', text: tool.courseLabel ?? '' }), el('h1', { html: inlineMath(tool.title) }), tool.lede && el('p', { class: 'lede', html: inlineMath(tool.lede) })),
    el('div', { class: 'lab-grid' }, el('div', { class: 'lab-side' }, controls), el('div', { class: 'lab-view' }, figure, results, notes)),
  );
  root.append(page);
  const forms = [];
  const listeners = new Set();
  let published = {};
  let queued = false;
  const snapshot = () => ({
    values: Object.assign({}, ...forms.map((f) => f.values())),
    params: Object.assign({}, ...forms.map((f) => f.paramValues())),
    results: published,
  });
  // one notification per turn: a form change and the publish it causes arrive together
  const notify = () => {
    if (queued || !listeners.size) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      const snap = snapshot();
      for (const fn of listeners) fn(snap);
    });
  };
  page.addEventListener('lab:form', (e) => forms.push(e.detail));
  page.addEventListener('lab:change', notify);
  return {
    el: page,
    controls,
    figure,
    results,
    notes,
    forms,
    publish(values) {
      published = { ...values };
      notify();
    },
    snapshot,
    onState(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

/** Short prose under the figure: [title, text with $math$] pairs. */
export function explain(host, items) {
  host.replaceChildren(...items.map(([title, text]) => el('section', { class: 'lab-note' }, el('h3', { html: inlineMath(title) }), el('p', { html: inlineMath(text) }))));
}

/**
 * "How it's worked out": numbered steps with the learner's own formulas. A long formula also gets a version broken
 * one step per line, shown instead whenever the one-line version does not fit the panel.
 */
export function worked(host, steps, { title = 'How it\u2019s worked out' } = {}) {
  const display = (t) => {
    const narrow = stackTex(t);
    if (!narrow) return el('div', { class: 'lab-worked-tex', html: math(t, true) });
    return el('div', { class: 'lab-worked-tex' }, el('div', { class: 'is-wide', html: math(t, true) }), el('div', { class: 'is-narrow', html: math(narrow, true) }));
  };
  const list = el(
    'ol',
    { class: 'lab-worked-list' },
    ...steps.filter(Boolean).map((st) =>
      el(
        'li',
        { class: ['lab-worked-step', st.tone && `is-${st.tone}`] },
        el('p', { class: 'lab-worked-title', html: inlineMath(st.title) }),
        st.tex ? display(st.tex) : null,
        st.text ? el('p', { class: 'lab-worked-text', html: inlineMath(st.text) }) : null,
      ),
    ),
  );
  const section = el('section', { class: 'lab-worked', 'aria-label': title }, el('h3', { class: 'lab-worked-head', text: title }), list);
  host.replaceChildren(section);
  const split = [...section.querySelectorAll('.lab-worked-tex')].filter((t) => t.querySelector(':scope > .is-wide'));
  if (!split.length) return;
  const fit = () => {
    for (const t of split) {
      t.classList.remove('is-tight');
      const wide = t.firstElementChild;
      if (wide.scrollWidth > wide.clientWidth + 1) t.classList.add('is-tight');
    }
  };
  new ResizeObserver(fit).observe(section);
}

/** A key for the figure's colours and marks. color: a stage colour name (blue, red, green, orange, purple, teal, yellow, muted, ink). */
export function legend(host, items) {
  let box = host.querySelector(':scope > .lab-legend');
  if (!box) {
    box = el('ul', { class: 'lab-legend', 'aria-label': 'Key' });
    host.append(box);
  }
  box.replaceChildren(...items.filter(Boolean).map((it) => el('li', { class: 'lab-legend-item' }, el('span', { class: ['lab-key', `is-${it.mark ?? 'swatch'}`], style: { '--key': `var(--lx-${it.color ?? 'ink'})` }, 'aria-hidden': 'true' }), el('span', { html: inlineMath(it.text) }))));
  return box;
}

// ---------------------------------------------------------------- numbers

const dec = (x, digits = 6) => {
  if (!Number.isFinite(x)) return Number.isNaN(x) ? '\\text{undefined}' : x > 0 ? '\\infty' : '-\\infty';
  if (Math.abs(x) < 1e-12) return '0';
  const a = Math.abs(x);
  if (a >= 1e6 || a < 1e-4) {
    const [m, e] = x.toExponential(digits - 1).split('e');
    return `${Number(m)} \\times 10^{${Number(e)}}`;
  }
  return String(Number(x.toPrecision(digits)));
};

/** TeX of a computed number: "4\pi ≈ 12.5664" when an exact-looking form fits, else 6 significant digits. */
export function numTex(x, { digits = 6, exact = true } = {}) {
  if (!Number.isFinite(x) || Math.abs(x) < 1e-12) return dec(x);
  const d = dec(x, digits);
  if (!exact) return d;
  const r = rational(x, 64);
  if (r) return r[1] === 1 ? String(r[0]) : `${r[0] < 0 ? '-' : ''}\\frac{${Math.abs(r[0])}}{${r[1]}} \\approx ${d}`;
  const t = texNum(x);
  return /\\pi|\\sqrt|e/.test(t) ? `${t} \\approx ${d}` : d;
}

export const vecTex = (v, digits = 4) => `\\left\\langle ${v.map((x) => dec(x, digits)).join(',\\ ')} \\right\\rangle`;
export const decTex = dec;

// ---------------------------------------------------------------- results

export function results(host, rows) {
  host.replaceChildren(el('dl', { class: 'lab-out' }, ...outRows(rows)));
}

function outRows(rows) {
  return rows.filter(Boolean).flatMap((r) => {
    if (r.group) return [el('details', { class: 'lab-out-group', open: r.open ? '' : null }, el('summary', { class: 'lab-out-head', html: inlineMath(r.group) }), ...outRows(r.rows ?? []))];
    if (r.head) return [el('div', { class: 'lab-out-head', html: inlineMath(r.head) })];
    if (r.text) return [el('div', { class: ['lab-out-text', r.tone && `is-${r.tone}`], html: inlineMath(r.text) })];
    return [
      el(
        'div',
        { class: ['lab-out-row', r.big && 'is-big', r.tone && `is-${r.tone}`] },
        el('dt', { html: r.labelHtml ?? math(r.label) }),
        el('dd', { html: r.valueHtml ?? math(r.value, false) }, r.note ? el('span', { class: 'lab-out-note', html: inlineMath(r.note) }) : null),
      ),
    ];
  });
}

export function showError(host, message) {
  host.replaceChildren(el('p', { class: 'lab-out-error', html: inlineMath(message) }));
}

// ---------------------------------------------------------------- form

const debounce = (f, ms) => {
  let t = 0;
  return () => {
    clearTimeout(t);
    t = setTimeout(f, ms);
  };
};

let uid = 0;

export class Form {
  /** paramDefaults: { a: { value, min, max, step } } for sliders the form creates when a field uses that letter. */
  constructor(host, { onChange, delay = 160, paramDefaults = {} } = {}) {
    this.paramDefaults = paramDefaults;
    this.host = el('div', { class: 'lab-form' });
    this.paramHost = el('div', { class: 'lab-params', hidden: true });
    host.append(this.host, this.paramHost);
    this.fields = new Map();
    host.dispatchEvent(new CustomEvent('lab:form', { bubbles: true, detail: this }));
    this.params = new Map(); // name → { value, min, max, row, input, out }
    this.onChange = onChange ?? (() => {});
    this.later = debounce(() => this.fire(), delay);
    this.frame = 0;
  }

  /** Runs onChange now (on the next frame for sliders, so dragging stays smooth). */
  fire() {
    this.syncParams();
    try {
      this.onChange(this);
    } catch (err) {
      console.error(err);
    }
    this.host.dispatchEvent(new CustomEvent('lab:change', { bubbles: true }));
  }

  soon() {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.fire();
    });
  }

  section(title) {
    this.host.append(el('h3', { class: 'lab-form-head', html: inlineMath(title) }));
  }

  hint(text) {
    this.host.append(el('p', { class: 'lab-form-hint', html: inlineMath(text) }));
  }

  // ---- expression fields ----

  /** One input that parses as you type. kind: 'expr' (function of vars) or 'number'. */
  input(name, { label, value = '', vars = [], kind = 'expr', placeholder = '', reserved = [], params = true, wide = false }) {
    const id = `lab-f${++uid}`;
    const input = el('input', { class: 'lab-in', id, type: 'text', value, placeholder, spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', inputmode: 'text', 'aria-describedby': `${id}-p` });
    const preview = el('div', { class: 'lab-preview', id: `${id}-p`, 'aria-live': 'polite' });
    const box = el('div', { class: ['lab-field', wide && 'is-wide'] }, el('label', { for: id, class: 'lab-label', html: inlineMath(label) }), input, preview);
    const f = { name, kind, input, preview, box, vars, reserved, params, parsed: null, error: null };
    const parse = () => {
      try {
        f.parsed = read(input.value, { vars, reserved, params });
        f.error = null;
        box.classList.remove('is-bad');
        preview.innerHTML = math(tex(f.parsed.node));
      } catch (err) {
        f.parsed = null;
        f.error = err instanceof ExprError ? err.message : String(err.message ?? err);
        box.classList.add('is-bad');
        preview.textContent = f.error;
      }
    };
    f.parse = parse;
    input.addEventListener('input', () => {
      parse();
      this.later();
    });
    parse();
    this.fields.set(name, f);
    return f;
  }

  expr(name, opts) {
    const f = this.input(name, { ...opts, kind: 'expr' });
    this.host.append(f.box);
    return f;
  }

  number(name, opts) {
    const f = this.input(name, { ...opts, kind: 'number', vars: [] });
    this.host.append(f.box);
    return f;
  }

  /** Several expression fields side by side under one label (vector components, a matrix row…). */
  vector(name, { label, vars = [], value = [], names = ['P', 'Q', 'R'], reserved = [] }) {
    const parts = value.map((v, i) => this.input(`${name}.${i}`, { label: names[i] ?? `${i + 1}`, value: v, vars, reserved }));
    const box = el('fieldset', { class: 'lab-vector', style: { '--n': parts.length } }, el('legend', { class: 'lab-label', html: inlineMath(label) }), ...parts.map((p) => p.box));
    this.host.append(box);
    this.fields.set(name, { name, kind: 'vector', parts, box });
    return this.fields.get(name);
  }

  /** a ≤ v ≤ b with number fields. */
  range(name, { label, v, value = ['0', '1'] }) {
    const a = this.input(`${name}.0`, { label: 'from', value: value[0], kind: 'number', vars: [] });
    const b = this.input(`${name}.1`, { label: 'to', value: value[1], kind: 'number', vars: [] });
    const box = el('fieldset', { class: 'lab-range' }, el('legend', { class: 'lab-label', html: inlineMath(label ?? `$${v}$ range`) }), a.box, b.box);
    this.host.append(box);
    this.fields.set(name, { name, kind: 'range', parts: [a, b], box });
    return this.fields.get(name);
  }

  // ---- plain controls ----

  choice(name, { label, options, value = options[0][0] }) {
    const buttons = options.map(([v, text]) => {
      const b = el('button', { type: 'button', class: 'lab-seg-btn', 'aria-pressed': String(v === value), html: inlineMath(text) });
      b.addEventListener('click', () => {
        if (f.value === v) return;
        f.set(v);
        this.fire();
      });
      return [v, b];
    });
    const box = el('div', { class: 'lab-field' }, label && el('span', { class: 'lab-label', html: inlineMath(label) }), el('div', { class: 'lab-seg', role: 'group' }, ...buttons.map(([, b]) => b)));
    const f = {
      name,
      kind: 'choice',
      value,
      box,
      set(v) {
        f.value = v;
        for (const [bv, b] of buttons) b.setAttribute('aria-pressed', String(bv === v));
      },
    };
    this.host.append(box);
    this.fields.set(name, f);
    return f;
  }

  slider(name, { label, min = 0, max = 1, step = 0.01, value = min, fmt = (x) => decTex(x, 3) }) {
    const id = `lab-f${++uid}`;
    const input = el('input', { type: 'range', class: 'lab-slider', id, min, max, step, value });
    const out = el('output', { class: 'lab-slider-val', for: id });
    const box = el('div', { class: 'lab-field lab-slide' }, el('label', { for: id, class: 'lab-label', html: inlineMath(label) }), out, input);
    const f = {
      name,
      kind: 'slider',
      box,
      input,
      get value() {
        return Number(input.value);
      },
      set(v) {
        // widen first: the browser clamps to the current range, and a tool may move the range only on its next compute
        if (v < Number(input.min)) input.min = v;
        if (v > Number(input.max)) input.max = v;
        input.value = v;
        out.innerHTML = math(fmt(Number(input.value)));
      },
    };
    f.set(value);
    input.addEventListener('input', () => {
      out.innerHTML = math(fmt(Number(input.value)));
      this.soon();
    });
    this.host.append(box);
    this.fields.set(name, f);
    return f;
  }

  toggle(name, { label, value = false }) {
    const id = `lab-f${++uid}`;
    const input = el('input', { type: 'checkbox', id, class: 'lab-check' });
    input.checked = value;
    const box = el('label', { class: 'lab-toggle', for: id }, input, el('span', { html: inlineMath(label) }));
    input.addEventListener('change', () => this.fire());
    const f = {
      name,
      kind: 'toggle',
      box,
      get value() {
        return input.checked;
      },
      set(v) {
        input.checked = Boolean(v);
      },
    };
    this.host.append(box);
    this.fields.set(name, f);
    return f;
  }

  /**
   * Free text the tool parses itself (data points, a relation's pairs): a textarea when rows > 1. Part of
   * values()/set()/load() like every other field, so presets and lecture exercises can fill it.
   */
  text(name, { label, value = '', rows = 1, placeholder = '', host = this.host }) {
    const id = `lab-f${++uid}`;
    const attrs = { class: 'lab-in', id, placeholder, spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off' };
    const input = rows > 1 ? el('textarea', { ...attrs, rows }) : el('input', { ...attrs, type: 'text' });
    input.value = value;
    const box = el('div', { class: 'lab-field' }, label && el('label', { for: id, class: 'lab-label', html: inlineMath(label) }), input);
    const f = {
      name,
      kind: 'text',
      box,
      input,
      get value() {
        return input.value;
      },
      set(v) {
        input.value = v;
      },
    };
    input.addEventListener('input', () => this.later());
    host.append(box);
    this.fields.set(name, f);
    return f;
  }

  /** Chips that set several fields at once. items: [{ label, values, params?: { a: 2 }, onPick? }]. */
  presets(label, items, { host = this.host } = {}) {
    const row = el('div', { class: 'lab-chips', role: 'group', 'aria-label': label.replace(/\$/g, '') });
    const box = el('div', { class: 'lab-field' }, el('span', { class: 'lab-label', html: inlineMath(label) }), row);
    for (const item of items) {
      const b = el('button', { type: 'button', class: 'lab-chip', html: inlineMath(item.label) });
      b.addEventListener('click', () => {
        this.set(item.values ?? {});
        item.onPick?.();
        for (const c of row.children) c.classList.toggle('is-on', c === b);
        this.syncParams();
        if (item.params) this.setParams(item.params);
        this.fire();
      });
      row.append(b);
    }
    host.append(box);
    return { box, row };
  }

  /** Shows or hides a field (hidden fields don't count for valid()). */
  show(name, on) {
    const f = this.fields.get(name);
    if (!f) return;
    f.box.hidden = !on;
    f.hidden = !on;
  }

  /** Hides a field from view but keeps it in use (a lecture fixing an input): unlike show(name, false). */
  conceal(name) {
    const f = this.fields.get(name);
    if (f) f.box.hidden = true;
  }

  // ---- values ----

  set(values) {
    for (const [name, v] of Object.entries(values)) {
      const f = this.fields.get(name);
      if (!f) continue;
      if (f.kind === 'expr' || f.kind === 'number') {
        f.input.value = v;
        f.parse();
      } else if (f.kind === 'vector' || f.kind === 'range') {
        f.parts.forEach((p, i) => {
          if (v[i] === undefined) return;
          p.input.value = v[i];
          p.parse();
        });
      } else f.set(v);
    }
  }

  /** Sets fields and parameter values, then redraws (what a preset does). */
  load({ values = {}, params = {} } = {}) {
    this.set(values);
    this.syncParams();
    this.setParams(params);
    this.fire();
  }

  /** Raw text of every field: expr/number → text, vector/range → [texts], others → their value. */
  values() {
    const out = {};
    for (const [name, f] of this.fields) {
      if (name.includes('.')) continue; // a vector or range component: reported with its field
      if (f.kind === 'expr' || f.kind === 'number') out[name] = f.input.value;
      else if (f.kind === 'vector' || f.kind === 'range') out[name] = f.parts.map((p) => p.input.value);
      else if ('value' in f) out[name] = f.value;
    }
    return out;
  }

  /** Every parsed expression field (vector and range parts included). */
  *exprFields() {
    for (const f of this.fields.values()) {
      if (f.hidden || f.name.includes('.')) continue; // parts come through their (possibly hidden) parent
      if (f.kind === 'expr' || f.kind === 'number') yield f;
      else if (f.kind === 'vector' || f.kind === 'range') yield* f.parts;
    }
  }

  valid() {
    for (const f of this.exprFields()) if (!f.parsed) return false;
    return true;
  }

  /** The first field error as "Label: message", or null. */
  firstError() {
    for (const f of this.exprFields()) if (!f.parsed) return f.error;
    return null;
  }

  paramValues() {
    return Object.fromEntries([...this.params].map(([k, p]) => [k, p.value]));
  }

  field(name) {
    const f = this.fields.get(name);
    if (!f) throw new Error(`No field ${name}`);
    return f;
  }

  /** Parsed node(s): expr → node, vector → [nodes], range → [a, b] numbers, number → number, others → value. */
  get(name) {
    const f = this.field(name);
    const need = (p) => {
      if (!p.parsed) throw new FieldError(p.error);
      return p.parsed.node;
    };
    if (f.kind === 'expr') return need(f);
    if (f.kind === 'vector') return f.parts.map(need);
    if (f.kind === 'number') return this.evalNumber(f);
    if (f.kind === 'range') return f.parts.map((p) => this.evalNumber(p));
    return f.value;
  }

  /** TeX of how each part of a field was read (one entry for a plain field). */
  texOf(name) {
    const f = this.field(name);
    return (f.parts ?? [f]).map((p) => (p.parsed ? tex(p.parsed.node) : '?'));
  }

  evalNumber(f) {
    if (!f.parsed) throw new FieldError(f.error);
    const names = f.parsed.params;
    const pv = this.paramValues();
    const v = fn(f.parsed.node, names)(...names.map((n) => pv[n] ?? 1));
    if (!Number.isFinite(v)) throw new FieldError(`${f.input.value} is not a finite number.`);
    return v;
  }

  /** Compiled f(...vars) of an expr field (or of a vector field: f(...vars) → array), params bound now. */
  fn(name, vars) {
    const f = this.field(name);
    const pv = this.paramValues();
    const one = (p) => {
      if (!p.parsed) throw new FieldError(p.error);
      const names = p.parsed.params;
      const g = fn(p.parsed.node, [...vars, ...names]);
      if (!names.length) return g;
      const extra = names.map((n) => pv[n] ?? 1);
      return (...a) => g(...a, ...extra);
    };
    if (f.kind === 'vector') {
      const gs = f.parts.map(one);
      return (...a) => gs.map((g) => g(...a));
    }
    return one(f);
  }

  /** Parameter values substituted as numbers into a node (for symbolic work). */
  bind(node) {
    const pv = this.paramValues();
    const walk = (n) => {
      if (n.type === 'var' && n.name in pv) return { type: 'num', value: pv[n.name], text: String(pv[n.name]) };
      const out = { ...n };
      for (const k of ['arg', 'left', 'right', 'base', 'index']) if (n[k]) out[k] = walk(n[k]);
      return out;
    };
    return walk(node);
  }

  // ---- parameter sliders ----

  syncParams() {
    const used = [];
    for (const f of this.exprFields()) for (const p of f.parsed?.params ?? []) if (!used.includes(p)) used.push(p);
    for (const [name, p] of this.params) {
      if (!used.includes(name)) {
        p.row.remove();
        this.params.delete(name);
      }
    }
    for (const name of used) if (!this.params.has(name)) this.addParam(name);
    this.paramHost.hidden = !used.length;
  }

  addParam(name, opts = {}) {
    const { value = 1, min = -5, max = 5, step = 0.05 } = { ...this.paramDefaults?.[name], ...opts };
    if (!this.paramHost.firstChild) this.paramHost.append(el('p', { class: 'lab-form-head', text: 'Parameters' }));
    const id = `lab-p${++uid}`;
    const texName = name.length > 1 ? `\\${name}` : name;
    const input = el('input', { type: 'range', class: 'lab-slider', id, min, max, step, value });
    const out = el('output', { class: 'lab-slider-val', for: id });
    const p = { value, input, out };
    p.show = () => (out.innerHTML = math(decTex(p.value, 3)));
    input.addEventListener('input', () => {
      p.value = Number(input.value);
      p.show();
      this.soon();
    });
    p.show();
    p.row = el('div', { class: 'lab-field lab-slide' }, el('label', { for: id, class: 'lab-label', html: math(texName) }), out, input);
    this.paramHost.append(p.row);
    this.params.set(name, p);
  }

  /** Sets parameter values (sliders widen to fit). */
  setParams(values) {
    for (const [name, v] of Object.entries(values ?? {})) {
      const p = this.params.get(name);
      if (!p) continue;
      if (v < Number(p.input.min)) p.input.min = v;
      if (v > Number(p.input.max)) p.input.max = v;
      p.input.value = v;
      p.value = v;
      p.show();
    }
  }
}

// ---------------------------------------------------------------- figure

/**
 * A stage that is rebuilt from scratch on every change (objects are created visible, nothing animates), keeping
 * the learner's drag-to-orbit offset on 3D spaces between rebuilds.
 */
export class Figure {
  constructor(host, { label = 'Figure' } = {}) {
    this.box = el('div', { class: 'lab-stage' });
    host.append(this.box);
    this.stage = new Stage(this.box, { label });
    this.views = [];
    this.spaces = [];
  }

  build(make) {
    const s = this.stage;
    this.views = (this.spaces ?? []).map((sp) => ({ dyaw: sp.dyaw, dpitch: sp.dpitch }));
    s.reset();
    s.clock.instant = true;
    let out = {};
    try {
      out = make(s) ?? {};
    } catch (err) {
      console.error(err);
      s.reset();
      s.text('This figure could not be drawn for these inputs.', { x: 480, y: 300, size: 32, color: s.C.muted });
      out = {};
    }
    s.clock.instant = false;
    this.spaces = out.spaces ?? [];
    this.spaces.forEach((sp, i) => {
      const v = this.views[i];
      if (v && (v.dyaw || v.dpitch)) sp.setView(v.dyaw, v.dpitch);
    });
    return out;
  }

  destroy() {
    this.stage.destroy();
  }
}
