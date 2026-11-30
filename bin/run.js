#!/usr/bin/env node

if (Object.hasOwn(process.env, 'NO_COLOR')) delete process.env.FORCE_COLOR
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
      starterRevision: '1.0.0',
      installedSkills: [],
      error: {message: error.message},
      usage: 'Try: jokebook --help',
    }))
    process.exitCode = 1
  }
}
