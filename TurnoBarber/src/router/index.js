import { createRouter, createWebHistory } from 'vue-router'
import { useSesionStore } from '@/stores/sesion'
import { useNegocioStore } from '@/stores/negocio'
import { useClientesStore } from '@/stores/clientes'
import { useCitasStore } from '@/stores/citas'
import { useTiempoRealStore } from '@/stores/tiempoReal'
import EntrarView from '@/views/EntrarView.vue'
import AgendaView from '@/views/AgendaView.vue'
import ClientesView from '@/views/ClientesView.vue'
import AjustesView from '@/views/AjustesView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/entrar', name: 'entrar', component: EntrarView },
    { path: '/', name: 'agenda', component: AgendaView, meta: { requiereSesion: true, pantallaCompleta: true } },
    { path: '/clientes', name: 'clientes', component: ClientesView, meta: { requiereSesion: true } },
    { path: '/ajustes', name: 'ajustes', component: AjustesView, meta: { requiereSesion: true } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

// Carga lo necesario para usar la app: primero el negocio y luego, a la vez, sus clientes y citas
export async function cargarDatos() {
  await useNegocioStore().asegurarCargado()
  await Promise.all([useClientesStore().asegurarCargados(), useCitasStore().asegurarCargadas()])
  useTiempoRealStore().conectar() // a partir de aquí, los cambios llegan solos
}

// "Guardia": antes de cada cambio de pantalla, comprobamos la sesión y cargamos los datos
router.beforeEach(async (destino) => {
  const sesion = useSesionStore()
  await sesion.esperarLista()
  if (destino.name === 'entrar' && sesion.usuario) return { name: 'agenda' }
  if (!destino.meta.requiereSesion) return
  if (!sesion.usuario) return { name: 'entrar' }
  try {
    await cargarDatos()
  } catch {
    // Si falla (sin internet...), dejamos pasar: App.vue enseña el aviso con "Reintentar"
  }
})

export default router
