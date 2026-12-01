// Configuración de los tests (Vitest). Se lanzan con "npm test".
import process from 'node:process'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

// Los tests de fechas se hacen con la hora de España, para que den lo mismo en cualquier ordenador
// (y para probar de verdad los cambios de hora de marzo y octubre).
process.env.TZ = 'Europe/Madrid'

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    env: { TZ: 'Europe/Madrid' },
  },
})
