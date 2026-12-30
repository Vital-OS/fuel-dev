# Fuel Cloud Functions

## Quelle und Laufzeit

Der Function-Code dieses Repos liegt in [`functions/`](functions/), mit
Entry-Point `functions/index.js` und Node.js 22 laut
[`functions/package.json`](functions/package.json). Firebase CLI findet ihn
über den `functions.source`-Eintrag in [`firebase.json`](firebase.json).

Die Functions ergänzen die Fuel-App um Push- und Supplement-Aktionen. Der
Node-/Python-App-Backend-Code ist davon getrennt und liegt in den in
[`AGENTS.md`](AGENTS.md) genannten Backend-Repositories.

## Änderungen und Deployment

- Trigger, callable/HTTP-Verträge, Auth-Prüfungen, Datenpfade und Payloads vor
  einer Erweiterung anhand von `functions/index.js`,
  `functions/action-token.js`, `functions/supplement-actions.js` und
  `functions/supplement-reminders.js` nachvollziehen.
- Bei jeder Function-Änderung diese Datei im selben Commit aktualisieren:
  dokumentiere betroffene Trigger/Clients, Datenpfade und Kompatibilitätsfolgen.
- Firestore Rules bleiben Eigentum des VitalOS-Meta-Repos; sie werden nicht aus
  Fuel Functions deployt.
- Hosting- und Functions-Deploys sind getrennte Schritte. Vor Functions-Deploy
  Zielprojekt und Workflow prüfen; ein erfolgreicher Hosting-Deploy belegt
  keinen Functions-Deploy.

Dieses Dokument beschreibt die Quell- und Zuständigkeitsgrenze. Es behauptet
keinen aktuellen Live-Stand der deployten Functions.
