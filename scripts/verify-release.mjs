import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, lstatSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, join, relative, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

function copyProject(dir) {
  const root = join(import.meta.dirname, '..')
  for (const name of ['app', 'test', 'package.json', 'package-lock.json', 'tsconfig.json', 'vite.config.js']) {
    cpSync(join(root, name), join(dir, name), {
      recursive: true,
      filter(path) {
        const stat = lstatSync(path)
        assert(!stat.isSymbolicLink(), `不复制符号链接：${path}`)
        if (basename(path).startsWith('.') || basename(path) === 'node_modules') return false
        if (stat.isDirectory()) return name === 'app' || name === 'test'
        if (!stat.isFile()) return false
        if (name === 'app') return /\.(?:tsx?|css|html|svg)$/.test(path)
        if (name === 'test') return path.endsWith('.mjs')
        return true
      },
    })
  }
}

function run(cwd, executable, args, shell = false) {
  const result = spawnSync(executable, args, { cwd, shell, stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(`子进程失败：${result.signal ?? `退出码 ${result.status}`}`)
}

function npm(dir, command) {
  console.log(`\n> npm ${command}`)
  // Keep npm rooted in the temporary project, including when launched via npm run.
  const args = ['--prefix', '.', ...command.split(' ')]
  if (process.env.npm_execpath) run(dir, process.execPath, [process.env.npm_execpath, ...args])
  else if (process.platform === 'win32') run(dir, `npm.cmd ${args.join(' ')}`, [], true)
  else run(dir, 'npm', args)
}

function inspectDist() {
  const dist = join(process.cwd(), 'dist')
  assert(lstatSync(dist).isDirectory(), '缺少独立的 dist/ 目录')
  const files = new Map()
  for (const entry of readdirSync(dist, { recursive: true, withFileTypes: true })) {
    const path = join(entry.parentPath, entry.name)
    const name = relative(dist, path).split(sep).join('/')
    if (entry.isDirectory() && name === 'assets') continue
    assert(entry.isFile() && /^(?:(?:index|prototype)\.html|assets\/[\w-]+\.(?:css|js|svg))$/.test(name),
      `非预期交付文件：dist/${name}`)
    const bytes = readFileSync(path)
    assert(bytes.length > 0, `空文件：dist/${name}`)
    const forbidden = /reference-local|file:\/\/\/|data:(?:video|audio)\/|\.(?:mp4|m4v|mov|mkv|webm|m4a|mp3|srt|vtt|lrc)\b|sourceMappingURL\s*=/i
    assert(!forbidden.test(bytes.toString('utf8')), `发现本地素材或 source map 标记：dist/${name}`)
    files.set(`/${name}`, bytes)
  }
  assert(files.has('/index.html'), '缺少 dist/index.html')
  assert(files.has('/prototype.html'), '缺少实物课入口')
  console.log(`dist/ 检查通过：${[...files.keys()].join('、')}`)
  return files
}

async function checkPreview(files) {
  const require = createRequire(join(process.cwd(), 'package.json'))
  const { preview } = await import(pathToFileURL(require.resolve('vite')).href)
  const { JSDOM } = require('jsdom')
  const host = '127.0.0.1'
  const server = await preview({ preview: { host, port: 0, strictPort: true, open: false } })
  try {
    const origin = `http://${host}:${server.httpServer.address().port}`
    for (const page of ['/index.html','/prototype.html']) {
      const html = JSDOM.fragment(files.get(page).toString('utf8'))
      assert(html.querySelector('script[type="module"][src]') && html.querySelector('link[rel="stylesheet"][href]'),
        page+' 缺少脚本或样式入口')
      for (const el of html.querySelectorAll('[src], link[href]')) {
        const ref = el.getAttribute('src') ?? el.getAttribute('href')
        if (ref.startsWith('data:image/svg+xml')) continue
        const url = new URL(ref, origin)
        assert(url.origin === origin && files.has(url.pathname), `${page} 资源不在 dist/：${ref}`)
      }
    }
    for (const [name, bytes] of files) {
      const path = name === '/index.html' ? '/' : name
      const response = await fetch(origin + path, { redirect: 'error', signal: AbortSignal.timeout(10000) })
      assert.equal(response.status, 200, `${path} 返回 HTTP ${response.status}`)
      // Vite's SPA fallback can return a 200 HTML page for a missing asset.
      assert(bytes.equals(Buffer.from(await response.arrayBuffer())), `预览内容与 dist 不符：${path}`)
      console.log(`HTTP 200 ${path}`)
    }
  } finally {
    await server.close()
  }
}

function verifyRelease() {
  const dir = mkdtempSync(join(tmpdir(), 'roux-release-'))
  try {
    console.log(`创建独立验证项目：${dir}`)
    copyProject(dir)
    npm(dir, 'ci --prefer-offline --no-audit --no-fund')
    npm(dir, 'test')
    npm(dir, 'run build')
    console.log('\n> 检查 dist/ 和本机 Vite 预览')
    // Exit the preview process before cleanup so Windows releases native module locks.
    run(dir, process.execPath, [import.meta.filename, '--check-dist'])
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
    console.log('已清理本次临时项目。')
  }
  console.log('本地交付验证通过：安装、测试、构建、产物检查和 HTTP 预览均成功。未发布。')
}

if (process.argv[2] === '--check-dist') await checkPreview(inspectDist())
else verifyRelease()
