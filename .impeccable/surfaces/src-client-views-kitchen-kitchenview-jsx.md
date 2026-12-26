---
version: 1
slug: "src-client-views-kitchen-kitchenview-jsx"
primary_target: "src/client/views/Kitchen/KitchenView.jsx"
related_targets: ["src/client/views/Kitchen/ShoppingTab.jsx","src/client/views/Kitchen/PantryTab.jsx"]
---

# Surface: Küche (KitchenView — Einkauf & Vorrat)

## Scope & Mode

Scope: Subtab Einkauf (Bon-Scan, Einkaufszettel, KI-Empfehlungen, Aktionen) und Vorrat (Bestand mit Ablauf, KI-Rezeptideen). Mode: Operate.

## Audience & Job

Nutzer vor und im Supermarkt sowie beim Küchen-Check. Job Einkauf: „Was fehlt?" — tippen mit Autocomplete oder Katalog antippen; Zettel nach Regal-Logik gruppiert abhaken; Bon fotografieren → Vorrat. Job Vorrat: Bestand und Ablauf sehen; Rezeptideen verbrauchen zuerst, was bald abläuft; Fehlendes mit einem Tap auf den Zettel.

## Proof & Content

Einkaufszettel mit Braille-Spinner-freiem Check-off, StockTransfer (erledigt → Vorrat), DealsPanel (Prospekt-Aktionen), ReceiptScanner; Vorrat gruppiert nach Kategorie mit Expiry-Badges.

## Constraints

Bring! ist der UX-Benchmark für den Einkaufszettel (Owner-Weisung 2026-12-05): Katalog-Antippen, Autocomplete, Regal-Gruppierung, „Zuletzt gebraucht". Zwei Kataloge, eine Identität (matchKey): Einkaufs-Katalog = Regal-Checkliste ohne Nährwerte; die Bridge läuft über den Vorrat. Feature-Freeze mit Owner-Weisung als Ausnahme.

## Chosen Direction & Memorable Moment

Tap-first Katalog-Browser (Kategorie-Pills + Artikelkacheln, bereits-offene mit Haken) — Bring!s Signatur, im eigenen Design-System (lucide, kein Emoji als Bild-Ersatz).

## Unresolved Decisions

Einkaufs-Katalog ist statisch (~140 DACH-Essentials): ob/wie er aus Vorrat+Bons lernen soll, ist offen; Produktbilder und Preise bewusst v1 nicht.
