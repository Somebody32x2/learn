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

/**
 * Each boundary is searched near where the speaking rate puts it, at the line's first words as heard (2 of its first
 * 3), else just after the previous line's last words, and placed just before those words. Null when a boundary
 * can't be found that way: the recording is then not cut.
 */
export function cues(dur, texts, heard) {
  const weights = texts.map((t) => t.length);
  const rate = weights.reduce((a, b) => a + b, 0) / dur; // characters per second
  const starts = [0];
  for (let k = 1; k < texts.length; k++) {
    const len = weights[k - 1] / rate;
    const est = starts.at(-1) + len;
    const near = (x) => Math.abs(x - est) <= Math.max(8, 0.4 * len) && x > starts.at(-1) + 0.4 * len;
    const match = (want, at) => want.filter((x, j) => heard[at + j] && same(heard[at + j].w, x)).length;
    const want = tokens(texts[k]).slice(0, 3);
    let i = heard
      .map((w, at) => ({ at, n: match(want, at) }))
      .filter(({ at, n }) => n >= Math.min(2, want.length) && near(heard[at].s))
      .sort((a, b) => b.n - a.n || Math.abs(heard[a.at].s - est) - Math.abs(heard[b.at].s - est))[0]?.at;
    if (i == null) {
      const last = tokens(texts[k - 1]).slice(-3);
      const end = heard
        .map((w, at) => ({ at, n: match(last, at) }))
        .filter(({ at, n }) => n >= Math.min(2, last.length) && heard[at + last.length] && near(heard[at + last.length - 1].e))
        .sort((a, b) => b.n - a.n || Math.abs(heard[a.at + last.length - 1].e - est) - Math.abs(heard[b.at + last.length - 1].e - est))[0];
      if (end) i = end.at + last.length;
    }
    if (i == null || i === 0) return null;
    starts.push(round(heard[i].s - Math.min(0.3, Math.max(0, heard[i].s - heard[i - 1].e) / 2)));
  }
  return starts.map((t, k) => [t, starts[k + 1] ?? round(dur)]);
}
