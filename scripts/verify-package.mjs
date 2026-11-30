import {spawnSync} from 'node:child_process'
import {mkdirSync, mkdtempSync, readdirSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const workDirectory = mkdtempSync(path.join(tmpdir(), 'jokebook-package-'))

function run(args, options = {}) {
  const result = spawnSync(npm, args, {
    encoding: 'utf8',
    env: {...process.env, 'npm_config_dry_run': 'false'},
    ...options,
  })
  if (result.error) throw result.error
  if (result.status !== 0) {
    if (result.stdout) process.stderr.write(result.stdout)
    if (result.stderr) process.stderr.write(result.stderr)
    throw new Error(`npm ${args.join(' ')} exited with ${result.status}`)
  }

  return result.stdout
}

try {
  const packDirectory = path.join(workDirectory, 'pack')
  const smokeDirectory = path.join(workDirectory, 'smoke')
  mkdirSync(packDirectory)
  mkdirSync(smokeDirectory)
  run(['pack', '--no-dry-run', '--pack-destination', packDirectory], {stdio: 'inherit'})
  const archive = readdirSync(packDirectory).find((file) => file.endsWith('.tgz'))
  if (!archive) throw new Error('npm pack did not produce a tarball.')
  const packageFile = path.join(packDirectory, archive)
  const cli = ['exec', '--silent', '--yes', `--package=${packageFile}`, '--', 'jokebook']

  const version = run([...cli, '--version'], {cwd: smokeDirectory}).trim()
  if (!version.includes('/1.0.0 ')) throw new Error(`Unexpected version output: ${version}`)

  const catalog = JSON.parse(run([...cli, 'stack', 'list', '--json'], {cwd: smokeDirectory}))
  if (!catalog.ok || catalog.error || !Array.isArray(catalog.capabilities) || catalog.capabilities.length === 0) {
    throw new Error('Packed CLI did not return a complete catalog.')
  }

  const plan = JSON.parse(run([...cli, 'init', 'smoke-product', '--dry-run', '--json'], {cwd: smokeDirectory}))
  if (!plan.ok || plan.error || plan.stage !== 'plan' || plan.settings?.preset !== 'web') {
    throw new Error('Packed CLI did not resolve the documented web plan.')
  }

  console.log(`Packed CLI smoke test passed: ${archive} (${catalog.capabilities.length} capabilities).`)
} finally {
  rmSync(workDirectory, {force: true, recursive: true})
}
