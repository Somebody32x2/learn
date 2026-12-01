/**
 * Breaking a long display formula into lines for narrow screens (KaTeX never wraps display math).
 *
 *   stackTex(tex) → TeX | null   the same formula as an aligned block, one step per line: a chain
 *                                "a = b = c" becomes "a &= b \\ &= c", and statements joined by \qquad (or ,\quad)
 *                                go on lines of their own. null when there is nothing to break.
 *
 * Only top-level breaks are used: an "=" inside braces, \left…\right or an environment stays where it is. Rows with
 * a second alignment column (&&) are left alone.
 */

const SEP = /^(?:,\s*)?\\q?quad\b\s*/;

/** Splits one row at its top-level "=" signs and statement separators: [{ kind: 'start' | 'eq' | 'sep', text }]. */
function pieces(row) {
  const out = [{ kind: 'start', text: '' }];
  let depth = 0;
  let i = 0;
  const cur = () => out[out.length - 1];
  while (i < row.length) {
    const rest = row.slice(i);
    const ch = row[i];
    if (ch === '\\') {
      const m = /^\\(left|right|begin|end)\b/.exec(rest);
      if (m) {
        depth += m[1] === 'left' || m[1] === 'begin' ? 1 : -1;
        cur().text += m[0];
        i += m[0].length;
        continue;
      }
      if (depth === 0) {
        const sep = SEP.exec(rest);
        if (sep && cur().text.trim()) {
          out.push({ kind: 'sep', text: '' });
          i += sep[0].length;
          continue;
        }
      }
      // a control word or symbol, copied whole (\{ and \} are not braces)
      const w = /^\\(?:[a-zA-Z]+|.)/.exec(rest)[0];
      cur().text += w;
      i += w.length;
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    else if (ch === ',' && depth === 0 && SEP.test(rest)) {
      out.push({ kind: 'sep', text: '' });
      i += SEP.exec(rest)[0].length;
      continue;
    } else if (ch === '=' && depth === 0) {
      out.push({ kind: 'eq', text: '' });
      i++;
      continue;
    }
    cur().text += ch;
    i++;
  }
  return out.map((p) => ({ ...p, text: p.text.trim() }));
}

/** Top-level rows of an aligned block (split at \\ outside braces and nested environments). */
function rows(body) {
  const out = [''];
  let depth = 0;
  for (let i = 0; i < body.length; i++) {
    const rest = body.slice(i);
    const m = /^\\(left|right|begin|end)\b/.exec(rest);
    if (m) {
      depth += m[1] === 'left' || m[1] === 'begin' ? 1 : -1;
      out[out.length - 1] += m[0];
      i += m[0].length - 1;
      continue;
    }
    if (rest.startsWith('\\\\') && depth === 0) {
      out.push('');
      i++;
      continue;
    }
    if (rest[0] === '\\') {
      out[out.length - 1] += rest.slice(0, 2);
      i++;
      continue;
    }
    if (rest[0] === '{') depth++;
    else if (rest[0] === '}') depth--;
    out[out.length - 1] += rest[0];
  }
  return out.map((r) => r.trim()).filter(Boolean);
}

/** One row → its lines in the aligned block. */
function stackRow(row) {
  if (row.includes('&&')) return [row];
  const ps = pieces(row.replace(/&/g, ''));
  const lines = [];
  let line = null;
  for (const p of ps) {
    if (p.kind === 'start' || p.kind === 'sep') {
      if (line) lines.push(line);
      line = p.text;
      continue;
    }
    // "=": the first one of a statement is the alignment point, later ones start a new line under it
    if (!line.includes('&=')) line += ` &= ${p.text}`;
    else {
      lines.push(line);
      line = `&= ${p.text}`;
    }
  }
  if (line !== null) lines.push(line);
  // a statement without "=" starts at the alignment point instead of ending at it
  return lines.map((l) => (l.includes('&') ? l : `&${l}`));
}

export function stackTex(tex) {
  const src = tex.trim();
  const m = /^\\begin\{aligned\}([\s\S]*)\\end\{aligned\}$/.exec(src);
  const before = m ? rows(m[1]) : [src];
  const lines = before.flatMap(stackRow);
  if (lines.length <= before.length) return null;
  return `\\begin{aligned} ${lines.join(' \\\\ ')} \\end{aligned}`;
}
