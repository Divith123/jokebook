import assert from 'node:assert/strict'
import {chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {test} from 'node:test'

import {Workflow} from '../dist/index.js'

await test('child commands do not inherit npm exec package metadata', async () => {
  const cwd = mkdtempSync(path.join(tmpdir(), 'jokebook-workflow-'))
  const bin = path.join(cwd, 'bin')
  mkdirSync(bin)
  const npx = path.join(bin, 'npx')
  writeFileSync(npx, '#!/bin/sh\nprintf "%s" "$npm_config_package"\n')
  chmodSync(npx, 0o755)

  const originalPath = process.env.PATH
  const originalPackage = process.env.npm_config_package
  process.env.PATH = bin + path.delimiter + (originalPath ?? '')
  process.env.npm_config_package = '@divithselvam/jokebook@1.1.0'
  try {
    const output = await new Workflow('test').command('npx', ['--version'], {
      cwd, deliverable: 'npx environment',
    })
    assert.equal(output, '')
  } finally {
    if (originalPath === undefined) delete process.env.PATH
    else process.env.PATH = originalPath
    if (originalPackage === undefined) delete process.env.npm_config_package
    else process.env.npm_config_package = originalPackage
    rmSync(cwd, {force: true, recursive: true})
  }
})
