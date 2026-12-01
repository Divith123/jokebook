/* eslint-disable no-await-in-loop -- Upgrade planning and application must touch files in a deterministic order. */
import {execa} from 'execa'
import {createHash} from 'node:crypto'
import {lstat, mkdir, mkdtemp, readdir, readFile, rename, rm, stat, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {isDeepStrictEqual} from 'node:util'

import {catalogDocument, catalogPath, Issue, type Preset, presets, type Product, type ProductMarker, release} from './index.js'
import {extractStarter, starterIndex} from './starter.js'

type Action = 'add' | 'conflict' | 'merge' | 'move' | 'remove' | 'update'
type JsonObject = Record<string, unknown>
type Content = Uint8Array
type Write = {content: Content; mode: number}
const missing = Symbol('missing')
const revisionPattern = /^\d+(?:\.\d+)*$/v

export type UpgradeAction = {action: Action; path: string; reason?: string}
export type UpgradePlan = {
  actions: UpgradeAction[]
  catalog: string
  conflicts: UpgradeAction[]
  from: string
  marker: ProductMarker
  preset: string
  stackSha256: string
  status: 'blocked' | 'ready' | 'up-to-date'
  to: string
  warnings: string[]
  writes: Map<string, Write>
}

export type UpgradeResult = Omit<UpgradePlan, 'marker' | 'writes'>

export function publicPlan(plan: UpgradePlan): UpgradeResult {
  return {
    actions: plan.actions,
    catalog: plan.catalog,
    conflicts: plan.conflicts,
    from: plan.from,
    preset: plan.preset,
    stackSha256: plan.stackSha256,
    status: plan.status,
    to: plan.to,
    warnings: plan.warnings,
  }
}

function bytes(value: string) {
  return new TextEncoder().encode(value)
}

function text(content: Content) {
  return new TextDecoder().decode(content)
}

function digest(content: Content) {
  return createHash('sha256').update(content).digest('hex')
}

function change(kind: Action, file: string, reason?: string): UpgradeAction {
  return reason ? {action: kind, path: file, reason} : {action: kind, path: file}
}

function compareVersions(left: string, right: string) {
  const a = left.split('.').map(Number)
  const b = right.split('.').map(Number)
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0)
    if (difference !== 0) return difference
  }

  return 0
}

function safeTarget(root: string, file: string) {
  if (path.isAbsolute(file)) throw new Issue(`Refusing to write an absolute upgrade path: ${file}.`)
  const target = path.resolve(root, file)
  const relative = path.relative(root, target)
  if (relative === '' || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Issue(`Refusing to write outside the product: ${file}.`)
  }

  return target
}

async function writableTarget(root: string, file: string) {
  const target = safeTarget(root, file)
  let current = root
  for (const part of path.relative(root, target).split(path.sep)) {
    current = path.join(current, part)
    const entry = await lstat(current).catch((error: unknown) => {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
      throw error
    })
    if (!entry) break
    if (entry.isSymbolicLink()) {
      throw new Issue(`Refusing to write through a symbolic link during upgrade: ${file}.`)
    }

    if (current !== target && !entry.isDirectory()) {
      throw new Issue(`Refusing to write through a non-directory during upgrade: ${file}.`)
    }
  }

  return target
}

async function walk(root: string) {
  const files = new Map<string, string>()
  async function visit(directory: string) {
    for (const entry of await readdir(directory, {withFileTypes: true})) {
      const full = path.join(directory, entry.name)
      if (entry.isDirectory()) await visit(full)
      else if (entry.isFile()) files.set(path.relative(root, full).split(path.sep).join('/'), full)
    }
  }

  await visit(root)
  return files
}

async function readOptional(file: string) {
  try {
    return await readFile(file)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
    throw error
  }
}

function isObject(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function mergeJson(base: unknown, current: unknown, next: unknown, location: string, conflicts: string[]): unknown {
  if (isDeepStrictEqual(current, base)) return structuredClone(next)
  if (isDeepStrictEqual(next, base)) return current
  if (isDeepStrictEqual(current, next)) return current
  if (!isObject(base) || !isObject(current) || !isObject(next)) {
    conflicts.push(location)
    return current
  }

  const result: JsonObject = {}
  const keys = new Set([...Object.keys(base), ...Object.keys(current), ...Object.keys(next)])
  for (const key of keys) {
    const hasBase = Object.hasOwn(base, key)
    const hasCurrent = Object.hasOwn(current, key)
    const hasNext = Object.hasOwn(next, key)
    if (!hasBase && !hasCurrent && hasNext) {
      result[key] = structuredClone(next[key])
      continue
    }

    if (!hasBase && hasCurrent && !hasNext) {
      result[key] = current[key]
      continue
    }

    if (!hasCurrent && !hasNext) continue
    const child = location === '' ? key : `${location}.${key}`
    if (!hasCurrent) {
      if (isDeepStrictEqual(next[key], base[key])) continue
      conflicts.push(child)
      continue
    }

    if (!hasNext) {
      if (isDeepStrictEqual(current[key], base[key])) continue
      conflicts.push(child)
      result[key] = current[key]
      continue
    }

    const merged = mergeJson(hasBase ? base[key] : missing, current[key], next[key], child, conflicts)
    if (merged !== missing) result[key] = merged
  }

  return result
}

async function mergeText(work: string, current: Content, base: Content, next: Content, name: string) {
  const currentFile = path.join(work, `${name}-current`)
  const baseFile = path.join(work, `${name}-base`)
  const nextFile = path.join(work, `${name}-next`)
  await Promise.all([writeFile(currentFile, current), writeFile(baseFile, base), writeFile(nextFile, next)])
  let result
  try {
    result = await execa('git', ['merge-file', '-p', '--diff3', currentFile, baseFile, nextFile], {reject: false})
  } catch (error) {
    throw new Issue('Git is required to merge starter changes. Install Git and retry the upgrade.', {
      cause: error instanceof Error ? error.message : String(error),
    })
  }

  if (result.exitCode === 0) return {conflict: false as const, content: bytes(result.stdout)}
  if (result.exitCode === 1) return {conflict: true as const}
  throw new Issue('git merge-file could not merge a starter file.', {
    exitCode: result.exitCode,
    stderr: result.stderr,
    stdout: result.stdout,
  })
}

function isBinary(content: Content) {
  return content.includes(0)
}

// Starter 1.2.0 moved the Rust workspace into api/ and local Compose under devops/.
const movedFiles = new Map([
  ['Cargo.lock', 'api/Cargo.lock'],
  ['Cargo.toml', 'api/Cargo.toml'],
  ['compose.yaml', 'devops/local/backend/compose.yaml'],
  ['services/api/Cargo.toml', 'api/crates/server/Cargo.toml'],
  ['services/api/src/main.rs', 'api/crates/server/src/main.rs'],
  ['src/lib.rs', 'api/crates/core/src/lib.rs'],
])

type MovePlan = {
  actions: UpgradeAction[]
  baseRoot: string
  conflicts: UpgradeAction[]
  currentRoot: string
  nextRoot: string
  work: string
  writes: Map<string, Write>
}

async function planMove(from: string, to: string, plan: MovePlan, counter: number) {
  const currentPath = path.join(plan.currentRoot, from)
  const [current, base, next] = await Promise.all([
    readOptional(currentPath),
    readOptional(path.join(plan.baseRoot, from)),
    readOptional(path.join(plan.nextRoot, to)),
  ])
  if (!current || !base || !next) return false
  const target = path.join(plan.currentRoot, to)
  if (await readOptional(target)) {
    plan.conflicts.push(change('conflict', to, `A local file already occupies the destination of the moved starter file ${from}.`))
    return true
  }

  let content: Content = next
  let reason = `Moved from ${from}.`
  if (digest(current) !== digest(base) && digest(base) !== digest(next)) {
    if (isBinary(current) || isBinary(base) || isBinary(next)) {
      plan.conflicts.push(change('conflict', to, `The moved starter file ${from} changed in both the product and the new starter.`))
      return true
    }

    const merged = await mergeText(plan.work, current, base, next, `move-${counter}`)
    if (merged.conflict) {
      plan.conflicts.push(change('conflict', to, `The moved starter file ${from} changed in both the product and the new starter.`))
      return true
    }

    content = merged.content
    reason = `Moved from ${from} and merged with local edits; review the result.`
  } else if (digest(current) !== digest(base)) {
    content = current
  }

  const mode = (await stat(currentPath)).mode % 0o1000
  plan.writes.set(to, {content, mode})
  plan.actions.push(change('move', to, reason), change('remove', from, `Moved to ${to}.`))
  return true
}

async function planFile(
  file: string,
  currentPath: string,
  basePath: string,
  nextPath: string,
  write: (content: Content) => void,
  actions: UpgradeAction[],
  conflicts: UpgradeAction[],
  work: string,
  counter: number,
) {
  const [current, base, next] = await Promise.all([
    readOptional(currentPath),
    readOptional(basePath),
    readOptional(nextPath),
  ])
  if (!current && !base && next) {
    write(next)
    actions.push(change('add', file))
    return
  }

  if (current && !base && next) {
    if (digest(current) === digest(next)) return
    conflicts.push(change('conflict', file, 'A user file occupies a path added by the new starter.'))
    return
  }

  if (current && base && !next) {
    if (digest(current) === digest(base)) {
      actions.push(change('remove', file))
    } else {
      conflicts.push(change('conflict', file, 'The new starter removes a file you changed.'))
    }

    return
  }

  if (!current) {
    if (base && next && digest(base) !== digest(next)) {
      conflicts.push(change('conflict', file, 'The product removed a file that the new starter changed.'))
    }

    return
  }

  if (!base || !next) return
  if (digest(current) === digest(next)) return
  if (digest(current) === digest(base)) {
    write(next)
    actions.push(change('update', file))
    return
  }

  if (digest(base) === digest(next)) return
  if (isBinary(current) || isBinary(base) || isBinary(next)) {
    conflicts.push(change('conflict', file, 'Binary file changed in both the product and the new starter.'))
    return
  }

  const merged = await mergeText(work, current, base, next, String(counter))
  if (merged.conflict) {
    conflicts.push(change('conflict', file, 'The product and the new starter both changed this file.'))
    return
  }

  if (digest(merged.content) !== digest(current)) {
    write(merged.content)
    actions.push(change('merge', file, 'Merged automatically; review the result.'))
  }
}

function report(plan: UpgradePlan) {
  const title = plan.from === plan.to
    ? `# Jokebook catalog update ${plan.catalog} (starter ${plan.to})`
    : `# Jokebook upgrade ${plan.from} -> ${plan.to}`
  const lines = [
    title,
    '',
    `- Preset: \`${plan.preset}\``,
    `- Catalog: \`${plan.catalog}\``,
    `- Catalog SHA-256: \`${plan.stackSha256}\``,
    '',
    '## Applied changes',
    '',
  ]
  if (plan.actions.length === 0) lines.push('No product files changed.')
  else {
    lines.push('| File | Action | Note |', '| --- | --- | --- |')
    for (const entry of plan.actions) lines.push(`| \`${entry.path}\` | ${entry.action} | ${entry.reason ?? ''} |`)
  }

  lines.push('', '## Needs manual review', '')
  if (plan.conflicts.length === 0) lines.push('No conflicts.')
  else {
    for (const entry of plan.conflicts) lines.push(`- \`${entry.path}\`: ${entry.reason ?? 'Review this file.'}`)
  }

  lines.push('', '## Next steps', '')
  for (const warning of plan.warnings) lines.push(`- ${warning}`)
  lines.push('- Review `git diff`, run the product checks, and commit the result.', '')
  return lines.join('\n')
}

export async function planUpgrade(product: Product, currentDigest: string, currentCatalogFile: string): Promise<UpgradePlan> {
  const from = product.marker.starter
  if (!revisionPattern.test(from)) throw new Issue(`The product records an invalid starter revision: ${from}.`)
  const to = release.revision
  if (!revisionPattern.test(to)) throw new Issue(`This CLI has an invalid starter revision: ${to}.`)
  const preset = product.marker.preset as Preset
  if (!Object.hasOwn(presets, preset)) throw new Issue(`The product records an unknown preset: ${preset}.`)
  const {digest: stackSha256, text: catalog} = await catalogDocument()
  const marker: ProductMarker = {catalog: release.catalog, preset, stackSha256, starter: to}
  const basePlan: UpgradePlan = {
    actions: [], catalog: release.catalog, conflicts: [], from, marker, preset, stackSha256,
    status: 'up-to-date', to, warnings: [], writes: new Map(),
  }
  if (currentDigest !== stackSha256 && product.marker.catalog === release.catalog) {
    throw new Issue(`The product records catalog ${release.catalog}, but its ${currentCatalogFile} does not match the bundled catalog.`)
  }

  if (from === to) {
    const isCatalogMoved = currentCatalogFile !== catalogPath
    if (!isCatalogMoved && currentDigest === stackSha256 && product.marker.catalog === release.catalog) return basePlan
    const writes = new Map<string, Write>()
    const actions: UpgradeAction[] = []
    if (isCatalogMoved || currentDigest !== stackSha256) {
      writes.set(catalogPath, {content: bytes(catalog), mode: 0o644})
      actions.push(isCatalogMoved
        ? change('move', catalogPath, `Moved from ${currentCatalogFile}.`)
        : change('update', catalogPath,
          `Catalog updated from ${product.marker.catalog ?? 'an earlier revision'} to ${release.catalog}.`))
      if (isCatalogMoved) actions.push(change('remove', currentCatalogFile, `Moved to ${catalogPath}.`))
    }

    if (product.marker.catalog !== release.catalog) {
      const manifestFile = path.join(product.cwd, 'package.json')
      const manifest = JSON.parse(await readFile(manifestFile, 'utf8')) as Record<string, unknown>
      const mode = (await stat(manifestFile)).mode % 0o1000
      writes.set('package.json', {content: bytes(JSON.stringify({...manifest, jokebook: marker}, null, 2) + '\n'), mode})
      actions.push(change('update', 'package.json', `Product marker updated to catalog ${release.catalog}.`))
    }

    return {
      ...basePlan,
      actions,
      status: 'ready',
      warnings: [`Review the catalog diff and commit the updated ${catalogPath} and package.json marker.`],
      writes,
    }
  }

  const comparison = compareVersions(from, to)
  if (comparison > 0) throw new Issue(`This product uses starter ${from}, which is newer than this CLI's starter ${to}.`)
  const index = await starterIndex()
  if (index.catalog !== release.catalog || index.catalogSha256 !== stackSha256) {
    throw new Issue('The bundled starter index does not match the bundled catalog. Reinstall Jokebook.')
  }

  if (!index.revisions.includes(from)) {
    throw new Issue(`Starter ${from} is not bundled with this CLI, so Jokebook cannot plan the upgrade safely.`, {
      available: index.revisions,
    })
  }

  const work = await mkdtemp(path.join(tmpdir(), 'jokebook-upgrade-'))
  try {
    const oldRoot = path.join(work, 'old')
    const newRoot = path.join(work, 'new')
    await Promise.all([extractStarter(from, preset, oldRoot), extractStarter(to, preset, newRoot)])
    const oldFiles = await walk(oldRoot)
    const newFiles = await walk(newRoot)
    const paths = [...new Set([...oldFiles.keys(), ...newFiles.keys()])].toSorted()
    const writes = new Map<string, Write>()
    const actions: UpgradeAction[] = []
    const conflicts: UpgradeAction[] = []
    const moved = new Set<string>()
    let counter = 0
    for (const [source, destination] of movedFiles) {
      if (!oldFiles.has(source) || !newFiles.has(destination)) continue
      counter += 1
      if (await planMove(source, destination, {
        actions, baseRoot: oldRoot, conflicts, currentRoot: product.cwd, nextRoot: newRoot, work, writes,
      }, counter)) {
        moved.add(source)
        moved.add(destination)
      }
    }

    for (const file of paths) {
      if (file === catalogPath || file === currentCatalogFile || moved.has(file)) continue
      const currentPath = safeTarget(product.cwd, file)
      const write = (content: Content) => {
        writes.set(file, {content, mode: 0o644})
      }

      if (file === 'package.json' || file.endsWith('/tauri.conf.json')) {
        const [current, base, next] = await Promise.all([
          readOptional(currentPath),
          oldFiles.has(file) ? readFile(oldFiles.get(file)!) : undefined,
          newFiles.has(file) ? readFile(newFiles.get(file)!) : undefined,
        ])
        if (!current || !base || !next) continue
        let baseJson: JsonObject
        let currentJson: JsonObject
        let nextJson: JsonObject
        try {
          baseJson = JSON.parse(text(base)) as JsonObject
          currentJson = JSON.parse(text(current)) as JsonObject
          nextJson = JSON.parse(text(next)) as JsonObject
        } catch (error) {
          conflicts.push(change('conflict', file, `The product or starter contains invalid JSON: ${error instanceof Error ? error.message : String(error)}`))
          continue
        }

        if (file === 'package.json') {
          baseJson = {...baseJson}
          currentJson = {...currentJson}
          nextJson = {...nextJson}
          delete baseJson.jokebook
          delete currentJson.jokebook
          delete nextJson.jokebook
        }

        const jsonConflicts: string[] = []
        const merged = mergeJson(baseJson, currentJson, nextJson, '', jsonConflicts)
        if (!isObject(merged)) throw new Issue(`Could not merge ${file}.`)
        if (file === 'package.json') merged.jokebook = marker
        const content = bytes(JSON.stringify(merged, null, 2) + '\n')
        if (digest(content) === digest(current)) continue
        writes.set(file, {content, mode: 0o644})
        actions.push(change('merge', file, jsonConflicts.length > 0 ? 'JSON merged with conflicts; review the listed keys.' : undefined))
        for (const conflict of jsonConflicts) {
          conflicts.push(change('conflict', file, `Review package key ${conflict || '(root)'}.`))
        }

        continue
      }

      counter += 1
      await planFile(file, currentPath, oldFiles.get(file) ?? '', newFiles.get(file) ?? '', write, actions, conflicts, work, counter)
      const last = actions.at(-1)
      if (last?.path === file && ['add', 'merge', 'update'].includes(last.action)) {
        const source = last.action === 'merge' ? currentPath : newFiles.get(file)
        if (source) {
          const mode = (await stat(source)).mode % 0o1000
          const entry = writes.get(file)
          if (entry) entry.mode = mode
        }
      }
    }

    const isCatalogMoved = currentCatalogFile !== catalogPath
    if (isCatalogMoved || currentDigest !== stackSha256) {
      writes.set(catalogPath, {content: bytes(catalog), mode: 0o644})
      actions.push(isCatalogMoved
        ? change('move', catalogPath, `Moved from ${currentCatalogFile}.`)
        : change('update', catalogPath, `Catalog updated to ${release.catalog}.`))
      if (isCatalogMoved) actions.push(change('remove', currentCatalogFile, `Moved to ${catalogPath}.`))
    }

    const warnings = []
    if (actions.some((entry) => entry.path === 'package.json' || entry.path === 'pnpm-lock.yaml')) {
      warnings.push('Run `pnpm install` after the upgrade to refresh `pnpm-lock.yaml` and installed dependencies.')
    }

    if (conflicts.length > 0) {
      warnings.push('Resolve the files under "Needs manual review"; Jokebook will refuse to apply while conflicts remain.')
    }

    return {
      ...basePlan,
      actions,
      conflicts,
      status: conflicts.length > 0 ? 'blocked' : 'ready',
      warnings,
      writes,
    }
  } finally {
    await rm(work, {force: true, recursive: true})
  }
}

async function writeAtomic(target: string, entry: Write) {
  await mkdir(path.dirname(target), {recursive: true})
  const temporary = path.join(path.dirname(target), `.${path.basename(target)}.jokebook-${process.pid}.tmp`)
  try {
    await writeFile(temporary, entry.content, {mode: entry.mode})
    await rename(temporary, target)
  } finally {
    await rm(temporary, {force: true})
  }
}

export async function applyUpgrade(product: Product, plan: UpgradePlan) {
  if (plan.status === 'up-to-date') throw new Issue('This product is already up to date.')
  if (plan.status === 'blocked') {
    throw new Issue('Resolve the upgrade conflicts before applying. Jokebook made no changes.', {
      conflicts: plan.conflicts,
    })
  }

  const reportFile = plan.from === plan.to
    ? `.jokebook/catalog-${plan.catalog}.md`
    : `.jokebook/upgrade-${plan.from}-to-${plan.to}.md`
  const writes = new Map(plan.writes)
  writes.set(reportFile, {content: bytes(report(plan)), mode: 0o644})
  const removals = plan.actions.filter(({action: kind}) => kind === 'remove').map(({path: file}) => file)
  const paths = [...new Set([...writes.keys(), ...removals])]
  const backups = new Map<string, undefined | {content: Content; mode: number}>()

  for (const file of paths) {
    const target = await writableTarget(product.cwd, file)
    const entry = await lstat(target).catch((error: unknown) => {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
      throw error
    })
    if (entry) {
      if (!entry.isFile()) throw new Issue(`Refusing to replace a non-file path during upgrade: ${file}.`)
      backups.set(file, {content: await readFile(target), mode: entry.mode % 0o1000})
    } else {
      backups.set(file, undefined)
    }
  }

  const applied = new Set<string>()
  try {
    for (const [file, entry] of writes) {
      await writeAtomic(await writableTarget(product.cwd, file), entry)
      applied.add(file)
    }

    for (const file of removals) {
      await rm(await writableTarget(product.cwd, file), {force: true})
      applied.add(file)
    }
  } catch (error) {
    const failures: string[] = []
    for (const [file, backup] of backups) {
      if (!applied.has(file)) continue
      try {
        const target = await writableTarget(product.cwd, file)
        if (backup) await writeAtomic(target, backup)
        else await rm(target, {force: true})
      } catch (error_) {
        failures.push(`${file}: ${error_ instanceof Error ? error_.message : String(error_)}`)
      }
    }

    if (failures.length > 0) {
      throw new Issue('The upgrade failed and Jokebook could not restore every file.', {
        cause: error instanceof Error ? error.message : String(error),
        failures,
      })
    }

    throw new Issue('The upgrade failed. Jokebook restored the product to its previous state.', {
      cause: error instanceof Error ? error.message : String(error),
    })
  }

  return path.join(product.cwd, reportFile)
}
