<!-- Botones para elegir una duración (15', 20', 30'...). Se usa con v-model -->
<script setup>
import { computed } from 'vue'
import { duracionCorta } from '@/lib/texto'

const modelo = defineModel({ type: Number, required: true })
defineProps({ etiqueta: { type: String, default: 'Duración' } })

const opciones = computed(() => {
  const base = [15, 20, 30, 45, 60, 90]
  return base.includes(modelo.value) ? base : [...base, modelo.value].sort((a, b) => a - b)
})
</script>

<template>
  <div class="segmentos" role="radiogroup" :aria-label="etiqueta">
    <button
      v-for="d in opciones"
      :key="d"
      type="button"
      role="radio"
      :aria-checked="modelo === d"
      :class="{ on: modelo === d }"
      @click="modelo = d"
    >
      {{ duracionCorta(d) }}
    </button>
  </div>
</template>

<style scoped>
.segmentos {
  display: flex;
  border: 1px solid var(--ink2);
  border-radius: 4px;
  overflow: hidden;
}
button {
  flex: 1;
  border: 0;
  border-left: 1px solid var(--line);
  background: var(--paper);
  padding: 9px 0;
  font-stretch: var(--st-rotulo);
  font-weight: 700;
  font-size: 16px;
  color: var(--ink2);
}
button:first-child {
  border-left: 0;
}
button.on {
  background: var(--ink);
  color: var(--white);
}
</style>
