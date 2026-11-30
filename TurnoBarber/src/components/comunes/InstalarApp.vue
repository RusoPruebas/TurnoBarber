<!-- Ofrece instalar la app en el móvil.
     aviso: versión corta para la agenda, con "Ahora no". Sin aviso: la explicación completa (Ajustes). -->
<script setup>
import { computed, ref } from 'vue'
import { useAvisosStore } from '@/stores/avisos'
import {
  avisoOculto,
  esIPhone,
  instalacion,
  instalar,
  ocultarAviso,
  sePuedeInstalar,
} from '@/lib/instalar'

const props = defineProps({
  aviso: { type: Boolean, default: false },
})
const avisos = useAvisosStore()

const oculto = ref(props.aviso && avisoOculto())
const visible = computed(() => !oculto.value && sePuedeInstalar())
const conBoton = computed(() => !!instalacion.aviso) // Android/Chrome: botón de verdad
const iphone = esIPhone()

async function pulsarInstalar() {
  if (await instalar()) avisos.mostrar('App instalada')
}
function ahoraNo() {
  ocultarAviso()
  oculto.value = true
}
</script>

<template>
  <div v-if="visible" class="instalar" :class="{ corto: aviso }">
    <svg
      class="icono"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      aria-hidden="true"
    >
      <rect x="6" y="2" width="12" height="20" rx="2"></rect>
      <path d="M12 7v7m-3-3 3 3 3-3"></path>
    </svg>
    <div class="texto">
      <b>Instala TurnoBarber en el móvil</b>
      <span v-if="conBoton">Se abre como una app, sin el navegador, y va más rápida.</span>
      <span v-else-if="iphone">
        En Safari, pulsa <strong>Compartir</strong> (el cuadrado con la flecha hacia arriba) y luego
        <strong>Añadir a pantalla de inicio</strong>.
      </span>
    </div>
    <div class="botones">
      <button v-if="conBoton" class="btn acc" type="button" @click="pulsarInstalar">
        Instalar
      </button>
      <button v-if="aviso" class="lnk" type="button" @click="ahoraNo">Ahora no</button>
    </div>
  </div>
  <p v-else-if="!aviso && instalacion.instalada" class="ya">
    Ya la estás usando como app instalada.
  </p>
  <p v-else-if="!aviso" class="ya">
    Desde este navegador no se puede instalar. En el móvil, ábrela con Chrome (Android) o Safari
    (iPhone).
  </p>
</template>

<style scoped>
.instalar {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 12px;
  align-items: start;
  background: var(--paper);
  border: 1px solid var(--line);
  border-left: 3px solid var(--bb);
  border-radius: 4px;
  padding: 12px 14px;
}
.icono {
  width: 26px;
  height: 26px;
  color: var(--bb);
  margin-top: 2px;
}
.texto {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 14px;
  color: var(--ink2);
}
.texto b {
  color: var(--ink);
  font-size: 15px;
}
.texto strong {
  color: var(--ink);
}
.botones {
  grid-column: 2;
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 6px;
}
.botones:empty {
  display: none;
}
.botones .btn {
  padding: 10px 18px;
}
.corto {
  margin: 10px 16px 0;
}
.ya {
  margin: 0;
  color: var(--ink2);
  font-size: 14px;
}
</style>
