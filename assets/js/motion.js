/* ---------------------------------------------------------------------------
   Motion layer — GSAP + ScrollTrigger + Lenis (all via CDN).

   Design notes:
   - Everything runs through gsap.matchMedia(): full motion under
     (prefers-reduced-motion: no-preference), instant/visible under (reduce).
   - i18n safety: i18n.js swaps el.textContent on [data-i18n] nodes for /en/.
     So we only char-split i18n-managed text AFTER translations apply (gated on
     window.i18nReady — see aboutScene); the <h1>.wordmark is split freely since
     it is not translated. Everything else animates as whole elements (a
     textContent swap is harmless to a transform/opacity tween on the element).
   - Fails open: styles.css gates initial-hidden states behind
     `html.js:not(.motion-ready)`. If GSAP is missing we drop `.js` and bail, so
     the page stays fully visible.
   --------------------------------------------------------------------------- */
(function () {
  'use strict';

  var root = document.documentElement;

  // GSAP didn't load (CDN blocked/offline) — reveal everything and stop.
  if (!window.gsap) { root.classList.remove('js'); return; }
  gsap.registerPlugin(ScrollTrigger);

  // Shared motion vocabulary — keeps new scroll effects feeling like the book.
  // `scrub` is the slight scroll catch-up lag that reads as calm momentum.
  var MV = { scrub: 0.6 };

  // Resolves once i18n has applied translations (i18n.js sets window.i18nReady).
  // We split the About text into per-letter spans only after this, so i18n's
  // textContent swap on /en/ can't clobber them. Falls back to resolved if i18n
  // didn't load (page still works, just no translation).
  function whenI18nReady() {
    return (window.i18nReady && typeof window.i18nReady.then === 'function')
      ? window.i18nReady : Promise.resolve();
  }

  // Things that need manual teardown if reduced-motion is toggled at runtime
  // (GSAP tweens/ScrollTriggers created inside a matchMedia branch are reverted
  // automatically; Lenis and DOM event listeners are not).
  var lenis = null;
  var tickerCb = null;
  var listeners = [];
  var marqueeTweens = [];

  function on(el, type, fn, opts) {
    el.addEventListener(type, fn, opts);
    listeners.push([el, type, fn]);
  }

  // --- Lenis smooth scroll, bridged to ScrollTrigger -----------------------
  function setupLenis() {
    if (!window.Lenis) return;
    lenis = new Lenis({ duration: 1.1, smoothWheel: true, touchMultiplier: 1.6 });
    window.lenis = lenis; // handle for in-page anchor scroll + debugging/automation
    lenis.on('scroll', ScrollTrigger.update);
    tickerCb = function (time) { lenis.raf(time * 1000); };
    gsap.ticker.add(tickerCb);
    gsap.ticker.lagSmoothing(0);

    // Smooth in-page anchor jumps + move focus to the target (keyboard a11y).
    on(document, 'click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var hash = a.getAttribute('href');
      if (!hash || hash === '#') return;
      var target = document.querySelector(hash);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, {
        offset: -72, // clears the 64px sticky header
        onComplete: function () {
          target.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: true });
        }
      });
    });
  }

  function teardownLenis() {
    if (tickerCb) { gsap.ticker.remove(tickerCb); tickerCb = null; }
    if (lenis) { lenis.destroy(); lenis = null; window.lenis = null; }
  }

  // --- Header: slide in on load, lift on scroll ----------------------------
  function headerSetup() {
    var header = document.querySelector('header');
    if (!header) return;
    gsap.from(header, { yPercent: -100, opacity: 0, duration: 0.7, ease: 'power3.out', delay: 0.1 });
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 80); };
    on(window, 'scroll', onScroll, { passive: true });
    onScroll();
  }

  // --- Hero: load-time intro timeline (no ScrollTrigger) -------------------
  function splitWordmark(el) {
    var lines = el.innerHTML.split(/<br\s*\/?>/i).map(function (s) {
      return s.replace(/<[^>]+>/g, '').trim();
    });
    el.innerHTML = '';
    var chars = [];
    lines.forEach(function (line) {
      var lineEl = document.createElement('span');
      lineEl.className = 'wordmark-line';
      for (var i = 0; i < line.length; i++) {
        var span = document.createElement('span');
        span.className = 'wordmark-char';
        span.textContent = line[i];
        lineEl.appendChild(span);
        chars.push(span);
      }
      el.appendChild(lineEl);
    });
    return chars;
  }

  function heroIntro() {
    var wm = document.querySelector('.wordmark');
    var chars = [];
    if (wm) {
      chars = splitWordmark(wm);
      gsap.set(wm, { opacity: 1 });
      gsap.set(chars, { yPercent: 120, opacity: 0 });
    }
    var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.from('.hero-eyebrow', { y: 24, opacity: 0, duration: 0.7 }, 0.15);
    if (chars.length) {
      tl.to(chars, { yPercent: 0, opacity: 1, duration: 0.85, stagger: 0.045, ease: 'power4.out' }, '-=0.35');
      // Subtle Fraunces weight settle (variable font) — ties to the typographer brand.
      tl.fromTo(wm, { '--wm-wght': 360 }, { '--wm-wght': 900, duration: 1.0, ease: 'power2.out' }, '<');
    } else {
      tl.from('.wordmark', { y: 30, opacity: 0, duration: 0.85 }, '-=0.35');
    }
    tl.from('.hero-tagline', { y: 24, opacity: 0, duration: 0.7 }, '-=0.45');
    tl.from('.hero-cta', { y: 20, opacity: 0, duration: 0.6 }, '-=0.45');
  }

  // --- Scroll storytelling: reveal sections + staggered groups -------------
  function revealOnScroll() {
    gsap.utils.toArray('[data-anim]').forEach(function (el) {
      var isScale = el.getAttribute('data-anim') === 'scale';
      gsap.from(el, {
        y: 28, opacity: 0, scale: isScale ? 1.06 : 1,
        duration: 0.85, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 86%', once: true }
      });
    });

    gsap.utils.toArray('[data-anim-stagger]').forEach(function (cont) {
      gsap.from(cont.children, {
        y: 42, opacity: 0, scale: 0.96,
        duration: 0.7, ease: 'power2.out',
        stagger: { each: 0.08, from: 'start' },
        scrollTrigger: { trigger: cont, start: 'top 85%', once: true }
      });
      // Pop any icons living inside the group (services cards) for a playful beat.
      var icons = cont.querySelectorAll('svg');
      if (icons.length) {
        gsap.from(icons, {
          scale: 0.5, rotate: -8, opacity: 0, transformOrigin: '50% 50%',
          duration: 0.5, ease: 'back.out(2)', stagger: 0.08, delay: 0.15,
          scrollTrigger: { trigger: cont, start: 'top 85%', once: true }
        });
      }
    });
  }

  // --- Covers grid: 3D tilt toward cursor + lift ---------------------------
  function coversHover() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    gsap.utils.toArray('.cover-card').forEach(function (card) {
      gsap.set(card, { transformPerspective: 800, transformOrigin: 'center' });
      var rotX = gsap.quickTo(card, 'rotationX', { duration: 0.4, ease: 'power2.out' });
      var rotY = gsap.quickTo(card, 'rotationY', { duration: 0.4, ease: 'power2.out' });
      var moveY = gsap.quickTo(card, 'y', { duration: 0.4, ease: 'power2.out' });
      var scaleTo = gsap.quickTo(card, 'scale', { duration: 0.4, ease: 'power2.out' });

      on(card, 'pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        rotY(px * 12);
        rotX(-py * 12);
        moveY(-8);
        scaleTo(1.03);
        card.classList.add('is-hovered');
      });
      on(card, 'pointerleave', function () {
        rotX(0); rotY(0); moveY(0); scaleTo(1);
        card.classList.remove('is-hovered');
      });
    });
  }

  // --- Covers as an open BOOK: pinned, scrubbed 3D page-turn (≥1024px) ------
  // Two double-sided leaves + two static base pages tile all six covers into
  // three spreads. Each leaf turns rotationY 0 -> -180 around the spine; turned
  // pages stack onto the left. Only transform/opacity animate. The one subtle
  // bit is z-index: a leaf belongs to the RIGHT stack until it crosses ~90°,
  // then to the LEFT stack — we swap its z bucket at the crossover (a discrete
  // swap, not a tween) so nothing z-fights mid-turn.
  function buildBook() {
    var stage = document.querySelector('.book-stage');
    if (!stage) return function () {};
    var pin = stage.querySelector('.book-pin');
    var leaves = gsap.utils.toArray('.leaf', stage)
      .sort(function (a, b) { return (+a.dataset.leaf) - (+b.dataset.leaf); }); // turn order leaf1 -> leaf2
    var n = leaves.length;
    if (!pin || !n) return function () {};

    stage.hidden = false;
    root.classList.add('book-active');
    leaves.forEach(function (leaf) { gsap.set(leaf, { rotationY: 0 }); });

    // Re-order the stack from the turn progress. pre-fold: earlier leaves on top
    // of the right stack; post-fold: later-turned leaves on top of the left pile.
    function setZ(progress) {
      for (var i = 0; i < n; i++) {
        var local = gsap.utils.clamp(0, 1, progress * n - i);
        var z = local >= 0.52 ? (100 + i) : (200 - i); // pre bucket always above post bucket & base pages (z:1)
        var leaf = leaves[i];
        if (leaf._z !== z) { leaf.style.zIndex = z; leaf._z = z; }
      }
    }
    setZ(0);

    var tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: pin, start: 'top 4%', end: '+=' + (n * 100) + '%',
        pin: true, pinSpacing: true, scrub: MV.scrub, anticipatePin: 1,
        invalidateOnRefresh: true, id: 'coversBook',
        onUpdate: function (self) { setZ(self.progress); },
        onRefresh: function (self) { setZ(self.progress); }
      }
    });
    leaves.forEach(function (leaf, i) { tl.to(leaf, { rotationY: -180, duration: 1 }, i); });

    return function teardown() {
      if (tl.scrollTrigger) tl.scrollTrigger.kill();
      tl.kill();
      root.classList.remove('book-active');
      stage.hidden = true;
      leaves.forEach(function (leaf) { gsap.set(leaf, { clearProps: 'all' }); leaf.style.zIndex = ''; leaf._z = null; });
      ScrollTrigger.refresh();
    };
  }

  // --- Hero: subtle scroll-OUT parallax (load intro stays heroIntro) -------
  // No pin — pinning the top kills the first impression. As the hero leaves, it
  // drifts up and fades, the wordmark a touch faster (depth). Animates the
  // section + the wordmark CONTAINER only (never the split chars) — i18n-safe.
  function heroScrollOut() {
    var hero = document.querySelector('main > section');
    if (!hero) return;
    gsap.to(hero, {
      yPercent: -8, opacity: 0.4, ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: MV.scrub }
    });
    var wm = hero.querySelector('.wordmark');
    if (wm) gsap.to(wm, {
      yPercent: -26, ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: MV.scrub }
    });
  }

  // --- About: portrait clip-wipe + kinetic per-letter text reveal ----------
  // Portrait (decorative) "develops" bottom-up; the text column drifts a touch
  // faster (parallax). The headline + bio then "type themselves" as you scroll
  // — each letter enters from a different direction/spin/scale (varied, playful
  // typography). To stay i18n-safe we split into spans only AFTER translations
  // apply (whenI18nReady), and the returned teardown un-splits + kills the tween.
  var ARCHES = [                                  // per-letter entrance archetypes
    { yPercent: -140, rotation: -16 },            // drop from above, tilted
    { yPercent: 150, rotation: 12 },              // rise from below
    { yPercent: -80, rotation: 34, scale: 0.4 },  // tumble in small
    { scale: 0, rotation: -50 },                  // unfurl from nothing
    { xPercent: -110, rotation: -8 },             // slide from the left
    { xPercent: 120, rotation: 8 },               // slide from the right
    { yPercent: 70, scale: 0.5 }                  // pop up, half size
  ];
  function archFor(i) { return ARCHES[(i * 3 + 2) % ARCHES.length]; } // coprime → varied
  function archVal(prop, dflt) {
    return function (i) {
      var a = archFor(i), d = (dflt != null) ? dflt : 0;
      return (a[prop] != null) ? a[prop] : d;
    };
  }

  // Wrap each word in .kword (keeps line-wrapping at spaces) and each glyph in
  // .kchar; returns the char spans + the original text (to restore on teardown).
  function splitKinetic(el) {
    var text = el.textContent;
    el.textContent = '';
    var chars = [];
    text.split(/(\s+)/).forEach(function (token) {
      if (!token) return;
      if (/^\s+$/.test(token)) { el.appendChild(document.createTextNode(token)); return; }
      var word = document.createElement('span');
      word.className = 'kword';
      for (var i = 0; i < token.length; i++) {
        var c = document.createElement('span');
        c.className = 'kchar';
        c.textContent = token[i];
        word.appendChild(c);
        chars.push(c);
      }
      el.appendChild(word);
    });
    return { chars: chars, text: text };
  }

  function aboutScene() {
    var section = document.querySelector('#o-mne');
    if (!section) return function () {};
    var portrait = section.querySelector('.about-portrait');
    var textCol = section.querySelector('.grid > div:last-child');
    var lines = gsap.utils.toArray('.about-line', section);

    // Synchronous (matchMedia auto-reverts these).
    if (portrait) {
      gsap.fromTo(portrait,
        { clipPath: 'inset(100% 0 0 0)', scale: 1.06 },
        { clipPath: 'inset(0% 0 0 0)', scale: 1, ease: 'none',
          scrollTrigger: { trigger: section, start: 'top 80%', end: 'top 35%', scrub: MV.scrub } });
    }
    if (textCol) {
      gsap.fromTo(textCol, { yPercent: 5 }, { yPercent: -5, ease: 'none',
        scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: MV.scrub } });
    }

    // Hide the lines now (no flash) while we wait for i18n; build the split +
    // reveal once translations are in. This part is async, so we tear it down by
    // hand (matchMedia only auto-reverts what's created synchronously).
    gsap.set(lines, { autoAlpha: 0 });
    var killed = false, tl = null, splits = [];

    whenI18nReady().then(function () {
      if (killed || !lines.length) return;
      var perLine = lines.map(function (line) {
        var s = splitKinetic(line);
        splits.push({ el: line, text: s.text });
        return s.chars;
      });
      gsap.set(lines, { autoAlpha: 1 });          // parent visible; .from hides the glyphs

      tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        scrollTrigger: { trigger: section, start: 'top 80%', end: 'top 28%',
          scrub: MV.scrub, id: 'aboutText', invalidateOnRefresh: true }
      });
      perLine.forEach(function (chars, li) {        // heading writes on first, then the bio
        if (!chars.length) return;
        tl.from(chars, {
          opacity: 0,
          yPercent: archVal('yPercent'), xPercent: archVal('xPercent'),
          rotation: archVal('rotation'), scale: archVal('scale', 1),
          transformOrigin: '50% 50%', duration: 0.6,
          stagger: { each: li === 0 ? 0.03 : 0.012, from: 'start' }
        }, li === 0 ? 0 : '>-0.2');
      });
      ScrollTrigger.refresh();
    });

    return function teardown() {
      killed = true;
      if (tl) { if (tl.scrollTrigger) tl.scrollTrigger.kill(); tl.kill(); }
      splits.forEach(function (s) { s.el.textContent = s.text; });
      gsap.set(lines, { clearProps: 'all' });
    };
  }

  // --- "Co dělám" as pinned chapters: present big, then dock into an index ---
  // Same pin/scrub recipe as buildBook. Each skill is featured large; as you
  // scroll on, it shrinks toward the left and its compact entry lands in the
  // .services-overview index, which fills 01→02→03 (the current entry is bright,
  // past ones dim). Additive: .services-stage stays hidden until this runs; the
  // grid is the fallback. Returns a teardown that clears the DOM flags.
  function buildServices() {
    var stage = document.querySelector('.services-stage');
    if (!stage) return function () {};
    var pin = stage.querySelector('.services-pin');
    var scenes = gsap.utils.toArray('.service-scene', stage)
      .sort(function (a, b) { return (+a.dataset.scene) - (+b.dataset.scene); });
    var items = gsap.utils.toArray('.svc-item', stage)
      .sort(function (a, b) { return (+a.dataset.item) - (+b.dataset.item); });
    var n = scenes.length;
    if (!pin || !n) return function () {};

    stage.hidden = false;
    root.classList.add('services-active');
    gsap.set(scenes, { opacity: 0, yPercent: 8, scale: 1, x: 0 });
    gsap.set(scenes[0], { opacity: 1, yPercent: 0 });
    gsap.set(items, { opacity: 0, x: -12 });       // index entries arrive as their skill is featured
    gsap.set(items[0], { opacity: 1, x: 0 });

    var tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: pin, start: 'top 4%', end: '+=' + (n * 80) + '%',
        pin: true, pinSpacing: true, scrub: MV.scrub, anticipatePin: 1,
        invalidateOnRefresh: true, id: 'servicesStage'
      }
    });
    var fade = 0.5, hold = 0.7;
    scenes.forEach(function (scene, i) {
      if (i === 0) { tl.to(scene, { opacity: 1, duration: hold }); return; }   // hold first
      // Dock the outgoing skill: shrink hard toward the index on the left (origin
      // is its left edge) and fade — so it's spatially clear of the centred
      // incoming scene through the crossover, not a muddy same-spot dissolve.
      tl.to(scenes[i - 1], { opacity: 0, scale: 0.5, x: -150, duration: fade });
      tl.to(items[i - 1], { opacity: 0.45, duration: fade }, '<');             // demote its index entry
      tl.fromTo(scene, { opacity: 0, yPercent: 14, scale: 1, x: 0 },
        { opacity: 1, yPercent: 0, duration: fade }, '<0.15');                 // feature the next skill
      tl.fromTo(items[i], { opacity: 0, x: -12 },
        { opacity: 1, x: 0, duration: fade }, '<');                            // extend the index
      tl.to(scene, { opacity: 1, duration: hold });                            // hold on it
    });

    return function teardown() {
      if (tl.scrollTrigger) tl.scrollTrigger.kill();
      tl.kill();
      root.classList.remove('services-active');
      stage.hidden = true;
      gsap.set(scenes, { clearProps: 'all' });
      gsap.set(items, { clearProps: 'all' });
      ScrollTrigger.refresh();
    };
  }

  // --- Kinetic title marquee: seamless loop --------------------------------
  function buildOneMarquee(marquee) {
    var track = marquee.querySelector('.marquee-track');
    var group = track && track.querySelector('.marquee-group');
    if (!track || !group) return;
    var groupW = group.getBoundingClientRect().width;
    if (!groupW) return;
    var containerW = marquee.getBoundingClientRect().width;
    var copies = Math.ceil((containerW * 2) / groupW) + 1;
    for (var i = 0; i < copies; i++) {
      var clone = group.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
    }
    var dur = groupW / 70; // ~70px per second
    var dir = marquee.getAttribute('data-marquee-dir') === 'right' ? 1 : -1;
    var tween = (dir === -1)
      ? gsap.fromTo(track, { x: 0 }, { x: -groupW, duration: dur, ease: 'none', repeat: -1 })
      : gsap.fromTo(track, { x: -groupW }, { x: 0, duration: dur, ease: 'none', repeat: -1 });
    marqueeTweens.push(tween);
  }

  function buildMarquees() {
    var run = function () { gsap.utils.toArray('[data-marquee]').forEach(buildOneMarquee); };
    // Measure after webfonts settle so group widths (hence loop) are correct.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
    else run();
  }

  // --- Scroll-progress bar -------------------------------------------------
  function scrollProgress() {
    var bar = document.querySelector('.scroll-progress');
    if (!bar) return;
    gsap.to(bar, {
      scaleX: 1, ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: 0.3 }
    });
  }

  // --- Micro-interactions (full motion only; underline is CSS) -------------
  function microInteractions() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var cta = document.querySelector('.hero-cta');
    if (!cta) return;
    on(cta, 'mouseenter', function () {
      gsap.to(cta, { scale: 1.04, duration: 0.3, ease: 'power2.out' });
      var icon = cta.querySelector('svg, i');
      if (icon) gsap.to(icon, { y: 4, duration: 0.5, ease: 'sine.inOut', repeat: -1, yoyo: true });
    });
    on(cta, 'mouseleave', function () {
      gsap.to(cta, { scale: 1, duration: 0.3, ease: 'power2.out' });
      var icon = cta.querySelector('svg, i');
      if (icon) { gsap.killTweensOf(icon); gsap.to(icon, { y: 0, duration: 0.3, ease: 'power2.out' }); }
    });
  }

  function cleanup() {
    listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2]); });
    listeners = [];
    marqueeTweens.forEach(function (t) { t.kill(); });
    marqueeTweens = [];
    teardownLenis();
  }

  function init() {
    var mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', function () {
      // Hand control to GSAP: drop the CSS hidden-state gate, then build.
      // (gsap.from sets each element's start state synchronously, so no flash.)
      root.classList.add('motion-ready');
      setupLenis();
      headerSetup();
      heroIntro();
      revealOnScroll();
      coversHover();
      buildMarquees();
      scrollProgress();
      microInteractions();
      ScrollTrigger.refresh();
      // Pin/leaf measurements depend on layout settling once webfonts load.
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
      return cleanup;
    });

    // Heavy scroll-narrative pieces — wide screens + full motion only; grids/static
    // fallbacks carry mobile/reduced/no-JS. GSAP auto-reverts tweens/triggers created
    // here when the query stops matching (resize < 1024px or a runtime reduce toggle);
    // buildBook/buildServices also clear their own DOM flags via the returned teardown.
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', function () {
      var teardownBook = buildBook();
      var teardownServices = buildServices();
      heroScrollOut();
      var teardownAbout = aboutScene();
      ScrollTrigger.refresh();
      return function () { teardownAbout(); teardownServices(); teardownBook(); };
    });

    mm.add('(prefers-reduced-motion: reduce)', function () {
      // Reveal everything (CSS reduced-motion rule already forces visibility);
      // no Lenis, no marquee autoplay, no reveals.
      root.classList.add('motion-ready');
    });
  }

  if (document.readyState !== 'loading') init();
  else document.addEventListener('DOMContentLoaded', init);

  // Re-measure once webfonts (large Fraunces) finish, so triggers sit correctly.
  window.addEventListener('load', function () { if (window.ScrollTrigger) ScrollTrigger.refresh(); });
})();
