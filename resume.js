/**
 * Resume where you left off. A classic script (no module, no dependencies) that every page of the hub
 * includes early in <head>: the hub itself (resume.js) and every subject page (../resume.js, ../../resume.js).
 *
 * - Remembers the last lesson page you were on: localStorage `learn.resume.v1` =
 *   { path (relative to the hub, with search + hash), title, y (scrollY), at (ms) }. Device-local on the public
 *   site; the private site's tutor syncs it (newest visit wins), so every device continues where any left off.
 *   Never the hub page itself, never `_tutor/` pages.
 * - Installed app (display-mode standalone): the first hub load of an app session jumps straight to that page
 *   (sessionStorage `learn.session` marks a session as started, so going back to the hub later stays there).
 * - Arriving with sessionStorage `learn.resume.restore` = '1' (the launch jump above, or the hub's "Continue"
 *   card) puts the scroll position back once the page has rendered.
 * - Tells the service worker a few seconds after each page has loaded online, and whenever the device comes back
 *   online ('learn:online'), so classes saved for offline use catch up with the server (sw.js decides whether a
 *   check is due) without competing with the page's own loading; not when this device has turned that off in the
 *   hub's Downloads sheet (localStorage `learn.offline.auto` = '0', hub/offline.js).
 * - Study time on lesson pages: seconds of active study per day, per top-level folder (the subject), and per kind:
 *   'p' practice or 'l' lesson. Active = the page visible and inputs (pointer, pen, keys, scrolling) less than
 *   IDLE_MS apart; after IDLE_MS without one it times out and keeps only GRACE_MS of that wait. Playing narration
 *   counts too, up to MEDIA_IDLE_MS after the last input. A practice view says so while it is open:
 *   `window.learnStudy.kind('practice')`, and `kind('lesson')` when it closes (or sets
 *   `document.documentElement.dataset.studyKind` itself); `kind('practice', 'ldm')` counts it for another class's
 *   folder. `learnStudy.input()` counts activity elsewhere as input here, and `learnStudy.off(true)` stops a page
 *   counting its own time: the desk's writing and answers are input on the laptop that put the problem there, and
 *   the desk itself counts nothing, so the two devices never count the same minutes. Stored per week in localStorage
 *   `learn.study.<that week's Monday, YYYY-MM-DD>.visited.v1` = { '<device>|<YYYY-MM-DD>|<folder>|<p or l>': seconds },
 *   each device adding only to its own entries (its id in `learn.device`). The private tutor syncs every
 *   `*.visited.v1` key by keeping the larger number of each entry, so the devices' entries add up without one
 *   overwriting another's. Weeks older than KEEP_WEEKS are removed (on the server too). hub/study.js reads them.
 *
 * The hub's root is derived from this script's own URL, so the site works at any root or path prefix.
 */
(function () {
  'use strict';
  var KEY = 'learn.resume.v1';
  var FLAG = 'learn.resume.restore';
  var SESSION = 'learn.session';
  var MAX_AGE = 30 * 24 * 3600 * 1000;
  var SETTLE_MS = 3000;
  var AUTO = 'learn.offline.auto';

  var script = document.currentScript;
  // No script URL, or a URL without its trailing slash (the page's inline script is about to add it).
  if (!script || !script.src || !/\/$|\.[a-z]+$/i.test(location.pathname)) return;
  var root = new URL('./', script.src).href;
  var href = location.href;
  if (href.indexOf(root) !== 0) return;
  var path = href.slice(root.length);
  var file = path.split(/[?#]/)[0];
  var isHub = file === '' || file === 'index.html';
  var ignored = /^_tutor\//.test(file);

  function online() {
    var worker = navigator.serviceWorker && navigator.serviceWorker.controller;
    var auto = true;
    try {
      auto = localStorage.getItem(AUTO) !== '0';
    } catch (e) {}
    if (worker && auto && navigator.onLine !== false) worker.postMessage('learn:online');
  }
  function settled() {
    setTimeout(online, SETTLE_MS);
  }
  if (document.readyState === 'complete') settled();
  else addEventListener('load', settled);
  addEventListener('online', online);

  function read() {
    try {
      var r = JSON.parse(localStorage.getItem(KEY));
      return r && typeof r.path === 'string' ? r : null;
    } catch (e) {
      return null;
    }
  }
  function session(key, value) {
    try {
      if (value === undefined) return sessionStorage.getItem(key);
      if (value === null) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, value);
    } catch (e) {}
    return null;
  }
  /** Absolute URL of a saved path, only if it stays inside the hub. */
  function target(r) {
    try {
      var url = new URL(r.path, root).href;
      return url.indexOf(root) === 0 ? url : null;
    } catch (e) {
      return null;
    }
  }

  var installed = false;
  try {
    installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  } catch (e) {}

  // Launch: the installed app opens on the hub; go back to the last page instead, before the hub paints.
  if (isHub && installed && !session(SESSION)) {
    var last = read();
    var url = last && Date.now() - (last.at || 0) < MAX_AGE && target(last);
    session(SESSION, '1');
    if (url && url !== href) {
      session(FLAG, '1');
      document.documentElement.style.visibility = 'hidden';
      location.replace(url);
      return;
    }
  }
  session(SESSION, '1');
  if (isHub || ignored) return;

  // Restore the scroll position once the page (an SPA that renders on load) is tall enough for it.
  // Any wheel, touch, click, key or route change of the user's own wins over the restore.
  var restoring = false;
  var cues = ['wheel', 'touchstart', 'mousedown', 'keydown', 'hashchange'];
  function stop() {
    restoring = false;
    for (var i = 0; i < cues.length; i++) removeEventListener(cues[i], stop);
  }
  if (session(FLAG) === '1') {
    var rec = read();
    session(FLAG, null);
    if (rec && rec.path === path && rec.y > 0) {
      restoring = true;
      for (var i = 0; i < cues.length; i++) addEventListener(cues[i], stop, { passive: true });
      // Hold the position for the whole window, not just once: fonts, figures and images that settle above
      // it would otherwise shift it (and the shifted value would be saved, drifting on every resume).
      var start = 0;
      var tick = function (now) {
        if (!restoring) return;
        if (!start) start = now;
        var max = document.documentElement.scrollHeight - innerHeight;
        var done = now - start > 1500;
        if ((max >= rec.y || done) && Math.abs(scrollY - Math.min(rec.y, max)) > 1) scrollTo(0, Math.min(rec.y, max));
        if (done) stop();
        else requestAnimationFrame(tick);
      };
      // The SPA's router (a module script) has rendered by DOMContentLoaded. Deferred, this script runs
      // before that event even though readyState already says 'interactive'; `load` is the fallback.
      var begun = false;
      var begin = function () {
        if (begun) return;
        begun = true;
        requestAnimationFrame(tick);
      };
      if (document.readyState === 'complete') begin();
      else {
        document.addEventListener('DOMContentLoaded', begin, { once: true });
        addEventListener('load', begin, { once: true });
      }
    }
  }

  function save() {
    if (restoring) return;
    var p = location.href.indexOf(root) === 0 ? location.href.slice(root.length) : null;
    if (p === null) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ path: p, title: document.title, y: Math.round(scrollY), at: Date.now() }));
    } catch (e) {}
  }

  var timer = 0;
  addEventListener('scroll', function () {
    if (!timer) timer = setTimeout(function () {
      timer = 0;
      save();
    }, 400);
  }, { passive: true });
  // After the SPA's own hashchange handler has rendered the new page (and set its title).
  addEventListener('hashchange', function () {
    setTimeout(save, 0);
  });
  addEventListener('load', function () {
    setTimeout(save, 0);
  });
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') save();
  });

  /* ---------- study time ---------- */

  // Time between two inputs less than IDLE_MS apart counts. When IDLE_MS pass with no input, the time since the
  // last input stops counting and only its first GRACE_MS are kept (reading the last screen); the rest of it was
  // the walk away. Playing narration counts without input, but no more than MEDIA_IDLE_MS after the last input.
  var IDLE_MS = 2 * 60 * 1000;
  var GRACE_MS = 60 * 1000;
  var MEDIA_IDLE_MS = 20 * 60 * 1000;
  var TICK_MS = 5000;
  var FLUSH_MS = 60 * 1000;
  var KEEP_WEEKS = 12;
  var STUDY = /^learn\.study\.(\d{4}-\d\d-\d\d)\.visited\.v1$/;
  var html = document.documentElement;
  var folder = file.split('/')[0];
  var home = folder;
  var device = null;
  try {
    device = localStorage.getItem('learn.device');
    if (!device) localStorage.setItem('learn.device', (device = Math.random().toString(36).slice(2, 8)));
  } catch (e) {}
  if (!device || folder === file) return; // no storage, or a page at the root

  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }
  function ymd(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function monday(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  }

  var lastInput = Date.now();
  var lastTick = Date.now();
  var media = []; // media elements started on this page; playing ones count as study
  var unsaved = {}; // week key -> { entry: seconds } not yet written
  var dirty = false;
  var pending = []; // [week, entry, seconds] since the last input, oldest first: study once the next input comes
  var off = false; // this page's time counts elsewhere (the desk: the laptop that put the problem there counts it)
  function credit(week, entry, seconds) {
    if (!(seconds > 0)) return;
    var bucket = (unsaved[week] = unsaved[week] || {});
    bucket[entry] = (bucket[entry] || 0) + seconds;
    dirty = true;
  }
  /** Credits the time waiting since the last input: all of it (`grace` false), or only its first GRACE_MS. */
  function settle(grace) {
    var left = grace ? GRACE_MS / 1000 : Infinity;
    for (var i = 0; i < pending.length && left > 0; i++) {
      var s = Math.min(pending[i][2], left);
      credit(pending[i][0], pending[i][1], s);
      left -= s;
    }
    pending = [];
  }
  function input() {
    var now = Date.now();
    if (now - lastInput > IDLE_MS) settle(true); // back after a timeout the last tick hasn't seen yet
    lastInput = now;
  }
  var inputs = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart', 'input'];
  for (var k = 0; k < inputs.length; k++) addEventListener(inputs[k], input, { passive: true, capture: true });
  function watch(el) {
    if (media.indexOf(el) < 0) media.push(el);
  }
  // narrators play detached Audio elements, whose events never reach the document
  var play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    watch(this);
    return play.apply(this, arguments);
  };
  document.addEventListener('play', function (e) {
    watch(e.target);
  }, true);
  function playing() {
    for (var i = media.length - 1; i >= 0; i--) {
      if (!media[i].paused && !media[i].ended) return true;
      if (!media[i].isConnected) media.splice(i, 1);
    }
    return false;
  }

  /** Counts the time since the last tick, if it may be study, for the kind the page is in now. */
  function tick() {
    var now = Date.now();
    var since = lastTick;
    var spent = Math.min(now - since, 2 * TICK_MS) / 1000; // a frozen or sleeping page doesn't count its sleep
    lastTick = now;
    var idle = now - lastInput;
    if (off) pending = [];
    if (off || document.visibilityState !== 'visible' || spent <= 0) return;
    var d = new Date(now);
    var week = 'learn.study.' + ymd(monday(d)) + '.visited.v1';
    var entry = device + '|' + ymd(d) + '|' + folder + '|' + (html.dataset.studyKind === 'practice' ? 'p' : 'l');
    if (lastInput >= since || (idle <= MEDIA_IDLE_MS && playing())) {
      settle(false); // an input since the last tick, or listening: the wait before it was study too
      credit(week, entry, spent);
    } else if (idle <= IDLE_MS) pending.push([week, entry, spent]);
    else settle(true); // timed out: keep the grace, drop the rest
  }
  /** Adds what this page has counted to the stored weeks (read again first: another tab may have added too). */
  function flush() {
    if (!dirty) return;
    dirty = false;
    for (var week in unsaved) {
      try {
        var all = JSON.parse(localStorage.getItem(week)) || {};
        for (var entry in unsaved[week]) all[entry] = Math.round((all[entry] || 0) + unsaved[week][entry]);
        localStorage.setItem(week, JSON.stringify(all));
      } catch (e) {}
    }
    unsaved = {};
  }
  setInterval(tick, TICK_MS);
  setInterval(flush, FLUSH_MS);
  // leaving the page (another tab, the screen locked, closed): the time since the last input counts up to the grace
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') {
      tick();
      settle(true);
      flush();
    } else lastTick = Date.now();
  });
  addEventListener('pagehide', function () {
    tick();
    settle(true);
    flush();
  });

  window.learnStudy = {
    /**
     * 'practice' while a practice view or question is open, 'lesson' (the default) otherwise. `course` (a top-level
     * folder) counts the time for that class instead of this page's folder: the desk names the paper's class.
     */
    kind: function (kind, course) {
      tick();
      html.dataset.studyKind = kind === 'practice' ? 'practice' : 'lesson';
      folder = course ? String(course).split('/')[0] : home;
    },
    /** Activity somewhere else that is part of this page's study counts as input here (the tablet's desk writing). */
    input: input,
    /** true: this page's own time does not count (the desk, whose laptop counts it); false counts it again. */
    off: function (on) {
      tick();
      off = Boolean(on);
    },
  };

  // Weeks no one looks at any more go, here and (through the tutor) on every device.
  var oldest = ymd(new Date(monday(new Date()).getTime() - KEEP_WEEKS * 7 * 864e5));
  try {
    var old = [];
    for (var i = 0; i < localStorage.length; i++) {
      var m = STUDY.exec(localStorage.key(i) || '');
      if (m && m[1] < oldest) old.push(m[0]);
    }
    for (var j = 0; j < old.length; j++) localStorage.removeItem(old[j]);
  } catch (e) {}
})();
