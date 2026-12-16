import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.js'

createApp(App).use(createPinia()).mount('#app')
