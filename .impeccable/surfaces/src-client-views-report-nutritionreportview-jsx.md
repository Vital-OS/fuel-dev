---
version: 1
slug: "src-client-views-report-nutritionreportview-jsx"
primary_target: "src/client/views/Report/NutritionReportView.jsx"
related_targets: []
---

# Surface: Protokoll (NutritionReportView)

## Scope & Mode

Scope: Abgabefertiges 7-/14-Tage-Ernährungsprotokoll für FFA-Pflichtaufgaben (Ernährungstrainer Task 1/19, Fitnesstrainer-Zusatzaufgabe Task 147); Druck-/PDF-Ausgabe via window.print. Mode: Operate.

## Audience & Job

Auszubildende/Coach mit Abgabepflicht. Job: Zeitraum wählen → Protokoll erstellt sich aus den geloggten Daten → drucken/PDF für die Abgabe.

## Proof & Content

Tages-Summen, Makro-Split, Tagesdurchschnitt (reportMacros), drucktaugliches Layout.

## Constraints

Inhalt folgt den Kurs-Anforderungen — Layout darf keine Ansprüche erfinden, die die Abgabe nicht verlangt; Daten kommen unverändert aus dem Log.

## Chosen Direction & Memorable Moment

Druck-First: Die Ansicht ist ein Formular, das die Prüfung kennt.

## Unresolved Decisions

Keine offenen.
