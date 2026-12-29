<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { dueWrong } from '../wrongbook.js'
import { pageProgress, progressLabel } from '../progress.js'
import { isLearned } from '../learned.js'
import { caseDays, comprehensiveDays, essayDays } from '../practice-catalog.js'

const dueCount = ref(0)
const todayProgress = ref('')
const tick = ref(0)
let syncProgress = () => {}

onMounted(() => {
  dueCount.value = dueWrong().length
  syncProgress = () => {
    tick.value += 1
    const today = todayCN()
    if (today > P1_END) {
      todayProgress.value = ''
      return
    }
    const day = today < P1_START ? 1 : Math.round((Date.parse(today) - Date.parse(P1_START)) / 86400000) + 1
    todayProgress.value = progressLabel(`DZ${String(day).padStart(2, '0')}`)
  }
  syncProgress()
  window.addEventListener('jg-progress', syncProgress)
})
onBeforeUnmount(() => {
  window.removeEventListener('jg-progress', syncProgress)
})

const P1_START = '2026-12-30'
const P1_END = '2027-01-25'
const P2_END = '2027-02-08'
const P3_END = '2027-02-26'
const P4_END = '2027-05-08'
const P5_END = '2027-05-21'

function todayCN() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' })
}

const info = computed(() => {
  const today = todayCN()
  if (today < P1_START) {
    return {
      label: '尚未学习',
      detail: `综合计划从 ${P1_START} 开始。每科只列当前未学的一天。`
    }
  }
  if (today <= P1_END) {
    const day = Math.round((Date.parse(today) - Date.parse(P1_START)) / 86400000) + 1
    const id = `DZ${String(day).padStart(2, '0')}`
    return {
      label: `今日 ${id}`,
      detail: `${today} · 按章一遍 · 30 题。每科当前未学见下方。`,
      href: withBase(`/练习/${id}.html`),
      action: `开始 ${id}`
    }
  }
  if (today <= P2_END) {
    return {
      label: '今日 · 错题与计算',
      detail: `${today} · 错题 20 + 计算 10`,
      href: withBase('/练习/错题与计算.html'),
      action: '打开今日安排'
    }
  }
  if (today <= P3_END) {
    return {
      label: '今日 · 套卷拆练',
      detail: `${today} · 近三年综合按 30 题切片`,
      href: withBase('/练习/套卷.html'),
      action: '打开套卷安排'
    }
  }
  if (today <= P4_END) {
    return {
      label: '今日 · 弱项轮转',
      detail: `${today} · 按星期抽 30 题`,
      href: withBase('/练习/弱项轮转.html'),
      action: '打开今日安排'
    }
  }
  if (today <= P5_END) {
    return {
      label: '今日 · 考前收口',
      detail: `${today} · S 级抽题与计算`,
      href: withBase('/练习/考前收口.html'),
      action: '打开今日安排'
    }
  }
  return {
    label: '本轮计划已结束',
    detail: '可从目录重做，或回错题本。每科当前未学见下方。',
    href: withBase('/练习/'),
    action: '回到练习目录'
  }
})

function nextEntry(days, pending) {
  const found = days.find(([id]) => pending(id))
  if (!found) return null
  const [id, title] = found
  return { id, title, href: withBase(`/练习/${id}.html`) }
}

const unlearned = computed(() => {
  tick.value
  return [
    {
      name: '综合',
      item: nextEntry(comprehensiveDays, (id) => !pageProgress(id).complete)
    },
    {
      name: '案例',
      item: nextEntry(caseDays.filter(([id]) => Number(id.slice(2)) <= 28), (id) => !isLearned(id))
    },
    {
      name: '论文',
      item: nextEntry(essayDays, (id) => !isLearned(id))
    }
  ].map((group) => ({
    ...group,
    note: group.name === '综合' && group.item ? progressLabel(group.item.id) : ''
  }))
})
</script>

<template>
  <div class="practice-today">
    <p class="practice-today-label">{{ info.label }}</p>
    <p class="practice-today-detail">{{ info.detail }}</p>
    <a v-if="info.href" class="practice-today-link" :href="info.href">{{ info.action }}</a>
    <span v-if="info.href && todayProgress" class="practice-today-progress">{{ todayProgress }}</span>
    <a class="practice-today-review" :href="withBase('/练习/错题复习.html')">
      错题复习{{ dueCount ? ` · 今日到期 ${dueCount}` : '' }}
    </a>
    <div class="practice-unlearned">
      <p v-for="group in unlearned" :key="group.name" class="practice-unlearned-row">
        <span class="practice-unlearned-title">{{ group.name }}</span>
        <a v-if="group.item" :href="group.item.href">{{ group.item.id }} {{ group.item.title }}</a>
        <span v-else class="practice-unlearned-empty">已学完</span>
        <span v-if="group.note" class="practice-unlearned-note">{{ group.note }}</span>
      </p>
    </div>
  </div>
</template>
