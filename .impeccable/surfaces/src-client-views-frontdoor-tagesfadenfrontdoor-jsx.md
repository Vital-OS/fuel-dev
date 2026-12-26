---
version: 1
slug: "src-client-views-frontdoor-tagesfadenfrontdoor-jsx"
primary_target: "src/client/views/Frontdoor/TagesfadenFrontdoor.jsx"
related_targets: []
---

# Surface: Frontdoor Tagesfaden (TagesfadenFrontdoor)

## Scope & Mode

Scope: Der Tag als fortlaufender Faden mit Eingabefeld (Tastatur/Diktat) unten — „2 Eier, Semmel und Kaffee" wird zerlegt und eingetragen. Mode: Operate.

## Audience & Job

Owner und Store-Nutzer, die mehrere Dinge auf einmal nachtragen. Job: Satz schreiben/sprechen → gespeichert; KI analysiert im Hintergrund (Spinner + „gespeichert · KI analysiert im Hintergrund"), weiterreden möglich; zuerst Katalog-Match, dann Gemini-Schätzung; Diktat via SpeechRecognition (de-AT).

## Proof & Content

Tagesleiste mit kcal/Ziel, Makro-Balken; Faden mit Zeitmarken; KI-Pending-Zeilen mit Braille-Spinner; Chips aus Vorschlägen; Store-Label „Freitext"; ohne KI: FrontdoorUnavailable.

## Constraints

Freitext-Logger = derselbe Hook wie Log/QuickAiLog (useAiMealLogger) — keine zweite Logik; Offline-First über Pending-Einträge; Diktat ohne Speech-API fällt auf Tastatur zurück.

## Chosen Direction & Memorable Moment

Ein Faden, ein Satz — die Wartezeit der KI gehört dem Spinner, nicht dem Nutzer.

## Unresolved Decisions

Keine offenen.
