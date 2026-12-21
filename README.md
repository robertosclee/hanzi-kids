# hanzi-kids

Simpele webapp voor kinderen (ca. 5 jaar): Chinese karakters (traditioneel, HK) leren schrijven in de juiste streekvolgorde en horen in het Kantonees of Mandarijn.

## Gebruiken

Open `index.html` via een webserver, of via GitHub Pages (Settings → Pages → branch `main`).
Lokaal testen: `npx serve .` of `python -m http.server`.

## Status

- [x] Stap 1: basispagina (raster met karakters, groot karakter, uitspreekknop, instelling Kantonees/Mandarijn)
- [x] Stap 2: 100 meest gebruikte karakters met Jyutping en Pinyin
- [ ] Stap 3: streekvolgorde-animatie en natekenen (Hanzi Writer)
- [ ] Stap 4: offline installeerbaar op Android-tablet

## Bronnen en licenties

- Streekvolgorde: [Hanzi Writer](https://hanziwriter.org) (MIT) met gegevens uit `hanzi-writer-data` (Arphic Public License, zie `data/strokes/ARPHICPL.TXT`). De gegevens voor de 100 karakters staan in `data/strokes/`, zodat de app offline werkt.
- Karakterlijst, Jyutping en Pinyin: `js/chars.js`.
