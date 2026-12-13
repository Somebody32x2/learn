/**
 * The practice view's question cards (practice/view.js), in the interlude cards' look (interlude.css `ix-`).
 *
 *   renderCard(item, opts) → { node, answered, pick(i), enter(), focus(), destroy() }
 *     opts = { bank, mode: 'practice' | 'exam' | 'review', entry, onAnswer(entry, { final, record }), state, interlude }
 *       entry: this item's answer in the session ({ v, ok, shown }) or null; onAnswer reports a new one (final:
 *       false for a written problem whose solution is open but not yet graded: the view counts it when you move on;
 *       record: false when only the entry changes, not the result, e.g. a short answer shown after a wrong try)
 *       state: { get(), put(patch) } where a written problem keeps its rubric checks and open solution
 *       interlude: { render: renderInterlude, ctx } on lectern sites: a written item carrying `beat` is rendered as
 *       that interlude in practice mode (tutor grading, explain-back, Work on paper)
 *       store, bridge: for every card's Work on paper and, with the bridge (private mode), the tutor (practice/tutor.js)
 *     pick(i): the i-th choice (keys 1–9, a–i); enter(): Check (select-all, short answer) → true when it acted
 *
 * practice: a choice answers at once (a select-all one on Check) and then shows every option's `why`, the solution
 * and the revisit link; a short answer is checked, can be tried again, or shown. exam: choices are only selected
 * (changeable until the end). review: the exam's answers marked, with every explanation.
 */
import { el } from '../core/dom.js';
import { md } from '../core/md.js';
import { button, icon, feedbackLine, LETTERS, setLabel } from '../interlude/common.js';
import { gradeChoice, gradeAnswer } from './bank.js';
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
function toolsFor(c, item, { bank, mode, store, bridge }, extra = {}) {
  return practiceTools({ item, bank, store, bridge, mode: mode === 'review' ? 'practice' : mode, desk: mode !== 'review', titleHtml: c.titleHtml, promptNode: c.prompt, figureNode: c.figure, ...extra });
}

// ---------------------------------------------------------------- choice

function choiceCard(item, opts) {
  const { bank, mode, entry, onAnswer } = opts;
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
    if (item.multi || mode === 'exam') b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => choose(i));
    list.append(b);
    return b;
  });
  const checkBtn = item.multi && mode === 'practice' ? button('Check', { variant: 'primary', icon: 'check', onclick: () => submit() }) : null;
  const letterOf = (id) => LETTERS[item.choices.findIndex((x) => x.id === id)];
  const tools = toolsFor(c, item, opts, {
    shownChoices: item.choices,
    choiceHtml: buttons.map((b) => b.querySelector('.ix-choice-label').innerHTML),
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
    else if (mode === 'practice' && !item.multi) submit();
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
  }

  sync();
  if (mode === 'review' || (mode === 'practice' && entry)) lock(entry?.v ?? null, entry?.ok ?? false, false);
  return {
    node: c.node,
    get answered() {
      return locked || (mode === 'exam' && picked.size > 0);
    },
    pick: (i) => (locked ? false : (choose(i), true)),
    enter: () => (item.multi && mode === 'practice' ? submit() : false),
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
  const tools = toolsFor(c, item, opts, { answer: () => ({ answered: tried || shown || (mode === 'exam' && input.value.trim() !== ''), right: tried ? lastOk ?? entry?.ok : undefined, text: input.value.trim() }) });
  c.node.append(el('div', { class: 'ix-body' }, input), hints.node, fb.node, after, tools.node, actions);
  if (mode === 'practice') actions.append(checkBtn, hints.btn ?? '', showBtn);
  actions.append(...tools.actions);
  input.addEventListener('input', () => {
    input.classList.remove('is-right', 'is-wrong');
    if (mode === 'exam') onAnswer({ v: input.value, ok: gradeAnswer(item, input.value).ok }, { final: true });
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
    }
    if (res.ok) reveal(false);
    else showBtn.hidden = false;
    return true;
  }

  function reveal(asked) {
    shown = true;
    input.disabled = true;
    checkBtn.remove();
    showBtn.remove();
    hints.btn?.remove();
    if (asked) onAnswer({ v: input.value, ok: false, shown: true }, { record: false });
    after.replaceChildren(...[solutionOf(item, bank, { answer: item.key }), revisitOf(item, bank)].filter(Boolean));
  }

  if (mode === 'review' || (mode === 'practice' && entry)) {
    if (entry?.v) verdict({ ok: entry.ok, why: null }, false);
    else if (mode === 'review') fb.show('info', '<p>Not answered.</p>', { animate: false });
    if (shown || entry?.ok || mode === 'review') reveal(false);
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

function writtenCard(item, opts) {
  const { bank, mode, entry, onAnswer, state } = opts;
  const c = shell(item, bank);
  const saved = state.get() ?? {};
  let open = Boolean(saved.open);
  let graded = entry?.v === 'graded' ? entry.ok : null;
  const checks = item.rubric.map((_, i) => Boolean(saved.rubric?.[i]));
  const parts = item.parts.map((p) => {
    const sol = el('div', { class: 'pv-part-sol ix-md pv-md', hidden: true, html: textHtml(bank, p.solution ?? '') });
    return { node: el('div', { class: 'pv-part' }, el('div', { class: 'pv-part-q ix-md pv-md' }, p.label && el('b', { text: `${p.label} ` }), el('span', { html: textHtml(bank, p.prompt, true) })), sol), sol };
  });
  const hints = hintsOf(item, bank);
  const after = el('div', { class: 'pv-after' });
  const fb = feedbackLine();
  const actions = el('div', { class: 'ix-actions' });
  if (parts.length) c.node.append(el('div', { class: 'pv-parts pv-pad' }, parts.map((p) => p.node)));
  // the tutor's verdict on the working grades the problem when it is not graded yet (a later self-grade still can)
  const tools = toolsFor(c, item, opts, {
    answer: () => ({ answered: open || graded !== null, right: graded ?? undefined, text: '' }),
    onVerdict: (v, { live }) => live && graded === null && mode !== 'exam' && grade(v === 'correct', 'tutor'),
  });
  c.node.append(hints.node, after, fb.node, tools.node, actions);
  const showBtn = button('Show the model solution', { variant: 'primary', icon: 'eye', onclick: () => reveal(true) });
  const notYet = button('Not yet', { variant: 'ghost', icon: 'cross', onclick: () => grade(false) });
  actions.append(...[showBtn, hints.btn, ...tools.actions].filter(Boolean));

  function grade(ok, by = 'self') {
    graded = ok;
    fb.show(ok ? 'ok' : 'info', by === 'tutor'
      ? ok ? '<p><strong>The tutor marked your working correct.</strong> Counted as right.</p>' : '<p><strong>The tutor found a gap</strong> (see its feedback). Counted as not yet: it comes back in a drill.</p>'
      : ok ? '<p><strong>Every point covered.</strong> Counted as right.</p>' : '<p>Counted as not yet. Try it again later: it comes back in a drill.</p>');
    c.setStatus(ok ? 'Right' : 'Not yet', ok ? 'ok' : 'bad');
    onAnswer({ v: 'graded', ok }, { final: true });
  }

  function reveal(live) {
    open = true;
    showBtn.remove();
    hints.btn?.remove();
    parts.forEach((p) => (p.sol.hidden = !p.sol.innerHTML));
    const boxes = item.rubric.map((text, i) => {
      const box = el('input', { type: 'checkbox', class: 'ix-check' });
      box.checked = checks[i];
      box.addEventListener('change', () => {
        checks[i] = box.checked;
        state.put({ rubric: [...checks] });
        if (checks.every(Boolean)) grade(true);
      });
      return el('label', { class: 'ix-checkitem' }, box, el('span', { class: 'ix-md pv-md', html: textHtml(bank, text, true) }));
    });
    after.replaceChildren(...[
      solutionOf(item, bank),
      boxes.length && el('div', { class: 'ix-rubric pv-pad' }, el('div', { class: 'ix-label', text: 'Grade yourself: does your answer…' }), boxes),
      item.pitfalls.length && el('div', { class: 'pv-pitfalls pv-pad' }, el('div', { class: 'ix-label', text: 'How answers lose credit' }), el('ul', { class: 'ix-md pv-md' }, item.pitfalls.map((t) => el('li', { html: textHtml(bank, t, true) })))),
      revisitOf(item, bank),
    ].filter(Boolean));
    if (!item.rubric.length) actions.prepend(button('I had it', { variant: 'ghost', icon: 'check', onclick: () => grade(true) }));
    actions.prepend(notYet);
    if (live) {
      state.put({ open: true });
      onAnswer({ v: 'shown', ok: false }, { final: false });
    }
  }

  if (open) reveal(false);
  if (entry?.v === 'graded') {
    fb.show(entry.ok ? 'ok' : 'info', entry.ok ? '<p><strong>Every point covered.</strong> Counted as right.</p>' : '<p>Counted as not yet.</p>', { animate: false });
    c.setStatus(entry.ok ? 'Right' : 'Not yet', entry.ok ? 'ok' : 'bad');
  }
  return {
    node: c.node,
    get answered() {
      return open;
    },
    pick: () => false,
    enter: () => false,
    focus: () => c.node.focus({ preventScroll: true }),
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
    tools = practiceTools({ item, bank, store, bridge: null, titleHtml: q('.ix-title')?.innerHTML ?? '', promptNode: q('.ix-prompt'), figureNode: q('.ix-figure') });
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
