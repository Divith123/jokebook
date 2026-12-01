import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'

import {initializeRepository} from '../../dist/commands/init.js'
import {Workflow} from '../../dist/index.js'

const bin = fileURLToPath(new URL('../../bin/run.js', import.meta.url))

type InitReport = {
  error?: {message: string}
  plan?: string
  settings: {preset: string; recipes: string[]}
  stage: string
  usage: string
}

await test('init validates unattended input and resolves dry runs with zero filesystem changes', () => {
  const cwd = mkdtempSync(path.join(tmpdir(), 'jokebook-test-'))
  const invoke = (...args: string[]) => {
    const result = spawnSync(process.execPath, [bin, 'init', ...args, '--json'], {
      cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    })
    assert.equal(result.stderr, '')
    return {body: JSON.parse(result.stdout) as InitReport, status: result.status}
  }

  try {
    const plan = invoke('my-product', '--dry-run')
    assert.equal(plan.status, 0)
    assert.equal(plan.body.stage, 'plan')
    assert.deepEqual(plan.body.settings.recipes, [])
    assert.equal(plan.body.settings.preset, 'web')
    assert.match(plan.body.plan ?? '', /Git: initialize a repository and create an initial commit/v)
    assert.deepEqual(readdirSync(cwd), [])
    for (const args of [[], ['my-product', '--preset', 'unknown'], ['my-product', '--interactive']]) {
      const invalid = invoke(...args)
      assert.equal(invalid.status, 1)
      assert.equal(invalid.body.stage, 'arguments')
      assert.match(invalid.body.usage, /jokebook init my-product/v)
    }

    for (const product of ['bad_name', 'node-modules']) {
      const invalid = invoke(product, '--dry-run')
      assert.equal(invalid.status, 1)
      assert.equal(invalid.body.stage, 'arguments')
      assert.match(invalid.body.error?.message ?? '', /lowercase|portable/v)
    }

    const occupied = path.join(cwd, 'occupied')
    mkdirSync(occupied)
    mkdirSync(path.join(occupied, 'keep'))
    assert.equal(invoke('mine', '--dir', occupied).body.stage, 'destination')
    assert.deepEqual(readdirSync(occupied), ['keep'])
  } finally {
    rmSync(cwd, {force: true, recursive: true})
  }
})

await test('repository initialization stages the product and creates an initial commit', async () => {
  const cwd = mkdtempSync(path.join(tmpdir(), 'jokebook-git-'))
  try {
    writeFileSync(path.join(cwd, 'README.md'), '# Product\n')
    await initializeRepository(new Workflow('test'), cwd)
    const git = (...args: string[]) => spawnSync('git', args, {cwd, encoding: 'utf8'})
    const log = git('log', '--format=%s', '-1')
    assert.equal(log.status, 0)
    assert.equal(log.stdout.trim(), 'Initialize product with Jokebook')
    const author = git('log', '--format=%an <%ae>', '-1')
    assert.equal(author.stdout.trim(), 'Jokebook <jokebook@localhost>')
    const status = git('status', '--porcelain')
    assert.equal(status.status, 0)
    assert.equal(status.stdout, '')
  } finally {
    rmSync(cwd, {force: true, recursive: true})
  }
})
