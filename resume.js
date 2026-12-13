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
 * - Study time on lesson pages: seconds of active study (the page visible, and an input or scroll within the last
 *   IDLE_MS, or media playing) per day, per top-level folder (the subject), and per kind: 'p' practice or 'l' lesson.
 *   A practice view says so while it is open: `window.learnStudy.kind('practice')`, and `kind('lesson')` when it
 *   closes (or sets `document.documentElement.dataset.studyKind` itself). Stored per week in localStorage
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

  var IDLE_MS = 2 * 60 * 1000;
  var TICK_MS = 5000;
  var FLUSH_MS = 60 * 1000;
  var KEEP_WEEKS = 12;
  var STUDY = /^learn\.study\.(\d{4}-\d\d-\d\d)\.visited\.v1$/;
  var html = document.documentElement;
  var folder = file.split('/')[0];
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
  function input() {
    lastInput = Date.now();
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

  /** Credits the time since the last tick, if it was spent studying, to the kind the page is in now. */
  function tick() {
    var now = Date.now();
    var spent = Math.min(now - lastTick, 2 * TICK_MS); // a frozen or sleeping page doesn't count its sleep
    lastTick = now;
    if (document.visibilityState !== 'visible' || (now - lastInput > IDLE_MS && !playing())) return;
    var d = new Date(now);
    var week = 'learn.study.' + ymd(monday(d)) + '.visited.v1';
    var entry = device + '|' + ymd(d) + '|' + folder + '|' + (html.dataset.studyKind === 'practice' ? 'p' : 'l');
    var bucket = (unsaved[week] = unsaved[week] || {});
    bucket[entry] = (bucket[entry] || 0) + spent / 1000;
    dirty = true;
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
  document.addEventListener('visibilitychange', function () {
    tick();
    if (document.visibilityState === 'hidden') flush();
  });
  addEventListener('pagehide', function () {
    tick();
    flush();
  });

  window.learnStudy = {
    /** 'practice' while a practice view or question is open, 'lesson' (the default) otherwise. */
    kind: function (kind) {
      tick();
      html.dataset.studyKind = kind === 'practice' ? 'practice' : 'lesson';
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
