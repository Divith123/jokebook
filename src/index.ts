import {isCI} from 'ci-info'
import {execa} from 'execa'
import {createHash} from 'node:crypto'
import {lstat, readdir, readFile, realpath} from 'node:fs/promises'
import {createRequire} from 'node:module'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {stripVTControlCharacters} from 'node:util'

type Skill = {name: string; repo: string}
type PackageManifest = {
  engines: {node: string; npm: string}
  jokebook: {
    catalog: string
    pnpm: string
    skills: Skill[]
    skillsCli: string
    starter: string
  }
  version: string
}

const manifest = createRequire(import.meta.url)('../package.json') as PackageManifest
const config = manifest.jokebook
if (!config?.catalog || !config.starter || !config.pnpm || !config.skillsCli || !manifest.engines?.node ||
    !manifest.engines.npm || !manifest.version) {
  throw new Error('package.json is missing the release metadata Jokebook needs.')
}

export const release = Object.freeze({
  catalog: config.catalog,
  node: manifest.engines.node,
  npm: manifest.engines.npm,
  pnpm: config.pnpm,
  revision: config.starter,
  skillsCli: config.skillsCli,
  version: manifest.version,
})

export const {skills} = config

export const catalogPath = 'docs/STACK.md'
export const legacyCatalogPath = 'STACK.md'

export const presets = {
  desktop: 'Web foundation and Tauri desktop',
  full: 'Web, Tauri desktop and shared-Swift mobile',
  mobile: 'Web foundation with SwiftUI and Jetpack Compose apps',
  web: 'SvelteKit, Rust API and PostgreSQL',
}

export type Preset = keyof typeof presets

export type Settings = {
  destination: string
  preset: Preset
  product: string
  recipes: string[]
}

export type ProductMarker = {
  catalog?: string
  preset: string
  stackSha256: string
  starter: string
}

export type Product = {
  cwd: string
  marker: ProductMarker
}

export class Issue extends Error {
  constructor(message: string, readonly details: Record<string, unknown> = {}, readonly code = 1) {
    super(message)
  }
}

export function isUnattended(): boolean {
  return isCI || !process.stdin.isTTY || !process.stdout.isTTY || process.env.TERM === 'dumb'
}

function redact(value: string): string {
  let clean = stripVTControlCharacters(value)
  for (const [name, secret] of Object.entries(process.env)) {
    if (secret !== undefined && secret.length >= 8 && /(?:api.?key|password|secret|token)/iv.test(name)) {
      clean = clean.replaceAll(secret, '[redacted]')
    }
  }

  return clean
    .replaceAll(/(\w+:\/\/)[^\/\s@]+@/gv, '$1[redacted]@')
    .replaceAll(/\b(?:npm_|gh[pousr]_)[\w]{20,}/gv, '[redacted]')
    .replaceAll(/([Aa]uthorization:\s*(?:[Bb]earer|[Bb]asic)\s+)\S+/gv, '$1[redacted]')
}

type CommandOptions = {
  cwd: string
  deliverable: string
  signal?: AbortSignal
}

export class Workflow {
  readonly controller = new AbortController()
  destination: string | undefined
  installedSkills: Array<{commit: string; name: string; path: string; repository: string}> = []
  readonly operation: string
  settings: Settings | undefined
  stage = 'arguments'
  starterRevision: string = release.revision
  readonly versions: Record<string, string> = {node: process.versions.node}

  constructor(operation: string) {
    this.operation = operation
  }

  checkCancelled() {
    if (this.controller.signal.aborted) throw new Issue('Cancelled.', {}, 130)
  }

  async command(binary: string, args: string[], options: CommandOptions) {
    const {cwd, deliverable} = options
    const result = await execa(binary, args, {
      cancelSignal: options.signal ?? this.controller.signal,
      cwd,
      env: {
        CI: 'true',
        FORCE_COLOR: undefined,
        GIT_TERMINAL_PROMPT: '0',
        NO_COLOR: '1',
        // `npm exec --package=@divithselvam/jokebook` exports this to the CLI.
        // If it reaches the nested `npx skills@...` call, npx tries to run the
        // outer package instead of the requested skills CLI.
        npm_config_package: undefined,
      },
      reject: false,
      stdin: 'ignore',
      timeout: 300_000,
    })
    if (result.failed) {
      const errorOutput = (result.stderr === '' ? result.stdout === '' ? result.shortMessage : result.stdout : result.stderr) ?? ''
      const code = result.isCanceled ? 130 : 1
      throw new Issue(result.isCanceled ? 'Cancelled.' : `Could not complete ${deliverable}.`, {
        command: redact(result.escapedCommand),
        cwd,
        deliverable,
        exitCode: result.exitCode ?? null,
        signal: result.signal ?? null,
        stderr: redact(errorOutput),
        stdout: redact(result.stdout ?? ''),
        versions: this.versions,
      }, code)
    }

    return result.stdout
  }

  async prerequisites(cwd: string, hasSkills = false) {
    this.stage = 'prerequisites'
    if (process.versions.node !== release.node) {
      throw new Issue(`Use Node.js ${release.node}. Found ${process.versions.node}.`)
    }

    const pnpm = await this.command('pnpm', ['--version'], {
      cwd, deliverable: `pnpm ${release.pnpm} availability`,
    })
    this.versions.pnpm = pnpm
    if (pnpm !== release.pnpm) throw new Issue(`Use pnpm ${release.pnpm}. Found ${pnpm}.`)
    if (hasSkills) {
      this.versions.npm = await this.command('npx', ['--version'], {cwd, deliverable: 'npm/npx availability'})
      this.versions.git = await this.command('git', ['--version'], {cwd, deliverable: 'Git availability'})
      this.versions.skills = release.skillsCli
    }
  }

  async report<T extends Record<string, unknown>>(
    isJson: boolean,
    usage: string,
    task: () => Promise<T>,
    format: (result: T) => string,
  ) {
    const cancel = () => { this.controller.abort() }
    process.on('SIGINT', cancel)
    process.on('SIGTERM', cancel)
    try {
      const result = await task()
      const data = {...summarize(this), ...result, ok: true}
      console.log(isJson ? JSON.stringify(data) : format(result))
    } catch (error) {
      const issue = error instanceof Issue ? error : new Issue(error instanceof Error ? error.message : String(error))
      const details = {message: redact(issue.message), ...issue.details}
      if (isJson) {
        console.log(JSON.stringify({...summarize(this), error: details, ok: false, usage}))
      } else {
        console.error(`[${this.stage}] ${details.message}`)
        for (const [key, value] of Object.entries(issue.details)) {
          if (value !== '' && value !== null) console.error(`${key}: ${typeof value === 'string' ? value : JSON.stringify(value)}`)
        }

        if (issue.code !== 130) console.error(usage)
      }

      process.exitCode = issue.code
    } finally {
      process.off('SIGINT', cancel)
      process.off('SIGTERM', cancel)
    }
  }
}

function summarize(workflow: Workflow) {
  return {
    destination: workflow.destination,
    installedSkills: workflow.installedSkills,
    operation: workflow.operation,
    settings: workflow.settings,
    stage: workflow.stage,
    starterRevision: workflow.starterRevision,
  }
}

export async function assertDestination(destination: string) {
  try {
    const entry = await lstat(destination)
    if (!entry.isDirectory() || (await readdir(destination)).length > 0) {
      throw new Issue('Choose a destination that is absent or an empty directory.')
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
}

export async function resolveDestination(directory: string) {
  const absolute = path.resolve(directory)
  const {base, dir, root} = path.parse(absolute)
  if (absolute === root || base === '') throw new Issue('Choose a destination inside an existing parent directory.')
  const parent = await realpath(dir)
  const destination = path.resolve(parent, base)
  await assertDestination(destination)
  return destination
}

export function packageFile(relative: string): string {
  return fileURLToPath(new URL(relative, import.meta.url))
}

export async function readJson<T>(file: string): Promise<T> {
  return JSON.parse(await readFile(file, 'utf8')) as T
}

export async function findProduct(start = process.cwd()): Promise<Product | undefined> {
  try {
    const productManifest = await readJson<{jokebook?: ProductMarker}>(path.resolve(start, 'package.json'))
    if (productManifest.jokebook?.starter && productManifest.jokebook.stackSha256) {
      return {cwd: start, marker: productManifest.jokebook}
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }

  const parent = path.dirname(start)
  return parent === start ? undefined : findProduct(parent)
}

type CatalogIndex = {catalog: string; sha256: string}

async function readCatalog(file: string): Promise<string> {
  try {
    return await readFile(file, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Issue('The bundled catalog is missing from this package. Reinstall Jokebook or run npm run build.')
    }

    throw error
  }
}

export async function catalogDocument(product?: Product) {
  if (product) {
    const candidates = await Promise.all([catalogPath, legacyCatalogPath].map(async (candidate) => {
      try {
        return {file: candidate, text: await readFile(path.resolve(product.cwd, candidate), 'utf8')}
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
        throw error
      }
    }))
    const found = candidates.find((candidate) => candidate !== undefined)
    if (!found) {
      throw new Issue(`${catalogPath} is missing from this product. Restore the catalog recorded in package.json before continuing.`)
    }

    const digest = createHash('sha256').update(found.text).digest('hex')
    if (digest !== product.marker.stackSha256) {
      throw new Issue(`${found.file} differs from the recorded revision. Restore the original catalog before continuing.`)
    }

    return {...found, digest}
  }

  const index = await readJson<CatalogIndex>(packageFile('../dist/catalog/index.json')).catch((error: unknown) => {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Issue('The bundled catalog index is missing from this package. Reinstall Jokebook or run npm run build.')
    }

    throw error
  })
  if (index.catalog !== release.catalog) {
    throw new Issue(`The bundled catalog is ${index.catalog}, but this CLI requires ${release.catalog}. Reinstall Jokebook.`)
  }

  const text = await readCatalog(packageFile('../dist/catalog/STACK.md'))
  const digest = createHash('sha256').update(text).digest('hex')
  if (digest !== index.sha256) {
    throw new Issue('The bundled catalog does not match its recorded SHA-256. Reinstall Jokebook.')
  }

  return {digest, file: catalogPath, text}
}

export function slug(value: string) {
  return value.toLowerCase().replaceAll(/[^a-z0-9]+/gv, '-').replaceAll(/^-|-$/gv, '')
}
