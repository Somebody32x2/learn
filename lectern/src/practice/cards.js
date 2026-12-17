/**
 * The practice view's question cards (practice/view.js), in the interlude cards' look (interlude.css `ix-`).
 *
 *   renderCard(item, opts) → { node, answered, pick(i), enter(), focus(), destroy() }
 *     opts = { bank, mode: 'practice' | 'exam' | 'review', entry, onAnswer(entry, { final, record }), state, interlude }
 *       entry: this item's answer in the session ({ v, ok, shown }; a short answer's later try: last, lastOk) or
 *       null; onAnswer reports a new one (final: false for a written problem whose solution is open but not yet
 *       graded: the view counts it when you move on;
 *       record: false when only the entry changes, not the result, e.g. a short answer shown after a wrong try)
 *       state: { get(), put(patch) } where a written problem keeps its rubric checks and open solution
 *       interlude: { render: renderInterlude, ctx } on lectern sites: a written item carrying `beat` is rendered as
 *       that interlude in practice mode (tutor grading, explain-back, Work on paper)
 *       store, bridge: for every card's Work on paper and, with the bridge (private mode), the tutor (practice/tutor.js)
 *       desk: the card's paper goes on the desk (default: unless reviewing); the practice view on a tablet, which is
 *       the desk itself, puts every card's there (practice/tablet.js)
 *       confirm: a single choice is selected by a tap and answered with Check, as a select-all one (the tablet)
 *     pick(i): the i-th choice (keys 1–9, a–i); enter(): Check (select-all, short answer) → true when it acted
 *
 * Each card also answers from the tablet's desk (practice/tutor.js, desk/): it describes its answer slots (ask), its
 * state (reply) and takes a slot's value as if entered here (submit: a choice slot's value is the picked indices in
 * the order shown, an answer slot's the text), then tells the tools (deskChanged) so the desk shows the result. Text
 * typed on either side shows on the other as it is typed (here: every input tells the tools; there: a `draft`, put
 * in the input as if typed, never checked).
 *
 * practice: a choice answers at once (a select-all one on Check) and then shows every option's `why`, the solution
 * and the revisit link; a short answer is checked, can be tried again, or shown. exam: choices are only selected
 * (changeable until the end). review: the exam's answers marked, with every explanation.
 */
import { el } from '../core/dom.js';
import { md } from '../core/md.js';
import { button, icon, feedbackLine, LETTERS, setLabel } from '../interlude/common.js';
import { gradeChoice, gradeAnswer, gradePart } from './bank.js';
import { practiceTools } from './tutor.js';

export const KIND_LABEL = { choice: 'Quick question', answer: 'Short answer', written: 'Written problem' };
const KIND_ICON = { choice: 'try', answer: 'try', written: 'workout' };

/** Text of a bank as HTML: trusted HTML as is, else lectern Markdown with $math$. */
export const textHtml = (bank, text, inline = false) => (bank.format === 'html' ? String(text ?? '') : md(text, { inline }));

function shell(item, bank, label = KIND_LABEL[item.kind]) {
  const status = el('span', { class: 'ix-status', hidden: true });
  const node = el('section', { class: ['ix-card', 'pv-card', `pv-${item.kind}`], 'aria-label': label });
  const head = el('header', { class: 'ix-head' }, el('span', { class: 'ix-kind' }, icon(KIND_ICON[item.kind]), el('span', { text: label })), status);
  const title = item.title ? el('h3', { class: 'ix-title', html: textHtml(bank, item.title, true) }) : null;
  const figure = typeof item.figure === 'function' ? el('div', { class: 'pv-figure' }) : null;
  const prompt = el('div', { class: 'ix-prompt ix-md pv-md', html: textHtml(bank, item.prompt) });
  node.append(...[head, title, figure, prompt].filter(Boolean));
  let fig = null;
  if (figure) {
    try {
      fig = item.figure(figure) ?? null;
    } catch (err) {
      console.error('practice: figure failed', err);
    }
  }
  return {
    node,
    prompt,
    figure,
    titleHtml: title?.innerHTML ?? '',
    setStatus(text, tone = 'info') {
      status.hidden = !text;
      status.textContent = text ?? '';
      status.className = `ix-status is-${tone}`;
    },
    destroy: () => fig?.destroy?.(),
  };
}

function hintsOf(item, bank) {
  const list = item.hints ?? [];
  const node = el('div', { class: 'ix-hints pv-pad', hidden: true });
  let shown = 0;
  const btn = list.length
    ? button('Hint', {
      icon: 'hint',
      variant: 'quiet',
      onclick: () => {
        node.append(el('div', { class: 'ix-hint' }, icon('hint'), el('div', { class: 'ix-md pv-md', html: textHtml(bank, list[shown]) })));
        shown++;
        node.hidden = false;
        if (shown >= list.length) btn.remove();
        else setLabel(btn, 'Another hint');
      },
    })
    : null;
  return { node, btn };
}

function solutionOf(item, bank, { answer = null } = {}) {
  const steps = item.solution ?? [];
  if (!steps.length && !answer) return null;
  return el('div', { class: 'ix-solution pv-pad' },
    el('div', { class: 'ix-label', text: 'Solution' }),
    answer && el('div', { class: 'ix-answer' }, el('span', { class: 'ix-label', text: 'Answer' }), el('div', { class: 'ix-answer-tex pv-md', html: textHtml(bank, answer) })),
    steps.map((s) => el('div', { class: 'ix-step ix-md pv-md', html: textHtml(bank, s) })));
}

function revisitOf(item, bank) {
  if (!item.revisit?.href) return null;
  return el('p', { class: 'pv-revisit pv-pad' }, `${bank.revisitLabel}: `, el('a', { href: item.revisit.href, text: item.revisit.label ?? item.revisit.href }));
}

/** Work on paper (and, in private mode, the tutor) under a card: practice/tutor.js. */
function toolsFor(c, item, { bank, mode, store, bridge, desk }, extra = {}) {
  return practiceTools({ item, bank, store, bridge, mode: mode === 'review' ? 'practice' : mode, desk: desk ?? mode !== 'review', titleHtml: c.titleHtml, promptNode: c.prompt, figureNode: c.figure, ...extra });
}

/** What was typed on the desk into an input here, as if typed here (its input handler runs); unchanged: nothing. */
function typeInto(input, value) {
  const v = String(value ?? '');
  if (input.disabled || input.value === v) return;
  input.value = v;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

/** A feedback line's state for the desk: { tone, html } (none: tone null). */
function fbState(fb) {
  const tone = /\bis-(ok|bad|info|warn)\b/.exec(fb.node.className)?.[1] ?? null;
  return { tone, html: tone ? fb.node.querySelector('.ix-fb-text')?.innerHTML ?? '' : '' };
}

/** What a card shows after an answer (explanations, the solution) as HTML for the desk, without its links or buttons. */
function moreHtml(node) {
  if (!node?.childElementCount) return '';
  const copy = node.cloneNode(true);
  copy.querySelectorAll('button, .pv-revisit, input').forEach((n) => n.remove());
  return copy.innerHTML;
}

const choiceSlot = (id, x, labels, extra = {}) => ({ id, kind: 'choice', multi: Boolean(x.multi), choices: labels.map((html, i) => ({ letter: LETTERS[i], html })), ...extra });
const answerSlot = (id, x, extra = {}) => ({ id, kind: 'answer', placeholder: x.placeholder ?? 'Your answer', inputmode: x.inputmode ?? 'text', ...extra });
/** Picked choice indices from the desk (in the order shown), as ids of `choices`. */
const pickedIds = (choices, value) => [value].flat().map(Number).filter((i) => Number.isInteger(i) && choices[i]).map((i) => choices[i].id);

// ---------------------------------------------------------------- choice

function choiceCard(item, opts) {
  const { bank, mode, entry, onAnswer } = opts;
  // answered with Check (a tap only selects): select-all, and on the tablet every choice
  const confirm = Boolean(item.multi || opts.confirm);
  const c = shell(item, bank, item.multi ? 'Select all that apply' : KIND_LABEL.choice);
  const list = el('div', { class: ['ix-choices', 'pv-pad', item.multi && 'is-multi'], role: 'group', 'aria-label': 'Choices' });
  const fb = feedbackLine();
  const after = el('div', { class: 'pv-after' });
  const actions = el('div', { class: 'ix-actions' });
  const hints = hintsOf(item, bank);
  let picked = new Set([entry?.v].flat().filter((x) => x !== undefined && x !== null));
  let locked = false;
  const buttons = item.choices.map((ch, i) => {
    const b = el('button', { type: 'button', class: 'ix-choice', dataset: { id: ch.id } },
      el('span', { class: 'ix-letter', 'aria-hidden': 'true', text: LETTERS[i] }),
      el('span', { class: 'ix-choice-label', html: textHtml(bank, ch.label, true) }));
    if (confirm || mode === 'exam') b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => choose(i));
    list.append(b);
    return b;
  });
  const checkBtn = confirm && mode === 'practice' ? button('Check', { variant: 'primary', icon: 'check', onclick: () => submit() }) : null;
  const letterOf = (id) => LETTERS[item.choices.findIndex((x) => x.id === id)];
  const labels = buttons.map((b) => b.querySelector('.ix-choice-label').innerHTML);
  const tools = toolsFor(c, item, opts, {
    shownChoices: item.choices,
    choiceHtml: labels,
    deskAnswer: {
      ask: () => ({ slots: [choiceSlot('q', item, labels)], exam: mode === 'exam' }),
      reply: () => ({
        slots: { q: { picked: item.choices.map((ch, i) => (picked.has(ch.id) ? i : -1)).filter((i) => i >= 0), locked, marks: buttons.map((b) => (b.classList.contains('is-right') ? 'right' : b.classList.contains('is-wrong') ? 'wrong' : b.classList.contains('is-missed') ? 'missed' : null)) } },
        ...fbState(fb),
        more: moreHtml(after),
        status: mode === 'exam' && picked.size ? 'Answer saved' : '',
      }),
      submit: ({ value }) => {
        const ids = pickedIds(item.choices, value);
        if (locked || !ids.length) return;
        if (!item.multi) return choose(item.choices.findIndex((ch) => ch.id === ids[0]));
        picked = new Set(ids);
        sync();
        if (mode === 'exam') {
          onAnswer({ v: [...picked], ok: gradeChoice(item, [...picked]).ok }, { final: true });
          tools.deskChanged();
        } else submit();
      },
    },
    answer: () => {
      const v = [...picked];
      return { answered: locked || (mode === 'exam' && v.length > 0), right: locked ? gradeChoice(item, item.multi ? v : v[0]).ok : undefined, text: v.map((id) => `${letterOf(id)}. ${String(item.choices.find((x) => x.id === id)?.label ?? '')}`).join('; ') };
    },
  });
  c.node.append(list, hints.node, fb.node, after, tools.node, actions);
  if (mode === 'practice') actions.append(...[checkBtn, hints.btn].filter(Boolean));
  actions.append(...tools.actions);

  const sync = () => buttons.forEach((b, i) => {
    const on = picked.has(item.choices[i].id);
    b.classList.toggle('is-on', on && !locked);
    if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', String(on));
  });

  function choose(i) {
    const ch = item.choices[i];
    if (!ch || locked) return;
    if (item.multi) {
      if (picked.has(ch.id)) picked.delete(ch.id);
      else picked.add(ch.id);
    } else picked = new Set([ch.id]);
    sync();
    if (mode === 'exam') onAnswer({ v: item.multi ? [...picked] : ch.id, ok: gradeChoice(item, item.multi ? [...picked] : ch.id).ok }, { final: true });
    else if (mode === 'practice' && !confirm) submit();
    tools.deskChanged();
  }

  function submit() {
    if (locked || !picked.size) return false;
    const v = item.multi ? [...picked] : [...picked][0];
    const { ok } = gradeChoice(item, v);
    lock(v, ok, true);
    onAnswer({ v, ok }, { final: true });
    return true;
  }

  function lock(v, ok, live) {
    locked = true;
    const want = new Set([item.answer].flat());
    const mine = new Set([v].flat().filter(Boolean));
    buttons.forEach((b, i) => {
      const id = item.choices[i].id;
      b.disabled = true;
      b.classList.remove('is-on');
      if (want.has(id)) b.classList.add(mine.has(id) || !item.multi ? 'is-right' : 'is-missed');
      else if (mine.has(id)) b.classList.add('is-wrong');
    });
    checkBtn?.remove();
    hints.btn?.remove();
    if (mode === 'review' && !mine.size) {
      fb.show('info', '<p>Not answered.</p>', { animate: false });
      c.setStatus('Not answered', 'warn');
    } else {
      fb.show(ok ? 'ok' : 'bad', ok ? '<p><strong>Right.</strong></p>' : `<p><strong>Not quite.</strong> The answer is ${[...want].map((id) => LETTERS[item.choices.findIndex((x) => x.id === id)]).join(', ')}.</p>`, { animate: live });
      c.setStatus(ok ? 'Right' : 'Not right', ok ? 'ok' : 'bad');
    }
    const whys = item.choices.some((ch) => ch.why)
      ? el('ol', { class: 'pv-why pv-pad', 'aria-label': 'Every option explained' },
        item.choices.map((ch, i) => {
          const right = want.has(ch.id);
          const me = mine.has(ch.id);
          return el('li', { class: [right && 'is-right', !right && me && 'is-wrong'] },
            el('span', { class: 'pv-why-head' },
              el('span', { class: 'pv-why-letter', text: LETTERS[i] }),
              el('span', { class: 'pv-why-verdict', text: right ? (me ? 'Your answer · right' : 'Right answer') : me ? 'Your answer' : 'Not this one' })),
            ch.why && el('div', { class: 'ix-md pv-md', html: textHtml(bank, ch.why) }));
        }))
      : null;
    after.replaceChildren(...[whys, solutionOf(item, bank), !ok && revisitOf(item, bank)].filter(Boolean));
    tools.deskChanged();
  }

  sync();
  if (mode === 'review' || (mode === 'practice' && entry)) lock(entry?.v ?? null, entry?.ok ?? false, false);
  return {
    node: c.node,
    get answered() {
      return locked || (mode === 'exam' && picked.size > 0);
    },
    pick: (i) => (locked ? false : (choose(i), true)),
    enter: () => (confirm && mode === 'practice' ? submit() : false),
    focus: () => (list.querySelector('.ix-choice:not(:disabled)') ?? c.node).focus({ preventScroll: true }),
    destroy() {
      tools.destroy();
      c.destroy();
    },
  };
}

// ---------------------------------------------------------------- short answer

function answerCard(item, opts) {
  const { bank, mode, entry, onAnswer } = opts;
  const c = shell(item, bank);
  const input = el('input', {
    class: 'ix-in pv-in', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done',
    inputmode: item.inputmode ?? 'text', placeholder: item.placeholder ?? 'Your answer', 'aria-label': 'Your answer',
  });
  input.value = entry?.v ?? '';
  const fb = feedbackLine();
  const after = el('div', { class: 'pv-after' });
  const hints = hintsOf(item, bank);
  const checkBtn = button('Check', { variant: 'primary', icon: 'check', onclick: () => submit() });
  const showBtn = button('Show answer', { variant: 'quiet', icon: 'eye', hidden: true, onclick: () => reveal(true) });
  const actions = el('div', { class: 'ix-actions' });
  let tried = Boolean(entry);
  let shown = Boolean(entry?.shown) || mode === 'review';
  let lastOk;
  const tools = toolsFor(c, item, opts, {
    answer: () => ({ answered: tried || shown || (mode === 'exam' && input.value.trim() !== ''), right: tried ? lastOk ?? entry?.ok : undefined, text: input.value.trim() }),
    deskAnswer: {
      ask: () => ({ slots: [answerSlot('q', item)], exam: mode === 'exam' }),
      reply: () => ({
        slots: { q: { value: input.value, locked: shown, tone: input.classList.contains('is-right') ? 'ok' : input.classList.contains('is-wrong') ? 'bad' : null, canShow: !showBtn.hidden && !shown } },
        ...fbState(fb),
        more: moreHtml(after),
        status: mode === 'exam' && input.value.trim() ? 'Answer saved' : '',
      }),
      submit: ({ value, show, draft }) => {
        if (shown) return;
        if (draft !== undefined) return typeInto(input, value);
        if (show) {
          if (!showBtn.hidden) reveal(true);
          return;
        }
        input.value = String(value ?? '');
        if (mode === 'exam') {
          onAnswer({ v: input.value, ok: gradeAnswer(item, input.value).ok }, { final: true });
          tools.deskChanged();
        } else submit();
      },
    },
  });
  c.node.append(el('div', { class: 'ix-body' }, input), hints.node, fb.node, after, tools.node, actions);
  if (mode === 'practice') actions.append(checkBtn, hints.btn ?? '', showBtn);
  actions.append(...tools.actions);
  input.addEventListener('input', () => {
    input.classList.remove('is-right', 'is-wrong');
    if (mode === 'exam') onAnswer({ v: input.value, ok: gradeAnswer(item, input.value).ok }, { final: true });
    tools.deskChanged();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && mode === 'practice') {
      e.preventDefault();
      submit();
    }
  });

  function verdict(res, live) {
    input.classList.toggle('is-right', res.ok);
    input.classList.toggle('is-wrong', !res.ok);
    fb.show(res.ok ? 'ok' : 'bad', res.ok ? '<p><strong>Right.</strong></p>' : `<p><strong>Not quite.</strong>${res.why ? ` ${textHtml(bank, res.why, true)}` : ''}</p>`, { animate: live });
    c.setStatus(res.ok ? 'Right' : 'Not right', res.ok ? 'ok' : 'bad');
  }

  function submit() {
    if (shown || !input.value.trim()) return false;
    const res = gradeAnswer(item, input.value);
    lastOk = res.ok;
    verdict(res, true);
    if (!tried) {
      tried = true;
      onAnswer({ v: input.value, ok: res.ok }, { final: true });
    } else onAnswer({ last: input.value, lastOk: res.ok }, { record: false }); // a later try: kept, not counted
    if (res.ok) reveal(false);
    else showBtn.hidden = false;
    tools.deskChanged();
    return true;
  }

  function reveal(asked) {
    shown = true;
    input.disabled = true;
    checkBtn.remove();
    showBtn.remove();
    hints.btn?.remove();
    if (asked) onAnswer({ ...(tried ? {} : { v: input.value }), ok: false, shown: true }, { record: false });
    after.replaceChildren(...[solutionOf(item, bank, { answer: item.key }), revisitOf(item, bank)].filter(Boolean));
    tools.deskChanged();
  }

  if (mode === 'review' || (mode === 'practice' && entry)) {
    // the newest try as it was left (the first one is what counted)
    if (mode === 'practice' && entry?.last !== undefined) {
      input.value = entry.last;
      lastOk = Boolean(entry.lastOk);
      verdict({ ok: lastOk, why: null }, false);
    } else if (entry?.v) verdict({ ok: entry.ok, why: null }, false);
    else if (mode === 'review') fb.show('info', '<p>Not answered.</p>', { animate: false });
    if (shown || entry?.ok || entry?.lastOk || mode === 'review') reveal(false);
    else showBtn.hidden = false;
  }
  return {
    node: c.node,
    get answered() {
      return tried || shown || (mode === 'exam' && input.value.trim() !== '');
    },
    pick: () => false,
    enter: () => (mode === 'practice' && document.activeElement !== input ? submit() : false),
    focus: () => (input.disabled ? c.node : input).focus({ preventScroll: true }),
    destroy() {
      tools.destroy();
      c.destroy();
    },
  };
}

// ---------------------------------------------------------------- written problem

/** A part's entry for the session and the tutor: { v, ok, first, tried, shown } (first: right at its first try). */
const blankPart = () => ({ v: null, ok: null, first: null, tried: false, shown: false });

function writtenCard(item, opts) {
  const { bank, mode, entry, onAnswer, state } = opts;
  const c = shell(item, bank);
  const saved = state.get() ?? {};
  let open = Boolean(saved.open);
  // the self-grade (or the tutor's) of what is written on paper; with checkable parts it covers the parts on paper
  let graded = entry?.v === 'graded' && entry.self !== undefined ? entry.self : entry?.v === 'graded' && !item.parts.some((p) => p.kind) ? entry.ok : null;
  const checks = item.rubric.map((_, i) => Boolean(saved.rubric?.[i]));
  const asked = item.parts.map((p, i) => (p.kind ? i : -1)).filter((i) => i >= 0);
  const onPaper = !item.parts.length || item.parts.some((p) => !p.kind);
  const ps = item.parts.map((_, i) => ({ ...blankPart(), ...(entry?.parts?.[i] ?? {}) }));
  let finalSent = entry?.v === 'graded';
  const hints = hintsOf(item, bank);
  const after = el('div', { class: 'pv-after' });
  const fb = feedbackLine();
  const actions = el('div', { class: 'ix-actions' });
  const views = item.parts.map((p, i) => (p.kind ? checkablePart(p, i) : paperPart(p)));
  if (views.length) c.node.append(el('div', { class: 'pv-parts pv-pad' }, views.map((v) => v.node)));

  const partText = (p, i) => {
    const x = ps[i];
    if (!p.kind) return null;
    const value = p.kind === 'choice' ? [x.v].flat().filter((id) => id !== null && id !== undefined).map((id) => LETTERS[p.choices.findIndex((ch) => ch.id === id)]).join(', ') : String(x.v ?? '').trim();
    const how = x.shown && !x.tried ? 'answer shown, not tried' : !x.tried ? (value ? 'entered, not checked' : 'not answered') : x.ok ? (x.first ? 'right' : 'right after a wrong try') : 'not right';
    return `${p.label ?? `Part ${i + 1}`} ${value || '—'} (${how})`;
  };
  // the tutor's verdict on the working grades what is on paper when it is not graded yet (a later self-grade still can)
  const tools = toolsFor(c, item, opts, {
    answer: () => ({
      answered: open || graded !== null || asked.some((i) => ps[i].tried || ps[i].shown),
      right: finalSent ? allRight() : undefined,
      text: item.parts.map(partText).filter(Boolean).join('; '),
    }),
    onVerdict: (v, { live }) => live && onPaper && graded === null && mode !== 'exam' && grade(v === 'correct', 'tutor'),
    deskAnswer: {
      ask: () => ({
        slots: asked.map((i) => {
          const p = item.parts[i];
          const extra = { label: p.label ?? `Part ${i + 1}`, prompt: textHtml(bank, p.prompt, true) };
          return p.kind === 'choice' ? choiceSlot(String(i), p, p.choices.map((ch) => textHtml(bank, ch.label, true)), extra) : answerSlot(String(i), p, extra);
        }),
        exam: mode === 'exam',
        paper: onPaper,
      }),
      reply: () => ({
        slots: Object.fromEntries(asked.map((i) => [String(i), views[i].deskState()])),
        ...fbState(fb),
        more: '',
        status: statusText(),
      }),
      submit: ({ slot, value, show, draft }) => (draft !== undefined ? views[Number(draft)]?.typed?.(value) : views[Number(slot)]?.fromDesk?.(value, show)),
    },
  });
  c.node.append(hints.node, after, fb.node, tools.node, actions);
  const showBtn = button('Show the model solution', { variant: 'primary', icon: 'eye', onclick: () => reveal(true) });
  const notYet = button('Not yet', { variant: 'ghost', icon: 'cross', onclick: () => grade(false) });
  if (mode !== 'review') actions.append(...[showBtn, hints.btn, ...tools.actions].filter(Boolean));
  else actions.append(...tools.actions);

  // ---- a part written on paper: its prompt, and its solution once the model solution is shown
  function paperPart(p) {
    const sol = el('div', { class: 'pv-part-sol ix-md pv-md', hidden: true, html: textHtml(bank, p.solution ?? '') });
    const node = el('div', { class: 'pv-part' }, el('div', { class: 'pv-part-q ix-md pv-md' }, p.label && el('b', { text: `${p.label} ` }), el('span', { html: textHtml(bank, p.prompt, true) })), sol);
    return { node, reveal: () => (sol.hidden = !sol.innerHTML) };
  }

  // ---- a checkable part: a small question of its own (input or options, Check, feedback, Show answer)
  function checkablePart(p, i) {
    const x = ps[i];
    const pfb = feedbackLine();
    const sol = el('div', { class: 'pv-part-sol ix-md pv-md', hidden: true });
    const row = el('div', { class: 'pv-part-row' });
    const checkBtn = button('Check', { variant: 'ghost', icon: 'check', class: 'pv-part-check', onclick: () => check() });
    const showOne = button('Show answer', { variant: 'quiet', icon: 'eye', hidden: true, onclick: () => showAnswer(true) });
    let input = null;
    let optBtns = [];
    let picked = new Set([x.v].flat().filter((id) => id !== null && id !== undefined));
    if (mode === 'review') x.ok = x.v !== null && x.v !== '' && gradePart(p, x.v).ok;
    const locked = () => (p.kind === 'choice' ? x.tried || x.shown : x.shown || (x.tried && x.ok)) || mode === 'review';
    if (p.kind === 'answer') {
      input = el('input', {
        class: 'ix-in pv-in pv-part-in', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done',
        inputmode: p.inputmode ?? 'text', placeholder: p.placeholder ?? 'Your answer', 'aria-label': `Your answer to ${p.label ?? `part ${i + 1}`}`,
      });
      input.value = x.v ?? '';
      input.addEventListener('input', () => {
        input.classList.remove('is-right', 'is-wrong');
        if (mode === 'exam') {
          x.v = input.value;
          examEntry();
        }
        tools.deskChanged();
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && mode === 'practice') {
          e.preventDefault();
          e.stopPropagation();
          check();
        }
      });
      row.append(input);
    } else {
      const list = el('div', { class: ['ix-choices', 'pv-part-choices', p.multi && 'is-multi'], role: 'group', 'aria-label': `Choices for ${p.label ?? `part ${i + 1}`}` });
      optBtns = p.choices.map((ch, k) => {
        const b = el('button', { type: 'button', class: 'ix-choice', 'aria-pressed': 'false', dataset: { id: ch.id } },
          el('span', { class: 'ix-letter', 'aria-hidden': 'true', text: LETTERS[k] }),
          el('span', { class: 'ix-choice-label', html: textHtml(bank, ch.label, true) }));
        // a tap selects; Check answers (never on the tap)
        b.addEventListener('click', () => pick(k));
        list.append(b);
        return b;
      });
      row.append(list);
    }
    if (mode === 'practice') row.append(el('div', { class: 'pv-part-acts' }, checkBtn, showOne));
    const node = el('div', { class: ['pv-part', 'pv-part-ask'] },
      el('div', { class: 'pv-part-q ix-md pv-md' }, p.label && el('b', { text: `${p.label} ` }), el('span', { html: textHtml(bank, p.prompt, true) })),
      row, pfb.node, sol);

    function paintPicks() {
      optBtns.forEach((b, k) => {
        const on = picked.has(p.choices[k].id);
        b.classList.toggle('is-on', on && !locked());
        b.setAttribute('aria-pressed', String(on));
      });
    }
    function pick(k) {
      if (locked()) return;
      const id = p.choices[k].id;
      if (p.multi) picked.has(id) ? picked.delete(id) : picked.add(id);
      else picked = new Set([id]);
      paintPicks();
      if (mode === 'exam') {
        x.v = p.multi ? [...picked] : id;
        examEntry();
      }
      tools.deskChanged();
    }
    function valueNow() {
      return p.kind === 'answer' ? input.value : p.multi ? [...picked] : [...picked][0] ?? null;
    }
    function check() {
      if (locked() || mode !== 'practice') return false;
      const v = valueNow();
      if (p.kind === 'answer' ? !String(v).trim() : !picked.size) return false;
      const res = gradePart(p, v);
      x.v = v;
      x.ok = res.ok;
      if (!x.tried) {
        x.tried = true;
        x.first = res.ok;
      }
      paint(true, res.why);
      progress();
      return true;
    }
    function showAnswer(live) {
      if (x.shown) return;
      x.shown = true;
      if (!x.tried) x.first = false;
      if (input && !x.tried) x.v = input.value;
      paint(live);
      if (live) progress();
    }
    /** The part as its state says: marks, feedback, solution; animate: a check just now. */
    function paint(animate = false, why = null) {
      const key = p.kind === 'answer' ? p.key : [p.answer].flat().map((id) => LETTERS[p.choices.findIndex((ch) => ch.id === id)]).join(', ');
      const done = locked();
      if (input) {
        input.disabled = done;
        input.classList.toggle('is-right', x.tried && x.ok === true && String(input.value) === String(x.v));
        input.classList.toggle('is-wrong', x.tried && x.ok === false && String(input.value) === String(x.v));
      }
      if (p.kind === 'choice' && (x.tried || x.shown || mode === 'review')) {
        const want = new Set([p.answer].flat());
        const mine = new Set([x.v].flat().filter(Boolean));
        optBtns.forEach((b, k) => {
          const id = p.choices[k].id;
          b.disabled = true;
          b.classList.remove('is-on');
          b.classList.toggle('is-right', want.has(id) && (mine.has(id) || !p.multi));
          b.classList.toggle('is-missed', want.has(id) && p.multi && !mine.has(id));
          b.classList.toggle('is-wrong', !want.has(id) && mine.has(id));
        });
      } else paintPicks();
      if (x.tried || mode === 'review') {
        const chosenWhy = p.kind === 'choice' ? [x.v].flat().map((id) => p.choices.find((ch) => ch.id === id)?.why).filter(Boolean).map((w) => textHtml(bank, w, true)).join(' ') : why ? textHtml(bank, why, true) : '';
        if (mode === 'review' && !x.tried && (x.v === null || x.v === '')) pfb.show('info', '<p>Not answered.</p>', { animate: false });
        else if (x.ok) pfb.show('ok', `<p><strong>Right.</strong>${chosenWhy ? ` ${chosenWhy}` : ''}</p>`, { animate });
        else pfb.show('bad', `<p><strong>Not quite.</strong>${p.kind === 'choice' ? ` The answer is ${key}.` : ''}${chosenWhy ? ` ${chosenWhy}` : ''}</p>`, { animate });
      } else if (x.shown) pfb.show('info', `<p>The answer: ${p.kind === 'answer' ? key : `<strong>${key}</strong>`}</p>`, { animate });
      else pfb.clear();
      const solved = done || x.shown;
      if (solved && (p.solution || p.kind === 'answer')) {
        if (!sol.innerHTML) sol.innerHTML = [p.kind === 'answer' && (x.shown || mode === 'review') && !x.ok ? `<p><b>Answer:</b> ${key}</p>` : '', p.solution ? textHtml(bank, p.solution) : ''].join('');
        sol.hidden = !sol.innerHTML;
      }
      checkBtn.hidden = done;
      showOne.hidden = done || !(p.kind === 'answer' && x.tried && !x.ok);
      tools.deskChanged();
    }
    function fromDesk(value, show) {
      if (mode === 'review' || locked()) return;
      if (show) return showAnswer(true);
      if (p.kind === 'answer') {
        input.value = String(value ?? '');
        if (mode === 'exam') {
          x.v = input.value;
          examEntry();
          tools.deskChanged();
        } else check();
      } else {
        const ids = pickedIds(p.choices, value);
        if (!ids.length) return;
        picked = new Set(p.multi ? ids : [ids[0]]);
        paintPicks();
        if (mode === 'exam') {
          x.v = p.multi ? [...picked] : ids[0];
          examEntry();
          tools.deskChanged();
        } else check();
      }
    }
    function deskState() {
      const st = fbState(pfb);
      return {
        value: input ? input.value : undefined,
        picked: p.kind === 'choice' ? p.choices.map((ch, k) => (picked.has(ch.id) ? k : -1)).filter((k) => k >= 0) : undefined,
        marks: p.kind === 'choice' ? optBtns.map((b) => (b.classList.contains('is-right') ? 'right' : b.classList.contains('is-wrong') ? 'wrong' : b.classList.contains('is-missed') ? 'missed' : null)) : undefined,
        locked: locked(),
        canShow: !showOne.hidden,
        tone: st.tone,
        html: st.html,
      };
    }
    /** What is being typed on the desk (a draft): in the input as if typed here, not checked. */
    const typed = (value) => input && mode !== 'review' && !locked() && typeInto(input, value);
    return { node, paint, showAnswer, fromDesk, typed, deskState, reveal: () => !x.tried && !x.shown && mode === 'practice' && showAnswer(false) };
  }

  // ---- the problem as a whole
  const allRight = () => asked.every((i) => ps[i].first === true) && (!onPaper || graded === true);
  const partsDone = () => asked.every((i) => ps[i].tried || ps[i].shown);
  const rightCount = () => asked.filter((i) => ps[i].first === true).length;
  function statusText() {
    if (!asked.length) return '';
    if (mode === 'exam') return `${asked.filter((i) => ps[i].v !== null && ps[i].v !== '').length} of ${asked.length} parts answered`;
    const done = asked.filter((i) => ps[i].tried || ps[i].shown).length;
    return done < asked.length ? `${done} of ${asked.length} parts answered` : `${rightCount()} of ${asked.length} parts right`;
  }
  const entryParts = () => ps.map((x) => ({ ...x }));

  /** After a part's check, a shown answer or a grade: the problem's result once everything is answered. */
  function progress() {
    if (mode !== 'practice') return;
    const n = asked.length;
    if (partsDone() && (!onPaper || graded !== null)) {
      const ok = allRight();
      const parts = n ? `<p><strong>${rightCount()} of ${n} parts right</strong>${ok ? '. Counted as right.' : '. Counted as not yet: it comes back in a drill.'}</p>` : '';
      if (n) {
        fb.show(ok ? 'ok' : 'info', `${parts}${onPaper ? gradeNote(graded, lastBy) : ''}`);
        c.setStatus(ok ? 'Right' : 'Not yet', ok ? 'ok' : 'bad');
      }
      finalSent = true;
      onAnswer({ v: 'graded', ok, parts: entryParts(), ...(onPaper ? { self: graded } : {}) }, { final: true });
    } else if (asked.some((i) => ps[i].tried || ps[i].shown) || open) {
      // partly answered: counts as not yet if left like this (the view records it on leaving)
      c.setStatus(statusText(), 'info');
      onAnswer({ v: 'parts', ok: false, parts: entryParts() }, { final: false });
    }
    tools.deskChanged();
  }

  /** Exam mode: the entries so far, marked at the end. */
  function examEntry() {
    const ok = asked.every((i) => gradePart(item.parts[i], ps[i].v).ok);
    onAnswer({ v: 'parts', ok, parts: entryParts() }, { final: true });
  }

  let lastBy = 'self';
  const gradeNote = (ok, by) => (by === 'tutor'
    ? ok ? '<p><strong>The tutor marked your working correct.</strong></p>' : '<p><strong>The tutor found a gap</strong> (see its feedback).</p>'
    : ok ? '<p><strong>Every point covered.</strong></p>' : '<p>Your written work: not yet.</p>');

  function grade(ok, by = 'self') {
    graded = ok;
    lastBy = by;
    if (asked.length) return progress();
    fb.show(ok ? 'ok' : 'info', by === 'tutor'
      ? ok ? '<p><strong>The tutor marked your working correct.</strong> Counted as right.</p>' : '<p><strong>The tutor found a gap</strong> (see its feedback). Counted as not yet: it comes back in a drill.</p>'
      : ok ? '<p><strong>Every point covered.</strong> Counted as right.</p>' : '<p>Counted as not yet. Try it again later: it comes back in a drill.</p>');
    c.setStatus(ok ? 'Right' : 'Not yet', ok ? 'ok' : 'bad');
    finalSent = true;
    onAnswer({ v: 'graded', ok }, { final: true });
    tools.deskChanged();
  }

  function reveal(live) {
    open = true;
    showBtn.remove();
    hints.btn?.remove();
    // checkable parts not answered yet are shown (not right); parts on paper show their solutions
    views.forEach((v) => v.reveal());
    const boxes = onPaper ? item.rubric.map((text, i) => {
      const box = el('input', { type: 'checkbox', class: 'ix-check' });
      box.checked = checks[i];
      box.addEventListener('change', () => {
        checks[i] = box.checked;
        state.put({ rubric: [...checks] });
        if (checks.every(Boolean)) grade(true);
      });
      return el('label', { class: 'ix-checkitem' }, box, el('span', { class: 'ix-md pv-md', html: textHtml(bank, text, true) }));
    }) : [];
    after.replaceChildren(...[
      solutionOf(item, bank),
      boxes.length && el('div', { class: 'ix-rubric pv-pad' }, el('div', { class: 'ix-label', text: asked.length ? 'Grade the parts on paper: does your answer…' : 'Grade yourself: does your answer…' }), boxes),
      item.pitfalls.length && el('div', { class: 'pv-pitfalls pv-pad' }, el('div', { class: 'ix-label', text: 'How answers lose credit' }), el('ul', { class: 'ix-md pv-md' }, item.pitfalls.map((t) => el('li', { html: textHtml(bank, t, true) })))),
      revisitOf(item, bank),
    ].filter(Boolean));
    if (onPaper && mode === 'practice') {
      if (!item.rubric.length) actions.prepend(button('I had it', { variant: 'ghost', icon: 'check', onclick: () => grade(true) }));
      actions.prepend(notYet);
    }
    if (live) {
      state.put({ open: true });
      if (asked.length) progress();
      else onAnswer({ v: 'shown', ok: false }, { final: false });
    }
    tools.deskChanged();
  }

  // the state this card had (the session's entry: each part's entries; review: the exam's, marked)
  views.forEach((v, i) => item.parts[i].kind && v.paint(false));
  if (mode === 'review') reveal(false);
  else if (open) reveal(false);
  if (mode === 'practice' && entry?.v === 'graded') {
    if (asked.length) {
      const ok = entry.ok;
      fb.show(ok ? 'ok' : 'info', `<p><strong>${rightCount()} of ${asked.length} parts right</strong>${ok ? '. Counted as right.' : '. Counted as not yet.'}</p>`, { animate: false });
    } else fb.show(entry.ok ? 'ok' : 'info', entry.ok ? '<p><strong>Every point covered.</strong> Counted as right.</p>' : '<p>Counted as not yet.</p>', { animate: false });
    c.setStatus(entry.ok ? 'Right' : 'Not yet', entry.ok ? 'ok' : 'bad');
  } else if (mode === 'practice' && asked.length && entry?.v === 'parts') c.setStatus(statusText(), 'info');
  else if (mode === 'review' && asked.length) {
    const right = asked.filter((i) => gradePart(item.parts[i], ps[i].v).ok).length;
    fb.show(right === asked.length ? 'ok' : 'bad', `<p><strong>${right} of ${asked.length} parts right.</strong></p>`, { animate: false });
    c.setStatus(right === asked.length ? 'Right' : 'Not right', right === asked.length ? 'ok' : 'bad');
  }
  return {
    node: c.node,
    get answered() {
      return open || finalSent || (asked.length > 0 && partsDone());
    },
    pick: () => false,
    enter: () => false,
    focus: () => (c.node.querySelector('.pv-part-in:not(:disabled)') ?? c.node).focus({ preventScroll: true }),
    destroy() {
      tools.destroy();
      c.destroy();
    },
  };
}

// ---------------------------------------------------------------- an interlude (lectern sites)

function nativeCard(item, { bank, onAnswer, interlude, store }) {
  const statusOf = () => {
    if (item.beat.kind === 'explain') return store.get(`cp:${item.beatKey}`)?.status === 'passed' ? true : null;
    const w = store.get(`wo:${item.beatKey}`) ?? {};
    if (w.status === 'solved' || w.everSolved) return true;
    return w.status === 'revealed' ? false : null;
  };
  let done = statusOf() !== null;
  const view = interlude.render(item.beat, {
    ...interlude.ctx,
    lecture: 'review',
    beat: item.beat,
    key: item.beatKey,
    id: item.id,
    source: item.source,
    inReview: true,
    onDone: () => {
      const ok = statusOf();
      if (ok === null) return;
      done = true;
      onAnswer({ v: 'done', ok }, { final: true });
    },
  });
  view.node.classList.add('pv-native');
  // a workout has its own paper (and tutor); anything else gets paper here (an explain-back talks with the tutor already)
  let tools = null;
  if (item.beat.kind !== 'workout') {
    const q = (sel) => view.node.querySelector(sel);
    tools = practiceTools({ item, bank, store, bridge: null, queue: false, titleHtml: q('.ix-title')?.innerHTML ?? '', promptNode: q('.ix-prompt'), figureNode: q('.ix-figure') });
    view.node.append(el('div', { class: 'pv-native-tools' }, tools.node, el('div', { class: 'ix-actions' }, tools.actions)));
  }
  return {
    node: view.node,
    get answered() {
      return done;
    },
    pick: () => false,
    enter: () => false,
    focus: () => view.node.focus?.({ preventScroll: true }),
    destroy() {
      tools?.destroy();
      view.destroy();
    },
  };
}

export function renderCard(item, opts) {
  if (item.kind === 'choice') return choiceCard(item, opts);
  if (item.kind === 'answer') return answerCard(item, opts);
  if (item.beat && opts.interlude && opts.mode === 'practice') return nativeCard(item, opts);
  return writtenCard(item, opts);
}
