# Food View Layer

Dieser Ordner enthält die Komponenten der `FoodView.jsx`.
- `FoodCatalog.jsx`: Lädt den Katalog aus der Datenbank und loggt Gerichte.

Der Rezept-Builder ist ein eigener Tab: `../RecipeBuilder/RecipeBuilder.jsx` + `../RecipeBuilderView.jsx`.

## Portionen und Verwerfen

Im Food-Verlauf zeigt `historyPortion` erfasste Mengen, Zutaten und Stückzahlen.
Bei einer eindeutigen Zahl von Leberkäsesemmeln ergänzt die Anzeige fehlende
Mengen als gekennzeichnete Standardannahme (125 g Leberkäse und 65 g Semmel
pro Stück). Bei Widersprüchen bleiben die erfassten Angaben sichtbar. Aus
Kalorien wird keine Anzahl errechnet. Diese Anzeige ändert weder Nährwerte
noch Log oder Katalog. „Nochmal“ übernimmt die gespeicherten Details.
Bei einer Übereinstimmung nach `matchKey` ist die Katalogübernahme gesperrt,
damit eine Mehrfachportion die gespeicherte Einzelportion nicht ersetzt.

„Verwerfen“ betrifft genau den Log-Eintrag, nie die ganze Speise. Der Eintrag
bleibt in der Historie. Neue Verwerfungen liegen lokal pro Konto und mit
Cloud-Anmeldung zusätzlich als IDs in `users/{uid}/meta/fuelInbox` (arrayUnion).
Alte lokale IDs werden weiter berücksichtigt und nicht automatisch hochgeladen.
Fehlt bei einem Alt-Eintrag die ID, gilt ein lokaler Ersatzschlüssel aus Datum,
Zeit und Mahlzeit. Identische Alt-Einträge ohne eigene ID sind nicht trennbar.
