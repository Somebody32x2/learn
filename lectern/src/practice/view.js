/**
 * The practice view: a full-screen frame for doing many questions from a practice bank (practice/bank.js), one at a
 * time. Lectern courses open it from their Final review tab (#/review, app.js); other sites (DSA, Systems) call it
 * on a page of their own. CONTRACT.md "Practice view" has the full description.
 *
 *   openPractice(host, { bank, store, exit, topic?, interlude? }) → Promise<{ destroy() }>
 *     bank       makeBank(…) or loadCourseBank(…)
 *     store      a lectern Store (progress/store.js) for the bank's namespace: answers, records and the session live
 *                in its synced attempts area, so they follow the learner across devices on the private site
 *     exit       { href, label }: the close link (the course home)
 *     topic      a topic or group id to start on (#/review/<id>), 'all' for a new deck over everything; null keeps
 *                the saved session
 *     panel      'topics' | 'stats' | 'guide': the side panel open at first (default: Topics on wide screens,
 *                unless it was hidden there: SIDE_PREF)
 *     interlude  lectern sites: { render: renderInterlude, ctx: { store, course, bridge } } (written items with a
 *                `beat` render as that interlude in practice mode)
 *     bridge     the tutor bridge (tutor/detect.js getBridge(), looked up when not given; it also starts the queue
 *                runner for practice checks queued offline, tutor/queue.js): every question's 'Check my
 *                working' and 'Ask a question' (practice/tutor.js); null (public): Work on paper only
 *
 * The session (`pv:session`, practice/session.js): the deck, its order, position, topics and mode, every answer, the
 * questions skipped, typed drafts and the exam's timer, saved on every change and restored as it was after a reload
 * or on another device (a newer copy another device saves while this one is open is merged in). Starting another
 * deck keeps the one it replaces in `pv:prev` (Topics: Back to the previous deck). Records per question: stats.js
 * (`pr:` keys: seen, skipped, right / wrong and the first try, revealed, last seen, written parts); a fixed item's
 * result also goes to store.mark(item id, ok) (true sticks), as the lectures' practice does. A written problem's
 * rubric ticks and open solution (`pw:<item id>`) belong to the deck they were made in.
 *
 * Keys (outside text fields): 1–9 or a–f answer · Enter checks, then goes on · ← → move · m more like this ·
 * t topics · s performance · g guide · h the bank's sheets (the open panel's key hides it again) · Escape closes the
 * panel.
 */
import { el, svg } from '../core/dom.js';
import { md } from '../core/md.js';
import { button, icon, viaKeyboard } from '../interlude/common.js';
import { resolve, pool, examDeck, presented, likeThis, genRef, generatorsOf } from './bank.js';
import { recordKey, upgrade, addResult, seenItem, skipItem, revealItem, addParts, sheetItem, sheetUse, statusOf, inQuick, historyNote, summarize, cleared, QUICK } from './stats.js';
import { SESSION, PREV, DRILL_SIZE, newSession, restoreSession, hasProgress, mergeSession, deckState, setDraft } from './session.js';
import { renderCard, textHtml } from './cards.js';
import { getBridge } from '../tutor/detect.js';
import { queueRunner } from '../tutor/queue.js';
import { mountQueued } from './tutor.js';
import { setDeskNext } from '../interlude/desk-next.js';
import { tabletLayout } from './tablet.js';

const SIDE_PREF = 'lectern.practice.side'; // 'hidden' after the panel was closed on a wide screen (this device)
const SEGMENTS_MAX = 60;
// the quick decks (stats.js QUICK): their buttons in Topics, and the deck's name in the top bar
const QUICK_BUTTON = { wrong: 'Retry what I got wrong', skipped: 'Skipped', new: 'Not seen yet' };
const QUICK_NAME = { wrong: 'Retry wrong', skipped: 'Skipped', new: 'Not seen yet' };
// a question's status (stats.js STATUS) as a mark: right, wrong (revealed too), skipped, seen; none for new
const MARK = { right: 'ok', wrong: 'bad', revealed: 'bad', skipped: 'skipped', seen: 'seen', new: null };
const MARK_TEXT = { ok: 'right', bad: 'wrong', skipped: 'skipped', seen: 'seen, not answered' };

const ICONS = {
  close: 'M6 6l12 12M18 6L6 18',
  back: 'M14.5 6l-6 6 6 6',
  topics: 'M4 6.5h16M7 12h10M10 17.5h4',
  stats: 'M5 19.5V11M10 19.5V5M15 19.5v-6M20 19.5V8',
  guide: 'M5 4.5h10.5L19 8v11.5H5zM9 10h6M9 13.5h6M9 17h3',
  more: 'M12 5v14M5 12h14',
  flag: 'M6 20.5V4.5M6 5h11l-2 4 2 4H6',
  sheets: 'M8 3.5h8l3 3v12H8zM5 7v13.5h11M11 9h5M11 12h5M11 15h3',
  minus: 'M6 12h12',
};
const glyph = (name, cls = 'ix-icon') => svg('svg', { class: cls, viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, svg('path', { d: ICONS[name] }));

// ---------------------------------------------------------------- styles (other sites load nothing but the module)

// in cascade order (lectern's pages link tutor.css before interlude.css): a missing sheet goes in before the next
// one the page already has, so the order holds wherever a host linked some of them itself
const SHEETS = ['tokens.css', 'tutor.css', 'interlude.css', 'desk-head.css', 'practice.css'];
function ensureStyles() {
  const links = new Map([...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => [l.href, l]));
  const hrefs = SHEETS.map((name) => new URL(`../../css/${name}`, import.meta.url).href);
  const waits = hrefs.map((href, i) => {
    if (links.has(href)) return null;
    const link = el('link', { rel: 'stylesheet', href });
    const next = hrefs.slice(i + 1).map((h) => links.get(h)).find(Boolean);
    const loaded = new Promise((done) => {
      link.addEventListener('load', done, { once: true });
      link.addEventListener('error', done, { once: true });
    });
    if (next) next.before(link);
    else document.head.append(link);
    links.set(href, link);
    return loaded;
  }).filter(Boolean);
  return Promise.race([Promise.all(waits), new Promise((r) => setTimeout(r, 2500))]);
}

const pct = (x) => (x === null || x === undefined ? '–' : `${Math.round(100 * x)}%`);
const clock = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${m}:${String(s % 60).padStart(2, '0')}`;
};
const spent = (ms) => (ms < 60000 ? `${Math.round(ms / 1000)} s` : ms < 3600000 ? `${Math.round(ms / 60000)} min` : `${(ms / 3600000).toFixed(1)} h`);
const newSeed = () => 1 + Math.floor(Math.random() * 2 ** 31);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export async function openPractice(host, { bank, store, exit = { href: '../', label: 'Back' }, topic = null, panel = null, interlude = null, bridge: given }) {
  const [, found] = await Promise.all([ensureStyles(), given === undefined ? getBridge().catch(() => null) : given]);
  const bridge = found ?? null;
  // practice checks queued offline (tutor/queue.js) go out from here too, on any site that opens the view
  if (bridge) queueRunner(store, bridge).register('pt:', mountQueued({ bank, store, bridge }));
  const kb = { onKey: null };
  // older records and the course's own results (store.correct) read in the current form (stats.js upgrade)
  const recordOf = (item) => upgrade(store.get(recordKey(item)), item.generated ? undefined : store.correct(item.id));

  // ---------- session ----------
  const topicsFor = (id) => {
    if (!id) return null;
    if (bank.topicById.has(id)) return [id];
    const inGroup = bank.topics.filter((t) => t.group === id).map((t) => t.id);
    return inGroup.length ? inGroup : null;
  };
  const sameTopics = (a, b) => (a ?? []).slice().sort().join() === (b ?? []).slice().sort().join();

  const fresh = (opts = {}) => newSession(bank, opts, recordOf);
  /** Keeps a deck being replaced, when anything was done in it, as the previous deck. */
  const stash = (s) => hasProgress(s) && store.put(PREV, { ...s });
  const answeredIn = (s) => s.deck.filter((ref) => s.answers[ref]).length;
  const scopeOf = (s) => (!s.topics ? 'All topics' : s.topics.length === 1 ? bank.topicById.get(s.topics[0]).title.replace(/\$/g, '') : `${s.topics.length} topics`);
  const kindOf = (s) => (s.mode === 'exam' ? bank.exam.title : s.quick ? QUICK_NAME[s.quick] : s.drill ? 'Drill' : 'Practice');

  // the saved deck as it was left; a topic or 'all' asked for by the address starts a new one (the old one is kept)
  let session = restoreSession(bank, store.get(SESSION));
  const wanted = topicsFor(topic);
  if (!session) session = fresh({ topics: wanted });
  else if (topic === 'all' || (wanted && !sameTopics(session.topics, wanted))) {
    stash(session);
    session = fresh({ topics: wanted });
  }
  let savedAt = 0; // `at` of the session as this view last saved it: a newer one came from another device
  const save = () => {
    savedAt = store.put(SESSION, { ...session }).at;
  };
  save();

  // ---------- frame ----------
  const root = el('div', { class: 'pv lx-board', role: 'region', 'aria-label': bank.title });
  const eyebrow = el('span', { class: 'pv-eyebrow' });
  const status = el('div', { class: 'pv-status', 'aria-live': 'off' });
  const sideBtns = {
    topics: el('button', { type: 'button', class: 'pv-tool', 'aria-label': 'Topics and modes (t)', title: 'Topics and modes (t)', onclick: () => toggleSide('topics') }, glyph('topics'), el('span', { text: 'Topics' })),
    stats: el('button', { type: 'button', class: 'pv-tool', 'aria-label': 'Performance (s)', title: 'Performance (s)', onclick: () => toggleSide('stats') }, glyph('stats'), el('span', { text: 'Performance' })),
    guide: bank.guide || bank.groups.some((g) => g.guide)
      ? el('button', { type: 'button', class: 'pv-tool', 'aria-label': 'Guide (g)', title: 'Guide (g)', onclick: () => toggleSide('guide') }, glyph('guide'), el('span', { text: 'Guide' }))
      : null,
    sheets: bank.sheets
      ? el('button', { type: 'button', class: 'pv-tool', 'aria-label': `${bank.sheets.title} (h)`, title: `${bank.sheets.title} (h)`, onclick: () => toggleSide('sheets') }, glyph('sheets'), el('span', { text: bank.sheets.title }))
      : null,
  };
  const top = el('header', { class: 'pv-top' },
    el('a', { class: 'pv-exit', href: exit.href, 'aria-label': `Close: back to ${exit.label}` }, glyph('back'), el('span', { text: exit.label })),
    el('div', { class: 'pv-heading' }, eyebrow, el('h1', { class: 'pv-title', text: bank.title })),
    status,
    el('div', { class: 'pv-tools' }, Object.values(sideBtns).filter(Boolean)));
  const strip = el('div', { class: 'pv-strip', role: 'group', 'aria-label': 'Questions' });
  const where = el('p', { class: 'pv-where' });
  const cardHost = el('div', { class: 'pv-card-host' });
  const col = el('div', { class: 'pv-col' }, where, cardHost);
  const main = el('main', { class: 'pv-main', tabindex: '-1' }, col);
  const sideBody = el('div', { class: 'pv-side-body' });
  const sideTabs = el('div', { class: 'pv-side-tabs', role: 'tablist' });
  const side = el('aside', { class: 'pv-side', 'aria-label': 'Practice panel' },
    el('div', { class: 'pv-side-head' }, sideTabs, el('button', { type: 'button', class: 'pv-tool pv-side-close', 'aria-label': 'Hide the panel', title: 'Hide the panel (Escape)', onclick: () => setSide(null) }, glyph('close'))),
    sideBody);
  const scrim = el('div', { class: 'pv-scrim', onclick: () => setSide(null) });
  const prevBtn = button('Previous', { variant: 'ghost', icon: 'prev', class: 'pv-prev', onclick: () => go(session.i - 1) });
  const nextBtn = button('Next', { variant: 'ghost', class: 'pv-next', onclick: () => next() });
  nextBtn.append(icon('next'));
  const moreBtn = button('More like this', { variant: 'ghost', class: 'pv-more', title: 'More like this (m)', onclick: () => more(1) });
  moreBtn.prepend(glyph('more'));
  const more5Btn = button('5 more', { variant: 'ghost', class: 'pv-more5', title: 'Five more like this', onclick: () => more(5) });
  const finishBtn = button('Finish exam', { variant: 'ghost', icon: 'check', class: 'pv-finish', onclick: () => finishExam(false) });
  const keysHint = el('span', { class: 'pv-keys', 'aria-hidden': 'true' });
  const foot = el('footer', { class: 'pv-foot' },
    prevBtn,
    el('div', { class: 'pv-foot-mid' }, moreBtn, more5Btn, finishBtn, keysHint),
    nextBtn);
  root.append(top, strip, el('div', { class: 'pv-body' }, main, scrim, side), foot);
  host.replaceChildren(root);
  document.documentElement.classList.add('pv-open');
  // on a tablet: the desk's layout (the question in a header, its paper filling the screen): practice/tablet.js
  const tablet = tabletLayout(root, {
    onSwitch: () => {
      show();
      onWide();
    },
  });

  // ---------- side panel ----------
  // Wide screens show the panel as a column beside the questions unless it was hidden there (per device); narrow
  // ones open it as a drawer over them. Either closes with its X, Escape, or the open panel's button or key.
  const wideQuery = matchMedia('(min-width: 1180px)');
  // never docked in the tablet's layout: there the panel is a drawer over the paper
  const wide = {
    get matches() {
      return wideQuery.matches && !tablet.active;
    },
    addEventListener: (type, fn) => wideQuery.addEventListener(type, fn),
    removeEventListener: (type, fn) => wideQuery.removeEventListener(type, fn),
  };
  const docked = () => {
    try {
      return localStorage.getItem(SIDE_PREF) !== 'hidden';
    } catch {
      return true;
    }
  };
  let sideTab = null; // the panel open, or null
  let lastTab = panel && sideBtns[panel] ? panel : 'topics'; // what opening it again shows
  let pending = null; // the topics panel's choices until Start

  /** Opens panel `tab` (null closes it). On a wide screen the choice is kept for next time unless `remember` is off. */
  function setSide(tab, { remember = true } = {}) {
    if (wide.matches && remember) {
      try {
        localStorage.setItem(SIDE_PREF, tab ? 'shown' : 'hidden');
      } catch {
        // storage full or off: the panel just shows again next time
      }
    }
    const closing = sideTab && !tab;
    // the learner opening the sheets (not the docked panel coming back by itself) looks something up
    if (tab === 'sheets' && remember && sideTab !== 'sheets') lookedUp();
    sideTab = tab;
    if (tab) lastTab = tab;
    root.classList.toggle('is-side', Boolean(tab));
    for (const [k, b] of Object.entries(sideBtns)) b?.setAttribute('aria-pressed', String(k === tab));
    if (tab) paintSide();
    if (closing && side.contains(document.activeElement)) main.focus({ preventScroll: true });
    if (tab && !wide.matches) requestAnimationFrame(() => side.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true }));
  }
  /** A panel's button or key: opens that panel, or closes it when it is the one open. */
  const toggleSide = (tab) => setSide(tab === sideTab ? null : tab);
  const onWide = () => setSide(wide.matches && docked() ? lastTab : null, { remember: false });
  wide.addEventListener('change', onWide);

  function paintSide() {
    if (!sideTab) return;
    const tabs = [['topics', 'Topics'], ['stats', 'Performance'], sideBtns.guide && ['guide', 'Guide'], sideBtns.sheets && ['sheets', 'Sheets']].filter(Boolean);
    sideTabs.replaceChildren(...tabs.map(([id, label]) => el('button', {
      type: 'button', role: 'tab', class: 'pv-side-tab', 'aria-selected': String(id === sideTab), tabindex: id === sideTab ? '0' : '-1',
      onclick: () => id !== sideTab && setSide(id),
    }, label)));
    sideTabs.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const scroll = sideBody.scrollTop;
    sideBody.replaceChildren(sideTab === 'stats' ? statsPanel() : sideTab === 'guide' ? guidePanel() : sideTab === 'sheets' ? sheetsPanel() : topicsPanel());
    sideBody.scrollTop = scroll;
  }
  // panels that show the same thing on every question: not repainted as the questions change
  const fixedPanel = () => sideTab === 'guide' || sideTab === 'sheets';

  function seg(options, value, onPick, label) {
    return el('div', { class: 'pv-seg', role: 'radiogroup', 'aria-label': label },
      options.map((o) => el('button', {
        type: 'button', role: 'radio', class: 'pv-seg-btn', 'aria-checked': String(o.value === value),
        onclick: () => onPick(o.value),
      }, el('span', { text: o.label }), o.note && el('small', { text: o.note }))));
  }

  function topicsPanel() {
    pending ??= { mode: session.mode, order: session.order ?? 'shuffle', topics: new Set(session.topics ?? bank.topics.map((t) => t.id)) };
    const stats = summarize(bank, recordOf);
    const byTopic = new Map(stats.topics.map((r) => [r.id, r]));
    const repaint = () => paintSide();
    const examCount = () => examDeck(bank, pool(bank, [...pending.topics]), 1).length;
    const count = () => (pending.mode === 'exam' ? examCount() : pool(bank, [...pending.topics]).length);
    const allOn = pending.topics.size === bank.topics.length;
    const setTopics = (ids, on) => {
      for (const id of ids) on ? pending.topics.add(id) : pending.topics.delete(id);
      repaint();
    };
    const row = (t) => {
      const r = byTopic.get(t.id);
      const box = el('input', { type: 'checkbox', class: 'ix-check' });
      box.checked = pending.topics.has(t.id);
      box.addEventListener('change', () => setTopics([t.id], box.checked));
      const gens = bank.generators.filter((g) => g.topic === t.id).length;
      return el('label', { class: 'pv-topic' }, box,
        el('span', { class: 'pv-topic-title' }, el('span', { html: textHtml(bank, t.title, true) }), marks(t.id, r)),
        el('span', { class: 'pv-topic-meta' }, `${r.items}${gens ? ' + new' : ''}`, r.n ? el('b', { text: ` · ${pct(r.acc)}` }) : ''));
    };
    // one mark per question of the topic, in authored order: right, wrong, skipped, seen, not seen
    const marks = (id, r) => r.items > 0 && el('span', {
      class: 'pv-marks',
      role: 'img',
      'aria-label': `${r.marks.right} right, ${r.marks.wrong} wrong, ${r.marks.skipped} skipped, ${r.marks.new} not seen`,
    }, bank.items.filter((x) => x.topic === id).map((x) => {
      const m = MARK[statusOf(recordOf(x))];
      return el('i', { class: [m && `is-${m}`] });
    }));
    const grouped = bank.groups.length
      ? bank.groups.map((g) => {
        const ids = bank.topics.filter((t) => t.group === g.id).map((t) => t.id);
        if (!ids.length) return null;
        const on = ids.filter((id) => pending.topics.has(id)).length;
        const gbox = el('input', { type: 'checkbox', class: 'ix-check' });
        gbox.checked = on === ids.length;
        gbox.indeterminate = on > 0 && on < ids.length;
        gbox.addEventListener('change', () => setTopics(ids, gbox.checked));
        return el('div', { class: 'pv-group' },
          el('label', { class: 'pv-group-head' }, gbox, el('span', { html: textHtml(bank, g.title, true) })),
          bank.topics.filter((t) => t.group === g.id).map(row));
      })
      : [];
    const loose = bank.topics.filter((t) => !t.group).map(row);
    const n = count();
    const start = button(pending.mode === 'exam' ? `Start the exam · ${plural(n, 'question', 'questions')}` : `Start · ${plural(n, 'question', 'questions')}`, {
      variant: 'primary',
      disabled: n === 0,
      onclick: () => begin(fresh({ mode: pending.mode, topics: allOn ? null : [...pending.topics], order: pending.order })),
    });
    start.prepend(pending.mode === 'exam' ? glyph('flag') : icon('next'));
    const gens = generatorsOf(bank, allOn ? null : [...pending.topics]);
    const chosen = pool(bank, [...pending.topics]);
    const quick = QUICK.map((k) => ({ k, items: chosen.filter((x) => inQuick(k, recordOf(x))) }));
    const prev = restoreSession(bank, store.get(PREV));
    return el('div', { class: 'pv-panel' },
      bank.exam && el('section', { class: 'pv-sec' },
        el('h2', { class: 'pv-sec-title', text: 'Mode' }),
        seg([
          { value: 'practice', label: 'Practice', note: 'feedback after each question' },
          { value: 'exam', label: bank.exam.title, note: `${bank.exam.size} questions${bank.exam.minutes ? `, ${bank.exam.minutes} min` : ''}, answers at the end` },
        ], pending.mode, (v) => ((pending.mode = v), repaint()), 'Mode'),
        pending.mode === 'exam' && bank.exam.note && el('p', { class: 'pv-note', html: textHtml(bank, bank.exam.note, true) })),
      pending.mode === 'practice' && el('section', { class: 'pv-sec' },
        el('h2', { class: 'pv-sec-title', text: 'Order' }),
        seg([{ value: 'shuffle', label: 'Shuffled', note: 'options shuffled too' }, { value: 'authored', label: 'In order', note: 'as written' }], pending.order, (v) => ((pending.order = v), repaint()), 'Order')),
      el('section', { class: 'pv-sec' },
        el('div', { class: 'pv-sec-row' },
          el('h2', { class: 'pv-sec-title', text: 'Topics' }),
          button(allOn ? 'None' : 'All topics', { variant: 'quiet', onclick: () => setTopics(bank.topics.map((t) => t.id), !allOn) })),
        grouped, loose),
      el('div', { class: 'pv-start' }, start,
        session.mode === 'practice' && session.order !== 'authored' && !session.drill && !session.quick && button('Reshuffle', { variant: 'ghost', icon: 'dice', onclick: () => begin(fresh({ topics: session.topics, order: 'shuffle' })) })),
      pending.mode === 'practice' && el('section', { class: 'pv-sec' },
        el('h2', { class: 'pv-sec-title', text: 'Quick decks' }),
        el('p', { class: 'pv-note', text: `From the topics ticked above, ${pending.order === 'authored' ? 'in order' : 'shuffled'}.` }),
        el('div', { class: 'pv-quick' }, quick.map(({ k, items }) => button(`${QUICK_BUTTON[k]} · ${items.length}`, {
          variant: 'ghost',
          disabled: !items.length,
          onclick: () => begin(fresh({ topics: allOn ? null : [...pending.topics], order: pending.order, items, quick: k })),
        })))),
      prev && prev.seed !== session.seed && el('section', { class: 'pv-sec' },
        el('h2', { class: 'pv-sec-title', text: 'Previous deck' }),
        el('p', { class: 'pv-note', text: `${kindOf(prev)} · ${scopeOf(prev)} · ${answeredIn(prev)} of ${plural(prev.deck.length, 'question', 'questions')} answered${prev.mode === 'exam' && !prev.exam.done && prev.exam.ends ? ` · ${clock(prev.exam.ends - Date.now())} left` : ''}` }),
        el('div', { class: 'pv-quick' }, button('Back to the previous deck', { variant: 'ghost', icon: 'prev', onclick: () => begin(prev) }))),
      gens.length > 0 && el('section', { class: 'pv-sec' },
        el('h2', { class: 'pv-sec-title', text: 'New questions' }),
        el('p', { class: 'pv-note', text: 'Made fresh each time and checked by the model. They join the deck right after this question.' }),
        el('ul', { class: 'pv-gens' }, gens.map((g) => el('li', { class: 'pv-gen' },
          el('span', { class: 'pv-gen-title' }, el('span', { html: textHtml(bank, g.title, true) }), el('small', { html: textHtml(bank, bank.topicById.get(g.topic).title, true) })),
          el('span', { class: 'pv-gen-btns' },
            button('+1', { variant: 'ghost', disabled: session.mode === 'exam', 'aria-label': `One new: ${g.title}`, onclick: () => addGenerated(g.type, 1) }),
            button('+5', { variant: 'ghost', disabled: session.mode === 'exam', 'aria-label': `Five new: ${g.title}`, onclick: () => addGenerated(g.type, 5) })))))));
  }

  function statsPanel() {
    const s = summarize(bank, recordOf);
    const fact = (value, label) => el('div', { class: 'pv-fact' }, el('b', { text: value }), el('span', { text: label }));
    const trend = (t) => el('span', { class: 'pv-trend', 'aria-label': `last ${t.length}: ${t.filter(Boolean).length} right` }, t.map((x) => el('i', { class: x ? 'is-ok' : 'is-bad' })));
    const row = (r) => el('li', { class: 'pv-stat' },
      el('div', { class: 'pv-stat-head' },
        el('span', { class: 'pv-stat-title', html: textHtml(bank, r.title, true) }),
        el('span', { class: 'pv-stat-n', text: r.n ? `${r.right}/${r.n} · ${pct(r.acc)}` : 'not tried' })),
      r.n > 0 && el('div', { class: 'pv-stat-line' },
        el('span', { class: 'pv-meter' }, el('span', { style: { width: `${Math.round(100 * r.acc)}%` } })),
        trend(r.trend)),
      el('div', { class: 'pv-stat-sub', text: `${counts(r)}${r.ms ? ` · ${spent(r.ms)}` : ''}${bank.groups.length && r.group ? ` · ${bank.groupById.get(r.group)?.title.replace(/\$/g, '') ?? ''}` : ''}` }));
    const use = bank.sheets ? sheetUse(bank, recordOf) : null;
    const pageLabel = new Map(bank.sheets?.sets.flatMap((set) => set.pages.map((p) => [p.id, `${set.title}, ${p.label}`])) ?? []);
    const sheetsSec = use && el('section', { class: 'pv-sec' },
      el('h2', { class: 'pv-sec-title', text: bank.sheets.title }),
      el('p', { class: 'pv-note', text: use.questions ? `Looked at on ${plural(use.questions, 'question', 'questions')} (${plural(use.opens, 'time', 'times')}): what to know cold, or to put on the final's sheets.` : `Not looked at yet. Each question you open the ${bank.sheets.title.toLowerCase()} on is noted here.` }),
      use.questions > 0 && el('ol', { class: 'pv-stats pv-sheet-use' }, use.rows.slice(0, 12).map((r) => el('li', { class: 'pv-stat' },
        el('div', { class: 'pv-stat-head' },
          el('span', { class: 'pv-stat-title', html: textHtml(bank, r.title, true) }),
          el('span', { class: 'pv-stat-n', text: `${r.n}×` })),
        el('div', { class: 'pv-stat-sub', text: [bank.topicById.get(r.topic)?.title.replace(/\$/g, ''), ...Object.keys(r.pages).map((p) => pageLabel.get(p)).filter(Boolean)].filter(Boolean).join(' · ') })))),
      Object.keys(use.pages).length > 0 && el('p', { class: 'pv-note', text: `Pages opened large: ${Object.entries(use.pages).sort((a, b) => b[1] - a[1]).map(([p, n]) => `${pageLabel.get(p) ?? p} ${n}×`).join(', ')}.` }));
    // questions by how they stand: seen of all, then skipped / wrong / right (wrong includes revealed answers)
    const counts = (r) => [`${r.seen} of ${r.items} seen`, r.marks.skipped && `${r.marks.skipped} skipped`, r.marks.wrong && `${r.marks.wrong} wrong`, r.marks.right && `${r.marks.right} right`].filter(Boolean).join(' · ');
    const tried = s.weakest.filter((r) => r.n);
    const untried = s.weakest.filter((r) => !r.n);
    return el('div', { class: 'pv-panel' },
      el('div', { class: 'pv-facts' },
        fact(String(s.total.n), s.total.n === 1 ? 'answer' : 'answers'),
        fact(pct(s.total.acc), 'right'),
        fact(String(s.streak), 'in a row'),
        fact(String(s.today.n), 'today'),
        fact(s.total.ms ? spent(s.total.ms) : '0 min', 'spent')),
      el('p', { class: 'pv-note', text: `Questions: ${counts(s.total)}.` }),
      el('div', { class: 'pv-start' },
        button('Drill my weak topics', { variant: 'primary', icon: 'spark', onclick: () => begin(fresh({ topics: session.topics, drill: true })) }),
        el('p', { class: 'pv-note', text: `${DRILL_SIZE} questions picked by error rate: the topics and questions you miss most come up most.` })),
      el('section', { class: 'pv-sec' },
        el('h2', { class: 'pv-sec-title', text: tried.length ? 'Weakest first' : 'Topics' }),
        el('ol', { class: 'pv-stats' }, tried.map(row)),
        untried.length > 0 && el('h3', { class: 'pv-sec-sub', text: 'Not tried yet' }),
        untried.length > 0 && el('ol', { class: 'pv-stats is-untried' }, untried.map(row))),
      sheetsSec,
      (s.total.n > 0 || s.total.seen > 0) && el('div', { class: 'pv-sec' }, button('Clear practice history', { variant: 'quiet', onclick: clearHistory })));
  }

  function guidePanel() {
    const html = (t) => (bank.format === 'html' ? String(t) : md(t));
    return el('div', { class: 'pv-panel pv-guide' },
      bank.guide && el('div', { class: 'ix-md pv-md', html: html(bank.guide) }),
      bank.groups.filter((g) => g.guide).map((g) => el('details', { class: 'pv-guide-group', open: session.topics?.some((t) => bank.topicById.get(t).group === g.id) || null },
        el('summary', { html: textHtml(bank, g.title, true) }),
        el('div', { class: 'ix-md pv-md', html: html(g.guide) }))));
  }

  // ---------- reference sheets ----------
  let looked = { showing: null, visit: false, pages: new Set() }; // what this showing of the question has noted

  /** The sheets looked at while the question is shown (a page opened large: `page`): its record notes it once each. */
  function lookedUp(page = null) {
    const ref = session.deck[session.i];
    const item = ref && resolve(bank, ref);
    if (!item) return;
    const showing = `${session.i}:${ref}`;
    if (looked.showing !== showing) looked = { showing, visit: false, pages: new Set() };
    const visit = !looked.visit;
    const newPage = page && !looked.pages.has(page) ? page : null;
    if (!visit && !newPage) return;
    looked.visit = true;
    if (newPage) looked.pages.add(newPage);
    store.put(recordKey(item), sheetItem(recordOf(item), { visit, page: newPage }));
  }

  function sheetsPanel() {
    const s = bank.sheets;
    const node = el('div', { class: 'pv-panel pv-sheets' },
      s.note && el('p', { class: 'pv-note', text: s.note }),
      s.sets.map((set) => el('section', { class: 'pv-sec' },
        el('h2', { class: 'pv-sec-title', text: set.title }),
        el('div', { class: 'pv-sheet-pages' }, set.pages.map((p, i) => el('button', {
          type: 'button', class: 'pv-sheet-page', 'aria-label': `${set.title}, ${p.label}: open large`,
          onclick: () => openSheet(set, i),
        }, el('img', { src: p.src, alt: '', width: p.width, height: p.height, loading: 'lazy', decoding: 'async', draggable: 'false' }), el('span', { text: p.label })))))));
    // reading the docked panel (scrolling it, touching it) on a question counts as looking it up too
    for (const type of ['pointerdown', 'wheel']) node.addEventListener(type, () => lookedUp(), { passive: true });
    return node;
  }

  /** A sheet page full screen: pinch, Ctrl + wheel or the buttons zoom; ← → turn pages of its set; Escape closes. */
  function openSheet(set, index) {
    let i = index;
    let zoom = 1; // 1: the page's width fits the screen
    const img = el('img', { class: 'pv-sv-img', alt: '', draggable: 'false' });
    const label = el('span', { class: 'pv-sv-label' });
    const zoomLabel = el('span', { class: 'pv-sv-zoom' });
    const scroller = el('div', { class: 'pv-sv-scroll' }, img);
    const prevP = button('', { variant: 'ghost', icon: 'prev', 'aria-label': 'Previous page', onclick: () => turn(-1) });
    const nextP = button('', { variant: 'ghost', icon: 'next', 'aria-label': 'Next page', onclick: () => turn(1) });
    const tool = (name, aria, fn) => el('button', { type: 'button', class: 'pv-tool', 'aria-label': aria, title: aria, onclick: fn }, glyph(name));
    const view = el('div', { class: 'pv-sv', role: 'dialog', 'aria-modal': 'true', 'aria-label': set.title },
      el('header', { class: 'pv-sv-top' },
        el('span', { class: 'pv-sv-title' }, el('b', { text: set.title }), label),
        el('span', { class: 'pv-sv-tools' }, prevP, nextP, tool('minus', 'Zoom out (−)', () => zoomTo(zoom / 1.4)), zoomLabel, tool('more', 'Zoom in (+)', () => zoomTo(zoom * 1.4)), tool('close', 'Close (Escape)', close))),
      scroller);
    const fitWidth = () => scroller.clientWidth - 2;
    /** Zoom to `z`, keeping the point (cx, cy) of the scroller (its centre by default) where it is. */
    function zoomTo(z, cx = scroller.clientWidth / 2, cy = scroller.clientHeight / 2) {
      const next = Math.min(5, Math.max(1, z));
      const k = next / zoom;
      const x = scroller.scrollLeft + cx;
      const y = scroller.scrollTop + cy;
      zoom = next;
      img.style.width = `${Math.round(fitWidth() * zoom)}px`;
      scroller.scrollLeft = x * k - cx;
      scroller.scrollTop = y * k - cy;
      zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
    }
    function paint() {
      const p = set.pages[i];
      img.src = p.src;
      img.width = p.width;
      img.height = p.height;
      label.textContent = ` · ${p.label}`;
      prevP.disabled = i === 0;
      nextP.disabled = i === set.pages.length - 1;
      zoom = 1;
      img.style.width = `${fitWidth()}px`;
      scroller.scrollTo(0, 0);
      zoomLabel.textContent = '100%';
      lookedUp(p.id);
    }
    function turn(d) {
      if (i + d < 0 || i + d >= set.pages.length) return;
      i += d;
      paint();
    }
    // a finger or the pen drags the page around, two fingers pinch (touch-action: none, practice.css: the browser
    // neither scrolls nor zooms the whole page here); a mouse uses the scrollbars and the wheel
    const touches = new Map();
    let pinch = null;
    scroller.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      scroller.setPointerCapture?.(e.pointerId);
      touches.set(e.pointerId, [e.clientX, e.clientY]);
      if (touches.size === 2) {
        const [a, b] = [...touches.values()];
        pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: zoom };
      }
    });
    scroller.addEventListener('pointermove', (e) => {
      const was = touches.get(e.pointerId);
      if (!was) return;
      touches.set(e.pointerId, [e.clientX, e.clientY]);
      if (touches.size === 1 && !pinch) {
        scroller.scrollLeft -= e.clientX - was[0];
        scroller.scrollTop -= e.clientY - was[1];
        return;
      }
      if (!pinch || touches.size !== 2) return;
      const [a, b] = [...touches.values()];
      const r = scroller.getBoundingClientRect();
      zoomTo(pinch.z * (Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d), (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
    });
    const lift = (e) => {
      touches.delete(e.pointerId);
      if (touches.size < 2) pinch = null;
    };
    scroller.addEventListener('pointerup', lift);
    scroller.addEventListener('pointercancel', lift);
    scroller.addEventListener('wheel', (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const r = scroller.getBoundingClientRect();
      zoomTo(zoom * Math.exp(-e.deltaY / 300), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    // a double tap or double click zooms in there, or back out to the page's width
    scroller.addEventListener('dblclick', (e) => {
      const r = scroller.getBoundingClientRect();
      zoomTo(zoom > 1.2 ? 1 : 2.5, e.clientX - r.left, e.clientY - r.top);
    });
    const onKey = (e) => {
      const act = { Escape: close, ArrowLeft: () => turn(-1), ArrowRight: () => turn(1), '+': () => zoomTo(zoom * 1.4), '=': () => zoomTo(zoom * 1.4), '-': () => zoomTo(zoom / 1.4) }[e.key];
      if (!act) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      act();
    };
    const onResize = () => zoomTo(zoom);
    const opener = document.activeElement;
    function close() {
      removeEventListener('keydown', onKey, true);
      removeEventListener('resize', onResize);
      view.remove();
      opener?.focus?.({ preventScroll: true });
    }
    addEventListener('keydown', onKey, true);
    addEventListener('resize', onResize);
    root.append(view);
    paint();
    view.querySelector('.pv-sv-tools .pv-tool:last-child')?.focus({ preventScroll: true });
  }

  function clearHistory() {
    if (!confirm('Clear your practice history (attempts, accuracy, streaks, what you have seen and skipped) for this review? Questions you got right stay counted on the course pages.')) return;
    for (const [key] of store.entries('pr:')) store.put(key, cleared());
    paintSide();
  }

  // ---------- the deck ----------
  let card = null;
  let shownAt = 0;

  const itemAt = (i) => {
    const ref = session.deck[i];
    const item = resolve(bank, ref);
    return item && (session.order === 'authored' && session.mode === 'practice' && !item.generated ? item : presented(item, session.seed));
  };

  /** Counts an entry in the item's record once: its result, whether its answer was revealed, its parts. */
  function record(ref, entry, ms) {
    const item = resolve(bank, ref);
    if (!item || entry.rec) return;
    const revealed = !entry.ok && (Boolean(entry.shown) || entry.v === 'shown' || (entry.parts ?? []).some((p) => p?.shown));
    let rec = addResult(recordOf(item), entry.ok, { ms, revealed });
    if (item.kind === 'written') rec = addParts(rec, entry.parts, item.parts);
    store.put(recordKey(item), rec);
    if (!item.generated) store.mark(item.id, entry.ok);
    entry.rec = true;
  }

  /** A fixed item's record changed by `fn` (seen, skipped): generated ones share their type's record, kept for answers. */
  function touch(ref, fn) {
    const item = resolve(bank, ref);
    if (item && !item.generated) store.put(recordKey(item), fn(recordOf(item)));
  }

  function onAnswer(ref, entry, { final = true, record: counts = true } = {}) {
    const prev = session.answers[ref] ?? {};
    const merged = { ...prev, ...entry, rec: prev.rec ?? false, pending: counts ? !final : prev.pending ?? false };
    session.answers[ref] = merged;
    delete session.skips[ref];
    if (session.mode === 'practice' && final && counts) record(ref, merged, performance.now() - shownAt);
    // an answer shown after it was counted (a short answer's Show answer after a wrong try)
    if (session.mode === 'practice' && merged.shown && !prev.shown) {
      const item = resolve(bank, ref);
      if (!merged.rec) record(ref, merged, performance.now() - shownAt);
      else if (item) store.put(recordKey(item), revealItem(recordOf(item)));
    }
    save();
    paintTop();
    paintStrip();
    paintFoot();
    // marks, counts and quick decks follow the history (an exam's answers count at the end)
    if (sideTab && !fixedPanel() && session.mode === 'practice') paintSide();
  }

  /**
   * Leaving an item for another (`moving`; closing the view is not leaving it: the session comes back to it): one
   * not answered counts as skipped (practice), a written problem shown but not graded as not yet; exam time adds up.
   */
  function leave(moving = true) {
    const ref = session.deck[session.i];
    if (!ref) return;
    const entry = session.answers[ref];
    if (!entry) {
      if (moving && session.mode === 'practice') {
        session.skips[ref] = 1;
        touch(ref, (rec) => skipItem(rec));
      }
      return;
    }
    if (session.mode === 'exam') entry.ms = (entry.ms ?? 0) + (performance.now() - shownAt);
    if (moving && entry.pending && !entry.rec) {
      entry.pending = false;
      record(ref, entry, performance.now() - shownAt);
    }
  }

  /** A written problem's rubric ticks and open solution, kept for the deck they were made in (`deck`: its seed). */
  function paperState(item, ref) {
    const key = `pw:${item.id}`;
    // kept before decks were noted: it belongs to this deck when the deck has the problem's answer
    const mine = (s) => s && (s.deck === session.seed || (s.deck === undefined && session.answers[ref]));
    return {
      get: () => {
        const s = store.get(key);
        return mine(s) ? s : null;
      },
      put: (patch) => store.put(key, mine(store.get(key)) ? { ...patch, deck: session.seed } : { open: false, rubric: [], ...patch, deck: session.seed }),
    };
  }

  /** The card's answer inputs (short answers, a written problem's typed parts), whose drafts the session keeps. */
  const answerInputs = () => (card ? [...card.node.querySelectorAll('input.pv-in')] : []);

  /** Typed but unchecked answers back in their inputs, as if typed (the card's own handlers run). */
  function restoreDrafts(ref) {
    const drafts = session.drafts[ref];
    if (!drafts) return;
    const inputs = answerInputs();
    for (const [k, text] of Object.entries(drafts)) {
      const input = inputs[Number(k)];
      if (!input || input.disabled || input.readOnly || input.value === text) continue;
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  function show() {
    card?.destroy();
    card = null;
    const i = session.i;
    shownAt = performance.now();
    main.scrollTop = 0;
    if (i >= session.deck.length) {
      results();
    } else {
      const ref = session.deck[i];
      const item = itemAt(i);
      const t = bank.topicById.get(item.topic);
      // what happened with it before (not during an exam, not once answered here: the card shows that)
      const note = !item.generated && session.mode === 'practice' && !session.answers[ref] ? historyNote(recordOf(item)) : '';
      // seen once per showing (a reload or another device showing the same one again does not count)
      const showing = `${i}:${ref}`;
      if (session.counted !== showing) {
        session.counted = showing;
        touch(ref, (rec) => seenItem(rec));
      }
      where.replaceChildren(...[
        el('span', {}, el('b', { text: String(i + 1) }), ` of ${session.deck.length}`),
        el('span', { class: 'pv-where-topic', html: textHtml(bank, t.title, true) }),
        item.generated && el('span', { class: 'pv-new', text: 'new' }),
        note && el('span', { class: 'pv-where-hist', text: note }),
      ].filter(Boolean));
      const mode = session.mode === 'exam' ? (session.exam.done ? 'review' : 'exam') : 'practice';
      card = renderCard(item, {
        bank,
        mode,
        entry: session.answers[ref] ?? null,
        onAnswer: (entry, o) => onAnswer(ref, entry, o),
        state: paperState(item, ref),
        interlude,
        store,
        bridge,
        ...tablet.cardOpts(),
      });
      if (mode !== 'review') restoreDrafts(ref);
      cardHost.replaceChildren(card.node);
      if (viaKeyboard()) card.focus();
    }
    tablet.shown(card);
    paintTop();
    paintStrip();
    paintFoot();
    save();
    if (sideTab && !fixedPanel()) paintSide();
  }

  function go(i) {
    if (i < 0 || i > session.deck.length || i === session.i) return;
    if (session.mode === 'exam' && !session.exam.done && i === session.deck.length) return finishExam(false);
    leave();
    session.i = i;
    show();
  }
  const next = () => go(session.i + 1);

  /** Starts deck `s` (always a deliberate choice); the one it replaces becomes the previous deck. */
  function begin(s) {
    if (session.mode === 'exam' && !session.exam.done && hasProgress(session)
      && !confirm(`Leave the ${bank.exam.title.toLowerCase()} in progress? Its answers are kept${session.exam.ends ? ' and its timer keeps running' : ''}: Topics, Back to the previous deck, returns to it.`)) return;
    leave();
    stash(session);
    session = s;
    pending = null;
    if (!wide.matches) setSide(null);
    show();
    if (sideTab) paintSide();
    tick();
  }

  function insertAfter(refs) {
    if (!refs.length) return;
    const at = Math.min(session.i, session.deck.length - 1);
    const moved = new Set(refs);
    const head = session.deck.slice(0, at + 1);
    const rest = session.deck.slice(at + 1).filter((r) => !moved.has(r));
    session.deck = [...head, ...refs, ...rest];
    go(at + 1);
  }

  function more(n) {
    if (session.mode === 'exam' || session.i >= session.deck.length) return;
    insertAfter(likeThis(bank, itemAt(session.i), session.deck, session.i, n, newSeed()));
  }

  function addGenerated(type, n) {
    if (session.mode === 'exam') return;
    const used = new Set(session.deck);
    const refs = [];
    while (refs.length < n) {
      const ref = genRef(type, newSeed());
      if (!used.has(ref)) refs.push(ref);
    }
    if (session.i >= session.deck.length) {
      session.deck.push(...refs);
      go(session.deck.length - refs.length);
    } else insertAfter(refs);
    if (!wide.matches) setSide(null);
  }

  // ---------- exam ----------
  function finishExam(timeUp) {
    if (session.mode !== 'exam' || session.exam.done) return;
    const open = session.deck.filter((ref) => !session.answers[ref]).length;
    if (!timeUp && open && !confirm(`Finish the exam? ${plural(open, 'question is', 'questions are')} not answered yet (counted wrong).`)) return;
    leave();
    for (const ref of session.deck) {
      const entry = session.answers[ref];
      if (entry) record(ref, entry, entry.ms ?? 0);
      else touch(ref, (rec) => skipItem(rec));
    }
    session.exam.done = true;
    session.exam.finished = Date.now();
    session.exam.timeUp = timeUp;
    session.i = session.deck.length;
    show();
  }

  function tick() {
    clearInterval(tick.h);
    if (session.mode !== 'exam' || session.exam.done || !session.exam.ends) return;
    const run = () => {
      const left = session.exam.ends - Date.now();
      if (left <= 0) {
        clearInterval(tick.h);
        finishExam(true);
      } else paintTop();
    };
    tick.h = setInterval(run, 1000);
    run();
  }

  // ---------- results ----------
  function results() {
    const exam = session.mode === 'exam';
    const refs = session.deck;
    const entries = refs.map((ref) => ({ ref, item: resolve(bank, ref), e: session.answers[ref] }));
    const done = entries.filter((x) => x.e && (x.e.rec || exam));
    const right = entries.filter((x) => x.e?.ok);
    const missed = entries.filter((x) => !x.e?.ok);
    const total = exam ? refs.length : done.length;
    const byTopic = new Map();
    for (const x of exam ? entries : done) {
      const t = byTopic.get(x.item.topic) ?? { n: 0, right: 0 };
      t.n++;
      if (x.e?.ok) t.right++;
      byTopic.set(x.item.topic, t);
    }
    const need = exam && bank.exam.pass ? Math.ceil((bank.exam.pass / bank.exam.size) * refs.length) : null;
    const passed = need !== null && right.length >= need;
    where.replaceChildren(el('span', { text: exam ? `${bank.exam.title} finished${session.exam.timeUp ? ': time is up' : ''}` : 'End of the deck' }));
    const reviewBox = el('div', { class: 'pv-review' });
    const reviewBtn = exam && missed.length > 0 && button(missed.length === 1 ? 'Go through the one you missed' : `Go through the ${missed.length} you missed`, {
      variant: 'ghost',
      icon: 'eye',
      onclick: () => {
        reviewBtn.remove();
        reviewBox.replaceChildren(...missed.map((x) => {
          const c = renderCard(itemAt(refs.indexOf(x.ref)), { bank, mode: 'review', entry: x.e ?? null, onAnswer: () => {}, state: { get: () => null, put: () => {} }, store, bridge });
          reviewCards.push(c);
          return el('div', { class: 'pv-review-item' }, el('p', { class: 'pv-where' }, el('span', {}, el('b', { text: String(refs.indexOf(x.ref) + 1) }), ` of ${refs.length}`), el('span', { class: 'pv-where-topic', html: textHtml(bank, bank.topicById.get(x.item.topic).title, true) })), c.node);
        }));
      },
    });
    const retry = missed.filter((x) => exam || x.e).map((x) => x.ref);
    cardHost.replaceChildren(el('section', { class: 'pv-results', 'aria-label': 'Results' },
      el('p', { class: 'pv-score' }, el('b', { text: String(right.length) }), ` / ${total}`),
      need !== null && el('p', { class: ['pv-pass', passed ? 'is-ok' : 'is-bad'], text: passed ? `At or above the line: ${bank.exam.pass} of ${bank.exam.size}.` : `Below the line: ${bank.exam.pass} of ${bank.exam.size} (${need} here).` }),
      el('p', { class: 'pv-note', text: total ? `${pct(right.length / total)} right${exam ? '' : ` of the ${plural(total, 'question', 'questions')} answered in this deck`}.` : 'Nothing answered in this deck.' }),
      byTopic.size > 1 && el('table', { class: 'pv-table' },
        el('thead', {}, el('tr', {}, el('th', { text: 'Topic' }), el('th', { text: 'Right' }))),
        el('tbody', {}, [...byTopic].map(([id, t]) => el('tr', {}, el('td', { html: textHtml(bank, bank.topicById.get(id).title, true) }), el('td', { text: `${t.right} / ${t.n}` }))))),
      el('div', { class: 'pv-results-btns' },
        retry.length > 0 && button(`Retry the ${retry.length} missed`, { variant: 'ghost', icon: 'prev', onclick: () => begin(fresh({ topics: session.topics, deck: retry })) }),
        button('Drill my weak topics', { variant: 'ghost', icon: 'spark', onclick: () => begin(fresh({ topics: session.topics, drill: true })) }),
        exam
          ? button(`New ${bank.exam.title.toLowerCase()}`, { variant: 'primary', icon: 'dice', onclick: () => begin(fresh({ mode: 'exam', topics: session.topics })) })
          : button('Reshuffle', { variant: 'primary', icon: 'dice', onclick: () => begin(fresh({ topics: session.topics })) })),
      reviewBtn,
      reviewBox));
  }
  const reviewCards = [];

  // ---------- painting ----------
  function paintTop() {
    const exam = session.mode === 'exam';
    eyebrow.textContent = [bank.subtitle, kindOf(session), scopeOf(session)].filter(Boolean).join(' · ');
    const answered = session.deck.filter((ref) => session.answers[ref]).length;
    const right = session.deck.filter((ref) => session.answers[ref]?.ok).length;
    if (exam && !session.exam.done) {
      const left = session.exam.ends ? session.exam.ends - Date.now() : null;
      status.replaceChildren(...[
        el('span', { text: `${answered}/${session.deck.length} answered` }),
        left !== null && el('b', { class: ['pv-timer', left < 5 * 60000 && 'is-low'], 'aria-label': `${clock(left)} left`, text: clock(left) }),
      ].filter(Boolean));
    } else {
      status.replaceChildren(el('span', {}, el('b', { text: String(right) }), ` right · ${answered}/${session.deck.length}`));
    }
  }

  /** How a question not touched in this deck stood before (practice): its mark, or null. */
  function before(ref) {
    if (session.mode !== 'practice') return null;
    const item = resolve(bank, ref);
    return item && !item.generated ? MARK[statusOf(recordOf(item))] : null;
  }

  function paintStrip() {
    const n = session.deck.length;
    if (n > SEGMENTS_MAX) {
      const answered = session.deck.filter((ref) => session.answers[ref]).length;
      strip.className = 'pv-strip is-bar';
      strip.replaceChildren(el('span', { class: 'pv-bar', role: 'progressbar', 'aria-label': 'Answered', 'aria-valuemin': '0', 'aria-valuemax': String(n), 'aria-valuenow': String(answered) },
        el('span', { style: { width: `${(100 * answered) / n}%` } }),
        el('i', { style: { left: `${(100 * Math.min(session.i, n)) / n}%` } })));
      return;
    }
    strip.className = 'pv-strip';
    strip.replaceChildren(...session.deck.map((ref, k) => {
      const st = deckState(session, ref);
      const was = st === 'new' ? before(ref) : null;
      return el('button', {
        type: 'button',
        class: ['pv-seg-dot', `is-${st}`, was && was !== 'seen' && `was-${was}`, k === session.i && 'is-current'],
        'aria-label': `Question ${k + 1}: ${{ new: 'not answered', answered: 'answered', ok: 'right', bad: 'not right', skipped: 'skipped' }[st]}${was ? `; before: ${MARK_TEXT[was]}` : ''}`,
        'aria-current': k === session.i ? 'step' : null,
        onclick: () => go(k),
      });
    }));
  }

  function paintFoot() {
    const i = session.i;
    const atEnd = i >= session.deck.length;
    const exam = session.mode === 'exam' && !session.exam.done;
    prevBtn.disabled = i === 0;
    nextBtn.hidden = atEnd;
    const last = i === session.deck.length - 1;
    nextBtn.querySelector('span').textContent = exam && last ? 'Finish' : last ? 'Results' : 'Next';
    const answered = !atEnd && (card?.answered || Boolean(session.answers[session.deck[i]]));
    nextBtn.classList.toggle('ix-btn-primary', answered);
    nextBtn.classList.toggle('ix-btn-ghost', !answered);
    finishBtn.hidden = !exam;
    const canMore = session.mode === 'practice' && !atEnd && likeThis(bank, itemAt(i), session.deck, i, 1, 1).length > 0;
    moreBtn.hidden = more5Btn.hidden = session.mode !== 'practice' || atEnd;
    moreBtn.disabled = more5Btn.disabled = !canMore;
    const item = !atEnd && itemAt(i);
    keysHint.textContent = !item ? '' : item.kind === 'choice' && !card?.answered ? `1–${item.choices.length} answer · ← → move` : '↵ next · ← → move';
    tablet.paint(card);
  }

  // ---------- keys ----------
  kb.onKey = (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || !root.isConnected) return;
    const t = e.target;
    if (e.key === 'Escape') {
      if (sideTab && !t.closest?.('.ink')) {
        e.preventDefault();
        setSide(null);
        sideBtns.topics.focus({ preventScroll: true });
      }
      return;
    }
    if (t.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"], .ink, .ix-paperbox')) return;
    if (sideTab && !wide.matches && side.contains(t)) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const item = session.i < session.deck.length ? itemAt(session.i) : null;
    const nChoices = item?.kind === 'choice' ? item.choices.length : 0;
    let k = -1;
    if (/^[1-9]$/.test(key)) k = Number(key) - 1;
    else if (key.length === 1 && key >= 'a' && key <= 'i' && !e.shiftKey) k = key.charCodeAt(0) - 97;
    if (k >= 0 && k < nChoices) {
      if (card?.pick(k)) e.preventDefault();
      return;
    }
    if (key === 'Enter') {
      if (t.closest?.('button, a, summary, label')) return;
      e.preventDefault();
      if (card?.enter()) return;
      next();
      return;
    }
    const act = { ArrowRight: next, ArrowLeft: () => go(session.i - 1), m: () => more(1), t: () => toggleSide('topics'), s: () => toggleSide('stats'), g: () => sideBtns.guide && toggleSide('guide'), h: () => sideBtns.sheets && toggleSide('sheets') }[key];
    if (act && !e.shiftKey) {
      e.preventDefault();
      act();
    }
  };
  addEventListener('keydown', kb.onKey);

  // a click inside the card (a hint, a solution) can change what Next means
  const onCardClick = () => requestAnimationFrame(() => root.isConnected && paintFoot());
  cardHost.addEventListener('click', onCardClick);
  // what is typed in an answer input stays with the session until it is checked (restoreDrafts); an exam's typed
  // answers are its entries already
  const onDraft = (e) => {
    const k = answerInputs().indexOf(e.target);
    if (k < 0 || session.mode === 'exam' || session.i >= session.deck.length) return;
    setDraft(session, session.deck[session.i], k, e.target.value);
    save();
  };
  cardHost.addEventListener('input', onDraft);

  /** A newer session saved by another device (or tab): taken over, with what only this one had merged in. */
  function adopt() {
    const raw = store.get(SESSION);
    if (!raw || (raw.at ?? 0) <= savedAt) return false;
    savedAt = raw.at;
    const remote = restoreSession(bank, raw);
    if (!remote) return false;
    session = mergeSession(session, remote);
    pending = null;
    show();
    tick();
    if (sideTab) paintSide();
    return true;
  }
  const off = store.onChange?.(() => root.isConnected && !adopt() && sideTab && !fixedPanel() && paintSide());

  // the hub's study time (resume.js) counts this as practice while the view is open
  globalThis.learnStudy?.kind('practice');
  // the tablet's desk shows Next on every question's paper while the view is open
  setDeskNext(() => next());
  await tablet.ready();
  setSide(panel ? lastTab : wide.matches && docked() ? lastTab : null, { remember: false });
  show();
  tick();

  return {
    destroy() {
      globalThis.learnStudy?.kind('lesson');
      setDeskNext(null);
      leave(false);
      save();
      clearInterval(tick.h);
      removeEventListener('keydown', kb.onKey);
      cardHost.removeEventListener('input', onDraft);
      wide.removeEventListener('change', onWide);
      tablet.destroy();
      off?.();
      card?.destroy();
      reviewCards.forEach((c) => c.destroy());
      document.documentElement.classList.remove('pv-open');
      root.remove();
    },
  };
}
