// Almacén de clientes del negocio
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { supabase, todasLasFilas } from '@/lib/supabase'
import { normalizar, sinPrefijo } from '@/lib/texto'
import { useNegocioStore } from '@/stores/negocio'

export const useClientesStore = defineStore('clientes', () => {
  // Guardamos los clientes por id para encontrarlos rápido: { 'id1': {...}, 'id2': {...} }
  const porId = ref({})
  const cargados = ref(false)
  const error = ref(null)

  // Lista ordenada por nombre (sin tener en cuenta tildes)
  const lista = computed(() =>
    Object.values(porId.value).sort((a, b) =>
      normalizar(a.nombre).localeCompare(normalizar(b.nombre), 'es'),
    ),
  )

  let cargaEnCurso = null
  function asegurarCargados() {
    if (cargados.value) return Promise.resolve()
    if (!cargaEnCurso) cargaEnCurso = cargar().finally(() => (cargaEnCurso = null))
    return cargaEnCurso
  }

  async function cargar() {
    error.value = null
    try {
      const negocioId = useNegocioStore().negocio.id
      const filas = await todasLasFilas(() =>
        supabase.from('clientes').select('*').eq('negocio_id', negocioId),
      )
      porId.value = Object.fromEntries(filas.map((f) => [f.id, f]))
      cargados.value = true
    } catch (e) {
      error.value = e
      throw e
    }
  }

  // Crea (sin id) o actualiza (con id) un cliente
  async function guardar(cliente) {
    const fila = {
      negocio_id: useNegocioStore().negocio.id,
      nombre: cliente.nombre.trim(),
      telefono: cliente.telefono?.trim() || null,
      duracion: cliente.duracion,
      servicio: cliente.servicio?.trim() || null,
      notas: cliente.notas?.trim() || null,
    }
    if (cliente.id) fila.id = cliente.id
    const { data, error: e } = await supabase.from('clientes').upsert(fila).select().single()
    if (e) throw e
    porId.value[data.id] = data
    return data
  }

  async function borrar(id) {
    const { error: e } = await supabase.from('clientes').delete().eq('id', id)
    if (e) throw e
    delete porId.value[id]
  }

  // Busca por nombre, teléfono (aunque lo escribas con +34 o espacios) o servicio
  function buscar(texto) {
    const t = normalizar(texto).trim()
    if (!t) return lista.value
    const digitos = sinPrefijo(texto)
    return lista.value.filter(
      (c) =>
        normalizar(c.nombre).includes(t) ||
        normalizar(c.servicio).includes(t) ||
        (digitos.length >= 3 && sinPrefijo(c.telefono).includes(digitos)),
    )
  }

  // ¿Ya hay otro cliente con este teléfono? (para avisar de duplicados)
  function conMismoTelefono(telefono, excepto) {
    const d = sinPrefijo(telefono)
    if (d.length < 9) return null
    return lista.value.find((c) => c.id !== excepto && sinPrefijo(c.telefono) === d) || null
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
    asegurarCargados,
    cargar,
    guardar,
    borrar,
    buscar,
    conMismoTelefono,
    aplicar,
    quitar,
    limpiar,
  }
})
