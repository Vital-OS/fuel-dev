// Erzeugt den Service Worker von Fuel: scripts/sw/sw-template.js + Config (mini-app.json → apps.fuel.sw)
// + scripts/fuel-sw-extra.js (Push, Supplement-Aktionen). Gehört zu Fuel, unabhängig von mini-app-shell.
// Aufruf: node scripts/sw/build-sw.mjs <outDir>
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const outDir = resolve(process.argv[2] || 'dist')

const app = JSON.parse(readFileSync(resolve(ROOT, 'mini-app.json'), 'utf8')).apps.fuel
const sw = app.sw || {}
const version = Date.now().toString(36) // jeder Build byte-verschieden → Browser erkennt neuen SW

const prefix = sw.prefix || 'fuel-'
const assets = existsSync(resolve(outDir, 'assets'))
  ? readdirSync(resolve(outDir, 'assets')).map((n) => `./assets/${n}`)
  : []

const cfg = {
  prefix,
  cache: `${prefix}v${version}`,
  shell: [...(sw.shell || ['./', './index.html']), ...assets],
  navTimeoutMs: 4000,
  assetsPath: '/assets/',
  cacheAllSameOrigin: sw.cacheAllSameOrigin ?? false,
  api: sw.api || { swr: [], networkFirst: [] },
  neverCache: sw.neverCache || [],
  imageCaches: sw.imageCaches || [],
  keepCaches: sw.keepCaches || [],
  notificationLink: './',
  notificationClick: sw.notificationClick ?? true,
  assetFallback: sw.assetFallback,
  skipWaiting: sw.skipWaiting, // false: Update erst nach Tipp auf „Update“
}

const template = readFileSync(resolve(ROOT, 'scripts/sw/sw-template.js'), 'utf8')
const extra = readFileSync(resolve(ROOT, sw.extraFile || 'scripts/fuel-sw-extra.js'), 'utf8')
const out = template
  .replace('/*__VOS_CONFIG__*/ {}', () => JSON.stringify(cfg, null, 2))
  .replace('/*__VOS_EXTRA__*/', () => extra)

writeFileSync(resolve(outDir, 'sw.js'), out)

// Build-Stempel auch ins Manifest (wie zuvor der gemeinsame Generator)
for (const name of ['manifest.json', 'manifest.webmanifest']) {
  const p = resolve(outDir, name)
  if (!existsSync(p)) continue
  const manifest = JSON.parse(readFileSync(p, 'utf8'))
  manifest.version = version
  writeFileSync(p, JSON.stringify(manifest, null, 2) + '\n')
}
console.log(`sw.js (${cfg.cache}, ${assets.length} Assets vorab)`)
