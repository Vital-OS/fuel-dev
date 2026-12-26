---
version: 1
slug: "src-client-views-foodview-jsx"
primary_target: "src/client/views/FoodView.jsx"
related_targets: ["src/client/views/Food/FoodCatalog.jsx","src/client/views/Food/CatalogItemEditor.jsx"]
---

# Surface: Food — Verlauf & Katalog (FoodView)

## Scope & Mode

Scope: Food-Verlauf (unkuratierte Inbox: jedes geloggte Meal, auch mehrfach) + kuratierter Gerichte-Katalog mit Editor. Mode: Operate.

## Audience & Job

Nutzer, die wiederverwendbare Gerichte pflegen. Job: Verlauf sichten, gezielt per Button in den Katalog heben („für wiederverwendbar befinden") — kein Auto-Upsert in dieser Ansicht. Katalogeinträge editieren (Portion, Makros, Add-ons, Mikros).

## Proof & Content

Verlauf ungefiltert (auch Ausreißer); Katalog mit use_count, verified_at, Add-ons, linked supplements; OFF-Suche (OpenFoodFacts) als Datenquelle im Editor.

## Constraints

Zwei Kataloge, eine Identität: Gerichte-Katalog = Portionsdaten (Makros/Mikros), getrennt vom Einkaufs-Katalog (Owner-Entscheidung 2026-12-05). Duplikat-Schutz über matchKey-Faltung.

## Chosen Direction & Memorable Moment

Kuratierung ist bewusste Handlung: ein expliziter Button pro Verlaufs-Eintrag, kein stiller Auto-Import.

## Unresolved Decisions

Katalog-Datenbestand enthält historische Duplikate — Cleanup (Analyse + Merge-Plan) steht aus; portionskanonische Namen noch nicht durchgesetzt.
