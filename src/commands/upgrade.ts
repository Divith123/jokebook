import {Command, Flags} from '@oclif/core'

import {catalogDocument, findProduct, Issue, release, Workflow} from '../index.js'
import {applyUpgrade, planUpgrade, publicPlan, type UpgradeResult} from '../upgrade.js'

const usage = 'Try: jokebook upgrade [--check | --apply] [--json] (from a Jokebook product)'
type UpgradeOutcome = UpgradeResult & {applied: boolean; report?: string}

export default class Upgrade extends Command {
  static override description = 'Merge a newer bundled starter into an existing product without discarding local edits'
  static override flags = {
    apply: Flags.boolean({default: false, description: 'Write the reviewed upgrade plan'}),
    check: Flags.boolean({default: false, description: 'Inspect the upgrade plan without writing anything'}),
    json: Flags.boolean({description: 'Emit a single JSON result'}),
  }

  async run() {
    const workflow = new Workflow('upgrade')
    await workflow.report(this.argv.includes('--json'), usage, async () => {
      const {flags} = await this.parse(Upgrade)
      if (flags.apply && flags.check) throw new Issue('Use either --check or --apply, not both.')
      if (process.versions.node !== release.node) {
        throw new Issue(`Use Node.js ${release.node}. Found ${process.versions.node}.`)
      }

      const product = await findProduct()
      if (!product) throw new Issue('Run this command inside a product created by Jokebook.')
      workflow.destination = product.cwd
      workflow.starterRevision = product.marker.starter
      workflow.stage = 'catalog'
      const {digest, file} = await catalogDocument(product)
      workflow.stage = 'upgrade'
      const plan = await planUpgrade(product, digest, file)
      if (flags.apply && plan.status !== 'up-to-date') {
        const report = await applyUpgrade(product, plan)
        workflow.stage = 'complete'
        const outcome: UpgradeOutcome = {...publicPlan(plan), applied: true, report}
        return outcome
      }

      workflow.stage = flags.apply ? 'complete' : 'plan'
      const outcome: UpgradeOutcome = {...publicPlan(plan), applied: false}
      return outcome
    }, (result) => {
      if (result.status === 'up-to-date') {
        return `Starter ${result.to} and catalog ${result.catalog} are up to date.`
      }

      const changes = result.actions.length
      const conflicts = result.conflicts.length
      if (result.status === 'blocked') {
        return `Plan ${result.from} -> ${result.to}: ${changes} files change, ${conflicts} conflicts. ` +
          'Resolve the conflicts before running jokebook upgrade --apply. No files were changed.'
      }

      if (result.applied) {
        return `Upgraded ${result.from} -> ${result.to}. ${changes} files changed, ${conflicts} need review. Report: ${result.report}`
      }

      return `Plan ${result.from} -> ${result.to}: ${changes} files change, ${conflicts} need review. Run jokebook upgrade --apply to write it.`
    })
  }
}
