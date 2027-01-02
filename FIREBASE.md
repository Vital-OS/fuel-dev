# Fuel Firebase

Diese Datei beschreibt die Firebase-Grenze dieses Repos. Die konkreten Hosting-
Targets und lokalen Projektaliase stehen in [`firebase.json`](firebase.json)
und [`.firebaserc`](.firebaserc). Für die Repo- und Datenarchitektur siehe
[ARCHITECTURE.md](ARCHITECTURE.md).

## Zuständigkeiten

- Firebase-Projekt ist im lokalen Alias `fitness-aos`.
- Dieses Repo konfiguriert Hosting für `client`, `alias`, `fuelos` und die
  manuell veröffentlichten Mini-App-Targets `log`, `supplements`, `mikros` und
  `protokoll`.
- Firestore Rules sind im Meta-Repo `vitalos` maßgeblich. Dieses Repo darf keine
  Rules ergänzen oder deployen.
- `functions/` enthält Fuel Cloud Functions für Push und Supplement-Aktionen.
  Quellcode, Trigger, Datenpfade und Deploy-Grenzen stehen in
  [CLOUD-FUNCTIONS.md](CLOUD-FUNCTIONS.md).

## Veröffentlichungswege

- `master` löst den Workflow `deploy-master.yml` für die Haupt-Hosting-Ziele
  `client` und `alias` aus.
- Die vier Mini-App-Ziele werden ausschließlich über den ausgewählten
  `deploy:solo:*`-Befehl oder den dafür vorgesehenen Mini-App-Workflow
  veröffentlicht. Sie sind kein automatischer Bestandteil jedes Releases.
- Vor einem Deploy Workflow, Projektalias und Ziel prüfen. Ein Branch-Push,
  grüner Check oder Shell-Gitlink allein belegt keinen erfolgreichen Live-Deploy.

## Änderungen

Änderungen an Firebase-Konfiguration, Hosting-Rewrites oder Projektzuordnung
gehören in diese Datei. Änderungen an Function-Quellen gehören in
[CLOUD-FUNCTIONS.md](CLOUD-FUNCTIONS.md). Keine Secrets oder lokalen
Service-Account-Daten dokumentieren.

## Ernährungstrainer und PWA-Version

Die Haupt-App zeigt VitalOS · Fuel und Ernährungstrainer im Header, Zitat und
Release im Footer. Die Release-Nummer kommt aus `package.json`. Vor dem Release
im selben Commit erhöhen (Patch für Korrekturen, Minor für Funktionen, Major
für inkompatible Änderungen). Der Build verändert keine Quelldateien.

Nach dem Splash schreibt `scripts/sw/build-sw.mjs` die eigenen Diagnosefelder
`version` und `build` ins ausgelieferte Manifest. Der Cache heißt
`fuel-v<version>-<build>`. Die zwölf Hexzeichen stammen aus SHA-256 über
Ausgabedateien, Worker-Vorlage, Konfiguration und Zusatzcode. Identische Inhalte
ergeben denselben Worker. Bei abweichendem Inhalt wechselt der Cache auch
innerhalb eines Releases. Die Solo-Apps behalten ihren separaten Build.
