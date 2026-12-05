---
version: 1
slug: "src-client-views-history-historyview-jsx"
primary_target: "src/client/views/History/HistoryView.jsx"
related_targets: ["src/client/views/HistoryView.jsx"]
---

# Surface: Historie (History/HistoryView)

## Scope & Mode

Scope: Vergangene Tage in Wochen-Gruppen — aufklappbare Tage, Mahlzeiten bearbeiten/löschen, Sprung in den Log. Mode: Operate.

## Audience & Job

Nutzer beim Rückblick und Nachbessern. Job: „Was habe ich letzte Woche gegessen?" — Woche aufklappen, Tag prüfen, Fehler korrigieren, Datum für den Log setzen.

## Proof & Content

Wochen-Gruppen (buildWeekGroups), expandierbare Tage mit Kennzahlen (kcal/P/C/F), Bearbeiten/Löschen mit Töpfe-Sync (syncPotAfterMealChange), Wien-Datum-Logik.

## Constraints

Bearbeiten nutzt dieselben Mutationen wie der Log — keine zweite Korrektur-Logik; Lösch-Tombstones respektieren (Re-Import-Falle).

## Chosen Direction & Memorable Moment

Eine Zeile pro Tag, eine Geste pro Korrektur — Historie ist Werkzeug, kein Archiv-Schaufenster.

## Unresolved Decisions

Keine offenen.
