/**
 * #/bank: the problems the learner skipped ('Skip for now' on a workout → status 'banked'), the explain-back
 * checkpoints still open and the tutor checks queued for later or come back unread (tutor/queue.js), grouped by
 * lecture in course order, the final review's last (its written problems, explain-backs and practice questions).
 *
 *   renderBank(root, { course, store, bridge }) → { destroy() }
 *
 * What is "in the bank" is bankItems() in pages/bank-items.js (the course home and the end card count the same list).
 *
 * Each item opens inline: the lecture module is loaded through its course entry's `load()` (a review section's
 * module for the review, tutor/queue-mount.js findBeat), the beat is found by id and rendered with renderInterlude
 * (ctx.inBank = true); a practice question (`pt:`) as its prompt with the practice view's tools (practice/tutor.js:
 * the paper, the thread, the queued state). A queued check shows its queued state and Cancel; one that came back
 * shows the tutor's thread (opening it marks it read). Its row says which: queued, sending, replied (with the
 * verdict). An item leaves the bank with a short collapse once nothing keeps it there (inBank); a revealed one
 * offers 'Remove from bank'. Items of lectures not in the course (e.g. the #/kit samples) are ignored. Re-renders
 * when another tab, the tutor sync or a check sent in the background changes the store (while nothing is open).
 * Empty state links back to the course.
 */
import { el, reducedMotion } from '../core/dom.js';
import { md } from '../core/md.js';
import { inlineMath } from '../core/mobject.js';
import { renderInterlude } from '../interlude/index.js';
import { icon, button, KINDS, makeCard } from '../interlude/common.js';
import { bankItems, inBank } from './bank-items.js';
import { courseCode, reviewTitle, plural } from './menu.js';
import { onQueue, sendingNow, queueEntries, summarize } from '../tutor/queue.js';

const LABEL = { ...Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v.label])), practice: 'Practice question' };
const VERDICT = { correct: 'Correct', partial: 'Partly there', incorrect: 'Not yet' };
const QUEUE_MOUNT = () => import('../tutor/queue-mount.js');

/** The practice view's styles, for a practice question opened here. */
function practiceStyles() {
  const href = new URL('../../css/practice.css', import.meta.url).href;
  if ([...document.querySelectorAll('link[rel="stylesheet"]')].some((l) => l.href === href)) return;
  document.head.append(el('link', { rel: 'stylesheet', href }));
}

/** What a row says about a tutor check: queued, being sent, or what came back. */
function checkNote(entry) {
  const q = entry.queued;
  if (q?.kind) return sendingNow(q, Date.now()) ? 'Sending to the tutor\u2026' : `Queued for the tutor ${ago(q.at)}`;
  const r = entry.returned;
  if (!r) return '';
  if (r.error) return 'Could not be sent to the tutor';
  const v = VERDICT[r.verdict] ?? (r.passed ? 'Passed' : '');
  return `The tutor replied${v ? `: ${v}` : ''}`;
}

function ago(ms) {
  if (!ms) return '';
  const s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  const d = Math.round(s / 86400);
  return d === 1 ? 'yesterday' : d < 30 ? `${d} days ago` : new Date(ms).toLocaleDateString();
}

const plain = (text, max = 160) => {
  // display math never fits a one-line row: replace it before cutting (an odd `$` count would leave math open)
  const s = String(text ?? '').replace(/\$\$[\s\S]*?\$\$/g, ' … ').replace(/\\\[[\s\S]*?\\\]/g, ' … ').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  let cut = s.slice(0, max);
  if ((cut.match(/\$/g) ?? []).length % 2) cut = cut.slice(0, cut.lastIndexOf('$'));
  return `${cut.trimEnd()}…`;
};

export function renderBank(root, { course, store, bridge = null }) {
  const lectures = new Map();
  let number = 0;
  (course.units ?? []).forEach((unit, ui) =>
    (unit.lectures ?? []).forEach((meta, li) => lectures.set(meta.id, { meta, unit: unit.title, number: ++number, order: ui * 1000 + li })),
  );
  // the final review, after every lecture
  if (course.review?.sections?.length) lectures.set('review', { meta: { id: 'review', title: reviewTitle(course), load: null }, unit: '', number: null, order: Infinity });
  const modules = new Map();
  const loadLecture = (id) => {
    if (id === 'review') return Promise.resolve(null);
    if (!modules.has(id)) {
      const p = Promise.resolve()
        .then(() => lectures.get(id).meta.load())
        .then((m) => m.default ?? m);
      p.catch(() => modules.delete(id));
      modules.set(id, p);
    }
    return modules.get(id);
  };

  const rendered = new Map(); // store key → { destroy }
  const page = el('section', { class: 'ix-bank', 'aria-labelledby': 'ix-bank-title' });
  root.replaceChildren(page);

  let countNode = null;
  /** Refreshes the count; `empty` false while an item is still collapsing (its animation must finish first). */
  const updateCount = (empty = true) => {
    const n = page.querySelectorAll('.ix-bank-item:not(.is-leaving)').length;
    if (countNode) countNode.textContent = n ? `${n} waiting` : '';
    if (!n && empty) showEmpty();
  };

  function showEmpty() {
    if (page.querySelector('.ix-bank-empty')) return;
    page.querySelectorAll('.ix-bank-group').forEach((g) => g.remove());
    page.append(
      el(
        'div',
        { class: 'ix-bank-empty' },
        icon('check', 'ix-bank-empty-icon'),
        el('div', { class: 'ix-bank-empty-text' },
          el('p', { class: 'ix-md', html: md('**Nothing waiting.** When a worked problem is too much right now, choose *Skip for now* and it waits here. Open checkpoints show up here too, and checks you queue for the tutor while offline.') }),
          el('a', { class: 'ix-btn ix-btn-ghost', href: '#/' }, el('span', { text: 'Back to the contents' }))),
      ),
    );
  }

  function render() {
    for (const r of rendered.values()) r.destroy?.();
    rendered.clear();
    countNode = el('span', { class: 'ix-bank-count' });
    page.replaceChildren(
      el('header', { class: 'ix-bank-head' },
        el('p', { class: 'lx-code', text: courseCode(course) }),
        el('h1', { id: 'ix-bank-title', class: 'ix-bank-title', text: 'Problem bank' }),
        countNode),
      el('p', { class: 'ix-bank-lead', text: 'Problems you set aside, checkpoints you postponed and checks waiting for the tutor, by lecture. Solve one and it leaves the bank.' }),
    );
    const s = summarize(queueEntries(store), { now: Date.now() });
    if (s.queued || s.returned) {
      const parts = [
        s.queued && (s.sending ? `Sending ${plural(s.queued, 'check', 'checks')} to the tutor\u2026` : `${plural(s.queued, 'check is', 'checks are')} queued for the tutor: ${s.queued === 1 ? 'it goes' : 'they go'} out by ${s.queued === 1 ? 'itself' : 'themselves'} when you are back online.`),
        s.returned && `${plural(s.returned, 'check', 'checks')} came back: open ${s.returned === 1 ? 'it' : 'them'} to read the reply.`,
      ].filter(Boolean);
      page.append(el('p', { class: 'ix-bank-queue', role: 'status', text: parts.join(' ') }));
    }
    const items = bankItems(store, course).filter((it) => lectures.has(it.lecture));
    if (!items.length) return showEmpty();

    const groups = new Map();
    for (const it of items) {
      if (!groups.has(it.lecture)) groups.set(it.lecture, []);
      groups.get(it.lecture).push(it);
    }
    const ordered = [...groups.entries()].sort((a, b) => lectures.get(a[0]).order - lectures.get(b[0]).order);
    for (const [lectureId, list] of ordered) {
      const { meta, unit, number: n } = lectures.get(lectureId);
      // bankedAt (set once when banked) keeps order and "set aside" time stable while the learner types inside
      const since = (it) => it.entry.bankedAt ?? it.entry.at ?? 0;
      list.sort((a, b) => since(a) - since(b));
      const ul = el('ul', { class: 'ix-bank-list' });
      const group =       el('section', { class: 'ix-bank-group' },
        el('h2', { class: 'ix-bank-lecture' },
          el('span', { class: 'ix-bank-num', text: n === null ? '\u2014' : String(n).padStart(2, '0') }),
          el('a', { href: lectureId === 'review' ? '#/review' : `#/l/${encodeURIComponent(lectureId)}`, html: inlineMath(meta.title) }),
          unit ? el('span', { class: 'ix-bank-unit', html: inlineMath([unit, meta.section].filter(Boolean).join(' · ')) }) : null),
        ul,
      );
      page.append(group);
      const rows = list.map((it) => itemNode(it, meta));
      ul.append(...rows.map((r) => r.li));
      loadLecture(lectureId)
        .then((lecture) => rows.forEach((r) => r.fill(lecture)))
        .catch(() => rows.forEach((r) => r.fail()));
    }
    updateCount();
  }

  function itemNode(it, meta) {
    const panelId = `ix-bank-${it.key.replace(/\W+/g, '-')}`;
    const titleNode = el('span', { class: 'ix-bank-item-title', text: it.beat });
    const promptNode = el('span', { class: 'ix-bank-prompt' });
    const when = checkNote(it.entry) || (it.kind === 'workout' ? `Set aside ${ago(it.entry.bankedAt ?? it.entry.at)}` : it.entry.status === 'talking' ? 'Checkpoint in progress' : 'Open checkpoint');
    const row = el(
      'button',
      { type: 'button', class: ['ix-bank-row', it.queued && 'is-queued', it.returned && 'is-returned'], 'aria-expanded': 'false', 'aria-controls': panelId },
      el('span', { class: 'ix-bank-kind' }, icon(it.kind === 'practice' ? 'try' : it.kind)),
      el('span', { class: 'ix-bank-text' }, titleNode, promptNode, el('span', { class: 'ix-bank-meta', text: `${LABEL[it.kind]} · ${when}` })),
      el('span', { class: 'ix-bank-chev', 'aria-hidden': 'true' }),
    );
    const inner = el('div', { class: 'ix-bank-inner' });
    // grid-rows 0fr → 1fr expand / collapse; `inert` keeps a closed panel out of tab order and the a11y tree
    const panel = el('div', { class: 'ix-bank-panel', id: panelId, inert: true }, el('div', { class: 'ix-bank-reveal' }, inner));
    const li = el('li', { class: 'ix-bank-item' }, el('div', { class: 'ix-bank-clip' }, row, panel));
    let lecture = null;
    let beat = null;
    let view = null;
    let found = null; // a review beat: findBeat's answer; a practice question: { item, bank }

    const show = (b) => {
      if (!b) {
        titleNode.textContent = 'This problem is no longer in the course';
        return;
      }
      const generic = !b.title || b.title === LABEL[it.kind];
      titleNode.innerHTML = md(generic ? plain(b.prompt, 90) : b.title, { inline: true });
      promptNode.innerHTML = generic ? '' : md(plain(b.prompt), { inline: true });
    };
    /** The beat (or practice item) behind the row: a review's are looked up on their own. */
    async function locate(lec) {
      if (it.lecture !== 'review') {
        lecture = lec;
        beat = (lec.beats ?? []).find((b) => b.id === it.beat) ?? null;
        return beat;
      }
      const { findBeat, courseBank } = await QUEUE_MOUNT();
      if (it.kind === 'practice') {
        const [bank, { resolve }] = await Promise.all([courseBank(course), import('../practice/bank.js')]);
        const item = resolve(bank, it.beat);
        found = item ? { item, bank } : null;
        beat = item;
      } else {
        found = await findBeat(course, it.key);
        beat = found?.beat ?? null;
        lecture = 'review';
      }
      return beat;
    }
    const fill = (lec) => locate(lec).then(show, () => fail());
    const fail = () => (titleNode.textContent = `${it.beat} (could not load the lecture)`);

    let opening = null;
    /** Renders the item once; concurrent calls share the in-flight load. */
    function open() {
      if (view) return Promise.resolve();
      opening ??= load().finally(() => (opening = null));
      return opening;
    }

    async function load() {
      inner.replaceChildren(el('div', { class: 'ix-bank-loading', text: 'Loading…' }));
      try {
        if (!beat) await locate(await loadLecture(it.lecture));
      } catch {
        inner.replaceChildren(el('p', { class: 'ix-bank-loading', text: 'Could not load this lecture. Check your connection and try again.' }));
        return;
      }
      if (view || !li.isConnected) return;
      if (!beat) {
        inner.replaceChildren(el('p', { class: 'ix-bank-loading', text: 'This problem was removed from the course.' }), button('Remove from bank', { variant: 'ghost', onclick: () => dismiss() }));
        return;
      }
      if (it.kind === 'practice') {
        view = practiceCard(found);
        rendered.set(it.storeKey, view);
        inner.replaceChildren(view.node, el('a', { class: 'ix-bank-goto', href: '#/review' }, `Open the ${meta.title.toLowerCase()}`));
        return;
      }
      if (it.lecture === 'review') await import('../viz/index.js');
      if (view || !li.isConnected) return;
      view = renderInterlude(beat, {
        store,
        course,
        lecture,
        beat,
        key: it.key,
        id: found?.id ?? `${it.lecture}.${it.beat}`,
        source: found?.source,
        bridge,
        inBank: true,
        onDone: () => settle(),
      });
      rendered.set(it.storeKey, view);
      const href = it.lecture === 'review' ? '#/review' : `#/l/${encodeURIComponent(it.lecture)}/${encodeURIComponent(it.beat)}`;
      inner.replaceChildren(view.node, el('a', { class: 'ix-bank-goto', href }, it.lecture === 'review' ? `Open the ${meta.title.toLowerCase()}` : `Open in “${meta.title}”`));
    }

    /** A practice question: its prompt with the practice view's tools (the paper, the tutor's thread, the queue). */
    function practiceCard({ item, bank }) {
      practiceStyles();
      const card = makeCard({ title: item.title ?? '', prompt: item.prompt ?? '' }, 'try');
      const kindLabel = card.head.querySelector('.ix-kind span');
      if (kindLabel) kindLabel.textContent = LABEL.practice;
      card.node.classList.add('pv-card');
      const q = () => store.get(it.storeKey)?.queued ?? null;
      const byId = new Map((item.choices ?? []).map((c) => [c.id, c]));
      const order = q()?.order;
      const shown = Array.isArray(order) && order.every((id) => byId.has(id)) ? order.map((id) => byId.get(id)) : item.choices ?? [];
      const toolsP = import('../practice/tutor.js').then(({ practiceTools }) => practiceTools({
        item, bank, store, bridge, desk: false, titleHtml: card.title.innerHTML, promptNode: card.prompt, shownChoices: shown,
        // what the card had when the check was queued (the practice view knows the rest)
        answer: () => q()?.answer ?? { answered: false },
      }));
      let tools = null;
      let gone = false;
      toolsP.then((t) => {
        if (gone) return t.destroy();
        tools = t;
        card.body.append(t.node);
        card.actions.append(...t.actions);
      });
      return {
        node: el('div', { class: 'ix-wrap' }, card.node),
        destroy() {
          gone = true;
          tools?.destroy();
          card.destroy();
        },
      };
    }

    row.addEventListener('click', async () => {
      const expanded = row.getAttribute('aria-expanded') === 'true';
      row.setAttribute('aria-expanded', String(!expanded));
      li.classList.toggle('is-open', !expanded);
      panel.inert = expanded;
      if (!expanded) await open();
    });

    let doneBtn = null;
    function settle() {
      const now = store.get(it.storeKey) ?? {};
      if (!inBank(it.kind, now)) {
        setTimeout(() => leave(), reducedMotion() ? 600 : 1100);
      } else if (it.kind === 'workout' && now.status === 'revealed' && !now.queued && !doneBtn) {
        doneBtn = button('Remove from bank', { variant: 'ghost', icon: 'check', class: 'ix-bank-remove', onclick: () => leave() });
        inner.append(doneBtn);
      }
    }

    function dismiss() {
      store.put(it.storeKey, { queued: null, returned: null, ...(it.kind === 'workout' ? { status: 'revealed' } : it.kind === 'explain' ? { status: 'passed', later: false } : {}) });
      leave();
    }

    function leave() {
      if (li.classList.contains('is-leaving')) return;
      const group = li.closest('.ix-bank-group');
      li.classList.add('is-leaving');
      let gone = false;
      const remove = () => {
        if (gone) return;
        gone = true;
        view?.destroy?.();
        rendered.delete(it.storeKey);
        li.remove();
        if (group && !group.querySelector('.ix-bank-item')) group.remove();
        updateCount();
      };
      li.addEventListener('transitionend', (e) => e.target === li && e.propertyName === 'grid-template-rows' && remove());
      setTimeout(remove, 450);
      updateCount(false);
    }

    return { li, fill, fail };
  }

  render();
  const off = store.onChange(() => {
    if (!page.isConnected) return off();
    if (!page.querySelector('.ix-bank-item.is-open')) render();
  });
  // a check sent or come back in the background (the queue runner), or one claimed elsewhere: the rows say so
  const offQueue = onQueue((d) => {
    if (!page.isConnected) return offQueue();
    if (['claim', 'sent', 'done', 'released', 'idle'].includes(d.type) && !page.querySelector('.ix-bank-item.is-open')) render();
  });
  // the hub's study time (resume.js) counts the problem bank as practice
  globalThis.learnStudy?.kind('practice');
  return {
    destroy() {
      globalThis.learnStudy?.kind('lesson');
      off();
      offQueue();
      for (const r of rendered.values()) r.destroy?.();
      rendered.clear();
    },
  };
}
