/**
 * .md (MDX ではない素の Markdown) 用の remark プラグイン。
 *
 * .md では JSX が使えないので、@uivolve/remark-mock のように <ExtMockup /> へは変換できない。
 * 代わりに ```uivolve フェンス・図・表フェンス・<uivolve src="./x.yaml" /> を
 * `<div data-uivolve="...">` のプレースホルダ (HTML) に置き換え、ページ側のスクリプト
 * (site/lib/mount-md.ts) がそこへモックを描く。.mdx はそのまま remark-mock に任せる。
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import { DEFAULT_FENCE_LANGS } from '@uivolve/remark-mock'

const MOCK_LANGS = ['uivolve', 'extjs', 'sx']
const FENCE_LANGS = new Set(DEFAULT_FENCE_LANGS)

export default function remarkMdMocks() {
  return async (tree, file) => {
    if (!/\.md$/i.test(file.path ?? '')) return
    const pending = []
    visit(tree, (node, index, parent) => {
      if (!parent) return
      if (node.type === 'code' && MOCK_LANGS.includes(node.lang)) {
        parent.children[index] = mockNode(node.value, attrsFromMeta(node.meta))
      } else if (node.type === 'code' && FENCE_LANGS.has(node.lang?.toLowerCase())) {
        parent.children[index] = html(
          `<div class="uivolve-md" data-uivolve="fence"${attr('lang', node.lang)}${attr('code', node.value)}${node.meta ? attr('meta', node.meta) : ''}></div>`,
        )
      } else if (node.type === 'html' && /^<uivolve\b/i.test(node.value.trim())) {
        pending.push(expandSrc(node, index, parent, file))
      }
    })
    await Promise.all(pending)
  }
}

/** <uivolve src="./x.yaml" height="440" theme="dark" /> を、ファイルの中身を埋めたプレースホルダにする */
async function expandSrc(node, index, parent, file) {
  const src = /\bsrc=(?:"([^"]+)"|'([^']+)')/.exec(node.value)
  if (!src) return
  const rel = src[1] ?? src[2]
  const target = path.resolve(file.dirname ?? path.dirname(file.path), rel)
  let code
  try {
    code = await fs.readFile(target, 'utf8')
  } catch (e) {
    throw new Error(`<uivolve src="${rel}"> を読めない (${target}): ${e.message}`)
  }
  const height = /\bheight=(?:"([^"]+)"|'([^']+)'|\{\s*([^}\s]+)\s*\})/.exec(node.value)
  const theme = /\btheme=(?:"([^"]+)"|'([^']+)')/.exec(node.value)
  parent.children[index] = mockNode(code, {
    height: height && (height[1] ?? height[2] ?? height[3]),
    theme: theme && (theme[1] ?? theme[2]),
  })
}

function attrsFromMeta(meta) {
  return { height: /height=(\S+)/.exec(meta ?? '')?.[1], theme: /theme=(\S+)/.exec(meta ?? '')?.[1] }
}

function mockNode(code, { height, theme }) {
  const h = normalizeHeight(height ?? 360)
  return html(
    `<div class="uivolve-md" data-uivolve="mock"${attr('code', code)}${attr('height', h)}${theme ? attr('theme', theme) : ''} style="min-height:${escapeAttr(h)}"></div>`,
  )
}

const normalizeHeight = (v) => (/^\d+$/.test(String(v)) ? `${v}px` : String(v))
const html = (value) => ({ type: 'html', value })
const attr = (name, value) => ` data-${name}="${escapeAttr(value)}"`
const escapeAttr = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function visit(node, fn, index, parent) {
  fn(node, index, parent)
  if (Array.isArray(node.children)) node.children.forEach((c, i) => visit(c, fn, i, node))
}
