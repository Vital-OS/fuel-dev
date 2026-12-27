# Android-App „Fuel“ (Capacitor)

Stand 2026-12-27. Aus dem Code geprüft, nicht TWA (die TWA-Variante `app.vitalos.fuel` unter `twa/` ist ein anderes Paket).

## Was es ist
- **Capacitor 8** mit eingebetteter Web-App (`capacitor.config.json`: `webDir: dist`, kein `server.url`). Native Plugins: nur `@capacitor/app`.
- `applicationId` / Namespace: `at.vitalos.fuel` — **nicht ändern**, sonst brechen Updates.
- Launcher-Name: **Fuel** (`android/app/src/main/res/values/strings.xml`), Debug-Builds **Fuel (Debug)**
  (`android/app/src/debug/res/values/strings.xml`). Die PWA heißt „Fuel Centre“ (Kurzname „Fuel“).
- Icon: Flamme im Ring aus der PWA (`public/icons/icon-512.svg`), adaptives Icon auf dunklem Grund `#080B12`.
- **Web-Build für Android = Cloud-Modus** (`pnpm run build:native`: `VITE_APP_MODE=client`, Firestore, gleiche Quelle wie `build:cloud`, Ausgabe nach `dist/`).
  Der frühere `build:native` (= `build:local`, Coach-Modus) rief relative `/api/...`-Pfade auf, die im Capacitor-WebView (`https://localhost`) ins Leere gehen.

## Bekannte Grenzen (nicht geraten, dokumentiert)
- **Google-Login im WebView:** Google sperrt OAuth in eingebetteten WebViews (siehe `src/client/lib/authFlow.js`, `disallowed_useragent`).
  Anmeldung per Popup/Redirect funktioniert in der APK voraussichtlich nicht; dafür bräuchte es ein natives Google-Sign-in-Plugin. Nicht umgesetzt.
- **App Check:** `VITE_RECAPTCHA_SITE_KEY` wird für die APK nicht gesetzt (der reCAPTCHA-Key kennt `localhost` nicht). Firebase-AI-/Vertex-Aufrufe (App-Check-pflichtig) schlagen in der APK daher fehl.
- Die App-Shell läuft offline (Web-Bundle steckt in der APK). Daten gibt es erst nach Login (Firestore-Offline-Cache).

## Build und Veröffentlichung
Workflow `.github/workflows/native-build.yml` (manuell: Actions → „Native Fuel builds“ → Run workflow).
- Mit Secrets: `assembleRelease` + `bundleRelease`, Signatur wird mit `apksigner verify` geprüft.
- Ohne Secrets: Fallback auf Debug-APK mit Warnung im Log.
- Release `android-latest` (fester Link) enthält `fuel.apk` (+ `fuel.aab` nur bei Signierung):
  https://github.com/Vital-OS/fuel-dev/releases/download/android-latest/fuel.apk
- `versionCode` = GitHub-Run-Nummer, `versionName` = `1.0.<Run>`.
- Lokal: `pnpm run build:android` (Debug). JDK 21 über `~/.gradle/gradle.properties` (`org.gradle.java.home=...`) setzen, **nicht** in `android/gradle.properties` (bricht die CI).
- Gradle-Wrapper 8.14.3 zu AGP 8.13. Gradle ≥ 9.6 ist mit AGP 8.13 unvereinbar.

## Einmalig: Keystore und Secrets
Keystore liegt lokal unter `~/.local/share/fuel-signing/fuel-release.jks` (Passwörter in `passwords.txt` daneben), Secrets sind gesetzt.
Neu erzeugen nur im Notfall:
```sh
keytool -genkeypair -keystore fuel-release.jks -alias fuel -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 fuel-release.jks | gh secret set ANDROID_KEYSTORE_BASE64 -R Vital-OS/fuel-dev
gh secret set ANDROID_KEYSTORE_PASSWORD -R Vital-OS/fuel-dev
gh secret set ANDROID_KEY_ALIAS -R Vital-OS/fuel-dev
gh secret set ANDROID_KEY_PASSWORD -R Vital-OS/fuel-dev
```
Keystore und Passwörter sichern (Passwortmanager). Geht der Keystore verloren, lassen sich installierte Apps nicht mehr aktualisieren. Nie ins Repo.

Debug- und Release-signierte APKs mit gleicher `applicationId` lassen sich nicht überinstallieren; die Debug-App einmalig deinstallieren.
