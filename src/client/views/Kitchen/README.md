# Küche · Einkauf und Vorrat

Ein Tipp im Artikelregal erzeugt einen offenen Einkaufszettel-Posten. Der Haken
setzt `done` und `done_at`. Erst **In den Vorrat** in Einkauf oder Vorrat
öffnet die Mengenprüfung. Nach Bestätigung erhalten die ausgewählten Posten
`stocked`. Abgewählte bleiben für später verfügbar. **Nachkaufen** erzeugt
einen offenen Posten derselben Kategorie und lässt den aktuellen Bestand
unverändert. **Verbraucht** entfernt den Vorratsposten.

Der Bon-Dialog zeigt schon abgehakte Treffer des Bon-Tages vor dem Speichern.
Pro normalisiertem Namen ordnet er höchstens einen solchen Posten zu. Offene
Folgekäufe bleiben dabei erhalten. Andernfalls gilt der bisherige Abgleich
mit offenen Posten. Der Vorrat fließt in Rezeptideen und Einkaufsberatung ein.
Rezeptzutaten, die fehlen, lassen sich dem Zettel hinzufügen. Ein Haken erzeugt
keinen Ernährungslog und zieht keine Zutaten ab.

## Speicherung und Wiederholung

`useKitchen.js` arbeitet über `db/firestore/pantry.js` mit `fuel_shopping`,
`fuel_pantry` und `fuel_receipts`. Firestore schreibt in Batches mit bis zu
400 Operationen. Die lokale Coach-API schreibt einzelne Dokumente und spiegelt
sie nach Firestore. Es gibt keine Transaktion über diese lokalen Einzelaufrufe.

Bei manueller Zettelübernahme merkt sich der Vorratsposten in
`shopping_transfers` die Kombination aus Zettel-ID und Abhakzeit. Scheitert
der Zettelschreibvorgang nach erfolgreichem Vorratsschreiben, erkennt die
erneute Prüfung am geladenen Bestand die schon addierten Mengen. Das gilt,
solange der betroffene Vorratsposten existiert. Eine erneute Übernahme nach
Wiederöffnen und Abhaken bekommt eine neue Kennung. Frühere bestätigte
Kennungen entfallen bei der nächsten manuellen Auffüllung des Postens.
Die Sperre für parallele Käufe gilt pro QueryClient. Sie koordiniert keine
verschiedenen Geräte. Bei einem abgebrochenen lokalen Bon-Import vor einem
erneuten Import Vorrat und Bon-Verlauf prüfen.

Tests laufen mit `node --test tests/kitchen-*.test.mjs tests/shopping-catalog.test.mjs`.
