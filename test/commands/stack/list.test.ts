import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'

import {catalogMetadata, compileCatalog, entries, lookup} from '../../../dist/commands/stack/list.js'
import {catalogDocument} from '../../../dist/index.js'

const legacy = fileURLToPath(new URL('../../../catalogs/1.0.0/STACK.md', import.meta.url))

function escapePattern(value: string) {
  const special = new Set(String.raw`\^$.*+?()[]{}|`)
  return [...value].map((character) => special.has(character) ? `\\${character}` : character).join('')
}

await test('every declared catalog table is parsed into unique, complete capabilities', async () => {
  const {text} = await catalogDocument()
  const catalog = entries(text)
  const metadata = catalogMetadata(text)
  assert.ok(metadata)
  const headers = metadata.sections.map(({header}) => escapePattern(header))
  const sourceRows = text
    .matchAll(new RegExp(String.raw`^\| (?:${headers.join('|')}) \|[^\n]+\n\|---[^\n]+\n((?:\|[^\n]+\n)+)`, 'gmv'))
    .flatMap((match) => match[1].trim().split('\n'))
    .toArray()
  assert.equal(catalog.length, sourceRows.length)
  assert.equal(new Set(catalog.map(({id}) => id)).size, catalog.length)
  for (const row of catalog) {
    assert.equal(lookup(catalog, row.id), row)
    assert.ok(row.workspace)
    assert.ok(row.setup)
    assert.ok(row.status)
    assert.ok(Array.isArray(row.versions))
    assert.ok(text.split('\n')[row.source.line - 1].includes(row.capability))
    assert.equal(row.recipe !== undefined, row.status.startsWith('Automated recipe:'))
  }
})

await test('the frozen 1.0.0 catalog remains readable without machine metadata', () => {
  const catalog = entries(readFileSync(legacy, 'utf8'))
  assert.equal(catalog.length, 141)
  const runtime = catalog.find(({id}) => id === 'runtime-validation')
  assert.ok(runtime)
  assert.equal(runtime.workspace, 'apps/web')
  assert.equal(runtime.recipe, undefined)
  assert.equal(runtime.status, 'Catalog recommendation; verify before adopting')
})

await test('the automated recipe is declared by the catalog instead of the parser', async () => {
  const {text} = await catalogDocument()
  const metadata = catalogMetadata(text)
  assert.ok(metadata)
  assert.deepEqual(metadata.recipes.map(({id}) => id), ['runtime-validation'])
  const recipe = metadata.recipes[0]
  assert.equal(recipe.workspace, 'apps/web')
  assert.equal(recipe.package, 'valibot')
  const catalog = compileCatalog(text)
  const runtime = catalog.rows.find(({id}) => id === 'runtime-validation')
  assert.ok(runtime)
  assert.equal(runtime.recipe, recipe.id)
  assert.match(runtime.selection, new RegExp('`' + recipe.package + String.raw`@\d`, 'v'))
})
