# Referenz-Topf: 500 g Parboiled-Reis + 5 mittlere Freiland-Eier

Testmenge für die Topf-Funktion (Makros **und** Mikros aus dem Zutaten-Katalog, ohne KI). Stand 2026-12-20. Gehört zu [Issue #106](https://github.com/Vital-OS/fuel-dev/issues/106).

## 1. Definition

| Zutat | Katalog-ID | Menge | Quelle |
|---|---|---|---|
| Parboiled-Reis, roh (weiß, unangereichert) | `parboiled_reis_roh` | **500 g** | USDA FDC 169758 (nur USDA, keine Zweitquelle) |
| Freiland-Ei M, roh | `freiland_ei_m_roh` | **5 × 50 g = 250 g** Ei-Inhalt | BLS (Souci/Fachmann/Kraut), Herstellerangabe |

- „Mittel“ = Eigröße M, ca. 58 g mit Schale ≈ **50 g essbarer Inhalt**. Die Werte im Katalog gelten pro 100 g Inhalt, deshalb 5 × 50 g.
- Reis wird **roh gewogen**; gekocht wiegt der Topf deutlich mehr (Wasseraufnahme), die Nährwerte ändern sich dadurch nicht.
- Die Eier sind im Topf gegart (Rührei/untergemischt); Garverluste (v. a. B-Vitamine, Folat) sind **nicht** eingerechnet.

## 2. Makros (ganzer Topf)

| | Reis 500 g | Eier 250 g | **Topf** |
|---|---|---|---|
| Energie (kcal) | 1870 | 342,5 | **2212,5** |
| Eiweiß (g) | 37,5 | 31,5 | **69** |
| Kohlenhydrate (g) | 404,4 | 1,8 | **406,2** |
| Fett (g) | 5,2 | 24,8 | **29,9** |
| Ballaststoffe (g) | 9 | 0 | **9** |

Zum Vergleich: der aktuell angelegte Topf in der Cloud hat 2130 kcal / 71,5 g / 387 g / 31,5 g (Basmati-Schätzung). Der Katalog-Wert für Parboiled liegt bei ~2212 kcal (Reis 1870 + Eier 342) — Eier sind nach BLS etwas energieärmer als die 143 kcal/100 g der USDA-Schätzung.

## 3. Mikronährstoffe (ganzer Topf)

Referenz = die in der App hinterlegten persönlichen Zielwerte (`src/shared/config/dach.mjs`, D-A-CH, Vit. C/B6 für Raucher angehoben). „—“ = im Katalog **nicht erfasst** (unbekannt ≠ 0).

| Nährstoff | Reis | Ei | **Topf gesamt** | Ziel/Tag | % Ziel | Hinweis |
|---|---|---|---|---|---|---|
| Vit. A (µg) | — | 450 | **450** | 900 | 50 % | Reis: unbekannt (nicht 0) |
| Vit. D (µg) | 0 | 5,5 | **5,5** | 20 | 28 % |  |
| Vit. E (mg) | 0,15 | 5 | **5,15** | 14 | 37 % |  |
| Vit. K (µg) | 0,5 | 1,25 | **1,75** | 70 | 2 % |  |
| Vit. C (mg) | 0 | — | **0** | 155 | 0 % | Ei: unbekannt (nicht 0) |
| B1 (mg) | 1,12 | — | **1,12** | 1,2 | 93 % | Ei: unbekannt (nicht 0) |
| B2 (mg) | 0,25 | 1,12 | **1,38** | 1,4 | 98 % |  |
| B3 (mg) | 25,2 | — | **25,2** | 16 | 158 % | Ei: unbekannt (nicht 0) |
| B5 (mg) | 3,36 | 3,75 | **7,11** | 6 | 118 % |  |
| B6 (mg) | 2,26 | 0,3 | **2,56** | 2 | 128 % |  |
| B7 (µg) | — | 50 | **50** | 40 | 125 % | Reis: unbekannt (nicht 0) |
| Folat (µg) | 40 | 112,5 | **152,5** | 400 | 38 % |  |
| B12 (µg) | 0 | 4,75 | **4,75** | 4 | 119 % |  |
| Calcium (mg) | 355 | 140 | **495** | 1000 | 50 % |  |
| Phosphor (mg) | 765 | 500 | **1265** | 700 | 181 % |  |
| Magnesium (mg) | 135 | 30 | **165** | 375 | 44 % |  |
| Eisen (mg) | 3,7 | 4,5 | **8,2** | 10 | 82 % |  |
| Zink (mg) | 5,1 | 3,25 | **8,35** | 10 | 84 % |  |
| Selen (µg) | 99,5 | 75 | **174,5** | 70 | 249 % |  |
| Jod (µg) | — | 50 | **50** | 200 | 25 % | Reis: unbekannt (nicht 0) |
| Kalium (mg) | 870 | 337,5 | **1207,5** | 4000 | 30 % |  |
| Natrium (mg) | 10 | 350 | **360** | 550 | 65 % |  |
| Ballaststoffe (g) | 9 | 0 | **9** | 30 | 30 % |  |
| Omega-3 gesamt (mg) | 0 | 400 | **400** |  |  |  |

### Lesart

- **Über dem Tagesziel (≥ 100 %) bei einem ganzen Topf:** B3, B5, B6, B7, B12, Phosphor, Selen.
- **Unter 50 % des Tagesziels:** Vit. D, Vit. E, Vit. K, Vit. C, Folat, Calcium, Magnesium, Jod, Kalium, Ballaststoffe.
- Als alleinige Hauptmahlzeit (1 Topf/Tag) fehlen Vitamin C und K praktisch ganz, dazu Kalium, Calcium, Magnesium und Ballaststoffe. Gemüse und eine Vitamin-D-Quelle schließen das am billigsten.
- Parboiled-Reis liefert gegenüber Basmati deutlich mehr B1, B3, B6 und Calcium (Vorbehandlung drückt Vitamine ins Korn); das ist der Hauptgrund für den Wechsel der Referenz.

## 4. Teilmengen (aliquot)

| Anteil | kcal | Eiweiß g | KH g | Fett g | Eisen mg | Zink mg | Mg mg |
|---|---|---|---|---|---|---|---|
| 1/1 | 2212 | 69 | 406,2 | 29,9 | 8,2 | 8,3 | 165 |
| 2/3 | 1475 | 46 | 270,8 | 19,9 | 5,5 | 5,6 | 110 |
| 1/2 | 1106 | 34,5 | 203,1 | 14,9 | 4,1 | 4,2 | 82 |
| 1/3 | 738 | 23 | 135,4 | 10 | 2,7 | 2,8 | 55 |
| 1/4 | 553 | 17,3 | 101,5 | 7,5 | 2 | 2,1 | 41 |

## 5. Andere Topfmenge oder andere Zutat

Skaliert wird **pro Zutat**: Menge × Wert/100 g. Gleiche Zutaten im gleichen Verhältnis → identisch mit linearer Skalierung. Der Unterschied zeigt sich erst bei geänderten Verhältnissen:

| Variante | kcal | Eiweiß g | Eisen mg | Vit. B12 µg |
|---|---|---|---|---|
| Referenz 500 g + 5 Eier | 2212 | 69 | 8,2 | 4,8 |
| 300 g Reis + 5 Eier | 1464 | 54 | 6,7 | 4,8 |
| 500 g Reis + 8 Eier | 2418 | 88 | 10,9 | 7,6 |
| 250 g Reis + 3 Eier (halber Topf, „mehr Ei“) | 1140 | 37,7 | 4,5 | 2,9 |
| 500 g Reis, ohne Ei | 1870 | 37,5 | 3,7 | 0 |

Proportionales Hochrechnen („Topf × 0,6“) würde bei der zweiten und dritten Zeile Eiweiß, Eisen und B12 falsch liefern — genau dafür braucht es die Zutatenliste mit Gramm.

## 6. Datenqualität und Grenzen

- **Reis (USDA 169758, unangereichert):** nur eine Quelle, kein Web-Gegencheck. Vitamin A, B7, Jod und Biotin sind nicht erfasst → bei „Topf gesamt“ stammen diese Werte nur vom Ei.
- **Ei (BLS):** Herstellerangabe pro 100 g Inhalt. Omega-3 160 mg/100 g gesamt (ALA/EPA/DHA nicht getrennt).
- **Nicht berücksichtigt:** Garverluste, Öl/Butter/Salz (Natrium steht daher nur aus den Rohzutaten), Wasseraufnahme.
- **Bekannter Katalogfehler (behoben mit #106):** `basmati_reis_roh`/`jasmin_reis_roh` hatten kcal 177 statt ~354, weil ein USDA-Nullwert mit dem Web-Wert gemittelt wurde. Parboiled war nicht betroffen.
- Genauigkeit: Katalogwerte sind Tabellenmittel; reale Reis-/Eisorten streuen um etwa ±10–15 %.

## 7. Verwendung als Testfall

Dieser Topf dient als feste Referenz für Tests der Topf-Berechnung (`tests/pots-ingredients.test.mjs`): Σ(Gramm × pro-100-g) muss die Tabelle in Abschnitt 2/3 auf Rundungsgenauigkeit treffen.

