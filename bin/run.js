#!/usr/bin/env node

import {readFile} from 'node:fs/promises'

if (Object.hasOwn(process.env, 'NO_COLOR')) delete process.env.FORCE_COLOR
const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
const {run, flush, Errors} = await import('@oclif/core')
try {
  await run(process.argv.slice(2), import.meta.url)
  await flush()
} catch (error) {
  if (!process.argv.includes('--json')) {
    await Errors.handle(error)
  } else {
    console.log(JSON.stringify({
      ok: false,
      stage: 'arguments',
      settings: null,
      destination: null,
      starterRevision: manifest.jokebook?.starter ?? null,
      installedSkills: [],
      error: {message: error.message},
      usage: 'Try: jokebook --help',
    }))
    process.exitCode = 1
  }
}
