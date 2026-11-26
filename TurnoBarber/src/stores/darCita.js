// Controla el panel de "Dar cita", que se puede abrir desde cualquier pantalla
import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useDarCitaStore = defineStore('darCita', () => {
  const abierto = ref(false)
  const opciones = ref({}) // { clienteId?, fecha?, inicio?, moverId? }
  const vez = ref(0) // cambia en cada apertura para reiniciar el formulario

  function abrir(op = {}) {
    opciones.value = op
    vez.value++
    abierto.value = true
  }
  function cerrar() {
    abierto.value = false
  }

  return { abierto, opciones, vez, abrir, cerrar }
})
