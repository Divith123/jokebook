import {Command, Flags} from '@oclif/core'
import path from 'node:path'

import {catalogDocument, catalogPath, findProduct, Issue, slug, Workflow} from '../../index.js'

export type CatalogRecipe = {
  aliases: string[]
  capability: string
  id: string
  implementation: string
  package: string
  summary: string
  workspace: string
}

type CatalogSection = {header: string; heading: string; workspace: string}
export type CatalogMetadata = {recipes: CatalogRecipe[]; sections: CatalogSection[]}

export type CatalogRow = {
  capability: string
  id: string
  recipe: string | undefined
  section: string
  selection: string
  setup: string
  source: {document: string; line: number; links: string[]}
  status: string
  versions: string[]
  workspace: string
}

// Catalog 1.0.0 shipped before the machine-readable block. It is frozen, so its
// section ownership can only live here; every newer catalog must declare it.
const legacySections: CatalogSection[] = [
  {header: 'Capability', heading: 'Data, synchronization, search, analytics and AI', workspace: 'services and infrastructure, with client integration as specified'},
  {header: 'Capability', heading: 'Desktop packages and operating-system integration', workspace: 'apps/desktop'},
  {header: 'Capability', heading: 'Mobile packages and operating-system integration', workspace: 'apps/mobile'},
  {header: 'Capability', heading: 'Monorepo, delivery and operations', workspace: 'Workspace root, tooling and infrastructure'},
  {header: 'Capability', heading: 'Rust API and worker packages', workspace: 'api and Cargo workspace'},
  {header: 'Capability', heading: 'Smaller packages that matter in specialized products', workspace: 'Depends on capability. See setup.'},
  {header: 'Surface', heading: 'The decision', workspace: 'Root architecture and platform foundations'},
  {header: 'Capability', heading: 'Web package catalog', workspace: 'apps/web'},
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function requiredString(value: unknown, field: string) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Issue(`The catalog metadata field "${field}" must be a non-empty string.`)
  }

  return value.trim()
}

function workspacePath(value: unknown, field: string) {
  const workspace = requiredString(value, field)
  const normalized = path.posix.normalize(workspace)
  if (normalized !== workspace || normalized === '.' || normalized === '..' ||
      normalized.startsWith('../') || workspace.includes('\\') || path.posix.isAbsolute(workspace)) {
    throw new Issue(`The catalog metadata field "${field}" must be a relative workspace path.`)
  }

  return workspace
}

function metadataValue(markdown: string) {
  const match = /<!--\s*jokebook-catalog\s*\r?\n([\s\S]*?)\r?\n-->/v.exec(markdown)
  if (!match) return undefined
  try {
    return JSON.parse(match[1]) as unknown
  } catch (error) {
    throw new Issue(`The catalog metadata block is not valid JSON: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export function catalogMetadata(markdown: string): CatalogMetadata | undefined {
  const value = metadataValue(markdown)
  if (value === undefined) return undefined
  if (!isRecord(value) || !Array.isArray(value.sections) || !Array.isArray(value.recipes)) {
    throw new Issue('The catalog metadata block must contain sections and recipes arrays.')
  }

  const headings = new Set<string>()
  const sections = value.sections.map((entry, index) => {
    if (!isRecord(entry)) throw new Issue(`Catalog section ${index + 1} must be an object.`)
    const section = {
      header: requiredString(entry.header, `sections[${index}].header`),
      heading: requiredString(entry.heading, `sections[${index}].heading`),
      workspace: requiredString(entry.workspace, `sections[${index}].workspace`),
    }
    if (headings.has(section.heading)) throw new Issue(`Catalog section "${section.heading}" is declared twice.`)
    headings.add(section.heading)
    return section
  })

  const names = new Set<string>()
  const recipes = value.recipes.map((entry, index) => {
    if (!isRecord(entry)) throw new Issue(`Catalog recipe ${index + 1} must be an object.`)
    const id = requiredString(entry.id, `recipes[${index}].id`)
    if (slug(id) !== id) throw new Issue(`Catalog recipe id "${id}" must be a slug.`)
    const aliases = Array.isArray(entry.aliases) ? entry.aliases.map((alias, aliasIndex) => {
      const aliasValue = requiredString(alias, `recipes[${index}].aliases[${aliasIndex}]`)
      if (slug(aliasValue) !== aliasValue) throw new Issue(`Catalog recipe alias "${aliasValue}" must be a slug.`)
      return aliasValue
    }) : []
    for (const name of [id, ...aliases]) {
      if (names.has(name)) throw new Issue(`Catalog recipe name "${name}" is declared twice.`)
      names.add(name)
    }

    const capability = requiredString(entry.capability, `recipes[${index}].capability`)
    if (slug(capability) !== capability) throw new Issue(`Catalog recipe capability "${capability}" must be a slug.`)
    return {
      aliases,
      capability,
      id,
      implementation: requiredString(entry.implementation, `recipes[${index}].implementation`),
      package: requiredString(entry.package, `recipes[${index}].package`),
      summary: requiredString(entry.summary, `recipes[${index}].summary`),
      workspace: workspacePath(entry.workspace, `recipes[${index}].workspace`),
    }
  })

  return {recipes, sections}
}

function cells(line: string) {
  return line.trim().replace(/^\|/v, '').replace(/\|$/v, '').split(/(?<!\\)\|/v)
    .map((cell) => cell.trim().replaceAll(String.raw`\|`, '|'))
}

function references(value: string) {
  return value.matchAll(/\[\d+\]\(<(https?:\/\/[^>]+)>\)/gv).map((match) => match[1]).toArray()
}

function withoutReferences(value: string) {
  return value.replaceAll(/\s*\[\d+\]\(<[^>]+>\)/gv, '').trim()
}

function versionList(selection: string) {
  return new Set(selection.matchAll(/(?:@|\*\*)(\d+(?:\.\d+)*(?:[.\-][\w.]+)?)/gv)
    .map((match) => match[1])).values().toArray()
}

function escapePattern(value: string) {
  const special = new Set(String.raw`\^$.*+?()[]{}|`)
  return [...value].map((character) => special.has(character) ? `\\${character}` : character).join('')
}

function packagePin(selection: string, packageName: string) {
  const pattern = new RegExp('`' + escapePattern(packageName) +
    '@(\\d+(?:\\.\\d+)+(?:[\\-+][\\w.]+)?)`', 'v')
  const match = pattern.exec(selection)
  if (!match) throw new Issue(`The catalog does not pin ${packageName} for its automated recipe.`)
  return match[1]
}

export function compileCatalog(markdown: string, document = catalogPath) {
  const metadata = catalogMetadata(markdown)
  const sections = metadata?.sections ?? legacySections
  const byHeading = new Map(sections.map((section) => [section.heading, section]))
  const recipeByCapability = new Map<string, CatalogRecipe>()
  for (const recipe of metadata?.recipes ?? []) {
    if (recipeByCapability.has(recipe.capability)) {
      throw new Issue(`Catalog capability "${recipe.capability}" has more than one automated recipe.`)
    }

    recipeByCapability.set(recipe.capability, recipe)
  }

  const headings = new Set<string>()
  for (const line of markdown.split(/\r?\n/v)) {
    if (line.startsWith('## ')) headings.add(line.slice(3).trim())
  }

  for (const section of sections) {
    if (!headings.has(section.heading)) throw new Issue(`The catalog is missing the declared section "${section.heading}".`)
  }

  const declaredHeaders = new Set(sections.map(({header}) => header))
  const seenSections = new Set<string>()
  const rows: CatalogRow[] = []
  let section = ''
  let isReadingTable = false
  let isDeclaredTable = false
  for (const [index, line] of markdown.split(/\r?\n/v).entries()) {
    if (line.startsWith('## ')) {
      section = line.slice(3).trim()
      isReadingTable = false
      continue
    }

    if (!line.startsWith('|')) {
      isReadingTable = false
      continue
    }

    if (!isReadingTable) {
      isReadingTable = true
      const header = cells(line)[0]
      isDeclaredTable = byHeading.get(section)?.header === header
      if (!isDeclaredTable && declaredHeaders.has(header)) {
        throw new Issue(`Catalog table "${header}" on line ${index + 1} is not declared by section "${section || '(none)'}".`)
      }

      continue
    }

    if (!isDeclaredTable || line.startsWith('|---')) continue
    const [label, selected, notes] = cells(line)
    const id = slug(label)
    if (!id || !selected || !notes) throw new Issue(`Invalid catalog row on line ${index + 1}.`)
    if (rows.some((row) => row.id === id)) throw new Issue(`Catalog capability "${id}" is declared twice.`)
    const recipe = recipeByCapability.get(id)
    rows.push({
      capability: label,
      id,
      recipe: recipe?.id,
      section,
      selection: withoutReferences(selected),
      setup: withoutReferences(notes),
      source: {document, line: index + 1, links: references(line)},
      status: recipe ? `Automated recipe: ${recipe.id}` : 'Catalog recommendation; verify before adopting',
      versions: versionList(selected),
      workspace: byHeading.get(section)?.workspace ?? 'See catalog setup',
    })
    seenSections.add(section)
  }

  for (const declaredSection of sections) {
    if (!seenSections.has(declaredSection.heading)) {
      throw new Issue(`The catalog section "${declaredSection.heading}" has no "${declaredSection.header}" table.`)
    }
  }

  if (rows.length === 0) throw new Issue('No capability rows were found in the catalog.')
  for (const recipe of metadata?.recipes ?? []) {
    const row = rows.find(({id}) => id === recipe.capability)
    if (!row) throw new Issue(`Catalog recipe ${recipe.id} points at unknown capability "${recipe.capability}".`)
    packagePin(row.selection, recipe.package)
  }

  return {metadata, rows}
}

export function entries(markdown: string, document?: string) {
  return compileCatalog(markdown, document).rows
}

export function recipeVersion(rows: CatalogRow[], recipe: CatalogRecipe) {
  const row = rows.find(({id}) => id === recipe.capability)
  if (!row) throw new Issue(`Catalog recipe ${recipe.id} points at unknown capability "${recipe.capability}".`)
  return packagePin(row.selection, recipe.package)
}

export function lookup(catalog: ReturnType<typeof entries>, capability: string) {
  const id = slug(capability)
  const exact = catalog.find((row) => row.id === id)
  if (exact) return exact
  const packages = catalog.filter(({selection}) => selection.matchAll(/`([^`]+)`/gv).some((match) =>
    match[1].toLowerCase().replace(/@\d.*$/v, '') === capability.toLowerCase()))
  if (packages.length > 1) {
    throw new Issue('Package matches multiple capabilities. Use a capability slug.',
      {matches: packages.map((row) => row.id)})
  }

  return packages[0]
}

export default class List extends Command {
  static override description = 'List package and platform capabilities from the catalog'
  static override flags = {json: Flags.boolean({description: 'Emit JSON'})}

  async run() {
    const workflow = new Workflow('stack list')
    await workflow.report(this.argv.includes('--json'), 'Try: jokebook stack list [--json]', async () => {
      await this.parse(List)
      workflow.stage = 'catalog'
      const product = await findProduct()
      if (product) workflow.starterRevision = product.marker.starter
      const {digest, file, text} = await catalogDocument(product)
      return {capabilities: entries(text, file), stackSha256: digest}
    }, (result) => result.capabilities.map(({capability, id}) => `${id}  ${capability}`).join('\n'))
  }
}
