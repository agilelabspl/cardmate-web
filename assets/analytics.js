/* Analytics for cardmateapp.com: PostHog (EU), loaded only after the visitor clicks Accept.
   Everyone sees the banner. Events (all prefixed web.cardmate.):
     pageview         every page, { channel, referrer_host, path }
     appstore_click   { place }            any link to apps.apple.com (place = data-place)
     faq_open         { question }
     section_view     { section }          first time a section scrolls into view
   Plus PostHog autocapture of clicks. Every event carries source = web.cardmate.
   Project: shared PostHog project (EU, id 275090), same as grumpyweather.com and focusreps.app. */
(function () {
  var KEY = 'phc_x9aujhwB7UGrY7GUKtDUT2NqDMefkAZk86peGeGWo5u2'; // capture-only project key, public by design
  var PREFIX = 'web.cardmate.';
  var STORE = 'cm_consent';
  var choice = null;
  try { choice = localStorage.getItem(STORE); } catch (e) {}
  var loaded = false;

  function capture(name, props) {
    if (!loaded || !window.posthog || !window.posthog.capture) return;
    try { window.posthog.capture(PREFIX + name, props || {}); } catch (e) {}
  }
  window.cmCapture = capture;

  function channelOf(refHost) {
    if (!refHost) return 'direct';
    if (refHost === 'cardmateapp.com') return 'internal';
    if (/(^|\.)google\./.test(refHost)) return 'google';
    if (/(^|\.)bing\.com$/.test(refHost)) return 'bing';
    if (/(^|\.)duckduckgo\.com$/.test(refHost)) return 'duckduckgo';
    if (refHost === 'chatgpt.com' || refHost === 'chat.openai.com') return 'chatgpt';
    if (/(^|\.)perplexity\.ai$/.test(refHost)) return 'perplexity';
    if (/(^|\.)(facebook|instagram|t|x|twitter|reddit|pinterest)\.(com|co)$/.test(refHost)) return 'social';
    return 'other';
  }

  function load() {
    if (loaded) return; loaded = true;
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
    window.posthog.init(KEY, {
      api_host: 'https://eu.i.posthog.com',
      person_profiles: 'identified_only',
      capture_pageview: false,
      autocapture: true,
      disable_session_recording: true
    });
    window.posthog.register({ source: 'web.cardmate', page_lang: document.documentElement.lang || 'en' });
    var refHost = '';
    try { if (document.referrer) refHost = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch (e) {}
    capture('pageview', { channel: channelOf(refHost), referrer_host: refHost || null, path: location.pathname });
    watchSections();
  }
  function save(v) { try { localStorage.setItem(STORE, v); } catch (e) {} }

  function watchSections() {
    if (!('IntersectionObserver' in window)) return;
    var seen = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var id = en.target.id;
        if (en.isIntersecting && id && !seen[id]) { seen[id] = 1; capture('section_view', { section: id }); }
      });
    }, { threshold: 0.4 });
    document.querySelectorAll('main section[id]').forEach(function (s) { io.observe(s); });
  }

  function banner() {
    if (document.querySelector('.consent')) return;
    var b = document.createElement('div');
    b.className = 'consent'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Cookie consent');
    var L10N = {
      en: ['We use analytics cookies (PostHog, EU servers) to see which parts of this page people read. No ads, no selling data. OK?', 'Decline', 'Accept'],
      it: ['Usiamo cookie di analisi (PostHog, server UE) per capire quali parti di questa pagina vengono lette. Niente pubblicità, nessuna vendita di dati. Va bene?', 'Rifiuta', 'Accetta'],
      nl: ['We gebruiken analytische cookies (PostHog, servers in de EU) om te zien welke delen van deze pagina gelezen worden. Geen advertenties, geen verkoop van gegevens. Goed?', 'Weigeren', 'Accepteren']
    };
    var T = L10N[document.documentElement.lang] || L10N.en;
    b.innerHTML = '<p>' + T[0] + '</p>' +
      '<div class="consent-btns"><button type="button" data-v="denied">' + T[1] + '</button>' +
      '<button type="button" data-v="granted">' + T[2] + '</button></div>';
    b.addEventListener('click', function (ev) {
      var v = ev.target.getAttribute && ev.target.getAttribute('data-v');
      if (!v) return;
      save(v);
      if (v === 'granted') load();
      else if (loaded && window.posthog && window.posthog.opt_out_capturing) window.posthog.opt_out_capturing();
      b.remove();
    });
    document.body.appendChild(b);
  }

  if (choice === 'granted') load();

  document.addEventListener('DOMContentLoaded', function () {
    if (!choice) banner();
    document.querySelectorAll('[data-consent-open]').forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); banner(); });
    });
    document.querySelectorAll('a[href*="apps.apple.com"]').forEach(function (a) {
      a.addEventListener('click', function () { capture('appstore_click', { place: a.getAttribute('data-place') || 'unknown' }); });
    });
    document.querySelectorAll('details').forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (d.open) { var s = d.querySelector('summary'); capture('faq_open', { question: s ? s.textContent.trim() : '' }); }
      });
    });
  });
})();
