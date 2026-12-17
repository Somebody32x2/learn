/**
 * "Work it out": a real problem, done on paper, answered here.
 *
 *   renderWorkout(beat, ctx) → { node, ready, destroy }
 *
 * Answer input per beat.answer.type: matrix (grid; ± rows/cols when `free`), vector, number, text, set, choice,
 * multi, solution (particular + direction vectors), basis/span (a growable list of vectors), proof (a large
 * textarea with a math preview, then 'Compare with a model proof' shows the solution and the `rubric` as a
 * self-check; `{ type: 'proof', noun: 'setup' }` words it as "Your setup" / "Compare with a model setup" for
 * written answers that are not proofs). An optional 'Show your work' textarea previews $math$ live.
 *
 * Buttons: Check answer · Hint (one at a time) · Show solution · Skip for now (status 'banked': it waits in the
 * bank, ready resolves) · New numbers (when beat.generate exists: a variant from rng(seed), seed stored).
 * With ctx.bridge (private tutor): Have the tutor grade it (the main path for proofs) and Help me through it. Both
 * run inline as a conversation in the card (tutor/thread.js, above the buttons; the tutor panel never opens):
 * grading shows each reply's verdict as a chip and then takes follow-up questions ('Ask about this feedback…'); the
 * tutor re-grades as the learner explains or fixes the answer, and the newest verdict counts (a 'correct' one
 * solves the problem); help is a guided conversation, one step per tutor reply, the learner answering in the card.
 * The tutor sees the hints already shown. With the tutor's voice set up, the answer boxes take dictation (Speak).
 * Photos of the work (pasted, dropped on the proof or work box, or added with 'Add a photo'; a phone offers its
 * camera) go with every grading and help request while they are attached; they are not stored (a reload drops them).
 * 'Work on paper' (interlude/paper.js) opens pages to write on by hand: open by itself on a device where a stylus
 * has drawn, or when the card has kept pages. Pages with ink go to the tutor first among the images (the context's
 * `paper`: how many), with grading and help, and again with a follow-up whenever they changed since last sent;
 * they are kept on the device (IndexedDB) until 'New numbers'. Ink on the paper is enough to ask for grading.
 *
 * Store: `wo:<lecture>/<beat>` { status: 'open'|'solved'|'banked'|'revealed', answer, work, hintsShown, verdict,
 * feedback, verdictFor, seed, rubric: [bool], tries, chat: { kind: 'grade'|'help', thread, since, turns, log },
 * everSolved, bankedAt, lastCheck: { ok, why, wrongAt } (cleared by editing the answer; a wrong one is shown again
 * after a reload) }.
 * Progress: store.mark(id, ok) on each check (true sticks), false when the solution is revealed unsolved,
 * true/false from a tutor verdict. ready: solved, revealed, banked (also when restored in that state).
 * ctx.onDone() fires on every live completion (solved, revealed, banked). ctx.inBank, ctx.inLecture and ctx.inReview
 * hide 'Skip for now' (in a lecture the player's gate offers banking; the review page has its own Next).
 * `everSolved: true` is set on solving and survives 'New numbers', so solved counts never go down. Tutor
 * conversations and hints render above the buttons and scroll into view; while grading, the grade button shows a
 * spinner and 'Grading…'.
 * Typing saves drafts that never write `status` (only default it to 'open'), so a 'solved' from another device
 * survives.
 *
 * Tutor conversations: one per card at a time (a new grading or help request replaces the shown one). `chat` is
 * stored as soon as the message is in the chat (even after leaving), so a reload resumes the same conversation and
 * never resends; each verdict is applied once (`verdictFor` = the id of the tutor reply that gave it).
 *
 * Queued grading (tutor/queue.js, CONTRACT.md "Queued tutor checks"): on the private site offline (no bridge,
 * tutorMode() 'offline') 'Grade when back online' takes the place of the grade button and Help is hidden; a live
 * grading whose request fails for want of a network offers the same. It stores `queued: { kind: 'grade', paper }`
 * and shows the queued state with Cancel; the answer, the work and the paper go as they are when it is sent; photos
 * are memory-only and never wait. The hints, the model solution and the rubric stay right there for a self-check.
 * With a bridge, a card showing a queued grading sends it itself (claim first); ctx.sendQueued(result) marks the
 * queue runner's off-screen instance, which sends it the same way, sets `returned` when the reply is finished and
 * reports { ok } | { offline } | { skipped }.
 */
import { check } from '../core/answer.js';
import { el, nextId, reducedMotion } from '../core/dom.js';
import { md } from '../core/md.js';
import { rng } from '../core/hash.js';
import { tutorThread } from '../tutor/thread.js';
import { micButton, insertText } from '../tutor/voice.js';
import { imageAttach } from '../tutor/attach.js';
import { paperSlot, penDevice, hasPaper } from './paper.js';
import { materialHtml } from './material.js';
import { tutorMode } from '../tutor/detect.js';
import { queuedBox } from '../tutor/queued-view.js';
import { queuedPatch, releasePatch, failPatch, sendingNow, newToken, claim, confirmClaim, hold, emitQueue, onQueue, canSend, noteOffline, networkFailure, requestFailed, deviceId } from '../tutor/queue.js';
import { makeCard, button, setLabel, hintView, solutionView, answerInput, emptyValue, responseText, answerMd, deferred, ids, revealIn } from './common.js';

const VERDICT = {
  correct: { label: 'Correct', tone: 'ok' },
  partial: { label: 'Partly there', tone: 'warn' },
  incorrect: { label: 'Not yet', tone: 'bad' },
};

export function renderWorkout(beat, ctx) {
  const I = ids(ctx, beat);
  const woKey = `wo:${I.key}`;
  const bridge = ctx.bridge ?? null;
  const ready = deferred();
  const node = el('div', { class: 'ix-wrap' });
  let saved = ctx.store.get(woKey) ?? {};
  let current = null; // { card, destroy() }
  let destroyed = false;
  let chatGen = 0; // bumped when a tutor conversation is replaced: the old one's late saves are dropped

  // ---- queued grading (tutor/queue.js)
  const bg = typeof ctx.sendQueued === 'function' ? ctx.sendQueued : null; // the queue runner's off-screen instance
  let reported = false;
  const report = (result) => {
    if (!bg || reported) return;
    reported = true;
    bg(result);
  };
  const queueOn = Boolean(bridge) || tutorMode() === 'offline';
  const me = {}; // this card: the source of its queue events
  let sending = null; // { token } while this card sends its queued grading
  const unhold = bridge && !bg ? hold(woKey) : null;
  // another instance (the runner's, another page's card) sent or released it: show what it left
  const offQueue = onQueue((d) => {
    if (d.type === 'nudge' && d.key === woKey) return current?.kick();
    if (d.key !== woKey || d.source === me || destroyed || sending || !['claim', 'sent', 'done', 'released', 'cancel', 'queued'].includes(d.type)) return;
    saved = ctx.store.get(woKey) ?? {};
    build();
  });

  const put = (patch) => (saved = { ...ctx.store.put(woKey, patch) });
  /** Saves what the learner typed. Never writes `status` (another device may have solved it); only defaults it. */
  const draft = (patch) => {
    put(patch);
    if (!saved.status) put({ status: 'open' });
  };
  const finish = (live) => {
    ready.resolve();
    if (live) ctx.onDone?.();
  };

  const problem = () => {
    if (typeof beat.generate !== 'function' || saved.seed === undefined || saved.seed === null) return beat;
    try {
      return { ...beat, ...beat.generate(rng(saved.seed)) };
    } catch (err) {
      console.error('lectern: workout generate failed', err);
      return beat;
    }
  };

  function build(focusNew = false) {
    current?.destroy();
    const p = problem();
    const spec = p.answer ?? { type: 'proof' };
    const proof = spec.type === 'proof';
    // what the written answer is called: a proof by default, `noun: 'setup'` (or 'explanation', …) otherwise
    const noun = (proof && spec.noun) || 'proof';
    const card = makeCard(p, 'workout', { prompt: p.prompt });
    const cleanups = [() => card.destroy()];
    let chat = null; // the shown tutor conversation: { kind, thread }
    cleanups.push(() => chat?.thread.destroy());
    const queueSlot = el('div', { class: 'ix-queue-slot', hidden: true });
    let offer = false; // a live grading failed for want of a network: queueing it is offered

    const hints = hintView(p.hints ?? (p.hint ? [p.hint] : []));
    const sol = solutionView({ steps: p.solution, answer: answerMd(spec, p.choices ?? []), label: proof ? `A model ${noun}` : 'Solution' });
    const rubricBox = el('div', { class: 'ix-rubric', hidden: true });
    const tutorSlot = el('div', { class: 'ix-tutor-slot', hidden: true });

    // ---- answer ----
    let input = null;
    let proofArea = null;
    let spokenInput = false; // something was dictated into the answer or the work: the tutor reads it as speech
    // photos of the work (private mode): one tray per card, under the proof or the work box
    const attach = imageAttach(bridge, { label: 'Add a photo', draw: false });
    if (attach) cleanups.push(() => attach.destroy());
    // work by hand: a stylus, a finger or a mouse
    const paperKey = `${I.course}:wo:${I.key}`;
    const paper = paperSlot({ key: paperKey, prompt: card.prompt.innerHTML, material: () => materialHtml({ title: card.title.innerHTML, prompt: card.prompt, figure: card.figure?.node }), auto: penDevice(), desk: !bg && Boolean(ctx.inLecture || ctx.inReview) });
    cleanups.push(() => paper.destroy());
    /** The paper's pad once its kept pages are shown (it opens by itself when it has ink); null without ink. */
    const paperReady = async () => {
      if (!paper.pad && !(await hasPaper(paperKey))) return null;
      for (let i = 0; i < 60 && !paper.pad && !destroyed; i++) await new Promise((r) => setTimeout(r, 50));
      await paper.pad?.ready;
      return paper.pad ?? null;
    };
    /** The paper's pages ready for the tutor (at most `max`), and the paper's version they show. */
    let paperSent = -1;
    let paperCount = 0;
    const paperImages = async (max) => {
      const pad = paper.pad;
      if (!pad?.hasInk || !bridge?.images || max < 1) return [];
      const version = pad.version;
      const { blobs } = await pad.images({ max });
      const ready = await Promise.allSettled(blobs.map((b) => bridge.images.prepare(b)));
      paperSent = version;
      return ready.filter((r) => r.status === 'fulfilled').map((r) => r.value);
    };
    const paperFeed = {
      pending: () => !!(paper.pad?.hasInk && bridge?.images) && paper.pad.version !== paperSent,
      take: (max) => paperImages(max),
    };
    /** 'Speak' (dictation, with speech input) and 'Add a photo' under a text box, with their rows. */
    const tools = (area) => {
      const mic = bridge?.voice
        ? micButton(bridge.voice, {
          label: 'Speak',
          onText: (text) => {
            insertText(area, text);
            spokenInput = true;
          },
        })
        : null;
      if (mic) cleanups.push(() => mic.destroy());
      attach?.listen(area);
      if (!mic && !attach) return [];
      return [el('div', { class: 'ix-dictate' }, mic?.node, attach?.button), mic?.strip, attach?.tray];
    };
    if (proof) {
      const id = nextId('ix-proof');
      proofArea = el('textarea', { class: ['ix-in', 'ix-area', 'ix-proof', noun !== 'proof' && 'is-written'], id, rows: 10, placeholder: noun === 'proof' ? 'Write your proof. Use $…$ for math, e.g. $n = 2k + 1$.' : `Write your ${noun}. Use $…$ for math.`, spellcheck: 'true' });
      proofArea.value = typeof saved.answer === 'string' ? saved.answer : '';
      const preview = livePreview(proofArea, 'Preview');
      card.body.append(el('label', { class: 'ix-label', for: id, text: `Your ${noun}` }), proofArea, ...tools(proofArea), preview, paper.toggle, paper.box);
      proofArea.addEventListener('input', () => draft({ answer: proofArea.value }));
    } else {
      input = answerInput(spec, {
        value: saved.answer ?? undefined,
        choices: p.choices ?? [],
        label: 'Your answer',
        onChange: (v) => {
          card.feedback.clear();
          draft({ answer: v, lastCheck: null });
        },
        onSubmit: () => doCheck(),
      });
      card.body.append(el('div', { class: 'ix-label', text: 'Your answer' }), input.node);
    }

    // ---- show your work (optional) ----
    let workArea = null;
    if (!proof) {
      const id = nextId('ix-work');
      workArea = el('textarea', { class: 'ix-in ix-area ix-work', id, rows: 4, placeholder: 'Row operations, steps, reasoning… $…$ for math.' });
      workArea.value = saved.work ?? '';
      const preview = livePreview(workArea, 'Preview');
      const workBox = el('div', { class: 'ix-workbox', hidden: !saved.work }, el('label', { class: 'ix-label', for: id, text: 'Your work' }), workArea, ...tools(workArea), preview);
      const toggle = button(saved.work ? 'Hide your work' : 'Show your work', {
        variant: 'quiet',
        class: 'ix-worktoggle',
        'aria-expanded': String(!!saved.work),
        onclick: () => {
          workBox.hidden = !workBox.hidden;
          toggle.setAttribute('aria-expanded', String(!workBox.hidden));
          setLabel(toggle, workBox.hidden ? 'Show your work' : 'Hide your work');
          if (!workBox.hidden) {
            revealIn(workBox);
            workArea.focus();
          }
        },
      });
      workArea.addEventListener('input', () => draft({ work: workArea.value }));
      card.body.append(el('div', { class: 'ix-worktoggles' }, toggle, paper.toggle), workBox, paper.box);
    }

    // ---- buttons ----
    const checkBtn = !proof ? button('Check answer', { variant: 'primary', icon: 'check', onclick: () => doCheck() }) : null;
    const gradeBtn = bridge ? button('Have the tutor grade it', { variant: proof ? 'primary' : 'ghost', icon: 'spark', onclick: () => grade() }) : null;
    // offline on the private site: the grading waits for the network (the model solution stays the primary check)
    const laterBtn = !bridge && queueOn ? button('Grade when back online', { variant: 'ghost', icon: 'spark', onclick: () => queueGrade() }) : null;
    const compareBtn = proof ? button(`Compare with a model ${noun}`, { variant: bridge ? 'ghost' : 'primary', icon: 'eye', onclick: () => reveal(true) }) : null;
    const hintBtn = hints.count ? button('Hint', { variant: 'ghost', icon: 'hint', onclick: () => showHints((saved.hintsShown ?? 0) + 1, true) }) : null;
    const helpBtn = bridge ? button('Help me through it', { variant: 'ghost', icon: 'chat', onclick: () => help() }) : null;
    const solBtn = !proof && p.solution ? button('Show solution', { variant: 'quiet', icon: 'eye', onclick: () => reveal(true) }) : null;
    // the lecture's own gate offers 'Bank it, go on' (ctx.inLecture); the bank page needs no skip at all, the review
    // page has its own Next
    const skipBtn = !ctx.inBank && !ctx.inLecture && !ctx.inReview ? button('Skip for now', { variant: 'quiet', icon: 'skip', onclick: () => bank() }) : null;
    const newBtn = typeof beat.generate === 'function' ? button('New numbers', { variant: 'quiet', icon: 'dice', onclick: () => newNumbers() }) : null;
    card.actions.append(
      // offline, the references come first: the model solution and the hints are the check that works now
      el('div', { class: 'ix-actions-main' }, checkBtn, proof ? gradeBtn : null, compareBtn, hintBtn, proof ? laterBtn : null),
      el('div', { class: 'ix-actions-more' }, !proof ? gradeBtn : null, helpBtn, solBtn, !proof ? laterBtn : null, newBtn, skipBtn),
    );
    // responses sit right above the buttons that asked for them (below them they land off-screen on phones)
    card.actions.before(tutorSlot, queueSlot, hints.node);
    card.extra.append(sol.node, rubricBox);
    /** Brings a fresh response into view, clear of the control bar (scroll-margin in CSS). */
    const reveal_ = (node) => node.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
    const setGrading = (on) => {
      if (!gradeBtn) return;
      gradeBtn.disabled = on;
      gradeBtn.classList.toggle('is-busy', on);
      gradeBtn.querySelector('.ix-spinner')?.remove();
      if (on) gradeBtn.prepend(el('span', { class: 'ix-spinner', 'aria-hidden': 'true' }));
      setLabel(gradeBtn, on ? 'Grading…' : 'Have the tutor grade it');
    };

    // ---- the queued state
    const QUEUED_NOTE = `It goes to the tutor by itself once you are back online, with your answer, your work and your paper as they are then; the reply shows up here and in your problem bank. Meanwhile the hints and the model ${proof ? noun : 'solution'} are here to check yourself.`;
    function paintQueue(note = '') {
      const q = saved.queued?.kind === 'grade' ? saved.queued : null;
      const busy = Boolean(q) && (Boolean(sending) || sendingNow(q, Date.now()));
      if (laterBtn) laterBtn.hidden = Boolean(q);
      // queued here and not being sent: the grade button sends it now instead (grade() drops the queued copy)
      if (gradeBtn) gradeBtn.hidden = busy && !sending;
      if (q) {
        const cancel = busy ? null : button('Cancel', { variant: 'quiet', icon: 'cross', class: 'ix-queued-cancel', onclick: () => cancelQueue() });
        queueSlot.replaceChildren(queuedBox({ tone: busy ? 'busy' : 'queued', title: busy ? 'Sending your answer to the tutor…' : 'Queued for the tutor', note: busy ? '' : [note, QUEUED_NOTE].filter(Boolean).join('\n\n'), actions: [cancel] }));
      } else if (offer) {
        queueSlot.replaceChildren(queuedBox({
          tone: 'offer',
          title: 'The tutor can\u2019t be reached right now',
          note: 'Queue the grading and it goes out by itself once you are back online.',
          actions: [button('Grade when back online', { variant: 'primary', icon: 'spark', onclick: () => queueGrade() })],
        }));
      } else queueSlot.replaceChildren();
      queueSlot.hidden = !queueSlot.firstChild;
    }

    async function queueGrade() {
      const { value, empty } = attempt();
      const pad = paper.pad;
      const ink = pad ? pad.hasInk : await hasPaper(paperKey);
      if (destroyed || current?.card !== card) return;
      if (empty && !ink) {
        card.feedback.show('info', proof ? `Write your ${noun} first (here or on the paper).` : 'Enter your answer first, or work it out on the paper.', { animate: false });
        return;
      }
      const photos = attach?.count ?? 0;
      if (chat) closeChat(false);
      offer = false;
      card.feedback.clear();
      draft({ answer: value });
      put(queuedPatch({ kind: 'grade', paper: Boolean(ink) }, { now: Date.now(), device: deviceId() }));
      emitQueue({ type: 'queued', key: woKey, source: me });
      paintQueue(photos ? `Photos are not kept, so ${photos === 1 ? 'yours does' : `your ${photos} do`} not wait with it: add ${photos === 1 ? 'it' : 'them'} again later, or put the work on the paper.` : '');
      revealIn(queueSlot, { animate: true });
    }

    function cancelQueue() {
      put({ queued: null });
      emitQueue({ type: 'cancel', key: woKey, source: me });
      paintQueue();
      (laterBtn ?? gradeBtn)?.focus();
    }

    /** Sends the queued grading (claimed first, so no other page sends it too) through the normal grading path. */
    async function sendQueued() {
      const q = saved.queued;
      if (!bridge || q?.kind !== 'grade' || sending) return report({ skipped: true });
      const token = newToken();
      if (!claim(ctx.store, woKey, token, me)) {
        saved = ctx.store.get(woKey) ?? {};
        paintQueue();
        return report({ skipped: true });
      }
      sending = { token };
      saved = ctx.store.get(woKey) ?? {};
      paintQueue();
      const mine = await confirmClaim(ctx.store, woKey, token);
      saved = ctx.store.get(woKey) ?? {};
      if (mine) await paperReady();
      if (!mine || destroyed || current?.card !== card) {
        if (mine) {
          put(releasePatch(ctx.store.get(woKey)?.queued));
          emitQueue({ type: 'released', key: woKey, source: me });
        }
        sending = null;
        if (!destroyed && current?.card === card) paintQueue();
        return report({ skipped: true });
      }
      card.feedback.clear();
      setGrading(true);
      sending.started = true; // from here the request may be on its way: the claim is kept until it lapses
      startChat('grade');
    }

    /** What became of a queued grading being sent: it failed (still queued, or given up) or the reply is finished. */
    function queueOutcome(v) {
      if (requestFailed(v) || networkFailure(v)) {
        const net = networkFailure(v);
        const q = ctx.store.get(woKey)?.queued;
        put(net ? releasePatch(q) : failPatch(q, v.error, Date.now()));
        sending = null;
        emitQueue({ type: 'released', key: woKey, source: me });
        if (net) noteOffline();
        closeChat(false);
        paintQueue(net ? 'The tutor could not be reached just now.' : `The tutor did not take it (${v.error}); it is tried again later.`);
        report(net ? { offline: true } : { ok: false });
        return;
      }
      if (!v.thread || (v.status !== 'ready' && v.status !== 'error')) return;
      sending = null;
      if (bg) put({ returned: { kind: 'grade', at: Date.now(), verdict: saved.verdict ?? null } });
      emitQueue({ type: 'done', key: woKey, source: me });
      paintQueue();
      report({ ok: true });
    }

    // ---- state painting ----
    const paintStatus = () => {
      const s = saved.status;
      if (s === 'solved') card.setStatus('Solved', 'ok');
      else if (s === 'banked') card.setStatus('In your bank', 'warn');
      else if (s === 'revealed') card.setStatus('Solution shown', 'warn');
      else card.setStatus('');
      if (skipBtn) skipBtn.hidden = s === 'banked' || s === 'solved' || s === 'revealed';
    };
    const lock = () => {
      input?.disable(true);
      if (checkBtn) checkBtn.disabled = true;
    };

    function showHints(n, live) {
      n = Math.min(n, hints.count);
      hints.show(n, { animate: live });
      if (live) {
        draft({ hintsShown: n });
        const last = hints.node.lastElementChild;
        if (last) reveal_(last);
      }
      if (hintBtn) {
        hintBtn.hidden = n >= hints.count;
        setLabel(hintBtn, n ? `Another hint (${n + 1} of ${hints.count})` : 'Hint');
      }
    }

    function solved(live, message = '**Correct.**') {
      const wasBanked = saved.status === 'banked';
      ctx.store.mark(I.id, true);
      put({ status: 'solved', everSolved: true });
      lock();
      card.feedback.show('ok', md(wasBanked && live ? `${message} It leaves your bank.` : message), { animate: live });
      paintStatus();
      if (solBtn) setLabel(solBtn, 'Worked solution');
      finish(live);
    }

    function doCheck() {
      if (saved.status === 'solved') return;
      const value = input.get();
      if (emptyValue(spec, value)) {
        card.feedback.show('info', 'Enter your answer first.', { animate: false });
        return;
      }
      const res = check(spec, value);
      input.mark(res);
      draft({ answer: value, tries: (saved.tries ?? 0) + 1, lastCheck: { ok: !!res.ok, why: res.why ?? null, wrongAt: res.wrongAt ?? null } });
      if (res.ok) return solved(true);
      ctx.store.mark(I.id, false);
      card.feedback.show('bad', md(res.why ?? 'Not yet. Check your work and try again.'));
    }

    function reveal(live) {
      if (live && saved.status !== 'solved') {
        ctx.store.mark(I.id, false);
        put({ status: 'revealed', revealed: true });
      } else if (live) put({ revealed: true });
      sol.show({ animate: live });
      if (solBtn) solBtn.hidden = true;
      if (compareBtn) compareBtn.hidden = true;
      if (proof) showRubric(live);
      else lock();
      paintStatus();
      finish(live);
    }

    function showRubric(live) {
      const items = [p.rubric].flat().filter(Boolean);
      if (!items.length) return;
      const checks = Array.isArray(saved.rubric) ? [...saved.rubric] : items.map(() => false);
      const boxes = items.map((text, i) => {
        const box = el('input', { type: 'checkbox', class: 'ix-check' });
        box.checked = !!checks[i];
        box.addEventListener('change', () => {
          checks[i] = box.checked;
          put({ rubric: [...checks] });
          if (checks.every(Boolean) && saved.status !== 'solved') solved(true, '**Every point covered.** Nicely done.');
        });
        return el('label', { class: 'ix-checkitem' }, box, el('span', { class: 'ix-md', html: md(text, { inline: true }) }));
      });
      rubricBox.replaceChildren(el('div', { class: 'ix-label', text: `Check your ${noun}: does it…` }), ...boxes);
      rubricBox.hidden = false;
      revealIn(boxes, { animate: live });
    }

    function bank() {
      put({ status: 'banked', bankedAt: Date.now(), answer: input ? input.get() : proofArea.value });
      paintStatus();
      card.feedback.show('info', md('**Saved to your bank.** Come back to it from the course page whenever you are ready.'));
      finish(true);
    }

    function newNumbers() {
      const seed = Math.floor(Math.random() * 2 ** 31);
      const keep = saved.status === 'banked' ? 'banked' : 'open';
      paper.clear(); // a new problem: a clean sheet
      // everSolved survives new numbers: the solved count never goes down
      // a grading queued for the old numbers goes with them
      put({ seed, answer: null, work: '', hintsShown: 0, verdict: null, feedback: null, verdictFor: null, chat: null, rubric: null, revealed: false, tries: 0, lastCheck: null, status: keep, everSolved: saved.everSolved === true || saved.status === 'solved', ...(saved.queued && !sending ? { queued: null } : {}) });
      chatGen++;
      emitQueue({ type: 'cancel', key: woKey, source: me });
      build(true);
    }

    // ---- tutor ----
    const builtAt = performance.now();
    /** What the learner has, as the tutor reads it. */
    const attempt = () => {
      const value = proof ? proofArea.value : input.get();
      const empty = emptyValue(proof ? { type: 'text' } : spec, value);
      return { value, empty, text: empty ? '' : proof ? value : responseText(spec, value, p.choices ?? []) };
    };
    const about = () => ({ course: I.course, lecture: I.lecture, beat: I.beat, title: p.title ?? '', prompt: p.prompt ?? '', source: I.source });
    /** The hints the learner has seen: the tutor treats them as part of the problem. */
    const hintsSeen = () => (p.hints ?? (p.hint ? [p.hint] : [])).slice(0, saved.hintsShown ?? 0);
    const CONTEXT = {
      grade: () => ({
        ...about(),
        paper: paperCount,
        answer: attempt().text,
        work: workArea ? workArea.value : '',
        hints: hintsSeen(),
        reference: { answer: proof ? '' : answerMd(spec, p.choices ?? []), solution: [p.solution].flat().filter(Boolean), rubric: [p.rubric].flat().filter(Boolean) },
      }),
      help: () => {
        const { text } = attempt();
        return { ...about(), paper: paperCount, hints: hintsSeen(), work: [workArea?.value, text && `My answer so far: ${text}`].filter(Boolean).join('\n\n') };
      },
    };
    const HEAD = { grade: 'The tutor\u2019s feedback', help: 'Working through it with the tutor' };

    /** Shows a tutor conversation above the buttons (replacing the one shown); `stored` resumes a saved one. */
    function openChat(kind, stored = null) {
      chat?.thread.destroy();
      const gen = chatGen;
      const thread = tutorThread({
        bridge,
        kind,
        context: CONTEXT[kind],
        saved: stored,
        lead: kind === 'help' ? 'Help me through this one.' : null,
        // every reply's own verdict; a log stored before verdicts were per reply has the saved one on its first
        badge: kind === 'grade' ? (v, m, i) => VERDICT[m.verdict ?? (i === 0 && m.verdict === undefined ? saved.verdict : null)] ?? null : null,
        placeholder: kind === 'grade' ? 'Ask about this feedback…' : 'Your answer to the tutor…',
        paper: paperFeed,
        background: Boolean(bg),
        // stored even after leaving the page (a reload resumes it), unless a newer conversation replaced it
        onSave: (patch) => {
          if (gen !== chatGen) return;
          put({ chat: { ...(ctx.store.get(woKey)?.chat ?? {}), ...patch, kind } });
          // a queued grading is out once the chat has it: never sent again
          if (sending?.started && patch.thread && ctx.store.get(woKey)?.queued) {
            put({ queued: null });
            emitQueue({ type: 'sent', key: woKey, source: me });
          }
        },
        onView: (v) => !destroyed && current?.card === card && chat?.thread === thread && onChatView(kind, v),
      });
      const close = button('', { variant: 'icon', icon: 'cross', class: 'ix-tutor-close', 'aria-label': 'Close the conversation', onclick: () => closeChat() });
      tutorSlot.replaceChildren(el('div', { class: 'ix-tutor-head' }, el('span', { class: 'ix-label', text: HEAD[kind] }), close), thread.node);
      tutorSlot.hidden = false;
      chat = { kind, thread };
      return thread;
    }

    function closeChat(focus = true) {
      chat?.thread.destroy();
      chat = null;
      chatGen++;
      put({ chat: null });
      tutorSlot.hidden = true;
      tutorSlot.replaceChildren();
      setGrading(false);
      if (focus) (gradeBtn ?? helpBtn)?.focus();
    }

    function onChatView(kind, v) {
      if (kind !== 'grade') return;
      setGrading(['sending', 'waiting', 'writing', 'busy'].includes(v.status));
      // the queued grading's own conversation (a stored one shown before it went out is not)
      if (sending?.started) {
        applyVerdict(v);
        queueOutcome(v);
        return;
      }
      // no network: the grading can wait for it
      if (queueOn && !sending && networkFailure(v) && !offer) {
        offer = true;
        noteOffline();
        paintQueue();
      } else if (offer && v.status !== 'error') {
        offer = false;
        paintQueue();
      }
      applyVerdict(v);
    }

    function applyVerdict(v) {
      // the newest verdict, once: the first reply's, then each re-grade in a follow-up (verdictFor = its reply id)
      if (!v.verdict || !VERDICT[v.verdict] || saved.verdictFor === v.verdictAt) return;
      const live = performance.now() - builtAt > 600;
      put({ verdict: v.verdict, feedback: v.feedback ?? '', verdictFor: v.verdictAt });
      if (v.verdict === 'correct' && saved.status !== 'solved') solved(live, '**The tutor marked it correct.**');
      else if (v.verdict !== 'correct' && saved.status !== 'solved') ctx.store.mark(I.id, false);
    }

    async function startChat(kind) {
      chatGen++;
      const gen = chatGen;
      put({ chat: null, ...(kind === 'grade' ? { verdict: null, feedback: null, verdictFor: null } : {}) });
      const thread = openChat(kind);
      if (!bg) requestAnimationFrame(() => reveal_(tutorSlot));
      // the paper first, then the photos, which stay attached: a second grading (after a fix) sees them too
      const max = bridge.images?.max ?? 6;
      const drawn = await paperImages(max);
      const photos = attach ? await attach.peek() : [];
      if (gen !== chatGen || chat?.thread !== thread) return; // replaced or closed meanwhile
      paperCount = drawn.length;
      if (drawn.length + photos.length > max) {
        card.feedback.show('info', `Only ${max} images go to the tutor at a time: your paper went first, then ${Math.max(0, max - drawn.length)} of your ${photos.length} photos.`, { animate: false });
      }
      thread.start({ spoken: spokenInput, images: [...drawn, ...photos].slice(0, max) });
    }

    function grade() {
      // asked again with the tutor there: the queued copy gives way to this one
      if (saved.queued) {
        put({ queued: null });
        emitQueue({ type: 'cancel', key: woKey, source: me });
        paintQueue();
      }
      offer = false;
      const { value, empty } = attempt();
      // a proof may be all in a photo; any answer may be all on the paper
      if (empty && !(proof && attach?.count) && !(paper.pad?.hasInk && bridge.images)) {
        card.feedback.show('info', proof ? `Write your ${noun} first (here or on the paper), or add a photo of it.` : 'Enter your answer first, or work it out on the paper.', { animate: false });
        return;
      }
      card.feedback.clear();
      draft({ answer: value });
      setGrading(true);
      startChat('grade');
    }

    function help() {
      // a guided conversation already under way: back to its reply box instead of starting over
      if (chat?.kind === 'help') {
        reveal_(tutorSlot);
        chat.thread.focus();
        return;
      }
      startChat('help');
    }

    // ---- restore ----
    showHints(saved.hintsShown ?? 0, false);
    if (bridge && saved.chat?.thread) openChat(saved.chat.kind === 'help' ? 'help' : 'grade', saved.chat);
    else if (bridge && saved.verdict) openChat('grade', { log: [{ role: 'tutor', text: saved.feedback ?? '', verdict: saved.verdict }] });
    if (saved.status === 'solved') {
      lock();
      if (input) input.mark({ ok: true });
      card.feedback.show('ok', md('**Solved.**'), { animate: false });
      if (solBtn) setLabel(solBtn, 'Worked solution');
    }
    if (saved.revealed || saved.status === 'revealed') reveal(false);
    else if (saved.status !== 'solved' && saved.lastCheck?.ok === false && input) {
      // the last check was wrong and the answer is unchanged since (editing clears lastCheck)
      input.mark({ ok: false, wrongAt: saved.lastCheck.wrongAt ?? undefined });
      card.feedback.show('bad', md(saved.lastCheck.why ?? 'Not yet. Check your work and try again.'), { animate: false });
    }
    paintStatus();
    if (['solved', 'revealed', 'banked'].includes(saved.status)) finish(false);

    node.replaceChildren(card.node);
    /** Sends the queued grading from here, when there is one and the tutor can be reached. */
    const kick = () => {
      if (saved.queued?.kind === 'grade' && bridge && !sending && !destroyed && current?.card === card && (bg || canSend(bridge))) sendQueued();
    };
    current = { card, kick, destroy: () => cleanups.forEach((fn) => fn()) };
    if (focusNew && newBtn) newBtn.focus();

    // ---- queued grading: shown, and sent from here when the tutor is there (the runner's instance always tries)
    paintQueue();
    if (saved.queued?.kind === 'grade' && bridge && !sending && (bg || canSend(bridge))) setTimeout(kick, 0);
    else if (bg && !sending) report({ skipped: true });
    // a check that came back while the learner was away: seen now
    if (!bg && saved.returned) {
      put({ returned: null });
      emitQueue({ type: 'seen', key: woKey, source: me });
    }
  }

  build();
  // back online with the card on screen (the runner leaves cards on screen alone): it sends its own
  const onOnline = () => setTimeout(() => current?.kick(), 400);
  if (unhold) addEventListener('online', onOnline);
  return {
    node,
    ready: ready.promise,
    destroy() {
      destroyed = true;
      offQueue();
      unhold?.();
      removeEventListener('online', onOnline);
      current?.destroy();
      // left mid-claim (before anything went out): another page or the runner may send it
      if (sending && !sending.started && ctx.store.get(woKey)?.queued?.claim?.by === sending.token) {
        put(releasePatch(ctx.store.get(woKey).queued));
        emitQueue({ type: 'released', key: woKey, source: me });
      }
      report({ skipped: true });
    },
  };
}

/** A live Markdown + math preview under a textarea (shown once the text has math or markup). */
function livePreview(area, label) {
  const body = el('div', { class: 'ix-preview-body ix-md' });
  const box = el('div', { class: 'ix-preview', hidden: true, 'aria-hidden': 'true' }, el('div', { class: 'ix-label', text: label }), body);
  let raf = 0;
  const paint = () => {
    raf = 0;
    const text = area.value;
    const show = /[$*`\\]/.test(text) && text.trim().length > 0;
    box.hidden = !show;
    if (show) body.innerHTML = md(text);
  };
  area.addEventListener('input', () => {
    if (!raf) raf = requestAnimationFrame(paint);
  });
  paint();
  return box;
}
