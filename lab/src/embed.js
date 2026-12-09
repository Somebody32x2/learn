/**
 * One lab tool inside another page (a lecture card, the authoring kit): no page header, compact, one column in a
 * narrow container. Works from any page of the hub: every URL is resolved from this module, not the document.
 *
 *   const t = await mountTool(host, id, { values, params, hide, onState })
 *     host      element the tool is appended to
 *     id        a tool id from tools/index.js ('flux', 'rref', …)
 *     values    form.load() field values to start from ({ F: ['x', 'y', 'z'], flip: false, … })
 *     params    parameter slider values ({ R: 2 })
 *     hide      field names to hide on every form; 'presets' hides the preset chip rows and 'notes' the tool's notes
 *               under the figure. A section heading whose fields are all hidden goes too. Re-applied after every
 *               change (tools may show fields again).
 *     onState   fn(snapshot) after every change and publish (snapshot = page.snapshot())
 *   → { page, tool, load({ values, params }), snapshot(), destroy() }
 *
 * The host page must already have KaTeX and the lectern tokens / stage CSS (every lectern page and the lab do);
 * lab.css and exercise.css are added once here. Rejects when the id is unknown or the tool fails to render.
 */
import '../../lectern/src/viz/index.js';
import { sleep } from '../../lectern/src/core/dom.js';
import { tools } from './tools/index.js';
import { toolPage, useCss } from './ui.js';

/** Adds a stylesheet once (by resolved URL) and resolves when it has loaded (or failed, or after 3 s). */
function sheet(path) {
  useCss(path, import.meta.url);
  const href = new URL(path, import.meta.url).href;
  const link = [...document.querySelectorAll('link[rel="stylesheet"]')].find((l) => l.href === href);
  if (!link || link.sheet) return Promise.resolve();
  return Promise.race([
    new Promise((resolve) => {
      link.addEventListener('load', resolve, { once: true });
      link.addEventListener('error', resolve, { once: true });
    }),
    sleep(3000),
  ]);
}

let readyOnce = null;
/** KaTeX loaded (a deferred script on every page) and the web fonts settled: tools measure text as they draw. */
function ready() {
  readyOnce ??= (async () => {
    const t0 = performance.now();
    while (!globalThis.katex && performance.now() - t0 < 5000) await sleep(25);
    try {
      await Promise.race([document.fonts?.ready, sleep(2500)]);
    } catch {}
  })();
  return readyOnce;
}

/**
 * Hides fields by name (every form), preset rows ('presets'), the notes ('notes'), and headings (with their hints)
 * left with no visible field. Hidden fields stay in use: a lecture hides an input to fix it, not to switch it off
 * (a hidden expression's parameters keep their sliders). Hiding the presets also hides the notes' "Try" tip, which
 * sends the reader to a preset; the lecture's own task takes its place.
 */
function applyHide(page, hide) {
  if (!hide.length) return;
  if (hide.includes('notes')) page.notes.hidden = true;
  else if (hide.includes('presets')) for (const note of page.notes.querySelectorAll('.lab-note')) if (note.querySelector('h3')?.textContent === 'Try') note.hidden = true;
  for (const form of page.forms) {
    for (const name of hide) if (form.fields.has(name)) form.conceal(name);
    if (hide.includes('presets')) for (const row of form.host.querySelectorAll('.lab-chips')) row.closest('.lab-field').hidden = true;
    let section = [];
    let shown = false;
    const close = () => {
      for (const node of section) node.hidden = !shown;
    };
    for (const node of form.host.children) {
      if (node.classList.contains('lab-form-head')) {
        close();
        section = [node];
        shown = false;
      } else if (node.classList.contains('lab-form-hint')) section.push(node);
      else if (!node.hidden) shown = true;
    }
    close();
  }
}

export async function mountTool(host, id, { values, params, hide = [], onState } = {}) {
  const tool = tools.find((t) => t.id === id);
  if (!tool) throw new Error(`There is no lab tool "${id}".`);
  const [mod] = await Promise.all([tool.load(), sheet('../css/lab.css'), sheet('../css/exercise.css'), ready()]);
  const page = toolPage(host, tool, { embed: true });
  let cleanup = null;
  try {
    cleanup = (await mod.render(page, { tool, embed: true })) ?? null;
  } catch (err) {
    page.el.remove();
    throw err;
  }
  const hidden = [hide].flat().filter(Boolean);
  const off = page.onState((snap) => {
    applyHide(page, hidden);
    onState?.(snap);
  });
  const load = ({ values: v = {}, params: p = {} } = {}) => {
    for (const form of page.forms) form.load({ values: v, params: p });
    applyHide(page, hidden);
  };
  load({ values, params });
  return {
    page,
    tool,
    load,
    snapshot: () => page.snapshot(),
    destroy() {
      off();
      try {
        cleanup?.();
      } finally {
        page.el.remove();
      }
    },
  };
}
