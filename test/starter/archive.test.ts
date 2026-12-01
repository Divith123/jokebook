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

    if (revision === release.revision) {
      for (const required of [
        'mobile/android/app/src/debug/AndroidManifest.xml',
        'mobile/scripts/dev.mjs',
      ]) {
        assert.ok(mobile.includes(required), `${revision} mobile archive is missing ${required}`)
      }
    }

    assert.equal(mobile.some((entry) => entry.startsWith('apps/')), false)
    assert.ok(desktop.includes('apps/desktop/src-tauri/tauri.conf.json'))
    assert.ok(web.includes('package.json'))
    if (revision === release.revision) {
      for (const archive of [web, desktop]) {
        for (const required of [
          'api/Cargo.toml',
          'api/Cargo.lock',
          'api/crates/core/Cargo.toml',
          'api/crates/core/src/lib.rs',
          'api/crates/server/Cargo.toml',
          'api/crates/server/src/main.rs',
          'packages/ui/package.json',
          'packages/ui/src/StarterPanel.svelte',
          'packages/ui/src/index.ts',
          'packages/ui/vite.config.ts',
          'scripts/dev.mjs',
          'devops/local/backend/compose.yaml',
        ]) {
          assert.ok(archive.includes(required), `${revision} archive is missing ${required}`)
        }

        for (const removed of ['Cargo.toml', 'Cargo.lock', 'compose.yaml', 'src/lib.rs', 'services/api/Cargo.toml']) {
          assert.equal(archive.includes(removed), false, `${revision} archive still contains ${removed}`)
        }
      }
    }

    for (const archive of [mobile, desktop, web]) {
      assert.equal(archive.some((entry) => /(?:^|\/)(?:\.build|\.gradle|\.swiftpm|build|DerivedData|node_modules|target)(?:\/|$)/v.test(entry)), false)
      assert.equal(archive.some((entry) => entry.includes('.xcodeproj')), false)
      assert.equal(archive.includes('STACK.md'), false)
      assert.equal(archive.some((entry) => entry.startsWith('.git/') || entry === '.git'), false)
      assert.equal(archive.some((entry) => entry.startsWith('.jokebook/')), false)
    }
  }
})
