/**
 * Everything waiting in the problem bank, the one definition every count uses (course home, the lecture's end card,
 * the bank page #/bank): workouts with status 'banked', and explain-back checkpoints the learner deferred ('remind me
 * later') or left mid-conversation ('talking'), unless passed. With `course`, items of lectures not in it are dropped.
 * Reads the store only, so the course home can count the bank without loading the bank page.
 *
 *   bankItems(store, course?) → [{ kind: 'workout'|'explain', storeKey, key, lecture, beat, entry }]
 */
export function bankItems(store, course = null) {
  const known = course ? new Set((course.units ?? []).flatMap((u) => (u.lectures ?? []).map((l) => l.id))) : null;
  const out = [];
  for (const [k, v] of store.entries('wo:')) if (v.status === 'banked') out.push({ kind: 'workout', storeKey: k, key: k.slice(3), entry: v });
  for (const [k, v] of store.entries('cp:')) if (v.status !== 'passed' && (v.later === true || v.status === 'talking')) out.push({ kind: 'explain', storeKey: k, key: k.slice(3), entry: v });
  return out
    .map((it) => {
      const slash = it.key.indexOf('/');
      return { ...it, lecture: it.key.slice(0, slash), beat: it.key.slice(slash + 1) };
    })
    .filter((it) => !known || known.has(it.lecture));
}
