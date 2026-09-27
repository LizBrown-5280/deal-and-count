import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

// Import the automatic PWA register function from the virtual module
import { registerSW } from 'virtual:pwa-register'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')

// Register the service worker to manage offline caching automatically
registerSW({
  immediate: true,
  onNeedRefresh() {
    // Optional: Add logic if you want to notify your mom that an update is ready
    console.log('New content available, please refresh.')
  },
  onOfflineReady() {
    console.log('App is ready to work offline!')
  }
})
