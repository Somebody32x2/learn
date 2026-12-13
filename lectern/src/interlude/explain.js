/**
 * "Explain it back": a checkpoint where the learner explains an idea in their own words.
 *
 *   renderExplain(beat, ctx) → { node, ready, destroy }
 *
 * Public mode: a textarea ('Explain it in your own words', saved as typed), then 'Compare' reveals beat.points
 * as a checklist the learner ticks (self-check). Ticking every point, or 'Done comparing', passes it.
 * Private mode (ctx.bridge): the learner writes the explanation in the same textarea, or says it (Speak: dictation
 * through the tutor, when its voice is set up), and 'Explain it to the tutor' sends it (bridge.conversation, kind
 * 'explain'). The conversation then runs inside the card (tutor/thread.js): their explanation, the tutor's replies
 * streaming in (read aloud with 'Read replies aloud' on), a reply box with a mic for its follow-up questions, Stop,
 * errors with Try again. The tutor panel is never opened. A reply with the pass marker passes it: the thread closes
 * its reply box and a drawn check confirms it inline. ready resolves only on a pass, or when the learner picks
 * 'I can't talk now — remind me later' (the checkpoint stays open and is listed in the bank).
 *
 * Restoring: with a stored mark the thread shows the stored log at once and resumes watching (never resends);
 * a passed checkpoint shows its stored conversation. Typing never writes `status`.
 *
 * Store: `cp:<lecture>/<beat>` { status: 'open'|'talking'|'passed', text, thread, since, turns, log: [{ role,
 * text, error }], later, compared, checks: [bool] }. ctx.onDone() fires on live completion. ctx.inBank and
 * ctx.inReview hide 'remind me later'.
 */
import { el, svg, reducedMotion } from '../core/dom.js';
import { md } from '../core/md.js';
import { tutorThread } from '../tutor/thread.js';
import { micButton, insertText } from '../tutor/voice.js';
import { makeCard, button, deferred, ids, revealIn, icon } from './common.js';

/** Shortens a reply without cutting through $math$. */
function excerpt(text, max = 320) {
  let s = String(text ?? '').trim();
  if (s.length <= max) return s;
  s = s.slice(0, max);
  const space = s.lastIndexOf(' ');
  if (space > max * 0.6) s = s.slice(0, space);
  if ((s.match(/(?<!\\)\$/g) ?? []).length % 2) s = s.slice(0, s.lastIndexOf('$'));
  return `${s.trimEnd()}…`;
}

function passMark() {
  return svg(
    'svg',
    { class: 'ix-passmark', viewBox: '0 0 48 48', 'aria-hidden': 'true' },
    svg('circle', { class: 'ix-pass-ring', cx: 24, cy: 24, r: 21, pathLength: 1 }),
    svg('path', { class: 'ix-pass-check', d: 'M14.5 24.5l6.5 6.5 13-14', pathLength: 1 }),
  );
}

export function renderExplain(beat, ctx) {
  const I = ids(ctx, beat);
  const cpKey = `cp:${I.key}`;
  const bridge = ctx.bridge ?? null;
  const ready = deferred();
  let saved = ctx.store.get(cpKey) ?? {};
  let thread = null;
  let stopMic = null;
  let destroyed = false;
  let passedShown = false;

  const put = (patch) => (saved = { ...ctx.store.put(cpKey, patch) });
  /** Saves learner input. Never writes `status` (a 'passed' from another device must survive); only defaults it. */
  const draft = (patch) => {
    put(patch);
    if (!saved.status) put({ status: 'open' });
  };
  const finish = (live) => {
    ready.resolve();
    if (live) ctx.onDone?.();
  };

  const card = makeCard(beat, 'explain');
  const passBox = el('div', { class: 'ix-passed', hidden: true, role: 'status' });
  card.extra.append(passBox);

  /** The done state. `partial` (self-check with points left unticked): neutral 'Compared', not a green pass. */
  function showPassed(live, { title = 'Checkpoint passed', note, partial = null } = {}) {
    if (partial) card.setStatus(partial, 'warn');
    else card.setStatus('Passed', 'ok');
    card.node.classList.toggle('is-passed', !partial);
    passBox.classList.toggle('is-partial', !!partial);
    const text = note ?? (saved.reply ? excerpt(saved.reply) : '');
    const first = !passedShown;
    if (first || passBox.dataset.title !== title) {
      passedShown = true;
      passBox.dataset.title = title;
      passBox.replaceChildren(partial ? icon('check', 'ix-passmark') : passMark(), el('div', { class: 'ix-passed-text' }, el('strong', { text: title }), el('div', { class: 'ix-passed-note ix-md', html: text ? md(text) : '' })));
      passBox.hidden = false;
      passBox.classList.toggle('is-live', !!live);
    } else {
      const noteNode = passBox.querySelector('.ix-passed-note');
      if (noteNode && text) noteNode.innerHTML = md(text);
    }
    if (first) {
      later?.remove();
      finish(live);
    }
  }

  let later = null;
  const laterButton = () =>
    ctx.inBank || ctx.inReview
      ? null
      : (later = button('I can\u2019t talk now \u2014 remind me later', {
          variant: 'quiet',
          class: 'ix-later',
          onclick: () => {
            draft({ later: true });
            card.feedback.show('info', md('**Okay.** This checkpoint stays open in your bank; come back to it any time.'), { animate: false });
            card.setStatus('Open', 'warn');
            later.hidden = true;
            finish(true);
          },
        }));

  // ------------------------------------------------------------ public: write, then self-check
  function publicMode() {
    const id = `${I.key.replace(/\W+/g, '-')}-explain`;
    const area = el('textarea', { class: 'ix-in ix-area', id, rows: 6, placeholder: 'Write it as if explaining to a classmate. $…$ for math.' });
    area.value = saved.text ?? '';
    area.addEventListener('input', () => draft({ text: area.value }));
    card.body.append(el('label', { class: 'ix-label', for: id, text: 'Explain it in your own words' }), area);

    const points = [beat.points].flat().filter(Boolean);
    const list = el('div', { class: 'ix-rubric', hidden: true });
    card.extra.prepend(list);
    const compareBtn = button('Compare', { variant: 'primary', icon: 'eye', onclick: () => compare(true) });
    const doneBtn = button('Done comparing', { variant: 'ghost', icon: 'check', hidden: true, onclick: () => pass(true) });
    card.actions.append(compareBtn, doneBtn);

    const pass = (live) => {
      put({ status: 'passed' });
      doneBtn.hidden = true;
      const checks = saved.checks ?? [];
      const n = checks.filter(Boolean).length;
      const all = !points.length || n >= points.length;
      showPassed(live, {
        title: all ? 'Checkpoint done' : 'Compared',
        note: points.length ? `You covered ${n} of ${points.length} key ideas.` : '',
        partial: all ? null : `${n}/${points.length} ideas`,
      });
    };

    function compare(live) {
      if (live && !area.value.trim()) {
        card.feedback.show('info', 'Write a few sentences first: putting it in your own words is the point.', { animate: false });
        area.focus();
        return;
      }
      card.feedback.clear();
      if (live) draft({ compared: true, text: area.value });
      compareBtn.hidden = true;
      if (!points.length) return pass(live);
      const checks = Array.isArray(saved.checks) ? [...saved.checks] : points.map(() => false);
      const items = points.map((text, i) => {
        const box = el('input', { type: 'checkbox', class: 'ix-check' });
        box.checked = !!checks[i];
        box.addEventListener('change', () => {
          checks[i] = box.checked;
          put({ checks: [...checks] });
          // every point ticked passes; after 'Done comparing', each tick repaints the tally
          if (saved.status === 'passed' || checks.every(Boolean)) pass(true);
        });
        return el('label', { class: 'ix-checkitem' }, box, el('span', { class: 'ix-md', html: md(text, { inline: true }) }));
      });
      list.replaceChildren(el('div', { class: 'ix-label', text: 'A good explanation mentions…' }), ...items);
      list.hidden = false;
      revealIn(items, { animate: live });
      if (saved.status !== 'passed') doneBtn.hidden = false;
    }

    if (saved.compared || saved.status === 'passed') compare(false);
    if (saved.status === 'passed') pass(false);
  }

  // ------------------------------------------------------------ private: explain it to the tutor
  function privateMode() {
    const id = `${I.key.replace(/\W+/g, '-')}-explain`;
    const area = el('textarea', { class: 'ix-in ix-area', id, rows: 5, placeholder: 'Explain it as if to a classmate who missed this part. $…$ for math.' });
    area.value = saved.text ?? '';
    area.addEventListener('input', () => {
      draft({ text: area.value });
      card.feedback.clear();
    });
    const label = el('label', { class: 'ix-label', for: id, text: 'Explain it in your own words' });
    const startBtn = button('Explain it to the tutor', { variant: 'primary', icon: 'chat', onclick: () => start() });
    let spoken = false; // the explanation was (partly) dictated
    const mic = bridge.voice
      ? micButton(bridge.voice, {
        label: 'Speak',
        onText: (text) => {
          insertText(area, text);
          spoken = true;
        },
      })
      : null;
    const dictate = mic ? el('div', { class: 'ix-dictate' }, mic.node) : null;
    const marked = saved.thread && saved.since !== null && saved.since !== undefined;
    const passed = saved.status === 'passed';

    thread = tutorThread({
      bridge,
      kind: 'explain',
      context: () => ({ course: I.course, lecture: I.lecture, beat: I.beat, title: beat.title ?? '', prompt: beat.prompt ?? '', explanation: area.value, source: I.source }),
      // a passed checkpoint only shows its stored conversation; an open one resumes watching its thread
      saved: passed ? { log: saved.log } : marked ? { thread: saved.thread, since: saved.since, turns: saved.turns ?? [], log: saved.log } : null,
      lead: marked || passed ? saved.text || null : null,
      placeholder: 'Answer the tutor…',
      onSave: (patch) => {
        // also after destroy(): a send that lands after leaving still records where it went, so it never resends
        const cur = ctx.store.get(cpKey) ?? {};
        put({ ...patch, ...(cur.status !== 'passed' && patch.thread ? { status: 'talking' } : {}) });
      },
      onView,
    });
    card.body.append(label, area, dictate, mic?.strip, thread.node, passBox);
    stopMic = () => mic?.destroy();
    card.actions.append(...[startBtn, laterButton()].filter(Boolean));

    /** Writing (no conversation yet) or talking (the explanation became the first message of the thread). */
    const writing = (on) => {
      label.hidden = !on;
      area.hidden = !on;
      startBtn.hidden = !on;
      if (dictate) dictate.hidden = !on;
      if (!on) mic?.cancel();
    };

    function onView(v) {
      if (destroyed) return;
      if (v.passed && saved.status !== 'passed') {
        put({ status: 'passed' });
        pass(true);
        return;
      }
      if (saved.status === 'passed') return;
      // nothing went out (a held message was cancelled): back to writing
      if (v.status === 'idle' && !v.thread) {
        thread.setLead(null);
        writing(true);
        card.setStatus('');
        return;
      }
      card.setStatus(v.status === 'ready' ? 'Your turn' : 'Talking', 'info');
    }

    function pass(live) {
      thread.setReplyOpen(false);
      writing(false);
      const note = saved.log || live ? 'Nicely explained. The lecture goes on whenever you are ready.' : saved.reply ? excerpt(saved.reply) : '';
      showPassed(live, { note });
      if (live && !passBox.hidden) requestAnimationFrame(() => passBox.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' }));
    }

    function start() {
      const text = area.value.trim();
      if (!text) {
        card.feedback.show('info', 'Write a few sentences first: putting it in your own words is the point.', { animate: false });
        area.focus();
        return;
      }
      draft({ text: area.value, later: false });
      card.feedback.clear();
      writing(false);
      thread.setLead(area.value);
      thread.start({ spoken });
      card.setStatus('Talking', 'info');
    }

    if (passed) {
      writing(false);
      pass(false);
      return;
    }
    if (saved.later) {
      card.setStatus('Open', 'warn');
      if (later) later.hidden = true;
      finish(false);
    }
    writing(!marked);
  }

  if (bridge) privateMode();
  else publicMode();

  const node = el('div', { class: 'ix-wrap' }, card.node);
  return {
    node,
    ready: ready.promise,
    destroy() {
      destroyed = true;
      thread?.destroy();
      stopMic?.();
      card.destroy();
    },
  };
}
