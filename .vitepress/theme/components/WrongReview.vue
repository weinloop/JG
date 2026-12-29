<script setup>
import { computed, ref, onMounted } from 'vue'
import {
  dueWrong,
  upcomingWrong,
  recordReview,
  clearWrongBook,
  intervalLabel,
  nextIntervalLabel,
  todayCN
} from '../wrongbook.js'

const today = ref(todayCN())
const due = ref([])
const later = ref([])
const activeId = ref('')
const picked = ref('')
const feedback = ref('')

function reload() {
  today.value = todayCN()
  due.value = dueWrong(today.value)
  later.value = upcomingWrong(today.value)
  if (activeId.value && !due.value.some((item) => item.id === activeId.value)) {
    activeId.value = due.value[0]?.id || ''
  }
  if (!activeId.value) activeId.value = due.value[0]?.id || ''
  picked.value = ''
}

const active = computed(() => due.value.find((item) => item.id === activeId.value) || null)
const total = computed(() => due.value.length + later.value.length)

function choose(key) {
  picked.value = key
  feedback.value = ''
}

function gradeChoice() {
  const item = active.value
  if (!item) return
  if (!picked.value) {
    feedback.value = '先选一个选项。'
    return
  }
  const letter = (item.answer || '').split(/解析[：:]/)[0].match(/^([A-Da-d])\b/)
  const correct = Boolean(letter && picked.value === letter[1].toUpperCase())
  const stage = item.stage
  const result = recordReview(item.id, correct)
  const message = correct
    ? (result?.graduated
      ? '正确。已完成 1、3、7 天复习，移出错题本。'
      : `正确。下次 ${nextIntervalLabel(stage)} 再复习。`)
    : `仍错。正确答案 ${item.answer}。重新从 1 天后复习。`
  reload()
  feedback.value = message
}

function gradeSelf(correct) {
  const item = active.value
  if (!item) return
  const stage = item.stage
  const result = recordReview(item.id, correct)
  const message = correct
    ? (result?.graduated
      ? '正确。已完成 1、3、7 天复习，移出错题本。'
      : `正确。下次 ${nextIntervalLabel(stage)} 再复习。`)
    : '仍错。重新从 1 天后复习。'
  reload()
  feedback.value = message
}

function onClear() {
  if (!confirm('清空全部错题记录？')) return
  clearWrongBook()
  reload()
}

onMounted(reload)
</script>

<template>
  <div class="wrong-review">
    <p class="wrong-review__summary">
      今天 {{ today }}：到期 {{ due.length }} 题，未到期 {{ later.length }} 题，错题本共 {{ due.length + later.length }} 题。
      节奏：做错后隔 1 天复习；做对后隔 3 天；再对隔 7 天；7 天复习仍对则移出。任一复习再错，回到 1 天。
    </p>

    <div v-if="due.length" class="wrong-review__layout">
      <ol class="wrong-review__list">
        <li v-for="item in due" :key="item.id">
          <button
            type="button"
            class="wrong-review__item"
            :class="{ 'is-on': item.id === activeId }"
            @click="activeId = item.id; picked = ''; feedback = ''"
          >
            {{ item.page }} · {{ item.heading }}
            <span>当前间隔 {{ intervalLabel(item.stage) }}</span>
          </button>
        </li>
      </ol>

      <article v-if="active" class="wrong-review__card">
        <h3>{{ active.heading }}</h3>
        <p class="wrong-review__meta">
          来源 {{ active.page }} · 错过 {{ active.wrongCount }} 次 ·
          <a :href="active.href">回到原题</a>
        </p>
        <pre class="wrong-review__stem">{{ active.stem }}</pre>

        <div v-if="active.kind === 'choice'" class="wrong-mark__choices">
          <button
            v-for="opt in active.options"
            :key="opt.key"
            type="button"
            class="wrong-mark__choice"
            :class="{ 'is-on': picked === opt.key }"
            :title="opt.text"
            @click="choose(opt.key)"
          >
            {{ opt.key }}. {{ opt.text }}
          </button>
          <button type="button" class="wrong-mark__btn" @click="gradeChoice">核对</button>
        </div>
        <div v-else class="wrong-review__self">
          <p>先自己重做，再对照答案。</p>
          <details>
            <summary>查看原答案</summary>
            <p>{{ active.answer || '见原题解析' }}</p>
          </details>
          <button type="button" class="wrong-mark__btn" @click="gradeSelf(true)">做对了</button>
          <button type="button" class="wrong-mark__btn danger" @click="gradeSelf(false)">仍做错</button>
        </div>
      </article>
    </div>
    <p v-else class="wrong-review__empty">今天没有到期错题。</p>
    <p v-if="feedback" class="wrong-mark__status">{{ feedback }}</p>

    <section v-if="later.length" class="wrong-review__later">
      <h3>尚未到期</h3>
      <ul>
        <li v-for="item in later" :key="item.id">
          {{ item.due }} · {{ item.page }} · {{ item.heading }} · 下次间隔 {{ intervalLabel(item.stage) }}
        </li>
      </ul>
    </section>

    <button v-if="total" type="button" class="wrong-mark__btn" @click="onClear">清空错题本</button>
  </div>
</template>
