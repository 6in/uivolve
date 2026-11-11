/**
 * 仕様書の中の相対リンクを、ビルド後のページの位置に合わせて書き換える remark プラグイン。
 * GitHub 上でファイルを見たときも、サイト上でも、同じリンクが効くようにする。
 *
 * - `[受注一覧](./order-list.mdx)` → そのページの URL (`../order-list/`)
 * - `[DSL](./dsl/order.yaml)` など、それ以外のファイル → 出力にコピーされたファイル (`../dsl/order.yaml`)
 *
 * ページは「拡張子を除いたパス + /」に出る (a/b.mdx → a/b/、a/index.mdx → a/)。
 * index 以外のページは元のファイルより 1 階層深くなるので、相対パスの頭に ../ を足す。
 * 画像 (![]()) は Astro が処理するので触らない。
 */
export default function remarkSiteLinks() {
  return (tree, file) => {
    const isIndex = /(^|[\\/])index\.mdx?$/.test(file.path ?? '')
    visit(tree, (node) => {
      if ((node.type === 'link' || node.type === 'definition') && typeof node.url === 'string') {
        node.url = rewriteDocLink(node.url, isIndex)
      }
    })
  }
}

/** 相対リンクだけを書き換える。外部 URL・絶対パス・ページ内アンカーはそのまま */
export function rewriteDocLink(url, fromIndex) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('/') || url.startsWith('#') || url === '') return url
  const prefix = fromIndex ? '' : '../'
  const m = /^([^#?]*?)\.mdx?([?#].*)?$/i.exec(url)
  if (!m) return prefix + url.replace(/^\.\//, '')
  let p = m[1].replace(/(^|\/)index$/i, '$1').replace(/^\.\//, '')
  if (p !== '' && !p.endsWith('/')) p += '/'
  return (prefix + p || './') + (m[2] ?? '')
}

function visit(node, fn) {
  fn(node)
  if (Array.isArray(node.children)) for (const c of node.children) visit(c, fn)
}
