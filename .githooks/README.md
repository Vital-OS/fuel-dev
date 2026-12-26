# Git Hooks

Versionierte Git Hooks für dieses Repo. Nach einem frischen Clone aktivieren:

```bash
git config core.hooksPath .githooks
```

## Hooks

### post-commit
**Retired (2026-07-12), jetzt No-Op.** Deployte früher bei jedem Commit auf
`master` — das war zu früh für mehrstufige lokale Arbeit. Deploy macht seit
dem trunk-basierten Setup ausschließlich die CI. Datei bleibt als Stub liegen
statt gelöscht zu werden, damit ein aktives `core.hooksPath` nicht versehentlich
die alte Doppel-Deploy-Logik reaktiviert.

### pre-push

**Trunk-basiert (2026-11-30):** `master` ist der einzige Hauptbranch. Es gibt
keinen dev→master-Promote und keinen Staging-Spiegel beim Push auf `dev`.
Arbeit läuft auf `codex/` `vibe/` `claude/` `research/` `orch/`, der PR geht
gegen `master`, der Org-Bot mergt bei grünen Checks. Der Live-Deploy der
eigenständigen App läuft in der CI (`deploy-master.yml`). Ein Push auf den
liegengebliebenen Branch `dev` deployt nichts und gibt nur einen Hinweis aus.
Lokales Staging weiter von Hand mit `pnpm run deploy:local`.

**Retired (2026-12-05): Lokal-Deploy bei Direkt-Push auf `master`.** Bis dahin
baute und deployte der Hook bei Direkt-Pushes auf `master` selbst zu Firebase
(`pnpm run firebase`), wenn relevante Dateien im Diff waren (`src/`, `public/`,
`index.html`, `vite.config*`, `package.json`, `firebase.json`,
`firestore.rules`). Im trunk-basierten Setup deployt die CI denselben Push
zusätzlich — Doppelt-Deploy mit Rennen um denselben Hosting-Stand. Der Hook
gibt jetzt nur noch Hinweise (dev-Push: nichts; master-Direkt-Push: CI
deployt). Gebaut und deployed wird ausschließlich die CI; ein fehlgeschlagener
CI-Deploy blockiert keinen Push mehr — dafür gibt es die Checks im PR.

**Build/Deploy-Pipeline (Referenz — die CI nutzt dieselben Schritte):**
`pnpm run firebase` = `build:firebase` (`build:cloud`, dann `npm run stamp:sw`
via `scripts/stamp-sw.mjs`) gefolgt von `deploy:firebase`
(`firebase deploy --only hosting --project fitness-aos`).
  - **Seit 2026-07-19:** `stamp-sw.mjs` schreibt die Cache-Busting-Version
    (Zeitstempel, Base36) erst **nach** dem Build direkt in
    `dist-firebase/sw.js` + `dist-firebase/manifest.json` — nie mehr in die
    getrackten Quelldateien unter `public/`. Vorher (`bump-sw.mjs`) mutierte
    das Script `public/sw.js`/`public/manifest.json` selbst, was nach jedem
    Deploy einen manuellen Extra-Commit für die reine Versionszahl erzwang
    (Merge-Rauschen zwischen `dev`/`master`). `public/sw.js` trägt jetzt
    dauerhaft den Platzhalter `fuel-v0`, der nie committed geändert wird.
  - `public/sw.js` wird unverändert als statisches Asset kopiert — kein
    `vite-plugin-pwa` in `vite.config.cjs` aktiv (Dependency ist installiert,
    aber nicht als Plugin eingebunden), der Stempel greift also tatsächlich.
