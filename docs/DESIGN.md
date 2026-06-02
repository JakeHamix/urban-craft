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

## 6. Pohyb / animace (placeholder)
- Plánované CSS animace a progresivní odkrývání obsahu — samostatný follow-up úkol.
- Vždy respektovat `prefers-reduced-motion`.

## 7. Responzivita
- Mobile-first. Hlavní zlomy ~768 px (tablet) a ~1024 px (desktop).
- Kontrola na ~375 / 768 / 1024 px.

## 8. Zakázané postupy
- Žádné generické fotobanky, přemíra gradientů, samoúčelné animace.
- Nezavádět nové vizuální vzory bez aktualizace tohoto dokumentu.
