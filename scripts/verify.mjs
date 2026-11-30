import {spawnSync} from 'node:child_process'

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const steps = [
  ['Lint', ['run', 'lint']],
  ['Tests', ['test']],
  ['Packed package', ['run', 'verify:package']],
]

for (const [label, args] of steps) {
  console.log(`\n==> ${label}`)
  const result = spawnSync(npm, args, {env: process.env, stdio: 'inherit'})
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(`${label} failed.`)
}

console.log('\nAll local release checks passed.')
