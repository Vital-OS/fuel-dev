# Fuel Centre als Android-App (TWA, ohne Play Store)

Muster wie fitness-dev `twa/` (Doku dort: `docs/TWA-APK.md`). Die App `https://vos-fuel.web.app`
als Trusted Web Activity (Bubblewrap): Die App lädt die Live-Seite, Inhalte aktualisieren sich
mit jedem Web-Deploy, nur die Hülle braucht eine neue APK.

## Bestandteile
- `twa-manifest.json` — Bubblewrap-Konfiguration (Package `app.vitalos.fuel`, Host `vos-fuel.web.app`).
- `public/.well-known/assetlinks.json` — Digital Asset Links mit dem SHA-256 des Signaturschlüssels
  (landet via Vite-publicDir im Build-Output und damit auf dem Hosting). Ohne sie zeigt die App eine Browser-Leiste.
- Signaturschlüssel: `~/.android/fuel-twa.jks` (Alias `fuel-twa`), Passwort in `~/.env/fuel-twa.env`
  (Variablen `FUEL_TWA_KEYSTORE` / `FUEL_TWA_ALIAS` / `FUEL_TWA_PASSWORD`). **Nie ins Repo.**
  `twa/android.keystore` ist nur ein ignorierter Symlink darauf. Schlüssel verloren = App nicht mehr
  aktualisierbar (Fingerabdruck in `assetlinks.json` passt nicht mehr).

## Bauen und Versenden
Zentrales TWA-Werkzeug für alle Apps liegt im Meta-Repo: `~/vitalos/scripts/twa-apk.sh`
(Doku im Script-Kopf). Es liest Name, Version, Package und Alias aus `twa/twa-manifest.json`
und den Keystore aus `~/.env/fuel-twa.env` (`FUEL_TWA_*`).
```bash
cd ~/vitalos
pnpm run twa:build fuel            # APK bauen; Signatur wird gegen assetlinks.json geprüft
pnpm run twa:send fuel Matthias    # APK per wacli (WhatsApp) senden — Nummer oder Kontaktname
scripts/twa-apk.sh install fuel    # per adb auf Gerät/Emulator installieren
```
Aus `~/dev/fuel-dev` heraus geht das App-Argument auch weg (App wird aus dem Pfad erkannt):
`~/vitalos/scripts/twa-apk.sh send Matthias`.
`twa:send`-Flags: `--dry-run`, `--message "…"`, `--no-text`, `--caption "…"`, `--apk <pfad>`,
`--pick N`, `--account <name>`; Versanddauer-Lock via `TWA_WACLI_LOCK_WAIT` (Default 60s).

Manuell (Fallback, vollständig: `docs/TWA-APK.md`):
```bash
set -a; . ~/.env/fuel-twa.env; set +a
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk ANDROID_HOME=/home/alpha/Android/Sdk
cd twa && ln -sf ~/.android/fuel-twa.jks android.keystore
npx @bubblewrap/cli update --skipVersionUpgrade
./gradlew --no-daemon assembleRelease
BT=$ANDROID_HOME/build-tools/36.0.0
$BT/zipalign -f -p 4 app/build/outputs/apk/release/app-release-unsigned.apk app-release-aligned.apk
$BT/apksigner sign --ks "$FUEL_TWA_KEYSTORE" --ks-key-alias "$FUEL_TWA_ALIAS" \
  --ks-pass env:FUEL_TWA_PASSWORD --key-pass env:FUEL_TWA_PASSWORD \
  --out app-release-signed.apk app-release-aligned.apk && rm app-release-aligned.apk
$BT/apksigner verify --print-certs app-release-signed.apk   # SHA-256 = assetlinks.json
```

Version erhöhen: `appVersionCode` und `appVersion` in `twa-manifest.json` bei jeder neuen APK.
Installieren: `adb install twa/app-release-signed.apk` oder Datei aufs Handy (unbekannte Quellen erlauben).
