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
  window.scrollTo(0, 0);

  /* ---------------------------------------------------------
     Content that does not depend on animation libraries
     --------------------------------------------------------- */
  var PACKS = {
    fnb: {
      qs: ['How did we go today versus last week and last year?', "What's my labour cost % by hour, and when am I overstaffed?", 'Which menu items make the most profit, not just the most sales?', 'How much are Uber Eats and DoorDash really costing me?', 'How many covers should I prep for Saturday, given the weather?'],
      sys: ['Square', 'Lightspeed', 'Deputy', 'Uber Eats', 'DoorDash', 'OpenTable', 'Tyro', 'Xero'],
      leak: 'Margin leaks in three places: food cost, labour and delivery commissions. Biba watches all three by the hour.'
    },
    trades: {
      qs: ['Which jobs made money last month, and which lost it?', "What's my real hourly rate after travel and non-billable time?", 'Which tech is most productive, and who has the most call-backs?', 'How many quotes did we win, and why did we lose the rest?', 'Who owes me money, and who always pays late?'],
      sys: ['simPRO', 'ServiceM8', 'Tradify', 'AroFlo', 'Fergus', 'hipages', 'Xero', 'MYOB'],
      leak: 'Jobs that quietly lose money, travel you never bill and debtors who always pay late.'
    },
    retail: {
      qs: ['What should I reorder this week, and how much?', 'Which products are dead stock, and how much cash is stuck in them?', 'Which marketing channel actually makes money after COGS and shipping?', 'Should I discount this line now or hold?', 'Will I have enough stock for Black Friday and Christmas?'],
      sys: ['Shopify', 'Lightspeed Retail', 'Square', 'Cin7', 'Klaviyo', 'Google Ads', 'Meta Ads', 'Afterpay'],
      leak: 'Cash stuck in stock that won’t sell, sales lost to stock that ran out, and ads that only look profitable.'
    },
    auto: {
      qs: ["Are my mechanics productive, or am I paying for hours I don't sell?", "What's my effective labour rate versus my posted rate?", 'What margin am I making on parts, and which supplier is cheapest?', 'How many customers came back for their next service on time?', 'Which job types are most profitable: logbook, brakes or aircon?'],
      sys: ['MechanicDesk', 'Workshop Software', 'AutoLeap', 'Repco', 'Burson', 'Capricorn', 'Xero', 'MYOB'],
      leak: 'Paid hours that never get sold, thin parts margin and customers who drift away between services.'
    }
  };

  function renderPack(key) {
    var p = PACKS[key]; if (!p) return;
    $('.tp__qs').innerHTML = p.qs.map(function (q, i) { return '<li><span>0' + (i + 1) + '</span>' + q + '</li>'; }).join('');
    $('.tp__sys').innerHTML = p.sys.map(function (s) { return '<span>' + s + '</span>'; }).join('');
    $('.tp__leak').textContent = p.leak;
  }

  function setupTabs(animate) {
    if (!$('.tabs')) return;
    var tabs = $$('.tab');
    renderPack('fnb');
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        if (t.classList.contains('is-active')) return;
        tabs.forEach(function (x) { x.classList.toggle('is-active', x === t); x.setAttribute('aria-selected', x === t); });
        if (animate && hasGSAP) {
          var items = $$('.tp__qs li, .tp__sys span, .tp__leak');
          gsap.to(items, {
            y: -12, opacity: 0, duration: .25, stagger: .015, ease: 'power2.in', overwrite: true, onComplete: function () {
              renderPack(t.dataset.tab);
              gsap.fromTo($$('.tp__qs li'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .7, stagger: .06, ease: 'expo.out' });
              gsap.fromTo($$('.tp__sys span'), { scale: .6, opacity: 0 }, { scale: 1, opacity: 1, duration: .6, stagger: .03, ease: 'back.out(2)' });
              gsap.fromTo('.tp__leak', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: 'expo.out', delay: .15, overwrite: true });
            }
          });
        } else {
          renderPack(t.dataset.tab);
        }
      });
    });
  }

  function setupMenu() {
    var burger = $('.nav__burger');
    burger.addEventListener('click', function () { body.classList.toggle('menu-open'); });
    $$('.menu a').forEach(function (a) { a.addEventListener('click', function () { body.classList.remove('menu-open'); }); });
  }

  function setupForm() {
    var f = $('.join__form'), ok = $('.join__ok'), input = $('#email');
    // Hand the email over to the full waitlist page, pre-filled
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value.trim();
      if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { ok.textContent = 'That email doesn’t look right.'; input.focus(); return; }
      window.location.href = 'waitlist.html' + (v ? '?email=' + encodeURIComponent(v) : '');
    });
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

  function setupWorking() {
    var b = $('.working-btn'), w = $('.working');
    b.addEventListener('click', function () {
      var open = !w.classList.contains('is-open');
      w.classList.toggle('is-open', open); b.classList.toggle('is-open', open);
      b.firstChild.nodeValue = open ? 'Hide working ' : 'Show working ';
    });
  }

  function setupBench() {
    var g = $('.bench__grid'), frag = d.createDocumentFragment();
    if (!g) return [];
    for (var i = 0; i < 100; i++) frag.appendChild(d.createElement('i'));
    g.appendChild(frag);
    return $$('i', g);
  }

  setupMenu(); setupForm(); setupWorking(); setupFaq();
  var benchCells = setupBench();

  /* ---------------------------------------------------------
     Fallback: no GSAP, or reduced motion
     --------------------------------------------------------- */
  if (!hasGSAP || reduce) {
    html.classList.add('is-static');
    body.classList.add('is-static');
    body.classList.remove('is-loading');
    var pre = $('.preloader'); if (pre) pre.remove();
    setupTabs(false);
    benchCells.forEach(function (c) { c.classList.add('on'); });
    $$('.cbar__track i').forEach(function (i) { i.style.width = Math.max(+i.dataset.w, 1.2) + '%'; });
    $$('[data-count]').forEach(function (el) { el.textContent = (+el.dataset.count).toLocaleString('en-AU'); });
    $$('.drv b').forEach(function (b) { b.style.transform = 'none'; });
    $$('.working-btn, .dz-mark, .dz-report').forEach(function (e) { e.style.opacity = 1; });
    $$('.road__bar i').forEach(function (e) { e.style.transform = 'none'; });
    $$('.road__dots i').forEach(function (e) { e.classList.add('on'); });
    html.classList.add('no-world');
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
  gsap.set(heroWords, { yPercent: 115, rotate: 3 });
  gsap.set('[data-hero-in]', { y: 36, opacity: 0 });
  gsap.set('.hero .chip', { opacity: 0, scale: .7 });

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
    var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.to(heroWords, { yPercent: 0, rotate: 0, duration: 1.3, stagger: .07 }, 0)
      .to('[data-hero-in]', { y: 0, opacity: 1, duration: 1.2, stagger: .08 }, .25)
      .to('.hero .chip', { opacity: 1, scale: 1, duration: .9, stagger: .15, ease: 'back.out(1.7)' }, .9)
      .add(heroLive, 1.4);
  }

  function heroLive() {
    $$('.hero .row').forEach(function (r) {
      gsap.to(r, { scaleX: function () { return R(.8, 1.12); }, duration: function () { return R(1.6, 2.8); }, ease: 'sine.inOut', repeat: -1, yoyo: true, repeatRefresh: true });
    });
    $$('.hero .chip').forEach(function (c, i) {
      gsap.to(c, { y: '+=' + (i % 2 ? 10 : -10), duration: 2.4 + i * .4, ease: 'sine.inOut', repeat: -1, yoyo: true });
    });
  }

  function heroScroll() {
    var tl = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    tl.to('.hero__copy', { y: -140, opacity: 0, ease: 'none', duration: 1 }, 0);
  }

  function heroCanvas() {
    var c = $('.hero__canvas'); if (!c || !c.getContext) return;
    var ctx = c.getContext('2d'), w, h, dpr, lanes = [], running = true, my = -999;
    function build() {
      lanes = [];
      var gap = w < 700 ? 26 : 34, hh = w < 700 ? 8 : 10;
      for (var y = 14; y < h; y += gap) {
        var bars = [], x = -R(0, 300), start = x;
        while (x < w + 300) { var len = R(50, 300); bars.push({ x: x, len: len }); x += len + R(24, 160); }
        lanes.push({ y: y, h: hh, speed: R(.12, .5) * (Math.random() < .5 ? 1 : 1.4), bars: bars, span: x - start });
      }
    }
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }
    function rr(x, y, ww, hh) {
      var r = hh / 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, ww, hh, r); else ctx.rect(x, y, ww, hh);
      ctx.fill();
    }
    function draw() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < lanes.length; i++) {
        var L = lanes[i], dist = Math.abs(L.y - my), boost = dist < 120 ? (1 - dist / 120) : 0;
        ctx.fillStyle = 'rgba(255,255,255,' + (0.045 + boost * 0.13).toFixed(3) + ')';
        for (var j = 0; j < L.bars.length; j++) {
          var b = L.bars[j];
          b.x -= L.speed * (1 + boost * 2.5);
          if (b.x + b.len < -20) b.x += L.span;
          rr(b.x, L.y, b.len, L.h);
        }
      }
    }
    size();
    gsap.ticker.add(draw);
    window.addEventListener('resize', size);
    $('.hero').addEventListener('mousemove', function (e) { my = e.clientY - c.getBoundingClientRect().top; });
    $('.hero').addEventListener('mouseleave', function () { my = -999; });
    ScrollTrigger.create({ trigger: '.hero', start: 'top bottom', end: 'bottom top', onToggle: function (s) { running = s.isActive; } });
  }

  /* ---------------------------------------------------------
     MARQUEES (velocity-reactive)
     --------------------------------------------------------- */
  var velocity = 0;
  // Two rows of the same logos, moving in opposite directions. Scrolling speeds them up.
  function marquee() {
    var loops = $$('.marquee').map(function (m) {
      var track = $('.marquee__track', m), dir = +m.dataset.dir || -1;
      track.innerHTML += track.innerHTML;
      return dir < 0
        ? gsap.fromTo(track, { xPercent: 0 }, { xPercent: -50, duration: 50, ease: 'none', repeat: -1 })
        : gsap.fromTo(track, { xPercent: -50 }, { xPercent: 0, duration: 50, ease: 'none', repeat: -1 });
    });
    gsap.ticker.add(function () {
      var target = 1 + Math.min(Math.abs(velocity) / 400, 4);
      loops.forEach(function (l) { l.timeScale(l.timeScale() + (target - l.timeScale()) * .08); });
    });
  }

  /* ---------------------------------------------------------
     PINNED SCENES (create in page order, before other triggers)
     --------------------------------------------------------- */
  var mm = gsap.matchMedia();

  // 02 · the journey through the town (pinned; the 3D world follows the scroll)
  var world = null, worldEl = $('.world');
  if (window.BibaWorld && BibaWorld.supported()) {
    try {
      world = BibaWorld.create(worldEl, $('.world-labels'), { mobile: !isDesktop() });
      html.classList.add('has-world');
    } catch (e) { if (window.console) console.warn('3D off:', e); }
  }
  if (!world) html.classList.add('no-world');
  var syncWorld = function () {};
  var jCh = $$('.journey__ch'), jCur = 0, jRail = $('.journey__rail i'), jSection = $('.journey');
  // the story runs at night: white words over the dark world
  if (world) jSection.classList.add('is-space');
  function jShow(n) {
    if (n === jCur) return;
    jCur = n;
    jCh.forEach(function (c, i) { c.classList.toggle('is-on', i === n); });
  }
  var JIN = .08; // first slice of the pinned story: the camera flies in from the skyline to the street
  var jST = ScrollTrigger.create({
    trigger: '.journey', start: 'top top', pin: true, scrub: true,
    end: function () { return '+=' + (isDesktop() ? 720 : 560) + '%'; },
    onUpdate: function (st) {
      var p = st.progress;
      gsap.set(jRail, { scaleY: p });
      // street → up into space → the chart among the stars → back down to the driver's phone
      var q = Math.max(0, (p - JIN) / (1 - JIN));   // story progress after the fly-in
      if (p > .985 && !jHeld) holdOnPhone(st);
      jShow(q < .3 ? 0 : q < .47 ? 1 : q < .74 ? 2 : 3);
    },
    onLeave: function () { if (!jHeld) holdOnPhone(jST); else if (jHeldDone) lockJourney(); }
  });
  // At the end, hold on the phone for a beat (1.27 s) before the page scrolls on.
  var jHeld = false, jHeldDone = false;
  function stopScroll(e) { e.preventDefault(); }
  function holdOnPhone(st) {
    jHeld = true;
    var endY = st.end - 2;
    if (lenis) { lenis.scrollTo(endY, { immediate: true, force: true }); lenis.stop(); }
    else window.scrollTo(0, endY);
    window.addEventListener('wheel', stopScroll, { passive: false });
    window.addEventListener('touchmove', stopScroll, { passive: false });
    setTimeout(function () {
      window.removeEventListener('wheel', stopScroll);
      window.removeEventListener('touchmove', stopScroll);
      if (lenis) lenis.start();
      jHeldDone = true;
    }, 1270);
  }
  // Once someone has watched it all the way through, it stays finished:
  // drop the pin (and its scroll length) so scrolling back up doesn't replay it.
  var jLocked = false;
  function lockJourney() {
    if (jLocked) return;
    jLocked = true;
    requestAnimationFrame(function () {
      var len = jST.end - jST.start, y = window.scrollY;
      jST.kill(true);
      jShow(3);
      gsap.set(jRail, { scaleY: 1 });
      html.classList.add('journey-done');
      if (lenis) lenis.scrollTo(y - len, { immediate: true, force: true });
      else window.scrollTo(0, y - len);
      ScrollTrigger.refresh();
      if (world) { world.setProgress(1); syncWorld(); }
    });
  }
  // one number drives the whole world: 0 → 0.3 from the top of the page to the journey, then the journey
  if (world) {
    var worldOn = true;
    syncWorld = function () {
      var on;
      if (jLocked) {
        // finished: the driver and the phone stay put, shown only while the section is on screen
        var r = jSection.getBoundingClientRect();
        world.setProgress(1);
        on = r.bottom > 0 && r.top < window.innerHeight;
      } else {
        var y = window.scrollY, js = jST.start, je = jST.end;
        // the city holds still through the hero and the connectors; the camera only moves once the story pins
        var p = Math.min(1, Math.max(0, (y - js) / Math.max(je - js, 1)));
        var T = p < JIN ? .3 * p / JIN : .3 + .7 * (p - JIN) / (1 - JIN);
        world.setProgress(T);
        on = y < je + window.innerHeight;   // gone once the story has scrolled off the top
      }
      if (on !== worldOn) { worldOn = on; world.setVisible(on); worldEl.style.visibility = on ? 'visible' : 'hidden'; }
    };
    window.addEventListener('scroll', syncWorld, { passive: true });
    if (lenis) lenis.on('scroll', syncWorld);
    ScrollTrigger.addEventListener('refresh', syncWorld);
    syncWorld();
    if (finePointer) window.addEventListener('pointermove', function (e) { world.setPointer(e.clientX / window.innerWidth - .5, e.clientY / window.innerHeight - .5); });
  }
  var approveBtn = $('.journey__approve');
  if (approveBtn) approveBtn.addEventListener('click', function () {
    if (world) world.approve();
    approveBtn.textContent = 'Approved';
    approveBtn.disabled = true;
    $('.journey__done').textContent = 'Done. Biba checks how it went next Monday.';
  });

  // 03 · the one button
  function phoneFit() {
    var p = $('.phone'); if (!p) return;
    var s = isDesktop() ? Math.min(1, (innerHeight - 140) / 718) : 1;
    p.style.zoom = s < 1 ? s.toFixed(3) : '';
  }
  phoneFit(); window.addEventListener('resize', phoneFit);

  function buildPhoneTL() {
    var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    gsap.set('[data-b]', { opacity: 0, y: 24 });
    gsap.set('.ph-insights .ph-ins', { opacity: 0, x: 30 });
    gsap.set('.ph-bars i', { scaleY: 0 });
    gsap.set('.ph-loading', { opacity: 0 });
    gsap.set('.ph-loading i', { scaleX: 0, transformOrigin: '0% 50%' });
    gsap.set('.ph-button-wrap', { opacity: 1, y: 0 });
    tl.to('.ph-button', { scale: .93, duration: .25, ease: 'power2.in' })
      .to('.ph-button', { scale: 1, duration: .35, ease: 'back.out(3)' })
      .fromTo('.ph-ripple', { scale: 1, opacity: .12 }, { scale: 7, opacity: 0, duration: .9, ease: 'expo.out' }, '<')
      .to('.ph-button', { opacity: 0, y: -10, duration: .4 }, '+=.1')
      .to('.ph-loading', { opacity: 1, duration: .2 }, '<')
      .to('.ph-loading i', { scaleX: 1, duration: .6, stagger: .08, ease: 'expo.out' }, '<')
      .to('.ph-loading i', { scaleX: function () { return R(.3, 1); }, duration: .4, stagger: .05, ease: 'power2.inOut' })
      .to('.ph-button-wrap', { opacity: 0, y: -30, duration: .4 })
      .addLabel('s1')
      .to('[data-b="1"]', { opacity: 1, y: 0, duration: .7 })
      .addLabel('s2', '+=.3')
      .to('[data-b="2"]', { opacity: 1, y: 0, duration: .3 }, 's2')
      .to('.ph-insights .ph-ins', { opacity: 1, x: 0, duration: .6, stagger: .25 }, 's2')
      .addLabel('s3', '+=.3')
      .to('[data-b="3"]', { opacity: 1, y: 0, duration: .5 }, 's3')
      .to('.ph-bars i', { scaleY: 1, duration: .7, stagger: .12, ease: 'expo.out' }, 's3+=.15')
      .addLabel('s4', '+=.3')
      .to('[data-b="4"]', { opacity: 1, y: 0, duration: .6 }, 's4')
      .to({}, { duration: .6 });
    return tl;
  }

  function stepUpdater(tl, stepsSel, counterSel) {
    var steps = $$(stepsSel), cur = -1;
    var labels = ['s1', 's2', 's3', 's4'].map(function (l) { return tl.labels[l] / tl.duration(); });
    return function (p) {
      var idx = 0;
      labels.forEach(function (lp, i) { if (p >= lp - .02) idx = i + 1; });
      if (idx !== cur) {
        cur = idx;
        steps.forEach(function (s, i) { s.classList.toggle('is-active', i === idx); });
        if (counterSel) $(counterSel).textContent = '0' + (idx + 1);
      }
    };
  }

  mm.add('(min-width: 901px)', function () {
    var tl = buildPhoneTL();
    var upd = stepUpdater(tl, '.bs__step', '.bs__cur');
    ScrollTrigger.create({
      trigger: '.button-sec', start: 'top top', end: '+=360%', pin: true, scrub: .8, animation: tl,
      onUpdate: function (s) { upd(s.progress); }
    });
    return function () { gsap.set('[data-b], .ph-ins, .ph-bars i, .ph-button-wrap, .ph-button', { clearProps: 'all' }); };
  });
  mm.add('(max-width: 900px)', function () {
    var tl = buildPhoneTL(); tl.pause();
    ScrollTrigger.create({ trigger: '.phone', start: 'top 70%', once: true, onEnter: function () { tl.play(); } });
  });

  // 04 · what you get: the cards rise into place as the grid comes into view
  ScrollTrigger.batch('.card-s', {
    start: 'top 88%', once: true,
    onEnter: function (cards) {
      gsap.fromTo(cards, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: .08, ease: 'expo.out', overwrite: true });
      cards.forEach(function (card) {
        var bits = $$('.viz i, .viz > span, .viz b', card);
        if (bits.length) gsap.fromTo(bits, { scaleX: 0, opacity: 0, transformOrigin: '0% 50%' }, { scaleX: 1, opacity: 1, stagger: .05, duration: .9, delay: .25, ease: 'expo.out' });
      });
    }
  });
  gsap.set('.card-s', { opacity: 0 });

  /* ---------------------------------------------------------
     NON-PINNED SCROLL ANIMATIONS (created after pins)
     --------------------------------------------------------- */

  // section headings: masked word reveal
  $$('[data-split]').forEach(function (el) {
    if (el.classList.contains('hero__title')) return;
    var words = splitWords(el);
    gsap.set(words, { yPercent: 110 });
    ScrollTrigger.create({
      trigger: el, start: 'top 86%', once: true,
      onEnter: function () { gsap.to(words, { yPercent: 0, duration: 1.15, stagger: .05, ease: 'expo.out' }); }
    });
  });

  // generic reveals, batched for natural stagger
  gsap.set('[data-reveal]', { y: 44, opacity: 0 });
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 90%', once: true,
    // cap the stagger so a fast jump down the page never queues a long wait
    onEnter: function (els) { gsap.to(els, { y: 0, opacity: 1, duration: 1.1, stagger: function (i) { return Math.min(i, 5) * .09; }, ease: 'expo.out', overwrite: true }); }
  });

  // eyebrows
  $$('.eyebrow').forEach(function (e) {
    gsap.from(e, { x: -20, opacity: 0, duration: .9, ease: 'expo.out', scrollTrigger: { trigger: e, start: 'top 90%', once: true } });
  });

  // count-ups (pricing, stats, moat; cost handled with its bars)
  $$('[data-count]').forEach(function (el) {
    if (el.closest('.cost')) return;
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: function () { countUp(el); } });
  });

  // stat bars
  $$('.stat__bar i').forEach(function (b) {
    gsap.from(b, { scaleX: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: b, start: 'top 90%', once: true } });
  });

  // why rows scrub
  $$('.why__row').forEach(function (r) {
    gsap.fromTo(r, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: r.parentNode, start: 'top 85%', end: 'top 35%', scrub: .6 } });
  });
  $$('.why__n').forEach(function (n) {
    gsap.from(n, { yPercent: 100, opacity: 0, duration: .8, ease: 'expo.out', scrollTrigger: { trigger: n, start: 'top 88%', once: true } });
  });

  // marquee + velocity tracker
  marquee();
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) { velocity = s.getVelocity(); } });

  // trades: rotating noun
  (function tradesSwap() {
    var pairs = [['Retailers', 'margins.'], ['Agencies', 'hours.'], ['Builders', 'jobs.'], ['Clinics', 'bookings.'], ['Factories', 'yield.'], ['Brokers', 'loans.'], ['Gyms', 'members.'], ['Founders', 'runway.']];
    var who = $('.tr-who'), what = $('.tr-what'), i = 0, live = false, call;
    function next() {
      i = (i + 1) % pairs.length;
      var tl = gsap.timeline({ onComplete: function () { call = gsap.delayedCall(1.6, tick); } });
      tl.to([who, what], { yPercent: -100, opacity: 0, duration: .45, ease: 'power3.in', stagger: .06 })
        .add(function () { who.textContent = pairs[i][0]; what.textContent = pairs[i][1]; })
        .fromTo([who, what], { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .7, ease: 'expo.out', stagger: .06 });
    }
    function tick() { if (live) next(); else call = null; }
    gsap.set([who, what], { display: 'inline-block' });
    ScrollTrigger.create({
      trigger: '.trades__big', start: 'top bottom', end: 'bottom top',
      onToggle: function (s) { live = s.isActive; if (live && !call) call = gsap.delayedCall(1.2, tick); }
    });
    gsap.from('.trades__big', { yPercent: 30, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.trades__big', start: 'top 88%', once: true } });
  })();

  setupTabs(true);

  // industry pack rows drift with scroll
  $$('.packs__row').forEach(function (row) {
    var dir = +row.dataset.dir;
    gsap.fromTo(row, { x: function () { return dir < 0 ? 0 : -(row.scrollWidth - innerWidth) * .6; } }, {
      x: function () { return dir < 0 ? -(row.scrollWidth - innerWidth) * .6 : 0; }, ease: 'none',
      scrollTrigger: { trigger: '.packs', start: 'top bottom', end: 'bottom top', scrub: .8, invalidateOnRefresh: true }
    });
  });

  // ask biba demo
  (function askDemo() {
    var typed = $('.msg__typed'), question = typed.textContent, ans = $('.ans');
    var words = splitPlain(ans, 'aw');
    var tl = gsap.timeline({ paused: true });
    typed.textContent = '';
    gsap.set('.drv b', { scaleX: 0 });
    gsap.set('.working-btn', { opacity: 0, y: 10 });
    var o = { n: 0 };
    tl.set(o, { n: 0 })
      .set(words, { opacity: 0 })
      .set('.drv b', { scaleX: 0 })
      .set('.drv', { opacity: 0, x: -10 })
      .to(o, { n: question.length, duration: question.length * .04, ease: 'none', onUpdate: function () { typed.textContent = question.slice(0, Math.round(o.n)); } })
      .to('.thinking', { opacity: 1, duration: .2 }, '+=.2')
      .to('.thinking', { opacity: 0, duration: .2 }, '+=1.1')
      .to(words, { opacity: 1, duration: .25, stagger: .045, ease: 'none' })
      .to('.drv', { opacity: 1, x: 0, duration: .5, stagger: .1, ease: 'expo.out' }, '-=.3')
      .to('.drv b', { scaleX: 1, duration: 1.1, stagger: .12, ease: 'expo.out' }, '<')
      .to('.working-btn', { opacity: 1, y: 0, duration: .6, ease: 'expo.out' }, '-=.6');
    ScrollTrigger.create({ trigger: '.chat', start: 'top 65%', once: true, onEnter: function () { tl.play(0); } });
    $('.replay').addEventListener('click', function () {
      $('.working').classList.remove('is-open'); $('.working-btn').classList.remove('is-open');
      $('.working-btn').firstChild.nodeValue = 'Show working ';
      tl.play(0);
    });
  })();

  // agents: 3D stagger in + tilt + spotlight
  gsap.from('.agent', {
    y: 90, rotationX: -25, opacity: 0, transformOrigin: '50% 100%', duration: 1.3, ease: 'expo.out',
    stagger: { each: .07, grid: 'auto', from: 'start' },
    scrollTrigger: { trigger: '.agents', start: 'top 82%', once: true }
  });
  if (finePointer) {
    $$('[data-tilt]').forEach(function (card) {
      var rx = gsap.quickTo(card, 'rotationX', { duration: .6, ease: 'power3' });
      var ry = gsap.quickTo(card, 'rotationY', { duration: .6, ease: 'power3' });
      card.addEventListener('mousemove', function (e) {
        var b = card.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
        rx((.5 - y) * 12); ry((x - .5) * 14);
        card.style.setProperty('--mx', x * 100 + '%'); card.style.setProperty('--my', y * 100 + '%');
      });
      card.addEventListener('mouseleave', function () { rx(0); ry(0); });
    });
  }

  // BibaBench grid: tests "pass" in sequence, then keep running
  (function bench() {
    if (!benchCells.length) return;
    var flick = null;
    ScrollTrigger.create({
      trigger: '.bench', start: 'top 80%', once: true,
      onEnter: function () {
        benchCells.forEach(function (c, i) { gsap.delayedCall(i * .012 + Math.random() * .2, function () { c.classList.add('on'); }); });
        gsap.delayedCall(2, function () {
          flick = setInterval(function () {
            var c = benchCells[(Math.random() * benchCells.length) | 0];
            c.classList.remove('on'); setTimeout(function () { c.classList.add('on'); }, 260);
          }, 140);
        });
      }
    });
  })();

  // trust list: number ticks
  $$('.commit li').forEach(function (li) {
    gsap.from($('h3', li), { x: 40, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: li, start: 'top 85%', once: true } });
  });

  // cost comparison: bars scrub, values count on enter
  (function cost() {
    var bars = $$('.cbar__track i');
    var tl = gsap.timeline({ scrollTrigger: { trigger: '.cost__chart', start: 'top 80%', end: 'bottom 45%', scrub: .8 } });
    bars.forEach(function (b, i) {
      var w = Math.max(+b.dataset.w, 1.4);
      tl.fromTo(b, { width: '0%' }, { width: w + '%', ease: 'power2.out', duration: 1 }, i * .25);
    });
    ScrollTrigger.create({ trigger: '.cost__chart', start: 'top 75%', once: true, onEnter: function () { $$('.cost [data-count]').forEach(function (el, i) { gsap.delayedCall(i * .2, function () { countUp(el, 1.8); }); }); } });
    gsap.from('.cbar', { x: -40, opacity: 0, stagger: .12, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.cost__chart', start: 'top 85%', once: true } });
  })();

  // pricing: cards rise with slight rotation
  gsap.from('.plan', { y: 100, rotate: function (i) { return (i - 1) * 2; }, duration: 1.3, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.plans', start: 'top 85%', once: true } });

  // FAQ rows slide in from the left as they enter
  $$('.qa').forEach(function (q, i) {
    gsap.from($('.qa__q', q), { x: -30, duration: 1, ease: 'expo.out', delay: i * .04, scrollTrigger: { trigger: q, start: 'top 90%', once: true } });
  });

  // footer: a slow field of points with a soft glow (no logo)
  (function footStars() {
    var c = $('.foot__stars'); if (!c || !c.getContext) return;
    var x = c.getContext('2d'), pts = [], on = false, w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    function size() {
      w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = []; for (var i = 0; i < Math.round(w * h / 5200); i++) pts.push({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.3 + .3, s: Math.random() * .25 + .05, p: Math.random() * 6.28 });
    }
    function draw(t) {
      if (!on) return;
      x.clearRect(0, 0, w, h);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i]; p.y -= p.s; if (p.y < -4) p.y = h + 4;
        x.globalAlpha = .25 + .5 * (.5 + .5 * Math.sin(t / 900 + p.p));
        x.fillStyle = '#fff'; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.283); x.fill();
      }
    }
    size(); window.addEventListener('resize', size);
    gsap.ticker.add(function () { draw(performance.now()); });
    ScrollTrigger.create({ trigger: '.foot', start: 'top bottom', end: 'bottom top', onToggle: function (st) { on = st.isActive; } });
  })();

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
     MAGNETIC BUTTONS (native cursor, kept simple)
     --------------------------------------------------------- */
  if (finePointer) {
    $$('.magnetic').forEach(function (b) {
      var mx = gsap.quickTo(b, 'x', { duration: .6, ease: 'elastic.out(1, .4)' }), my = gsap.quickTo(b, 'y', { duration: .6, ease: 'elastic.out(1, .4)' });
      b.addEventListener('mousemove', function (e) {
        var r = b.getBoundingClientRect();
        mx((e.clientX - r.left - r.width / 2) * .32); my((e.clientY - r.top - r.height / 2) * .4);
      });
      b.addEventListener('mouseleave', function () { mx(0); my(0); });
    });
  }

  /* ---------------------------------------------------------
     BOOT
     --------------------------------------------------------- */
  heroScroll();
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
