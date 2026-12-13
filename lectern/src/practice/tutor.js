/**
 * Paper and the tutor under every practice question (practice/cards.js). Every question gets Work on paper: its own
 * pages (paper.js; a generated question's pages belong to that instance, keyed by its seed), with the question, its
 * figure and its options printed at the top (material.js). In private mode the question on screen (`desk`, default
 * true) is put on the tablet's desk as soon as it is shown, its paper and material with it, Work on paper or not. In private
 * mode (the tutor bridge) it also gets:
 *   Check my working   the tutor grades the handwritten pages and the answer against the key (prompts.js
 *                      practiceGradeMessage: where the reasoning goes wrong, a VERDICT on every reply), then takes
 *                      follow-ups; the newest verdict is shown on each reply and handed to the card (onVerdict)
 *   Talk it through    a conversation about the question (practiceChatMessage): before an answer the tutor keeps the
 *                      key to itself and helps toward it; after, it explains
 * Both are threads of the tutor's lecture-card chat (bridge.conversation kinds 'practice' / 'practice-chat'), one per
 * question at a time, kept under `pt:<item id>` { chat: { kind, thread, since, turns, log }, verdict, verdictFor } in
 * the synced attempts area, so a reload or another device resumes it.
 *
 *   practiceTools({ item, bank, store, bridge, mode, desk, deskAnswer, onNext, titleHtml, promptNode, figureNode,
 *     shownChoices, choiceHtml, answer, onVerdict })
 *     → { node, actions: [buttons], deskChanged(), destroy() }
 *   deskAnswer: the card's answers from the desk (practice/cards.js): { ask() → { slots, exam, paper }, reply() →
 *     its state, submit({ slot, value, show }) }. The desk (desk/) then shows the slots in its header with a Submit
 *     each, plus Check my working (the same request as here: the laptop opens the paper if it isn't, and sends its
 *     pages) and Next (onNext); the card's state and the tutor's reply go back after every change (deskChanged).
 *   mode 'exam' hides the tutor (paper only); answer() → { answered, right, text } as the card has it now.
 *   tutorContext(…) → the context prompts.js gets (pure apart from text extraction; exported for tests)
 */
import { el } from '../core/dom.js';
import { button, setLabel } from '../interlude/common.js';
import { tutorThread } from '../tutor/thread.js';
import { materialHtml, portableHtml } from '../interlude/material.js';

const PAPER = () => import('../interlude/paper.js');
const VERDICT = {
  correct: { label: 'Correct', tone: 'ok' },
  partial: { label: 'Partly there', tone: 'warn' },
  incorrect: { label: 'Not yet', tone: 'bad' },
};
const FORM = { choice: 'multiple-choice question', answer: 'short-answer question', written: 'written problem' };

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

export function practiceTools({ item, bank, store, bridge = null, mode = 'practice', desk = true, deskAnswer = null, onNext = null, titleHtml = '', promptNode, figureNode = null, shownChoices = item.choices ?? [], choiceHtml = [], answer = () => ({ answered: false }), onVerdict = null }) {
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
        ask: { ...deskAnswer.ask(), check: Boolean(tutorOn), next: Boolean(onNext) },
        reply: deskReply(),
        onSubmit: fromDesk,
      };
      const link = await putOnDesk({ key: bank.paperKey(item), label, prompt: portableHtml(promptNode), material: material(), ...answers, live: () => !gone });
      if (gone) link?.close();
      else deskLink = link;
    }))).catch(() => {});
  }

  /** The card's state for the desk, with the tutor's newest reply to Check my working. */
  function deskReply() {
    const r = deskAnswer?.reply() ?? {};
    const v = chat?.kind === 'practice' ? chat.thread.view : null;
    const last = v?.messages?.filter((m) => m.role === 'tutor' && m.text).at(-1);
    return { ...r, tutor: v ? { status: v.status, verdict: v.verdict ?? null, label: VERDICT[v.verdict]?.label ?? '', text: last?.text ?? '' } : null };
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
    if (sub.action === 'next') return onNext?.();
    if (sub.action === 'check') {
      if (!tutorOn) return;
      // the pages written on the tablet go with it: the paper opens here if it isn't open
      if (!slot) await openPaper(true);
      for (let i = 0; i < 40 && !slot?.pad && !gone; i++) await new Promise((r) => setTimeout(r, 50));
      await slot?.pad?.ready;
      if (!gone) await start('practice');
      return;
    }
    deskAnswer?.submit(sub);
    deskChanged();
  }
  // pages kept on the device (or the tutor) open by themselves, once the card (and its figure) is laid out
  PAPER().then(({ hasPaper }) => hasPaper(bank.paperKey(item))).then((has) => has && !gone && !slot && requestAnimationFrame(() => requestAnimationFrame(() => !gone && !slot && openPaper(true)))).catch(() => {});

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
  const checkBtn = tutorOn ? button('Check my working', { variant: 'ghost', icon: 'spark', class: 'pv-tutor-btn', onclick: () => start('practice') }) : null;
  const talkBtn = tutorOn ? button('Talk it through', { variant: 'ghost', icon: 'chat', class: 'pv-tutor-btn', onclick: () => talk() }) : null;
  const setBusy = (on) => {
    if (!checkBtn) return;
    checkBtn.disabled = on;
    checkBtn.querySelector('.ix-spinner')?.remove();
    if (on) checkBtn.prepend(el('span', { class: 'ix-spinner', 'aria-hidden': 'true' }));
    setLabel(checkBtn, on ? 'Checking…' : 'Check my working');
  };

  const context = (kind) => () => ({ ...tutorContext({ item, bank, shownChoices, answer: answer() }), paper: paperCount, ...(kind === 'practice-chat' ? { question: '' } : {}) });

  function open(kind, stored = null) {
    chat?.thread.destroy();
    const mine = gen;
    const thread = tutorThread({
      bridge,
      kind,
      context: context(kind),
      saved: stored,
      lead: kind === 'practice' ? 'Check my working on this one.' : 'Talk me through this one.',
      badge: kind === 'practice' ? (v, m) => VERDICT[m.verdict] ?? null : null,
      placeholder: kind === 'practice' ? 'Ask about this feedback, or fix your working…' : 'Your question or answer…',
      paper: paperFeed,
      onSave: (patch) => mine === gen && store.put(key, { chat: { ...(saved().chat ?? {}), ...patch, kind } }),
      onView: (v) => !gone && chat?.thread === thread && view(kind, v),
    });
    const close = button('', { variant: 'icon', icon: 'cross', class: 'ix-tutor-close', 'aria-label': 'Close the conversation', onclick: () => closeChat() });
    tutorSlot.replaceChildren(el('div', { class: 'ix-tutor-head' }, el('span', { class: 'ix-label', text: kind === 'practice' ? 'The tutor on your working' : 'Talking it through' }), close), thread.node);
    tutorSlot.hidden = false;
    chat = { kind, thread };
    return thread;
  }

  function view(kind, v) {
    if (kind !== 'practice') return;
    setBusy(['sending', 'waiting', 'writing', 'busy'].includes(v.status));
    // the desk hears of the tutor at each change of status (not every streamed word): checking, the reply when done
    if (v.status !== tutorStatus) {
      tutorStatus = v.status;
      deskChanged();
    }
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
  }

  async function start(kind) {
    gen++;
    const mine = gen;
    store.put(key, { chat: null, ...(kind === 'practice' ? { verdict: null, verdictFor: null } : {}) });
    const thread = open(kind);
    requestAnimationFrame(() => tutorSlot.scrollIntoView({ block: 'nearest' }));
    const images = await paperImages(bridge.images?.max ?? 6);
    if (mine !== gen || chat?.thread !== thread) return;
    paperCount = images.length;
    thread.start({ images });
  }

  function talk() {
    if (chat?.kind === 'practice-chat') {
      tutorSlot.scrollIntoView({ block: 'nearest' });
      chat.thread.focus();
      return;
    }
    start('practice-chat');
  }

  if (tutorOn && saved().chat?.thread) open(saved().chat.kind === 'practice-chat' ? 'practice-chat' : 'practice', saved().chat);

  return {
    node: el('div', { class: 'pv-cardtools' }, paperBox, tutorSlot),
    actions: [paperToggle, checkBtn, talkBtn].filter(Boolean),
    deskChanged,
    destroy() {
      gone = true;
      clearTimeout(deskTimer);
      deskLink?.close();
      chat?.thread.destroy();
      slot?.destroy();
    },
  };
}
