import { h } from 'vue'
import DefaultTheme from 'vitepress/theme'
import PracticeBlank from './components/PracticeBlank.vue'
import PracticeEssay from './components/PracticeEssay.vue'
import PracticeCheck from './components/PracticeCheck.vue'
import PracticeToday from './components/PracticeToday.vue'
import PracticeDayHost from './components/PracticeDayHost.vue'
import WrongReview from './components/WrongReview.vue'
import './style.css'

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'doc-after': () => h(PracticeDayHost)
    })
  },
  enhanceApp({ app }) {
    app.component('PracticeBlank', PracticeBlank)
    app.component('PracticeEssay', PracticeEssay)
    app.component('PracticeCheck', PracticeCheck)
    app.component('PracticeToday', PracticeToday)
    app.component('WrongReview', WrongReview)
  }
}
