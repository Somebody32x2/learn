import { h, icon } from '../../../shared/ui/dom.js';
import { toggle, segmented } from '../../../shared/ui/figure.js';
import { Scene } from '../../../shared/core/scene.js';
import { progress } from '../../../shared/ui/progress.js';
import { unit as unitOf } from '../model/units.js';
import { unitCounts, runIds, shuffled, score } from '../model/bank.js';

/**
 * A drill over one question set: pick units, shuffle or not, only the questions not yet answered correctly, and
 * feedback after every question (learn) or only at the end (exam: at most 30 questions, 24 to pass, like the
 * exams' baseline section). Every answer shows why each option is right or wrong. The run (order, position,
 * answers) is kept in localStorage, so a reload resumes it; results also go to the compartment's progress.
 */
const EXAM_SIZE = 30;
const EXAM_PASS = 24;
const LETTERS = 'ABCDE';

function load(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? null;
  } catch {
    return null;
  }
}

/** A run's per-question choice order: from the run's seed and the question id. */
const qSeed = (seed, id) => [...id].reduce((s, c) => Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0, seed >>> 0);

export function drill(set) {
  const key = `review.drill.${set.id}.v1`;
  const byId = new Map(set.questions.map((q) => [q.id, q]));
  const counts = unitCounts(set.questions);
  const saved = load(key);
  let opts = { units: [], shuffle: true, missed: false, mode: 'learn', ...saved?.opts };
  let run = saved?.run && saved.run.ids.every((id) => byId.has(id)) ? saved.run : null;

  const root = h('div', { class: 'rv-drill' });
  const save = () => localStorage.setItem(key, JSON.stringify({ opts, run }));

  /** The question as shown in this run (choices shuffled when the run shuffles). */
  const shown = (id) => (run.shuffle ? shuffled(byId.get(id), qSeed(run.seed, id)) : byId.get(id));

  const available = () => runIds(set.questions, { units: opts.units, missed: opts.missed, progress: progress.data }).length;

  function start() {
    const seed = opts.shuffle ? (Math.random() * 2 ** 32) >>> 0 : null;
    const ids = runIds(set.questions, { units: opts.units, missed: opts.missed, progress: progress.data, seed, limit: opts.mode === 'exam' ? EXAM_SIZE : Infinity });
    if (!ids.length) return;
    run = { ids, i: 0, answers: {}, mode: opts.mode, shuffle: opts.shuffle, seed: seed ?? 0 };
    save();
    render();
    root.scrollIntoView({ block: 'start' });
  }

  function setup() {
    const n = available();
    const startBtn = h('button', { class: 'btn', html: `Start ${opts.mode === 'exam' ? `${Math.min(n, EXAM_SIZE)}-question exam` : `${n} question${n === 1 ? '' : 's'}`} ${icon.arrow}`, disabled: n === 0, onclick: start });
    const refresh = () => {
      save();
      render();
    };
    const unitChip = ({ unit: u, n: c }) =>
      toggle(`${u.lg} \u00b7 ${u.title} (${c})`, opts.units.includes(u.id), (on) => {
        opts.units = on ? [...opts.units, u.id] : opts.units.filter((x) => x !== u.id);
        refresh();
      });
    return h('section', { class: 'quiz rv-setup' },
      h('div', { class: 'quiz-head' }, h('span', { class: 'eyebrow', text: `${set.title}: set up a run` }), h('span', { class: 'quiz-count', text: `${set.questions.length} questions` })),
      h('div', { class: 'quiz-body' },
        h('div', { class: 'rv-label', text: opts.units.length ? 'Units (only the ones you pick)' : 'Units (none picked: all of them)' }),
        h('div', { class: 'rv-chips' }, counts.map(unitChip)),
        h('div', { class: 'rv-label', text: 'Options' }),
        h('div', { class: 'rv-chips' },
          toggle('Shuffle questions and choices', opts.shuffle, (on) => ((opts.shuffle = on), refresh())),
          toggle('Only questions not yet answered right', opts.missed, (on) => ((opts.missed = on), refresh())),
        ),
        h('div', { class: 'rv-label', text: 'Feedback' }),
        segmented(
          [
            { value: 'learn', label: 'After each question' },
            { value: 'exam', label: `Exam mode: ${EXAM_SIZE} questions, at the end` },
          ],
          opts.mode,
          (v) => ((opts.mode = v), refresh()),
          { label: 'Feedback' },
        ),
        opts.mode === 'exam' && h('p', { class: 'rv-note', text: `Like the exams\u2019 baseline section: ${EXAM_PASS} of ${EXAM_SIZE} right earns Baseline. Answers are revealed, with every explanation, when you finish.` }),
        n === 0 && h('p', { class: 'rv-note', text: opts.missed ? 'Every question in these units is already answered right. Turn off "Only questions not yet answered right" to drill them again.' : 'No questions match.' }),
      ),
      h('div', { class: 'quiz-foot' }, startBtn),
    );
  }

  function header(label) {
    const { ids, i, answers } = run;
    const done = ids.filter((id) => answers[id] != null).length;
    const right = run.mode === 'learn' ? ids.filter((id) => answers[id] === correctHtml(id)).length : null;
    return h('div', { class: 'quiz-head' },
      h('span', { class: 'eyebrow', text: label }),
      h('div', { class: 'rv-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(ids.length), 'aria-valuenow': String(done) }, h('span', { style: `width:${(100 * done) / ids.length}%` })),
      h('span', { class: 'quiz-count', text: i < ids.length ? `${i + 1} of ${ids.length}${right != null ? ` \u00b7 ${right} right` : ''}` : 'Done' }),
    );
  }

  const correctHtml = (id) => {
    const q = byId.get(id);
    return q.choices[q.answer].html;
  };

  function figureOf(q) {
    if (!q.figure) return null;
    const stage = h('div', { class: 'stage pick-stage rv-fig' });
    const view = new Scene(stage, { height: q.figure.height });
    view.show(q.figure.frame(), { animate: false });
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

  function question() {
    const id = run.ids[run.i];
    const q = shown(id);
    const picked = run.answers[id] ?? null;
    const card = h('section', { class: 'quiz rv-run' });
    const body = h('div', { class: 'quiz-body' });
    const foot = h('div', { class: 'quiz-foot rv-foot' });
    const u = unitOf(q.unit);
    const wrap = h('div', { class: 'q' },
      h('div', { class: 'rv-unit', text: `${u.lg} \u00b7 ${u.title}` }),
      h('div', { class: 'prompt', html: q.prompt }),
      figureOf(q),
    );
    const list = h('div', { class: 'choices' });
    const learn = run.mode === 'learn';
    const buttons = q.choices.map((c, k) =>
      h('button', { class: 'choice', 'data-k': String(k), onclick: () => choose(k) }, h('span', { class: 'letter', text: LETTERS[k] }), h('span', { html: c.html })),
    );
    list.append(...buttons);
    wrap.append(list);
    body.append(wrap);

    const next = () => {
      run.i++;
      save();
      render();
    };
    const nextBtn = h('button', { class: 'btn', html: `${run.i + 1 < run.ids.length ? 'Next question' : 'See results'} ${icon.arrow}`, onclick: next });
    const quit = h('button', { class: 'btn ghost', text: 'End run', onclick: () => {
      run.ids = run.ids.slice(0, run.i + (run.answers[id] != null ? 1 : 0));
      run.i = run.ids.length;
      save();
      render();
    } });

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
      card.querySelector('.quiz-head').replaceWith(header(set.title));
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
    card.append(header(set.title), body, foot);
    card.addEventListener('keydown', (e) => {
      if (e.target.closest('input, textarea')) return;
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
    const s = score(set.questions, run.ids, run.answers);
    const exam = run.mode === 'exam';
    const missed = run.ids.filter((id) => run.answers[id] !== correctHtml(id));
    const passLine = exam && h('p', { class: `rv-verdict ${s.correct >= Math.ceil((EXAM_PASS / EXAM_SIZE) * s.total) ? 'ok' : 'bad'}`, text: s.correct >= Math.ceil((EXAM_PASS / EXAM_SIZE) * s.total) ? `Baseline met: at least ${EXAM_PASS}/${EXAM_SIZE} of the way there.` : `Below the Baseline line (${EXAM_PASS} of ${EXAM_SIZE}, 80%).` });
    const unitRows = s.units.map((x) => `<tr><td>${x.unit.lg} \u00b7 ${x.unit.title}</td><td class="mono">${x.correct} / ${x.total}</td></tr>`).join('');
    const review = exam
      ? h('div', { class: 'rv-review' },
          h('h3', { text: missed.length ? `The ${missed.length} you missed` : 'Every answer was right' }),
          missed.map((id) => {
            const q = shown(id);
            return h('div', { class: 'rv-review-q' }, h('div', { class: 'rv-unit', text: `${unitOf(q.unit).lg} \u00b7 ${unitOf(q.unit).title}` }), h('div', { class: 'prompt', html: q.prompt }), figureOf(q), explanations(q, run.answers[id] ?? null), revisit(q));
          }),
        )
      : null;
    const again = (onlyMissed) => {
      run = onlyMissed ? { ids: missed, i: 0, answers: {}, mode: run.mode, shuffle: run.shuffle, seed: (Math.random() * 2 ** 32) >>> 0 } : null;
      save();
      render();
      root.scrollIntoView({ block: 'start' });
    };
    return h('section', { class: 'quiz rv-run' },
      header(set.title),
      h('div', { class: 'quiz-body' },
        h('div', { class: 'quiz-summary' }, h('div', { class: 'score', text: `${s.correct} / ${s.total}` }), passLine, h('p', { text: s.total === 0 ? 'No questions answered.' : `${Math.round((100 * s.correct) / Math.max(s.total, 1))}% right.` })),
        s.units.length > 1 && h('div', { class: 'table-wrap' }, h('table', { html: `<thead><tr><th>Unit</th><th>Right</th></tr></thead><tbody>${unitRows}</tbody>` })),
        review,
      ),
      h('div', { class: 'quiz-foot rv-foot' },
        missed.length > 0 && h('button', { class: 'btn ghost', text: `Retry the ${missed.length} missed`, onclick: () => again(true) }),
        h('button', { class: 'btn', text: 'New run', onclick: () => again(false) }),
      ),
    );
  }

  function render() {
    if (!run) root.replaceChildren(setup());
    else if (run.i < run.ids.length) root.replaceChildren(question());
    else root.replaceChildren(summary());
  }

  render();
  return root;
}
