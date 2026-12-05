# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Der Owner (Daniel) als Privatnutzer UND Store-Nutzer der Produkt-Variante (prod) — beide gleichwertig, nach Owner-Entscheidung 2026-12-05. Beide teilen denselben Quellcode, aber getrennte Firebase-Projekte/Accounts (docs/UNIFIED-PRODUCT.md, „Owner-Klarstellung 2026-11-11"). Nutzungskontext: DACH, de-AT, Alltags-Ernährung mit Fokus auf Nährstoffe und Trainingsziele; Logging passiert situationsgebunden (Tagesfaden, Diktat, Foto, Katalog).

## Product Purpose

Fuel erfasst, was gegessen wird — Freitext, Katalog, Foto/Bon — und analysiert es per KI (Gemini) in Makros und Mikronährstoffen. Erfolg heißt laut Owner: **Verhaltensänderung first** — die App existiert, um das Essen zu verbessern; die Daten (inkl. Mikros) sind das Steuerinstrument, nicht der Selbstzweck. Das Eier-Statement des Owners (2026-12-05) ist dafür das Leitbild: Eier als wichtigstes Lebensmittel und „größtes Mysterium an Inhaltsstoffen" — mitunter der Grund, warum die App existiert.

## Positioning

KI-Analyse heimischer Lebensmittel im DACH-Kontext (de-AT, Rohgewicht-Logik, Markenprodukte gegen echte Herstellerangaben via wöchentlicher Haiku-Verifikation), offline-tolerant als PWA mit durable Outbox. Bring! ist der UX-Benchmark für den Einkaufszettel; das eigene Gerichts-Logging bleibt der Alleinstellungsanspruch.

**Ontologie (Owner-Statement 2026-12-05):** Fuel ist die tägliche Ernährungs-Notiz als Logger/Tracker — wie Fitness die tägliche Fitness-Notiz und Relax ebenso. Die gemeinsame Grundlage aller User-Apps sind journal-dev und die VitalOS-Shell; sie verkörpern das smarte Logging, das Fuel vorlebt. Langfristig („wenn es richtig gut funktioniert") ist fuel-dev nur noch eine besondere Ernährungs-Maske — Shell oder Wrapper um journal-dev, denn Journal ist im Kern die tägliche Notiz. Coach ist die Backdoor-Shell um das Ganze: täglicher Zugang zu den Daten aller User und Bedienung der C-Suites.

## Operating Context

- **Cloud-first**: App läuft via Firestore (Optimistic Save + Offline-Outbox mit Replay/Receipts); Konnektivität darf das Logging nie blockieren.
- Coach-API (Fastify-Backend) läuft auf Google Cloud Run (Dockerfile, seit 2026-12-04); Local-Coach-Modus bleibt als zweiter Kanal.
- Lokale Entwicklung: `pnpm dev` (nodemon, Backend + Vite), `pnpm dev:vite` (Frontend auf :9001); App-Alltag ist Cloud — lokale Server sind Verifikationswerkzeug, kein Ziel.
- Standalone-App deployt via CI von `master` (Hosting `client`); Mini-Apps (`vos-fuel-*`) nur manuell. Shell-Integration über Meta-Repo-Submodule `apps/fuel`.

## Capabilities and Constraints

- **Zwei Kataloge, eine Identität** (Owner-Entscheidung 2026-12-05): Gerichte-Katalog (persönlich, auto-kuratiert aus Logs, Makros/Mikros pro Portion) und Einkaufs-Katalog (statische Regal-Checkliste ohne Nährwerte) bleiben getrennt; geteilt ist die Lebensmittel-Identität über matchKey-Faltung (Mengen, Plural, Umlaute, Synonyme). Kein Merge der Datenstrukturen.
- Die Brücke zwischen beiden Welten läuft über den Vorrat: Einkauf → Bon/Vorrat, Rezept → fehlende Zutaten → Einkaufszettel, Zettel erledigt → Vorrat (StockTransfer).
- Bring!-Benchmark für den Einkaufszettel-Tab: Katalog-Antippen, Autocomplete, Regal-Gruppierung, „Zuletzt gebraucht".
- Feature-Freeze Fitness/Fuel/Relax/Plan bis 2027-02-07 — Ausnahme: ausdrückliche Owner-Weisung.
- **Offen (2026-12-05)**: Cleanup des Katalog-Datenbestands (historische Duplikate wie „Käsleberkäsesemmeln"-Varianten und „Hohes C" ×2) — Analyse + Merge-Plan vor Anwendung, Eier-Gruppe mit besonderer Sorgfalt; Produkte-Strategie V1.3.0 als Rahmen (Meta-Repo).

## Brand Commitments

Deutsch (de-AT), Du-Form, sachlich-knapp. Namen: Fuel; Mini-Apps vos-fuel-log/supplements/mikros/protokoll.

## Evidence on Hand

- `catalogs/` (lokaler Katalog-SOT), `tests/` (198 Unit-Tests, pure Logik wie kitchenLogic/shoppingCatalog).
- Reale Owner-Nutzung als primärer Nachweis (Tagesfaden-Logs, Katalog-Historie in Firestore) — keine externen Nutzerdaten, keine Testimonials; nichts dergleichen darf erfunden werden.
- Produkte-Strategie V1.3.0 (Owner-Abnahme 2026-11-08) im Meta-Repo als strategischer Rahmen.

## Product Principles

1. **Verhaltensänderung first** — bei Zielkonflikten gewinnt das Feature, das Essen verbessert; Vermessen ist Mittel zum Zweck.
2. **Eine Lebensmittel-Identität, getrennte Kataloge je Job** — essen (Portionen, Nährwerte) und einkaufen (Checkliste) sind verschiedene Aufgaben mit derselben Namens-Faltung.
3. **Logging scheitert nie an Konnektivität** — Optimistic Save, Offline-Outbox, Pending-Eintrag als Sicherheitsnetz.
4. **Private und Store-Variante gleichwertig** — gleiche Quelle, getrennte Datenwelten.
5. **DACH-Realität** — de-AT, heimische Produkte, Rohgewicht-/Mengenlogik statt US-Defaults.
