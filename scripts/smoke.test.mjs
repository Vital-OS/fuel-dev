import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

test('package.json has name + engines.node', () => {
  assert.equal(typeof pkg.name, 'string')
  assert.ok(pkg.name.length > 0)
  assert.ok(pkg.engines?.node, 'engines.node fehlt')
})

test('AI Logger suggests complete catalog meals and preserves multipliers', async () => {
  const { catalogSuggestions, findCatalogMatch } = await import('../src/client/lib/mealCatalogMatch.js')
  const meal = { name: 'Skyr Natur', kcal: 120, protein: 20, carbs: 8, fat: 1 }
  const verified = { ...meal, verified_at: '2026-12-01' }
  const catalog = [{ ...meal, name: 'Beeren Skyr' }, meal, verified, { name: 'Skyr' }]
  assert.deepEqual(catalogSuggestions(catalog, 's'), [])
  const hits = catalogSuggestions(catalog, '2× Sky')
  assert.equal(hits.length, 2)
  assert.equal(hits[0].value, '2× Skyr Natur')
  assert.equal(hits[0].item, verified)
  assert.equal(findCatalogMatch(catalog, 'Skyr Natur'), verified)
  assert.equal(findCatalogMatch(catalog, 'Sky'), null)
  assert.equal(catalogSuggestions(catalog, 'nat sky')[0].item, verified)
})

test('PWA release stays stable while changed content rotates the worker cache', async (t) => {
  const { mkdtempSync, writeFileSync, rmSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  const { execFileSync } = await import('node:child_process')
  const out = mkdtempSync(join(tmpdir(), 'fuel-pwa-'))
  t.after(() => rmSync(out, { recursive: true, force: true }))
  const manifest = join(out, 'manifest.json')
  writeFileSync(manifest, '{}')
  function build(content) {
    writeFileSync(join(out, 'index.html'), content)
    execFileSync(process.execPath, [join(root, 'scripts/sw/build-sw.mjs'), out])
    const metadata = JSON.parse(readFileSync(manifest, 'utf8'))
    const worker = readFileSync(join(out, 'sw.js'), 'utf8')
    assert.equal(metadata.version, pkg.version)
    assert.match(metadata.build, /^[a-f0-9]{12}$/)
    assert.ok(worker.includes(`fuel-v${pkg.version}-${metadata.build}`))
    return worker
  }
  const first = build('A')
  assert.equal(build('A'), first)
  assert.notEqual(build('B'), first)
})

test('Food history preserves nutrient provenance, zero and portion scaling', async () => {
  const { catalogItemFromHistory } = await import('../src/client/lib/loggedMealCatalog.js')
  const { mealFromCatalogItem } = await import('../src/client/lib/catalogMeal.js')
  const item = catalogItemFromHistory({
    description: 'Saft',
    grams: 200,
    barcode: '123',
    micros: { vitamin_c_mg: 60, vitamin_d_ug: 0 },
    micros_meta: { source: 'label' },
  })
  assert.equal(item.barcode, '123')
  assert.equal(item.yield_g, 200)
  assert.equal(item.kcal, null)
  const portion = mealFromCatalogItem(item, { grams: 100 })
  assert.equal(portion.micros_meta.source, 'label')
  assert.equal(portion.micros.vitamin_c_mg, 30)
  assert.equal(portion.micros.vitamin_d_ug, 0)
  assert.equal(portion.micros.vitamin_b12_ug, undefined)
})
