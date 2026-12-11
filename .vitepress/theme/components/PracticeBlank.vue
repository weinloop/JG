<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  loadAnswer,
  matchesAnswer,
  onPracticeCheck,
  onPracticeClear,
  saveAnswer
} from '../practice.js'

const props = defineProps({
  id: { type: String, required: true },
  /** Canonical answer shown when wrong */
  answer: { type: String, required: true },
  /** Extra acceptable forms, pipe-separated */
  also: { type: String, default: '' },
  placeholder: { type: String, default: '填写答案' },
  wide: { type: Boolean, default: false }
})

const value = ref('')
const status = ref('') // '' | 'correct' | 'wrong' | 'empty'
const ready = ref(false)

onMounted(() => {
  value.value = loadAnswer(props.id)
  ready.value = true
})

watch(value, (v) => {
  if (!ready.value) return
  saveAnswer(props.id, v)
  status.value = ''
})

function check() {
  const v = value.value.trim()
  if (!v) {
    status.value = 'empty'
    return
  }
  status.value = matchesAnswer(v, props.answer, props.also) ? 'correct' : 'wrong'
}

function clear() {
  value.value = ''
  status.value = ''
  saveAnswer(props.id, '')
}

let offCheck = () => {}
let offClear = () => {}
onMounted(() => {
  offCheck = onPracticeCheck(check)
  offClear = onPracticeClear(clear)
})
onUnmounted(() => {
  offCheck()
  offClear()
})

const rootClass = computed(() => ({
  'practice-blank': true,
  'is-wide': props.wide,
  'is-correct': status.value === 'correct',
  'is-wrong': status.value === 'wrong',
  'is-empty': status.value === 'empty'
}))
</script>

<template>
  <span :class="rootClass">
    <input
      v-model="value"
      type="text"
      class="practice-blank__input"
      :placeholder="placeholder"
      :aria-label="placeholder"
      autocomplete="off"
      spellcheck="false"
    />
    <span v-if="status === 'correct'" class="practice-blank__hint ok">正确</span>
    <span v-else-if="status === 'wrong'" class="practice-blank__hint bad">
      参考：{{ answer }}
    </span>
    <span v-else-if="status === 'empty'" class="practice-blank__hint mute">未填</span>
  </span>
</template>
