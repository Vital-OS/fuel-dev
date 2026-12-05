---
version: 1
slug: "src-client-views-catalogview-jsx"
primary_target: "src/client/views/CatalogView.jsx"
related_targets: []
---

# Surface: Katalog (CatalogView)

## Scope & Mode

Scope: Der reine Gerichte-Katalog als eigener Tab — ohne die Verlaufs-Inbox (die bleibt bewusst im Food-Tab). Mode: Operate.

## Audience & Job

Nutzer, die gezielt im Katalog stöbern, suchen (OFF) oder loggen. Job: Gespeichertes Gericht finden und mit einem Tap + Portion loggen; Einträge pflegen.

## Proof & Content

FoodCatalog ohne showHistory; Kategorien-Gruppen, Suche inkl. OpenFoodFacts, Ein-Tap-Log mit Add-ons und Mengen-Logik (qty-fach).

## Constraints

Identität über matchKey-Faltung (Duplikat-Schutz); zwei Kataloge, eine Identität — dieser Katalog führt Portionsdaten (Makros/Mikros), keine Regal-Checkliste.

## Chosen Direction & Memorable Moment

Stöbern und Antippen statt Suchen-und-Tippen: Kachel-Karten je Gericht.

## Unresolved Decisions

Katalog-Datenbestand-Cleanup (historische Duplikate wie Käsleberkäsesemmel-Varianten, Hohes C ×2) steht aus — Analyse + Merge-Plan vor Anwendung, Eier-Gruppe mit besonderer Sorgfalt.
