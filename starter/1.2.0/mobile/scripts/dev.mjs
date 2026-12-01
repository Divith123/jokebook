import {spawnSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const platform = process.env.MOBILE_PLATFORM ?? (process.platform === 'darwin' ? 'ios' : 'android')

function run(command, args, cwd) {
  const result = spawnSync(command, args, {cwd, env: process.env, stdio: 'inherit'})
  if (result.error) {
    console.error(`${command}: ${result.error.message}`)
    process.exit(1)
  }

  if (result.status !== 0) process.exit(result.status ?? 1)
}

function output(command, args, cwd) {
  const result = spawnSync(command, args, {cwd, encoding: 'utf8'})
  if (result.error) {
    console.error(`${command}: ${result.error.message}`)
    process.exit(1)
  }

  if (result.status !== 0) {
    console.error(result.stderr || result.stdout)
    process.exit(result.status ?? 1)
  }

  return result.stdout
}

function ios() {
  const directory = path.join(root, 'ios')
  run('xcodegen', ['generate'], directory)
  const listing = JSON.parse(output('xcrun', ['simctl', 'list', 'devices', 'available', '--json'], directory))
  const devices = Object.values(listing.devices).flat()
    .filter((device) => device.isAvailable && device.name.startsWith('iPhone'))
  const requested = process.env.IOS_SIMULATOR
  const device = requested
    ? devices.find((candidate) => candidate.name === requested || candidate.udid === requested)
    : devices.find((candidate) => candidate.state === 'Booted') ?? devices[0]
  if (!device) {
    console.error(requested
      ? `No available iOS simulator matches ${requested}.`
      : 'No available iPhone simulator. Install an iOS Simulator runtime in Xcode.')
    process.exit(1)
  }

  if (device.state !== 'Booted') run('xcrun', ['simctl', 'boot', device.udid], directory)
  run('xcodebuild', [
    '-project', 'JokebookMobile.xcodeproj',
    '-scheme', 'JokebookMobile',
    '-configuration', 'Debug',
    '-destination', `id=${device.udid}`,
    '-derivedDataPath', '.build/DerivedData',
    '-skipPackagePluginValidation',
    '-skipMacroValidation',
    'build',
  ], directory)
  const application = path.join(directory, '.build', 'DerivedData', 'Build', 'Products', 'Debug-iphonesimulator', 'JokebookMobile.app')
  run('xcrun', ['simctl', 'install', device.udid, application], directory)
  run('xcrun', ['simctl', 'launch', device.udid, 'dev.jokebook.mobile'], directory)
  console.log(`Running JokebookMobile on ${device.name}.`)
}

function android() {
  const directory = path.join(root, 'android')
  const adb = process.env.ADB ?? 'adb'
  const devices = output(adb, ['devices'], directory)
    .split('\n')
    .filter((line) => /\tdevice$/v.test(line))
  if (devices.length === 0) {
    console.error('Connect an Android device or start an emulator, then retry.')
    process.exit(1)
  }

  const wrapper = process.platform === 'win32' ? 'gradlew.bat' : './gradlew'
  if (!existsSync(path.join(directory, wrapper))) {
    console.error(`Missing ${path.join(directory, wrapper)}.`)
    process.exit(1)
  }

  run(wrapper, [':app:installDebug'], directory)
  run(adb, ['shell', 'am', 'start', '-n', 'dev.jokebook.mobile/.MainActivity'], directory)
  console.log(`Running JokebookMobile on ${devices[0].split('\t')[0]}.`)
}

if (platform === 'ios') {
  ios()
} else if (platform === 'android') {
  android()
} else {
  console.error('MOBILE_PLATFORM must be ios or android.')
  process.exit(1)
}

if (process.env.JOKEBOOK_API_URL) console.log(`API base URL for device networking: ${process.env.JOKEBOOK_API_URL}`)
