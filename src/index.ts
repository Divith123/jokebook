import {isCI} from 'ci-info'
import {execa} from 'execa'
import {createHash} from 'node:crypto'
import {lstat, readdir, readFile, realpath} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {stripVTControlCharacters} from 'node:util'

export const release = {
  node: '26.13.1',
  pnpm: '12.25.1',
  revision: '1.0.0',
  skillsCli: '1.9.1',
  stackSha256: '850953320cc8e9093b9c3286e4279596dbdd274319e2b60ab648977ae4e90307',
} as const

export const skills = [
  {name: 'blame-the-intern', repo: 'Divith123/skills'},
  {name: 'modern-web-guidance', repo: 'googlechrome/modern-web-guidance'},
] as const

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
  preset: string
  stackSha256: string
  starter: string
}

type Product = {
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
      env: {CI: 'true', FORCE_COLOR: undefined, GIT_TERMINAL_PROMPT: '0', NO_COLOR: '1'},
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
    const manifest = await readJson<{jokebook?: ProductMarker}>(path.resolve(start, 'package.json'))
    if (manifest.jokebook?.starter && manifest.jokebook.stackSha256) {
      return {cwd: start, marker: manifest.jokebook}
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }

  const parent = path.dirname(start)
  return parent === start ? undefined : findProduct(parent)
}

export async function catalogDocument(product?: Product) {
  const source = product ? path.resolve(product.cwd, 'STACK.md') : packageFile('../docs/STACK.md')
  const text = await readFile(source, 'utf8')
  const digest = createHash('sha256').update(text).digest('hex')
  const expected = product?.marker.stackSha256 ?? release.stackSha256
  if (digest !== expected) throw new Issue('STACK.md differs from the recorded revision. Restore the original catalog before continuing.')
  return {digest, text}
}

export function slug(value: string) {
  return value.toLowerCase().replaceAll(/[^a-z0-9]+/gv, '-').replaceAll(/^-|-$/gv, '')
}
