<script setup>
import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import { useRoute, withBase } from 'vitepress'
import { dueWrong, recordWrong } from '../wrongbook.js'

const route = useRoute()
const cleanups = []

function currentPath() {
  const raw = route.path || (typeof location !== 'undefined' ? location.pathname : '')
  return decodeURIComponent(raw)
}

function pageId() {
  const m = currentPath().match(/\/练习\/(D\d+)/)
  return m ? m[1] : ''
}

function headingTitle(el) {
  return (el.textContent || '').replace(/\u200b/g, '').replace(/#+\s*$/, '').trim()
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
  if (root) delete root.dataset.wrongReady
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
    status.textContent = message || '已记入错题本。明天起按 1、3、7 天复习。'
    status.dataset.kind = 'wrong'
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
  cleanups.push(() => box.remove())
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

function enhance() {
  const page = pageId()
  const root = document.querySelector('.vp-doc')
  if (!root) return
  if (!page) return
  if (root.dataset.wrongReady === page && root.querySelector('.wrong-mark')) return
  cleanup()
  root.dataset.wrongReady = page
  mountBanner(root)
  root.querySelectorAll('h2, h3').forEach((heading) => {
    if (isQuestionHeading(heading)) mountQuestion(heading, page)
  })
}

async function schedule() {
  cleanup()
  await nextTick()
  enhance()
  if (pageId() && !document.querySelector('.wrong-mark')) {
    window.setTimeout(enhance, 50)
  }
}

onMounted(schedule)
watch(() => route.path, schedule)

onBeforeUnmount(cleanup)
</script>

<template>
  <span class="practice-day-host" hidden></span>
</template>
