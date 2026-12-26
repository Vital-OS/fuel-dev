---
version: 1
slug: "src-client-views-recipebuilderview-jsx"
primary_target: "src/client/views/RecipeBuilderView.jsx"
related_targets: ["src/client/views/RecipeBuilder/RecipeBuilder.jsx"]
---

# Surface: Rezepte (RecipeBuilderView)

## Scope & Mode

Scope: Rezept-Builder als eigene View in lesbarer Breite — Zutaten mit Mengen, Makros aus Komponenten, als Gericht/Katalog-Eintrag speicherbar. Mode: Operate.

## Audience & Job

Nutzer, die eigene Rezepte einmal erfassen und dann wie Katalog-Gerichte loggen wollen. Job: Rezept zusammenbauen → Portions-Makros stimmen → im Log wiederverwendbar.

## Proof & Content

Zutatenliste mit Mengen/Makros je Komponente, Gesamtrechnung, Speichern in den Gerichte-Katalog (source: manual/rezept).

## Constraints

Nutzt dieselbe Komponenten-Logik wie KI-Analyse und Katalog (mealComponents) — keine zweite Nährwert-Mathematik.

## Chosen Direction & Memorable Moment

Ein Rezept = ein zukünftiger Ein-Tap-Log; die Zutaten bleiben als Komponenten sichtbar.

## Unresolved Decisions

Keine offenen.
