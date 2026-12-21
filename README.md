# hanzi-kids

Simpele webapp voor kinderen (ca. 5 jaar): Chinese karakters (traditioneel, HK) leren schrijven in de juiste streekvolgorde en horen in het Kantonees of Mandarijn.

## Gebruiken

Zie [INSTALLEREN.md](INSTALLEREN.md) voor GitHub Pages, de tablet en de Kantonese stem.
Lokaal testen: `npx serve .` of `python -m http.server`.

## Wat zit erin

- **Home:** "Vandaag" (3 karakters per dag), 8 onderwerpen met plaatjes, en alle 5000 karakters in 50 niveaus van 100 (meest gebruikte eerst).
- **Karakter:** animatie van de streekvolgorde, uitspraak (Kantonees of Mandarijn), zelf natekenen met een kwast naar keuze (ook regenboog), ster bij goed schrijven.
- **Spelletjes per onderwerp:** Luister & zoek, Plaatje zoeken, Dictee (10 vragen meerkeuze met score).
- **Beloningen:** sterren, trofee als een onderwerp af is, confetti, geluidjes en panda Bao die aanmoedigt.
- **Offline:** onderwerpen altijd; andere karakters zodra ze één keer bekeken zijn, of alles via ⚙️ → "Alles offline opslaan".

## Bronnen en licenties

- Streekvolgorde: [Hanzi Writer](https://hanziwriter.org) (MIT) met gegevens uit `hanzi-writer-data` (Arphic Public License, zie `data/strokes/ARPHICPL.TXT`). De gegevens voor de 100 karakters staan in `data/strokes/`, zodat de app offline werkt.
- Onderwerpen met Nederlandse betekenis en emoji: `js/chars.js`.
- 5000 karakters: `js/data-all.js`. Frequentie uit SUBTLEX-CH (omgezet naar HK-traditioneel met OpenCC), Jyutping, Pinyin en Engelse betekenis uit de Unicode Unihan-database.
