# Produktové požadavky — portfolio Kateřiny Urbanové

## 1. Přehled
- **Kdo:** Kateřina Urbanová — knižní grafička a typografka, autorka knižních obálek
  (~75 obálek pro česká nakladatelství, mj. Albatros Media / Motto).
- **Profil (zdroj):** <https://www.databazeknih.cz/autori-obalek/katerina-urbanova-46494>
- **Účel webu:** jednoduché, výrazné portfolio — ukázat výběr obálek, krátké
  představení a kontakt. Web má působit kreativně a typograficky, ne korporátně.
- **Cílová skupina:** nakladatelství, redaktoři, autoři a kdokoli, kdo hledá grafika
  pro knižní obálku.
- _TODO: ověřit přesnou roli Kateřiny u jednotlivých titulů (autorka obálky vs. celé
  grafické úpravy)._

## 2. Technologie a hosting
- HTML5, **Tailwind CSS přes CDN** (Play CDN) — žádný build krok.
- Pouze CDN knihovny: Tailwind, **i18next** (lokalizace), **Lucide** (ikony),
  Google Fonts.
- Hosting: **GitHub Pages**, nasazení přes **GitHub Actions**
  (`.github/workflows/deploy.yml`).
- Žádné build nástroje, bundlery ani npm. Žádný backend.

## 3. Struktura webu
- `cs/index.html` — **zdroj pravdy**, čeština přímo v markupu.
- `en/` — **generuje se při nasazení** (kopie `cs/index.html`); není v repozitáři.
- `index.html` (kořen) — přesměrování na `cs/`.
- `assets/` — sdílené CSS, JS, i18n překlady a obrázky.
- `docs/` — tato dokumentace.

## 4. Sekce stránky (single-page)
1. **Hlavička + navigace** — jméno, kotvy, přepínač jazyka CZ/EN.
2. **Hero** — výrazná typografie, jméno, podtitul, CTA na obálky.
3. **Obálky** (těžiště) — mřížka vybraných obálek (název + autor + rok), odkaz na
   kompletní profil na Databázi knih.
4. **O mně** — portrét + krátký medailonek.
5. **Co dělám** — návrh obálek, typografie & sazba, editorial & print.
6. **Kontakt** — e-mail + sociální sítě.
7. **Patička**.

## 5. Lokalizace
- Jeden zdrojový HTML soubor (`cs/index.html`) s českým textem v markupu.
- Anglický text se načítá za běhu pomocí **i18next** z `assets/i18n/en.json`.
- Jazyk se určuje podle cesty URL (`/en/`), ne podle build flagu.
- Při změně **struktury** se edituje `cs/index.html`. Při změně **textu** se upraví
  čeština v markupu a angličtina v `en.json`. Každý překládaný prvek má atribut
  `data-i18n` (nebo `data-i18n-attr` pro atributy, formát `atribut:klíč`).
- Názvy knih a jména autorů se nepřekládají.

## 6. Vizuální směr
- Směr: **bold & artistic**, typografie jako hrdina (detaily viz `DESIGN.md`).
- Mobile-first, responzivní.
- Dark mode je připraven (CSS proměnné + `darkMode:'class'`), ale zatím není zapnutý.

## 7. Mimo rozsah (zatím)
- Žádný CMS, e-shop, blog, přihlašování ani katalog produktů.
- Žádné reálné náhledy obálek (jsou to díla nakladatelství — viz `ASSETS.md`).

## 8. Roadmap (další kroky)
- CSS animace a progresivní odkrývání obsahu — **hotovo** (viz `DESIGN.md` §6).
- Doladění vizuálního jazyka (paleta, písma).
- Reálný obsah: bio, kontakt, náhledy obálek (s ověřenými právy k užití).
- Zapnutí dark mode.
