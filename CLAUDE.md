# CLAUDE.md

> **Node-Backend ausgelagert (2026-11-04):** `server.mjs` und Server-Code liegen in `~/dev/backend/fuel` / `~/dev/fuel-frontend`. Dev-Scripts (`dev`/`start`) rufen `../backend/fuel/server.mjs` auf; Server-Doku in dessen `CLAUDE.md`. Dependencies dort pflegen, nicht hier.

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Philosophy: Ernährung als Religion im Vitaltraining

```
VITALTRAINING (Der eine Gott — The Ultimate Authority)
│
└─ ERNÄHRUNG (Die Religion — Nutrition Philosophy & Practice)
   │
   ├─ DU (Lernender/Coach)
   │  └─ Focus: Ausbildung, Weisheit, Ernährungsprinzipien
   │
   ├─ nutrition-agent (Der Prophet — Technical Guardian)
   │  ├─ Kernaufgabe: Deine Ausbildung unterstützen
   │  │  (Protokolle, Daily Logging, Reporting, Analysis)
   │  └─ Technische Verantwortung: fuel-dev
   │     → Erkennt: "fuel-dev braucht Feature X"
   │     → Schreibt Tickets für fuel-dev-coding-agent
   │     → Du machst dich NICHT um Technisches Gedanken
   │
   └─ fuel-dev (Der Tempel — Where It Happens)
      ├─ Zwei Channels: **local** (Fastify, /opt/fuel) + **cloud** (Firebase PWA)
      ├─ Fastify API + SQLite + File-based Data (local channel, VITE_APP_MODE=coach)
      ├─ Firebase/Firestore (cloud channel, VITE_APP_MODE=client — vos-fuel.web.app)
      └─ Komponenten
         ├─ Meal Catalog (individuelle JSON-Files lokal / Firestore cloud)
         ├─ Supplements Catalog (catalog.yaml im Repo / Firestore cloud)
         ├─ Food Search (Open Food Facts Proxy lokal / Catalog-Suche cloud)
         ├─ Micros Tracking (DACH-Referenzwerte, Wochenheatmap)
         ├─ Journal (Freitext-Notizen)
         └─ Gemini Integration (Makro- + Mikroschätzung, nur lokal)
```

**The Model: Clear Separation of Concerns**

| Wer | Was | Fokus |
|-----|-----|-------|
| **Du** | Lernst Ernährung, machst Protokolle, ißt bewusst | Ausbildung & Weisheit |
| **nutrition-agent** | Unterstützt deine Ausbildung, erkennt technische Lücken, schreibt Tickets | Technische Probleme lösen |
| **fuel-dev-coding-agent** | Implementiert Tickets, baut Features | Code & Funktionalität |

---

## Project Overview

**Fuel Centre** (`fuelctx`) ist ein Nutrition-Tracking-PWA für Coaches — mit zwei Channels:

| Channel | Stack | Build-Mode | Deployment | Daten |
|---------|-------|------------|------------|-------|
| **local** | Fastify + SQLite + File-JSON | `VITE_APP_MODE=coach` | Port 9000 Dev / 7000 Prod (`/opt/fuel`) | `~/.aos/fuel/` |
| **cloud** | Firebase Hosting + Firestore | `VITE_APP_MODE=client` | [vos-fuel.web.app](https://vos-fuel.web.app) | Firestore (per User) |

Beide Channels teilen sich **dieselbe React-Codebase** in `src/client/` — Unterschied liegt nur im Build-Mode + Runtime-Detection via `isCloud()` in `src/client/lib/api.js`.

**Ports:**
- Dev: 9000 (`~/dev/backend/fuel/server.mjs` → `src/server/app.mjs`; Scripts hier rufen `../backend/fuel/server.mjs`)
- Vite dev: 5173
- local Prod: 7000 (static, `fuel.service`; Legacy-Unit `fuel-v2.service` am 2026-08-28 restlos entfernt)
- v4 (Python/FastAPI, `backend/` hier + UI in `~/dev/fuel-frontend`): Standalone-Dev optional auf :4000; lokal eingebunden in VitalOS auf :8000 unter `/api/fuel/*`. `fuel-python.service` ist seit 2026-10-29 deaktiviert; Firebase bleibt der Produkt-Einstieg.
- cloud: `https://vos-fuel.web.app`

**Data location (local):** `~/.aos/fuel/` (via `AOS_FUEL_DATA_DIR`)
**Data location (cloud):** Firestore — Collections `nutrition/{uid}/logs`, `supplements/{uid}/logs`, `users/{uid}/meta`
**Catalogs:** Im Repo unter `catalogs/` (git-tracked, local); Firestore `nutrition/{uid}/meta/catalog` (cloud).
Katalog: lokal ist Master **solange der lokale Server läuft** — jeder Katalog-Save pusht den kompletten
Stand per Merge (`pushNutritionCatalog`, `firestore-admin.mjs`). Server offline → Firestore ist einzige
Instanz; Cloud-Änderungen werden beim nächsten Push gemerged statt überschrieben (Fix 2026-07-31, vorher
`merge:false`-Overwrite).

### Firestore-Sync

Die beiden Sync-Engines (`fuel-sync.service`, `scripts/sync-daemon.mjs`, `firestore-admin.mjs`) liegen in `~/dev/backend/fuel`; Beschreibung (Stand 2026-09-07) dort in `CLAUDE.md`.

## Quick Start

```bash
pnpm install
pnpm run dev          # nodemon + vite dev (Port 9000 + 5173)
pnpm run build:local  # Vite build → coach mode (für /opt/fuel)
pnpm run build:cloud  # Vite build → client mode → dist-firebase/
pnpm run prod         # node ../backend/fuel/server.mjs (PORT 7000 Prod / 9000 Default; Desktop-Prod aus /opt/fuel)
pnpm start            # bare server: node ../backend/fuel/server.mjs Port 9000
pnpm run ui:dev       # Vite dev only (kein Backend)

# Deploy
pnpm run deploy:local   # ./deploy.sh — rsync + build + systemctl restart
pnpm run deploy:cloud   # build:cloud + firebase deploy --only hosting:client (LIVE auf vos-fuel.web.app)
pnpm run deploy:preview # build:cloud + 24h-Preview-Channel + Telegram-Link (scripts/deploy-preview.mjs)
./deploy.sh            # direkt (= deploy:local)

# Sync
pnpm run cloud:push   # lokale Cloud-Payloads → Firestore
pnpm run cloud:pull   # Firestore → lokale Dateien
pnpm run cloud:watch  # ../backend/fuel/scripts/firestore-sync.mjs Watch-Modus
pnpm run catalog:sync -- <uid> # echter Catalog-Sync: nur fehlende oder neuere Items
```

**Auto-Deploy via pre-push Hook (seit 2026-07-30 aktiv, trunk-basiert seit 2026-11-30):** `.githooks/pre-push` (`core.hooksPath=.githooks`) prüft bei jedem direkten Push auf `master`, ob relevante Dateien (`src/`, `public/`, `index.html`, `vite.config*`, `package.json`, `firebase.json`, `firestore.rules`) im Diff sind — wenn ja, läuft automatisch `pnpm run firebase` (= `build:cloud` + `deploy:firebase`) **vor** dem Push. Fehlschlag bricht den Push ab (kein halb-deployter Stand). Umgehen mit `git push --no-verify`, falls explizit gewünscht. Ein Push auf `dev` promoted nicht mehr nach `master` und spiegelt kein Staging; der Hinweis im Hook verweist auf PRs gegen `master`. Der reguläre Live-Deploy läuft in der CI (`deploy-master.yml`). Lokales Staging weiter von Hand mit `pnpm run deploy:local`.

---

## Architecture

### Backend / SQLite / Micros

Fastify-Server, `nutrition.db` (better-sqlite3) und Micros/DACH liegen in `~/dev/backend/fuel` (`server.mjs` → `src/server/app.mjs`; Doku dort in `CLAUDE.md`). In diesem Repo gibt es kein `src/server/` mehr.

### Frontend

**Classic** (`public/index.html`) — Legacy, weiter mitserved
- Vanilla HTML PWA, kein Build-Schritt
- SW: cache-first für Assets, network-first für API
- Kein Offline-Write-Through

**local channel** (`src/client/main.jsx` + Vite, `VITE_APP_MODE=coach`)
- React 18, TailwindCSS 3, TanStack Query, FullCalendar, Recharts, Zod, Zustand
- Tabs: **Dashboard · Food · Big Calendar · Journal · Supplements · Mikros · Setup**
- `Mikros`-Tab: Wochenheatmap (letzte 8 KW, Zeilen = Mikronährstoffe, Farbe = % DACH)
- Ruft direkt lokales Fastify-Backend an (Port 9000 dev / 7000 prod)

**cloud channel** (`src/client/main.jsx` + Vite, `VITE_APP_MODE=client`)
- Gleiche React-Codebase wie local channel — Deployment-Modus wird per `isCloud()` erkannt
- `src/client/lib/api.js` — Cloud-Aware-Abstraction: leitet alle Reads/Writes je nach Hostname zu Fastify-Backend oder Firestore-SDK
- `src/client/lib/db.firestore.js` — Firestore Data Layer (Multi-User, per UID)
- `src/client/lib/firebase.js` — Firebase Init + Auth (Google Sign-In)
- Firestore Collections: `nutrition/{uid}/logs`, `nutrition/{uid}/meta/catalog`, `nutrition/{uid}/journal`, `supplements/{uid}/logs`, `supplements/{uid}/meta/catalog`, `users/{uid}/meta/settings`
- AI Logger (lokales Gemini-Backend) → nur im local channel sichtbar (kein Backend in cloud)
- `dist-firebase/` → Firebase Hosting (vos-fuel.web.app)

### Gemini Scripts (Python)

| Script | Was |
|--------|-----|
| `gemini-compose` | Gericht aus wger-Zutaten zusammensetzen + Makros |
| `gemini-estimate` | Makros für Freitextbeschreibung schätzen |
| `gemini-micros` | Mikronährstoffprofil für Mahlzeit schätzen (→ `meal_micros`) |

API-Key: `~/.env/fuel.env` (`GEMINI_API_KEY`, `GEMINI_MODEL=gemini-2.5-flash`)

### Nährwert-Schätzung: Haiku-CLI zuerst, Gemini als Fallback (seit 2026-07-23)

`fuel/gemini.py:estimate_nutrition()` ruft nicht mehr direkt Gemini, sondern zuerst
`fuel/claude_cli.py:call_claude()` — ein Subprocess-Call auf die lokal installierte
Claude Code CLI (`claude -p <prompt> --model claude-haiku-4-5-20251001
--allowedTools WebSearch`, `stdin=DEVNULL`). Der Prompt weist Haiku bei erkannter
Marke an, per WebSearch die offizielle Herstellertabelle zu suchen, statt zu
schätzen. Nur wenn die CLI fehlt (`shutil.which("claude")` → None), fehlschlägt
oder kein valides JSON liefert, fällt der Code auf den bisherigen
Multi-Key-Gemini-Pfad (`call_gemini()`) zurück — Gemini bleibt vollständiger
Fallback, kein Feature-Verlust.

**Warum `--allowedTools WebSearch` zwingend ist:** ohne dieses Flag nutzt Haiku im
`-p`-Headless-Modus kein WebSearch (Tool-Permission-Gate greift auch non-interaktiv).
`--permission-mode bypassPermissions` funktioniert technisch, wird aber vom
Claude-Code-Auto-Mode-Classifier als riskant geblockt — nicht nötig, das gezielte
`--allowedTools WebSearch` reicht für diesen Use-Case.

### Katalog-Verifikation: `fuel-catalog-verify` (wöchentlich, optional)

`fuel/catalog_verify.py` (`python3 -m fuel.catalog_verify --limit N`, Default
`N=20`) scannt `catalogs/nutrition/meals/*.yaml` nach `source: gemini`
(unverifiziert) und lässt Haiku+WebSearch pro Eintrag nach der offiziellen
Herstellertabelle suchen. Bei Treffer wird die YAML-Datei direkt korrigiert
(`kcal`/`protein`/`carbs`/`fat`/`yield_g` neu berechnet, `source: manual`, `notes`
mit Quelle). Kein Treffer → Eintrag bleibt unverändert (kein blindes Überschreiben).
`source: manual`-Einträge gelten als bereits verifiziert und werden nie erneut
angefasst.

Regel seit 2026-07-23 (User-Vorgabe): Katalog-Einträge sollen, wann immer eine
offizielle Quelle auffindbar ist, auf diese umgestellt werden statt auf einer
Gemini-/Haiku-Schätzung zu verbleiben.

**systemd — aktiv seit 2026-07-23:** Units liegen unter
`deploy/systemd/fuel-catalog-verify.{service,timer}` (Symlinks in
`~/.config/systemd/user/`), Timer läuft wöchentlich Montag 04:00
(`Persistent=true` — holt verpasste Läufe beim nächsten Boot nach). Status prüfen:
```bash
systemctl --user list-timers fuel-catalog-verify.timer
journalctl --user -u fuel-catalog-verify.service -n 50
```
Deaktivieren falls nötig: `systemctl --user disable --now fuel-catalog-verify.timer`.

### CLI Tools

**`./fuel`** (Python/Typer)
- `fuel log melatonin`, `fuel today`, `fuel week`
- Supplement-Logs nach `~/.aos/fuel/supplements/logs/YYYY-MM-DD.json`
- Supplement-Catalog: `catalogs/supplements/catalog.yaml`

**`./fuel-log.zsh`** — Quick TUI für Meal-Eingabe

---

## Build & Deploy

### local channel (aktueller Desktop-Entry-Point: v3/Node)
```bash
pnpm run dev          # nodemon + vite; watches src/ + ../backend/fuel
pnpm run build:local  # Vite → ./opt-fuel target (VITE_APP_MODE=coach)
pnpm run prod         # PORT=7000 HOST=0.0.0.0 → ../backend/fuel/server.mjs
pnpm run deploy:local # = ./deploy.sh — rsync → dependency install → systemctl restart
./deploy.sh          # Bash deploy script (siehe unten)
fuelctl local deploy # Python-Wrapper, ruft deploy.sh
```

**`deploy.sh`** macht aktuell zweistufig: `staging` synced dieses Repo plus Backend aus
`$FUEL_BACKEND_DIR` (Standard `~/dev/backend/fuel`) nach `~/.local/fuel`; `prod`
synced von dort nach `/opt/fuel` (optional Node). Der frühere Parallelbetrieb
`fuel.service` + `fuel-python.service` (`backend/` + damals `frontend/`) ist seit
2026-10-29 abgeschaltet — FastAPI-Router laufen in VitalOS auf :8000; das
pausierte Vite-Frontend liegt in `~/dev/fuel-frontend`. `deploy.sh prod`
deployed nur noch den optionalen Node-Server und deaktiviert eine vorhandene
alte `fuel-python.service`-Unit.

**Environment Variables (local):**
- `PORT` (default 9000)
- `HOST` (default 127.0.0.1)
- `AOS_FUEL_DATA_DIR` (default `~/.aos/fuel`)
- `FUEL_STATIC_DIR` (default `./public`)
- `FUEL_BUILD_DIR` (default `/opt/fuel`)
- `FUEL_VITE_ORIGIN` (für Vite-Proxy in dev)

### cloud channel (Firebase PWA)
```bash
pnpm run build:cloud  # VITE_APP_MODE=client → dist-firebase/
pnpm run deploy:cloud # build:cloud + firebase deploy --only hosting:client
pnpm run cloud:push   # Lokale Cloud-Payloads → Firestore (../backend/fuel/scripts/firestore-sync.mjs)
pnpm run cloud:pull   # Firestore → lokale Dateien
pnpm run catalog:sync -- <uid> # echter Catalog-Sync für nutrition/supplements
pnpm run deploy:preview # 24h-Preview-Channel + Telegram-Link
```

**Firebase Config:** `src/client/lib/firebase.config.js` — Project: `fitness-aos` (Hosting-Site: `vos-fuel` → vos-fuel.web.app, Alias `fuel-vos`). Das frühere Projekt `fuel-aos` ist abgelöst — alle VitalOS-Apps deployen ins gemeinsame Projekt `fitness-aos`, unterschieden per Hosting-Site.

**Umzug 2026-11-13:** Haupt-App liegt auf Site **`vos-fuel`** (Target `client`, https://vos-fuel.web.app, kanonisch laut `~/vitalos/docs/HOSTING-TARGETS.md`). `fuel-vos` ist nur noch Alias (Target `alias`, `hosting/fuel-vos-alias/`): `index.html` leitet mit Pfad/Query/Hash auf vos-fuel weiter, `sw.js` ist ein Kill-Switch für installierte PWAs (Cache leeren, abmelden, Fenster umleiten). Kein Firebase-301, weil der auch `/sw.js` umleiten würde und alte PWAs dann nie ein Update bekämen. `deploy-master.yml` deployt `hosting:client,hosting:alias`. Google-Login auf vos-fuel braucht die OAuth-Redirect-URI `https://vos-fuel.web.app/__/auth/handler` im Web-Client von `fitness-aos` (Owner, Cloud Console).
**Live-Sites (2026-10-26):** `fuel-vos` (Target `client`) wird von der vitalos-Pipeline ("Deploy Fuel PWA") bedient; **`fuel-os`** (Target `fuelos`, https://fuel-os.web.app) ist das Ziel von `.github/workflows/deploy-master.yml` (Push auf `master`, nackter Checkout). Achtung: auf `fuel-os` lag bis 2026-10-23 eine andere App ("Fuel OS", vitalos-Branch `fuel-os-ernaehrungsplaene`) — der erste master-Deploy ersetzt sie (Rollback über Firebase-Hosting-Versionen). `fuelos-web` ist eine dritte, ältere Site ohne Pipeline.
**Auto-Deploy:** `.githooks/pre-push` deployt automatisch bei Push auf `master`, wenn relevante Dateien im Diff sind (Details siehe oben) — daneben bleiben `deploy:cloud` / `deploy:preview` für manuelle/Preview-Deploys.

### Android (Capacitor 8 / Native Preview)
```bash
pnpm run build:android  # Baut natives Bundle (build:local) & Debug-APK via Gradle/Capacitor
pnpm run run:android    # Deployt direkt auf Android-Gerät/Emulator
pnpm run native:sync    # Nur cap sync (nach manuellem build:local)
pnpm run native:android # Öffnet das Android-Projekt in Android Studio
```
**JDK:** Temurin 21 (`~/.local/share/jvm/jdk-21`), gepinnt in `android/gradle.properties` via `org.gradle.java.home`.
**SDK:** `/home/alpha/Android/Sdk` — in `android/local.properties` (gitignored).
**App-ID:** `at.vitalos.fuel` · **Build-Mode:** `VITE_APP_MODE=coach` (= `build:local`).
Gradle-Daemons nach dem Build stoppen: `cd android && ./gradlew --stop`

**24h-Preview (`deploy:preview`):** `scripts/deploy-preview.mjs` deployt einen Preview-Channel (24h gültig) und schickt den Link per Telegram (`@aos_fitness_bot`, Creds aus `~/.env/fitness.env`). Läuft lokal; denselben Preview baut bei `dev`-Push auch die CI (`.github/workflows/preview-dev.yml`, **nackter Checkout dieses Repos** — kein vitalos-Meta-Repo, keine Submodule, `target: client`). Das geht, seit Fuel **keine Imports aus Nachbar-Repos** mehr hat (2026-10-26: Journal-Tab entfernt, `useSwipeToDismiss` als eigene Kopie in `src/client/hooks/`, toter `lib/db/index.js`/`@fitness-db`-Re-Export und alle Sibling-Aliase aus den Vite-Configs entfernt, `preserveSymlinks` weg). Neue Cross-Repo-Imports nicht wieder einführen — sonst bricht der Standalone-Build (Test: Repo ohne Nachbarn kopieren, `pnpm install --frozen-lockfile && pnpm run build:cloud && pnpm run build:local`). Deaktivierte CI-Workflows liegen in `.github/workflows.disabled/`.

### Branch-Modell (dev / master)

`~/fuel-dev` und `~/vitalos/fuel-dev` sind **dasselbe Git-Repo** (geteilte Git-DB unter `~/vitalos/.git/modules/fuel-dev`):

| Checkout | Branch | Rolle |
|---|---|---|
| `~/fuel-dev` (home, Worktree) | `dev` | Entwicklung — hier wird committet |
| `~/vitalos/fuel-dev` (Submodule des vitalos-Superprojekts) | `master` | Produktions-Stand |

Flow: auf `dev` entwickeln → `pnpm run deploy:preview` (24h-Link testen) → wenn OK, Merge `dev` → `master` → `pnpm run deploy:cloud`. Beide Branches liegen auf GitHub (`dev` seit 2026-07-05 gepusht — davor existierte er nur lokal, daher der Eindruck „kein dev-Zweig").

---

## Code Structure

```
fuel-dev/                         ─── App-Frontend + Kataloge + Deploy (dieses Repo)
├── src/
│   ├── client/                   ─── Frontend (React, Vite) ───────────────────
│   │   ├── main.jsx              React entry, Tabs, Layout, Auth
│   │   ├── store.js              Zustand: activeTab, activeDate
│   │   ├── styles.css
│   │   ├── views/                Dashboard, Log/Food, Micros, Calendar, …
│   │   ├── components/
│   │   ├── hooks/
│   │   └── lib/                  api.local.js / api.cloud.js, Firebase, Firestore
│   └── shared/                   ─── Geteilt (client hier; Symlink in fuel-backend)
│       ├── config/               constants.mjs, dach.mjs
│       └── utils/
├── catalogs/                     nutrition/meals + supplements/catalog.yaml
├── public/                       Classic vanilla PWA (legacy)
├── backend/                      Python/FastAPI (v4-Router; Dist aus fuel-frontend)
├── bin/                          fuel, fuelctl, fuel-devctl, …
├── deploy.sh                     staging → ~/.local/fuel; prod → /opt/fuel (+ Backend)
├── scripts/                      dev-runner, stamp-solo, deploy-preview, …
└── vite.config.js

Nachbar-Repos (nicht in diesem Tree):
~/dev/backend/fuel/               server.mjs, src/server/, Sync-/Push-Scripts
~/dev/fuel-frontend/              pausierter Vite-Zweig (ex-frontend/), Dist für Python
```
Server-Routen/Services: siehe `~/dev/backend/fuel/CLAUDE.md` und `AGENTS.md` („Ausgelagerte Teile").

---

## Common Tasks

**Neues Meal in Katalog:**
```bash
# Via API (speichert als catalogs/nutrition/meals/{id}.json)
http POST :9000/nutrition/catalog item[name]="Mein Gericht" item[kcal]:=500 ...

# Via compose (wger + Gemini)
http POST :9000/nutrition/compose description="Hähnchen mit Reis" save_catalog:=true
```

**Mahlzeit loggen:**
```bash
http POST :9000/nutrition/log meal[description]="Eierspeise Freiland" \
  meal[catalog_id]=meal_eierspeise_freiland meal[kcal]:=627 meal[protein]:=44 \
  meal[carbs]:=2.2 meal[fat]:=49.4
```

**Neues Supplement:**
```bash
http POST :9000/supplements/catalog name=Magnesium dose=400 unit=mg
fuel log magnesium
```

**DACH-Referenzwerte anpassen:** `src/config/dach.mjs`

**Neuen Nutrition-Endpoint:** in `~/dev/backend/fuel` (nicht hier)
1. Route in `src/server/routes/nutrition/` als eigenes Plugin
2. In `src/server/routes/nutrition/index.mjs` registrieren
3. Service in `src/server/services/`

---

## Nutrition Agent Skill

**Invoke with:** `/nutrition-agent`

- Protokolle generieren (7-Tage / 14-Tage)
- Daily Logging koordinieren
- Weekly Mikro-Reports lesen
- Tickets für fuel-dev schreiben wenn Feature fehlt

See `~/.claude/agents/nutrition-agent.md` for full definition.

---

## Open / Planned

- **Tab-Modularisierung:** `main.jsx` ist zu groß — Tabs als eigene Lazy-geladene Module, Tab-Config als Array of `{ key, label, icon, component }`
- **Chunk-Splitting:** Build-Warning "Some chunks are larger than 500 kB" — dynamische Imports für FullCalendar, Recharts, etc.
- **Offline write-through (cloud):** POST-Queue via IndexedDB (Vorbild: `~/core4-dev/public/offline-queue.js`) für Firebase-Mode
- ~~**systemd-Unit umbenennen:** `fuel-v2.service` → `fuel-local.service`~~ — erledigt 2026-08-28: `fuel-v2.service` restlos entfernt, `fuel.service` ist alleiniger v3-Prod-Service.
- **v3/v4-Konsolidierung:** Fuel-FastAPI ist lokal in VitalOS auf :8000 komponiert; der separate Prod-Dienst `fuel-python.service` ist deaktiviert. Firebase bleibt der Produkt-Einstieg.
- **`v2/` archiviert:** liegt in `~/.archive/fuel-dev-v2-2026-06-17/` für ggf. Referenz
- **CLI `fuel meal`:** schreibt via `/nutrition/log` (statt nur Supplements)
- **Export-Endpoint:** `GET /nutrition/export?from=&to=` → CSV (lokal)
- **Firestore-Sicherheitsregeln:** Production-ready Rules für `nutrition/{uid}` und `supplements/{uid}`
- **Klienten-Auth Multi-User (lokal):** `/c/<id>/nutrition/…` Route bereits vorbereitet

---

## Architektur-Richtung: fuel_agent/ (Stand 2026-07-02)

### Dual-Channel = zwei verschiedene Apps, eine gemeinsame UI

**Coach (local)** und **Client (cloud)** sind konzeptuell zwei getrennte Produkte:

| | Coach (local) | Client (cloud) |
|---|---|---|
| User | Du (Coach, Desktop) | Klienten (Mobile PWA) |
| Backend | Python `fuel_agent/` → Fastify (→ ablösen) | Firebase/Firestore |
| Data | `~/.aos/fuel/` (SQLite + JSON) | Firestore Collections |
| AI | Gemini (lokal, Python) | — |
| Auth | keins (single-user) | Google Sign-In |
| Build | `VITE_APP_MODE=coach` → `@api` → `api.local.js` | `VITE_APP_MODE=client` → `@api` → `api.cloud.js` |

Gemeinsam ist nur `src/client/` UI (Views, Hooks, Components) — kein Backend-Code, kein Firebase-SDK im Coach-Build, kein Fastify-Code im Cloud-Build.

### fuel_cli/ → fuel_agent/ (Referenz: fitness-dev)

`fitness-dev` hat denselben Weg bereits abgeschlossen:
- `fitness_cli/` + standalone Scripts → `fitness_agent/` Python-Package
- Node.js `server.mjs` → `fitness_agent/server.py` (FastAPI + static serving)
- Catalog-Pipeline, Gemini, wger — alles in `fitness_agent/`

**fuel-dev ist auf demselben Pfad, aber noch nicht am Ziel:**

| Was existiert | Ziel |
|---|---|
| `fuel_cli/` (catalog, gemini, compose, log, http) | → `fuel_agent/` umbenennen |
| `bin/gemini-*` Standalone-Scripts | → in `fuel_agent/gemini.py` integrieren |
| Fastify in `~/dev/backend/fuel` (`server.mjs`) | → dort halten; Python wächst daneben, kein Doppel-Code hier |
| `fuel_routes.yaml` | bleibt als SSOT für Endpoints |

**Prinzip: kein Doppel-Code.** Jede Catalog-Logik, jede Gemini-Integration, jede Datei-Op gehört einmal in `fuel_agent/` bzw. `fuel-backend`. Der Fastify-Server proxied oder ruft `fuel_agent/` auf — er dupliziert keine Logik.

### @api Alias-Split (bereits umgesetzt)

```
src/client/lib/
├── api.local.js   ← Coach: reines fetch() zu Fastify, kein Firebase-Import
└── api.cloud.js   ← Client: reines Firestore, kein Fastify-Import
```

`vite.config.js` + `vite.config.cjs` wählen per `appMode` welche Datei gebündelt wird. Firebase-SDK kommt nie in den Coach-Build.

---

## Dispatcher

Jedes neue Skript/Tool in diesem Repo gehört als Option in den zentralen Dispatcher — nicht als loses Standalone-Script.
Bei Bash vs. Python: Python bevorzugen. Deps: `typer` + `loguru` + `gum`-Fallback für TUI.
Referenz-Implementierung: `~/aos-dev/bin/bridge-devctl menu`

| Dispatcher | Typ | Funktion |
|---|---|---|
| `bin/fuel` | python3 | **Domain CLI** — direkter File-Zugriff auf `~/.aos/fuel/`, HTTP-Fallback via `fuel_cli/http.py` |
| `bin/fuel-devctl` | python3 | **Stack-Controller** (start/stop/status/logs/build) — Node-Server `:9000` |
| `bin/fuelctl` | python3 | **Universal-Controller** (dev/local/cloud/sync/catalog) — wraps fuel-devctl |

`bin/fuel` = Day-to-day Logging + Abfragen — liest direkt aus `~/.aos/fuel/nutrition/` und `~/.aos/fuel/supplements/logs/`. Kein laufender Server nötig.
`bin/fuel-devctl` = reiner Service-Controller. Neues Server-Tool → hierher.
`bin/fuelctl` = höherer Wrapper (deploy, cloud, echter catalog-sync, catalog-server).

### HTTP-Fallback-Modul

`fuel_cli/http.py` — sauberes Python-Modul (`import fuel_cli.http as _http`).
Wird von `bin/fuel` via `_try_http()` aufgerufen wenn direkte File-Lese fehlschlägt.
Ziel: Fastify-Server `:9000` (env: `PORT`).

```python
from fuel_cli import http as _http
_http.nutrition_log(date)       # GET /nutrition/log?date=YYYY-MM-DD
_http.supplements_log(date)     # GET /supplements/log?date=YYYY-MM-DD
_http.daily(date)               # GET /nutrition/daily/<date>
```

---

## Mini-Apps (seit 2026-10-16)

Vier Fuel-Tabs sind als eigene installierbare Apps veröffentlicht — Muster wie `vos-training`/`vos-atlas` in fitness-dev (ein Repo, ein Modus je App, kein Fork):

| Tab (`VITE_SOLO`) | Site / URL | Hosting-Target | Icon-Farbe |
|---|---|---|---|
| `log` | `vos-fuel-log` → https://vos-fuel-log.web.app | `log` | orange, Teller |
| `supplements` | `vos-fuel-supplements` | `supplements` | lime, Kapsel |
| `micros` | `vos-fuel-mikros` | `mikros` | rosa, Molekül |
| `report` | `vos-fuel-protokoll` | `protokoll` | himmelblau, Protokollblatt |

- **Build:** `pnpm run build:solo` (alle) bzw. `build:solo:log|supplements|micros|report` → `dist-solo-<tab>/`. `routes.js` bündelt bei `VITE_SOLO` nur den einen Tab, `src/client/SoloShell.jsx` ist die schlanke Shell (Login-Pflicht, Tagesnavigation, Update-Button), `vite.config.cjs` schreibt nach `dist-solo-<tab>`.
- **Stamp:** `scripts/stamp-solo.mjs <tab>` = `stamp-sw.mjs` + `@vos/mini-app-shell` (Splash, Manifest, Titel „<App> - VitalOS", Icons; vendored unter `scripts/mini-app-shell/`, Quelle `~/vitalos/packages/mini-app-shell`, aktualisieren per `node ~/vitalos/packages/mini-app-shell/cli.mjs vendor scripts/mini-app-shell`) und räumt Haupt-App-Icons/`*.bak` aus dem Output. Konfig je App: `mini-app.json`.
- **Icons:** `solo-icons/<tab>/`, erzeugt von `pnpm run solo:icons` (`scripts/solo-icons.py`, rsvg-convert, PNGs eingecheckt).
- **Deploy:** `pnpm run deploy:solo:<log|supplements|mikros|protokoll>`. Die volle App heißt im Hosting jetzt Target `client` (Site `vos-fuel`, Alias-Target `alias` = `fuel-vos`): `deploy:firebase`/`deploy:cloud`/`deploy-preview.mjs` nutzen `--only hosting:client`; ein nacktes `firebase deploy --only hosting` würde alle sechs Targets deployen (`client`, `fuelos`, vier Mini-Apps). Mapping Target→Site in `.firebaserc`.
- **Auth:** Firebase-Auth-Domains (`vos-fuel-<x>.web.app` + `.firebaseapp.com`, 8 Einträge) sind im Projekt `fitness-aos` eingetragen (2026-10-16, Identity-Toolkit-Admin-API). Neue Mini-App ⇒ Domain dort ergänzen, sonst scheitert der Google-Login. App Check ist für Firestore/Auth/ML `UNENFORCED`; reCAPTCHA-v3-Key-Domains sind nicht per API prüfbar.
- **Release-Grenze:** `fuel-release` aktualisiert nur den `fuel-app`-Pointer; `deploy-fuel.yml` baut und deployt nur `hosting:client`. Die Mini-Apps bleiben stabile Fallback-Sites und werden nur einzeln manuell mit `pnpm run deploy:solo:<x>` veröffentlicht.

> **Mini-Apps: kein CI-Deploy (Entscheidung 2026-10-16).** `vos-fuel-log|supplements|mikros|protokoll` sind stable-prod-/Fallback-Apps. Es gibt bewusst keine GitHub-Actions-Deploys dafür (auch nicht per Pointer-Bump in vitalos); deployt wird nur manuell mit `pnpm run deploy:solo:<x>`.

### Service Worker ist generiert (seit 2026-10-16)

- `public/sw.js` gibt es nicht mehr (archiviert: `docs/archive/sw.fuel-main-v1.js`). Der SW entsteht beim Build aus `mini-app.json` → App `fuel` und dem Template aus `@vos/mini-app-shell` (`node scripts/mini-app-shell/cli.mjs sw <outDir> --app fuel`): `build:local` (→ `dist`), `build:cloud`/`stamp:sw` (→ `dist-firebase`) und alle `build:solo:*` (`stamp-solo.mjs`). `stamp-sw.mjs` wird nicht mehr aufgerufen.
- Fuel-spezifisch bleibt in **`scripts/fuel-sw-extra.js`** (wird angehängt): Push (FCM-Payload), Supplement-Quick-Actions (`quick-yes` loggt, `snooze` hält 30 min zurück; lokal `/supplements/log` + `/push/snooze`, in der Cloud die Functions `quickLogSupplement`/`snoozeSupplement` mit `Authorization: Bearer` und dem Firebase-ID-Token, das `swAuthBridge.js` an den SW gibt; ohne Token oder bei 401 öffnet der SW die App auf `#supplements/{datum}/{aktion}/{ids}`, die App führt die Aktion nach dem Login einmal aus) und der eigene `notificationclick` (im Template per `notificationClick:false` abgeschaltet).
- Verhalten gegenüber früher: API-Pfade (`/health /coach/ /fuel/ /nutrition/ /supplements/`) weiter netz-first mit Cache-Rückfall; sonstige Same-Origin-GETs cache-first mit Laufzeit-Cache, offline ohne Treffer weiter Netzwerkfehler (`assetFallback:"none"`). **Geändert:** Seitenaufrufe (`index.html`) sind jetzt netz-first (Update kommt sofort) statt cache-first; Nicht-GET-Anfragen laufen am SW vorbei (vorher durchgereicht — gleiche Wirkung); `activate` räumt nur Caches `fuel-*` auf.
- **Änderungen am SW-Verhalten** in `mini-app.json`/`fuel-sw-extra.js` machen und prüfen mit `node scripts/mini-app-shell/cli.mjs parity --app fuel --old docs/archive/sw.fuel-main-v1.js --ignore Navigation,POST` (0 Abweichungen erwartet; spielt 30 Szenarien online/offline + Install/Activate/Messages). Der Push-/Quick-Action-Teil ist dort nicht abgedeckt — Smoke-Test siehe RESULTS.md 2026-10-16 (lokal/Cloud/Base-Pfad), echter Push auf dem Gerät weiter ungetestet.
- Pre-Push-Trigger deckt `mini-app.json`, `scripts/mini-app-shell/`, `scripts/fuel-sw-extra.js` ab.
- **Splash der Haupt-App (seit 2026-10-16):** `build:local` (→ `dist`) und `build:cloud`/`stamp:sw` (→ `dist-firebase`) rufen `cli.mjs splash <outDir> --app fuel` (Splash + "Update wird geladen …"-Loader, Icon `./icons/icon-192.png`, Akzent aus `mini-app.json`). Die Solo-Apps bekommen ihn weiter über `stamp-solo.mjs`.

### Offline-Schreiben (Cloud-Build und Mini-Apps; Stand 2026-10-16)

- **Outbox** (`src/client/lib/cloudOutbox.js`, Einträge in `localStorage` je Konto): ohne Netz wird auf dem Gerät gespeichert, bei Reconnect/alle 15 s in Reihenfolge nachgeschrieben (`StorageStatus.jsx` zeigt Zustand, geblockte Einträge lassen sich verwerfen).
- **Arten** (`entry.kind`): `nutrition`/`supplements` (Tageslogs, Transaktion mit Operations-Quittung), **neu:** `catalog:nutrition`/`catalog:supplements` (Upsert/Löschen per ID), `notes` (Tagesnotiz), `micros` (Mikros-Schätzungen, Merge per `meal_name`). Reine Logik dazu in `cloudOutboxOps.js` (kein Firebase-Import, getestet); alle neuen Arten sind idempotent.
- **Ströme:** Logs behalten die globale Absichts-Reihenfolge (ein geblockter Log-Eintrag hält weitere Logs auf). Katalog (je Art), Notizen (je Tag) und Mikros blockieren sich nur untereinander — ein hängender Eintrag hält nichts anderes auf; der erste Fehler wird nach dem Durchlauf geworfen.
- **Lesen:** `getNutritionCatalog`/`getSupplementsCatalog`/`getNotes` rechnen offene Änderungen ein (`projectCloud*`) und fallen offline ohne Cache nicht um, wenn noch Einträge anstehen. Mikros werden nicht projiziert (Hintergrunddaten, UI lädt nach dem Flush neu).
- **Schreibpfade:** `api.cloud.js` → `submitCloudLog(...)` für Logs, Notizen, Kataloge, Mikros (Rückgabeformen unverändert, plus `queued: true`, wenn nur lokal gespeichert).
- **Grenzen:** (1) Der Flush läuft nur bei geöffneter App (`localStorage` ist im SW nicht lesbar) — kein Hintergrund-Sync bei geschlossener App; dafür wäre ein Umzug der Outbox nach IndexedDB + `sync`-Handler im SW nötig. (2) Der lokale Build (`api.local.js`, Fastify) hat weiterhin keine Warteschlange. (3) Direkte Firestore-Schreibzugriffe außerhalb von `api.cloud.js` (z. B. `deleteSupplementFromCatalog`, Wasser/Gewicht/Einstellungen) laufen nicht über die Outbox.
- Tests: `tests/cloud-outbox-ops.test.mjs`, `tests/cloud-outbox-kinds.test.mjs` (+ bestehende `cloud-outbox.test.mjs`); `pnpm run test:unit`.

### Optimistisches Speichern (Cloud-Build + Mini-Apps; Stand 2026-10-16)

- **Zwei Stufen:** (1) `api.cloud.js` quittiert Schreibaufrufe (Mahlzeiten POST/PATCH, Notizen, Kataloge, Mikros, Supplements) mit `background: true`, sobald der Befehl dauerhaft in der Outbox liegt — die Cloud-Transaktion läuft danach im Hintergrund. (2) Die Mutationen im Log-Tab patchen den Tages-Cache `["nutrition", date]` sofort per `lib/optimisticMeal.js::patchNutritionDay` mit demselben `changeLog` wie Outbox-Projektion und Transaktion (Hinzufügen mit vorab erzeugter ID, Ändern, Löschen, „Nochmal loggen"). Supplements haben das Muster schon (`views/Supplements/optimistic.js`).
- **Fehler:** Bei einem Fehler wird nur neu geladen (`reloadNutritionDay`), nie ein alter Snapshot zurückgeschrieben. Cloud-Fehler nach der Quittung erscheinen als geblockter Eintrag im `StorageStatus` („Fehlgeschlagene Änderung verwerfen"), nicht mehr als Fehler der Mutation.
- **Bewusst ohne optimistische Anzeige:** Verschieben einer Mahlzeit auf einen anderen Tag (zwei Tage betroffen), Wasser (patcht nach Antwort mit Fallback), AI-Logger, Frontdoor, FoodCatalog, HistoryView-Löschen — laufen über denselben Hintergrund-Pfad, zeigen aber erst nach dem Refetch.
- Tests: `tests/optimistic-meal.test.mjs` (6).


### Update 2026-10-25: Gemini zuerst, Haiku prüft

Reihenfolge in `fuel/gemini.py:estimate_nutrition()` umgedreht: Gemini schätzt zuerst (2–5 s),
danach prüft Haiku (`_verify_with_haiku`, Claude-CLI, Timeout 25 s) die Makros auf Plausibilität und
korrigiert sie bei Abweichung (Log-Warnung mit Begründung). Ist die CLI nicht nutzbar oder läuft in
den Timeout, bleiben die Gemini-Werte. Das WebSearch-Grounding für Markenprodukte entfällt im
Schätzpfad (Katalog-Verifikation bleibt bei `fuel-catalog-verify`).

## Töpfe-Tab (seit 2026-10-26, Cloud-Kanal)

Tab `pots` ("Töpfe", `cloudOnly` in `routes.js`): ein gekochtes Gericht wird als **Topf** angelegt (Name, Zutaten-Freitext, Gesamtmakros — optional per Vertex geschätzt, Prompt zwingt "Gesamtmenge, keine Einzelportion") und tagweise auf einer Timeline mit dem gegessenen Anteil versehen (¼ ⅓ ½ ⅔ ¾, "Rest", freie %-Eingabe; Summe über alle Tage ≤ 100 %).

- **Daten:** `users/{uid}/fuel_pots/{id}` (deployte Rules `users/{uid}/{document=**}` reichen, kein Rules-Deploy). Dokument: `{name, ingredients, cooked_on, macros, micros?, micros_meta?, components?, days: {"YYYY-MM-DD": {fraction, meal_id}}, owner_uid}`. Layer: `lib/db/firestore/pots.js`, reine Logik `lib/potsLogic.js` (Tests `tests/pots-logic.test.mjs`), Hook `hooks/usePots.js`, UI `views/Pots/`.
- **Verknüpfung zum Log:** Jeder Tagesanteil ist zugleich eine Mahlzeit im Tages-Log (`pot_id`, `pot_fraction`, skalierte Makros/Mikros, Beschreibung "<Name> (75 % vom Topf)") — so stimmen Dashboard/Mikros. Ablauf je Änderung: Topf speichern → Mahlzeit per `postJson`/`patchJson("/nutrition/log")` (läuft über die Outbox, optimistisch via `patchNutritionDay`). Wurde die Mahlzeit im Log-Tab gelöscht, wird sie mit frischer ID neu angelegt (Tombstone-sicher).
- **Bearbeiten:** Stift an der Topfkarte (Name/Zutaten/Gesamtwerte, optional neu per KI schätzen); schon geloggte Tagesmahlzeiten werden nachgezogen (`planRescale`), Mikros ohne neue Schätzung mit dem kcal-Verhältnis skaliert (`applyPotEdit`).
- **Log ↔ Topf:** Wird eine Topf-Mahlzeit im Log-Tab/in der Historie gelöscht, gibt `syncPotAfterMealChange` den Topf-Tag frei; beim Verschieben auf einen anderen Tag wandert der Eintrag mit (die Mahlzeit bekommt dabei eine neue ID, wird über `pot_id` + Anteil wiedergefunden). Nicht abgedeckt: nachträgliches Ändern der kcal einer Topf-Mahlzeit im Log-Tab (Topf bleibt bei seinem Anteil), "Rückgängig" im Frontdoor betrifft nur dort frisch geloggte Mahlzeiten. Persistenz-Logik mit Fake-Abhängigkeiten getestet: `lib/potsPersist.js`, `tests/pots-persist.test.mjs`.
- **Backup/Restore:** `backupFormat.js`/`cloudBackup.js` kennen `fuel-pot`, `fuel-pantry`, `fuel-receipt`, `fuel-shopping`, `fuel-deal`, `kitchen-settings` (additiv: bestehende Dokumente gewinnen; Topf-Anteile werden validiert, Summe ≤ 100 %).
- **Grenzen:** Topf-Dokumente laufen nicht über die Offline-Outbox (Firestore-Persistent-Cache puffert), kein lokaler Fastify-Kanal (Tab nur im Cloud-Build).

## Küche-Tab (seit 2026-10-26, Cloud-Kanal)

Tab `kitchen` ("Küche", `cloudOnly`) mit Subtabs **Einkauf** und **Vorrat** (`views/Kitchen/`, Hook `hooks/useKitchen.js`, reine Logik `lib/kitchenLogic.js` + Tests `tests/kitchen-logic.test.mjs`, Vertex-Aufrufe `lib/kitchenAi.js` nur bei Bedarf geladen, Daten-Layer `lib/db/firestore/pantry.js`).

- **Einkauf:** Bon-Foto oder Freitext → Vertex extrahiert Händler/Datum/Summe/Positionen → editierbare Review-Liste (Nicht-Lebensmittel abgewählt) → Vorrat + Verlauf, passende Einkaufszettel-Posten werden abgehakt. Das Foto wird nie gespeichert. Dazu Einkaufszettel, KI-Einkaufsempfehlungen, Aktionen-Panel, Verlauf.
- **Vorrat:** Schnell-Hinzufügen per Freitext, Liste nach Kategorie (±, "verbraucht", Ablauf-Hinweis), KI-Rezeptideen (3–5, Makros/Portion; berücksichtigt Ablaufdatum, `diet_type`/`intolerances`/`nutrition_goal`, Freitext-Wünsche; "im Vorrat" wird gegen den echten Vorrat geprüft).
- **Aktionen:** Es gibt **keine** echte Datenquelle für Händler-Angebote — keine erfundenen Angebote. Aktionen entstehen nur aus selbst eingelesenen Prospekt-Fotos/Texten (ohne Gültigkeitsdatum 7 Tage), abgelaufene werden ausgeblendet. Rezepte/Empfehlungen können sich darauf beziehen.
- **Daten:** `users/{uid}/fuel_pantry`, `fuel_receipts`, `fuel_shopping`, `fuel_deals`, `meta/kitchen` (deployte Rules reichen); `owner_uid` gestempelt, fremde Docs beim Lesen verworfen.
- **Offen:** abgehakte Zettel-Posten landen nicht automatisch im Vorrat; echte Vertex-Qualität (Bon-Erkennung) und UI sind noch nicht im Browser geprüft.
