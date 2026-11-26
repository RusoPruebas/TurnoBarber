// Mensajes cortos que aparecen abajo un par de segundos ("Ajustes guardados")
import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAvisosStore = defineStore('avisos', () => {
  const texto = ref('')
  let temporizador

  function mostrar(mensaje) {
    texto.value = mensaje
    clearTimeout(temporizador)
    temporizador = setTimeout(() => (texto.value = ''), 2600)
  }

  return { texto, mostrar }
})
