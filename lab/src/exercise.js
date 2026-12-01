/**
 * A guided exercise on one lab tool: first a worked example on the tool, then "Your turn" with a live check.
 * Framework-neutral (plain DOM; lectern's interlude kind `lab` wraps it in a practice card).
 *
 *   const ex = labExercise(host, beat, { saved, onSave, onSolved, onReveal, onStatus })
 *     beat = {
 *       tool: 'flux',                           lab tool id (tools/index.js)
 *       hide?: ['ambient', 'presets'],          field names to hide (embed.js mountTool)
 *       example: { values, params?, steps?: [{ note: md, values?, params? }] },
 *       task?: { prompt: md, start?: { values, params }, check(snap, h), hint?: md,
 *                solution?: { values, params?, note: md }, success?: md },
 *     }
 *     saved     the object last passed to onSave (or null): { phase: 'example'|'task', step, values, params, ok,
 *               revealed, hint, edited }; `values` / `params` are the learner's own task state
 *     onSave(state)      after every change worth keeping (the whole state, not a patch)
 *     onSolved()         the check passed live (not on restore)
 *     onReveal()         "Show me" was used live before solving
 *     onStatus(text, tone)  'Solved' / 'ok', 'Solution shown' / 'warn', '' when neither
 *   → { ready: Promise<void>, destroy() }   ready: solved, revealed, or at once without a task (also when restored
 *     in that state, and when the tool fails to load so the learner is never stuck)
 *
 * Example: the tool opens on example.values; "Next" walks the steps, each loading its values on top of the ones
 * before. Your turn: the tool loads `task.start` (on top of the example's last step) or the learner's saved values,
 * and `task.check(snapshot, h)` runs on every change (h = near, num, sameExpr from math/check.js). The check may
 * return true | false | 'why not' | { ok, why }; a check that throws counts as not yet (logged once). "Not yet"
 * is shown only after the learner changed something. The verdict sits under the tool's results, where the
 * learner looks while editing.
 */
import { el, svg } from '../../lectern/src/core/dom.js';
import { md } from '../../lectern/src/core/md.js';
import { mountTool } from './embed.js';
import { helpers, verdict } from './math/check.js';

const PATHS = {
  check: 'M5 12.5l4.5 4.5L19 7.5',
  hint: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
  eye: 'M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  next: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 6l-6 6 6 6',
  info: 'M12 8v.5M12 11v5',
};
const icon = (name) => svg('svg', { class: 'lab-ex-icon', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, svg('path', { d: PATHS[name] }));
const button = (label, { variant = 'ghost', icon: name, onclick }) => {
  const b = el('button', { type: 'button', class: ['lab-ex-btn', `is-${variant}`] }, name && icon(name), el('span', { text: label }));
  b.addEventListener('click', onclick);
  return b;
};
const keyOf = (snap) => JSON.stringify([snap.values, snap.params]);

/** Field values and params of example step i, each step loaded on top of the ones before it. */
function stateAt(example, i) {
  const values = { ...example.values };
  const params = { ...example.params };
  for (const st of (example.steps ?? []).slice(0, i + 1)) {
    Object.assign(values, st.values);
    Object.assign(params, st.params);
  }
  return { values, params };
}

export function labExercise(host, beat, { saved = null, onSave, onSolved, onReveal, onStatus } = {}) {
  const example = beat.example ?? { values: {} };
  const steps = example.steps ?? [];
  const task = beat.task ?? null;
  const s = {
    phase: task && saved?.phase === 'task' ? 'task' : 'example',
    step: Math.min(Math.max(0, saved?.step ?? 0), Math.max(0, steps.length - 1)),
    values: saved?.values ?? null,
    params: saved?.params ?? null,
    ok: Boolean(task && saved?.ok),
    revealed: Boolean(task && saved?.revealed),
    hint: Boolean(task && saved?.hint),
    edited: Boolean(saved?.edited),
  };
  let resolveReady;
  const ready = new Promise((r) => (resolveReady = r));
  if (!task || s.ok || s.revealed) resolveReady();

  const save = () => onSave?.({ phase: s.phase, step: s.step, values: s.values, params: s.params, ok: s.ok, revealed: s.revealed, hint: s.hint, edited: s.edited });
  const status = () => onStatus?.(s.ok ? 'Solved' : s.revealed ? 'Solution shown' : '', s.ok ? 'ok' : s.revealed ? 'warn' : 'info');

  // ---- layout ----
  const root = el('div', { class: 'lab-ex' });
  const tabs = task
    ? [
        el('button', { type: 'button', class: 'lab-ex-phase' }, el('span', { class: 'lab-ex-phase-n', text: '1' }), el('span', { text: 'Example' })),
        el('button', { type: 'button', class: 'lab-ex-phase' }, el('span', { class: 'lab-ex-phase-n', text: '2' }), el('span', { text: 'Your turn' })),
      ]
    : [];
  const strip = task ? el('nav', { class: 'lab-ex-phases', 'aria-label': 'Exercise steps' }, ...tabs) : null;
  tabs[0]?.addEventListener('click', () => s.phase !== 'example' && showExample(s.step));
  tabs[1]?.addEventListener('click', () => s.phase !== 'task' && openTask({ focus: true }));
  const guide = el('div', { class: 'lab-ex-guide' });
  const toolHost = el('div', { class: 'lab-ex-tool' }, el('p', { class: 'lab-ex-loading', text: 'Loading the calculator\u2026' }));
  const feedback = el('div', { class: 'lab-ex-feedback', role: 'status', 'aria-live': 'polite', hidden: true });
  // one column (phones): the controls come after the figure and results, so the verdict repeats under them
  const mirror = el('div', { class: 'lab-ex-feedback', 'aria-hidden': 'true', hidden: true });
  root.append(...[strip, guide, toolHost].filter(Boolean));
  host.append(root);

  let tool = null;
  let destroyed = false;
  let baseline = null;
  let warned = false;
  let solvedUi = () => {};

  // ---- feedback (under the tool's results; in one column also above the controls, pinned while they scroll) ----
  let shownFb = '';
  function setFeedback(tone, html, { live = false } = {}) {
    const sig = `${tone}|${html}`;
    if (sig === shownFb) return;
    shownFb = sig;
    for (const [node, extra] of [[feedback, ''], [mirror, ' is-mirror']]) {
      node.hidden = !html;
      node.className = `lab-ex-feedback is-${tone}${extra}${live ? ' is-live' : ''}`;
      node.replaceChildren(...(html ? [icon(tone === 'ok' ? 'check' : 'info'), el('div', { class: 'lab-ex-fb-text', html })] : []));
    }
  }

  // ---- example ----
  function showExample(i, { load = true } = {}) {
    s.phase = 'example';
    s.step = i;
    if (load && tool) tool.load(stateAt(example, i));
    setFeedback('', '');
    const st = steps[i];
    const kids = [];
    if (st) kids.push(el('p', { class: 'lab-ex-eyebrow', text: steps.length > 1 ? `Example \u00b7 step ${i + 1} of ${steps.length}` : 'Example' }), el('div', { class: 'lab-ex-note lab-ex-md', 'aria-live': 'polite', html: md(st.note) }));
    const nav = el('div', { class: 'lab-ex-actions' });
    if (i > 0) nav.append(button('Back', { variant: 'quiet', icon: 'back', onclick: () => showExample(i - 1) }));
    const last = i >= steps.length - 1;
    if (!last) nav.append(button('Next', { variant: task ? 'ghost' : 'primary', icon: 'next', onclick: () => showExample(i + 1) }));
    if (task) nav.append(button(s.ok || s.revealed || s.values ? 'Back to your turn' : 'Try it yourself', { variant: last ? 'primary' : 'quiet', icon: 'next', onclick: () => openTask({ focus: true }) }));
    if (nav.children.length) kids.push(nav);
    guide.replaceChildren(...kids);
    guide.hidden = !kids.length;
    phaseMarks();
    save();
  }

  // ---- your turn ----
  function startState() {
    const base = stateAt(example, steps.length - 1);
    return { values: { ...base.values, ...task.start?.values }, params: { ...base.params, ...task.start?.params } };
  }

  function openTask({ focus = false } = {}) {
    s.phase = 'task';
    const prompt = el('div', { class: 'lab-ex-prompt lab-ex-md', tabindex: '-1', html: md(task.prompt) });
    const hintBox = el('div', { class: 'lab-ex-hint', hidden: true }, icon('hint'), el('div', { class: 'lab-ex-md', html: md(task.hint ?? '') }));
    const solBox = el('div', { class: 'lab-ex-solution', hidden: true }, el('p', { class: 'lab-ex-eyebrow', text: 'Solution' }), el('div', { class: 'lab-ex-md', html: md(task.solution?.note ?? '') }));
    const hintBtn = task.hint ? button('Hint', { icon: 'hint', onclick: () => showHint(true) }) : null;
    const solBtn = task.solution ? button('Show me', { variant: 'quiet', icon: 'eye', onclick: () => reveal() }) : null;
    const showHint = (live) => {
      hintBox.hidden = false;
      if (hintBtn) hintBtn.hidden = true;
      if (live) {
        s.hint = true;
        save();
      }
    };
    function reveal() {
      if (tool) tool.load({ values: task.solution.values ?? {}, params: task.solution.params ?? {} });
      solBox.hidden = false;
      solBtn.hidden = true;
      if (!s.ok && !s.revealed) {
        s.revealed = true;
        status();
        resolveReady();
        onReveal?.();
      }
      save();
    }
    const actions = el('div', { class: 'lab-ex-actions' }, hintBtn, solBtn);
    guide.replaceChildren(el('p', { class: 'lab-ex-eyebrow', text: 'Your turn' }), prompt, actions, hintBox, solBox);
    guide.hidden = false;
    if (s.hint) showHint(false);
    if (s.revealed && task.solution) {
      solBox.hidden = false;
      solBtn.hidden = true;
    }
    // solved: no more hints; the model solution stays available to compare
    solvedUi = () => {
      if (hintBtn) hintBtn.hidden = true;
      if (solBtn) solBtn.querySelector('span').textContent = 'Show a solution';
    };
    if (s.ok) solvedUi();
    if (tool) {
      tool.load(s.values ? { values: s.values, params: s.params ?? {} } : startState());
      baseline = keyOf(tool.snapshot());
      judge(tool.snapshot());
    }
    phaseMarks();
    save();
    if (focus) prompt.focus({ preventScroll: false });
  }

  function phaseMarks() {
    if (!task) return;
    tabs.forEach((t, i) => {
      const on = (i === 0) === (s.phase === 'example');
      if (on) t.setAttribute('aria-current', 'step');
      else t.removeAttribute('aria-current');
    });
    tabs[1].classList.toggle('is-done', s.ok);
    tabs[1].querySelector('.lab-ex-phase-n').replaceChildren(s.ok ? icon('check') : document.createTextNode('2'));
  }

  // ---- the live check ----
  function judge(snap) {
    if (s.phase !== 'task') return;
    if (s.ok) {
      setFeedback('ok', md(task.success ?? '**That\u2019s it.**'));
      return;
    }
    let res;
    try {
      res = verdict(task.check(snap, helpers));
    } catch (err) {
      if (!warned) console.warn(`lab exercise: the check threw (counted as not yet): ${err?.message ?? err}`);
      warned = true;
      res = { ok: false, why: null };
    }
    if (res.ok && !s.revealed) {
      s.ok = true;
      setFeedback('ok', md(task.success ?? '**That\u2019s it.**'), { live: true });
      status();
      solvedUi();
      phaseMarks();
      save();
      resolveReady();
      onSolved?.();
      return;
    }
    if (s.revealed) setFeedback('info', md(res.ok ? 'This is the solution. Change the inputs to see how the answer moves.' : 'The solution was shown. Explore from here.'));
    else if (s.edited) setFeedback('not', md(res.why ?? 'Not yet. Keep adjusting.'));
    else setFeedback('info', md('Change the calculator\u2019s inputs. Your answer is checked as you go.'));
  }

  function onState(snap) {
    if (destroyed || s.phase !== 'task') return;
    s.values = snap.values;
    s.params = snap.params;
    if (!s.edited && baseline !== null && keyOf(snap) !== baseline) s.edited = true;
    judge(snap);
    save();
  }

  // ---- start ----
  status();
  if (s.phase === 'task') openTask();
  else showExample(s.step, { load: false });

  const first = s.phase === 'task' ? (s.values ? { values: s.values, params: s.params ?? {} } : startState()) : stateAt(example, s.step);
  mountTool(toolHost, beat.tool, { ...first, hide: beat.hide ?? [], onState })
    .then((t) => {
      if (destroyed) return t.destroy();
      tool = t;
      toolHost.querySelector('.lab-ex-loading')?.remove();
      t.page.results.after(feedback);
      t.page.controls.before(mirror);
      if (s.phase === 'task') {
        baseline = keyOf(t.snapshot());
        judge(t.snapshot());
      }
    })
    .catch((err) => {
      console.error(err);
      toolHost.replaceChildren(el('p', { class: 'lab-ex-error', text: `The calculator could not be loaded: ${err?.message ?? err}` }));
      resolveReady();
    });

  return {
    ready,
    destroy() {
      destroyed = true;
      tool?.destroy();
      root.remove();
    },
  };
}
