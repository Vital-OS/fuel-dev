---
version: 1
slug: "src-client-views-dashboardview-jsx"
primary_target: "src/client/views/DashboardView.jsx"
related_targets: ["src/client/components/QuickAiLog.jsx"]
---

# Surface: Dashboard (DashboardView)

## Scope & Mode

Scope: Erster Screen — Tages-Stats, Tagesziele (Makros), Makro-Trend, heutige Mahlzeiten, QuickAiLog. Mode: Operate.

## Audience & Job

Owner und Store-Nutzer beim App-Öffnen. Job: In fünf Sekunden wissen, wo der Tag steht — und ohne Tab-Wechsel nachloggen können. Action: Blick → fehlende Mahlzeit erfassen (QuickAiLog) oder zu Log/Food springen.

## Proof & Content

StatsGrid, DailyGoals, MacroTrendChart, TodayMeals; QuickAiLog nur mit KI. Store-Build ohne KI fällt es leise weg.

## Constraints

Daten aus dem Tages-Log; keine zweite Statusdatenquelle. Feature-Freeze bis 2027-02-07.

## Chosen Direction & Memorable Moment

Zahlen zuerst, Schnellloggen direkt darunter — der Hub ist Werkbank, kein Schaufenster. Signature: QuickAiLog im ersten Screen.

## Unresolved Decisions

Keine offenen; Dashboard bleibt Hub ohne eigene Rechenlogik.
