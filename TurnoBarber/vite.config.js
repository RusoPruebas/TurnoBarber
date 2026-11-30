import { fileURLToPath, URL } from 'node:url'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// Ficheros de public/ que también se guardan en el móvil
const PUBLICOS = [
  '/',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/iconos/icono-192.png',
  '/iconos/icono-512.png',
  '/iconos/apple-touch-icon.png',
]

// Al hacer la build, genera dist/sw.js a partir de pwa/sw.js con la lista de ficheros de esa build.
// La versión sale de los nombres de los ficheros (llevan un código que cambia con su contenido),
// así cada build nueva tiene su propia versión y el móvil se actualiza solo.
function serviceWorker() {
  return {
    name: 'turnobarber-service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_opciones, bundle) {
      const deLaBuild = Object.keys(bundle)
        .filter((f) => f !== 'index.html')
        .map((f) => '/' + f)
      const archivos = [...PUBLICOS, ...deLaBuild]
      const version = createHash('sha256').update(archivos.join('|')).digest('hex').slice(0, 10)
      const codigo = readFileSync('pwa/sw.js', 'utf8')
        .replace("'__VERSION__'", JSON.stringify(version))
        .replace("'__ARCHIVOS__'", JSON.stringify(archivos))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: codigo })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vueDevTools(), serviceWorker()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
