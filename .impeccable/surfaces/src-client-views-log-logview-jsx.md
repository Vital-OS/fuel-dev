---
version: 1
slug: "src-client-views-log-logview-jsx"
primary_target: "src/client/views/Log/LogView.jsx"
related_targets: []
---

# Surface: Log (LogView)

## Scope & Mode

Scope: Mahlzeiten-Erfassung für den aktiven Tag — Formular, KI-Freitext-Logger, Bon-Scan, Tagesliste (Minimal / Dashboard / Timeline), Tagesnotiz. Mode: Operate.

## Audience & Job

Owner und Store-Nutzer, unterwegs und am Tisch, einhändig. Job: „Was habe ich gerade gegessen?" in Sekunden erfassen — Freitext („Kaffee mit Mandeldrink"), Katalog, Foto — und sehen, dass es gespeichert ist. Die KI-Analyse (Makros, Mikros) läuft danach im Hintergrund; der Eintrag ist längst gesichert (Optimistic Save + Pending-Eintrag als Sicherheitsnetz). Action: loggen → weitermachen; nie auf ein Ergebnis warten.

## Proof & Content

Tagesliste mit kcal/P/C/F, Makro-Ziele, KI-Pending-Zeile mit Spinner, Katalog-Match mit Mengen-Logik (qty-fach geloggt). Notizen-Drafts bleiben lokal als Draft, bis gespeichert.

## Constraints

Cloud: Firestore-Transaktion + Offline-Outbox, Replay darf nichts duplizieren. Feature-Freeze bis 2027-02-07 (Owner-Weisung als Ausnahme).

## Chosen Direction & Memorable Moment

Ein Formular, eine Liste — das Rad neu erfinden verboten; die KI-Pending-Zeile mit Braille-Spinner („gespeichert · KI analysiert im Hintergrund") ist der Signature-Moment: sie macht die Wartezeit zur Nebensache.

## Unresolved Decisions

Katalog-Datenbestand-Cleanup (historische Duplikate) steht aus; portionskanonische Katalog-Namen (Eintrag repräsentiert 1 Portion) sind noch nicht durchgesetzt.
