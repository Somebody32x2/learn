/**
 * CodeMob: syntax-highlighted code block on the stage.
 *
 *   const c = s.code(source, { lang, x, y, size, anchor, visible, ... });
 *   c.highlightLines([1, 2]);   // emphasize lines 1 and 2 (1-based)
 *   c.clearHighlights();
 *   c.lineEl(n);                // the DOM element for line n (1-based)
 *   c.lineBox(n);               // stage box of line n
 *
 * Source is inserted as escaped text with syntax-highlighting spans from core/highlight.js.
 * Never passes through KaTeX — `#`, `\`, `%` etc. are safe.
 * Styles: .lx-code, .lx-code-line, .lx-hl in css/tokens.css.
 */
import { el } from './dom.js';
import { Mob } from './mobject.js';
import { highlight } from './highlight.js';

export class CodeMob extends Mob {
  /**
   * @param {Stage} stage
   * @param {string} source  — the source code (may contain newlines)
   * @param {object} opts
   * @param {string} [opts.lang='plain']  — 'c', 'sh', 'asm', 'plain', 'strace'
   * @param {number} [opts.size=24]       — font size in stage px
   * @param {string} [opts.color]         — override text color
   * @param {number[]} [opts.hl]          — lines to highlight initially (1-based)
   */
  constructor(stage, source, { lang = 'plain', size = 24, color, hl, ...opts } = {}) {
    const pre = el('pre', {
      class: 'lx-code',
      style: { fontSize: `${size}px`, color },
    });
    const code = el('code');
    pre.append(code);
    super(stage, pre, opts);
    this.source = source;
    this.lang = lang;
    this._code = code;
    this._lines = [];
    this._render(source, lang);
    if (hl) this.highlightLines(hl);
  }

  _render(source, lang) {
    const html = highlight(source, lang);
    this._code.innerHTML = html;
    this._lines = [...this._code.querySelectorAll('.lx-code-line')];
  }

  /** Replace the source code (re-renders). */
  setSource(source, lang) {
    this.source = source;
    if (lang !== undefined) this.lang = lang;
    this._render(source, this.lang);
    this._lines = [...this._code.querySelectorAll('.lx-code-line')];
    return this;
  }

  /** The DOM element for line n (1-based). */
  lineEl(n) {
    return this._lines[n - 1] || null;
  }

  /** Stage bounding box of line n (1-based). */
  lineBox(n) {
    const el = this.lineEl(n);
    if (!el) return null;
    return this.stage.toStage(el.getBoundingClientRect());
  }

  /** Highlight specific lines (1-based). Previous highlights are cleared first. */
  highlightLines(lines) {
    this.clearHighlights();
    for (const n of lines) {
      const el = this.lineEl(n);
      if (el) el.classList.add('lx-hl');
    }
    return this;
  }

  /** Remove all line highlights. */
  clearHighlights() {
    for (const el of this._lines) el.classList.remove('lx-hl');
    return this;
  }
}
