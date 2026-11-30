import assert from 'node:assert/strict'
import {test} from 'node:test'

import {entries, lookup} from '../../../dist/commands/stack/list.js'
import {catalogDocument} from '../../../dist/index.js'

await test('every catalog capability is listed and can be retrieved by its unique slug', async () => {
  const {text} = await catalogDocument()
  const catalog = entries(text)
  const sourceRows = text
    .matchAll(/^\| (?:Capability|Surface) \|[^\n]+\n\|---[^\n]+\n((?:\|[^\n]+\n)+)/gmv)
    .flatMap((match) => match[1].trim().split('\n'))
    .toArray()
  assert.equal(catalog.length, sourceRows.length)
  for (const row of catalog) {
    assert.equal(lookup(catalog, row.id), row)
    assert.ok(row.workspace)
    assert.ok(row.setup)
    assert.ok(row.status)
    assert.ok(text.split('\n')[row.source.line - 1].includes(row.capability))
  }
})
