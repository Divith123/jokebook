import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {t, x} from 'tar'

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const {catalog, starter} = manifest.jokebook ?? {}
if (!catalog || !starter || !manifest.version) throw new Error('package.json is missing version or Jokebook metadata.')

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const workDirectory = mkdtempSync(path.join(tmpdir(), 'jokebook-package-'))

function run(args, options = {}) {
  const {allowFailure = false, ...spawnOptions} = options
  const result = spawnSync(npm, args, {
    encoding: 'utf8',
    env: {...process.env, 'npm_config_dry_run': 'false'},
    ...spawnOptions,
  })
  if (result.error) throw result.error
  if (!allowFailure && result.status !== 0) {
    if (result.stdout) process.stderr.write(result.stdout)
    if (result.stderr) process.stderr.write(result.stderr)
    throw new Error(`npm ${args.join(' ')} exited with ${result.status}`)
  }

  return result.stdout
}

async function archiveEntries(file) {
  const entries = []
  await t({
    file,
    onReadEntry(entry) {
      entries.push(entry.path.replace(/^package\//v, ''))
    },
  })
  return entries
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

try {
  const packDirectory = path.join(workDirectory, 'pack')
  const smokeDirectory = path.join(workDirectory, 'smoke')
  const unpacked = path.join(workDirectory, 'unpacked')
  mkdirSync(packDirectory)
  mkdirSync(smokeDirectory)
  mkdirSync(unpacked)
  run(['pack', '--no-dry-run', '--pack-destination', packDirectory], {stdio: 'inherit'})
  const archive = readdirSync(packDirectory).find((file) => file.endsWith('.tgz'))
  assert(archive, 'npm pack did not produce a tarball.')
  const packageFile = path.join(packDirectory, archive)
  const entries = await archiveEntries(packageFile)
  for (const required of [
    'bin/run.js',
    'dist/catalog/STACK.md',
    'dist/catalog/index.json',
    'dist/starters/index.json',
    `dist/starters/${starter}/web.tgz`,
    `dist/starters/${starter}/desktop.tgz`,
    `dist/starters/${starter}/mobile.tgz`,
  ]) {
    assert(entries.includes(required), `Packed archive is missing ${required}.`)
  }

  for (const forbidden of ['src/', 'catalogs/', 'starter/', 'test/', 'scripts/', 'node_modules/']) {
    assert(entries.every((entry) => !entry.startsWith(forbidden)), `Packed archive must not contain ${forbidden}.`)
  }

  await x({cwd: unpacked, file: packageFile, strict: true})
  const packedManifest = JSON.parse(readFileSync(path.join(unpacked, 'package', 'package.json'), 'utf8'))
  assert(packedManifest.version === manifest.version, 'Packed package version differs from the source manifest.')
  assert(packedManifest.jokebook?.catalog === catalog, 'Packed package catalog differs from the source manifest.')
  assert(packedManifest.jokebook?.starter === starter, 'Packed package starter differs from the source manifest.')
  const catalogIndex = JSON.parse(readFileSync(path.join(unpacked, 'package', 'dist', 'catalog', 'index.json'), 'utf8'))
  assert(catalogIndex.catalog === catalog, 'Packed catalog index records the wrong revision.')
  const catalogText = readFileSync(path.join(unpacked, 'package', 'dist', 'catalog', 'STACK.md'))
  assert(createHash('sha256').update(catalogText).digest('hex') === catalogIndex.sha256,
    'Packed catalog does not match its recorded SHA-256.')
  const starterIndex = JSON.parse(readFileSync(path.join(unpacked, 'package', 'dist', 'starters', 'index.json'), 'utf8'))
  assert(starterIndex.current === starter, 'Packed starter index records the wrong current revision.')
  assert(starterIndex.catalog === catalog, 'Packed starter index records the wrong catalog revision.')
  assert(starterIndex.catalogSha256 === catalogIndex.sha256, 'Packed starter index and catalog index disagree.')
  for (const revision of starterIndex.revisions) {
    for (const surface of starterIndex.surfaces[revision] ?? []) {
      assert(entries.includes(`dist/starters/${revision}/${surface}.tgz`),
        `Packed archive is missing ${revision}/${surface}.tgz.`)
    }
  }

  const cli = ['exec', '--silent', '--yes', `--package=${packageFile}`, '--', 'jokebook']
  const version = run([...cli, '--version'], {cwd: smokeDirectory}).trim()
  assert(version.includes(`/${manifest.version} `), `Unexpected version output: ${version}`)

  const list = JSON.parse(run([...cli, 'stack', 'list', '--json'], {cwd: smokeDirectory}))
  assert(list.ok && !list.error, 'Packed CLI did not return a usable catalog list.')
  assert(list.stackSha256 === catalogIndex.sha256, 'Packed CLI reported the wrong catalog hash.')
  assert(Array.isArray(list.capabilities) && list.capabilities.length > 0, 'Packed CLI returned no capabilities.')

  const show = JSON.parse(run([...cli, 'stack', 'show', 'valibot', '--json'], {cwd: smokeDirectory}))
  assert(show.ok && show.capability?.id === 'runtime-validation', 'Packed CLI could not resolve the runtime recipe.')

  const plan = JSON.parse(run([...cli, 'init', 'smoke-product', '--dry-run', '--json'], {cwd: smokeDirectory}))
  assert(plan.ok && !plan.error, 'Packed CLI could not plan a product.')
  assert(plan.stage === 'plan' && plan.settings?.preset === 'web', 'Packed CLI resolved an unexpected init plan.')
  assert(plan.plan?.includes(`Starter ${starter}`), 'Packed init plan does not name the bundled starter.')

  const upgrade = JSON.parse(run([...cli, 'upgrade', '--json'], {allowFailure: true, cwd: smokeDirectory}))
  assert(upgrade.ok === false, 'Packed CLI did not reject upgrade outside a product.')
  assert(/inside a product/v.test(upgrade.error?.message ?? ''), 'Packed CLI returned the wrong upgrade error.')

  console.log(`Packed CLI smoke test passed: ${archive} (${manifest.version}, ${list.capabilities.length} capabilities, starter ${starter}).`)
} finally {
  rmSync(workDirectory, {force: true, recursive: true})
}
