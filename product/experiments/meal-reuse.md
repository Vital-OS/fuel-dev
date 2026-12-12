# Experiment: Frühstück gestern → heute (Klicktest #80)

Status: bereit zur Durchführung · #78 #79 #80 · Epic #76
Produktions-Features #78/#79 sind gebaut (master `7b55e9f`): „Vom Vortag übernehmen" + Zutaten-Mengen-Skalierung.

## Hypothese
Wiederverwendung einer Mahlzeit spart am nächsten Morgen Zeit. Mindestens **2 von 3 Personen** speichern das korrekte Frühstück **ohne Hilfe in ≤ 30 Sekunden**.

## Gate (Bestanden/Nicht bestanden)
- 2/3 oder mehr: Tag-2-Frühstück in ≤ 30 s korrekt gespeichert (heute 70 g, gestern bleibt 50 g, Banane identisch, zwei unabhängige Einträge).
- Sonst: Flow vereinfachen und erneut testen.

## Vorbereitung (einmalig, durch Organisator)
- 3 Testpersonen, die Fuel noch nicht kennen. Verschiedene Geräte (mind. 1× iOS, 1× Android).
- Pro Person ein eigener Test-Account mit **ausschließlich synthetischen Daten** (keine echten Ernährungsdaten).
- App-Stand: aktuelles vos-fuel.web.app (oder lokaler Dev-Server) — Version notieren.
- Stoppuhr/Handy-Stoppuhr bereit. **Keine** Hilfe, keine Erklärung des Flows während des Tests.
- [Statischen Prototyp](../../docs/demo/index.html) **separat** bewerten (der startet mit vorbereitetem Vortag) — Prototyp ist keine Produktionsabnahme.

## Tag 1 — Einrichten (nicht zeitmessend)
Skript (laut vorlesen): „Erfasse bitte dein Frühstück: **50 g Haferflocken mit 120 g Banane**.“
- Person loggt das Frühstück manuell (Beschreibung, Menge, ggf. Nährwerte — egal wie, Hauptsache ein Eintrag mit 50 g Haferflocken).
- Prüfen: Eintrag sichtbar, gestern/heute-Datum korrekt. Tag 1 bleibt 50 g — wird nicht mehr angefasst.

## Tag 2 — Der eigentliche Test (zeitmessend)
Skript (exakt, laut vorlesen): „**Heute waren es 70 g Haferflocken, sonst war alles gleich.** Trag das bitte ein. Ich starte die Uhr jetzt."
- **Start**: nachdem die Aufgabenstellung verstanden ist (Rückfragen zur Aufgabe zählen zur Zeit).
- **Stopp**: sichtbare Speicherung des heutigen Eintrags in der App (Eintrag erscheint im Log).
- Erlaubt: normale Bedienung. Nicht erlaubt: Hilfe, KI-Abfrage, Abo.
- Notieren: Dauer in s, ob ohne Hilfe, Fehler/Kommentare (z. B. „hat Bearbeiten statt Reuse gefunden").

## Auswertungsbogen (in diese Tabelle eintragen)
| Test-ID | Gerät | Dauer (s) | Ohne Hilfe? | Tag 1 = 50 g? | Tag 2 = 70 g? | Banane gleich? | Zwei Einträge? | Beobachtung |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | — | — | — | — | — | — | — | — |
| T2 | — | — | — | — | — | — | — | — |
| T3 | — | — | — | — | — | — | — | — |

## Auswertung & Entscheidung
- Gate erfüllt → Ergebnis hier dokumentieren, #80 schließen, Door-War/Roadmap P0 weiter.
- Gate verfehlt → häufigste Fehlerstelle notieren (Einstieg? Panel nicht gefunden? Speichern?), Flow-Fix als neues Issue, erneut testen.
- Demo- und Shell-Test getrennt ausweisen: Standalone (vos-fuel.web.app) und eingebettet in der VitalOS-Shell — beide Pfade einmal pro Person testen, wenn zutreffend.

## Datenschutz
Keine personenbezogenen Daten und keine echten Ernährungsprotokolle ins öffentliche Repo. Nur aggregierte Resultate (Dauer, bestanden/ nicht bestanden) nach Freigabe durch die Testpersonen.
