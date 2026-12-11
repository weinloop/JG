/** Shared helpers for 每日一练 interactive fields */

const CHECK_LISTENERS = new Set()
const CLEAR_LISTENERS = new Set()

export function onPracticeCheck(fn) {
  CHECK_LISTENERS.add(fn)
  return () => CHECK_LISTENERS.delete(fn)
}

export function onPracticeClear(fn) {
  CLEAR_LISTENERS.add(fn)
  return () => CLEAR_LISTENERS.delete(fn)
}

export function triggerPracticeCheck() {
  CHECK_LISTENERS.forEach((fn) => fn())
}

export function triggerPracticeClear() {
  CLEAR_LISTENERS.forEach((fn) => fn())
}

export function storageKey(id) {
  if (typeof window === 'undefined') return `jg-practice:${id}`
  const path = window.location.pathname.replace(/\/$/, '') || '/'
  return `jg-practice:${path}:${id}`
}

export function loadAnswer(id) {
  if (typeof window === 'undefined') return ''
  try {
    return localStorage.getItem(storageKey(id)) ?? ''
  } catch {
    return ''
  }
}

export function saveAnswer(id, value) {
  if (typeof window === 'undefined') return
  try {
    const key = storageKey(id)
    if (!value) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* ignore quota / private mode */
  }
}

/** Normalize for objective blank matching */
export function normalizeAnswer(raw) {
  if (!raw) return ''
  let s = String(raw)
    .trim()
    .toLowerCase()
    .replace(/[（(]/g, '')
    .replace(/[）)]/g, '')
    .replace(/[．。]/g, '.')
    .replace(/[、,，;；|/\\]/g, '')
    .replace(/\s+/g, '')

  // If looks like a multi letter choice list (a-f only), sort letters for order-insensitive match
  const letters = s.match(/[a-l]/g)
  if (letters && letters.join('') === s.replace(/[^a-l]/g, '') && letters.length >= 2) {
    return [...new Set(letters)].sort().join('')
  }
  return s
}

export function matchesAnswer(user, answer, also = '') {
  const u = normalizeAnswer(user)
  if (!u) return false
  const candidates = [answer, ...String(also || '').split('|')].filter(Boolean)
  return candidates.some((c) => normalizeAnswer(c) === u)
}
