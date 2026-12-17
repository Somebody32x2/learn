/**
 * The queued state of a card's tutor check (tutor/queue.js), shown where the tutor's reply will be: the workout's
 * grading, the explain-back checkpoint, the practice view's Check my working and Ask a question.
 *
 *   queuedBox({ tone, title, note, lead, actions }) → <div class="ix-queued is-<tone>" role="status">
 *     tone   'queued' (a clock), 'busy' (a spinner: it is being sent), 'offer' (the tutor can't be reached: queue it?)
 *     title  plain text; note: Markdown; lead: Markdown of what was asked (the practice view's note or question)
 *     actions [button]: Cancel, or the offer's queue button
 */
import { el, svg } from '../core/dom.js';
import { md } from '../core/md.js';

const CLOCK = 'M12 7.5V12l3 2M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z';
const CLOUD = 'M7 18.5h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.1 4.75 4.75 0 0 0 7 18.5zM4 4l16 16';

export function queuedBox({ tone = 'queued', title, note = '', lead = '', actions = [] }) {
  const mark = tone === 'busy'
    ? el('span', { class: 'ix-spinner', 'aria-hidden': 'true' })
    : svg('svg', { class: 'ix-icon ix-queued-icon', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, svg('path', { d: tone === 'offer' ? CLOUD : CLOCK }));
  return el('div', { class: ['ix-queued', `is-${tone}`], role: 'status' },
    el('div', { class: 'ix-queued-head' }, mark, el('strong', { class: 'ix-queued-title', text: title })),
    lead ? el('blockquote', { class: 'ix-queued-lead ix-md', html: md(lead) }) : null,
    note ? el('div', { class: 'ix-queued-note ix-md', html: md(note) }) : null,
    actions.filter(Boolean).length ? el('div', { class: 'ix-queued-actions' }, actions.filter(Boolean)) : null);
}
