// Almacén del panel de administrador.
// Todo pasa por la función "admin" del servidor de Supabase, que es la única con la clave secreta.
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase } from '@/lib/supabase'

// Llama a la función del servidor y devuelve su respuesta, o lanza el error con su mensaje
async function llamar(accion, datos = {}) {
  const { data, error } = await supabase.functions.invoke('admin', { body: { accion, ...datos } })
  if (error) {
    let mensaje = error.message
    try {
      const cuerpo = await error.context.json()
      if (cuerpo?.error) mensaje = cuerpo.error
    } catch {
      // la respuesta no traía JSON: nos quedamos con el mensaje genérico
    }
    throw new Error(mensaje)
  }
  return data
}

export const useAdminStore = defineStore('admin', () => {
  const cuentas = ref([])
  const cargadas = ref(false)
  const error = ref(null)

  async function cargar() {
    error.value = null
    try {
      const { cuentas: lista } = await llamar('listar')
      cuentas.value = lista
      cargadas.value = true
    } catch (e) {
      error.value = e
      throw e
    }
  }

  // Cada acción, al terminar, vuelve a pedir la lista para que todo esté al día
  async function crear({ email, titular, nombre, clave }) {
    await llamar('crear', { email, titular, nombre, clave })
    await cargar()
  }
  async function ponerClave(id, clave) {
    await llamar('clave', { id, clave })
  }
  async function desactivar(id) {
    await llamar('desactivar', { id })
    await cargar()
  }
  async function reactivar(id) {
    await llamar('reactivar', { id })
    await cargar()
  }

  function limpiar() {
    cuentas.value = []
    cargadas.value = false
    error.value = null
  }

  return { cuentas, cargadas, error, cargar, crear, ponerClave, desactivar, reactivar, limpiar }
})
