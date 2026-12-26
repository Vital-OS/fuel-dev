---
version: 1
slug: "src-client-views-microsview-jsx"
primary_target: "src/client/views/MicrosView.jsx"
related_targets: []
---

# Surface: Mikros (MicrosView)

## Scope & Mode

Scope: Mikronährstoff-Abdeckung je Tag/Woche — Heatmap, kritische Werte, KI-Nachschätzung. Mode: Operate.

## Audience & Job

Nutzer, für die Mikros der Kern des Interesses sind (Owner: Eier als wichtigstes Lebensmittel und größtes Inhaltsstoff-Mysterium — mitunter der Grund der App). Job: Sehen, was fehlt; gezielt eine Mahlzeit nachschätzen lassen.

## Proof & Content

Abdeckungs-Ansicht mit Warnungen (AlertTriangle), KI-Schätzung je Mahlzeit (Sparkles/Wand), Wochen-Aggregation aus den Meal-Mikros; Outbox-Events aktualisieren live.

## Constraints

Mikros sind Schätzwerte (Gemini) mit Kalibrierung gegen echte Herstellerangaben (Haiku-Verifikation) — App präsentiert Schätzung als Schätzung, nie als Messung.

## Chosen Direction & Memorable Moment

Die Lücke zuerst: was fehlt, steht vor dem, was gut ist.

## Unresolved Decisions

Mikro-Werte aus historischen Namens-Varianten ("2 Eier" vs "Eier") liegen verstreut — Konsolidierung ist Teil des ausstehenden Katalog-Cleanups.
