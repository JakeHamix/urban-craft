# Design — vizuální identita

## 1. Celkový dojem
Bold, výrazný, typograficky vedený. Web má působit jako práce grafičky — sebevědomá
typografie, velký kontrast, klid kolem textu. Žádná zbytečná dekorace.

## 2. Barevná paleta
Definováno jako CSS proměnné v `assets/css/styles.css` (RGB kanály kvůli průhlednosti
v Tailwindu). **Hodnoty jsou výchozí a budeme je ladit.**

| Proměnná   | Hex       | Použití                     |
|------------|-----------|-----------------------------|
| `--bg`     | `#f4f1ea` | teplé papírové pozadí       |
| `--ink`    | `#14110f` | text, tmavé plochy          |
| `--accent` | `#d4452b` | akcent (vermilion)          |
| `--muted`  | `#6b645c` | sekundární text             |

## 3. Typografie
- **Display:** Fraunces (Google Fonts) — nadpisy, jméno, názvy.
- **Text:** Inter — běžný text, navigace.
- Výrazný kontrast velikostí (velký hero přes `clamp()`), těsné prokládání u nadpisů.
- Jde o **výchozí bod** — písma se mohou změnit.

## 4. Layout a struktura
- Fixní (sticky) hlavička, max. šířka obsahu ~1152 px, velké vertikální mezery mezi
  sekcemi.
- Sekce „Obálky" jako mřížka (2 sloupce na mobilu, 3 na desktopu), karty v poměru 2:3
  jako knižní obálka.
- Mobilní navigace zatím bez hamburger menu (kotvy skryté na malých displejích) —
  případně doplníme.

## 5. Dark mode (plánováno)
- Mechanismus: třída `html.dark` (Tailwind `darkMode:'class'`); přepnutí přepíše CSS
  proměnné (viz zakomentovaný blok v `styles.css`).
- Persistování přes `localStorage`, respekt k `prefers-color-scheme`.
- **Zatím neimplementováno** — neexistuje přepínač ani druhá paleta.

## 6. Pohyb / animace
Web je rozpohybovaný — „bold, ale s klidem". Implementace v `assets/js/motion.js`.

- **Knihovny (vše přes CDN, bez build kroku):** GSAP 3 + ScrollTrigger (vstupy a scroll),
  Lenis (plynulý scroll).
- **Princip:**
  - *Hero* má vstupní animaci při načtení: odkrytí nadpisku, jméno v `<h1>` se skládá po
    písmenech (maska) s jemnou animací váhy variabilního písma Fraunces (`wght` 360→900),
    poté tagline a CTA.
  - *Progresivní odkrývání* — každá sekce se při scrollu objeví (fade + posun), mřížky
    (obálky, „Co dělám") se odkrývají postupně (stagger).
  - *Obálky* na hoveru reagují náklonem ke kurzoru (3D tilt), nadzvednutím a hlubším stínem.
  - *Kinetický pruh* s názvy knih (marquee) — dvě řady, opačné směry; názvy se nepřekládají.
  - *Mikrointerakce* — podtržení odkazů (`.link-underline`, čistě CSS), magnetické CTA,
    tenký ukazatel scrollu v akcentové barvě.
- **`prefers-reduced-motion`:** řízeno přes `gsap.matchMedia()`. Při „reduce" je vše ihned
  viditelné, žádný marquee, žádný Lenis, nativní scroll.
- **Výkon:** animují se jen `opacity` a `transform`.
- **Bezpečnost vůči i18n:** texty řízené i18next (`[data-i18n]`) se NIKDY nedělí na znaky/slova
  (přepsalo by je `textContent` při přepnutí na `/en/`) — animují se jako celé prvky. Dělení na
  znaky jen u jména v `<h1>.wordmark`, které se nepřekládá.
- **Fail-safe:** počáteční skryté stavy jsou v `assets/css/styles.css` podmíněné třídou
  `html.js:not(.motion-ready)`. Když JS selže nebo chybí, web zůstane plně viditelný.

## 7. Responzivita
- Mobile-first. Hlavní zlomy ~768 px (tablet) a ~1024 px (desktop).
- Kontrola na ~375 / 768 / 1024 px.

## 8. Zakázané postupy
- Žádné generické fotobanky, přemíra gradientů, samoúčelné animace.
- Nezavádět nové vizuální vzory bez aktualizace tohoto dokumentu.
