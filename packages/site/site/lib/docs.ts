import { getCollection, type CollectionEntry } from 'astro:content'

export type Doc = {
  entry: CollectionEntry<'docs'>
  /** URL のパス (base を除く、末尾 / なし)。トップの index は '' */
  slug: string
  /** 親フォルダのパス (トップは '') */
  dir: string
  title: string
  description?: string
  order: number
  isIndex: boolean
}

export type NavGroup = { dir: string; label: string; index?: Doc; docs: Doc[] }

export const siteTitle = process.env.UIVOLVE_SITE_TITLE || '画面仕様書'

/** ページ一覧 (draft を除く)。フォルダ → index → order → パスの順 */
export async function loadDocs(): Promise<Doc[]> {
  const entries = await getCollection('docs', (e) => !e.data.draft)
  const docs = entries.map((entry): Doc => {
    const isIndex = /(^|\/)index$/i.test(entry.id)
    const slug = entry.id.replace(/(^|\/)index$/i, '').replace(/\/$/, '')
    const dir = isIndex ? slug.split('/').slice(0, -1).join('/') : entry.id.split('/').slice(0, -1).join('/')
    const heading = /^#\s+(.+?)\s*#*\s*$/m.exec(entry.body ?? '')?.[1]
    return {
      entry,
      slug,
      dir: isIndex ? slug : dir,
      title: entry.data.title ?? heading ?? entry.id.split('/').pop()!,
      description: entry.data.description,
      order: entry.data.order ?? Number.MAX_SAFE_INTEGER,
      isIndex,
    }
  })
  return docs.sort(
    (a, b) =>
      a.dir.localeCompare(b.dir) ||
      Number(b.isIndex) - Number(a.isIndex) ||
      a.order - b.order ||
      a.slug.localeCompare(b.slug),
  )
}

/** 目次: フォルダごとにまとめる。フォルダの index があればその見出しをグループ名にする */
export function navGroups(docs: Doc[]): NavGroup[] {
  const groups = new Map<string, NavGroup>()
  for (const d of docs) {
    const g = groups.get(d.dir) ?? { dir: d.dir, label: d.dir.split('/').pop() || '', docs: [] }
    if (d.isIndex) {
      g.index = d
      if (d.dir) g.label = d.title
    } else g.docs.push(d)
    groups.set(d.dir, g)
  }
  return [...groups.values()]
}

/** サイト内リンク。base は Astro の BASE_URL (末尾 / の有無どちらでも) */
export function href(slug: string): string {
  const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : import.meta.env.BASE_URL + '/'
  return base + (slug ? slug.split('/').map(encodeURIComponent).join('/') + '/' : '')
}
