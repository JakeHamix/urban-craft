# Design — vizuální identita

## 1. Celkový dojem
Bold, výrazný, typograficky vedený. Web má působit jako práce grafičky — sebevědomá
typografie, velký kontrast, klid kolem textu. Žádná zbytečná dekorace.

**Směr (zkoumáme): vyprávění řízené scrollem.** Uživatel scrolluje a obsah se postupně
odkrývá / proměňuje — princip „scroll = odkrývání". První realizace je „velká kniha"
v sekci Obálky, kde se obálky obracejí jako stránky (viz §6). Tento jazyk zvažujeme jako
vodicí princip i pro další sekce. Vždy ale s ohledem na přístupnost: plná funkčnost i bez
pohybu (`prefers-reduced-motion`), na mobilu a bez JS (fail-open).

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
- Sekce „Obálky" má dvě podoby:
  - **Mřížka** (2 sloupce na mobilu, 3 na desktopu), karty v poměru 2:3 jako knižní obálka —
    výchozí a záložní podoba (mobil, `prefers-reduced-motion`, bez JS).
  - **Velká kniha** — otevřený dvojstránkový rozklad na šířce ≥ 1024 px se zapnutým pohybem:
    obálky jsou stránky, které se při scrollu obracejí (3D) a vrší se na levou stranu. Viz §6.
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
    poté tagline a CTA. Při odscrollování se hero jemně posune vzhůru a ztlumí (parallax,
    **bez pinu**) — jméno o něco rychleji (`heroScrollOut()`, ≥ 1024 px).
  - *Progresivní odkrývání* — každá sekce se při scrollu objeví (fade + posun), mřížky
    (obálky, „Co dělám") se odkrývají postupně (stagger).
  - *Obálky (mřížka)* na hoveru reagují náklonem ke kurzoru (3D tilt), nadzvednutím a hlubším
    stínem.
  - *Obálky jako kniha* (≥ 1024 px, jen při zapnutém pohybu): sekce se „připne" (pin) a podle
    scrollu se přetáčejí stránky — každý list rotuje `rotationY` 0 → −180° kolem hřbetu
    (`transform-origin` na hřbetu), obrácené stránky se vrší vlevo. Dvě oboustranné stránky +
    dvě pevné krajní strany poskládají všech šest obálek do tří dvojstran; obsah rubu je
    předotočený o 180° (`backface-visibility: hidden`), aby se četl správně. Pořadí překrytí
    (z-index) se přepíná v bodě ~90° (hřbetový přechod), aby se stránky nepřekrývaly špatně.
    Animují se jen `transform`/`opacity`. Implementace: `coversBook()` v `motion.js`.
    *(Pokud by byl rozklad na cílových zařízeních příliš křehký, je v záloze jednodušší
    „listovací" varianta — jedna obálka přes celou stránku, list se odklopí a zmizí.)*
  - *O mně* (≥ 1024 px, jen při pohybu): portrét se při scrollu „vyvolá" zdola nahoru
    (scrubbovaný `clip-path`), portrét a text se jemně míjejí (parallax). **Bez pinu** —
    klidný předěl mezi dvěma připnutými sekcemi. Nadpis a medailonek se při scrollu „píší"
    písmeno po písmenu — každý glyf přilétá jinak (shora, zdola, ze stran, s rotací nebo
    z nuly) → typografická hravost. Kvůli i18n se text dělí na znaky teprve **po** aplikaci
    překladů (čeká na `window.i18nReady`); teardown text zase složí zpět. Funkce `aboutScene()`.
  - *„Co dělám" jako rostoucí rejstřík* (≥ 1024 px, jen při pohybu): sekce se **připne** a každá
    dovednost se ukáže velká; jak scrollujeme dál, **zmenší se a „zaparkuje" do rejstříku** vlevo
    (svislý seznam 01/02/03), který se postupně plní — aktuální položka svítí, odbavené tlumí.
    Místo prostého nahrazení tak zůstává přehled zobrazených dovedností stále vidět a rozrůstá se
    (jen `transform` + `opacity`, žádné 3D). Mřížka karet zůstává jako záloha (mobil / `reduce` /
    bez JS). Funkce `buildServices()`, přepíná `html.services-active`.
  - *Tempo:* na stránce jsou jen **dva piny** (kniha, pak „Co dělám"), daleko od sebe, mezi nimi
    klidné nepřipnuté odkrývání (O mně), na konci uvolnění (Kontakt). Sdílený `scrub` (0,6) a
    Lenis drží plynulost, aby přechody nepůsobily jako „scroll-jacking".
  - *Kinetický pruh* s názvy knih (marquee) — dvě řady, opačné směry; názvy se nepřekládají.
  - *Mikrointerakce* — podtržení odkazů (`.link-underline`, čistě CSS), magnetické CTA,
    tenký ukazatel scrollu v akcentové barvě.
- **`prefers-reduced-motion`:** řízeno přes `gsap.matchMedia()`. Při „reduce" je vše ihned
  viditelné, žádný marquee, žádný Lenis, nativní scroll, žádné připnuté sekce (kniha ani
  „Co dělám" — zůstávají mřížky, portrét je statický). Těžké efekty (obě připnuté sekce +
  scrubbované odkrývání hero/O mně) žijí ve větvi `(min-width: 1024px) and
  (prefers-reduced-motion: no-preference)`, takže změna šířky nebo přepnutí „reduce" za běhu
  je plynule rozebere a vrátí mřížky/statický stav.
- **Výkon:** animují se jen `opacity` a `transform`.
- **Bezpečnost vůči i18n:** i18next přepisuje `textContent` u `[data-i18n]` na `/en/`. Texty
  řízené i18n proto dělíme na znaky teprve **po** aplikaci překladů — `i18n.js` vystaví příslib
  `window.i18nReady` a `aboutScene()` rozdělí medailonek až po jeho splnění (na `/en/` se tak
  rozdělí už přeložený text). Při teardownu se text složí zpět (`textContent`). Jméno v
  `<h1>.wordmark` se dělí bez čekání (nepřekládá se).
- **Fail-safe:** počáteční skryté stavy jsou v `assets/css/styles.css` podmíněné třídou
  `html.js:not(.motion-ready)`. Když JS selže nebo chybí, web zůstane plně viditelný.

## 7. Responzivita
- Mobile-first. Hlavní zlomy ~768 px (tablet) a ~1024 px (desktop).
- Sekce „Obálky" se přepíná na knihu od 1024 px; pod tím zůstává mřížka (§4, §6).
- Kontrola na ~375 / 768 / 1024 px.

## 8. Zakázané postupy
- Žádné generické fotobanky, přemíra gradientů, samoúčelné animace.
- Nezavádět nové vizuální vzory bez aktualizace tohoto dokumentu.
