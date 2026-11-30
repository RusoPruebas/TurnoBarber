// Tiempo real: escucha los cambios de las tablas en Supabase y los aplica en pantalla.
// Así, si das una cita en el móvil, aparece sola en el ordenador (y al revés).
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase } from '@/lib/supabase'
import { useNegocioStore } from '@/stores/negocio'
import { useClientesStore } from '@/stores/clientes'
import { useCitasStore } from '@/stores/citas'

export const useTiempoRealStore = defineStore('tiempoReal', () => {
  // 'desconectado' | 'conectando' | 'conectado' | 'error'
  const estado = ref('desconectado')
  let canal = null
  let yaConectoUnaVez = false

  function conectar() {
    const negocio = useNegocioStore()
    const clientes = useClientesStore()
    const citas = useCitasStore()
    if (canal || !negocio.negocio) return

    const id = negocio.negocio.id
    const filtro = `negocio_id=eq.${id}`
    estado.value = 'conectando'

    canal = supabase
      .channel(`negocio-${id}`)
      // Citas y clientes de este negocio: altas y cambios
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'citas', filter: filtro },
        (p) => citas.aplicar(p.new),
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'citas', filter: filtro },
        (p) => citas.aplicar(p.new),
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'clientes', filter: filtro },
        (p) => clientes.aplicar(p.new),
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'clientes', filter: filtro },
        (p) => clientes.aplicar(p.new),
      )
      // Los borrados no se pueden filtrar por negocio (Supabase solo manda el id),
      // así que escuchamos todos y solo quitamos los que tenemos
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'citas' }, (p) =>
        citas.quitar(p.old?.id),
      )
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'clientes' }, (p) =>
        clientes.quitar(p.old?.id),
      )
      // Ajustes del negocio (horario, nombre...)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'negocios', filter: `id=eq.${id}` },
        (p) => negocio.aplicar(p.new),
      )
      .subscribe((situacion) => {
        if (situacion === 'SUBSCRIBED') {
          // Si es una reconexión, puede que nos hayamos perdido cambios: recargamos todo
          if (yaConectoUnaVez) recargarTodo()
          yaConectoUnaVez = true
          estado.value = 'conectado'
        } else if (situacion === 'CHANNEL_ERROR' || situacion === 'TIMED_OUT') {
          estado.value = 'error' // la librería reintenta sola
        } else if (situacion === 'CLOSED' && canal) {
          estado.value = 'error'
        }
      })
  }

  async function recargarTodo() {
    await Promise.allSettled([
      useNegocioStore().recargar(),
      useClientesStore().cargar(),
      useCitasStore().cargar(),
    ])
  }

  function desconectar() {
    const c = canal
    canal = null
    yaConectoUnaVez = false
    estado.value = 'desconectado'
    if (c) supabase.removeChannel(c)
  }

  // Al volver a la app (el móvil suspende las conexiones en segundo plano) o al recuperar internet
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && canal) recargarTodo()
    })
    window.addEventListener('online', () => {
      if (canal) recargarTodo()
    })
  }

  return { estado, conectar, desconectar, recargarTodo }
})
