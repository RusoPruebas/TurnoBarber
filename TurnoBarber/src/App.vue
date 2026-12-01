<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSesionStore } from '@/stores/sesion'
import { useNegocioStore } from '@/stores/negocio'
import { useClientesStore } from '@/stores/clientes'
import { useCitasStore } from '@/stores/citas'
import { useDarCitaStore } from '@/stores/darCita'
import { useTiempoRealStore } from '@/stores/tiempoReal'
import { useAdminStore } from '@/stores/admin'
import CabeceraApp from '@/components/estructura/CabeceraApp.vue'
import BarraLateral from '@/components/estructura/BarraLateral.vue'
import NavegacionMovil from '@/components/estructura/NavegacionMovil.vue'
import AvisoFlotante from '@/components/comunes/AvisoFlotante.vue'
import PanelDeslizante from '@/components/comunes/PanelDeslizante.vue'
import DarCita from '@/components/darcita/DarCita.vue'
import { cargarDatos } from '@/router'

const sesion = useSesionStore()
const negocio = useNegocioStore()
const clientes = useClientesStore()
const citas = useCitasStore()
const darCita = useDarCitaStore()
const tiempoReal = useTiempoRealStore()
const admin = useAdminStore()
const tituloDarCita = ref('Dar cita')
const route = useRoute()
const router = useRouter()
const reintentando = ref(false)

// El administrador no tiene barbería: su panel carga sus propios datos
const datosListos = computed(
  () => sesion.esAdmin || (!!negocio.negocio && clientes.cargados && citas.cargados),
)
const fallo = computed(() => negocio.error || clientes.error || citas.error)

// Si la sesión se cierra (con el menú o desde otra pestaña): limpiar y volver a "entrar"
watch(
  () => sesion.usuario,
  (usuario) => {
    if (usuario) return
    darCita.cerrar()
    tiempoReal.desconectar()
    admin.limpiar()
    negocio.limpiar()
    clientes.limpiar()
    citas.limpiar()
    if (route.meta.requiereSesion) router.replace({ name: 'entrar' })
  },
)

async function reintentar() {
  reintentando.value = true
  try {
    await cargarDatos()
  } catch {
    // seguimos enseñando el aviso
  } finally {
    reintentando.value = false
  }
}
</script>

<template>
  <div v-if="route.meta.requiereSesion" class="app">
    <BarraLateral class="solo-escritorio" />
    <CabeceraApp class="solo-movil" />
    <main class="contenido" :class="{ completa: route.meta.pantallaCompleta }">
      <RouterView v-if="datosListos" />
      <div v-else-if="fallo" class="fallo">
        <p>No se ha podido cargar tu barbería. Revisa la conexión a internet.</p>
        <button class="btn" type="button" :disabled="reintentando" @click="reintentar">
          {{ reintentando ? 'Reintentando…' : 'Reintentar' }}
        </button>
      </div>
    </main>
    <NavegacionMovil v-if="!sesion.esAdmin" class="solo-movil" />
    <PanelDeslizante
      v-if="!sesion.esAdmin"
      :abierto="darCita.abierto && datosListos"
      :titulo="tituloDarCita"
      @cerrar="darCita.cerrar()"
    >
      <DarCita :key="darCita.vez" @titulo="(t) => (tituloDarCita = t)" />
    </PanelDeslizante>
  </div>
  <RouterView v-else />
  <AvisoFlotante />
</template>

<style scoped>
.contenido {
  padding-bottom: calc(var(--alto-barra) + env(safe-area-inset-bottom, 0px) + 16px);
}
.contenido.completa {
  padding-bottom: 0;
}
.fallo {
  max-width: 420px;
  margin: 60px auto;
  padding: 0 22px;
}
@media (min-width: 900px) {
  .contenido {
    margin-left: var(--ancho-lateral);
    padding-bottom: 30px;
  }
}
</style>
