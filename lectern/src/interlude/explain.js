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
 * text, error }], later, compared, checks: [bool], tutorPassed, queued, returned }. ctx.onDone() fires on live
 * completion. ctx.inBank and ctx.inReview hide 'remind me later'.
 *
 * Queued explanation (tutor/queue.js, CONTRACT.md "Queued tutor checks"): on the private site offline the card runs
 * in public mode (the written self-check passes it and unlocks the lecture) and also offers 'Send it to the tutor
 * when back online', which stores `queued: { kind: 'explain' }` (the text goes as it is when sent) and shows the
 * queued state with Cancel. A live request that fails for want of a network offers the same. With a bridge, a card
 * showing a queued explanation sends it itself (claim first) and the normal conversation runs: a self-checked
 * checkpoint keeps it open (reply box and all) until the tutor passes it (`tutorPassed`). ctx.sendQueued(result):
 * the queue runner's off-screen instance (tutor/queue.js), which sets `returned` when the reply is finished.
 */
import { el, svg, reducedMotion } from '../core/dom.js';
import { md } from '../core/md.js';
import { tutorThread } from '../tutor/thread.js';
import { micButton, insertText } from '../tutor/voice.js';
import { makeCard, button, deferred, ids, revealIn, icon } from './common.js';
import { tutorMode } from '../tutor/detect.js';
import { queuedBox } from '../tutor/queued-view.js';
import { queuedPatch, releasePatch, failPatch, sendingNow, newToken, claim, confirmClaim, hold, emitQueue, onQueue, canSend, noteOffline, networkFailure, requestFailed, deviceId } from '../tutor/queue.js';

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

const QUEUE_EVENTS = ['claim', 'sent', 'done', 'released', 'cancel', 'queued'];

export function renderExplain(beat, ctx) {
  const I = ids(ctx, beat);
  const cpKey = `cp:${I.key}`;
  const bridge = ctx.bridge ?? null;
  const ready = deferred();
  let saved = ctx.store.get(cpKey) ?? {};
  let destroyed = false;
  let view = null; // the card as built: { card, kick(), destroy() }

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

  // ---- queued explanation (tutor/queue.js)
  const bg = typeof ctx.sendQueued === 'function' ? ctx.sendQueued : null; // the queue runner's off-screen instance
  let reported = false;
  const report = (result) => {
    if (!bg || reported) return;
    reported = true;
    bg(result);
  };
  const queueOn = Boolean(bridge) || tutorMode() === 'offline';
  const me = {}; // this card: the source of its queue events
  let sending = null; // { token, started } while this card sends its queued explanation
  const unhold = bridge && !bg ? hold(cpKey) : null;
  // another instance (the runner's, another page's card) sent or released it: show what it left
  const offQueue = onQueue((d) => {
    if (d.type === 'nudge' && d.key === cpKey) return view?.kick();
    if (d.key !== cpKey || d.source === me || destroyed || sending || !QUEUE_EVENTS.includes(d.type)) return;
    saved = ctx.store.get(cpKey) ?? {};
    mount();
  });

  const node = el('div', { class: 'ix-wrap' });
  function mount() {
    view?.destroy();
    view = build();
    node.replaceChildren(view.card.node);
  }

  function build() {
    let thread = null;
    let stopMic = null;
    let passedShown = false;
    let alive = true;
    let kick = () => {};
    const live = () => alive && !destroyed;

    const card = makeCard(beat, 'explain');
    const passBox = el('div', { class: 'ix-passed', hidden: true, role: 'status' });
    card.extra.append(passBox);
    const queueSlot = el('div', { class: 'ix-queue-slot', hidden: true });
    let offer = false; // a live request failed for want of a network: queueing it is offered
    let queueBtn = null;
    let textNow = () => saved.text ?? '';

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

    // ---- the queued state
    function paintQueue(note = '') {
      const q = saved.queued?.kind === 'explain' ? saved.queued : null;
      const busy = Boolean(q) && (Boolean(sending) || sendingNow(q, Date.now()));
      if (queueBtn) queueBtn.hidden = Boolean(q);
      if (q) {
        const cancel = busy ? null : button('Cancel', { variant: 'quiet', icon: 'cross', class: 'ix-queued-cancel', onclick: () => cancelQueue() });
        const what = bridge
          ? 'It goes to the tutor by itself once the tutor can be reached, as you have written it then.'
          : 'It goes to the tutor by itself once you are back online, as you have written it then; the reply shows up here and in your problem bank.';
        const self = bridge ? '' : saved.status === 'passed' ? 'Your self-check counts already.' : 'Meanwhile, Compare checks it against the key ideas, and that passes the checkpoint.';
        queueSlot.replaceChildren(queuedBox({ tone: busy ? 'busy' : 'queued', title: busy ? 'Sending your explanation to the tutor\u2026' : 'Queued for the tutor', note: busy ? '' : [note, what, self].filter(Boolean).join('\n\n'), actions: [cancel] }));
      } else if (offer) {
        queueSlot.replaceChildren(queuedBox({
          tone: 'offer',
          title: 'The tutor can\u2019t be reached right now',
          note: 'Queue your explanation and it goes out by itself once you are back online.',
          actions: [button('Send it when back online', { variant: 'primary', icon: 'chat', onclick: () => queueExplain() })],
        }));
      } else queueSlot.replaceChildren();
      queueSlot.hidden = !queueSlot.firstChild;
    }

    function queueExplain() {
      const text = textNow();
      if (!text.trim()) {
        card.feedback.show('info', 'Write a few sentences first: putting it in your own words is the point.', { animate: false });
        card.body.querySelector('textarea')?.focus();
        return;
      }
      draft({ text, later: false });
      put(queuedPatch({ kind: 'explain' }, { now: Date.now(), device: deviceId() }));
      emitQueue({ type: 'queued', key: cpKey, source: me });
      card.feedback.clear();
      // live, after a failed send: a fresh card (its conversation never went out) with the queued state
      if (bridge) return mount();
      paintQueue();
      revealIn(queueSlot, { animate: true });
    }

    function cancelQueue() {
      put({ queued: null });
      emitQueue({ type: 'cancel', key: cpKey, source: me });
      paintQueue();
      queueBtn?.focus();
    }

    /** What became of a queued explanation being sent; true when the card was rebuilt (it failed). */
    function queueOutcome(v) {
      if (requestFailed(v) || networkFailure(v)) {
        const net = networkFailure(v);
        const q = ctx.store.get(cpKey)?.queued;
        put(net ? releasePatch(q) : failPatch(q, v.error, Date.now()));
        sending = null;
        emitQueue({ type: 'released', key: cpKey, source: me });
        if (net) noteOffline();
        report(net ? { offline: true } : { ok: false });
        mount();
        return true;
      }
      if (v.thread && (v.status === 'ready' || v.status === 'error')) {
        sending = null;
        if (bg) put({ returned: { kind: 'explain', at: Date.now(), passed: Boolean(v.passed) } });
        emitQueue({ type: 'done', key: cpKey, source: me });
        paintQueue();
        report({ ok: true });
      }
      return false;
    }

    // ------------------------------------------------------------ public: write, then self-check
    function publicMode() {
      const id = `${I.key.replace(/\W+/g, '-')}-explain`;
      const area = el('textarea', { class: 'ix-in ix-area', id, rows: 6, placeholder: 'Write it as if explaining to a classmate. $…$ for math.' });
      area.value = saved.text ?? '';
      area.addEventListener('input', () => draft({ text: area.value }));
      textNow = () => area.value;
      card.body.append(el('label', { class: 'ix-label', for: id, text: 'Explain it in your own words' }), area);

      const points = [beat.points].flat().filter(Boolean);
      const list = el('div', { class: 'ix-rubric', hidden: true });
      card.extra.prepend(list);
      const compareBtn = button('Compare', { variant: 'primary', icon: 'eye', onclick: () => compare(true) });
      const doneBtn = button('Done comparing', { variant: 'ghost', icon: 'check', hidden: true, onclick: () => pass(true) });
      // offline on the private site: the explanation can also wait for the tutor (the self-check passes it now)
      if (queueOn && !bridge) queueBtn = button('Send it to the tutor when back online', { variant: 'quiet', icon: 'chat', class: 'ix-queue-btn', onclick: () => queueExplain() });
      card.actions.append(...[compareBtn, doneBtn, queueBtn].filter(Boolean));
      card.actions.before(queueSlot);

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
      textNow = () => area.value;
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
      // a queued explanation starts a conversation of its own: an earlier one is shown, not resumed
      const queuedNow = saved.queued?.kind === 'explain';
      const marked = !queuedNow && saved.thread && saved.since !== null && saved.since !== undefined;
      // self-checked offline, then sent to the tutor (queued): the conversation stays open until the tutor passes it
      const selfOpen = Boolean(saved.queued?.kind === 'explain' || (saved.compared && saved.thread && !saved.tutorPassed));
      const passed = saved.status === 'passed' && !selfOpen;
      let tutorPassed = passed;

      thread = tutorThread({
        bridge,
        kind: 'explain',
        context: () => ({ course: I.course, lecture: I.lecture, beat: I.beat, title: beat.title ?? '', prompt: beat.prompt ?? '', explanation: area.value, source: I.source }),
        // a passed checkpoint only shows its stored conversation; an open one resumes watching its thread
        saved: passed || queuedNow ? { log: saved.log } : marked ? { thread: saved.thread, since: saved.since, turns: saved.turns ?? [], log: saved.log } : null,
        lead: marked || passed ? saved.text || null : null,
        placeholder: 'Answer the tutor…',
        background: Boolean(bg),
        onSave: (patch) => {
          // also after destroy(): a send that lands after leaving still records where it went, so it never resends
          const cur = ctx.store.get(cpKey) ?? {};
          put({ ...patch, ...(cur.status !== 'passed' && patch.thread ? { status: 'talking' } : {}) });
          // a queued explanation is out once the chat has it: never sent again
          if (sending?.started && patch.thread && ctx.store.get(cpKey)?.queued) {
            put({ queued: null });
            emitQueue({ type: 'sent', key: cpKey, source: me });
          }
        },
        onView,
      });
      card.body.append(label, area, dictate, mic?.strip, thread.node, passBox);
      stopMic = () => mic?.destroy();
      card.actions.append(...[startBtn, laterButton()].filter(Boolean));
      card.actions.before(queueSlot);

      /** Writing (no conversation yet) or talking (the explanation became the first message of the thread). */
      const writing = (on) => {
        label.hidden = !on;
        area.hidden = !on;
        startBtn.hidden = !on;
        if (dictate) dictate.hidden = !on;
        if (!on) mic?.cancel();
      };

      function onView(v) {
        if (!live()) return;
        if (v.passed && !tutorPassed) {
          tutorPassed = true;
          put({ status: 'passed', tutorPassed: true });
          pass(true);
        }
        if (sending?.started && queueOutcome(v)) return;
        if (tutorPassed) return;
        // no network: the explanation can wait for it
        if (queueOn && networkFailure(v) && !offer && !sending) {
          offer = true;
          noteOffline();
          paintQueue();
        } else if (offer && v.status !== 'error') {
          offer = false;
          paintQueue();
        }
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
        if (live && !bg && !passBox.hidden) requestAnimationFrame(() => passBox.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' }));
      }

      /** Sends the first message: the explanation as it is in the box. */
      function begin() {
        writing(false);
        thread.setLead(area.value);
        thread.start({ spoken });
        card.setStatus('Talking', 'info');
      }

      function start() {
        const text = area.value.trim();
        if (!text) {
          card.feedback.show('info', 'Write a few sentences first: putting it in your own words is the point.', { animate: false });
          area.focus();
          return;
        }
        // asked with the tutor there: a queued copy gives way to this one
        if (saved.queued) {
          put({ queued: null });
          emitQueue({ type: 'cancel', key: cpKey, source: me });
        }
        offer = false;
        draft({ text: area.value, later: false });
        card.feedback.clear();
        paintQueue();
        begin();
      }

      /** Sends the queued explanation (claimed first, so no other page sends it too) as if 'Explain it' was pressed. */
      async function sendQueued() {
        const q = saved.queued;
        if (q?.kind !== 'explain' || sending) return report({ skipped: true });
        const token = newToken();
        if (!claim(ctx.store, cpKey, token, me)) {
          saved = ctx.store.get(cpKey) ?? {};
          paintQueue();
          return report({ skipped: true });
        }
        sending = { token };
        saved = ctx.store.get(cpKey) ?? {};
        paintQueue();
        const mine = await confirmClaim(ctx.store, cpKey, token);
        saved = ctx.store.get(cpKey) ?? {};
        const text = String(saved.text ?? '').trim();
        if (!mine || !live() || !text) {
          if (mine) {
            // nothing to explain (the text was cleared on another device): nothing to send
            put(text ? releasePatch(saved.queued) : { queued: null });
            emitQueue({ type: text ? 'released' : 'cancel', key: cpKey, source: me });
          }
          sending = null;
          if (live()) paintQueue();
          return report({ skipped: true });
        }
        area.value = saved.text;
        sending.started = true; // from here the request may be on its way: the claim is kept until it lapses
        card.feedback.clear();
        begin();
        paintQueue();
      }
      kick = () => {
        if (saved.queued?.kind === 'explain' && !sending && live() && (bg || canSend(bridge))) sendQueued();
      };

      if (passed) {
        writing(false);
        pass(false);
        return;
      }
      if (selfOpen && saved.status === 'passed') {
        // passed by the self-check already: the lecture may go on while the tutor's conversation runs
        card.setStatus('Self-checked', 'ok');
        finish(false);
        if (later) later.hidden = true;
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

    paintQueue();
    // a check that came back while the learner was away: seen now
    if (!bg && saved.returned) {
      put({ returned: null });
      emitQueue({ type: 'seen', key: cpKey, source: me });
    }
    if (saved.queued?.kind === 'explain' && bridge && !sending && (bg || canSend(bridge))) setTimeout(() => kick(), 0);
    else if (bg && !sending) report({ skipped: true });

    return {
      card,
      kick: () => kick(),
      destroy() {
        alive = false;
        thread?.destroy();
        stopMic?.();
        card.destroy();
      },
    };
  }

  mount();
  // back online with the card on screen (the runner leaves cards on screen alone): it sends its own
  const onOnline = () => setTimeout(() => view?.kick(), 400);
  if (unhold) addEventListener('online', onOnline);

  return {
    node,
    ready: ready.promise,
    destroy() {
      destroyed = true;
      offQueue();
      unhold?.();
      removeEventListener('online', onOnline);
      view?.destroy();
      // left mid-claim (before anything went out): another page or the runner may send it
      if (sending && !sending.started && ctx.store.get(cpKey)?.queued?.claim?.by === sending.token) {
        put(releasePatch(ctx.store.get(cpKey).queued));
        emitQueue({ type: 'released', key: cpKey, source: me });
      }
      report({ skipped: true });
    },
  };
}
