import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'

type ShowReport = {
  capability: {
    id: string
    selection?: string
    source: {links: string[]}
    versions: string[]
  }
  error?: {message: string}
  stage?: string
}

await test('stack show resolves a package name and reports its exact selection and sources', () => {
  const cli = fileURLToPath(new URL('../../../bin/run.js', import.meta.url))
  const result = spawnSync(process.execPath, [cli, 'stack', 'show', 'valibot', '--json'], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  })
  assert.equal(result.status, 0, result.stderr)
  const report = JSON.parse(result.stdout) as ShowReport
  assert.equal(report.capability.id, 'runtime-validation')
  assert.equal(report.capability.versions.length, 1)
  assert.match(report.capability.selection ?? '', new RegExp('@' + report.capability.versions[0].replaceAll('.', String.raw`\.`), 'v'))
  assert.deepEqual(report.capability.source.links, ['https://www.npmjs.com/package/valibot'])
})

await test('stack show reports an unknown capability without leaking a child error', () => {
  const cli = fileURLToPath(new URL('../../../bin/run.js', import.meta.url))
  const result = spawnSync(process.execPath, [cli, 'stack', 'show', 'not-a-capability', '--json'], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  })
  assert.equal(result.status, 1)
  assert.equal(result.stderr, '')
  const report = JSON.parse(result.stdout) as ShowReport
  assert.equal(report.stage, 'catalog')
  assert.match(report.error?.message ?? '', /Unknown capability/v)
})
