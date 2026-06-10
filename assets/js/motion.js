/* ---------------------------------------------------------------------------
   Motion layer — GSAP + ScrollTrigger + Lenis (all via CDN).

   Design notes:
   - Everything runs through gsap.matchMedia(): full motion under
     (prefers-reduced-motion: no-preference), instant/visible under (reduce).
   - i18n safety: i18n.js swaps el.textContent on [data-i18n] nodes for /en/.
     So we NEVER split i18n-managed text into per-char spans (that would be
     clobbered). Only the <h1>.wordmark is char-split — it is not translated.
     All other text animates as whole elements (a textContent swap is harmless
     to a transform/opacity tween on the element).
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
    if (lenis) { lenis.destroy(); lenis = null; }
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
      return cleanup;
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
