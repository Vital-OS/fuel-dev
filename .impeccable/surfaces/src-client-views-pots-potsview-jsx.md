---
version: 1
slug: "src-client-views-pots-potsview-jsx"
primary_target: "src/client/views/Pots/PotsView.jsx"
related_targets: ["src/client/views/Pots/PotCard.jsx"]
---

# Surface: Töpfe (PotsView)

## Scope & Mode

Scope: Gekochte Gerichte als „Topf" anlegen, tagweise festhalten, wie viel davon gegessen ist (Timeline). Mode: Operate.

## Audience & Job

Nutzer, die kochen und Reste über mehrere Tage essen. Job: Ein Topf = ein Gericht; jede Mahlzeit daraus loggt anteilig, ohne dieselbe Zutatenliste fünfmal zu erfassen.

## Proof & Content

PotCard mit Zutaten und Ess-Historie; Log-Änderungen synchronisieren den Topf mit (syncPotAfterMealChange); fertig-Logik über Mengenanteil.

## Constraints

Cloud-Kanal (Firestore); Pots koppeln an die Tages-Logs — Änderungen am Log müssen den Topf mitziehen.

## Chosen Direction & Memorable Moment

Der Topf zerfällt sichtbar über die Tage — Reste-Wirtschaft als Timeline.

## Unresolved Decisions

Keine offenen.
