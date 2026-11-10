/**
 * 説明資料 (docs/uivolve-overview-deck.pptx) に貼るスクリーンショットを shots/ に撮る。
 * 先に `npm run dev` で Playground を起動しておくこと。
 *
 *   node scripts/deck/capture.mjs [--base=http://localhost:5173]
 *
 * サンプルは skills/uivolve-mock/references/samples/ (Playground の全サンプルの写し) から取る。
 * playwright-core / Chromium の探し方は scripts/shot-uivolve.mjs と同じ。
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')
const samples = path.join(root, 'skills/uivolve-mock/references/samples')
const outDir = path.join(here, 'shots')
fs.mkdirSync(outDir, { recursive: true })
const base = (process.argv.find((a) => a.startsWith('--base='))?.slice(7) ?? 'http://localhost:5173').replace(/\/$/, '')

const require = createRequire(import.meta.url)
function findPlaywrightCore() {
  const dirs = [
    process.env.PLAYWRIGHT_CORE,
    ...['playwright-core', 'playwright'].map((n) => {
      try {
        return path.dirname(require.resolve(`${n}/package.json`, { paths: [root] }))
      } catch {
        return null
      }
    }),
    path.join(os.homedir(), '.agents/skills/playwright-skill/node_modules/playwright-core'),
  ].filter(Boolean)
  for (const d of dirs) for (const e of ['index.mjs', 'index.js']) if (fs.existsSync(path.join(d, e))) return path.join(d, e)
  throw new Error('playwright-core が見つからない ($PLAYWRIGHT_CORE で指定)')
}
function findChromium() {
  if (process.env.UIVOLVE_CHROME) return process.env.UIVOLVE_CHROME
  const names = new Set(['headless_shell', 'chrome-headless-shell', 'chrome'])
  for (const b of [path.join(os.homedir(), '.cache/ms-playwright'), path.join(os.homedir(), 'Library/Caches/ms-playwright')]) {
    if (!fs.existsSync(b)) continue
    for (const d of fs.readdirSync(b).filter((x) => x.startsWith('chromium')).sort().reverse()) {
      const stack = [path.join(b, d)]
      while (stack.length) {
        const cur = stack.pop()
        for (const e of fs.readdirSync(cur, { withFileTypes: true })) {
          const p = path.join(cur, e.name)
          if (e.isDirectory()) stack.push(p)
          else if (names.has(e.name)) return p
        }
      }
    }
  }
  throw new Error('Chromium が見つからない ($UIVOLVE_CHROME で指定)')
}

/** サンプル md から最初の ```uivolve フェンスの中身を取り出す */
function dslOf(name) {
  const text = fs.readFileSync(path.join(samples, name), 'utf8')
  const m = /^```uivolve[^\n]*\n([\s\S]*?)^```/m.exec(text)
  if (!m) throw new Error(`uivolve フェンスがない: ${name}`)
  return m[1]
}

// [出力名, 'dsl' | 'mdx', ソース, 撮る範囲 ('page' | 'preview' | 'mdxpreview'), ビューポート]
const SMALL_YAML = `xtype: panel
title: 問い合わせフォーム
bodyPadding: 12
items:
  - xtype: textfield
    fieldLabel: 件名
    allowBlank: false
  - xtype: combobox
    fieldLabel: 種別
    options: [質問, 不具合, 要望]
  - xtype: textarea
    fieldLabel: 内容
    rows: 4
bbar:
  - '->'
  - { text: キャンセル }
  - { text: 送信, ui: primary }
`
const FENCE = '```'
const BLOCKS_MDX = `## 画面遷移 (mermaid)

${FENCE}mermaid
flowchart LR
  login[ログイン] --> list[受注一覧]
  list -->|新規作成| edit[受注登録]
  list -->|行をダブルクリック| detail[受注詳細]
  detail -->|編集| edit
  edit -->|保存| list
${FENCE}

## 月別受注 (echarts) と ステータス一覧 (csv)

${FENCE}echarts height=240
xAxis: { type: category, data: [4月, 5月, 6月, 7月, 8月, 9月] }
yAxis: { type: value }
series:
  - { type: bar, data: [120, 132, 101, 154, 190, 230] }
${FENCE}

${FENCE}csv
コード,名称,説明
draft,下書き,登録途中。一覧には出さない
confirmed,確定,出荷待ち
shipped,出荷済,変更不可
${FENCE}
`
const shots = [
  ['playground', 'dsl', dslOf('business-01.md'), 'page', { width: 1600, height: 900 }],
  ['small-form', 'dsl', SMALL_YAML, 'preview', { width: 1300, height: 470 }],
  ['dashboard', 'dsl', dslOf('business-04.md'), 'preview', { width: 1700, height: 900 }],
  ['crm', 'dsl', dslOf('business-05.md'), 'preview', { width: 1700, height: 900 }],
  ['tree-grid', 'dsl', dslOf('business-10.md'), 'preview', { width: 1700, height: 900 }],
  ['mdx-spec', 'mdx', fs.readFileSync(path.join(samples, 'doc-order-spec.md'), 'utf8'), 'page', { width: 1600, height: 900 }],
  ['mdx-blocks', 'mdx', BLOCKS_MDX, 'mdxpreview', { width: 1900, height: 1000 }],
]

const { chromium } = await import(pathToFileURL(findPlaywrightCore()).href)
const browser = await chromium.launch({ executablePath: findChromium() })
let failed = false
for (const [name, kind, code, area, viewport] of shots) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 2 })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && console.log('  console:', m.text().slice(0, 300)))
  await page.goto(`${base}${kind === 'mdx' ? '/mdx-playground/' : '/'}`, { waitUntil: 'load' })
  await page.waitForFunction(() => !!window.__uivolve, undefined, { timeout: 60000 })
  await page.evaluate((c) => window.__uivolve.setCode(c), code)
  await page.waitForTimeout(kind === 'mdx' ? 4000 : 2000)
  const out = path.join(outDir, `${name}.png`)
  if (area === 'preview') await page.locator('.pg-preview').screenshot({ path: out })
  else if (area === 'mdxpreview') await page.locator('.mdxpg-preview').screenshot({ path: out })
  else await page.screenshot({ path: out })
  console.log(`${errors.length ? 'NG' : 'ok'}  ${out}${errors.length ? '  ' + errors.join(' / ') : ''}`)
  failed ||= errors.length > 0
  await page.close()
}
await browser.close()
process.exit(failed ? 1 : 0)
