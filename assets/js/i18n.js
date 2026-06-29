/* ---------------------------------------------------------------------------
   Bilingual handling (i18next).

   Czech is the source of truth: it lives directly in the markup of cs/index.html.
   English is loaded at runtime from assets/i18n/en.json and applied ONLY when the
   page is served from an /en/ path. The same HTML file is served for both
   languages (the deploy workflow copies cs/index.html -> en/index.html), so the
   active language is decided by the URL path, not by a build flag.
   --------------------------------------------------------------------------- */
(function () {
  'use strict';

  var lng = window.location.pathname.indexOf('/en/') !== -1 ? 'en' : 'cs';

  // Resolves once translations are applied (or skipped, for Czech). motion.js
  // waits on this before splitting [data-i18n] text into per-letter spans — the
  // textContent swap below would otherwise clobber those spans on /en/.
  var signalReady;
  window.i18nReady = new Promise(function (resolve) { signalReady = resolve; });

  function applyTranslations() {
    // Text content
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      var val = i18next.t(key);
      if (val && val !== key) el.textContent = val;
    });
    // Attributes — format: "attr:key" (e.g. data-i18n-attr="content:meta.description")
    document.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
      el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
        var parts = pair.split(':');
        if (parts.length !== 2) return;
        var val = i18next.t(parts[1].trim());
        if (val && val !== parts[1].trim()) el.setAttribute(parts[0].trim(), val);
      });
    });
  }

  function markActiveLang() {
    document.querySelectorAll('[data-lang]').forEach(function (el) {
      if (el.getAttribute('data-lang') === lng) el.setAttribute('aria-current', 'true');
      else el.removeAttribute('aria-current');
    });
  }

  function start(resources) {
    i18next.init(
      { lng: lng, fallbackLng: 'cs', resources: { en: { translation: resources } } },
      function () {
        document.documentElement.lang = lng;
        if (lng === 'en') applyTranslations(); // Czech stays as authored in the markup
        markActiveLang();
        signalReady();
      }
    );
  }

  if (lng === 'en') {
    // Fetch is relative to the document; ../assets resolves the same from /cs/ or /en/.
    fetch('../assets/i18n/en.json')
      .then(function (r) { return r.json(); })
      .then(start)
      .catch(function (e) { console.error('i18n: failed to load en.json', e); markActiveLang(); signalReady(); });
  } else {
    start({});
  }
})();
