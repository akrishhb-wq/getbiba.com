/* =========================================================
   BIBA · waitlist page
   ---------------------------------------------------------
   WHERE SIGN-UPS GO
   Paste your Google Apps Script web app URL below (ends in /exec).
   Setup steps are at the top of google-sheet-waitlist.gs.
   Each sign-up becomes a row in your Google Sheet.
   (A Formspree URL also works here if you ever switch.)
   While it's empty, sign-ups are kept in this browser only
   (localStorage key "biba_waitlist") so you can test the flow.
   ========================================================= */
var WAITLIST_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwCme3BP8XwITC14sCBfj_1IhaPp0rY4QQ93_cM6NmRwTFCTTVZS_cqg-cezupouzioNA/exec';

(function () {
  'use strict';
  var d = document;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var G = window.gsap;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var anim = !!G && !reduce;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  var form = $('.wl__form'), steps = $$('.wl__step'), prog = $$('.wl__progress span');
  var next = $('.wl__next'), back = $('.wl__back'), err = $('.wl__err');
  var cur = 0;

  /* ---------- prefill from the homepage ---------- */
  var qs = new URLSearchParams(location.search);
  if (qs.get('email')) $('#f-email').value = qs.get('email');
  form.plan.value = qs.get('plan') || '';
  form.source.value = window.bibaAttribution ? window.bibaAttribution() : (d.referrer ? new URL(d.referrer, location.href).pathname : 'direct');

  /* ---------- helpers ---------- */
  function fmt(v) { return Math.round(v).toLocaleString('en-AU'); }
  function splitWords(el) {
    var words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(function (w) { return '<span class="w"><span class="wi">' + w + '</span></span>'; }).join(' ');
    return $$('.wi', el);
  }
  function bad(el) {
    el.classList.remove('is-bad'); void el.offsetWidth; el.classList.add('is-bad');
  }

  /* ---------- validation per step ---------- */
  function validate(i) {
    var ok = true, msg = '';
    $$('.field', steps[i]).forEach(function (f) { f.classList.remove('is-bad'); });
    $$('.chips', steps[i]).forEach(function (c) { c.classList.remove('is-bad'); });
    $$('input[required]', steps[i]).forEach(function (inp) {
      var v = inp.value.trim(), good = !!v;
      if (good && inp.type === 'email') good = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
      if (!good) { ok = false; bad(inp.closest('.field')); if (!msg) msg = inp.type === 'email' && v ? 'That email doesn’t look right.' : 'Please fill in the highlighted fields.'; }
    });
    $$('.chips[data-required]', steps[i]).forEach(function (c) {
      if (!$('input:checked', c)) { ok = false; bad(c); if (!msg) msg = 'Pick one option in each group.'; }
    });
    err.textContent = ok ? '' : msg;
    if (!ok) { var first = $('.is-bad input, .is-bad', steps[i]); if (first && first.focus) first.focus(); }
    return ok;
  }

  /* ---------- step transitions ---------- */
  function setProgress(i) {
    prog.forEach(function (p, k) { p.classList.toggle('is-done', k < i); p.classList.toggle('is-on', k === i); });
    back.hidden = i === 0;
    next.innerHTML = i === steps.length - 1 ? 'Start my free pilot <span class="btn__arrow">→</span>' : 'Continue <span class="btn__arrow">→</span>';
    next.dataset.cursor = i === steps.length - 1 ? 'Join' : 'Next';
  }
  function go(i, dir) {
    var from = steps[cur], to = steps[i];
    cur = i; setProgress(i);
    if (!anim) { from.classList.remove('is-on'); to.classList.add('is-on'); return; }
    G.to(from, {
      x: -40 * dir, opacity: 0, duration: .3, ease: 'power2.in', onComplete: function () {
        from.classList.remove('is-on'); G.set(from, { clearProps: 'all' });
        to.classList.add('is-on');
        G.fromTo(to, { x: 50 * dir, opacity: 0 }, { x: 0, opacity: 1, duration: .7, ease: 'expo.out' });
        G.fromTo($$('.field, .wl__h, .wl__sub', to), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .7, stagger: .05, ease: 'expo.out' });
        var firstInput = $('input:not([type=radio]):not([type=checkbox])', to);
        if (firstInput && fine) setTimeout(function () { firstInput.focus({ preventScroll: true }); }, 350);
      }
    });
  }
  back.addEventListener('click', function () { if (cur > 0) go(cur - 1, -1); });

  // chip pop on select
  $$('.chips input').forEach(function (inp) {
    inp.addEventListener('change', function () {
      var c = inp.closest('.chips'); c.classList.remove('is-bad');
      if (anim && inp.checked) G.fromTo(inp.nextElementSibling, { scale: .88 }, { scale: 1, duration: .6, ease: 'elastic.out(1, .45)' });
    });
  });

  /* ---------- submit ---------- */
  function collect() {
    var fd = new FormData(form), data = {};
    fd.forEach(function (v, k) { data[k] = data[k] ? data[k] + ', ' + v : v; });
    data.submitted_at = new Date().toISOString();
    return data;
  }
  function send(data) {
    if (data.company_website) return Promise.resolve(); // bot
    delete data.company_website;
    if (!WAITLIST_ENDPOINT) {
      try {
        var list = JSON.parse(localStorage.getItem('biba_waitlist') || '[]');
        list.push(data); localStorage.setItem('biba_waitlist', JSON.stringify(list));
      } catch (e) {}
      console.info('[Biba] No WAITLIST_ENDPOINT set in js/waitlist.js. Sign-up kept in this browser only:', data);
      return new Promise(function (r) { setTimeout(r, 700); });
    }
    // URL-encoded so Google Apps Script fills e.parameter (Formspree accepts it too)
    var body = new URLSearchParams();
    Object.keys(data).forEach(function (k) { body.append(k, data[k]); });
    var isGoogle = /script\.google(usercontent)?\.com/.test(WAITLIST_ENDPOINT);
    // Apps Script answers through a redirect without CORS headers, so send it "no-cors":
    // the row is still written; we just can't read the reply.
    return fetch(WAITLIST_ENDPOINT, isGoogle
      ? { method: 'POST', mode: 'no-cors', body: body }
      : { method: 'POST', body: body, headers: { Accept: 'application/json' } })
      .then(function (res) { if (!res.ok && res.type !== 'opaque') throw new Error('HTTP ' + res.status); });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validate(cur)) return;
    if (cur < steps.length - 1) { go(cur + 1, 1); return; }
    var data = collect();
    next.classList.add('is-busy'); next.innerHTML = 'Joining…';
    send(data).then(function () { if (window.bibaTrack) window.bibaTrack('lead', { plan: data.plan }); done(data); }).catch(function () {
      next.classList.remove('is-busy'); setProgress(cur);
      err.textContent = 'Something went wrong sending that. Please try again in a moment.';
    });
  });

  function done(data) {
    var first = (data.name || '').trim().split(/\s+/)[0];
    $('.wl__done-title').textContent = first ? 'You’re in, ' + first + '.' : 'You’re in.';
    var t = $('.wl__done-text');
    t.innerHTML = 'We’ll email <b></b> within 1 business day to start your pilot.';
    $('b', t).textContent = data.email;
    prog.forEach(function (p) { p.classList.add('is-done'); p.classList.remove('is-on'); });
    var box = $('.wl__done');
    if (!anim) { form.style.display = 'none'; box.classList.add('is-on'); return; }
    G.to(form, {
      opacity: 0, y: -20, duration: .4, ease: 'power2.in', onComplete: function () {
        form.style.display = 'none'; box.classList.add('is-on');
        var tl = G.timeline({ defaults: { ease: 'expo.out' } });
        tl.from($$('svg rect', box), { scaleX: 0, duration: 1, stagger: .08 })
          .from($$('h2, p, .wl__done-actions', box), { y: 30, opacity: 0, duration: 1, stagger: .1 }, .3);
      }
    });
  }

  $('.wl__share').addEventListener('click', function () {
    var url = location.origin + location.pathname, b = this;
    var payload = { title: 'Biba', text: 'Biba is a data team in a box for small businesses. Try it free for 30 days:', url: url };
    if (navigator.share) { navigator.share(payload).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { b.textContent = 'Link copied'; });
  });

  /* ---------- intro + ambient motion ---------- */
  setProgress(0);
  if (!anim) {
    $$('[data-count]').forEach(function (el) { el.textContent = fmt(+el.dataset.count); });
    return;
  }
  var words = splitWords($('[data-split]'));
  var tl = G.timeline({ defaults: { ease: 'expo.out' } });
  tl.from('.wl__rows i', { scaleX: 0, duration: 1.6, stagger: .06 }, 0)
    .from(words, { yPercent: 110, rotate: 3, duration: 1.2, stagger: .05 }, .1)
    .from('[data-in]', { y: 30, opacity: 0, duration: 1.1, stagger: .08 }, .35)
    .from('.wl__bar i', { scaleX: 0, duration: 1.6, stagger: .15 }, .7)
    .from('.wl__card', { y: 50, opacity: 0, duration: 1.2 }, .25)
    .from('.wl__step.is-on .field, .wl__step.is-on .wl__h, .wl__step.is-on .wl__sub', { y: 24, opacity: 0, duration: 1, stagger: .06 }, .45);
  $$('[data-count]').forEach(function (el, i) {
    var o = { v: 0 };
    tl.to(o, { v: +el.dataset.count, duration: 2, ease: 'power3.out', onUpdate: function () { el.textContent = fmt(o.v); } }, .8 + i * .15);
  });
  // rows breathe like live data
  $$('.wl__rows i').forEach(function (r) {
    G.to(r, { scaleX: function () { return G.utils.random(.75, 1.1); }, duration: function () { return G.utils.random(2, 3.4); }, ease: 'sine.inOut', repeat: -1, yoyo: true, repeatRefresh: true, delay: 1.8 });
  });

  /* ---------- magnetic buttons (native cursor) ---------- */
  if (fine) {
    $$('.magnetic').forEach(function (b) {
      var mx = G.quickTo(b, 'x', { duration: .6, ease: 'elastic.out(1, .4)' }), my = G.quickTo(b, 'y', { duration: .6, ease: 'elastic.out(1, .4)' });
      b.addEventListener('mousemove', function (e) { var r = b.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * .3); my((e.clientY - r.top - r.height / 2) * .4); });
      b.addEventListener('mouseleave', function () { mx(0); my(0); });
    });
  }
})();
