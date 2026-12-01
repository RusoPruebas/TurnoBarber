// Almacén del panel de administrador.
// Todo pasa por la función "admin" del servidor de Supabase, que es la única con la clave secreta.
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase } from '@/lib/supabase'
import { AvisoUsuario } from '@/lib/errores'

// Llama a la función del servidor y devuelve su respuesta, o lanza el error con su mensaje.
// Si el servidor ha contestado con un mensaje suyo, es nuestro (AvisoUsuario); si no, es un error normal.
async function llamar(accion, datos = {}) {
  const { data, error } = await supabase.functions.invoke('admin', { body: { accion, ...datos } })
  if (error) {
    let delServidor = null
    try {
      const cuerpo = await error.context.json()
      if (cuerpo?.error) delServidor = cuerpo.error
    } catch {
      // la respuesta no traía JSON (sin conexión, función caída...): error normal
    }
    throw delServidor ? new AvisoUsuario(delServidor) : error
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
  async function crear({ email, titular, nombre, clave, telefono }) {
    await llamar('crear', { email, titular, nombre, clave, telefono })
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

  // Teléfono, notas y "pagado hasta" (datos que solo ve el administrador)
  async function guardarDatos(id, { telefono, notas, pagadoHasta }) {
    await llamar('datos', { id, telefono, notas, pagadoHasta })
    await cargar()
  }
  // Borra la cuenta y todos sus datos. confirmacion: el correo de la cuenta, escrito a mano
  async function eliminar(id, confirmacion) {
    await llamar('eliminar', { id, confirmacion })
    await cargar()
  }

  function limpiar() {
    cuentas.value = []
    cargadas.value = false
    error.value = null
  }

  return {
    cuentas,
    cargadas,
    error,
    cargar,
    crear,
    ponerClave,
    desactivar,
    reactivar,
    guardarDatos,
    eliminar,
    limpiar,
  }
})
