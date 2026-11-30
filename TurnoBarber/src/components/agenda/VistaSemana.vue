<!-- La semana entera en columnas (ordenador). Se ajusta para que el día quepa sin desplazarse -->
<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useNegocioStore } from '@/stores/negocio'
import { useCitasStore } from '@/stores/citas'
import { citasDelDia, tramosDelDia } from '@/lib/huecos'
import { aFecha, conMayuscula, hoy, hora, lunesDe, minutosAhora, sumarDias } from '@/lib/fechas'
import ColumnaDia from '@/components/agenda/ColumnaDia.vue'

const props = defineProps({ fecha: { type: String, required: true } })
const emit = defineEmits(['cita', 'hora', 'elegir'])

const negocio = useNegocioStore()
const citas = useCitasStore()
const caja = ref(null)
const altoDisponible = ref(600)

const dias = computed(() => {
  const lunes = lunesDe(props.fecha)
  return Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i))
})

const franja = computed(() => {
  let a = Infinity
  let b = -Infinity
  for (const d of dias.value) {
    const tramos = tramosDelDia(negocio.ajustes, d)
    if (tramos.length) {
      a = Math.min(a, tramos[0][0])
      b = Math.max(b, tramos.at(-1)[1])
    }
    for (const c of citasDelDia(citas.lista, d)) {
      a = Math.min(a, c.inicio)
      b = Math.max(b, c.inicio + c.duracion)
    }
  }
  if (a === Infinity) {
    a = 540
    b = 1260
  }
  return { inicio: Math.floor(a / 60) * 60, fin: Math.ceil(b / 60) * 60 }
})

// Píxeles por minuto para que quepa todo el día (entre 0,75 y 1,6)
const k = computed(() =>
  Math.max(
    0.75,
    Math.min(1.6, (altoDisponible.value - 170) / (franja.value.fin - franja.value.inicio)),
  ),
)

const horas = computed(() => {
  const h = []
  for (let m = franja.value.inicio; m <= franja.value.fin; m += 60) h.push(m)
  return h
})

const cabeceras = computed(() =>
  dias.value.map((d) => {
    const n = citas.lista.filter((c) => c.fecha === d).length
    const cerrado = !tramosDelDia(negocio.ajustes, d).length
    return {
      fecha: d,
      nombre: conMayuscula(aFecha(d).toLocaleDateString('es-ES', { weekday: 'long' })),
      numero: aFecha(d).getDate(),
      detalle: cerrado ? 'Cerrado' : n ? `${n} cita${n > 1 ? 's' : ''}` : 'Sin citas',
      esHoy: d === hoy(),
    }
  }),
)

let observador
onMounted(() => {
  observador = new ResizeObserver(() => (altoDisponible.value = caja.value?.clientHeight || 600))
  observador.observe(caja.value)
  colocar()
})
onBeforeUnmount(() => observador?.disconnect())

// Si no cabe entero, colocamos la vista cerca de la hora actual
async function colocar() {
  await nextTick()
  const c = caja.value
  if (!c || c.scrollHeight <= c.clientHeight + 4) return
  if (dias.value.includes(hoy()))
    c.scrollTop = Math.max(0, (minutosAhora() - 60 - franja.value.inicio) * k.value)
}
watch(() => lunesDe(props.fecha), colocar)
</script>

<template>
  <div ref="caja" class="caja">
    <div class="cabecera">
      <div></div>
      <button
        v-for="c in cabeceras"
        :key="c.fecha"
        type="button"
        class="dia"
        :class="{ on: c.fecha === fecha, hoy: c.esHoy }"
        @click="emit('elegir', c.fecha)"
      >
        <span>{{ c.nombre }}</span>
        <b>{{ c.numero }}</b>
        <small>{{ c.detalle }}</small>
      </button>
    </div>
    <div class="cuerpo" :style="{ height: (franja.fin - franja.inicio) * k + 'px' }">
      <div class="horas">
        <div
          v-for="m in horas"
          :key="m"
          class="hora"
          :style="{ top: (m - franja.inicio) * k + 'px' }"
        >
          <b>{{ hora(m).slice(0, 2) }}</b
          >:00
        </div>
      </div>
      <ColumnaDia
        v-for="d in dias"
        :key="d"
        :fecha="d"
        :inicio="franja.inicio"
        :fin="franja.fin"
        :k="k"
        compacta
        :seleccionada="d === fecha"
        @cita="(id) => emit('cita', id)"
        @hora="(f, m) => emit('hora', f, m)"
      />
    </div>
    <p class="pista">Haz clic en un hueco para dar cita a esa hora.</p>
  </div>
</template>

<style scoped>
.caja {
  flex: 1;
  overflow: auto;
  background: var(--paper);
  border-top: 1px solid var(--line);
  padding-bottom: 24px;
}
.cabecera,
.cuerpo {
  display: grid;
  grid-template-columns: 64px repeat(7, minmax(0, 1fr));
  min-width: 760px;
}
.cabecera {
  position: sticky;
  top: 0;
  z-index: 5;
  background: var(--paper);
  border-bottom: 1px solid var(--line);
}
.cuerpo {
  position: relative;
  margin-top: 22px;
}
.dia {
  border: 0;
  border-left: 1px solid var(--line2);
  background: none;
  text-align: left;
  padding: 10px 12px 9px;
  display: flex;
  flex-direction: column;
  position: relative;
  color: var(--ink2);
}
.dia span {
  font-size: 12.5px;
  color: var(--mut);
}
.dia b {
  font-stretch: var(--st-titulo);
  font-size: 28px;
  font-weight: 700;
  line-height: 1.05;
}
.dia small {
  font-size: 12px;
  color: var(--mut);
}
.dia:hover {
  background: var(--tile);
}
.dia.hoy b {
  color: var(--bb);
}
.dia.on {
  color: var(--ink);
}
.dia.on::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 3px;
  background: var(--ink);
}
.horas {
  position: relative;
}
.hora {
  position: absolute;
  right: 10px;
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
.pista {
  color: var(--mut);
  font-size: 12.5px;
  margin: 14px 0 0 64px;
}
</style>
