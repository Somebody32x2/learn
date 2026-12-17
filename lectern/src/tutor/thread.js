/**
 * An inline conversation with the tutor, inside the lecture (private mode only: it needs the tutor bridge).
 * Used by the explain-back checkpoint, the workout's grading and help, and the player's "Ask about this slide".
 *
 *   const t = tutorThread({ bridge, kind, context, saved, lead, badge, placeholder, paper, onView, onSave });
 *   t.node                      the thread: messages, a status line (Stop), errors (Try again), a reply box
 *   t.start({ spoken, images })  sends the first message (bridge.conversation(…).start()); spoken: it was dictated;
 *                               images: prepared images to go with it (attach.js)
 *   t.view                      the latest view from the bridge (null before the first)
 *   t.send(text)                a follow-up as if typed in the reply box (the tablet's desk asks through this); false
 *                               when it is not the learner's turn
 *   t.setReplyOpen(on)          shows / hides the reply box (hidden after a pass, for instance)
 *   t.focus()                   focuses the reply box
 *   t.destroy()                 stops listening (a send in flight still reports its mark through onSave)
 *
 * kind / context: as bridge.conversation (context may be a function, read when the message is sent).
 * saved: { thread, since, turns, log } from onSave: shows `log` at once and resumes watching (no resend); without
 *   a mark nothing is sent until start().
 * lead: Markdown shown as the learner's first message (their explanation, their question), or null. The images
 *   sent with the first message show under it (a row of their own when there is no lead).
 * badge(view, message, index) → { label, tone } | null: a chip on a tutor reply (index: its place among the tutor's
 *   replies); the workout shows each reply's verdict.
 * onView(view): every update. onSave({ thread, since, turns, log }): where the conversation is, and its finished
 *   messages (log: [{ role, text, error, verdict? }], capped), to restore it after a reload.
 * paper: the card's own paper (the workout's), { pending() → it changed since last sent, take(max) → Promise<images> }:
 *   a reply goes out with the paper's pages first whenever it changed (the reply says so, and may then be empty).
 * aside() → text: a line added to the next reply (the practice view: "I've answered it now"), '' for none.
 * background: the thread is off-screen (a queued check sent by tutor/queue.js's runner): nothing is scrolled into
 *   view, focused, announced or read aloud.
 *
 * Images (when the bridge has `images`, src/tutor/attach.js): an attach button in the reply box, and pasting or
 * dropping an image on it; the thumbnails wait above the box and go out with the next reply (which may then be
 * empty). 'Draw' (when the card has no paper of its own) opens a sketch pad above the box whose drawing joins
 * them. A learner message shows the thumbnails of its images.
 *
 * Links: tutor replies may link a slide or lecture (`lecture:<course>/<lecture>/<beat>[/<step>]`, src/tutor/links.js);
 * they open it (in place when it is this course's), web links open in a new tab.
 *
 * Streaming replies render through md() at most every 50 ms, with an unfinished $…$ held back so half-typed
 * math never flashes. On a page without KaTeX (another site's practice view) the vendored one is loaded at the
 * first math and the replies are painted again. Finished replies are announced (polite live region); the status
 * line is role=status.
 * Enter sends, Shift+Enter is a new line, Escape in the reply box stops a running reply and the reading.
 *
 * Voice (when the bridge has `voice`, src/tutor/voice.js): a mic beside the reply box (dictated text lands in the
 * box and goes out marked as spoken; with 'Read replies aloud' on it is sent at once, a spoken conversation), the
 * 'Read replies aloud' toggle (in the reply box and the status line), and a play button on each finished reply.
 * With the toggle on, a reply that arrives while the thread is open is read aloud as it streams.
 */
import { el, svg, reducedMotion, nextId } from '../core/dom.js';
import { md } from '../core/md.js';
import { loadKatex } from '../core/mobject.js';
import { micButton, speakToggle, sayButton, insertText } from './voice.js';
import { imageAttach } from './attach.js';
import { tutorLink } from './links.js';

const LOG_MAX = 16;
const TEXT_MAX = 6000;
const STATUS = {
  sending: 'Sending…',
  waiting: 'The tutor is thinking…',
  writing: '',
  busy: '',
};

const ICONS = {
  send: 'M12 19V5M6 11l6-6 6 6',
  stop: 'M7.5 7.5h9v9h-9z',
  retry: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v3.5H8',
  info: 'M12 8v.5M12 11v5',
  figure: 'M4 6.5h16v11H4zM8 14l3-3 2.5 2.5L16 11l2 2',
  close: 'M7 7l10 10M17 7L7 17',
};
/** The thread's icons (send, stop, retry, info, figure, close) as `.ix-icon` SVGs, for the player's Ask box too. */
export const tutorIcon = (name) => svg('svg', { class: 'ix-icon', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, svg('path', { d: ICONS[name] }));
const ico = tutorIcon;
const btn = (label, variant, iconName, onclick, extra = {}) =>
  el('button', { ...extra, type: 'button', class: ['ix-btn', `ix-btn-${variant}`, extra.class], onclick }, iconName ? ico(iconName) : null, el('span', { text: label }));

/** The text with an unfinished trailing $…$ / $$…$$ cut off (it is still being written). */
export function streamSafe(text) {
  let s = String(text ?? '');
  const doubles = s.match(/(?<!\\)\$\$/g)?.length ?? 0;
  if (doubles % 2) s = s.slice(0, s.lastIndexOf('$$'));
  const singles = s.replace(/(?<!\\)\$\$[\s\S]*?\$\$/g, '').match(/(?<!\\)\$/g)?.length ?? 0;
  if (singles % 2) s = s.slice(0, s.lastIndexOf('$'));
  return s;
}

/** Text md() would set as math. */
const MATH = /\$|\\\(|\\\[/;
const plain = (text) => String(text ?? '').replace(/\$\$?([^$]*)\$\$?/g, '$1').replace(/[*_`#>]/g, '').replace(/\s+/g, ' ').trim();

export function tutorThread({ bridge, kind, context, saved = null, lead = null, badge = null, placeholder = 'Reply to the tutor…', paper = null, aside = null, background = false, onView, onSave }) {
  const log = el('ol', { class: 'tt-log', 'aria-label': 'Conversation with the tutor' });
  const announcer = el('div', { class: 'ix-sr', 'aria-live': 'polite' });
  const statusText = el('span', { class: 'tt-status-text' });
  const voice = bridge.voice ?? null;
  const vid = nextId('tt-v'); // this thread's prefix for what it reads aloud
  const halt = () => voice && voice.reading?.startsWith(`${vid}:`) && voice.stop();
  const stopBtn = btn('Stop', 'quiet', 'stop', () => {
    conv?.stop();
    halt();
  }, { class: 'tt-stop' });
  const speakInStatus = voice ? speakToggle(voice) : null;
  const status = el('div', { class: 'tt-status', role: 'status', hidden: true }, el('span', { class: 'ix-spinner', 'aria-hidden': 'true' }), statusText, speakInStatus?.node, stopBtn);
  const errorText = el('span', { class: 'tt-error-text' });
  const retryBtn = btn('Try again', 'ghost', 'retry', () => {
    // starting over: the old conversation's cached messages give way to the new one
    if (view?.retry === 'start') cached = [];
    conv?.retry();
  });
  const errorRow = el('div', { class: 'tt-error', hidden: true }, ico('info'), errorText, el('span', { class: 'tt-error-actions' }, retryBtn));
  const inputId = nextId('tt-in');
  const input = el('textarea', { class: 'ix-in tt-input', id: inputId, rows: 1, placeholder, enterkeyhint: 'send', autocomplete: 'off' });
  const sendBtn = btn('', 'primary', 'send', () => submit(), { class: 'tt-send', 'aria-label': 'Send to the tutor', title: 'Send (Enter)' });
  const mic = voice ? micButton(voice, { onText: (text) => dictated(text) }) : null;
  const speakInForm = voice ? speakToggle(voice) : null;
  const attach = imageAttach(bridge, { draw: !paper });
  const form = el('form', { class: 'tt-reply', hidden: true }, attach?.tray, el('label', { class: 'ix-sr', for: inputId, text: placeholder.replace(/…$/, '') }), input, attach?.button, attach?.drawButton, mic?.node, speakInForm?.node, sendBtn);
  attach?.listen(form);
  const node = el('div', { class: 'tt', hidden: true }, log, status, errorRow, form, mic?.strip, announcer);

  const rows = new Map(); // id → { li, head, body, text, done, chip, extra, say, speech, pics }
  let conv = null;
  let view = null;
  let replyOpen = true;
  let timer = 0;
  let dirty = new Set();
  let destroyed = false;
  let lastStatus = '';
  let cached = Array.isArray(saved?.log) ? saved.log : [];
  /** The reply box holds dictated text (until it is cleared): it goes out marked as spoken. */
  let spoken = false;
  /** A reply waits on its images being prepared: Enter again does not send it twice. */
  let submitting = false;
  /** Tutor replies that were there when the thread opened: never read aloud by themselves. */
  let heard = null;

  // ---- rendering ----

  function row(key, role, live) {
    let r = rows.get(key);
    if (r) return r;
    const body = el('div', { class: 'tt-text ix-md' });
    const who = el('span', { class: 'tt-who', text: role === 'tutor' ? 'Tutor' : 'You' });
    r = { li: null, head: who, body, text: null, done: true, role, chip: null, extra: null, say: null, speech: '', pics: null };
    if (voice && role === 'tutor') {
      const rr = r;
      r.say = sayButton(voice, `${vid}:${key}`, () => (rr.done ? rr.speech : ''));
      r.head = el('div', { class: 'tt-head' }, who, r.say.node);
    }
    r.li = el('li', { class: ['tt-msg', `is-${role}`] }, r.head, body);
    rows.set(key, r);
    if (live && !reducedMotion()) r.li.classList.add('tt-in');
    return r;
  }

  function paintRow(r, msg, live) {
    r.li.classList.toggle('is-writing', !msg.done);
    r.li.classList.toggle('is-error', !!msg.error && !msg.text);
    const text = msg.text || (msg.error ? `*${msg.error}*` : '');
    if (r.text !== text || r.done !== msg.done) {
      r.text = text;
      r.done = msg.done;
      r.speech = msg.text ?? '';
      r.body.innerHTML = md(msg.done ? text : streamSafe(text), { link: tutorLink });
      if (!globalThis.katex && MATH.test(text)) needKatex();
      if (live && !background && msg.done && msg.role === 'tutor' && msg.text) announcer.textContent = `Tutor: ${plain(msg.text).slice(0, 600)}`;
      r.say?.sync();
    }
    const picsKey = (msg.images ?? []).join('|');
    if ((r.pics?.dataset.key ?? '') !== picsKey) {
      r.pics?.remove();
      r.pics = picsKey ? el('div', { class: 'tt-images', dataset: { key: picsKey } }, msg.images.map((src) => (src ? el('img', { src, alt: 'Image sent to the tutor' }) : el('span', { class: 'tt-image-blank', text: 'Image' })))) : null;
      if (r.pics) r.body.after(r.pics);
    }
    const chipSpec = msg.badge ?? null;
    const chipKey = chipSpec ? `${chipSpec.label}|${chipSpec.tone}` : '';
    if ((r.chip?.dataset.key ?? '') !== chipKey) {
      r.chip?.remove();
      r.chip = chipSpec ? el('span', { class: `ix-verdict is-${chipSpec.tone}`, text: chipSpec.label, dataset: { key: chipKey } }) : null;
      if (r.chip) r.head.after(r.chip);
    }
    const effects = (msg.effects ?? []).includes('figure');
    if (effects && !r.extra) {
      r.extra = el('div', { class: 'tt-effect' }, ico('figure'), el('span', { text: 'The tutor drew a figure under the lecture.' }), btn('Show it', 'quiet', null, () => bridge.reveal?.()));
      r.li.append(r.extra);
    }
  }

  /** A page without KaTeX (another site's practice view): load it, then paint the replies again with their math. */
  let katexAsked = false;
  function needKatex() {
    if (katexAsked) return;
    katexAsked = true;
    loadKatex().then((ok) => {
      if (!ok || destroyed) return;
      for (const [key, r] of rows) {
        r.text = null;
        dirty.add(key);
      }
      render(false);
    });
  }

  function messagesFor(v) {
    const out = [];
    const leadImages = v?.images ?? [];
    if (lead || leadImages.length) out.push({ key: 'lead', role: 'learner', text: lead ?? '', images: leadImages, done: true });
    const live = v?.messages?.length ? v.messages : null;
    const source = live ?? cached;
    source.forEach((m, i) => {
      const key = live ? `m${m.id}` : `c${i}`;
      out.push({ ...m, key, done: m.done !== false });
    });
    if (badge) {
      let index = 0;
      for (const m of out) if (m.role === 'tutor') m.badge = badge(v, m, index++);
    }
    return out;
  }

  function render(live = true) {
    timer = 0;
    if (destroyed) return;
    const msgs = messagesFor(view);
    const keep = new Set(msgs.map((m) => m.key));
    for (const [key, r] of rows) {
      if (!keep.has(key)) {
        r.li.remove();
        r.say?.destroy();
        rows.delete(key);
      }
    }
    let added = false;
    msgs.forEach((m, i) => {
      const fresh = !rows.has(m.key);
      const r = row(m.key, m.role, live);
      if (fresh) added = true;
      if (fresh || dirty.has(m.key) || !m.done || r.done !== m.done) paintRow(r, m, live);
      // document order follows the messages (cached rows give way to live ones); a row in place is never moved,
      // which would restart its entrance
      if (log.children[i] !== r.li) log.insertBefore(r.li, log.children[i] ?? null);
    });
    dirty.clear();
    paintStatus(live);
    node.hidden = msgs.length === 0 && (!view || view.status === 'idle');
    if (added && live) keepInView(log.lastElementChild);
    readAloud();
  }

  /**
   * With 'Read replies aloud' on, the newest reply is read as it streams. Replies there on opening, or that came
   * while it was off, are not (like the chat: turning it on reads from the next reply).
   */
  function readAloud() {
    const messages = view?.messages;
    if (!voice || background || !messages?.length) return;
    if (!heard) heard = new Set(messages.filter((m) => m.role === 'tutor' && m.done).map((m) => m.id));
    const m = messages.at(-1);
    if (m.role !== 'tutor' || heard.has(m.id)) return;
    if (!voice.auto) {
      heard.add(m.id);
      return;
    }
    voice.follow(`${vid}:m${m.id}`, m.text, m.done);
    if (m.done) heard.add(m.id);
  }

  /** Dictated text lands in the reply box; in a spoken conversation (replies read aloud) it goes out at once. */
  function dictated(text) {
    insertText(input, text);
    spoken = true;
    if (voice.auto && !input.disabled) submit();
    else if (!input.disabled) input.focus({ preventScroll: true });
  }

  function schedule() {
    // a short timer rather than a frame: the server batches stream updates (~150 ms), and a thread in a tab
    // without frames (hidden, headless) still keeps up
    if (!timer) timer = setTimeout(() => render(true), 50);
  }

  function paintStatus(live) {
    const s = view?.status ?? (cached.length ? 'ready' : 'idle');
    const pending = s === 'sending' || s === 'waiting' || s === 'busy';
    const label = s === 'busy' ? view.error : view?.activity || STATUS[s] || '';
    status.hidden = !(pending || s === 'writing');
    status.classList.toggle('is-quiet', s === 'writing');
    statusText.textContent = s === 'writing' ? 'The tutor is writing…' : label;
    stopBtn.hidden = !(s === 'waiting' || s === 'writing' || s === 'busy') || (s === 'waiting' && !view?.thread);
    setText(stopBtn, s === 'busy' ? 'Cancel' : 'Stop');
    const err = s === 'error' ? view?.error ?? '' : '';
    errorRow.hidden = !err;
    errorText.textContent = err;
    retryBtn.hidden = !view?.retry;
    const canReply = !!conv && replyOpen && (s === 'ready' || (s === 'error' && view?.retry === 'reply'));
    const wasHidden = form.hidden;
    form.hidden = !(replyOpen && (canReply || pending || s === 'writing') && (view?.thread || cached.length));
    input.disabled = !canReply;
    sendBtn.disabled = !canReply;
    form.classList.toggle('is-waiting', !canReply);
    if (live && !background && s !== lastStatus) {
      if (s === 'error' && err) announcer.textContent = err;
      // the learner's turn: back to the reply box, when they were typing in it a moment ago
      // (not on touch screens, where focusing would pop the keyboard over the reply)
      if (s === 'ready' && document.activeElement === document.body && !wasHidden && matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
    }
    lastStatus = s;
  }

  /** Brings a fresh message into view; its scroll-margin (CSS) keeps it clear of the control bar and the gate. */
  function keepInView(target) {
    if (target?.isConnected && !background) target.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }

  // ---- persistence ----

  function save(v) {
    if (!v?.thread) return;
    const done = v.messages.filter((m) => m.done !== false);
    const out = { thread: v.thread, since: v.since, turns: v.turns };
    if (v.messages.length) {
      out.log = done.slice(-LOG_MAX).map((m) => ({ role: m.role, text: String(m.text ?? '').slice(0, TEXT_MAX), error: m.error || '', ...(m.verdict !== undefined ? { verdict: m.verdict } : {}) }));
    }
    onSave?.(out);
  }

  // ---- the conversation ----

  function connect(resume) {
    conv?.close();
    conv = bridge.conversation({
      kind,
      context,
      saved: resume,
      onMark: (mark) => onSave?.(mark),
      onUpdate: (v) => {
        view = v;
        // the first message's images (v.images) show under the lead
        dirty.add('lead');
        if (v.messages.length) {
          for (const m of v.messages) dirty.add(`m${m.id}`);
          if (v.status === 'ready' || v.status === 'error') save(v);
        }
        if (v.messages.length) cached = [];
        onView?.(v);
        schedule();
      },
    });
  }

  async function submit() {
    const text = input.value.trim();
    if ((!text && !attach?.count && !paper?.pending()) || input.disabled || submitting) return;
    const wasSpoken = spoken && !!text;
    spoken = false;
    input.value = '';
    autosize();
    await reply(text, wasSpoken);
  }

  async function reply(text, wasSpoken = false) {
    const fresh = !!paper?.pending();
    // a new message: the reading of the last reply gives way
    halt();
    voice?.unlock();
    submitting = true;
    try {
      const max = bridge.images?.max ?? 6;
      const drawn = fresh ? await paper.take(max) : [];
      const images = [...drawn, ...(attach ? await attach.take() : [])].slice(0, max);
      if (!text && !images.length) return;
      const note = drawn.length ? `(My work on paper as it is now: ${drawn.length === 1 ? 'the first image' : `the first ${drawn.length} images`}.)` : '';
      conv?.reply([text, note, aside?.() ?? ''].filter(Boolean).join('\n\n'), { spoken: wasSpoken, images });
    } finally {
      submitting = false;
    }
  }

  function autosize() {
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight + 2, 168)}px`;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    submit();
  });
  input.addEventListener('input', () => {
    autosize();
    // cleared: whatever is typed next is the learner's own text, not recognized speech
    if (!input.value.trim()) spoken = false;
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      submit();
    } else if (e.key === 'Escape' && (view?.status === 'waiting' || view?.status === 'writing' || voice?.reading?.startsWith(`${vid}:`))) {
      e.preventDefault();
      e.stopPropagation();
      if (view?.status === 'waiting' || view?.status === 'writing') conv?.stop();
      halt();
    }
  });

  const mark = saved?.thread && saved.since !== null && saved.since !== undefined ? saved : null;
  if (mark) connect({ thread: mark.thread, since: mark.since, turns: mark.turns ?? [] });
  render(false);

  return {
    node,
    get view() {
      return view;
    },
    start({ spoken: dictatedStart = false, images = [] } = {}) {
      cached = [];
      // a new conversation: its replies are read aloud (when on) from the first
      heard = new Set();
      if (!conv) connect(null);
      voice?.unlock();
      return conv.start({ spoken: dictatedStart, images });
    },
    setLead(text) {
      lead = text;
      dirty.add('lead');
      schedule();
    },
    send(text) {
      if (input.disabled || submitting || !String(text ?? '').trim()) return false;
      reply(String(text).trim());
      return true;
    },
    setReplyOpen(on) {
      replyOpen = on;
      paintStatus(false);
    },
    focus() {
      if (!form.hidden && !input.disabled) input.focus();
    },
    destroy() {
      destroyed = true;
      clearTimeout(timer);
      conv?.close();
      halt();
      mic?.destroy();
      attach?.destroy();
      speakInStatus?.destroy();
      speakInForm?.destroy();
      for (const r of rows.values()) r.say?.destroy();
    },
  };
}

function setText(button, text) {
  const span = button.querySelector('span');
  if (span) span.textContent = text;
}
