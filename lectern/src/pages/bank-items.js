/**
 * Everything waiting in the problem bank, the one definition every count uses (course home, the lecture's end card,
 * the bank page #/bank): workouts with status 'banked', explain-back checkpoints the learner deferred ('remind me
 * later') or left mid-conversation ('talking'), unless passed, and every tutor check queued for later or come back
 * unread (tutor/queue.js: a record's `queued` or `returned`, whatever its status), the final review's and practice
 * questions' (`pt:`) included. With `course`, items of lectures not in it are dropped (the review's are kept when the
 * course has a review). Reads the store only, so the course home can count the bank without loading the bank page.
 *
 *   bankItems(store, course?) → [{ kind: 'workout'|'explain'|'practice', storeKey, key, lecture, beat, entry,
 *     queued, returned }]
 *       lecture 'review' for the final review: beat `<section>/<beat>` (wo:, cp:) or the practice item id (pt:)
 *   inBank(kind, entry) → boolean    whether one record is in the bank
 */
export function inBank(kind, v) {
  if (!v || typeof v !== 'object') return false;
  if (v.queued?.kind || v.returned) return true;
  if (kind === 'workout') return v.status === 'banked';
  if (kind === 'explain') return v.status !== 'passed' && (v.later === true || v.status === 'talking');
  return false;
}

const KIND = { 'wo:': 'workout', 'cp:': 'explain', 'pt:': 'practice' };

export function bankItems(store, course = null) {
  const known = course ? new Set((course.units ?? []).flatMap((u) => (u.lectures ?? []).map((l) => l.id))) : null;
  if (known && course.review?.sections?.length) known.add('review');
  const out = [];
  for (const [prefix, kind] of Object.entries(KIND)) {
    for (const [k, v] of store.entries(prefix)) {
      if (!inBank(kind, v)) continue;
      const key = k.slice(prefix.length);
      const slash = kind === 'practice' ? -1 : key.indexOf('/');
      out.push({
        kind,
        storeKey: k,
        key,
        lecture: kind === 'practice' ? 'review' : key.slice(0, slash),
        beat: kind === 'practice' ? key : key.slice(slash + 1),
        entry: v,
        queued: Boolean(v.queued?.kind),
        returned: Boolean(v.returned),
      });
    }
  }
  return out.filter((it) => !known || known.has(it.lecture));
}
