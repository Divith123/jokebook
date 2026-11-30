import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const manifest = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'))
const starterRevision = manifest.jokebook?.starter
const catalogRevision = manifest.jokebook?.catalog
if (!starterRevision || !catalogRevision) {
  throw new Error('package.json must define jokebook.starter and jokebook.catalog.')
}

const revisionPattern = /^\d+(?:\.\d+)*$/v
if (!revisionPattern.test(starterRevision)) throw new Error(`Invalid starter revision: ${starterRevision}.`)
if (!revisionPattern.test(catalogRevision)) throw new Error(`Invalid catalog revision: ${catalogRevision}.`)

const nodePin = manifest.engines?.node
for (const file of ['.node-version', '.nvmrc']) {
  const value = readFileSync(path.join(root, file), 'utf8').trim()
  if (!nodePin || value !== nodePin) throw new Error(`${file} must match engines.node (${nodePin}).`)
}

const catalogSource = path.join(root, 'catalogs', catalogRevision, 'STACK.md')
const catalog = readFileSync(catalogSource)
const catalogHash = createHash('sha256').update(catalog).digest('hex')
const catalogOutput = path.join(root, 'dist', 'catalog')
rmSync(catalogOutput, {force: true, recursive: true})
mkdirSync(catalogOutput, {recursive: true})
writeFileSync(path.join(catalogOutput, 'STACK.md'), catalog)
writeFileSync(path.join(catalogOutput, 'index.json'), JSON.stringify({
  catalog: catalogRevision,
  sha256: catalogHash,
}, null, 2) + '\n')

const starterRoot = path.join(root, 'starter')
const revisions = readdirSync(starterRoot, {withFileTypes: true})
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .filter((entry) => revisionPattern.test(entry))
  .toSorted((left, right) => left.localeCompare(right, undefined, {numeric: true}))
if (!revisions.includes(starterRevision)) throw new Error(`starter/${starterRevision} does not exist.`)

const outputRoot = path.join(root, 'dist', 'starters')
rmSync(outputRoot, {force: true, recursive: true})
mkdirSync(outputRoot, {recursive: true})

const excludes = [
  '.DS_Store',
  '._*',
  '.git',
  '.idea',
  '.vscode',
  '.jokebook',
  'node_modules',
  '.svelte-kit',
  '.vite',
  '.gradle',
  '.kotlin',
  'local.properties',
  'target',
  'build',
  'gen',
  'xcuserdata',
  '.build',
  '.swiftpm',
  'DerivedData',
  '*.xcodeproj',
  '*.tgz',
]
const surfacesByRevision = {}

for (const revision of revisions) {
  const revisionRoot = path.join(starterRoot, revision)
  const surfaces = readdirSync(revisionRoot, {withFileTypes: true})
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((entry) => !entry.startsWith('.'))
    .toSorted((left, right) => left.localeCompare(right))
  if (surfaces.length === 0) throw new Error(`starter/${revision} has no surfaces.`)
  surfacesByRevision[revision] = surfaces
  const output = path.join(outputRoot, revision)
  mkdirSync(output, {recursive: true})

  for (const surface of surfaces) {
    const archive = path.join(output, `${surface}.tgz`)
    const isOverlay = surface === 'mobile'
    const cwd = isOverlay ? revisionRoot : path.join(revisionRoot, surface)
    const entries = isOverlay ? [surface] : ['.']
    const args = [
      '-czf', archive,
      '--directory', cwd,
      ...excludes.map((pattern) => `--exclude=${pattern}`),
      ...entries,
    ]
    const result = spawnSync('tar', args, {
      cwd: root,
      env: {...process.env, COPYFILE_DISABLE: '1'},
      stdio: 'inherit',
    })
    if (result.error) throw result.error
    if (result.status !== 0) throw new Error(`tar exited with ${result.status} for ${revision}/${surface}.`)
  }
}

writeFileSync(path.join(outputRoot, 'index.json'), JSON.stringify({
  catalog: catalogRevision,
  catalogSha256: catalogHash,
  current: starterRevision,
  revisions,
  surfaces: surfacesByRevision,
}, null, 2) + '\n')

console.log(`Built ${revisions.length} starter revisions at catalog ${catalogRevision} (${catalogHash}).`)
