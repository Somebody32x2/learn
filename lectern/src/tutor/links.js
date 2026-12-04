/**
 * Links in the tutor's replies (md(text, { link: tutorLink })). The tutor links a slide or a lecture as
 * `[title](lecture:<course>/<lecture>[/<beat>[/<step>]])` (step counted from 1; lectern-tutor/prompts.js asks it to):
 *
 *   tutorLink(href, base = location.href) → { href, external } | null
 *       lecture:…  → `#/l/<lecture>/<beat>/<step>` when the course is the page's own (the router opens it in
 *                    place), else that course's page (`../<course>/#/l/…`, the courses being sibling folders).
 *                    A slide without a step opens at step 1, drawn (at step 0 a paused slide shows nothing yet).
 *       #/l/…      → as written (this course), a slide without a step at step 1
 *       http(s):…  → as written, external (a new tab)
 *       anything else → null (the label shows as plain text)
 */
const LECTURE = /^lecture:([\w-]+)\/([\w.-]+)(?:\/([\w.-]+)(?:\/(\d+))?)?\/?$/;
const ROUTE = /^#\/l\/[\w.-]+(?:\/[\w.-]+(?:\/\d+)?)?$/;

export function tutorLink(href, base = location.href) {
  const raw = String(href ?? '').trim();
  const lecture = LECTURE.exec(raw);
  if (lecture) {
    const [, course, id, beat, step] = lecture;
    const hash = `#/l/${[id, beat, beat && (step || '1')].filter(Boolean).map(encodeURIComponent).join('/')}`;
    const page = new URL(`../${course}/`, base);
    const here = new URL(base).pathname.replace(/index\.html$/, '');
    return { href: page.pathname === here ? hash : `${page.origin}${page.pathname}${hash}`, external: false };
  }
  if (ROUTE.test(raw)) return { href: /^#\/l\/[^/]+\/[^/]+$/.test(raw) && !raw.endsWith('/end') ? `${raw}/1` : raw, external: false };
  if (/^https?:\/\/[^\s"'<>]+$/i.test(raw)) return { href: raw, external: true };
  return null;
}
