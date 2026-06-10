# Agent Guidelines — Kateřina Urbanová portfolio

## Context
You are working on a static portfolio website for **Kateřina Urbanová**, a Czech
book-cover designer & typographer (~75 book covers for Czech publishers). Always read
the relevant docs before making changes.

## Documentation

| Document | Purpose |
|----------|---------|
| [`docs/PRD.md`](docs/PRD.md) | Product requirements — who she is, site structure, content, localisation (in Czech) |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Visual identity — colours, typography, layout, dark-mode plan (in Czech) |
| [`docs/ASSETS.md`](docs/ASSETS.md) | Asset inventory + to-do list (in Czech) |

## Rules
1. **Read before you write.** Check `docs/PRD.md` and `docs/DESIGN.md` before
   implementing or modifying anything.
2. **No build tooling.** HTML + Tailwind CSS (Play CDN). CDN-only libraries are allowed
   (Tailwind, i18next, Lucide, Google Fonts). No bundlers, no npm, no backend.
3. **Follow the design system.** Use the colours (CSS variables in
   `assets/css/styles.css`), typography, and layout defined in `docs/DESIGN.md`. Do not
   introduce new visual patterns without updating the design doc.
4. **Bilingual — Czech default, English at runtime.** Czech is authored directly in the
   markup of `cs/index.html`; English loads at runtime via i18next from
   `assets/i18n/en.json`. Only `cs/index.html` exists in the repo — `en/index.html` is
   generated at deploy time (`.github/workflows/deploy.yml`). When changing **structure**,
   edit `cs/index.html`. When changing **text**, update the Czech in the markup AND the
   English in `en.json`. Tag translatable nodes with `data-i18n="key"` (or
   `data-i18n-attr="attr:key"` for attributes). Do **not** translate book titles or
   author names.
5. **Keep content docs in Czech.** `docs/PRD.md`, `docs/DESIGN.md`, and `docs/ASSETS.md`
   are written in Czech (the author is a Czech speaker) — keep them in Czech when
   updating. These agent docs (`AGENTS.md`, `CLAUDE.md`) stay in English.
6. **Shared assets only.** CSS, JS, images, and i18n strings live in `/assets/`. Don't
   duplicate per language.
7. **Mobile-first.** Write mobile-first, then add breakpoints for larger screens.
8. **Dark mode is wired, not shipped.** Colours are CSS variables and Tailwind uses
   `darkMode: 'class'`. Don't add a toggle or a second palette unless asked — but keep
   any new colours as variables so the site stays swap-ready.
9. **Test visually.** After changes, verify at mobile (~375px), tablet (~768px), and
   desktop (~1024px+). To preview English locally, copy `cs/index.html` to
   `en/index.html` and open `/en/`.
10. **Motion.** Animations live in `assets/js/motion.js` (GSAP + ScrollTrigger + Lenis,
    all via CDN). Everything is gated through `gsap.matchMedia()` and must stay usable with
    `prefers-reduced-motion: reduce`. **Never char/word-split a `data-i18n` node** — i18next
    swaps its `textContent` on `/en/` and would wipe the spans; animate whole-line elements
    instead. Char-splitting is only safe on the non-i18n `<h1>.wordmark`. Initial-hidden
    states in `styles.css` are gated by `html.js:not(.motion-ready)` so the site stays fully
    visible if JS fails. See `docs/DESIGN.md` §6.

## Out of scope (planned follow-ups)
The final design language (palette/fonts), real bio / contact / cover images, and the actual
dark-mode toggle. _(Animations & progressive disclosure: shipped — see `docs/DESIGN.md` §6.)_
