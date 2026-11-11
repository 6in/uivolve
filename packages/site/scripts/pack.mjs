/**
 * @uivolve/site を、npx で直接実行できる 1 つの tgz にまとめる。
 *
 *   node packages/site/scripts/pack.mjs [--out <dir>]     (既定: packages/site/dist/)
 *   npx ./uivolve-site-<version>.tgz build docs              (試し方)
 *
 * core と remark-mock は npm に公開していないので、tgz の node_modules/@uivolve/ に同梱する
 * (bundleDependencies)。同梱した core が使う mermaid などの依存は site の依存として並べ、
 * npx が npm から取ってくる。直接の依存はロックファイルの版 (= 手元で試した版) に固定する。
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const root = path.resolve(siteDir, '../..')
const outArg = process.argv.find((a) => a.startsWith('--out='))?.slice(6)
const outDir = path.resolve(outArg ?? path.join(siteDir, 'dist'))
const stage = path.join(siteDir, '.pack')

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'))
const site = readJson(path.join(siteDir, 'package.json'))
const core = readJson(path.join(root, 'packages/core/package.json'))
const remark = readJson(path.join(root, 'packages/remark-mock/package.json'))
const lock = readJson(path.join(root, 'package-lock.json'))

/**
 * ロックファイルで解決された版。Node の解決順と同じく、依存を持つパッケージのフォルダの中
 * (packages/core/node_modules/x) を先に見て、なければルートに引き上げられたもの (node_modules/x) を見る
 */
function lockedVersion(name, ownerDir) {
  const v = (lock.packages[`${ownerDir}/node_modules/${name}`] ?? lock.packages[`node_modules/${name}`])?.version
  if (!v) throw new Error(`package-lock.json に ${name} がない (npm install してから実行する)`)
  return v
}

// 依存: site の依存 (@uivolve/* を除く) + core / remark-mock の依存。同じ名前で版が食い違えば止める
const deps = {}
for (const [ownerDir, list] of [
  ['packages/site', site.dependencies],
  ['packages/core', core.dependencies],
  ['packages/remark-mock', remark.dependencies],
]) {
  for (const name of Object.keys(list ?? {})) {
    if (name.startsWith('@uivolve/')) continue
    const pinned = lockedVersion(name, ownerDir)
    if (deps[name] && deps[name] !== pinned) throw new Error(`${name} の版が食い違う (${deps[name]} と ${ownerDir} の ${pinned})`)
    deps[name] = pinned
  }
}

fs.rmSync(stage, { recursive: true, force: true })
fs.mkdirSync(stage, { recursive: true })
const copy = (from, to, filter) => fs.cpSync(from, to, { recursive: true, filter })
const noJunk = (p) => !/(^|[\\/])(node_modules|\.astro|\.build|dist|\.pack)([\\/]|$)/.test(path.relative(siteDir, p))

// site 本体
for (const f of ['bin', 'site', 'astro.config.mjs', 'remark-links.mjs', 'remark-md-mocks.mjs', 'README.md', 'templates']) {
  copy(path.join(siteDir, f), path.join(stage, f), noJunk)
}
// 同梱する workspace パッケージ
const vendor = (name, dir, files) => {
  const dest = path.join(stage, 'node_modules', name)
  for (const f of files) copy(path.join(root, dir, f), path.join(dest, f))
}
vendor('@uivolve/core', 'packages/core', ['package.json', 'src'])
vendor('@uivolve/remark-mock', 'packages/remark-mock', ['package.json', 'index.mjs', 'index.d.ts'])

const pkg = {
  name: site.name,
  version: site.version,
  description: site.description,
  type: 'module',
  license: 'MIT',
  repository: { type: 'git', url: 'https://github.com/6in/uivolve.git', directory: 'packages/site' },
  bin: site.bin,
  engines: { node: '>=20.19' },
  files: ['bin', 'site', 'astro.config.mjs', 'remark-links.mjs', 'remark-md-mocks.mjs', 'README.md', 'templates'],
  dependencies: { ...deps, '@uivolve/core': core.version, '@uivolve/remark-mock': remark.version },
  bundleDependencies: ['@uivolve/core', '@uivolve/remark-mock'],
}
fs.writeFileSync(path.join(stage, 'package.json'), JSON.stringify(pkg, null, 2) + '\n')
fs.copyFileSync(path.join(root, 'LICENSE'), path.join(stage, 'LICENSE'))

fs.mkdirSync(outDir, { recursive: true })
const out = execFileSync('npm', ['pack', '--pack-destination', outDir, '--json'], { cwd: stage, encoding: 'utf8' })
const [info] = JSON.parse(out)
fs.rmSync(stage, { recursive: true, force: true })
console.log(`${path.join(outDir, info.filename)}  (${(info.size / 1024).toFixed(0)} KB、${info.entryCount} ファイル)`)
