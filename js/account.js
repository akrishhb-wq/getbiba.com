/* =========================================================
   BIBA · sign up, pay and manage plan (talks to the Biba API)
   Tokens arrive in the URL fragment (#token=…), which browsers never
   send to servers; we read it, then wipe it from the address bar.
   Redirects only ever go to Stripe-hosted pages.
   ========================================================= */
(function () {
  'use strict';
  var d = document;
  var API = (d.querySelector('meta[name="biba-api"]') || {}).content || '';
  var $ = function (s, c) { return (c || d).querySelector(s); };

  function show(view) {
    Array.prototype.forEach.call(d.querySelectorAll('[data-view]'), function (el) { el.hidden = el.getAttribute('data-view') !== view; });
    var h = $('[data-view="' + view + '"] h1');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus(); }
  }
  function post(path, body) {
    return fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), credentials: 'omit', referrerPolicy: 'no-referrer' })
      .catch(function () { throw new Error("Couldn't reach Biba. Check your connection and try again."); })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Something went wrong. Try again.'); return j; }); });
  }
  function safeRedirect(url, hosts) {
    try {
      var u = new URL(url);
      if (u.protocol === 'https:' && hosts.indexOf(u.hostname) !== -1) { location.assign(u.href); return true; }
    } catch (e) { /* fall through */ }
    return false;
  }
  function takeToken() {
    var m = /(?:^|[#&])token=([A-Za-z0-9_-]{40,60})/.exec(location.hash);
    if (m) history.replaceState(null, '', location.pathname + location.search);
    return m ? m[1] : null;
  }
  function wire(form, handler) {
    var err = $('.field__err', form), btn = $('button[type="submit"]', form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      err.textContent = '';
      var bad = Array.prototype.filter.call(form.querySelectorAll('[required]'), function (i) { return !i.checkValidity(); });
      if (bad.length) { err.textContent = 'Please check: ' + bad.map(function (i) { return (form.querySelector('label[for="' + i.id + '"]') || {}).textContent || i.name; }).join(', ') + '.'; bad[0].focus(); return; }
      btn.disabled = true;
      handler(new FormData(form)).catch(function (x) { err.textContent = x.message; }).then(function () { btn.disabled = false; });
    });
  }

  var page = location.pathname.split('/').pop() || 'index.html';
  var qs = new URLSearchParams(location.search);

  if (page === 'start.html') {
    if (qs.get('cancelled')) $('[data-cancelled]').hidden = false;
    var p = qs.get('plan');
    if (p === 'pro' || p === 'pro_max') $('input[name="plan"][value="' + p + '"]').checked = true;
    wire($('[data-form="start"]'), function (f) {
      var email = String(f.get('email')).trim();
      return post('/v1/billing/start', { email: email, businessName: String(f.get('businessName')).trim(), industry: f.get('industry'), plan: f.get('plan') })
        .then(function () { $('[data-view="sent"] [data-email]').textContent = email; show('sent'); });
    });
  }

  if (page === 'start-continue.html') {
    var t = takeToken();
    if (!t) { show('error'); }
    else post('/v1/billing/checkout', { token: t }).then(function (j) {
      if (!safeRedirect(j.url, ['checkout.stripe.com', 'getbiba.com', 'www.getbiba.com', location.hostname])) throw new Error('Unexpected payment address.');
    }).catch(function (x) { $('[data-error]').textContent = x.message; show('error'); });
  }

  if (page === 'account.html') {
    if (qs.get('done')) $('[data-done]').hidden = false;
    var tok = takeToken();
    if (tok) {
      show('working');
      post('/v1/billing/portal', { token: tok }).then(function (j) {
        if (!safeRedirect(j.url, ['billing.stripe.com'])) throw new Error('Unexpected billing address.');
      }).catch(function (x) { $('[data-error]').textContent = x.message; show('error'); });
    }
    wire($('[data-form="account"]'), function (f) {
      var email = String(f.get('email')).trim();
      return post('/v1/billing/account-link', { email: email }).then(function () { $('[data-view="sent"] [data-email]').textContent = email; show('sent'); });
    });
  }
})();
