// Baut alle Mini-Apps (scripts/miniapps.json) und legt sie unter dist-firebase/<id>/ ab.
// Ergebnis: vos-fuel.web.app/<id>/ — eigene Manifest/Icons/SW pro App (Home-Bildschirm-Icon),
// gleiche Domain wie die Haupt-App → ein Login für alle.
// Aufruf nach build:cloud (dist-firebase/ muss existieren).
//
// Die Mini-App-Builds laufen parallel (jede schreibt in eigenes dist-solo-<id>),
// Concurrency begrenzt auf CPU-Kerne-1 — deutlich schneller als sequentiell.
import { cpSync, existsSync, readFileSync, rmSync } from 'node:fs'
import { cpus } from 'node:os'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const { apps } = JSON.parse(readFileSync(resolve(root, 'scripts/miniapps.json'), 'utf8'))
const dist = resolve(root, 'dist-firebase')
if (!existsSync(resolve(dist, 'index.html'))) {
  console.error('❌ dist-firebase/index.html fehlt — erst build:cloud')
  process.exit(1)
}

function run(cmd, args, env) {
  return new Promise((res, rej) => {
    const p = spawn(cmd, args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...env } })
    let out = ''
    p.stdout.on('data', (d) => {
      out += d
    })
    p.stderr.on('data', (d) => {
      out += d
    })
    p.on('close', (code) => {
      if (code === 0) res(out)
      else rej(new Error(`${cmd} ${args.join(' ')} -> exit ${code}\n${out.slice(-2000)}`))
    })
  })
}

// Einfache Concurrency-Limit-Pool.
async function pool(items, limit, fn) {
  const results = new Array(items.length)
  let next = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++
      results[i] = await fn(items[i], i)
    }
  })
  await Promise.all(workers)
  return results
}

const limit = Math.max(2, cpus().length - 1)
const jobs = [
  ...apps.map(({ id }) => ({
    label: id,
    cmd: () => run('node', ['scripts/build-miniapp.mjs', id], { VITE_APP_MODE: 'client', VITE_SOLO: id }),
  })),
  // Shutter-Einstieg für das 6Pack-iframe auf der Haupt-Site: eigener Build wie bisher.
  {
    label: 'log-shutter (embed)',
    cmd: () =>
      run('vite', ['build', '--config', 'vite.config.cjs'], {
        VITE_APP_MODE: 'client',
        VITE_SOLO: 'log',
        VITE_SOLO_FRONTDOOR: 'shutter',
      }),
  },
]

console.log(`▶ ${jobs.length} Mini-App-Builds parallel (limit ${limit})`)
await pool(jobs, limit, async ({ label, cmd }) => {
  await cmd()
  console.log(`✅ ${label}`)
})

for (const { id } of apps) {
  const target = resolve(dist, id)
  rmSync(target, { recursive: true, force: true })
  cpSync(resolve(root, `dist-solo-${id}`), target, { recursive: true })
  console.log(`📦 ${id} -> dist-firebase/${id}/`)
}
cpSync(resolve(root, 'dist-solo-log-shutter'), resolve(dist, 'embed/eat'), { recursive: true })
console.log('📦 log-shutter -> dist-firebase/embed/eat/')
