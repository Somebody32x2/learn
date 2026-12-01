/**
 * Venn diagrams of set expressions: any expression over A, B, C (∪ ∩ − △, complements, U, ∅) is shaded on a two- or
 * three-set diagram by the regions it covers. A second expression is checked against the first as an identity (the
 * regions where they differ are shaded red, with a membership table as the proof), and typed members of A, B, C turn
 * both into actual finite sets with their sizes and the inclusion–exclusion count.
 *
 * Published: n (sets drawn, 2 or 3), regions (region codes X covers, like 'A&!B&C', in membership-table order),
 * regionNumbers (the same regions by their number on the diagram), yRegions (Y's region codes, or null), equal
 * (X = Y as an identity, or null without Y), differ (region codes where X and Y differ), count (|X| for the typed
 * members, or null), members (X's members as strings, or null), yCount / yMembers (the same for Y), union
 * (|A ∪ B ∪ C| by inclusion–exclusion, or null), membersA / membersB / membersC (the typed members of each set as
 * strings, null when blank) with sizeA / sizeB / sizeC, universe (U as used: the typed universe plus any missing
 * members, or A ∪ B ∪ C when blank; null when no members are typed) with sizeU, or error.
 */
import { el } from '../../../lectern/src/core/dom.js';
import { C } from '../../../lectern/src/core/stage.js';
import { inlineMath } from '../../../lectern/src/core/mobject.js';
import '../../../lectern/src/viz/sets.js';
import { Form, Figure, FieldError, results, explain, worked, legend, math, useCss } from '../ui.js';
import {
  SetError, NAMES, parseSet, setsUsed, regionMask, contains, setTex, size, simplest, subexpressions, regionOrder,
  regionsOf, regionWords, maskWords, regionCode, parseElements, evalElements, inclusionExclusion,
} from '../math/sets.js';

const IDENTITIES = [
  { label: 'De Morgan', values: { X: "(A u B)'", Y: "A' n B'" } },
  { label: 'De Morgan, three sets', values: { X: "(A n B n C)'", Y: "A' u B' u C'" } },
  { label: 'Distributive law', values: { X: 'A n (B u C)', Y: '(A n B) u (A n C)' } },
  { label: '$A - (B \\cap C)$', values: { X: 'A - (B n C)', Y: '(A - B) u (A - C)' } },
  { label: '$\\triangle$ is associative', values: { X: '(A ^ B) ^ C', Y: 'A ^ (B ^ C)' } },
  { label: 'Absorption', values: { X: 'A u (A n B)', Y: 'A' } },
  { label: 'A false identity', values: { X: 'A - (B - C)', Y: '(A - B) - C' } },
  { label: 'Exactly one set', values: { X: '(A - B - C) u (B - A - C) u (C - A - B)', Y: '' } },
];

const ELEMENTS = [
  { label: 'None', values: { elA: '', elB: '', elC: '', elU: '' } },
  { label: 'Even, multiples of 3, primes', values: { elA: '2, 4, 6, 8, 10, 12', elB: '3, 6, 9, 12', elC: '2, 3, 5, 7, 11', elU: '1..12' } },
  { label: 'Letters', values: { elA: 'a, e, i, o, u', elB: 'a, b, c, d, e', elC: 'c, o, d, e', elU: '' } },
  { label: 'Clubs', values: { elA: 'Ana, Ben, Cy, Dee', elB: 'Ben, Dee, Eve', elC: 'Cy, Dee, Fay, Gus', elU: 'Ana, Ben, Cy, Dee, Eve, Fay, Gus, Hal' } },
];

const elemTex = (x) => (/^-?\d+(\.\d+)?$/.test(x) ? x : `\\text{${x.replace(/[\\{}$&#^_%~]/g, '')}}`);
const listTex = (xs, max = 30) => (xs.length ? `\\{${xs.slice(0, max).map(elemTex).join(',\\ ')}${xs.length > max ? ',\\ \\dots' : ''}\\}` : '\\varnothing');
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const andList = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
/** Rough width of a TeX formula in em (for fitting a title on the stage). */
const texEm = (t) => t.replace(/\\left|\\right/g, '').replace(/\\[a-zA-Z]+/g, '∪').replace(/[{}^\\]/g, '').replace(/\s+/g, '').length * 0.72;

/** Size of lectern's Venn universe box at scale 1 (default radii: 140 for two sets, 122 for three; 52 px padding). */
function vennBox(n) {
  const r = n === 3 ? 122 : 140;
  const rho = r * 0.62;
  if (n === 3) return { w: 2 * rho * Math.cos(Math.PI / 6) + 2 * r + 104, h: 1.5 * rho + 2 * r + 104 };
  return { w: 1.2 * r + 2 * r + 104, h: 2 * r + 104 };
}

let uid = 0;

export function render(page) {
  useCss('../../css/venn.css', import.meta.url);
  const form = new Form(page.controls, { onChange: update });
  const fig = new Figure(page.figure, { label: 'Venn diagram of the set expression' });
  const how = el('div');
  page.results.after(how);
  const inputs = new Map();

  /** A text field read by our own parser (the form's expression fields read functions, not sets). */
  function textField(name, { label, value = '', placeholder = '', parse, preview }) {
    const id = `venn-f${++uid}`;
    const input = el('input', { class: 'lab-in', id, type: 'text', value, placeholder, spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', 'aria-describedby': `${id}-p` });
    const prev = el('div', { class: 'lab-preview', id: `${id}-p`, 'aria-live': 'polite' });
    const box = el('div', { class: 'lab-field' }, el('label', { for: id, class: 'lab-label', html: inlineMath(label) }), input, prev);
    const f = {
      name,
      kind: 'text',
      box,
      input,
      title: name.replace(/^el/, ''),
      parsed: null,
      error: null,
      get value() {
        return input.value;
      },
      set(v) {
        input.value = v;
        check();
      },
    };
    const check = () => {
      try {
        f.parsed = parse(input.value);
        f.error = null;
        box.classList.remove('is-bad');
        prev.innerHTML = f.parsed === null ? '' : preview(f.parsed);
      } catch (err) {
        if (!(err instanceof SetError)) throw err;
        f.parsed = null;
        f.error = err.message;
        box.classList.add('is-bad');
        prev.textContent = err.message;
      }
    };
    input.addEventListener('input', () => {
      check();
      form.later();
    });
    check();
    form.host.append(box);
    form.fields.set(name, f);
    inputs.set(name, f);
    return f;
  }

  const optional = (parse) => (src) => (src.trim() ? parse(src) : null);
  const exprPreview = (ast) => math(setTex(ast));
  const elemPreview = (name) => (xs) => math(`${name} = ${listTex(xs, 12)},\\quad |${name}| = ${xs.length}`);

  form.section('Expressions');
  form.presets('Is it an identity?', IDENTITIES);
  textField('X', { label: 'Set $X =$', value: IDENTITIES[0].values.X, placeholder: "(A u B)'", parse: parseSet, preview: exprPreview });
  textField('Y', { label: 'Compare with $Y =$ (leave blank to draw only $X$)', value: IDENTITIES[0].values.Y, placeholder: "A' n B'", parse: optional(parseSet), preview: exprPreview });
  form.hint("Sets are A, B, C; U is the universe and {} the empty set. Union $\\cup$: u, |, or. Intersection $\\cap$: n, &, and, or just AB. Difference $\\setminus$: -, \\, minus. Complement: A', A^c, ~A. Symmetric difference $\\triangle$: ^, xor. Example: (A u B)' or A - (B n C).");

  form.section('Members (optional)');
  form.presets('Examples', ELEMENTS);
  for (const s of ['A', 'B', 'C']) textField(`el${s}`, { label: `$${s}$`, placeholder: s === 'A' ? '1, 2, 3' : '', parse: optional(parseElements), preview: elemPreview(s) });
  textField('elU', { label: 'Universe $U$ (blank: $A \\cup B \\cup C$)', placeholder: '1..10', parse: optional(parseElements), preview: elemPreview('U') });
  form.hint('Members separated by commas (numbers, letters or words); a range like 1..12 counts too.');

  explain(page.notes, [
    ['What you see', 'Two sets cut the universe into 4 regions, three sets into 8, numbered on the diagram. A set expression is fixed by the regions it covers (blue), so $X = Y$ is an identity exactly when both shade the same regions; red marks the regions where they differ.'],
    ['Try', 'Pick **A false identity** and read the red region off the diagram. Then choose the member example **Even, multiples of 3, primes** to see which numbers land in each region.'],
  ]);

  form.fire();

  function update() {
    let st;
    try {
      st = compute();
    } catch (err) {
      const known = err instanceof FieldError || err instanceof SetError;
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

  function need(name) {
    const f = inputs.get(name);
    if (f.error) throw new FieldError(`${f.title}: ${f.error}`);
    return f.parsed;
  }

  function compute() {
    const X = need('X');
    if (!X) throw new FieldError('Type a set expression for X, like (A u B)\'.');
    const Y = need('Y');
    const lists = ['elA', 'elB', 'elC'].map(need);
    const Ulist = need('elU');
    const finite = lists.some(Boolean) || Boolean(Ulist);
    const n = Math.max(2, setsUsed(X), Y ? setsUsed(Y) : 0, lists[2] ? 3 : 0);
    const order = regionOrder(n);
    const number = new Map(order.map((bits, k) => [bits, k + 1]));
    const sides = [{ name: 'X', ast: X }];
    if (Y) sides.push({ name: 'Y', ast: Y });
    for (const side of sides) {
      side.mask = regionMask(side.ast, n);
      side.short = simplest(side.mask, n);
    }
    const diff = Y ? sides[0].mask ^ sides[1].mask : 0;

    let fin = null;
    if (finite) {
      const sets = lists.slice(0, n).map((xs) => xs ?? []);
      const union = [...new Set(sets.flat())];
      const U = Ulist ? [...Ulist] : union;
      const missing = union.filter((x) => !U.includes(x));
      U.push(...missing);
      const lookup = sets.map((S) => new Set(S));
      const byRegion = new Map(order.map((bits) => [bits, []]));
      for (const x of U) byRegion.get(lookup.reduce((b, S, i) => (S.has(x) ? b | (1 << i) : b), 0)).push(x);
      for (const side of sides) side.members = evalElements(side.ast, sets, U);
      fin = { sets, U, given: Boolean(Ulist), missing, byRegion, ie: inclusionExclusion(sets) };
    }
    return { n, order, number, sides, diff, fin };
  }

  function publish({ n, number, sides, diff, fin }) {
    const [X, Y] = sides;
    const codes = (mask) => regionsOf(mask, n).map((bits) => regionCode(bits, n));
    page.publish({
      n,
      regions: codes(X.mask),
      regionNumbers: regionsOf(X.mask, n).map((bits) => number.get(bits)),
      yRegions: Y ? codes(Y.mask) : null,
      equal: Y ? !diff : null,
      differ: codes(diff),
      count: fin ? X.members.length : null,
      members: fin ? X.members.map(String) : null,
      yCount: fin && Y ? Y.members.length : null,
      yMembers: fin && Y ? Y.members.map(String) : null,
      union: fin ? fin.ie.total : null,
      ...typedMembers(fin),
    });
  }

  /** The members typed for A, B, C (null when blank) and the universe used (typed, or A ∪ B ∪ C), with sizes. */
  function typedMembers(fin) {
    const out = {};
    ['A', 'B', 'C'].forEach((name) => {
      const xs = inputs.get(`el${name}`).parsed;
      out[`members${name}`] = xs && xs.length ? xs.map(String) : null;
      out[`size${name}`] = xs && xs.length ? xs.length : null;
    });
    out.universe = fin ? fin.U.map(String) : null;
    out.sizeU = fin ? fin.U.length : null;
    return out;
  }

  function draw({ n, order, sides, diff, fin }) {
    const two = sides.length === 2;
    fig.build((s) => {
      sides.forEach((side, k) => {
        const cx = two ? (k ? 730 : 230) : 480;
        const cy = 336;
        const box = vennBox(n);
        const scale = Math.min(1, (two ? 420 : 880) / box.w, 520 / box.h);
        const v = s.venn({ sets: n, x: cx, y: cy, scale, size: Math.ceil(32 / scale) });
        const labelSize = Math.ceil(30 / scale);
        for (const bits of order) {
          const inside = (side.mask >> bits) & 1;
          const off = (diff >> bits) & 1;
          const code = regionCode(bits, n);
          if (inside) v.shade(code, { color: off ? 'red' : 'blue' });
          const color = off ? 'red' : inside ? 'ink' : 'muted';
          let text;
          if (fin) {
            const xs = fin.byRegion.get(bits);
            if (!xs.length) continue;
            const joined = xs.join(', ');
            const room = bits === 0 ? 18 : bits.toString(2).replace(/0/g, '').length >= 2 ? 6 : 12;
            text = joined.length <= room ? joined : `${xs.length}`;
          } else text = String(order.indexOf(bits) + 1);
          v.count(code, text, { color, size: labelSize });
        }
        const t = setTex(side.ast);
        const title = `${side.name} = ${t}`;
        const room = two ? 440 : 900;
        s.tex(texEm(title) * 32 <= room ? title : side.name, { x: cx, y: 38, size: 32 });
      });
      if (two) {
        const eq = !diff;
        s.tex(eq ? '=' : '\\neq', { x: 480, y: 336, size: 56, color: eq ? C.green : C.red });
      }
      return {};
    });
    legend(page.figure, [
      { color: 'blue', text: two ? 'Blue: regions in the set (where $X$ and $Y$ agree)' : 'Blue: the regions in $X$' },
      two && { color: 'red', text: diff ? 'Red: regions in one side but not the other' : 'Red would mark regions where they differ: there are none' },
      { color: 'muted', mark: 'dot', text: fin ? 'Labels: the members in each region (a count when they don\u2019t fit)' : 'Numbers: the regions, as in the membership table' },
    ]);
  }

  function report({ n, order, number, sides, diff, fin }) {
    const rows = [];
    const regionList = (mask) => {
      const nums = regionsOf(mask, n).map((bits) => number.get(bits));
      return nums.length ? `region${nums.length > 1 ? 's' : ''} ${andList(nums.map(String))}` : 'no regions';
    };
    const sideRow = (side, big) => ({ label: side.name, value: setTex(side.ast), big, note: `${cap(maskWords(side.mask, n))} (${regionList(side.mask)}).` });
    const [X, Y] = sides;
    const all = `$${NAMES.slice(0, n).join(',\\ ')}$`;
    if (!Y) rows.push(sideRow(X, true));
    else {
      const bad = regionsOf(diff, n);
      const b0 = bad[0];
      const inX = b0 !== undefined && (X.mask >> b0) & 1;
      rows.push({
        label: 'X = Y\\,?',
        value: diff ? '\\text{Not an identity}' : '\\text{Identity}',
        big: true,
        tone: diff ? 'bad' : 'ok',
        note: diff
          ? `They differ in ${regionList(diff)} (red). For example an element ${regionWords(b0, n)} is in $${inX ? 'X' : 'Y'}$ but not in $${inX ? 'Y' : 'X'}$.`
          : `Both cover ${regionList(X.mask)}, so $X = Y$ for every choice of ${all}.`,
      });
      rows.push(sideRow(X, false));
      rows.push(sideRow(Y, false));
      if (diff) {
        if (!(X.mask & ~Y.mask)) rows.push({ text: 'Still, $X \\subseteq Y$: every region of $X$ is in $Y$.' });
        else if (!(Y.mask & ~X.mask)) rows.push({ text: 'Still, $Y \\subseteq X$: every region of $Y$ is in $X$.' });
      }
    }
    const shorter = sides.filter((side) => size(side.short) < size(side.ast));
    if (shorter.length) rows.push({ group: 'Shortest forms', rows: shorter.map((side) => ({ label: '\\text{shortest}', value: `${side.name} = ${setTex(side.short)}`, note: 'the fewest symbols that shade the same regions' })) });

    if (fin) {
      const fr = [];
      if (fin.missing.length) fr.push({ text: `$U$ did not contain $${listTex(fin.missing, 8)}$, so ${fin.missing.length === 1 ? 'it was' : 'they were'} added: $U$ holds every set.`, tone: 'warn' });
      fr.push({ label: 'U', value: listTex(fin.U), note: `$|U| = ${fin.U.length}$${fin.given ? '' : ', taken to be $' + NAMES.slice(0, n).join(' \\cup ') + '$: complements are relative to it'}` });
      for (const side of sides) fr.push({ label: side.name, value: listTex(side.members), note: `$|${side.name}| = ${side.members.length}$` });
      if (Y && diff) {
        const extra = X.members.find((x) => !Y.members.includes(x));
        const lack = Y.members.find((x) => !X.members.includes(x));
        if (extra === undefined && lack === undefined) fr.push({ text: 'For these particular sets $X = Y$ anyway: the regions where the expressions differ are empty here. A single example is not a proof.', tone: 'warn' });
        else fr.push({ text: `For example $${elemTex(extra ?? lack)}$ is in $${extra !== undefined ? 'X' : 'Y'}$ but not in $${extra !== undefined ? 'Y' : 'X'}$.` });
      }
      const { terms, total } = fin.ie;
      const lhs = `|${NAMES.slice(0, n).join(' \\cup ')}|`;
      const sum = terms.map((t, i) => (i ? (t.sign > 0 ? ' + ' : ' - ') : '') + t.value).join('');
      fr.push({ label: lhs, value: `${sum} = ${total}`, note: `inclusion–exclusion: $${terms.map((t, i) => (i ? (t.sign > 0 ? ' + ' : ' - ') : '') + t.tex).join('')}$` });
      rows.push({ group: `With these members: $|X| = ${X.members.length}$${Y ? `, $|Y| = ${Y.members.length}$` : ''}`, open: true, rows: fr });
    }
    results(page.results, rows);
    page.results.append(membershipTable({ n, order, number, sides, diff }));

    const steps = [{ title: `${n} sets cut the universe into $2^{${n}} = ${2 ** n}$ regions, numbered on the diagram; each is one pattern of in and out.` }];
    for (const side of sides) steps.push({ title: `Decide region by region whether it is in $${side.name} = ${setTex(side.ast)}$: it covers ${regionList(side.mask)}.` });
    if (Y) steps.push({ title: diff ? `Compare: they differ in ${regionList(diff)}, so $X = Y$ fails for any sets with an element there.` : 'Compare: the same regions, so $X = Y$ holds whatever the sets are.', tone: 'ok' });
    worked(how, steps);
  }

  function membershipTable({ n, order, number, sides, diff }) {
    const names = NAMES.slice(0, n);
    const per = sides.map((side) => {
      const subs = subexpressions(side.ast).filter((a) => setTex(a) !== setTex(side.ast));
      return { side, subs };
    });
    const total = names.length + per.reduce((s, p) => s + p.subs.length + 1, 0);
    const cols = [];
    for (const { side, subs } of per) {
      if (total <= 11) for (const a of subs) cols.push({ head: setTex(a), ast: a });
      cols.push({ head: `${side.name} = ${setTex(side.ast)}`, ast: side.ast, final: true, short: side.name });
    }
    const long = cols.some((c) => c.final && texEm(c.head) > 18);
    const th = (t, cls) => el('th', { class: cls, html: math(t) });
    const cell = (on, cls) => el('td', { class: [on ? 'is-t' : 'is-f', cls], text: on ? '1' : '0' });
    const head = el('tr', {}, th('\\text{region}'), ...names.map((x) => th(x)), ...cols.map((c) => th(c.final && long ? c.short : c.head, c.final && 'is-final')));
    const body = order.map((bits) =>
      el(
        'tr',
        { class: (diff >> bits) & 1 ? 'is-diff' : undefined },
        el('td', { class: 'venn-num', text: String(number.get(bits)) }),
        ...names.map((_, i) => cell((bits >> i) & 1)),
        ...cols.map((c) => cell(contains(c.ast, bits), c.final && 'is-final')),
      ),
    );
    return el(
      'details',
      { class: 'venn-table', open: sides.length === 2 ? '' : null },
      el('summary', { class: 'lab-out-head', text: 'Membership table (the proof)' }),
      el('div', { class: 'lab-table-wrap' }, el('table', { class: 'lab-table' }, el('thead', {}, head), el('tbody', {}, ...body))),
      el('p', { class: 'venn-table-note', html: inlineMath(`One row per region (1 = inside). ${sides.length === 2 ? 'The identity holds exactly when the last two columns agree in every row; rows where they differ are red.' : 'The last column is 1 exactly on the shaded regions.'}`) }),
    );
  }

  return () => fig.destroy();
}
