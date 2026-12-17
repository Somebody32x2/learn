/**
 * Where a lectern course's queued checks live (tutor/queue.js): the cards behind `wo:`, `cp:` and `pt:` records, for
 * the queue runner (app.js starts it on a live private page) and the problem bank (pages/bank.js lists them).
 *
 *   findBeat(course, key) → Promise<{ beat, lecture, key, id, source? } | null>
 *       key: a record key without its prefix: `<lecture>/<beat>`, or `review/<section>/<beat>` (the final review's
 *       written problems and explain-backs); lecture: the lecture module (an id for the review); null when gone
 *   courseBank(course) → Promise<bank>      the final review's practice bank (practice/beats.js), loaded once
 *   startCourseQueue({ course, store, bridge }) → runner   registers mounts for wo:, cp: (the interlude, rendered
 *       off-screen with ctx.sendQueued) and pt: (practice/tutor.js mountQueued, over the course bank)
 */
import { renderInterlude } from '../interlude/index.js';
import { loadCourseBank } from '../practice/beats.js';
import { mountQueued } from '../practice/tutor.js';
import { queueRunner } from './queue.js';

const lectureMeta = (course, id) => (course.units ?? []).flatMap((u) => u.lectures ?? []).find((l) => l.id === id) ?? null;
const banks = new WeakMap();

export async function findBeat(course, key) {
  const slash = key.indexOf('/');
  if (slash < 0) return null;
  const lecture = key.slice(0, slash);
  const rest = key.slice(slash + 1);
  if (lecture === 'review') {
    const cut = rest.indexOf('/');
    const sectionId = rest.slice(0, cut);
    const beatId = rest.slice(cut + 1);
    const entry = cut > 0 ? course.review?.sections?.find((s) => s.id === sectionId) : null;
    if (!entry) return null;
    const mod = await entry.load();
    const section = mod.default ?? mod;
    const beat = (section.items ?? []).find((b) => b.id === beatId && b.kind !== 'written') ?? null;
    return beat ? { beat, lecture: 'review', key, id: `review.${sectionId}.${beatId}`, source: `${course.slug}/review/${sectionId}.js`, section: entry.title ?? section.title ?? '' } : null;
  }
  const meta = lectureMeta(course, lecture);
  if (!meta) return null;
  const mod = await meta.load();
  const lec = mod.default ?? mod;
  const beat = (lec.beats ?? []).find((b) => b.id === rest) ?? null;
  return beat ? { beat, lecture: lec, key, id: `${lecture}.${rest}` } : null;
}

export function courseBank(course) {
  if (!banks.has(course)) {
    const p = loadCourseBank(course, {});
    p.catch(() => banks.delete(course));
    banks.set(course, p);
  }
  return banks.get(course);
}

export function startCourseQueue({ course, store, bridge }) {
  const runner = queueRunner(store, bridge);
  const interlude = async (key, entry, { host, done }) => {
    const found = await findBeat(course, key.slice(3));
    if (!found) return null;
    // a figure is a Stage: its components register with the stage module
    await import('../viz/index.js');
    const view = renderInterlude(found.beat, { store, course, lecture: found.lecture, beat: found.beat, key: found.key, id: found.id, source: found.source, bridge, sendQueued: done });
    host.append(view.node);
    return view;
  };
  runner.register('wo:', interlude);
  runner.register('cp:', interlude);
  if (course.review?.sections?.length) {
    runner.register('pt:', async (key, entry, opts) => mountQueued({ bank: await courseBank(course), store, bridge })(key, entry, opts));
  }
  return runner;
}
