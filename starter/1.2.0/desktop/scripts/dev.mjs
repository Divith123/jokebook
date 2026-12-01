import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'
import {networkInterfaces} from 'node:os'
import path from 'node:path'

const target = process.argv[2]
const tasks = []
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'
const shell = process.platform === 'win32'

function fail(message) {
  console.error(message)
  process.exitCode = 1
}

function lanUrls(port) {
  return Object.values(networkInterfaces())
    .flatMap((entries) => entries ?? [])
    .filter((entry) => entry.family === 'IPv4' && !entry.internal)
    .map((entry) => `http://${entry.address}:${port}`)
}

function apiTask(mobile) {
  const address = process.env.API_ADDR ?? (mobile ? '0.0.0.0:3000' : '127.0.0.1:3000')
  const port = address.match(/:(\d+)$/v)?.[1] ?? '3000'
  const urls = lanUrls(port)
  if (mobile) {
    console.log(urls.length > 0
      ? `API on the local network: ${urls.join(', ')}`
      : `API on port ${port}. Connect a device to the same network to use the LAN address.`)
  }

  return {
    task: {
      command: 'cargo',
      args: ['run', '--manifest-path', 'api/Cargo.toml', '--locked', '-p', 'product-api'],
      env: {API_ADDR: address},
      name: 'api',
    },
    urls,
  }
}

function requireSurface(directory, preset) {
  if (!existsSync(path.join(directory, 'package.json'))) {
    fail(`${directory} is not installed. Generate this product with --preset ${preset}.`)
    return false
  }

  return true
}

if (target === 'web' || target === 'desktop') {
  if (!requireSurface('apps/web', 'web')) process.exit()
  tasks.push(apiTask(false).task, {
    command: pnpm, args: ['--filter', 'web', 'dev'], name: 'web',
  })
}

if (target === 'desktop') {
  if (!requireSurface('apps/desktop', 'desktop or full')) process.exit()
  tasks.push({command: pnpm, args: ['--filter', 'desktop', 'tauri', 'dev'], name: 'desktop'})
}

if (target === 'mobile') {
  const launcher = path.join('apps', 'mobile', 'scripts', 'dev.mjs')
  if (!existsSync(launcher)) {
    fail('apps/mobile is not installed. Generate this product with --preset mobile or full.')
    process.exit()
  }

  const api = apiTask(true)
  tasks.push(api.task, {
    command: process.execPath,
    args: [launcher],
    env: {JOKEBOOK_API_URL: api.urls[0] ?? 'http://127.0.0.1:3000'},
    name: 'mobile',
    oneShot: true,
  })
}

if (tasks.length === 0) {
  fail('Use `node scripts/dev.mjs web`, `desktop` or `mobile`.')
  process.exit()
}

const children = new Map()
let stopping = false

function stop(code) {
  if (stopping) return
  stopping = true
  process.exitCode = code
  for (const child of children.keys()) child.kill('SIGTERM')
  setTimeout(() => {
    for (const child of children.keys()) child.kill('SIGKILL')
  }, 3000).unref()
}

for (const task of tasks) {
  const child = spawn(task.command, task.args, {
    cwd: process.cwd(),
    env: {...process.env, ...task.env},
    shell,
    stdio: 'inherit',
  })
  children.set(child, task.name)
  child.on('error', (error) => {
    console.error(`${task.name}: ${error.message}`)
    stop(1)
  })
  child.on('exit', (code, signal) => {
    children.delete(child)
    if (stopping) return
    if (code !== 0) {
      console.error(`${task.name} exited${signal ? ` with ${signal}` : ` with ${code}`}.`)
      stop(code ?? 1)
    } else if (!task.oneShot && children.size > 0) {
      stop(0)
    }
  })
}

process.on('SIGINT', () => stop(130))
process.on('SIGTERM', () => stop(143))
