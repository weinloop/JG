<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'
import {
  loadAnswer,
  onPracticeCheck,
  onPracticeClear,
  saveAnswer
} from '../practice.js'

const props = defineProps({
  id: { type: String, required: true },
  rows: { type: Number, default: 8 },
  placeholder: { type: String, default: '在此作答（自动保存到本地缓存）' }
})

const value = ref('')
const showRef = ref(false)
const ready = ref(false)

onMounted(() => {
  value.value = loadAnswer(props.id)
  ready.value = true
})

watch(value, (v) => {
  if (!ready.value) return
  saveAnswer(props.id, v)
})

function check() {
  showRef.value = true
}

function clear() {
  value.value = ''
  showRef.value = false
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
</script>

<template>
  <div class="practice-essay">
    <textarea
      v-model="value"
      class="practice-essay__input"
      :rows="rows"
      :placeholder="placeholder"
      spellcheck="false"
    />
    <div v-if="showRef" class="practice-essay__ref">
      <div class="practice-essay__ref-title">参考要点（自检，不自动判分）</div>
      <div class="practice-essay__ref-body">
        <slot />
      </div>
    </div>
  </div>
</template>
