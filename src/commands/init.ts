import * as prompts from '@clack/prompts'
import {Args, Command, Flags} from '@oclif/core'
import {lstat, mkdir, mkdtemp, readFile, rename, rm, rmdir, writeFile} from 'node:fs/promises'
import path from 'node:path'

import type {CatalogRecipe} from './stack/list.js'

import {
  assertDestination,
  catalogDocument,
  catalogPath,
  Issue,
  isUnattended,
  type Preset,
  presets,
  readJson,
  release,
  resolveDestination,
  type Settings,
  skills,
  Workflow,
} from '../index.js'
import {extractStarter} from '../starter.js'
import {applyRecipe, catalogRecipes, resolveRecipe} from './add.js'

const usage = 'Try: jokebook init my-product --preset web --dir ./my-product --no-interactive'
const presetNames = Object.keys(presets) as Preset[]

function productError(value = '') {
  if (value.length > 63 || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/v.test(value)) {
    return 'Use 1–63 lowercase letters, digits and single hyphens, starting with a letter.'
  }

  if (/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9]|node-modules)$/v.test(value)) {
    return 'Choose a name that is portable across filesystems.'
  }
}

function answered<T>(value: T): Exclude<T, symbol> {
  if (prompts.isCancel(value)) throw new Issue('Cancelled.', {}, 130)
  return value as Exclude<T, symbol>
}

async function promptProduct(): Promise<string> {
  return answered(await prompts.text({
    message: 'Product name',
    placeholder: 'my-product',
    validate: productError,
  }))
}

async function promptDestination(product: string): Promise<string> {
  return answered(await prompts.text({
    defaultValue: product,
    message: 'Destination',
    placeholder: './' + product,
  }))
}

async function promptPreset(): Promise<Preset> {
  return answered(await prompts.select<Preset>({
    initialValue: 'web',
    message: 'Preset',
    options: presetNames.map((value) => ({
      hint: presets[value], label: value === 'web' ? 'web (recommended)' : value, value,
    })),
  }))
}

async function promptRecipes(recipes: CatalogRecipe[]): Promise<string[]> {
  return answered(await prompts.multiselect<string>({
    message: 'Optional recipes',
    options: recipes.map(({id, package: packageName, summary}) => ({hint: summary, label: packageName, value: id})),
    required: false,
  }))
}

function plan(settings: Settings) {
  return [
    settings.product + ' · ' + settings.preset,
    settings.destination,
    'Starter ' + release.revision,
    'Recipes: ' + (settings.recipes.join(', ') || 'none'),
    'Skills: ' + skills.map(({name}) => name).join(', '),
    'Git: initialize a repository and create an initial commit',
  ].join('\n')
}

async function installSkill(workflow: Workflow, stage: string, index: number): Promise<void> {
  const skill = skills[index]
  if (!skill) return
  const {name, repo} = skill
  const repository = 'https://github.com/' + repo
  const args = ['--yes', 'skills@' + release.skillsCli, 'add', repository,
    '--skill', name, '--agent', 'universal', '--copy', '--yes']
  const output = await workflow.command('npx', args, {cwd: stage, deliverable: `project skill ${name}`})
  const relativePath = `.agents/skills/${name}/SKILL.md`
  const registration = await readJson<{skills: Record<string, {
    commit: string; installMode: string; source: string; sourceType: string
  }>;}>(path.join(stage, 'skills-lock.json'))
  const provenance = registration.skills[name]
  const file = path.join(stage, relativePath)
  const identity = /^---\r?\n([\s\S]*?)\r?\n---/v.exec(await readFile(file, 'utf8'))?.[1]
  if (!(await lstat(file)).isFile() || !identity?.split(/\r?\n/v).includes('name: ' + name) ||
      provenance?.source.toLowerCase() !== repo.toLowerCase() ||
      provenance.installMode !== 'copy' || provenance.sourceType !== 'github' ||
      !/^[a-f0-9]{40}$/v.test(provenance.commit)) {
    throw new Issue(`Skills CLI did not verify ${name} from ${repository}.`, {
      command: ['npx', ...args].join(' '),
      cwd: stage,
      deliverable: relativePath,
      exitCode: 0,
      stdout: output,
      versions: workflow.versions,
    })
  }

  workflow.installedSkills.push({commit: provenance.commit, name, path: relativePath, repository})
  await installSkill(workflow, stage, index + 1)
}

async function installSkills(workflow: Workflow, stage: string) {
  workflow.stage = 'skills'
  await installSkill(workflow, stage, 0)
}

async function applyRecipes(workflow: Workflow, stage: string, recipes: string[], index = 0): Promise<void> {
  const recipe = recipes[index]
  if (!recipe) return
  await applyRecipe(workflow, stage, await resolveRecipe(recipe), false)
  await applyRecipes(workflow, stage, recipes, index + 1)
}

export async function initializeRepository(workflow: Workflow, directory: string) {
  const options = {cwd: directory, deliverable: 'product Git repository'}
  await workflow.command('git', ['init', '--quiet'], options)
  await workflow.command('git', ['add', '--all'], {...options, deliverable: 'product Git index'})
  await workflow.command('git', [
    '-c', 'user.name=Jokebook',
    '-c', 'user.email=jokebook@localhost',
    '-c', 'commit.gpgsign=false',
    'commit', '--quiet', '--no-verify', '-m', 'Initialize product with Jokebook',
  ], {...options, deliverable: 'product initial commit'})
}

async function materialize(workflow: Workflow, settings: Settings) {
  const {destination, preset, product, recipes} = settings
  const isDesktop = ['desktop', 'full'].includes(preset)
  workflow.stage = 'generation'
  const stage = await mkdtemp(path.join(path.dirname(destination), '.jokebook-'))
  try {
    await extractStarter(release.revision, preset, stage)
    const {digest, text} = await catalogDocument()
    await mkdir(path.join(stage, path.dirname(catalogPath)), {recursive: true})
    await writeFile(path.join(stage, catalogPath), text)
    const manifest = path.join(stage, 'package.json')
    const starterManifest = await readJson<Record<string, unknown>>(manifest)
    const marker = {catalog: release.catalog, preset, stackSha256: digest, starter: release.revision}
    await writeFile(manifest, JSON.stringify({...starterManifest, jokebook: marker, name: product}, null, 2) + '\n')
    if (isDesktop) {
      const configFile = path.join(stage, 'apps/desktop/src-tauri/tauri.conf.json')
      const config = await readJson<{
        app: {windows: Array<{title: string}>}; identifier: string; productName: string
      }>(configFile)
      config.productName = product
      config.identifier = `com.example.${product}`
      config.app.windows[0].title = product
      await writeFile(configFile, JSON.stringify(config, null, 2) + '\n')
    }

    workflow.stage = 'dependencies'
    await workflow.command('pnpm', ['install', '--frozen-lockfile'], {cwd: stage, deliverable: 'product dependencies'})
    await applyRecipes(workflow, stage, recipes)
    await installSkills(workflow, stage)
    workflow.stage = 'repository'
    await initializeRepository(workflow, stage)
    workflow.stage = 'finalize'
    workflow.checkCancelled()
    await assertDestination(destination)
    // Windows rename cannot replace an existing directory, even when empty.
    if (process.platform === 'win32') {
      try {
        await rmdir(destination)
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      }
    }

    await rename(stage, destination)
  } finally {
    await rm(stage, {force: true, recursive: true})
  }
}

export default class Init extends Command {
  static override args = {product: Args.string({description: 'Product name in kebab case'})}
  static override description = 'Create a product from the bundled starter release'
  static override examples = ['<%= config.bin %> init my-product --preset web --no-interactive --json']
  static override flags = {
    dir: Flags.string({description: 'Exact destination (default: ./<product>)'}),
    'dry-run': Flags.boolean({description: 'Resolve the plan without writing anything'}),
    interactive: Flags.boolean({description: 'Prompt in a usable terminal outside CI'}),
    json: Flags.boolean({description: 'Emit a single JSON result without prompts'}),
    'no-interactive': Flags.boolean({description: 'Resolve input without prompts'}),
    preset: Flags.string({description: 'Surface preset (default: web)', options: presetNames}),
    with: Flags.string({description: 'Apply an automated catalog recipe (repeat for each recipe)', multiple: true}),
  }

  async run() {
    const workflow = new Workflow('init')
    await workflow.report(this.argv.includes('--json'), usage, async () => {
      const {args, flags} = await this.parse(Init)
      const canPrompt = !isUnattended() && !flags.json && !flags['no-interactive']
      if (!canPrompt && flags.interactive) {
        throw new Issue('--interactive requires a usable terminal outside CI and conflicts with --no-interactive and --json.')
      }

      await Promise.all((flags.with ?? []).map(async (recipe) => resolveRecipe(recipe)))
      const catalog = catalogRecipes((await catalogDocument()).text)
      const product = args.product ?? (canPrompt ? await promptProduct() : undefined)
      if (!product) throw new Issue('Supply a product name in non-interactive mode.')
      const invalid = productError(product)
      if (invalid) throw new Issue(invalid)
      const dir = flags.dir ?? (canPrompt ? await promptDestination(product) : product)
      const preset = flags.preset as Preset | undefined ?? (canPrompt ? await promptPreset() : 'web')
      const recipes = flags.with ?? (canPrompt ? await promptRecipes(catalog.recipes) : [])
      workflow.stage = 'destination'
      const settings: Settings = {
        destination: await resolveDestination(dir),
        preset,
        product,
        recipes: [...new Set(recipes)],
      }
      workflow.destination = settings.destination
      workflow.settings = settings
      if (flags['dry-run']) {
        workflow.stage = 'plan'
        return {dryRun: true as const, plan: plan(settings), skills: skills.map(({name}) => name)}
      }

      if (canPrompt) {
        prompts.note(plan(settings), 'Create product')
        if (!answered(await prompts.confirm({initialValue: true, message: 'Create this project?'}))) {
          throw new Issue('Cancelled.', {}, 130)
        }
      }

      await workflow.prerequisites(path.dirname(settings.destination), true)
      if (canPrompt) prompts.log.info('Installing the workspace and both project skills…')
      await materialize(workflow, settings)
      workflow.stage = 'complete'
      return {created: settings.destination, dryRun: false as const, skills: skills.map(({name}) => name)}
    }, (result) => result.dryRun
      ? result.plan
      : `Created ${result.created}\nInitialized Git with an initial commit. Run pnpm dev from the project root. See README.md for the API and native targets.`)
  }
}
