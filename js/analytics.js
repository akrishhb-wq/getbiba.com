/* =========================================================
   BIBA · analytics + ad tracking
   ---------------------------------------------------------
   Paste your IDs below to switch tracking on. Leave a value
   empty and that tool simply doesn't load.
     GA4_ID         Google Analytics 4 measurement ID, e.g. 'G-ABC123XYZ9'
     META_PIXEL_ID  Meta (Facebook/Instagram) Pixel ID, e.g. '123456789012345'
   Events sent:
     page view   on every page (both tools)
     sign-up     when someone joins the waitlist
                 (GA4 'generate_lead', Meta 'Lead')
   ========================================================= */
var GA4_ID = 'G-B71S9452ZD';
var META_PIXEL_ID = '1138337252293375';

(function () {
  'use strict';

  /* ---------- remember where the visitor came from (ads, campaigns) ---------- */
  try {
    var qs = new URLSearchParams(location.search), keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'gclid', 'fbclid'];
    var found = {};
    keys.forEach(function (k) { if (qs.get(k)) found[k] = qs.get(k).slice(0, 100); });
    if (Object.keys(found).length) sessionStorage.setItem('biba_attribution', JSON.stringify(found));
    if (!sessionStorage.getItem('biba_landing')) {
      sessionStorage.setItem('biba_landing', location.pathname + (document.referrer ? ' from ' + new URL(document.referrer).hostname : ''));
    }
  } catch (e) {}

  window.bibaAttribution = function () {
    var a = {}, landing = '';
    try { a = JSON.parse(sessionStorage.getItem('biba_attribution') || '{}'); landing = sessionStorage.getItem('biba_landing') || ''; } catch (e) {}
    var parts = [];
    if (a.utm_source) parts.push(a.utm_source);
    if (a.utm_medium) parts.push(a.utm_medium);
    if (a.utm_campaign) parts.push(a.utm_campaign);
    if (a.utm_content) parts.push(a.utm_content);
    if (!parts.length && a.gclid) parts.push('google ads');
    if (!parts.length && a.fbclid) parts.push('facebook');
    return (parts.length ? parts.join(' / ') : 'direct') + (landing ? ' · ' + landing : '');
  };

  /* ---------- trackers load only after the visitor says yes ---------- */
  var KEY = 'biba_cookie_choice', loaded = false;
  function loadTrackers() {
    if (loaded) return; loaded = true;
    /* ---------- Google Analytics 4 ---------- */
    if (GA4_ID) {
      var g = document.createElement('script');
      g.async = true; g.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA4_ID);
      document.head.appendChild(g);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', GA4_ID);
    }

    /* ---------- Meta Pixel ---------- */
    if (META_PIXEL_ID) {
      !function (f, b, e, v, n, t, s) {
        if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
        t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
      }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', META_PIXEL_ID);
      window.fbq('track', 'PageView');
    }


  }
  function choice() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function banner() {
    if (document.getElementById('cookie-bar')) return;
    var prev = document.activeElement;
    function close() { bar.remove(); if (prev && prev !== document.body && prev.focus) prev.focus({ preventScroll: true }); }
    var css = document.createElement('style');
    css.textContent = '#cookie-bar{position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;max-width:560px;margin:0 auto;background:#0A0A0A;color:#fff;border-radius:16px;padding:18px 20px;font:400 15px/1.5 Inter,system-ui,sans-serif;box-shadow:0 20px 40px -20px rgba(0,0,0,.6)}#cookie-bar p{margin:0 0 14px}#cookie-bar a{color:#fff;text-decoration:underline}#cookie-bar div{display:flex;gap:10px;flex-wrap:wrap}#cookie-bar button{flex:1;min-width:120px;height:44px;border-radius:999px;border:1px solid #fff;background:#fff;color:#0A0A0A;font:500 15px Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap}#cookie-bar button+button{background:transparent;color:#fff}#cookie-bar button:focus-visible{outline:2px solid #FF5B23;outline-offset:3px}';
    document.head.appendChild(css);
    var bar = document.createElement('div');
    bar.id = 'cookie-bar'; bar.setAttribute('role', 'dialog'); bar.setAttribute('aria-label', 'Cookie choice');
    bar.innerHTML = '<p>We use cookies from Google Analytics and Meta to see how people find this site and whether our ads work. Nothing loads unless you say yes. <a href="privacy.html#cookies">Cookie policy</a></p><div><button type="button" data-v="yes">Accept cookies</button><button type="button" data-v="no">Decline</button></div>';
    bar.addEventListener('click', function (e) {
      var v = e.target.getAttribute && e.target.getAttribute('data-v'); if (!v) return;
      save(v); close();
      if (v === 'yes') loadTrackers();
      else if (loaded) {
        if (GA4_ID) window['ga-disable-' + GA4_ID] = true;
        if (window.fbq) window.fbq('consent', 'revoke');
      }
    });
    bar.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    document.body.appendChild(bar);
    var first = bar.querySelector('button'); if (first) first.focus({ preventScroll: true });
  }
  window.bibaCookieSettings = function () {
    banner();
  };
  if (choice() === 'yes') loadTrackers();
  else if (choice() !== 'no') {
    if (document.body) banner(); else document.addEventListener('DOMContentLoaded', banner);
  }

  /* ---------- one call for conversions ---------- */
  window.bibaTrack = function (name, params) {
    if (choice() !== 'yes') return;
    params = params || {};
    try {
      if (name === 'lead') {
        if (window.gtag) window.gtag('event', 'generate_lead', { currency: 'AUD', value: 0, plan: params.plan || '' });
        if (window.fbq) window.fbq('track', 'Lead', { content_name: 'Free 30-day pilot', plan: params.plan || '' });
      }
    } catch (e) {}
  };
})();
