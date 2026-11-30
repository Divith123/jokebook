import {mkdir} from 'node:fs/promises'
import path from 'node:path'
import {extract} from 'tar'

import {Issue, packageFile, type Preset, readJson} from './index.js'

export type StarterIndex = {
  catalog: string
  catalogSha256: string
  current: string
  revisions: string[]
  surfaces: Record<string, string[]>
}

export async function starterIndex(): Promise<StarterIndex> {
  try {
    return await readJson<StarterIndex>(packageFile('../dist/starters/index.json'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Issue('The bundled starter index is missing. Reinstall Jokebook or run npm run build.')
    }

    throw error
  }
}

export function starterArchive(revision: string, surface: string) {
  return packageFile(`../dist/starters/${revision}/${surface}.tgz`)
}

export async function extractStarter(revision: string, preset: Preset, destination: string) {
  const index = await starterIndex()
  if (!index.revisions.includes(revision)) {
    throw new Issue(`Starter ${revision} is not bundled with this CLI. Available revisions: ${index.revisions.join(', ')}.`)
  }

  const base = preset === 'desktop' || preset === 'full' ? 'desktop' : 'web'
  await mkdir(destination, {recursive: true})
  const surfaces = index.surfaces[revision] ?? []
  if (!surfaces.includes(base)) throw new Issue(`Starter ${revision} does not contain the ${base} archive.`)
  await extract({cwd: destination, file: starterArchive(revision, base), strict: true})
  if (preset === 'mobile' || preset === 'full') {
    if (!surfaces.includes('mobile')) throw new Issue(`Starter ${revision} does not contain the mobile overlay.`)
    const apps = path.join(destination, 'apps')
    await mkdir(apps, {recursive: true})
    await extract({cwd: apps, file: starterArchive(revision, 'mobile'), strict: true})
  }

  return {base, surfaces}
}
