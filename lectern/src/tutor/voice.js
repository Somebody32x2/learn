/**
 * Voice controls for the inline tutor (private mode only: they need `bridge.voice`, see CONTRACT.md "Tutor bridge").
 * Speaking to the tutor (dictation) and the tutor's replies read aloud, in the cards and the Ask box.
 *
 *   micButton(voice, { onText, label }) → { node, strip, cancel(), destroy() }
 *       node: the mic button (hidden until the tutor reports speech input); strip: the recording row to place under
 *       the text box (level meter, time, the words heard so far, Cancel; errors). A press held 300 ms or longer
 *       records until it is let go (push-to-talk); a shorter tap records until the next tap; Enter / Space toggle.
 *       onText(text) gets the transcription. `label`: visible text beside the icon ('' = icon only). cancel()
 *       throws away a recording or transcription under way.
 *   speakToggle(voice) → { node, destroy() }
 *       'Read replies aloud' (aria-pressed, voice.auto), hidden until the tutor reports speech output.
 *   sayButton(voice, key, getText) → { node, sync(), destroy() }
 *       play / stop reading one finished reply aloud; hidden while getText() is empty or without speech output.
 *   insertText(area, text)
 *       appends dictated text to a textarea and fires 'input' (drafts save, previews update).
 */
import { el, svg } from '../core/dom.js';

const HOLD_MS = 300;
const BARS = 16;
const PATHS = {
  mic: 'M12 3.5a2.5 2.5 0 0 1 2.5 2.5v5.5a2.5 2.5 0 0 1-5 0V6A2.5 2.5 0 0 1 12 3.5zM6.5 11a5.5 5.5 0 0 0 11 0M12 16.5v4',
  speakOn: 'M11 5 6.5 9H3.5v6h3l4.5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13',
  speakOff: 'M11 5 6.5 9H3.5v6h3l4.5 4zM21.5 9.5l-5 5M16.5 9.5l5 5',
  play: 'M8.5 6v12l9.5-6z',
  stop: 'M7.5 7.5h9v9h-9z',
};
const icon = (name) => svg('svg', { class: 'ix-icon', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, svg('path', { d: PATHS[name] }));
const setIcon = (button, name) => {
  if (button.dataset.icon === name) return;
  button.dataset.icon = name;
  button.querySelector('svg')?.replaceWith(icon(name));
};
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function insertText(area, text) {
  const before = area.value.replace(/\s+$/, '');
  area.value = before ? `${before} ${text}` : text;
  area.dispatchEvent(new Event('input', { bubbles: true }));
}

export function micButton(voice, { onText, label = '' }) {
  const node = el('button', { type: 'button', class: ['ix-btn', label ? 'ix-btn-ghost' : 'ix-btn-icon', 'tt-mic'], hidden: true, 'aria-pressed': 'false' }, icon('mic'), el('span', { text: label }));
  const bars = Array.from({ length: BARS }, () => el('i'));
  const time = el('span', { class: 'tt-rec-time', text: '0:00' });
  const words = el('span', { class: 'tt-rec-words' });
  const spinner = el('span', { class: 'ix-spinner', 'aria-hidden': 'true', hidden: true });
  const cancel = el('button', { type: 'button', class: 'ix-btn ix-btn-quiet tt-rec-cancel' }, el('span', { text: 'Cancel' }));
  const meter = el('span', { class: 'tt-meter', 'aria-hidden': 'true' }, ...bars);
  const strip = el('div', { class: 'tt-rec', role: 'status', hidden: true }, spinner, meter, time, words, cancel);
  let rec = null; // the recording: { handle, mode: 'hold' | 'tap', phase }
  let press = null;
  let errorTimer = 0;

  const paint = () => {
    node.hidden = !voice.stt && !rec;
    const phase = rec?.phase ?? '';
    const recording = phase === 'starting' || phase === 'listening';
    node.classList.toggle('is-on', recording);
    node.setAttribute('aria-pressed', String(recording));
    node.disabled = phase === 'transcribing';
    const name = phase === 'transcribing' ? 'Transcribing…' : recording ? 'Finish recording' : 'Talk: hold, or tap to talk hands-free';
    node.setAttribute('aria-label', name);
    node.title = name;
  };

  function show(state) {
    clearTimeout(errorTimer);
    const recording = state.phase === 'starting' || state.phase === 'listening';
    strip.hidden = false;
    strip.classList.toggle('is-error', state.phase === 'error' || !!state.quiet);
    spinner.hidden = state.phase !== 'transcribing';
    meter.hidden = !recording;
    time.hidden = !recording;
    time.textContent = clock(state.seconds ?? 0);
    const levels = state.levels ?? [];
    bars.forEach((bar, i) => {
      const level = levels[i - BARS + levels.length] ?? 0;
      bar.style.transform = `scaleY(${Math.max(0.12, level).toFixed(3)})`;
    });
    words.textContent =
      state.phase === 'error' ? state.error
        : state.phase === 'transcribing' ? 'Transcribing…'
          : state.quiet ? 'No sound from the microphone. Check the input or permissions.'
            : state.phase === 'starting' ? 'Starting the microphone…'
              : state.words || (rec?.mode === 'hold' ? 'Listening… let go to finish' : 'Listening… tap the mic to finish');
    cancel.hidden = !(recording || state.phase === 'transcribing');
    if (state.phase === 'error') errorTimer = setTimeout(() => (strip.hidden = true), 6000);
  }

  function begin(mode) {
    voice.unlock();
    const r = { mode, phase: 'starting', handle: null };
    rec = r;
    r.handle = voice.record({
      onUpdate: (state) => {
        if (rec !== r) return;
        r.phase = state.phase;
        if (state.phase === 'done' || state.phase === 'cancelled' || state.phase === 'error') rec = null;
        if (state.phase === 'cancelled') strip.hidden = true;
        else if (state.phase === 'done') {
          strip.hidden = true;
          // finished with what was recorded after a problem (the mic was taken away): say so
          if (state.error) show({ phase: 'error', error: state.error });
          onText?.(state.text);
        } else show(state);
        paint();
      },
    });
    paint();
  }

  const finish = () => rec?.handle?.finish();

  node.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || rec?.phase === 'transcribing') return;
    e.preventDefault();
    if (rec) {
      finish();
      return;
    }
    try {
      node.setPointerCapture(e.pointerId);
    } catch {}
    press = { id: e.pointerId, at: Date.now() };
    begin('hold');
  });
  const up = (e) => {
    if (!press || e.pointerId !== press.id) return;
    const held = Date.now() - press.at >= HOLD_MS;
    press = null;
    if (!rec) return;
    if (held) finish();
    else {
      rec.mode = 'tap';
      if (rec.phase === 'listening') words.textContent = 'Listening… tap the mic to finish';
    }
  };
  node.addEventListener('pointerup', up);
  node.addEventListener('pointercancel', up);
  node.addEventListener('contextmenu', (e) => e.preventDefault());
  // pointer presses are handled above; clicks from the keyboard or assistive tech (detail 0) toggle
  node.addEventListener('click', (e) => {
    if (e.detail !== 0 || rec?.phase === 'transcribing') return;
    if (rec) finish();
    else begin('tap');
  });
  cancel.addEventListener('click', () => rec?.handle?.cancel());

  const unsubscribe = voice.subscribe(paint);
  paint();
  return {
    node,
    strip,
    cancel() {
      rec?.handle?.cancel();
    },
    destroy() {
      unsubscribe();
      clearTimeout(errorTimer);
      rec?.handle?.cancel();
      rec = null;
    },
  };
}

export function speakToggle(voice) {
  const node = el('button', { type: 'button', class: 'ix-btn ix-btn-icon tt-speak', hidden: true, 'aria-pressed': 'false' }, icon('speakOff'), el('span'));
  node.dataset.icon = 'speakOff';
  const paint = () => {
    node.hidden = !voice.tts;
    const on = voice.auto;
    node.setAttribute('aria-pressed', String(on));
    node.classList.toggle('is-on', on);
    setIcon(node, on ? 'speakOn' : 'speakOff');
    const name = on ? 'Stop reading replies aloud' : 'Read replies aloud';
    node.setAttribute('aria-label', name);
    node.title = name;
  };
  node.addEventListener('click', () => {
    voice.auto = !voice.auto;
  });
  const unsubscribe = voice.subscribe(paint);
  paint();
  return { node, destroy: unsubscribe };
}

export function sayButton(voice, key, getText) {
  const node = el('button', { type: 'button', class: 'ix-btn ix-btn-quiet tt-say', hidden: true }, icon('play'));
  node.dataset.icon = 'play';
  const sync = () => {
    node.hidden = !voice.tts || !getText();
    const on = voice.reading === key;
    node.classList.toggle('is-on', on);
    setIcon(node, on ? 'stop' : 'play');
    const name = on ? 'Stop reading aloud' : 'Read aloud';
    node.setAttribute('aria-label', name);
    node.title = name;
  };
  node.addEventListener('click', () => voice.say(key, getText()));
  const unsubscribe = voice.subscribe(sync);
  sync();
  return { node, sync, destroy: unsubscribe };
}
