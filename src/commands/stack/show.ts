import {Args, Command, Flags} from '@oclif/core'

import {catalogDocument, findProduct, Issue, Workflow} from '../../index.js'
import {entries, lookup} from './list.js'

export default class Show extends Command {
  static override args = {capability: Args.string({description: 'Capability slug or package name', required: true})}
  static override description = 'Show a capability, its workspace, sources and setup'
  static override flags = {json: Flags.boolean({description: 'Emit JSON'})}

  async run() {
    const workflow = new Workflow('stack show')
    await workflow.report(this.argv.includes('--json'), 'Try: jokebook stack show runtime-validation [--json]', async () => {
      const {args} = await this.parse(Show)
      workflow.stage = 'catalog'
      const product = await findProduct()
      if (product) workflow.starterRevision = product.marker.starter
      const {digest, file, text} = await catalogDocument(product)
      const capability = lookup(entries(text, file), args.capability)
      if (!capability) throw new Issue(`Unknown capability "${args.capability}". Run jokebook stack list.`)
      return {capability, stackSha256: digest}
    }, (result) => {
      const row = result.capability
      return [
        row.capability,
        row.selection,
        `Versions: ${row.versions.join(', ') || 'Not pinned'}`,
        `Workspace: ${row.workspace}`,
        `Status: ${row.status}`,
        `Setup: ${row.setup}`,
        `Source: ${row.source.document}:${row.source.line}`,
        ...row.source.links,
        ...(row.recipe ? [`Recipe: jokebook add ${row.recipe}`] : []),
      ].join('\n')
    })
  }
}
