<!-- La tira de la semana (móvil): 7 días con palitos por cada cita -->
<script setup>
import { computed } from 'vue'
import { useCitasStore } from '@/stores/citas'
import { aFecha, diaLargo, hoy, lunesDe, sumarDias } from '@/lib/fechas'

const props = defineProps({ fecha: { type: String, required: true } })
const emit = defineEmits(['elegir'])
const citas = useCitasStore()

const dias = computed(() => {
  const lunes = lunesDe(props.fecha)
  const hoyTexto = hoy()
  return Array.from({ length: 7 }, (_, i) => {
    const f = sumarDias(lunes, i)
    const n = citas.lista.filter((c) => c.fecha === f).length
    return {
      fecha: f,
      corto: aFecha(f)
        .toLocaleDateString('es-ES', { weekday: 'short' })
        .replace('.', '')
        .slice(0, 3),
      numero: aFecha(f).getDate(),
      n,
      esHoy: f === hoyTexto,
    }
  })
})
</script>

<template>
  <div class="semana">
    <button
      class="flecha"
      type="button"
      aria-label="Semana anterior"
      @click="emit('elegir', sumarDias(fecha, -7))"
    >
      ‹
    </button>
    <div class="dias">
      <button
        v-for="d in dias"
        :key="d.fecha"
        type="button"
        class="dia"
        :class="{ on: d.fecha === fecha, hoy: d.esHoy }"
        :aria-label="`${diaLargo(d.fecha)}, ${d.n} citas`"
        :aria-current="d.fecha === fecha ? 'date' : undefined"
        @click="emit('elegir', d.fecha)"
      >
        <span>{{ d.corto }}</span>
        <b>{{ d.numero }}</b>
        <i :style="{ width: Math.min(d.n, 6) * 4 + 'px' }"></i>
      </button>
    </div>
    <button
      class="flecha"
      type="button"
      aria-label="Semana siguiente"
      @click="emit('elegir', sumarDias(fecha, 7))"
    >
      ›
    </button>
  </div>
</template>

<style scoped>
.semana {
  display: flex;
  align-items: stretch;
  margin-top: 12px;
  padding: 0 6px;
  border-top: 1px solid var(--line);
}
.dias {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(7, 1fr);
}
.flecha {
  width: 34px;
  border: 0;
  background: none;
  color: var(--ink2);
  font-size: 22px;
}
.dia {
  border: 0;
  background: none;
  padding: 8px 0 9px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  position: relative;
  color: var(--ink2);
}
.dia span {
  font-size: 11.5px;
  color: var(--mut);
}
.dia b {
  font-stretch: var(--st-rotulo);
  font-size: 22px;
  font-weight: 700;
  line-height: 1.05;
}
.dia i {
  display: block;
  height: 6px;
  max-width: 26px;
  background: repeating-linear-gradient(90deg, var(--ink2) 0 2px, transparent 2px 4px);
}
.dia.hoy b {
  color: var(--bb);
}
.dia.on {
  color: var(--ink);
}
.dia.on b {
  font-weight: 800;
}
.dia.on::after {
  content: '';
  position: absolute;
  left: 18%;
  right: 18%;
  top: -1px;
  height: 3px;
  background: var(--ink);
}
</style>
