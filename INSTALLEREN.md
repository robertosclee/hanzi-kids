# Installeren op een Android-tablet

## 1. App online zetten (eenmalig, op de computer)

1. Zet de repository op **public**: GitHub → Settings → General → helemaal onderaan *Change visibility*.
2. Zet GitHub Pages aan: Settings → Pages → *Deploy from a branch* → `main` en `/ (root)` → Save.
3. Na een minuut staat de app op `https://robertosclee.github.io/hanzi-kids/`.

## 2. App op de tablet zetten

1. Open het adres hierboven in **Chrome** op de tablet (met internet).
2. Tik rechtsboven op **⋮** en kies **App installeren** of **Toevoegen aan startscherm**.
3. Er staat nu een icoon **漢字 Kids** op het startscherm. Open de app één keer met internet, daarna werkt hij ook zonder.

## 3. Kantonese (en Mandarijn) stem offline installeren

De app gebruikt de spraakstem van de tablet zelf. Die moet je eenmalig downloaden:

1. Installeer of update **Spraakservices van Google** (Speech Services by Google) in de Play Store.
2. Ga naar **Instellingen → Systeem → Talen en invoer → Tekst-naar-spraak-uitvoer**.
   (Op Samsung: Instellingen → Algemeen beheer → Taal → Tekst-naar-spraak.)
3. Kies als voorkeursengine **Spraakservices van Google** en tik op het tandwiel ⚙️.
4. Tik op **Spraakgegevens installeren** en download:
   - **Chinees (Hongkong)** / 粵語 voor Kantonees
   - **Chinees (China)** / 普通话 voor Mandarijn (als je die knop wilt gebruiken)
5. Test met de 🔊-knop in de app, met wifi uit.

De namen van menu's verschillen een beetje per merk tablet.

## Alle 5000 karakters offline

De onderwerpen werken direct offline. Een niveau wordt bewaard zodra je het één keer met internet opent. Wil je alles in één keer: ⚙️ → **Alles offline opslaan** (ongeveer 20 MB, met wifi).

## Uitspraak kiezen

Tik in de app op ⚙️ en kies Kantonees of Mandarijn. Dat bepaalt de stem en of Jyutping of Pinyin wordt getoond.

## Nieuwe versie

Na een wijziging in de code: verhoog `VERSION` in `sw.js`. De tablet haalt de nieuwe versie op als de app met internet wordt geopend (soms pas bij de tweede keer openen).
