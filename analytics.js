/* Visitor analytics (PostHog, EU). Loaded by index.html, fa/index.html and cv.html.
   Runs only on the live site. No cookies, no session recording.
   To leave your own visits out, open the site once with ?notrack in each browser (?track undoes it). */
(function () {
  'use strict';
  var KEY = 'phc_ti2PrerJc5PdffMpRGvGBuPcM7xyVY6nRG5v7Bg8eutk';
  var HOST = 'https://eu.i.posthog.com', ASSETS = 'https://eu-assets.i.posthog.com';
  var COMMIT_MS = 1000;   // a section counts as viewed after 1s, so scrolling past does not count
  var IDLE_MS = 60000;    // stop the clock after 60s without any input

  var ignore = false;
  try {
    var q = new URLSearchParams(location.search);
    if (q.has('notrack')) localStorage.setItem('notrack', '1');
    if (q.has('track')) localStorage.removeItem('notrack');
    ignore = localStorage.getItem('notrack') === '1';
  } catch (e) {}
  if (location.hostname !== 'baharjavadnia.github.io' || ignore) return;

  var ph = null, queue = [];
  function send(name, props, leaving) {
    if (!ph) { queue.push([name, props]); return; }
    ph.capture(name, props, leaving ? { transport: 'sendBeacon', send_instantly: true } : undefined);
  }

  var s = document.createElement('script');
  s.async = true; s.crossOrigin = 'anonymous'; s.src = ASSETS + '/static/array.js';
  s.onload = function () {
    if (!window.posthog || !window.posthog.init) return;
    window.posthog.init(KEY, {
      api_host: HOST,
      ui_host: 'https://eu.posthog.com',
      defaults: '2026-08-30',
      persistence: 'localStorage',
      person_profiles: 'identified_only',
      disable_session_recording: true
    });
    ph = window.posthog;
    ph.register({ site_language: document.documentElement.lang || 'en' });
    queue.forEach(function (x) { ph.capture(x[0], x[1]); });
    queue = [];
  };
  document.head.appendChild(s);

  /* ---- time in each section, and returns to it ---- */
  var sections = [].slice.call(document.querySelectorAll('main section[id]'));
  var current = null, seconds = 0, visits = {};
  var pending = null, pendingMs = 0, last = performance.now(), active = last;

  function sectionNow() {
    var mid = window.innerHeight / 2, name = 'intro';
    sections.forEach(function (el) { if (el.getBoundingClientRect().top <= mid) name = el.id; });
    return name;
  }
  function flush(leaving) {
    if (current && seconds >= 0.5) send('section_time', { section: current, seconds: Math.round(seconds * 10) / 10 }, leaving);
    seconds = 0;
  }
  function tick() {
    var now = performance.now(), ms = Math.min(now - last, 2000);
    last = now;
    if (document.hidden || now - active > IDLE_MS) return;
    var name = sectionNow();
    if (name === current) { seconds += ms / 1000; pending = null; return; }
    if (name !== pending) { pending = name; pendingMs = 0; return; }
    pendingMs += ms;
    if (pendingMs < COMMIT_MS) return;
    flush();
    current = name; seconds = pendingMs / 1000; pending = null;
    visits[name] = (visits[name] || 0) + 1;
    send('section_viewed', { section: name, view_number: visits[name] });
    if (visits[name] > 1) send('section_returned', { section: name, return_number: visits[name] - 1 });
  }
  if (sections.length) {
    ['pointermove', 'pointerdown', 'scroll', 'keydown', 'touchstart'].forEach(function (t) {
      window.addEventListener(t, function () { active = performance.now(); }, { passive: true, capture: true });
    });
    setInterval(tick, 250);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) flush(true); else last = active = performance.now();
    });
    window.addEventListener('pagehide', function () { flush(true); });
  }

  /* ---- clicks, tagged with the section they happened in ---- */
  function areaOf(el) {
    var sec = el.closest('main section[id]');
    if (sec) return sec.id;
    if (el.closest('#case')) return 'work';
    if (el.closest('#top')) return 'intro';
    if (el.closest('footer')) return 'footer';
    if (el.closest('header, nav')) return 'menu';
    return 'other';
  }
  function optionOf(el) {
    var d = el.dataset, href = el.getAttribute('href') || '';
    if (d.case) return 'case: ' + d.case;
    if (d.stop) return 'go to: ' + d.stop;
    if (d.topic) return 'topic: ' + d.topic;
    if (d.type) return 'message type: ' + d.type;
    if (d.step) return 'process step: ' + (Number(d.step) + 1);
    if (el.classList.contains('pref-theme')) return 'dark mode';
    if (el.classList.contains('pref-lang')) return 'language';
    if (/cv\.pdf$/.test(href)) return 'download cv';
    if (el.id) return el.id;
    if (/^mailto:/.test(href)) return 'email';
    if (/^https?:/.test(href)) return 'link: ' + el.hostname.replace(/^www\./, '');
    return href || 'button';
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('a, button');
    if (!el) return;
    var props = { section: areaOf(el), option: optionOf(el) }, leaving = el.tagName === 'A';
    send('section_clicked', props, leaving);
    if (el.dataset.case) send('case_study_opened', { case_study: el.dataset.case });
    if (props.option === 'download cv') send('cv_downloaded', { section: props.section }, true);
    if (props.option === 'language') send('language_switched', { to: el.getAttribute('hreflang') }, true);
    if (props.option === 'dark mode') setTimeout(function () {
      send('theme_changed', { to: document.documentElement.getAttribute('data-theme') || 'light' });
    }, 0);
  }, true);
})();
