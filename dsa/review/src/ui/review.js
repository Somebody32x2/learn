import { h, icon } from '../../../shared/ui/dom.js';
import { toggle, segmented } from '../../../shared/ui/figure.js';
import { Scene } from '../../../shared/core/scene.js';
import { progress } from '../../../shared/ui/progress.js';
import { unit as unitOf } from '../model/units.js';
import { shuffled, score } from '../model/bank.js';
import { PROBLEMS } from '../model/problems.js';
import { MIXED, SECTIONS, EXAM_SIZE, EXAM_PASS, ITEMS, section, isProblem, pool, runIds } from '../model/sections.js';
import { shuffle } from '../model/make.js';
import { problemCard } from './problem.js';

/**
 * The review page's practice: a run over one scope (MIXED or a section, model/sections.js) with the controls above
 * it: the section picker, the mode (feedback after each question, or exam mode: at most 30 questions, answers at
 * the end, 24 to pass, like the exams' baseline section), only what is not yet right, and a reshuffle (mixed) or
 * restart (a section). A mixed run also shuffles every question's choices; a section keeps them as written.
 * Every answer shows why each option is right or wrong; problems are self-graded with their rubric (problem.js).
 *
 * localStorage `review.runs.v2` = { prefs: { mode, missed }, runs: { '<scope>:<mode>': { ids, i, answers, seed } } }:
 * a reload resumes the run, and each scope and mode keeps its own. Results also go to the compartment's progress.
 */
const KEY = 'review.runs.v2';
// Runs of the earlier per-chapter drills (positions only; their per-question results live on in progress).
const OLD_KEYS = ['review.drill.cumulative.v1', 'review.drill.since.v1'];
const LETTERS = 'ABCDE';

function loadState() {
  for (const k of OLD_KEYS) localStorage.removeItem(k);
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && typeof s === 'object') return { prefs: { mode: 'learn', missed: false, ...s.prefs }, runs: s.runs ?? {} };
  } catch {
    /* unreadable: start fresh */
  }
  return { prefs: { mode: 'learn', missed: false }, runs: {} };
}

/** A run's per-question choice order: from the run's seed and the question id. */
const qSeed = (seed, id) => [...id].reduce((s, c) => Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0, seed >>> 0);
const newSeed = () => (Math.random() * 2 ** 32) >>> 0;

/** The section picker's groups, in order. */
const GROUPS = [...new Set(SECTIONS.map((s) => s.group))].map((name) => ({ name, items: SECTIONS.filter((s) => s.group === name) }));

export const scopeTitle = (scope) => (scope === MIXED ? 'Everything, mixed' : section(scope).title);

export function practice(scope) {
  const state = loadState();
  const problemsOnly = scope !== MIXED && section(scope).kind === 'problem';
  const mode = () => (problemsOnly ? 'learn' : state.prefs.mode);
  const key = () => `${scope}:${mode()}`;
  const mixed = scope === MIXED;
  const label = scopeTitle(scope);
  const root = h('div', { class: 'rv-practice' });
  const host = h('div', { class: 'rv-host' });

  const valid = (r) => r && Array.isArray(r.ids) && r.ids.every((id) => ITEMS.has(id) && (mode() === 'learn' || !isProblem(ITEMS.get(id)))) && typeof r.answers === 'object';
  let run = null;
  const save = () => {
    state.runs[key()] = run;
    localStorage.setItem(KEY, JSON.stringify(state));
  };

  /** A new run: the scope's items (or the given ids), shuffled when mixed. */
  function start(ids = null) {
    const seed = newSeed();
    run = { ids: ids ?? runIds(scope, { mode: mode(), missed: state.prefs.missed, progress: progress.data, seed }), i: 0, answers: {}, seed };
    save();
  }
  function load() {
    run = valid(state.runs[key()]) ? state.runs[key()] : null;
    if (!run) start();
  }
  const restart = () => {
    start();
    render();
    root.scrollIntoView({ block: 'start' });
  };

  /** The question as shown in this run (choices shuffled when the run is mixed). */
  const shown = (id) => (mixed ? shuffled(ITEMS.get(id), qSeed(run.seed, id)) : ITEMS.get(id));
  const correctHtml = (id) => {
    const q = ITEMS.get(id);
    return q.choices[q.answer].html;
  };

  function tools() {
    const select = h('select', { class: 'select', id: 'rv-section', onchange: () => (location.hash = select.value === MIXED ? '#/' : `#/${select.value}`) },
      h('option', { value: MIXED, text: `Everything, mixed (${pool(MIXED).length})`, selected: mixed }),
      GROUPS.map((g) => h('optgroup', { label: g.name }, g.items.map((s) => h('option', { value: s.id, text: `${s.title} (${s.items.length})`, selected: s.id === scope })))),
    );
    const answered = run && Object.keys(run.answers).length > 0 && run.i < run.ids.length;
    const again = h('button', {
      class: 'btn ghost small',
      text: mixed ? 'Reshuffle' : 'Start over',
      onclick: () => {
        if (answered && !confirm(mixed ? 'Start a new shuffled run? This run\u2019s place is lost; answers you got right stay counted.' : 'Start this section over? This run\u2019s place is lost; answers you got right stay counted.')) return;
        restart();
      },
    });
    return h('div', { class: 'rv-tools' },
      h('div', { class: 'rv-tool' }, h('label', { class: 'rv-label', for: 'rv-section', text: 'Work on' }), select),
      !problemsOnly &&
        h('div', { class: 'rv-tool' },
          h('div', { class: 'rv-label', text: 'Feedback' }),
          segmented(
            [
              { value: 'learn', label: 'After each question' },
              { value: 'exam', label: `Exam: ${EXAM_SIZE} questions` },
            ],
            mode(),
            (v) => {
              state.prefs.mode = v;
              localStorage.setItem(KEY, JSON.stringify(state));
              load();
              render();
            },
            { label: 'Feedback' },
          ),
        ),
      h('div', { class: 'rv-tool rv-tool-row' },
        toggle('Only what is not yet right', state.prefs.missed, (on) => {
          state.prefs.missed = on;
          restart();
        }),
        again,
      ),
      h('p', { class: 'rv-note', text: note() }),
    );
  }

  function note() {
    const exam = mode() === 'exam';
    if (mixed) return exam ? `${EXAM_SIZE} questions drawn at random from all ${pool(MIXED, 'exam').length}, choices shuffled; ${EXAM_PASS} right earns Baseline. Answers and explanations come at the end.` : 'Pick a section to work through it in order, or reshuffle for a new random run.';
    if (problemsOnly) return 'The problems in order. Write your answer first, then open the model solution and grade yourself with the rubric.';
    return exam ? `Up to ${EXAM_SIZE} of this section\u2019s questions, in written order; ${EXAM_PASS} of ${EXAM_SIZE} earns Baseline. Answers come at the end.` : 'This section\u2019s questions in written order. Choose \u201cEverything, mixed\u201d to scramble them with the rest.';
  }

  function header() {
    const { ids, i, answers } = run;
    const done = ids.filter((id) => answers[id] != null).length;
    const qids = ids.filter((id) => !isProblem(ITEMS.get(id)));
    const right = mode() === 'learn' && qids.length ? qids.filter((id) => answers[id] === correctHtml(id)).length : null;
    return h('div', { class: 'quiz-head' },
      h('span', { class: 'eyebrow', text: label }),
      h('div', { class: 'rv-bar', role: 'progressbar', 'aria-label': 'Run progress', 'aria-valuemin': '0', 'aria-valuemax': String(ids.length), 'aria-valuenow': String(done) }, h('span', { style: `width:${(100 * done) / Math.max(ids.length, 1)}%` })),
      h('span', { class: 'quiz-count', text: i < ids.length ? `${i + 1} of ${ids.length}${right != null ? ` \u00b7 ${right} right` : ''}` : 'Done' }),
    );
  }

  function figureOf(q) {
    if (!q.figure) return null;
    const stage = h('div', { class: 'stage pick-stage rv-fig' });
    new Scene(stage, { height: q.figure.height }).show(q.figure.frame(), { animate: false });
    return stage;
  }

  /** Every option with a mark and its explanation; `picked` is the learner's choice (html) or null. */
  function explanations(q, picked) {
    return h('ol', { class: 'rv-why' },
      q.choices.map((c, k) => {
        const right = k === q.answer;
        const mine = c.html === picked;
        return h('li', { class: right ? 'ok' : mine ? 'bad' : '' },
          h('span', { class: 'rv-why-head' }, h('span', { class: 'letter', text: LETTERS[k] }), h('span', { class: 'rv-why-verdict', text: right ? (mine ? 'Your answer, correct' : 'Correct answer') : mine ? 'Your answer' : 'Wrong' })),
          h('div', { html: c.why }),
        );
      }),
    );
  }

  function revisit(q) {
    const u = unitOf(q.unit);
    return h('p', { class: 'rv-revisit' }, 'Revisit: ', h('a', { href: u.href, text: `${u.lg}, ${u.title}` }));
  }

  const next = () => {
    run.i++;
    save();
    render();
    root.scrollIntoView({ block: 'start' });
  };
  const nextLabel = () => `${run.i + 1 < run.ids.length ? 'Next' : 'See results'} ${icon.arrow}`;
  const endRun = (id) => h('button', { class: 'btn ghost', text: 'End run', onclick: () => {
    run.ids = run.ids.slice(0, run.i + (run.answers[id] != null ? 1 : 0));
    run.i = run.ids.length;
    save();
    render();
  } });

  function problemStep(id) {
    const p = ITEMS.get(id);
    // Moving on counts the problem as worked; its verdict is the rubric's (progress).
    const nextBtn = h('button', { class: 'btn', html: nextLabel(), onclick: () => {
      run.answers[id] = 'worked';
      next();
    } });
    return problemCard(p, PROBLEMS.indexOf(p) + 1, { head: header(), actions: [endRun(id), nextBtn] });
  }

  function question() {
    const id = run.ids[run.i];
    if (isProblem(ITEMS.get(id))) return problemStep(id);
    const q = shown(id);
    const picked = run.answers[id] ?? null;
    const learn = mode() === 'learn';
    const card = h('section', { class: 'quiz rv-run' });
    const foot = h('div', { class: 'quiz-foot rv-foot' });
    const u = unitOf(q.unit);
    const wrap = h('div', { class: 'q' },
      h('div', { class: 'rv-unit', text: `${u.lg} \u00b7 ${u.title}` }),
      h('div', { class: 'prompt', html: q.prompt }),
      figureOf(q),
    );
    const buttons = q.choices.map((c, k) =>
      h('button', { class: 'choice', 'data-k': String(k), onclick: () => choose(k) }, h('span', { class: 'letter', text: LETTERS[k] }), h('span', { html: c.html })),
    );
    wrap.append(h('div', { class: 'choices' }, buttons));
    const nextBtn = h('button', { class: 'btn', html: nextLabel(), onclick: next });
    const quit = endRun(id);

    function lockLearn(chosen) {
      buttons.forEach((b, j) => {
        b.disabled = true;
        if (j === q.answer) b.classList.add('right');
        else if (q.choices[j].html === chosen) b.classList.add('wrong');
      });
      const ok = chosen === q.choices[q.answer].html;
      wrap.append(
        h('div', { class: `feedback ${ok ? 'ok' : 'bad'}` }, h('div', { class: 'verdict', text: ok ? 'Correct.' : 'Not quite.' })),
        explanations(q, chosen),
        ...(ok ? [] : [revisit(q)]),
      );
      foot.replaceChildren(quit, nextBtn);
      nextBtn.focus({ preventScroll: true });
    }

    function markExam(chosen) {
      buttons.forEach((b, j) => b.classList.toggle('picked', q.choices[j].html === chosen));
      nextBtn.disabled = false;
    }

    function choose(k) {
      const chosen = q.choices[k].html;
      if (learn && run.answers[id] != null) return;
      run.answers[id] = chosen;
      progress.record(id, chosen === q.choices[q.answer].html);
      save();
      card.querySelector('.quiz-head').replaceWith(header());
      if (learn) lockLearn(chosen);
      else markExam(chosen);
    }

    if (learn) {
      foot.append(quit);
      if (picked != null) lockLearn(picked);
    } else {
      nextBtn.disabled = picked == null;
      foot.append(quit, nextBtn);
      if (picked != null) markExam(picked);
    }
    card.append(header(), h('div', { class: 'quiz-body' }, wrap), foot);
    card.addEventListener('keydown', (e) => {
      if (e.target.closest('input, textarea, select')) return;
      const k = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase());
      if (k >= 0 && k < buttons.length && !buttons[k].disabled) {
        e.preventDefault();
        choose(k);
      }
    });
    card.tabIndex = -1;
    return card;
  }

  function summary() {
    const exam = mode() === 'exam';
    const qids = run.ids.filter((id) => !isProblem(ITEMS.get(id)));
    const pids = run.ids.filter((id) => isProblem(ITEMS.get(id)));
    const s = score(qids.map((id) => ITEMS.get(id)), qids, run.answers);
    const missedQ = qids.filter((id) => run.answers[id] !== correctHtml(id));
    const missedP = pids.filter((id) => progress.data[id] !== true);
    const retry = run.ids.filter((id) => missedQ.includes(id) || missedP.includes(id));
    const pass = s.correct >= Math.ceil((EXAM_PASS / EXAM_SIZE) * s.total);
    const passLine = exam && h('p', { class: `rv-verdict ${pass ? 'ok' : 'bad'}`, text: pass ? `Baseline met: at least ${EXAM_PASS}/${EXAM_SIZE} of the way there.` : `Below the Baseline line (${EXAM_PASS} of ${EXAM_SIZE}, 80%).` });
    const unitRows = s.units.map((x) => `<tr><td>${x.unit.lg} \u00b7 ${x.unit.title}</td><td class="mono">${x.correct} / ${x.total}</td></tr>`).join('');
    const problemRows = pids.map((id) => `<tr><td>${ITEMS.get(id).title}</td><td>${progress.data[id] === true ? 'Satisfactory' : progress.data[id] === false ? 'Not satisfactory' : 'Not graded'}</td></tr>`).join('');
    const review = exam &&
      h('div', { class: 'rv-review' },
        h('h3', { text: missedQ.length ? `The ${missedQ.length} you missed` : 'Every answer was right' }),
        missedQ.map((id) => {
          const q = shown(id);
          const u = unitOf(q.unit);
          return h('div', { class: 'rv-review-q' }, h('div', { class: 'rv-unit', text: `${u.lg} \u00b7 ${u.title}` }), h('div', { class: 'prompt', html: q.prompt }), figureOf(q), explanations(q, run.answers[id] ?? null), revisit(q));
        }),
      );
    return h('section', { class: 'quiz rv-run' },
      header(),
      h('div', { class: 'quiz-body' },
        h('div', { class: 'quiz-summary' },
          h('div', { class: 'score', text: s.total ? `${s.correct} / ${s.total}` : `${pids.length - missedP.length} / ${pids.length}` }),
          passLine,
          h('p', { text: s.total ? `${Math.round((100 * s.correct) / s.total)}% of the questions right.` : pids.length ? 'Problems graded satisfactory.' : 'Nothing answered.' }),
        ),
        s.units.length > 1 && h('div', { class: 'table-wrap' }, h('table', { html: `<thead><tr><th>Unit</th><th>Right</th></tr></thead><tbody>${unitRows}</tbody>` })),
        pids.length > 0 && s.total > 0 && h('div', { class: 'table-wrap' }, h('table', { html: `<thead><tr><th>Problem</th><th>Rubric</th></tr></thead><tbody>${problemRows}</tbody>` })),
        review,
      ),
      h('div', { class: 'quiz-foot rv-foot' },
        retry.length > 0 && h('button', { class: 'btn ghost', text: `Retry the ${retry.length} missed`, onclick: () => (start(mixed ? shuffle(retry) : retry), render(), root.scrollIntoView({ block: 'start' })) }),
        h('button', { class: 'btn', text: mixed ? 'New shuffled run' : 'Start over', onclick: restart }),
      ),
    );
  }

  function empty() {
    return h('section', { class: 'quiz rv-run' },
      h('div', { class: 'quiz-head' }, h('span', { class: 'eyebrow', text: label })),
      h('div', { class: 'quiz-body' }, h('p', { class: 'rv-note', text: state.prefs.missed ? 'Everything here is already answered right. Turn off \u201cOnly what is not yet right\u201d to go through it again.' : 'Nothing to practice here in this mode.' })),
    );
  }

  function render() {
    root.replaceChildren(tools(), host);
    if (!run.ids.length) host.replaceChildren(empty());
    else if (run.i < run.ids.length) host.replaceChildren(question());
    else host.replaceChildren(summary());
  }

  load();
  render();
  return root;
}
