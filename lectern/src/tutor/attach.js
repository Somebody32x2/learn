/**
 * Images for the tutor (private mode, when the bridge has `images`, see CONTRACT.md "Tutor bridge"): pasted
 * (Ctrl+V / ⌘V), dropped, or picked with the attach button (a phone offers its camera too). They show as thumbnails
 * with a remove button and go out with the next message.
 *
 *   const a = imageAttach(bridge, { label, draw })   null when the bridge can't send images
 *   a.button          the attach button (`label` beside the icon; '' = icon only)
 *   a.drawButton      'Draw' (icon only), or null with `draw: false`: opens a sketch pad (interlude/paper.js, not
 *                     kept) in the tray; 'Add the drawing' turns it into images among the attached ones
 *   a.tray            the sketch pad, the thumbnails and a line for what went wrong (hidden while empty)
 *   a.listen(target)  paste and drop on `target` attach the images among them. A paste with a document's text as
 *                     well (Word or a spreadsheet also offer a picture of what was copied) goes in as text; text
 *                     that only names the image (its address or file path, which browsers and file managers add)
 *                     does not count.
 *   a.count           images attached (ready or still being prepared)
 *   a.peek() → Promise<images>   the attached images once prepared (ones that failed or were removed are dropped)
 *   a.take() → Promise<images>   the same, and they leave the tray (they went out with a message); images
 *                                attached meanwhile stay for the next one
 *   a.clear()
 *   a.onChange(fn)    fn() when images come or go
 *   a.destroy()
 */
import { el, svg } from '../core/dom.js';
import { paperPad } from '../interlude/paper.js';

const PATHS = {
  attach: 'M15.5 7.5 8.6 14.4a1.9 1.9 0 0 0 2.7 2.7l7.4-7.4a3.8 3.8 0 0 0-5.4-5.4L5.9 11.7a5.7 5.7 0 0 0 8.1 8.1l5.5-5.5',
  remove: 'M8 8l8 8M16 8l-8 8',
  draw: 'M4.5 19.5l1-4L16 5l3 3L8.5 18.5l-4 1zM13.5 7.5l3 3',
};
const icon = (name) => svg('svg', { class: 'ix-icon', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, svg('path', { d: PATHS[name] }));
const ERROR_MS = 6000;
const isImage = (file) => String(file?.type ?? '').startsWith('image/');
/** A line that only names a file: a URL, a file path or a file URI. */
const NAMES_FILE = /^(?:(?:https?|file|data|blob):\S+|~?\/\S.*|[A-Za-z]:\\\S.*)$/i;

/** The files a paste carries: `files`, or its file items (some browsers fill only those). */
function pastedFiles(data) {
  const files = [...(data?.files ?? [])];
  if (files.length) return files;
  return [...(data?.items ?? [])].filter((item) => item.kind === 'file').map((item) => item.getAsFile()).filter(Boolean);
}

export function imageAttach(bridge, { label = '', draw = true } = {}) {
  const images = bridge?.images;
  if (!images || typeof images.prepare !== 'function') return null;
  const max = images.max ?? 6;
  const picker = el('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, tabindex: '-1', 'aria-hidden': 'true' });
  const button = el('button', { type: 'button', class: ['ix-btn', label ? 'ix-btn-ghost' : 'ix-btn-icon', 'tt-attach'], 'aria-label': 'Attach an image', title: 'Attach an image (or paste or drop one)' }, icon('attach'), label ? el('span', { text: label }) : null);
  const list = el('ul', { class: 'tt-thumbs', 'aria-label': 'Attached images' });
  const error = el('p', { class: 'tt-attach-error', role: 'alert', hidden: true });
  const sketchSlot = el('div', { class: 'tt-sketch', hidden: true });
  const tray = el('div', { class: 'tt-attach-tray', hidden: true }, sketchSlot, list, error, picker);
  /** [{ li, image, ready }] in the order attached; `image` once prepared */
  const items = [];
  const listeners = new Set();
  const cleanups = [];
  let errorTimer = 0;

  const changed = () => {
    tray.hidden = items.length === 0 && error.hidden && sketchSlot.hidden;
    button.disabled = items.length >= max;
    if (drawButton) drawButton.disabled = items.length >= max;
    for (const fn of listeners) fn();
  };

  // ---- the sketch pad ('Draw') ----
  let sketch = null;
  const drawButton = draw
    ? el('button', { type: 'button', class: 'ix-btn ix-btn-icon tt-attach tt-draw', 'aria-label': 'Draw something for the tutor', title: 'Draw (a stylus, a finger or the mouse)', 'aria-expanded': 'false' }, icon('draw'))
    : null;
  function openSketch(open) {
    if (open && !sketch) {
      sketch = paperPad({ label: 'Drawing for the tutor' });
      const addBtn = el('button', { type: 'button', class: 'ix-btn ix-btn-primary', onclick: () => addSketch() }, el('span', { text: 'Add the drawing' }));
      const cancelBtn = el('button', { type: 'button', class: 'ix-btn ix-btn-quiet', onclick: () => openSketch(false) }, el('span', { text: 'Cancel' }));
      sketchSlot.replaceChildren(sketch.node, el('div', { class: 'tt-sketch-actions' }, addBtn, cancelBtn));
    } else if (!open && sketch) {
      sketch.destroy();
      sketch = null;
      sketchSlot.replaceChildren();
    }
    sketchSlot.hidden = !open;
    drawButton?.setAttribute('aria-expanded', String(open));
    changed();
  }
  async function addSketch() {
    if (!sketch?.hasInk) {
      fail('Draw something first, or Cancel.');
      return;
    }
    const { blobs } = await sketch.images({ max: Math.max(1, max - items.length) });
    openSketch(false);
    add(blobs);
  }
  drawButton?.addEventListener('click', () => openSketch(!sketch));

  function fail(text) {
    clearTimeout(errorTimer);
    error.textContent = text;
    error.hidden = false;
    errorTimer = setTimeout(() => {
      error.hidden = true;
      changed();
    }, ERROR_MS);
    changed();
  }

  function remove(item, { focus = false } = {}) {
    const i = items.indexOf(item);
    if (i < 0) return;
    items.splice(i, 1);
    item.li.remove();
    if (focus) {
      const next = (items[i] ?? items[i - 1])?.li.querySelector('button');
      (next ?? button).focus();
    }
    changed();
  }

  function add(files) {
    const chosen = [...(files ?? [])];
    if (!chosen.length) return;
    error.hidden = true;
    const accepted = chosen.filter(isImage).slice(0, Math.max(0, max - items.length));
    if (accepted.length < chosen.length) fail(chosen.some((f) => !isImage(f)) ? 'Only images can be attached.' : `At most ${max} images per message.`);
    for (const file of accepted) {
      const img = el('img', { alt: '' });
      const drop = el('button', { type: 'button', class: 'tt-thumb-remove', 'aria-label': 'Remove this image', title: 'Remove' }, icon('remove'));
      const li = el('li', { class: 'tt-thumb is-loading' }, img, el('span', { class: 'ix-spinner', 'aria-hidden': 'true' }), drop);
      const item = { li, image: null, ready: null };
      item.ready = images.prepare(file).then(
        (image) => {
          item.image = image;
          img.src = image.thumb;
          img.alt = 'Attached image';
          li.classList.remove('is-loading');
        },
        (err) => {
          remove(item);
          fail(err instanceof Error ? err.message : String(err));
        },
      );
      drop.addEventListener('click', () => remove(item, { focus: true }));
      items.push(item);
      list.append(li);
    }
    changed();
  }

  picker.addEventListener('change', () => {
    add(picker.files);
    picker.value = '';
  });
  button.addEventListener('click', () => picker.click());

  /** The images of `list` once prepared, without the ones that failed or were removed meanwhile. */
  async function settled(list) {
    await Promise.all(list.map((item) => item.ready));
    return list.filter((item) => item.image && items.includes(item)).map((item) => item.image);
  }

  return {
    button,
    tray,
    get count() {
      return items.length;
    },
    listen(target) {
      const onPaste = (e) => {
        const data = e.clipboardData;
        const files = pastedFiles(data);
        if (!files.length) return;
        const text = data.getData('text/plain').trim();
        if (text && !text.split(/\r?\n/).every((line) => NAMES_FILE.test(line.trim()))) return;
        e.preventDefault();
        add(files);
      };
      const hasFiles = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files');
      const onOver = (e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        target.classList.add('is-drop');
      };
      const onLeave = () => target.classList.remove('is-drop');
      const onDrop = (e) => {
        target.classList.remove('is-drop');
        if (!hasFiles(e)) return;
        e.preventDefault();
        add(e.dataTransfer.files);
      };
      target.addEventListener('paste', onPaste);
      target.addEventListener('dragover', onOver);
      target.addEventListener('dragleave', onLeave);
      target.addEventListener('drop', onDrop);
      cleanups.push(() => {
        target.removeEventListener('paste', onPaste);
        target.removeEventListener('dragover', onOver);
        target.removeEventListener('dragleave', onLeave);
        target.removeEventListener('drop', onDrop);
      });
    },
    peek: () => settled([...items]),
    async take() {
      const taken = [...items];
      const out = await settled(taken);
      for (const item of taken) remove(item);
      return out;
    },
    drawButton,
    clear() {
      for (const item of [...items]) remove(item);
    },
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    destroy() {
      clearTimeout(errorTimer);
      listeners.clear();
      sketch?.destroy();
      for (const fn of cleanups) fn();
    },
  };
}
