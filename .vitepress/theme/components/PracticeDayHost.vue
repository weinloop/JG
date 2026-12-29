<script setup>
import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import { useRoute, withBase } from 'vitepress'
import { dueWrong, recordWrong } from '../wrongbook.js'
import { getDone, pageProgress, progressLabel, recordDone, setPageTotal } from '../progress.js'
import { isLearned, setLearned } from '../learned.js'

const route = useRoute()
const cleanups = []

function currentPath() {
  const raw = route.path || (typeof location !== 'undefined' ? location.pathname : '')
  return decodeURIComponent(raw)
}

function pageId() {
  const m = currentPath().match(/\/练习\/(DZ\d+)/)
  return m ? m[1] : ''
}

function learnPageId() {
  const m = currentPath().match(/\/练习\/((?:DA|DL)\d+)/)
  return m ? m[1] : ''
}

function headingTitle(el) {
  const clone = el.cloneNode(true)
  clone.querySelectorAll('.done-badge, .header-anchor').forEach((node) => node.remove())
  return (clone.textContent || '').replace(/\u200b/g, '').replace(/#+\s*$/, '').trim()
}

function isQuestionHeading(el) {
  return /^(第\s*\d+\s*题|补题|回炉)/.test(headingTitle(el))
}

function blockNodes(heading) {
  const nodes = []
  let cur = heading.nextElementSibling
  while (cur && !/^H[23]$/.test(cur.tagName)) {
    nodes.push(cur)
    cur = cur.nextElementSibling
  }
  return nodes
}

function textOf(nodes) {
  return nodes.map((n) => n.innerText || '').join('\n').trim()
}

function parseAnswer(nodes) {
  const details = nodes.find((n) => n.tagName === 'DETAILS')
  if (!details) return ''
  const raw = details.textContent || ''
  const m = raw.match(/答案[：:]\s*([\s\S]+)/)
  if (m) return m[1].split(/解析[：:]/)[0].replace(/\s+/g, ' ').trim()
  return raw.replace(/答案与解析（点击展开）?|答案与解析/g, '').trim()
}

function singleLetter(answer) {
  if (!answer) return ''
  if (/第.?空|第一空|第二空|[；;、]/.test(answer)) return ''
  const m = answer.match(/^([A-Da-d])\b/)
  return m ? m[1].toUpperCase() : ''
}

function parseOptions(nodes) {
  const options = []
  for (const node of nodes) {
    if (node.tagName !== 'BLOCKQUOTE' && node.tagName !== 'P') continue
    const lines = (node.innerText || '').split('\n')
    for (const line of lines) {
      const m = line.trim().match(/^([A-D])[\.、．]\s*(.+)$/)
      if (m) options.push({ key: m[1], text: m[2].trim() })
    }
  }
  return options
}

function cleanup() {
  cleanups.splice(0).forEach((fn) => fn())
  const root = document.querySelector('.vp-doc')
  if (root) {
    delete root.dataset.wrongReady
    delete root.dataset.learnReady
  }
}

function mountQuestion(heading, page) {
  const nodes = blockNodes(heading)
  const details = nodes.find((n) => n.tagName === 'DETAILS')
  if (!details) return

  const answer = parseAnswer(nodes)
  const letter = singleLetter(answer)
  const options = parseOptions(nodes)
  const choice = Boolean(letter && options.length >= 2)
  const stem = textOf(nodes.filter((n) => n.tagName !== 'DETAILS'))
  const title = headingTitle(heading)
  const id = `${page}:${title}`
  const href = `${location.pathname}${heading.id ? '#' + heading.id : ''}`

  const box = document.createElement('div')
  box.className = 'wrong-mark'
  box.dataset.qid = id

  const status = document.createElement('p')
  status.className = 'wrong-mark__status'

  function paintDone(result) {
    heading.classList.toggle('is-done-ok', result === 'ok')
    heading.classList.toggle('is-done-wrong', result === 'wrong')
    box.classList.toggle('is-done-ok', result === 'ok')
    box.classList.toggle('is-done-wrong', result === 'wrong')
    let badge = heading.querySelector('.done-badge')
    if (!badge) {
      badge = document.createElement('span')
      badge.className = 'done-badge'
      heading.appendChild(badge)
    }
    badge.dataset.kind = result
    badge.textContent = result === 'ok' ? '已做 · 对' : '已做 · 错'
  }

  function markDone(result) {
    recordDone(page, id, result)
    paintDone(result)
  }

  function saveWrong(message) {
    recordWrong({
      id,
      page,
      heading: title,
      stem,
      options,
      answer,
      kind: choice ? 'choice' : 'self',
      href
    })
    markDone('wrong')
    status.textContent = message || '已记入错题本。明天起按 1、3、7 天复习。'
    status.dataset.kind = 'wrong'
  }

  const prior = getDone(page, id)
  if (prior) {
    paintDone(prior.result)
    status.textContent = prior.result === 'ok' ? '已做 · 正确' : '已做 · 错误'
    status.dataset.kind = prior.result === 'ok' ? 'ok' : 'wrong'
  }

  if (choice) {
    const row = document.createElement('div')
    row.className = 'wrong-mark__choices'
    let picked = ''
    options.forEach((opt) => {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'wrong-mark__choice'
      btn.textContent = opt.key
      btn.title = opt.text
      btn.addEventListener('click', () => {
        picked = opt.key
        row.querySelectorAll('button').forEach((b) => b.classList.toggle('is-on', b === btn))
        status.textContent = ''
      })
      row.appendChild(btn)
    })
    const check = document.createElement('button')
    check.type = 'button'
    check.className = 'wrong-mark__btn'
    check.textContent = '核对'
    check.addEventListener('click', () => {
      if (!picked) {
        status.textContent = '先选一个选项。'
        status.dataset.kind = ''
        return
      }
      if (picked === letter) {
        markDone('ok')
        status.textContent = '正确。'
        status.dataset.kind = 'ok'
      } else {
        saveWrong(`错误，正确答案是 ${letter}。已记入错题本，明天起按 1、3、7 天复习。`)
      }
    })
    box.appendChild(row)
    box.appendChild(check)
  } else {
    const ok = document.createElement('button')
    ok.type = 'button'
    ok.className = 'wrong-mark__btn'
    ok.textContent = '做对了'
    ok.addEventListener('click', () => {
      markDone('ok')
      status.textContent = '已记下：本题做对。'
      status.dataset.kind = 'ok'
    })
    const bad = document.createElement('button')
    bad.type = 'button'
    bad.className = 'wrong-mark__btn danger'
    bad.textContent = '做错了，加入错题本'
    bad.addEventListener('click', () => saveWrong())
    box.appendChild(ok)
    box.appendChild(bad)
  }

  box.appendChild(status)
  details.insertAdjacentElement('afterend', box)
  cleanups.push(() => {
    box.remove()
    heading.classList.remove('is-done-ok', 'is-done-wrong')
    heading.querySelector('.done-badge')?.remove()
  })
}

function mountBanner(root) {
  const due = dueWrong().length
  if (!due) return
  const banner = document.createElement('p')
  banner.className = 'wrong-due-banner'
  const link = document.createElement('a')
  link.href = withBase('/练习/错题复习.html')
  link.textContent = `今日到期错题 ${due} 道，去复习`
  banner.appendChild(link)
  const first = root.querySelector('h1')
  if (first) first.insertAdjacentElement('afterend', banner)
  else root.prepend(banner)
  cleanups.push(() => banner.remove())
}

function mountLearn(root, page) {
  const box = document.createElement('p')
  box.className = 'learn-mark'
  const button = document.createElement('button')
  button.type = 'button'
  const paint = () => {
    const learned = isLearned(page)
    button.textContent = learned ? '已学 · 点击取消' : '标记已学'
    button.classList.toggle('is-learned', learned)
    root.classList.toggle('is-page-learned', learned)
  }
  button.addEventListener('click', () => {
    setLearned(page, !isLearned(page))
    paint()
  })
  box.appendChild(button)
  const hint = document.createElement('span')
  hint.textContent = '看完本页后标记，记录留在本机。'
  box.appendChild(hint)
  const first = root.querySelector('h1')
  if (first) first.insertAdjacentElement('afterend', box)
  else root.prepend(box)
  paint()
  cleanups.push(() => {
    box.remove()
    root.classList.remove('is-page-learned')
  })
}

function enhance() {
  const root = document.querySelector('.vp-doc')
  if (!root) return
  const page = pageId()
  const learnPage = learnPageId()
  if (!page && !learnPage) return
  if (page && root.dataset.wrongReady === page && root.querySelector('.wrong-mark')) return
  if (learnPage && root.dataset.learnReady === learnPage && root.querySelector('.learn-mark')) return
  cleanup()
  if (learnPage) {
    root.dataset.learnReady = learnPage
    mountLearn(root, learnPage)
    return
  }
  root.dataset.wrongReady = page
  mountBanner(root)
  let total = 0
  root.querySelectorAll('h2, h3').forEach((heading) => {
    if (!isQuestionHeading(heading)) return
    total += 1
    mountQuestion(heading, page)
  })
  setPageTotal(page, total)
  markOutline(root, page)
}

function dayFromHref(href) {
  const decoded = decodeURIComponent(href || '')
  const m = decoded.match(/(?:^|[/.])((?:DZ|DA|DL)\d{2})(?:\.html)?(?:$|[?#])/)
  return m ? m[1] : ''
}

function paintLink(link, page) {
  const learnedPage = /^(?:DA|DL)\d+$/.test(page)
  const label = learnedPage ? (isLearned(page) ? '已学' : '') : progressLabel(page)
  const info = learnedPage ? null : pageProgress(page)
  link.classList.toggle('is-progress-partial', Boolean(info && info.done > 0 && !info.complete))
  link.classList.toggle('is-progress-done', learnedPage ? isLearned(page) : Boolean(info?.complete))
  let badge = link.querySelector('.dir-progress')
  if (!label) {
    badge?.remove()
    return
  }
  if (!badge) {
    badge = document.createElement('span')
    badge.className = 'dir-progress'
    link.appendChild(badge)
  }
  badge.textContent = label
}

function markDirectory() {
  document.querySelectorAll('.VPSidebar a, .vp-doc a').forEach((link) => {
    if (link.closest('.practice-unlearned')) return
    const page = dayFromHref(link.getAttribute('href') || '')
    if (!page) return
    const text = (link.textContent || '').replace(/\s+/g, ' ').trim()
    if (!new RegExp(`^${page}\\b`).test(text) && !text.startsWith(page)) return
    paintLink(link, page)
  })
}

function markOutline(root, page) {
  const headings = [...root.querySelectorAll('h2, h3')].filter(isQuestionHeading)
  document.querySelectorAll('.VPDocOutlineItem a, .outline-link').forEach((link) => {
    const href = link.getAttribute('href') || ''
    if (!href.startsWith('#')) return
    const id = decodeURIComponent(href.slice(1))
    const heading = headings.find((item) => item.id === id)
    if (!heading) return
    const title = headingTitle(heading)
    const record = getDone(page, `${page}:${title}`)
    link.classList.toggle('is-done-ok', record?.result === 'ok')
    link.classList.toggle('is-done-wrong', record?.result === 'wrong')
    let badge = link.querySelector('.dir-progress')
    if (!record) {
      badge?.remove()
      return
    }
    if (!badge) {
      badge = document.createElement('span')
      badge.className = 'dir-progress'
      link.appendChild(badge)
    }
    badge.textContent = '已做'
  })
}

function refreshMarks() {
  markDirectory()
  const page = pageId()
  const root = document.querySelector('.vp-doc')
  if (page && root) markOutline(root, page)
}

async function schedule() {
  cleanup()
  await nextTick()
  enhance()
  refreshMarks()
  window.setTimeout(() => {
    if (pageId() && !document.querySelector('.wrong-mark')) enhance()
    if (learnPageId() && !document.querySelector('.learn-mark')) enhance()
    refreshMarks()
  }, 80)
}

function onProgress() {
  refreshMarks()
}

onMounted(() => {
  schedule()
  window.addEventListener('jg-progress', onProgress)
})
watch(() => route.path, schedule)

onBeforeUnmount(() => {
  window.removeEventListener('jg-progress', onProgress)
  cleanup()
})
</script>

<template>
  <span class="practice-day-host" hidden></span>
</template>
