import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'
import {extract} from 'tar'

import {catalogDocument, release} from '../../dist/index.js'
import {starterArchive} from '../../dist/starter.js'

const cli = fileURLToPath(new URL('../../bin/run.js', import.meta.url))
const oldCatalog = readFileSync(fileURLToPath(new URL('../../catalogs/1.0.0/STACK.md', import.meta.url)))
const oldCatalogHash = createHash('sha256').update(oldCatalog).digest('hex')
const previousCatalog = readFileSync(fileURLToPath(new URL('../../catalogs/1.1.0/STACK.md', import.meta.url)))
const previousCatalogHash = createHash('sha256').update(previousCatalog).digest('hex')

type UpgradeReport = {
  actions: Array<{action: string; path: string}>
  applied: boolean
  conflicts: Array<{path: string}>
  error?: {message: string}
  from: string
  report?: string
  stage: string
  status: string
  to: string
}

function invoke(cwd: string, ...args: string[]) {
  const result = spawnSync(process.execPath, [cli, 'upgrade', ...args, '--json'], {
    cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  })
  assert.equal(result.stderr, '')
  return {body: JSON.parse(result.stdout) as UpgradeReport, status: result.status}
}

async function productFrom(revision: string) {
  const cwd = mkdtempSync(path.join(tmpdir(), `jokebook-upgrade-${revision}-`))
  await extract({cwd, file: starterArchive(revision, 'web'), strict: true})
  return cwd
}

function manifest(cwd: string) {
  return JSON.parse(readFileSync(path.join(cwd, 'package.json'), 'utf8')) as {
    jokebook?: {catalog?: string; stackSha256: string; starter: string}
  }
}

await test('upgrade checks a 1.0.0 product without writing and applies a clean merge', async () => {
  const cwd = await productFrom('1.0.0')
  try {
    writeFileSync(path.join(cwd, 'STACK.md'), oldCatalog)
    const check = invoke(cwd, '--check')
    assert.equal(check.status, 0, JSON.stringify(check.body))
    assert.equal(check.body.status, 'ready')
    assert.equal(check.body.from, '1.0.0')
    assert.equal(check.body.to, release.revision)
    assert.equal(check.body.applied, false)
    assert.equal(check.body.actions.filter(({action, path: file}) => action === 'move' && file === 'docs/STACK.md').length, 1)
    assert.equal(check.body.actions.filter(({action, path: file}) => action === 'remove' && file === 'STACK.md').length, 1)
    assert.ok(check.body.actions.some(({action, path: file}) => action === 'move' && file === 'api/crates/core/src/lib.rs'))
    assert.ok(check.body.actions.some(({action, path: file}) => action === 'move' && file === 'devops/local/backend/compose.yaml'))
    assert.ok(check.body.actions.some(({action, path: file}) => action === 'remove' && file === 'compose.yaml'))
    assert.equal(manifest(cwd).jokebook?.starter, '1.0.0')
    assert.equal(readFileSync(path.join(cwd, 'STACK.md')).equals(oldCatalog), true)
    assert.equal(existsSync(path.join(cwd, '.jokebook')), false)

    const apply = invoke(cwd, '--apply')
    assert.equal(apply.status, 0, JSON.stringify(apply.body))
    assert.equal(apply.body.applied, true)
    assert.equal(apply.body.status, 'ready')
    assert.ok(apply.body.report)
    const current = await catalogDocument()
    const marker = manifest(cwd).jokebook
    assert.equal(marker?.starter, release.revision)
    assert.equal(marker?.catalog, release.catalog)
    assert.equal(marker?.stackSha256, current.digest)
    assert.equal(existsSync(path.join(cwd, 'STACK.md')), false)
    assert.equal(readFileSync(path.join(cwd, 'docs/STACK.md'), 'utf8'), current.text)
    assert.equal(existsSync(path.join(cwd, 'src/lib.rs')), false)
    assert.ok(existsSync(path.join(cwd, 'api/Cargo.toml')))
    assert.ok(existsSync(path.join(cwd, 'api/crates/core/src/lib.rs')))
    assert.ok(existsSync(path.join(cwd, 'api/crates/server/src/main.rs')))
    assert.ok(existsSync(path.join(cwd, 'packages/ui/src/StarterPanel.svelte')))
    assert.equal(existsSync(path.join(cwd, 'compose.yaml')), false)
    assert.ok(existsSync(path.join(cwd, 'devops/local/backend/compose.yaml')))
    assert.match(readFileSync(path.join(cwd, 'package.json'), 'utf8'), /devops\/local\/backend\/compose\.yaml/v)
    assert.match(readFileSync(path.join(cwd, '.gitignore'), 'utf8'), /^\/target$/mv)
    assert.match(readFileSync(path.join(cwd, 'AGENTS.md'), 'utf8'), /docs\/STACK\.md/v)
    assert.match(readFileSync(path.join(cwd, 'AGENTS.md'), 'utf8'), /jokebook upgrade --check/v)
    assert.match(readFileSync(path.join(cwd, 'README.md'), 'utf8'), /## Upgrade/v)
    assert.equal(existsSync(apply.body.report), true)

    const repeat = invoke(cwd)
    assert.equal(repeat.status, 0)
    assert.equal(repeat.body.status, 'up-to-date')
    assert.equal(repeat.body.applied, false)
  } finally {
    rmSync(cwd, {force: true, recursive: true})
  }
})

await test('upgrade carries local edits from the 1.1.0 Rust layout into api/', async () => {
  const cwd = await productFrom('1.1.0')
  try {
    writeFileSync(path.join(cwd, 'STACK.md'), previousCatalog)
    const file = path.join(cwd, 'package.json')
    const data = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>
    data.jokebook = {
      catalog: '1.1.0',
      preset: 'web',
      stackSha256: previousCatalogHash,
      starter: '1.1.0',
    }
    writeFileSync(file, JSON.stringify(data, null, 2) + '\n')
    const core = path.join(cwd, 'src/lib.rs')
    writeFileSync(core, readFileSync(core, 'utf8') + '\n// Local product rule.\n')
    const compose = path.join(cwd, 'compose.yaml')
    writeFileSync(compose, readFileSync(compose, 'utf8') + '\n# Local compose rule.\n')

    const check = invoke(cwd, '--check')
    assert.equal(check.status, 0, JSON.stringify(check.body))
    assert.equal(check.body.status, 'ready')
    assert.ok(check.body.actions.some(({action, path: actionPath}) => action === 'move' && actionPath === 'api/crates/core/src/lib.rs'))
    assert.ok(check.body.actions.some(({action, path: actionPath}) => action === 'move' && actionPath === 'devops/local/backend/compose.yaml'))
    assert.equal(check.body.actions.filter(({action, path: actionPath}) => action === 'move' && actionPath === 'docs/STACK.md').length, 1)
    assert.equal(check.body.actions.filter(({action, path: actionPath}) => action === 'remove' && actionPath === 'STACK.md').length, 1)

    const apply = invoke(cwd, '--apply')
    assert.equal(apply.status, 0, JSON.stringify(apply.body))
    assert.equal(existsSync(path.join(cwd, 'src/lib.rs')), false)
    assert.equal(existsSync(path.join(cwd, 'compose.yaml')), false)
    assert.match(readFileSync(path.join(cwd, 'api/crates/core/src/lib.rs'), 'utf8'), /\/\/ Local product rule\./v)
    assert.match(readFileSync(path.join(cwd, 'devops/local/backend/compose.yaml'), 'utf8'), /# Local compose rule\./v)
    assert.match(readFileSync(path.join(cwd, 'package.json'), 'utf8'), /devops\/local\/backend\/compose\.yaml/v)
    assert.equal(readFileSync(path.join(cwd, 'docs/STACK.md'), 'utf8'), (await catalogDocument()).text)
  } finally {
    rmSync(cwd, {force: true, recursive: true})
  }
})

await test('upgrade refuses to apply while a local edit conflicts with the starter', async () => {
  const cwd = await productFrom('1.0.0')
  try {
    writeFileSync(path.join(cwd, 'STACK.md'), oldCatalog)
    const readme = path.join(cwd, 'README.md')
    writeFileSync(readme, readFileSync(readme, 'utf8').replace(
      'This workspace was created from Jokebook starter 1.0.0.',
      'This workspace carries a local introduction.',
    ))
    const before = readFileSync(readme)
    const check = invoke(cwd, '--check')
    assert.equal(check.status, 0)
    assert.equal(check.body.status, 'blocked')
    assert.deepEqual(check.body.conflicts.map(({path: file}) => file), ['README.md'])

    const apply = invoke(cwd, '--apply')
    assert.equal(apply.status, 1)
    assert.equal(apply.body.stage, 'upgrade')
    assert.match(apply.body.error?.message ?? '', /Resolve the upgrade conflicts/v)
    assert.equal(readFileSync(readme).equals(before), true)
    assert.equal(manifest(cwd).jokebook?.starter, '1.0.0')
    assert.equal(existsSync(path.join(cwd, '.jokebook')), false)
  } finally {
    rmSync(cwd, {force: true, recursive: true})
  }
})

await test('upgrade refreshes a catalog that changed without a starter revision bump', async () => {
  const cwd = await productFrom(release.revision)
  try {
    mkdirSync(path.join(cwd, 'docs'))
    writeFileSync(path.join(cwd, 'docs/STACK.md'), oldCatalog)
    const file = path.join(cwd, 'package.json')
    const data = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>
    data.jokebook = {
      catalog: '1.0.0',
      preset: 'web',
      stackSha256: oldCatalogHash,
      starter: release.revision,
    }
    writeFileSync(file, JSON.stringify(data, null, 2) + '\n')
    const check = invoke(cwd, '--check')
    assert.equal(check.status, 0)
    assert.equal(check.body.status, 'ready')
    assert.deepEqual(check.body.actions.map(({path: actionPath}) => actionPath), ['docs/STACK.md', 'package.json'])

    const apply = invoke(cwd, '--apply')
    assert.equal(apply.status, 0, JSON.stringify(apply.body))
    const current = await catalogDocument()
    assert.equal(manifest(cwd).jokebook?.catalog, release.catalog)
    assert.equal(manifest(cwd).jokebook?.stackSha256, current.digest)
    assert.equal(readFileSync(path.join(cwd, 'docs/STACK.md'), 'utf8'), current.text)
  } finally {
    rmSync(cwd, {force: true, recursive: true})
  }
})

await test('upgrade rejects contradictory action flags and use outside a product', () => {
  const cwd = mkdtempSync(path.join(tmpdir(), 'jokebook-upgrade-empty-'))
  try {
    const both = invoke(cwd, '--check', '--apply')
    assert.equal(both.status, 1)
    assert.match(both.body.error?.message ?? '', /either --check or --apply/v)
    const outside = invoke(cwd)
    assert.equal(outside.status, 1)
    assert.match(outside.body.error?.message ?? '', /inside a product/v)
  } finally {
    rmSync(cwd, {force: true, recursive: true})
  }
})
