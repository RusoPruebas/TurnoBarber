import './assets/base.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { useSesionStore } from './stores/sesion'
import { escucharInstalacion } from './lib/instalar'

const app = createApp(App)

app.use(createPinia())
useSesionStore().iniciar() // averigua si ya había una sesión abierta
app.use(router)

app.mount('#app')

// PWA: estar atentos a si se puede instalar, y registrar el service worker (solo en la versión publicada)
escucharInstalacion()
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'))
}
