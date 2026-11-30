import {Args, Command, Flags} from '@oclif/core'
import {lstat, mkdir, readFile, rmdir, writeFile} from 'node:fs/promises'
import path from 'node:path'

import {catalogDocument, findProduct, Issue, readJson, release, slug, Workflow} from '../index.js'
import {entries, lookup} from './stack/list.js'

export const recipeName = 'runtime-validation'
export const recipePackage = 'valibot'
const recipeVersion = '1.5.0'
const usage = 'Try: jokebook add runtime-validation --no-interactive (from a Jokebook product)'
type Manifest = Record<string, Record<string, string> | undefined>

export async function resolveRecipe(name: string, product?: Awaited<ReturnType<typeof findProduct>>) {
  if ([recipeName, recipePackage].includes(slug(name))) return recipeName
  const {text} = await catalogDocument(product)
  const capability = lookup(entries(text), name)
  if (capability) {
    throw new Issue('This capability requires manual integration. Follow the catalog setup instructions.', {capability})
  }

  throw new Issue(`Unknown recipe "${name}". Run jokebook stack list to find a capability.`)
}

async function inspect(cwd: string) {
  const workspace = path.join(cwd, 'apps/web')
  const manifest = path.join(workspace, 'package.json')
  const lockfile = path.join(cwd, 'pnpm-lock.yaml')
  const root = path.join(cwd, 'package.json')
  const expected = [root, manifest, lockfile, path.join(cwd, 'pnpm-workspace.yaml')]
  await Promise.all(expected.map(async (file) => {
    if (!(await lstat(file)).isFile()) throw new Issue(`Expected a regular project file at ${file}.`)
  }))

  const {packageManager} = await readJson<{packageManager: string}>(root)
  if (packageManager !== `pnpm@${release.pnpm}`) throw new Issue('Restore the starter pnpm pin before applying recipes.')
  const contents = await readFile(manifest, 'utf8')
  const data = JSON.parse(contents) as Manifest
  const declarations = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']
    .filter((group) => data[group]?.[recipePackage] !== undefined)
  const isApplied = declarations.length === 1 && declarations[0] === 'dependencies' &&
    data.dependencies?.[recipePackage] === recipeVersion
  if (!isApplied && declarations.length > 0) {
    throw new Issue(`apps/web already declares ${recipePackage} in a conflicting form. Review that declaration before applying this recipe.`)
  }

  return {contents, isApplied, lockfile, manifest}
}

export async function applyRecipe(workflow: Workflow, cwd: string, recipe: string, isDryRun: boolean) {
  workflow.stage = 'recipe-inspection'
  if (recipe !== recipeName) throw new Issue(`Unknown verified recipe "${recipe}".`)
  const current = await inspect(cwd)
  const spec = `${recipePackage}@${recipeVersion}`
  const result = {
    alreadyApplied: current.isApplied,
    changed: !current.isApplied && !isDryRun,
    dryRun: isDryRun,
    package: spec,
    recipe,
    workspace: 'apps/web',
  }
  if (isDryRun) return result

  const lock = path.join(cwd, '.jokebook-recipe-lock')
  try {
    await mkdir(lock)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
      throw new Issue('Another Jokebook recipe is running. If it exited unexpectedly, remove the empty .jokebook-recipe-lock directory and retry.')
    }

    throw error
  }

  try {
    const {contents, isApplied, lockfile, manifest} = await inspect(cwd)
    const previousLock = await readFile(lockfile)
    workflow.stage = 'recipe-installation'
    try {
      if (!isApplied) {
        await workflow.command('pnpm', ['--filter', './apps/web', 'add', '--save-exact', '--lockfile-only', spec], {
          cwd,
          deliverable: `resolve ${spec} for apps/web`,
        })
      }

      await workflow.command('pnpm', ['install', '--frozen-lockfile'], {cwd, deliverable: 'install recipe dependencies'})
      workflow.stage = 'recipe-verification'
      await workflow.command('pnpm', ['--filter', './apps/web', 'exec', 'node', '--input-type=module',
        '-e', "import {parse, string} from 'valibot'; if (parse(string(), 'ready') !== 'ready') process.exit(1)"], {
        cwd,
        deliverable: `verify ${spec} from apps/web`,
      })
      return {...result, alreadyApplied: isApplied, changed: !isApplied}
    } catch (error) {
      if (!isApplied) {
        await writeFile(manifest, contents)
        await writeFile(lockfile, previousLock)
        try {
          await workflow.command('pnpm', ['install', '--frozen-lockfile'], {
            cwd,
            deliverable: 'restore original dependency installation',
            signal: new AbortController().signal,
          })
        } catch (error_) {
          throw new Issue('Recipe failed and dependency recovery also failed. The pre-recipe manifest and lockfile were restored.',
            {original: error instanceof Issue ? {message: error.message, ...error.details} : String(error),
              recovery: error_ instanceof Issue ? {message: error_.message, ...error_.details} : String(error_)})
        }
      }

      throw error
    }
  } finally {
    await rmdir(lock)
  }
}

export default class Add extends Command {
  static override args = {recipe: Args.string({description: 'Recipe or catalog capability slug', required: true})}
  static override description = 'Apply a verified recipe to an existing product'
  static override flags = {
    'dry-run': Flags.boolean({description: 'Inspect and show planned changes'}),
    json: Flags.boolean({description: 'Emit a single JSON result'}),
    'no-interactive': Flags.boolean({description: 'Use unattended mode (the default)'}),
  }

  async run() {
    const workflow = new Workflow('add')
    await workflow.report(this.argv.includes('--json'), usage, async () => {
      const {args, flags} = await this.parse(Add)
      workflow.stage = 'recipe-inspection'
      const product = await findProduct()
      if (product) {
        workflow.destination = product.cwd
        workflow.starterRevision = product.marker.starter
        await catalogDocument(product)
      }

      const recipe = await resolveRecipe(args.recipe, product)
      if (!product) throw new Issue('Run this command inside a product created by Jokebook.')
      if (product.marker.starter !== release.revision) throw new Issue('Use the Jokebook version that created this starter.')
      if (!flags['dry-run']) await workflow.prerequisites(product.cwd)
      const result = await applyRecipe(workflow, product.cwd, recipe, flags['dry-run'])
      workflow.stage = flags['dry-run'] ? 'plan' : 'complete'
      return result
    }, (result) => `${result.dryRun ? 'Plan:' : 'Verified'} ${result.package} in ${result.workspace}${result.alreadyApplied ? ' (already applied)' : ''}`)
  }
}
