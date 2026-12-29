/** Local record of case and essay days marked as learned. */

const STORE_KEY = 'jg-learned-v1'

function readStore() {
  if (typeof window === 'undefined') return {}
  try {
    const raw = localStorage.getItem(STORE_KEY)
    const data = raw ? JSON.parse(raw) : {}
    return data && typeof data === 'object' ? data : {}
  } catch {
    return {}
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

export function isLearned(page) {
  return Boolean(page && readStore()[page])
}

export function setLearned(page, learned) {
  if (!page) return
  const store = readStore()
  if (learned) store[page] = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' })
  else delete store[page]
  writeStore(store)
}
