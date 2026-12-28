# Inventur Vital-OS/fuel-dev (Stand 2026-12-28)

## App und Einstieg

- **App:** Fuel („Fuel Centre", Paket `fuelctx`), React/Vite-PWA zum Erfassen und Analysieren von Ernährung (`index.html:21`, `PRODUCT.md`).
- **Lücke:** `./repo/.dashboard/inventory.yml` fehlt. Die Einstiege habe ich deshalb selbst aus dem Code bestimmt. `./state/inventory.md` fehlt auch, daher gibt es keinen Verlauf. `./repo/apps/*/PRODUCT.md` und alle `views/**/AUDIT.md` fehlen ebenfalls. Es gibt nur das Root-`PRODUCT.md`, und die Inventur widerspricht ihm nicht.
- **Quellwurzel:** `src/client`. Einstieg ist `index.html:21` → `src/client/main.jsx`.
- **Router:** Es gibt keinen URL-Router. Die einzige Tab-Registry ist `TAB_CONFIG` in `src/client/routes.js:34`. `TabContent.jsx:6-14` rendert den Tab zum aktiven Key. `main.jsx:55-70,187-201` synchronisiert den Key mit dem Hash `#/tab/datum`.
- **Tab-Sichtbarkeit:** `main.jsx:226` filtert `localOnly`, `cloudOnly` und `cloudHidden`.
- **Frontdoor:** Beim Start ohne Hash-Tab öffnet `main.jsx:107,251-270` eine wählbare Frontdoor (`views/Frontdoor/frontdoors.js`).
- **Mini-Apps:** Mit `VITE_SOLO` bündelt `solo-main.jsx` / `SoloShell.jsx` nur einen Tab. Die Namen stehen in `mini-app.json`, laut `PRODUCT.md` heißen sie vos-fuel-log, -supplements, -mikros und -protokoll. In `routes.js` bündeln die Werte `log`, `food`, `recipes`, `catalog`, `history`, `report`, `supplements` und `micros` je einen Tab. Der Solo-Zweig in `SoloShell.jsx` kennt aber nur `log`, `supplements`, `micros` und `report` (`SoloShell.jsx:21-26`).
- **Host-Integration:** `main.jsx:34` und `vite.config.js:48` verweisen auf die VitalOS-Shell. Im Shell-Build (`MODE=firebase`) entfallen Dashboard und Settings (`routes.js:26,35,138`). `dist-federation/` enthält gebaute Chunks, ich habe sie nicht geprüft.

## Funktionen nach View

Stand-Skala: benutzbar · halb fertig · Gerüst · Idee. „benutzbar" heißt hier: Verdrahtung im Code vorhanden. Ich habe nichts ausgeführt, die Laufzeit ist unbelegt.

| Bereich | Einstieg / Nutzeraufgabe | Stand | Was fehlt | Beleg |
|---|---|---|---|---|
| Dashboard („Übersicht") | Tab `dashboard`, nicht im Shell-/Solo-Build. Tagesziele, Makro-Trend, heutige Mahlzeiten, Streak, Wasser, Fasten-Badge, KI-Schnelllog. | benutzbar | Solo- und Shell-Zugang entfällt bewusst. Laufzeit nicht verifiziert. | `routes.js:35-41`, `views/DashboardView.jsx:1-19` |
| Modul (Lernmodul) | Tab `training-module`, nicht im Store-Build. Kursinhalt zur Ernährungstrainer-Ausbildung, Fortschritt in localStorage, Sprung zu Log und Report. | benutzbar (statischer Inhalt) | Fortschritt nur lokal, kein Sync. Der Bezug zur Fuel-Kernaufgabe ist laut `PRODUCT.md` nicht genannt. | `routes.js:43-49`, `views/TrainingModuleView.jsx:8-16` |
| Fasten | Tab `fasting`. Fastentimer, Zustand in localStorage (Key aus UID). | halb fertig | Kein Firestore-Sync erkennbar (nur `getUidOrNull` für den Key). In `PRODUCT.md` nicht erwähnt. | `routes.js:50-56`, `views/FastingTimerView.jsx:3,17,51` |
| Log | Tab `log` (auch Solo `log`). Mahlzeit erfassen per Freitext, Katalog (`FoodSearch`), Scan (`ScannerModal`). Drei Listenlayouts (minimal, dashboard, timeline) über das Setting `log_view_mode`. | benutzbar | Datei mit 1017 Zeilen, Wartbarkeit offen. `VERTEX_AI_ROADMAP.md` liegt daneben, die Vorhaben darin sind unbelegt. | `routes.js:57-63`, `views/Log/LogView.jsx:13-19,86-87,498,524,696-732` |
| Frontdoors | Startscreen vor dem Tab, wählbar im ersten Start (`FrontdoorChooser`) und im Setup (`FrontdoorCard`). Varianten: Tap Board, Shutter (Foto), Tagesfaden (Freitext/Diktat), Klassisch. Bei Shutter und Tagesfaden ohne KI (Store-Build) greift `FrontdoorUnavailable`. | benutzbar | Bei Store-Build ohne KI nur Tap Board und Klassisch. | `main.jsx:20-22,251-270`, `views/Frontdoor/frontdoors.js:14-50`, `views/Settings/SettingsView.jsx:10,28` |
| Food („Lebensmittel") | Tab `food`. Gerichte-Katalog plus unkuratierter Verlauf („Inbox"), Gericht auf aktiven Tag loggen. | benutzbar | `food` und `catalog` rendern dieselbe Komponente `FoodCatalog`. Der Unterschied ist nur `showHistory`. | `routes.js:67-73`, `views/FoodView.jsx:4-9`, `views/Food/FoodCatalog.jsx:6` |
| Katalog | Tab `catalog`. Gerichte-Katalog ohne Verlauf (persönlich, Makros/Mikros pro Portion). | benutzbar | Der Datenbestand muss laut `PRODUCT.md` bereinigt werden (Duplikate, offen seit 2026-12-05). | `routes.js:100-106`, `views/CatalogView.jsx:6-11`, `PRODUCT.md` (Abschnitt „Offen") |
| Rezepte | Tab `recipes`. Rezept aus Komponenten bauen (`FoodSearch`) und per `postJson` als Katalogeintrag speichern. | benutzbar | Kein eigener Rezeptspeicher, nur Katalogeintrag. Der Pfad „Rezept → fehlende Zutaten → Einkaufszettel" aus `PRODUCT.md` ist hier nicht verdrahtet. | `routes.js:93-99`, `views/RecipeBuilder/RecipeBuilder.jsx:5-6,85-92,185` |
| Töpfe | Tab `pots`, nur Cloud. Gekochten Topf als Gericht anlegen und tagweise festhalten, wie viel gegessen ist. | benutzbar | Der Tab fehlt im lokalen Build (`cloudOnly`). Die Historie gleicht Töpfe bei Mahlzeitenänderung ab. | `routes.js:74-82`, `views/Pots/PotsView.jsx:3-4`, `views/History/HistoryView.jsx:5` |
| Küche: Einkauf | Tab `kitchen`, nur Cloud, Subtab Einkauf. Einkaufszettel, Kassenbon-Scan (`ReceiptScanner`), Aktionen (`DealsPanel`, nur mit KI). | benutzbar | Der Bring!-Benchmark (Autocomplete, Regal-Gruppierung) ist nicht geprüft. Die statische Regal-Checkliste habe ich nicht gefunden. | `routes.js:83-92`, `views/Kitchen/KitchenView.jsx:9-12`, `views/Kitchen/ShoppingTab.jsx:14,17,319,333` |
| Küche: Vorrat | Subtab Vorrat. Bestand mit Ablaufstatus, KI-Rezeptvorschläge, Textparser für Vorrat. `onCooked` springt zu Töpfe. | benutzbar | Der Weg „Zettel erledigt → Vorrat" (StockTransfer) ist in der Subtab-Logik nicht belegt. | `views/Kitchen/PantryTab.jsx:4-10`, `views/Kitchen/RecipeSuggestions.jsx:8`, `views/Kitchen/KitchenView.jsx:44` |
| Historie | Tab `history` (auch Solo). Tageskarten, Wochen, Mahlzeiten ändern oder löschen und den Topf nachziehen. | benutzbar | Die Datei `views/HistoryView.jsx` ist nur ein Re-Export. | `routes.js:107-113`, `views/HistoryView.jsx:1`, `views/History/HistoryView.jsx:5,8` |
| Protokoll (Report) | Tab `report` (auch Solo). 7-/14-Tage-Ernährungsprotokoll, Druck/PDF über `window.print()`, Daten über `/nutrition/log`. | benutzbar | Hängt am Coach-API-Endpunkt. Ob er in jedem Build erreichbar ist, ist unbelegt. | `routes.js:114-123`, `views/Report/NutritionReportView.jsx:4,166` |
| Supplements | Tab `supplements` (auch Solo). Tagescheckliste, Wochen-Tracker, Schnelllog, eigener Katalog, Editor, Erinnerungen, Statistik. | benutzbar | Eine Doku liegt in `SUPPLEMENTS-APP.md` (Repo-Root), nicht gegen den Code abgeglichen. | `routes.js:124-130`, `views/SupplementsView.jsx:5-16,20` |
| Mikros | Tab `micros` (auch Solo). Wochenheatmap gegen DACH-Referenzwerte, Detail-Modal. Mit KI: Lücken ergänzen (`MicrosEstimator`) und `MicrosAiCoach`. | benutzbar | Die KI-Teile entfallen im Store-Build (`AI_ENABLED`). | `routes.js:131-137`, `views/MicrosView.jsx:9-14,152-163` |
| Setup | Tab `settings`, nicht im Shell-/Solo-Build. Account, Profil, Anamnese, Frontdoor, Ziele, Push-Erinnerungen (FCM), Backup, Version, Systemstatus, `FuelFrameMap`. | benutzbar | Laufzeit nicht verifiziert. | `routes.js:138-144`, `views/Settings/SettingsView.jsx:1-39` |
| Dev | Tab `dev`, nur lokale Builds (`localOnly`). Zeigt Coach-API-Gesundheit und Mirror-Status, löst Mirror-Sync aus. | benutzbar (nur Entwicklung) | In Cloud- und Firebase-Builds absichtlich nicht gebündelt. | `routes.js:145-154`, `views/Dev/DevView.jsx:7,57,63,72` |

## Nicht erreichbare oder unklare Views

| Datei | Befund | Beleg |
|---|---|---|
| `views/Micros/MicrosView.jsx` (21 Zeilen) | Verwaist. `routes.js:15` importiert `views/MicrosView.jsx`, nicht diese Datei. Ein Treffer in der Import-Suche fehlt. Sie ist die ältere Fassung: `MicrosGrid` ohne Props, Legende. | `routes.js:15`, `views/Micros/MicrosView.jsx:1-21`, `views/MicrosView.jsx:9` |
| `views/Micros/MicrosSuperfoodRadar.jsx` (416 Zeilen) | Verwaist. Keine Import-Zeile im Quellcode gefunden, nur der eigene Export. Ob es Gerüst für das „Smart Radar" in `MICROS_AI_ROADMAP.md` ist, ist unbelegt. | `views/Micros/MicrosSuperfoodRadar.jsx:223,282`, `views/MicrosView.jsx:9-14` |
| `views/HistoryView.jsx`, `views/SettingsView.jsx` | Keine Verwaisung, nur Einzeiler-Re-Exporte auf die Unterordner-Views. | `views/HistoryView.jsx:1`, `views/SettingsView.jsx:1` |
| `Food` und `Katalog` | Beide Tabs zeigen dieselbe Komponente, die Rollen überlappen. `PRODUCT.md` nennt nur „zwei Kataloge" (Gerichte und Einkauf), keinen Food-Tab. | `views/FoodView.jsx:4`, `views/CatalogView.jsx:6` |
| Solo-Keys `food`, `recipes`, `catalog`, `history` | `routes.js` bündelt diese Tabs bei den passenden `VITE_SOLO`-Werten. `SoloShell.jsx` und `mini-app.json` kennen nur `log`, `supplements`, `micros` und `report` (`mini-app.json` nur die ersten drei geprüft). Ob es dafür Mini-App-Builds gibt, ist unbelegt. | `routes.js:67,93,100,107`, `SoloShell.jsx:21-26`, `mini-app.json:13-40` |
| `dist-federation/` | Enthält gebaute Chunks u. a. `CalendarView-*.js` und `JournalView-*.js`. Dazu gibt es in `src/client/views` keine Quelle. Entweder ein Altbestand oder ein Build aus anderem Repo. | `dist-federation/` (Verzeichnisliste), `src/client/views` |

## Änderungen seit letzter Inventur

Entfällt: `./state/inventory.md` existiert nicht (erste Inventur).
