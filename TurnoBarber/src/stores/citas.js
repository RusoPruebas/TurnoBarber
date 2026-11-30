// Almacén de citas del negocio
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { supabase, todasLasFilas } from '@/lib/supabase'
import { hoy, sumarDias } from '@/lib/fechas'
import { useNegocioStore } from '@/stores/negocio'

// Error especial cuando la base de datos rechaza una cita porque se pisa con otra
export class HoraOcupadaError extends Error {
  constructor() {
    super('Esa hora ya está ocupada')
    this.name = 'HoraOcupadaError'
  }
}

export const useCitasStore = defineStore('citas', () => {
  const porId = ref({})
  const cargados = ref(false)
  const error = ref(null)

  const lista = computed(() => Object.values(porId.value))

  let cargaEnCurso = null
  function asegurarCargadas() {
    if (cargados.value) return Promise.resolve()
    if (!cargaEnCurso) cargaEnCurso = cargar().finally(() => (cargaEnCurso = null))
    return cargaEnCurso
  }

  async function cargar() {
    error.value = null
    try {
      const negocioId = useNegocioStore().negocio.id
      // Desde hace algo más de un año: suficiente para el historial de cada cliente
      const desde = sumarDias(hoy(), -400)
      const filas = await todasLasFilas(() =>
        supabase.from('citas').select('*').eq('negocio_id', negocioId).gte('fecha', desde),
      )
      porId.value = Object.fromEntries(filas.map((f) => [f.id, f]))
      cargados.value = true
    } catch (e) {
      error.value = e
      throw e
    }
  }

  // Crea (sin id) o actualiza (con id) una cita
  async function guardar(cita) {
    const fila = {
      negocio_id: useNegocioStore().negocio.id,
      cliente_id: cita.cliente_id ?? null,
      nombre: cita.nombre ?? null,
      telefono: cita.telefono ?? null,
      fecha: cita.fecha,
      inicio: cita.inicio,
      duracion: cita.duracion,
      servicio: cita.servicio || null,
      serie_id: cita.serie_id ?? null,
      serie_cada: cita.serie_cada ?? null,
      serie_unidad: cita.serie_unidad ?? null,
      auto: !!cita.auto,
    }
    if (cita.id) fila.id = cita.id
    const { data, error: e } = await supabase.from('citas').upsert(fila).select().single()
    if (e) {
      // 23P01 = la regla "sin_solapes" de la base de datos ha rechazado la cita
      if (e.code === '23P01') {
        cargar().catch(() => {}) // actualizamos: quizá otro dispositivo cogió esa hora
        throw new HoraOcupadaError()
      }
      throw e
    }
    porId.value[data.id] = data
    return data
  }

  async function borrar(ids) {
    const lista = Array.isArray(ids) ? ids : [ids]
    if (!lista.length) return
    const { error: e } = await supabase.from('citas').delete().in('id', lista)
    if (e) throw e
    for (const id of lista) delete porId.value[id]
  }

  // Citas de la misma serie que van después de esta
  function siguientesDeSerie(cita) {
    if (!cita?.serie_id) return []
    const clave = (c) => c.fecha + String(c.inicio).padStart(4, '0')
    return lista.value
      .filter((c) => c.serie_id === cita.serie_id && clave(c) > clave(cita))
      .sort((a, b) => clave(a).localeCompare(clave(b)))
  }

  function delCliente(clienteId) {
    return lista.value
      .filter((c) => c.cliente_id === clienteId)
      .sort((a, b) => (b.fecha + b.inicio).localeCompare(a.fecha + a.inicio))
  }

  // Cambios que llegan en tiempo real desde otro dispositivo
  function aplicar(fila) {
    if (fila?.id) porId.value[fila.id] = fila
  }
  function quitar(id) {
    if (id in porId.value) delete porId.value[id]
  }

  function limpiar() {
    porId.value = {}
    cargados.value = false
    error.value = null
  }

  return {
    porId,
    lista,
    cargados,
    error,
    asegurarCargadas,
    cargar,
    guardar,
    borrar,
    siguientesDeSerie,
    delCliente,
    aplicar,
    quitar,
    limpiar,
  }
})
