import './assets/base.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { useSesionStore } from './stores/sesion'

const app = createApp(App)

app.use(createPinia())
useSesionStore().iniciar() // averigua si ya había una sesión abierta
app.use(router)

app.mount('#app')
