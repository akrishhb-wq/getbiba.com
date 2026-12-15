/* =========================================================
   BIBA · motion + interaction
   GSAP 3 + ScrollTrigger + Lenis. Everything degrades to a
   readable static page if the libraries fail to load.
   ========================================================= */
(function () {
  'use strict';
  window.__biba = true;

  var d = document, html = d.documentElement, body = d.body;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  // open at the top, unless the link points at a section (e.g. index.html#pricing)
  var hashTarget = null;
  try { hashTarget = location.hash ? d.getElementById(decodeURIComponent(location.hash.slice(1))) : null; } catch (_) {}
  if (!hashTarget) window.scrollTo(0, 0);
  else window.addEventListener('load', function () {
    setTimeout(function () { window.scrollTo(0, hashTarget.getBoundingClientRect().top + window.pageYOffset - 70); }, 60);
  });

  /* ---------------------------------------------------------
     Content that does not depend on animation libraries
     --------------------------------------------------------- */
  function setupMenu() {
    var burger = $('.nav__burger');
    var menu = $('.menu');
    function set(open) {
      body.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', open);
      menu.setAttribute('aria-hidden', !open);
      menu.toggleAttribute('inert', !open);
    }
    burger.addEventListener('click', function () { set(!body.classList.contains('menu-open')); });
    $$('.menu a').forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && body.classList.contains('menu-open')) { set(false); burger.focus(); } });
  }

  function setupForm() {
    $$('.join__form').forEach(function (f) {
    var ok = $('.join__ok', f), input = $('input[type=email]', f);
    input.addEventListener('input', function () { ok.textContent = ''; });
    // Hand the email over to the full waitlist page, pre-filled
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value.trim();
      if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { ok.textContent = 'That email doesn’t look right.'; input.focus(); return; }
      try { if (v) sessionStorage.setItem('biba_email', v); } catch (_) {}
      window.location.href = 'waitlist.html';
    });
    });
    var ap = $('.hcard__btn');
    if (ap) ap.addEventListener('click', function () { ap.textContent = 'Approved'; ap.classList.add('is-done'); ap.disabled = true; });
  }

  function setupFaq() {
    $$('.qa__q').forEach(function (b) {
      b.addEventListener('click', function () {
        var qa = b.parentNode, open = !qa.classList.contains('is-open');
        $$('.qa.is-open').forEach(function (o) { if (o !== qa) { o.classList.remove('is-open'); $('.qa__q', o).setAttribute('aria-expanded', 'false'); } });
        qa.classList.toggle('is-open', open); b.setAttribute('aria-expanded', open);
        if (window.ScrollTrigger) setTimeout(function () { ScrollTrigger.refresh(); }, 650);
      });
    });
  }

  setupMenu(); setupForm(); setupFaq();

  // what you get: pick a feature, the phone pushes to that screen (forward = from the right, back = from the left)
  (function appPhone() {
    var tabs = $$('.app__list [role=tab]'), panel = $('#app-phone');
    if (!tabs.length || !panel) return;
    var screens = tabs.map(function (t) { return $('.scr--' + t.dataset.go, panel); });
    var cur = 0;
    function go(n, focus) {
      if (n === cur) return;
      screens.forEach(function (s, i) {
        // put screens on the correct side without animating, so the incoming one slides from the right place
        if (i !== cur && i !== n) { s.style.transition = 'none'; s.classList.toggle('is-past', i < n); s.classList.remove('is-on'); }
      });
      var inc = screens[n];
      inc.style.transition = 'none';
      inc.classList.toggle('is-past', n < cur);
      inc.offsetWidth; // apply the starting side before animating
      inc.style.transition = '';
      screens.forEach(function (s, i) { if (i !== cur && i !== n) { s.offsetWidth; s.style.transition = ''; } });
      screens[cur].classList.remove('is-on'); screens[cur].classList.toggle('is-past', n > cur); screens[cur].setAttribute('aria-hidden', 'true');
      inc.classList.remove('is-past'); inc.classList.add('is-on'); inc.setAttribute('aria-hidden', 'false');
      tabs[cur].setAttribute('aria-selected', 'false'); tabs[cur].tabIndex = -1;
      tabs[n].setAttribute('aria-selected', 'true'); tabs[n].tabIndex = 0;
      panel.setAttribute('aria-labelledby', tabs[n].id);
      if (focus) tabs[n].focus();
      cur = n;
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { go(i); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = tabs.length, j = -1;
        if (k === 'ArrowDown' || k === 'ArrowRight') j = (i + 1) % n;
        else if (k === 'ArrowUp' || k === 'ArrowLeft') j = (i - 1 + n) % n;
        else if (k === 'Home') j = 0; else if (k === 'End') j = n - 1;
        if (j > -1) { e.preventDefault(); go(j, true); }
      });
    });
  })();

  // works-with ticker: a second, hidden copy of the list makes the loop seamless
  (function ticker() {
    var t = $('.ticker__track'); if (!t) return;
    var copy = t.cloneNode(true); copy.setAttribute('aria-hidden', 'true'); copy.classList.add('ticker__track--copy');
    t.parentNode.appendChild(copy);
  })();

  // product tabs and the question chooser: click or arrow keys switch the panel
  $$('[data-tabs]').forEach(function (box) {
    var tabs = $$('[role=tab]', box);
    function pick(t, focus) {
      tabs.forEach(function (x) {
        var on = x === t;
        x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
        var p = d.getElementById(x.getAttribute('aria-controls')); p.hidden = !on;
        if (on && hasGSAP && !reduce) gsap.fromTo(p, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .45, ease: 'power2.out' });
      });
      if (focus) t.focus();
      if (hasGSAP) ScrollTrigger.refresh();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { if (t.getAttribute('aria-selected') !== 'true') pick(t); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = tabs.length, j = -1;
        if (k === 'ArrowRight' || k === 'ArrowDown') j = (i + 1) % n;
        else if (k === 'ArrowLeft' || k === 'ArrowUp') j = (i - 1 + n) % n;
        else if (k === 'Home') j = 0; else if (k === 'End') j = n - 1;
        if (j > -1) { e.preventDefault(); pick(tabs[j], true); }
      });
    });
  });


  /* ---------------------------------------------------------
     Fallback: no GSAP, or reduced motion
     --------------------------------------------------------- */
  if (!hasGSAP || reduce) {
    html.classList.add('is-static');
    body.classList.add('is-static');
    body.classList.remove('is-loading');
    var pre = $('.preloader'); if (pre) pre.remove();
    $$('[data-count]').forEach(function (el) { el.textContent = (+el.dataset.count).toLocaleString('en-AU'); });
    // theme switching still helps legibility
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) body.classList.toggle('is-ink', e.target.dataset.theme === 'ink'); });
      }, { rootMargin: '-50% 0px -50% 0px' });
      $$('[data-theme]').forEach(function (s) { io.observe(s); });
    }
    return;
  }

  /* ---------------------------------------------------------
     GSAP setup
     --------------------------------------------------------- */
  gsap.registerPlugin(ScrollTrigger);
  gsap.config({ nullTargetWarn: false });
  ScrollTrigger.config({ ignoreMobileResize: true });
  var R = gsap.utils.random;
  var isDesktop = function () { return window.innerWidth > 900; };

  /* Lenis smooth scroll */
  var lenis = null;
  if (typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.095, smoothWheel: true, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }

  /* Anchor links */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      var target = id === '#top' ? 0 : $(id);
      if (target === null) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { duration: 1.6, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
      else window.scrollTo({ top: target === 0 ? 0 : target.getBoundingClientRect().top + scrollY, behavior: 'smooth' });
    });
  });

  /* ---------- helpers ---------- */
  function splitWords(el) {
    var nodes = Array.prototype.slice.call(el.childNodes);
    el.innerHTML = '';
    function proc(node, parent) {
      if (node.nodeType === 3) {
        node.textContent.split(/(\s+)/).forEach(function (p) {
          if (!p) return;
          if (/^\s+$/.test(p)) { parent.appendChild(d.createTextNode(' ')); return; }
          var w = d.createElement('span'); w.className = 'w';
          var i = d.createElement('span'); i.className = 'wi'; i.textContent = p;
          w.appendChild(i); parent.appendChild(w);
        });
      } else if (node.nodeName === 'BR') {
        parent.appendChild(d.createElement('br'));
      } else if (node.nodeType === 1) {
        var c = node.cloneNode(false); parent.appendChild(c);
        Array.prototype.slice.call(node.childNodes).forEach(function (n) { proc(n, c); });
      }
    }
    nodes.forEach(function (n) { proc(n, el); });
    return $$('.wi', el);
  }

  function splitPlain(el, cls) {
    var out = [];
    var nodes = Array.prototype.slice.call(el.childNodes);
    el.innerHTML = '';
    function proc(node, parent) {
      if (node.nodeType === 3) {
        node.textContent.split(/(\s+)/).forEach(function (p) {
          if (!p) return;
          if (/^\s+$/.test(p)) { parent.appendChild(d.createTextNode(' ')); return; }
          var s = d.createElement('span'); s.className = cls; s.textContent = p;
          parent.appendChild(s); out.push(s);
        });
      } else if (node.nodeType === 1) {
        var c = node.cloneNode(false); parent.appendChild(c);
        Array.prototype.slice.call(node.childNodes).forEach(function (n) { proc(n, c); });
      }
    }
    nodes.forEach(function (n) { proc(n, el); });
    return out;
  }

  function fmt(v, dec) { return v.toLocaleString('en-AU', { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
  function countUp(el, dur) {
    var raw = el.dataset.count, end = parseFloat(raw), dec = (raw.split('.')[1] || '').length, o = { v: 0 };
    return gsap.to(o, { v: end, duration: dur || 2.2, ease: 'power3.out', onUpdate: function () { el.textContent = fmt(o.v, dec); } });
  }

  function setTheme(t) { body.classList.toggle('is-ink', t === 'ink'); }

  /* ---------- hidden initial states (set before first paint of content) ---------- */
  var heroWords = splitWords($('.hero__title'));
  gsap.set(heroWords, { yPercent: 115 });
  gsap.set('[data-hero-in]', { y: 30, opacity: 0 });

  /* ---------------------------------------------------------
     PRELOADER
     --------------------------------------------------------- */
  function runPreloader(done) {
    var pl = $('.preloader');
    if (!pl) { done(); return; }
    var rects = $$('.pl-r', pl), cnt = $('.pl-count', pl), c = { v: 0 };
    gsap.set(rects, { scaleX: 0, transformOrigin: '0% 50%' });
    gsap.set(pl, { clipPath: 'inset(0% 0% 0% 0%)' });
    var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.to(c, { v: 100, duration: 2.1, ease: 'power2.inOut', onUpdate: function () { cnt.textContent = String(Math.round(c.v)).padStart(2, '0'); } }, 0)
      .to(rects, { scaleX: 1, duration: .9, stagger: .1 }, .15)
      .to(rects, { scaleX: function () { return R(.35, .9); }, duration: .32, ease: 'power2.inOut', stagger: .03 }, 1.05)
      .to(rects, { scaleX: 1, duration: .5, ease: 'expo.out', stagger: .03 }, 1.45)
      .to('.pl-meta', { opacity: 0, y: 10, duration: .4, ease: 'power2.in' }, 2.1)
      .to(rects, { x: 60, opacity: 0, duration: .5, ease: 'power3.in', stagger: .035 }, 2.15)
      .to(pl, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.05, ease: 'expo.inOut' }, 2.45)
      .add(done, 2.75)
      .add(function () { pl.remove(); });
  }

  /* ---------------------------------------------------------
     HERO
     --------------------------------------------------------- */
  function heroIntro() {
    body.classList.remove('is-loading');
    if (lenis) lenis.start();
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .to(heroWords, { yPercent: 0, duration: 1.2, stagger: .06 }, .1)
      .to('[data-hero-in]', { y: 0, opacity: 1, duration: 1.1, stagger: .1 }, .45);
  }

  /* ---------------------------------------------------------
     NON-PINNED SCROLL ANIMATIONS (created after pins)
     --------------------------------------------------------- */

  // count-ups (pricing, stats, moat; cost handled with its bars)
  $$('[data-count]').forEach(function (el) {
    if (el.closest('.cost')) return;
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: function () { countUp(el); } });
  });

  // page progress bar
  gsap.to('.progress__bar', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });

  // theme switching per section (created last so pin spacing is known)
  $$('[data-theme]').forEach(function (sec) {
    ScrollTrigger.create({
      trigger: sec, start: 'top 50%', end: 'bottom 50%',
      onEnter: function () { setTheme(sec.dataset.theme); },
      onEnterBack: function () { setTheme(sec.dataset.theme); }
    });
  });

  /* ---------------------------------------------------------
     NAV: hide on scroll down, show on up
     --------------------------------------------------------- */
  (function nav() {
    var n = $('.nav'), last = 0;
    function onScroll(y) {
      var down = y > last;
      n.classList.toggle('is-hidden', down && y > 300 && !body.classList.contains('menu-open'));
      last = y;
    }
    if (lenis) lenis.on('scroll', function (e) { onScroll(e.scroll); });
    else window.addEventListener('scroll', function () { onScroll(scrollY); }, { passive: true });
  })();

  /* ---------------------------------------------------------
     BOOT
     --------------------------------------------------------- */
  var started = false;
  function start() {
    if (started) return; started = true;
    heroIntro();
    ScrollTrigger.refresh();
  }
  runPreloader(start);
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
