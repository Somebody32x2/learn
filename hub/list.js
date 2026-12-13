/**
 * The class list and the sheet. Each row: the mark of the class's current scene (a button that puts the class on
 * the board), its course code, its name (the link that opens the class; it covers the whole row) and its size, which
 * opens the sheet with its lectures (lectern courses, from <slug>/course.js) or its topics, the checkpoints solved
 * and the spaced-review items due in each, and the controls that save it for offline use. The same sheet shows
 * Downloads: every class with its offline controls, and Download all / Update all / Remove all.
 *
 *   createSheet(dialog) → { open(s, from), downloads(subjects, from) }
 */
import { colorOf, classUrl, lectureUrl, code, esc, sizeOf, solved, due, loadCourse } from './classes.js';
import { mountAll, mountOffline, savedOf, subscribe } from './offline.js';
import { studyTime, studyText } from './study.js';

const chevron = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" /></svg>';
const sum = (s, count) => (s.topics ?? []).reduce((a, t) => a + count(t.storage), 0);

/** a row's size: its lectures or chapters, what is due, and whether it is saved for offline use */
function rowSize(s) {
  const d = sum(s, due);
  return [sizeOf(s) || 'Contents', d > 0 && `${d} due`, savedOf(s.slug) && 'saved'].filter(Boolean).join(' \u00b7 ');
}
const moreLabel = (s, size) => `${size}: what is in ${s.title}`;

export function renderRows(ol, subjects) {
  ol.style.setProperty('--rows', Math.ceil(subjects.length / 2));
  ol.innerHTML = subjects
    .map((s, i) => {
      const size = rowSize(s);
      return `
  <li class="row" data-i="${i}" style="--c:${colorOf(s)}">
    <button class="row-mark" type="button" aria-pressed="false" aria-label="Show ${esc(s.short ?? s.title)} on the board"></button>
    <div class="row-main">
      <p class="row-code">${esc(code(s))}</p>
      <a class="row-title" href="${esc(classUrl(s))}">${esc(s.title)}</a>
      ${s.line ? `<p class="row-line">${esc(s.line)}</p>` : ''}
    </div>
    <button class="row-more" type="button" aria-haspopup="dialog" aria-label="${esc(moreLabel(s, size))}"><span>${esc(size)}</span>${chevron}</button>
  </li>`;
    })
    .join('');
  // a class saved or removed says so on its row
  subscribe(() => {
    subjects.forEach((s, i) => {
      const btn = ol.children[i]?.querySelector('.row-more');
      const size = rowSize(s);
      if (!btn || btn.firstElementChild.textContent === size) return;
      btn.firstElementChild.textContent = size;
      btn.setAttribute('aria-label', moreLabel(s, size));
    });
  });
}

/** put a scene's mark in a row; `draw` replays it stroke by stroke */
export function setMark(li, svg, draw = false) {
  const btn = li.querySelector('.row-mark');
  if (btn.dataset.svg !== svg) {
    btn.innerHTML = svg;
    btn.dataset.svg = svg;
    // a class's 160 × 72 `art` (its default scene) keeps its stroke weight at the row's size
    btn.classList.toggle('is-art', !svg.includes('viewBox="0 0 60 36"'));
    btn.querySelectorAll('path, circle, rect, line, ellipse, polyline, polygon').forEach((el, k) => {
      el.setAttribute('pathLength', '1');
      el.style.setProperty('--k', k);
    });
  }
  if (draw) { li.classList.remove('is-drawing'); void li.offsetWidth; li.classList.add('is-drawing'); }
}

/* ---------- details sheet ---------- */

function topicList(topics) {
  return `<ul class="sheet-topics">${topics
    .map((t) => {
      const n = solved(t.storage), d = due(t.storage);
      const meta = [t.meta, n > 0 && `${n} solved`, d > 0 && `${d} due`].filter(Boolean).join(' \u00b7 ');
      return `<li><a href="${esc(t.href)}"><span class="t-title">${esc(t.title)}</span><span class="min">${esc(meta)}</span></a>${t.blurb ? `<p>${esc(t.blurb)}</p>` : ''}</li>`;
    })
    .join('')}</ul>`;
}

function lectureList(s, course) {
  let n = 0;
  return course.units
    .map(
      (u) => `
      <section class="sheet-unit">
        <h3>${esc(u.title)} <span>${u.lectures.length}</span></h3>
        <ol>${u.lectures
          .map((l) => `<li><a href="${esc(lectureUrl(s, l.id))}"><span class="l-n">${++n}</span><span class="l-title">${esc(l.title)}</span>${l.minutes ? `<span class="min">${l.minutes} min</span>` : ''}</a></li>`)
          .join('')}</ol>
      </section>`,
    )
    .join('');
}

const closeButton = '<button class="sheet-close" type="button" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg></button>';

export function createSheet(dialog) {
  let opener = null, token = 0, mounted = [];
  const unmount = () => {
    for (const m of mounted) m.destroy();
    mounted = [];
  };
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('.sheet-close')) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('has-sheet');
    unmount();
    opener?.focus();
  });
  const show = () => {
    dialog.setAttribute('aria-labelledby', 'sheet-title');
    document.documentElement.classList.add('has-sheet');
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('.sheet-close').focus();
  };

  async function open(s, from) {
    const mine = ++token;
    opener = from;
    const course = await loadCourse(s); // null unless a lectern course
    if (mine !== token) return;
    // a lectern course lists its lectures; its other topics (problem bank, lab tools) become links under the button
    const self = classUrl(s);
    const n = sum(s, solved), d = sum(s, due);
    const links = [
      s.review && { title: d > 0 ? `Review what is due (${d})` : 'Review what is due', href: s.review },
      ...(course ? (s.topics ?? []).filter((t) => t.href !== self) : []),
    ].filter(Boolean);
    const body = course
      ? `<h3 class="sheet-h">Lectures</h3>${lectureList(s, course)}`
      : `<h3 class="sheet-h">Topics</h3>${topicList(s.topics ?? [])}`;
    const time = studyTime((key) => localStorage.getItem(key), [s]).bySlug[s.slug];
    const studied = time && [time.today.total && `today ${studyText(time.today)}`, `this week ${studyText(time.week)}`].filter(Boolean).join(' · ');
    dialog.style.setProperty('--c', colorOf(s));
    dialog.innerHTML = `
    <div class="sheet-in">
      <header class="sheet-head">
        <p class="sheet-code">${esc(code(s))}</p>
        <h2 id="sheet-title">${esc(s.title)}</h2>
        ${closeButton}
      </header>
      ${s.blurb ? `<p class="sheet-blurb">${esc(s.blurb)}</p>` : ''}
      <p class="sheet-facts">${esc([sizeOf(s), course && n > 0 && `${n} solved`].filter(Boolean).join(' \u00b7 '))}</p>
      ${studied ? `<p class="sheet-facts">Studied ${esc(studied)}</p>` : ''}
      <a class="sheet-open" href="${esc(self)}">Open ${esc(s.short ?? s.title)}${chevron}</a>
      ${links.length ? `<ul class="sheet-links">${links.map((t) => `<li><a href="${esc(t.href)}">${esc(t.title)}</a></li>`).join('')}</ul>` : ''}
      <div class="sheet-offline"></div>
      ${body}
    </div>`;
    unmount();
    mounted = [mountOffline(dialog.querySelector('.sheet-offline'), s)];
    show();
  }

  function downloads(subjects, from) {
    ++token;
    opener = from;
    dialog.style.removeProperty('--c');
    dialog.innerHTML = `
    <div class="sheet-in">
      <header class="sheet-head">
        <p class="sheet-code">This device</p>
        <h2 id="sheet-title">Downloads</h2>
        ${closeButton}
      </header>
      <p class="sheet-blurb">A saved class opens with no connection, narration included. An update downloads only what has changed.</p>
      <div class="sheet-offline" data-all></div>
      <ul class="dl-list">${subjects
        .map(
          (s) => `
        <li class="dl-row" style="--c:${colorOf(s)}">
          <p class="dl-name"><span class="sheet-code">${esc(code(s))}</span> <a href="${esc(classUrl(s))}">${esc(s.title)}</a></p>
          <div class="sheet-offline"></div>
        </li>`,
        )
        .join('')}</ul>
    </div>`;
    unmount();
    mounted = [
      mountAll(dialog.querySelector('[data-all]'), subjects),
      ...[...dialog.querySelectorAll('.dl-row .sheet-offline')].map((el, i) => mountOffline(el, subjects[i], { compact: true })),
    ];
    show();
  }

  return { open, downloads };
}
