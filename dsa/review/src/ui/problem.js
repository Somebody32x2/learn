import { h } from '../../../shared/ui/dom.js';
import { Scene } from '../../../shared/core/scene.js';
import { progress } from '../../../shared/ui/progress.js';
import { unit as unitOf } from '../model/units.js';

/**
 * One application problem: the scenario and its parts, paper to work on (lectern's paper module, loaded on demand:
 * kept on the device, and in private mode synced to the tablet through the tutor's desk), then the model solution,
 * the rubric as a checklist and the usual ways to lose credit. Satisfactory needs every rubric item, like the exams.
 * The checklist is kept with the compartment's progress (progress.lab), and the verdict counts as the problem's
 * checkpoint result.
 */
// From review/src/ui/ to the site root, where lectern/ lives next to dsa/.
const PAPER = '../../../../lectern/src/interlude/paper.js';

function paperBox(p) {
  const box = h('div', { class: 'rv-paper', hidden: true });
  let pad = null;
  let loading = false;
  const btn = h('button', {
    class: 'btn ghost small',
    text: 'Work on paper',
    'aria-expanded': 'false',
    onclick: async () => {
      if (pad || loading) {
        box.hidden = !box.hidden;
        btn.textContent = box.hidden ? 'Work on paper' : 'Hide the paper';
        btn.setAttribute('aria-expanded', String(!box.hidden));
        return;
      }
      loading = true;
      btn.textContent = 'Opening\u2026';
      try {
        const { paperPad } = await import(PAPER);
        pad = paperPad({ key: `dsa:review:${p.id}`, label: `Paper for ${p.title}`, prompt: `<b>${p.title}</b><br>${p.scenario}` });
        box.append(pad.node);
        box.hidden = false;
        btn.textContent = 'Hide the paper';
        btn.setAttribute('aria-expanded', 'true');
      } catch {
        box.hidden = false;
        box.append(h('p', { class: 'rv-note', text: 'The paper could not load here (it comes from the lectern site next to this one). Work on real paper, then compare below.' }));
        btn.remove();
      } finally {
        loading = false;
      }
    },
  });
  return { btn, box };
}

/**
 * n: the problem's number. In a review run, `head` replaces the card's head (the run's progress) and `actions`
 * (the run's buttons) follow the card's own.
 */
export function problemCard(p, n, { head = null, actions = [] } = {}) {
  const saved = progress.lab(p.id) ?? {};
  let checked = new Set(saved.checked ?? []);
  let open = Boolean(saved.open);

  const card = h('section', { class: 'quiz rv-problem', id: p.id });
  const verdict = h('p', { class: 'rv-verdict' });
  const solution = h('div', { class: 'rv-solution' });
  const showBtn = h('button', { class: 'btn small', text: 'Show the model solution and rubric' });

  const update = () => {
    const all = checked.size === p.rubric.length;
    verdict.className = `rv-verdict ${all ? 'ok' : checked.size ? 'bad' : ''}`;
    verdict.textContent = all
      ? 'Satisfactory: every rubric item holds.'
      : checked.size
        ? `Not satisfactory yet: ${p.rubric.length - checked.size} of ${p.rubric.length} items missing. On the exam, one missing item is enough to lose the A.`
        : 'Check each item your answer fully meets. Be as strict as the graders: "almost" is a no.';
    progress.saveLab(p.id, { checked: [...checked], open });
    if (checked.size) progress.record(p.id, all);
  };

  const parts = p.parts.map((part) => {
    const sol = h('div', { class: 'rv-sol', hidden: !open, html: part.solution });
    return { el: h('div', { class: 'rv-part' }, h('div', { class: 'rv-part-q' }, h('b', { text: part.label }), ' ', h('span', { html: part.prompt })), sol), sol };
  });

  const rubric = h('ul', { class: 'rv-rubric' },
    p.rubric.map((text, k) => {
      const box = h('input', { type: 'checkbox', checked: checked.has(k) });
      box.addEventListener('change', () => {
        if (box.checked) checked.add(k);
        else checked.delete(k);
        update();
      });
      return h('li', {}, h('label', {}, box, h('span', { html: text })));
    }),
  );

  const reveal = () => {
    open = true;
    parts.forEach((x) => (x.sol.hidden = false));
    solution.hidden = false;
    showBtn.remove();
    update();
  };
  showBtn.addEventListener('click', reveal);

  solution.hidden = !open;
  solution.append(
    h('h3', { text: 'Rubric' }),
    rubric,
    verdict,
    p.pitfalls?.length && h('div', { class: 'callout warn' }, h('div', { class: 'callout-title', text: 'How answers lose credit' }), h('ul', {}, p.pitfalls.map((t) => h('li', { html: t })))),
  );

  let fig = null;
  if (p.figure) {
    fig = h('div', { class: 'stage pick-stage rv-fig' });
    new Scene(fig, { height: p.figure.height }).show(p.figure.frame(), { animate: false });
  }
  const paper = paperBox(p);
  const units = p.units.map((u) => unitOf(u).lg).join(' + ');
  card.append(
    head ?? h('div', { class: 'quiz-head' }, h('span', { class: 'eyebrow', text: `Problem ${n}` }), h('span', { class: 'rv-units', text: units })),
    h('div', { class: 'quiz-body' },
      head && h('div', { class: 'rv-unit', text: `Problem ${n} \u00b7 ${units}` }),
      h('h3', { class: 'rv-title', text: p.title }),
      h('p', { html: p.scenario }),
      fig,
      parts.map((x) => x.el),
      paper.box,
      solution,
    ),
    h('div', { class: 'quiz-foot rv-foot' }, paper.btn, !open && showBtn, ...actions),
  );
  if (open) update();
  return card;
}
