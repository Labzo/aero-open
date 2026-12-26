# AERO – használati útmutató (v0.1.0 fejlesztői béta)

Az AERO egy vasúti operátor menedzserjáték. Egy magánvasúti cég első évét vezeted egy vagy több vonalon: járműveket szerzel be, beállítod a menetrendet, a jegyárat és a karbantartást, a végén pedig éves beszámolót kapsz.

## 1. Új játék
1. **Cégnév**: legalább 2 karakter.
2. **Vonal** (10 vonal, a legördülő listából):
   - **1 · Budapest-Keleti – Hegyeshalom – Bécs** (254 km, villamosított, csak távolsági forgalom)
   - **5 · Székesfehérvár – Komárom** (82 km, szinte végig akkuról)
   - **47 · Dombóvár – Komló** (42 km, félig villamosított)
   - **71 · Budapest-Nyugati – Vácrátót – Vác** (47 km)
   - **75 · Vác – Diósjenő – Balassagyarmat** (70 km, nem villamosított)
   - **142 · Budapest-Nyugati – Lajosmizse – Kecskemét** (107 km, 31 megálló)
   - **TT · Szeged – Hódmezővásárhely (tram-train)** (32 km, a városi végeken 600 V)
   - **M5 · Békásmegyer – Soroksár – BILK** és **M5 · Békásmegyer – Soroksár – Millenium-telep**, TERVEZETT (a Főmterv-térkép alapján; a két ág közös törzsön fut, ezért elviszik egymás utasait; a km-ek a térképről mérve, becsült léptékkel)
   - **NSV · Budapest – Győr – Pozsony – Varsó, TERVEZETT nagysebességű vasút** (860 km; Győr helye és a határon túli adatok feltételezések, lásd FORRASOK.md)
   A vonal alatt látod, honnan származnak az adatai és mennyire pontosak.
3. **Szakasz**: ahol lehet, a teljes vonal helyett egy részét is vállalhatod (pl. 142: Budapest-Nyugati – Lajosmizse; NSV: Budapest – Pozsony).
4. **Forgalom típusa**:
   - **Helyi**: minden megállóban megáll, teljes közszolgáltatási díj.
   - **Távolsági**: csak a fő állomásokon áll meg, gyorsabb, drágább jegy (NSV-n még drágább), 80% közszolgáltatási díj.
   Ugyanazon a vonalon a helyi és a távolsági forgalmat is viheted (két külön sorban), de ekkor elvisznek egymástól némi utast (ugyanígy az M5 két ága a közös szakaszon). Ugyanazt a forgalomtípust egy szakaszon csak egyszer vállalhatod.
5. **Jármű** („Vízió” koncepciók):
   - **Chameleon**: 75 m, 160 km/h, 264 fő. A villamosvonalra (TT) nem fér be.
   - **Chamois**: 37 m, 100 km/h, 210 fő. Minden vonalon közlekedhet.
   - **Cheetah**: 200 m, 320 km/h, 500 fő, csak az NSV-n. Minden adata játékbeli feltételezés.
6. **+ Új vonal hozzáadása**: egy cégnél legfeljebb 4 vonal (forgalom) lehet. Minden sornak saját járműtípusa, flottája, töltője és telephelye van, a pénz közös.
7. **Járműtelephely** vonalanként:
   - **Bérelt** (a vonal mentén): 45 e€/hó, 2 javítóvágány, nincs beruházás.
   - **Saját**: 6 M€ beruházás, 18 e€/hó, 3 javítóvágány, gyorsabb nagyjavítás (10 nap a 15 helyett).
8. **Flotta**: a vásárlás az induló 60 M€-ból megy. A lízingnek havi díja van, és bármikor visszaadható.
9. **Töltőállomás** (1,4 M€): ha az akku nem bírja az oda-vissza utat, a végállomáson tölteni kell. Ez a fordulóidőt is hosszabbítja. Ha töltő nélkül nem járható, a játék magától bejelöli.
10. Az **Összegzés** mutatja, hány jármű kell forgalomba. Ha valami hiányzik, piros üzenet írja ki, mi az. Utána **▶ Indul az év**.

## 2. Havi döntések
- **Követési idő** (10, 15, 30, 60 vagy 120 perc; a nagyvárosi M5-höz a sűrű, a hosszú távolságiakhoz a ritka illik): a sűrűbb menetrend több utast hoz, de több jármű kell hozzá.
- **Jegyár**: a magasabb ár kevesebb utast hoz.
- **Karbantartás**: az alap olcsó, de több a hiba. A prémium drága, de ritkán romlik el a jármű.
- **±1 lízing** vonalanként: a flotta bővítése vagy csökkentése.
- **Reklámbevétel** (cégszinten, be- és kikapcsolható):
  - járművek: 900 €/jármű/hó, de kicsit rontja az utasélményt;
  - megállók: 120 €/megálló/hó;
  - ingyenes reklámújságok beengedése: 800 €/hó + utasonként 0,3 cent, kicsit rontja az utasélményt.
- **PR-kampány** (csak az adott hónapra): TV (150 e€, +8% ismertség), közösségi média (15 e€, +3%), belső reklám (5 e€, +1,5%), összetett (160 e€, +12%). Az ismertség növeli az utasszámot, és havonta a felére csökken (legfeljebb +20%).
- **Havi akció** (pl. Valentin-nap, húsvét, iskolakezdés): 5 e€ csatlakozási díj, abban a hónapban −20% jegyár, +10% utas és +2% ismertség.
- **▶ … lejátszása**: lefut a hónap, napi bontásban, meghibásodásokkal és a depó két javítóvágányával.

## 3. A hónap eredménye
- **Bevétel**: jegybevétel és közszolgáltatási díj vonatkm után. 90% alatti pontosságnál a díj csökken, és kötbér is jár.
- **Költség**: energia, pályahasználat, személyzet, karbantartás, javítás, lízing, depó és értékcsökkenés.
- **Események**: tél, hőség, pályafelújítás, fesztivál, rongálás.
- Ha túl kevés a jármű, menetek maradnak el, és a pontosság romlik.

## 4. Az év vége
A 12. hónap után éves beszámoló jön 1–5 csillaggal, tanulságokkal és havi táblával. Ha a pénz −10 M€ alá esik, a cég csődbe megy.

## Mentés
Az állás minden lépés után automatikusan mentődik ezen a gépen. Az **↺ Új játék** gomb megerősítés után törli az állást.

## Pénz
Minden összeg euróban, 2025-ös árszinten, forintos átszámítás nélkül. Az energia, a pályadíj és a munkaerő ára hivatalos forrásból származik, lásd [FORRASOK.md](FORRASOK.md). A többi szám becslés.

## A béta korlátai
- Egy vonal, egy depó, egy év.
- Csak magyar felület.
- A járműár, a lízing, a karbantartás, a közszolgáltatási díj és a kereslet becslés.
