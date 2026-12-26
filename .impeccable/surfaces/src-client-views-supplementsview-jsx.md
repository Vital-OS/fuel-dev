---
version: 1
slug: "src-client-views-supplementsview-jsx"
primary_target: "src/client/views/SupplementsView.jsx"
related_targets: ["src/client/views/Supplements/WeeklyTracker.jsx"]
---

# Surface: Supplements (SupplementsView)

## Scope & Mode

Scope: Supplement-Katalog + Einnahme-Tracking mit Wochen-Ansicht (WeeklyTracker, de-Locale). Mode: Operate.

## Audience & Job

Nutzer mit fixer Supplement-Routine. Job: Tages-Einnahme abhaken, Wirkstoff-Mengen sehen, wöchentlich prüfen, was vergessen wurde.

## Proof & Content

Wochenraster je Supplement (Zeitfenster-Logik), Katalog mit Dosis/Default-Zeit; verlinkte Supplements aus dem Meal-Katalog loggen automatisch mit („Auto via Meal-Katalog").

## Constraints

Supplements-Katalog nutzt bewusst KEIN matchName-Folding in der Outbox (Duplikat = zweiter Eintrag, Hausregel im Test verankert).

## Chosen Direction & Memorable Moment

Ein Raster, ein Haken — die Routine wird sichtbar, nicht verwaltet.

## Unresolved Decisions

Keine offenen.
