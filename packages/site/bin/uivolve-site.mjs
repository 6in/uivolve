#!/usr/bin/env node
/**
 * uivolve-site — MDX 画面仕様書のフォルダを静的サイトにする。
 *
 *   uivolve-site build   <dir> [--out _site] [--base /repo/] [--title 名前]
 *   uivolve-site dev     <dir> [--port 4321] [--title 名前]
 *   uivolve-site preview <dir> [--out _site] [--base /repo/]
 *
 * <dir> 以下の .mdx / .md が 1 ファイル 1 ページになる (a/b.mdx → a/b/)。
 * ```uivolve フェンス・図・表フェンス・<uivolve src="./x.yaml" /> は @uivolve/remark-mock が描画する。
 * 中身は Astro。設定はこのパッケージの astro.config.mjs にあり、利用側には何も置かなくてよい。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const HELP = `使い方:
  uivolve-site build   <dir> [--out _site] [--base /] [--title 名前]   静的サイトを出力する
  uivolve-site dev     <dir> [--port 4321] [--title 名前]               ライブプレビュー
  uivolve-site preview <dir> [--out _site] [--base /]                   build の出力を確認する

  <dir>      仕様書 (.mdx / .md) を置いたフォルダ (既定: カレント)
  --out      出力先 (既定: ./_site)
  --base     公開する URL のパス。GitHub Pages のプロジェクトサイトなら /<リポジトリ名>/ (既定: /)
  --title    サイト名 (既定: 画面仕様書)
`

function parseArgs(argv) {
  const opts = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '-h' || a === '--help') opts.help = true
    else if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split(/=(.*)/s)
      opts[k] = v ?? argv[++i]
    } else opts._.push(a)
  }
  return opts
}

const opts = parseArgs(process.argv.slice(2))
const [command, dir = '.'] = opts._
if (opts.help || !['build', 'dev', 'preview'].includes(command)) {
  console.log(HELP)
  process.exit(opts.help ? 0 : 2)
}

// npm run 経由ではカレントがリポジトリのルートに変わるので、呼び出した場所 (INIT_CWD) を基準にする
const cwd = process.env.INIT_CWD ?? process.cwd()
const src = path.resolve(cwd, dir)
if (!fs.existsSync(src) || !fs.statSync(src).isDirectory()) {
  console.error(`フォルダが見つからない: ${src}`)
  process.exit(2)
}
const outDir = path.resolve(cwd, opts.out ?? '_site')
// 出力先はビルドのたびに作り直す (中身を消す) ので、仕様書や作業フォルダを指していたら止める
const within = (child, parent) => {
  const rel = path.relative(parent, child)
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))
}
if (command === 'build' && (within(src, outDir) || outDir === cwd || outDir === path.parse(outDir).root)) {
  console.error(`出力先 ${outDir} は仕様書のフォルダやカレントフォルダを含むので使えない (ビルドのたびに消される)`)
  process.exit(2)
}

let base = opts.base ?? '/'
if (!base.startsWith('/')) base = '/' + base
if (!base.endsWith('/')) base += '/'

process.env.UIVOLVE_SITE_SRC = src
if (opts.title) process.env.UIVOLVE_SITE_TITLE = opts.title

// Astro の一部の中間ファイル (.astro/.prerender) はカレントディレクトリ基準で作られるので、
// パスをすべて絶対にした上でパッケージのディレクトリへ移る
process.chdir(pkgRoot)
const astro = await import('astro')
// Astro は事前描画用のサーバーバンドルを outDir の中に作り、そこから依存を import する。
// 利用側の出力先には node_modules がないので、いったんこのパッケージの中に出力してからコピーする
const workDir = path.join(pkgRoot, '.build')
const inline = { root: pkgRoot, outDir: workDir, base, logLevel: opts.quiet ? 'warn' : 'info' }

if (command === 'build') {
  fs.rmSync(workDir, { recursive: true, force: true })
  await astro.build(inline)
  fs.rmSync(outDir, { recursive: true, force: true })
  fs.cpSync(workDir, outDir, { recursive: true, filter: (p) => !p.includes(`${path.sep}.prerender`) })
  fs.rmSync(workDir, { recursive: true, force: true })
  const copied = copyAssets(src, outDir)
  // GitHub Pages をブランチ配信で使う場合に _astro/ が Jekyll に消されないようにする
  fs.writeFileSync(path.join(outDir, '.nojekyll'), '')
  console.log(`\n出力: ${outDir}  (base: ${base}、DSL・画像などのファイル ${copied} 件をコピー)`)
} else if (command === 'dev') {
  await astro.dev({ ...inline, server: { port: Number(opts.port ?? 4321), host: opts.host ?? false } })
} else {
  await astro.preview({ ...inline, outDir, server: { port: Number(opts.port ?? 4321) } })
}

/**
 * 仕様書から参照される DSL (.yaml / .json5 など) や画像・PDF を、同じ相対パスで出力にコピーする。
 * ページから `[DSL](./dsl/order.yaml)` のようにリンクしたり、AI に URL で渡したりできるようにするため。
 * _ で始まるもの・ドットファイル・node_modules・出力先自身はコピーしない
 */
function copyAssets(from, to) {
  const EXT = /\.(ya?ml|json5?|csv|tsv|txt|png|jpe?g|gif|svg|webp|pdf)$/i
  let count = 0
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name.startsWith('.') || e.name.startsWith('_') || e.name === 'node_modules') continue
      const p = path.join(dir, e.name)
      if (within(p, outDir)) continue
      if (e.isDirectory()) walk(p)
      else if (EXT.test(e.name)) {
        const dest = path.join(to, path.relative(from, p))
        fs.mkdirSync(path.dirname(dest), { recursive: true })
        fs.copyFileSync(p, dest)
        count++
      }
    }
  }
  walk(from)
  return count
}
