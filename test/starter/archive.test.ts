import assert from 'node:assert/strict'
import {test} from 'node:test'
import {t} from 'tar'

import {catalogDocument, release} from '../../dist/index.js'
import {starterArchive, starterIndex} from '../../dist/starter.js'

async function entries(archive: string): Promise<string[]> {
  const paths: string[] = []
  await t({
    file: archive,
    onReadEntry(entry) {
      paths.push(entry.path.replace(/^\.\//v, ''))
    },
  })
  return paths
}

await test('every bundled starter revision exposes the documented overlay roots without generated output', async () => {
  const index = await starterIndex()
  const catalog = await catalogDocument()
  assert.equal(index.current, release.revision)
  assert.equal(index.catalog, release.catalog)
  assert.equal(index.catalogSha256, catalog.digest)
  assert.ok(index.revisions.includes(release.revision))
  const archives = new Map(await Promise.all(index.revisions.map(async (revision) => [
    revision,
    await Promise.all([
      entries(starterArchive(revision, 'mobile')),
      entries(starterArchive(revision, 'desktop')),
      entries(starterArchive(revision, 'web')),
    ]),
  ] as const)))
  for (const revision of index.revisions) {
    const surfaces = index.surfaces[revision]
    assert.ok(surfaces.includes('web'), `${revision} is missing the web surface`)
    assert.ok(surfaces.includes('desktop'), `${revision} is missing the desktop surface`)
    assert.ok(surfaces.includes('mobile'), `${revision} is missing the mobile surface`)

    const [mobile, desktop, web] = archives.get(revision)!
    for (const required of [
      'mobile/core/Package.swift',
      'mobile/core/Package.resolved',
      'mobile/android/settings.gradle.kts',
      'mobile/android/swift-bridge/build.gradle.kts',
      'mobile/ios/project.yml',
    ]) {
      assert.ok(mobile.includes(required), `${revision} mobile archive is missing ${required}`)
    }

    assert.equal(mobile.some((entry) => entry.startsWith('apps/')), false)
    assert.ok(desktop.includes('apps/desktop/src-tauri/tauri.conf.json'))
    assert.ok(web.includes('package.json'))
    for (const archive of [mobile, desktop, web]) {
      assert.equal(archive.some((entry) => /(?:^|\/)(?:\.build|\.gradle|\.swiftpm|build|DerivedData)(?:\/|$)/v.test(entry)), false)
      assert.equal(archive.some((entry) => entry.includes('.xcodeproj')), false)
      assert.equal(archive.includes('STACK.md'), false)
      assert.equal(archive.some((entry) => entry.startsWith('.jokebook/')), false)
    }
  }
})
