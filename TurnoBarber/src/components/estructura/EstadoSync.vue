<!-- Aviso de conexión. Con todo bien no se ve nada; solo sale si hay un problema
     ("Sin conexión, reintentando…") y, al arreglarse, "Conectado" un par de segundos. -->
<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useTiempoRealStore } from '@/stores/tiempoReal'

const tiempoReal = useTiempoRealStore()

const ESPERA_CONECTANDO = 3000 // al conectar, solo avisa si tarda más de 3 s
const DURACION_CONECTADO = 2500 // "Conectado" se ve 2,5 s y se va

const aviso = ref(null) // null | 'problema' | 'ok'
let temporizador = null
let huboProblema = false

function mostrarProblema() {
  clearTimeout(temporizador)
  huboProblema = true
  aviso.value = 'problema'
}

function alCambiarEstado(estado) {
  clearTimeout(temporizador)
  if (estado === 'conectado') {
    if (huboProblema) {
      aviso.value = 'ok'
      temporizador = setTimeout(() => (aviso.value = null), DURACION_CONECTADO)
    } else {
      aviso.value = null
    }
    huboProblema = false
  } else if (estado === 'conectando') {
    temporizador = setTimeout(mostrarProblema, ESPERA_CONECTANDO)
  } else if (estado === 'error') {
    mostrarProblema()
  }
  // 'desconectado' es antes de conectar o al cerrar sesión: no es un problema
}
watch(() => tiempoReal.estado, alCambiarEstado)

// Si el móvil pierde internet, avisar al momento (sin esperar a que falle la conexión)
// y al recuperarlo, si la conexión sigue viva, quitar el aviso
const alPerderInternet = () => mostrarProblema()
const alRecuperarInternet = () => {
  if (tiempoReal.estado === 'conectado') alCambiarEstado('conectado')
}
onMounted(() => {
  window.addEventListener('offline', alPerderInternet)
  window.addEventListener('online', alRecuperarInternet)
})
onBeforeUnmount(() => {
  window.removeEventListener('offline', alPerderInternet)
  window.removeEventListener('online', alRecuperarInternet)
  clearTimeout(temporizador)
})
</script>

<template>
  <span v-if="aviso" class="estado" :class="aviso" role="status">
    {{ aviso === 'ok' ? 'Conectado' : 'Sin conexión, reintentando…' }}
  </span>
</template>

<style scoped>
.estado {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  white-space: nowrap;
}
.estado::before {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 50%;
}
.problema {
  color: var(--red);
  font-weight: 600;
}
.problema::before {
  background: var(--red);
}
.ok {
  color: var(--bbD);
}
.ok::before {
  background: var(--wa);
}
</style>
