import {Command, Flags} from '@oclif/core'

import {catalogDocument, findProduct, Issue, slug, Workflow} from '../../index.js'

const workspaces: Record<string, string> = {
  'Data, synchronization, search, analytics and AI': 'services and infrastructure, with client integration as specified',
  'Desktop packages and operating-system integration': 'apps/desktop',
  'Mobile packages and operating-system integration': 'apps/mobile',
  'Monorepo, delivery and operations': 'Workspace root, tooling and infrastructure',
  'Rust API and worker packages': 'services/api and Cargo workspace',
  'Smaller packages that matter in specialized products': 'Depends on capability. See setup.',
  'The decision': 'Root architecture and platform foundations',
  'Web package catalog': 'apps/web',
}

function references(value: string) {
  return value.matchAll(/\[\d+\]\(<(https?:\/\/[^>]+)>\)/gv).map((match) => match[1]).toArray()
}

function withoutReferences(value: string) {
  return value.replaceAll(/\s*\[\d+\]\(<[^>]+>\)/gv, '').trim()
}

export function entries(markdown: string) {
  let section = ''
  let isReadingTable = false
  const result = []
  for (const [index, line] of markdown.split('\n').entries()) {
    if (line.startsWith('## ')) section = line.slice(3).trim()
    if (!line.startsWith('|')) {
      isReadingTable = false
      continue
    }

    if (line.startsWith('| Capability |') || (section === 'The decision' && line.startsWith('| Surface |'))) {
      isReadingTable = true
      continue
    }

    if (!isReadingTable || line.startsWith('|---')) continue
    const [, label, selected, notes] = line.split('|').map((cell) => cell.trim())
    const id = slug(label)
    if (!id || !selected || !notes) throw new Issue(`Invalid catalog row on line ${index + 1}.`)
    result.push({
      capability: label,
      id,
      recipe: id === 'runtime-validation' ? id : null,
      section,
      selection: withoutReferences(selected),
      setup: withoutReferences(notes),
      source: {document: 'STACK.md', line: index + 1, links: references(line)},
      status: id === 'runtime-validation' ? 'Automated recipe verified for starter 1.0.0' : 'Catalog recommendation; verify before adopting',
      versions: new Set(selected.matchAll(/(?:@|\*\*)(\d+(?:\.\d+)*(?:[.\-][\w.]+)?)/gv).map((match) => match[1])).values().toArray(),
      workspace: workspaces[section] ?? 'See catalog setup',
    })
  }

  if (result.length === 0) throw new Issue('No capability rows were found in STACK.md.')
  return result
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
  static override description = 'List package and platform capabilities from STACK.md'
  static override flags = {json: Flags.boolean({description: 'Emit JSON'})}

  async run() {
    const workflow = new Workflow('stack list')
    await workflow.report(this.argv.includes('--json'), 'Try: jokebook stack list [--json]', async () => {
      await this.parse(List)
      workflow.stage = 'catalog'
      const product = await findProduct()
      if (product) workflow.starterRevision = product.marker.starter
      const {digest, text} = await catalogDocument(product)
      return {capabilities: entries(text), stackSha256: digest}
    }, (result) => result.capabilities.map(({capability, id}) => `${id}  ${capability}`).join('\n'))
  }
}
