import { defineConfig } from 'vitepress'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const configDir = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(configDir, '..')
const sections = ['练习', '综合', '案例', '论文', 'EN']

function stripMd(name) {
  return name.replace(/\.md$/, '')
}

function collectMarkdown(dir, urlPrefix) {
  const result = []
  if (!fs.existsSync(dir)) return result

  const entries = fs.readdirSync(dir, { withFileTypes: true })
  entries.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))

  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'index.md' || entry.name === 'README.md') continue

    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      const children = collectMarkdown(fullPath, `${urlPrefix}${entry.name}/`)
      if (children.length > 0) {
        if (entry.name === '每日一练') children.reverse()
        result.push({
          text: entry.name,
          collapsible: true,
          collapsed: false,
          items: children
        })
      }
    } else if (entry.name.endsWith('.md')) {
      const text = stripMd(entry.name)
      if (/^D\d+$/.test(text) || /^\d{4}-\d{2}-\d{2}-/.test(text)) continue
      result.push({
        text,
        link: `${urlPrefix}${text}.html`
      })
    }
  }

  return result
}

function sectionSidebar(section) {
  const items = collectMarkdown(path.join(projectRoot, section), `/${section}/`)
  if (section === 'EN') items.reverse()
  if (section === '练习') {
    const pick = (prefix) => items
      .filter((item) => new RegExp(`^${prefix}\\d+`).test(item.text || ''))
      .sort((a, b) => a.text.localeCompare(b.text, 'en'))
    const review = items.filter((item) => item.text === '错题复习')
    const rest = items.filter((item) => !/^(DZ|DA|DL)\d+/.test(item.text || '') && item.text !== '错题复习')
    return [
      { text: '综合', collapsible: true, collapsed: false, items: pick('DZ') },
      { text: '案例', collapsible: true, collapsed: false, items: pick('DA') },
      { text: '论文', collapsible: true, collapsed: false, items: pick('DL') },
      ...review,
      ...rest
    ]
  }
  return items
}

export default defineConfig({
  lang: 'zh-CN',
  title: 'JG Hub',
  base: process.env.VITEPRESS_BASE || '/',
  description: '练习 · 综合 · 案例 · 论文 · EN 知识库',
  lastUpdated: true,
  themeConfig: {
    search: { provider: 'local' },
    nav: [
      { text: '首页', link: '/' },
      ...sections.map((section) => ({ text: section, link: `/${section}/` }))
    ],
    sidebar: Object.fromEntries(
      sections.map((section) => [`/${section}/`, sectionSidebar(section)])
    ),
    outline: [2, 3],
    footer: {
      message: 'JG Hub · VitePress',
      copyright: '© 2026'
    }
  }
})
