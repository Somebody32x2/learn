/**
 * Queued tutor checks: AI checks asked for while the tutor can't be reached (the private site offline, tutor/detect.js
 * tutorMode() 'offline', or a live page whose request failed for want of a network) wait in the card's own synced
 * record and go out later, one at a time, from the next live page (this device or another). CONTRACT.md "Queued
 * tutor checks" has the whole picture.
 *
 * The record (the card's `wo:`, `cp:` or `pt:` entry in the attempts area, so it survives reloads and follows the
 * learner across devices):
 *   queued: { kind, at, id, device, claim: { by, at } | null, tries?, …the kind's own fields }
 *     kind 'grade' (workout), 'explain' (explain-back), 'practice' | 'practice-chat' (practice view; text,
 *     withQuestion, paper, answer, order). What the learner wrote is read when it is sent (the card's own fields),
 *     so later edits go too; the paper goes as it is then; photos are memory-only and never wait.
 *   returned: { kind, at, verdict?, error? }  set when a queued check sent in the background came back (or gave up);
 *     cleared once the card is shown (seen).
 *
 * Pure helpers (tested): queuedPatch, claimable, sendingNow, claimPatch, releasePatch, failPatch, owns, pickNext,
 * summarize.
 * Cards: newToken() → a claim owner (one per sending card instance); claim then confirmClaim(store, key, token) (waits
 * for the tutor's state sync to settle, re-reads, and checks the claim is still ours) before sending; the thread's
 * first mark clears `queued`. hold(key) → release: the card is on screen and sends its own (the runner skips it).
 * emitQueue({ type, key, source }) / onQueue(fn): changes made on this page (the store only announces other tabs').
 * noteOffline(), canSend(bridge), networkFailure(view): the request failed for want of a network.
 *
 * Runner: queueRunner(store, bridge) (one per store) → { register(prefix, mount), kick(delay), status() }.
 *   mount(key, entry, { host, done }) → { destroy() } | null (null: nothing to send there, skipped for this page):
 *   renders the card off-screen in `host` with ctx.sendQueued = done; the card claims, sends through its own code
 *   path (context, paper images), stores the thread mark and the verdict as it always does, sets `returned` when the
 *   reply is finished and calls done({ ok } | { offline } | { skipped }). The runner waits for it (at most
 *   REPLY_WAIT), destroys the card and goes on to the next; it stops on { offline }. It runs on register, on the
 *   `online` event, when a check is queued, when another tab or device changes the store, when the page is shown
 *   again, and after a backoff while checks still wait.
 */
import { tutorMode } from './detect.js';

export const PREFIXES = ['wo:', 'cp:', 'pt:'];
/** A claim older than this is taken as abandoned (the page that made it went away mid-send). */
export const CLAIM_TTL = 3 * 60 * 1000;
/** A check with paper queued on another device waits this long for that device's ink to reach the tutor. */
export const PAPER_GRACE = 15 * 60 * 1000;
/** After a network failure, nothing is sent for this long (unless the browser says it is back online). */
export const OFFLINE_PAUSE = 15 * 1000;
/** How long a claim is left to settle across devices before it is trusted. */
export const CONFIRM_MS = 1200;
/** How long the runner waits for one reply before going on (the card keeps the thread mark either way). */
export const REPLY_WAIT = 4 * 60 * 1000;
/** Sends that failed for another reason than the network: after this many the check is given up. */
export const MAX_TRIES = 3;

// ---------------------------------------------------------------- pure

/** The patch that queues a check: `payload` is { kind, …its fields }. */
export function queuedPatch(payload, { now, device = null, id = null } = {}) {
  return {
    queued: { ...payload, at: now, id: id ?? `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`, device, claim: null, tries: 0 },
    returned: null,
  };
}

/** The check may be claimed by `by`: unclaimed, already `by`'s, or its claim has gone stale. */
export function claimable(q, { now, by = null, ttl = CLAIM_TTL } = {}) {
  if (!q || typeof q !== 'object' || !q.kind) return false;
  const c = q.claim;
  if (!c) return true;
  if (by !== null && c.by === by) return true;
  return !(now - (Number(c.at) || 0) < ttl);
}

/** Some page is sending it now (a fresh claim). */
export const sendingNow = (q, now, ttl = CLAIM_TTL) => Boolean(q?.kind && q.claim && now - (Number(q.claim.at) || 0) < ttl);

export const owns = (q, by) => Boolean(q?.claim && q.claim.by === by);

export const claimPatch = (q, by, now) => ({ queued: { ...q, claim: { by, at: now } } });

export const releasePatch = (q) => ({ queued: q ? { ...q, claim: null } : null });

/** A send refused for another reason than the network: tried again later, given up after MAX_TRIES. */
export function failPatch(q, error, now) {
  const tries = (Number(q?.tries) || 0) + 1;
  if (tries >= MAX_TRIES) return { queued: null, returned: { kind: q?.kind ?? null, at: now, error: String(error ?? '') } };
  return { queued: { ...q, claim: null, tries } };
}

/**
 * The next check to send from `entries` ([[key, record]]): the oldest claimable one not in `skip`. A check with paper
 * queued on another device waits PAPER_GRACE for that device's ink to sync, so it goes from there if it can.
 */
export function pickNext(entries, { now, device = null, skip = null, ttl = CLAIM_TTL, grace = PAPER_GRACE } = {}) {
  let best = null;
  for (const [key, value] of entries) {
    const q = value?.queued;
    if (!q?.kind || skip?.has(key) || !claimable(q, { now, ttl })) continue;
    if (q.paper && device && q.device && q.device !== device && now - (Number(q.at) || 0) < grace) continue;
    if (!best || (Number(q.at) || 0) < (Number(best.entry.queued.at) || 0)) best = { key, entry: value };
  }
  return best;
}

/** Counts for the status line: { queued, sending, returned }. */
export function summarize(entries, { now, ttl = CLAIM_TTL } = {}) {
  let queued = 0;
  let sending = 0;
  let returned = 0;
  for (const [, v] of entries) {
    if (v?.queued?.kind) {
      queued++;
      if (sendingNow(v.queued, now, ttl)) sending++;
    }
    if (v?.returned) returned++;
  }
  return { queued, sending, returned };
}

/** Every record with a queued or returned check. */
export const queueEntries = (store) => PREFIXES.flatMap((p) => store.entries(p)).filter(([, v]) => v?.queued?.kind || v?.returned);

// ---------------------------------------------------------------- this page

const bus = typeof EventTarget === 'function' ? new EventTarget() : null;

/** Tells this page's listeners (cards showing the same record, the status line, the runner). */
export function emitQueue(detail) {
  if (!bus) return;
  const e = new Event('queue');
  e.detail = detail;
  bus.dispatchEvent(e);
}

export function onQueue(fn) {
  if (!bus) return () => {};
  const h = (e) => fn(e.detail ?? {});
  bus.addEventListener('queue', h);
  return () => bus.removeEventListener('queue', h);
}

const PAGE = Math.random().toString(36).slice(2, 10);
let seq = 0;
export const newToken = () => `${PAGE}.${++seq}`;

/** This device, for a check queued with paper (localStorage, never synced). */
export function deviceId() {
  try {
    let id = localStorage.getItem('lectern.device');
    if (!id) localStorage.setItem('lectern.device', (id = Math.random().toString(36).slice(2, 12)));
    return id;
  } catch {
    return PAGE;
  }
}

/** Checks can be queued here: offline on the private site, or live (after a failed send). Never on the public site. */
export const canQueue = () => tutorMode() !== 'public';

const held = new Map();
/** A card on screen sends its own queued check: the runner leaves it alone until released. */
export function hold(key) {
  held.set(key, (held.get(key) ?? 0) + 1);
  let done = false;
  return () => {
    if (done) return;
    done = true;
    const n = (held.get(key) ?? 1) - 1;
    if (n > 0) held.set(key, n);
    else held.delete(key);
  };
}

let pausedAt = 0;
if (typeof window !== 'undefined') addEventListener('online', () => (pausedAt = 0));
export function noteOffline() {
  pausedAt = Date.now();
  emitQueue({ type: 'offline' });
}
export const canSend = (bridge) => Boolean(bridge) && (typeof navigator === 'undefined' || navigator.onLine !== false) && Date.now() - pausedAt > OFFLINE_PAUSE;

/** A conversation's request that failed for want of a network (nothing reached the tutor). */
export function networkFailure(view) {
  if (view?.status !== 'error' || view.thread) return false;
  return (typeof navigator !== 'undefined' && navigator.onLine === false) || /fetch|network|load failed|offline|lost contact/i.test(String(view.error ?? ''));
}

/** The request failed before reaching the tutor for some other reason (a refused image, a server error). */
export const requestFailed = (view) => view?.status === 'error' && !view.thread && view.retry === 'start';

/**
 * Claims a queued check for `token` (written at once and flushed, so other tabs and the tutor sync see it); `source`:
 * the claiming card, which its own queue listener skips.
 */
export function claim(store, key, token, source = null) {
  const q = store.get(key)?.queued;
  if (!claimable(q, { now: Date.now(), by: token })) return false;
  store.put(key, claimPatch(q, token, Date.now()));
  store.flush?.();
  emitQueue({ type: 'claim', key, source });
  return true;
}

/** Waits for the claim to settle (the tutor merges the devices' copies), then checks it is still ours. */
export async function confirmClaim(store, key, token, wait = CONFIRM_MS) {
  await new Promise((r) => setTimeout(r, wait));
  store.reload?.(['attempts']);
  return owns(store.get(key)?.queued, token);
}

// ---------------------------------------------------------------- the runner

const runners = new WeakMap();

export function queueRunner(store, bridge = null) {
  let r = runners.get(store);
  if (!r) runners.set(store, (r = makeRunner(store)));
  if (bridge && !r.bridge) {
    r.bridge = bridge;
    r.kick(300);
  }
  return r;
}

function makeRunner(store) {
  const mounts = new Map();
  const dead = new Set(); // keys whose card could not be mounted here (unknown lecture or item)
  let running = false;
  let current = null;
  let timer = 0;
  let failures = 0;
  let listening = false;

  const me = {
    bridge: null,
    register(prefix, mount) {
      mounts.set(prefix, mount);
      listen();
      me.kick(300);
    },
    kick(delay = 0) {
      if (!me.bridge || typeof document === 'undefined') return;
      clearTimeout(timer);
      timer = setTimeout(run, delay);
    },
    get current() {
      return current;
    },
    status() {
      const s = summarize(queueEntries(store), { now: Date.now() });
      return { ...s, sending: Math.max(s.sending, current ? 1 : 0) };
    },
  };

  function listen() {
    if (listening || typeof window === 'undefined') return;
    listening = true;
    addEventListener('online', () => me.kick(0));
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && me.kick(500));
    store.onChange(() => !running && me.kick(800));
    onQueue((d) => (d.type === 'queued' || d.type === 'released') && !running && me.kick(300));
  }

  const entries = () => [...mounts.keys()].flatMap((p) => store.entries(p));

  async function run() {
    timer = 0;
    if (running || !mounts.size) return;
    if (!canSend(me.bridge)) return later();
    running = true;
    // cards on screen send their own: tell those with a queued check that the tutor may be back
    for (const k of held.keys()) if (store.get(k)?.queued?.kind) emitQueue({ type: 'nudge', key: k });
    let offline = false;
    const tried = new Set(dead);
    const before = dead.size;
    try {
      for (;;) {
        const next = pickNext(entries(), { now: Date.now(), device: deviceId(), skip: new Set([...tried, ...held.keys()]) });
        if (!next) break;
        tried.add(next.key);
        current = next.key;
        emitQueue({ type: 'running', key: current });
        const out = await sendOne(next);
        if (out.skipped === 'mount') dead.add(next.key);
        if (out.offline) {
          offline = true;
          noteOffline();
          break;
        }
        if (!canSend(me.bridge)) break;
      }
    } catch (err) {
      console.error('lectern: queued checks', err);
    } finally {
      running = false;
      // something was tried: listeners (the status line, the bank's rows) look again
      if (current || tried.size > before) emitQueue({ type: 'idle' });
      current = null;
    }
    failures = offline ? failures + 1 : 0;
    later();
  }

  /** Checks still wait (claimed elsewhere, paper still syncing, offline): look again after a backoff. */
  function later() {
    const waiting = entries().some(([k, v]) => v?.queued?.kind && !dead.has(k));
    if (waiting) me.kick(Math.min(5 * 60 * 1000, 30 * 1000 * 2 ** Math.min(failures, 4)));
  }

  function sendOne({ key, entry }) {
    const mount = mounts.get(PREFIXES.find((p) => key.startsWith(p)));
    return new Promise((resolve) => {
      const host = document.createElement('div');
      host.className = 'lx-queue-host';
      host.setAttribute('aria-hidden', 'true');
      host.inert = true;
      document.body.append(host);
      let view = null;
      let over = false;
      let gone = false;
      const drop = () => {
        if (gone) return;
        gone = true;
        try {
          view?.destroy?.();
        } catch (err) {
          console.error(err);
        }
        host.remove();
      };
      const end = (result) => {
        if (over) return;
        over = true;
        clearTimeout(wait);
        // after the card's own callback has run to its end
        setTimeout(() => view && drop(), 0);
        resolve(result ?? {});
      };
      const wait = setTimeout(() => end({ timeout: true }), REPLY_WAIT);
      Promise.resolve()
        .then(() => mount(key, entry, { host, done: end }))
        .then((v) => {
          view = v ?? null;
          if (!v) {
            host.remove();
            end({ skipped: 'mount' });
          } else if (over) setTimeout(drop, 0);
        })
        .catch((err) => {
          console.error('lectern: a queued check could not be sent', err);
          host.remove();
          end({ skipped: 'mount' });
        });
    });
  }

  return me;
}
