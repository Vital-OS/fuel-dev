# Fuel Frame — Konzept und Verdrahtung

Stand 2026-12-27. Fuel Frame ist die Reflexion des Athleten zu seiner Ernährung: 5 feste Fragen, eine Domain (Fuel) statt aller vier AlphaOS-Domains. Ziel ist ein Baustein des Athletenportals, den der Coach lesen kann und der sich über die Zeit entwickelt.

## Die 5 Fragen

| Key | Frage |
|---|---|
| `whereNow` | Wo stehe ich aktuell mit meiner Ernährung? |
| `howGotHere` | Wie bin ich hierher gekommen? |
| `howFeel` | Wie fühle ich mich dabei? |
| `whatWorking` | Was funktioniert? |
| `whatNotWorking` | Was funktioniert nicht? |

Die Fragen stehen in `src/client/lib/fuelFrameLogic.js` (`FRAME_FIELDS`). Reine Logik ohne Firebase-Import, damit sie getestet und im Coach-Repo gespiegelt werden kann.

## Datenmodell

Beide Pfade liegen unter `users/{uid}/…`. Die deployten Rules (`match /users/{uid}/{document=**}`: Owner oder Coach) greifen, es ist **kein Rules-Deploy** nötig.

| Pfad | Inhalt | Schreiben |
|---|---|---|
| `users/{uid}/meta/fuelFrame` | **Entwurf**: die 5 Antworten + `updated_at`. Ein Dokument, wird überschrieben (entprellt, 800 ms nach dem Tippen, beim Verlassen der Ansicht geflusht). | Athlet |
| `users/{uid}/fuel_frames/{id}` | **Verlaufseintrag**, nie überschrieben: `answers` (5 Felder), `version`, `owner_uid`, `created_at` (Server), `created_at_iso` (Client). ID `frame_<UTC-Zeit>`, also nach Zeit sortierbar. | Athlet („Stand festhalten“) |

Entscheidungen:
- **Verlauf statt Überschreiben.** Der Entwurf bleibt der einzige veränderliche Stand. Festgehaltene Stände ändern sich nie, so lässt sich ablesen, wie sich Antworten entwickeln.
- **`created_at_iso` zusätzlich zur Server-Zeit.** Ein offline geschriebener Eintrag hat lokal noch keine Server-Zeit. Sortierung und Erinnerung nehmen zuerst die Client-Zeit.
- **`version`** (`FRAME_SCHEMA_VERSION = 1`) erlaubt später neue oder geänderte Fragen, ohne alte Einträge umzudeuten.
- **Nicht in `meta/settings`.** Dieses Dokument wird bei jedem fuel-Save komplett überschrieben.
- **Kein neues geteiltes Profilfeld.** Der Frame bleibt in eigenen Pfaden, daher greift die 3-Apps-Regel (fuel/fitness/vitalos) nicht.

## Sichtbarkeit

Athlet schreibt, Coach liest. Die Rules erlauben dem Coach Lesen und Schreiben; die Coach-Oberfläche liest nur. Der Athlet sieht seinen eigenen Verlauf direkt in der Setup-Card.

## Erinnerung

`frameStatus()` liefert den Zustand `empty`, `unsaved`, `current` oder `due`. Fällig ist ein neuer Frame nach `FRAME_REMIND_DAYS` (28) Tagen seit dem letzten Verlaufseintrag. Bisher zeigt die Card nur einen Hinweis. Eine Push-Erinnerung ist nicht gebaut.

## Verdrahtung

1. **Setup-Card** (`views/Settings/FuelFrameMap.jsx`): Entwurf, „Stand festhalten“, Hinweis, Verlauf mit Zähler der geänderten Antworten. *(umgesetzt)*
2. **Coachdeck / coach-dev**: Lesesicht je Klient (aktueller Entwurf, Verlauf, Änderungen). Ort: `src/app/src/views/Coach/` neben `ClientNutritionPlan.jsx`, Untertab-Registry `clientSubTabs.js`. *(offen)*
3. **Weitere Einbindung** (Briefing, Ziele, Profil): erst nach der Coach-Sicht. *(offen)*

## Offene Fragen

- Soll der Coach Einträge kommentieren können (eigener Pfad, nicht in den Athleten-Dokumenten)?
- Soll der Verlauf in den Cloud-Backup (`backupFormat.js`, Art `fuel-frame`) aufgenommen werden? Bisher sichert das Backup nur den Entwurf.
- Push-Erinnerung über die vorhandene FCM-Infrastruktur oder nur In-App?
- Lokaler Kanal (Fastify): Der Frame existiert nur im Cloud-Build, wie Töpfe und Küche.
