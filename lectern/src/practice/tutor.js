/**
 * Paper and the tutor under every practice question (practice/cards.js). Every question gets Work on paper: its own
 * pages (paper.js; a generated question's pages belong to that instance, keyed by its seed), with the question, its
 * figure and its options printed at the top (material.js). In private mode the question on screen (`desk`, default
 * true) is put on the tablet's desk as soon as it is shown, its paper and material with it, Work on paper or not. In private
 * mode (the tutor bridge) it also gets:
 *   Check my working   the full check: the tutor grades the handwritten pages and the answer against the key
 *                      (prompts.js practiceGradeMessage: where the reasoning goes wrong, a VERDICT on every reply),
 *                      then takes follow-ups; the newest verdict is shown on each reply and handed to the card
 *                      (onVerdict). An optional note goes with it.
 *   Ask a question     the learner's own question (practiceChatMessage): the tutor answers just that (a next step,
 *                      a hint, whether a line is right), short, and keeps the key to itself until they have answered
 * Both open a composer first and send nothing until the learner sends it: the box (Ask also offers quick prompts),
 * the paper's pages and the question shown as attachments, each of which can be taken off (and put back), more
 * images (attach.js). Sent, it becomes a thread of the tutor's lecture-card chat (bridge.conversation kinds
 * 'practice' / 'practice-chat'), one per question at a time; Ask again goes to its reply box (follow-ups stay in the
 * thread; the close button ends it). Kept under `pt:<item id>` { chat: { kind, lead, withQuestion, answered, thread,
 * since, turns, log }, verdict, verdictFor } in the synced attempts area, so a reload or another device resumes it.
 *
 *   practiceTools({ item, bank, store, bridge, mode, desk, deskAnswer, titleHtml, promptNode, figureNode,
 *     shownChoices, choiceHtml, answer, onVerdict })
 *     → { node, actions: [buttons], deskChanged(), destroy() }
 *   deskAnswer: the card's answers from the desk (practice/cards.js): { ask() → { slots, exam, paper }, reply() →
 *     its state, submit({ slot, value, show } | { draft: slot, value }) }. The desk (desk/) then shows the slots in
 *     its header with a Submit each, plus Check my working and Ask a question with their composer (submits
 *     { action: 'check' | 'ask', value: the note or question, paper, question: false when taken off }; the laptop
 *     opens the paper if it isn't and sends its pages; an ask while the Ask thread is open is a follow-up in it);
 *     what is typed there comes as a draft (put in the input, not checked); the card's state and the tutor's reply
 *     (deskReply: { kind, status, verdict, label, text, asked }) go back after every change (deskChanged). The
 *     desk's Next is the view's (interlude/desk-next.js).
 *   mode 'exam' hides the tutor (paper only); answer() → { answered, right, text } as the card has it now.
 *   tutorContext(…) → the context prompts.js gets (pure apart from text extraction; exported for tests)
 */
import { el, nextId } from '../core/dom.js';
import { button, setLabel } from '../interlude/common.js';
import { tutorThread, tutorIcon } from '../tutor/thread.js';
import { imageAttach } from '../tutor/attach.js';
import { micButton, insertText } from '../tutor/voice.js';
import { materialHtml, portableHtml } from '../interlude/material.js';

const PAPER = () => import('../interlude/paper.js');
const VERDICT = {
  correct: { label: 'Correct', tone: 'ok' },
  partial: { label: 'Partly there', tone: 'warn' },
  incorrect: { label: 'Not yet', tone: 'bad' },
};
const FORM = { choice: 'multiple-choice question', answer: 'short-answer question', written: 'written problem' };
/** The two tutor tools: the button, the composer, the thread. Desk/ has the same labels and quick prompts. */
export const QUICK_PROMPTS = ['What\u2019s the next step?', 'Is this line right?', 'Hint, not the answer'];
const TOOLS = {
  practice: {
    button: 'Check my working', icon: 'spark', title: 'The full check: the tutor grades your paper and answer against the key',
    head: 'Check my working', lede: 'The full check: the tutor reads your paper and your answer against the key, step by step, and gives a verdict.',
    placeholder: 'A note for the tutor (optional)\u2026', thread: 'The tutor on your working', lead: 'Check my working on this one.',
    reply: 'Ask about this feedback, or fix your working\u2026',
  },
  'practice-chat': {
    button: 'Ask a question', icon: 'chat', title: 'Ask the tutor one thing; it answers just that, without giving the answer away',
    head: 'Ask the tutor', lede: 'Ask one thing: the next step, a line you doubt, a hint. The tutor answers just that, and keeps the answer to itself until you have answered.',
    placeholder: 'Your question\u2026', thread: 'Your question', lead: null,
    reply: 'Ask a follow-up\u2026',
  },
};

/** Bank text (Markdown or HTML) as plain text for the tutor; Markdown stays as written (the tutor reads $…$). */
export function plain(bank, text) {
  if (text === null || text === undefined) return '';
  if (bank.format !== 'html') return Array.isArray(text) ? text.join('\n\n') : String(text);
  const html = (Array.isArray(text) ? text.join('\n') : String(text)).replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|tr|h\d|div|pre)>/gi, '\n').replace(/<li>/gi, '- ');
  if (typeof document === 'undefined') return html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
  const box = document.createElement('div');
  box.innerHTML = html;
  return box.textContent.replace(/\n{3,}/g, '\n\n').trim();
}

const LETTERS = 'ABCDEFGHIJ';

export function tutorContext({ item, bank, shownChoices = item.choices ?? [], answer = { answered: false } }) {
  const topic = bank.topicById.get(item.topic);
  const want = new Set([item.answer].flat());
  const parts = (item.parts ?? []).map((p) => `${p.label ? `${p.label} ` : ''}${plain(bank, p.prompt)}`);
  return {
    course: { title: bank.courseTitle ?? bank.subtitle ?? bank.title },
    title: plain(bank, item.title) || FORM[item.kind],
    topic: topic ? plain(bank, topic.title) : '',
    form: FORM[item.kind],
    prompt: [plain(bank, item.prompt), ...parts].filter(Boolean).join('\n\n'),
    choices: item.kind === 'choice' ? shownChoices.map((c, i) => ({ letter: LETTERS[i], label: plain(bank, c.label), why: plain(bank, c.why), correct: want.has(c.id) })) : [],
    multi: Boolean(item.multi),
    answered: answer.answered,
    right: answer.right,
    answer: answer.text ?? '',
    reference: {
      answer: item.kind === 'answer' ? plain(bank, item.key) : '',
      solution: [...(item.solution ?? []).map((s) => plain(bank, s)), ...(item.parts ?? []).filter((p) => p.solution).map((p) => `${p.label ?? ''} ${plain(bank, p.solution)}`.trim())],
      rubric: (item.rubric ?? []).map((r) => plain(bank, r)),
    },
    source: item.source ?? bank.source ?? '',
    generated: Boolean(item.generated),
  };
}

export function practiceTools({ item, bank, store, bridge = null, mode = 'practice', desk = true, deskAnswer = null, titleHtml = '', promptNode, figureNode = null, shownChoices = item.choices ?? [], choiceHtml = [], answer = () => ({ answered: false }), onVerdict = null }) {
  const key = `pt:${item.id}`;
  const saved = () => store.get(key) ?? {};
  const paperBox = el('div', { class: 'pv-paper pv-pad' });
  const tutorSlot = el('div', { class: 'ix-tutor-slot pv-pad', hidden: true });
  let slot = null;
  let gone = false;
  let chat = null; // { kind, thread }
  let gen = 0;
  let paperSent = -1;
  let paperCount = 0;
  const builtAt = performance.now();

  const material = () => materialHtml({
    title: titleHtml,
    prompt: promptNode ?? '',
    figure: figureNode,
    choices: item.kind === 'choice' ? shownChoices.map((c, i) => ({ letter: LETTERS[i], html: choiceHtml[i] ?? plain(bank, c.label) })) : [],
    note: item.generated ? 'A generated question: this paper belongs to this instance.' : '',
  });

  async function openPaper(auto = false) {
    paperToggle.disabled = true;
    try {
      const { paperSlot } = await PAPER();
      if (gone) return;
      slot = paperSlot({ key: bank.paperKey(item), label, prompt: portableHtml(promptNode), material: material(), auto: true });
      paperBox.append(slot.box);
      paperToggle.replaceWith(slot.toggle);
      if (!auto) slot.toggle.focus({ preventScroll: true });
      composer?.paperOpened();
    } catch (err) {
      console.error(err);
      paperBox.append(el('p', { class: 'pv-note', text: 'The paper did not load here. Work on real paper instead.' }));
      paperToggle.remove();
    }
  }
  const paperToggle = button('Work on paper', { variant: 'quiet', icon: 'pen', class: 'pv-paper-btn', onclick: () => openPaper(false) });
  // the question on screen is the one on the tablet's desk (private mode), printed on its paper, before any stroke
  const label = `Paper for ${plain(bank, item.title) || FORM[item.kind]}`;
  let deskLink = null;
  let deskTimer = 0;
  let tutorStatus = '';
  if (desk) {
    PAPER().then(({ putOnDesk }) => requestAnimationFrame(() => requestAnimationFrame(async () => {
      if (gone) return;
      const answers = deskAnswer && {
        ask: { ...deskAnswer.ask(), check: Boolean(tutorOn) },
        reply: deskReply(),
        onSubmit: fromDesk,
      };
      const link = await putOnDesk({ key: bank.paperKey(item), label, prompt: portableHtml(promptNode), material: material(), ...answers, live: () => !gone });
      if (gone) link?.close();
      else deskLink = link;
    }))).catch(() => {});
  }

  /** The card's state for the desk, with the tutor's newest reply (and, for Ask, what was asked last). */
  function deskReply() {
    const r = deskAnswer?.reply() ?? {};
    const v = chat?.thread.view ?? null;
    if (!v) return { ...r, tutor: null };
    const last = v.messages?.filter((m) => m.role === 'tutor' && m.text).at(-1);
    // a follow-up's own words, without the notes the thread adds to it ("(My work on paper as it is now…)")
    const words = (text) => String(text ?? '').split('\n\n').filter((p) => !/^\(.*\)$/s.test(p.trim())).join('\n\n').trim();
    const asked = words(v.messages?.filter((m) => m.role === 'learner' && words(m.text)).at(-1)?.text) || sent.text;
    const grading = chat.kind === 'practice';
    return { ...r, tutor: { kind: chat.kind, status: v.status, verdict: grading ? v.verdict ?? null : null, label: grading ? VERDICT[v.verdict]?.label ?? '' : '', text: last?.text ?? '', asked: grading ? '' : asked } };
  }
  function deskChanged() {
    if (!deskLink || deskTimer) return;
    deskTimer = setTimeout(() => {
      deskTimer = 0;
      if (!gone) deskLink?.update(deskReply());
    }, 120);
  }
  /** A submit from the desk: as if done here. */
  async function fromDesk(sub) {
    if (gone) return;
    if (sub.action === 'check' || sub.action === 'ask') {
      if (!tutorOn) return;
      const kind = sub.action === 'check' ? 'practice' : 'practice-chat';
      const text = String(sub.value ?? '').trim();
      // a question while the Ask thread is open: a follow-up in it (dropped while the tutor is still answering)
      if (kind === 'practice-chat' && chat?.kind === kind) {
        if (text) chat.thread.send(text);
        return;
      }
      // the pages written on the tablet go with it: the paper opens here if it isn't open
      if (sub.paper !== false) await padReady(true);
      if (gone) return;
      composer?.destroy();
      const images = sub.paper === false ? [] : await paperImages(bridge.images?.max ?? 6);
      if (sub.paper === false) paperSent = slot?.pad?.version ?? -1;
      if (!gone) begin(kind, { text, images, paper: images.length, withQuestion: sub.question !== false });
      return;
    }
    deskAnswer?.submit(sub);
    deskChanged();
  }
  // pages kept on the device (or the tutor) open by themselves, once the card (and its figure) is laid out
  PAPER().then(({ hasPaper }) => hasPaper(bank.paperKey(item))).then((has) => has && !gone && !slot && requestAnimationFrame(() => requestAnimationFrame(() => !gone && !slot && openPaper(true)))).catch(() => {});

  /** The paper's pad once its pages are shown; opened here first when `open` (or when it has ink). */
  async function padReady(open) {
    if (!slot) {
      const has = open || await PAPER().then(({ hasPaper }) => hasPaper(bank.paperKey(item))).catch(() => false);
      if (!has || gone) return null;
      await openPaper(true);
    }
    for (let i = 0; i < 40 && !slot?.pad && !gone; i++) await new Promise((r) => setTimeout(r, 50));
    await slot?.pad?.ready;
    return slot?.pad ?? null;
  }

  const paperImages = async (max) => {
    const pad = slot?.pad;
    if (!pad?.hasInk || !bridge?.images || max < 1) return [];
    const version = pad.version;
    // with the printed question under the ink, so the tutor sees what the marks point at (circled options, arrows)
    const { blobs } = await pad.images({ max, material: true });
    const ready = await Promise.allSettled(blobs.map((b) => bridge.images.prepare(b)));
    paperSent = version;
    return ready.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  };
  const paperFeed = {
    pending: () => !!(slot?.pad?.hasInk && bridge?.images) && slot.pad.version !== paperSent,
    take: (max) => paperImages(max),
  };

  const tutorOn = bridge && mode !== 'exam';
  const toolButton = (kind) => button(TOOLS[kind].button, { variant: 'ghost', icon: TOOLS[kind].icon, class: 'pv-tutor-btn', title: TOOLS[kind].title, onclick: () => tool(kind) });
  const checkBtn = tutorOn ? toolButton('practice') : null;
  const askBtn = tutorOn ? toolButton('practice-chat') : null;
  const setBusy = (on) => {
    if (!checkBtn) return;
    checkBtn.disabled = on;
    checkBtn.querySelector('.ix-spinner')?.remove();
    if (on) checkBtn.prepend(el('span', { class: 'ix-spinner', 'aria-hidden': 'true' }));
    setLabel(checkBtn, on ? 'Checking…' : TOOLS.practice.button);
  };

  /** What went with the thread's first message: the learner's question or note, and whether the question went too. */
  let sent = { text: '', withQuestion: true };
  /** Ask: the tutor has been told the learner answered (in the request or a follow-up), so it may use the key. */
  let told = false;
  const context = (kind) => () => ({
    ...tutorContext({ item, bank, shownChoices, answer: answer() }),
    paper: paperCount,
    withQuestion: sent.withQuestion,
    ...(kind === 'practice-chat' ? { question: sent.text } : { note: sent.text }),
  });
  /** Ask: a follow-up after the learner answered says so once (the request said they had not). */
  const aside = () => {
    if (chat?.kind !== 'practice-chat' || told) return '';
    const a = answer();
    if (!a.answered) return '';
    told = true;
    store.put(key, { chat: { ...(saved().chat ?? {}), answered: true } });
    return `(I've answered it now: ${a.text || 'on my paper'}${typeof a.right === 'boolean' ? `, marked ${a.right ? 'right' : 'not right'}` : ''}.)`;
  };

  function open(kind, stored = null) {
    chat?.thread.destroy();
    const mine = gen;
    const T = TOOLS[kind];
    const lead = stored ? stored.lead ?? T.lead : kind === 'practice' ? sent.text || T.lead : sent.text;
    const thread = tutorThread({
      bridge,
      kind,
      context: context(kind),
      saved: stored,
      lead,
      badge: kind === 'practice' ? (v, m) => VERDICT[m.verdict] ?? null : null,
      placeholder: T.reply,
      paper: paperFeed,
      aside,
      onSave: (patch) => mine === gen && store.put(key, { chat: { ...(saved().chat ?? {}), ...patch, kind } }),
      onView: (v) => !gone && chat?.thread === thread && view(kind, v),
    });
    chat = { kind, thread };
    showThread();
    return thread;
  }

  function showThread() {
    if (!chat) {
      tutorSlot.hidden = true;
      tutorSlot.replaceChildren();
      return;
    }
    const close = button('', { variant: 'icon', icon: 'cross', class: 'ix-tutor-close', 'aria-label': 'Close the conversation', onclick: () => closeChat() });
    tutorSlot.replaceChildren(el('div', { class: 'ix-tutor-head' }, el('span', { class: 'ix-label', text: TOOLS[chat.kind].thread }), close), chat.thread.node);
    tutorSlot.hidden = false;
  }

  function view(kind, v) {
    // the desk hears of the tutor at each change of status (not every streamed word): checking, the reply when done
    if (v.status !== tutorStatus) {
      tutorStatus = v.status;
      deskChanged();
    }
    if (kind !== 'practice') return;
    setBusy(['sending', 'waiting', 'writing', 'busy'].includes(v.status));
    if (!v.verdict || !VERDICT[v.verdict] || saved().verdictFor === v.verdictAt) return;
    store.put(key, { verdict: v.verdict, verdictFor: v.verdictAt });
    onVerdict?.(v.verdict, { live: performance.now() - builtAt > 600 });
  }

  function closeChat() {
    chat?.thread.destroy();
    chat = null;
    gen++;
    store.put(key, { chat: null });
    tutorSlot.hidden = true;
    tutorSlot.replaceChildren();
    setBusy(false);
    deskChanged();
  }

  /** Sends the thread's first message: what the composer (or the desk) gathered. Replaces any thread before it. */
  function begin(kind, { text = '', images = [], paper = 0, withQuestion = true, spoken = false }) {
    gen++;
    sent = { text, withQuestion };
    told = answer().answered;
    paperCount = paper;
    const lead = kind === 'practice' ? text || TOOLS.practice.lead : text;
    store.put(key, { chat: { kind, lead, withQuestion, answered: told }, ...(kind === 'practice' ? { verdict: null, verdictFor: null } : {}) });
    const thread = open(kind);
    requestAnimationFrame(() => tutorSlot.scrollIntoView({ block: 'nearest' }));
    thread.start({ images, spoken });
  }

  /** A tool's button: its composer, or (Ask with its thread open) the thread's reply box. */
  function tool(kind) {
    if (composer?.kind === kind) {
      composer.focus();
      return;
    }
    if (kind === 'practice-chat' && chat?.kind === kind) {
      composer?.destroy();
      showThread();
      tutorSlot.scrollIntoView({ block: 'nearest' });
      chat.thread.focus();
      return;
    }
    compose(kind);
  }

  // ---- the composer: nothing goes to the tutor until the learner sends it
  let composer = null;
  function compose(kind) {
    composer?.destroy();
    const T = TOOLS[kind];
    const max = bridge.images?.max ?? 6;
    const voice = bridge.voice ?? null;
    let dead = false;
    let sending = false;
    let spoken = false;
    let withQuestion = true;
    let pages = []; // the paper's pages, prepared: { data, mimeType, thumb }
    let pagesAt = -2; // the pad version they show
    let loading = false;
    let reload = 0;
    let unwatch = null;
    const off = new Set(); // pages taken off (their index)

    const inputId = nextId('pv-ask');
    const input = el('textarea', { class: 'ix-in tt-input', id: inputId, rows: 1, placeholder: T.placeholder, enterkeyhint: 'send', autocomplete: 'off' });
    const sendBtn = kind === 'practice'
      ? button(T.button, { variant: 'primary', icon: T.icon, class: 'pv-ask-send', onclick: () => go(input.value) })
      : el('button', { type: 'button', class: 'ix-btn ix-btn-primary tt-send', 'aria-label': 'Send to the tutor', title: 'Send (Enter)', onclick: () => go(input.value) }, tutorIcon('send'));
    const attach = imageAttach(bridge, { draw: false });
    const mic = voice ? micButton(voice, { onText: (text) => {
      insertText(input, text);
      spoken = true;
      input.focus({ preventScroll: true });
    } }) : null;
    const atts = el('ul', { class: 'tt-thumbs pv-atts', 'aria-label': 'Goes with your message' });
    const back = el('div', { class: 'pv-atts-back', hidden: true });
    const quick = kind === 'practice-chat'
      ? el('div', { class: 'pv-quick', role: 'group', 'aria-label': 'Quick questions' }, QUICK_PROMPTS.map((q) => button(q, { variant: 'quiet', class: 'pv-quick-btn', onclick: () => go(q) })))
      : null;
    const form = el('div', { class: 'tt-reply pv-ask-box' }, el('div', { class: 'tt-attach-tray pv-ask-tray' }, atts, back, attach?.tray), el('label', { class: 'ix-sr', for: inputId, text: T.placeholder.replace(/…$/, '') }), input, attach?.button, mic?.node, sendBtn);
    attach?.listen(form);
    const close = button('', { variant: 'icon', icon: 'cross', class: 'ix-tutor-close', 'aria-label': 'Cancel', onclick: () => cancel() });
    const node = el('div', { class: 'pv-ask' },
      el('div', { class: 'ix-tutor-head' }, el('span', { class: 'ix-label', text: T.head }), close),
      el('p', { class: 'pv-ask-lede', text: T.lede }),
      quick, form, mic?.strip);

    const removeBtn = (labelText, onclick) => el('button', { type: 'button', class: 'tt-thumb-remove', 'aria-label': labelText, title: 'Take it off', onclick }, tutorIcon('close'));
    function paint() {
      if (dead) return;
      const items = [];
      pages.forEach((p, i) => {
        if (off.has(i)) return;
        items.push(el('li', { class: 'tt-thumb' }, el('img', { src: p.thumb, alt: `Your paper, page ${i + 1}` }), removeBtn(`Take page ${i + 1} of your paper off`, () => {
          off.add(i);
          paint();
          input.focus({ preventScroll: true });
        })));
      });
      if (loading && !pages.length) items.push(el('li', { class: 'tt-thumb is-loading', 'aria-label': 'Your paper, loading' }, el('span', { class: 'ix-spinner', 'aria-hidden': 'true' })));
      if (withQuestion) {
        items.push(el('li', { class: 'tt-thumb pv-att-q' }, el('span', { text: 'The question' }), removeBtn('Take the question off', () => {
          withQuestion = false;
          paint();
          input.focus({ preventScroll: true });
        })));
      }
      atts.replaceChildren(...items);
      const offPages = [...off].filter((i) => i < pages.length).sort((a, b) => a - b);
      const puts = [
        ...offPages.map((i) => button(`Put back page ${i + 1}`, { variant: 'quiet', icon: 'plus', onclick: () => (off.delete(i), paint()) })),
        !withQuestion && button('Put back the question', { variant: 'quiet', icon: 'plus', onclick: () => ((withQuestion = true), paint()) }),
      ].filter(Boolean);
      back.replaceChildren(...puts);
      back.hidden = !puts.length;
    }

    /** The paper's pages as they are now (with the question printed at the top), for the thumbnails and the send. */
    async function loadPages() {
      const pad = slot?.pad;
      if (!pad || !bridge.images) return;
      const at = pad.version;
      if (at === pagesAt) return;
      if (!pad.hasInk) {
        pages = [];
        pagesAt = at;
        paint();
        return;
      }
      loading = true;
      paint();
      try {
        const { blobs } = await pad.images({ max, material: true });
        const ready = await Promise.allSettled(blobs.map((b) => bridge.images.prepare(b)));
        if (dead) return;
        pages = ready.filter((r) => r.status === 'fulfilled').map((r) => r.value);
        pagesAt = at;
      } finally {
        loading = false;
        paint();
      }
    }
    function watch() {
      const pad = slot?.pad;
      if (!pad || unwatch) return;
      unwatch = pad.onChange(() => {
        clearTimeout(reload);
        reload = setTimeout(() => !dead && loadPages(), 700);
      });
      loadPages();
    }

    async function go(text) {
      text = String(text ?? '').trim();
      if (sending || dead) return;
      // Ask needs words (or a quick prompt); Check goes with or without a note
      if (kind === 'practice-chat' && !text && !attach?.count) {
        input.focus();
        return;
      }
      sending = true;
      sendBtn.disabled = true;
      try {
        if (slot?.pad && slot.pad.version !== pagesAt) await loadPages();
        if (dead) return;
        const paper = pages.filter((_, i) => !off.has(i));
        const extra = attach ? await attach.take() : [];
        if (dead) return;
        const images = [...paper, ...extra].slice(0, max);
        // pages taken off are not sent later as "changed" either: the next change to the paper is
        paperSent = slot?.pad?.version ?? -1;
        const q = withQuestion;
        const dictated = spoken && !!text;
        destroy();
        begin(kind, { text, images, paper: Math.min(paper.length, images.length), withQuestion: q, spoken: dictated });
      } finally {
        sending = false;
      }
    }

    function cancel() {
      destroy();
      showThread();
    }
    function destroy() {
      if (dead) return;
      dead = true;
      clearTimeout(reload);
      unwatch?.();
      attach?.destroy();
      mic?.destroy();
      node.remove();
      if (composer?.node === node) composer = null;
    }

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        go(input.value);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        cancel();
      }
    });
    input.addEventListener('input', () => {
      input.style.height = 'auto';
      input.style.height = `${Math.min(input.scrollHeight + 2, 168)}px`;
      if (!input.value.trim()) spoken = false;
    });

    composer = {
      kind,
      node,
      focus: () => input.focus(),
      paperOpened: () => padReady(false).then((pad) => pad && !dead && watch()),
      destroy,
    };
    tutorSlot.replaceChildren(node);
    tutorSlot.hidden = false;
    paint();
    // the paper's pages: the pad as it is open, or opened if the paper has ink (kept here or on the tutor)
    padReady(false).then((pad) => pad && !dead && watch());
    requestAnimationFrame(() => {
      tutorSlot.scrollIntoView({ block: 'nearest' });
      // not on touch screens, where focusing would pop the keyboard over the paper
      if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
    });
  }

  if (tutorOn && saved().chat?.thread) {
    const stored = saved().chat;
    sent = { text: stored.lead && stored.lead !== TOOLS.practice.lead ? stored.lead : '', withQuestion: stored.withQuestion !== false };
    told = Boolean(stored.answered);
    open(stored.kind === 'practice-chat' ? 'practice-chat' : 'practice', stored);
  }

  return {
    node: el('div', { class: 'pv-cardtools' }, paperBox, tutorSlot),
    actions: [paperToggle, checkBtn, askBtn].filter(Boolean),
    deskChanged,
    destroy() {
      gone = true;
      clearTimeout(deskTimer);
      deskLink?.close();
      composer?.destroy();
      chat?.thread.destroy();
      slot?.destroy();
    },
  };
}
