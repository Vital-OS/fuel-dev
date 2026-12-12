# Fuel — Free / Premium: Entscheidungs-Anleitung (#81)

Status: **Entscheidungsvorlage für den Owner** — noch keine freigegebene Policy. Kein Preis, kein Paywall-Versprechen.

## Schritt 1 — Ist-Stand inventarisiert (verifiziert im Code, master `8b8624a`)
Es gibt **kein Entitlement-/Abo-System** im Code. Der einzige Schalter ist `AI_ENABLED` (`src/client/lib/aiAvailability.js`): KI ist im **Store-Build aus** (Datenschutz/Data Safety: keine Nutzerdaten an KI-Dienste), in Web/Dev an.

KI-gated UI-Einstiege heute (alle über `AI_ENABLED` bzw. Vision/Scan):
- Log: AI Meal Logger (Freitext), ScannerModal (Teller-Foto/Barcode mit Vision), Journal-Abgleich „Mit Log abgleichen"
- Küche: Kassenbeleg-Scanner, Rezept-Vorschläge, Vorrats-/Einkaufs-AI
- Supplements: Katalog-Schätzung (z. B. „Magnesium 200 mg abends")
- Micros-/Frontdoor-Anteile mit KI-Unterstützung

**Kern-Features ohne KI** (heute schon da): manuelles Loggen, Katalog, **Meal Reuse „Vom Vortag übernehmen" (#78)**, **Portionen skalieren (#79)**, Historie, Notizen, Töpfe, Scanner (Barcode ohne Vision im Store-Build).

## Schritt 2 — Entscheidungsfrage (Owner)
Welche der KI-Features sind Premium-Kandidaten, welche bleiben gratis?

| Vorschlag (Hypothese) | Free | Premium-Kandidat |
| --- | --- | --- |
| Manuelles Loggen, Katalog, Historie, Notizen | ✅ | |
| Meal Reuse + Portion Scaling (#78/#79) | ✅ | |
| Barcode-Scan (Open Food Facts, ohne KI) | ✅ | |
| KI-Freitext-Logger, Teller-Foto, Beleg-Scan, Rezept-Vorschläge, Katalog-Schätzung, Journal-Abgleich | | ✅ KI-Mehrwert |

## Schritt 3 — Regeln, die jede Entscheidung erfüllen muss
1. Der 50→70-g-Wiederverwendungsflow braucht **keinen KI-Request und kein Abo** (bereits umgesetzt — Reuse/Scaling sind reine Formular-Logik, siehe `mealReuse.js`/`portionScaling.js`).
2. Bekannte Nährwerte skalieren deterministisch; **fehlende Werte bleiben unbekannt (null), nie 0** (getestet in `tests/portion-scaling.test.mjs`).
3. Eigene Historie bleibt immer zugänglich; bestehende Daten werden nicht gesperrt.
4. Unbekannte Nährwerte werden als „unbekannt" gekennzeichnet (UI zeigt „?"/leere Felder, nie erfindet es 0).
5. Store-Build bleibt KI-frei (Datenschutz-Zusage) — Premium-KI gilt für Web/Cloud-Pfade.
6. Abstimmung mit VitalOS Observe/Operate vor Festlegung (separater Termin).

## Schritt 4 — Umsetzung nach Entscheidung (Checkliste)
- [ ] Gewählte Grenze oben in der Tabelle markieren und diesen Abschnitt auf „Policy" umstellen (Status-Zeile ändern).
- [ ] Produkttexte (docs/product/index.html) anpassen: nur freigegebene Funktionen als verfügbar, KI-Features als Premium/Warteliste.
- [ ] Falls Premium technisch umgesetzt wird: Entitlement-Check **neu** einführen (heute nicht vorhanden) — eigener Issue, inkl. Firestore-Entitlement + UI-Gate; `AI_ENABLED` bleibt davon unberührt.
- [ ] Review: Produkttext + konkrete Freigabegrenzen gegen diese Regeln prüfen.

## Schritt 5 — Offene Fragen an den Owner
1. Sind alle KI-Einstiege (Liste oben) Premium-Kandidaten — oder einzelne gratis (z. B. Barcode-Scan jetzt schon gratis)?
2. Soll es überhaupt ein Abo geben, oder „KI als Einmalkauf/Credits"?
3. Gilt die Grenze auch im Store-Build (dort ist KI eh aus) — oder nur Web?
