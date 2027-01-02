// Erzeugt den Service Worker von Fuel: scripts/sw/sw-template.js + Config (mini-app.json → apps.fuel.sw)
// + scripts/fuel-sw-extra.js (Push, Supplement-Aktionen). Gehört zu Fuel, unabhängig von mini-app-shell.
// Aufruf: node scripts/sw/build-sw.mjs <outDir>
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const outDir = resolve(process.argv[2] || 'dist')

const app = JSON.parse(readFileSync(resolve(ROOT, 'mini-app.json'), 'utf8')).apps.fuel
const sw = app.sw || {}
const { version } = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8'))

const prefix = sw.prefix || 'fuel-'
const assets = existsSync(resolve(outDir, 'assets'))
  ? readdirSync(resolve(outDir, 'assets'))
      .sort()
      .map((n) => `./assets/${n}`)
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
// Hash the final payload, excluding generated fields so reruns are stable.
const hash = createHash('sha256')
hash.update(JSON.stringify([cfg, template, extra]))
const manifests = new Map()
for (const name of readdirSync(outDir, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => resolve(entry.parentPath, entry.name).slice(outDir.length + 1))
  .sort()) {
  if (name === 'sw.js' || name.endsWith('.bak')) continue
  const path = resolve(outDir, name)
  let data = readFileSync(path)
  if (name === 'manifest.json' || name === 'manifest.webmanifest') {
    const manifest = JSON.parse(data)
    delete manifest.build
    manifest.version = version
    manifests.set(path, manifest)
    data = Buffer.from(JSON.stringify(manifest))
  }
  hash.update(JSON.stringify([name, data.length])).update(data)
}
const build = hash.digest('hex').slice(0, 12)
cfg.cache += `-${build}`
const out = template
  .replace('/*__VOS_CONFIG__*/ {}', () => JSON.stringify(cfg, null, 2))
  .replace('/*__VOS_EXTRA__*/', () => extra)

writeFileSync(resolve(outDir, 'sw.js'), out)

for (const [path, manifest] of manifests) {
  writeFileSync(path, JSON.stringify({ ...manifest, build }, null, 2) + '\n')
}
console.log(`sw.js (${cfg.cache}, ${assets.length} Assets vorab)`)
