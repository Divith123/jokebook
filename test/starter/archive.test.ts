import assert from 'node:assert/strict'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'
import {t} from 'tar'

async function entries(archive: string): Promise<string[]> {
  const paths: string[] = []
  await t({
    file: fileURLToPath(new URL(`../../dist/${archive}`, import.meta.url)),
    onReadEntry(entry) {
      paths.push(entry.path.replace(/^\.\//v, ''))
    },
  })
  return paths
}

await test('starter archives contain the documented overlay roots without generated output', async () => {
  const [mobile, desktop] = await Promise.all([
    entries('starter-1.0.0-mobile.tgz'),
    entries('starter-1.0.0-desktop.tgz'),
  ])

  for (const required of [
    'mobile/core/Package.swift',
    'mobile/core/Package.resolved',
    'mobile/android/settings.gradle.kts',
    'mobile/android/swift-bridge/build.gradle.kts',
    'mobile/ios/project.yml',
  ]) {
    assert.ok(mobile.includes(required), `mobile archive is missing ${required}`)
  }

  assert.equal(mobile.some((entry) => entry.startsWith('apps/')), false)
  assert.ok(desktop.includes('apps/desktop/src-tauri/tauri.conf.json'))
  for (const archive of [mobile, desktop]) {
    assert.equal(archive.some((entry) => /(?:^|\/)(?:\.build|\.gradle|\.swiftpm|build|DerivedData)(?:\/|$)/v.test(entry)), false)
    assert.equal(archive.some((entry) => entry.includes('.xcodeproj')), false)
  }
})
