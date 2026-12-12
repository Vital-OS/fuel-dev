# Fuel — Product

Status: product draft, 2026-12-10 · Epic #76

## Produktidentität
Fuel ist die Ernährungsoberfläche von VitalOS: Mahlzeiten erfassen, wiederverwenden, Ernährung beobachten. Der Alltag soll leichter werden, nicht zum permanenten Zahlenprojekt.

Zielgruppe für den ersten Test: Menschen mit wiederkehrenden Mahlzeiten, die ein einfaches Ernährungstagebuch nutzen möchten. Ausbildungsprotokolle sind ein dokumentierter Anwendungsfall, nicht die einzige Zielgruppe.

## Produkt-Loops
- Täglich: Mahlzeit loggen → Tagesübersicht → nächste Mahlzeit.
- Wiederkehr: Mahlzeit vom Vortag kopieren → Menge anpassen → heute speichern (Hypothese, #78–#80).
- Wöchentlich: Ernährung im Verlauf betrachten.
- Küche/Töpfe: Vorräte, Rezepte und mehrtägiges Kochen verbinden (#74, #75).
- Supplements und Reminder: bestehender Produktkontext; Reminder-Epic #55 separat.

## Produktgrenzen
Manuelles Tracking soll ohne KI funktionieren. KI ist optionaler Mehrwert, nicht Voraussetzung für den täglichen Loop. Siehe [Free/Premium](FREE-PREMIUM.md).
Fuel bleibt die Ernährungsmaske in der VitalOS-Shell; Journal-Konsolidierung (#62) ist ein Architekturziel, keine Voraussetzung für den Klicktest. Kein neuer paralleler Datenbestand. Backend-Code bleibt im zuständigen Backend-Repo.

## Evidenz
[NUTRITION.md](../NUTRITION.md) dokumentiert Katalog, Tageslogs und Ausbildungsprotokolle. Bestehende Standalone-/Shell-UI und konkrete Wiederverwendung sind vor Implementierung zu verifizieren. Demo ist kein Release-Nachweis.

## Artefakte
[Roadmap](ROADMAP.md) · [Experiment](experiments/meal-reuse.md) · [Produktpage](../docs/product/index.html) · [Demo](../docs/demo/index.html).
