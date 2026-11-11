// uivolve-site の Astro 設定。入力フォルダ・サイト名などは bin/uivolve-site.mjs が環境変数で渡す。
// 仕様書 (MDX) は利用側のリポジトリにあり、このパッケージの外にある。そこから自動注入される
// import (@uivolve/core など) は利用側では解決できないので、このパッケージの依存から解決させる。
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { unified } from '@astrojs/markdown-remark'
import mdx from '@astrojs/mdx'
import react from '@astrojs/react'
import remarkUivolve from '@uivolve/remark-mock'
import { defineConfig } from 'astro/config'
import remarkMdMocks from './remark-md-mocks.mjs'
import remarkSiteLinks from './remark-links.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
// CLI を通さずに astro を直接動かしたときは、同梱のサンプル (example/) を読む
const srcDir = process.env.UIVOLVE_SITE_SRC ?? path.join(here, 'example')

export default defineConfig({
  srcDir: './site',
  markdown: {
    // Astro 7 の既定プロセッサは remark プラグインを実行しないので unified を通す (MDX も引き継ぐ)。
    // .md は remarkMdMocks がプレースホルダに変え、.mdx は remarkUivolve が <ExtMockup /> に変える
    processor: unified({ remarkPlugins: [remarkMdMocks, remarkUivolve, remarkSiteLinks] }),
    shikiConfig: { theme: 'github-light' },
  },
  integrations: [react(), mdx()],
  vite: {
    // dedupe に挙げたパッケージは、読み込み元のファイルの場所ではなくこのパッケージから解決される
    resolve: { dedupe: ['@uivolve/core', 'react', 'react-dom', 'astro'] },
    server: { fs: { allow: [here, srcDir, path.resolve(here, '../..')] } },
  },
})
