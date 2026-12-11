<script setup>
import { triggerPracticeCheck, triggerPracticeClear } from '../practice.js'

function onCheck() {
  triggerPracticeCheck()
}

function onClear() {
  if (typeof window !== 'undefined' && !window.confirm('清除本页全部作答缓存？')) return
  triggerPracticeClear()
}
</script>

<template>
  <div class="practice-check">
    <button type="button" class="practice-check__btn primary" @click="onCheck">
      一键校对
    </button>
    <button type="button" class="practice-check__btn" @click="onClear">
      清除作答
    </button>
    <span class="practice-check__note">填空自动对错；简答展开参考要点自检。作答保存在浏览器本地。</span>
  </div>
</template>
