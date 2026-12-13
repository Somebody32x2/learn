/**
 * Study time as resume.js records it on lesson pages: localStorage `learn.study.<Monday>.visited.v1` per week,
 * { '<device>|<YYYY-MM-DD>|<folder>|<p or l>': seconds }. Every device's entries add up (the private tutor syncs
 * them between devices). A folder counts for the class whose slug it is, or whose `offline` folders name it.
 *
 *   studyTime(read, subjects, now?) → { today, week, bySlug: { [slug]: { today, week } } }
 *     read(key) → the stored string or null (localStorage.getItem); each period is { total, practice } in seconds
 *   studyText({ total, practice }) → '1 h 5 min, 40 % practice'
 */

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const monday = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
export const weekKey = (d) => `learn.study.${ymd(monday(d))}.visited.v1`;

const period = () => ({ total: 0, practice: 0 });
function add(p, seconds, practice) {
  p.total += seconds;
  if (practice) p.practice += seconds;
}

export function studyTime(read, subjects, now = new Date()) {
  const owner = new Map();
  for (const s of subjects) {
    owner.set(s.slug, s.slug);
    for (const dir of s.offline ?? []) owner.set(dir.replace(/\/$/, ''), s.slug);
  }
  const today = ymd(now);
  const out = { today: period(), week: period(), bySlug: {} };
  let entries;
  try {
    entries = JSON.parse(read(weekKey(now)));
  } catch {
    entries = null;
  }
  for (const [entry, seconds] of Object.entries(entries ?? {})) {
    const [, day, folder, kind] = entry.split('|');
    if (typeof seconds !== 'number' || !(seconds > 0) || !day || day > today) continue;
    const practice = kind === 'p';
    const slug = owner.get(folder);
    const mine = slug && (out.bySlug[slug] ??= { today: period(), week: period() });
    add(out.week, seconds, practice);
    if (mine) add(mine.week, seconds, practice);
    if (day !== today) continue;
    add(out.today, seconds, practice);
    if (mine) add(mine.today, seconds, practice);
  }
  return out;
}

/** '42 min' or '3 h 10 min' (whole minutes; '< 1 min' for less). */
function duration(seconds) {
  const min = Math.round(seconds / 60);
  if (min < 1) return '< 1 min';
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`;
}

export function studyText({ total, practice }) {
  const share = total > 0 ? Math.round((100 * practice) / total) : 0;
  return `${duration(total)}${share ? `, ${share} % practice` : ''}`;
}
