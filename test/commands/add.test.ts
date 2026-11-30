import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'

type ErrorReport = {
  error: {capability: {id: string; setup: string}; message: string}
  stage: string
}

const cli = fileURLToPath(new URL('../../bin/run.js', import.meta.url))

function invoke(cwd: string, ...args: string[]) {
  const result = spawnSync(process.execPath, [cli, 'add', ...args, '--json'], {
    cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  })
  assert.equal(result.stderr, '')
  return {body: JSON.parse(result.stdout) as ErrorReport, status: result.status}
}

await test('unsupported recipes return catalog guidance as a single error result', () => {
  const report = invoke(process.cwd(), 'design-tokens', '--dry-run')
  assert.equal(report.status, 1)
  assert.equal(report.body.error.capability.id, 'design-tokens')
  assert.match(report.body.error.capability.setup, /Generate platform colors/v)
})

await test('add refuses to run outside a generated product', () => {
  const cwd = mkdtempSync(path.join(tmpdir(), 'jokebook-add-test-'))
  try {
    const report = invoke(cwd, 'runtime-validation', '--dry-run')
    assert.equal(report.status, 1)
    assert.equal(report.body.stage, 'recipe-inspection')
    assert.match(report.body.error.message, /inside a product/v)
  } finally {
    rmSync(cwd, {force: true, recursive: true})
  }
})
