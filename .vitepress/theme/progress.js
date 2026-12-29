/** Local record of practiced questions and per-day progress. */

import { getWrong, todayCN } from './wrongbook.js'

const STORE_KEY = 'jg-practice-done-v1'
const DEFAULT_TOTAL = 30

function emptyStore() {
  return { pages: {} }
}

function migratePages(data) {
  let changed = false
  for (const page of Object.keys(data.pages)) {
    const m = page.match(/^D(\d{2})$/)
    if (!m) continue
    const next = `DZ${m[1]}`
    const bucket = data.pages[page]
    const items = {}
    for (const [id, item] of Object.entries(bucket.items || {})) {
      items[id.replace(/^D(\d{2}):/, 'DZ$1:')] = item
    }
    if (!data.pages[next]) data.pages[next] = { total: bucket.total || 30, items }
    delete data.pages[page]
    changed = true
  }
  return changed
}

function readStore() {
  if (typeof window === 'undefined') return emptyStore()
  try {
    const raw = localStorage.getItem(STORE_KEY)
    const data = raw ? JSON.parse(raw) : emptyStore()
    if (!data.pages) data.pages = {}
    if (migratePages(data)) {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(data)) } catch { /* ignore */ }
    }
    return data
  } catch {
    return emptyStore()
  }
}

function writeStore(data) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data))
  } catch {
    /* ignore quota / private mode */
  }
  window.dispatchEvent(new CustomEvent('jg-progress'))
}

function pageBucket(store, page) {
  if (!store.pages[page]) store.pages[page] = { total: DEFAULT_TOTAL, items: {} }
  if (!store.pages[page].items) store.pages[page].items = {}
  return store.pages[page]
}

export function setPageTotal(page, total) {
  if (!page || !total) return
  const store = readStore()
  const bucket = pageBucket(store, page)
  if (bucket.total === total) return
  bucket.total = total
  writeStore(store)
}

export function recordDone(page, id, result) {
  if (!page || !id) return null
  const store = readStore()
  const bucket = pageBucket(store, page)
  bucket.items[id] = {
    result: result === 'ok' ? 'ok' : 'wrong',
    at: todayCN()
  }
  writeStore(store)
  return bucket.items[id]
}

export function getDone(page, id) {
  const item = readStore().pages[page]?.items?.[id]
  if (item) return item
  if (getWrong(id)) return { result: 'wrong', at: '' }
  return null
}

export function pageProgress(page) {
  const bucket = readStore().pages[page]
  const items = bucket?.items || {}
  let done = 0
  let ok = 0
  let wrong = 0
  const seen = new Set(Object.keys(items))
  for (const item of Object.values(items)) {
    done += 1
    if (item.result === 'ok') ok += 1
    else wrong += 1
  }
  // Older wrong-book entries count as done even before this page was reopened.
  if (typeof window !== 'undefined') {
    try {
      const wrongs = JSON.parse(localStorage.getItem('jg-wrongbook-v1') || '{}')
      for (const item of Object.values(wrongs)) {
        const itemPage = String(item?.page || '').replace(/^D(\d{2})$/, 'DZ$1')
        const itemId = String(item?.id || '').replace(/^D(\d{2}):/, 'DZ$1:')
        if (itemPage === page && itemId && !seen.has(itemId)) {
          done += 1
          wrong += 1
          seen.add(itemId)
        }
      }
    } catch {
      /* ignore */
    }
  }
  const total = bucket?.total || DEFAULT_TOTAL
  return { done, ok, wrong, total, complete: done >= total && total > 0 }
}

export function progressLabel(page) {
  const info = pageProgress(page)
  if (!info.done) return ''
  if (info.complete) return `已做完 ${info.done}/${info.total}`
  return `已做 ${info.done}/${info.total}`
}
