/**
 * Where each line starts in one recording of several lines (gen.mjs cuts Gemini recordings with it), and whether
 * the recording read markup aloud.
 *
 *   cues(dur, texts, heard) → [[start, end], …] | null
 *       dur: seconds of audio; texts: the lines as sent, in order; heard: Vosk words [{ w, s, e }] (align.py)
 *   spokenTags(heard, text) → [{ w, s, e }]
 *       heard words that name a tag ("pause", "break") when the text sent never says that word
 */
const tokens = (text) => text.toLowerCase().replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(Boolean);
const same = (a, b) => a === b || (a.length >= 4 && b.length >= 4 && a.slice(0, 3) === b.slice(0, 3));
const round = (s) => Math.round(s * 100) / 100;
const TAG_WORDS = ['pause', 'pauses', 'break'];

export function spokenTags(heard, text) {
  const said = new Set(tokens(text));
  return heard.filter((h) => TAG_WORDS.includes(h.w.toLowerCase()) && !said.has(h.w.toLowerCase()));
}

/** Edit distance, for words the recognizer half-heard ("init" as "knit"). */
function edits(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length];
}

/** Alignment score of a script word against a heard word: 2 the same, 1 close, -1 different. */
function score(a, b) {
  if (same(a, b)) return 2;
  const n = Math.max(a.length, b.length);
  return n >= 3 && edits(a, b) <= Math.floor(0.4 * n) ? 1 : -1;
}

/**
 * The script's words are aligned with the heard words as a whole (global alignment, gaps cost 1), so a misheard
 * opening ("module and knit names" for "module init names") is placed by the words around it, not searched for on
 * its own. The cut goes at the longest silence within a word or two of where one line's aligned words end and the
 * next line's begin (Gemini pauses between lines, almost never inside a word; the recognizer splits words, "ls mod"
 * for "lsmod", and the alignment can give the first piece to the line before), less 0.3 s of it at most. Null when
 * the audio doesn't hold the script: a line with almost nothing heard (skipped, or read as something else), under
 * 60% of all words heard, or a line under 0.3 s.
 */
export function cues(dur, texts, heard) {
  const script = texts.flatMap((t, line) => tokens(t).map((w) => ({ w, line })));
  const said = heard.map((h) => tokens(h.w)[0] ?? h.w.toLowerCase());
  const n = script.length;
  const m = said.length;
  if (!n || !m) return null;
  // dp[i][j]: best score of script[0..i) against said[0..j); step: 0 diagonal, 1 script word unheard, 2 extra heard word
  const width = m + 1;
  const dp = new Float64Array((n + 1) * width);
  const step = new Uint8Array((n + 1) * width);
  for (let i = 1; i <= n; i++) (dp[i * width] = -i), (step[i * width] = 1);
  for (let j = 1; j <= m; j++) (dp[j] = -j), (step[j] = 2);
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const diag = dp[(i - 1) * width + j - 1] + score(script[i - 1].w, said[j - 1]);
      const up = dp[(i - 1) * width + j] - 1;
      const left = dp[i * width + j - 1] - 1;
      const best = Math.max(diag, up, left);
      dp[i * width + j] = best;
      step[i * width + j] = best === diag ? 0 : best === up ? 1 : 2;
    }
  }
  // Walk back: the heard words aligned to each line, and how many of its words were heard.
  const first = texts.map(() => Infinity);
  const last = texts.map(() => -1);
  const found = texts.map(() => 0);
  for (let i = n, j = m; i > 0 || j > 0; ) {
    const s = step[i * width + j];
    if (i > 0 && j > 0 && s === 0) {
      const { w, line } = script[i - 1];
      first[line] = Math.min(first[line], j - 1);
      last[line] = Math.max(last[line], j - 1);
      if (score(w, said[j - 1]) > 0) found[line]++;
      i--, j--;
    } else if (i > 0 && (j === 0 || s === 1)) i--;
    else j--;
  }
  const words = texts.map((t) => tokens(t).length);
  if (found.reduce((a, b) => a + b, 0) < 0.6 * n) return null;
  if (found.some((f, k) => words[k] && f < Math.max(1, Math.ceil(0.3 * words[k])))) return null;
  const starts = [0];
  for (let k = 1; k < texts.length; k++) {
    const p = last[k - 1];
    const f = first[k];
    if (p < 0 || !Number.isFinite(f) || f <= p) return null;
    // the longest silence near the boundary, between the previous line's first word and this line's last
    const gap = (i) => heard[i].s - heard[i - 1].e;
    let at = p + 1;
    for (let i = Math.max(first[k - 1] + 1, p - 1); i <= Math.min(f + 2, last[k]); i++) if (gap(i) > gap(at)) at = i;
    const t = round(heard[at].s - Math.min(0.3, Math.max(0, heard[at].s - heard[at - 1].e) / 2));
    if (t - starts.at(-1) < 0.3) return null;
    starts.push(t);
  }
  if (dur - starts.at(-1) < 0.3) return null;
  return starts.map((t, k) => [t, starts[k + 1] ?? round(dur)]);
}
