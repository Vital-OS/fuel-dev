---
version: 1
slug: "src-client-views-frontdoor-shutterfrontdoor-jsx"
primary_target: "src/client/views/Frontdoor/ShutterFrontdoor.jsx"
related_targets: []
---

# Surface: Frontdoor Shutter (ShutterFrontdoor)

## Scope & Mode

Scope: App-Einstieg in der Kamera: Foto vom Teller → Gemini erkennt Mahlzeit + Nährwerte → Ergebnis über dem Foto prüfen → ausdrücklich speichern. Mode: Operate.

## Audience & Job

Nutzer, die auswärts oder wechselnd essen. Job: Kamera auf, auslösen, Portion bestätigen — das Foto wird nie gespeichert, nur das Ergebnis.

## Proof & Content

Gemeinsamer Scanner-Flow (ScannerModal-Pipeline), Ergebnis-Overlay über dem Foto, expliziter Speichern-Button; Store-Label „Foto"; ohne KI: FrontdoorUnavailable.

## Constraints

KI-Pflicht (AI_ENABLED); Bild bleibt im Speicher-Request, nie persistiert.

## Chosen Direction & Memorable Moment

Der Sucher ist das Formular.

## Unresolved Decisions

Keine offenen.
