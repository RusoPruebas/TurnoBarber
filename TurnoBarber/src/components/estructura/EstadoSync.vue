<!-- Indicador pequeño: "Sincronizado", "Conectando…" o "Sin conexión" -->
<script setup>
import { computed } from 'vue'
import { useTiempoRealStore } from '@/stores/tiempoReal'

const tiempoReal = useTiempoRealStore()
const texto = computed(
  () =>
    ({
      conectado: 'Sincronizado',
      conectando: 'Conectando…',
      error: 'Sin conexión, reintentando',
      desconectado: 'Sin conexión, reintentando',
    })[tiempoReal.estado],
)
</script>

<template>
  <span class="estado" :class="tiempoReal.estado" role="status">{{ texto }}</span>
</template>

<style scoped>
.estado {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--mut);
  white-space: nowrap;
}
.estado::before {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--wait);
}
.conectado {
  color: var(--bbD);
}
.conectado::before {
  background: var(--wa);
}
.error::before,
.desconectado::before {
  background: var(--red);
}
</style>
