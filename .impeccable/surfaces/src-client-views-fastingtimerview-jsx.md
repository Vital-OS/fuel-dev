---
version: 1
slug: "src-client-views-fastingtimerview-jsx"
primary_target: "src/client/views/FastingTimerView.jsx"
related_targets: []
---

# Surface: Fasten (FastingTimerView)

## Scope & Mode

Scope: Fasten-Fenster starten/beenden, Dauer und Status; Fenster-Badge auch im Log sichtbar (FastingWindowBadge). Mode: Operate.

## Audience & Job

Nutzer mit Intervallfasten-Routine. Job: Fenster starten, laufende Zeit sehen, Fenster sauber beenden — ohne den Log-Flow zu stören.

## Proof & Content

Start/Stop, laufende Anzeige, History der Fenster (Cloud: /fasting/windows, Tage-Rückblick); Wasser-only-Tage bleiben von der Fenster-Logik unangetastet.

## Constraints

Cloud-Kanal: Fenster liegen in Firestore; Zeitzone Wien (useViennaToday-Konvention im Tagesverlauf).

## Chosen Direction & Memorable Moment

Ein Timer, ein Start-Button — kein Gamification-Overlay.

## Unresolved Decisions

Keine offenen.
