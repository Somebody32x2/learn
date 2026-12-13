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
 *     bridge     the tutor bridge (tutor/detect.js getBridge(), looked up when not given): every question's 'Check my
 *                working' and 'Talk it through' (practice/tutor.js); null (public): Work on paper only
 *
 * The session (`pv:session`): { mode: 'practice' | 'exam', topics: [id] | null, order: 'shuffle' | 'authored',
 * seed, deck: [ref], i, answers: { ref: { v, ok, shown?, rec?, ms? } }, exam: { started, ends, done } | null,
 * drill? }. i === deck.length is the end (results). Records per item: stats.js (`pr:` keys); a fixed item's result
 * also goes to store.mark(item id, ok) (true sticks), as the lectures' practice does.
 *
 * Keys (outside text fields): 1–9 or a–f answer · Enter checks, then goes on · ← → move · m more like this ·
 * t topics · s performance · g guide (the open panel's key hides it again) · Escape closes the panel.
 */
import { el, svg } from '../core/dom.js';
import { md } from '../core/md.js';
import { button, icon, viaKeyboard } from '../interlude/common.js';
import { resolve, pool, deckOf, examDeck, drillDeck, presented, likeThis, genRef, generatorsOf } from './bank.js';
import { recordKey, addResult, summarize } from './stats.js';
import { renderCard, textHtml } from './cards.js';
import { getBridge } from '../tutor/detect.js';

const SESSION = 'pv:session';
const SIDE_PREF = 'lectern.practice.side'; // 'hidden' after the panel was closed on a wide screen (this device)
const DRILL_SIZE = 20;
const SEGMENTS_MAX = 60;

const ICONS = {
  close: 'M6 6l12 12M18 6L6 18',
  back: 'M14.5 6l-6 6 6 6',
  topics: 'M4 6.5h16M7 12h10M10 17.5h4',
  stats: 'M5 19.5V11M10 19.5V5M15 19.5v-6M20 19.5V8',
  guide: 'M5 4.5h10.5L19 8v11.5H5zM9 10h6M9 13.5h6M9 17h3',
  more: 'M12 5v14M5 12h14',
  flag: 'M6 20.5V4.5M6 5h11l-2 4 2 4H6',
};
const glyph = (name, cls = 'ix-icon') => svg('svg', { class: cls, viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, svg('path', { d: ICONS[name] }));

// ---------------------------------------------------------------- styles (other sites load nothing but the module)

// in cascade order (lectern's pages link tutor.css before interlude.css): a missing sheet goes in before the next
// one the page already has, so the order holds wherever a host linked some of them itself
const SHEETS = ['tokens.css', 'tutor.css', 'interlude.css', 'practice.css'];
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
  const kb = { onKey: null };
  const recordOf = (item) => {
    const rec = store.get(recordKey(item));
    if (rec?.n) return rec;
    if (item.generated) return null;
    const legacy = store.correct(item.id);
    return legacy === undefined ? null : { n: 1, right: legacy ? 1 : 0, ms: 0, hist: [] };
  };

  // ---------- session ----------
  const topicsFor = (id) => {
    if (!id) return null;
    if (bank.topicById.has(id)) return [id];
    const inGroup = bank.topics.filter((t) => t.group === id).map((t) => t.id);
    return inGroup.length ? inGroup : null;
  };
  const sameTopics = (a, b) => (a ?? []).slice().sort().join() === (b ?? []).slice().sort().join();

  function fresh({ mode = 'practice', topics = null, order = 'shuffle', deck = null, drill = false } = {}) {
    const seed = newSeed();
    const items = pool(bank, topics);
    const exam = mode === 'exam' && bank.exam;
    return {
      v: 1,
      mode: exam ? 'exam' : 'practice',
      topics,
      order,
      seed,
      drill,
      deck: deck ?? (exam ? examDeck(bank, items, seed) : drill ? drillDeck(bank, items, recordOf, { seed, size: DRILL_SIZE }) : deckOf(bank, items, { order, seed })),
      i: 0,
      answers: {},
      exam: exam ? { started: Date.now(), ends: bank.exam.minutes ? Date.now() + bank.exam.minutes * 60000 : null, done: false } : null,
    };
  }

  function valid(s) {
    if (!s || s.v !== 1 || !Array.isArray(s.deck) || !s.deck.length || typeof s.answers !== 'object' || s.answers === null) return false;
    if (s.mode === 'exam' && (!bank.exam || !s.exam)) return false;
    if (s.topics && !s.topics.every((t) => bank.topicById.has(t))) return false;
    return s.deck.every((ref) => resolve(bank, ref));
  }

  let session = store.get(SESSION);
  const wanted = topicsFor(topic);
  const everything = topic === 'all';
  if (!valid(session) || everything || (wanted && !sameTopics(session.topics, wanted))) session = fresh({ topics: wanted });
  session.i = Math.max(0, Math.min(session.deck.length, session.i | 0));
  const save = () => store.put(SESSION, { ...session });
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

  // ---------- side panel ----------
  // Wide screens show the panel as a column beside the questions unless it was hidden there (per device); narrow
  // ones open it as a drawer over them. Either closes with its X, Escape, or the open panel's button or key.
  const wide = matchMedia('(min-width: 1180px)');
  const docked = () => {
    try {
      return localStorage.getItem(SIDE_PREF) !== 'hidden';
    } catch {
      return true;
    }
  };
  let sideTab = null; // the panel open, or null
  let lastTab = panel && (panel !== 'guide' || sideBtns.guide) ? panel : 'topics'; // what opening it again shows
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
    const tabs = [['topics', 'Topics'], ['stats', 'Performance'], sideBtns.guide && ['guide', 'Guide']].filter(Boolean);
    sideTabs.replaceChildren(...tabs.map(([id, label]) => el('button', {
      type: 'button', role: 'tab', class: 'pv-side-tab', 'aria-selected': String(id === sideTab), tabindex: id === sideTab ? '0' : '-1',
      onclick: () => id !== sideTab && setSide(id),
    }, label)));
    const scroll = sideBody.scrollTop;
    sideBody.replaceChildren(sideTab === 'stats' ? statsPanel() : sideTab === 'guide' ? guidePanel() : topicsPanel());
    sideBody.scrollTop = scroll;
  }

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
        el('span', { class: 'pv-topic-title', html: textHtml(bank, t.title, true) }),
        el('span', { class: 'pv-topic-meta' }, `${r.items}${gens ? ' + new' : ''}`, r.n ? el('b', { text: ` · ${pct(r.acc)}` }) : ''));
    };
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
        session.mode === 'practice' && session.order !== 'authored' && !session.drill && button('Reshuffle', { variant: 'ghost', icon: 'dice', onclick: () => begin(fresh({ topics: session.topics, order: 'shuffle' })) })),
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
      el('div', { class: 'pv-stat-sub', text: `${r.seen} of ${r.items} tried${r.ms ? ` · ${spent(r.ms)}` : ''}${bank.groups.length && r.group ? ` · ${bank.groupById.get(r.group)?.title.replace(/\$/g, '') ?? ''}` : ''}` }));
    const tried = s.weakest.filter((r) => r.n);
    const untried = s.weakest.filter((r) => !r.n);
    return el('div', { class: 'pv-panel' },
      el('div', { class: 'pv-facts' },
        fact(String(s.total.n), s.total.n === 1 ? 'answer' : 'answers'),
        fact(pct(s.total.acc), 'right'),
        fact(String(s.streak), 'in a row'),
        fact(String(s.today.n), 'today'),
        fact(s.total.ms ? spent(s.total.ms) : '0 min', 'spent')),
      el('div', { class: 'pv-start' },
        button('Drill my weak topics', { variant: 'primary', icon: 'spark', onclick: () => begin(fresh({ topics: session.topics, drill: true })) }),
        el('p', { class: 'pv-note', text: `${DRILL_SIZE} questions picked by error rate: the topics and questions you miss most come up most.` })),
      el('section', { class: 'pv-sec' },
        el('h2', { class: 'pv-sec-title', text: tried.length ? 'Weakest first' : 'Topics' }),
        el('ol', { class: 'pv-stats' }, tried.map(row)),
        untried.length > 0 && el('h3', { class: 'pv-sec-sub', text: 'Not tried yet' }),
        untried.length > 0 && el('ol', { class: 'pv-stats is-untried' }, untried.map(row))),
      s.total.n > 0 && el('div', { class: 'pv-sec' }, button('Clear practice history', { variant: 'quiet', onclick: clearHistory })));
  }

  function guidePanel() {
    const html = (t) => (bank.format === 'html' ? String(t) : md(t));
    return el('div', { class: 'pv-panel pv-guide' },
      bank.guide && el('div', { class: 'ix-md pv-md', html: html(bank.guide) }),
      bank.groups.filter((g) => g.guide).map((g) => el('details', { class: 'pv-guide-group', open: session.topics?.some((t) => bank.topicById.get(t).group === g.id) || null },
        el('summary', { html: textHtml(bank, g.title, true) }),
        el('div', { class: 'ix-md pv-md', html: html(g.guide) }))));
  }

  function clearHistory() {
    if (!confirm('Clear your practice history (attempts, accuracy, streaks) for this review? Questions you got right stay counted on the course pages.')) return;
    for (const [key] of store.entries('pr:')) store.put(key, { n: 0, right: 0, ms: 0, hist: [] });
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

  function record(ref, entry, ms) {
    const item = resolve(bank, ref);
    if (!item || entry.rec) return;
    store.put(recordKey(item), addResult(recordOf(item), entry.ok, { ms }));
    if (!item.generated) store.mark(item.id, entry.ok);
    entry.rec = true;
  }

  function onAnswer(ref, entry, { final = true, record: counts = true } = {}) {
    const prev = session.answers[ref] ?? {};
    const merged = { ...prev, ...entry, rec: prev.rec ?? false, pending: counts ? !final : prev.pending ?? false };
    session.answers[ref] = merged;
    if (session.mode === 'practice' && final && counts) record(ref, merged, performance.now() - shownAt);
    save();
    paintTop();
    paintStrip();
    paintFoot();
    if (sideTab === 'stats') paintSide();
  }

  /** Leaving an item: a written problem shown but not graded counts as not yet; exam time is added up. */
  function leave() {
    const ref = session.deck[session.i];
    const entry = ref && session.answers[ref];
    if (!entry) return;
    if (session.mode === 'exam') entry.ms = (entry.ms ?? 0) + (performance.now() - shownAt);
    if (entry.pending && !entry.rec) {
      entry.pending = false;
      record(ref, entry, performance.now() - shownAt);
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
      where.replaceChildren(...[
        el('span', {}, el('b', { text: String(i + 1) }), ` of ${session.deck.length}`),
        el('span', { class: 'pv-where-topic', html: textHtml(bank, t.title, true) }),
        item.generated && el('span', { class: 'pv-new', text: 'new' }),
      ].filter(Boolean));
      const mode = session.mode === 'exam' ? (session.exam.done ? 'review' : 'exam') : 'practice';
      card = renderCard(item, {
        bank,
        mode,
        entry: session.answers[ref] ?? null,
        onAnswer: (entry, o) => onAnswer(ref, entry, o),
        onNext: () => next(),
        state: { get: () => store.get(`pw:${item.id}`), put: (patch) => store.put(`pw:${item.id}`, patch) },
        interlude,
        store,
        bridge,
      });
      cardHost.replaceChildren(card.node);
      if (viaKeyboard()) card.focus();
    }
    paintTop();
    paintStrip();
    paintFoot();
    save();
  }

  function go(i) {
    if (i < 0 || i > session.deck.length || i === session.i) return;
    if (session.mode === 'exam' && !session.exam.done && i === session.deck.length) return finishExam(false);
    leave();
    session.i = i;
    show();
  }
  const next = () => go(session.i + 1);

  function begin(s) {
    leave();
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
    const t = session.topics;
    const scope = !t ? 'All topics' : t.length === 1 ? bank.topicById.get(t[0]).title.replace(/\$/g, '') : `${t.length} topics`;
    eyebrow.textContent = [bank.subtitle, exam ? bank.exam.title : session.drill ? 'Drill' : 'Practice', scope].filter(Boolean).join(' · ');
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

  function segState(ref) {
    const e = session.answers[ref];
    if (!e) return 'new';
    if (session.mode === 'exam' && !session.exam.done) return 'answered';
    if (e.pending) return 'answered';
    return e.ok ? 'ok' : 'bad';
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
    strip.replaceChildren(...session.deck.map((ref, k) => el('button', {
      type: 'button',
      class: ['pv-seg-dot', `is-${segState(ref)}`, k === session.i && 'is-current'],
      'aria-label': `Question ${k + 1}: ${{ new: 'not answered', answered: 'answered', ok: 'right', bad: 'not right' }[segState(ref)]}`,
      'aria-current': k === session.i ? 'step' : null,
      onclick: () => go(k),
    })));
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
    const act = { ArrowRight: next, ArrowLeft: () => go(session.i - 1), m: () => more(1), t: () => toggleSide('topics'), s: () => toggleSide('stats'), g: () => sideBtns.guide && toggleSide('guide') }[key];
    if (act && !e.shiftKey) {
      e.preventDefault();
      act();
    }
  };
  addEventListener('keydown', kb.onKey);

  // a click inside the card (a hint, a solution) can change what Next means
  const onCardClick = () => requestAnimationFrame(() => root.isConnected && paintFoot());
  cardHost.addEventListener('click', onCardClick);
  const off = store.onChange?.(() => root.isConnected && sideTab && paintSide());

  // the hub's study time (resume.js) counts this as practice while the view is open
  globalThis.learnStudy?.kind('practice');
  setSide(panel ? lastTab : wide.matches && docked() ? lastTab : null, { remember: false });
  show();
  tick();

  return {
    destroy() {
      globalThis.learnStudy?.kind('lesson');
      leave();
      save();
      clearInterval(tick.h);
      removeEventListener('keydown', kb.onKey);
      wide.removeEventListener('change', onWide);
      off?.();
      card?.destroy();
      reviewCards.forEach((c) => c.destroy());
      document.documentElement.classList.remove('pv-open');
      root.remove();
    },
  };
}
