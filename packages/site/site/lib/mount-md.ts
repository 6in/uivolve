// .md ページのプレースホルダ (remark-md-mocks.mjs が出す <div data-uivolve>) にモックと図・表を描く。
// .mdx のページは Astro の island (client:load) で描かれるので、ここは .md のためだけにある
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { ExtMockup, FenceBlock } from '@uivolve/core'

for (const el of document.querySelectorAll<HTMLElement>('[data-uivolve]')) {
  const { uivolve, code = '', height, theme, lang = '', meta } = el.dataset
  el.style.minHeight = ''
  const node =
    uivolve === 'mock'
      ? createElement(ExtMockup, { code, height, theme })
      : createElement(FenceBlock, { lang, code, meta })
  createRoot(el).render(node)
}
