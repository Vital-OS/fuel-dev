---
version: 1
slug: "src-client-views-dev-devview-jsx"
primary_target: "src/client/views/Dev/DevView.jsx"
related_targets: ["src/client/views/DevView.jsx"]
---

# Surface: Dev (Dev/DevView)

## Scope & Mode

Scope: Lokale Server-/DB-Diagnose: Firebase-Verbindung, Sync-Status, Upload/Download. Mode: Operate.

## Audience & Job

Nur Owner/Dev, nur lokale Builds (Cloud-/Firebase-Builds bundlen den Tab nicht). Job: Verbindungsprobleme und Sync-Stand prüfen, Daten bewusst hoch-/runterladen.

## Proof & Content

Status-Indikatoren (CircleCheck/X/Dashed), Sync-Aktionen mit Rückmeldung; reine Diagnose ohne Remote-Deployment-Hebel.

## Constraints

Kein Store-Build, kein Shell-Build; destructive Aktionen fragen nach.

## Chosen Direction & Memorable Moment

Ampel-Logik: Status auf einen Blick, Aktionen mit klaren Folgen.

## Unresolved Decisions

Keine offenen.
