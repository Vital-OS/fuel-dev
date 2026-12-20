# Zutaten-Datenbank: Quellentest am Referenz-Topf

Stand 2026-12-20. Test für [fuel-dev#106](https://github.com/Vital-OS/fuel-dev/issues/106) und [coach-dev#263](https://github.com/Vital-OS/coach-dev/issues/263). Referenz-Gericht: [TOPF-PARBOILED-REIS-EIER.md](TOPF-PARBOILED-REIS-EIER.md) (500 g Parboiled-Reis + 5 Eier M). Wunsch des Owners: **EU-Quelle statt USDA**, USDA nur als Fallback.

## 1. Welche Quellen funktionieren

| Quelle | Ergebnis | Eignung |
|---|---|---|
| **Matvaretabellen (NO, EuroFIR-konform)** | `https://www.matvaretabellen.no/api/en/foods.json` — ein einziger JSON-Dump, 13,7 MB, **2121 Lebensmittel**, ohne Key, offen. Makros + ~20 Mikros, `ediblePart` (essbarer Anteil), Portionen | **Primärquelle.** Norwegen ist EWR, nicht EU, die Daten sind aber europäisch (Eier, Getreide, Kartoffeln). Roh-Zutaten gut abgedeckt |
| **USDA FoodData Central** | Mit dem Key aus `~/.env/fuel.env` **und** mit `DEMO_KEY` antworten `search`, `list` und `food/{id}` aktuell mit HTTP 400/404 → `fuel ingredient add` ist derzeit kaputt | Nur Fallback, erst nach Diagnose |
| **Open Food Facts** | Funktioniert (öffentlich), liefert aber für Rohware meist nur Makros + Natrium pro Produkt, keine Mikros | Nur für verpackte Produkte/Barcodes |
| **Fineli (FI)** | Hinter Cloudflare-Challenge, kein API-Zugriff ohne Browser | nicht nutzbar |
| **BLS (DE)** | Lizenz-/Download-pflichtig, kein offener API-Zugang | später als Import, falls Daten beschafft werden |
| **Österreichische Nährwerttabelle** | Kein offener Dump gefunden | offen |

Die Werte im bestehenden Katalog stammen aus USDA und aus BLS (Ei, manuell eingetragen).

## 2. Referenz-Topf: Katalog vs. Matvaretabellen

Gleiche Mengen (500 g Reis, 5 × 58 g Ei = 255 g essbar nach `ediblePart` 88 %), Matvaretabellen-Zeilen: `Rice, white, parboiled, uncooked`, `Egg, raw`.

| ganzer Topf | Katalog (USDA+BLS) | Matvaretabellen |
|---|---|---|
| kcal | 2212 | 2115 |
| protein | 69 | 71,7 |
| carbs | 406 | 379 |
| fat | 29,9 | 33,3 |
| vitamin_b1_mg | 1,1 | 1,4 |
| vitamin_b12_ug | 4,8 | 3,3 |
| folate_ug | 152 | 214 |
| calcium_mg | 495 | 1030 |
| magnesium_mg | 165 | 223 |
| iron_mg | 8,2 | 11,6 |
| zinc_mg | 8,3 | 7,6 |
| selenium_ug | 174 | 91,1 |
| iodine_ug | 50 | 163 |
| potassium_mg | 1208 | 1187 |
| fiber_g | 9 | 5 |

Aussage: Makros stimmen auf ±5 % überein, die Datenbankwahl ändert die Bilanz kaum. Bei **Mikros streuen die Quellen stark**: Calcium (495 vs 1030 mg, Matvaretabellen-Parboiled ist vermutlich angereichert), Selen (174 vs 91 µg), Jod (50 vs 163 µg, hängt vom Eifutter ab), B12 (4,8 vs 3,3 µg). Konsequenz: pro Zutat **Quelle + Jahr speichern** und bei >25 % Abweichung zwischen zwei Quellen markieren, nicht still mitteln.

## 3. Erdäpfel (Kartoffeln)

`Potatoes, storage, raw` (06.004): 80 kcal/100 g, **82 % essbarer Anteil**. 500 g ungeschälte Erdäpfel = 410 g essbar. Die Gramm-Angabe in der App muss deshalb festhalten, ob **roh mit Schale** oder **geschält** gewogen wurde (sonst ~18 % Fehler).

| | 500 g Erdäpfel roh | + 5 Eier |
|---|---|---|
| kcal | 328 | 708 |
| protein | 7,8 | 41 |
| carbs | 70,1 | 70,9 |
| vitamin_c_mg | 53,3 | 53,3 |
| vitamin_b6_mg | 0,7 | 1 |
| folate_ug | 90,2 | 264 |
| magnesium_mg | 139 | 173 |
| potassium_mg | 2140 | 2497 |
| fiber_g | 8,2 | 8,2 |
| vitamin_b12_ug | 0 | 3,3 |

Erdäpfel schließen genau die Lücken des Reis-Topfs: Vitamin C (53 mg), Kalium (2,1 g), B6, Folat, Magnesium. Mit Eiern: 708 kcal, 41 g Eiweiß, Kalium 2,5 g.

## 4. Goldhirse statt Reis

Bio-Goldhirse (geschälte Rispenhirse, *Panicum miliaceum*), Matvaretabellen `Millet, grain` (05.005), 341 kcal/100 g. 500 g Hirse + 5 Eier vs. 500 g Parboiled + 5 Eier (beide Matvaretabellen):

| ganzer Topf | Reis-Topf | Hirse-Topf |
|---|---|---|
| kcal | 2115 | 2085 |
| protein | 71,7 | 85,7 |
| carbs | 379 | 334 |
| fat | 33,3 | 41,8 |
| vitamin_e_mg | 13 | 13,5 |
| vitamin_b1_mg | 1,4 | 3,9 |
| vitamin_b2_mg | 1,2 | 2,9 |
| vitamin_b3_mg | 23,5 | 11,5 |
| vitamin_b6_mg | 2,9 | 4,1 |
| folate_ug | 213 | 308 |
| calcium_mg | 1030 | 190 |
| phosphorus_mg | 1433 | 1723 |
| magnesium_mg | 223 | 533 |
| iron_mg | 11,6 | 29,1 |
| zinc_mg | 7,6 | 20,6 |
| selenium_ug | 91,1 | 66,1 |
| iodine_ug | 163 | 173 |
| potassium_mg | 1187 | 1457 |
| fiber_g | 5 | 15 |

- Hirse liefert ca. **doppelt so viel Magnesium, 2,5× Eisen und Zink, 3× B1 und 3× Ballaststoffe**; Calcium ist niedriger (190 vs 1030 mg, siehe Anreicherungshinweis oben).
- Eiweiß +14 g, Kohlenhydrate −45 g bei gleichem kcal-Niveau.
- Hirse ist glutenfrei. Zum Arsen: Reis reichert anorganisches Arsen stark an, Hirse gilt als deutlich unauffälliger. Belastbar ist das nur mit der Produktangabe/Laborwerten des konkreten Herstellers, nicht mit der Herkunftsangabe allein.

## 5. Empfehlung für die Datenhaltung (Firestore)

- Matvaretabellen-Dump per Skript (`fuel ingredient sync --source mvt`) auf das App-Schema mappen und nach `knowledge/ingredients/items/{id}` schreiben (Regel `knowledge/**` ist für angemeldete User lesbar, Schreiben nur per Admin). Kein SQLite nötig, ein Dokument je Zutat (~1,5 KB), App lädt die Liste einmal und cached sie.
- Felder je Zutat: `per_100g` (Makros + Mikros, unbekannt = fehlt, nie 0), `edible_percent`, `source`, `source_id`, `fetched_at`, `unit_weights` (z. B. Ei M = 58 g mit Schale).
- Eigene Einträge (z. B. Bio-Goldhirse AT mit Herstellerwerten) gehen als `source: "manual"` daneben und überschreiben den Dump-Eintrag nicht.
- Topf = Liste `{ingredient_id, amount_g, basis: raw|peeled}`. Summen werden daraus berechnet, nie als Freitext/KI.
