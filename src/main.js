import { createApp } from 'vue'
// css
// import './css/style.css'
import './scss/style.scss'



import router from './router.js'
import App from './App.vue'
import { createPinia } from 'pinia'
createApp(App).use(createPinia()).use(router).mount('#app')

// import Sample from './components/_sample.vue'
// createApp(Sample).mount('#app')