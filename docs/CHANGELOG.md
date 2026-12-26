# Változásnapló

## 0.3.2 – 2026-12-30

- Angol nyelv: a fejlécben „English / Magyar” váltó, a választás a gépen marad. Alapból a rendszer nyelve.
- Első nyílt forráskódú közzététel GPL-3.0 licenccel.

## 0.3.0 – 2026-12-25
- 10 vonal: új az 1, 5, 47, 71, 142 (saját, közelítő vonalprofilokkal), a tervezett M5 két déli ága (Főmterv-térkép) és a tervezett Budapest–Varsó nagysebességű vasút (forrásokkal, a hiányzó adatok feltételezésként jelölve).
- Új követési idők: 10 és 15 perc.
- A 75-ös vonal megállói a MÁV hirdetménye szerint javítva.
- Szakaszválasztás (honnan–hová) és forgalomtípus: helyi (minden megálló) vagy távolsági (fő állomások, gyorsabb, drágább jegy).
- Egy vonalon helyi és távolsági forgalom is vállalható; ilyenkor elvisznek egymástól némi utast. Legfeljebb 4 forgalom.
- Új „Vízió” járműkoncepció: Cheetah (320 km/h, csak az NSV-n).
- A menetidőt a szakaszsebességekből és a megállókból számolja a játék.
- Ha egy vonal töltő nélkül nem járható, a töltő automatikusan bejelölődik.
- A régi (0.2) mentés nem tölthető be, új játékot kell kezdeni.

## 0.2.0 – 2026-12-25
- Több vonal egy cégnél (vonalanként jármű, flotta, töltő, menetrend, jegyár).
- Járműtelephely vonalanként: bérelt (a vonal mentén) vagy saját.
- Reklámbevétel: járművek, megállók, ingyenes reklámújságok.
- PR-kampány: TV, közösségi média, belső reklám, összetett; ismertség, ami havonta csökken.
- Havi tematikus akciók (pl. Valentin-nap, húsvét) jegyár-kedvezménnyel.
- A régi (0.1) mentés nem tölthető be, új játékot kell kezdeni.

## 0.1.1 – 2026-12-24
- Árbázis: minden összeg euróban, 2025-ös árszinten (Labzo döntése). Forrásolt egységárak: energia 0,187 €/kWh, pályadíj 5,86 €/vonatkm, munkaerő 15,2 €/óra (docs/FORRASOK.md).
- Android APK (arm64) build.
- A közszolgáltatási díj ehhez igazítva (75: 14 €/vonatkm, TT: 11 €/vonatkm).

## 0.1.0 fejlesztői béta – 2026-12-24
- Első béta: két vonal (75 Vác–Balassagyarmat, TT Szeged–Hódmezővásárhely), két „Vízió” jármű (Chameleon, Chamois), egy depó, 12 havi forduló.
- Napi léptékű szimuláció: forgalmi igény, akkus hatótáv és töltés, meghibásodások, javítóvágányok, pontosság, kereslet.
- Havi eredménykimutatás, éves beszámoló csillagokkal, automatikus mentés a gépen.
- Tauri 2 telepítők: Windows (exe, msi), Linux (deb, AppImage, rpm).
