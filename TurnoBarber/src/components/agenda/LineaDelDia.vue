<!-- La agenda de un día (móvil): horas a la izquierda y la columna del día -->
<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useNegocioStore } from '@/stores/negocio'
import { useCitasStore } from '@/stores/citas'
import { citasDelDia, tramosDelDia } from '@/lib/huecos'
import { hoy, hora, minutosAhora } from '@/lib/fechas'
import ColumnaDia from '@/components/agenda/ColumnaDia.vue'

const props = defineProps({ fecha: { type: String, required: true } })
const emit = defineEmits(['cita', 'hora'])

const K = 1.6
const negocio = useNegocioStore()
const citas = useCitasStore()
const caja = ref(null)

// Qué franja dibujar: del horario del día, ampliada si hay citas fuera de él
const franja = computed(() => {
  const tramos = tramosDelDia(negocio.ajustes, props.fecha)
  let a = tramos.length ? tramos[0][0] : 540
  let b = tramos.length ? tramos.at(-1)[1] : 1260
  for (const c of citasDelDia(citas.lista, props.fecha)) {
    a = Math.min(a, c.inicio)
    b = Math.max(b, c.inicio + c.duracion)
  }
  return { inicio: Math.floor(a / 60) * 60, fin: Math.ceil(b / 60) * 60 }
})
const horas = computed(() => {
  const h = []
  for (let m = franja.value.inicio; m <= franja.value.fin; m += 60) h.push(m)
  return h
})

// Al cambiar de día, colocamos la vista en la hora actual o en la primera cita
async function colocar() {
  await nextTick()
  if (!caja.value) return
  const delDia = citasDelDia(citas.lista, props.fecha)
  let objetivo =
    props.fecha === hoy() ? minutosAhora() - 40 : (delDia[0]?.inicio ?? franja.value.inicio) - 20
  caja.value.scrollTop = Math.max(0, (objetivo - franja.value.inicio) * K)
}
onMounted(colocar)
watch(() => props.fecha, colocar)
</script>

<template>
  <div ref="caja" class="caja">
    <div class="interior" :style="{ height: (franja.fin - franja.inicio) * K + 'px' }">
      <div
        v-for="m in horas"
        :key="m"
        class="hora"
        :style="{ top: (m - franja.inicio) * K + 'px' }"
      >
        <b>{{ hora(m).slice(0, 2) }}</b
        >:00
      </div>
      <ColumnaDia
        class="col"
        :fecha="fecha"
        :inicio="franja.inicio"
        :fin="franja.fin"
        :k="K"
        @cita="(id) => emit('cita', id)"
        @hora="(f, m) => emit('hora', f, m)"
      />
    </div>
    <p class="pista">Toca un hueco para dar cita a esa hora.</p>
  </div>
</template>

<style scoped>
.caja {
  flex: 1;
  overflow-y: auto;
  background: var(--paper);
  border-top: 1px solid var(--line);
  padding: 18px 12px 24px 0;
  -webkit-overflow-scrolling: touch;
}
.interior {
  position: relative;
  margin-left: 58px;
}
.hora {
  position: absolute;
  left: -50px;
  margin-top: -11px;
  font-size: 11px;
  color: var(--mut);
  font-variant-numeric: tabular-nums;
}
.hora b {
  font-stretch: var(--st-titulo);
  font-size: 19px;
  font-weight: 700;
  color: var(--ink2);
}
.col {
  position: absolute;
  inset: 0;
}
.pista {
  color: var(--mut);
  font-size: 12.5px;
  margin: 14px 0 0 58px;
}
</style>
