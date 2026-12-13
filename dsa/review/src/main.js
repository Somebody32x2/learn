import { h } from '../../shared/ui/dom.js';
import { Scene } from '../../shared/core/scene.js';
import { subject, review } from '../../shared/topics.js';
import { saveChapterMap } from '../../shared/menu.js';
import { makeBank, openPractice, Store } from '../../../lectern/src/practice/index.js';
import { bankDef, TOPICS, GROUPS } from './model/practice.js';
import { guide } from './ui/guide.js';

/**
 * The final review: lectern's practice view (lectern/src/practice/) over the review's bank (model/practice.js),
 * full screen, opened from the DSA home's Final review tab.
 *   #/              the saved deck (or a new shuffled one over every topic)
 *   #/all           a new deck over every topic
 *   #/<topic>       a deck on one unit (lg1 … st, application) or a group (exam1, exam2, final, written)
 *   #/guide         how the final works (the Guide panel)
 * Progress lives in the `review` namespace (lectern Store: review.progress.v1 keeps the old per-question results,
 * review.attempts.v1 the decks and records), which the private site syncs across devices.
 */
const app = document.getElementById('app');
document.documentElement.style.setProperty('--course-c', subject.color);
// The DSA home shows each topic's progress from this map (it does not load the question banks).
const def = bankDef();
saveChapterMap(review.storage, TOPICS.map((t) => ({ id: t.id, quiz: def.items.filter((x) => x.topic === t.id) })));

const box = h('div');
guide(box);
def.guide = box.innerHTML;
def.prepare = (item) => (item.figureSpec ? { ...item, figure: (host) => figure(host, item.figureSpec) } : item);
const bank = makeBank(def);
const store = new Store(review.storage);
const IDS = new Set([...TOPICS.map((t) => t.id), ...GROUPS.map((g) => g.id)]);

/** A DSA scene (shared/core/scene.js) on its light figure card (review.css .dsa-fig). */
function figure(host, spec) {
  const stage = h('div', { class: 'stage pick-stage dsa-fig' });
  host.append(stage);
  new Scene(stage, { height: spec.height }).show(spec.frame(), { animate: false });
  return { destroy: () => stage.remove() };
}

let view = null;
let token = 0;
async function route() {
  const id = location.hash.replace(/^#\/?/, '');
  const my = ++token;
  view?.destroy();
  view = null;
  const topic = id === 'all' || IDS.has(id) ? id : null;
  const next = await openPractice(app, {
    bank,
    store,
    exit: { href: '../#review', label: subject.short },
    topic,
    panel: id === 'guide' ? 'guide' : null,
  });
  if (my !== token) return next.destroy();
  view = next;
  document.title = `${review.title} \u00b7 ${subject.short} \u00b7 Learn`;
  if (id && id !== 'guide') history.replaceState(null, '', location.pathname + location.search);
}

addEventListener('hashchange', () => route());
route();
