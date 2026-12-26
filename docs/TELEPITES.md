# AERO telepítése (fejlesztői béta, v0.3.2)

Nyílt forráskódú, GPL-3.0 licenc.

A telepítők a repó Releases oldalán vannak (az „AERO v0.3.2 (fejlesztői béta)” kiadás), vagy a GitHub Actions futás „Artifacts” részében. A béta nincs digitálisan aláírva, ezért a rendszer figyelmeztethet.

## Windows 10/11
1. Töltsd le: `AERO_0.3.2_x64-setup.exe` (vagy `AERO_0.3.2_x64_hu-HU.msi`).
2. SmartScreen-figyelmeztetésnél: **További információ → Futtatás mindenképp**.
3. Rendszergazdai jog nem kell. Indítás: Start menü → **AERO**.

## Android (telefon, tablet; arm64, Android 7 vagy újabb)
1. Töltsd le a telefonra: `AERO_0.3.2_android-arm64.apk`.
2. Nyisd meg. Ha a telefon rákérdez, engedélyezd a böngészőnek az **ismeretlen forrásból való telepítést**.
3. Play Protect-figyelmeztetésnél: **Telepítés mindenképp**.

## Ubuntu / Moisend Zygota (x86-64)
```
sudo apt install ./AERO_0.3.2_amd64.deb
```
vagy telepítés nélkül: `chmod +x AERO_0.3.2_amd64.AppImage && ./AERO_0.3.2_amd64.AppImage`

## Fedora
```
sudo dnf install ./AERO-0.3.2-1.x86_64.rpm
```

## Futtatás böngészőben, telepítés nélkül (fejlesztőknek)
```
npm ci
npm run dev
```
Utána nyisd meg: http://localhost:5178

Az AERO nem használ hálózatot. A játékállás a gépen marad.

