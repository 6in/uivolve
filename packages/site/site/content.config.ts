// 利用側のフォルダ (UIVOLVE_SITE_SRC) にある .mdx / .md を 1 つのコレクションとして読む。
// id は「拡張子を除いた相対パス」(例: orders/order-list、index)。URL もこれに揃える。
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { defineCollection } from 'astro:content'

// CLI はパッケージのディレクトリに chdir してから astro を動かすので、相対パスはパッケージ基準になる
const src = process.env.UIVOLVE_SITE_SRC ?? path.resolve('example')

export const collections = {
  docs: defineCollection({
    loader: glob({
      base: pathToFileURL(src.endsWith(path.sep) ? src : src + path.sep),
      // _ で始まるファイル・フォルダと node_modules は対象外 (下書きや部品置き場に使える)
      pattern: ['**/*.{md,mdx}', '!**/_*', '!**/_*/**', '!**/node_modules/**'],
      generateId: ({ entry }) => entry.replace(/\\/g, '/').replace(/\.mdx?$/i, ''),
    }),
    schema: z
      .object({
        title: z.string().optional(),
        description: z.string().optional(),
        /** 目次の並び順 (小さいほど上。省略時はファイル名順) */
        order: z.number().optional(),
        /** true ならサイトに出さない */
        draft: z.boolean().optional(),
      })
      .passthrough(),
  }),
}
