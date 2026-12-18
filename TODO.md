# Fuel — TODO

> Stand: 2026-12-18. Erledigtes steht in `docs/archive/TODO-2026.md`.

## Arbeitsregeln

- Prod ist Firebase (`vos-fuel.web.app`), nicht der lokale Dev-Server.
- Deploy nur über die Pipeline bzw. nach ausdrücklicher Freigabe; lokales Staging mit `pnpm run deploy:local`.
- In dieser Datei stehen nur offene Punkte (`- [ ]`) und offene Entscheidungen. Erledigtes wandert ins Archiv.

## Offen

### P1 — iOS-Login Fuel Mini Apps

- [ ] Diagnose: Fuel Mini Apps schlagen beim Login auf iOS fehl, Fitness Mini Apps nicht. Login-Pfad, Auth-Konfiguration und Universal-Links beider Apps vergleichen; Befund dokumentieren, Fix-Vorschlag folgen lassen. *(Quelle: Home-TODO 2026-11-07)*

### Omega-3

- [ ] Fettsäurebelege pro Quelle/Etikett, Plausibilitätsprüfung gegen Gesamtfett, gezielte Korrektur belegter Fehlprofile. *(Details: `OMEGA3.md`)*

### Foto-Scanner (Jakob)

- [ ] Firebase App Check live prüfen: Web-App-Registrierung, Zuordnung des Site-Keys für die Hosting-Domains, Enforcement, gültige Tokens. CI-Variable ist gesetzt und im Live-Bundle nachgewiesen; Projektzugriff per gcloud hier nicht nutzbar.
- [ ] Auf Jakobs Gerät abnehmen: echte Kamera sowie Firebase-/App-Check-Scan. Bundle und CI sind geprüft.

### Töpfe

- [ ] „Nochmal kochen“ mit Mengen-Regler (25–200 %) im Pots-Tab: Umsetzung in Arbeit, Tests laufen wegen Modulpfad noch nicht (siehe unten).

## Offene Entscheidungen

- **v3 → v4 Rollout:** Es ist nicht entschieden, welcher Endpoint zuerst von v3 auf v4 wechselt.
- **Datenmigration:** Der v3-Store (File + SQLite) → Postgres fehlt. Vor der Migration Datenbesitzer, Tabellen/Felder und Rückweg inventarisieren; Laufzeitdaten erst nach gesonderter Freigabe verändern.
- **Postgres** (in den Backend-Repos zu klären): ob ein Postgres-Container läuft, ist nicht verifiziert; `deploy.sh` setzt für `fuel-python.service` noch die SQLite-Datei als `DATABASE_URL`.
- **Deploy-Ziel v4:** `/opt/fuel-python` ist im `deploy.sh` implementiert; ob es ein Produkt-Einstieg wird, ist offen.
- **v4-Produkt-Einstieg:** kein öffentlicher Einstieg. Vor einem Wechsel Frontend und API im Zielpfad Ende zu Ende prüfen.

## Architektur-Kurzreferenz

- **Dieses Repo (fuel-dev)** = nur Frontend-App (React/Vite) inkl. Kataloge, Deploy-Skripte und Mini-Apps. Kein Backend-Code mehr im Repo.
- **Node-Backend** (Fastify, früher `src/server/`): ausgelagert nach `~/dev/backend/fuel`. Dev-Scripts rufen `../backend/fuel/server.mjs` auf.
- **Frontend-Zweig v4** (früher `frontend/`): `~/dev/fuel-frontend`, pausiert.
- **FastAPI v4** (früher `backend/`): läuft in VitalOS unter `/api/fuel/*` auf `:8000`; `fuel-python.service` (:4000) ist deaktiviert.
- Offene Punkte zu Postgres und `docker-compose` gehören in die Backend-Repos, nicht hierher.
- Historie der Migration und Stände: `RESULTS.md`, `docs/archive/TODO-2026.md`.
