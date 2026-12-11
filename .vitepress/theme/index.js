import DefaultTheme from 'vitepress/theme'
import PracticeBlank from './components/PracticeBlank.vue'
import PracticeEssay from './components/PracticeEssay.vue'
import PracticeCheck from './components/PracticeCheck.vue'
import './style.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('PracticeBlank', PracticeBlank)
    app.component('PracticeEssay', PracticeEssay)
    app.component('PracticeCheck', PracticeCheck)
  }
}
