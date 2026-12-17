/**
 * A lectern course's final review as a practice bank (CONTRACT.md "Review"): course.js `review` lists sections, each
 * a module `<subject>/review/<id>.js` of interlude beats; this turns them into a bank for the practice view.
 *
 *   loadCourseBank(course, { stageFigure }) → Promise<bank>
 *
 * A section module's default export: { id, title, guide?, items: [beats], topics?: [{ id, title, items: [beat id] }],
 * generators?: [{ type, topic, title, generate(rand) → item }] }. Sections become groups (their guide shows in the
 * view's Guide), `topics` split a section (every item in exactly one; without `topics` the section is one topic).
 * Beats become items with the ids the old review page used (`review.<section>.<beat>`, the progress ids):
 *   try with a choice / multi answer → choice (choices, `why`, hint, solution)
 *   try with a typed answer          → answer (checked by core/answer.js against the spec)
 *   workout, explain (and blanks)    → written, carrying the beat: in practice mode the view renders it as the
 *                                      interlude itself (tutor grading and explain-back in private mode, Work on
 *                                      paper), its answers under `wo:` / `cp:review/<section>/<beat>` as before
 *   written (a bank item, not a beat) → passed through as a practice written item (`parts` with checkable 'answer' /
 *                                      'choice' parts and parts on paper, `solution`, `rubric`, `hints`), id as above
 * A beat's `type` (optional) names a generator type, so 'More like this' on it makes new ones. `figure(s)` and a
 * generated item's `stage(s)` build a compact Stage; `stageFigure(fn, label)` (the view passes interlude/common.js
 * figureView) turns them into the bank's `figure(host)`.
 */
import { makeBank } from './bank.js';
import { check, answerTex } from '../core/answer.js';

export const reviewKey = (section, beat) => `review/${section}/${beat}`;

function itemOf(beat, section, topic) {
  // a practice-bank written item authored in the section (multi-part problems with checkable parts): passed through
  // as a bank item, its `figure(s)` a compact Stage like a beat's; no interlude, so its parts are the bank's own
  if (beat.kind === 'written') {
    const { figure, ...rest } = beat;
    return { ...rest, id: `review.${section.id}.${beat.id}`, topic, stage: typeof figure === 'function' ? figure : undefined, source: section.source };
  }
  const base = {
    id: `review.${section.id}.${beat.id}`,
    topic,
    type: beat.type,
    title: beat.title,
    prompt: beat.prompt,
    stage: typeof beat.figure === 'function' ? beat.figure : undefined,
    solution: beat.solution,
    hints: [beat.hint, beat.hints].flat().filter(Boolean),
    beat,
    beatKey: reviewKey(section.id, beat.id),
    source: section.source,
  };
  const spec = beat.answer;
  if (beat.kind === 'try' && (spec?.type === 'choice' || spec?.type === 'multi')) {
    return { ...base, kind: 'choice', choices: beat.choices.map((c) => ({ id: c.id, label: c.label, why: c.why })), answer: spec.type === 'multi' ? [spec.value].flat() : spec.value };
  }
  if (beat.kind === 'try' && spec) {
    const tex = answerTex(spec);
    return { ...base, kind: 'answer', check: (text) => check(spec, text), key: tex ? `$${tex}$` : String(spec.value ?? '') };
  }
  return {
    ...base,
    kind: 'written',
    hints: beat.kind === 'workout' ? beat.hints : base.hints,
    rubric: beat.kind === 'explain' ? beat.points : beat.rubric,
    solution: beat.kind === 'explain' ? beat.points : beat.solution,
  };
}

export async function loadCourseBank(course, { stageFigure = null } = {}) {
  const review = course.review ?? {};
  const entries = review.sections ?? [];
  const mods = await Promise.all(entries.map((s) => s.load().then((m) => m.default ?? m)));
  const groups = [];
  const topics = [];
  const items = [];
  const generators = [];
  entries.forEach((entry, i) => {
    const mod = mods[i];
    const section = { id: entry.id, title: entry.title ?? mod.title, source: `${course.slug}/review/${entry.id}.js` };
    groups.push({ id: section.id, title: section.title, guide: mod.guide ?? null, summary: entry.summary ?? '' });
    const split = mod.topics?.length ? mod.topics : [{ id: section.id, title: section.title, items: (mod.items ?? []).map((b) => b.id) }];
    const topicOf = new Map();
    for (const t of split) {
      topics.push({ id: t.id, title: t.title, group: section.id });
      for (const id of t.items) topicOf.set(id, t.id);
    }
    for (const beat of mod.items ?? []) {
      const topic = topicOf.get(beat.id);
      if (!topic) throw new Error(`${section.source}: item ${beat.id} is in no topic`);
      items.push(itemOf(beat, section, topic));
    }
    generators.push(...(mod.generators ?? []));
  });
  return makeBank({
    id: course.slug,
    title: review.title ?? 'Final review',
    subtitle: course.course?.split(' · ')[0] ?? '',
    courseTitle: course.title,
    note: review.note ?? '',
    format: 'md',
    groups,
    topics,
    items,
    generators,
    exam: review.exam ?? null,
    paperKey: (item) => `${course.slug}:wo:${item.beatKey ?? `practice/${item.id}`}`,
    prepare: (item) => (item.stage && stageFigure ? { ...item, figure: (host) => stageFigure(host, item.stage, item.title) } : item),
  });
}
