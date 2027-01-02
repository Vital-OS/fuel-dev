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

test("AI Logger suggests complete catalog meals and preserves multipliers", async () => {
  const { catalogSuggestions, findCatalogMatch } = await import("../src/client/lib/mealCatalogMatch.js");
  const meal = { name: "Skyr Natur", kcal: 120, protein: 20, carbs: 8, fat: 1 };
  const verified = { ...meal, verified_at: "2026-12-01" };
  const catalog = [{ ...meal, name: "Beeren Skyr" }, meal, verified, { name: "Skyr" }];
  assert.deepEqual(catalogSuggestions(catalog, "s"), []);
  const hits = catalogSuggestions(catalog, "2× Sky");
  assert.equal(hits.length, 2);
  assert.equal(hits[0].value, "2× Skyr Natur");
  assert.equal(hits[0].item, verified);
  assert.equal(findCatalogMatch(catalog, "Skyr Natur"), verified);
  assert.equal(findCatalogMatch(catalog, "Sky"), null);
  assert.equal(catalogSuggestions(catalog, "nat sky")[0].item, verified);
});
