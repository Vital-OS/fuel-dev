# Fuel Centre als TWA-APK — Voraussetzungen und Referenz

Muster identisch zu fitness-dev (`~/dev/fitness-dev/docs/TWA-APK.md`); diese Datei hält die
fuel-spezifischen Werte fest.

## Voraussetzungen
- **JDK 17** (`/usr/lib/jvm/java-17-openjdk`). JDK 27 ist für Gradle zu neu.
- **Android-SDK** `~/Android/Sdk` (build-tools 36.0.0, platforms android-36/37). Beim Bauen
  `ANDROID_HOME=/home/alpha/Android/Sdk` setzen (Shell-Default zeigt auf `/opt/android-sdk`).
- `~/.bubblewrap/config.json`: `{"jdkPath":"/usr/lib/jvm/java-17-openjdk","androidSdkPath":"/home/alpha/Android/Sdk"}`.
- Keystore `~/.android/fuel-twa.jks` (Alias `fuel-twa`), Env `~/.env/fuel-twa.env`.
- `https://vos-fuel.web.app/.well-known/assetlinks.json` live mit dem SHA-256 der APK-Signatur
  (Package `app.vitalos.fuel`). Die Datei liegt im Repo unter `public/.well-known/assetlinks.json`
  und wandert über Vite-publicDir in jeden Build.
- `minSdkVersion` **24** (androidbrowserhelper 2.7.4 verlangt mindestens 24).

## Bauen
`pnpm run twa:build` (`scripts/twa-apk.sh build`) macht den kompletten Durchlauf: bubblewrap
update → Gradle → zipalign → apksigner; am Ende prüft es den Signatur-Fingerabdruck und das
Package gegen `assetlinks.json` und schlägt fehl, wenn sie nicht passen.
`bubblewrap build` selbst scheitert an der SDK-Prüfung (cmdline-tools fehlen) — wie bei fitness:
Projekt per `bubblewrap update` erzeugen, dann Gradle + SDK-Werkzeuge (Komplett-Rezept in
`twa/README.md`). `./gradlew bundleRelease` würde ein Play-Store-AAB bauen — nicht benötigt.
Das Script ist universell (liest alles aus `twa/twa-manifest.json` + `~/.env/fuel-twa.env`)
und funktioniert unverändert in anderen App-Repos mit gleichem `twa/`-Aufbau.

## Versand an Klienten
`pnpm run twa:send <Nummer|Kontaktname>` versendet die APK per wacli (WhatsApp): kurzer Text mit
Install-Hinweis, dann die Datei als Dokument (`Fuel-Centre-v<version>.apk`). Flags:
`--dry-run`, `--message "…"`, `--no-text`, `--caption "…"`, `--apk <pfad>`, `--pick N`,
`--account <name>`; Details in `twa/README.md`.

## Updates und Versionen
- Web-Änderungen kommen ohne neue APK an (Web-Deploy genügt — die App lädt die Live-Seite).
- Neue APK nur bei Hülle-Änderungen (Name, Icon, Farben, Package, Berechtigungen): dann
  `appVersionCode` erhöhen und neu bauen. Updates laufen von Hand drüber, gleiche Signatur ist Pflicht.
- Fingerabdruck und Package in `assetlinks.json` müssen zur APK passen, sonst zeigt die App
  eine Browser-Leiste statt Vollbild.
