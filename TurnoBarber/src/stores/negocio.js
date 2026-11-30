// Almacén del negocio: la fila de la tabla "negocios" del peluquero que ha entrado.
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { supabase } from '@/lib/supabase'
import { conDefectos } from '@/lib/ajustes'

export const useNegocioStore = defineStore('negocio', () => {
  const negocio = ref(null)
  const error = ref(null)

  const nombre = computed(() => negocio.value?.nombre ?? '')
  const titular = computed(() => negocio.value?.titular ?? '')
  const ajustes = computed(() => conDefectos(negocio.value?.ajustes))

  let cargaEnCurso = null

  // Carga el negocio una sola vez aunque lo pidan varias pantallas a la vez
  function asegurarCargado() {
    if (negocio.value) return Promise.resolve()
    if (!cargaEnCurso) {
      cargaEnCurso = cargar().finally(() => (cargaEnCurso = null))
    }
    return cargaEnCurso
  }

  async function cargar() {
    error.value = null
    try {
      // No filtramos por usuario: las reglas RLS ya solo nos devuelven el nuestro
      let { data, error: e } = await supabase.from('negocios').select('*').maybeSingle()
      if (e) throw e
      if (!data) {
        // Primera vez que entra: le creamos su negocio
        ;({ data, error: e } = await supabase
          .from('negocios')
          .insert({ nombre: 'Mi barbería' })
          .select()
          .single())
        if (e) throw e
      }
      negocio.value = data
    } catch (e) {
      error.value = e
      throw e
    }
  }

  async function guardar({ nombre, titular, ajustes }) {
    const { data, error: e } = await supabase
      .from('negocios')
      .update({ nombre, titular: titular || null, ajustes })
      .eq('id', negocio.value.id)
      .select()
      .single()
    if (e) throw e
    negocio.value = data
  }

  // Vuelve a leer el negocio (por ejemplo, al volver a la app tras un rato)
  async function recargar() {
    if (!negocio.value) return
    const { data, error: e } = await supabase
      .from('negocios')
      .select('*')
      .eq('id', negocio.value.id)
      .single()
    if (e) throw e
    negocio.value = data
  }

  // Cambio que llega en tiempo real (por ejemplo, cambias el horario desde el ordenador)
  function aplicar(fila) {
    if (fila?.id && fila.id === negocio.value?.id) negocio.value = fila
  }

  function limpiar() {
    negocio.value = null
    error.value = null
  }

  return {
    negocio,
    error,
    nombre,
    titular,
    ajustes,
    asegurarCargado,
    cargar,
    recargar,
    guardar,
    aplicar,
    limpiar,
  }
})
