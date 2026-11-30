# 2026-11-13 — AL: tooling:biome Format-Fix portal.mjs (Check CI Blocker 43346864382)

- `scripts/portal.mjs` mit `@biomejs/biome@2.6.6` formatiert.
- `Tooling (Biome format scripts/)` und `pnpm test` lokal grün verifiziert; Check-Rot (Run 43346864382) behoben für Auto-Promote dev→master.

## 2026-11-12 — CI: Gemini + Merge-Agent wiederhergestellt

- Restored: gemini-ci-repair.yml (Owner: volle Automatisierung, nicht Abräumen)
- Simplicity = dünne neue Komplexität, nicht bestehende Auto-Schienen killen.

## 2026-11-11 — CI Simplicity: remove Gemini/Merge-Agent

- Removed: gemini-ci-repair.yml
- Spine bleibt: Check → automerge-pr (Dependabot) → automerge (dev→master) → Deploy.
- Owner: complexity only in vitalos/prod (CI.md Kopf).

- 2026-11-10: chore(deps) — `motion-dom`/`motion-utils` Specifier an `framer-motion@14.10.1` angeglichen (Lockfile-Drift).

## 2026-11-11 — AL 14:40: c545486f Teilergebnis Push

- Rebase + Push AL-Docs-Stack `a87a883..304f20b` → origin/dev; `scripts/portal.mjs` dirty unberührt; Check(Fuel) 43031353430 success; Org-Task c545486f done. Details: `AL-LOG.md`.

## 2026-11-11 — AL 02:40: 6a0eeebc Stabilitätswache

- AutoMerge 42937028208 / Live Deploy 42933573632 / Auto-Promote 42933573786 / Check(Fuel) 42933406817 — alle success; 0 Dep-PRs; Alerts 55 unverändert. Details: `AL-LOG.md`.

## 2026-11-10 — AL 14:40: 6a0eeebc Stabilitätswache

- AutoMerge 42824160354 / Auto-Promote 42777390161 / Live Deploy 42763823198 / Check(dev) 42763741419 — alle success; 0 Dep-PRs.
- Alerts-Zählung korrigiert: 55 open (1 critical / 24 high / 22 medium / 8 low). Task due → 2026-11-17. Details: `AL-LOG.md`.

## 2026-11-10 — Vite-8 Rolldown-Preload-Guard

- `fixRolldownPreloadMarker` in `vite.config.js` + `vite.config.cjs` (analog 6pack/skills/relax).
- Vorbeuge vor Capacitor-Lazy-Imports; Vite 8.3.6 bereits aktiv.

## 2026-11-10 — fuelctl/deploy: Fuel-API SOT = Coach :9150


- `fuelctl status` prüft zuerst Coach `/api/fuel/health`, VitalOS :8000 nur Fallback.
- `deploy.sh` Hinweis entsprechend; kein Extra-Host über VitalOS nötig.

# 2026-11-10

- FullCalendar raus: tote Big-Calendar-View + @fullcalendar/* Deps (weder Header-Cal noch Supplements).

- Vite 8: manualChunks as function + Firebase AI AgentPlatformBackend compat.

- 2026-11-10: chore(deps) major stack align — React 19 / Vite 8.3.6 / plugin-react 6.2.1 / Firebase 13 (age-safe pins, pnpm-workspace overrides).

## 2026-11-09 — deps: minor/patch Upgrades

- `npm-check-updates --target minor` + Lockfile; `packageManager` bleibt pnpm@11.3.0; `@firebase/util` ^1.12.1.

## 2026-11-09 — Node Tooling (Biome/knip/engines/smoke)

- `engines.node: >=22.13`, Scripts `tooling:biome|knip|check`.
- Check.yml: Biome format auf `scripts/`; knip report (continue-on-error).
- SSOT-Vorlagen: `~/vitalos/tooling/`.

## 2026-11-09 — Lockfile nach esbuild-Entfernung

pnpm-lock.yaml an package.json angeglichen (CI frozen-lockfile rot).

## 2026-11-09 — Remote-vitalos gelöscht; Pre-Push ohne vitalos-Deploy

`origin/vitalos` entfernt. Pre-Push: kein lokaler Firebase-Deploy mehr auf Branch vitalos; Reminder/Build auf `dev`.

## 2026-11-09 — Shell-Pin auf origin/master (CI/AGENTS)

CI: kein Auto-Vorspulen von `vitalos` mehr; Merge-Agent nur `master`; PR-Checks
auf `[master, dev]`. AGENTS Release-Weg: `dev → master` + Shell-Pin.

## 2026-11-09 — shared relative Imports (Staging-fix)

- `#shared`-Package-Imports entfernt (Runtime-package.json kennt die nicht).
- Client wieder `../../shared/...`; Stubs lokal, echte Dateien im Staging aus Backend.

## 2026-11-09 — shared SOT im Backend, keine Ordner-Symlinks

- `src/shared` nur noch Re-Export-Stubs; Vite `#shared` → `../backend/fuel/src/shared`.
- `deploy.sh` holt Shared aus dem Backend-Tree.

## 2026-11-09 — kein Backend-Symlink mehr

- Symlink weg; `fuel-devctl` zeigt auf `~/dev/backend/fuel/backend`.

## 2026-11-09 — Python-backend → ~/dev/backend/fuel/backend

- Poetry-Baum neben Node unter `backend/fuel/backend`; hier Symlink `backend`.

## 2026-11-09 — Python-backend/ bleibt (kein Subtree)

- Poetry-`backend/` wurde nicht nach `~/dev/backend/fuel` (Node) extrahiert.
- Wiederhergestellt nach Fehl-Aufräumversuch; siehe `docs/BACKEND-MOVED.md`.

## 2026-11-09 — Node-Backend-Pfad → ~/dev/backend/fuel

- Scripts/Docs/Deploy zeigen auf `../backend/fuel` (nicht mehr Sibling `fuel-backend`).
- Live-SOT im gemeinsamen Backend-Repo; alter Checkout archiviert.

# 2026-11-09 — AL: CLAUDE.md auf fuel-backend/fuel-frontend nachgezogen

- `CLAUDE.md`: Ports, Quick Start, Architecture, Code-Struktur, deploy.sh und Nutrition-Endpoint-Hinweise ohne lokales `src/server/`/`server.mjs`/`frontend/`; Verweise auf `~/dev/backend/fuel` und `~/dev/fuel-frontend`.
- `NEXT.md`: CLAUDE-/Docs-Punkte 2026-11-05 und 2026-11-04 abgehakt; Dependabot-Alerts und iOS-Abnahme bleiben offen.
- Details: `AL-LOG.md` 2026-11-09 (Nachmittag).

# 2026-11-09 — AL: AutoMerge-Stabilitätswache (Org-Task 6a0eeebc)

- Zwei grüne AutoMerge-Tage belegt (Runs 42551594703, 42531803443); Auto-Promote ebenfalls grün.
- Mo-Dependabot-Scan ohne neue PRs — kein PR-Merge-Beleg; Task annotiert, bleibt pending.
- Details: `AL-LOG.md` 2026-11-09.

# 2026-11-08 — Fuel-README und GitHub Pages

- README auf den aktuellen Repo-Zuschnitt aktualisiert: aktives Vite-Frontend von `fuel-backend`/`fuel-frontend` getrennt und veraltete Server-, API-, CLI- und Datenpfadbehauptungen entfernt.
- GitHub Pages aktiviert: Quelle `dev /docs`, Site `https://nimmsel23.github.io/fuel-dev/`; `docs/README.md` ist der Kleinbuchstaben-`index.html`-Einstieg.
- Root-`index.html` und beide Vite-Konfigurationen unverändert gelassen (`base: "./"`); der App-Einstieg bleibt Vite-kompatibel.
- Einordnung für die Org: dieses Muster ist der Pilot; Übertragung auf die übrigen Repos steht in `NEXT.md`.

# 2026-11-08 — Fuel-iOS-Login: doppelten Popup-Request und Auth-Domain korrigieren

- Vergleich mit `fitness-vos`: gleicher Popup-zuerst-/Redirect-Fallback-Flow; keine Sperre gegen parallele Anmeldeversuche.
- Ursache im Supplements-Live-Bundle: `FIREBASE_CONFIG` setzte wieder `fitness-aos.firebaseapp.com`, obwohl die Mini-App unter `vos-fuel-supplements.web.app` läuft.
- Mini-App-Deploy schreibt jetzt pro Target die passende `authDomain`; Fuel teilt einen laufenden Loginversuch und zeigt den Login-Status statt einen zweiten Popup-Request zu starten.
- Reale iOS-Abnahme bleibt offen; nach dem Deploy die installierte PWA vollständig schließen und neu öffnen, dann einmal den Google-Login testen.

# 2026-11-08 — Fuel-Mini-Apps als gezielte Dev-Releases

- Mini-App-Deploy läuft jetzt auch bei relevanten Änderungen auf `dev` direkt auf das jeweilige Firebase-Hosting-Target; Preview-Links gibt es für diese Apps nicht.
- Der Pfadfilter rollt nur betroffene App-Tabs aus. `api.local.js` (nur lokaler Dev-Modus) und reine Änderungen an diesem Workflow lösen nicht fälschlich alle Mini-App-Deploys aus.
- Für diese Veröffentlichung betreffen die bereits auf `dev` liegenden Quelländerungen Supplements und Micros; die vier Mini-Apps werden nicht pauschal neu deployed.

## 2026-11-07 — CI-Agent-Fix: gh pr list Feld korrigiert

- Journal-Run 42416606547 scheiterte vor Gemini: GitHub CLI meldete `Unknown JSON field: baseRepository`; `gh pr list` beendete den Analyse-Step mit Exit 1. Kein Gemini-API-Key-Fehler.
- `.github/ci-agent/repair.mjs` sucht PRs jetzt mit unterstützten JSON-Feldern und dem Head-Filter `nimmsel23:<branch>`. Fix auf `dev` in allen acht Modul-/Coach-Repos.
- CI-Checks der Reparaturcommits grün; Modul-Promotion/Live-Deploy grün, Journals Live-Deploy war beim Eintrag noch in Arbeit. Ein echter roter Gemini-Reparaturlauf bleibt als Abnahme offen.

## 2026-11-07 — GitHub-Pages-Doku vorbereitet

- `docs/README.md` als Jekyll-Landingpage ergänzt. Die Datei ist auf `/index.html` geroutet; GitHub-Pages-Quelle `dev /docs` muss noch in den Repository-Einstellungen geprüft bzw. aktiviert werden.

## 2026-11-07 — CI-Agent-Deploy-Routing und No-op-Ausgänge korrigiert

- Reale Modul-Deploy-/Preview-Workflownamen ergänzt; grüne Deploy-Läufe lösen keine Merges aus. Ohne sichere Quellreparatur endet der Agent ohne Commit.
- Tailwind-4- und Dependabot-Upgrades bleiben erhalten; Gemini schreibt keine Lockfiles um.
- Actions-Secrets und ein echter Fehler→Reparatur→Check→Deploy-Rundlauf sind noch zu verifizieren.

## 2026-11-07 — Gemini CI-Agent installiert

- CI-Agent fuer Check-Fehler, Dependabot-PRs und Merge-Konflikte ergänzt; Tailwind-/Paket-Upgrades bleiben erhalten.
- Quellreparaturen werden auf den betroffenen Branch geschrieben; Zielbranch-Reparaturen erhalten einen PR und werden erst nach gruenem Check gemergt.
- Gemini-API und `SYNC_TOKEN` muessen als Actions-Secrets vorhanden sein. Nachweis: erster erfolgreicher automatischer Reparatur- und Deploy-Lauf steht aus.

# CLAUDE.md: Backend-Abschnitte nach fuel-backend ausgelagert, dev gepusht (2026-11-05)

Folgearbeit zur Backend-/Frontend-Auslagerung vom 2026-11-04: Die Server-Doku sollte nicht mehr in `fuel-dev/CLAUDE.md` stehen, sondern im Repo, in dem der Code jetzt liegt.

- **`CLAUDE.md` (`460d3b1`)**: Hinweisblock „Node-Backend ausgelagert" unter dem Titel. Die Abschnitte Backend/SQLite/Micros und Firestore-Sync sind durch Kurzverweise auf `~/dev/backend/fuel` ersetzt.
- **`~/dev/backend/fuel/CLAUDE.md` (`75baef7`, neu)**: übernimmt die ausgelagerten Server-, SQLite-, Micros- und Sync-Engine-Beschreibungen.
- **Push**: `dev` nach `origin/dev` (`1159aba..84f8cfd`, 4 Commits, darunter `460d3b1`; die übrigen sind `84f8cfd` AI-Hinweis in Produkt-Builds und zwei Portal-Docs-Commits). Pre-Push-Hook ohne Fehlermeldung; ob das Staging-Deploy lief, wurde nicht geprüft.
- GitHub meldet 90 Dependabot-Alerts (3 kritische) auf dem Default-Branch; nicht angesehen.

---

# Vibe als zweite Meinung bei der Makro-Prüfung, Prüfergebnis länger sichtbar (2026-11-04)

Auslöser: Beim Loggen von „4 Semmeln, 20dag Wiener" schlug das Speichern in den Catalog fehl, danach wollte der User neben Haiku auch Mistral Vibe als Prüfer einsetzen. Der User hatte außerdem nur gesehen, dass Haiku zweifelt, nicht warum — die Begründung stand nur in der Notification, die nach Sekunden verschwand. Commit `9a08add` auf `dev` gepusht.

- **`fuel/vibe_cli.py` (neu)**: headless-Client für das Mistral-Vibe-CLI (`vibe -p <prompt>`, `stdin=DEVNULL`, Timeout, Rückgabe `{ok, text, error}`), analog zu `claude_cli.py`. Ist `vibe` nicht installiert, wird der Prüfer übersprungen.
- **`fuel/gemini.py`**: neue `_vibe_verdict()` (gleicher `VERIFY_PROMPT` und gleiche Rückgabeform wie `_haiku_verdict`). `verify_cli()` befragt Haiku und Vibe; der Titel nennt, wer zweifelt („Fuel: Haiku + Vibe zweifelt"), der Text zeigt je Zweifler Makros und Begründung, bei „ok" welche Prüfer geprüft haben.
- **Sichtbarkeit (`fuel/gemini.py`)**: der volle Prüftext wird zusätzlich nach `~/.cache/fuel/last-verify.txt` geschrieben (jeweils nur der letzte Check). Die Notification bleibt bei Zweifel 60 s, sonst 20 s. Bei Zweifel ruft `verify_cli` zusätzlich `pypr show fuelcheck` auf (pyprland-Scratchpad, schlägt still fehl, solange es nicht geladen ist).
- **Test**: Lauf mit absichtlich falschen Makros (300 kcal für „4 Semmeln, 20dag Wiener"): Haiku 1150 kcal, Vibe 1150 kcal, beide zweifeln. Der echte Eintrag lag bei 1248 kcal.
- **Catalog-Symlink (Laufzeitdaten)**: `~/.aos/fuel/nutrition/catalog.json` zeigte auf den alten Pfad `~/fuel-dev/catalogs/…` und war nach dem Umzug nach `~/dev/fuel-dev` tot (`FileNotFoundError` beim `--save-catalog`). Symlink auf `~/dev/fuel-dev/catalogs/nutrition/catalog.json` umgebogen, Catalog wieder lesbar (48 Items). Die Mahlzeit wurde danach erneut mit `--save-catalog` geloggt.

---

# Backend- und Frontend-Auslagerung aus fuel-dev, Release nach master (2026-11-04)

Auslöser: Dependabot-Check. Die Server-Abhängigkeiten (fastify, firebase-admin, better-sqlite3, web-push u. a.) zogen über das vitalos-Lockfile Sicherheitsmeldungen in die Shell. Deshalb wurden Node-Backend und Vite-Frontend aus `fuel-dev` in eigene Repos ausgelagert. Danach lief die Release-Kette `dev → master` (PR #14) und `vos-release`. Das Meta-Repo `~/vitalos` wurde im Zuge dessen gepusht.

- **`~/dev/backend/fuel` (neu, privat Teil von `~/dev/backend` (ehem. `nimmsel23/fuel-backend`))**: `src/server/` per `git subtree split` mit 85 Commits Verlauf extrahiert (`server.mjs`, `src/server/`, `scripts/`, `tests/`, `package.json`). `src/shared` ist dort ein Symlink auf `../fuel-dev/src/shared`. Katalog, `dist` und `.env` findet es über das Nachbar-Repo oder `FUEL_ROOT`. Secret-Scan über Dateien und Verlauf ohne Treffer.
- **`~/dev/fuel-frontend` (neu, privat `nimmsel23/fuel-frontend`)**: `frontend/` mit 7 Commits Verlauf herausgelöst. Serverteile sowie `nodemon` und `yaml` entfernt, `workbox-window` ergänzt, `shamefullyHoist: true` in `pnpm-workspace.yaml`. Test-Build mit `vite build` in ein Scratch-Verzeichnis läuft durch.
- **`fuel-dev` (`01eef6c`, `6c8f2c4`, `3ecfbca`, `f305c28`)**: Server-Dependencies aus `package.json` und `pnpm-lock.yaml` entfernt. `src/server/`, `server.mjs`, Backend-Scripts (`sync-daemon`, `firestore-sync`, `coach-task` u. a.) und `frontend/` per `git rm` entfernt. `deploy.sh`, `bin/fuelctl`, `scripts/dev-runner.mjs` und `tests/test_deploy_runtime.py` auf `fuel-backend` umgestellt. `backend/api/main.py` liest das Frontend-`dist` jetzt aus `../fuel-frontend/dist` oder `FUEL_FRONTEND_DIR` (nur Syntax geprüft, Pfad nicht gestartet).
- **`deploy.sh` (`c14c628`)**: `knownMicros.js` in die rsync-Include-Liste aufgenommen. `mealDetails.js` importiert die Datei seit `08c56cc`. Ohne sie lief `fuel-preview` (:8700) nach dem dev-Push in eine Crash-Schleife (`ERR_MODULE_NOT_FOUND`), rund 5 Minuten down. Nach dem Re-Deploy `/health` 200.
- **`AGENTS.md` (`2e811b0`)**: neuer Abschnitt „Ausgelagerte Teile (Stand 2026-11-04)" zu `fuel-backend` und `fuel-frontend`.
- **Release**: `dev` gepusht, PR #14 `dev → master` per Automerge gemerged, `vos-release` bumpte den `fuel-app`-Pointer. `~/vitalos` `pnpm-lock.yaml` neu aufgelöst (`a6c7884`, minus 2213 Zeilen, ohne fastify/hono/better-sqlite3/proxy-addr), Push `7f57d47..a6c7884`, Shell-CI `Deploy VitalOS Shell` grün. Dependabot-Meldungen insgesamt von 147 auf 130 gefallen. Mit dem PR kam auch `a471644` (Mini-Apps tabellengesteuert per CI) nach `master`.

---

# Prod-Sync ohne Mehrfach-Pushes, Deploy-Reparatur und Staging-Service (2026-10-29)

Auslöser: Der User hat `fuel.service` (:7000) nach längerer Pause wieder als Systemdienst gestartet. Beim Prüfen des Stunden-Syncs fielen Mehrfach-Pushes desselben Tages auf (z. B. `2026-07-31` 6×, `2026-08-23` 10× in 10 min) — erst als „harmlos" eingestuft, vom User zu Recht zurückgewiesen. Dev-Arbeit trotz überfälliger Taskwarrior-Tasks auf ausdrücklichen Auftrag des Users. Alles auf `dev` committet; Prod-Deploys hat der User selbst ausgeführt (kein sudo durch Claude).

- **`src/server/services/nutrition-db.mjs`, `src/server/lib/firestore-admin.mjs`** (`a5ae95e`): Ursache der Mehrfach-Pushes war der stündliche Pull — jedes per `upsertMeal`/`upsertWater` lokal geschriebene Dokument löste einen Fire-and-forget-`pushNutritionLog` des ganzen Tages aus (N Meals → N+1 Pushes derselben Daten). Neue Option `skipPush`, vom Pull-Pfad gesetzt; gezielter Pushback bei `changed`/Tombstones und alle normalen App-Schreibvorgänge pushen unverändert.
- **`tests/nutrition-db-skip-push.test.mjs`** (neu): mit `skipPush` 3 Meals + Wasser lokal, 0 Pushes; ohne `skipPush` weiter 1 Push je Write. Suite 111/111 grün.
- **`package.json`, `pnpm-lock.yaml`** (`f752c78`): `pino@9.14.0` als Abhängigkeit deklariert — `src/server/lib/logger.mjs` importierte es nur transitiv über fastify; unter pnpm (striktes Layout) `ERR_MODULE_NOT_FOUND` → `fuel.service` in der Absturzschleife. Import-Scan über `src/server`: keine weiteren ungedeklarierten Pakete.
- **`deploy.sh`** (`f752c78`): Prod-Sync von `/opt/fuel` löscht `node_modules` nicht mehr (`--exclude "node_modules"`); `fuel/` (Python-Shared-Paket, vom Backend per `fuel.omega3` importiert) wird jetzt nach `/opt/fuel-python/fuel` synchronisiert — vorher `ModuleNotFoundError` in `fuel-python.service`. Hintergrund: der erste Deploy (`pkexec fuel prod deploy`, lief als root) hatte beide Dienste in die Absturzschleife gebracht; nach dem Fix hat der User `./deploy.sh prod` als `alpha` wiederholt → `fuel.service` und `fuel-python.service` `active`, `/health` auf :7000 und :4000 ok, `skipPush` in `/opt/fuel` (3 Treffer), `node_modules` wieder da. Dabei wurde die v4-DB (`~/.aos/fuel/nutrition/nutrition.db`) per Alembic von `add_journal_text_frames_001` auf `supplement_catalog_notes_004` migriert.
- **`bin/fuelctl`** (`b73fd67`): `subprocess.run` an allen Delegationsstellen (dev, prod, cloud push/pull/watch, sync) ignorierte den Exit-Code → ein abgebrochener `fuel prod deploy` endete mit Exit 0. Neuer Helfer `delegate()` reicht den Code durch; unbekannte `dev`-/`cloud`-Aktionen enden mit 1. Geprüft: `fuel prod gibtsnicht` alt Exit 0, neu Exit 2; `fuel prod status`/`fuel status` weiter 0. `fuel-prodctl` selbst war korrekt.
- **`deploy.sh`, `.githooks/pre-push`, `src/server/app.mjs`** (`959543a`): `deploy.sh staging` baut nicht mehr neu, sondern übernimmt die vorhandene `dist/`/`frontend/dist/` (Abbruch mit Hinweis, wenn sie fehlen; `--build` für frischen Build), lässt `node_modules` beim rsync aus und führt im Stage-Ordner `pnpm install --frozen-lockfile --prod` aus. Legt/startet user-Unit `~/.config/systemd/user/fuel-preview.service` (`node server.mjs` aus `~/.local/fuel`, `127.0.0.1:8700`, `Restart=always`, analog `fitness-preview.service`); zweiter Lauf idempotent („Unit bereits aktuell"). Neuer Schalter `FUEL_DISABLE_PUSH_SCHEDULER=1` in `app.mjs` (von der Unit gesetzt), weil Staging denselben Datenordner `~/.aos/fuel` wie Prod nutzt und sonst doppelte Push-Erinnerungen schickte; Firestore-Sync ist bei Port ≠ 7000 ohnehin aus (Journal bestätigt). Pre-push-Kommentar angepasst.
- **Push `dev`**: `9970e5f..b73fd67` (6 Commits) gepusht; CI „Preview (Fuel dev)" (Run `40856833968`) und „Check (Fuel)" liefen grün, der Cloud-Preview kommt aus der CI, der Hook spiegelt nur nach `~/.local/fuel`. `959543a` kam danach und ist **nicht gepusht**.
- **Befunde (ohne Codeänderung)**: `fitness-firestore-daemon.service` ist `inactive`/`disabled` — damit ist `fuel.service` aktuell die einzige Sync-Engine, die CLAUDE.md-Aussage „überlappt für die Operator-UID" trifft derzeit nicht zu. `fuel.service` ist `disabled` (kein Autostart nach Reboot). v3 (`fuel.service`: Node, 0.0.0.0:7000, Firestore-Sync, Klienten, ~52 Routen) und v4 (`fuel-python.service`: FastAPI, 127.0.0.1:4000, kein Firestore, Single-User, ~33 Routen) zeigen auf denselben SQLite-Pfad, Tabellenkollisionen nicht geprüft. Beim Staging fiel die Wahl auf Node, weil Sync/Push/Supplements/Gemini nur dort existieren.
- NICHT getestet: ob die Mehrfach-Pushes im Prod-Betrieb wirklich weg sind (braucht den nächsten vollen Stunden-Sync + Journal-Auswertung); ein absichtlich scheiternder echter `fuel prod deploy` mit der neuen Exit-Code-Kette. Nicht angelegt: v4-Staging-Service (nur ~1,5 GB RAM frei). Untracked liegen noch Backups (`deploy.sh.bak`, `bin/fuelctl.bak`, `*.bak2`, `.github/workflows/*.bak*`).

---

# Töpfe- und Küche-Tab, Standalone-Build und CI-Umbau (2026-10-26)

Zwei neue Cloud-Tabs auf `dev` gebaut (Regel „kein Dev bei fälligen Tasks" vom User für diesen Auftrag ausdrücklich überstimmt, General's Tent gilt als obsolet), danach Review-Runde, Release und Umbau von Preview-/Master-CI, damit Fuel ohne Nachbar-Repos baut.

- **Töpfe-Tab** (`fae51cd`, `481cc33`, `cc55df9`): `views/Pots/` (`PotCard`, `PotForm`), `hooks/usePots.js`, `lib/potsLogic.js`, `lib/potsPersist.js`, `lib/db/firestore/pots.js` (Collection `users/{uid}/fuel_pots`, nur Cloud-Kanal). Topf mit Name, Zutaten, Gesamtmakros (optional per Vertex, Prompt zwingt „Gesamtmenge"); Tagesanteile ¼ ⅓ ½ ⅔ ¾, „Rest", freie %-Eingabe, Summe ≤ 100 %. Jeder Anteil wird zugleich als skalierte Mahlzeit ins Tages-Log geschrieben (`pot_id`, `pot_fraction`).
- **Töpfe, Review-Fixes**: Topf bearbeiten (Stift, `applyPotEdit`/`planRescale` ziehen geloggte Mahlzeiten nach); Löschen/Verschieben einer Topf-Mahlzeit in `LogView.jsx` und `HistoryView.jsx` gibt den Topf-Tag frei bzw. zieht ihn mit (`syncPotAfterMealChange`); „Rest"-Knopf zeigt den echten Rest, größere Touch-Ziele, verständliche Fehlertexte ohne Login/offline.
- **Küche-Tab** (`047b7c5`, `751e103`, per Fork gebaut): `views/Kitchen/`, `hooks/useKitchen.js`, `lib/kitchenLogic.js`, `lib/kitchenAi.js`, `lib/db/firestore/pantry.js`. Subtabs Einkauf (Bon-Foto/Freitext → Review-Liste → Vorrat + Verlauf, Einkaufszettel, KI-Empfehlungen, Aktionen aus selbst eingelesenen Prospekten – keine erfundenen Angebote) und Vorrat (Bestand, Ablauf-Hinweis, KI-Rezeptideen). Review-Fixes: Zettel→Vorrat über Review-Liste, atomarer Einkauf, Dublettenschutz für Bons, genauerer Namensabgleich, Pfand/Rabatt nie im Vorrat, Dezimalkomma/ungültige Daten, ±-Tap-Race, deutsche Fehlermeldungen.
- **Backup/Restore**: `lib/backupFormat.js`/`lib/cloudBackup.js` kennen jetzt `fuel-pot`, `fuel-pantry`, `fuel-receipt`, `fuel-shopping`, `fuel-deal`, `kitchen-settings` (Topf-Anteile werden validiert).
- **Tests**: `tests/pots-logic.test.mjs`, `tests/pots-persist.test.mjs`, `tests/kitchen-logic.test.mjs`, Roundtrip-Test in `tests/backup.test.mjs`; `pnpm run test:unit` 102/102 grün, `build:cloud` ok. Töpfe-Karte mit Fake-Daten headless (Thorium) gerendert und angesehen; Test-Harness wieder entfernt.
- **Release**: `fuel-release --yes` (vom User ausgelöst) hat `dev` gepusht und den `fuel-app`-Pointer in `vitalos` gebumpt; „Deploy Fuel PWA" lief grün, Töpfe und Küche sind auf fuel-vos.web.app ausgeliefert.
- **`~/vitalos/packages/mini-app-shell`**: schon vorhandene, uncommittete `stamp.mjs`-Änderung (`register.reloadWindowMs` wird bis ins Register-Snippet durchgereicht, `0` = nie automatisch neu laden) mit Test (25 Paket-Tests grün) und README-Eintrag committet (`7704bcb`, `635ea53`) und auf `master` gepusht. Kein Mini-App-Config nutzt die Option bisher.
- **`.github/workflows/preview-dev.yml`**: Preview-Lauf war seit 22.10. rot (privates `skills-dev` nicht klonbar). Erst nur Workspace-Submodule geklont (`9a22c35`, `8346f68`), dann komplett auf nackten `fuel-dev`-Checkout umgestellt (`1c6ff1f`); erster grüner Lauf seit 22.10., 24h-Preview-Channel `dev` (Target `client`) + Telegram.
- **Standalone-Umbau** (`1c6ff1f`): Journal-Tab (`JournalVos`) entfernt, `useSwipeToDismiss` als eigene Kopie in `src/client/hooks/`, toter `lib/db/index.js`/`@fitness-db`-Re-Export und alle Sibling-Aliase (`@habits`, `@journal`, `@fitness`, …) sowie `preserveSymlinks` aus `vite.config.js`/`vite.config.cjs` entfernt, Kommentar in `scripts/deploy-preview.mjs` angepasst. Geprüft in leerem Verzeichnis ohne Nachbarn (`pnpm install --frozen-lockfile && build:cloud && build:local`).
- **`vitalos`-Lockfile**: `pnpm-lock.yaml` verliert die `@vos/cross-app-aliases`-Einträge im `fuel-app`-Block (Commit `chore(lockfile)…`), danach `fuel-release` zu Ende gelaufen; „Deploy Fuel PWA" und „Deploy VitalOS Shell" zu `502481c` grün.
- **`.github/workflows/deploy-master.yml`** (`d9f0682`, `9970e5f`): nackter Checkout statt `vitalos`/Submodule, `target` gesetzt, Trigger um `vite.config.*`/`package.json`/`pnpm-lock.yaml` erweitert, Live-URL in der Telegram-Meldung korrigiert. Auf User-Wunsch (master → fuel-os) neues Hosting-Target `fuelos` → Site `fuel-os` in `.firebaserc` und `firebase.json` (gleicher Build-Ordner `dist-firebase`); `fuel-vos` bleibt bei der vitalos-Pipeline.
- **`CLAUDE.md`**: Abschnitte „Töpfe-Tab", „Küche-Tab", Standalone-Regel (keine Cross-Repo-Imports), Live-Sites `fuel-vos`/`fuel-os`/`fuelos-web`, sechs Hosting-Targets.
- NICHT getestet: Küche und Vertex-Aufrufe (Bon-Erkennung, Rezeptideen, Topf-Schätzung) und echte Firestore-Schreibzugriffe im Browser (Login nötig); `deploy-master.yml` ist nie live gelaufen (Push auf `master` steht aus). Nichts auf `master` gepusht.
- Befund `fuel-os`: `fuel-os.web.app` zeigt eine andere App („Fuel OS" mit Wochen-Planer, Ordner `~/vitalos/fuel-os/`, Branch `fuel-os-ernaehrungsplaene` ist schon in `vitalos`-`master` gemergt, zuletzt deployt 23.10.) — der erste `master`-Deploy aus `fuel-dev` würde sie ersetzen (Rollback über Firebase-Hosting-Versionen).

---

## 2026-10-21 — Gemeinsamer Changelog

Universalisierten VitalOS-Release-Dialog über vendorte Vite-Module eingebunden. Standalone mit eigener Bestätigung; eingebettet unterdrückt zugunsten des zentralen Shell-Dialogs.

# Fuel-Mini-Apps: optimistisches Speichern (2026-10-16)

- Mahlzeiten, Notizen, Kataloge und Mikros werden in der Cloud-Version nach dem lokalen Sichern quittiert (`background: true`); Log-Tab (`LogView`): Hinzufügen/Ändern/Löschen/Nochmal loggen patchen den Tages-Cache sofort (`optimisticMeal.js`, gleicher `changeLog` wie Outbox/Transaktion), ID und Zeitpunkt werden vorab erzeugt, damit der angezeigte Eintrag dem späteren Cloud-Eintrag entspricht.
- Tests: 6 neue, Suite 51/51; `build:cloud` und `build:solo:log` ok.
- Nicht getestet: Gefühl/Timing auf dem Gerät, Fehlerfall nach der Quittung (geblockter Eintrag im StorageStatus).
- Offen/Beobachtung: Login auf dem iPad (Google-Popup läuft durch, App bleibt abgemeldet) — Verdacht Safari-Speicherpartitionierung wegen `authDomain: fitness-aos.firebaseapp.com` (Drittanbieter zur Mini-App-Domain); siehe Gespräch 2026-10-16, braucht Konsolen-Schritt (OAuth-Redirect-URIs).

# Offline-Schreiben: Katalog, Notizen und Mikros über die Outbox (2026-10-16)

- Befund: Das Kern-Schreiben (Mahlzeiten, Supplement-Einnahmen) war in der Cloud-Version bereits offline-fähig (localStorage-Outbox, Operations-Quittung, StorageStatus). Lücken: Katalog (Transaktion → offline Fehler), Notizen, Mikros.
- Neu: Outbox-Arten `catalog:nutrition|supplements`, `notes`, `micros` (`cloudOutbox.js`, Logik in `cloudOutboxOps.js`), `api.cloud.js` schreibt darüber; Lese-Sichten rechnen offene Änderungen ein. Ströme getrennt: ein geblockter Log-Eintrag hält Katalog/Notizen/Mikros nicht mehr auf (und umgekehrt).
- Tests: 13 neue (Ops, Outbox-Arten, Ströme, Reihenfolge, Idempotenz), gesamte Suite 45/45 grün; Builds `build:cloud` und `build:solo:supplements` ok. `weekly-micros.test.mjs`-Mock um die neuen Exports ergänzt.
- NICHT gebaut: Hintergrund-Sync bei geschlossener App (Outbox in localStorage; bräuchte IndexedDB + SW-`sync`), Warteschlange für den lokalen Fastify-Build, Outbox für Wasser/Gewicht/Einstellungen. NICHT getestet: echter Offline-Durchlauf auf dem Gerät (Flugmodus: Katalog bearbeiten, Notiz schreiben, wieder online).

# Splash-Screen auch in der Fuel-Haupt-App (2026-10-16)

- `cli.mjs splash` im Build der Haupt-App (`build:local`, `build:cloud`); Geprüft am Cloud-Build (Splash "Fuel", Icon `./icons/icon-192.png`). Auth-Domains der vier Mini-Apps (8 Einträge) per Identity-Toolkit-API nochmals live geprüft: vollständig. Preview-Channel-URLs (`…--dev-xxxx.web.app`) sind nicht eingetragen → Google-Login nur dort nicht möglich.

# Fuel-Service-Worker auf das Mini-App-Shell-Template umgestellt (2026-10-16)

- `public/sw.js` (231 Zeilen) → `docs/archive/sw.fuel-main-v1.js`; Fuel-Teil (Push, Supplement-Quick-Actions, eigener notificationclick) nach `scripts/fuel-sw-extra.js`, Rest aus `mini-app.json` (`apps.fuel`). Gilt für `dist` (build:local), `dist-firebase` (build:cloud) und alle Solo-Apps; Build-Skripte/`stamp-solo.mjs` rufen `cli.mjs sw`.
- Paritätstest (`cli.mjs parity`, neu im Paket): 0 Abweichungen bei 30 Szenarien online/offline; gewollt abweichend nur Seitenaufruf (netz-first statt cache-first) und Nicht-GET (am SW vorbei).
- Funktionstest in vm-Sandbox: FCM-Push → Notification; Quick-Yes/Snooze rufen lokal `/supplements/log` + `/push/snooze`, in der Cloud die Functions `quickLogSupplement`/`snoozeSupplement`, mit Base-Pfad `/app/…`; genau ein push- und ein notificationclick-Listener.
- Builds geprüft: build:cloud, build:solo:log (SW syntaktisch ok, Stempel `fuel-v<build>`, Manifest-Version).
- NICHT getestet: echter Push/Quick-Action auf dem Gerät, SW-Update einer bestehenden Installation.
- Nicht angefasst: `frontend/public/sw.js` (`fuel-v12`, von Hand versioniert, eigenes workbox-Setup im Fork — Besitzer prüfen, ob noch genutzt) und `~/vitalos/fuel-os/public/sw.js`.

# RESULTS.md

Session-Log mit datierten Ergebnis-Bullets.

## 2026-10-23: Fuel-Release von den Mini-Apps getrennt

- `fuel-release --yes` wählte nur `fuel`. Der VitalOS-Commit `a21a633` verschob trotzdem zusätzlich die vier `vos-fuel-*`-Gitlinks von `05b2051` auf `b5ec24b`, weil `bin/vos-release` sie beim Fuel-Release automatisch mitgepinnt hat.
- `deploy-fuel.yml` führte seit `cba31a2` zusätzlich `build:solo` aus und deployte `hosting:log`, `hosting:supplements`, `hosting:mikros` und `hosting:protokoll` zusammen mit `hosting:client`. Damit löste ein Fuel-Pointer-Bump auch den Mini-App-Deploy aus.
- Der Hinweis zu `plan-app` kam vom allgemeinen VitalOS-Pre-Commit-Pointer-Sync. In `a21a633` blieb `plan-app` bei `cd5a27d`; der nicht remote erreichbare Checkout `88766b4` wurde ausdrücklich nicht übernommen. Der Plan-Pointer wurde später separat in `9de2327` aktualisiert.
- Korrektur: `fuel-release` bumpte keine Mini-App-Pointer mehr; `deploy-fuel.yml` baut und veröffentlicht nur `hosting:client`. Mini-App-Sites bleiben stabile Fallbacks und werden einzeln manuell über `pnpm run deploy:solo:<ziel>` veröffentlicht.
- Der GitHub-Actions-Lauf zum Release ließ sich wegen nicht erreichbarer GitHub-API nicht nachträglich abrufen; ob der damalige Mini-App-Deploy alle Sites erfolgreich aktualisiert hat, ist daher nicht bestätigt.

## 2026-10-16: Optimistische Einnahmen und Supplement-Wochentracker

- Einnahmen und Entfernen aktualisieren den gemeinsamen Tagescache sofort. Stabile IDs erlauben direktes Rückgängigmachen; Fehler-Rücknahme betrifft nur den eigenen Befehl und lässt andere Eingaben stehen. Kontowechsel wird beim Patchen und Senden berücksichtigt.
- Cloud-Einnahmen werden zuerst dauerhaft in der bestehenden kontogebundenen Outbox gesichert und sofort lokal bestätigt; Transaktionen/Replay laufen im Hintergrund. Fehlgeschlagene Befehle bleiben mit Fehler sichtbar und werden nicht als erfolgreiche Einnahmen projiziert. Die Statusleiste aktualisiert gezielt den betroffenen Tag bei Outbox-Änderungen.
- Wochentracker (Mo–So) pro Supplement auf der Tagesseite und als eigener Bereich: Wochenwechsel, Suche, geplante/freie/erfasste Tage, Einnahmetage und Mehrfach-Einnahmen. Vergangenheit und heute sind anklickbar; Zukunft ist eine reine Planansicht. Tagesansicht und Tracker teilen dieselben Query-Keys.
- Lokales API akzeptiert ebenfalls die clientseitige Einnahme-UUID, damit optimistische Einträge beim Wechsel zwischen Ansichten ihre Identität behalten. Ein schmaler Header-Überlauf wurde behoben.
- Verifiziert: alle 9 Node-Testdateien erfolgreich (zusätzliche Tests für gezielte Rücknahme, lokale Bestätigung vor Cloud-Abschluss und blockierte Hintergrundfehler), Solo-Produktionsbuild, `git diff --check`.
- Isolierter Firefox mit Testdaten und künstlich drei Sekunden langsamen Schreibvorgängen: sofortiges Setzen/Rücknehmen und andere Supplement-Eingaben bleiben bedienbar. Inhaltsbreiten 390 und 320 Pixel ohne horizontalen Überlauf geprüft. Keine echten Nutzerdaten verändert.
- Solo-Hosting-Deploy erfolgreich: https://vos-fuel-supplements.web.app. Authentifizierte echte Cloud-Schreibvorgänge/Push wurden nicht auf einem Nutzerkonto getestet.


## 2026-10-16: Eigenständige Supplements-Mini-App

- Eigener Solo-Einstieg (`solo-main.jsx`), Supplements-Datenabruf erst nach Login und ohne Nutrition-/Journal-Abfragen. Kontowechsel leert den Query-Cache; Login-Fehler werden angezeigt.
- Neues Frontend mit Tagesfortschritt, Bereichen für Routine/Einnahmen/Katalog/Auswertung/Erinnerungen, Wochenvorschau, Datumsauswahl und Katalogsuche samt Planfilter.
- Reminder-Zeiten und FCM-Registrierung direkt in der Mini-App; Settings-Updates schreiben ausschließlich die zugehörigen Felder per Merge.
- Tages-Checkliste als Tastatur-bedienbare Buttons, Schutz während Speichern/Refetch und Fehlerfeedback. Katalog-Editor validiert Pläne, erlaubt „Bei Bedarf“ und bewahrt Metadaten bei Cloud-Updates.
- Zyklische UI-Pläne gelten nicht mehr vor dem Startdatum. Cloud-Statistik liest das tatsächliche Datumfenster und zählt eindeutige Einnahmetage statt Dosen; auch Produkte ohne Einnahmen werden angezeigt.
- Eigenes Branding „VitalOS Supplements“, relative Build-Pfade, bestehende gemeinsame Firestore-Daten ohne Migration. Anleitung: `SUPPLEMENTS-APP.md`.
- Verifiziert: alle 9 Node-Testdateien erfolgreich, darunter 4 neue Supplement-Testfälle; Solo-Produktionsbuild; isolierte Render-Prüfung für leer/geplant/erledigt; `git diff --check`.
- Firebase-Deploy ausschließlich `hosting:supplements` erfolgreich: https://vos-fuel-supplements.web.app. Live-HTML, Manifest und Service Worker liefern HTTP 200 und stimmen bytegenau mit dem finalen Build überein.
- Offen: angemeldeter Geräte-Test für Cloud-Schreibvorgänge und tatsächliche Push-Zustellung. Bestehende Reminder-Functions wurden nicht verändert/deployed. Vite meldet weiterhin große Vendor-Chunks. pnpm-Engine-Store war im Sandbox-Lauf read-only; Build und Stamp wurden über die installierten Node-Einstiegspunkte ausgeführt.


## 2026-10-16: PreCompact-Hook: Gemini-Review-Fix (RESULTS/NEXT-Handoff)

Prüfung, ob die Compact-Hooks für `RESULTS.md`/`NEXT.md` tatsächlich laufen: konfiguriert waren sie,
Lebenszeichen gab es keins (kein `pre-compact-fill-docs.log`, letzter `docs: auto-update`-Commit alt).

- **`.claude/hooks/pre-compact-fill-docs.sh`:** Ursache gefunden — `gemini_call()` übergab den Prompt als
  Argument (`jq --arg` / `curl -d "$body"`); große Transcript-Ausschnitte sprengten das Linux-Limit von
  131072 Bytes pro Argument, der Fehler wurde von `2>/dev/null` verschluckt, alle Modelle galten als
  „fehlgeschlagen“. Jetzt: Prompt über stdin → Temp-Datei → `curl --data-binary @file`, Fehlerursache je
  Modell steht im Log. Funktion isoliert mit 220-KB-Prompt getestet. Sicherung: `pre-compact-fill-docs.sh.bak-gemini`.
- **Hook-Lauf belegt:** der Hook läuft (`claude -p` ändert die Doku, `pre-compact-fill-docs.log` entsteht);
  ein Lauf schrieb `NEXT.md` fort (`e3a8ff7`, `docs: auto-update NEXT.md`) ohne `RESULTS.md` zu doppeln.
- **Hinweis:** `.claude/` ist in diesem Repo gitignored — die Hook-Änderung ist lokal, nicht versioniert.
- Verifiziert: Gemini-Funktion isoliert. **Nicht** bestätigt: erfolgreicher Gemini-Review im
  Ende-zu-Ende-Lauf nach dem Fix (Log zeigte zuletzt „kein Ergebnis“).

---

## 2026-10-16: Vier Fuel-Views als eigene Mini-Apps veröffentlicht

Muster wie `vos-training`/`vos-atlas` in fitness-dev: ein Repo, ein Modus je App, kein Fork
(vier schon angelegte Forks `~/fuel-<x>-dev` wurden verworfen und nach
`~/.archive/fuel-solo-forks-2026-10-16/` verschoben, nie auf GitHub angelegt).

- **Solo-Modus:** `VITE_SOLO=log|supplements|micros|report` — `src/client/routes.js` bündelt nur den
  gewählten Tab (Literal-Vergleich, damit Rollup die übrigen Imports verwirft),
  `src/client/SoloShell.jsx` ist die schlanke Shell (Login-Pflicht, Tagesnavigation, Update-Button),
  `vite.config.cjs` schreibt nach `dist-solo-<tab>/`. Build: `pnpm run build:solo[:<tab>]`.
- **Splash/SW/Manifest:** `@vos/mini-app-shell` (vendored nach `scripts/mini-app-shell/`, Konfig
  `mini-app.json`), `scripts/stamp-solo.mjs` stempelt SW-Version + Shell und räumt Haupt-App-Icons
  und `*.bak` aus dem Output. Der bestehende `public/sw.js` bleibt (`sw.mode: keep`).
- **Icons:** `solo-icons/<tab>/` aus `scripts/solo-icons.py` (Teller orange, Kapsel lime, Molekül rosa,
  Protokollblatt himmelblau).
- **Hosting:** `firebase.json` als Array (Targets `client`=`fuel-vos`, `log`, `supplements`, `mikros`,
  `protokoll`), Mapping in `.firebaserc`; `deploy:firebase`/`deploy:cloud`/`deploy-preview.mjs` nur noch
  `--only client`; neu `pnpm run deploy:solo:<log|supplements|mikros|protokoll>`.
  Im Meta-Repo `vitalos/.github/workflows/deploy-fuel.yml` auf `hosting:client` umgestellt.
- **Firebase:** Sites `vos-fuel-log|supplements|mikros|protokoll` angelegt; Auth-Domains
  (`.web.app` + `.firebaseapp.com`, 8 Einträge) in `fitness-aos` additiv ergänzt (Vorher/Nachher-Diff
  ohne Verlust). App Check ist für Firestore/Auth/ML `UNENFORCED`.
- **Live:** alle vier Sites deployt (`https://vos-fuel-<x>.web.app`), Links per wacli an den User.
  `fuel-release --yes` hat dev/vitalos/master gepusht (Pointer-Bump `5f93106`).
- **Secrets:** `vapid.env` (VAPID-Private-Key) war im öffentlichen Repo getrackt → `*.env`/`.env.*`
  gitignored, Datei enttrackt (`59b23b5`). Der Key steht weiter in der History.
- Verifiziert: vier Solo-Builds, Dry-Run der Hosting-Targets, Deploy-Meldungen. **Nicht** verifiziert:
  Rendering/Login im Browser (kein Headless-Browser verfügbar).

---

## 2026-10-13: fuel-dev + frontend/ auf pnpm umgestellt

- Analog zur fitness-dev/vitalos-Migration (gleiche Session): `package.json`
  (root `fuelctx` + `frontend/` React-Package für den Python-Server) von
  npm auf pnpm umgestellt — `packageManager`-Feld, interne `npm run` →
  `pnpm run`, `allowScripts` → `pnpm-workspace.yaml`/`allowBuilds`.
- `@vos/cross-app-aliases`: `file:../vitalos/packages/cross-app-aliases` →
  `optionalDependencies`-Eintrag `workspace:*`. Außerhalb von vitalos
  (Standalone-`~/fuel-dev`) wird die Dependency jetzt beim Install sauber
  übersprungen ("failed compatibility check, excluding") statt per
  `file:`-Copy-Bug auf einen falschen Pfad zu zeigen.
- In `frontend/` deckte der Umstieg zwei echte **Phantom-Dependencies** auf,
  die unter npm nur per Zufalls-Hoisting liefen: `@radix-ui/react-dialog`
  braucht `@radix-ui/react-dismissable-layer` top-level (für
  `useDismissableLayerSurface`), `firebase/auth` braucht `@firebase/auth`
  top-level — beide fehlten unter pnpms striktem `node_modules` und wurden
  jetzt als explizite `dependencies` ergänzt.
- `deploy.sh`: systemd-`ExecStart` (`npm run prod` → `pnpm run prod`),
  Staging-Build-Schritte (`npm run build:local`/`npm run build` im
  `frontend/`) und Prod-Node-Install (`npm ci --include=dev` →
  `pnpm install --frozen-lockfile`) umgestellt.
- `.githooks/pre-push`: `npm run firebase` → `pnpm run firebase`.
- CI (`.github/workflows/{deploy-master,preview-dev}.yml`, beide checken das
  vitalos-Meta-Repo aus für die Cross-Repo-Aliase): `pnpm/action-setup`
  ergänzt, `npm ci` → `pnpm install --frozen-lockfile`,
  `npm run X --workspace=Y` → `pnpm --filter ./Y run X`.
- `package-lock.json` (root + `frontend/`) lossless per `pnpm import` nach
  `pnpm-lock.yaml` konvertiert, dann entfernt.
- Beide Builds (`build:local`/`build:cloud` root, `build` in `frontend/`)
  grün verifiziert, Push auf `dev` inkl. automatischem Staging-Deploy
  (`~/.local/fuel`) erfolgreich durchgelaufen.
- Nebenbei: Bug in `~/vitalos/bin/vos-sync-submodule-pointers` gefunden und
  gefixt — `SUBMODULE_PATHS` listete `"learn-dev"` statt `"learn-app"`
  (einziger Eintrag, der beim *-app-Rename übersehen wurde).

## 2026-09-06 (Nachtrag 4: Cloud-Nachzug Vertex)

- Cloud-Pfad (`src/client/lib/aiMealLogger.js` → Firebase Vertex AI,
  `gemini-2.5-flash`) auf denselben Stand gebracht wie die lokale CLI.
- `analyzeMealText`-`responseSchema`: neues `components`-Array; Prompt fragt
  Zutaten mit Gramm-Menge + Rohgewicht-Regel für Trockenware.
- `normalizeComponents` / `amountToGrams` / `sumYieldG` als JS-Port von
  `catalog_lookup.py::_normalize_components` — identische Feldnamen.
- `resolveMealText`: `micros` + `micros_meta` + `components` direkt auf den
  Firestore-Log-Eintrag. Side-Doc `nutrition/{uid}/meta/micros` bleibt
  zusätzlich (Wochen-Heatmap aggregiert daraus).
- `api.cloud.js::autoUpsertCatalog`: `micros`/`components`/`yield_g` auf den
  Katalog-Eintrag; beim Update nur, wenn dort noch nichts Kuratiertes steht.
- Keine Firestore-Rules-Änderung nötig (doc-, nicht feldbasiert).
  `build:cloud` + `build:local` grün. Commit `5728166`.

## 2026-09-06 (Nachtrag 3: Mikros + Zutaten ins JSON)

- `fuel "<desc>"` verwarf bisher alles außer den 4 Makros. Derselbe
  Gemini-/Haiku-Call (`estimate_nutrition`, `PROMPT_TEMPLATE`) liefert schon
  `macros` + `micros` (24 DACH-Werte) + `components` — `estimate_macros_only`
  hat nur die Makros durchgereicht.
- `fuel/meal.py`: `_parse_macros_with_gemini` nutzt jetzt die Vollschätzung.
  `do_meal_log` schreibt `micros` + `micros_meta`
  (`{source, method:"meal_estimate", resolved_at}`) und normalisierte
  `components` in den Log-Eintrag (`~/.aos/fuel/nutrition/<date>.json`) und —
  bei `--save-catalog` — in den Catalog-Entry.
- `fuel/catalog_lookup.py`: `save_meal` bekommt kwargs `micros`/`components`
  und schreibt sie in die git-/Firestore-getrackte `catalog.json`.
  `_normalize_components` parst `amount_g` aus Geminis `qty`-Freitext, legt
  `per_100g`/`micros_source` als Platzhalter an; `yield_g` = Summe der
  Zutaten-Gramm.
- Terminal-Output jetzt informativ: volle Makrozeile, Mengen-Annahme
  (Text vs. Ø-Portion), Rohgewicht-Hinweis bei Trockenware, Zutatenliste,
  Micro-Anzahl, Tages-Zwischensumme.
- **Noch offen:** Zutaten-Mikroprofile pro 100 g (echte Ingredient-DB) —
  braucht einen Resolve-Call pro Zutat, markiert via `micros_source: null`.
- Getestet mit gefaktem `estimate_nutrition`-Return + Syntax/Import — kein
  echter LLM-Call verbraucht. Commit `7c35d7e`.

## 2026-09-06 (Nachtrag 2: Ernährungsprotokoll-Report)

- Neuer Tab `report` ("Protokoll", `FileText`) nach `Historie` — abgabefertiges
  7-/14-Tage-Ernährungsprotokoll für die FFA-Aufgaben (Ernährungstrainer
  Task 1 „7 Tage Makronutrient-Protokoll" + Task 19 „14 Tage Diät-Protokoll",
  Fitnesstrainer-Zusatzaufgabe Task 147). `src/client/views/Report/NutritionReportView.jsx`.
- Rein clientseitig über `fetchJson("/nutrition/history?limit=180")` (@api →
  Fastify lokal / Firestore cloud), kein neuer Server-Endpoint. Der in
  CLAUDE.md geplante `GET /nutrition/export?from=&to=` bleibt damit unnötig.
- Ausgabe: weißes „Blatt" (`.report-sheet` in `styles.css`, sichtbar wie
  gedruckt), pro Tag Tabelle Nahrungsmittel/Getränk × kcal/KH/Fett/EW,
  gruppiert nach Vormittag (<12) / Nachmittag (12–17) / Abend (≥17) aus dem
  `time`-Feld (Fallback über `meal.type`), Slot-Zwischensummen + Tages-
  Gesamtkalorien + energetische Makro-Verteilung (%). Deckblatt mit Name
  (localStorage), Zeitraum, Erhebungsmethode; Auswertungstabelle mit Ø/Tag.
- Zeitraumwahl: Presets 7 / 14 Tage / frei (Von–Bis). Tage ohne Log werden
  als „Keine Einträge" ausgewiesen. Druck via `window.print()`, Print-CSS in
  `styles.css` (`@media print`: Header/Nav weg, `@page`-Rand, Seitenumbruch
  alle 3 Tage).
- `build:local` + `build:cloud` grün, eigener Lazy-Chunk `NutritionReportView`.

## 2026-09-06 (Nachtrag: Tab-Reihenfolge + Katalog-Trennung)

- Tab-Reihenfolge auf User-Vorgabe umgestellt (`routes.js`):
  Dashboard · **Log** · Food · **Rezepte** · **Katalog** · Historie · Journal ·
  Supplements · Mikros · Setup · Dev. Log wandert direkt hinter Dashboard,
  Rezepte steht zwischen Food und Katalog.
- Food-Verlauf (unkuratierte Inbox „Noch nicht kuratiert") bleibt nur im
  Food-Tab: `FoodCatalog` bekommt Prop `showHistory` (Default `true`), die
  History-Inbox-Query ist per `enabled: showHistory` gated. `CatalogView`
  rendert `<FoodCatalog showHistory={false} />` → reiner Gerichte-Katalog.
- `build:local` + `build:cloud` grün.

## 2026-09-06

- Rezept-Builder aus `FoodView` herausgelöst: Komponente nach
  `src/client/views/RecipeBuilder/RecipeBuilder.jsx` verschoben, neue
  `src/client/views/RecipeBuilderView.jsx` (thin wrapper, `max-w-3xl`), eigener
  Tab `recipes` ("Rezepte", `ChefHat`) in `routes.js` nach dem Food-Tab.
- Katalog zusätzlich als eigene View + Tab: `src/client/views/CatalogView.jsx`,
  Tab `catalog` ("Katalog", `Library`). `FoodCatalog` bleibt weiterhin auch in
  `FoodView` eingebunden (bewusst redundant lt. Ansage).
- Header-Nav (Tab-Pills unter dem Date-Picker) wrappt jetzt statt horizontal zu
  scrollen: `<nav>` von `overflow-x-auto snap-*` auf `flex flex-wrap gap-2`,
  Pills ohne `shrink-0 snap-start` (`main.jsx`).
- `build:local` + `build:cloud` grün.

## 2026-09-03

- Firestore-Status im Fuel-Prod-Health-Payload und in `bin/fuelctl` getrennt:
  `pushCount` bleibt als Gesamtzähler bestehen, zusätzlich gibt es jetzt
  `catalogPushCount` und `runtimePushCount`. Die Dev-Ansicht zeigt dieselbe
  Aufteilung, damit `pushes=...` nicht mehr als unscharfer Sammelwert erscheint.
- Die sichtbare CLI-/npm-Frontdoor wurde von `sync` auf `cloud` umbenannt
  (`fuelctl cloud`, `fuel cloud`, `npm run cloud:{push,pull,watch}`), weil der
  bisherige Name semantisch zu eng bzw. irreführend war. Deprecated
  `sync:*`-npm-Skripte bleiben als Alias vorerst erhalten.
- Ein neuer echter `sync` wurde separat eingeführt:
  `fuelctl sync <uid>` bzw. `npm run catalog:sync -- <uid>`. Dieser Pfad
  gleicht nur Catalog-Daten ab und übernimmt nur fehlende oder neuere Einträge
  zwischen lokal und Firestore; Löschungen werden dabei bewusst nicht
  propagiert.
- Erkenntnis zur Semantik des bestehenden Firestore-Systems dokumentiert:
  Der Catalog-Pfad ist fachlich kein echter `sync`, sondern ein
  Vollschreib-/Publish-Pfad pro Zieldokument
  (`nutrition/<uid>/meta/catalog`, `supplements/<uid>/meta/catalog`).
  Bei jedem erfolgreichen Catalog-Push wird das komplette Catalog-Dokument neu
  nach Firestore geschrieben, nicht nur ein Delta.
- Der Runtime-Pfad (`nutrition/logs`, `nutrition/journal`, `supplements/logs`)
  bleibt der eigentliche Sync-Pfad. Er enthält Push/Pull/Pushback-Verhalten,
  einschließlich Self-Heal-Writebacks nach Enrichment oder Mikro-Resolution.

## 2026-08-07 (v4-Merge)

- `~/fuel/` (Python/FastAPI + Postgres, v4.0.0-Frontend) komplett nach hierher
  gemerged: `frontend/` + `backend/` (Code), plus Rest (`alembic/`, `main.py`,
  `pyproject.toml`, `docker-compose.yml`, Docs, `scripts/`) unter `backend/`.
  `.env` mit echtem `GEMINI_API_KEY` bewusst nicht kopiert (Credential-Leakage-Risiko).
- v3↔v4 Cross-Reachability-Proxies gebaut: `src/server/routes/v4-proxy.mjs`
  (`/v4/*`), `backend/api/endpoints/v3_proxy.py` (`/v3/*`) — reine Erreichbarkeit,
  kein gemeinsamer Datenlayer. Der Übergang ist bidirektional: v3 kann an v4
  weiterreichen, und v4 kann Legacy im Zweifel an v3 zurückdelegieren.
- `backend/core/config.py`: SQLite-Fallback-Pfad von relativ (`./backend.db`,
  wanderte je nach Start-cwd) auf an `backend/` geankert gefixt.
- v4 lokal end-to-end getestet: `uvicorn` auf :4000, `/health` ok, `/v3/health`
  erreicht laufenden Node-Server über Proxy, `/` liefert gebautes v4-Frontend.
- Historische v4-Ergebnisse aus `~/fuel/RESULTS.md` (2026-07-09/10): initiale
  Projektstruktur, Refactoring aller 9 Frontend-Views auf FastAPI-Backend,
  Umbau auf "Journal-First" `DailyJournal`-Modell, Mikronährstoff-Aggregation
  optimiert (`micros_sum` pre-calculated), `water_ml`-Spaltentyp gefixt.

## 2026-07-18

- **db-Layer-Cleanup (TODO.md):**
  - `src/client/lib/db/index.js` zunächst fälschlich als toten Code eingestuft und gelöscht — Grep hatte nur `fuel-dev/src` durchsucht. Tatsächlich wird die Datei über die Vite-Aliase `@db`/`@utils` (in `vite.config.cjs`) von `habits-dev` und `journal-dev` importiert, die wiederum via `@habits`/`@journal` in den fuel-dev-Build eingebunden werden (`HabitVosView.jsx`, `JournalVosView.jsx`). Build brach dadurch. Fehler erkannt, Datei + Aliase wiederhergestellt, Build erneut verifiziert (`npm run build:local` läuft sauber durch).
  - **Tatsächlich tote `.bak`-Dateien im db-Umfeld gelöscht** (verifiziert: kein Importer, keine Cross-Repo-Referenz, Build läuft ohne sie):
    - `src/client/lib/firestore-db.js.bak`
    - `src/client/routes.js.bak`
    - `src/client/lib/api.js.bak2`
    - `src/client/views/SettingsView.jsx.bak`
    - `src/client/lib/db/firestore/supplements.js.bak`
    - `src/client/lib/db/firestore/nutrition.js.bak`
    - `src/client/lib/db/firestore/core.js.bak`
    - (`store.js.bak` und `DailyChecklist.jsx.bak` existierten bereits nicht mehr)
  - `firestore-db.js` (ohne `.bak`) bleibt erhalten — ist aktiver Barrel auf `db.firestore.js`, wird aber selbst von nichts importiert (kein Cleanup-Kandidat laut TODO, nur geprüft).

- **Zeitzonen-Bug `todayISO()` gefixt (TODO.md):**
  - `src/shared/utils/validation.mjs::todayISO()` nutzte `new Date().toISOString().split("T")[0]` → UTC-Datum. Server läuft in Europe/Vienna (CEST, UTC+2) — zwischen 00:00 und 02:00 Uhr lokaler Zeit lieferte `todayISO()` noch das Datum von gestern. Betroffen: alle Server-Routes, die `todayISO()` als Default für fehlendes `date`-Query-Param nutzen (`nutrition/log`, `nutrition/notes`, `supplements`, `ai-log`).
  - Fix: Formel auf lokale Zeitzone umgestellt (`getFullYear/getMonth/getDate`, identisch zur bereits korrekten Client-Version in `client/lib/db/firestore/utils.js`).
  - Dedupe: `client/lib/db/firestore/utils.js` importiert `todayISO` jetzt aus `shared/utils/validation.mjs` statt es erneut zu implementieren. `localToday()` bleibt als lokaler Alias bestehen.
  - Verifiziert: `npm run build:local` erfolgreich, beide Module (`node --input-type=module`-Testaufruf) liefern identisches lokales Datum.
  - `randomId()`-Duplikat (unterschiedliches Format in Client vs. Server) bewusst nicht angefasst — kein Bug, nur Doppelimplementierung; separat zu klären (siehe NEXT.md).

## 2026-10-16 — Cloud-Schreibkonflikte

- Mahlzeiten, Wasser-Deltas, Supplement-Einnahmen und private Katalogänderungen nutzen Firestore-Transaktionen. Verschieben schreibt beide Tage atomar und hinterlässt einen Quell-Tombstone.
- Mikronährstoff-Auswertungen schreiben keine alten Mahlzeitenlisten mehr zurück; Tages-Caches werden nur bei unverändertem Ausgangslog geschrieben, Wochenansichten lesen aktuelle Tagesdaten.
- Prüfung: Konflikt-/Retry-/Move-/Tombstone-Tests mit simuliertem Firestore-Adapter; Firebase-Frontend-Build erfolgreich. Keine Live-Nutzerdaten verändert.

## 2026-10-16 — Speicherstatus und Offline-Änderungen

- Kontoabhängige, persistente Befehlswarteschlange für Tageslogs (Mahlzeiten/Wasser/Supplements), automatische Wiederholung nach Reconnect sowie manuelles Wiederholen/Verwerfen fehlgeschlagener Änderungen. Cloud-Transaktionsbelege verhindern doppelte Wiederholung nach verlorener Bestätigung.
- Ausstehende Änderungen werden in Tagesansichten projiziert. Statusleiste auch im Schnelleinstieg: Offline, lokaler Cache, ausstehende Cloud-Bestätigung, Schreib-/Lesefehler. Kontowechsel leert den React-Query-Cache.
- Prüfung: 5 Transaktions- und 3 Outbox-Tests (Konflikt, atomarer Move, Replay, Kontoisolation, Berechtigungsfehler, voller Speicher); Cloud-Build erfolgreich. Browser-/Live-Firebase-Prüfung steht aus.

## 2026-10-16 — Barcode-Produkterfassung

- Eigener Barcode-Modus: native EAN/UPC-Fotodecodierung, Prüfziffer-Prüfung, Open-Food-Facts-Abfrage mit Timeout und 30-Tage-Produktcache. Nummerneingabe als Fallback für Browser ohne BarcodeDetector.
- Produktwerte werden pro 100 g in das bearbeitbare Log-Formular übernommen; unbekannte Produkte/unvollständige Werte ergeben eine konkrete Fehlermeldung. Quellenhinweis und ODbL-Link im Scanner.
- Prüfung: 4 Tests für Prüfziffern, Produktdaten, Offline-Cache, fehlende Werte und native Decoder-Ressourcen; Cloud-Build erfolgreich. Physische Kamera und externer Produktabruf nicht live geprüft.

## 2026-10-16 — Scan-Profile durchgängig erhalten

- Bildanalyse gibt Mikronährstoffe, Bezugsgewicht, Herkunft und vorhandene Zutaten direkt an den Eintrag zurück. Formular, Katalog-Speichern, Wiederholen und Shutter-Schnelleinstieg erhalten diese Daten.
- Portionsänderungen skalieren Makros, Mikros und Zutatenmengen gemeinsam; kleine Mikronährstoffwerte bleiben erhalten. Barcode-Herkunft wird ebenfalls weitergereicht.
- Lokaler v3-HTTP-/SQLite-Pfad und v4-JSON-Pfad erhalten die Scan-Details. v4 aktualisiert Mikronährstoff-Tagesaggregate beim Bearbeiten, Verschieben und Löschen dieser Einträge.
- Prüfung: 3 Profil-/Skalierungstests, HTTP→SQLite→Edit-Test mit isoliertem temporärem Speicher, v4-Speicher-/Move-/Delete-Test mit In-Memory-SQLite; Cloud-Build erfolgreich. Keine Laufzeitdaten migriert.

## 2026-10-16 — Cloud-Backup und Wiederherstellung

- Setup bietet JSON-Export für eigene Firestore-Tageslogs, Wasser, Tagesnotizen/AI-Pending-Texte, private Essens-/Supplement-Kataloge, Profil/Settings und Fuel Frame. Export wartet auf bestätigte SDK-Schreibvorgänge; offene Outbox-Befehle müssen zuerst synchronisiert werden.
- Import prüft Formatversion, Konto, erlaubte Dokumenttypen/IDs, Eintrags-IDs, Mengen und Größen. Vorschau vor einer eigenen Wiederherstellen-Schaltfläche; additive Transaktionen erhalten aktuelle Werte und Löschmarkierungen. Unterbrochene Wiederherstellung nennt Fortschritt und kann ohne Duplikate wiederholt werden.
- Quelle ist ausdrücklich die Cloud, auch wenn Setup lokal geöffnet wird. Server-/SQLite-Daten gehören nicht zu diesem Cloud-Backup.
- Prüfung: 5 Tests für Validierung, Konto-/Pfadgrenzen, konfliktfreie Zusammenführung, Export/Import-Roundtrip, konkurrierende Änderungen und Wiederaufnahme; Cloud-Build erfolgreich.

## 2026-10-16 — Browser-Startblocker behoben

- Der gebaute Cloud-Client blieb im Firefox mit `Component app-check has not been registered yet` leer. App Check und Messaging fehlten in den gemeinsamen Firebase-Package-Aliasen; beide Build-Konfigurationen lösen sie nun wie die übrigen SDK-Module auf.
- Verifiziert: Cloud-Build und isolierter Firefox-Browserlauf bei 390×844. Setup/Backup wird gerendert, Backup-Aktionen sind ohne Konto gesperrt; Barcode-Nummer → simulierte OFF-Antwort → Beschreibung, 100-g-Bezugsportion und Makros im editierbaren Formular. Screenshot unter `/tmp/fuel-barcode-mobile.png`. Kein echter Cloud-Login/Schreibzugriff, kein Live-OFF-Abruf.

## 2026-10-16 — Abschließende Integration und Prüfung

- React Query führt Offline-Lese-/Schreibaufrufe sofort aus, damit Firestore-Cache und persistente Outbox erreichbar bleiben. Offline-Replay ergänzt den Mahlzeiten-Katalog im selben Transaktionsschritt und verhindert doppelte Nutzungszählung.
- Direkte SDK-Schreibfehler von Profil, Fuel Frame und Tagesnotizen werden sichtbar gemeldet. Supplement-Löschmarkierungen bleiben erhalten. Wochen-Mikronährstoffe werden ohne Rückschreiben berechneter Tagesdaten ausgewertet, einschließlich Herkunft je Mahlzeit.
- Mobile Dialoge sind auf die Viewport-Höhe begrenzt, scrollbar und haben einen zugänglichen Schließen-Button; Katalog-Fotologs erzeugen neue Ereignis-IDs.
- Verifiziert: 25 JavaScript-Tests in 8 Dateien (`npm run test:unit`), 1 Python-Test mit In-Memory-SQLite, Local- und Cloud-Build inklusive SW-Versionierung, `git diff --check`. Isolierter Firefox-Browserlauf bei 390×844 und 320×568: Backup ohne Login gesperrt; Barcode-Abfrage mit simulierten OFF-Daten übernimmt Beschreibung, Bezugsgewicht und Makros ins editierbare Formular; kleiner Dialog scrollt ohne horizontalen Überlauf.
- Kein Live-Firebase-Login oder Schreibtest mit echten Nutzerdaten, kein physischer Kameratest. Änderungen sind noch nicht deployed.

## 2026-10-17 — Offline-Cache bei Updates
Gemeinsame mini-app-shell erweitert bzw. aktualisiert: versionsunabhängiger öffentlicher API-Cache mit Migration, Asset-Precache standardmäßig aktiv, fehlgeschlagene Installation ersetzt bestehenden Worker nicht. IndexedDB/localStorage bleiben unverändert. Geprüft: 13 Shell-/Update-Tests, Private-Request-Test, Vendor-Parität. Kein Push/Release; kein physischer Geräte-Test.

## 2026-10-23 — Omega-3 als Schwerpunkt der Mikro-Erkennung

- ALA, EPA, DHA, DPA und EPA+DHA separat im gemeinsamen Nährstoffvertrag, Python-Schemas, CLI und Web-Erkennung ergänzt. Text-/Foto-/Mikroanalyse sowie Zutaten-/Supplement-Recherche erhalten Regeln für Einheiten, Portionen, Ölmengen und unbekannte Werte.
- USDA-EPA-Lücke geschlossen; g/mg explizit behandeln, unspezifisches 18:3 nicht als ALA ausgeben. Ableitungen addieren keine Gesamtsummen doppelt und erfinden keine Fettsäure-Aufteilung.
- 250-mg-Referenz auf EPA+DHA begrenzt (EFSA); Gesamtsumme/Einzelarten ohne pauschalen Prozentwert. Wochenansicht zeigt Datenabdeckung und bekannte Mengen; fehlende Details bleiben unbekannt statt scheinbar Null. Neue SQLite-Spalten sind nullable; Schema-Version erneuert alte Aggregat-Caches beim nächsten Abruf.
- Schwerpunkt, Datenvertrag, Grenzen und nächste Vertiefung in OMEGA3.md dokumentiert. Historische Profile werden nicht per KI zurückgefüllt.
- Verifiziert: komplette JS-Suite (13 Testdateien), 6 Python-Tests einschließlich USDA-Fälle, v4-Schema/Wochenabfrage und Scan-Persistenz; Local- und Cloud-Vite-Build erfolgreich; git diff --check sauber. API-/OCR-Antworten synthetisch, keine echten KI-Aufrufe oder Änderungen persönlicher Laufzeitdaten; kein Push/Deploy.

## 2026-10-23 — Release-Metadaten beim Omega-3-Release bereinigt

- Öffentliche Repository-URLs werden aus Protokoll, Host und Pfad aufgebaut; Zugangsdaten, Query und Fragment werden ausgeschlossen. Fix aus der gemeinsamen mini-app-shell-Quelle nach Fuel portiert.
- Gezielte Tests mit temporären Git-Repositories und künstlichem Token in beiden Generatoren erfolgreich.

# Python Backend Poetry Standard (2026-10-29)

- Python-Abhängigkeiten laufen jetzt einheitlich über `backend/pyproject.toml` + `backend/poetry.lock`; die parallele `requirements.txt`-Liste entfernt. README und Abhängigkeitsübersicht an Python 3.14+, Poetry 2+, SQLite als tatsächlichen Desktop-Produktionsspeicher und den optionalen PostgreSQL-Pfad angepasst.
- `backend/start-server.sh`, `fuel-devctl` und der `/opt/fuel-python`-Deploy installieren/verwenden dieselbe Poetry-Projektumgebung in `backend/.venv`; Migration und Uvicorn laufen mit dem gelockten Environment. Fuel API bleibt auf :4000; kein VitalOS-Portwechsel.
- FastAPI-Startup auf `lifespan` umgestellt; Backfill-Ausgabe nutzt den Uvicorn-Logger.
- `httpx` ist als direkte API-Abhängigkeit eingetragen; die bereits gelockte Version bleibt bestehen. PyPI war nicht erreichbar, daher den Hash mit Poetrys Locker aktualisiert statt die Paketauflösung zu ändern.
- Geprüft: `poetry -P backend check --lock` meldet `All set!`; kein Testlauf, Deploy oder Dienst-Restart ausgeführt.

## Fuel FastAPI in VitalOS; Port 4000 stillgelegt (2026-10-29)

- Auf Nutzerfreigabe `fuel-python.service` gestoppt und deaktiviert. Port :4000 ist geschlossen; Firebase bleibt der Produkt-Einstieg. Die Router laufen lokal im VitalOS-Backend auf :8000 unter `/api/fuel/*`; Coach-Forwarding ist live.
- `deploy.sh prod`, `fuel-prodctl` und `fuelctl` installieren/aktivieren den separaten Python-Dienst nicht mehr und prüfen stattdessen VitalOS `/api/fuel/health`. Eine alte Unit wird bei einem lokalen Prod-Deploy deaktiviert.
- Boot-Report-Registry von `VitalOS-Buchhaltung-API` auf `VitalOS-API` aktualisiert, damit :8000 als gemeinsame API erscheint.
- Live geprüft: Fuel und VitalOS Health auf :8000 sowie Coach `/api/fuel/health` liefern 200; :4000 ist geschlossen und `fuel-python.service` ist `inactive`/`disabled`. SQLite-Integrität und Alembic-Revision geprüft. Keine Testsuite ausgeführt.

## Fuel API in VitalOS Workspace eingebunden (2026-10-29)

- Fuel-Router sind in `backend/api/integration.py` aus dem Fuel-Source-Repo gruppiert und können sowohl von der Fuel-Standalone-App als auch vom Workspace-Server verwendet werden. Fuel-Migration/Backfill teilen denselben Initialisierungspfad.
- Die Workspace-Komposition mountet nur API-Router unter `/api/fuel/*`; der Fuel-Static-/SPA-Catch-all bleibt außerhalb. Fuel nutzt `FUEL_DATABASE_URL`, damit seine vorhandene SQLite-DB nicht mit VitalOS-Postgres kollidiert.
- `poetry -P backend check --lock` und `git diff --check` geprüft. Keine automatisierten Tests ausgeführt.

- Host-Aktivierung: Fuel-Backfill ignoriert jetzt JSON-Dateien, die keine Tageslogs sind, etwa `catalog.json`, und überspringt nicht lesbare/verschwundene Dateien. Der Docker-Daten-Mount erhält die absolute Symlink-Auflösung des Fuel-UID-Datenbaums; PostgreSQL-URL im VitalOS-Container erzwingt den installierten `psycopg2`-Treiber.
- Live geprüft vor Stilllegung: VitalOS `/health`, Fuel `/api/fuel/health`, Coach `/api/fuel/health` sowie Standalone-Fuel-Oberfläche und Health auf :4000 antworteten mit 200. Nutzer hat danach bestätigt, dass alle Fuel-Nutzer Firebase verwenden und die lokale API ungenutzt ist; Details siehe Abschnitt „Fuel FastAPI in VitalOS; Port 4000 stillgelegt“.


## 2026-10-30 — Fotoscanner für Jakob

- Globales `~/TODO.md`, Repo-TODO und Vertex-Roadmap mit dem tatsächlichen Code abgeglichen: Barcode-Decoder/Nummerneingabe/OFF/localStorage-Cache, Supplement-Vertex und entfallene vorzeitige Micros-Schreibvorgänge waren bereits vorhanden.
- Scanner bietet vor dem KI-Aufruf eine ausdrückliche Katalogauswahl mit vollständigen Makros. Katalogportion, Nährstoffherkunft und Katalog-ID bleiben erhalten; es wird keine Meal-Ereignis-ID aus dem Katalog kopiert. Automatische Namenserkennung aus beliebigen Fotos erfordert weiterhin die Bilderkennung.
- Cloud-Fotoschema liefert Hauptzutaten mit Mengen und Makros. Text und Foto teilen `mealComponents.js`; Portionskorrekturen skalieren Zutatenmengen und Zutatenmakros neben den Meal-Makros/Micros. Vorhandene normalisierte Komponenten und per-100-g-Referenzen bleiben unterstützt.
- Bildqualität nach Typ: Essen 1280 px/0,82, Etikett/Beleg 2048 px/0,92. Barcode-Decoder erhält weiter das unverkleinerte Bild.
- Foto-Warteliste in IndexedDB mit Konto, ursprünglichem Log-Datum und Scan-Typ: offline automatisch sichern, nach Online-Fehler auf Wunsch sichern; bewusste Wiederaufnahme und Entfernen mit sichtbarem Status. Maximal zwölf Bilder bis je 8 MB pro Konto/Gerät. Kein anonymer Cloud-Speicherbereich; Konto-Wechsel schließt den Dialog und verhindert späte Ergebnisübernahme. Andere Tage werden angezeigt und verlangen die passende Log-Datumsauswahl. Erfolgreiche Übernahme entfernt das Foto aus der Warteliste; der anschließende Formularentwurf bleibt wie bisher flüchtig bis zum Speichern.
- Shutter und Log-Scanner teilen denselben Dialog, einschließlich Katalog/Barcode/Warteliste. Die Kamera pausiert während des Dialogs; Vorschau-Object-URLs werden freigegeben. Die Analyse selbst schreibt weder Meal-Logs noch Micros.
- App-Check-Site-Key in Check-/Preview-/Live-CI verdrahtet (`vars.VITE_RECAPTCHA_SITE_KEY`, alternativ gleichnamiges Secret). Lokaler Key vorhanden; Projektregistrierung, CI-Variablenwert, Enforcement und echte Tokens bleiben offen. Rein lesender Prüfversuch ohne nutzbaren gcloud-Zugriffstoken; keine Firebase-Projekteinstellungen verändert.
- Validierung: 121 JavaScript-Tests erfolgreich; neue Pipeline-Tests mit künstlicher SDK/Canvas-Grenze prüfen Zutaten, Bildqualität, Offline-Verhalten und fehlende vorzeitige Schreibvorgänge. Queue-Tests prüfen Konto-Wechsel, Datums-/Datei-Erhalt, Größen-/Anzahlgrenzen und Speicherfehler. Anschließende gezielte Tests nach Katalog-ID-Ergänzung ebenfalls grün.
- Bestehende Release-Test-Fixture von `src/views/Test.jsx` nach `src/views/Food.jsx` umbenannt: Der bestehende Release-Filter schließt Test-Dateien aus, dadurch war die erwartete Release-Metadatenantwort zuvor null. Produktionslogik unverändert. Git-Unterprozesse der Suite benötigten Ausführung außerhalb der Sandbox.
- Cloud- und Local-Vite-Build erfolgreich (bekannte Chunk-Größenwarnung). Isolierter Thorium-Test mit echten React-/Radix-Komponenten und IndexedDB, künstlichen Konten/KI-Antworten: Katalog überspringt KI, Offline-Foto übersteht Reload, Konto-/Datumswechsel isoliert, Wiederaufnahme normalisiert Zutaten; 320×568 scrollbar ohne horizontalen Überlauf, Escape schließt den Dialog. Screenshot: `/tmp/fuel-scanner-review/mobile.png`.
- Kein echter Kamera-/Firebase-/App-Check-Token-Test, kein Push/Release/Deploy. Geräteabnahme nach Freigabe weiter offen.

## 2026-10-30 — Fotoscanner veröffentlicht

- Auf ausdrückliche Nutzerfreigabe die sieben lokalen Fuel-Commits einschließlich Scanner `d4ba0ae` nach `origin/dev` gepusht. Der dev-Pre-Push-Hook hätte zusätzlich einen unbenötigten lokalen Backend-Staging-Deploy ausgeführt; für diesen geprüften Firebase-Release gezielt übersprungen.
- Vorhandenen lokalen öffentlichen reCAPTCHA-Site-Key als Repository-Variable `VITE_RECAPTCHA_SITE_KEY` gesetzt; kein Secret-Wert ausgegeben. Registrierung/Enforcement und echte App-Check-Tokens damit noch nicht nachgewiesen.
- Release-PR #6 (`https://github.com/Vital-OS/fuel-dev/pull/6`) nach grünem Check automatisch mit Merge-Commit `746e3ac` nach `master` übernommen. Standalone-CI `41050794246` erfolgreich; `https://fuel-vos.web.app` liefert HTTP 200 und Release-Metadaten mit diesem Commit. Tatsächliches App-Bundle `/assets/index-CrDf4wmY.js` enthält Foto-Warteliste, Etikett-Modus und den App-Check-Site-Key. Service Worker zuletzt geändert: 2026-10-30 11:50:19 UTC.
- Anschließend `vos-release fuel --yes` im sichtbaren Kitty-Tab: `vitalos`-Branch des Fuel-Checkouts auf `746e3ac` gepusht, Lockfile-Check grün, Fuel-Pointer im Meta-Repo mit `17db6ae` committed und gepusht. Der vorher vorhandene Meta-Commit `987a901` enthielt ausschließlich pnpm-Sandbox-Dokumentation und ging mit hinaus. Shell-CI `41051151490` scheiterte anschließend am bisher fehlenden Shell-Export `messaging` für Fuel; Integrationsfix und Abschluss siehe unten.
- Keine Fuel-Mini-App, Firestore-Rules oder Push-Functions veröffentlicht. Physischer Kamera-/Jakob-Gerätetest und echte App-Check-Projektprüfung bleiben ausstehend.

- Shell-Abschluss: kompatiblen `messaging`-Live-Export im gemeinsamen Firebase-Layer ergänzt (VitalOS `2e69ba3`), einschließlich Regressionstest für unterstützte/nicht unterstützte Browser und Fehler bei der Support-Prüfung. Neuer Test und bestehender 6Pack-Auth-Test grün, vollständiger lokaler pnpm-Firebase-Build grün. Shell-CI `41051683942` erfolgreich; `https://vitalos.web.app` liefert HTTP 200 und `/assets/index-DKFGd6dq.js` mit Foto-Warteliste, Etikett-Modus und Katalogübernahme. Service Worker: 2026-10-30 11:57:46 UTC.
- Abschließender Live-Browsertest mit frischem, isoliertem Profil ohne Login: Fuel und VitalOS rendern ihre Login-Oberflächen ohne unbehandelte JavaScript-Fehler. Kein authentifizierter Scan, keine Änderung echter Nutzerdaten. Dev-Quelle, Fuel-Produktionsbranch und Shell-Pointer sind gepusht; Fuel-Mini-Apps unverändert.


## 2026-10-31 — Dev-Projekte unter ~/dev

Lokale Entwicklungspfade und betroffene Verknüpfungen auf `~/dev/*-dev` umgestellt. Runtime-Daten, Branches und Release-Checkouts behalten ihre Zuständigkeit. Keine Pushes oder Releases. Gesamter Umzug und Prüfungen: `~/RESULTS.md`.

## 2026-10-31 — Schlankes lokales Deployment

Lokales Produkt mit expliziter Runtime-Allowlist, eigenem Server-Paket/Lockfile (12 direkte Node-Abhängigkeiten), Python-Helfern und Python-Umgebung. Kataloge zentral unter ~/.aos/fuel/catalogs; keine Links zu Quellrepos. Stage/Prod bauen keine Frontends im Ziel. Dry-run ergänzt.

Payload 3.25 MB plus 146 MB Node-Laufzeitbibliotheken. Offline-Node-Installation, isolierte Python-Paketinstallation und Vision-/Katalog-/Compose-Imports, Fastify-Requests für Health, SPA und lokale Nutrition-Logs sowie Filter-Regressionsprüfung erfolgreich. Kein /opt-Deploy oder Push.

## 2026-11-01 — Splash blockiert nicht mehr auf Service-Worker-Update

Die vendorte Mini-App-Shell mit der aktuellen VitalOS-Quelle synchronisiert. Ein langsamer Netzwerk-/Service-Worker-Updatecheck hält den Splash nicht mehr offen; er verschwindet nach dem App-Start (mindestens 200 ms, maximal 12 s nur falls der App-Root gar nicht bereit wird).

## 2026-11-02 — Ernährungstrainer-Modul und Fastentimer

- Neuer Fuel-Tab „Modul“ bündelt sechs Lernblöcke aus den lokalen FlexyFit-Skripten (Ernährungslehre/Bedarf, Erhebung/Beratung, Ernährungsformen, Ernährungsphysiologie, Sporternährung, beruflicher Rahmen), lokalen Fortschritt und einen vierteiligen Selbstcheck.
- Die Master-MOC liefert jetzt den vollständigen Curriculum-Index mit 11 A-Lizenz- und 4 B-Lizenz-Fächern. Die sechs Kurskarten sind als erste thematische Lernzugänge gekennzeichnet, nicht als vollständiger Inhaltsersatz; lokale Notizen/Konvertierungen sind von Originalskripten abgegrenzt. Eine Modulnummer wird nicht behauptet.
- Die Pflichtaufgabe wurde direkt im Original-PDF geprüft: sieben Tage, Lebensmittel und Getränke in Vormittag (00–12), Nachmittag (12–18), Abend (18–00), Kalorien je Tag. Das Modul führt zum Fuel-Log und vorhandenen Report; es weist darauf hin, die konkreten Abgabeanforderungen zu prüfen.
- Neuer Fuel-Tab „Fasten“ bietet Start, optionales persönliches Zeit-Ziel, laufende Anzeige, Beenden/Verwerfen und die letzten 20 Sitzungen. Speicherung lokal im Browser, je angemeldetem Konto getrennt; keine Übernahme in Mahlzeiten, keine Cloud-Synchronisierung und keine Fastenempfehlung.
- `pnpm run build:firebase` erfolgreich; bestehende Warnung zu Chunkgrößen über 500 kB. Keine Tests ausgeführt, nicht gepusht oder deployed.


## 2026-10-31 — Dependabot

Enabled Dependabot alerts and security updates. Configured weekly GitHub Actions and npm/pnpm updates plus Python dependency updates; version updates target `dev`. Minor/patch updates are grouped; vendored mini-app-shell copies stay maintained at their source. Validated YAML, repository manifest paths and update targets.


## 2026-11-07 — Gemini CI-Agent aktiviert

- Agent-Workflow und lokale Trigger für `fuel-dev` auf `dev` eingerichtet; `GEMINI_API_KEY` als Actions-Secret gesetzt.
- `Check`/Preview und Agent-Run [42405225362](https://github.com/Vital-OS/fuel-dev/actions/runs/42405225362) waren auf Commit `a980265b` grün. Dieser Lauf war ein No-op auf einem erfolgreichen Check; ein roter Code-Fehler wurde noch nicht absichtlich simuliert.
- Pushes und PR-Merges verwenden die eng berechtigte `GITHUB_TOKEN`-Workflow-Berechtigung; kein separates `SYNC_TOKEN` erforderlich.
## 2026-11-08 — Konkrete Uhrzeit pro Supplement-Einnahme

- Supplement-Logs erhalten jetzt zusätzlich zu `time_of_day` (Planer-Kategorie) ein konkretes `time`-Feld. Manuelles Erfassen bietet eine Uhrzeitauswahl; Schnell-Log, Checkliste und Wochentracker erfassen den tatsächlichen lokalen Log-Zeitpunkt.
- Die erfassten Einnahmen zeigen Uhrzeiten; der Tagesbeitrags-Review ordnet Einträge chronologisch und zeigt die Uhrzeit in jeder Zeile. Bestandslogs ohne `time` bleiben ohne erfundene Uhrzeit.
- Nicht gebaut/getestet; keine Cloud- oder Firebase-Daten verändert.

## 2026-11-08 — Supplement-Katalog nach Login und Umgebung getrennt

- Lokal authentifizierte API-Aufrufe senden das Firebase-ID-Token; Backend-Runtime- und Firestore-Scope werden dadurch dem verifizierten UID zugeordnet.
- Ohne Login nutzt der lokale API-Kanal den versionierten Repo-Katalog. Staging setzt Repo-Scope und den direkten Dev-Checkout-Pfad explizit; `/opt` setzt Runtime-Scope und Port 7000 erzwingt ihn.
- Ergänzender Backend-Push/Sync lädt Supplement-Kataloge ausschließlich aus dem UID-passenden Runtime-Pfad unter `~/.aos/fuel`; Repo-YAML bleibt Dev-/Staging-Daten.
- Keine Firebase-/Firestore-Daten geändert; nicht gebaut oder getestet.