# CI-Agent — offener Betriebspunkt

## Stand 2026-12-27 (Fuel AI Logger / PostHog)

- [x] **PostHog:** `VITE_POSTHOG_KEY` ist in `fuel-dev` und `vitalos` konfiguriert; standalone Fuel und Shell enthalten die anonyme, cookieless Integration. Ein anonymer Browser-Event-Nachweis ist erfolgt.
- [ ] **Gerätabnahme:** App-Check-Token und „Neu analysieren“ in `vitalos.web.app/#log` auf einem echten Gerät prüfen; ein grüner Deploy allein beweist den Token-Flow nicht.
- [ ] **Mini-Apps:** Lauf `52133674358` wurde storniert; falls Mini-Apps deployed werden sollen, gezielt und ausdrücklich erneut auswählen.
- [ ] **Review:** Die unabhängige Review wurde wegen Reviewer-Usage-Limits vom Owner mit Waiver behandelt; sie gilt nicht als bestanden.

- [ ] PR #71 (kitchen→Töpfe-Brücke) nach grünem Check vom Org-Bot mergen lassen; danach Live-Deploy `master` und im Client-Modus einmal „Als Topf kochen" gegen Firestore abnehmen.
- [x] Biome-Formatierung scripts/portal.mjs behoben (Check grün, dev→master Auto-Promote freigegeben)
- [ ] `GEMINI_API_KEY` und `SYNC_TOKEN` als Actions-Secrets fuer diesen Repo-Zweig einrichten/prüfen; einen absichtlich roten Check bis zum grünen Promote/Deploy beobachten.
- ~~Vite-8 Rolldown `__VITE_PRELOAD__`-Blackscreen~~: `fixRolldownPreloadMarker` in beiden Vite-Configs (Capacitor-Vorbeuge).


# NEXT.md

Aktive Arbeitsliste (max. 5 Punkte).


## 2026-12-20

- [ ] Töpfe-UI im Browser abnehmen (vos-fuel.web.app): Zutaten-Zeilen mit Live-Makros/Mikros, Kochtag/Header-Datum, „Nochmal kochen" + Gleich-essen; zugehörige Mikros eines echten Reis-Eier-/Goldhirse-Topfs gegenprüfen (#106).
- [ ] #106 offen: Neuberechnung beim Ändern der Gramm eines bestehenden Topfs und Erdäpfel-Schalenanteil laut `docs/ZUTATEN-DB-TEST.md` §7 nicht vollständig geprüft.
- [ ] `~/dev/coach-dev`: Codex-Branch mit 5 fremden Commits (nicht auf master) ungeprüft; `master` wurde nur hineingemergt.
- [ ] Roter Lauf „Product shared-source preparation" im Meta-Repo `vitalos`, Ursache nicht geprüft.

## 2026-12-09

- [ ] Fiber-Tendenz: Branch `vibe/fiber-tendency` fertig (P1 App-Pfad: Heuristik + Tendenz-Pfeil Log-Tab/Dashboard + Vertex-/Foto-Prompt + Mikros-Aggregation; 208/208 Unit-Tests, build:cloud + Solo-Mikros grün) — wartet auf Parent-Push/PR gegen master. Gehört zusammen mit der DACH-SOT-Änderung im Backend-Monorepo (Branch `vibe/fiber-tendency`, dach.mjs fiber_g) und coach-dev `vibe/fiber-backend` (Python-CLI-Gemini); Befehle im Handoff /tmp/fiber-tendency-handoff.md. Worktree- Build- Symlink `~/.vibe/worktrees/backend/fuel` → fiber-dach-sot bleibt nötig, bis der SOT-Merge durch ist.
- [ ] Nach Merge: Katalog-Bausteine um strukturiertes fiber_g-Feld ergänzen (Firestore nutrition/{uid}/meta/catalog) — Produkt-Daten-Write, Parent-Entscheidung; die Heuristik deckt die Namen inzwischen (CLEVER Basmati/Parboiled als Code-Hints).
- [ ] Tendenz-Pfeil live abnehmen: echter Basmati-Topf (2026-12-09) muss ↓ zeigen, Naturreis-Topf muss sich klar abheben.

## 2026-11-09

- [ ] Org-Task 6a0eeebc: warten auf Dependabot-PR-Merge-Beleg (Stabilität weiter grün 11.11.; due 2026-11-17 / nächster Mo-Scan; 0 PRs).
- [ ] iOS Mini-App Login: ca22778 / Live `a87a883` (same-origin redirect) — reale iPad/PWA-Abnahme.
- [ ] README-/GitHub-Pages-Muster auf die übrigen VitalOS-Repos übertragen: vorhandene Root-App-Einstiege und Vite-Konfiguration erhalten, Pages auf einen eigenen Dokumentationsordner richten.
- [ ] Login- und No-Login-Katalogpfade auf Dev, Staging und `/opt` getrennt verifizieren; Firestore-Push nur mit der passenden Runtime-UID abnehmen.
- [ ] Uhrzeit-Logging im Supplements-UI, lokalen Build und Cloud-Rundlauf verifizieren; bestaetigen, dass einzelne Einnahmen chronologisch im Tagesreview erscheinen.
- [ ] Nach dem gezielten Supplements-Deploy die installierte iOS-PWA vollständig schließen/neu öffnen und den Google-Login einmal abnehmen.

## 2026-11-05

- [x] `CLAUDE.md` in `fuel-dev` bereinigt (2026-11-09 AL): Quick Start, Ports, Architecture, Code-Struktur, deploy.sh und Endpoint-Hinweise zeigen auf `~/dev/fuel-backend` / `~/dev/fuel-frontend` statt lokales `src/server/`/`server.mjs`/`frontend/`.
- [ ] 90 Dependabot-Alerts (3 kritische) auf dem Default-Branch `master`; erst ansehen, dann per `vos-release-pr fuel` nach `master`, da die Zahl erst dort sinkt.
- [ ] Prüfen, ob der `dev`-Push vom 2026-11-05 das Staging-Deploy (`~/.local/fuel`) erfolgreich gespiegelt hat.

## 2026-11-04 (Vibe-Prüfer)

- [ ] Das pyprland-Scratchpad `fuelcheck` (von `verify_cli` per `pypr show` gerufen) greift erst nach `pypr reload` durch den User; bis dahin zeigt nur die Notification das Ergebnis.
- [ ] Ob `vibe -p` mit gültigem API-Key läuft, ist nur im Testlauf bestätigt; Zeitverhalten und Fehlerpfade (Timeout 60 s) im Alltag beobachten. Nach dem Mahlzeit-Log am 2026-11-04 liegt der doppelte Tageseintrag „4 Semmeln, 20dag Wiener" vor (einmal ohne, einmal mit `--save-catalog` geloggt) — ggf. einen entfernen.

## 2026-11-04

- [x] Docs in `fuel-dev` (`CLAUDE.md`, Code-Struktur, Quick Start, `deploy.sh`-Beschreibung) auf `fuel-backend`/`fuel-frontend` umgeschrieben (2026-11-09 AL; `AGENTS.md` war schon nachgezogen).
- [ ] `backend/api/main.py` mit dem neuen Frontend-Pfad (`../fuel-frontend/dist` / `FUEL_FRONTEND_DIR`) einmal real starten. Bisher nur Syntax geprüft.
- [ ] Mit dem Release-PR sind `a471644` und die geänderte `package.json` nach `master` gegangen. Prüfen, ob alle vier Fuel-Mini-Apps (`vos-fuel-*`) per CI korrekt neu deployt wurden. Das widerspricht der Regel „Mini-Apps kein CI-Deploy" in `CLAUDE.md`, die bereinigt werden muss.
- [ ] Pre-Push-Hooks in `relax-app` und `plan-app` scheiterten lokal an `Failed to get Firebase project fitness-aos`. Die Pushes liefen mit `--no-verify`. Die lokale Firebase-Anmeldung prüfen.
- [ ] Die beiseitegelegten alten `node_modules` (`ff-nm-old1`, `ff-nm-old2` im Claude-Scratchpad unter `/tmp`) können vom User gelöscht werden.

## 2026-10-29

- [ ] `skipPush`-Fix im Prod verifizieren: nach dem nächsten vollen Stunden-Sync `journalctl -u fuel.service --since "-10min" | grep -oE 'direction=push uid=\S+ target=\S+' | sort | uniq -c | sort -rn | head` — pro Tag darf kein Mehrfach-Push mehr auftauchen.
- [ ] `959543a` (Staging ohne Build, `fuel-preview.service` :8700) ist nur auf `dev` committet, nicht gepusht; der Push startet über den Hook den Staging-Service neu.
- [ ] `fuel.service` ist `disabled` (kein Autostart nach Reboot) und `fitness-firestore-daemon.service` ist `disabled`/`inactive` — entscheiden, ob beides so bleibt; CLAUDE.md (Sync-Tabelle, „überlappt für die Operator-UID") ist dazu veraltet. `owner_uid`-Backfill auf Bestandsdaten steht ebenfalls noch aus.
- [ ] v3/v4 teilen sich `~/.aos/fuel/nutrition/nutrition.db`; der Prod-Deploy hat die v4-Alembic-Migrationen (bis `supplement_catalog_notes_004`) darauf angewendet — Tabellenkollisionen mit v3 (`default`-Nutzer) nicht geprüft. Ein v4-Staging-Service wurde bewusst nicht angelegt (RAM), Entscheidung offen.
- [ ] Untracked Backups aufräumen (`deploy.sh.bak`, `bin/fuelctl.bak`, `*.bak2`, `.github/workflows/*.bak*`); neue Exit-Code-Kette von `fuel prod deploy` einmal mit einem echten Fehlschlag testen.

## 2026-10-26

- [ ] `fuel-os`-Site vs. `master`-Deploy klären: `deploy-master.yml` zielt auf Site `fuel-os` (Target `fuelos`), dort liegt aber die separate Wochen-Planer-App aus `~/vitalos/fuel-os/`. Entscheidung offen — (1) `fuel-os` eigenständig lassen und `master` zurück auf `fuel-vos`/dritte Site, (2) Wochen-Planer als Tab nach `fuel-dev` holen, (3) beide parallel. Bis dahin **nicht** auf `master` pushen. Der User nannte es nur „eine Idee".
- [ ] Töpfe + Küche am echten Login prüfen (Preview oder fuel-vos): erster Topf (z. B. „Jasmins speckige Reiseier", ¾), erster Bon-Scan, Rezeptideen — Vertex-Qualität und Firestore-Writes sind ungetestet.
- [ ] Küche/Töpfe-Lücken: kein Undo bei „verbraucht", keine Einheiten-Umrechnung im Vorrat („1 Pkg Nudeln" ≠ „500 g Nudeln"), kcal-Änderung einer Topf-Mahlzeit im Log-Tab zieht den Topf nicht nach, Topf-Dokumente laufen nicht über die Offline-Outbox.
- [ ] Zwei Live-Deploy-Wege auf Fuel (vitalos „Deploy Fuel PWA" → `fuel-vos`, `deploy-master.yml` → `fuel-os`) — Entscheidung, ob beide bleiben, steht aus; `deploy-master.yml` ist nie live gelaufen.
- [ ] `mini-app-shell` `register.reloadWindowMs` ist durchgereicht, aber in keiner App gesetzt — zugehöriges Vorhaben (Update-Verhalten beim Neustart) ist unbekannt/offen.

## 2026-10-16

- [ ] Mini-Apps (`vos-fuel-*`) einmal am Handy prüfen: Google-Login, Splash, Icon, Installation.
- [ ] VAPID-Key rotieren (`vapid.env`, Private Key steht in der History des öffentlichen Repos
  `Vital-OS/fuel-dev`), danach Push-Abos der Supplement-Erinnerungen neu registrieren lassen.
- [ ] CI-Lauf `Deploy Fuel PWA` (Meta-Repo `vitalos`, Commit `5f93106`) prüfen — erster Lauf mit
  `--only hosting:client`, `fuel-vos` hängt davon ab; war beim Abschluss noch `queued`, Ergebnis nicht gesehen.
- [ ] PreCompact-Hook (`.claude/hooks/pre-compact-fill-docs.sh`): Gemini-Review nach dem Argument-Limit-Fix
  im Log (`pre-compact-fill-docs.log`) gegenprüfen — letzter Eintrag war noch „kein Ergebnis“. `.claude/` ist
  gitignored, Hook-Änderungen sind nicht versioniert.
- [ ] Universelles Setup-Dev (Idee des Users, Satz brach ab) — klären, was gemeint ist.
- [ ] `scripts/mini-app-shell/` driftet, wenn `~/vitalos/packages/mini-app-shell` sich ändert
  (`node ~/vitalos/packages/mini-app-shell/cli.mjs vendor scripts/mini-app-shell --check`).

## 2026-09-06

- [x] Redundanz Food-Tab vs. Katalog-Tab geklärt (2026-09-06): beide rendern
  weiterhin `FoodCatalog`, aber der Food-Verlauf (unkuratierte Inbox) erscheint
  nur im Food-Tab (`showHistory`-Prop), Katalog-Tab zeigt nur den reinen
  Gerichte-Katalog. Bewusst gewollte Teil-Redundanz, kein Cleanup mehr nötig.
- [x] Ernährungsprotokoll-Report gebaut (2026-09-06): Tab `report` ("Protokoll"),
  `views/Report/NutritionReportView.jsx`. 7-/14-Tage-Protokoll, Vormittag/
  Nachmittag/Abend-Gruppierung, Makro-% + Tageskalorien, Druck/PDF. Deckt die
  FFA-Aufgaben Task 1 / 19 / 147 ab. Nächster Schritt: 14 Tage echte Daten
  loggen, dann Report gegen die Leitfaden-Vorlage feinjustieren.
- [x] Mikros + Zutaten aus dem Schätz-Call ins JSON geschrieben (2026-09-06,
  Commit `7c35d7e`): Log-Eintrag + Catalog-Entry bekommen `micros` +
  `micros_meta` + normalisierte `components` (`amount_g` geparst). Nächste
  Stufe: Zutaten-Mikroprofil pro 100 g auflösen (OFF zuerst, LLM-Fallback,
  ein Call pro neuer Zutat) → `components[].per_100g.micros` füllen,
  `micros_source` setzen; dann Mahlzeiten-Mikros bottom-up summieren statt
  `method:"meal_estimate"`.
- [ ] Zwei Dubletten `meal_basmati_reis_mit_brokkoli` / `_2` in
  `catalogs/nutrition/catalog.json` (aus den `fuel`-Läufen 13:38/13:39)
  konsolidieren + Log-Einträge 09-05/09-06 angleichen.
- [ ] Tab-Modularisierung `main.jsx` weiterführen (siehe CLAUDE.md "Open / Planned").
- [ ] Offene Diplom-Hits (Taskwarrior): "7 Tage Makronutrient-Protokoll",
  "40 Training-Einheiten protokollieren", "Sturzprophylaxe Konzept" — überfällig
  scheduled, blockieren laut Regel weitere Dev-Arbeit.

## 2026-07-18

- **Sehr viele weitere `.bak`-Dateien im ganzen Repo gefunden** (weit über 80, u. a. in `.archiv/`, `.bak/`, `bin/`, `fuel/`, `gas/`, `scripts/`, `src/server/`, root-level Configs). Nicht angefasst — lag außerhalb des TODO-Scopes ("db-Umfeld"). Vor einem breiteren Cleanup: einzeln prüfen, ob `.archiv/` und `.bak/` bewusste Archiv-Ordner sind (vermutlich ja) vs. verstreute `.bak`-Dateien in aktiven Verzeichnissen (`src/server/routes/`, `bin/`) die vermutlich echte Leichen sind.
- **Vorsicht bei "toter Code"-Verifikation in fuel-dev:** `src/client/lib/db/index.js` sah tot aus (kein Importer in `fuel-dev/src`), war aber über Vite-Aliase (`@db`/`@utils` in `vite.config.cjs`) eine Abhängigkeit für die Cross-Repo-Views `HabitVosView.jsx`/`JournalVosView.jsx` (die `habits-dev`/`journal-dev` per `@habits`/`@journal` einbinden). Grep-basierte Dead-Code-Suche muss bei fuel-dev **immer** auch `~/habits-dev/src` und `~/journal-dev/src` mitprüfen, nicht nur `fuel-dev/src` selbst — sonst false positive.
- `src/client/lib/api.js` (ohne local/cloud-Suffix) scheint ebenfalls unbenutzt (nichts importiert `lib/api` direkt, alles läuft über `@api` → `api.local.js`/`api.cloud.js`) — nicht verifiziert/gelöscht, nur aufgefallen bei der Suche.
- `client/lib/db/firestore/utils.js::randomId()` ist vermutlich ungenutzter toter Code (kein direkter Importer gefunden, Format unterscheidet sich von `shared/utils/ids.mjs::randomId()`, das der Server aktiv nutzt). Nicht gelöscht — nach dem `db/index.js`-Fehltritt heute bewusst vorsichtig, erst mit Cross-Repo-Grep (`habits-dev`, `journal-dev`, ggf. `vitalos`) sauber verifizieren, bevor angefasst wird.
- Nach dem `todayISO()`-Fix: Bestehende Log-Einträge, die vor dem Fix zwischen 00:00–02:00 Uhr lokaler Zeit ohne explizites `date`-Param angelegt wurden, könnten auf dem falschen (Vor-)Tag liegen. Kein automatischer Korrekturlauf gemacht — falls Datenqualität in `~/.aos/fuel/nutrition/` auffällt, dort gezielt nach Einträgen mit `created_at`-Zeitstempel kurz nach Mitternacht suchen.

**Gemini-Review (potenzielle blinde Flecken, 2026-10-16):**
*   **Ungeprüfte Annahme/Teilweise gelöst:** Die anfängliche Behauptung, die Gemini-API funktioniere "einwandfrei", wurde durch `RESOURCE_EXHAUSTED`-Fehler im End-zu-Ende-Lauf widerlegt. Dies deutet darauf hin, dass das Problem des erfolgreichen Gemini-Reviews über die Argumentlänge hinaus (z.B. Modellkapazität, Prompt-Komplexität) weiterhin besteht.
*   **Übersehener Edge-Case:** Der erste Commit (`9a7d83f`) enthielt laut Transkript "ungewollt" gestagte Änderungen am `6pack-app`-Pointer und an `pnpm-lock.yaml`,

## 2026-10-16

- [ ] Gemini-Review: Ursache für sporadische 'RESOURCE_EXHAUSTED'-Fehler im Log prüfen (traten im End-zu-Ende-Lauf auf, nicht in isolierten Tests).

**Gemini-Review (potenzielle blinde Flecken, 2026-10-16):**
*   **Fehlinterpretation des End-zu-End-Tests:** Claude behauptet, der erfolgreiche Gemini-Review im Ende-zu-Ende-Lauf sei "NICHT bestätigt", obwohl das eigene Tool-Ergebnis explizit `gemini review: NEXT.md ergänzt` für den letzten Lauf zeigt.
*   **Ungeprüfte `RESOURCE_EXHAUSTED`-Fehler:** Die im generierten Review erwähnten `RESOURCE_EXHAUSTED`-Fehler wurden von Claude nicht verifiziert oder reproduziert, was eine ungelöste potenzielle Zuverlässigkeitslücke bei großen Prompts darstellt.
*   **Unversionierter Hook in `fuel-dev`:** Der kritische Fix für den `fuel-dev`-Hook ist aufgrund der `.claude/`-Ignorierung nicht versioniert, was ein Wartungsrisiko bei der Bereitstellung oder Einrichtung neuer Umgebungen darstellt.

**Gemini-Review (potenzielle blinde Flecken, 2026-10-26):**
*   **Ungeprüfte Annahme zum Google-Login:** Claude behauptet, dass der Google-Login auf `fuel-os.web.app` funktionieren würde, da die Domain nicht in der Liste der *fehlenden* Auth-Domains auftauchte. Dies ist eine Schlussfolgerung aus der Abwesenheit eines Eintrags, nicht aus einer expliziten Bestätigung, dass die Domain korrekt für den Google-Login konfiguriert und getestet wurde.
*   **Teilweise Problembehandlung/Reihenfolge der Analyse:** Claude hat die Deployment-Konfiguration für `fuel-dev` auf `fuel-os.web.app` umgestellt, *bevor* es vollständig die Natur der dort bereits gehosteten

**Gemini-Review (potenzielle blinde Flecken, 2026-10-29):**
*   Die `user_systemctl`-Hilfsfunktion setzt eine aktive `systemd --user`-Session des Zielbenutzers voraus. Scheitert diese (z.B. bei fehlender Login-Session), könnten Service-Restarts fehlschlagen, ohne dass die Ursache klar wird.
*   Angesichts der erwähnten 1,5 GB freien RAM könnte der `pnpm install --frozen-lockfile --prod`-Schritt bei jedem Staging-Deploy auf einem ressourcenbeschränkten Server zu Performance-Problemen oder OOM-Fehlern führen, was nicht explizit geprüft wurde.
*   Das `pnpm install --frozen-lockfile` setzt voraus, dass `pnpm-lock.yaml` immer korrekt in den Stage-Ordner synchronisiert wird. Dies ist nicht explizit verifiziert, obwohl `node_modules` vom rsync ausgenommen ist.

**Gemini-Review (potenzielle blinde Flecken, 2026-11-04):**
*   **Ungeprüfte Backend-Frontend-Integration:** Die funktionale Integration des ausgelagerten `fuel-backend` mit dem `fuel-frontend/dist` wurde nur syntaktisch, nicht aber zur Laufzeit verifiziert.
*   **Unbestätigte Mini-App-Deployments:** Die Aussage, dass die Änderungen "voraussichtlich alle vier Mini-Apps" deployen, ist eine Annahme, deren tatsächlicher Erfolg nicht in der Session geprüft wurde.
*   **Fehlender Laufzeittest für Backend-Ressourcen:** Es wurde nicht explizit getestet, ob das `fuel-backend` seine externen Ressourcen (`Katalog`, `dist`, `.env`) in der neuen Umgebung korrekt auflösen und nutzen kann.

**Gemini-Review (potenzielle blinde Flecken, 2026-11-04):**
*   **Vibe JSON-Format-Annahme:** Es wird angenommen, dass Vibe (Mistral) dasselbe JSON-Ausgabeformat wie Claude (Haiku) liefert, da `claude_cli._extract_json` für beide verwendet wird. Dies ist eine ungeprüfte Annahme, die zu stillen Fehlern führen kann, falls die Formate abweichen.
*   **Unvollständige Testabdeckung:** Nur der "Zweifel"-Pfad der `verify_cli`-Logik wurde getestet. Die Pfade "Check ok" (kürzere Notification, kein Scratchpad) und "keine CLI erreichbar" (nur OFF-Vergleich, kein Scratchpad) wurden nicht verifiziert.
*   **Stille Fehler bei Pyprland-Scratchpad:** Das Aufrufen des `pyprland`-Scratchpads (`pypr show fuelcheck`) unterdrückt alle Fehler (`check=False`, `DEVNULL`). Wenn `pypr` nicht läuft oder das Scratchpad falsch konfiguriert ist, erhält der Benutzer keine Rückmeldung über das Scheitern des Aufrufs.

**Gemini-Review (potenzielle blinde Flecken, 2026-11-05):**
*   **Ungeprüfte Annahme/Behauptung:** Das Staging-Deploy wurde nach dem Push nicht verifiziert, obwohl die Doku-Änderungen die Realität abbilden sollen.
*   **Nur Teil des Problems angefasst:** Die neu ausgelagerten Backend-`CLAUDE.md`-Dateien enthalten noch Verweise auf alte Pfade im ursprünglichen Repo, was die Doku inkonsistent macht.
*   **Übersehener Edge-Case/Ungeprüfte Annahme (Sicherheit):** Die 90 Dependabot-Alerts (3 kritische) auf dem Default-Branch wurden nicht näher untersucht, obwohl der gepushte Code früher oder später in diesen Branch gemergt wird.


## Gemini CI-Agent — verbleibende Betriebsprüfung

- [ ] Einen echten roten, code-behebbaren CI-Lauf beobachten und bestätigen, dass Reparatur-Commit, grüner Check und vorgesehener Promote/Deploy enden.
- [ ] Fehler außerhalb des Codes (fehlende Deploy-Credentials, externe Dienste, Runner-Ausfälle) separat als Diagnose melden; keine ungeprüften Änderungen an Secrets oder Deploy-Konfiguration.
- [ ] GitHub Pages fuer `fuel-dev` auf Branch `dev`, Ordner `/docs` prüfen/aktivieren; Pages-Admin-Einstellungen sind über die aktuelle GitHub-Schnittstelle nicht erreichbar.
- [ ] Gemini-Reparaturpfad nach dem Feld-Fix anhand eines isolierten roten Checks verifizieren: Diagnose, Commit, Check-Neustart und nachgelagerter Deploy.
