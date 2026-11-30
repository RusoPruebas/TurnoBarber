<!-- Etiqueta con el estado de una cuenta: activa, pendiente de primer acceso o desactivada -->
<script setup>
import { computed } from 'vue'

const props = defineProps({
  cuenta: { type: Object, required: true },
  corta: { type: Boolean, default: false }, // "Pendiente" en vez de "Pendiente de primer acceso"
})

const estado = computed(() => {
  if (props.cuenta.desactivada) return { clase: 'off', texto: 'Desactivada' }
  if (!props.cuenta.ultimoAcceso)
    return { clase: 'pend', texto: props.corta ? 'Pendiente' : 'Pendiente de primer acceso' }
  return { clase: 'on', texto: 'Activa' }
})
</script>

<template>
  <span class="estado" :class="estado.clase">{{ estado.texto }}</span>
</template>

<style scoped>
.estado {
  display: inline-block;
  padding: 3px 8px;
  border-radius: 3px;
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
}
.on {
  background: var(--bbS);
  color: var(--bbD);
}
.pend {
  border: 1px dashed var(--ink2);
  color: var(--ink2);
  padding: 2px 7px;
}
.off {
  background: var(--redS);
  color: var(--red);
}
</style>
