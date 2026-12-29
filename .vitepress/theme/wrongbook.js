/** Local wrong-question book with 1 / 3 / 7 day review. */

const STORE_KEY = 'jg-wrongbook-v1'
const INTERVALS = [1, 3, 7]

export function todayCN() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' })
}

export function addDays(iso, days) {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return dt.toISOString().slice(0, 10)
}

function migrateWrong(all) {
  let changed = false
  const next = {}
  for (const item of Object.values(all)) {
    const id = String(item.id || '').replace(/^D(\d{2}):/, 'DZ$1:')
    const page = String(item.page || '').replace(/^D(\d{2})$/, 'DZ$1')
    const href = String(item.href || '').replace(/\/练习\/D(\d{2})(?=\.html|\/|$|#|\?)/, '/练习/DZ$1')
    if (id !== item.id || page !== item.page || href !== item.href) changed = true
    next[id] = { ...item, id, page, href }
  }
  return changed ? next : all
}

function readAll() {
  if (typeof window === 'undefined') return {}
  try {
    const raw = localStorage.getItem(STORE_KEY)
    const data = raw ? JSON.parse(raw) : {}
    const migrated = migrateWrong(data)
    if (migrated !== data) {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(migrated)) } catch { /* ignore */ }
    }
    return migrated
  } catch {
    return {}
  }
}

function writeAll(data) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data))
  } catch {
    /* ignore quota / private mode */
  }
}

export function listWrong() {
  return Object.values(readAll()).sort((a, b) => {
    if (a.due !== b.due) return a.due.localeCompare(b.due)
    return a.id.localeCompare(b.id, 'zh-CN')
  })
}

export function dueWrong(today = todayCN()) {
  return listWrong().filter((item) => item.due <= today)
}

export function upcomingWrong(today = todayCN()) {
  return listWrong().filter((item) => item.due > today)
}

export function getWrong(id) {
  return readAll()[id] || null
}

export function recordWrong(payload) {
  const all = readAll()
  const today = todayCN()
  const prev = all[payload.id]
  all[payload.id] = {
    id: payload.id,
    page: payload.page,
    heading: payload.heading,
    stem: payload.stem,
    options: payload.options || [],
    answer: payload.answer || '',
    kind: payload.kind || 'choice',
    href: payload.href,
    stage: 0,
    due: addDays(today, INTERVALS[0]),
    wrongCount: (prev?.wrongCount || 0) + 1,
    firstWrong: prev?.firstWrong || today,
    lastWrong: today,
    lastResult: 'wrong'
  }
  writeAll(all)
  return all[payload.id]
}

export function recordReview(id, correct) {
  const all = readAll()
  const item = all[id]
  if (!item) return null
  const today = todayCN()
  if (!correct) {
    item.stage = 0
    item.due = addDays(today, INTERVALS[0])
    item.wrongCount = (item.wrongCount || 0) + 1
    item.lastWrong = today
    item.lastResult = 'wrong'
    writeAll(all)
    return item
  }
  const nextStage = (item.stage || 0) + 1
  if (nextStage >= INTERVALS.length) {
    delete all[id]
    writeAll(all)
    return { ...item, graduated: true }
  }
  item.stage = nextStage
  item.due = addDays(today, INTERVALS[nextStage])
  item.lastResult = 'correct'
  item.lastReview = today
  writeAll(all)
  return item
}

export function removeWrong(id) {
  const all = readAll()
  delete all[id]
  writeAll(all)
}

export function clearWrongBook() {
  writeAll({})
}

export function intervalLabel(stage) {
  return `${INTERVALS[Math.min(stage || 0, INTERVALS.length - 1)]} 天`
}

export function nextIntervalLabel(stage) {
  const next = (stage || 0) + 1
  if (next >= INTERVALS.length) return '移出错题本'
  return `${INTERVALS[next]} 天后`
}
